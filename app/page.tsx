import { ActivitySection } from "@/components/Activity";
import Image from "next/image";
import { AboutSection } from "@/components/AboutSection";
import { HeroPreload } from "@/components/HeroPreload";
import { SectionBoundary } from "@/components/SectionBoundary";
import { OpenProjectLink } from "@/components/Buttons";
import { HeroCards } from "@/components/HeroCards";
import { MaskedTitle } from "@/components/MaskedTitle";
import { ScrollFocal } from "@/components/ScrollFocal";
import { InkDivider } from "@/components/InkDivider";
import { PortraitRevealGate } from "@/components/PortraitRevealGate";
import { ReferralsSection } from "@/components/ReferralsSection";
import { DottedRule, SectionHeader } from "@/components/SectionHeader";
import { SelectedWorksGrid } from "@/components/SelectedWorksGrid";
import { ServicesSection } from "@/components/ServicesSection";
import { getCareerArc, getFeaturedProjects, getHero, getSelectedWorks } from "@/lib/content";
import { withProjectMediaBlur } from "@/lib/mediaBlur";
import {
  typeBodyFlush,
  typeBodyFlushRegular,
  typeDeck,
  typeKickerLg,
  typeNarrowTitle,
} from "@/lib/typography";

const cardTitleClass = typeDeck;

const cardBodyLeadClass = typeBodyFlush;

const cardBodySupportClass = `${typeBodyFlushRegular} text-[color-mix(in_srgb,var(--hero-on-accent)_85%,transparent)]`;

export default async function Home() {
  const hero = getHero();
  const careerArc = getCareerArc();
  const selectedWorks = getSelectedWorks();
  const projects = await Promise.all(
    getFeaturedProjects().map((project) => withProjectMediaBlur(project)),
  );

  return (
    <>
      <HeroPreload href="/ashley-portrait.webp" />
      <section
        id="top"
        aria-labelledby="hero-title"
        className="hero-canvas w-full pt-[72px] md:pt-[88px]"
      >
        <div className="mx-auto w-full max-w-[1440px] px-5 pt-8 sm:px-8 lg:px-[50px]">
          <SectionHeader
            as="h1"
            size="hero"
            tone="red"
            rule="after"
            titleId="hero-title"
            shatterTitle
            introReveal
            homeHero
            subtitle={hero.subtitle}
            title={hero.title}
          />

          <HeroCards cards={hero.cards} />

          <DottedRule tone="red" introStrips="after-cards" />
        </div>
      </section>

      <section
        id="career-arc"
        aria-labelledby="career-arc-title"
        className="hero-canvas relative z-[1] m-0 w-full"
        data-home-reveal=""
      >
        <div className="mx-auto w-full max-w-[1440px] px-5 pb-14 sm:px-8 sm:pb-16 md:pb-20 lg:px-[50px] lg:pb-24">
          <ScrollFocal>
          <div className="shadow-card-elevated relative min-h-[609px] overflow-hidden rounded-sm bg-[var(--hero-accent)] transition-colors duration-[400ms] ease-in-out md:min-h-[680px] xl:min-h-[609px]">
            <Image
              src="/ashley-portrait.webp"
              alt="Ashley Bradshaw"
              fill
              priority
              preload
              sizes="(min-width: 1440px) 1340px, 100vw"
              className="object-cover object-[50%_68%] md:object-[72%_60%] xl:object-[50%_68%]"
            />
            <PortraitRevealGate />
            <div
              aria-hidden="true"
              className="absolute inset-0 career-arc-scrim bg-[linear-gradient(24deg,var(--hero-accent)_30.5%,transparent_69.5%)] mix-blend-multiply md:bg-[linear-gradient(90deg,var(--hero-accent)_0%,var(--hero-accent)_42%,transparent_72%)] xl:bg-[linear-gradient(24deg,var(--hero-accent)_30.5%,transparent_69.5%)]"
            />
            <div className="relative z-10 flex min-h-[609px] w-full flex-col justify-end gap-5 px-8 pb-[50px] pt-8 md:min-h-[680px] md:w-[48%] md:max-w-[50%] md:px-8 md:pb-12 md:pt-10 xl:min-h-[609px] xl:w-auto xl:max-w-[660px] xl:px-10 xl:pb-[50px] xl:pt-8">
              <header className="flex flex-col">
                {careerArc.kicker ? (
                  <p className={`${typeKickerLg} text-[var(--hero-on-accent)]`}>
                    {careerArc.kicker}
                  </p>
                ) : null}
                <MaskedTitle
                  as="h2"
                  id="career-arc-title"
                  className={`${typeNarrowTitle} text-[var(--hero-on-accent)]`}
                  text={careerArc.title.replace(/\bwith AI\b/, "with\u00A0AI")}
                />
              </header>
              {careerArc.heading ? (
                <h3 className={`${cardTitleClass} text-[var(--hero-on-accent)]`}>
                  {careerArc.heading}
                </h3>
              ) : null}
              <div className="flex flex-col gap-6">
                {careerArc.paragraphs.map((paragraph, index) => (
                  <p
                    key={paragraph}
                    className={
                      index === 0
                        ? `${cardBodyLeadClass} text-[var(--hero-on-accent)]`
                        : cardBodySupportClass
                    }
                  >
                    {paragraph}
                  </p>
                ))}
              </div>
            </div>
          </div>
          </ScrollFocal>
        </div>
      </section>

      <InkDivider />

      <SectionBoundary>
        <ServicesSection />
      </SectionBoundary>

      <section
        id="works"
        aria-labelledby="selected-works-title"
        className="m-0 w-full bg-cream-1 text-text-dark"
        data-home-reveal=""
      >
        <div className="mx-auto w-full max-w-[1440px] px-5 pb-16 sm:px-8 lg:px-[50px] lg:pb-24">
          <SectionHeader
            titleId="selected-works-title"
            subtitle={selectedWorks.subtitle}
            title={selectedWorks.title}
            maskedTitle
          />

          <SectionBoundary>
            <SelectedWorksGrid projects={projects} />
          </SectionBoundary>

          <div className="mt-8 flex justify-center lg:mt-10">
            <OpenProjectLink href="/works">View all works</OpenProjectLink>
          </div>
        </div>
      </section>

      <SectionBoundary>
        <AboutSection focalMotion />
      </SectionBoundary>

      <SectionBoundary>
        <ActivitySection titleId="activity-title" maskedTitle />
      </SectionBoundary>

      <SectionBoundary>
        <ReferralsSection />
      </SectionBoundary>

      <InkDivider direction="cream-to-hero" />
    </>
  );
}
