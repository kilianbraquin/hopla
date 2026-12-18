import { IconFolders, IconProgress } from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { useSearchParams } from "react-router";
import { NoProjectIcon, ProjectIcon } from "@/components/project-icon";
import { StatusIcon } from "@/components/status-icon";
import { NoTagIcon, TagIcon } from "@/components/tag-icon";
import { getProjectValue, parseProjectValue } from "@/components/task/task-project-controls";
import { OPEN_STATUSES, parseTaskStatus } from "@/components/task/task-status-controls";
import type { TaskFilters, TaskListQuery, TaskStatus } from "@/lib/api";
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

// The statuses the tasks of a page can have: the page asks the backend for its archived tasks, for its active ones, or for both.
function listOfferedStatuses(archived: boolean | undefined): TaskStatus[] {
  if (archived === undefined) {
    return [...OPEN_STATUSES, ...ARCHIVED_STATUSES];
  }
  return archived ? ARCHIVED_STATUSES : OPEN_STATUSES;
}

const NO_TAG_KEY = "no-tag";

function parseTagKey(tagKey: string): number | null {
  return tagKey === NO_TAG_KEY ? null : Number(tagKey);
}

// The rows of the page of a project share their project, and the ones of the page of a tag carry that tag: neither is offered there. The tasks without a project are offered once there is a project to tell them from, and the tasks without a tag once there is a tag, but on the page of a tag, whose rows all carry one.
function useViewFilterOptions(filters: TaskFilters): ViewFilterOptions | undefined {
  const { data: projects } = useQuery(projectsQueryOptions);
  const { data: tags } = useQuery(tagsQueryOptions);
  if (projects === undefined || tags === undefined) {
    return undefined;
  }
  const areProjectsOffered = filters.projectId === undefined && projects.length > 0;
  const areTasksWithoutTagOffered = filters.tagId === undefined && tags.length > 0;
  return {
    status: listOfferedStatuses(filters.archived).map((status) => ({
      key: status,
      name: STATUS_LABELS[status],
      icon: <StatusIcon status={status} />,
    })),
    project: areProjectsOffered
      ? [null, ...projects].map((project) => ({
          key: getProjectValue(project?.id ?? null),
          name: project?.name ?? m.no_project(),
          icon: project === null ? <NoProjectIcon /> : <ProjectIcon project={project} />,
        }))
      : [],
    tag: [
      ...(areTasksWithoutTagOffered ? [null] : []),
      ...tags.filter((tag) => tag.id !== filters.tagId),
    ].map((tag) => ({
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
export function useViewFilterControls(filters: TaskFilters): ViewFilterControls | undefined {
  const [searchParams, setSearchParams] = useSearchParams();
  const options = useViewFilterOptions(filters);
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
