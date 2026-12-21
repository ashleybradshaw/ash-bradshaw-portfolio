import type { Metadata } from "next";
import { ActivitySection } from "@/components/Activity";
import { FieldNotesIndex } from "@/components/field-notes/FieldNotesIndex";
import { FieldNotesMoreWork } from "@/components/field-notes/FieldNotesMoreWork";
import { PixelDivider } from "@/components/PixelDivider";
import { SITE_NAME } from "@/lib/site";
import { DottedRule } from "@/components/SectionHeader";
import {
  getFieldNoteCategories,
  getFieldNoteSummaries,
  getProjects,
} from "@/lib/content";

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

export default function FieldNotesPage() {
  const notes = getFieldNoteSummaries();
  const categories = getFieldNoteCategories();

  return (
    <>
      <section className="hero-canvas w-full pt-[72px] md:pt-[88px]">
        <div className={`${sectionShell} pb-12 pt-8 md:pb-16`}>
          <header className="mx-auto flex max-w-[40rem] flex-col items-center text-center text-[var(--hero-text)] transition-colors duration-[400ms] ease-in-out">
            <p className="inline-flex items-center rounded-[4px] bg-[var(--hero-accent)] px-3 py-1 font-sans text-[12px] font-bold uppercase leading-4 tracking-[0.08em] text-[var(--hero-on-accent)] transition-[background-color,color] duration-[400ms] ease-in-out">
              Field Notes
            </p>
            <h1
              id="field-notes-title"
              className="mt-5 w-full font-display text-[clamp(2.75rem,8vw,5.5rem)] font-bold uppercase leading-[0.95] tracking-[-0.03em]"
            >
              Behind
              <br />
              the build
            </h1>
            <p className="mt-5 max-w-[34rem] font-sans text-lead font-normal leading-[1.6] tracking-[-0.01em]">
              Stories from shipping products, testing AI workflows and
              revisiting archive projects, with the messy bits left in.
            </p>
          </header>
        </div>
      </section>

      <PixelDivider />

      <section
        aria-label="Field Notes list"
        className="relative -mt-px flex flex-1 flex-col bg-cream-1 pt-10 text-text-dark max-md:-mt-[155px] md:pt-12"
      >
        <div className={sectionShell}>
          <FieldNotesIndex notes={notes} categories={categories} />
        </div>
      </section>

      <ActivitySection titleId="field-notes-activity-title" />

      <section
        aria-labelledby="field-notes-closing-title"
        className="w-full bg-cream-1 pb-20 lg:pb-28"
      >
        <div className={sectionShell}>
          <DottedRule />
          <FieldNotesMoreWork projects={getProjects()} />
        </div>
      </section>

      <PixelDivider direction="cream-to-hero" />
    </>
  );
}
