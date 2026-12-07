# Copilot instructions

Follow [`AGENTS.md`](../AGENTS.md) at the repository root. It is the single source of rules,
commands, the definition of done and the repository map for every coding agent on this project.
Then read [`HANDOFF.md`](../HANDOFF.md) for the current state and next step and run its
start-of-session check. Start a session with `npm run session:start -- --agent copilot --task <ID>`
when a terminal is available; without one, copy `docs/sessions/TEMPLATE.md` and record every check
as NOT RUN. Update the handoff before stopping. Keep `.local/` private and never commit it. Credit
no AI assistant in commits or pull requests.
