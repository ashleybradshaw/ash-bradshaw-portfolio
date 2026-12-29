import type { ComponentType } from "react";
import type { CoreCapabilityIconKind } from "@/lib/coreCapabilityMotion";
import type { CapabilityIconProps } from "./createCapabilityIcon";
import { LayersCrank } from "./LayersCrank";
import { LayersRegister } from "./LayersRegister";
import { LensCouple } from "./LensCouple";
import { LensIris } from "./LensIris";
import { RotorEscapement } from "./RotorEscapement";
import { RotorFrame } from "./RotorFrame";
import { SignalBeam } from "./SignalBeam";
import { SignalDial } from "./SignalDial";

export type CapabilityIconOption = {
  id: string;
  name: string;
  Icon: ComponentType<CapabilityIconProps>;
  rationale: string;
  tempo: string;
  spray: string;
};

export type CapabilityIconRow = {
  kind: CoreCapabilityIconKind;
  title: string;
  options: readonly [CapabilityIconOption, CapabilityIconOption];
};

/** Option A is always a mechanism. Option B always resolves from complex to simple. */
export const CAPABILITY_ICON_ROWS: readonly CapabilityIconRow[] = [
  {
    kind: "signal",
    title: "Waveform",
    options: [
      {
        id: "signal-a",
        name: "Walking beam",
        Icon: SignalBeam,
        rationale:
          "The two ring pins become the ends of one beam, so when one peak rises the other has to fall.",
        tempo:
          "The wheel snaps on a tooth, the beam springs over, and the bars follow outwards a moment later. A marker steps along the rail at half the pace.",
        spray:
          "Beam, pins and left envelope in the text colour. Rail marker, traced bar and right envelope in the canvas colour.",
      },
      {
        id: "signal-b",
        name: "Noise to findings",
        Icon: SignalDial,
        rationale:
          "The waveform curls into a dial, the noise drops away, and two findings are left facing each other.",
        tempo:
          "Natural breathing, a smooth curl, a sprung knock as the ends meet, then a snap to the simple dial.",
        spray:
          "The two findings, their pins and the line that joins them in the text colour. Quiet bars and the inner orbit in the canvas colour.",
      },
    ],
  },
  {
    kind: "pinwheel",
    title: "Rotor",
    options: [
      {
        id: "pinwheel-a",
        name: "Escapement",
        Icon: RotorEscapement,
        rationale:
          "The blades are the teeth of an escape wheel, and a pendulum lets them through one at a time.",
        tempo:
          "The pendulum swings naturally, each release springs and recoils off the pallet, and the pale wheel behind eases round at half the pace.",
        spray:
          "Pallets and pendulum bob in the text colour, where the work happens. Alternate blades and the slow wheel in the canvas colour.",
      },
      {
        id: "pinwheel-b",
        name: "Blades to frame",
        Icon: RotorFrame,
        rationale:
          "Eight blades slide and pivot into the dotted frame that was always behind them, and four orbiting dots fill its gaps.",
        tempo:
          "Natural drift, a smooth wind back, a sprung unfold, then the dots and crop marks snap home together.",
        spray:
          "The four pivoting blades in the text colour. Orbit, dots and pale rear blades in the canvas colour.",
      },
    ],
  },
  {
    kind: "planes",
    title: "Layers",
    options: [
      {
        id: "planes-a",
        name: "Crank and rod",
        Icon: LayersCrank,
        rationale:
          "The focus target becomes a geared wheel, and its rod pushes the cards apart and draws them back in.",
        tempo:
          "Tick, tick, throw: two snaps and one long spring. The pinion turns three times for each turn of the wheel, and the middle card trails.",
        spray:
          "Rod, pins and middle card edge in the text colour. Pinion, back card and its dotted end stop in the canvas colour.",
      },
      {
        id: "planes-b",
        name: "In register",
        Icon: LayersRegister,
        rationale:
          "Loose plates deal out to a grid, then stack in register like a print, with the crop marks closing around one card.",
        tempo:
          "Natural drift, a sprung deal, four quick snaps in a row, a long hold, then a smooth release.",
        spray:
          "Each plate carries one colour. In register they show as two thin edges under the top card, with a coloured focus point.",
      },
    ],
  },
  {
    kind: "tunnel",
    title: "Lens",
    options: [
      {
        id: "tunnel-a",
        name: "Rolling lens",
        Icon: LensCouple,
        rationale:
          "A disc rolls round a ring twice its size, so two points on its rim travel dead straight along the crosshair.",
        tempo:
          "A natural roll that hurries into each quarter. The pin strikes a crosshair tick, which springs back. The pupil spins three times as fast.",
        spray:
          "The horizontal pin and its ticks in the text colour. The vertical pin, its ticks and the rolling disc in the canvas colour.",
      },
      {
        id: "tunnel-b",
        name: "Rosette to target",
        Icon: LensIris,
        rationale:
          "Six equal discs make an engine-turned rosette, then the same six twist shut into one clear target.",
        tempo:
          "A natural turn, a smooth twist with each disc springing in after the last, then the crosshair snaps on focus.",
        spray:
          "Discs alternate between the two colours and mix where they overlap, so the rings hold both once it resolves.",
      },
    ],
  },
];
