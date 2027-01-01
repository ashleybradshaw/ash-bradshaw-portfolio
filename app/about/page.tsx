import type { Metadata, ResolvingMetadata } from "next";
import { AboutSection } from "@/components/AboutSection";
import { SectionBoundary } from "@/components/SectionBoundary";
import { JsonLd } from "@/components/JsonLd";
import { InkDivider } from "@/components/InkDivider";
import { SectionHeader } from "@/components/SectionHeader";
import { getAbout } from "@/lib/content";
import { SITE_NAME } from "@/lib/site";
import { buildProfilePage } from "@/lib/structuredData";

export async function generateMetadata(
  _props: PageProps<"/about">,
  parent: ResolvingMetadata,
): Promise<Metadata> {
  const images = (await parent).openGraph?.images;

  return {
    title: { absolute: "About Ashley Bradshaw | Product Designer, Manchester" },
    description:
      "Over 11 years owning design end to end, from founding designer at CredAbility to J3 Debt Solutions, Latus Group and Lloyds.",
    alternates: { canonical: "/about" },
    openGraph: {
      type: "profile",
      url: "/about",
      siteName: SITE_NAME,
      locale: "en_GB",
      title: "About Ashley Bradshaw | Product Designer, Manchester",
      description:
        "Over 11 years owning design end to end, from founding designer at CredAbility to J3 Debt Solutions, Latus Group and Lloyds.",
      ...(images ? { images } : {}),
    },
    twitter: {
      card: "summary_large_image",
      title: "About Ashley Bradshaw | Product Designer, Manchester",
      description:
        "Over 11 years owning design end to end, from founding designer at CredAbility to J3 Debt Solutions, Latus Group and Lloyds.",
    },
  };
}

export default function AboutPage() {
  const about = getAbout();

  return (
    <>
      <JsonLd data={buildProfilePage()} />
      <section className="hero-canvas w-full pt-[72px] md:pt-[88px]">
        <div className="listing-hero-inner mx-auto w-full max-w-[1440px] px-5 pt-8 sm:px-8 lg:px-[50px]">
          <SectionHeader
            as="h1"
            size="hero"
            tone="red"
            rule="after"
            titleId="about-page-title"
            subtitle={about.subtitle}
            title={about.title}
          />
        </div>
      </section>

      <InkDivider />

      <SectionBoundary>
        <AboutSection hideHeader />
      </SectionBoundary>

      <InkDivider direction="cream-to-hero" />
    </>
  );
}
