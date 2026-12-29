import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { createStage } from './stage';
import { matte, noise, paperTexture, shadowFloor, slab, stone } from './props';

const MOST = 24;
const SHEET = 0.035;

/** The reviewer's desk: a tray for each queue, holding one sheet for each item waiting. */
export default function DeskTrays({ trays }) {
  const holder = useRef(null);
  const tags = useRef(null);
  const open = useNavigate();
  const go = useRef(open);
  const [failed, setFailed] = useState(false);
  const key = JSON.stringify(trays);
  useEffect(() => { go.current = open; }, [open]);

  useEffect(() => {
    const list = JSON.parse(key);
    let built = null, wide = true, hover = -1, dealt = 0;
    const spot = (i) => {
      if (wide) return [(i - (list.length - 1) / 2) * 2.15, 0];
      const top = i < 3;
      return [top ? (i - 1) * 2.15 : (i - 3.5) * 2.15, top ? -2.6 : 2];
    };
    // Kept here because React clears the ref before a last frame can be cancelled.
    const host = holder.current;
    const stage = createStage(host, {
      fov: 28, shadows: true, studio: true,
      onResize: (camera) => {
        wide = camera.aspect > 1.6;
        const d = Math.max(11, (wide ? 24 : 15.5) / camera.aspect);
        camera.position.set(0, d * (wide ? 0.7 : 0.84), d * (wide ? 0.72 : 0.56));
        camera.lookAt(0, 0, 0.4);
      },
      onFrame: ({ ease, dt, reduced }) => {
        if (!built) return false;
        const { groups, camera, desk, v } = built;
        dealt = reduced ? MOST : Math.min(MOST, dealt + dt * 16);
        desk.scale.set(wide ? 1 : 0.62, 1, wide ? 1 : 2.4);
        const box = host.getBoundingClientRect();
        camera.updateMatrixWorld();
        groups.forEach((g, i) => {
          const [x, z] = spot(i);
          g.position.x = x;
          g.position.z = z;
          g.position.y += ((hover === i ? 0.28 : 0) - g.position.y) * ease;
          g.userData.sheets.forEach((s, n) => { s.visible = n < dealt; });
          const el = tags.current?.children[i];
          if (!el) return;
          v.set(x, 0, z + 1.35).project(camera);
          el.style.transform = `translate(-50%, 0) translate(${((v.x + 1) * box.width) / 2}px, ${((1 - v.y) * box.height) / 2}px)`;
        });
        return true;
      },
    });
    if (!stage) { queueMicrotask(() => setFailed(true)); return undefined; }
    const { THREE, scene, camera } = stage;
    stage.daylight(8);
    scene.add(shadowFloor(40, 0.2));
    const desk = slab(11.6, 0.3, 3.6, stone('#e6e9ef', '#8b94aa'), 0.12);
    desk.position.y = -0.3;
    scene.add(desk);
    const trayWood = stone('#0f234f', '#5a70ac');
    const sheetGeometry = new THREE.BoxGeometry(1.3, SHEET, 1.72);
    const plain = matte('#e4e8f0');
    const written = list.map((_, i) => new THREE.MeshStandardMaterial({ map: paperTexture(11, i * 5), roughness: 0.9 }));
    const groups = list.map((tray, i) => {
      const g = new THREE.Group();
      const floor = slab(1.62, 0.09, 2.04, trayWood, 0.03);
      g.add(floor);
      for (const [w, d, x, z] of [[1.62, 0.09, 0, -0.98], [0.09, 2.04, -0.77, 0], [0.09, 2.04, 0.77, 0], [0.45, 0.09, -0.58, 0.98], [0.45, 0.09, 0.58, 0.98]]) {
        const wall = slab(w, 0.32, d, trayWood, 0.03);
        wall.position.set(x, 0.16, z);
        g.add(wall);
      }
      const count = Math.min(MOST, tray.count);
      g.userData.sheets = Array.from({ length: count }, (_, n) => {
        const sheet = new THREE.Mesh(sheetGeometry, n === count - 1 ? [plain, plain, written[i], plain, plain, plain] : plain);
        sheet.position.set((noise(i * 40 + n) - 0.5) * 0.08, 0.07 + n * (SHEET + 0.006), (noise(i * 40 + n + 1) - 0.5) * 0.08);
        sheet.rotation.y = (noise(i * 40 + n + 2) - 0.5) * 0.14;
        sheet.castShadow = sheet.receiveShadow = true;
        g.add(sheet);
        return sheet;
      });
      g.userData.index = i;
      scene.add(g);
      return g;
    });
    built = { groups, camera, desk, v: new THREE.Vector3() };
    const ray = new THREE.Raycaster(), pointer = new THREE.Vector2();
    const canvas = stage.renderer.domElement;
    const under = (e) => {
      const r = canvas.getBoundingClientRect();
      pointer.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(pointer, camera);
      let hit = ray.intersectObjects(groups, true)[0]?.object;
      while (hit && hit.userData.index === undefined) hit = hit.parent;
      return hit ? hit.userData.index : -1;
    };
    canvas.addEventListener('pointermove', (e) => { hover = under(e); canvas.style.cursor = hover < 0 ? 'default' : 'pointer'; });
    canvas.addEventListener('pointerleave', () => { hover = -1; stage.request(); });
    canvas.addEventListener('click', (e) => { const i = under(e); if (i >= 0) go.current(list[i].to); });
    stage.resize();
    return () => stage.dispose();
  }, [key]);

  return (
    <figure className="desk">
      <div className="desk-stage">
        {failed ? null : <div ref={holder} className="desk-canvas" />}
        <ul ref={tags} className={`desk-tags ${failed ? 'flat' : ''}`}>
          {trays.map((t) => <li key={t.to}><Link to={t.to} className={t.count ? 'hot' : ''}><strong>{t.count}</strong><span>{t.label}</span></Link></li>)}
        </ul>
      </div>
      <figcaption>One sheet for each item waiting. Choose a tray to open its queue.</figcaption>
    </figure>
  );
}
