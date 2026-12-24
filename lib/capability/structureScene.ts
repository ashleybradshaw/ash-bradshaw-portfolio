import {
  CatmullRomCurve3,
  Color,
  DoubleSide,
  ExtrudeGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  OrthographicCamera,
  Path,
  PlaneGeometry,
  Scene,
  ShaderMaterial,
  Shape,
  SphereGeometry,
  CapsuleGeometry,
  TubeGeometry,
  Vector3,
  type BufferGeometry,
  type Material,
} from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import type { CapabilityPalette } from "@/lib/capability/palette";

export type StructureSceneHandle = {
  root: Group;
  applyPalette: (palette: CapabilityPalette) => void;
  setMotion: (time: number) => void;
  rest: () => void;
  frameCamera: (camera: OrthographicCamera, width: number, height: number) => void;
  dispose: () => void;
};

type ClayTone = "dark" | "mid" | "pale" | "base";
type MotionBand = "block" | "core" | "float" | "flank";

type Piece = {
  object: Group;
  rest: Vector3;
  restRotY: number;
  band: MotionBand;
  delay: number;
  lift: number;
  drift: Vector3;
  spin: number;
  phase: number;
};

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));
const easeInOut = (t: number) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const easeOut = (t: number) => 1 - Math.pow(1 - clamp01(t), 3);

function radialDelay(x: number, z: number, span: number) {
  return clamp01(Math.hypot(x, z) / span);
}

function makeClayMaterial(color: string, roughness = 0.78) {
  return new MeshStandardMaterial({
    color,
    roughness,
    metalness: 0.02,
    envMapIntensity: 0.38,
    dithering: false,
  });
}

function makeGlassMaterial(kind: "panel" | "arch" | "core") {
  const arch = kind === "arch";
  return new MeshPhysicalMaterial({
    color: arch ? "#F4EFE3" : "#FBF7EE",
    metalness: 0,
    roughness: arch ? 0.3 : 0.22,
    transmission: arch ? 0.88 : 0.96,
    thickness: arch ? 0.48 : 0.62,
    ior: 1.46,
    clearcoat: arch ? 0.18 : 0.36,
    clearcoatRoughness: arch ? 0.34 : 0.24,
    attenuationDistance: arch ? 1.55 : 2.2,
    envMapIntensity: arch ? 0.42 : 0.62,
    transparent: false,
    opacity: 1,
    dithering: false,
  });
}

