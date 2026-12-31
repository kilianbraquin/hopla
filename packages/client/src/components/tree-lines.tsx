import { cn } from "cn";

const TREE_LINE_CLASS_NAME = "pointer-events-none absolute left-3 border-l border-tree-line";

// Starts under the pill of the parent task, whose translucent background would let the line show.
export function TreeTrunk() {
  return <span className={cn(TREE_LINE_CLASS_NAME, "top-6.5 bottom-0")} aria-hidden />;
}

// Turns at the middle of the first line of its row, which must be 32px tall.
export function TreeBranch({ isLast }: { isLast: boolean }) {
  return (
    <>
      <span
        className={cn(TREE_LINE_CLASS_NAME, "top-0 h-4 w-4 rounded-bl-lg border-b")}
        aria-hidden
      />
      {!isLast && <span className={cn(TREE_LINE_CLASS_NAME, "inset-y-0")} aria-hidden />}
    </>
  );
}
