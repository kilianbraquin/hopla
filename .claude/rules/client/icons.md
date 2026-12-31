---
paths:
  - "packages/client/src/components/{tag,project}-icon.tsx"
  - "packages/client/src/icons/**"
  - "packages/client/src/lib/{brand-colors,link-services}.ts"
---

# Icons

## Drawn by hand

- Draw an icon narrower than its 16px grid (14.5px for a tag), the size of a Tabler icon once scaled: the `.tabler-icon` rule does not reach it.
- Cut an icon with a CSS `clip-path` (`NoTagIcon` in `src/components/tag-icon.tsx`), never with an SVG `<mask>`: WebKit draws a mask at the resolution of the page and stretches it once a pinch zooms the page.

## Logos

- The logo of a third-party product or service is the path of its Simple Icons file, which is under CC0, filled with `currentColor`, in `packages/client/src/icons/brands/` (the GitHub, Jira, Confluence and Claude logos). Only the logos the client imports are there.
- A logo shown in its own colors is a single SVG at the root of `packages/client/src/icons/`, with the colors written in the file (`slack.svg`, the icon of the media kit of Slack with one path per color, and `figma.svg`, drawn from the five shapes of the logo).
- A logo is imported as a React component through `vite-plugin-svgr`: `import GithubIcon from "@/icons/brands/github.svg?react"`.
