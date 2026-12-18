import {z} from 'zod';

export const DepartmentSchema = z.enum(['IT', 'Payroll', 'Operations', 'Security', 'Finance']);
export type Department = z.infer<typeof DepartmentSchema>;
export const ORCHESTRATOR_ACTOR = 'Simulated Orchestrator agent';

export const agentMessages = {
  reported: 'Evidence reported by a simulated agent for HR review.',
  working: 'Sent to the simulated agent. Evidence is still pending.',
  input: 'The simulated agent needs input. Evidence is still pending.',
  auth: 'The simulated agent requires authentication. Evidence is still pending.',
  failed: 'The simulated agent failed to report evidence.',
  rejected: 'The simulated agent rejected the task.',
  canceled: 'The simulated agent canceled the task.',
  invalid: 'The simulated agent returned an invalid evidence reply.',
  replay: 'A duplicate simulated agent receipt was rejected.',
  unavailable: 'The simulated agent could not be reached.',
  timeout: 'The simulated agent request timed out.',
} as const;
export type AgentOutcome = keyof typeof agentMessages;
export const AgentOutcomeSchema = z.custom<AgentOutcome>(value =>
  typeof value === 'string' && Object.hasOwn(agentMessages, value));
