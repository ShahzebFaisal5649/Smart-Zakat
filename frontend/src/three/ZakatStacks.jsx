import { useEffect, useRef, useState } from 'react';
import { createStage } from './stage';
import { coinParts, metal, slab, stone, shadowFloor } from './props';

const STACKS = 40;
const COIN = 0.11;
const MAX_HEIGHT = 2.8;

/**
 * Net wealth drawn as forty equal stacks of coins. One stack in forty is 2.5%: when
 * Zakat is due it lifts out. The brass frame marks how tall the stacks are at nisab.
 */
export default function ZakatStacks({ wealth, nisab }) {
  const holder = useRef(null);
  const update = useRef(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let values = { wealth: 0, nisab: 1 };
    let shown = { height: 0, lift: 0, nisab: 0 };
    let built = null;
    const stage = createStage(holder.current, {
      fov: 30, shadows: true, studio: true,
      onResize: (camera) => {
        const d = Math.max(13, 17.5 / camera.aspect);
        camera.position.set(0, d * 0.5, d * 0.86);
        camera.lookAt(0, 0.8, 0.3);
      },
      onFrame: ({ ease, state, time, reduced }) => {
        if (!built) return false;
        const { coins, frame, table, matrix, gold, share, rim } = built;
        const scale = Math.max(values.wealth, values.nisab * 1.6, 1);
        const goal = {
          height: (Math.max(values.wealth, 0) / scale) * MAX_HEIGHT,
          nisab: (values.nisab / scale) * MAX_HEIGHT,
          lift: values.wealth >= values.nisab && values.nisab > 0 ? 1 : 0,
        };
        for (const k of Object.keys(shown)) shown[k] += (goal[k] - shown[k]) * ease * (reduced ? 1 : 0.9);
        let i = 0;
        for (let s = 0; s < STACKS; s += 1) {
          // Stacks rise one after another, a little like a wave.
          const chosen = s === STACKS - 1;
          const count = goal.height > 0 ? Math.max(1, Math.round(shown.height / COIN)) : 0;
          const lift = chosen ? shown.lift : 0;
          for (let level = 0; level < count; level += 1) {
            matrix.makeTranslation(
              ((s % 8) - 3.5) * 0.82 + lift * 0.75,
              level * COIN + COIN / 2 + lift * (0.45 + (reduced ? 0 : Math.sin(time * 2) * 0.06)),
              (Math.floor(s / 8) - 2) * 0.82 + lift * 1.05,
            );
            coins.setMatrixAt(i, matrix);
            coins.setColorAt(i, chosen && goal.lift ? share : level % 6 === 5 ? rim : gold);
            i += 1;
          }
        }
        coins.count = i;
        coins.instanceMatrix.needsUpdate = true;
        if (coins.instanceColor) coins.instanceColor.needsUpdate = true;
        frame.position.y = shown.nisab;
        frame.visible = values.nisab > 0;
        table.rotation.y = -0.42 + state.drag + (reduced ? 0 : Math.sin(time * 0.25) * 0.12 + state.pointer.x * 0.15);
        return true;
      },
    });
    if (!stage) { queueMicrotask(() => setFailed(true)); return undefined; }
    const { THREE, scene } = stage;
    stage.daylight(6);
    scene.add(shadowFloor(40, 0.22));
    scene.children.at(-1).position.y = -0.34;
    const table = new THREE.Group();
    scene.add(table);
    const parts = coinParts('#ffffff', 0.34, COIN - 0.012);
    const coins = new THREE.InstancedMesh(parts.geometry, parts.materials, STACKS * Math.ceil(MAX_HEIGHT / COIN + 2));
    coins.castShadow = coins.receiveShadow = true;
    coins.frustumCulled = false;
    const base = slab(7.3, 0.28, 4.8, stone('#14306b', '#7d93cf'), 0.1);
    base.position.y = -0.14;
    const frame = new THREE.Group();
    const rail = metal('#b8892b', { roughness: 0.4 });
    for (const [w, d, x, z] of [[7.3, 0.05, 0, 2.4], [7.3, 0.05, 0, -2.4], [0.05, 4.85, 3.65, 0], [0.05, 4.85, -3.65, 0]]) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(w, 0.05, d), rail);
      bar.position.set(x, 0, z);
      frame.add(bar);
    }
    table.add(coins, base, frame);
    built = { coins, frame, table, matrix: new THREE.Matrix4(), gold: new THREE.Color('#e2b35a'), rim: new THREE.Color('#d0a14c'), share: new THREE.Color('#3b6fd6') };
    update.current = (next) => { values = next; stage.request(); };
    stage.resize();
    return () => { update.current = null; stage.dispose(); };
  }, []);

  useEffect(() => update.current?.({ wealth, nisab }), [wealth, nisab]);

  const meets = nisab > 0 && wealth >= nisab;
  return (
    <figure className="stacks">
      {failed
        ? <p className="fallback">Zakat is 2.5% of net wealth: one part in forty.</p>
        : <div ref={holder} className="stacks-canvas" />}
      <figcaption>
        Your wealth as forty equal stacks. The brass frame is nisab.{' '}
        {meets ? 'The blue stack is your Zakat: one in forty.' : 'Below the frame, no Zakat is due.'}
      </figcaption>
    </figure>
  );
}
