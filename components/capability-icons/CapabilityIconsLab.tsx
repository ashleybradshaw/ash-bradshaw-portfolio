"use client";

import { useState, type ReactNode } from "react";
import { buttonClasses } from "@/components/Buttons";
import { CoreCapabilityIcon } from "@/components/CoreCapabilityIcon";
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

const BUILT_ON_B = ["B1", "B2", "C1", "C2"];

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
    <div className="flex flex-wrap items-end gap-x-8 gap-y-6">
      <div data-size="2x" className="aspect-square w-full max-w-[432px]">
        {children}
      </div>
      <div data-size="card" className="size-[216px]">
        {children}
      </div>
      <div data-size="small" className="size-[96px]">
        {children}
      </div>
    </div>
  );
}

function OptionNotes({ label, option }: { label: string; option: CapabilityIconOption }) {
  return (
    <figcaption className="max-w-[48ch]">
      <h3 className={typeCardTitle}>
        {label}. {option.name}
      </h3>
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
        <ControlGroup label="Tempo, new options">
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

      {CAPABILITY_ICON_ROWS.map(({ kind, title, options, refinements, drawings }) => (
        <section key={kind} aria-labelledby={`lab-${kind}`} className="border-b border-cream-3 py-14">
          <h2 id={`lab-${kind}`} className={typeTitle}>
            {title}
          </h2>
          <div className="mt-8 grid gap-x-3 gap-y-14 min-[1400px]:grid-cols-3">
            <figure data-current={kind} className="grid content-start gap-8">
              <Sizes>
                <CoreCapabilityIcon kind={kind} still={still} />
              </Sizes>
              <figcaption className={typeCardTitle}>Current, live on the home page</figcaption>
            </figure>
            {options.map((option, i) => (
              <figure key={option.id} data-option={option.id} className="grid content-start gap-8">
                <Sizes>
                  <option.Icon tempo={tempo} still={still} replay={replay} />
                </Sizes>
                <OptionNotes label={i === 0 ? "A" : "B"} option={option} />
              </figure>
            ))}
          </div>
          {[...refinements, ...drawings].map((option, i) => (
            <figure
              key={option.id}
              data-option={option.id}
              className="mt-14 grid items-center gap-8 border-t border-cream-3 pt-14 lg:grid-cols-[auto_minmax(0,1fr)] lg:gap-x-16"
            >
              <Sizes>
                <option.Icon tempo={tempo} still={still} replay={replay} />
              </Sizes>
              <OptionNotes label={BUILT_ON_B[i]} option={option} />
            </figure>
          ))}
        </section>
      ))}
    </div>
  );
}
