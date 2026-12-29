import type { ComponentType } from "react";
import type { CoreCapabilityIconKind } from "@/lib/coreCapabilityMotion";
import type { CapabilityIconProps } from "./createCapabilityIcon";
import { LayersCrank } from "./LayersCrank";
import { LayersRegister } from "./LayersRegister";
import { LayersRegisterMicro } from "./LayersRegisterMicro";
import { LayersRegisterPlayful } from "./LayersRegisterPlayful";
import { LensCouple } from "./LensCouple";
import { LensIris } from "./LensIris";
import { LensIrisMicro } from "./LensIrisMicro";
import { LensIrisPlayful } from "./LensIrisPlayful";
import { RotorEscapement } from "./RotorEscapement";
import { RotorFrame } from "./RotorFrame";
import { RotorFrameMicro } from "./RotorFrameMicro";
import { RotorFramePlayful } from "./RotorFramePlayful";
import { SignalBeam } from "./SignalBeam";
import { SignalDial } from "./SignalDial";
import { SignalDialMicro } from "./SignalDialMicro";
import { SignalDialPlayful } from "./SignalDialPlayful";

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
  /** Both are built on option B. B1 is playful, B2 is rich micro movement. */
  refinements: readonly [CapabilityIconOption, CapabilityIconOption];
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
          "Rests on the wave, ripples, then curls from the middle with the ends following. The findings snap, and the noise settles after them.",
        spray:
          "Findings in the full text colour, noise in two paler tints of it. The soft rings behind and the inner orbit use the canvas colour.",
      },
    ],
    refinements: [
      {
        id: "signal-b1",
        name: "Noise to findings, playful",
        Icon: SignalDialPlayful,
        rationale: "A dot surfs the wave, hops the first pin, circles as the dial closes, then lands as its centre.",
        tempo: "A smooth ride, a hop, a quick orbit and a sprung landing. Specks shake loose as the noise drops, then dissolve.",
        spray: "The surfer, its trail and the specks in the canvas colour, so the visitors stand apart from the bars.",
      },
      {
        id: "signal-b2",
        name: "Noise to findings, rich micro",
        Icon: SignalDialMicro,
        rationale: "Bars, dial face and rings each drift at their own speed, so the dial forms out of something already alive.",
        tempo: "The change runs at about three quarters pace. Breathing takes 4.6 seconds, the face 5 to 8, and the rings turn against each other throughout.",
        spray: "Light travels along the bars from pale to mid tint, and the dial face fades between the two colours.",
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
          "Eight soft paddles unfold like a folding rule, hinged at each corner, and four orbiting dots fill the gaps.",
        tempo:
          "Rests on the rotor, winds back, then throws. Four blades lead, four follow, then the dots, then the crop marks. It folds in the opposite order.",
        spray:
          "Lead blades in the full text colour, followers in a paler tint that deepens at each hinge. Dots and rear blades in the canvas colour.",
      },
    ],
    refinements: [
      {
        id: "pinwheel-b1",
        name: "Blades to frame, playful",
        Icon: RotorFramePlayful,
        rationale: "The dots grow comet tails on the throw, then each corner spills a bead that spirals into the hub.",
        tempo: "Tails show only at speed. The beads roll smoothly, and four small ticks spring out when they arrive.",
        spray: "Tails and ticks in the canvas colour. Beads alternate between the two.",
      },
      {
        id: "pinwheel-b2",
        name: "Blades to frame, rich micro",
        Icon: RotorFrameMicro,
        rationale: "A pale wheel never stops turning behind the frame, so the finished shape has a movement inside it.",
        tempo: "The rear wheel turns once a minute and the fine ring in front turns three times as fast the other way. The frame and its dots sway gently apart.",
        spray: "Tints pass from blade to blade, and the rear wheel fades between the two colours.",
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
          "Rests on the stack, squeezes, then deals from the front. Rests on the grid, snaps home from the back, and the crop marks close last.",
        spray:
          "The front plate carries the full text colour and each plate behind it is paler, ending in the canvas colour at the back.",
      },
    ],
    refinements: [
      {
        id: "planes-b1",
        name: "In register, playful",
        Icon: LayersRegisterPlayful,
        rationale: "A dot hops across the four tiles, each tile gives as it lands, and the stack puffs shut behind it.",
        tempo: "Four even landings, each answered by a sprung dip. The last landing sets off the snaps, then a mini orbit circles the target once.",
        spray: "The hopper in the canvas colour with a cream rim. The puffs alternate between the two.",
      },
      {
        id: "planes-b2",
        name: "In register, rich micro",
        Icon: LayersRegisterMicro,
        rationale: "The plates slide on one diagonal like coupled pistons, over a large slow wheel you glimpse behind them.",
        tempo: "Every plate shares one six second stroke, a beat apart, with the longest travel at the back. The fine ring turns three times as fast as the wheel.",
        spray: "The three rear plates fade up and down in turn, and the wheel fades between the two colours.",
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
          "Rests on the rosette, winds back, then twists. The outer disc leads in, each one settles after the last, and the crosshair closes at the end.",
        spray:
          "Strongest at the centre in the text colour, fading outwards into the canvas colour. The tints mix wherever discs overlap.",
      },
    ],
    refinements: [
      {
        id: "tunnel-b1",
        name: "Rosette to target, playful",
        Icon: LensIrisPlayful,
        rationale: "A train of beads laps the track while the eye follows it round, then it blinks and settles.",
        tempo: "The beads spring out as the discs tighten and run one smooth lap. The blink is a snap, and four sparks spring out as the target opens again.",
        spray: "The lead bead in the text colour, its carriages and the sparks in the canvas colour.",
      },
      {
        id: "tunnel-b2",
        name: "Rosette to target, rich micro",
        Icon: LensIrisMicro,
        rationale: "The discs circle slightly off centre, one inside the next, so the target always has depth.",
        tempo: "Everything runs at whole multiples of one slow drive. Inner discs swing wider and later than the ones behind.",
        spray: "Tints ripple inwards from disc to disc, with a cream ring turning over them.",
      },
    ],
  },
];
