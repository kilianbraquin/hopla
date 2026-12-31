import { IconX } from "@tabler/icons-react";
import { cn } from "cn";
import { Fragment } from "react";
import {
  hasViewFilters,
  listSelectedValues,
  VIEW_FILTER_PROPERTIES,
  VIEW_FILTER_PROPERTY_DEFINITIONS,
  type ViewFilterControls,
  type ViewFilterProperty,
  type ViewFilterValue,
} from "@/lib/view-filters";
import { m } from "@/paraglide/messages.js";

const ICON_AND_PILL_SIZE_CLASS_NAME =
  "[&_svg]:size-3.5 [&_svg]:shrink-0 **:data-[slot=task-status-pill]:h-4.5 **:data-[slot=task-status-pill]:text-[11px] **:data-[slot=task-status-pill]:leading-4.5";

function TaskFilterChipCompactLabels({ values }: { values: ViewFilterValue[] }) {
  const names = values.map((value) => value.name).join(", ");
  return (
    <span title={names} className="flex min-w-0">
      <span
        aria-hidden
        className="flex min-w-0 items-center gap-0.5 overflow-hidden has-data-[slot=task-status-pill]:gap-1"
      >
        {values.map((value) => (
          <Fragment key={value.key}>{value.compactLabel}</Fragment>
        ))}
      </span>
      <span className="sr-only">{names}</span>
    </span>
  );
}

function TaskFilterChip({
  property,
  controls,
}: {
  property: ViewFilterProperty;
  controls: ViewFilterControls;
}) {
  const selectedValues = listSelectedValues(property, controls);
  const [firstValue, ...otherValues] = selectedValues;
  if (firstValue === undefined) {
    return null;
  }
  const { label } = VIEW_FILTER_PROPERTY_DEFINITIONS[property];
  const everySelectedValueHasCompactLabel = selectedValues.every(
    (value) => value.compactLabel !== undefined,
  );

  function removeFilter() {
    controls.onViewFiltersChange({ ...controls.viewFilters, [property]: [] });
  }

  return (
    <span className="inline-flex h-7 max-w-full items-center overflow-hidden rounded-md bg-input/30 text-xs ring-1 ring-border ring-inset">
      <span className={cn("flex min-w-0 items-center gap-1.5 px-2", ICON_AND_PILL_SIZE_CLASS_NAME)}>
        <span className="shrink-0 text-muted-foreground">{label}</span>
        {otherValues.length > 0 && everySelectedValueHasCompactLabel ? (
          <TaskFilterChipCompactLabels values={selectedValues} />
        ) : (
          <>
            {firstValue.label}
            {otherValues.length > 0 && (
              <span
                title={otherValues.map((value) => value.name).join(", ")}
                className="shrink-0 text-muted-foreground"
              >
                +{otherValues.length}
              </span>
            )}
          </>
        )}
      </span>
      {/* The ring of the focused button is drawn inside the chip, which clips what overflows it. */}
      <button
        type="button"
        aria-label={m.task_list_filter_remove({ property: label })}
        onClick={removeFilter}
        className="flex h-full shrink-0 items-center border-l px-2 text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:bg-muted focus-visible:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:ring-inset"
      >
        <IconX className="size-3.5" aria-hidden />
      </button>
    </span>
  );
}

export function TaskFilterChips({ controls }: { controls: ViewFilterControls }) {
  if (!hasViewFilters(controls.viewFilters)) {
    return null;
  }

  return (
    <div
      role="group"
      aria-label={m.task_list_filters()}
      className="flex flex-wrap items-center gap-2"
    >
      {VIEW_FILTER_PROPERTIES.map((property) => (
        <TaskFilterChip key={property} property={property} controls={controls} />
      ))}
    </div>
  );
}
