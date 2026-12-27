import {createHash, randomUUID} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {Pool} from 'pg';
import type {PoolClient} from 'pg';
import type {Policy, Scored, Seed} from '../web/lib/domain.ts';
import {briefingFacts, planOrchestration} from '../web/lib/domain.ts';
import {MODEL, REVISION} from '../web/lib/ai-model.ts';
import {AgentCommandSchema, OrchestrateCommandSchema, WorkspaceCommandSchema} from '../web/lib/schemas.ts';
import {actOnTask, applyWorkspaceCommand, newWorkspace, recordEvent, restoreWorkspace, submittedTaskKeys, taskKey} from '../web/lib/workspace.ts';
import type {Workspace, WorkspaceRepository, WorkspaceResult} from '../web/lib/workspace.ts';
import {DepartmentSchema, ORCHESTRATOR_ACTOR} from '../web/lib/department-agents.ts';
import type {BriefingProvider, BriefingReply} from '../web/lib/briefing.ts';
import {briefingPort, requestBriefing} from './briefing-client.ts';
import {AssignmentSchema, requestAgentReport} from './department-client.ts';
import {requestCaseOrchestration} from './orchestrator-client.ts';

export interface VersionedWorkspace {version: number; workspace: Workspace}

export class WorkspaceConflictError extends Error {}
export class WorkspaceCommandError extends Error {}

function policyHash(policy: Policy): string {
  return createHash('sha256').update(JSON.stringify(policy)).digest('hex');
}

function vectorLiteral(vector: readonly number[]): string {
  if (vector.length !== 384 || vector.some(value => !Number.isFinite(value)) || vector.every(value => value === 0)) {
    throw new Error('An embedding must contain 384 finite values and have nonzero magnitude.');
  }
  return JSON.stringify(vector);
}

export class PostgresWorkspace implements WorkspaceRepository {
  private readonly pool: Pool;
  private readonly seed: Seed;

  constructor(connectionString: string, seed: Seed) {
    this.pool = new Pool({connectionString});
    this.pool.on('error', () => console.error('A local database connection was lost; retry the operation.'));
    this.seed = seed;
  }

  async close(): Promise<void> {
    await this.pool.end();
  }

