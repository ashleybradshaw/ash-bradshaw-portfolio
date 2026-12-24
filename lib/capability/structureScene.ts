import {
  CanvasTexture,
  Color,
  ExtrudeGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  OrthographicCamera,
  PlaneGeometry,
  Scene,
  Shape,
  SphereGeometry,
  CapsuleGeometry,
  SRGBColorSpace,
  type BufferGeometry,
  type Material,
  Vector3,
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
type MotionBand = "block" | "core" | "float";

type Piece = {
  object: Group;
  rest: Vector3;
  restRotY: number;
  band: MotionBand;
  delay: number;
  lift: number;
  drift: Vector3;
  spin: number;
};

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));
const easeInOut = (t: number) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const easeOut = (t: number) => 1 - Math.pow(1 - clamp01(t), 3);

function radialDelay(x: number, z: number, span: number) {
  return clamp01(Math.hypot(x, z) / span);
}

function makeClayMaterial(color: string) {
  return new MeshStandardMaterial({
    color,
    roughness: 0.78,
    metalness: 0.02,
    envMapIntensity: 0.42,
  });
}

function makeGlassMaterial() {
  return new MeshPhysicalMaterial({
    color: "#FFFcf4",
    metalness: 0,
    roughness: 0.22,
    transmission: 1,
    thickness: 0.62,
    ior: 1.46,
    clearcoat: 0.42,
    clearcoatRoughness: 0.24,
    attenuationDistance: 2.35,
    envMapIntensity: 1.15,
    transparent: false,
    opacity: 1,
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
    bevelSegments: 2,
    curveSegments: 18,
  });
  geometry.center();
  return geometry;
}

function makeShadowTexture() {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    return null;
  }
  const gradient = ctx.createRadialGradient(
    size / 2,
    size / 2,
    size * 0.08,
    size / 2,
    size / 2,
    size * 0.5,
  );
  gradient.addColorStop(0, "rgba(0,0,0,0.34)");
  gradient.addColorStop(0.42, "rgba(0,0,0,0.16)");
  gradient.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

function makeCreamFadeTexture() {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    return null;
  }
  const gradient = ctx.createRadialGradient(
    size / 2,
    size / 2,
    size * 0.18,
    size / 2,
    size / 2,
    size * 0.5,
  );
  gradient.addColorStop(0, "rgba(255,249,230,1)");
  gradient.addColorStop(0.62, "rgba(255,249,230,0.92)");
  gradient.addColorStop(1, "rgba(255,249,230,0)");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

