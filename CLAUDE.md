# CLAUDE.md

@AGENTS.md
@HANDOFF.md

## Claude Code notes

- Everything in `AGENTS.md` applies. It is the single source; don't copy its rules here.
- On a new session run the start-of-session check in `HANDOFF.md`, then start a session with
  agent `claude`. Read the current handoff even if this session has local chat history, and
  update it before stopping. Don't rely on Claude-specific memory for project state.
- `.claude/settings.json` pre-approves the checks (`npm run check`, `eval`, `lint:md`, the
  individual checks, `npm test`; `check` also writes the Git-ignored build output) and
  `git status`, `diff` and `log`, and turns off Claude Code's commit and pull request
  attribution. Anything that writes to GitHub still needs the
  maintainer's go-ahead.
- The commands in `AGENTS.md` run the same in PowerShell and Git Bash.
