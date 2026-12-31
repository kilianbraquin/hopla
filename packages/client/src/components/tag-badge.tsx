import { Badge } from "@/components/ui/badge";
import type { Tag } from "@/lib/api";

export function TagBadge({ tag }: { tag: Pick<Tag, "name"> }) {
  return (
    <Badge variant="outline" className="max-w-full font-normal text-muted-foreground">
      <span className="min-w-0 truncate">{tag.name}</span>
    </Badge>
  );
}
