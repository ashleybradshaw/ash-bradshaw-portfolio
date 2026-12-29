"use client";

import {
  lerp,
  move,
  natural,
  settle,
  smooth,
  snap,
  spring,
  turn,
  type Pose,
} from "@/lib/capabilityIconMotion";
import {
  Hub,
  ORBIT_REST,
  ORBIT_VIEWBOX,
  Orbit,
  STORY,
  Tuck,
  orbitPose,
  passes,
} from "./orbit";
import { createCapabilityIcon } from "./createCapabilityIcon";
import styles from "./orbit.module.css";

const HALF = 11;
const RADIUS = 2.9;
/** Where a line along the stack touches the rounded corner of a card. */
const CORNER = HALF - RADIUS * (1 - Math.SQRT1_2);
const STEP = 4.1;
const OPEN_STEP = 5.1;

/** Back to front. `slip` is how far each card drifts off the shared diagonal. */
const CARDS = [
  { slip: 2.6, tilt: -7, className: styles.reticle, dashed: true },
  { slip: -2.8, tilt: 6, className: styles.mid },
  { slip: 2.4, tilt: -5, className: styles.mid },
  { slip: -1.8, tilt: 5, className: styles.focal },
].map((card, i) => ({ ...card, i, place: i - 1.5, found: passes(0.375 + i * 0.165) }));

const FRONT = CARDS[CARDS.length - 1];
const RAIL_ENDS = [-1.5, 1.5].flatMap((place) => [-1, 1].map((side) => ({ place, side })));

/** Cards move apart together, breathe together, and close up when the core lands. */
const stepAt = (t: number) => {
  const s = t % STORY.loop;
  const open = smooth(s, STORY.stir, 0.9) - settle(s, STORY.land);
  return lerp(STEP + 0.22 * natural(t), OPEN_STEP, open);
};

function cardAt(card: (typeof CARDS)[number], t: number) {
  const s = t % STORY.loop;
  const noise = smooth(s, STORY.stir + card.i * 0.1, 0.8) - settle(s, card.found);
  const along = card.place * stepAt(t);
  return { x: along + card.slip * noise, y: along - card.slip * noise, tilt: card.tilt * noise };
}

function pose(t: number): Pose {
  const s = t % STORY.loop;
  const loop = t - s;
  const step = stepAt(t);
  const parts = orbitPose(t, { hub: (moment) => cardAt(FRONT, loop + moment) });

  for (const card of CARDS) {
    const { x, y, tilt } = cardAt(card, t);
    parts[`card${card.i}`] = { transform: `${move(x, y)} ${turn(tilt)}` };
  }
  // The rails run from the first card to the last as each one drops on to them.
  const fade = 1 - snap(s, STORY.land);
  parts.rails = { opacity: s < CARDS[0].found ? 0 : fade };
  parts.rail = {
    draw: smooth(s, CARDS[0].found, FRONT.found - CARDS[0].found),
  };
  RAIL_ENDS.forEach(({ place, side }, k) => {
    const found = place < 0 ? CARDS[0].found : FRONT.found;
    const at = place * step;
    parts[`end${k}`] = {
      transform: `${move(at + side * CORNER, at - side * CORNER)} scale(${spring(s, found).toFixed(3)})`,
    };
  });
  return parts;
}

const card = { x: -HALF, y: -HALF, width: HALF * 2, height: HALF * 2, rx: RADIUS };
const REACH = 1.5 * OPEN_STEP;
const RAILS = [-1, 1]
  .map((side) => {
    const x = side * CORNER;
    return `M${x - REACH} ${-x - REACH}L${x + REACH} ${-x + REACH}`;
  })
  .join("");

/** D: the core laps the stack and slides four loose cards on to shared rails, back to front. */
export const LayersOrbit = createCapabilityIcon({
  name: "LayersOrbit",
  viewBox: ORBIT_VIEWBOX,
  rest: ORBIT_REST,
  pose,
  art: (part) => (
    <Orbit part={part}>
      {CARDS.map(({ i, place, className, dashed }) => (
        <Tuck key={i} x={-1.7 * place} y={-1.7 * place}>
          <rect
            {...part(`card${i}`)}
            {...card}
            className={`${styles.paper} ${className}`}
            strokeDasharray={dashed ? "1.5 3.5" : undefined}
          />
        </Tuck>
      ))}
      <g className={styles.collapseParts}>
        <g {...part("rails")}>
          <path
            {...part("rail")}
            d={RAILS}
            pathLength={2}
            strokeDasharray="1 1.2"
            className={styles.mid}
          />
          {RAIL_ENDS.map((_, k) => (
            <circle key={k} {...part(`end${k}`)} r="1.35" className={styles.focalFill} />
          ))}
        </g>
      </g>
      <Tuck x={-1.7 * FRONT.place} y={-1.7 * FRONT.place}>
        <Hub part={part} />
      </Tuck>
    </Orbit>
  ),
});
