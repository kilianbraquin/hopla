---
paths:
  - "packages/client/src/components/{new-project-dialog,new-tag-dialog,single-field-dialog}.tsx"
  - "packages/client/src/components/project-*.tsx"
  - "packages/client/src/components/tag-*.tsx"
  - "packages/client/src/pages/{project,tag}-page.tsx"
  - "packages/client/src/lib/{projects,tags}.ts"
---

# Projects and tags

- Tell a name another tag carries, which the backend refuses with a 409 (`DuplicateTagError`), apart from any other failure, where a tag is created as where it is renamed.
