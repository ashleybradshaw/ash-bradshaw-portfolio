"use client";

import { useState, type ReactNode } from "react";
import { buttonClasses } from "@/components/Buttons";
import { useHeroTokens } from "@/components/HeroTokensProvider";
import { COBALT_CHARTREUSE } from "@/lib/accessibleColorPair";
import { typeCardTitle, typeLabel, typeSmall, typeTitle } from "@/lib/typography";
import { CAPABILITY_ICON_ROWS, type CapabilityIconOption } from "./options";

const PAIRS = [
  { label: "Cobalt and lime", pair: COBALT_CHARTREUSE },
  { label: "Orange and violet", pair: { bg: "#FFB074", text: "#2A0A52" } },
  { label: "Forest and pink", pair: { bg: "#04281C", text: "#FFB0D0" } },
];

const TEMPOS = [
  { label: "Quarter", value: 0.25 },
  { label: "Half", value: 0.5 },
  { label: "Designed", value: 1 },
  { label: "Brisk", value: 1.5 },
];

function Control({
  pressed,
  onClick,
  children,
}: {
  pressed?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      className={buttonClasses({
        size: "sm",
        variant: pressed ? "filled" : "basic",
        className: pressed ? "btn-hit btn-tone-cream" : "btn-hit",
      })}
    >
      {children}
    </button>
  );
}

function ControlGroup({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div role="group" aria-label={label}>
      <p className={`${typeLabel} mb-2 text-taupe-ink`}>{label}</p>
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  );
}

/** The same icon at 2x, at the live card size, and small. */
function Sizes({ children }: { children: ReactNode }) {
  return (
    <div className="grid items-end gap-6 sm:grid-cols-[minmax(0,432px)_216px]">
      <div data-size="2x" className="aspect-square w-full max-w-[432px]">
        {children}
      </div>
      <div className="grid gap-6">
        <div data-size="small" className="size-[96px]">
          {children}
        </div>
        <div data-size="card" className="size-[216px]">
          {children}
        </div>
      </div>
    </div>
  );
}

function OptionNotes({ option }: { option: CapabilityIconOption }) {
  return (
    <figcaption className="max-w-[60ch]">
      <h3 className={typeCardTitle}>{option.name}</h3>
      <p className={`mt-1 ${typeSmall}`}>{option.rationale}</p>
      <dl className={`mt-4 grid gap-3 text-taupe-ink ${typeSmall}`}>
        <div>
          <dt className="font-bold">Tempo</dt>
          <dd>{option.tempo}</dd>
        </div>
        <div>
          <dt className="font-bold">Spray</dt>
          <dd>{option.spray}</dd>
        </div>
      </dl>
    </figcaption>
  );
}

export function CapabilityIconsLab() {
  const { tokens, isHouse, randomize, apply, reset } = useHeroTokens();
  const [tempo, setTempo] = useState(1);
  const [still, setStill] = useState(false);
  const [replay, setReplay] = useState(0);

  return (
    <div className="mx-auto w-full max-w-[1440px] px-5 pb-24 sm:px-8 lg:px-[50px]">
      <div className="z-10 flex flex-wrap gap-x-10 gap-y-5 border-b border-cream-3 bg-cream-1 py-5 lg:sticky lg:top-[76px]">
        <ControlGroup label="Spray colour">
          <Control pressed={isHouse} onClick={reset}>
            House
          </Control>
          {PAIRS.map(({ label, pair }) => (
            <Control
              key={label}
              pressed={tokens.bg === pair.bg && tokens.text === pair.text}
              onClick={() => apply(pair)}
            >
              {label}
            </Control>
          ))}
          <Control onClick={randomize}>Spray</Control>
        </ControlGroup>
        <ControlGroup label="Tempo">
          {TEMPOS.map(({ label, value }) => (
            <Control key={label} pressed={tempo === value} onClick={() => setTempo(value)}>
              {label}
            </Control>
          ))}
          <Control onClick={() => setReplay((count) => count + 1)}>Replay</Control>
        </ControlGroup>
        <ControlGroup label="Accessibility">
          <Control pressed={still} onClick={() => setStill((on) => !on)}>
            Reduced motion
          </Control>
        </ControlGroup>
      </div>

      {CAPABILITY_ICON_ROWS.map(({ id, title, options }) => (
        <section key={id} aria-labelledby={`lab-${id}`} className="border-b border-cream-3 py-14">
          <h2 id={`lab-${id}`} className={typeTitle}>
            {title}
          </h2>
          <div className="mt-8 grid gap-x-6 gap-y-16 min-[1400px]:grid-cols-2">
            {options.map((option) => (
              <figure key={option.id} data-option={option.id} className="grid content-start gap-8">
                <Sizes>
                  <option.Icon tempo={tempo} still={still} replay={replay} />
                </Sizes>
                <OptionNotes option={option} />
              </figure>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
