---
paths:
  - "packages/client/src/components/{tag,project,struck-through}-icon.tsx"
  - "packages/client/src/components/task/task-link-icon.tsx"
  - "packages/client/src/icons/project*.svg"
---

# Icons drawn by hand

- Draw an icon narrower than its 16px grid (14.5px for a tag), the size of a Tabler icon once scaled: the `.tabler-icon` rule does not reach it.
- Cut an icon with a CSS `clip-path` (`StruckThroughIcon` in `src/components/struck-through-icon.tsx`), never with an SVG `<mask>`: WebKit draws a mask at the resolution of the page and stretches it once a pinch zooms the page.
