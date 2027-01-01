import { MaskedTitle } from "@/components/MaskedTitle";
import { ShatterHeadline } from "@/components/ShatterHeadline";
import {
  typeDisplay,
  typeHeroEyebrow,
  typeIndexTitle,
  typeKickerLg,
  typeSection,
} from "@/lib/typography";

type HeaderTone = "cream" | "red";

type SectionHeaderProps = {
  subtitle: string;
  title: string;
  titleId: string;
  as?: "h1" | "h2";
  size?: "section" | "hero";
  tone?: HeaderTone;
  rule?: "before" | "after" | "none";
  /** Use the Masked Whip-Fade word reveal (homepage prototype). */
  maskedTitle?: boolean;
  /** Homepage hero only: wrap the h1 in the interactive shatter layer. */
  shatterTitle?: boolean;
  /** Homepage hero only: mark eyebrow, title and dotted strips for the first-load reveal. */
  introReveal?: boolean;
  /** Homepage hero only: keep the eyebrow and display title in the uppercase label voice. */
  homeHero?: boolean;
};

function DottedRuleSvg({ tone }: { tone: HeaderTone }) {
  return (
    <svg
      viewBox="0 0 1340 2"
      preserveAspectRatio="none"
      className="h-px w-full overflow-visible"
    >
      <path
        d="M0 1H1340"
        fill="none"
        stroke={tone === "red" ? "var(--hero-accent)" : "#E1DBC8"}
        strokeWidth="1"
        strokeLinecap="round"
        strokeDasharray="6 3"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

export function DottedRule({
  tone = "cream",
  introStrips,
}: {
  tone?: HeaderTone;
  /** Homepage hero only: split the rule into four drafted strips for the first-load reveal. */
  introStrips?: "title" | "after-cards";
}) {
  if (!introStrips) {
    return (
      <div
        aria-hidden="true"
        className="flex w-full min-w-0 items-center py-[50px]"
      >
        <DottedRuleSvg tone={tone} />
      </div>
    );
  }

  return (
    <div
      aria-hidden="true"
      className="flex w-full min-w-0 items-center py-[50px]"
      data-hero-strips={introStrips}
    >
      {[0, 1, 2, 3].map((index) => (
        <span
          key={index}
          className="hero-strip block min-w-0 flex-1 overflow-hidden"
          data-hero-strip={index}
        >
          {/* Shift a full-width rule so the four strips still read as one line at rest. */}
          <span
            className="block h-px"
            style={{
              width: "400%",
              marginLeft: `${index * -100}%`,
            }}
          >
            <DottedRuleSvg tone={tone} />
          </span>
        </span>
      ))}
    </div>
  );
}

export function SectionHeader({
  subtitle,
  title,
  titleId,
  as = "h2",
  size = "section",
  tone = "cream",
  rule = "before",
  maskedTitle = false,
  shatterTitle = false,
  introReveal = false,
  homeHero = false,
}: SectionHeaderProps) {
  const Heading = as;
  const inkClass = tone === "red" ? "text-[var(--hero-text)]" : "text-text-dark";
  const heroBreak = size === "hero" ? subtitle.indexOf(" & ") : -1;
  const titleClass = homeHero
    ? `w-full ${typeDisplay}`
    : size === "hero"
      ? `w-full ${typeIndexTitle}`
      : `w-full ${typeSection}`;
  const eyebrowClass = homeHero ? typeHeroEyebrow : typeKickerLg;

  return (
    <div className={`min-w-0 ${inkClass}`}>
      {rule === "before" ? <DottedRule tone={tone} /> : null}
      <header
        className={`flex flex-col items-center text-center ${
          rule === "before" ? "pb-[50px]" : ""
        }`}
      >
        <p
          className={`w-full ${eyebrowClass}`}
          data-hero-eyebrow={introReveal ? "" : undefined}
        >
          {heroBreak > 0 ? (
            <>
              <span className="max-md:block">{subtitle.slice(0, heroBreak)}</span>{" "}
              <span className="max-md:block">{subtitle.slice(heroBreak + 1)}</span>
            </>
          ) : (
            subtitle
          )}
        </p>
        {maskedTitle && Heading === "h2" ? (
          <MaskedTitle as="h2" id={titleId} className={titleClass} text={title} />
        ) : shatterTitle ? (
          <ShatterHeadline>
            <Heading id={titleId} className={titleClass}>
              {title}
            </Heading>
          </ShatterHeadline>
        ) : (
          <Heading id={titleId} className={titleClass}>
            {title}
          </Heading>
        )}
      </header>
      {rule === "after" ? (
        <DottedRule tone={tone} introStrips={introReveal ? "title" : undefined} />
      ) : null}
    </div>
  );
}
