import type { Metadata } from "next";
import { ActivitySection } from "@/components/Activity";
import { HeroPreload } from "@/components/HeroPreload";
import { SectionBoundary } from "@/components/SectionBoundary";
import { FieldNotesIndex } from "@/components/field-notes/FieldNotesIndex";
import { FieldNotesMoreWork } from "@/components/field-notes/FieldNotesMoreWork";
import { InkDivider } from "@/components/InkDivider";
import { SITE_NAME } from "@/lib/site";
import { DottedRule } from "@/components/SectionHeader";
import { typeIndexTitle, typeLabel, typeReading } from "@/lib/typography";
import {
  getFieldNoteCategories,
  getFieldNoteSummaries,
  getProjects,
} from "@/lib/content";
import { pickFeaturedFieldNote } from "@/lib/content/fieldNotePick";
import { withProjectMediaBlur } from "@/lib/mediaBlur";

export const metadata: Metadata = {
  title: "Field Notes",
  description:
    "Stories from shipping products, testing AI workflows and revisiting archive projects, with the messy bits left in.",
  robots: { index: true, follow: true },
  openGraph: {
    type: "website",
    url: "/field-notes",
    siteName: SITE_NAME,
    locale: "en_GB",
    title: "Field Notes | Ashley Bradshaw",
    description:
      "Stories from shipping products, testing AI workflows and revisiting archive projects, with the messy bits left in.",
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
  alternates: { canonical: "/field-notes" },
};

const sectionShell = "mx-auto w-full max-w-[1440px] px-5 sm:px-8 lg:px-[50px]";

export default async function FieldNotesPage() {
  const notes = getFieldNoteSummaries();
  const categories = getFieldNoteCategories();
  const projects = await Promise.all(
    getProjects().map((project) => withProjectMediaBlur(project)),
  );

  const featured = pickFeaturedFieldNote(notes);

  return (
    <>
      {featured?.coverImage ? <HeroPreload href={featured.coverImage} /> : null}
      <section className="hero-canvas w-full pt-[72px] md:pt-[88px]">
        <div className={`${sectionShell} listing-hero-inner pt-8`}>
          <header className="mx-auto flex w-full max-w-[40rem] flex-col items-center text-center text-[var(--hero-text)] transition-colors duration-[400ms] ease-in-out lg:max-w-[46rem]">
            <p className={`inline-flex items-center rounded-[4px] bg-[var(--hero-accent)] px-3 py-1 ${typeLabel} text-[var(--hero-on-accent)] transition-[background-color,color] duration-[400ms] ease-in-out`}>
              Field Notes
            </p>
            <h1
              id="field-notes-title"
              className={`mt-5 w-full ${typeIndexTitle} lg:whitespace-nowrap`}
            >
              Behind<br className="lg:hidden" /> the build
            </h1>
            <p className={`mt-5 max-w-[34rem] ${typeReading}`}>
              Stories from shipping products, testing AI workflows and
              revisiting archive projects, with the messy bits left in.
            </p>
          </header>
        </div>
      </section>

      <InkDivider />

      <section
        aria-label="Field Notes list"
        className="listing-index-content relative -mt-px flex flex-1 flex-col bg-cream-1 text-text-dark"
      >
        <div className={sectionShell}>
          <SectionBoundary>
            <FieldNotesIndex notes={notes} categories={categories} />
          </SectionBoundary>
        </div>
      </section>

      <SectionBoundary>
        <ActivitySection titleId="field-notes-activity-title" />
      </SectionBoundary>

      <section
        aria-labelledby="field-notes-closing-title"
        className="w-full bg-cream-1 pb-20 lg:pb-28"
      >
        <div className={sectionShell}>
          <DottedRule />
          <FieldNotesMoreWork projects={projects} />
        </div>
      </section>

      <InkDivider direction="cream-to-hero" />
    </>
  );
}
