export function sliceInGroups<Item>(items: Item[], groupSize: number): Item[][] {
  return Array.from({ length: Math.ceil(items.length / groupSize) }, (_, groupIndex) =>
    items.slice(groupIndex * groupSize, (groupIndex + 1) * groupSize),
  );
}
