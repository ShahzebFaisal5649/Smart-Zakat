import { useEffect, useMemo, useRef, useState } from 'react';
import { Line2 } from 'three/examples/jsm/lines/Line2.js';
import { LineGeometry } from 'three/examples/jsm/lines/LineGeometry.js';
import { LineMaterial } from 'three/examples/jsm/lines/LineMaterial.js';
import { Plus, Minus, RotateCcw, Square, Box } from 'lucide-react';
import { createStage } from './stage';
import { pkr } from '../lib/format';

// Terrain, borders and rivers are built from Natural Earth and Mapzen elevation tiles (see public/map).
let files;
const loadMap = () => (files ||= Promise.all([
  fetch('/map/lines.json').then((r) => { if (!r.ok) throw new Error('map'); return r.json(); }),
  fetch('/map/terrain.bin').then((r) => { if (!r.ok) throw new Error('map'); return r.arrayBuffer(); }),
]).then(([lines, buffer]) => {
  const [W, H] = lines.size;
  return { ...lines, W, H, heights: new Int16Array(buffer, 0, W * H), ids: new Uint8Array(buffer, W * H * 2, W * H) };
}).catch((error) => { files = null; throw error; }));

const CITIES = [
  ['Karachi', 24.86, 67.0], ['Lahore', 31.55, 74.34], ['Islamabad', 33.69, 73.05], ['Peshawar', 34.01, 71.58],
  ['Quetta', 30.18, 66.98], ['Multan', 30.16, 71.52], ['Faisalabad', 31.42, 73.09], ['Hyderabad', 25.39, 68.37],
  ['Sukkur', 27.71, 68.86], ['Gwadar', 25.13, 62.32], ['Gilgit', 35.92, 74.31], ['Muzaffarabad', 34.37, 73.47],
];
// Where each province name sits, in the same order as the data.
const REGION_AT = [[29.4, 71.6], [27.0, 69.3], [34.9, 71.9], [28.2, 65.3], [35.6, 75.3], null, null];
const REGION_COLOURS = ['#5a74b8', '#8593bd', '#3c58a0', '#9aa3ba', '#66799c', '#4f7fb5', '#c8a04c'];
const MID_LNG = 69.15, MID_LAT = 30.3, KX = 0.866;
const place = (lat, lng) => [(lng - MID_LNG) * KX, -(lat - MID_LAT)];

const cellAt = (map, lat, lng) => {
  const { box, W, H } = map;
  const i = Math.round(((lng - box.w) / (box.e - box.w)) * (W - 1));
  const j = Math.round(((box.n - lat) / (box.n - box.s)) * (H - 1));
  return i < 0 || j < 0 || i >= W || j >= H ? -1 : j * W + i;
};
const lift = (metres) => Math.max(0, metres) * 0.0002;
const heightAt = (map, lat, lng) => { const k = cellAt(map, lat, lng); return k < 0 ? 0 : lift(map.heights[k]); };
/** Province index for a point, or -1 outside Pakistan. */
const regionAt = (map, lat, lng) => { const k = cellAt(map, lat, lng); return k < 0 ? -1 : map.ids[k] - 2; };

