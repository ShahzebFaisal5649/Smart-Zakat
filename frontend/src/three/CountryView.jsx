import { useEffect, useMemo, useRef, useState } from 'react';
import { createStage } from './stage';
import { pkr } from '../lib/format';

// A simplified outline as [longitude, latitude]. It is for orientation, not a boundary map.
const OUTLINE = [
  [61.6, 25.2], [64.2, 25.3], [66.5, 25.4], [67.0, 24.8], [68.1, 23.7], [70.6, 24.3], [71.1, 26.0], [69.6, 27.2],
  [70.4, 28.0], [72.2, 28.5], [73.4, 29.9], [74.6, 31.1], [74.6, 32.5], [75.3, 32.3], [74.2, 34.0], [75.6, 34.5],
  [77.0, 35.0], [76.2, 35.9], [74.6, 37.0], [72.6, 36.8], [71.5, 36.0], [71.1, 34.1], [70.0, 34.0], [69.3, 31.9],
  [68.0, 31.5], [66.4, 30.9], [66.2, 29.8], [62.5, 29.4], [61.0, 29.8], [62.8, 28.3], [62.8, 26.6], [61.6, 26.2],
];
const CITIES = [['Karachi', 24.86, 67.0], ['Lahore', 31.52, 74.36], ['Islamabad', 33.68, 73.05], ['Peshawar', 34.02, 71.52], ['Quetta', 30.18, 66.98], ['Multan', 30.16, 71.52]];
const place = (lat, lng) => [(lng - 69.4) * 0.52, -(lat - 30.3) * 0.6];

/** Approved requests as columns standing on their districts. Column height is the amount asked for. */
export default function CountryView({ appeals }) {
  const holder = useRef(null);
  const labels = useRef(null);
  const update = useRef(null);
  const [failed, setFailed] = useState(false);
  const [picked, setPicked] = useState(null);

  const districts = useMemo(() => Object.values(appeals.filter((a) => a.lat).reduce((all, a) => {
    all[a.district] ||= { district: a.district, lat: a.lat, lng: a.lng, count: 0, amount: 0 };
    all[a.district].count += 1;
    all[a.district].amount += a.amount;
    return all;
  }, {})).sort((a, b) => b.amount - a.amount), [appeals]);

  useEffect(() => {
    let columns = [], rise = 0, built = null;
    // Kept here because a frame can still run after React has cleared the ref.
    const host = holder.current;
    const stage = createStage(host, {
      fov: 34, shadows: true,
      onResize: (camera) => {
        const d = Math.max(14, 16.5 / camera.aspect);
        camera.position.set(0, d * 0.74, d * 0.68);
        camera.lookAt(0, 0, 0.3);
      },
      onFrame: ({ ease, state, time, reduced }) => {
        if (!built) return false;
        rise += (1 - rise) * ease * 0.6;
        const { land, v } = built;
        land.rotation.y = state.drag * 0.6 + (reduced ? 0 : Math.sin(time * 0.3) * 0.09 + state.pointer.x * 0.12);
        for (const c of columns) {
          const h = Math.max(0.02, c.height * rise);
          c.mesh.scale.y = h;
          c.mesh.position.y = h / 2;
        }
        land.updateMatrixWorld();
        const box = host.getBoundingClientRect();
        for (const el of labels.current?.children || []) {
          v.set(Number(el.dataset.x), Number(el.dataset.y), Number(el.dataset.z)).applyMatrix4(land.matrixWorld).project(built.camera);
          el.style.transform = `translate(-50%, -100%) translate(${(v.x + 1) * box.width / 2}px, ${(1 - v.y) * box.height / 2}px)`;
        }
        return true;
      },
    });
    if (!stage) { queueMicrotask(() => setFailed(true)); return undefined; }
    const { THREE, scene, camera } = stage;
    stage.lights(7);
    const land = new THREE.Group();
    scene.add(land);
    const shape = new THREE.Shape(OUTLINE.map(([lng, lat]) => { const [x, z] = place(lat, lng); return new THREE.Vector2(x, -z); }));
    const slab = new THREE.Mesh(
      new THREE.ExtrudeGeometry(shape, { depth: 0.32, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.04, bevelSegments: 2 }),
      [new THREE.MeshStandardMaterial({ color: '#2d5c47', roughness: 0.9 }), new THREE.MeshStandardMaterial({ color: '#b08a45', roughness: 0.6 })],
    );
    slab.rotation.x = -Math.PI / 2;
    slab.position.y = -0.36;
    slab.receiveShadow = true;
    land.add(slab);
    const dot = new THREE.CylinderGeometry(0.06, 0.06, 0.04, 16);
    const cream = new THREE.MeshStandardMaterial({ color: '#efe6cf' });
    for (const [, lat, lng] of CITIES) {
      const m = new THREE.Mesh(dot, cream);
      const [x, z] = place(lat, lng);
      m.position.set(x, 0.02, z);
      land.add(m);
    }
    const bar = new THREE.CylinderGeometry(0.13, 0.13, 1, 24);
    const gold = new THREE.MeshStandardMaterial({ color: '#d9a63c', metalness: 0.4, roughness: 0.4 });
    built = { land, camera, v: new THREE.Vector3() };
    update.current = (list) => {
      for (const c of columns) land.remove(c.mesh);
      const max = Math.max(1, ...list.map((d) => d.amount));
      columns = list.map((d) => {
        const mesh = new THREE.Mesh(bar, gold);
        const [x, z] = place(d.lat, d.lng);
        mesh.position.set(x, 0, z);
        mesh.castShadow = true;
        land.add(mesh);
        return { mesh, height: 0.35 + (d.amount / max) * 2.2 };
      });
      rise = 0;
      stage.request();
    };
    stage.resize();
    return () => { update.current = null; stage.dispose(); };
  }, []);

  useEffect(() => update.current?.(districts), [districts]);

  const max = Math.max(1, ...districts.map((d) => d.amount));
  const marks = districts.length
    ? districts.slice(0, 6).map((d) => ({ name: d.district, lat: d.lat, lng: d.lng, y: 0.45 + (d.amount / max) * 2.2 }))
    : CITIES.map(([name, lat, lng]) => ({ name, lat, lng, y: 0.1 }));

  return (
    <figure className="country">
      {failed ? <p className="fallback">The 3D view needs WebGL. The list of districts is below.</p> : (
        <div className="country-stage">
          <div ref={holder} className="country-canvas" />
          <div ref={labels} className="country-labels" aria-hidden="true">
            {marks.map((m) => {
              const [x, z] = place(m.lat, m.lng);
              return <span key={m.name} data-x={x} data-y={m.y} data-z={z} className={picked === m.name ? 'on' : ''}>{m.name}</span>;
            })}
          </div>
        </div>
      )}
      <figcaption>
        {districts.length ? (
          <>
            <span>Each column is a district with approved requests; taller means a larger amount asked for.</span>
            <ul>
              {districts.slice(0, 6).map((d) => (
                <li key={d.district}>
                  <button type="button" aria-pressed={picked === d.district} onClick={() => setPicked((p) => (p === d.district ? null : d.district))}>
                    <strong>{d.district}</strong> {d.count} {d.count === 1 ? 'request' : 'requests'}, {pkr(d.amount)}
                  </button>
                </li>
              ))}
            </ul>
          </>
        ) : <span>No approved requests yet. Each one will rise here on its district, without any names.</span>}
      </figcaption>
    </figure>
  );
}
