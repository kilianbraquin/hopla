import { cn } from "cn";
import type { ComponentProps } from "react";
import { ENLARGED_TOUCH_TARGET_CLASS_NAME } from "@/components/inbox/inbox-ignore-task-suggestion-button";
import { TaskProjectLabel } from "@/components/task/task-project-controls";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { RowElementProps } from "@/lib/inbox-task-suggestion-focus";
import { useProjects } from "@/lib/projects";
import { m } from "@/paraglide/messages.js";

function CreateButton(props: ComponentProps<typeof Button>) {
  return (
    <Button
      variant="secondary"
      size="xs"
      // The target of a touch is no wider than the button, as another one is next to it.
      className={cn(ENLARGED_TOUCH_TARGET_CLASS_NAME, "px-2.5 before:inset-x-0")}
      {...props}
    >
      {m.action_create()}
    </Button>
  );
}

export function CreateSuggestedTaskButton({
  onCreate,
  ...rowElementProps
}: {
  onCreate: (projectId?: number) => void;
} & RowElementProps) {
  const projects = useProjects();

  if (projects.length === 0) {
    return <CreateButton {...rowElementProps} onClick={() => onCreate()} />;
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <CreateButton {...rowElementProps} />
      </DropdownMenuTrigger>
      {/* The row can leave while the list closes, before Radix gives the focus back to the button. */}
      <DropdownMenuContent
        align="end"
        className="w-auto max-w-72"
        onFocus={rowElementProps.onFocus}
      >
        <DropdownMenuItem onSelect={() => onCreate()}>
          <TaskProjectLabel project={null} />
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        {projects.map((project) => (
          <DropdownMenuItem key={project.id} onSelect={() => onCreate(project.id)}>
            <TaskProjectLabel project={project} />
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
