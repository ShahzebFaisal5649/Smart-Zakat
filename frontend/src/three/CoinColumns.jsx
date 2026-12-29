import { useEffect, useRef, useState } from 'react';
import { createStage } from './stage';
import { GOLD, SILVER, coinParts, coins, shadowFloor, slab, stack, stone } from './props';
import { compact } from '../lib/format';

const TALLEST = 36;
const GAP = 2.1;

/**
 * Money as stacked coins, one pair or single stack per group. Heights are in proportion.
 * groups: [{ label, values: [number, number?] }]
 */
export default function CoinColumns({ groups, names = [], label }) {
  const holder = useRef(null);
  const tags = useRef(null);
  const [failed, setFailed] = useState(false);
  const key = JSON.stringify(groups);

  useEffect(() => {
    const data = JSON.parse(key);
    if (!data.length) return undefined;
    const most = Math.max(1, ...data.flatMap((g) => g.values));
    const per = data[0].values.length;
    const span = data.length * GAP;
    let built = null, rise = 0;
    // Kept here because React clears the ref before a last frame can be cancelled.
    const host = holder.current;
    const stage = createStage(host, {
      fov: 26, shadows: true, studio: true,
      onResize: (camera) => {
        const d = Math.max(12, ((span + 1) * 2.25) / camera.aspect);
        camera.position.set(0, d * 0.36, d * 0.93);
        camera.lookAt(0, 1.15, 0);
      },
      onFrame: ({ ease, state, reduced, time }) => {
        if (!built) return false;
        const { root, piles, parts, camera, v } = built;
        rise += (1 - rise) * ease * 0.6;
        const used = piles.map(() => 0);
        data.forEach((g, i) => {
          const x = (i - (data.length - 1) / 2) * GAP;
          g.values.forEach((value, s) => {
            const n = value > 0 ? Math.max(1, Math.round((value / most) * TALLEST * rise)) : 0;
            used[s] = stack(piles[s], used[s], x + (per > 1 ? (s - 0.5) * 0.8 : 0), 0.16, 0, n, parts[s].thick, i * 3 + s);
          });
        });
        piles.forEach((p, s) => { p.count = used[s]; p.instanceMatrix.needsUpdate = true; });
        root.rotation.y = state.drag * 0.25 + (reduced ? 0 : Math.sin(time * 0.3) * 0.03 + state.pointer.x * 0.05);
        root.updateMatrixWorld();
        camera.updateMatrixWorld();
        const box = host.getBoundingClientRect();
        [...(tags.current?.children || [])].forEach((el, i) => {
          v.set((i - (data.length - 1) / 2) * GAP, 0, 1).applyMatrix4(root.matrixWorld).project(camera);
          el.style.transform = `translate(-50%, 0) translate(${((v.x + 1) * box.width) / 2}px, ${((1 - v.y) * box.height) / 2}px)`;
        });
        return true;
      },
    });
    if (!stage) { queueMicrotask(() => setFailed(true)); return undefined; }
    const { THREE, scene, camera } = stage;
    stage.daylight(Math.max(8, span / 1.5));
    scene.add(shadowFloor(60, 0.24));
    const root = new THREE.Group();
    const board = slab(span + 0.4, 0.16, 1.9, stone('#e6e9ef', '#8b94aa'), 0.06);
    board.position.y = 0.08;
    root.add(board);
    const parts = [coinParts(GOLD, 0.34, 0.08), coinParts(SILVER, 0.34, 0.08)].slice(0, per);
    const piles = parts.map((p) => coins(p, (TALLEST + 1) * data.length));
    root.add(...piles);
    scene.add(root);
    built = { root, piles, parts, camera, v: new THREE.Vector3() };
    stage.resize();
    return () => stage.dispose();
  }, [key]);

  return (
    <figure className="coincols">
      {failed ? null : (
        <div className="coincols-stage">
          <div ref={holder} className="coincols-canvas" role="img" aria-label={label} />
          <div ref={tags} className="coincols-tags">
            {groups.map((g, i) => <span key={`${g.label}${i}`}><strong>{compact(g.values[0])}</strong>{g.label}</span>)}
          </div>
        </div>
      )}
      <ul className="sr-only">{groups.map((g, i) => <li key={`${g.label}${i}`}>{g.label}: {g.values.map((v, s) => `${names[s] || ''} PKR ${Math.round(v).toLocaleString('en-US')}`).join(', ')}</li>)}</ul>
      {names.length > 1 && <figcaption className="legend">{names.map((n, s) => <span key={n}><b className={s ? 'silver' : ''} />{n}</span>)}</figcaption>}
    </figure>
  );
}
