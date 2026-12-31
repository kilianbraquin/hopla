import { IconChevronDown } from "@tabler/icons-react";
import { cn } from "cn";
import { useRef, useState } from "react";
import { TagBadge } from "@/components/tag-badge";
import {
  NO_CLOSING_ANIMATION_CLASS_NAME,
  PROPERTY_TRIGGER_CLASS_NAME,
  TaskPropertyPlaceholder,
  TaskPropertyTriggerIcon,
} from "@/components/task/task-property-trigger";
import { TaskTagOptions, useTaskTagControls } from "@/components/task/task-tag-controls";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { TaskDetails } from "@/lib/api";
import { m } from "@/paraglide/messages.js";

export function TaskTags({ task }: { task: Pick<TaskDetails, "id" | "tags"> }) {
  const { tags, isTagAssigned, toggleTag } = useTaskTagControls(task);
  const trigger = useRef<HTMLButtonElement>(null);
  // The menu is placed by its trigger, which keeps its height while a tag adds or removes a line:
  // the option under the pointer would move, and the next click would toggle another tag.
  const [triggerHeightAtOpening, setTriggerHeightAtOpening] = useState<number>();
  const assignedTags = tags.filter((tag) => isTagAssigned(tag.id));
  const hasTags = assignedTags.length > 0;

  return (
    <DropdownMenu
      onOpenChange={(open) =>
        setTriggerHeightAtOpening(open ? trigger.current?.offsetHeight : undefined)
      }
    >
      <DropdownMenuTrigger
        ref={trigger}
        aria-label={
          hasTags
            ? m.tags_edit_current({ tags: assignedTags.map((tag) => tag.name).join(", ") })
            : undefined
        }
        className={cn(PROPERTY_TRIGGER_CLASS_NAME, "items-start data-[state=open]:overflow-hidden")}
        style={{ height: triggerHeightAtOpening }}
      >
        {hasTags ? (
          <>
            <span className="flex min-w-0 flex-wrap gap-1.5">
              {assignedTags.map((tag) => (
                <TagBadge key={tag.id} tag={tag} />
              ))}
            </span>
            <TaskPropertyTriggerIcon Icon={IconChevronDown} className="mt-0.5" />
          </>
        ) : (
          <TaskPropertyPlaceholder>{m.tag_add()}</TaskPropertyPlaceholder>
        )}
      </DropdownMenuTrigger>
      <DropdownMenuContent className={NO_CLOSING_ANIMATION_CLASS_NAME}>
        <TaskTagOptions
          tags={tags}
          isTagAssigned={isTagAssigned}
          onTagToggle={toggleTag}
          CheckboxItem={DropdownMenuCheckboxItem}
        />
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
