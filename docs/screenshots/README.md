# Screenshots

The README shows these screenshots of the running demo. They were taken on 2026-12-06 in Microsoft
Edge 158 in a 1280 × 860 window (the lifecycle view as a full-page capture), from `npm run dev` on
a local machine with the light theme and the synthetic seed. The overview and lifecycle views were
retaken with Playwright driving Edge once the people had realistic names
([ADR-006](../decisions/006-realistic-names.md)), and again on 2026-12-07 when the site's names
were redrawn to widely shared ones. Nothing in them is real: every person, policy and
evidence reference is fictional, any likeness of a name to a real person is chance, and the event
times are from the capture itself.

| File | View | What it shows |
| --- | --- | --- |
| [`overview.png`](overview.png) | Overview | Headcount, joiners and leavers, verified workflows, and headcount by team, computed from the eight demo people |
| [`lifecycle.png`](lifecycle.png) | Lifecycle and assurance | Onboarding in review with tasks pending, reported and verified; offboarding complete, each task verified with a demo reference; the clickable evidence-gate diagram; the local event history |
| [`knowledge.png`](knowledge.png) | Policy retrieval | The keyword baseline answering "annual leave" from the fictional policy library, with the opt-in semantic mode described but not selected |

Retake them whenever a view changes in a way a reader would notice. Use the same window width,
and update the date and browser above.
