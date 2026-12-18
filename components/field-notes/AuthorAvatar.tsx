import type { ReactNode } from "react";

/**
 * AuthorAvatar: round monogram for Field Notes bylines and author bands.
 *
 * Swap slot: to replace the monogram with a 3D head or an AI orb later, either
 * change AUTHOR_AVATAR_VARIANT to "custom" and set AUTHOR_AVATAR_CUSTOM below,
 * or pass variant="custom" with a custom node. Nothing outside this file needs
 * to change. Any future animation must respect prefers-reduced-motion.
 */

export type AuthorAvatarSize = 32 | 40 | 64;
export type AuthorAvatarVariant = "monogram" | "custom";

export const AUTHOR_AVATAR_VARIANT: AuthorAvatarVariant = "monogram";
const AUTHOR_AVATAR_CUSTOM: ReactNode = null;

export type AuthorAvatarProps = {
  /** Default "Ashley Bradshaw". */
  name?: string;
  /** Default "AB". Guests pass their own initials. */
  initials?: string;
  size?: AuthorAvatarSize;
  variant?: AuthorAvatarVariant;
  /** Slot for a 3D head or AI orb later. */
  custom?: ReactNode;
  className?: string;
};

const SIZE_CLASS: Record<AuthorAvatarSize, string> = {
  32: "h-8 w-8 text-[13px]",
  40: "h-10 w-10 text-[15px]",
  64: "h-16 w-16 text-[24px]",
};

export function AuthorAvatar({
  name = "Ashley Bradshaw",
  initials = "AB",
  size = 40,
  variant = AUTHOR_AVATAR_VARIANT,
  custom = AUTHOR_AVATAR_CUSTOM,
  className = "",
}: AuthorAvatarProps) {
  const base = `inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full ${SIZE_CLASS[size]} ${className}`;

  if (variant === "custom" && custom) {
    return (
      <span aria-hidden="true" data-author-avatar="custom" data-author-name={name} className={base}>
        {custom}
      </span>
    );
  }

  return (
    <span
      aria-hidden="true"
      data-author-avatar="monogram"
      className={`${base} bg-[var(--hero-accent)] font-display font-bold uppercase leading-none tracking-[-0.01em] text-[var(--hero-on-accent)] ring-1 ring-[color-mix(in_srgb,var(--hero-accent)_35%,transparent)] transition-[background-color,color] duration-[400ms] ease-in-out`}
    >
      {initials}
    </span>
  );
}
