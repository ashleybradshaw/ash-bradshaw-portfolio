"use client";

import { typeWordmark } from "@/lib/typography";

type ErrorScreenProps = {
  onReload: () => void;
};

/** Calm on-brand error page. No stack traces. */
export function ErrorScreen({ onReload }: ErrorScreenProps) {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-cream-1 px-5 py-16 text-center text-brand-blue">
      <p className={`${typeWordmark} text-brand-blue`}>Ashley Bradshaw</p>
      <h1 className="mt-8 type-title text-brand-blue">This page could not load.</h1>
      <p className="mt-4 max-w-md type-body text-brand-blue/80">
        A reload usually brings it back.
      </p>
      <button
        type="button"
        onClick={onReload}
        className="mt-10 inline-flex min-h-11 items-center rounded-[4px] bg-brand-blue px-5 type-link text-cream-1 transition-opacity duration-[400ms] ease-in-out hover:opacity-90 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-brand-red focus-visible:ring-offset-2 focus-visible:ring-offset-cream-1"
      >
        Reload
      </button>
    </main>
  );
}
