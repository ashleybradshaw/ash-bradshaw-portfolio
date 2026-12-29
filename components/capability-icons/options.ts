import type { ComponentType } from "react";
import type { CapabilityIconProps } from "./createCapabilityIcon";
import { NoiseToFindings } from "./NoiseToFindings";

export type CapabilityIconOption = {
  id: string;
  name: string;
  Icon: ComponentType<CapabilityIconProps>;
  rationale: string;
  tempo: string;
  spray: string;
};

export type CapabilityIconRow = {
  id: string;
  title: string;
  options: readonly CapabilityIconOption[];
};

export const CAPABILITY_ICON_ROWS: readonly CapabilityIconRow[] = [
  {
    id: "b1",
    title: "B1. Noise to findings, playful",
    options: [
      {
        id: "b1-waveform",
        name: "Waveform",
        Icon: NoiseToFindings,
        rationale:
          "A dot surfs the wave, hops the first pin, circles as the dial closes, then lands as its centre.",
        tempo:
          "A smooth ride, a hop, a quick orbit and a sprung landing. Specks shake loose as the noise drops, then dissolve.",
        spray:
          "The surfer, its trail and the specks take the canvas colour, so the visitors stand apart from the bars.",
      },
    ],
  },
];
