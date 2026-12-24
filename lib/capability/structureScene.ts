import {
  CanvasTexture,
  Color,
  CylinderGeometry,
  DoubleSide,
  ExtrudeGeometry,
  Group,
  InstancedMesh,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  Object3D,
  Matrix4,
  OrthographicCamera,
  Path,
  PlaneGeometry,
  PointLight,
  Scene,
  ShaderMaterial,
  Shape,
  SphereGeometry,
  SRGBColorSpace,
  TorusGeometry,
  Vector3,
  type BufferGeometry,
  type Material,
} from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import type { CapabilityPalette } from "@/lib/capability/palette";

export type StructureSceneHandle = {
  root: Group;
  meshCount: number;
  applyPalette: (palette: CapabilityPalette) => void;
  setMotion: (time: number) => void;
  rest: () => void;
  frameCamera: (camera: OrthographicCamera, width: number, height: number) => void;
  dispose: () => void;
};

type MotionBand = "block" | "core" | "lamp" | "panel" | "node";

type Piece = {
  object: Object3D;
  rest: Vector3;
  restRotY: number;
  restRotZ: number;
  band: MotionBand;
  delay: number;
  lift: number;
  drift: Vector3;
  spin: number;
  phase: number;
};

type BlockInstance = {
  x: number;
  y: number;
  z: number;
  sx: number;
  sy: number;
  sz: number;
  delay: number;
  lift: number;
};

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));
const easeInOut = (t: number) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const easeOut = (t: number) => 1 - Math.pow(1 - clamp01(t), 3);

