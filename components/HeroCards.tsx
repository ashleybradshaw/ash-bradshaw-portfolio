import { Download } from "lucide-react";
import { OutlinedCta } from "@/components/Buttons";
import { HeroCardIcon } from "@/components/HeroCardIcons";
import { Iridescence } from "@/components/Iridescence";
import type { HeroCard } from "@/lib/content";
import styles from "./HeroCards.module.css";

const CV_HREF = "/Ashley-Bradshaw-CV.pdf";
const CV_FILENAME = "Ashley-Bradshaw-CV.pdf";

function isExternalHref(href: string) {
  return href.startsWith("http://") || href.startsWith("https://");
}

function cardSurfaceClass(id: string) {
  switch (id) {
    case "who-i-am":
      return styles.who;
    case "where-i-am":
      return `${styles.now} ${styles.cardBordered}`;
    case "core-philosophy":
      return `${styles.philosophy} ${styles.cardBordered}`;
    case "case-study":
      return `${styles.study} ${styles.cardBordered}`;
    default:
      return styles.who;
  }
}

function ctaClass(id: string) {
  switch (id) {
    case "who-i-am":
      return styles.whoCta;
    case "where-i-am":
      return styles.nowCta;
    case "core-philosophy":
      return styles.philosophyCta;
    case "case-study":
      return styles.studyCta;
    default:
      return styles.whoCta;
  }
}

function HeroCardArticle({
  card,
  index,
}: {
  card: HeroCard;
  index: number;
}) {
  const copy = (
    <div className={styles.copy}>
      <p className={`${styles.eyebrow} type-label`}>{card.title}</p>
      <h2 className={`${styles.lead} type-card-title`}>{card.lead}</h2>
      <p className={`${styles.body} type-small-compact`}>{card.body}</p>
    </div>
  );

  const cta = (
    <OutlinedCta
      href={card.href}
      external={isExternalHref(card.href)}
      className={`${styles.cta} ${ctaClass(card.id)}`}
      hoverSound
    >
      {card.cta}
    </OutlinedCta>
  );

  const actions =
    card.id === "where-i-am" ? (
      <div className={styles.nowActions}>
        {cta}
        <a
          href={CV_HREF}
          download={CV_FILENAME}
          data-ui-sound=""
          aria-label="Download CV (PDF)"
          className={`${styles.cvPill} type-link`}
        >
          <Download size={14} strokeWidth={2} aria-hidden="true" />
          Download CV
        </a>
      </div>
    ) : (
      cta
    );

  if (card.id === "core-philosophy") {
    return (
      <article
        className={`${styles.card} ${cardSurfaceClass(card.id)}`}
        data-hero-card={index}
      >
        <Iridescence className={styles.shader} />
        <div className={styles.scrim} aria-hidden="true" />
        <div className={styles.philosophyInner}>
          <div className={styles.icon}>
            <HeroCardIcon id={card.id} />
          </div>
          {copy}
          {actions}
        </div>
      </article>
    );
  }

  const showDots = card.id === "who-i-am" || card.id === "where-i-am";

  return (
    <article
      className={`${styles.card} ${cardSurfaceClass(card.id)}`}
      data-hero-card={index}
    >
      {showDots ? <div className={styles.dots} aria-hidden="true" /> : null}
      <div className={styles.icon}>
        <HeroCardIcon id={card.id} />
      </div>
      {copy}
      {actions}
    </article>
  );
}

export function HeroCards({ cards }: { cards: HeroCard[] }) {
  return (
    <div className={styles.grid}>
      {cards.map((card, index) => (
        <HeroCardArticle key={card.id} card={card} index={index} />
      ))}
    </div>
  );
}
