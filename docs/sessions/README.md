# Session journal

One Markdown file per writing session, committed with the related code when the maintainer
approves. [`HANDOFF.md`](../../HANDOFF.md) is the latest concise state; this journal is the
chronological evidence; [`AGENTS.md`](../../AGENTS.md) is the instruction contract. They are
shared through Git, not through any tool's chat memory.

Use the session CLI (`scripts/session.ts`), or copy [TEMPLATE.md](TEMPLATE.md) by hand when no
terminal is available and record every check as NOT RUN:

```sh
npm run session:status
npm run session:start -- --agent claude --task HUR-001
npm run session:end -- --summary "what changed" --checks "commands and outcomes" --next "next task"
```

The local `.hur-session.lock` stops two scripted sessions overlapping in one checkout; it does not
coordinate machines or branches. Use one writer per checkout, and separate branches or worktrees
when concurrent work is necessary, then reconcile the handoffs when merging. Never remove a lock
without checking that no one else is editing: the CLI has an explicit `abandon` command, not a
timed unlock.

The agent label names the tool that held the lock. It is not authorship or attribution, and the
Attribution check ignores it. Never record tokens, personal data or private chat transcripts.
