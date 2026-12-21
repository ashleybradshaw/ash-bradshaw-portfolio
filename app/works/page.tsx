import type { Metadata } from "next";
import { ActivitySection } from "@/components/Activity";
import { JsonLd } from "@/components/JsonLd";
import { PixelDivider } from "@/components/PixelDivider";
import { SelectedWorksGrid } from "@/components/SelectedWorksGrid";
import { getProjects } from "@/lib/content";
import { SITE_NAME } from "@/lib/site";
import { buildWorksIndex } from "@/lib/structuredData";

const TITLE = "Works";
const DESCRIPTION =
  "All case studies by Ashley Bradshaw: product design, design engineering and brand work across fintech, health, consumer apps and global campaigns.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  robots: { index: true, follow: true },
  openGraph: {
    type: "website",
    url: "/works",
    siteName: SITE_NAME,
    locale: "en_GB",
    title: `${TITLE} | ${SITE_NAME}`,
    description: DESCRIPTION,
    images: [
      {
        url: "/opengraph-image.png",
        width: 1024,
        height: 537,
        alt: "Ashley Bradshaw, Senior Product Designer and Design Engineer",
      },
    ],
  },
  twitter: { card: "summary_large_image" },
  alternates: { canonical: "/works" },
};

const sectionShell = "mx-auto w-full max-w-[1440px] px-5 sm:px-8 lg:px-[50px]";

/** Works archive, built on the Field Notes index layout without the filter bar. */
export default function WorksPage() {
  const projects = getProjects();

  return (
    <>
      <JsonLd data={buildWorksIndex(projects)} />
      <section className="hero-canvas w-full pt-[72px] md:pt-[88px]">
        <div className={`${sectionShell} pb-12 pt-8 md:pb-16`}>
          <header className="mx-auto flex max-w-[40rem] flex-col items-center text-center text-[var(--hero-text)] transition-colors duration-[400ms] ease-in-out">
            <p className="inline-flex items-center rounded-[4px] bg-[var(--hero-accent)] px-3 py-1 font-sans text-[12px] font-bold uppercase leading-4 tracking-[0.08em] text-[var(--hero-on-accent)] transition-[background-color,color] duration-[400ms] ease-in-out">
              Works
            </p>
            <h1
              id="works-title"
              className="mt-5 w-full font-display text-[clamp(2.75rem,8vw,5.5rem)] font-bold uppercase leading-[0.95] tracking-[-0.03em]"
            >
              Selected
              <br />
              works
            </h1>
            <p className="mt-5 max-w-[34rem] font-sans text-lead font-normal leading-[1.6] tracking-[-0.01em]">
              Product design, design engineering and brand case studies, from
              regulated fintech and shipped apps to global campaigns.
            </p>
          </header>
        </div>
      </section>

      <PixelDivider />

      <section
        aria-label="Works list"
        className="relative -mt-px flex flex-1 flex-col bg-cream-1 pb-20 pt-10 text-text-dark max-md:-mt-[155px] md:pt-12 lg:pb-28"
      >
        <div className={sectionShell}>
          <SelectedWorksGrid projects={projects} />
        </div>
      </section>

      <ActivitySection titleId="works-activity-title" />

      <PixelDivider direction="cream-to-hero" />
    </>
  );
}
