// Shared setup for the three.js views: sizing, pause when off screen, reduced motion, drag, cleanup.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

export function createStage(host, { fov = 32, shadows = false, studio = false, onResize, onFrame }) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  } catch {
    return null;
  }
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.shadowMap.enabled = shadows;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const canvas = renderer.domElement;
  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.touchAction = 'pan-y';
  host.appendChild(canvas);

  const scene = new THREE.Scene();
  // A studio: a lit room to reflect in the metals, and film-like tone mapping.
  let room = null;
  if (studio) {
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    const maker = new THREE.PMREMGenerator(renderer);
    const set = new RoomEnvironment();
    room = maker.fromScene(set, 0.04);
    scene.environment = room.texture;
    scene.environmentIntensity = 0.75;
    set.dispose();
    maker.dispose();
  }
  const camera = new THREE.PerspectiveCamera(fov, 1, 0.1, 200);
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let frame = null, visible = true, last = 0;
  const state = { drag: 0, pointer: { x: 0, y: 0 } };

  const render = (time) => {
    frame = null;
    if (!visible) return;
    const dt = last ? Math.min(0.05, (time - last) / 1000) : 0.016;
    last = time;
    // onFrame returns true while something is still moving.
    const again = onFrame?.({ time: time / 1000, dt, ease: reduced ? 1 : 1 - Math.pow(0.001, dt), reduced, state });
    renderer.render(scene, camera);
    if (again && !reduced) request(); else last = 0;
  };
  const request = () => { if (frame === null) frame = requestAnimationFrame(render); };

  const resize = () => {
    const { width, height } = host.getBoundingClientRect();
    if (!width || !height) return;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    onResize?.(camera);
    camera.updateProjectionMatrix();
    request();
  };
  const sizes = new ResizeObserver(resize);
  sizes.observe(host);
  const sight = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) request(); });
  sight.observe(host);

  let dragX = null;
  const down = (e) => { dragX = e.clientX; canvas.setPointerCapture(e.pointerId); };
  const move = (e) => {
    const box = canvas.getBoundingClientRect();
    state.pointer = { x: (e.clientX - box.left) / box.width - 0.5, y: (e.clientY - box.top) / box.height - 0.5 };
    if (dragX !== null) { state.drag += (e.clientX - dragX) * 0.006; dragX = e.clientX; }
    request();
  };
  const up = () => { dragX = null; };
  canvas.addEventListener('pointerdown', down);
  canvas.addEventListener('pointermove', move);
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);

  return {
    THREE, scene, camera, renderer, request, resize, state,
    // One warm window light with soft shadows, filled by the room.
    daylight(size = 8, at = [-5, 9, 5]) {
      const sun = new THREE.DirectionalLight('#fff1d6', 1.9);
      sun.position.set(...at);
      sun.castShadow = true;
      sun.shadow.mapSize.set(1024, 1024);
      sun.shadow.radius = 5;
      sun.shadow.bias = -0.0008;
      sun.shadow.normalBias = 0.02;
      const c = sun.shadow.camera;
      c.left = c.bottom = -size; c.right = c.top = size; c.far = 60;
      scene.add(sun, new THREE.HemisphereLight('#f6f8ff', '#3a4258', 0.45));
      return sun;
    },
    dispose() {
      if (frame !== null) cancelAnimationFrame(frame);
      sizes.disconnect();
      sight.disconnect();
      scene.traverse((o) => {
        o.geometry?.dispose();
        for (const m of [o.material].flat()) { m?.map?.dispose(); m?.dispose(); }
        o.dispose?.();
      });
      room?.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    },
  };
}
