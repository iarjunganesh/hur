import {TaskState} from '@a2a-js/sdk';
import {agentPorts, AssignmentSchema, departmentCard} from '../src/server/department-client.ts';
import {DepartmentSchema} from '../src/web/lib/department-agents.ts';
import {serveAgent} from './lib/agent-server.ts';

const department = DepartmentSchema.parse(process.argv[2]);
const ownedTask: Record<'Onboarding' | 'Offboarding' | 'Role change' | 'HR operational case', Record<string, readonly string[]>> = {
  Onboarding: {IT: ['T2'], Payroll: ['T3'], Operations: ['T4', 'T7'], Security: ['T9'], Finance: []},
  Offboarding: {IT: ['T1'], Payroll: ['T3'], Operations: ['T2', 'T7'], Security: ['T8'], Finance: ['T9']},
  'Role change': {IT: ['T2'], Payroll: ['T3'], Operations: ['T5'], Security: ['T6'], Finance: ['T7']},
  'HR operational case': {IT: ['T2'], Payroll: ['T3'], Operations: [], Security: [], Finance: []},
};

serveAgent({
  label: department,
  port: agentPorts[department],
  card: base => departmentCard(department, base),
  payload: AssignmentSchema,
  maxBytes: 4096,
  requestTimeout: 5000,
  async execute(assignment, {requestId, attempt}) {
    if (!(ownedTask[assignment.kind][department] ?? []).includes(assignment.task)) return {state: TaskState.TASK_STATE_REJECTED};
    return {
      state: TaskState.TASK_STATE_COMPLETED,
      artifact: {
        name: 'Synthetic evidence receipt',
        value: {...assignment, department, requestId, attempt,
          reference: `DEMO-${department.toUpperCase()}-${attempt.toUpperCase()}`},
      },
    };
  },
});
