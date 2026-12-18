import { CheckAvailabilityButton } from "@/components/Buttons";
import { CopyEmailButton } from "@/components/CopyEmailButton";
import { MotionSection } from "@/components/MotionSection";
import { RoleBreakdown } from "@/components/RoleBreakdown";
import { ScrollFocal } from "@/components/ScrollFocal";
import { SectionHeader } from "@/components/SectionHeader";
import { getAbout, getExperience } from "@/lib/content";
import { typeBody, typeDeck, typeKicker } from "@/lib/typography";

type AboutSectionProps = {
  hideHeader?: boolean;
  /** Homepage prototype: swap the one-shot MotionSection fade for scroll-linked focal motion. */
  focalMotion?: boolean;
};

export function AboutSection({
  hideHeader = false,
  focalMotion = false,
}: AboutSectionProps) {
  const about = getAbout();
  const experience = getExperience();
  const Subheading = hideHeader ? "h2" : "h3";
  const Section = focalMotion ? "section" : MotionSection;

  const leftColumn = (
        <div className="flex max-w-[65ch] flex-col items-start gap-8 p-5">
          <Subheading className={`${typeKicker} text-text-dark`}>
            {about.headline}
          </Subheading>
          {about.sell.map((paragraph, index) => (
            <p key={`sell-${index}`} className={`${typeBody} text-text-dark`}>
              {paragraph}
            </p>
          ))}
          <div id="availability" className="flex flex-wrap items-center gap-3">
            <CheckAvailabilityButton>{about.availabilityCta}</CheckAvailabilityButton>
            <CopyEmailButton />
          </div>
          <Subheading className={`${typeKicker} text-text-dark`}>
            {about.originsTitle}
          </Subheading>
          <div className="flex w-full flex-col gap-8">
            {about.origins.map((paragraph, index) => (
              <p key={`origins-${index}`} className={`${typeBody} text-text-dark`}>
                {paragraph}
              </p>
            ))}
          </div>
        </div>
  );

  const rightColumn = (
        <div className="flex w-full max-w-[620px] shrink-0 flex-col lg:pt-5">
          <header className="flex flex-col pb-8">
            <p className={`${typeKicker} text-taupe-ink`}>{experience.subtitle}</p>
            <Subheading className={`${typeDeck} text-taupe-ink`}>
              {experience.title}
            </Subheading>
          </header>
          <RoleBreakdown roles={experience.roles} earlyCareer={experience.earlyCareer} />
        </div>
  );

  return (
    <Section
      id="about"
      aria-labelledby={hideHeader ? "about-page-title" : "about-title"}
      className="relative z-0 -mt-px bg-cream-1 text-text-dark"
    >
      <div className="mx-auto w-full max-w-[1440px] px-5 sm:px-8 lg:px-[50px]">
        {hideHeader ? null : (
          <SectionHeader
            titleId="about-title"
            subtitle={about.subtitle}
            title={about.title}
            maskedTitle={focalMotion}
          />
        )}

        <div
          className={`flex flex-col items-start gap-12 pb-16 lg:flex-row lg:justify-between lg:gap-10 lg:pb-24 ${
            hideHeader ? "pt-12 lg:pt-16" : ""
          }`}
        >
          {focalMotion ? (
            <>
              <ScrollFocal className="w-full max-w-[65ch]">
                {leftColumn}
              </ScrollFocal>
              <ScrollFocal className="flex w-full max-w-[620px] shrink-0 flex-col">
                {rightColumn}
              </ScrollFocal>
            </>
          ) : (
            <>
              {leftColumn}
              {rightColumn}
            </>
          )}
        </div>
      </div>
    </Section>
  );
}
