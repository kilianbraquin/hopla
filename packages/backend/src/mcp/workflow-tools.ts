import { z } from "zod";
import { defineTool, READ_ONLY, type ToolRegistration } from "./define-tool.ts";
import { SETUP_WORKFLOW_TEXT } from "./setup-workflow-text.ts";

export const workflowTools: ToolRegistration[] = [
  defineTool({
    name: "setupWorkflow",
    description:
      "Set up, or change, how you track the user's work in Hopla (their Hopla workflow). Returns a guide: the workflow to propose to the user, how to write the one they agree to in your instructions, and how to create their first projects and tasks when Hopla has no project. Follow the guide in this session. Call it only when the user asks for it, never on your own.",
    inputSchema: z.strictObject({}),
    annotations: READ_ONLY,
    run: () => SETUP_WORKFLOW_TEXT,
  }),
];
