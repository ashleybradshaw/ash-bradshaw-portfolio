import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { ReactNode } from "react";

/**
 * Text link with a trailing arrow and a crafted hover.
 * At rest the label is underlined. On hover or keyboard focus the underline
 * retracts to the right (scaleX to 0, origin right) while the arrow nudges 4px
 * forward. On leave the line redraws from the left (origin left at rest).
 * Transforms only, so the link width never changes. Instant under reduced motion.
 * An invisible ::before extends the hit area to 44px tall without moving the layout.
 */
const motion =
  "duration-[400ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none";

export function RetractUnderlineLink({
  href,
  children,
  className = "",
  sound = true,
}: {
  href: string;
  children: ReactNode;
  className?: string;
  sound?: boolean;
}) {
  return (
    <Link
      href={href}
      {...(sound ? { "data-ui-sound": "" } : {})}
      className={`group inline-flex w-fit items-center gap-1.5 relative rounded-[4px] before:absolute before:inset-x-0 before:-inset-y-3 before:content-[''] ${className}`}
    >
      <span className="relative">
        {children}
        <span
          aria-hidden="true"
          data-retract-line=""
          className={`pointer-events-none absolute inset-x-0 -bottom-1 h-px origin-left scale-x-100 bg-current transition-transform group-hover:origin-right group-hover:scale-x-0 group-focus-visible:origin-right group-focus-visible:scale-x-0 ${motion}`}
        />
      </span>
      <ArrowRight
        aria-hidden="true"
        data-retract-arrow=""
        className={`h-4 w-4 transition-transform group-hover:translate-x-1 group-focus-visible:translate-x-1 ${motion}`}
      />
    </Link>
  );
}