function roundedBox(
  width: number,
  height: number,
  depth: number,
  radius: number,
  material: Material,
) {
  const geometry = new RoundedBoxGeometry(
    width,
    height,
    depth,
    5,
    Math.min(radius, width / 2, height / 2, depth / 2),
  );
  const mesh = new Mesh(geometry, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function createArchGeometry() {
  const outerW = 0.92;
  const outerH = 1.34;
  const thickness = 0.16;
  const radius = outerW / 2;
  const shape = new Shape();
  shape.moveTo(-outerW / 2, 0);
  shape.lineTo(-outerW / 2, outerH - radius);
  shape.absarc(0, outerH - radius, radius, Math.PI, 0, true);
  shape.lineTo(outerW / 2, 0);
  shape.lineTo(outerW / 2 - thickness, 0);
  shape.lineTo(outerW / 2 - thickness, outerH - radius);
  shape.absarc(0, outerH - radius, radius - thickness, 0, Math.PI, false);
  shape.lineTo(-outerW / 2 + thickness, 0);
  shape.closePath();

  const geometry = new ExtrudeGeometry(shape, {
    depth: 0.2,
    bevelEnabled: true,
    bevelThickness: 0.022,
    bevelSize: 0.018,
    bevelSegments: 3,
    curveSegments: 20,
  });
  geometry.center();
  return geometry;
}

function roundedRectShape(size: number, radius: number) {
  const half = size / 2;
  const r = Math.min(radius, half);
  const shape = new Shape();
  shape.moveTo(-half + r, -half);
  shape.lineTo(half - r, -half);
  shape.quadraticCurveTo(half, -half, half, -half + r);
  shape.lineTo(half, half - r);
  shape.quadraticCurveTo(half, half, half - r, half);
  shape.lineTo(-half + r, half);
  shape.quadraticCurveTo(-half, half, -half, half - r);
  shape.lineTo(-half, -half + r);
  shape.quadraticCurveTo(-half, -half, -half + r, -half);
  return shape;
}

function createRailGeometry() {
  const outer = roundedRectShape(5.42, 0.58);
  const inner = roundedRectShape(5.18, 0.48);
  const hole = new Path(inner.getPoints(48));
  outer.holes.push(hole);
  const geometry = new ExtrudeGeometry(outer, {
    depth: 0.035,
    bevelEnabled: false,
    curveSegments: 10,
  });
  geometry.rotateX(-Math.PI / 2);
  geometry.center();
  return geometry;
}

function createLoopGeometry() {
  const curve = new CatmullRomCurve3(
    [
      new Vector3(0.02, 0.02, 0.0),
      new Vector3(0.18, 0.22, 0.04),
      new Vector3(0.08, 0.46, -0.02),
      new Vector3(-0.16, 0.4, 0.03),
      new Vector3(-0.22, 0.16, -0.01),
      new Vector3(-0.04, 0.0, 0.02),
      new Vector3(0.2, 0.08, 0.0),
      new Vector3(0.28, 0.28, 0.03),
    ],
    false,
    "centripetal",
  );
  return new TubeGeometry(curve, 64, 0.038, 10, false);
}

function createContactShadowMaterial(color: string) {
  return new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    toneMapped: false,
    side: DoubleSide,
    uniforms: {
      uColor: { value: new Color(color) },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec2 vUv;
      uniform vec3 uColor;
      void main() {
        vec2 p = vUv * 2.0 - 1.0;
        float diamond = abs(p.x) * 0.92 + abs(p.y) * 1.08;
        float alpha = smoothstep(1.02, 0.16, diamond) * 0.72;
        gl_FragColor = vec4(uColor, alpha);
      }
    `,
  });
}

export function createStructureScene(
  scene: Scene,
  palette: CapabilityPalette,
): StructureSceneHandle {
  const root = new Group();
  scene.add(root);

  const clay = {
    dark: makeClayMaterial(palette.darkClay, 0.74),
    mid: makeClayMaterial(palette.midClay),
    pale: makeClayMaterial(palette.paleClay),
    base: makeClayMaterial(palette.baseClay),
  };
  const satin = new MeshStandardMaterial({
    color: palette.accentSatin,
    roughness: 0.34,
    metalness: 0.08,
    envMapIntensity: 0.7,
    dithering: false,
  });
  const pipMaterial = new MeshStandardMaterial({
    color: palette.pip,
    roughness: 0.4,
    metalness: 0.04,
    envMapIntensity: 0.55,
    dithering: false,
  });
  const glassCore = makeGlassMaterial("core");
  const glassPanel = makeGlassMaterial("panel");
  const glassArch = makeGlassMaterial("arch");
  glassCore.attenuationColor = new Color(palette.glassAttenuation);
  glassPanel.attenuationColor = new Color(palette.glassAttenuation);
  glassArch.attenuationColor = new Color(palette.glassAttenuation);

  const coreMaterial = new MeshStandardMaterial({
    color: palette.glassCore,
    emissive: palette.glassCore,
    emissiveIntensity: 0.58,
    roughness: 0.4,
    metalness: 0,
    dithering: false,
  });

  const pieces: Piece[] = [];
  const geometries: BufferGeometry[] = [];

  const addPiece = (
    mesh: Mesh,
    position: [number, number, number],
    band: MotionBand,
    lift: number,
    drift: [number, number, number] = [0, 0, 0],
    spin = 0,
    phase = 0,
  ) => {
    const group = new Group();
    group.add(mesh);
    group.position.set(...position);
    root.add(group);
    pieces.push({
      object: group,
      rest: group.position.clone(),
      restRotY: 0,
      band,
      delay: radialDelay(position[0], position[2], 4.1),
      lift,
      drift: new Vector3(...drift),
      spin,
      phase,
    });
    if (mesh.geometry) {
      geometries.push(mesh.geometry);
    }
    return group;
  };

  const groundMaterial = new MeshBasicMaterial({
    color: "#FFF9E6",
    toneMapped: false,
    dithering: false,
  });
  const ground = new Mesh(new PlaneGeometry(8.4, 6.2), groundMaterial);
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.04;
  ground.userData.ignoreFrame = true;
  root.add(ground);

  const shadowMaterial = createContactShadowMaterial(palette.shadow);
  const shadow = new Mesh(new PlaneGeometry(7.4, 5.6), shadowMaterial);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.002;
  shadow.renderOrder = -1;
  shadow.userData.ignoreFrame = true;
  root.add(shadow);

  const plinthMaterial = makeClayMaterial(palette.plinth, 0.86);
  const railMaterial = new MeshStandardMaterial({
    color: palette.rail,
    roughness: 0.9,
    metalness: 0,
    transparent: true,
    opacity: 0.55,
    envMapIntensity: 0.2,
    dithering: false,
  });

  const plinth = roundedBox(5.28, 0.12, 5.28, 0.52, plinthMaterial);
  plinth.position.y = 0.04;
  plinth.castShadow = false;
  root.add(plinth);
  geometries.push(plinth.geometry);

  const railGeometry = createRailGeometry();
  const rail = new Mesh(railGeometry, railMaterial);
  rail.position.y = 0.02;
  rail.receiveShadow = true;
  rail.userData.ignoreFrame = true;
  root.add(rail);
  geometries.push(railGeometry);

  const platform = roundedBox(4.85, 0.28, 4.85, 0.46, clay.base);
  platform.position.y = 0.2;
  root.add(platform);
  geometries.push(platform.geometry);

  const seamMaterial = makeClayMaterial("#E7DFCC", 0.92);
  const tile = (
    x: number,
    z: number,
    height: number,
    tone: ClayTone,
    size = 0.7,
  ) => {
    const y = 0.34 + height / 2;
    addPiece(
      roundedBox(size, height, size, 0.13, clay[tone]),
      [x, y, z],
      "block",
      0.1 + height * 0.08,
    );
    const seam = roundedBox(size * 0.92, 0.018, size * 0.92, 0.04, seamMaterial);
    seam.position.set(x, 0.345, z);
    seam.castShadow = false;
    root.add(seam);
    geometries.push(seam.geometry);
  };

  tile(-1.72, 1.68, 0.3, "pale", 0.66);
  tile(-0.92, 1.8, 0.36, "pale", 0.7);
  tile(0.02, 1.84, 0.32, "mid", 0.68);
  tile(0.94, 1.78, 0.38, "pale", 0.7);
  tile(1.74, 1.62, 0.28, "pale", 0.64);

  tile(-1.8, 0.84, 0.46, "pale", 0.72);
  tile(-0.96, 0.92, 0.78, "dark", 0.74);
  tile(-0.08, 0.96, 0.58, "pale", 0.74);
  tile(0.84, 0.92, 0.82, "dark", 0.74);
  tile(1.76, 0.8, 0.44, "mid", 0.7);

  tile(-1.78, -0.04, 0.54, "mid", 0.72);
  tile(-0.94, 0.02, 1.02, "pale", 0.76);
  tile(0.92, 0.02, 1.06, "mid", 0.76);
  tile(1.78, -0.06, 0.52, "pale", 0.72);

  tile(-1.68, -0.92, 0.5, "pale", 0.7);
  tile(-0.88, -0.9, 0.86, "dark", 0.74);
  tile(0.0, -0.96, 0.64, "pale", 0.74);
  tile(0.9, -0.88, 0.88, "dark", 0.74);
  tile(1.7, -0.94, 0.48, "mid", 0.7);

  tile(-1.5, -1.68, 0.32, "pale", 0.64);
  tile(-0.66, -1.76, 0.54, "mid", 0.68);
  tile(0.24, -1.78, 0.52, "pale", 0.68);
  tile(1.16, -1.7, 0.34, "pale", 0.64);
  tile(-1.9, 0.2, 0.24, "pale", 0.44);
  tile(1.92, 0.14, 0.24, "pale", 0.44);

  const core = addPiece(
    roundedBox(0.98, 0.98, 0.98, 0.13, glassCore),
    [0, 1.38, 0.02],
    "core",
    0.22,
    [0, 0.04, 0],
    Math.PI / 2,
  );
  const coreGlow = roundedBox(0.42, 0.42, 0.42, 0.08, coreMaterial);
  coreGlow.castShadow = false;
  core.add(coreGlow);
  geometries.push(coreGlow.geometry);

  addPiece(
    roundedBox(1.02, 0.3, 1.02, 0.13, clay.mid),
    [0.04, 2.32, -0.08],
    "float",
    0.16,
    [0.02, 0.18, -0.04],
  );

  const frontPanel = (x: number, z: number, rotY: number) => {
    const panel = roundedBox(0.14, 1.08, 0.7, 0.055, glassPanel);
    const group = addPiece(panel, [x, 0.94, z], "float", 0.12, [x * 0.04, 0.1, 0.08]);
    group.rotation.y = rotY;
  };
  frontPanel(-2.08, 1.28, 0.55);
  frontPanel(2.1, 1.26, -0.55);

  const archGeometry = createArchGeometry();
  const addArch = (x: number, z: number, rotY: number) => {
    const mesh = new Mesh(archGeometry, glassArch);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    const group = addPiece(mesh, [x, 1.48, z], "float", 0.14, [x * 0.03, 0.16, -0.06]);
    group.rotation.y = rotY;
  };
  addArch(-1.28, -1.52, 0.62);
  addArch(1.32, -1.5, -0.62);

  const sphere = (
    x: number,
    y: number,
    z: number,
    radius: number,
    material: Material,
    band: MotionBand = "float",
    phase = 0,
  ) => {
    const geometry = new SphereGeometry(radius, 28, 20);
    const mesh = new Mesh(geometry, material);
    mesh.castShadow = true;
    addPiece(mesh, [x, y, z], band, 0.16, [x * 0.05, 0.18, z * 0.03], 0, phase);
  };
  sphere(-2.48, 1.58, 0.18, 0.24, clay.pale);
  sphere(2.52, 1.66, 0.04, 0.26, clay.pale);
  sphere(-0.46, 2.68, -0.78, 0.13, clay.pale);
  sphere(0.62, 2.62, -0.92, 0.11, clay.mid);
  sphere(1.18, 2.18, 1.22, 0.2, satin, "flank", 0.18);
  sphere(-3.42, 0.72, 0.42, 0.07, pipMaterial, "flank", 0.32);
  sphere(3.48, 0.78, -0.18, 0.07, pipMaterial, "flank", 0.28);

  const capsule = (
    x: number,
    y: number,
    z: number,
    radius: number,
    length: number,
    rotZ: number,
  ) => {
    const geometry = new CapsuleGeometry(radius, length, 8, 16);
    const mesh = new Mesh(geometry, clay.pale);
    mesh.castShadow = true;
    mesh.rotation.z = rotZ;
    addPiece(mesh, [x, y, z], "float", 0.16, [x * 0.04, 0.18, 0]);
  };
  capsule(-2.08, 2.08, -0.46, 0.1, 0.24, 0.5);
  capsule(2.18, 2.14, -0.54, 0.09, 0.22, -0.4);

  const satellite = (x: number, y: number, z: number, size: number, tone: ClayTone) => {
    addPiece(
      roundedBox(size, size * 0.72, size, 0.08, clay[tone]),
      [x, y, z],
      "float",
      0.14,
      [x * 0.05, 0.14, z * 0.03],
    );
  };
  satellite(-2.38, 1.04, -0.78, 0.36, "mid");
  satellite(2.42, 1.0, -0.7, 0.34, "dark");
  satellite(-2.56, 1.24, 0.98, 0.3, "pale");
  satellite(2.6, 1.2, 0.92, 0.28, "pale");

  const hairline = (x: number, z: number, length: number, rotY: number) => {
    const mesh = roundedBox(length, 0.028, 0.045, 0.012, clay.mid);
    mesh.castShadow = false;
    const group = addPiece(
      mesh,
      [x, 0.12, z],
      "flank",
      0.04,
      [Math.sign(x) * 0.08, 0.02, 0],
      0,
      0.22,
    );
    group.rotation.y = rotY;
  };
  hairline(-4.05, 0.18, 2.05, 0.08);
  hairline(4.1, -0.12, 2.1, -0.06);

  addPiece(
    roundedBox(0.42, 0.1, 0.42, 0.06, clay.mid),
    [-5.28, 0.18, 0.22],
    "flank",
    0.08,
    [-0.1, 0.06, 0.02],
    0,
    0.26,
  );
  addPiece(
    roundedBox(0.34, 0.1, 0.34, 0.05, clay.mid),
    [-5.28, 0.3, 0.22],
    "flank",
    0.1,
    [-0.12, 0.08, 0.02],
    0,
    0.3,
  );
  const token = new Mesh(new SphereGeometry(0.13, 24, 16), clay.pale);
  token.scale.y = 0.42;
  token.castShadow = true;
  addPiece(token, [-5.28, 0.44, 0.22], "flank", 0.12, [-0.12, 0.1, 0.02], 0, 0.34);

  addPiece(
    roundedBox(0.52, 0.08, 0.38, 0.05, glassPanel),
    [5.32, 0.92, -0.08],
    "flank",
    0.12,
    [0.12, 0.1, -0.02],
    0,
    0.2,
  );
  addPiece(
    roundedBox(0.28, 0.28, 0.28, 0.06, clay.dark),
    [5.32, 0.52, -0.08],
    "flank",
    0.1,
    [0.1, 0.08, -0.02],
    0,
    0.24,
  );

  const burst = new Group();
  const burstCount = 7;
  for (let i = 0; i < burstCount; i += 1) {
    const angle = (i / burstCount) * Math.PI * 2 - Math.PI / 2;
    const length = 0.16 + (i % 2) * 0.05;
    const pill = new Mesh(new CapsuleGeometry(0.028, length, 6, 10), clay.dark);
    pill.castShadow = true;
    pill.position.set(Math.cos(angle) * 0.2, Math.sin(angle) * 0.2, 0);
    pill.rotation.z = angle - Math.PI / 2;
    burst.add(pill);
    geometries.push(pill.geometry);
  }
  burst.position.set(-1.78, 2.28, 0.92);
  burst.rotation.x = -0.35;
  burst.rotation.y = 0.4;
  root.add(burst);
  pieces.push({
    object: burst,
    rest: burst.position.clone(),
    restRotY: burst.rotation.y,
    band: "flank",
    delay: 0.42,
    lift: 0.14,
    drift: new Vector3(-0.08, 0.16, 0.04),
    spin: 0.18,
    phase: 0.36,
  });

  const loopGeometry = createLoopGeometry();
  const loopMesh = new Mesh(loopGeometry, clay.dark);
  loopMesh.castShadow = true;
  const loop = addPiece(
    loopMesh,
    [2.28, 2.08, 0.96],
    "flank",
    0.14,
    [0.1, 0.16, 0.04],
    0.12,
    0.4,
  );
  loop.rotation.z = -0.35;
  loop.rotation.y = -0.4;
  const loopPiece = pieces[pieces.length - 1];
  if (loopPiece) {
    loopPiece.restRotY = loop.rotation.y;
  }
  sphere(2.62, 2.38, 0.82, 0.055, clay.dark, "flank", 0.46);

  const applyPalette = (next: CapabilityPalette) => {
    clay.dark.color.set(next.darkClay);
    clay.mid.color.set(next.midClay);
    clay.pale.color.set(next.paleClay);
    clay.base.color.set(next.baseClay);
    glassCore.attenuationColor.set(next.glassAttenuation);
    glassPanel.attenuationColor.set(next.glassAttenuation);
    glassArch.attenuationColor.set(next.glassAttenuation);
    coreMaterial.color.set(next.glassCore);
    coreMaterial.emissive.set(next.glassCore);
    satin.color.set(next.accentSatin);
    pipMaterial.color.set(next.pip);
    plinthMaterial.color.set(next.plinth);
    railMaterial.color.set(next.rail);
    shadowMaterial.uniforms.uColor.value.set(next.shadow);
  };

  const rest = () => {
    for (const piece of pieces) {
      piece.object.position.copy(piece.rest);
      piece.object.rotation.y = piece.restRotY;
    }
    coreMaterial.emissiveIntensity = 0.58;
  };

  const setMotion = (time: number) => {
    if (time <= 0 || time >= 3) {
      rest();
      return;
    }

    for (const piece of pieces) {
      let lift = 0;
      let drift = 0;
      let spin = 0;

      if (piece.band === "block" || piece.band === "core") {
        const local = clamp01((time - piece.delay * 0.28) / 0.9);
        if (time < 0.9) {
          lift = easeOut(local);
        } else if (time < 1.9) {
          lift = 1;
        } else {
          lift = 1 - easeInOut((time - 1.9) / 1.1);
        }
        if (piece.band === "core") {
          const turn =
            time < 0.9
              ? easeInOut(clamp01(time / 0.9))
              : time < 1.9
                ? 1
                : 1 - easeInOut((time - 1.9) / 1.1);
          spin = piece.spin * turn;
          const pulse =
            time < 0.9
              ? Math.sin(clamp01(time / 0.9) * Math.PI)
              : time < 1.9
                ? 0.35
                : 0.35 * (1 - easeInOut((time - 1.9) / 1.1));
          coreMaterial.emissiveIntensity = 0.58 + pulse * 0.7;
        }
      } else {
        const start = piece.band === "flank" ? 0.98 + piece.phase * 0.22 : 0.9;
        const local = clamp01((time - start - piece.delay * 0.16) / 0.96);
        if (time < start) {
          drift = 0;
        } else if (time < 1.9) {
          drift = easeOut(local);
        } else {
          const settle = clamp01((time - 1.9 - piece.phase * 0.12) / 1.02);
          drift = 1 - easeInOut(settle);
        }
        lift = drift * (piece.band === "flank" ? 0.7 : 0.55);
      }

      piece.object.position.set(
        piece.rest.x + piece.drift.x * drift,
        piece.rest.y + piece.lift * lift + piece.drift.y * drift,
        piece.rest.z + piece.drift.z * drift,
      );
      piece.object.rotation.y = piece.restRotY + spin;
    }
  };

  const frameCamera = (
    camera: OrthographicCamera,
    width: number,
    height: number,
  ) => {
    const aspect = width / Math.max(1, height);
    const target = new Vector3(0, 1.08, 0);
    const distance = 12;
    const elevation = (43 * Math.PI) / 180;
    const azimuth = (40 * Math.PI) / 180;
    camera.position.set(
      Math.cos(elevation) * Math.sin(azimuth) * distance,
      Math.sin(elevation) * distance,
      Math.cos(elevation) * Math.cos(azimuth) * distance,
    );
    camera.lookAt(target);
    camera.updateMatrixWorld(true);

    root.updateMatrixWorld(true);
    const corners: Vector3[] = [];
    root.traverse((object) => {
      const mesh = object as Mesh;
      if (
        !mesh.isMesh ||
        !mesh.geometry ||
        mesh.userData.ignoreFrame ||
        mesh === ground ||
        mesh === shadow
      ) {
        return;
      }
      mesh.geometry.computeBoundingBox();
      const box = mesh.geometry.boundingBox;
      if (!box) return;
      const { min, max } = box;
      for (const x of [min.x, max.x]) {
        for (const y of [min.y, max.y]) {
          for (const z of [min.z, max.z]) {
            corners.push(mesh.localToWorld(new Vector3(x, y, z)));
          }
        }
      }
    });

    const inverse = camera.matrixWorldInverse;
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    for (const corner of corners) {
      const view = corner.clone().applyMatrix4(inverse);
      minX = Math.min(minX, view.x);
      maxX = Math.max(maxX, view.x);
      minY = Math.min(minY, view.y);
      maxY = Math.max(maxY, view.y);
    }

    const contentHeight = Math.max(0.001, maxY - minY);
    const contentWidth = Math.max(0.001, maxX - minX);
    let fittedHeight = contentHeight / 0.76;
    let viewWidth = Math.max(fittedHeight * aspect, contentWidth / 0.86);
    fittedHeight = viewWidth / aspect;
    const widthFill = contentWidth / viewWidth;
    if (aspect > 1.8 && widthFill < 0.68) {
      const candidateWidth = contentWidth / 0.68;
      const candidateHeight = candidateWidth / aspect;
      if (contentHeight / candidateHeight <= 0.88) {
        viewWidth = candidateWidth;
        fittedHeight = candidateHeight;
      }
    }
    const cx = (minX + maxX) / 2;
    const cy = (minY + maxY) / 2;

    camera.left = cx - viewWidth / 2;
    camera.right = cx + viewWidth / 2;
    camera.top = cy + fittedHeight / 2;
    camera.bottom = cy - fittedHeight / 2;
    camera.near = 0.1;
    camera.far = 40;
    camera.updateProjectionMatrix();
  };

  rest();
  applyPalette(palette);

  return {
    root,
    applyPalette,
    setMotion,
    rest,
    frameCamera,
    dispose: () => {
      scene.remove(root);
      ground.geometry.dispose();
      shadow.geometry.dispose();
      groundMaterial.dispose();
      shadowMaterial.dispose();
      plinthMaterial.dispose();
      railMaterial.dispose();
      seamMaterial.dispose();
      for (const geometry of geometries) {
        geometry.dispose();
      }
      clay.dark.dispose();
      clay.mid.dispose();
      clay.pale.dispose();
      clay.base.dispose();
      satin.dispose();
      pipMaterial.dispose();
      glassCore.dispose();
      glassPanel.dispose();
      glassArch.dispose();
      coreMaterial.dispose();
    },
  };
}
