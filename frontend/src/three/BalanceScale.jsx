import { useEffect, useRef, useState } from 'react';
import { createStage } from './stage';
import { BRASS, GOLD, SILVER, coinParts, coins, ingot, metal, shadowFloor, shadows, slab, stack, turned, stone } from './props';
import { pkr } from '../lib/format';

const PER_NISAB = 12;
const MOST = 84;
const ARM = 2.5;
const PIVOT = 3.5;
const CHAIN = 1.9;
// Where the stacks stand in the pan: one in the middle and six around it.
const SPOTS = [[0, 0], [0.62, 0.02], [-0.62, -0.02], [0.31, 0.53], [-0.31, 0.53], [0.31, -0.53], [-0.31, -0.53]];

function buildScale(THREE, scene) {
  const brass = metal(BRASS, { roughness: 0.26 });
  const root = new THREE.Group();
  const base = slab(3.6, 0.36, 1.7, stone('#14306b', '#7d93cf'), 0.1);
  base.position.y = 0.18;
  root.add(base);
  const column = turned([[0, 0], [0.55, 0], [0.55, 0.08], [0.3, 0.16], [0.2, 0.34], [0.13, 0.5], [0.1, 1.5], [0.14, 1.62], [0.09, 1.74], [0.07, 3.0], [0.14, 3.1], [0, 3.16]], brass);
  column.position.y = 0.36;
  root.add(column);

  const beam = new THREE.Group();
  beam.position.y = PIVOT;
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, ARM * 2, 20), brass);
  bar.rotation.z = Math.PI / 2;
  const swell = turned([[0, -0.75], [0.05, -0.7], [0.11, 0], [0.05, 0.7], [0, 0.75]], brass, 32);
  swell.rotation.z = Math.PI / 2;
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.24, 32), brass);
  hub.rotation.x = Math.PI / 2;
  const needle = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.95, 16), metal('#14306b'));
  needle.position.set(0, 0.52, 0.14);
  beam.add(bar, swell, hub, needle);
  for (const side of [-1, 1]) {
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.11, 24, 16), brass);
    knob.position.x = side * ARM;
    beam.add(knob);
  }
  root.add(beam);

  // Chains are real links, so they catch the light as the pans move.
  const link = new THREE.TorusGeometry(0.045, 0.012, 8, 16);
  const pans = [-1, 1].map((side) => {
    const pan = new THREE.Group();
    const dish = turned([[0, 0], [0.8, 0.01], [1.12, 0.1], [1.24, 0.22], [1.2, 0.235], [1.08, 0.14], [0.78, 0.065], [0, 0.055]], brass, 64);
    dish.position.y = -CHAIN;
    pan.add(dish);
    const n = 24;
    const chains = new THREE.InstancedMesh(link, brass, n * 3);
    const o = new THREE.Object3D();
    const up = new THREE.Vector3(0, 1, 0);
    let i = 0;
    for (let c = 0; c < 3; c += 1) {
      const a = (c / 3) * Math.PI * 2 + 0.52;
      const end = new THREE.Vector3(Math.cos(a) * 1.18, -CHAIN + 0.22, Math.sin(a) * 1.18);
      const run = end.clone().normalize();
      for (let k = 0; k < n; k += 1) {
        o.position.copy(end).multiplyScalar((k + 0.5) / n);
        o.quaternion.setFromUnitVectors(up, run);
        o.rotateY(k % 2 ? Math.PI / 2 : 0);
        o.scale.set(1, 1.35, 1);
        o.updateMatrix();
        chains.setMatrixAt(i, o.matrix);
        i += 1;
      }
    }
    pan.add(chains);
    pan.userData.side = side;
    root.add(pan);
    return pan;
  });
  shadows(root);
  scene.add(root);
  return { root, beam, pans };
}

/**
 * A balance: your net wealth in one pan, the nisab in the other. The wealth pan holds one coin
 * for every twelfth of nisab, so twelve coins balance the bar. What is due lies beside it.
 */
