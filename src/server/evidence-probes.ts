import {z} from 'zod';
import {DepartmentSchema} from '../web/lib/department-agents.ts';
import type {Department} from '../web/lib/department-agents.ts';
import type {EvidenceKind} from '../web/lib/domain.ts';
import {EvidenceIntakePayloadSchema} from './evidence-adapters.ts';
import type {EvidenceIntakePayload} from './evidence-adapters.ts';

export interface ProbeDefinition {
  department: Department;
  source: string;
  evidenceKind: EvidenceKind;
  mode: 'read-only';
  description: string;
  prefix: string;
}

const probeRegistry: Readonly<Record<Department, ProbeDefinition>> = {
  IT: {
    department: 'IT',
    source: 'idp-directory-probe',
    evidenceKind: 'access-log',
    mode: 'read-only',
    description: 'Reads synthetic IdP account provisioning or revocation log entries.',
    prefix: 'DEMO-IDP',
  },
  Payroll: {
    department: 'Payroll',
    source: 'payroll-ack-probe',
    evidenceKind: 'payroll-ack',
    mode: 'read-only',
    description: 'Reads synthetic payroll cutoff and settlement handoff acknowledgments.',
    prefix: 'DEMO-PAY',
  },
  Operations: {
    department: 'Operations',
    source: 'mdm-asset-probe',
    evidenceKind: 'asset-receipt',
    mode: 'read-only',
    description: 'Reads synthetic device custody and asset return receipts.',
    prefix: 'DEMO-MDM',
  },
  Security: {
    department: 'Security',
    source: 'security-revocation-probe',
    evidenceKind: 'access-log',
    mode: 'read-only',
    description: 'Reads synthetic MFA, VPN, and endpoint encryption status records.',
    prefix: 'DEMO-SEC',
  },
  Finance: {
    department: 'Finance',
    source: 'finance-card-probe',
    evidenceKind: 'handoff-receipt',
    mode: 'read-only',
    description: 'Reads synthetic corporate card and expense reconciliation records.',
    prefix: 'DEMO-FIN',
  },
};

const ProbeRequestSchema = z.strictObject({
  department: DepartmentSchema,
  workflow: z.string().regex(/^[A-Z][A-Z0-9-]{0,31}$/),
  task: z.string().regex(/^[A-Z][A-Z0-9-]{0,31}$/),
  attempt: z.uuid(),
  collectedAt: z.iso.datetime(),
});

export function listProbeDefinitions(): ProbeDefinition[] {
  return DepartmentSchema.options.map(department => probeRegistry[department]);
}

/**
 * Runs a read-only synthetic department probe returning candidate evidence for `ingestAdapterReport`.
 * Never marks a task verified.
 */
export function runReadOnlyProbe(input: z.input<typeof ProbeRequestSchema>): EvidenceIntakePayload {
  const parsed = ProbeRequestSchema.parse(input);
  const definition = probeRegistry[parsed.department];
  const shortAttempt = parsed.attempt.replaceAll('-', '').slice(0, 8).toUpperCase();
  return EvidenceIntakePayloadSchema.parse({
    source: definition.source,
    workflow: parsed.workflow,
    task: parsed.task,
    attempt: parsed.attempt,
    reference: `${definition.prefix}-${parsed.workflow}-${parsed.task}-${shortAttempt}`,
    evidenceKind: definition.evidenceKind,
    collectedAt: parsed.collectedAt,
  });
}
