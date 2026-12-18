import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { ProjectColorPalette } from "@/components/project-color-palette";
import { ProjectIcon } from "@/components/project-icon";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { type Project, type ProjectColor, updateProject } from "@/lib/api";
import { invalidateDatabaseQueries } from "@/lib/database-queries";
import { m } from "@/paraglide/messages.js";

export function ProjectColorPopover({ project }: { project: Pick<Project, "id" | "color"> }) {
  const [isOpen, setIsOpen] = useState(false);
  const queryClient = useQueryClient();
  const changeColor = useMutation({
    mutationFn: (color: ProjectColor) => updateProject(project.id, { color }),
    onSuccess: () => invalidateDatabaseQueries(queryClient),
    onError: () => toast.error(m.project_update_failed()),
  });
  const color = changeColor.isPending ? changeColor.variables : project.color;
  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger
        aria-label={m.project_color()}
        title={m.project_color()}
        // The padding shows the surface of the button around the icon without moving it.
        className="-m-1 shrink-0 rounded-lg p-1 outline-none hover:bg-muted/50 focus-visible:ring-[3px] focus-visible:ring-ring/50 data-[state=open]:bg-muted/50 [&>svg]:size-6"
      >
        <ProjectIcon project={{ color }} />
      </PopoverTrigger>
      <PopoverContent align="start" className="w-auto p-2">
        <ProjectColorPalette
          color={color}
          onColorChange={(selectedColor) => {
            // The palette gives no color when the selected one is pressed again.
            if (selectedColor !== undefined) {
              changeColor.mutate(selectedColor);
            }
            setIsOpen(false);
          }}
        />
      </PopoverContent>
    </Popover>
  );
}
