import type { Material, Object3D, Texture, WebGLRenderer } from "three";

function disposeMaterial(material: Material) {
  const record = material as Material & Record<string, unknown>;
  for (const value of Object.values(record)) {
    if (value && typeof value === "object" && "isTexture" in value) {
      (value as Texture).dispose();
    }
  }
  material.dispose();
}

export function disposeObject3D(root: Object3D) {
  root.traverse((object) => {
    const mesh = object as Object3D & {
      geometry?: { dispose: () => void };
      material?: Material | Material[];
    };
    mesh.geometry?.dispose();
    if (Array.isArray(mesh.material)) {
      for (const material of mesh.material) {
        disposeMaterial(material);
      }
    } else if (mesh.material) {
      disposeMaterial(mesh.material);
    }
  });
}

export function disposeRenderer(renderer: WebGLRenderer) {
  renderer.dispose();
  renderer.forceContextLoss();
  const canvas = renderer.domElement;
  canvas.width = 0;
  canvas.height = 0;
}
