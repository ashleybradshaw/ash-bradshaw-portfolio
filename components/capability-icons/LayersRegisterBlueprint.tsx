"use client";

import {
  engage,
  lerp,
  move,
  present,
  scale,
  trace,
  travel,
  turn,
  type Pose,
} from "@/lib/capabilityIconMotion";
import { PLATES } from "./LayersRegister";
import { Datum, Dimension, Drawn, dimensionPose } from "./drafting";
import { createCapabilityIcon } from "./createCapabilityIcon";
import styles from "./drafting.module.css";

const CARD = 84;
const TILE = 46;
const OFFSETS = [-24, -8, 8, 24];
const WEIGHTS = [styles.hair, styles.stone, styles.medium, styles.heavy];

/** Seconds. Rests on the stack until DRAW, and on one sheet from CLEAR to RELAX. */
const TIMES = { loop: 9.4, draw: 0.8, deal: 1.7, stack: 3.7, lock: 5.05, clear: 5.6, relax: 7.8 };

/** Each sheet moves like a plotter: across first, then down. The front one leads. */
function sheetAt(i: number, s: number) {
  const { deal, stack, relax } = TIMES;
  const lag = (PLATES.length - 1 - i) * 0.08;
  const [column, row] = PLATES[i].grid;
  const back = travel(s, relax + lag, 0.8);
  const along = (tile: number, delay: number) => {
    const out = travel(s, deal + delay + lag, 0.55);
    const home = travel(s, stack + delay + lag, 0.55);
    return OFFSETS[i] * (1 - out + back) + tile * TILE * (out - home);
  };
  return { x: along(column, 0), y: along(row, 0.55) };
}

function pose(t: number): Pose {
  const { loop, draw, deal, stack, lock, clear, relax } = TIMES;
  const s = t % loop;
  const sheets = PLATES.map((_, i) => sheetAt(i, s));
  const shown = present(s, deal, lock);
  const locked = engage(s, lock) - travel(s, relax, 0.4);

  const parts: Pose = {
    tiles: { draw: trace(s, draw, stack, 0.8) },
    centre: { draw: trace(s, stack - 0.4, clear, 0.6) },
    crops: { draw: trace(s, lock, relax, 0.3) },
    targets: { opacity: present(s, draw + 0.4, clear) },
    focus: { transform: scale(lerp(0.8, 1, locked)) },
    ...dimensionPose(
      "across",
      move((sheets[2].x + sheets[3].x) / 2, 103),
      (sheets[3].x - sheets[2].x) / 2,
      shown,
    ),
    ...dimensionPose(
      "down",
      `${move(103, (sheets[1].y + sheets[3].y) / 2)} ${turn(90)} ${scale(1, -1)}`,
      (sheets[3].y - sheets[1].y) / 2,
      shown,
    ),
  };
  sheets.forEach(({ x, y }, i) => {
    parts[`sheet${i}`] = { transform: move(x, y) };
  });
  return parts;
}

/** What each sheet carries. Only when all four are in register do they read as one target. */
const FRAGMENTS = [
  <circle key="ring" r="30" className={styles.medium} />,
  <path key="cross" d="M0-36V-13M0 13V36M-36 0H-13M13 0H36" className={styles.medium} />,
  <circle key="inner" r="20" className={styles.stone} />,
];

/** C1: four sheets are measured out to a grid, then brought into register as one drawing. */
export const LayersRegisterBlueprint = createCapabilityIcon({
  name: "LayersRegisterBlueprint",
  rest: 6.8,
  pose,
  art: (part) => (
    <g className={styles.sheet}>
      <Drawn
        part={part}
        name="tiles"
        d="M-46-108V108M46 108V-108M-108 46H108M108-46H-108"
        strokes={4}
        className={styles.hair}
      />
      <Drawn part={part} name="centre" d="M0-108V108M108 0H-108" strokes={2} className={styles.hair} />
      <g {...part("targets")}>
        <g className={styles.fine}>
          {[0, -90].map((angle) => (
            <g key={angle} transform={`${turn(angle)} ${move(0, -103)}`}>
              <circle r="5" className={styles.hair} />
              <path d="M-9 0H9M0-9V9" className={styles.hair} />
            </g>
          ))}
        </g>
      </g>
      <Dimension part={part} name="across" reach={13} />
      <Dimension part={part} name="down" reach={13} />
      {WEIGHTS.map((weight, i) => (
        <rect
          key={i}
          {...part(`sheet${i}`)}
          x={-CARD / 2}
          y={-CARD / 2}
          width={CARD}
          height={CARD}
          className={`${styles.paper} ${weight}`}
          fillOpacity="0.72"
        />
      ))}
      {FRAGMENTS.map((fragment, i) => (
        <g key={i} {...part(`sheet${i}`)}>
          {fragment}
        </g>
      ))}
      <g {...part("sheet3")}>
        <g {...part("focus")}>
          <Datum />
        </g>
      </g>
      <Drawn
        part={part}
        name="crops"
        d="M-42-50V-70M-50-42H-70M42-50V-70M50-42H70M42 50V70M50 42H70M-42 50V70M-50 42H-70"
        strokes={8}
        className={styles.medium}
      />
    </g>
  ),
});
