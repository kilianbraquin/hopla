import { PageTitle } from "@/components/layout/page-header";
import { TaskList } from "@/components/task/task-list";
import { ARCHIVE_PAGE } from "@/lib/archive-page";

export function ArchivePage() {
  return (
    <TaskList
      view="archive"
      filters={{ archived: true }}
      title={<PageTitle title={ARCHIVE_PAGE.title} icon={ARCHIVE_PAGE.icon} />}
    />
  );
}
