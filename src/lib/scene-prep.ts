import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { edgeLines, type EdgeJob } from "./edge-lines";

/**
 * Setting up a 3D model without freezing the page (Reid, Dec 27: a project
 * that had just opened sometimes wouldn't scroll). Anything slow either runs
 * off the page's own thread or gives way often enough for scrolling to go on.
 */

/** Gives the browser a turn, but only once this stretch has run a while. */
export function turns(budget = 10) {
  let since = performance.now();
  return async () => {
    if (performance.now() - since < budget) return;
    await new Promise((r) => setTimeout(r, 0));
    since = performance.now();
  };
}

/**
 * Prepares every material in the scene in the background, and resolves when
 * drawing it won't have to wait. Draw nothing until then: a draw in between
 * makes the page wait for all of them at once. Like Three's compileAsync, but
 * safe if the model is thrown away part-way.
 */
export async function prepareMaterials(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Object3D,
  camera: THREE.Camera,
  gone: () => boolean,
  /** For drawing into a texture (reflections, what water refracts), which
   *  needs its own version of each material. */
  offscreen = false,
) {
  const { toneMapping } = renderer;
  const target = offscreen ? new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType }) : null;
  if (target) {
    renderer.setRenderTarget(target);
    renderer.toneMapping = THREE.NoToneMapping;
  }
  const waiting = renderer.compile(scene, camera) as Set<THREE.Material>;
  if (target) {
    renderer.setRenderTarget(null);
    renderer.toneMapping = toneMapping;
    target.dispose();
  }
  const until = performance.now() + 15000;
  while (waiting.size && !gone() && performance.now() < until) {
    for (const material of waiting) {
      const { currentProgram } = renderer.properties.get(material) as { currentProgram?: { isReady(): boolean } };
      if (!currentProgram || currentProgram.isReady()) waiting.delete(material);
    }
    if (waiting.size) await new Promise((r) => setTimeout(r, 16));
  }
}

/**
 * A reflection maker whose own materials are ready too. Three offers no way
 * to wait for them, so this reaches inside it (three 0.183); if that ever
 * changes, reflections still work and just take the page's time again.
 */
async function reflectionMaker(renderer: THREE.WebGLRenderer, gone: () => boolean) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const inner = pmrem as unknown as {
    _setSize?(size: number): void;
    _allocateTargets?(): THREE.WebGLRenderTarget;
    _ggxMaterial?: THREE.Material | null;
    _blurMaterial?: THREE.Material | null;
    _equirectMaterial?: THREE.Material | null;
  };
  try {
    inner._setSize?.(256); // the size both sources below come out at
    inner._allocateTargets?.().dispose();
    pmrem.compileEquirectangularShader();
    const parts = new THREE.Group();
    for (const material of [inner._ggxMaterial, inner._blurMaterial, inner._equirectMaterial])
      if (material) parts.add(new THREE.Mesh(new THREE.BufferGeometry(), material));
    await prepareMaterials(renderer, parts, new THREE.OrthographicCamera(), gone, true);
  } catch {
    // Not prepared; see above.
  }
  return pmrem;
}

/** Three's neutral studio room as reflections. Undefined if thrown away. */
export async function roomReflections(renderer: THREE.WebGLRenderer, blur: number, gone: () => boolean) {
  const room = new RoomEnvironment();
  const [pmrem] = await Promise.all([
    reflectionMaker(renderer, gone),
    prepareMaterials(renderer, room, new THREE.PerspectiveCamera(90, 1, 0.1, 100), gone, true),
  ]);
  try {
    return gone() ? undefined : pmrem.fromScene(room, blur);
  } finally {
    room.dispose();
    pmrem.dispose();
  }
}

/** A studio photo (HDR) as reflections; the photo is used up. */
export async function photoReflections(renderer: THREE.WebGLRenderer, photo: THREE.Texture, gone: () => boolean) {
  const pmrem = await reflectionMaker(renderer, gone);
  try {
    return gone() ? undefined : pmrem.fromEquirectangular(photo);
  } finally {
    photo.dispose();
    pmrem.dispose();
  }
}

/** Outlines for several meshes at once, worked out off the page's thread. */
export async function edgeGeometries(jobs: { geometry: THREE.BufferGeometry; angle: number }[]) {
  const data: EdgeJob[] = jobs.map(({ geometry, angle }) => {
    const p = geometry.getAttribute("position");
    const positions = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) {
      positions[i * 3] = p.getX(i);
      positions[i * 3 + 1] = p.getY(i);
      positions[i * 3 + 2] = p.getZ(i);
    }
    return { positions, index: geometry.index ? Uint32Array.from(geometry.index.array) : null, angle };
  });
  const lines = await inWorker(data).catch(async () => {
    const turn = turns();
    const out: Float32Array[] = [];
    for (const job of data) {
      out.push(edgeLines(job));
      await turn();
    }
    return out;
  });
  return lines.map((l) => new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(l, 3)));
}

function inWorker(jobs: EdgeJob[]) {
  return new Promise<Float32Array[]>((resolve, reject) => {
    const worker = new Worker(new URL("./edge-lines.worker.ts", import.meta.url), { type: "module" });
    worker.onmessage = (event) => {
      resolve(event.data);
      worker.terminate();
    };
    worker.onerror = (event) => {
      reject(event);
      worker.terminate();
    };
    worker.postMessage(jobs);
  });
}
