import { z } from "zod";
import { defineTool, READ_ONLY, type ToolRegistration } from "./define-tool.ts";
import { SETUP_WORKFLOW_PROMPT } from "./setup-workflow-prompt.ts";

export const workflowTools: ToolRegistration[] = [
  defineTool({
    name: "setupWorkflow",
    description:
      "Set up, or change, how you track the user's work in Hopla (their Hopla workflow). Returns the questions to ask the user and how to write their answers to your instructions: follow them in this session. Call it only when the user asks for it, never on your own.",
    inputSchema: z.strictObject({}),
    annotations: READ_ONLY,
    run: () => SETUP_WORKFLOW_PROMPT,
  }),
];
