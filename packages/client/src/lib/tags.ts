import { queryOptions, useQuery } from "@tanstack/react-query";
import { fetchTags, type Tag } from "@/lib/api";

export const tagsQueryOptions = queryOptions({ queryKey: ["tags"], queryFn: fetchTags });

export function useTags(): Tag[] {
  const { data: tags = [] } = useQuery(tagsQueryOptions);
  return tags;
}
