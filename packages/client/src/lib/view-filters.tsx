import { IconFolders, IconProgress } from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { useLocation, useSearchParams } from "react-router";
import { NoProjectIcon, ProjectIcon } from "@/components/project-icon";
import { StatusIcon } from "@/components/status-icon";
import { NoTagIcon, TagIcon } from "@/components/tag-icon";
import { TaskProjectLabel } from "@/components/task/task-project-controls";
import { TaskStatusLabel } from "@/components/task/task-status-controls";
import type { TaskListQuery } from "@/lib/api";
import { getProjectValue, parseProjectValue, projectsQueryOptions } from "@/lib/projects";
import { tagsQueryOptions } from "@/lib/tags";
import {
  ACTIVE_STATUSES,
  ARCHIVED_STATUSES,
  parseTaskStatus,
  STATUS_LABELS,
} from "@/lib/task-statuses";
import { m } from "@/paraglide/messages.js";

// A property carries the name of its search param.
export const VIEW_FILTER_PROPERTIES = ["status", "project", "tag"] as const;
export type ViewFilterProperty = (typeof VIEW_FILTER_PROPERTIES)[number];

// A value a view offers to one of its view filters. Its key is what the address holds for it.
export type ViewFilterValue = {
  key: string;
  name: string;
  // Shows the value with its name.
  label: ReactNode;
  // Shows the value among the several ones of a chip, which only counts the values that have none.
  compactLabel?: ReactNode;
};
type ViewFilterOptions = Record<ViewFilterProperty, ViewFilterValue[]>;

// What the user narrows the rows of a view to: the keys of the selected values of each property.
export type ViewFilters = Record<ViewFilterProperty, string[]>;

export type ViewFilterControls = {
  viewFilters: ViewFilters;
  onViewFiltersChange: (viewFilters: ViewFilters) => void;
  options: ViewFilterOptions;
};

type ViewFilterPropertyDefinition = { label: string; icon: ReactNode };

export const VIEW_FILTER_PROPERTY_DEFINITIONS: Record<
  ViewFilterProperty,
  ViewFilterPropertyDefinition
> = {
  status: {
    label: m.label_status(),
    icon: <IconProgress aria-hidden />,
  },
  project: {
    label: m.label_project(),
    icon: <IconFolders aria-hidden />,
  },
  tag: {
    label: m.label_tags(),
    icon: <TagIcon />,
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
      label: <TaskStatusLabel status={status} />,
      compactLabel: <StatusIcon status={status} />,
    })),
    project: (projects.length > 0 ? [null, ...projects] : []).map((project) => ({
      key: getProjectValue(project?.id ?? null),
      name: project?.name ?? m.no_project(),
      label: <TaskProjectLabel project={project} />,
      compactLabel: project === null ? <NoProjectIcon /> : <ProjectIcon project={project} />,
    })),
    tag: (tags.length > 0 ? [null, ...tags] : []).map((tag) => ({
      key: tag === null ? NO_TAG_KEY : String(tag.id),
      name: tag?.name ?? m.no_tag(),
      // Without a compact label: every tag shares one icon, which tells several tags apart no more than their count does.
      label: (
        <>
          {tag === null ? <NoTagIcon /> : <TagIcon className="text-muted-foreground" />}
          <span className="min-w-0 truncate">{tag?.name ?? m.no_tag()}</span>
        </>
      ),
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

const QUERY_SEARCH_PARAM = "query";

// The address holds the query as it is typed: without the space that ends it, the field would lose this space before the next word.
export function useViewQuery() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { pathname } = useLocation();

  // The query is reported after a pause, by when a click can have changed the address without the page being rendered again yet: writing from the rendered address would undo that click.
  function changeQuery(query: string) {
    if (window.location.pathname !== pathname) {
      return;
    }
    const addressSearchParams = new URLSearchParams(window.location.search);
    if (query === "") {
      addressSearchParams.delete(QUERY_SEARCH_PARAM);
    } else {
      addressSearchParams.set(QUERY_SEARCH_PARAM, query);
    }
    setSearchParams(addressSearchParams, { replace: true });
  }

  return { query: searchParams.get(QUERY_SEARCH_PARAM) ?? "", onQueryChange: changeQuery };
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

const ACTIVE_STATUSES_WITHOUT_BACKLOG = ACTIVE_STATUSES.filter((status) => status !== "BACKLOG");

// Any other statuses of the address are left out as a whole, so that no view filter applies without showing.
function readIsBacklogListed(searchParams: URLSearchParams): boolean {
  const addressStatuses = new Set(searchParams.getAll("status"));
  const isBacklogHidden =
    addressStatuses.size === ACTIVE_STATUSES_WITHOUT_BACKLOG.length &&
    ACTIVE_STATUSES_WITHOUT_BACKLOG.every((status) => addressStatuses.has(status));
  return !isBacklogHidden;
}

export function useListedStatuses() {
  const [searchParams, setSearchParams] = useSearchParams();
  const isBacklogListed = readIsBacklogListed(searchParams);

  function toggleBacklog() {
    setSearchParams(
      (currentSearchParams) =>
        withViewFilters(currentSearchParams, {
          status: isBacklogListed ? ACTIVE_STATUSES_WITHOUT_BACKLOG : [],
          project: [],
          tag: [],
        }),
      { replace: true },
    );
  }

  return {
    isBacklogListed,
    listedStatuses: isBacklogListed ? ACTIVE_STATUSES : ACTIVE_STATUSES_WITHOUT_BACKLOG,
    onBacklogToggle: toggleBacklog,
  };
}
