# Discovery interview guide

For the [HR process lead](hr-lead.md). These interviews test the hypothesis in
[ADR-007](../engineering/decisions/007-evidence-layer.md): that onboarding and offboarding fail
between systems, and that nobody owns the proof. They are not sales calls: do not show or pitch
HuR until the questions are done, and only if asked.

## Who to talk to

People who run or check onboarding and offboarding: HR generalists, HR operations, HRIS, IT
service desk or identity, payroll, and internal audit. Aim for about 15 across different
organisation sizes and sectors. Run them in Swedish or English, 30 to 45 minutes each.

## Before you start

Say, in your own words:

- what the conversation is for (learning how they handle joiners and leavers);
- that you will take notes, will not record without asking, and will not name them or their
  organisation anywhere;
- that they should not name colleagues or share personal details about anyone;
- that they can skip any question or stop at any time.

## Questions

Ask about what happened, not what might happen. Follow each answer with "why?" or "what happened
next?" before moving on.

1. Tell me about the last time someone left your organisation. What had to happen, and who did
   each part?
2. How did you know each of those things was actually done? What did you look at?
3. Tell me about a time something was missed. How was it found, and what did it cost?
4. Which systems are involved, such as HR, IT, payroll or facilities? How does work pass between
   them?
5. Who asks for proof afterwards: auditors, IT security, managers? What do they ask for, and how
   long does it take you to answer?
6. Now the last person who joined: what was ready on their first day, and what was not?
7. Roughly how much time does one leaver or joiner take you in chasing and checking?
8. What have you tried to fix this: tools, checklists, spreadsheets, reminders?
9. Does any automation or AI do part of this work today? How do you check what it did?
10. If this were solved, what would be different for you? Who else should I talk to?

**Avoid** leading questions ("wouldn't it be useful if…"), hypotheticals ("would you pay
for…") and explaining the problem before they do.

## After each interview

Write it up the same day. Your raw notes stay with you, outside the repository. Only an
anonymised summary in this shape enters it, once the maintainer approves:

| Field | What to write |
| --- | --- |
| Interview | I01, I02, … |
| Month | 2027-01 |
| Role | Role type only, such as "HR generalist" |
| Organisation | Size band (under 50, 50–249, 250–999, 1,000 or more) and sector; never a name |
| Systems | Kinds of system, such as "HR platform, identity service, payroll bureau" |
| Problems described | In their words, paraphrased, with no names |
| Proof asked for | Who asks, and what |
| Workarounds | What they do today |
| Pilot interest | Yes, no or maybe |

## Tracking the gate

Keep a running count for the [validation gate](../engineering/decisions/007-evidence-layer.md#validation-gate):
interviews done, how many described the cross-system problem unprompted, and how many
organisations would pilot or pay.
