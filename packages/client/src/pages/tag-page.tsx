import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useParams } from "react-router";
import { toast } from "sonner";
import { PageMessage } from "@/components/layout/page";
import { EditablePageTitle } from "@/components/layout/page-header";
import { TagIcon } from "@/components/tag-icon";
import { TaskList } from "@/components/task/task-list";
import { DuplicateTagError, renameTag, type Tag } from "@/lib/api";
import { invalidateDatabaseQueries } from "@/lib/database-queries";
import { tagsQueryOptions } from "@/lib/tags";
import { m } from "@/paraglide/messages.js";

function TagPageTitle({ tag }: { tag: Pick<Tag, "id" | "name"> }) {
  const queryClient = useQueryClient();
  const rename = useMutation({
    mutationFn: (name: string) => renameTag(tag.id, name),
    onSuccess: () => invalidateDatabaseQueries(queryClient),
    onError: (error) =>
      toast.error(error instanceof DuplicateTagError ? m.tag_duplicate() : m.tag_rename_failed()),
  });
  return (
    <EditablePageTitle
      title={rename.isPending ? rename.variables : tag.name}
      icon={<TagIcon className="text-muted-foreground" />}
      label={m.tag_name()}
      onSave={(name) => rename.mutate(name)}
    />
  );
}

export function TagPage() {
  const { tagId } = useParams();
  const { data: tags, error } = useQuery(tagsQueryOptions);

  if (error !== null) {
    return <PageMessage className="text-destructive">{m.tag_load_failed()}</PageMessage>;
  }
  if (tags === undefined) {
    return null;
  }

  const tag = tags.find((candidate) => String(candidate.id) === tagId);
  if (tag === undefined) {
    return <PageMessage className="text-muted-foreground">{m.tag_not_found()}</PageMessage>;
  }

  return (
    <TaskList
      view="tag"
      filters={{ tagId: tag.id, archived: false }}
      title={<TagPageTitle key={tag.id} tag={tag} />}
    />
  );
}
