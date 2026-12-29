// The four stations a pledge passes, and the purse that travels between them.
import { BRASS, GOLD, coinParts, coins, matte, metal, paperTexture, shadowFloor, slab, stack, turned, stone } from './props';

export const STATION_X = [-6, -2, 2, 6];

export function buildJourney(THREE, scene) {
  scene.add(shadowFloor(50, 0.22));
  const table = slab(16.4, 0.34, 4.2, stone('#e9ebf0', '#8f98ad'), 0.14);
  table.position.y = 0.17;
  const rail = slab(12, 0.04, 0.14, metal(BRASS), 0.02);
  rail.position.set(0, 0.36, 0.75);
  scene.add(table, rail);
  const coin = coinParts(GOLD, 0.24, 0.06);
  const felt = () => matte('#41528a', { roughness: 0.95 });

  const stations = STATION_X.map((x, i) => {
    const g = new THREE.Group();
    g.position.set(x, 0.34, 0);
    const mat = slab(2.5, 0.07, 2.6, felt(), 0.03);
    mat.position.y = 0.035;
    g.add(mat);
    const add = (mesh, px, py, pz, ry = 0) => { mesh.position.set(px, py, pz); mesh.rotation.y = ry; mesh.castShadow = mesh.receiveShadow = true; g.add(mesh); return mesh; };
    if (i === 0) {
      // The pledge slip and a pen.
      const paper = new THREE.MeshStandardMaterial({ map: paperTexture(9, 2), roughness: 0.92 });
      add(new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.03, 1.5), [matte('#e6e9f0'), matte('#e6e9f0'), paper, matte('#e6e9f0'), matte('#e6e9f0'), matte('#e6e9f0')]), -0.2, 0.1, -0.25, 0.22);
      const pen = add(new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 1.15, 20), matte('#0b1c42', { roughness: 0.25 })), 0.72, 0.13, -0.2);
      pen.rotation.set(Math.PI / 2, 0, -0.35);
      const nib = add(new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.18, 20), metal(BRASS)), 0.5, 0.13, 0.43);
      nib.rotation.set(Math.PI / 2, 0, -0.35);
    }
    if (i === 1) {
      // The strongbox where money is counted in.
      const steel = metal('#4a5268', { roughness: 0.45 });
      add(slab(1.5, 1.05, 1.05, steel, 0.09), -0.15, 0.6, -0.55);
      add(slab(1.3, 0.85, 0.05, metal('#3a4256', { roughness: 0.4 }), 0.02), -0.15, 0.6, -0.01);
      const dial = add(new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.21, 0.1, 40), metal(BRASS)), -0.4, 0.66, 0.06);
      dial.rotation.x = Math.PI / 2;
      add(slab(0.09, 0.34, 0.09, metal(BRASS), 0.03), 0.18, 0.6, 0.07);
      const pile = coins(coin, 8);
      pile.count = stack(pile, 0, 0.9, 0.07, 0.05, 6, coin.thick, 5);
      g.add(pile);
    }
    if (i === 2) {
      // Set aside: three envelopes standing in a sorting rack.
      add(slab(1.9, 0.2, 1, stone('#14306b', '#7d93cf'), 0.05), 0, 0.17, -0.45);
      ['#cfd6e6', '#2c55a8', '#b8892b'].forEach((colour, n) => {
        const env = add(slab(1.15, 0.85, 0.07, matte(colour), 0.03), -0.25 + n * 0.25, 0.66 - n * 0.06, -0.75 + n * 0.3, 0.05 * (n - 1));
        env.rotation.x = -0.14;
      });
    }
    if (i === 3) {
      // Parcels of food and supplies, tied with twine.
      const card = () => matte('#b9bfce');
      const twine = matte('#8c6a1f');
      [[-0.55, 0.45, -0.5, 0.85, 0.75, 0.1], [0.45, 0.36, -0.6, 0.75, 0.58, -0.18], [-0.45, 1.05, -0.52, 0.6, 0.46, 0.35]].forEach(([px, py, pz, w, h, ry]) => {
        const box = add(slab(w, h, w * 0.85, card(), 0.04), px, py, pz, ry);
        for (const [bw, bd] of [[0.06, w * 0.86], [w + 0.01, 0.06]]) box.add(slab(bw, h + 0.012, bd, twine, 0.01));
      });
      const sack = turned([[0, 0], [0.34, 0.02], [0.42, 0.25], [0.36, 0.52], [0.12, 0.68], [0.2, 0.8], [0, 0.78]], matte('#d6dbe6', { roughness: 1 }), 24);
      add(sack, 0.75, 0.07, 0.15);
    }
    scene.add(g);
    return { group: g, mat };
  });

  // A cloth purse of coins, drawn shut with a cord.
  const purse = new THREE.Group();
  const cloth = matte('#14306b', { roughness: 0.9 });
  const bag = turned([[0, 0], [0.3, 0.02], [0.46, 0.18], [0.45, 0.4], [0.3, 0.6], [0.15, 0.7], [0.2, 0.82], [0.29, 0.92], [0.17, 0.9], [0, 0.86]], cloth, 40);
  const cord = new THREE.Mesh(new THREE.TorusGeometry(0.165, 0.035, 10, 40), matte(GOLD, { roughness: 0.6 }));
  cord.rotation.x = Math.PI / 2;
  cord.position.y = 0.71;
  cord.castShadow = true;
  purse.add(bag, cord);
  scene.add(purse);

  const ready = new THREE.Color('#2c55a8'), waiting = new THREE.Color('#41528a');
  return {
    purse,
    /** progress is 0 to 1 along the line; hop lifts the purse between stations. */
    move(progress, hop = true) {
      const x = STATION_X[0] + (STATION_X[3] - STATION_X[0]) * progress;
      const arc = hop ? Math.abs(Math.sin(progress * Math.PI * 3)) * 1.5 : 0;
      purse.position.set(x, 0.41 + arc, 0.75);
      purse.rotation.z = hop ? Math.sin(progress * Math.PI * 6) * 0.14 : 0;
      stations.forEach((s, i) => s.mat.material.color.copy(progress >= i / 3 - 0.02 ? ready : waiting));
      return x;
    },
  };
}
