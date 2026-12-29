import type { ComponentType } from "react";
import type { CoreCapabilityIconKind } from "@/lib/coreCapabilityMotion";
import type { CapabilityIconProps } from "./createCapabilityIcon";
import { LayersCrank } from "./LayersCrank";
import { LayersRegister } from "./LayersRegister";
import { LayersRegisterBlueprint } from "./LayersRegisterBlueprint";
import { LayersRegisterInstrument } from "./LayersRegisterInstrument";
import { LayersRegisterMicro } from "./LayersRegisterMicro";
import { LayersRegisterPlayful } from "./LayersRegisterPlayful";
import { LensCouple } from "./LensCouple";
import { LensIris } from "./LensIris";
import { LensIrisBlueprint } from "./LensIrisBlueprint";
import { LensIrisInstrument } from "./LensIrisInstrument";
import { LensIrisMicro } from "./LensIrisMicro";
import { LensIrisPlayful } from "./LensIrisPlayful";
import { RotorEscapement } from "./RotorEscapement";
import { RotorFrame } from "./RotorFrame";
import { RotorFrameBlueprint } from "./RotorFrameBlueprint";
import { RotorFrameInstrument } from "./RotorFrameInstrument";
import { RotorFrameMicro } from "./RotorFrameMicro";
import { RotorFramePlayful } from "./RotorFramePlayful";
import { SignalBeam } from "./SignalBeam";
import { SignalDial } from "./SignalDial";
import { SignalDialBlueprint } from "./SignalDialBlueprint";
import { SignalDialInstrument } from "./SignalDialInstrument";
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
  /** Option B again, as technical drawings. C1 is a blueprint, C2 is an instrument. */
  drawings: readonly [CapabilityIconOption, CapabilityIconOption];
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
    drawings: [
      {
        id: "signal-c1",
        name: "Noise to findings, blueprint",
        Icon: SignalDialBlueprint,
        rationale:
          "A pitch circle is drawn, the waveform wraps on to it, and the two findings are measured against each other.",
        tempo:
          "Lines draw at a constant speed, then the wave wraps in one even move while a dimension stays tied to both findings. The noise drops in steps and an arc reads half a turn.",
        spray:
          "The dimension, the angle arc and the final diameter in the text colour. Everything else is ink and taupe.",
      },
      {
        id: "signal-c2",
        name: "Noise to findings, instrument",
        Icon: SignalDialInstrument,
        rationale:
          "The waveform winds on to a dial, then a hand checks every bar until two findings hold.",
        tempo:
          "Eight clicks to wind, then twenty for the hand, which draws the dial as it goes. Each click moves the bezel one tick and its pinion a quarter turn.",
        spray:
          "The hand and the index mark in the text colour, so the reading is the only thing in colour.",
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
    drawings: [
      {
        id: "pinwheel-c1",
        name: "Blades to frame, blueprint",
        Icon: RotorFrameBlueprint,
        rationale:
          "A square is set out first, then eight blades slide and pivot on to its lines and meet in mitred corners.",
        tempo:
          "The rotor makes a measured quarter turn, the blades travel at machine speed, and the centre marks drop into the gaps to lock it.",
        spray:
          "The quarter turn, the blade angle and the frame width are each measured in the text colour, one after another.",
      },
      {
        id: "pinwheel-c2",
        name: "Blades to frame, instrument",
        Icon: RotorFrameInstrument,
        rationale:
          "Twelve clicks turn the blades and unfold them, uncovering the gear train that drives them.",
        tempo:
          "Six clicks to turn, six to unfold, and the same in reverse. The sun gear drives four planets round a fixed ring, at true gear ratios.",
        spray:
          "The pointer and the arc it leaves behind in the text colour, counting clicks round the bezel.",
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
    drawings: [
      {
        id: "planes-c1",
        name: "In register, blueprint",
        Icon: LayersRegisterBlueprint,
        rationale:
          "Four sheets each carry part of a target. They are measured out to a grid, then line up as one drawing.",
        tempo:
          "Each sheet moves like a plotter, across and then down, with the front one leading. The last move ends in a crisp lock and the crop marks draw.",
        spray:
          "Two dimensions in the text colour read the gap between sheets, across and down, until it closes.",
      },
      {
        id: "planes-c2",
        name: "In register, instrument",
        Icon: LayersRegisterInstrument,
        rationale:
          "A centre knob steps four plates apart and back, while two scales read the gap down to zero.",
        tempo:
          "Eight clicks out and eight back. The corner gears turn three times as fast as the knob, and four pins drop in at zero.",
        spray:
          "The knob's pointer and the jaws on both scales in the text colour.",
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
    drawings: [
      {
        id: "tunnel-c1",
        name: "Rosette to target, blueprint",
        Icon: LensIrisBlueprint,
        rationale:
          "Six compass circles slide down their axes and pair up as the three rings of a target.",
        tempo:
          "Axes and centre line draw first, then one even move closes and turns the circles together. Four ticks draw at the lock.",
        spray:
          "The radius line and the 60 degree arc in the text colour, both live while the circles move.",
      },
      {
        id: "tunnel-c2",
        name: "Rosette to target, instrument",
        Icon: LensIrisInstrument,
        rationale:
          "Six pinned levers click inwards together until six circles read as one.",
        tempo:
          "Eight even clicks. The lever arms and their pinions turn as one, and the ring behind them creeps an eighth as far.",
        spray:
          "Both ends of the reading lever, and the arc it sweeps along the scale, in the text colour.",
      },
    ],
  },
];
