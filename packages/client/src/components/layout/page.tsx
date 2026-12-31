import type { ReactNode } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { SelectedTaskDialog } from "@/components/task/task-dialog";

function Page({ children }: { children: ReactNode }) {
  return <div className="mx-auto w-full max-w-5xl p-4 sm:p-6">{children}</div>;
}

// The layout is what scrolls, and it stays from one page to the next: a page would open as far down as
// the previous one was.
function scrollToTopOf(pageColumn: HTMLElement | null) {
  pageColumn?.scrollIntoView();
}

export function PageColumn({ children }: { children: ReactNode }) {
  return (
    <div ref={scrollToTopOf} className="@container/page-column">
      <div className="mx-auto box-content max-w-[42rem] px-4 py-6 @md/page-column:px-6 @xl/page-column:px-8 @xl/page-column:py-10">
        {children}
      </div>
    </div>
  );
}

type PageMessageProps = { className: string; children: ReactNode };

export function PageMessageWithoutTaskDialog({ className, children }: PageMessageProps) {
  return (
    <Page>
      <PageHeader className="mb-3 md:hidden" />
      <p className={className}>{children}</p>
    </Page>
  );
}

export function PageMessage(props: PageMessageProps) {
  return (
    <>
      <PageMessageWithoutTaskDialog {...props} />
      <SelectedTaskDialog />
    </>
  );
}
