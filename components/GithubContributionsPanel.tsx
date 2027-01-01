"use client";

import { Component, useState, type ErrorInfo, type ReactNode } from "react";
import {
  ContributionSkyline,
  type SkylineStats,
} from "@/components/ContributionSkyline";
import type { ContributionDay } from "@/lib/githubContributions";
import { FAIL_GITHUB_FLAG, useFailFlag } from "@/lib/failFlags";

export type GithubSkylineData = {
  days: ContributionDay[];
  total: number;
  stats: SkylineStats;
};

type GithubContributionsPanelProps = {
  initialData: GithubSkylineData | null;
  idPrefix: string;
  githubHref: string;
};

type BoundaryProps = {
  children: ReactNode;
  resetKey: number;
  onFail: () => void;
};

class SkylineBoundary extends Component<BoundaryProps, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("Contribution skyline failed", error, info.componentStack);
    this.props.onFail();
  }

  componentDidUpdate(prev: BoundaryProps) {
    if (prev.resetKey !== this.props.resetKey && this.state.failed) {
      this.setState({ failed: false });
    }
  }

  render() {
    if (this.state.failed) {
      return null;
    }
    return this.props.children;
  }
}

function GhostGrid() {
  return (
    <div
      aria-hidden="true"
      className="github-ghost-grid"
    />
  );
}

function ContributionsFallback({ onRetry }: { onRetry: () => void }) {
  return (
    <div
      className="relative flex min-h-[220px] flex-col items-center justify-center gap-4 overflow-hidden rounded-[4px] px-4 py-8 text-center"
      data-github-fallback=""
    >
      <GhostGrid />
      <p className="relative z-[1] type-small font-medium text-brand-blue">
        Contributions didn&apos;t load this time.
      </p>
      <button
        type="button"
        onClick={onRetry}
        className="relative z-[1] inline-flex min-h-11 items-center rounded-[4px] border border-cream-3 bg-transparent px-3 type-link text-text-dark transition-colors duration-[400ms] ease-in-out hover:border-text-dark focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[var(--hero-accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-cream-1"
      >
        Try again
      </button>
    </div>
  );
}

/** Skyline, or a calm retry state if the contribution data is missing. */
export function GithubContributionsPanel({
  initialData,
  idPrefix,
  githubHref,
}: GithubContributionsPanelProps) {
  const failGithub = useFailFlag(FAIL_GITHUB_FLAG);
  const [data, setData] = useState(initialData);
  const [failed, setFailed] = useState(!initialData);
  const [resetKey, setResetKey] = useState(0);
  const [forcedFail, setForcedFail] = useState(false);
  if (failGithub && !forcedFail) {
    setForcedFail(true);
    setFailed(true);
  }

  const retry = async () => {
    setFailed(false);
    setResetKey((key) => key + 1);
    try {
      const response = await fetch("/api/github-contributions", {
        cache: "no-store",
      });
      if (!response.ok) {
        setFailed(true);
        return;
      }
      const next = (await response.json()) as GithubSkylineData | null;
      if (!next?.days?.length) {
        setFailed(true);
        return;
      }
      setData(next);
    } catch {
      setFailed(true);
    }
  };

  if (failed || !data) {
    return <ContributionsFallback onRetry={() => void retry()} />;
  }

  return (
    <SkylineBoundary resetKey={resetKey} onFail={() => setFailed(true)}>
      <ContributionSkyline
        days={data.days}
        total={data.total}
        stats={data.stats}
        githubHref={githubHref}
        idPrefix={idPrefix}
      />
    </SkylineBoundary>
  );
}
