import Link from "next/link";
import { Fragment } from "react";
import { LiveClock } from "@/components/LiveClock";
import { TextSeparator } from "@/components/TextSeparator";
import { getFooter } from "@/lib/content";
import { typeLabel, typeWordmark } from "@/lib/typography";

const metaClass =
  `shrink-0 ${typeLabel} text-[var(--hero-text)] transition-[color,transform,opacity] duration-[400ms] ease-in-out`;

const logoClass =
  `shrink-0 ${typeWordmark} text-[var(--hero-text)] transition-[color] duration-[400ms] ease-in-out`;

// Mobile and tablet: extend each footer link's touch area to >=44px tall and wide without moving the text.
const linkHitClass =
  "max-xl:relative max-xl:-mx-2 max-xl:-my-2.5 max-xl:inline-flex max-xl:min-h-11 max-xl:min-w-11 max-xl:items-center max-xl:justify-center max-xl:px-2 max-xl:py-2.5";

const linkClass = `${metaClass} ${linkHitClass} hover:-translate-y-0.5 hover:opacity-90 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[var(--hero-text)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--hero-bg)]`;

// Spacers stay flexible so the xl single-row footer never overflows at 1280px.
const spacerClass =
  "hidden h-6 min-w-0 flex-1 bg-[var(--hero-accent)] transition-colors duration-[400ms] ease-in-out xl:block";

export function Footer() {
  const footer = getFooter();

  return (
    <footer className="hero-canvas relative -mt-px w-full shadow-[0_-1px_0_0_var(--hero-bg)]">
      <div className="mx-auto flex w-full max-w-[1440px] flex-col items-start gap-6 px-5 py-10 sm:px-8 lg:px-[50px] lg:py-12 xl:flex-row xl:flex-nowrap xl:items-center xl:justify-between xl:gap-4">
        <p className={logoClass}>{footer.brand}</p>

        <div aria-hidden="true" className={spacerClass} />

        <p className={metaClass}>{footer.copyright}</p>

        <div aria-hidden="true" className={spacerClass} />

        <p className={metaClass}>
          <LiveClock location={footer.location} timezone={footer.timezone} />
        </p>

        <div aria-hidden="true" className={spacerClass} />

        <div className="flex flex-wrap items-center gap-5 xl:shrink-0 xl:gap-4">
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
          {footer.contact ? (
            <>
            <TextSeparator />
            <Link href={footer.contact.href} className={linkClass}>
              {footer.contact.label}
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
