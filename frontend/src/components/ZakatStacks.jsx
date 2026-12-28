import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

const STACKS = 40;
const COIN = 0.11;
const MAX_HEIGHT = 2.6;

/**
 * Net wealth drawn as forty equal stacks of coins. One stack in forty is 2.5%: when
 * Zakat is due it steps forward. The thin frame marks how tall the stacks are at nisab.
 */
const ZakatStacks = ({ wealth, nisab }) => {
  const holder = useRef(null);
  const sceneRef = useRef(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const host = holder.current;
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      queueMicrotask(() => setFailed(true));
      return undefined;
    }
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    const canvas = renderer.domElement;
    canvas.setAttribute('aria-hidden', 'true');
    canvas.style.touchAction = 'pan-y';
    host.appendChild(canvas);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
    const table = new THREE.Group();
    scene.add(table, new THREE.HemisphereLight('#ffffff', '#6f6a5c', 2.1));
    const sun = new THREE.DirectionalLight('#fff4d8', 1.9);
    sun.position.set(4, 8, 5);
    scene.add(sun);

    const coin = new THREE.CylinderGeometry(0.34, 0.34, COIN - 0.022, 28);
    const perStack = Math.ceil(MAX_HEIGHT / COIN);
    const coins = new THREE.InstancedMesh(coin, new THREE.MeshLambertMaterial({ color: '#ffffff' }), STACKS * perStack);
    table.add(coins);
    const base = new THREE.Mesh(new THREE.BoxGeometry(7.1, 0.16, 4.6), new THREE.MeshLambertMaterial({ color: '#2f4a3c' }));
    base.position.y = -0.09;
    table.add(base);
    // The nisab line: four thin rails, a little wider than the stacks.
    const nisabFrame = new THREE.Group();
    const rail = new THREE.MeshBasicMaterial({ color: '#a8321f' });
    const rails = [[7.1, 0, 2.3], [7.1, 0, -2.3], [4.65, 3.55, 0], [4.65, -3.55, 0]].map(([length, x, z]) => {
      const geometry = new THREE.BoxGeometry(x ? 0.06 : length, 0.06, x ? length : 0.06);
      const mesh = new THREE.Mesh(geometry, rail);
      mesh.position.set(x, 0, z);
      nisabFrame.add(mesh);
      return geometry;
    });
    table.add(nisabFrame);

    const gold = new THREE.Color('#c99a2e');
    const share = new THREE.Color('#1d7a50');
    const matrix = new THREE.Matrix4();
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let values = { wealth: 0, nisab: 1 };
    // What is on screen eases towards what was asked for.
    let shown = { height: 0, lift: 0 };
    let angle = -0.42;
    let frame = null;
    let visible = true;

    const goal = () => {
      const scale = Math.max(values.wealth, values.nisab * 1.6, 1);
      return {
        height: (Math.max(values.wealth, 0) / scale) * MAX_HEIGHT,
        nisab: (values.nisab / scale) * MAX_HEIGHT,
        lift: values.wealth >= values.nisab && values.nisab > 0 ? 1 : 0,
      };
    };
    const render = () => {
      frame = null;
      if (!visible) return;
      const target = goal();
      const ease = reduced ? 1 : 0.14;
      shown = { height: shown.height + (target.height - shown.height) * ease, lift: shown.lift + (target.lift - shown.lift) * ease };
      const count = target.height > 0 ? Math.max(1, Math.round(shown.height / COIN)) : 0;
      let index = 0;
      for (let stack = 0; stack < STACKS; stack += 1) {
        const column = stack % 8;
        const row = Math.floor(stack / 8);
        // The front right stack is the fortieth.
        const chosen = stack === STACKS - 1;
        for (let level = 0; level < count; level += 1) {
          matrix.makeTranslation(
            (column - 3.5) * 0.82 + (chosen ? shown.lift * 0.7 : 0),
            level * COIN + COIN / 2 + (chosen ? shown.lift * 0.35 : 0),
            (row - 2) * 0.82 + (chosen ? shown.lift * 1.05 : 0),
          );
          coins.setMatrixAt(index, matrix);
          coins.setColorAt(index, chosen && target.lift ? share : gold);
          index += 1;
        }
      }
      coins.count = index;
      coins.instanceMatrix.needsUpdate = true;
      if (coins.instanceColor) coins.instanceColor.needsUpdate = true;
      nisabFrame.position.y = target.nisab;
      nisabFrame.visible = values.nisab > 0;
      table.rotation.y = angle;
      renderer.render(scene, camera);
      if (Math.abs(target.height - shown.height) > 0.01 || Math.abs(target.lift - shown.lift) > 0.01) request();
    };
    const request = () => { if (frame === null) frame = requestAnimationFrame(render); };

    const resize = () => {
      const { width, height } = host.getBoundingClientRect();
      if (!width || !height) return;
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      // Far enough back that the whole table fits, however narrow the box is.
      const distance = Math.max(12.5, 21 / camera.aspect);
      camera.position.set(0, distance * 0.52, distance * 0.85);
      camera.lookAt(0, 0.7, 0.2);
      camera.updateProjectionMatrix();
      request();
    };
    const sizes = new ResizeObserver(resize);
    sizes.observe(host);
    const sight = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; if (visible) request(); });
    sight.observe(host);

    let drag = null;
    const down = (e) => { drag = e.clientX; canvas.setPointerCapture(e.pointerId); };
    const move = (e) => {
      if (drag === null) return;
      angle += (e.clientX - drag) * 0.006;
      drag = e.clientX;
      request();
    };
    const up = () => { drag = null; };
    canvas.addEventListener('pointerdown', down);
    canvas.addEventListener('pointermove', move);
    canvas.addEventListener('pointerup', up);
    canvas.addEventListener('pointercancel', up);

    sceneRef.current = (next) => { values = next; request(); };
    resize();

    return () => {
      sceneRef.current = null;
      if (frame !== null) cancelAnimationFrame(frame);
      sizes.disconnect();
      sight.disconnect();
      coins.dispose();
      [coin, coins.material, base.geometry, base.material, rail, ...rails].forEach((x) => x.dispose());
      renderer.dispose();
      canvas.remove();
    };
  }, []);

  useEffect(() => sceneRef.current?.({ wealth, nisab }), [wealth, nisab]);

  const meets = nisab > 0 && wealth >= nisab;
  return (
    <figure className="stacks">
      {failed
        ? <p className="stacks-fallback">Zakat is 2.5% of net wealth: one part in forty.</p>
        : <div ref={holder} className="stacks-canvas" />}
      <figcaption>
        Your wealth as forty equal stacks. The red line is nisab.{' '}
        {meets ? 'The green stack is your Zakat: one in forty.' : 'Below the line, no Zakat is due.'} Drag to turn.
      </figcaption>
    </figure>
  );
};

export default ZakatStacks;
