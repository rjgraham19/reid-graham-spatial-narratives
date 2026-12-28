import { attachModelTouchControls } from './model-touch-controls';
import * as THREE from "three";
import { edgeGeometries, prepareMaterials, turns } from "@/lib/scene-prep";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/addons/loaders/DRACOLoader.js";
export type ExchangeView = "overall" | "nibi" | "wavescape" | "steam";
export function createExchangeScene(host: HTMLDivElement) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setClearColor("#000000");
  host.appendChild(renderer.domElement);
  renderer.domElement.tabIndex = 0;
  renderer.domElement.setAttribute(
    "aria-label",
    "Exchange Facility model. Swipe vertically to scroll the page, horizontally to rotate. Pinch with two fingers to zoom.",
  );
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-20, 20, 20, -20, 0.1, 500);
  const orbit = new OrbitControls(camera, renderer.domElement);
  orbit.enableDamping = false;
  orbit.listenToKeyEvents(renderer.domElement);
  orbit.minZoom = 0.4;
  orbit.maxZoom = 6;
  // Scroll must keep scrolling the page, not zoom the model — with
  // enableZoom off, OrbitControls' wheel handler returns before calling
  // preventDefault, so the wheel event passes straight through to the page.
  orbit.enableZoom = false;
  const detachTouch = attachModelTouchControls(renderer.domElement, camera, orbit);
  const decoder = new DRACOLoader().setDecoderPath("/draco/");
  decoder.setWorkerLimit(2);
  const meshes: {
    mesh: THREE.Mesh;
    base: THREE.Vector3;
    zone: string;
    opacity: number;
    edgeOpacity: number;
    edge: THREE.LineSegments;
  }[] = [];
  const boxes: Record<string, THREE.Box3> = {};
  let root: THREE.Group | undefined,
    disposed = false,
    frame = 0,
    span = 25,
    current: ExchangeView = "overall";
  let ready = false; // nothing is drawn until the materials are prepared
  const render = () => {
    if (ready && !disposed) renderer.render(scene, camera);
  };
  // Drawn on demand, coalesced to one draw per frame. A continuous
  // setAnimationLoop used to stand in for this, because a plain on-demand
  // canvas went blank: it loads and frames itself before ever entering the
  // viewport, and nothing forced another paint until the visitor
  // interacted. Redrawing whenever the canvas comes into view (or the tab
  // comes back) covers that case without ~450 draw calls every frame,
  // forever — which kept the page from ever going idle.
  let pending = 0;
  const requestRender = () => {
    if (!pending && !disposed) pending = requestAnimationFrame(() => { pending = 0; render(); });
  };
  const io = new IntersectionObserver(([entry]) => { if (entry.isIntersecting) requestRender(); });
  io.observe(renderer.domElement);
  document.addEventListener("visibilitychange", requestRender);
  renderer.domElement.addEventListener("webglcontextrestored", requestRender);
  const resize = () => {
    const { width, height } = host.getBoundingClientRect();
    if (!width || !height) return;
    if (
      renderer.domElement.clientWidth !== Math.round(width) ||
      renderer.domElement.clientHeight !== Math.round(height)
    )
      renderer.setSize(width, height);
    const a = width / height;
    camera.left = -span * Math.max(a, 1);
    camera.right = -camera.left;
    camera.top = span / Math.min(a, 1);
    camera.bottom = -camera.top;
    camera.updateProjectionMatrix();
    render();
  };
  const ro = new ResizeObserver(resize);
  ro.observe(host);
  orbit.addEventListener("change", requestRender);

  function select(view: ExchangeView, immediate = false) {
    current = view;
    cancelAnimationFrame(frame);
    const isolated = view !== "overall";
    const box = boxes[isolated ? view : "overall"];
    if (!box || box.isEmpty()) return;
    const offset = isolated ? new THREE.Vector3(10, 0, 0) : new THREE.Vector3();
    const target = box.getCenter(new THREE.Vector3()).add(offset);
    const size = box.getSize(new THREE.Vector3());
    let nextSpan = Math.max(size.x, size.y, size.z) * (isolated ? 0.68 : 0.62);
    const direction =
      view === "nibi"
        ? new THREE.Vector3(1, 0.65, 0.45)
        : view === "wavescape"
          ? new THREE.Vector3(1, 0.3, 0.35)
          : view === "steam"
            ? new THREE.Vector3(1, 0.2, 0.55)
            : new THREE.Vector3(1, 0.45, 0.65);
    direction.normalize();
    // Whole facility: frame what's actually on screen. The centre of the
    // 3D box isn't the centre of the drawing once it's seen from above at
    // an angle, which left the model crowding the top with empty space
    // under it. Project every visible piece (the faint ground plane aside)
    // onto the view, then aim at the middle of that and fit it with an
    // even margin all round.
    // On desktop the copy and controls sit over the canvas, on the shared asset
    // margins, so the model is fitted to the space they leave (Reid, Dec 27):
    // right of the description for the whole facility, left of the zone text
    // and under the buttons for a single zone.
    const { width: hostW, height: hostH } = host.getBoundingClientRect();
    const overlaid = hostW >= 1024;
    if (!isolated || overlaid) {
      const zAxis = direction.clone();
      const xAxis = new THREE.Vector3(0, 1, 0).cross(zAxis).normalize();
      const yAxis = zAxis.clone().cross(xAxis);
      let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
      const corner = new THREE.Vector3();
      for (const item of meshes) {
        if (item.zone === "ground" || (isolated && item.zone !== view)) continue;
        // Measured at rest — a piece may still be pulled out from a
        // single-zone view that this selection is about to undo.
        const b = new THREE.Box3().setFromObject(item.mesh).translate(item.base.clone().add(offset).sub(item.mesh.position));
        for (let i = 0; i < 8; i++) {
          corner.set(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z).sub(target);
          const px = corner.dot(xAxis), py = corner.dot(yAxis);
          x0 = Math.min(x0, px); x1 = Math.max(x1, px);
          y0 = Math.min(y0, py); y1 = Math.max(y1, py);
        }
      }
      if (Number.isFinite(x0)) {
        target.addScaledVector(xAxis, (x0 + x1) / 2).addScaledVector(yAxis, (y0 + y1) / 2);
        const { width, height } = host.getBoundingClientRect();
        const a = width && height ? width / height : 16 / 9;
        const halfW = (x1 - x0) / 2, halfH = (y1 - y0) / 2;
        nextSpan = Math.max(halfW / Math.max(a, 1), halfH * Math.min(a, 1)) * 1.1;
        if (overlaid) {
          const content = hostW - 128, margin = (hostW - Math.min(1400, content * 0.9)) / 2;
          const free = isolated
            ? { l: margin, r: hostW - margin - 350, t: 150, b: hostH - 40 }
            : { l: margin + 310, r: hostW - margin, t: 40, b: hostH - 40 };
          const perPx = Math.max((2 * halfW) / (free.r - free.l), (2 * halfH) / (free.b - free.t));
          nextSpan = (perPx * hostH) / 2;
          target.addScaledVector(xAxis, (hostW / 2 - (free.l + free.r) / 2) * perPx);
          target.addScaledVector(yAxis, ((free.t + free.b) / 2 - hostH / 2) * perPx);
        }
      }
    }
    const nextCamera = target.clone().add(direction.clone().multiplyScalar(85));
    const startCam = camera.position.clone(),
      startTarget = orbit.target.clone(),
      startSpan = span;
    orbit.enabled = false;
    const states = meshes.map((item) => ({
      position: item.mesh.position.clone(),
      opacity: (item.mesh.material as THREE.MeshBasicMaterial).opacity,
      edgeOpacity: (item.edge.material as THREE.LineBasicMaterial).opacity,
      end: item.base.clone().add(item.zone === view ? offset : new THREE.Vector3()),
    }));
    const start = performance.now();
    const duration = immediate || matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 1000;
    camera.zoom = 1;
    const tick = () => {
      if (disposed) return;
      const t = duration ? Math.min((performance.now() - start) / duration, 1) : 1;
      const e = t * t * (3 - 2 * t);
      camera.position.lerpVectors(startCam, nextCamera, e);
      orbit.target.lerpVectors(startTarget, target, e);
      span = THREE.MathUtils.lerp(startSpan, nextSpan, e);
      meshes.forEach((item, i) => {
        item.mesh.position.lerpVectors(states[i].position, states[i].end, e);
        const selected = !isolated || item.zone === view;
        const opacity = selected ? item.opacity : 0.006;
        (item.mesh.material as THREE.MeshBasicMaterial).opacity = THREE.MathUtils.lerp(
          states[i].opacity,
          opacity,
          e,
        );
        (item.edge.material as THREE.LineBasicMaterial).opacity = THREE.MathUtils.lerp(
          states[i].edgeOpacity,
          selected ? item.edgeOpacity : 0.035,
          e,
        );
        item.mesh.visible = true;
      });
      orbit.update();
      resize();
      if (t < 1) frame = requestAnimationFrame(tick);
      else orbit.enabled = true;
    };
    tick();
  }
  function zoomBy(factor: number) {
    camera.zoom = THREE.MathUtils.clamp(camera.zoom * factor, orbit.minZoom, orbit.maxZoom);
    camera.updateProjectionMatrix();
    render();
  }
  return {
    async load() {
      const gltf = await new GLTFLoader().setDRACOLoader(decoder).loadAsync("/models/exchange.glb");
      root = gltf.scene;
      if (disposed) {
        disposeRoot();
        return;
      }
      scene.add(root);
      root.updateMatrixWorld(true);
      boxes.overall = new THREE.Box3();
      const pending: THREE.Mesh[] = [];
      root.traverse((o) => {
        if (o instanceof THREE.Mesh) pending.push(o);
      });
      const outlines = await edgeGeometries(pending.map((mesh) => ({ geometry: mesh.geometry, angle: 35 })));
      if (disposed) {
        outlines.forEach((o) => o.dispose());
        disposeRoot();
        return;
      }
      const turn = turns();
      for (const [i, mesh] of pending.entries()) {
        const zone = mesh.userData.zone || "infrastructure";
        const shell = mesh.userData.shell;
        const existing = mesh.userData.visual_role === "existing";
        const seating = mesh.userData.visual_role === "seating";
        const color = existing
          ? "#e4e8f0"
          : seating
            ? "#f1f4fc"
            : zone === "ground"
              ? "#7788aa"
              : "#84a8ed";
        for (const mat of Array.isArray(mesh.material) ? mesh.material : [mesh.material])
          mat.dispose();
        const opacity = zone === "ground" ? 0.018 : shell ? 0.1 : seating ? 0.32 : 0.24;
        const edgeOpacity = zone === "ground" ? 0.12 : existing ? 0.32 : shell ? 0.42 : 0.72;
        mesh.material = new THREE.MeshBasicMaterial({
          color,
          transparent: true,
          opacity,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
          side: THREE.DoubleSide,
        });
        // Grazing surfaces glow like a radiograph; face-on surfaces remain ghosted.
        // The camera is orthographic, so its view direction is constant in view space.
        mesh.material.onBeforeCompile = (shader) => {
          shader.vertexShader = `varying vec3 vExchangeNormal;\n${shader.vertexShader}`.replace(
            "#include <begin_vertex>",
            "#include <begin_vertex>\nvExchangeNormal = normalize(normalMatrix * normal);",
          );
          shader.fragmentShader = `varying vec3 vExchangeNormal;\n${shader.fragmentShader}`.replace(
            "#include <color_fragment>",
            `#include <color_fragment>
            float rim = pow(1.0 - abs(normalize(vExchangeNormal).z), 2.2);
            diffuseColor.a *= 0.16 + 0.84 * rim;`,
          );
        };
        const edge = new THREE.LineSegments(
          outlines[i],
          new THREE.LineBasicMaterial({
            color: existing
              ? "#edf0f7"
              : seating
                ? "#ffffff"
                : zone === "ground"
                  ? "#7788aa"
                  : color,
            transparent: true,
            opacity: edgeOpacity,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
          }),
        );
        mesh.add(edge);
        const box = new THREE.Box3().setFromObject(mesh);
        (boxes[zone] ||= new THREE.Box3()).union(box);
        if (["nibi", "wavescape", "steam"].includes(zone)) boxes.overall.union(box);
        meshes.push({ mesh, base: mesh.position.clone(), zone, opacity, edgeOpacity, edge });
        await turn();
        if (disposed) {
          disposeRoot();
          return;
        }
      }
      // Every mesh has its own material, so they are all prepared before the
      // first draw, which could otherwise land part-way and paint nothing.
      await prepareMaterials(renderer, scene, camera, () => disposed);
      if (disposed) return;
      ready = true;
      select("overall", true);
      requestRender();
    },
    select,
    zoomIn() {
      zoomBy(1.35);
    },
    zoomOut() {
      zoomBy(1 / 1.35);
    },
    resetView() {
      camera.zoom = 1;
      select(current, true);
    },
    get current() {
      return current;
    },
    dispose() {
      disposed = true;
      cancelAnimationFrame(frame);
      cancelAnimationFrame(pending);
      io.disconnect();
      document.removeEventListener("visibilitychange", requestRender);
      ro.disconnect();
      detachTouch();orbit.dispose();
      decoder.dispose();
      disposeRoot();
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
  function disposeRoot() {
    root?.traverse((o) => {
      if (o instanceof THREE.Mesh || o instanceof THREE.LineSegments) {
        o.geometry.dispose();
        for (const m of Array.isArray(o.material) ? o.material : [o.material]) m.dispose();
      }
    });
  }
}
