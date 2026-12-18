# Competitive landscape study (planned differentiation check)

Per HuR's product principles, differentiation claims require studying existing HR service delivery,
HRMS, and compliance platforms rather than assuming capabilities are absent.

## Summary comparison

| Platform | Primary category | Where it excels | Where friction remains for HuR's target gap |
| --- | --- | --- | --- |
| **ServiceNow HRSD** | Enterprise HR service delivery + ITSM | Deep multi-system orchestration, IT/HR workflows, enterprise auditability | Heavy admin/licensing footprint, scripting/Flow Designer overhead for mid-market teams |
| **Personio** | European mid-market HRMS | Core HR records, recruiting, absence, German/EU HR workflows | HR-centric checklists; cross-system IT/Security/external bureau evidence is secondary |
| **Darwinbox** | APAC & India enterprise HCM | Mobile-first HCM, customizable enterprise workflows, India + APAC statutory depth | Broad HCM suite; external system verification still sits outside standalone evidence packets |
| **Keka / greytHR** | India mid-market HRMS & payroll | Native Indian payroll (PF, ESIC, PT, TDS, Form 16), F&F settlement math | Clearance ticks often stay report-based rather than prerequisite-gated, independently corroborated proof |
| **FirstHR** | India outsourced HR ops (Services) / SMB SaaS | Managed Indian statutory compliance and payroll execution (Services) | Manual coordination across IT/Admin/Finance during No-Dues clearance |
| **Sodales** | Regulated-industry HR case, labour relations & health/safety | Deep union/labour-relations cases, compliance case management on SAP BTP | Tied to enterprise SAP/ERP ecosystems; heavy for non-SAP mid-market companies |

## HuR's focused wedge

HuR does **not** compete as an HRMS, payroll engine, or enterprise ITSM replacement. Its wedge is
**lightweight, evidence-gated employee lifecycle orchestration** sitting between existing HRMS,
identity, asset, and payroll tools:

1. **Reported ≠ verified** enforced as a strict state-machine invariant (`task-machine.ts`).
2. **Preserved dispute and reopening history** (never silently overwriting superseded evidence).
3. **Declarative playbooks without scripting** (`dependsOn`, `condition`, `dueOffsetDays`,
   `verifier`, `escalateTo`).
4. **Zero-seat participation and open-source portability** (planned Phase 3 expiring scoped links,
   local-first PostgreSQL, no big-cloud lock-in).

## Validation rule

Any public competitive claim must be re-verified against live vendor capabilities and checked with
practitioners during the [ADR-007 validation gate](../engineering/decisions/007-evidence-layer.md#validation-gate).
