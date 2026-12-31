---
paths:
  - "CLAUDE.md"
  - "packages/*/CLAUDE.md"
  - ".claude/rules/**/*.md"
  - "REVIEW.md"
---

# Instruction files

- A rule holds instructions, not the description of its feature: what a change must keep, do or leave out, each with its reason. It tells what several files must keep true and what breaks without a check failing.
- What the code or a test tells is written in no instruction file: where a component lives, what a route answers, how a screen is laid out, what it shows or leaves out, what a click does. A reason that matters at one place of the code is a comment there.
- A line records what the code breaks without, or what the user asked to make a rule. Ask them before adding one that tells what the interface shows, where or how it looks: a variant they picked or a screen they approved settles that screen alone, and stays in the code, where the next request changes it.
- A rule tells the choice of the day, not a law: it keeps an agent from changing on its own what it states. A request of the user that goes against one is followed, after saying what breaks when the rule gives a technical cause.
- A bullet states one rule, then its reason, in less than 600 characters: a rule that follows three others in one bullet is the one an agent misses, and a bullet is one line for git, which two agents that change it cannot merge.
- A `CLAUDE.md` stays under 15,000 characters and a rule under 4,000 (`wc -m`): Claude Code cuts a file it loads on demand at 40,000 characters for a model with a 200K context window, and every line of a longer file is followed less.
- A file that a rule must load with is named by its `paths`, which are relative to the root of the repository: a path that names no file never loads its rule, and a rule without `paths` is loaded in every session.
- `REVIEW.md` holds what changes a code review alone: the severity of what it reports, what it always checks and what it leaves out. A convention is written in a `CLAUDE.md` or a rule, never in `REVIEW.md` alone, which the agent that writes the code does not read.
- A review reads `REVIEW.md` from the `main` of `origin`, never from the change it reviews: a line added to it applies once it is merged.
