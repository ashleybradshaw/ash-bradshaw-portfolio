import type { Metadata } from "next";
import { CheckAvailabilityButton } from "@/components/Buttons";
import { CopyEmailButton } from "@/components/CopyEmailButton";
import { InkDivider } from "@/components/InkDivider";
import { SITE_NAME } from "@/lib/site";
import { typeIndexTitle, typeLabel, typeReading } from "@/lib/typography";

const TITLE = "Contact";
const DESCRIPTION =
  "Available from January 2027 for senior and lead product design, design engineering and UX contracts.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/contact" },
  openGraph: {
    type: "website",
    url: "/contact",
    siteName: SITE_NAME,
    locale: "en_GB",
    title: `${TITLE} | ${SITE_NAME}`,
    description: DESCRIPTION,
  },
  twitter: {
    card: "summary_large_image",
    title: `${TITLE} | ${SITE_NAME}`,
    description: DESCRIPTION,
  },
};

const sectionShell = "mx-auto w-full max-w-[1440px] px-5 sm:px-8 lg:px-[50px]";

export default function ContactPage() {
  return (
    <>
      <section className="hero-canvas w-full pt-[72px] md:pt-[88px]">
        <div className={`${sectionShell} pb-12 pt-8 md:pb-16`}>
          <header className="mx-auto flex max-w-[40rem] flex-col items-center text-center text-[var(--hero-text)] transition-colors duration-[400ms] ease-in-out">
            <p
              className={`inline-flex items-center rounded-[4px] bg-[var(--hero-accent)] px-3 py-1 ${typeLabel} text-[var(--hero-on-accent)] transition-[background-color,color] duration-[400ms] ease-in-out`}
            >
              Contact
            </p>
            <h1
              id="contact-title"
              className={`mt-5 w-full ${typeIndexTitle}`}
            >
              Available from
              <br />
              January 2027.
            </h1>
            <p className={`mt-5 max-w-[34rem] ${typeReading}`}>
              I&apos;m available from January 2027 for senior and lead product
              design, design engineering and UX contracts.
            </p>
          </header>
        </div>
      </section>

      <InkDivider />

      <section
        aria-labelledby="contact-title"
        className="relative -mt-px flex flex-1 flex-col bg-cream-1 pb-20 pt-10 text-text-dark md:pt-12 lg:pb-28"
      >
        <div className={`${sectionShell} flex flex-col items-center`}>
          <div
            id="availability"
            className="flex flex-wrap items-center justify-center gap-3"
          >
            <CheckAvailabilityButton />
            <CopyEmailButton />
          </div>
        </div>
      </section>

      <InkDivider direction="cream-to-hero" />
    </>
  );
}
