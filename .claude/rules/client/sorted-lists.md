---
paths:
  - "packages/client/src/components/sortable-provider.tsx"
  - "packages/client/src/components/layout/sortable-sidebar-menu.tsx"
  - "packages/client/src/components/layout/nav-{projects,tags,counted-entry}.tsx"
  - "packages/client/src/components/settings/settings-working-directories.tsx"
---

# Sorted lists

- Give a sorted list its items and what moving one does through `SortableProvider` in `components/sortable-provider.tsx`, and call `useSortable` of dnd-kit in each item.
- Keep an item a direct child of the element that holds its list: `SortableProvider` keeps the height of the parent of the dragged item while the drag lasts, as WebKit lays that parent out without the placeholder of the item, which scrolls a list near its end back by an item.
- Give the link or the button of an item the `handleRef` of `useSortable`: without a handle, dnd-kit makes the item itself focusable, so each one takes two Tab stops, and Enter opens nothing on the first.
- Tell the role of that link or button in its `aria-roledescription` (`m.sortable_link_role()`): a screen reader says it in place of the role, and dnd-kit writes "draggable" when it is missing, which hides that the row opens something.
- Keep a sorted row movable from the keyboard once it has the focus (Space, the arrows, then Space), and a click on it doing what it did: a working directory still opens its menu.
- Keep `SortableSidebarMenu` unaware of the projects and the tags: it is the sorted menu of the sidebar, which both share.
