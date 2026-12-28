import { useEffect, useRef, useState } from 'react';
import { createStage } from './stage';
import { PLEDGE_STAGES } from '../../../shared/rules';
import { reducedMotion } from '../lib/hooks';

const X = [-6, -2, 2, 6];

/** The four stations a pledge passes. Scrolling moves a purse of coins and the camera along them. */
export default function PledgePath() {
  const section = useRef(null);
  const holder = useRef(null);
  const [step, setStep] = useState(0);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let progress = reducedMotion() ? 1 : 0, shown = 0, built = null, narrow = false;
    const stage = createStage(holder.current, {
      fov: 34, shadows: true,
      onResize: (camera) => { narrow = camera.aspect < 1.2; },
      onFrame: ({ ease, time, reduced, state }) => {
        if (!built) return false;
        shown += (progress - shown) * ease;
        const { camera, purse, lids, tags } = built;
        const x = X[0] + (X[3] - X[0]) * shown;
        const hop = reduced ? 0 : Math.abs(Math.sin(shown * Math.PI * 3)) * 1.3;
        purse.position.set(x, 1.05 + hop, 0);
        purse.rotation.y = time * 0.7;
        camera.position.set(x * 0.8 + state.pointer.x, narrow ? 6.2 : 4.6, narrow ? 15 : 10.5);
        camera.lookAt(x * 0.85, 0.7, 0);
        lids.forEach((lid, i) => { lid.material.color.set(shown >= i / 3 - 0.02 ? '#d2a036' : '#8d9a90'); });
        tags.forEach((t, i) => { t.scale.setScalar(1 + (Math.round(shown * 3) === i ? 0.08 : 0)); });
        return true;
      },
    });
    const area = section.current;
    const onScroll = () => {
      const box = area.getBoundingClientRect();
      const p = Math.min(1, Math.max(0, -box.top / Math.max(1, box.height - window.innerHeight)));
      if (!reducedMotion()) progress = p;
      setStep(Math.round((reducedMotion() ? 1 : p) * 3));
      stage?.request();
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    if (!stage) { queueMicrotask(() => setFailed(true)); return () => window.removeEventListener('scroll', onScroll); }
    const { THREE, scene, camera } = stage;
    stage.lights(10);
    const std = (color, extra) => new THREE.MeshStandardMaterial({ color, roughness: 0.75, ...extra });
    const floor = new THREE.Mesh(new THREE.BoxGeometry(17, 0.2, 4.4), std('#e6dfcd'));
    floor.position.y = -0.3;
    floor.receiveShadow = true;
    scene.add(floor);
    const track = new THREE.Mesh(new THREE.BoxGeometry(12, 0.04, 0.16), std('#b08a45'));
    track.position.y = -0.17;
    scene.add(track);
    const box = (w, h, d, color, x, y, z, parent) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), std(color));
      m.position.set(x, y, z);
      m.castShadow = m.receiveShadow = true;
      parent.add(m);
      return m;
    };
    const lids = [], tags = [];
    X.forEach((x, i) => {
      const g = new THREE.Group();
      g.position.x = x;
      box(1.9, 0.35, 1.9, '#1f4a39', 0, 0, 0, g);
      const lid = box(1.6, 0.08, 1.6, '#8d9a90', 0, 0.22, 0, g);
      // Each station carries its own small object: a slip, a chest, sorted boxes, parcels.
      if (i === 0) { const s = box(0.7, 0.95, 0.06, '#fbf8ef', -0.45, 0.75, -0.55, g); s.rotation.y = 0.3; [0.95, 0.75, 0.55].forEach((y) => box(0.45, 0.05, 0.02, '#1f4a39', -0.43, y, -0.5, g).rotation.y = 0.3); }
      if (i === 1) { box(0.9, 0.5, 0.6, '#8a5a2b', -0.3, 0.51, -0.55, g); box(0.94, 0.16, 0.64, '#6f4520', -0.3, 0.84, -0.55, g); box(0.12, 0.18, 0.04, '#d2a036', -0.3, 0.66, -0.23, g); }
      if (i === 2) { ['#2b9566', '#b3361f', '#d2a036'].forEach((c, n) => box(0.36, 0.3 + n * 0.22, 0.36, c, -0.6 + n * 0.46, 0.41 + n * 0.11, -0.6, g)); }
      if (i === 3) { [[-0.55, 0.51], [0.05, 0.51], [-0.25, 1.01]].forEach(([px, py]) => { box(0.54, 0.46, 0.54, '#c79a62', px, py, -0.55, g); box(0.1, 0.47, 0.55, '#8a5a2b', px, py, -0.55, g); }); }
      lids.push(lid);
      tags.push(g);
      scene.add(g);
    });
    const purse = new THREE.Group();
    const coin = new THREE.CylinderGeometry(0.42, 0.42, 0.12, 36);
    const gold = std('#dcab3d', { metalness: 0.5, roughness: 0.32 });
    for (let i = 0; i < 5; i += 1) {
      const m = new THREE.Mesh(coin, gold);
      m.position.set(Math.sin(i * 2.4) * 0.05, i * 0.135, Math.cos(i * 1.7) * 0.05);
      m.castShadow = true;
      purse.add(m);
    }
    scene.add(purse);
    built = { camera, purse, lids, tags };
    stage.resize();
    onScroll();
    return () => { window.removeEventListener('scroll', onScroll); stage.dispose(); };
  }, []);

  return (
    <section className="path" ref={section} aria-label="How a pledge moves">
      <div className="path-sticky">
        <div className="container path-head">
          <h2>Follow a pledge all the way</h2>
          <p>Nothing is marked as received until an administrator has confirmed it.</p>
        </div>
        {failed ? null : <div ref={holder} className="path-canvas" />}
        <ol className="container path-steps">
          {PLEDGE_STAGES.map((s, i) => (
            <li key={s.key} className={i === step ? 'on' : i < step ? 'past' : ''}>
              <strong>{s.label}</strong><span>{s.text}</span>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