function buildLand(THREE, map, host) {
  const { W, H, box, heights, ids } = map;
  const group = new THREE.Group();
  const positions = new Float32Array(W * H * 3), colours = new Float32Array(W * H * 3);
  for (let j = 0; j < H; j += 1) {
    const lat = box.n - ((box.n - box.s) * j) / (H - 1);
    for (let i = 0; i < W; i += 1) {
      const lng = box.w + ((box.e - box.w) * i) / (W - 1), k = j * W + i;
      const [x, z] = place(lat, lng);
      positions.set([x, ids[k] === 0 && heights[k] <= 0 ? -0.05 : lift(heights[k]), z], k * 3);
    }
  }
  const index = [];
  for (let j = 0; j < H - 1; j += 1) {
    for (let i = 0; i < W - 1; i += 1) {
      const a = j * W + i;
      index.push(a, a + W, a + 1, a + 1, a + W, a + W + 1);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(colours, 3));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  const ground = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }));
  group.add(ground);

  const colour = new THREE.Color();
  const paint = (chosen) => {
    for (let k = 0; k < W * H; k += 1) {
      const id = ids[k], metres = heights[k];
      if (id === 0 && metres <= 0) colour.set('#2a5c9a');
      else if (metres > 5200) colour.set(id > 1 ? '#f2f4f8' : '#b3bbcc');
      else if (id < 2) colour.set('#55607a');
      else {
        colour.set(REGION_COLOURS[id - 2]);
        if (chosen !== null && chosen !== id - 2) colour.multiplyScalar(0.45);
      }
      colour.toArray(colours, k * 3);
    }
    geometry.attributes.color.needsUpdate = true;
  };
  paint(null);

  // A skirt down the four edges so the land reads as a solid block.
  const edge = [];
  for (let i = 0; i < W; i += 1) edge.push(i);
  for (let j = 1; j < H; j += 1) edge.push(j * W + W - 1);
  for (let i = W - 2; i >= 0; i -= 1) edge.push((H - 1) * W + i);
  for (let j = H - 2; j >= 0; j -= 1) edge.push(j * W);
  const skirt = [];
  for (let n = 0; n < edge.length - 1; n += 1) {
    const a = positions.subarray(edge[n] * 3, edge[n] * 3 + 3), b = positions.subarray(edge[n + 1] * 3, edge[n + 1] * 3 + 3);
    skirt.push(a[0], a[1], a[2], a[0], -0.45, a[2], b[0], b[1], b[2], b[0], b[1], b[2], a[0], -0.45, a[2], b[0], -0.45, b[2]);
  }
  const sides = new THREE.BufferGeometry();
  sides.setAttribute('position', new THREE.Float32BufferAttribute(skirt, 3));
  group.add(new THREE.Mesh(sides, new THREE.MeshBasicMaterial({ color: '#8a6a24', side: THREE.DoubleSide })));

  const materials = [];
  const draw = (lines, hex, width, raise, opacity = 1) => {
    const material = new LineMaterial({ color: hex, linewidth: width, transparent: opacity < 1, opacity });
    materials.push(material);
    for (const line of lines) {
      const points = [];
      // Extra points along long straight runs keep the line on top of the hills.
      for (let n = 0; n < line.length - 1; n += 1) {
        const [ax, ay] = line[n], [bx, by] = line[n + 1];
        const steps = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / 0.05));
        for (let s = n ? 1 : 0; s <= steps; s += 1) {
          const lng = ax + ((bx - ax) * s) / steps, lat = ay + ((by - ay) * s) / steps;
          const [x, z] = place(lat, lng);
          points.push(x, heightAt(map, lat, lng) + raise, z);
        }
      }
      const shape = new LineGeometry();
      shape.setPositions(points);
      group.add(new Line2(shape, material));
    }
  };
  draw(map.borders.flat(), '#eef1f8', 1.1, 0.035, 0.75);
  draw(map.outline, '#d8ae50', 2.4, 0.05);
  draw(Object.values(map.rivers).flat(), '#7cc4e0', 1.8, 0.045);
  const fit = () => { const r = host.getBoundingClientRect(); for (const m of materials) m.resolution.set(r.width, r.height); };
  return { group, ground, paint, fit };
}

