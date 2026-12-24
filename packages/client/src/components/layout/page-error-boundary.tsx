import { Component, type ReactNode } from "react";
import { PageMessageWithoutTaskDialog } from "@/components/layout/page";
import { m } from "@/paraglide/messages.js";

type PageErrorBoundaryState = { hasFailed: boolean };

export class PageErrorBoundary extends Component<{ children: ReactNode }, PageErrorBoundaryState> {
  state: PageErrorBoundaryState = { hasFailed: false };

  static getDerivedStateFromError(): PageErrorBoundaryState {
    return { hasFailed: true };
  }

  render() {
    if (this.state.hasFailed) {
      // The dialog of the selected task can be what failed: showing it again would fail outside of
      // the boundary, and leave the application blank.
      return (
        <PageMessageWithoutTaskDialog className="text-destructive">
          {m.page_display_failed()}
        </PageMessageWithoutTaskDialog>
      );
    }
    return this.props.children;
  }
}
