import { IconChevronLeft, IconChevronRight, IconFilter } from "@tabler/icons-react";
import { type Ref, useState } from "react";
import { TaskListMenu } from "@/components/task/task-list-menu";
import {
  DropdownMenuCheckboxItem,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { keepMenuOpenOnSelect } from "@/lib/menu";
import {
  listSelectedValues,
  VIEW_FILTER_PROPERTIES,
  VIEW_FILTER_PROPERTY_DEFINITIONS,
  type ViewFilterControls,
  type ViewFilterProperty,
} from "@/lib/view-filters";
import { m } from "@/paraglide/messages.js";

function focusOnMount(element: HTMLElement | null) {
  element?.focus();
}

// The icons of a row stand on the line of its label, not halfway down its two lines.
const LABEL_LINE_ICON_CLASS_NAME = "flex h-5 items-center";

// Opens its values in place of the rows: a submenu has no room next to the menu on a narrow screen.
function TaskFilterPropertyRow({
  ref,
  property,
  selectedValueNames,
  onOpen,
}: {
  ref: Ref<HTMLDivElement> | undefined;
  property: ViewFilterProperty;
  selectedValueNames: string[];
  onOpen: () => void;
}) {
  const { icon, label } = VIEW_FILTER_PROPERTY_DEFINITIONS[property];
  const selectedNames = selectedValueNames.join(", ");

  function openValues(selectEvent: Event) {
    keepMenuOpenOnSelect(selectEvent);
    onOpen();
  }

  return (
    <DropdownMenuItem ref={ref} onSelect={openValues} className="items-start">
      <span className={LABEL_LINE_ICON_CLASS_NAME}>{icon}</span>
      <span className="flex min-w-0 flex-1 flex-col">
        {label}
        <span title={selectedNames} className="truncate text-xs text-muted-foreground">
          {selectedNames === "" ? m.task_list_filter_any() : selectedNames}
        </span>
      </span>
      <span className={LABEL_LINE_ICON_CLASS_NAME}>
        <IconChevronRight aria-hidden />
      </span>
    </DropdownMenuItem>
  );
}

function toggleKey(keys: string[], toggledKey: string): string[] {
  return keys.includes(toggledKey)
    ? keys.filter((key) => key !== toggledKey)
    : [...keys, toggledKey];
}

function TaskFilterPropertyValues({
  property,
  controls,
  onClose,
}: {
  property: ViewFilterProperty;
  controls: ViewFilterControls;
  onClose: () => void;
}) {
  const { viewFilters, onViewFiltersChange, options } = controls;
  const selectedKeys = viewFilters[property];

  function closeValues(selectEvent: Event) {
    keepMenuOpenOnSelect(selectEvent);
    onClose();
  }

  return (
    <>
      <DropdownMenuItem ref={focusOnMount} onSelect={closeValues}>
        <IconChevronLeft aria-hidden />
        {VIEW_FILTER_PROPERTY_DEFINITIONS[property].label}
      </DropdownMenuItem>
      <DropdownMenuSeparator />
      {options[property].map((value) => (
        <DropdownMenuCheckboxItem
          key={value.key}
          checked={selectedKeys.includes(value.key)}
          onCheckedChange={() =>
            onViewFiltersChange({ ...viewFilters, [property]: toggleKey(selectedKeys, value.key) })
          }
          onSelect={keepMenuOpenOnSelect}
        >
          {value.icon}
          <span className="min-w-0 truncate">{value.name}</span>
        </DropdownMenuCheckboxItem>
      ))}
    </>
  );
}

function TaskFilterMenuItems({ controls }: { controls: ViewFilterControls }) {
  const [openProperty, setOpenProperty] = useState<ViewFilterProperty | null>(null);
  const [lastOpenProperty, setLastOpenProperty] = useState<ViewFilterProperty | null>(null);

  function openValues(property: ViewFilterProperty) {
    setOpenProperty(property);
    setLastOpenProperty(property);
  }

  if (openProperty !== null) {
    return (
      <TaskFilterPropertyValues
        property={openProperty}
        controls={controls}
        onClose={() => setOpenProperty(null)}
      />
    );
  }

  return VIEW_FILTER_PROPERTIES.map((property) => {
    if (controls.options[property].length === 0) {
      return null;
    }
    return (
      <TaskFilterPropertyRow
        key={property}
        ref={property === lastOpenProperty ? focusOnMount : undefined}
        property={property}
        selectedValueNames={listSelectedValues(property, controls).map((value) => value.name)}
        onOpen={() => openValues(property)}
      />
    );
  });
}

export function TaskFilterMenu({ controls }: { controls: ViewFilterControls }) {
  return (
    <TaskListMenu icon={<IconFilter aria-hidden />} label={m.task_list_filter()}>
      {/* One width, so that neither opening the values of a property nor selecting one resizes the menu. */}
      <div className="w-64">
        <TaskFilterMenuItems controls={controls} />
      </div>
    </TaskListMenu>
  );
}
