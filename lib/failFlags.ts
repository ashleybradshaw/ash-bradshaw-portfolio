"use client";

import { useSyncExternalStore } from "react";

/** Query flags used only when a tester adds them. Production pages ignore them unless present. */
export const FAIL_MEDIA_FLAG = "failMedia";
export const FAIL_GITHUB_FLAG = "failGithub";
export const FAIL_CAL_FLAG = "failCal";

export function readFailFlag(name: string) {
  if (typeof window === "undefined") {
    return false;
  }
  return new URLSearchParams(window.location.search).get(name) === "1";
}

function subscribe() {
  return () => {};
}

/** Reads a query flag after hydration. Server render always sees false. */
export function useFailFlag(name: string) {
  return useSyncExternalStore(
    subscribe,
    () => readFailFlag(name),
    () => false,
  );
}
