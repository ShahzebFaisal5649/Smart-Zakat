import { useEffect, useRef, useState } from 'react';
import { createStage } from './stage';
import { GOLD, coinParts, coins, noise, setCoin, shadowFloor, slab, turned, stone, metal, beads } from './props';
import { pkr } from '../lib/format';

const MOST = 56;
const UNITS = [100, 250, 500, 1000, 2500, 5000, 10000, 25000, 50000, 100000, 250000, 500000, 1000000, 2500000];
const unitFor = (amount) => UNITS.find((u) => amount / u <= MOST) || UNITS[UNITS.length - 1];

// Seven coins to a layer, each lying a little differently.
const LAYER = [[0, 0], [0.5, 0.06], [-0.5, -0.04], [0.23, 0.45], [-0.27, 0.43], [0.27, -0.44], [-0.23, -0.45]];
const rest = (i) => {
  const [x, z] = LAYER[i % 7];
  const turn = Math.floor(i / 7) * 0.45;
  return {
    x: x * Math.cos(turn) - z * Math.sin(turn) + (noise(i) - 0.5) * 0.08,
    y: 0.5 + Math.floor(i / 7) * 0.13 + noise(i + 5) * 0.05,
    z: x * Math.sin(turn) + z * Math.cos(turn) + (noise(i + 2) - 0.5) * 0.08,
    turn: noise(i + 7) * 6.3, tx: (noise(i + 11) - 0.5) * 0.3, tz: (noise(i + 13) - 0.5) * 0.3,
  };
};

/** The pledge as coins falling into a glass jar. */
export default function CoinJar({ amount }) {
  const holder = useRef(null);
  const update = useRef(null);
  const [failed, setFailed] = useState(false);
  const value = Math.max(0, Number(amount) || 0);
  const unit = unitFor(value);
  const count = value ? Math.min(MOST, Math.max(1, Math.round(value / unit))) : 0;

  useEffect(() => {
    let target = 0, built = null;
    const fall = Array.from({ length: MOST }, () => ({ y: 0, v: 0, live: false }));
    const stage = createStage(holder.current, {
      fov: 30, shadows: true, studio: true,
      onResize: (camera) => {
        const d = Math.max(9.2, 8 / camera.aspect);
        camera.position.set(0, 1.4 + d * 0.32, d * 0.94);
        camera.lookAt(0, 1.4, 0);
      },
      onFrame: ({ state, dt, reduced }) => {
        if (!built) return false;
        const { pile, root } = built;
        let shown = 0;
        for (let i = 0; i < target; i += 1) {
          const at = rest(i), f = fall[i];
          if (!f.live) Object.assign(f, { live: true, v: 0, y: reduced ? at.y : 3.8 + (i % 6) * 0.45 });
          f.v -= 14 * dt;
          f.y += f.v * dt;
          if (f.y <= at.y) { f.y = at.y; f.v = f.v < -1.2 ? -f.v * 0.24 : 0; }
          const air = Math.min(1, Math.max(0, f.y - at.y));
          setCoin(pile, shown, at.x, f.y, at.z, at.turn + air * 3, at.tx + air * 1.6, at.tz);
          shown += 1;
        }
        for (let i = target; i < MOST; i += 1) fall[i].live = false;
        pile.count = shown;
        pile.instanceMatrix.needsUpdate = true;
        root.rotation.y = state.drag + state.pointer.x * 0.2;
        return true;
      },
    });
    if (!stage) { queueMicrotask(() => setFailed(true)); return undefined; }
    const { THREE, scene } = stage;
    stage.daylight(5);
    scene.add(shadowFloor(30, 0.28));
    const root = new THREE.Group();
    const stand = slab(3, 0.3, 2.4, stone('#14306b', '#7d93cf'), 0.1);
    stand.position.y = 0.15;
    const glass = new THREE.MeshPhysicalMaterial({ color: '#eef3fb', transparent: true, opacity: 0.17, roughness: 0.03, metalness: 0, clearcoat: 1, side: THREE.DoubleSide, depthWrite: false, envMapIntensity: 2.2 });
    const jar = turned([[0, 0.02], [0.95, 0.03], [1.1, 0.14], [1.14, 0.5], [1.14, 2.1], [1.08, 2.35], [0.86, 2.55], [0.82, 2.72], [0.9, 2.78]], glass, 64);
    jar.position.y = 0.32;
    jar.castShadow = false;
    const lip = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.055, 12, 64), metal('#b98f45'));
    lip.rotation.x = Math.PI / 2;
    lip.position.y = 3.1;
    const pile = coins(coinParts(GOLD, 0.3, 0.075), MOST);
    pile.count = 0;
    const string = beads();
    string.scale.setScalar(0.7);
    string.position.set(0.75, 0.3, 0.85);
    root.add(stand, jar, lip, pile, string);
    scene.add(root);
    built = { pile, root };
    update.current = (n) => { target = n; stage.request(); };
    stage.resize();
    return () => { update.current = null; stage.dispose(); };
  }, []);

  useEffect(() => update.current?.(count), [count]);

  return (
    <figure className="jar">
      {failed ? null : <div ref={holder} className="jar-canvas" role="img" aria-label={`A glass jar holding ${count} coins for ${pkr(value)}`} />}
      <figcaption>{value ? <>Your pledge of <strong>{pkr(value)}</strong>. One coin stands for {pkr(unit)}.</> : 'Enter an amount and watch it collect.'}</figcaption>
    </figure>
  );
}
