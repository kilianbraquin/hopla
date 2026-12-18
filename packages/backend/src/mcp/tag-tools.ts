import { z } from "zod";
import {
  assignTag,
  assignTagInput,
  createTag,
  createTagInput,
  listTags,
  renameTag,
  renameTagInput,
  unassignTag,
  unassignTagInput,
} from "../actions/tags.ts";
import {
  defineTool,
  DESTRUCTIVE_AND_IDEMPOTENT,
  IDEMPOTENT,
  READ_ONLY,
  type ToolRegistration,
} from "./define-tool.ts";

export const tagTools: ToolRegistration[] = [
  defineTool({
    name: "createTag",
    description:
      "Create a tag, a label that gathers tasks across projects. A tag must exist before it is put on a task, and no two tags have the same name: listTags lists the existing ones. Returns the id of the new tag.",
    inputSchema: createTagInput,
    run: (database, input) => ({ tagId: createTag(database, input) }),
  }),
  defineTool({
    name: "renameTag",
    description: "Change the name of a tag. The tasks that carry it keep it.",
    inputSchema: renameTagInput,
    annotations: DESTRUCTIVE_AND_IDEMPOTENT,
    run: renameTag,
  }),
  defineTool({
    name: "listTags",
    description: "List the tags, with their id and name.",
    inputSchema: z.strictObject({}),
    annotations: READ_ONLY,
    run: listTags,
  }),
  defineTool({
    name: "assignTag",
    description:
      "Put an existing tag on a task. A task carries any number of tags: the ones it had are kept.",
    inputSchema: assignTagInput,
    annotations: IDEMPOTENT,
    run: assignTag,
  }),
  defineTool({
    name: "unassignTag",
    description: "Take a tag off a task. The tag itself is kept.",
    inputSchema: unassignTagInput,
    annotations: IDEMPOTENT,
    run: unassignTag,
  }),
];
