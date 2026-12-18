import {
  addLink,
  addLinkInput,
  removeLink,
  removeLinkInput,
  updateLink,
  updateLinkInput,
} from "../actions/links.ts";
import { defineTool, DESTRUCTIVE, IDEMPOTENT, type ToolRegistration } from "./define-tool.ts";

export const linkTools: ToolRegistration[] = [
  defineTool({
    name: "addLink",
    description: "Attach a link to a task.",
    inputSchema: addLinkInput,
    annotations: IDEMPOTENT,
    run: addLink,
  }),
  defineTool({
    name: "updateLink",
    description:
      "Replace the URL of a link of a task, designated by its current URL. The link keeps its place among the links of the task.",
    inputSchema: updateLinkInput,
    annotations: DESTRUCTIVE,
    run: updateLink,
  }),
  defineTool({
    name: "removeLink",
    description: "Remove a link from a task, designated by its URL.",
    inputSchema: removeLinkInput,
    annotations: DESTRUCTIVE,
    run: removeLink,
  }),
];
