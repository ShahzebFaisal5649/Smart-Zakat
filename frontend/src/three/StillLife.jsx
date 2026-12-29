import { useEffect, useRef, useState } from 'react';
import { createStage } from './stage';
import { GOLD, SILVER, beads, coinParts, coins, ingot, matte, paperTexture, shadowFloor, slab, stack, setCoin, stone } from './props';

/** A giver's table: the account book, stacked coins, a bar and prayer beads. */
export default function StillLife({ className = '' }) {
  const holder = useRef(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let root = null;
    const stage = createStage(holder.current, {
      fov: 28, shadows: true, studio: true,
      onResize: (camera) => {
        const d = Math.max(9.6, 12.4 / camera.aspect);
        camera.position.set(0, d * 0.62, d * 0.8);
        camera.lookAt(0, 0.2, 0.1);
      },
      onFrame: ({ state, time, reduced }) => {
        if (!root) return false;
        root.rotation.y = state.drag * 0.5 + (reduced ? 0 : Math.sin(time * 0.22) * 0.09 + state.pointer.x * 0.2);
        return true;
      },
    });
    if (!stage) { queueMicrotask(() => setFailed(true)); return undefined; }
    const { THREE, scene } = stage;
    stage.daylight(6);
    scene.add(shadowFloor(30, 0.3));
    root = new THREE.Group();
    const top = slab(6.6, 0.28, 4.2, stone('#e9ebf0', '#8f98ad'), 0.12);
    top.position.y = -0.14;
    const book = new THREE.Group();
    book.add(slab(3, 0.14, 2.1, matte('#14306b', { roughness: 0.6 }), 0.05));
    for (const s of [-1, 1]) {
      const page = slab(1.38, 0.12, 1.96, matte('#eceff5'), 0.02);
      page.position.set(s * 0.71, 0.12, 0);
      page.rotation.z = s * 0.035;
      const ink = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.86), new THREE.MeshStandardMaterial({ map: paperTexture(12, s + 3), roughness: 0.9 }));
      ink.rotation.x = -Math.PI / 2;
      ink.position.y = 0.063;
      ink.receiveShadow = true;
      page.add(ink);
      book.add(page);
    }
    book.position.set(-1.1, 0.09, -0.35);
    book.rotation.y = 0.22;
    const gold = coinParts(GOLD, 0.34, 0.08);
    const pile = coins(gold, 40);
    let n = stack(pile, 0, 1.3, 0, -0.9, 14, gold.thick, 1);
    n = stack(pile, n, 2.05, 0, -0.55, 9, gold.thick, 2);
    n = stack(pile, n, 1.45, 0, -0.15, 5, gold.thick, 3);
    setCoin(pile, n, 0.75, 0.04, 1.35, 1); setCoin(pile, n + 1, 1.15, 0.12, 1.5, 2, 0.12, 0.1); setCoin(pile, n + 2, 1.5, 0.04, 1.2, 0.4);
    pile.count = n + 3;
    const silver = coins(coinParts(SILVER, 0.3, 0.07), 12);
    silver.count = stack(silver, 0, 2.45, 0, 0.35, 7, 0.07, 4);
    const bar = ingot(1.35, 0.42, 0.68, GOLD);
    bar.position.set(1.85, 0, 1.15);
    bar.rotation.y = -0.5;
    const string = beads();
    string.position.set(-1.6, 0, 1.25);
    string.scale.setScalar(0.85);
    root.add(top, book, pile, silver, bar, string);
    scene.add(root);
    stage.resize();
    return () => stage.dispose();
  }, []);

  return failed ? null : <div ref={holder} className={`still ${className}`} role="img" aria-label="A table with an account book, coins, a gold bar and prayer beads" />;
}
