import type { ReactNode } from "react";
import Link from "next/link";

export const outlinedControlClass =
  "inline-flex w-fit cursor-pointer items-center justify-center gap-2 rounded-[4px] border border-current px-3 py-1.5 font-sans text-xs font-bold uppercase leading-4 tracking-wider transition-colors duration-[400ms] ease-in-out hover:opacity-80 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-current";

const sprayedFillClass =
  "cursor-pointer bg-[var(--hero-on-cream)] text-[var(--hero-on-cream-ink)] shadow-[0_4px_30px_color-mix(in_srgb,var(--hero-on-cream)_20%,transparent)] transition-[background-color,color,box-shadow,transform,opacity] duration-[400ms] ease-in-out hover:-translate-y-0.5 hover:opacity-90 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[var(--hero-on-cream)] focus-visible:ring-offset-2 focus-visible:ring-offset-cream-1";

export function CheckAvailabilityButton({
  children = "Check Availability",
}: {
  children?: ReactNode;
}) {
  return (
    <a
      href="#availability"
      data-availability-modal=""
      data-ui-sound=""
      aria-haspopup="dialog"
      className={`inline-flex items-center justify-center rounded-[4px] px-5 py-2.5 font-sans text-base font-bold uppercase leading-6 tracking-[-0.01em] ${sprayedFillClass}`}
    >
      {children}
    </a>
  );
}

const accentCardClass =
  "transition-[background-color,color,border-color]! duration-[400ms] ease-in-out hover:opacity-100 hover:bg-[var(--hero-on-accent)] hover:text-[var(--hero-accent)] hover:border-[var(--hero-on-accent)] focus-visible:ring-[3px] focus-visible:ring-[var(--hero-on-accent)]! focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--hero-accent)]";

const outlineCardClass =
  "transition-[background-color,color,border-color]! duration-[400ms] ease-in-out hover:opacity-100 hover:bg-[var(--hero-accent)] hover:text-[var(--hero-on-accent)] hover:border-[var(--hero-accent)] focus-visible:ring-[3px] focus-visible:ring-[var(--hero-accent)]! focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--hero-bg)]";

const creamCardClass =
  "transition-[background-color,color,border-color]! duration-[400ms] ease-in-out hover:opacity-100 hover:bg-[var(--hero-on-cream)] hover:text-[var(--hero-on-cream-ink)] hover:border-[var(--hero-on-cream)] focus-visible:ring-[3px] focus-visible:ring-[var(--hero-on-cream)]! focus-visible:ring-offset-2 focus-visible:ring-offset-cream-1";

type OutlinedCtaProps = {
  href: string;
  children: ReactNode;
  className?: string;
  external?: boolean;
  variant?: "accent-card" | "outline-card";
};

export function OutlinedCta({
  href,
  children,
  className = "",
  external = false,
  variant,
}: OutlinedCtaProps) {
  const classNameFull = variant
    ? `${outlinedControlClass} ${variant === "accent-card" ? accentCardClass : outlineCardClass} ${className}`
    : `${outlinedControlClass} ${className}`;

  if (external) {
    return (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        data-ui-sound=""
        className={classNameFull}
      >
        {children}
      </a>
    );
  }

  if (href.startsWith("#")) {
    return (
      <a href={href} data-ui-sound="" className={classNameFull}>
        {children}
      </a>
    );
  }

  return (
    <Link href={href} data-ui-sound="" className={classNameFull}>
      {children}
    </Link>
  );
}

type OpenProjectLinkProps = {
  href: string;
  children?: ReactNode;
  className?: string;
};

export function OpenProjectLink({
  href,
  children = "Open Project",
  className = "",
}: OpenProjectLinkProps) {
  return (
    <Link
      href={href}
      data-ui-sound=""
      className={`${outlinedControlClass} ${creamCardClass} ${className}`}
    >
      {children}
    </Link>
  );
}

type ExternalProjectCtaProps = {
  href: string;
  children: ReactNode;
};

export function ExternalProjectCta({
  href,
  children,
}: ExternalProjectCtaProps) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      data-ui-sound=""
      aria-label={`${typeof children === "string" ? children : "Open website"} (opens in a new tab)`}
      className={`inline-flex w-fit items-center justify-center rounded-[4px] px-4 py-2 font-sans text-xs font-bold uppercase tracking-wider ${sprayedFillClass}`}
    >
      {children}
    </a>
  );
}
