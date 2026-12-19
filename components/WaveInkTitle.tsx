"use client";

import { Fragment } from "react";

type WaveInkTitleProps = {
  text: string;
  className?: string;
  id?: string;
};

/**
 * Wave Ink entrance for the project H1: letters ink in one after another,
 * opacity 0.18 to 1, 0.35s each, 0.03s apart, house curve. Pure CSS, so it
 * runs on first paint with no hydration mismatch and no layout shift.
 * Reduced motion shows the settled title straight away.
 */
export function WaveInkTitle({ text, className, id }: WaveInkTitleProps) {
  const words = text.split(/\s+/).filter(Boolean);
  let letter = 0;

  return (
    <h1 id={id} className={className ? `wave-ink ${className}` : "wave-ink"} aria-label={text}>
      {words.map((word, wordIndex) => (
        <Fragment key={`${word}-${wordIndex}`}>
          <span aria-hidden="true" className="inline-block whitespace-nowrap">
            {Array.from(word).map((char, charIndex) => {
              const delay = letter * 30;
              letter += 1;
              return (
                <span
                  key={`${char}-${charIndex}`}
                  className="wave-ink-char"
                  style={{ animationDelay: `${delay}ms` }}
                >
                  {char}
                </span>
              );
            })}
          </span>
          {wordIndex < words.length - 1 ? " " : null}
        </Fragment>
      ))}
    </h1>
  );
}
