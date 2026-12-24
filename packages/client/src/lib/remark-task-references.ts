import { formatTaskReference, taskPath } from "@/lib/task-reference";

type MarkdownNode = {
  type: string;
  value?: string;
  url?: string;
  children?: MarkdownNode[];
};

const TASK_REFERENCE = /(?<![\p{L}\p{N}])hopla#(\d+)(?![\p{L}\p{N}])/iu;

const LINK_NODE_TYPES = new Set(["link", "linkReference"]);

function linkToTask(taskId: number): MarkdownNode {
  return {
    type: "link",
    url: taskPath(taskId),
    children: [{ type: "text", value: formatTaskReference(taskId) }],
  };
}

function splitAtTaskReferences(text: string): MarkdownNode[] {
  // Splitting on a pattern with one capturing group alternates the text around the references and the ids they capture.
  return text.split(TASK_REFERENCE).flatMap((part, index) => {
    const isTaskId = index % 2 === 1;
    if (isTaskId) {
      return [linkToTask(Number(part))];
    }
    return part === "" ? [] : [{ type: "text", value: part }];
  });
}

function linkTaskReferences(node: MarkdownNode): void {
  if (node.children === undefined || LINK_NODE_TYPES.has(node.type)) {
    return;
  }
  node.children = node.children.flatMap((child) => {
    if (child.type === "text" && child.value !== undefined) {
      return splitAtTaskReferences(child.value);
    }
    linkTaskReferences(child);
    return [child];
  });
}

export function remarkTaskReferences() {
  return linkTaskReferences;
}
