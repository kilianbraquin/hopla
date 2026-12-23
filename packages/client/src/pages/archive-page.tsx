import { PageTitle } from "@/components/layout/page-header";
import { ArchivedTaskList } from "@/components/task/task-list";
import { ARCHIVE_PAGE } from "@/lib/archive-page";

export function ArchivePage() {
  return (
    <ArchivedTaskList title={<PageTitle title={ARCHIVE_PAGE.title} icon={ARCHIVE_PAGE.icon} />} />
  );
}