function radialDelay(x: number, z: number, span: number) {
  return Math.min(1, Math.max(0, Math.hypot(x, z) / span));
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

function makeGlassMaterial() {
  return new MeshPhysicalMaterial({
    color: "#FBF7EE",
    metalness: 0,
    roughness: 0.22,
    transmission: 0.94,
    thickness: 0.58,
    ior: 1.46,
    clearcoat: 0.32,
    clearcoatRoughness: 0.26,
    attenuationDistance: 2.1,
    envMapIntensity: 0.62,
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
    4,
    Math.min(radius, width / 2, height / 2, depth / 2),
  );
  const mesh = new Mesh(geometry, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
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
  outer.holes.push(new Path(inner.getPoints(48)));
  const geometry = new ExtrudeGeometry(outer, {
    depth: 0.035,
    bevelEnabled: false,
    curveSegments: 10,
  });
  geometry.rotateX(-Math.PI / 2);
  geometry.center();
  return geometry;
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

function makeScreenTexture(bright: string) {
  const canvas = document.createElement("canvas");
  canvas.width = 96;
  canvas.height = 64;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = bright;
    ctx.fillRect(0, 0, 96, 64);
    ctx.strokeStyle = "rgba(255,249,230,0.55)";
    ctx.lineWidth = 2;
    for (let x = 12; x < 96; x += 14) {
      ctx.beginPath();
      ctx.moveTo(x, 6);
      ctx.lineTo(x, 58);
      ctx.stroke();
    }
    for (let y = 12; y < 64; y += 12) {
      ctx.beginPath();
      ctx.moveTo(6, y);
      ctx.lineTo(90, y);
      ctx.stroke();
    }
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

function countMeshes(root: Object3D) {
  let count = 0;
  root.traverse((object) => {
    if ((object as Mesh).isMesh) count += 1;
  });
  return count;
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
    wall: makeClayMaterial(palette.wallCream, 0.82),
  };
  const glass = makeGlassMaterial();
  glass.attenuationColor = new Color(palette.glassAttenuation);

  const coreMaterial = new MeshStandardMaterial({
    color: palette.glassCore,
    emissive: palette.brightSpray,
    emissiveIntensity: 0.95,
    roughness: 0.32,
    metalness: 0,
    dithering: false,
  });
  const screenTexture = makeScreenTexture(palette.brightSpray);
  const screenMaterial = new MeshStandardMaterial({
    color: palette.brightSpray,
    emissive: palette.brightSpray,
    emissiveIntensity: 0.85,
    map: screenTexture,
    roughness: 0.28,
    metalness: 0,
    dithering: false,
  });
  const lampMaterial = new MeshStandardMaterial({
    color: palette.brightSpray,
    emissive: palette.brightSpray,
    emissiveIntensity: 0.9,
    roughness: 0.34,
    metalness: 0.04,
    dithering: false,
  });
  const glowMaterial = new MeshBasicMaterial({
    color: palette.brightSpray,
    transparent: true,
    opacity: 0.16,
    depthWrite: false,
    toneMapped: false,
    dithering: false,
  });

  const pieces: Piece[] = [];
  const geometries: BufferGeometry[] = [];
  const dummy = new Object3D();

  const addPiece = (
    object: Object3D,
    position: [number, number, number],
    band: MotionBand,
    lift: number,
    drift: [number, number, number] = [0, 0, 0],
    spin = 0,
    phase = 0,
  ) => {
    object.position.set(...position);
    root.add(object);
    pieces.push({
      object,
      rest: object.position.clone(),
      restRotY: object.rotation.y,
      restRotZ: object.rotation.z,
      band,
      delay: radialDelay(position[0], position[2], 4.4),
      lift,
      drift: new Vector3(...drift),
      spin,
      phase,
    });
    object.traverse((child) => {
      const mesh = child as Mesh;
      if (mesh.isMesh && mesh.geometry) geometries.push(mesh.geometry);
    });
    return object;
  };

  const groundMaterial = new MeshBasicMaterial({
    color: "#FFF9E6",
    toneMapped: false,
    dithering: false,
  });
  const ground = new Mesh(new PlaneGeometry(9.2, 6.6), groundMaterial);
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.04;
  ground.userData.ignoreFrame = true;
  root.add(ground);
  geometries.push(ground.geometry);

  const shadowMaterial = createContactShadowMaterial(palette.shadow);
  const shadow = new Mesh(new PlaneGeometry(6.6, 4.8), shadowMaterial);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.002;
  shadow.renderOrder = -1;
  shadow.userData.ignoreFrame = true;
  root.add(shadow);
  geometries.push(shadow.geometry);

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

  const paleBlocks: BlockInstance[] = [
    { x: -1.55, y: 0.5, z: 1.42, sx: 0.62, sy: 0.32, sz: 0.62, delay: 0.42, lift: 0.1 },
    { x: -0.82, y: 0.52, z: 1.5, sx: 0.66, sy: 0.36, sz: 0.66, delay: 0.38, lift: 0.11 },
    { x: 0.0, y: 0.5, z: 1.52, sx: 0.64, sy: 0.32, sz: 0.64, delay: 0.36, lift: 0.1 },
    { x: 0.82, y: 0.53, z: 1.46, sx: 0.66, sy: 0.38, sz: 0.66, delay: 0.38, lift: 0.11 },
    { x: 1.52, y: 0.49, z: 1.34, sx: 0.6, sy: 0.3, sz: 0.6, delay: 0.42, lift: 0.1 },
    { x: -1.48, y: 0.58, z: 0.62, sx: 0.68, sy: 0.48, sz: 0.68, delay: 0.3, lift: 0.12 },
    { x: -0.7, y: 0.64, z: 0.7, sx: 0.7, sy: 0.6, sz: 0.7, delay: 0.24, lift: 0.13 },
    { x: 0.08, y: 0.6, z: 0.74, sx: 0.7, sy: 0.52, sz: 0.7, delay: 0.22, lift: 0.12 },
    { x: 1.5, y: 0.56, z: 0.58, sx: 0.66, sy: 0.44, sz: 0.66, delay: 0.3, lift: 0.12 },
    { x: -0.72, y: 0.78, z: -0.08, sx: 0.72, sy: 0.88, sz: 0.72, delay: 0.12, lift: 0.16 },
    { x: 0.78, y: 0.8, z: -0.04, sx: 0.72, sy: 0.92, sz: 0.72, delay: 0.12, lift: 0.16 },
    { x: -1.42, y: 0.58, z: -0.78, sx: 0.66, sy: 0.48, sz: 0.66, delay: 0.28, lift: 0.12 },
    { x: 0.02, y: 0.64, z: -0.82, sx: 0.7, sy: 0.6, sz: 0.7, delay: 0.2, lift: 0.13 },
    { x: 1.42, y: 0.56, z: -0.74, sx: 0.66, sy: 0.44, sz: 0.66, delay: 0.28, lift: 0.12 },
    { x: -0.7, y: 0.52, z: -1.48, sx: 0.62, sy: 0.36, sz: 0.62, delay: 0.4, lift: 0.1 },
    { x: 0.12, y: 0.52, z: -1.5, sx: 0.62, sy: 0.36, sz: 0.62, delay: 0.4, lift: 0.1 },
  ];
  const darkBlocks: BlockInstance[] = [
    { x: 0.86, y: 0.7, z: 0.68, sx: 0.68, sy: 0.72, sz: 0.68, delay: 0.2, lift: 0.14 },
    { x: -1.46, y: 0.62, z: -0.08, sx: 0.66, sy: 0.56, sz: 0.66, delay: 0.26, lift: 0.13 },
    { x: 0.82, y: 0.72, z: -0.78, sx: 0.68, sy: 0.76, sz: 0.68, delay: 0.18, lift: 0.14 },
  ];

  const paleGeometry = new RoundedBoxGeometry(1, 1, 1, 3, 0.16);
  const darkGeometry = new RoundedBoxGeometry(1, 1, 1, 3, 0.16);
  geometries.push(paleGeometry, darkGeometry);
  const paleMesh = new InstancedMesh(paleGeometry, clay.pale, paleBlocks.length);
  const darkMesh = new InstancedMesh(darkGeometry, clay.dark, darkBlocks.length);
  paleMesh.castShadow = true;
  paleMesh.receiveShadow = true;
  darkMesh.castShadow = true;
  darkMesh.receiveShadow = true;
  root.add(paleMesh, darkMesh);

  const writeInstances = (
    mesh: InstancedMesh,
    blocks: BlockInstance[],
    liftAmount: number,
  ) => {
    blocks.forEach((block, index) => {
      dummy.position.set(block.x, block.y + block.lift * liftAmount, block.z);
      dummy.scale.set(block.sx, block.sy, block.sz);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      mesh.setMatrixAt(index, dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  };
  writeInstances(paleMesh, paleBlocks, 0);
  writeInstances(darkMesh, darkBlocks, 0);

  const wallHeight = 1.42;
  const leftWall = roundedBox(0.22, wallHeight, 2.55, 0.1, clay.wall);
  leftWall.position.set(-1.92, 0.34 + wallHeight / 2, -0.55);
  root.add(leftWall);
  geometries.push(leftWall.geometry);
  const rightWall = roundedBox(2.55, wallHeight, 0.22, 0.1, clay.wall);
  rightWall.position.set(-0.55, 0.34 + wallHeight / 2, -1.92);
  root.add(rightWall);
  geometries.push(rightWall.geometry);

  const leftTrim = roundedBox(0.34, 0.16, 2.68, 0.08, clay.dark);
  leftTrim.position.set(-1.92, 0.34 + wallHeight + 0.02, -0.55);
  root.add(leftTrim);
  geometries.push(leftTrim.geometry);
  const rightTrim = roundedBox(2.68, 0.16, 0.34, 0.08, clay.dark);
  rightTrim.position.set(-0.55, 0.34 + wallHeight + 0.02, -1.92);
  root.add(rightTrim);
  geometries.push(rightTrim.geometry);

  const shelf = new Group();
  const shelfBody = roundedBox(0.72, 0.92, 0.42, 0.08, clay.pale);
  shelfBody.position.y = 0.46;
  shelf.add(shelfBody);
  const shelfSlot = roundedBox(0.5, 0.28, 0.08, 0.04, clay.mid);
  shelfSlot.position.set(0, 0.58, 0.2);
  shelf.add(shelfSlot);
  const shelfBack = roundedBox(0.72, 0.92, 0.06, 0.04, clay.mid);
  shelfBack.position.set(0, 0.46, -0.2);
  shelf.add(shelfBack);
  addPiece(shelf, [-1.28, 0.34, -1.18], "block", 0.12, [0, 0.04, 0]);

  const tokenGeometry = new RoundedBoxGeometry(0.16, 0.16, 0.16, 2, 0.04);
  geometries.push(tokenGeometry);
  const tokenMesh = new InstancedMesh(tokenGeometry, clay.pale, 3);
  tokenMesh.castShadow = true;
  const tokenDark = new InstancedMesh(tokenGeometry, clay.dark, 1);
  tokenDark.castShadow = true;
  [
    [-0.16, 0.28, 0.08],
    [0.14, 0.28, 0.08],
    [-0.02, 0.62, 0.08],
  ].forEach((pos, index) => {
    dummy.position.set(pos[0], pos[1], pos[2]);
    dummy.scale.set(1, 1, 1);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    tokenMesh.setMatrixAt(index, dummy.matrix);
  });
  dummy.position.set(0.16, 0.62, 0.08);
  dummy.updateMatrix();
  tokenDark.setMatrixAt(0, dummy.matrix);
  tokenMesh.instanceMatrix.needsUpdate = true;
  tokenDark.instanceMatrix.needsUpdate = true;
  shelf.add(tokenMesh, tokenDark);

  const desk = new Group();
  const deskBody = roundedBox(0.92, 0.28, 0.62, 0.08, clay.pale);
  deskBody.position.y = 0.2;
  desk.add(deskBody);
  const monitor = roundedBox(0.46, 0.34, 0.08, 0.04, clay.mid);
  monitor.position.set(0, 0.52, 0.08);
  desk.add(monitor);
  const stand = roundedBox(0.1, 0.12, 0.08, 0.03, clay.mid);
  stand.position.set(0, 0.34, 0.06);
  desk.add(stand);
  const screen = new Mesh(new PlaneGeometry(0.36, 0.24), screenMaterial);
  screen.position.set(0, 0.52, 0.13);
  desk.add(screen);
  addPiece(desk, [1.22, 0.34, 0.92], "block", 0.12, [0.02, 0.04, 0.02]);

  const core = new Group();
  const glassCube = roundedBox(0.92, 0.92, 0.92, 0.12, glass);
  core.add(glassCube);
  const coreGlow = roundedBox(0.4, 0.4, 0.4, 0.08, coreMaterial);
  coreGlow.castShadow = false;
  core.add(coreGlow);
  addPiece(core, [0.02, 1.42, -0.18], "core", 0.2, [0, 0.04, 0], Math.PI / 2);

  const lamp = new Group();
  const cord = new Mesh(new CylinderGeometry(0.012, 0.012, 0.72, 8), clay.dark);
  cord.position.y = 0.52;
  lamp.add(cord);
  const cap = roundedBox(0.1, 0.06, 0.1, 0.03, clay.dark);
  cap.position.y = 0.3;
  lamp.add(cap);
  const globe = new Mesh(new SphereGeometry(0.28, 24, 18), lampMaterial);
  lamp.add(globe);
  const ringA = new Mesh(new TorusGeometry(0.285, 0.008, 8, 24), clay.dark);
  lamp.add(ringA);
  const ringB = new Mesh(new TorusGeometry(0.285, 0.008, 8, 24), clay.dark);
  ringB.rotation.y = Math.PI / 2;
  lamp.add(ringB);
  addPiece(lamp, [1.18, 2.18, -0.72], "lamp", 0.08, [0.04, 0.06, 0], 0, 0.2);

  const lampLight = new PointLight(palette.brightSpray, 1.35, 4.2, 1.6);
  lampLight.position.set(1.18, 2.18, -0.72);
  root.add(lampLight);

  const panel = (x: number, y: number, z: number, rotY: number, phase: number) => {
    const mesh = roundedBox(0.08, 0.92, 0.62, 0.04, glass);
    const group = new Group();
    group.add(mesh);
    group.rotation.y = rotY;
    addPiece(group, [x, y, z], "panel", 0.1, [0.08, 0.08, 0.02], 0, phase);
  };
  panel(2.55, 1.28, 0.42, -0.5, 0.16);
  panel(2.92, 1.42, -0.28, -0.35, 0.28);

  const nodePair = (x: number, z: number, phase: number) => {
    const group = new Group();
    const left = roundedBox(0.28, 0.22, 0.28, 0.08, clay.pale);
    left.position.x = -0.28;
    const right = roundedBox(0.28, 0.22, 0.28, 0.08, clay.pale);
    right.position.x = 0.28;
    const track = roundedBox(0.42, 0.04, 0.05, 0.015, clay.dark);
    group.add(left, track, right);
    addPiece(
      group,
      [x, 0.28, z],
      "node",
      0.08,
      [Math.sign(x) * 0.1, 0.05, 0],
      0,
      phase,
    );
  };
  nodePair(-3.35, 0.55, 0.22);
  nodePair(3.42, -0.35, 0.34);

  const frontStep = roundedBox(0.7, 0.22, 0.7, 0.1, clay.pale);
  addPiece(frontStep, [-0.78, 0.45, 1.78], "block", 0.08);
  const frontStepB = roundedBox(0.7, 0.22, 0.7, 0.1, clay.pale);
  addPiece(frontStepB, [0.78, 0.45, 1.78], "block", 0.08);
  const sideAnchor = roundedBox(0.42, 0.42, 0.42, 0.1, clay.dark);
  addPiece(sideAnchor, [1.62, 0.55, 0.08], "block", 0.1);

  const spill = (x: number, y: number, z: number, size: number) => {
    const mesh = new Mesh(new PlaneGeometry(size, size), glowMaterial);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(x, y, z);
    mesh.userData.ignoreFrame = true;
    root.add(mesh);
    geometries.push(mesh.geometry);
  };
  spill(0.02, 0.36, -0.18, 1.3);
  spill(1.18, 0.36, -0.72, 1.1);
  spill(1.22, 0.5, 0.92, 0.8);

  const redrawScreen = (bright: string) => {
    const canvas = screenTexture.image as HTMLCanvasElement;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.fillStyle = bright;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = "rgba(255,249,230,0.55)";
    ctx.lineWidth = 2;
    for (let x = 12; x < canvas.width; x += 14) {
      ctx.beginPath();
      ctx.moveTo(x, 6);
      ctx.lineTo(x, canvas.height - 6);
      ctx.stroke();
    }
    for (let y = 12; y < canvas.height; y += 12) {
      ctx.beginPath();
      ctx.moveTo(6, y);
      ctx.lineTo(canvas.width - 6, y);
      ctx.stroke();
    }
    screenTexture.needsUpdate = true;
  };

  const applyPalette = (next: CapabilityPalette) => {
    clay.dark.color.set(next.darkClay);
    clay.mid.color.set(next.midClay);
    clay.pale.color.set(next.paleClay);
    clay.base.color.set(next.baseClay);
    clay.wall.color.set(next.wallCream);
    glass.attenuationColor.set(next.glassAttenuation);
    coreMaterial.color.set(next.glassCore);
    coreMaterial.emissive.set(next.brightSpray);
    screenMaterial.color.set(next.brightSpray);
    screenMaterial.emissive.set(next.brightSpray);
    lampMaterial.color.set(next.brightSpray);
    lampMaterial.emissive.set(next.brightSpray);
    glowMaterial.color.set(next.brightSpray);
    lampLight.color.set(next.brightSpray);
    plinthMaterial.color.set(next.plinth);
    railMaterial.color.set(next.rail);
    shadowMaterial.uniforms.uColor.value.set(next.shadow);
    redrawScreen(next.brightSpray);
  };

  const rest = () => {
    writeInstances(paleMesh, paleBlocks, 0);
    writeInstances(darkMesh, darkBlocks, 0);
    for (const piece of pieces) {
      piece.object.position.copy(piece.rest);
      piece.object.rotation.y = piece.restRotY;
      piece.object.rotation.z = piece.restRotZ;
    }
    lampLight.position.copy(pieces.find((piece) => piece.band === "lamp")?.rest ?? lamp.position);
    coreMaterial.emissiveIntensity = 0.95;
    screenMaterial.emissiveIntensity = 0.85;
    lampMaterial.emissiveIntensity = 0.9;
  };

  const setMotion = (time: number) => {
    if (time <= 0 || time >= 3) {
      rest();
      return;
    }

    const blockLift = (delay: number) => {
      const local = clamp01((time - delay * 0.28) / 0.9);
      if (time < 0.9) return easeOut(local);
      if (time < 1.9) return 1;
      return 1 - easeInOut((time - 1.9) / 1.1);
    };
    paleBlocks.forEach((block, index) => {
      dummy.position.set(block.x, block.y + block.lift * blockLift(block.delay), block.z);
      dummy.scale.set(block.sx, block.sy, block.sz);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      paleMesh.setMatrixAt(index, dummy.matrix);
    });
    darkBlocks.forEach((block, index) => {
      dummy.position.set(block.x, block.y + block.lift * blockLift(block.delay), block.z);
      dummy.scale.set(block.sx, block.sy, block.sz);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      darkMesh.setMatrixAt(index, dummy.matrix);
    });
    paleMesh.instanceMatrix.needsUpdate = true;
    darkMesh.instanceMatrix.needsUpdate = true;

    for (const piece of pieces) {
      let lift = 0;
      let drift = 0;
      let spin = 0;
      let sway = 0;

      if (piece.band === "block" || piece.band === "core") {
        lift = blockLift(piece.delay);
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
                ? 0.3
                : 0.3 * (1 - easeInOut((time - 1.9) / 1.1));
          coreMaterial.emissiveIntensity = 0.95 + pulse * 0.55;
          screenMaterial.emissiveIntensity = 0.85 + pulse * 0.35;
          lampMaterial.emissiveIntensity = 0.9 + pulse * 0.4;
        }
      } else {
        const start = 0.95 + piece.phase * 0.2;
        const local = clamp01((time - start - piece.delay * 0.12) / 0.95);
        if (time < start) drift = 0;
        else if (time < 1.9) drift = easeOut(local);
        else drift = 1 - easeInOut(clamp01((time - 1.9 - piece.phase * 0.1) / 1.02));
        lift = drift * 0.6;
        if (piece.band === "lamp") {
          sway = Math.sin(time * 4.2) * 0.08 * drift;
        }
      }

      piece.object.position.set(
        piece.rest.x + piece.drift.x * drift,
        piece.rest.y + piece.lift * lift + piece.drift.y * drift,
        piece.rest.z + piece.drift.z * drift,
      );
      piece.object.rotation.y = piece.restRotY + spin;
      piece.object.rotation.z = piece.restRotZ + sway;
      if (piece.band === "lamp") {
        lampLight.position.copy(piece.object.position);
      }
    }
  };

  const frameCamera = (
    camera: OrthographicCamera,
    width: number,
    height: number,
  ) => {
    const aspect = width / Math.max(1, height);
    const target = new Vector3(0, 1.12, 0);
    const distance = 12;
    const elevation = (42 * Math.PI) / 180;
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
      if (!mesh.isMesh || !mesh.geometry || mesh.userData.ignoreFrame) return;
      mesh.geometry.computeBoundingBox();
      const box = mesh.geometry.boundingBox;
      if (!box) return;
      const { min, max } = box;
      const instanced = mesh as InstancedMesh;
      const pushCorner = (x: number, y: number, z: number, matrixWorld = mesh.matrixWorld) => {
        corners.push(new Vector3(x, y, z).applyMatrix4(matrixWorld));
      };
      if (instanced.isInstancedMesh) {
        const instanceWorld = new Matrix4();
        for (let i = 0; i < instanced.count; i += 1) {
          instanced.getMatrixAt(i, dummy.matrix);
          instanceWorld.multiplyMatrices(mesh.matrixWorld, dummy.matrix);
          for (const x of [min.x, max.x]) {
            for (const y of [min.y, max.y]) {
              for (const z of [min.z, max.z]) {
                pushCorner(x, y, z, instanceWorld);
              }
            }
          }
        }
        return;
      }
      for (const x of [min.x, max.x]) {
        for (const y of [min.y, max.y]) {
          for (const z of [min.z, max.z]) {
            pushCorner(x, y, z);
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
    let fittedHeight = contentHeight / 0.72;
    let viewWidth = Math.max(fittedHeight * aspect, contentWidth / 0.78);
    fittedHeight = viewWidth / aspect;
    if (aspect > 1.8 && contentWidth / viewWidth < 0.66) {
      const candidateWidth = contentWidth / 0.66;
      const candidateHeight = candidateWidth / aspect;
      if (contentHeight / candidateHeight <= 0.78) {
        viewWidth = candidateWidth;
        fittedHeight = candidateHeight;
      }
    }
    const cx = (minX + maxX) / 2;
    const cy = (minY + maxY) / 2;
    const padX = viewWidth * 0.04;
    const padY = fittedHeight * 0.06;

    camera.left = cx - viewWidth / 2 - padX;
    camera.right = cx + viewWidth / 2 + padX;
    camera.top = cy + fittedHeight / 2 + padY;
    camera.bottom = cy - fittedHeight / 2 - padY;
    camera.near = 0.1;
    camera.far = 40;
    camera.updateProjectionMatrix();
  };

  rest();
  applyPalette(palette);

  const meshCount = countMeshes(root);

  return {
    root,
    meshCount,
    applyPalette,
    setMotion,
    rest,
    frameCamera,
    dispose: () => {
      scene.remove(root);
      shadowMaterial.dispose();
      groundMaterial.dispose();
      plinthMaterial.dispose();
      railMaterial.dispose();
      screenTexture.dispose();
      screenMaterial.dispose();
      lampMaterial.dispose();
      glowMaterial.dispose();
      paleMesh.dispose();
      darkMesh.dispose();
      tokenMesh.dispose();
      tokenDark.dispose();
      const unique = new Set(geometries);
      for (const geometry of unique) geometry.dispose();
      clay.dark.dispose();
      clay.mid.dispose();
      clay.pale.dispose();
      clay.base.dispose();
      clay.wall.dispose();
      glass.dispose();
      coreMaterial.dispose();
    },
  };
}
