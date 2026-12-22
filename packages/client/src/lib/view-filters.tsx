import { IconFolders, IconProgress } from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { useSearchParams } from "react-router";
import { NoProjectIcon, ProjectIcon } from "@/components/project-icon";
import { StatusIcon } from "@/components/status-icon";
import { NoTagIcon, TagIcon } from "@/components/tag-icon";
import { getProjectValue, parseProjectValue } from "@/components/task/task-project-controls";
import { parseTaskStatus } from "@/components/task/task-status-controls";
import type { TaskListQuery, TaskStatus } from "@/lib/api";
import { ARCHIVED_STATUSES, STATUS_LABELS } from "@/lib/format";
import { projectsQueryOptions } from "@/lib/projects";
import { tagsQueryOptions } from "@/lib/tags";
import { m } from "@/paraglide/messages.js";

// A property carries the name of its search param.
export const VIEW_FILTER_PROPERTIES = ["status", "project", "tag"] as const;
export type ViewFilterProperty = (typeof VIEW_FILTER_PROPERTIES)[number];

// A value a view offers to one of its view filters. Its key is what the address holds for it.
export type ViewFilterValue = { key: string; name: string; icon: ReactNode };
type ViewFilterOptions = Record<ViewFilterProperty, ViewFilterValue[]>;

// What the user narrows the rows of a view to: the keys of the selected values of each property.
export type ViewFilters = Record<ViewFilterProperty, string[]>;

export type ViewFilterControls = {
  viewFilters: ViewFilters;
  onViewFiltersChange: (viewFilters: ViewFilters) => void;
  options: ViewFilterOptions;
};

type ViewFilterPropertyDefinition = {
  label: string;
  icon: ReactNode;
  // Every tag shares one icon, which tells several tags apart no more than their count does.
  hasIconPerValue: boolean;
};

export const VIEW_FILTER_PROPERTY_DEFINITIONS: Record<
  ViewFilterProperty,
  ViewFilterPropertyDefinition
> = {
  status: {
    label: m.label_status(),
    icon: <IconProgress aria-hidden />,
    hasIconPerValue: true,
  },
  project: {
    label: m.label_project(),
    icon: <IconFolders aria-hidden />,
    hasIconPerValue: true,
  },
  tag: {
    label: m.label_tags(),
    icon: <TagIcon />,
    hasIconPerValue: false,
  },
};

const NO_TAG_KEY = "no-tag";

function parseTagKey(tagKey: string): number | null {
  return tagKey === NO_TAG_KEY ? null : Number(tagKey);
}

// The tasks without a project are offered once there is a project to tell them from, and the tasks without a tag once there is a tag.
function useViewFilterOptions(): ViewFilterOptions | undefined {
  const { data: projects } = useQuery(projectsQueryOptions);
  const { data: tags } = useQuery(tagsQueryOptions);
  if (projects === undefined || tags === undefined) {
    return undefined;
  }
  return {
    status: ARCHIVED_STATUSES.map((status) => ({
      key: status,
      name: STATUS_LABELS[status],
      icon: <StatusIcon status={status} />,
    })),
    project: (projects.length > 0 ? [null, ...projects] : []).map((project) => ({
      key: getProjectValue(project?.id ?? null),
      name: project?.name ?? m.no_project(),
      icon: project === null ? <NoProjectIcon /> : <ProjectIcon project={project} />,
    })),
    tag: (tags.length > 0 ? [null, ...tags] : []).map((tag) => ({
      key: tag === null ? NO_TAG_KEY : String(tag.id),
      name: tag?.name ?? m.no_tag(),
      icon: tag === null ? <NoTagIcon /> : <TagIcon className="text-muted-foreground" />,
    })),
  };
}

// A key of the address that the view does not offer is left out, so that no view filter applies without showing.
function readViewFilters(searchParams: URLSearchParams, options: ViewFilterOptions): ViewFilters {
  function readOfferedKeys(property: ViewFilterProperty): string[] {
    const addressKeys = searchParams.getAll(property);
    return options[property].map((value) => value.key).filter((key) => addressKeys.includes(key));
  }

  return {
    status: readOfferedKeys("status"),
    project: readOfferedKeys("project"),
    tag: readOfferedKeys("tag"),
  };
}

