import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {Pool} from 'pg';
import type {PoolClient} from 'pg';
import type {Policy, Scored, Seed} from '../web/lib/domain.ts';
import {MODEL, REVISION} from '../web/lib/ai-model.ts';
import {WorkspaceCommandSchema} from '../web/lib/schemas.ts';
import {applyWorkspaceCommand, newWorkspace, restoreWorkspace} from '../web/lib/workspace.ts';
import type {Workspace, WorkspaceRepository} from '../web/lib/workspace.ts';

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

  async migrate(): Promise<void> {
    const sql = await readFile(new URL('./migration.sql', import.meta.url), 'utf8');
    await this.transaction(async client => {
      await client.query("SELECT pg_advisory_xact_lock(hashtext('hur-migration'))");
      await client.query(sql);
      await client.query('INSERT INTO hur_workspace (id, version, state) VALUES (true, 0, $1) ON CONFLICT DO NOTHING',
        [JSON.stringify(newWorkspace(this.seed))]);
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

  async execute(input: unknown, expectedVersion: number): Promise<VersionedWorkspace & {caseId?: string}> {
    const command = WorkspaceCommandSchema.parse(input);
    if (!Number.isSafeInteger(expectedVersion) || expectedVersion < 0) throw new Error('Invalid workspace version.');
    return this.transaction(async client => {
      const selected = await client.query<{version: number; state: unknown}>(
        'SELECT version, state FROM hur_workspace WHERE id = true FOR UPDATE');
      const current = this.decode(selected.rows[0]);
      if (current.version !== expectedVersion) throw new WorkspaceConflictError('Workspace changed; reload before trying again.');
      let result: ReturnType<typeof applyWorkspaceCommand>;
      try {
        result = applyWorkspaceCommand(this.seed, current.workspace, command);
      } catch (error) {
        if (error instanceof Error) throw new WorkspaceCommandError(error.message);
        throw error;
      }
      const version = current.version + 1;
      await client.query('UPDATE hur_workspace SET version = $1, state = $2 WHERE id = true',
        [version, JSON.stringify(result.workspace)]);
      await client.query('INSERT INTO hur_events (version, command) VALUES ($1, $2)', [version, JSON.stringify(command)]);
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