/** Pakistan in relief. Approved requests stand as columns on their districts. */
export default function CountryView({ appeals }) {
  const holder = useRef(null);
  const labels = useRef(null);
  const api = useRef(null);
  const [map, setMap] = useState(null);
  const [failed, setFailed] = useState('');
  const [region, setRegion] = useState(null);
  const [flat, setFlat] = useState(false);
  const [picked, setPicked] = useState(null);

  const districts = useMemo(() => Object.values(appeals.filter((a) => a.lat).reduce((all, a) => {
    all[a.district] ||= { district: a.district, lat: a.lat, lng: a.lng, count: 0, amount: 0 };
    all[a.district].count += 1;
    all[a.district].amount += a.amount;
    return all;
  }, {})).sort((a, b) => b.amount - a.amount), [appeals]);

  useEffect(() => {
    let live = true;
    loadMap().then((m) => live && setMap(m), () => live && setFailed('The map could not be loaded. Check your connection and reload the page.'));
    return () => { live = false; };
  }, []);

  useEffect(() => {
    if (!map) return undefined;
    const host = holder.current;
    let built = null, columns = [], rise = 0, aspect = 1.6, seen = false;
    const view = { x: 0, z: 0, zoom: 1, tilt: 0.93 };
    const goal = { x: 0, z: 0, zoom: 1, tilt: 0.93 };
    const stage = createStage(host, {
      fov: 32,
      onResize: (camera) => { aspect = camera.aspect; built?.land.fit(); },
      onFrame: ({ ease, state, time, reduced }) => {
        if (!built) return false;
        const { land, camera, v } = built;
        seen = true;
        rise += (1 - rise) * ease * 0.55;
        for (const key of Object.keys(view)) view[key] += (goal[key] - view[key]) * ease;
        land.group.scale.y = Math.max(0.02, rise);
        land.group.rotation.y = state.drag * 0.6 + (reduced || state.drag ? 0 : Math.sin(time * 0.25) * 0.05);
        land.group.updateMatrixWorld();
        const d = Math.max(22, (aspect < 1.1 ? 22 : 27) / aspect) * view.zoom;
        const target = v.set(view.x, 0, view.z).applyMatrix4(land.group.matrixWorld);
        camera.position.set(target.x, Math.sin(view.tilt) * d, target.z + Math.cos(view.tilt) * d);
        camera.lookAt(target.x, 0, target.z + 0.4 * view.zoom);
        camera.updateMatrixWorld();
        for (const c of columns) {
          const h = Math.max(0.02, c.height * rise);
          c.mesh.scale.y = h;
          c.mesh.position.y = c.base + h / 2;
        }
        arrange(land.group, camera, v);
        return true;
      },
    });
    if (!stage) { queueMicrotask(() => setFailed('The 3D map needs WebGL. Your browser has it switched off.')); return undefined; }
    const { THREE, scene, camera } = stage;

    // Project every label, then move it up or hide it if it would sit on one already placed.
    function arrange(group, cam, v) {
      const box = host.getBoundingClientRect();
      const taken = [];
      const items = [...(labels.current?.children || [])].sort((a, b) => Number(b.dataset.rank) - Number(a.dataset.rank));
      for (const el of items) {
        v.set(Number(el.dataset.x), Number(el.dataset.y), Number(el.dataset.z)).applyMatrix4(group.matrixWorld).project(cam);
        const x = ((v.x + 1) * box.width) / 2, y = ((1 - v.y) * box.height) / 2;
        const w = el.offsetWidth, h = el.offsetHeight, isRegion = el.dataset.kind === 'region';
        let spot = null;
        for (const stem of isRegion ? [0] : [7, 25, 43]) {
          const r = { l: x - w / 2, r: x + w / 2, t: isRegion ? y - h / 2 : y - h - stem, b: isRegion ? y + h / 2 : y - stem };
          if (r.l < 0 || r.r > box.width || r.t < 0 || r.b > box.height) continue;
          if (taken.every((o) => r.r < o.l - 3 || r.l > o.r + 3 || r.b < o.t - 2 || r.t > o.b + 2)) { spot = { ...r, stem }; break; }
        }
        el.style.opacity = spot ? 1 : 0;
        if (!spot) continue;
        taken.push(spot);
        el.style.setProperty('--stem', `${spot.stem}px`);
        el.style.transform = `translate(${spot.l}px, ${spot.t}px)`;
      }
    }

    scene.add(new THREE.HemisphereLight('#f4f6fb', '#3c4660', 1.35));
    const sun = new THREE.DirectionalLight('#ffedc4', 2.1);
    sun.position.set(-7, 6, 3);
    scene.add(sun);
    const land = buildLand(THREE, map, host);
    scene.add(land.group);
    const bar = new THREE.CylinderGeometry(0.16, 0.16, 1, 24);
    const gold = new THREE.MeshStandardMaterial({ color: '#f2b93c', metalness: 0.4, roughness: 0.35 });
    const dot = new THREE.SphereGeometry(0.075, 14, 10);
    const cream = new THREE.MeshBasicMaterial({ color: '#fff6dc' });
    for (const [, lat, lng] of CITIES) {
      const m = new THREE.Mesh(dot, cream);
      const [x, z] = place(lat, lng);
      m.position.set(x, heightAt(map, lat, lng) + 0.07, z);
      land.group.add(m);
    }
    built = { land, camera, v: new THREE.Vector3() };
    land.fit();

    const ray = new THREE.Raycaster(), pointer = new THREE.Vector2();
    let from = null;
    const down = (e) => { from = [e.clientX, e.clientY]; };
    const up = (e) => {
      if (!from || Math.hypot(e.clientX - from[0], e.clientY - from[1]) > 5) return;
      const r = stage.renderer.domElement.getBoundingClientRect();
      pointer.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(pointer, camera);
      const hit = ray.intersectObject(land.ground)[0];
      if (!hit) return;
      const local = land.group.worldToLocal(hit.point);
      const id = regionAt(map, MID_LAT - local.z, local.x / KX + MID_LNG);
      setRegion((current) => (id < 0 || current === id ? null : id));
    };
    stage.renderer.domElement.addEventListener('pointerdown', down);
    stage.renderer.domElement.addEventListener('pointerup', up);

    api.current = {
      zoom(factor) { goal.zoom = Math.min(1.3, Math.max(0.32, goal.zoom * factor)); stage.request(); },
      tilt(top) { goal.tilt = top ? 1.53 : 0.93; stage.request(); },
      reset() { stage.state.drag = 0; Object.assign(goal, { x: 0, z: 0, zoom: 1 }); stage.request(); },
      focus(id) {
        land.paint(id);
        if (id === null) Object.assign(goal, { x: 0, z: 0, zoom: 1 });
        else {
          let w = 180, s = 90, e = -180, n = -90;
          for (const ring of map.borders[id]) for (const [lng, lat] of ring) { w = Math.min(w, lng); e = Math.max(e, lng); s = Math.min(s, lat); n = Math.max(n, lat); }
          const [x, z] = place((s + n) / 2, (w + e) / 2);
          Object.assign(goal, { x, z, zoom: Math.min(0.9, Math.max(0.34, Math.max(e - w, n - s) / 10)) });
        }
        stage.request();
      },
      columns(list) {
        for (const c of columns) land.group.remove(c.mesh);
        const max = Math.max(1, ...list.map((d) => d.amount));
        columns = list.map((d) => {
          const mesh = new THREE.Mesh(bar, gold);
          const [x, z] = place(d.lat, d.lng);
          mesh.position.set(x, 0, z);
          land.group.add(mesh);
          return { mesh, base: heightAt(map, d.lat, d.lng), height: 0.5 + (d.amount / max) * 2.4 };
        });
        if (seen) rise = 0.6;
        stage.request();
      },
    };
    stage.resize();
    return () => { api.current = null; stage.dispose(); };
  }, [map]);

  useEffect(() => api.current?.columns(districts), [map, districts]);
  useEffect(() => api.current?.focus(region), [map, region]);
  useEffect(() => api.current?.tilt(flat), [map, flat]);

  const max = Math.max(1, ...districts.map((d) => d.amount));
  const perRegion = useMemo(() => (map ? map.regions.map((_, id) => appeals.filter((a) => a.lat && regionAt(map, a.lat, a.lng) === id)) : []), [map, appeals]);

  const marks = !map ? [] : [
    ...districts.slice(0, 8).map((d) => ({ key: `d-${d.district}`, text: `${d.district} · ${d.count}`, lat: d.lat, lng: d.lng, y: heightAt(map, d.lat, d.lng) + 0.5 + (d.amount / max) * 2.4, rank: picked === d.district ? 100 : 50, on: picked === d.district, kind: 'appeal' })),
    ...CITIES.filter(([name]) => !districts.some((d) => d.district.toLowerCase() === name.toLowerCase()))
      .map(([name, lat, lng], i) => ({ key: name, text: name, lat, lng, y: heightAt(map, lat, lng) + 0.07, rank: 30 - i, kind: 'city' })),
    ...map.regions.map((name, id) => REGION_AT[id] && ({ key: `r-${name}`, text: name, lat: REGION_AT[id][0], lng: REGION_AT[id][1], y: heightAt(map, ...REGION_AT[id]) + 0.1, rank: region === id ? 90 : 40, on: region === id, kind: 'region' })).filter(Boolean),
  ];

  return (
    <figure className="country">
      {failed ? <p className="fallback" role="alert">{failed}</p> : (
        <div className="country-stage">
          <div ref={holder} className="country-canvas" role="img" aria-label="Relief map of Pakistan with provinces, rivers and main cities" />
          {!map && <p className="country-wait">Loading the map...</p>}
          <div ref={labels} className="country-labels" aria-hidden="true">
            {marks.map((m) => {
              const [x, z] = place(m.lat, m.lng);
              return <span key={m.key} data-x={x} data-y={m.y} data-z={z} data-rank={m.rank} data-kind={m.kind} className={`${m.kind}${m.on ? ' on' : ''}`}>{m.text}</span>;
            })}
          </div>
          <div className="country-tools" role="group" aria-label="Map controls">
            <button type="button" aria-label="Zoom in" onClick={() => api.current?.zoom(0.75)}><Plus size={17} /></button>
            <button type="button" aria-label="Zoom out" onClick={() => api.current?.zoom(1.33)}><Minus size={17} /></button>
            <button type="button" aria-label={flat ? 'Tilted view' : 'View from above'} aria-pressed={flat} onClick={() => setFlat((f) => !f)}>{flat ? <Box size={16} /> : <Square size={16} />}</button>
            <button type="button" aria-label="Reset the map" onClick={() => { setRegion(null); setFlat(false); api.current?.reset(); }}><RotateCcw size={16} /></button>
          </div>
        </div>
      )}
      <figcaption>
        {map && (
          <ul aria-label="Provinces">
            {map.regions.map((name, id) => (
              <li key={name}>
                <button type="button" aria-pressed={region === id} onClick={() => setRegion((r) => (r === id ? null : id))}>
                  <i style={{ background: REGION_COLOURS[id] }} aria-hidden="true" />{name}
                  {perRegion[id]?.length > 0 && <strong>{perRegion[id].length}</strong>}
                </button>
              </li>
            ))}
          </ul>
        )}
        {region !== null && map && (
          <p className="country-note">
            {perRegion[region].length
              ? `${map.regions[region]}: ${perRegion[region].length} approved ${perRegion[region].length === 1 ? 'request' : 'requests'}, ${pkr(perRegion[region].reduce((sum, a) => sum + a.amount, 0))} asked for.`
              : `${map.regions[region]}: no approved requests yet.`}
          </p>
        )}
        {districts.length ? (
          <>
            <p className="country-note">Each gold column is a district with approved requests; taller means a larger amount asked for.</p>
            <ul aria-label="Districts with requests">
              {districts.slice(0, 8).map((d) => (
                <li key={d.district}>
                  <button type="button" aria-pressed={picked === d.district} onClick={() => setPicked((p) => (p === d.district ? null : d.district))}>
                    <strong>{d.district}</strong> {d.count} {d.count === 1 ? 'request' : 'requests'}, {pkr(d.amount)}
                  </button>
                </li>
              ))}
            </ul>
          </>
        ) : <p className="country-note">No approved requests yet. Each one will rise here on its district, without any names.</p>}
        <small>Drag to turn, click a province to look closer. Boundaries are indicative. Borders and rivers: Natural Earth. Elevation: Mapzen terrain tiles.</small>
      </figcaption>
    </figure>
  );
}