export function createStructureScene(
  scene: Scene,
  palette: CapabilityPalette,
): StructureSceneHandle {
  const root = new Group();
  scene.add(root);

  const clay = {
    dark: makeClayMaterial(palette.darkClay),
    mid: makeClayMaterial(palette.midClay),
    pale: makeClayMaterial(palette.paleClay),
    base: makeClayMaterial(palette.baseClay),
  };
  const glass = makeGlassMaterial();
  glass.attenuationColor = new Color(palette.glassAttenuation);

  const coreMaterial = new MeshStandardMaterial({
    color: palette.glassCore,
    emissive: palette.glassCore,
    emissiveIntensity: 0.72,
    roughness: 0.38,
    metalness: 0,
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
      delay: radialDelay(position[0], position[2], 3.4),
      lift,
      drift: new Vector3(...drift),
      spin,
    });
    if (mesh.geometry) {
      geometries.push(mesh.geometry);
    }
    return group;
  };

  const creamFade = makeCreamFadeTexture();
  const shadowMap = makeShadowTexture();
  const groundMaterial = new MeshBasicMaterial({
    color: "#FFF9E6",
    toneMapped: false,
  });
  const ground = new Mesh(new PlaneGeometry(7.2, 5.4), groundMaterial);
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.03;
  ground.userData.ignoreFrame = true;
  root.add(ground);

  const fadeMaterial = new MeshBasicMaterial({
    color: "#FFF9E6",
    map: creamFade ?? undefined,
    transparent: true,
    depthWrite: false,
    toneMapped: false,
  });
  const fade = new Mesh(new PlaneGeometry(11.5, 7.4), fadeMaterial);
  fade.rotation.x = -Math.PI / 2;
  fade.position.y = -0.025;
  fade.renderOrder = -2;
  fade.userData.ignoreFrame = true;
  root.add(fade);

  const shadowMaterial = new MeshBasicMaterial({
    color: palette.shadow,
    map: shadowMap ?? undefined,
    transparent: true,
    depthWrite: false,
    opacity: 0.9,
    toneMapped: false,
  });
  const shadow = new Mesh(new PlaneGeometry(6.4, 4.6), shadowMaterial);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.005;
  shadow.renderOrder = -1;
  shadow.userData.ignoreFrame = true;
  root.add(shadow);

  const platform = roundedBox(4.85, 0.28, 4.85, 0.46, clay.base);
  platform.position.y = 0.13;
  root.add(platform);
  geometries.push(platform.geometry);

  const tile = (
    x: number,
    z: number,
    height: number,
    tone: ClayTone,
    size = 0.7,
  ) => {
    const y = 0.28 + height / 2;
    addPiece(roundedBox(size, height, size, 0.13, clay[tone]), [x, y, z], "block", 0.1 + height * 0.08);
  };

  // Outer cream tiles and stepped cluster, composed for a wide 2.05:1 slot.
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
    roundedBox(0.98, 0.98, 0.98, 0.13, glass),
    [0, 1.32, 0.02],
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
    [0.04, 2.38, -0.08],
    "float",
    0.16,
    [0.02, 0.18, -0.04],
  );

  const frontPanel = (x: number, z: number, rotY: number) => {
    const panel = roundedBox(0.14, 1.08, 0.7, 0.055, glass);
    const group = addPiece(panel, [x, 0.88, z], "float", 0.12, [x * 0.04, 0.1, 0.08]);
    group.rotation.y = rotY;
  };
  frontPanel(-2.08, 1.28, 0.55);
  frontPanel(2.1, 1.26, -0.55);

  const archGeometry = createArchGeometry();
  const addArch = (x: number, z: number, rotY: number) => {
    const mesh = new Mesh(archGeometry, glass);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    const group = addPiece(mesh, [x, 1.42, z], "float", 0.14, [x * 0.03, 0.16, -0.06]);
    group.rotation.y = rotY;
  };
  addArch(-1.28, -1.52, 0.62);
  addArch(1.32, -1.5, -0.62);

  const sphere = (x: number, y: number, z: number, radius: number, tone: ClayTone) => {
    const geometry = new SphereGeometry(radius, 28, 20);
    const mesh = new Mesh(geometry, clay[tone]);
    mesh.castShadow = true;
    addPiece(mesh, [x, y, z], "float", 0.18, [x * 0.05, 0.2, z * 0.03]);
  };
  sphere(-2.48, 1.52, 0.18, 0.24, "pale");
  sphere(2.52, 1.6, 0.04, 0.26, "pale");
  sphere(-0.46, 2.62, -0.78, 0.13, "pale");
  sphere(0.62, 2.56, -0.92, 0.11, "mid");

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
  capsule(-2.08, 2.02, -0.46, 0.1, 0.24, 0.5);
  capsule(2.18, 2.08, -0.54, 0.09, 0.22, -0.4);

  const satellite = (x: number, y: number, z: number, size: number, tone: ClayTone) => {
    addPiece(
      roundedBox(size, size * 0.72, size, 0.08, clay[tone]),
      [x, y, z],
      "float",
      0.14,
      [x * 0.05, 0.14, z * 0.03],
    );
  };
  satellite(-2.38, 0.98, -0.78, 0.36, "mid");
  satellite(2.42, 0.94, -0.7, 0.34, "dark");
  satellite(-2.56, 1.18, 0.98, 0.3, "pale");
  satellite(2.6, 1.14, 0.92, 0.28, "pale");

  const applyPalette = (next: CapabilityPalette) => {
    clay.dark.color.set(next.darkClay);
    clay.mid.color.set(next.midClay);
    clay.pale.color.set(next.paleClay);
    clay.base.color.set(next.baseClay);
    glass.attenuationColor.set(next.glassAttenuation);
    coreMaterial.color.set(next.glassCore);
    coreMaterial.emissive.set(next.glassCore);
    shadowMaterial.color.set(next.shadow);
  };

  const rest = () => {
    for (const piece of pieces) {
      piece.object.position.copy(piece.rest);
      piece.object.rotation.y = piece.restRotY;
    }
    coreMaterial.emissiveIntensity = 0.72;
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
          coreMaterial.emissiveIntensity = 0.72 + pulse * 0.85;
        }
      } else {
        const local = clamp01((time - 0.9 - piece.delay * 0.18) / 1.0);
        if (time < 0.9) {
          drift = 0;
        } else if (time < 1.9) {
          drift = easeOut(local);
        } else {
          drift = 1 - easeInOut((time - 1.9) / 1.1);
        }
        lift = drift * 0.55;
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
    const target = new Vector3(0, 1.02, 0);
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
        mesh === fade ||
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
    const viewHeight = contentHeight / 0.78;
    const viewWidth = Math.max(viewHeight * aspect, contentWidth / 0.92);
    const fittedHeight = viewWidth / aspect;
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
      creamFade?.dispose();
      shadowMap?.dispose();
      ground.geometry.dispose();
      fade.geometry.dispose();
      shadow.geometry.dispose();
      groundMaterial.dispose();
      fadeMaterial.dispose();
      shadowMaterial.dispose();
      for (const geometry of geometries) {
        geometry.dispose();
      }
      clay.dark.dispose();
      clay.mid.dispose();
      clay.pale.dispose();
      clay.base.dispose();
      glass.dispose();
      coreMaterial.dispose();
    },
  };
}
