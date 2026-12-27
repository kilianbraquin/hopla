---
paths:
  - "packages/backend/src/actions/{projects,tags}.ts"
  - "packages/backend/src/database/schema.ts"
  - "packages/backend/src/api/{project,tag}-routes.ts"
  - "packages/backend/src/mcp/{project,tag}-tools.ts"
  - "packages/backend/tests/{actions,api}/{projects,tags}.test.ts"
---

# Projects and tags

- Keep the positions of the projects, and the ones of the tags, without a gap: a project or a tag is created last, and deleting one closes the gap it leaves.
- Return the tags of a task in the order of the tags, whatever the order they were put on it.
- Keep the order of `PROJECT_COLORS` in `database/schema.ts`: a project created without a color takes the one the fewest projects have, the first of the palette on a tie, and the palette starts with ten colors that are easy to tell apart.
- Delete the tasks of a project in `deleteProject` itself, archived ones included: the foreign key of a task to its project does not delete the task, as a task is not a part of its project.
- Record no change of a task when one of its tags is renamed or deleted: neither is a change to the task, and its modification date does not move.
- Keep the description and the working directories of a project in what the `listProjects` tool returns: they are all that tells an agent which project a piece of work belongs to.
