import type { ComponentType } from "react";
import type { CapabilityIconProps } from "./createCapabilityIcon";
import { LayersOrbit } from "./LayersOrbit";
import { LensOrbit } from "./LensOrbit";
import { NoiseToFindings } from "./NoiseToFindings";
import { RotorOrbit } from "./RotorOrbit";
import { WaveformOrbit } from "./WaveformOrbit";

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
  {
    id: "d",
    title: "D. Orbit",
    options: [
      {
        id: "d-waveform",
        name: "Waveform",
        Icon: WaveformOrbit,
        rationale:
          "Noise fills the gaps between the bars. The core leaves the hub and rides over them, and each bar it passes settles into two clean peaks, marked by an open and a filled node.",
        tempo:
          "Bars settle softly one after another, nodes spring on, and at rest one peak rises as the other falls.",
        spray: "The two finding bars, their nodes and the hub take the card ink. The other bars take its mid tone.",
      },
      {
        id: "d-rotor",
        name: "Rotor",
        Icon: RotorOrbit,
        rationale:
          "Blades and nodes stray out of balance. The core laps the wheel and swings each one back to its place, then the crop marks close in as it lands.",
        tempo:
          "The wheel turns once in 22 seconds, as the hero hub does. Each arm settles softly, and the crop marks snap.",
        spray: "Blades, filled nodes and the hub take the card ink. Spokes, open nodes and crop marks take its mid tone.",
      },
      {
        id: "d-layers",
        name: "Layers",
        Icon: LayersOrbit,
        rationale:
          "Four cards slip out of line. The core passes them from back to front, each one slides on to a pair of shared rails, and the stack closes when it lands.",
        tempo:
          "Cards settle one by one, the rails draw at the same pace, and the closed stack breathes along its diagonal.",
        spray: "The front card and hub take the card ink, the middle cards its mid tone, and the back card stays dashed.",
      },
      {
        id: "d-lens",
        name: "Lens",
        Icon: LensOrbit,
        rationale:
          "The rings break open and drift out of focus. The core swings out on a hand, and its sweep draws every ring closed and back on centre.",
        tempo:
          "One smooth sweep closes all three rings. They settle on centre behind it, then the crosshair snaps in.",
        spray: "The hand, inner ring and hub take the card ink. The outer rings and crosshair take its mid tone.",
      },
    ],
  },
];
