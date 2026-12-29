"use client";

import { Component, type ReactNode } from "react";
import { errorCode, logBoundaryError, type BoundaryUnit } from "@/lib/log-boundary-error";

const WHAT_FAILED: Readonly<Record<BoundaryUnit, string>> = {
  content: "This page",
  quiz: "The questions",
  progress: "The progress display",
  "progress-file": "The progress file tools",
  offline: "The offline status",
};

interface Props {
  readonly unit: BoundaryUnit;
  readonly children: ReactNode;
}

/**
 * One unit's safety net. When something inside it throws, it shows what
 * stopped and logs the unit, route and error code. The rest of the page
 * keeps working. It never shows stale or made-up content in place of the failure.
 */
export class UnitErrorBoundary extends Component<Props, { readonly failed: boolean }> {
  override state = { failed: false };

  static getDerivedStateFromError(): { failed: boolean } {
    return { failed: true };
  }

  override componentDidCatch(error: unknown): void {
    logBoundaryError(this.props.unit, errorCode(error));
  }

  override render(): ReactNode {
    if (!this.state.failed) return this.props.children;
    return (
      <div role="alert" className="notice unit-failure">
        <p>{WHAT_FAILED[this.props.unit]} stopped working. The rest of the course still works. Reload the page to try again.</p>
      </div>
    );
  }
}
