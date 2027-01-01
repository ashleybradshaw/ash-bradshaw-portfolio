import type { Metadata } from "next";
import { ActivitySection } from "@/components/Activity";
import { HeroPreload } from "@/components/HeroPreload";
import { JsonLd } from "@/components/JsonLd";
import { InkDivider } from "@/components/InkDivider";
import { SectionBoundary } from "@/components/SectionBoundary";
import { SelectedWorksGrid } from "@/components/SelectedWorksGrid";
import { getProjects } from "@/lib/content";
import { withProjectMediaBlur } from "@/lib/mediaBlur";
import { SITE_NAME } from "@/lib/site";
import { typeIndexTitle, typeLabel, typeReading } from "@/lib/typography";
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
export default async function WorksPage() {
  const projects = await Promise.all(
    getProjects().map((project) => withProjectMediaBlur(project)),
  );

  return (
    <>
      <JsonLd data={buildWorksIndex(projects)} />
      {projects[0]?.cardImage || projects[0]?.heroImage ? (
        <HeroPreload href={projects[0].cardImage ?? projects[0].heroImage} />
      ) : null}
      <section className="hero-canvas w-full pt-[72px] md:pt-[88px]">
        <div className={`${sectionShell} listing-hero-inner pt-8`}>
          <header className="mx-auto flex w-full max-w-[40rem] flex-col items-center text-center text-[var(--hero-text)] transition-colors duration-[400ms] ease-in-out lg:max-w-[46rem]">
            <p className={`inline-flex items-center rounded-[4px] bg-[var(--hero-accent)] px-3 py-1 ${typeLabel} text-[var(--hero-on-accent)] transition-[background-color,color] duration-[400ms] ease-in-out`}>
              Works
            </p>
            <h1
              id="works-title"
              className={`mt-5 w-full ${typeIndexTitle} lg:whitespace-nowrap`}
            >
              Selected<br className="lg:hidden" /> works
            </h1>
            <p className={`mt-5 max-w-[34rem] ${typeReading}`}>
              Product design, design engineering and brand case studies, from
              regulated fintech and shipped apps to global campaigns.
            </p>
          </header>
        </div>
      </section>

      <InkDivider />

      <section
        aria-label="Works list"
        className="listing-index-content relative -mt-px flex flex-1 flex-col bg-cream-1 pb-20 text-text-dark lg:pb-28"
      >
        <div className={sectionShell}>
          <SectionBoundary>
            <SelectedWorksGrid projects={projects} headingLevel="h2" />
          </SectionBoundary>
        </div>
      </section>

      <SectionBoundary>
        <ActivitySection titleId="works-activity-title" />
      </SectionBoundary>

      <InkDivider direction="cream-to-hero" />
    </>
  );
}
