import { Component, type ReactNode } from "react";
import { PageMessage } from "@/components/layout/page";
import { m } from "@/paraglide/messages.js";

type PageErrorBoundaryState = { hasFailed: boolean };

export class PageErrorBoundary extends Component<{ children: ReactNode }, PageErrorBoundaryState> {
  state: PageErrorBoundaryState = { hasFailed: false };

  static getDerivedStateFromError(): PageErrorBoundaryState {
    return { hasFailed: true };
  }

  render() {
    if (this.state.hasFailed) {
      return <PageMessage className="text-destructive">{m.page_display_failed()}</PageMessage>;
    }
    return this.props.children;
  }
}
