import type { MouseEvent, ReactNode } from "react";
import Link from "next/link";

/**
 * Shared button system (Semantic UI style: padding and tracking in em, so they
 * scale with the button's font size). Look and motion live in app/globals.css
 * under .btn, .btn-sm, .btn-md, .btn-lg and the .btn-* variants.
 *
 * Sizes:    sm 0.75rem, md 0.875rem, lg 1rem.
 * Variants: filled, outline, basic (cream tile), icon, labelled.
 * Motion:   hover lift -2px (hover: hover only), press scale 0.98, 400ms house curve.
 */

export type ButtonSize = "sm" | "md" | "lg";
export type ButtonVariant = "filled" | "outline" | "basic" | "icon" | "labelled";

export function buttonClasses({
  size = "md",
  variant = "outline",
  className = "",
}: {
  size?: ButtonSize;
  variant?: ButtonVariant;
  className?: string;
} = {}) {
  return ["btn", "btn-" + size, "btn-" + variant, className]
    .filter(Boolean)
    .join(" ");
}

/** Inline Lucide loader-circle. Spins while loading; pulses under reduced motion. */
export function ButtonSpinner() {
  return (
    <svg
      className="btn-spinner"
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M21 12a9 9 0 1 1-6.219-8.56" />
    </svg>
  );
}

type ButtonProps = {
  children: ReactNode;
  size?: ButtonSize;
  variant?: ButtonVariant;
  className?: string;
  /** Shows the spinner over the label, sets aria-busy and disables the control. */
  loading?: boolean;
  href?: string;
  external?: boolean;
  type?: "button" | "submit" | "reset";
  disabled?: boolean;
  onClick?: (event: MouseEvent<HTMLElement>) => void;
  "aria-label"?: string;
};

/** Screen reader hint for links that open a new tab. Keeps the visible label intact. */
function NewTabHint() {
  return <span className="sr-only"> (opens in a new tab)</span>;
}

/**
 * Generic Button. Renders a <button>, an internal <Link>, or an external <a>.
 * No control on the site is async today, so loading is built but not applied.
 */
export function Button({
  children,
  size = "md",
  variant = "outline",
  className = "",
  loading = false,
  href,
  external = false,
  type = "button",
  disabled = false,
  onClick,
  "aria-label": ariaLabel,
}: ButtonProps) {
  const cls = buttonClasses({ size, variant, className });
  const content = (
    <>
      <span className="btn-label">{children}</span>
      {loading ? <ButtonSpinner /> : null}
    </>
  );
  const onLinkClick = (event: MouseEvent<HTMLAnchorElement>) => {
    if (loading) {
      event.preventDefault();
      return;
    }
    onClick?.(event);
  };
  const state = {
    "data-loading": loading ? "true" : undefined,
    "aria-busy": loading ? true : undefined,
    "aria-label": ariaLabel,
  };

  if (href) {
    const linkState = loading
      ? { ...state, "aria-disabled": true, tabIndex: -1 }
      : state;
    if (external || href.startsWith("http")) {
      return (
        <a
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          data-ui-sound=""
          className={cls}
          onClick={onLinkClick}
          {...linkState}
        >
          {content}
          <NewTabHint />
        </a>
      );
    }
    if (href.startsWith("#")) {
      return (
        <a href={href} data-ui-sound="" className={cls} onClick={onLinkClick} {...linkState}>
          {content}
        </a>
      );
    }
    return (
      <Link href={href} data-ui-sound="" className={cls} onClick={onLinkClick} {...linkState}>
        {content}
      </Link>
    );
  }

  return (
    <button
      type={type}
      data-ui-sound=""
      className={cls}
      disabled={disabled || loading}
      onClick={onClick}
      {...state}
    >
      {content}
    </button>
  );
}

/** Liked 30px outline control (hero intro cards, Open Project, labelled Spray). */
export const outlinedControlClass = buttonClasses({
  size: "sm",
  variant: "outline",
  className: "btn-hit",
});

const accentCardClass =
  "btn-tone-accent-card focus-visible:outline-[var(--hero-on-accent)]!";

const outlineCardClass =
  "btn-tone-outline-card focus-visible:outline-[var(--hero-accent)]!";

const creamCardClass =
  "btn-tone-cream-card focus-visible:outline-[var(--hero-on-cream)]!";

type OutlinedCtaProps = {
  href: string;
  children: ReactNode;
  className?: string;
  external?: boolean;
  variant?: "accent-card" | "outline-card";
  /** Quiet hover tick, mouse only. Used by the home hero CTAs. */
  hoverSound?: boolean;
};

export function OutlinedCta({
  href,
  children,
  className = "",
  external = false,
  variant,
  hoverSound = false,
}: OutlinedCtaProps) {
  const tone = variant
    ? variant === "accent-card"
      ? accentCardClass
      : outlineCardClass
    : "";
  const classNameFull = [outlinedControlClass, tone, className]
    .filter(Boolean)
    .join(" ");

  if (external) {
    return (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        data-ui-sound=""
        {...(hoverSound ? { "data-ui-sound-hover": "" } : {})}
        className={classNameFull}
      >
        {children}
        <NewTabHint />
      </a>
    );
  }

  if (href.startsWith("#")) {
    return (
      <a
        href={href}
        data-ui-sound=""
        {...(hoverSound ? { "data-ui-sound-hover": "" } : {})}
        className={classNameFull}
      >
        {children}
      </a>
    );
  }

  return (
    <Link
      href={href}
      data-ui-sound=""
      {...(hoverSound ? { "data-ui-sound-hover": "" } : {})}
      className={classNameFull}
    >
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
      className={[outlinedControlClass, creamCardClass, className]
        .filter(Boolean)
        .join(" ")}
    >
      {children}
    </Link>
  );
}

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
      className={buttonClasses({
        size: "md",
        variant: "filled",
        className: "btn-tone-cream btn-fixed-44",
      })}
    >
      {children}
    </a>
  );
}

type ExternalProjectCtaProps = {
  href: string;
  children: ReactNode;
};

/** Project external link: filled md, 44px tall, matching the About Check Availability CTA. */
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
      className={buttonClasses({
        size: "md",
        variant: "filled",
        className: "btn-tone-cream btn-fixed-44",
      })}
    >
      {children}
      <NewTabHint />
    </a>
  );
}
