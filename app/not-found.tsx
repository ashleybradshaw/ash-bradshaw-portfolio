import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRightFromLine } from "lucide-react";

const DESCRIPTION =
  "The page you are looking for doesn't exist or has moved.";

export const metadata: Metadata = {
  title: "Page not found | Ashley Bradshaw",
  description: DESCRIPTION,
  alternates: { canonical: null },
  robots: { index: false, follow: true },
};

export default function NotFound() {
  return (
    <section className="hero-canvas flex min-h-dvh flex-col px-5 pb-12 pt-[72px] sm:px-8 md:pt-[88px] lg:px-[50px]">
      <div className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col items-center justify-center py-12 text-center">
        <p className="font-sans text-[clamp(1.125rem,2.2vw,1.75rem)] font-bold uppercase leading-9 tracking-[-0.01em] max-md:leading-[1.3]">
          Lost in the system
        </p>
        <h1 className="font-display text-[clamp(6rem,22vw,10rem)] font-bold uppercase leading-none tracking-[-0.04em]">
          <span className="sr-only">Error </span>
          404
          <span className="sr-only">: page not found</span>
        </h1>
        <p className="mt-6 max-w-xl font-sans text-base font-bold leading-6 tracking-[-0.01em]">
          {DESCRIPTION}
        </p>
        <Link
          href="/"
          data-ui-sound=""
          className="mt-10 inline-flex min-h-11 items-center justify-center gap-2 rounded-[4px] bg-[var(--hero-accent)] px-5 py-2.5 font-sans text-base font-bold uppercase leading-6 tracking-[-0.01em] text-[var(--hero-on-accent)] transition-[background-color,color,transform,opacity] duration-[400ms] ease-in-out hover:-translate-y-0.5 hover:opacity-90 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[var(--hero-text)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--hero-bg)] motion-reduce:transition-none motion-reduce:hover:translate-y-0"
        >
          Back Home
          <ArrowRightFromLine size={16} strokeWidth={2} aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
}