function withViewFilters(searchParams: URLSearchParams, viewFilters: ViewFilters): URLSearchParams {
  const filteredSearchParams = new URLSearchParams(searchParams);
  for (const property of VIEW_FILTER_PROPERTIES) {
    filteredSearchParams.delete(property);
    for (const key of viewFilters[property]) {
      filteredSearchParams.append(property, key);
    }
  }
  return filteredSearchParams;
}

// The view filters are held by the address of their view, so that a reload keeps them. They are unknown until what the view offers to them is loaded.
export function useViewFilterControls(): ViewFilterControls | undefined {
  const [searchParams, setSearchParams] = useSearchParams();
  const options = useViewFilterOptions();
  if (options === undefined) {
    return undefined;
  }

  function changeViewFilters(viewFilters: ViewFilters) {
    setSearchParams((currentSearchParams) => withViewFilters(currentSearchParams, viewFilters), {
      replace: true,
    });
  }

  return {
    viewFilters: readViewFilters(searchParams, options),
    onViewFiltersChange: changeViewFilters,
    options,
  };
}

export function listSelectedValues(
  property: ViewFilterProperty,
  { viewFilters, options }: ViewFilterControls,
): ViewFilterValue[] {
  return options[property].filter((value) => viewFilters[property].includes(value.key));
}

export function hasViewFilters(viewFilters: ViewFilters): boolean {
  return VIEW_FILTER_PROPERTIES.some((property) => viewFilters[property].length > 0);
}

export function toTaskListQuery(
  viewFilters: ViewFilters,
): Pick<TaskListQuery, "anyOfStatuses" | "anyOfProjectIds" | "anyOfTagIds"> {
  return {
    anyOfStatuses: viewFilters.status.map(parseTaskStatus),
    anyOfProjectIds: viewFilters.project.map(parseProjectValue),
    anyOfTagIds: viewFilters.tag.map(parseTagKey),
  };
}

// From the most urgent one, the order the sorting by status lists them in.
export const ACTIVE_STATUSES_BY_URGENCY = [
  "IN_PROGRESS",
  "TODO",
  "BACKLOG",
] as const satisfies TaskStatus[];
export type ActiveTaskStatus = (typeof ACTIVE_STATUSES_BY_URGENCY)[number];

const LEAST_URGENT_STATUS: ActiveTaskStatus = "BACKLOG";

function listStatusesDownTo(lastStatus: ActiveTaskStatus): ActiveTaskStatus[] {
  return ACTIVE_STATUSES_BY_URGENCY.slice(0, ACTIVE_STATUSES_BY_URGENCY.indexOf(lastStatus) + 1);
}

function areSameStatuses(statuses: string[], otherStatuses: string[]): boolean {
  return (
    statuses.length === otherStatuses.length &&
    statuses.every((status) => otherStatuses.includes(status))
  );
}

// Statuses of the address that a view cannot show as listed are left out as a whole, so that no view filter applies without showing.
function readLastListedStatus(searchParams: URLSearchParams): ActiveTaskStatus {
  const addressStatuses = searchParams.getAll("status");
  return (
    ACTIVE_STATUSES_BY_URGENCY.find((status) =>
      areSameStatuses(listStatusesDownTo(status), addressStatuses),
    ) ?? LEAST_URGENT_STATUS
  );
}

function withLastListedStatus(
  searchParams: URLSearchParams,
  lastListedStatus: ActiveTaskStatus,
): URLSearchParams {
  const filteredSearchParams = new URLSearchParams(searchParams);
  filteredSearchParams.delete("status");
  if (lastListedStatus !== LEAST_URGENT_STATUS) {
    for (const status of listStatusesDownTo(lastListedStatus)) {
      filteredSearchParams.append("status", status);
    }
  }
  return filteredSearchParams;
}

// A view of active tasks lists them down to one of their statuses, and lists them all without a status in its address.
export function useListedStatuses() {
  const [searchParams, setSearchParams] = useSearchParams();
  const lastListedStatus = readLastListedStatus(searchParams);

  function changeLastListedStatus(selectedStatus: ActiveTaskStatus) {
    setSearchParams(
      (currentSearchParams) => withLastListedStatus(currentSearchParams, selectedStatus),
      { replace: true },
    );
  }

  return {
    listedStatuses: listStatusesDownTo(lastListedStatus),
    lastListedStatus,
    onLastListedStatusChange: changeLastListedStatus,
  };
}
