# Session journal

One Markdown file per writing session; commit with the related code when approved. `HANDOFF.md` is the latest concise state; the journal is the chronological evidence. `AGENTS.md` is the durable instruction contract. These are shared via Git, not chat memory.

Use the session CLI or copy TEMPLATE.md manually. Local `.hur-session.lock` prevents accidental overlapping scripted sessions in the same checkout; it does not coordinate machines or branches. Use one writer per checkout, separate Git branches/worktrees when concurrent work is necessary, then reconcile handoffs during merge. Never force-remove a lock unless you have checked no other agent is editing. The CLI has an explicit `abandon` operation, not a timed auto-unlock.
