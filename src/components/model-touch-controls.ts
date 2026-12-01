import { MathUtils, OrthographicCamera, Spherical, Vector3 } from 'three';
import type { OrbitControls } from 'three/addons/controls/OrbitControls.js';

/** Native vertical scroll wins. Touch only: mouse/wheel/keyboard stay with OrbitControls. */
export function attachModelTouchControls(canvas: HTMLCanvasElement, camera: OrthographicCamera, orbit: OrbitControls) {
  const previousAction = canvas.style.touchAction;
  canvas.style.touchAction = 'pan-y';
  let mode: 'pending' | 'scroll' | 'rotate' | 'multi' | 'ended' = 'ended';
  let x = 0, y = 0, distance = 0;
  const offset = new Vector3(), spherical = new Spherical();
  // OrbitControls must not also capture these pointers or track a cancelled touch.
  const pointer = (event: PointerEvent) => { if (event.pointerType === 'touch') event.stopImmediatePropagation(); };
  const sample = (touches: TouchList) => {
    const a = touches[0], b = touches[1] ?? a;
    return { x: (a.clientX + b.clientX) / 2, y: (a.clientY + b.clientY) / 2,
      distance: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) };
  };
  const start = (event: TouchEvent) => {
    if (!orbit.enabled || mode === 'scroll') return;
    const p = sample(event.touches);
    if (event.touches.length >= 2) {
      if (!event.cancelable) { mode = 'scroll'; return; }
      event.preventDefault();
      mode = 'multi';
    } else mode = 'pending';
    x = p.x; y = p.y; distance = p.distance;
  };
  const move = (event: TouchEvent) => {
    if (!orbit.enabled || mode === 'scroll' || mode === 'ended') return;
    const p = sample(event.touches), dx = p.x - x, dy = p.y - y;
    if (mode === 'pending') {
      if (Math.hypot(dx, dy) < 8) return;
      // Ambiguous diagonals belong to the page. Never switch axes mid-gesture.
      mode = Math.abs(dx) > Math.abs(dy) * 1.25 ? 'rotate' : 'scroll';
      if (mode === 'scroll') return;
    }
    // Once the browser owns scrolling, do not move the model as well.
    if (!event.cancelable) { mode = 'scroll'; return; }
    event.preventDefault();
    if (mode === 'rotate' && orbit.enableRotate) {
      spherical.setFromVector3(offset.copy(camera.position).sub(orbit.target));
      spherical.theta = MathUtils.clamp(spherical.theta - dx * 2 * Math.PI / Math.max(canvas.clientHeight, 1) * orbit.rotateSpeed, orbit.minAzimuthAngle, orbit.maxAzimuthAngle);
      camera.position.copy(orbit.target).add(offset.setFromSpherical(spherical));
    } else if (mode === 'multi' && event.touches.length >= 2) {
      // Pinch works independently of enableZoom=false, which protects page wheel scrolling.
      if (distance > 0 && p.distance > 0) {
        camera.zoom = MathUtils.clamp(camera.zoom * p.distance / distance, orbit.minZoom, orbit.maxZoom);
        camera.updateProjectionMatrix();
      }
      if (orbit.enablePan) {
        camera.updateMatrix();
        const pan = new Vector3().setFromMatrixColumn(camera.matrix, 0)
          .multiplyScalar(-dx * (camera.right - camera.left) / camera.zoom / Math.max(canvas.clientWidth, 1));
        pan.addScaledVector(new Vector3().setFromMatrixColumn(camera.matrix, 1), dy * (camera.top - camera.bottom) / camera.zoom / Math.max(canvas.clientHeight, 1));
        camera.position.add(pan); orbit.target.add(pan);
      }
    }
    x = p.x; y = p.y; distance = p.distance;
    orbit.update();
    // Zoom-only changes must also repaint on-demand scenes.
    orbit.dispatchEvent({ type: 'change' });
  };
  const end = (event: TouchEvent) => {
    // No surprise rotation when the second finger lifts first.
    if (mode === 'multi' && event.touches.length) mode = 'ended';
    if (!event.touches.length) mode = 'ended';
  };
  const cancel = () => { mode = 'ended'; };
  const pointerEvents = ['pointerdown', 'pointermove', 'pointerup', 'pointercancel'] as const;
  pointerEvents.forEach(name => canvas.addEventListener(name, pointer, true));
  canvas.addEventListener('touchstart', start, { passive: false });
  canvas.addEventListener('touchmove', move, { passive: false });
  canvas.addEventListener('touchend', end);
  canvas.addEventListener('touchcancel', cancel);
  return () => {
    pointerEvents.forEach(name => canvas.removeEventListener(name, pointer, true));
    canvas.removeEventListener('touchstart', start);
    canvas.removeEventListener('touchmove', move);
    canvas.removeEventListener('touchend', end);
    canvas.removeEventListener('touchcancel', cancel);
    canvas.style.touchAction = previousAction;
  };
}
