import {
  BackSide,
  Color,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  PMREMGenerator,
  Scene,
  type Texture,
  type WebGLRenderer,
} from "three";

/**
 * Warm cream studio used as a procedural PMREM source.
 * No HDR files: emissive planes give frosted glass something to reflect.
 */
export function createStudioEnvironment(renderer: WebGLRenderer): {
  texture: Texture;
  dispose: () => void;
} {
  const studio = new Scene();
  const cream = new Color("#FFF6E4");
  const warm = new Color("#F3E6C8");
  const key = new Color("#FFFDF6");
  const fill = new Color("#EFE4CC");

  const addPlane = (
    color: Color,
    intensity: number,
    width: number,
    height: number,
    position: [number, number, number],
    rotation: [number, number, number],
  ) => {
    const material = new MeshBasicMaterial({
      color,
      side: BackSide,
    });
    material.color.multiplyScalar(intensity);
    const mesh = new Mesh(new PlaneGeometry(width, height), material);
    mesh.position.set(...position);
    mesh.rotation.set(...rotation);
    studio.add(mesh);
  };

  addPlane(cream, 1.15, 18, 18, [0, 0, 0], [0, 0, 0]);
  addPlane(key, 2.4, 6, 4, [0, 6.2, 2.4], [Math.PI / 2.4, 0, 0]);
  addPlane(warm, 1.6, 5, 5, [-6.2, 2.2, 1.4], [0, Math.PI / 2, 0]);
  addPlane(fill, 1.2, 5, 5, [6.2, 1.6, -1.2], [0, -Math.PI / 2, 0]);
  addPlane(cream, 0.9, 10, 10, [0, -4.5, 0], [-Math.PI / 2, 0, 0]);

  const pmrem = new PMREMGenerator(renderer);
  const target = pmrem.fromScene(studio, 0.04, 0.1, 40);
  pmrem.dispose();

  studio.traverse((object) => {
    const mesh = object as Mesh;
    mesh.geometry?.dispose();
    const material = mesh.material;
    if (Array.isArray(material)) {
      for (const entry of material) entry.dispose();
    } else {
      material?.dispose();
    }
  });

  return {
    texture: target.texture,
    dispose: () => {
      target.dispose();
    },
  };
}
