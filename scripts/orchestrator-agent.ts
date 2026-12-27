import {randomUUID} from 'node:crypto';
import {TaskState} from '@a2a-js/sdk';
import {requestAgentReport} from '../src/server/department-client.ts';
import {
  OrchestrationAssignmentSchema,
  orchestratorCard,
  orchestratorPort,
} from '../src/server/orchestrator-client.ts';
import type {OrchestrationItemResult} from '../src/server/orchestrator-client.ts';
import {serveAgent} from './lib/agent-server.ts';

serveAgent({
  label: 'Orchestrator',
  port: orchestratorPort,
  card: orchestratorCard,
  payload: OrchestrationAssignmentSchema,
  maxBytes: 16_384,
  requestTimeout: 8000,
  async execute(assignment, {requestId, attempt}) {
    const results: OrchestrationItemResult[] = await Promise.all(assignment.targets.map(async target => {
      const reply = await requestAgentReport(
        target.department,
        {workflow: assignment.workflow, task: target.task, kind: assignment.kind},
        randomUUID(),
      );
      if (reply.outcome === 'reported') {
        return {
          outcome: 'reported',
          task: target.task,
          department: target.department,
          receipt: reply.receipt,
        };
      }
      return {
        outcome: reply.outcome,
        task: target.task,
        department: target.department,
        ...(reply.attempt ? {attempt: reply.attempt} : {}),
      };
    }));
    return {
      state: TaskState.TASK_STATE_COMPLETED,
      artifact: {
        name: 'Synthetic case orchestration report',
        value: {workflow: assignment.workflow, kind: assignment.kind, requestId, attempt, results},
      },
    };
  },
});
