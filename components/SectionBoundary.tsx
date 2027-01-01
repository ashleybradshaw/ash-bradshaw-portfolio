"use client";

import { Component, type ErrorInfo, type ReactNode } from "react";

type SectionBoundaryProps = {
  children: ReactNode;
  /** Short calm line shown if this section throws. */
  message?: string;
};

type SectionBoundaryState = {
  failed: boolean;
  resetKey: number;
};

/**
 * Client error boundary for one independent section. A failure here stays
 * inside the section, so the rest of the page can keep rendering.
 */
export class SectionBoundary extends Component<
  SectionBoundaryProps,
  SectionBoundaryState
> {
  state: SectionBoundaryState = { failed: false, resetKey: 0 };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("Section failed", error, info.componentStack);
  }

  reset = () => {
    this.setState((state) => ({
      failed: false,
      resetKey: state.resetKey + 1,
    }));
  };

  render() {
    if (this.state.failed) {
      return (
        <div
          role="status"
          className="flex min-h-40 w-full flex-col items-center justify-center gap-4 rounded-[4px] border border-cream-3 bg-cream-2 px-6 py-10 text-center"
        >
          <p className="type-small text-text-dark">
            {this.props.message ?? "This section could not load."}
          </p>
          <button
            type="button"
            onClick={this.reset}
            className="inline-flex min-h-11 items-center rounded-[4px] border border-cream-3 bg-transparent px-3 type-link text-text-dark transition-colors duration-[400ms] ease-in-out hover:border-text-dark focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[var(--hero-accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-cream-1"
          >
            Try again
          </button>
        </div>
      );
    }

    return <div key={this.state.resetKey}>{this.props.children}</div>;
  }
}
