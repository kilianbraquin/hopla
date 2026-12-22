---
paths:
  - "packages/client/src/components/{status,tag,project}-icon.tsx"
  - "packages/client/src/icons/project*.svg"
---

# Icons drawn by hand

- Draw an icon narrower than its 16px grid (15px for a status), the size of a Tabler icon once scaled: the `.tabler-icon` rule does not reach it.
- Run its strokes between points whose coordinates are both whole or both halves, the check and the cross at 45° and √2 wide: their edges then fall on the pixels or along their diagonals, where any other stroke looks blurry at this size.
- Cut no icon with an SVG `<mask>`: WebKit draws a mask at the resolution of the page and stretches it once a pinch zooms the page. A glyph cut out of a disc is a hole of the path of that disc (`CutOutDisc` in `src/components/status-icon.tsx`), and any other cut a CSS `clip-path`.
