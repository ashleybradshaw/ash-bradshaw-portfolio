"use client";

import { gearPath, move, natural, turn, type Pose } from "@/lib/capabilityIconMotion";
import { DotRing } from "./parts";
import { PLATES, REGISTER_REST, RegisterArt, registerPose } from "./LayersRegister";
import { createCapabilityIcon } from "./createCapabilityIcon";
import styles from "./CapabilityIcon.module.css";

/** The change runs slower here, so the drift underneath stays the main event. */
const PACE = 0.78;
const TEETH = 30;

function pose(t: number): Pose {
  const parts = registerPose(t * PACE);
  const wheel = turn(t * 5);

  parts.wheel = { transform: wheel };
  parts.glow = { transform: wheel, opacity: 0.5 + 0.5 * natural(t, 8) };
  parts.bezel = { transform: turn(-t * 15) };

  // The plates slide on one diagonal like coupled pistons. The further back, the longer the stroke.
  PLATES.forEach((_, i) => {
    const stroke = (PLATES.length - i) * 0.9 * natural(t - i * 0.7);
    const part = parts[`plate${i}`];
    part.transform = `${move(stroke, stroke)} ${part.transform}`;
    if (i < PLATES.length - 1) part.opacity = 0.84 + 0.16 * natural(t - i * 1.6, 7);
  });
  return parts;
}

/** B2: plates slide like coupled pistons over a slow wheel, with a fine ring turning on top. */
export const LayersRegisterMicro = createCapabilityIcon({
  name: "LayersRegisterMicro",
  rest: REGISTER_REST / PACE,
  pose,
  art: (part) => (
    <RegisterArt
      part={part}
      under={
        <>
          <path {...part("wheel")} d={gearPath(TEETH, 4.2)} className={styles.toneTint} fillOpacity="0.7" />
          <path {...part("glow")} d={gearPath(TEETH, 4.2)} className={styles.spraySoft} fillOpacity="0.5" />
        </>
      }
      onFront={
        <g {...part("bezel")}>
          <DotRing r={24} count={24} className={styles.creamLine} size={1.5} />
        </g>
      }
    />
  ),
});
