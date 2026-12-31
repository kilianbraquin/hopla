---
name: design-variants
description: Explore the interface that best answers a need of the Hopla client, as several design variants shown side by side, so the user can compare them, iterate on them and pick one before it is implemented. Use when the user describes a need or a problem of the interface to find a design for, asks to design a new page or component of the client, or asks for variants, alternatives, options or style experiments on an existing one.
argument-hint: "<need or element> [what varies, number of variants, sample data, mode]"
---

# Design variants

Find the best interface for a need of the Hopla client: explore variants that really differ, recommend the one that answers the need most cleanly, iterate until the user picks one, then implement it. The user gives the need and makes the choice, the design is yours to find. Nothing is written to the repository until a variant is picked, apart from the temporary route of the prototype mode.

The request gives a need ("adding a link should not open a dialog"), an element to design or rework ("header badges, task 33"), or both, and optionally what varies, the number of variants, the sample data and the mode: ask when it gives neither a need nor an element. For a need alone, decide where it is answered and in which form: a row, a menu, a dialog, a change to what is there, or nothing new on the screen.

Without a count in the request, produce as many variants as there are answers that really differ: 2 for a detail (an icon, a label), 4 to 6 for a layout or an open exploration. Two variants that the same sentence describes are one: drop the weaker one, and never add one to reach a number.

The mode is the one the request names. Without one, use the prototype mode for an existing element, which is judged against its real rendering, and the mockup mode for a new element, a need alone or an open exploration, which are compared by their structure.

## Steps

1. Read the element and the shadcn components it uses in `packages/client/src`. For a new element, read the page that will host it and the components it will sit next to. For a need alone, read every place where the user meets it.
2. Open the element, or the place where it will go, on your development instance, with the sample data of the request or a seed task that fills it. Use that real content in the variants, not placeholder text.
3. State the brief in two or three sentences, from the need: what the user wants to do and how often, then what hinders them today, or what the new element must show and let them do.
4. Design the variants as different answers to that need, not as retouches of what is there unless the request asks for them. In the first round, one follows the convention that other applications use for this need (a tree for a hierarchy), built from the elements Hopla already has, unless the current rendering does. At least one questions the current form, or the one that comes first to mind: another component, another place, or the element removed.
5. Judge the variants before showing them, and drop the ones you would not defend. The best one shows what matters first, adds the fewest elements and looks part of Hopla, by reusing its rows and its motifs as they are rather than a new form: recommend by these three criteria and say why in one sentence. Recommend the current rendering when no variant is better.
6. Show the variants, each with a letter, a short name and one line on its trade-off, in its surroundings (the header, the row or the panel that holds it). The current rendering comes first when there is one, as variant 0, which does not count among the variants asked for.
7. Wait for the user's answer, then iterate, start again or finish, as below.

## Going against the rules of the project

The rules of `.claude/rules/client` and `packages/client/CLAUDE.md`, which load as you read the client, tell its design as it is today. Agents wrote many of them on their own while implementing a feature: a rule does not prove that the user chose that design.

- Design as if the rules on the design did not exist: where an element stands, what it shows or leaves out, its component, its size, its colour, its wording. Never drop a variant, tone it down or recommend it less because it goes against one. To look part of Hopla is to share its theme and its components, not to follow these rules.
- Take a rule with a technical reason (typed text that is lost, a Back button that no longer closes a dialog, a state read from a stale source) as a cost, not as a ban: solve it in the variant, or show the variant and say what breaks.
- Keep to the `Product` section of the root `CLAUDE.md`: it tells what Hopla is for, not how it looks.
- Name in the trade-off of a variant the rule it goes against, so that the user picks it knowingly. Once it is picked, the variant wins: its implementation corrects or removes the lines it makes false.

## Iterating

- Start a round from the variant the user names, and show it again next to the new ones, so that they are compared with what the user liked.
- Keep in each new variant what makes the one the user named, and change what they asked for or its trade-off: a variant that replaces what they liked is another direction, not an iteration.
- Give the new variants the next letters and tell where they come from (`D, from B`). A letter is never used twice, which keeps every name short and lets the user go back to a variant of any round.
- Count the variants of a round as those of the first one: there are often fewer of them as the choice narrows.
- Apply what the user said about a variant to every later round: something they had removed does not come back in another variant.
- Stay in the mode of the previous round, unless the user asks for the other one.

## When every variant is rejected

- Do not draw others at once. Say in one line what the rejected variants had in common, propose 4 or 5 directions in one line each, far from one another and from the ones already seen, and draw only the ones the user picks.
- Keeping the current rendering is a normal outcome: do not push for a change when the user prefers variant 0.

## Finishing

- When the request is to change the client, implement only the picked variant, then show a screenshot of the real rendering at a wide and a narrow width.
- When the design alone is asked, by the user or by the skill that called this one, implement nothing and end with a summary of the picked variant: what it shows or changes, its structure, its states, the lines of the rules it makes false, and why each other variant was left out, in one line each. The summary must be enough to implement the variant without seeing it.

## Mockup mode

- Render the variants as an inline visual in the conversation, stacked. Each variant has a button that picks it ("Implement variant X", or "Keep variant X" when the design alone is asked) and one that sends "Iterate on variant X", and a last button sends "Show them as a prototype". The buttons are in the language of the conversation.
- These mockups use the theme of the Claude app, not the Hopla theme: use them to compare structure and hierarchy, and say so when the user judges colours or exact sizes from them.
- Do not create or edit any file.

## Prototype mode

After a mockup, render only the variants the user kept.

- Work in a worktree, never in the main checkout, which other sessions share: the one of the task or, in a session forked for the design alone, a throwaway one of its own (`EnterWorktree` with a new name), as the session it comes from locks the one of the task.
- Check where you are with `git rev-parse --show-toplevel` before writing: a fork starts in the main checkout, even when the session it comes from was in a worktree.
- Put every file of the prototype in `packages/client/src/prototype/`, and add one route to `app.tsx`, `/prototype`, inside `AppLayout`. The same place each time makes a forgotten prototype easy to find.
- The route renders the variants of the current round side by side with the real components and theme, each under its letter. `/prototype?variant=B` shows one alone, including one of a previous round.
- Show a screenshot of that route at a wide and a narrow width, and give its address. Leave your instance running while the user compares, and give the address again when its port changes.
- Never commit the prototype. Remove its folder and its route before implementing the picked variant, once the user has confirmed the summary when the design alone is asked, and also when the user gives up. Then check that `git status` shows nothing of it. Removing a throwaway worktree does all of this at once.
- Stop your instance at the end, after the last screenshot.

## Constraints

- A variant must work at 375 px and inside the content panel with the sidebar open. Use container queries rather than viewport breakpoints.
- Show the states of the element, existing or new, rather than describing them: no content, long content, many items, and its own ones (selected, signaled, loading). A prototype renders each variant in all of them, a mockup in its usual state and in the one most likely to break it.
- Show every item in every variant. Hiding some of them (a limit, a fold, `7 more`) is a variant of its own, never a rule that all of them share: the user could not compare the interface without it.
- Keep every variant implementable with the data the API already returns. Flag a variant that needs a backend change instead of proposing it silently.

What the user keeps having removed from variants, to leave out unless the request asks for it or the need cannot be met without it:

- Information that the current rendering does not show, above all a date, a counter or secondary metadata: it is noise in an interface that is read at a glance.
- A label or a description that tells what is already evident: it takes room and teaches nothing.
- A button always visible for a rare action: it weighs on the interface at every visit for something done once in a while.
