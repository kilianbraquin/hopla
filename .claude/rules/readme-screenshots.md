---
paths:
  - "README.md"
  - "docs/*.webp"
---

# Screenshots of the README

- Take a screenshot in a window of 1280x800 at a device scale factor of 2, which gives an image of 2560x1600: GitHub enlarges a smaller one on a Retina screen, and its text looks blurry.
- Save it as a lossless WebP: a JPEG blurs the edges of the text, and a PNG is more than twice as heavy.
- Pass `--hires` to `playwright-cli screenshot`: without it, the image is reduced to 1280x800 whatever the scale factor of the browser. Its WebP is lossless.
- Take it from a database that `db:reset` has just seeded, with the interface in English: the README is public, and a real database holds private tasks.
- Start the development server with a `gh` that exits with 1 first in its `PATH` before enabling GitHub for a screenshot: a synchronization with the `gh` of the machine replaces the seeded suggestions of the inbox with the private pull requests of the user. An empty `GH_CONFIG_DIR` is not enough, as `gh` still finds its token in the keychain.
- Look at the other screenshots when one is taken again, and replace those that show an older interface: nothing tells that an image is out of date.