export default function BalanceScale({ wealth, nisab, standard = 'silver', compact = false }) {
  const holder = useRef(null);
  const update = useRef(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let values = { wealth: 0, nisab: 1, standard: 'silver' };
    let angle = 0, speed = 0, shown = 0, built = null;
    const stage = createStage(holder.current, {
      fov: 30, shadows: true, studio: true,
      onResize: (camera) => {
        const d = Math.max(12.2, 15.6 / camera.aspect);
        camera.position.set(0, 2.2 + d * 0.26, d * 0.96);
        camera.lookAt(0, 1.95, 0);
      },
      onFrame: ({ ease, state, dt, time, reduced }) => {
        if (!built) return false;
        const { beam, pans, root, pile, silver, gold, due, parts } = built;
        const weight = values.nisab > 0 ? Math.max(values.wealth, 0) / values.nisab : 0;
        // The heavier pan goes down. Equal weights sit level.
        const goal = values.nisab > 0 ? ((weight - 1) / (weight + 1)) * 0.3 : 0;
        if (reduced) angle = goal;
        else {
          // A damped spring, so the beam overshoots and settles like a real one.
          speed += ((goal - angle) * 26 - speed * 3.2) * dt;
          angle += speed * dt;
        }
        beam.rotation.z = angle;
        for (const pan of pans) {
          const side = pan.userData.side;
          pan.position.set(side * ARM * Math.cos(angle), PIVOT + side * ARM * Math.sin(angle), 0);
          pan.rotation.z = reduced ? 0 : -speed * 0.18;
        }
        shown += (Math.min(MOST, weight * PER_NISAB) - shown) * ease;
        const total = shown < 0.5 ? 0 : Math.max(1, Math.round(shown));
        const [left, right] = pans;
        const floor = -CHAIN + 0.07;
        // Coins are dealt round the spots so the stacks grow together.
        let used = 0;
        const spots = total ? Math.min(SPOTS.length, Math.ceil(total / 3)) : 0;
        for (let s = 0; s < spots; s += 1) {
          const height = Math.floor(total / spots) + (s < total % spots ? 1 : 0);
          used = stack(pile, used, left.position.x + SPOTS[s][0], left.position.y + floor, SPOTS[s][1], height, parts.thick, s);
        }
        pile.count = used;
        pile.instanceMatrix.needsUpdate = true;
        const bar = values.standard === 'gold' ? gold : silver;
        silver.visible = bar === silver && values.nisab > 0;
        gold.visible = bar === gold && values.nisab > 0;
        bar.position.set(right.position.x, right.position.y + floor, 0);
        bar.rotation.y = 0.25;
        // One fortieth of the pile, set aside on the table when it is due.
        const owed = weight >= 1 ? Math.max(1, Math.ceil(total / 40)) : 0;
        due.count = stack(due, 0, -0.9, 0.36, 1.15, owed, parts.thick, 11);
        due.instanceMatrix.needsUpdate = true;
        root.rotation.y = state.drag * 0.5 + (reduced ? 0 : Math.sin(time * 0.3) * 0.07 + state.pointer.x * 0.12);
        return true;
      },
    });
    if (!stage) { queueMicrotask(() => setFailed(true)); return undefined; }
    const { THREE, scene } = stage;
    stage.daylight(7);
    scene.add(shadowFloor(30, 0.3));
    const scale = buildScale(THREE, scene);
    const parts = coinParts(GOLD, 0.29, 0.07);
    const pile = coins(parts, MOST + SPOTS.length);
    const due = coins(coinParts('#3b6fd6', 0.29, 0.07), 4);
    const silver = ingot(1.3, 0.46, 0.7, SILVER, '612.36 g');
    const gold = ingot(0.8, 0.3, 0.44, GOLD, '87.48 g');
    scale.root.add(pile, due, silver, gold);
    built = { ...scale, pile, due, silver, gold, parts };
    update.current = (next) => { values = next; stage.request(); };
    stage.resize();
    return () => { update.current = null; stage.dispose(); };
  }, []);

  useEffect(() => update.current?.({ wealth, nisab, standard }), [wealth, nisab, standard]);

  const meets = nisab > 0 && wealth >= nisab;
  return (
    <figure className={`scale ${compact ? 'compact' : ''}`}>
      {failed
        ? <p className="fallback">Zakat is due when net wealth reaches nisab.</p>
        : <div ref={holder} className="scale-canvas" role="img" aria-label={`A balance scale. Net wealth ${pkr(wealth)} is ${meets ? 'at or above' : 'below'} nisab ${pkr(nisab)}.`} />}
      <div className="scale-legend">
        <span><small>Your wealth</small><strong>{pkr(wealth)}</strong></span>
        <em className={meets ? 'yes' : ''}>{meets ? 'Zakat is due' : 'Below nisab'}</em>
        <span><small>Nisab ({standard})</small><strong>{nisab ? pkr(nisab) : 'Not available'}</strong></span>
      </div>
      {!compact && <figcaption>Each coin is one twelfth of nisab. The blue coins on the stand are the 2.5% share.</figcaption>}
    </figure>
  );
}
