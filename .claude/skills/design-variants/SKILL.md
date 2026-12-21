---
name: design-variants
description: Show several design variants of a Hopla client element side by side, existing or new, so the user can compare them and pick one before any code is written. Use when the user asks to design a new page or component of the client, or asks for variants, alternatives, options or style experiments on an existing one.
argument-hint: "<element> [what varies, number of variants, sample data, mode]"
---

# Design variants

Produce comparable variants of one element of the Hopla client, existing or new, let the user pick one, then implement it. Nothing is written to the repository until a variant is chosen, apart from the temporary route of the prototype mode.

The request names the element to design or rework, and optionally what varies, the number of variants, the sample data and the mode ("header badges, 3 variants, task 33" or "a card for the links of a task, prototype"): ask when it does not name the element. Produce 3 variants unless it gives another count, in `mockup` mode unless `prototype` mode applies.

## Steps

1. Read the element and the shadcn components it uses in `packages/client/src`. For a new element, read the page that will host it and the components it will sit next to.
2. Open the element, or the place where it will go, on your development instance, with the sample data of the request or a seed task that fills it. Use that real content in the variants, not placeholder text.
3. State the brief in one or two sentences: what is weak in the current rendering, or what the new element must show and let the user do.
4. Produce the variants, each with a letter, a short name and one line on its trade-off, and each shown in its surroundings (the header, the row or the panel that holds it). The variants of an existing element differ along the axis that answers its weakness, the variants of a new element differ in structure. Mark the recommended one.
5. Wait for the user's choice. Implement only the chosen variant, then show a screenshot of the real rendering at a wide and a narrow width.

## Mockup mode

- Render the variants as an inline visual in the conversation, stacked, with one button per variant that sends "Implement variant X" and a last button that sends "Show them as a prototype".
- These mockups use the theme of the Claude app, not the Hopla theme: use them to compare structure and hierarchy, and say so when the user judges colours or exact sizes from them.
- Do not create or edit any file.

## Prototype mode

Use it when the user asks for a prototype or for the real rendering, at the start or after a mockup, or when the variants differ by colour, size or spacing. After a mockup, render only the variants the user kept.

- Add a temporary route to the client that renders the variants side by side with the real components and theme, each under its letter.
- Show a screenshot of that route at a wide and a narrow width.
- Remove the temporary route and its files once the user has chosen, before implementing the variant. Never commit them.

## Constraints

- A variant must work at 375 px and inside the content panel with the sidebar open. Use container queries rather than viewport breakpoints.
- A variant of a new element says how it handles no content and long content.
- Keep every variant implementable with the data the API already returns. Flag a variant that needs a backend change instead of proposing it silently.
