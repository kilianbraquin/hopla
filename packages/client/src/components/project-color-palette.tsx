import { ProjectIcon } from "@/components/project-icon";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import type { ProjectColor } from "@/lib/api";
import { m } from "@/paraglide/messages.js";

// The colors follow the color wheel, which puts each one next to the ones it could be taken for.
const PROJECT_COLOR_LABELS: Record<ProjectColor, string> = {
  rose: m.project_color_rose(),
  pink: m.project_color_pink(),
  fuchsia: m.project_color_fuchsia(),
  purple: m.project_color_purple(),
  violet: m.project_color_violet(),
  indigo: m.project_color_indigo(),
  blue: m.project_color_blue(),
  sky: m.project_color_sky(),
  cyan: m.project_color_cyan(),
  teal: m.project_color_teal(),
  emerald: m.project_color_emerald(),
  green: m.project_color_green(),
  lime: m.project_color_lime(),
  yellow: m.project_color_yellow(),
  amber: m.project_color_amber(),
  orange: m.project_color_orange(),
};

function isProjectColor(value: string): value is ProjectColor {
  return Object.hasOwn(PROJECT_COLOR_LABELS, value);
}

const PROJECT_COLORS = Object.keys(PROJECT_COLOR_LABELS).filter(isProjectColor);

export function ProjectColorPalette({
  color,
  onColorChange,
}: {
  color: ProjectColor;
  onColorChange: (color: ProjectColor | undefined) => void;
}) {
  return (
    <ToggleGroup
      type="single"
      size="sm"
      spacing={0.5}
      value={color}
      // The group gives an empty value when the selected color is pressed again.
      onValueChange={(selectedValue) =>
        onColorChange(isProjectColor(selectedValue) ? selectedValue : undefined)
      }
      aria-label={m.project_color()}
      className="grid grid-cols-8"
    >
      {PROJECT_COLORS.map((paletteColor) => (
        <ToggleGroupItem
          key={paletteColor}
          value={paletteColor}
          aria-label={PROJECT_COLOR_LABELS[paletteColor]}
          title={PROJECT_COLOR_LABELS[paletteColor]}
          className="px-0 data-[state=on]:ring-1 data-[state=on]:ring-foreground/40 data-[state=on]:ring-inset"
        >
          <ProjectIcon project={{ color: paletteColor }} />
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}
