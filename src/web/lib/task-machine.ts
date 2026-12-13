import {assertEvent, assign, setup} from 'xstate';
import {EvidenceReferenceSchema} from './schemas.ts';

interface TaskContext {evidence: string | null}
export type TaskEvent =
  | {type: 'REPORT'}
  | {type: 'VERIFY'; evidence: string | null}
  | {type: 'RESET'};

export const taskMachine = setup({
  types: {
    context: {} as TaskContext,
    events: {} as TaskEvent,
  },
  guards: {
    hasEvidence: ({event}) => {
      assertEvent(event, 'VERIFY');
      return EvidenceReferenceSchema.safeParse(event.evidence).success;
    },
  },
  actions: {
    clearEvidence: assign({evidence: null}),
    retainEvidence: assign(({event}) => {
      assertEvent(event, 'VERIFY');
      return {evidence: EvidenceReferenceSchema.parse(event.evidence)};
    }),
  },
}).createMachine({
  id: 'task',
  initial: 'pending',
  context: {evidence: null},
  // RESET covers returning reported work and reopening verified work; REPORT also permits resubmission.
  on: {
    RESET: {target: '.pending', actions: 'clearEvidence'},
    REPORT: {target: '.reported', actions: 'clearEvidence'},
  },
  states: {
    pending: {},
    reported: {
      on: {VERIFY: {target: 'verified', guard: 'hasEvidence', actions: 'retainEvidence'}},
    },
    verified: {},
  },
});
