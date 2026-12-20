import Link from "next/link";
import { Fragment } from "react";
import { LiveClock } from "@/components/LiveClock";
import { TextSeparator } from "@/components/TextSeparator";
import { getFooter } from "@/lib/content";

const metaClass =
  "shrink-0 font-sans text-[12px] font-bold uppercase leading-6 tracking-[-0.01em] text-[var(--hero-text)] transition-[color,transform,opacity] duration-[400ms] ease-in-out";

const logoClass =
  "shrink-0 font-display text-base font-bold uppercase leading-6 tracking-[-0.01em] text-[var(--hero-text)] transition-[color] duration-[400ms] ease-in-out";

// Mobile: extend each footer link's touch area to >=44px tall and wide without moving the text.
const linkHitClass =
  "max-lg:relative max-lg:-mx-2 max-lg:-my-2.5 max-lg:inline-flex max-lg:min-h-11 max-lg:min-w-11 max-lg:items-center max-lg:justify-center max-lg:px-2 max-lg:py-2.5";

const linkClass = `${metaClass} ${linkHitClass} hover:-translate-y-0.5 hover:opacity-90 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[var(--hero-text)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--hero-bg)]`;

const spacerClass =
  "hidden h-6 min-w-8 flex-1 bg-[var(--hero-accent)] transition-colors duration-[400ms] ease-in-out xl:block";

export function Footer() {
  const footer = getFooter();

  return (
    <footer className="hero-canvas relative -mt-px w-full shadow-[0_-1px_0_0_var(--hero-bg)]">
      <div className="mx-auto flex w-full max-w-[1440px] flex-col items-start gap-6 px-5 py-10 sm:px-8 lg:flex-row lg:flex-nowrap lg:items-center lg:justify-between lg:gap-5 lg:px-[50px] lg:py-12">
        <p className={logoClass}>{footer.brand}</p>

        <div aria-hidden="true" className={spacerClass} />

        <p className={metaClass}>{footer.copyright}</p>

        <div aria-hidden="true" className={spacerClass} />

        <p className={metaClass}>
          <LiveClock location={footer.location} timezone={footer.timezone} />
        </p>

        <div aria-hidden="true" className={spacerClass} />

        <div className="flex flex-wrap items-center gap-5 lg:shrink-0">
          {footer.social.map((item, index) => (
            <Fragment key={item.label}>
            {index > 0 ? <TextSeparator /> : null}
            <a

              href={item.href}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`${item.label} (opens in a new tab)`}
              className={linkClass}
            >
              {item.label}
            </a>
            </Fragment>
          ))}
          {footer.fieldNotes ? (
            <>
            <TextSeparator />
            <Link href={footer.fieldNotes.href} className={linkClass}>
              {footer.fieldNotes.label}
            </Link>
            </>
          ) : null}
          <TextSeparator />
          <Link
            href="/#availability"
            aria-haspopup="dialog"
            className={linkClass}
          >
            {footer.availabilityCta}
          </Link>
        </div>
      </div>
    </footer>
  );
}