  private async transaction<T>(operation: (client: PoolClient) => Promise<T>): Promise<T> {
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      const result = await operation(client);
      await client.query('COMMIT');
      return result;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  private async syncNormalizedTables(client: PoolClient, workspace: Workspace, version: number): Promise<void> {
    const activeIds = workspace.workflows.map(workflow => workflow.id);
    await client.query('DELETE FROM hur_cases WHERE NOT (id = ANY($1::text[]))', [activeIds]);
    for (const workflow of workspace.workflows) {
      const details = workspace.cases.find(entry => entry.id === workflow.id);
      await client.query(
        `INSERT INTO hur_cases (id, kind, employee_id, effective_date, work_mode, version)
         VALUES ($1, $2, $3, $4::date, $5, $6)
         ON CONFLICT (id) DO UPDATE SET kind = EXCLUDED.kind, employee_id = EXCLUDED.employee_id,
           effective_date = EXCLUDED.effective_date, work_mode = EXCLUDED.work_mode, version = EXCLUDED.version`,
        [workflow.id, workflow.kind, workflow.employee, details?.date ?? null, details?.workMode ?? null, version]);
      const taskIds = workflow.tasks.map(task => task.id);
      await client.query('DELETE FROM hur_case_tasks WHERE workflow_id = $1 AND NOT (task_id = ANY($2::text[]))',
        [workflow.id, taskIds]);
      for (const task of workflow.tasks) {
        const note = workspace.notes[taskKey(workflow.id, task.id)];
        await client.query(
          `INSERT INTO hur_case_tasks
             (workflow_id, task_id, owner, required, status, evidence, submitted_reference, return_reason, reported_by_agent)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
           ON CONFLICT (workflow_id, task_id) DO UPDATE SET owner = EXCLUDED.owner, required = EXCLUDED.required,
             status = EXCLUDED.status, evidence = EXCLUDED.evidence,
             submitted_reference = EXCLUDED.submitted_reference, return_reason = EXCLUDED.return_reason,
             reported_by_agent = EXCLUDED.reported_by_agent`,
          [workflow.id, task.id, task.owner, task.required, task.status, task.evidence,
            note?.submitted ?? null, note?.reason ?? null, note?.agent ?? null]);
      }
    }
  }

  async migrate(): Promise<void> {
    const sql = await readFile(new URL('./migration.sql', import.meta.url), 'utf8');
    await this.transaction(async client => {
      await client.query("SELECT pg_advisory_xact_lock(hashtext('hur-migration'))");
      await client.query(sql);
      const initial = newWorkspace(this.seed);
      await client.query('INSERT INTO hur_workspace (id, version, state) VALUES (true, 0, $1) ON CONFLICT DO NOTHING',
        [JSON.stringify(initial)]);
      const existing = await client.query('SELECT 1 FROM hur_cases LIMIT 1');
      if (existing.rows.length === 0) {
        const row = await client.query<{version: number; state: unknown}>('SELECT version, state FROM hur_workspace WHERE id = true');
        const current = this.decode(row.rows[0]);
        await this.syncNormalizedTables(client, current.workspace, current.version);
      }
    });
  }

  private decode(row: {version: number; state: unknown} | undefined): VersionedWorkspace {
    if (!row || !Number.isSafeInteger(row.version) || row.version < 0) throw new Error('Database workspace is missing or invalid.');
    const workspace = restoreWorkspace(row.state, this.seed);
    if (!workspace) throw new Error('Database workspace is invalid or does not match the seed.');
    return {version: row.version, workspace};
  }

  async load(): Promise<VersionedWorkspace> {
    const result = await this.pool.query<{version: number; state: unknown}>('SELECT version, state FROM hur_workspace WHERE id = true');
    return this.decode(result.rows[0]);
  }

  async execute(input: unknown, expectedVersion: number): Promise<WorkspaceResult> {
    const command = WorkspaceCommandSchema.parse(input);
    return this.change(expectedVersion, async workspace => {
      try {
        return {...applyWorkspaceCommand(this.seed, workspace, command), event: command};
      } catch (error) {
        if (error instanceof Error) throw new WorkspaceCommandError(error.message);
        throw error;
      }
    });
  }

  async reportWithAgent(input: unknown, expectedVersion: number): Promise<WorkspaceResult> {
    const command = AgentCommandSchema.parse(input);
    return this.change(expectedVersion, async (workspace, client) => {
      const workflow = workspace.workflows.find(item => item.id === command.workflow);
      const task = workflow?.tasks.find(item => item.id === command.task);
      const department = DepartmentSchema.safeParse(task?.owner);
      const assignment = AssignmentSchema.safeParse({workflow: workflow?.id, task: task?.id, kind: workflow?.kind});
      if (!task || !department.success || !assignment.success) {
        throw new WorkspaceCommandError('This task has no simulated department agent.');
      }
      const key = taskKey(command.workflow, command.task);
      if (task.status === 'verified' || workspace.notes[key]?.submitted) {
        throw new WorkspaceCommandError('Review the existing evidence before requesting another report.');
      }
      const requestId = randomUUID();
      const reply = await requestAgentReport(department.data, assignment.data, requestId);
      let outcome: NonNullable<WorkspaceResult['agentOutcome']> = reply.outcome;
      const attempt = (reply.outcome === 'reported' ? reply.receipt.attempt : reply.attempt)?.toLowerCase();
      const actor = `Simulated ${department.data} agent`;
      if (reply.outcome === 'reported') {
        const duplicate = await client.query(
          "SELECT 1 FROM hur_events WHERE command->>'type' = 'agent' AND command->>'attempt' = $1 AND command->>'outcome' = 'reported' LIMIT 1",
          [attempt]);
        if (duplicate.rows.length) outcome = 'replay';
        else {
          actOnTask(workspace, command.workflow, command.task, 'submit', reply.receipt.reference);
          workspace.notes[key]!.agent = department.data;
          Object.assign(workspace.audit.at(-1)!, {actor, agentOutcome: outcome});
        }
      }
      if (outcome !== 'reported') {
        recordEvent(workspace, {workflow: command.workflow, task: command.task, from: task.status,
          to: task.status, actor, agentOutcome: outcome});
      }
      return {workspace, agentOutcome: outcome,
        event: {...command, department: department.data, requestId, attempt, outcome,
          ...(reply.outcome === 'reported' && outcome === 'reported' ? {receipt: reply.receipt} : {})}};
    });
  }

  async orchestrateCase(input: unknown, expectedVersion: number): Promise<WorkspaceResult> {
    const command = OrchestrateCommandSchema.parse(input);
    return this.change(expectedVersion, async (workspace, client) => {
      const workflow = workspace.workflows.find(item => item.id === command.workflow);
      if (!workflow) throw new WorkspaceCommandError('Select a case.');
      if (workflow.kind !== 'Onboarding' && workflow.kind !== 'Offboarding'
          && workflow.kind !== 'Role change' && workflow.kind !== 'HR operational case') {
        throw new WorkspaceCommandError('This case type has no simulated orchestrator.');
      }
      const plan = planOrchestration(workflow, new Set(DepartmentSchema.options), submittedTaskKeys(workspace.notes));
      const summary = {
        dispatched: plan.dispatchable.length,
        reported: 0,
        blocked: plan.blocked.length,
        humanOwned: plan.humanOwned.length,
      };
      if (plan.dispatchable.length === 0) {
        recordEvent(workspace, {
          workflow: workflow.id, task: 'case', from: 'orchestrate', to: 'noop', actor: ORCHESTRATOR_ACTOR,
        });
        return {workspace, orchestration: summary, event: {...command, outcome: 'noop', ...summary}};
      }
      const requestId = randomUUID();
      const targets = plan.dispatchable.map(item => ({
        task: item.taskId,
        department: DepartmentSchema.parse(item.owner),
      }));
      const reply = await requestCaseOrchestration({workflow: workflow.id, kind: workflow.kind, targets}, requestId);
      if (reply.outcome !== 'completed') {
        recordEvent(workspace, {
          workflow: workflow.id, task: 'case', from: 'orchestrate', to: reply.outcome,
          actor: ORCHESTRATOR_ACTOR, agentOutcome: reply.outcome,
        });
        return {
          workspace,
          agentOutcome: reply.outcome,
          orchestration: summary,
          event: {...command, requestId, attempt: reply.attempt, outcome: reply.outcome},
        };
      }
      const recordedReceipts: unknown[] = [];
      for (const item of reply.artifact.results) {
        if (item.outcome !== 'reported') {
          recordEvent(workspace, {
            workflow: workflow.id, task: item.task, from: 'pending', to: 'pending',
            actor: ORCHESTRATOR_ACTOR, agentOutcome: item.outcome,
          });
          continue;
        }
        const attempt = item.receipt.attempt.toLowerCase();
        const duplicate = await client.query(
          "SELECT 1 FROM hur_events WHERE (command->>'type' = 'agent' AND command->>'attempt' = $1 AND command->>'outcome' = 'reported') OR (command->>'type' = 'orchestrate' AND EXISTS (SELECT 1 FROM jsonb_array_elements(COALESCE(command->'receipts', '[]'::jsonb)) r WHERE lower(r->>'attempt') = $1)) LIMIT 1",
          [attempt]);
        if (duplicate.rows.length) {
          recordEvent(workspace, {
            workflow: workflow.id, task: item.task, from: 'pending', to: 'pending',
            actor: ORCHESTRATOR_ACTOR, agentOutcome: 'replay',
          });
          continue;
        }
        actOnTask(workspace, workflow.id, item.task, 'submit', item.receipt.reference);
        const key = taskKey(workflow.id, item.task);
        workspace.notes[key]!.agent = item.department;
        Object.assign(workspace.audit.at(-1)!, {actor: ORCHESTRATOR_ACTOR, agentOutcome: 'reported'});
        summary.reported += 1;
        recordedReceipts.push(item.receipt);
      }
      return {
        workspace,
        agentOutcome: summary.reported > 0 ? 'reported' : 'failed',
        orchestration: summary,
        event: {
          ...command, requestId, attempt: reply.artifact.attempt, outcome: 'completed',
          receipts: recordedReceipts, ...summary,
        },
      };
    });
  }

  /** Read-only and outside a transaction: a slow model must not hold the workspace lock (ADR-012). */
  async briefCase(caseId: string, expectedVersion: number, provider: BriefingProvider, port = briefingPort): Promise<BriefingReply> {
    const {version, workspace} = await this.load();
    if (version !== expectedVersion) throw new WorkspaceConflictError('Workspace changed; reload before trying again.');
    const workflow = workspace.workflows.find(item => item.id === caseId);
    if (!workflow) throw new WorkspaceCommandError('Select a case.');
    const reply = await requestBriefing(briefingFacts({workflow, notes: workspace.notes, audit: workspace.audit}), provider, randomUUID(), port);
    // Without the lock, another tab may have changed the workspace while the model was writing.
    if ((await this.load()).version !== expectedVersion) throw new WorkspaceConflictError('Workspace changed; reload before trying again.');
    return reply;
  }

  private async change(expectedVersion: number, operation: (workspace: Workspace, client: PoolClient) =>
    Promise<Omit<WorkspaceResult, 'version'> & {event: unknown}>): Promise<WorkspaceResult> {
    if (!Number.isSafeInteger(expectedVersion) || expectedVersion < 0) throw new Error('Invalid workspace version.');
    return this.transaction(async client => {
      const selected = await client.query<{version: number; state: unknown}>(
        'SELECT version, state FROM hur_workspace WHERE id = true FOR UPDATE');
      const current = this.decode(selected.rows[0]);
      if (current.version !== expectedVersion) throw new WorkspaceConflictError('Workspace changed; reload before trying again.');
      const {event, ...result} = await operation(current.workspace, client);
      const version = current.version + 1;
      await client.query('UPDATE hur_workspace SET version = $1, state = $2 WHERE id = true',
        [version, JSON.stringify(result.workspace)]);
      await this.syncNormalizedTables(client, result.workspace, version);
      await client.query('INSERT INTO hur_events (version, command) VALUES ($1, $2)', [version, JSON.stringify(event)]);
      return {version, ...result};
    });
  }

  async putPolicyVectors(vectors: ReadonlyArray<{id: string; vector: readonly number[]}>): Promise<void> {
    if (vectors.length !== this.seed.policies.length || new Set(vectors.map(item => item.id)).size !== vectors.length) {
      throw new Error('Provide exactly one embedding for every seed policy.');
    }
    const rows = vectors.map(item => {
      const policy = this.seed.policies.find(entry => entry.id === item.id);
      if (!policy) throw new Error('Unknown policy.');
      return {policy, vector: vectorLiteral(item.vector)};
    });
    await this.transaction(async client => {
      for (const {policy, vector} of rows) {
        await client.query(
          `INSERT INTO hur_policy_vectors (policy_id, content_hash, model, revision, embedding)
           VALUES ($1, $2, $3, $4, $5::vector)
           ON CONFLICT (policy_id) DO UPDATE SET content_hash = EXCLUDED.content_hash,
             model = EXCLUDED.model, revision = EXCLUDED.revision, embedding = EXCLUDED.embedding`,
          [policy.id, policyHash(policy), MODEL, REVISION, vector]);
      }
    });
  }

  async searchPolicies(vector: readonly number[]): Promise<Array<Scored<Policy>>> {
    const literal = vectorLiteral(vector);
    const result = await this.pool.query<{policy_id: string; content_hash: string; model: string; revision: string; score: number}>(
      'SELECT policy_id, content_hash, model, revision, 1 - (embedding <=> $1::vector) AS score FROM hur_policy_vectors WHERE policy_id = ANY($2::text[]) ORDER BY embedding <=> $1::vector, policy_id',
      [literal, this.seed.policies.map(policy => policy.id)]);
    const rows = result.rows;
    if (rows.length !== this.seed.policies.length || rows.some(row => {
      const policy = this.seed.policies.find(item => item.id === row.policy_id);
      return !policy || row.content_hash !== policyHash(policy) || row.model !== MODEL || row.revision !== REVISION || !Number.isFinite(row.score);
    })) throw new Error('Policy embeddings are missing or out of date.');
    return rows.slice(0, 3).map(row => ({...this.seed.policies.find(policy => policy.id === row.policy_id)!, score: row.score}));
  }
}
