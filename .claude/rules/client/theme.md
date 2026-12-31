---
paths:
  - "packages/client/src/index.css"
  - "packages/client/index.html"
  - "packages/client/public/manifest.webmanifest"
---

# Theme

- The theme is the `.dark` block of `src/index.css`. Its variables point to the variables of the Tailwind colors (`var(--color-neutral-800)`), where the shadcn CLI writes literal values: keep them when the CLI rewrites the theme. The `:root` block is the light theme of shadcn, which nothing uses.
- Two colors of the theme are a `color-mix` of `neutral-800` and `neutral-700`, which the scale has no step between. They are the only derived colors: do not add another one without asking.
- The `theme-color` of `index.html`, and the `theme_color` and the `background_color` of `public/manifest.webmanifest`, are the hexadecimal value of `neutral-900`, the color of the sidebar and of the body. Beside the brand colors and the logos, they are the only hexadecimal values, as neither file reads a CSS variable.
