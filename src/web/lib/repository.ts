import type {Seed} from './domain.ts';
import {AgentOutcomeSchema} from './department-agents.ts';
import {applyWorkspaceCommand, newWorkspace, restoreWorkspace} from './workspace.ts';
import type {Workspace, WorkspaceRepository, WorkspaceResult, WorkspaceSnapshot} from './workspace.ts';

const storageKey = 'hur-demo-v1';

export class BrowserWorkspaceRepository implements WorkspaceRepository {
  private readonly seed: Seed;
  private workspace: Workspace;
  private version = 0;

  constructor(seed: Seed) {
    this.seed = seed;
    this.workspace = newWorkspace(seed);
  }

  async load(): Promise<WorkspaceSnapshot> {
    try {
      const saved: unknown = JSON.parse(localStorage.getItem(storageKey) ?? 'null');
      if (saved === null) return {workspace: this.workspace, version: this.version};
      const restored = restoreWorkspace(saved, this.seed);
      if (restored) {
        this.workspace = restored;
        return {workspace: restored, version: this.version};
      }
      return {workspace: this.workspace, version: this.version,
        notice: 'Saved demo state in this browser was unreadable or out of date, so the synthetic workspace was restored.'};
    } catch {
      return {workspace: this.workspace, version: this.version,
        notice: 'Saved demo state in this browser could not be read, so the synthetic workspace was restored.'};
    }
  }

  async execute(input: unknown, expectedVersion: number): Promise<WorkspaceResult> {
    if (expectedVersion !== this.version) throw new Error('Workspace changed; reload before trying again.');
    const result = applyWorkspaceCommand(this.seed, this.workspace, input);
    this.workspace = result.workspace;
    this.version += 1;
    try {
      localStorage.setItem(storageKey, JSON.stringify(result.workspace));
      return {...result, version: this.version, saved: true};
    } catch {
      return {...result, version: this.version, saved: false};
    }
  }
}

export class DatabaseWorkspaceRepository implements WorkspaceRepository {
  private readonly seed: Seed;
  private readonly signal?: AbortSignal;

  constructor(seed: Seed, signal?: AbortSignal) {
    this.seed = seed;
    this.signal = signal;
  }

  private async request(input: unknown): Promise<WorkspaceResult> {
    const response = await fetch('/api/workspace', {
      method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(input), signal: this.signal,
    });
    if (!response.ok) throw new Error(await response.text());
    const raw: unknown = await response.json();
    if (!raw || typeof raw !== 'object' || !('workspace' in raw) || !('version' in raw)
        || typeof raw.version !== 'number' || !Number.isSafeInteger(raw.version) || raw.version < 0
        || ('caseId' in raw && raw.caseId !== undefined && typeof raw.caseId !== 'string')) {
      throw new Error('Invalid response from the local database.');
    }
    const workspace = restoreWorkspace(raw.workspace, this.seed);
    if (!workspace) throw new Error('Invalid workspace from the local database.');
    const agentOutcome = AgentOutcomeSchema.optional().parse('agentOutcome' in raw ? raw.agentOutcome : undefined);
    const orchestration = 'orchestration' in raw && raw.orchestration && typeof raw.orchestration === 'object'
      ? raw.orchestration as WorkspaceResult['orchestration']
      : undefined;
    return {workspace, version: raw.version, caseId: 'caseId' in raw && typeof raw.caseId === 'string' ? raw.caseId : undefined,
      saved: true, agentOutcome, orchestration};
  }

  async load(): Promise<WorkspaceResult> { return this.request({type: 'load'}); }

  async execute(command: unknown, version: number): Promise<WorkspaceResult> {
    return this.request({type: 'command', command, version});
  }
}
