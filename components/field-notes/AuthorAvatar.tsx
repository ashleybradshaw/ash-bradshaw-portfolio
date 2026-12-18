import type { ReactNode } from "react";
import Image from "next/image";

/**
 * AuthorAvatar: round avatar for Field Notes bylines and author bands.
 *
 * Image slot: when AUTHOR_AVATAR_IMAGE_ENABLED is true, Ashley's transparent
 * head cutout (AUTHOR_AVATAR_IMAGE_SRC, WebP with alpha) sits on a circle
 * filled with the Spray accent (--hero-accent), so the circle follows Spray
 * while the head stays. Set the flag to false to fall back to the "AB"
 * monogram. Guests always get their initials. The custom variant slot stays
 * available for a 3D head or AI orb later.
 */

export type AuthorAvatarSize = 32 | 40 | 64;
export type AuthorAvatarVariant = "monogram" | "custom";

export const AUTHOR_AVATAR_VARIANT: AuthorAvatarVariant = "monogram";
const AUTHOR_AVATAR_CUSTOM: ReactNode = null;

/** Turn off to show the "AB" initials instead of the head cutout. */
export const AUTHOR_AVATAR_IMAGE_ENABLED = true;
export const AUTHOR_AVATAR_IMAGE_SRC = "/field-notes/authors/ashley-avatar.webp";

export type AuthorAvatarProps = {
  /** Default "Ashley Bradshaw". */
  name?: string;
  /** Default "AB". Guests pass their own initials. */
  initials?: string;
  size?: AuthorAvatarSize;
  variant?: AuthorAvatarVariant;
  /** Slot for a 3D head or AI orb later. */
  custom?: ReactNode;
  /** Guest authors never show Ashley's head. */
  isGuest?: boolean;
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
  isGuest = false,
  className = "",
}: AuthorAvatarProps) {
  const base = `relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full ${SIZE_CLASS[size]} ${className}`;

  if (variant === "custom" && custom) {
    return (
      <span aria-hidden="true" data-author-avatar="custom" data-author-name={name} className={base}>
        {custom}
      </span>
    );
  }

  if (AUTHOR_AVATAR_IMAGE_ENABLED && !isGuest && initials === "AB") {
    return (
      <span
        aria-hidden="true"
        data-author-avatar="image"
        data-author-name={name}
        className={`${base} bg-[var(--hero-accent)] ring-1 ring-[color-mix(in_srgb,var(--hero-accent)_35%,transparent)] transition-[background-color] duration-[400ms] ease-in-out`}
      >
        <Image
          src={AUTHOR_AVATAR_IMAGE_SRC}
          alt=""
          width={256}
          height={256}
          sizes={`${size * 2}px`}
          className="h-full w-full object-cover"
        />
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
