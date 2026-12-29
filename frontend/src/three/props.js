// Shared objects for the three.js views: coins, bars, stone, paper. Real proportions, drawn in code.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

export const GOLD = '#e2b35a';
export const SILVER = '#d5d9dc';
export const BRASS = '#b98f45';

function drawn(width, height, draw, colour = false) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext('2d'), width, height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.anisotropy = 8;
  if (colour) texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

// Repeatable "random" numbers, so every visit draws the same grain and the same tilt of each coin.
export const noise = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

/** A struck face: raised rim, a ring of beads and an eight-pointed star. Used as a height map. */
const faceMap = () => drawn(256, 256, (c) => {
  c.fillStyle = '#777'; c.fillRect(0, 0, 256, 256);
  c.strokeStyle = '#fff'; c.lineWidth = 13; c.beginPath(); c.arc(128, 128, 119, 0, 7); c.stroke();
  c.lineWidth = 3; c.beginPath(); c.arc(128, 128, 82, 0, 7); c.stroke();
  c.fillStyle = '#eee';
  for (let i = 0; i < 40; i += 1) { const a = (i / 40) * Math.PI * 2; c.beginPath(); c.arc(128 + Math.cos(a) * 98, 128 + Math.sin(a) * 98, 4, 0, 7); c.fill(); }
  c.fillStyle = '#d8d8d8';
  for (const turn of [0, Math.PI / 4]) { c.save(); c.translate(128, 128); c.rotate(turn); c.fillRect(-42, -42, 84, 84); c.restore(); }
  c.fillStyle = '#888'; c.beginPath(); c.arc(128, 128, 24, 0, 7); c.fill();
});

const reedMap = () => {
  const texture = drawn(1024, 16, (c) => {
    for (let x = 0; x < 1024; x += 8) { c.fillStyle = '#fff'; c.fillRect(x, 0, 4, 16); c.fillStyle = '#333'; c.fillRect(x + 4, 0, 4, 16); }
  });
  texture.wrapS = THREE.RepeatWrapping;
  return texture;
};

export const metal = (color, extra) => new THREE.MeshStandardMaterial({ color, metalness: 1, roughness: 0.3, ...extra });
export const matte = (color, extra) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, ...extra });

export const shadows = (object) => { object.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); return object; };

/** Geometry and materials for a coin; pass both to a Mesh or an InstancedMesh. */
export function coinParts(color = GOLD, radius = 0.34, thick = 0.075) {
  const geometry = new THREE.CylinderGeometry(radius, radius, thick, 48);
  const face = faceMap();
  const side = metal(color, { bumpMap: reedMap(), bumpScale: 1.4, roughness: 0.38 });
  const top = metal(color, { bumpMap: face, bumpScale: 3, roughness: 0.27 });
  return { geometry, materials: [side, top, top], radius, thick };
}

export function coins(parts, count) {
  const mesh = new THREE.InstancedMesh(parts.geometry, parts.materials, count);
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  return mesh;
}

const dummy = new THREE.Object3D();
export function setCoin(mesh, index, x, y, z, turn = 0, tiltX = 0, tiltZ = 0, scale = 1) {
  dummy.position.set(x, y, z);
  dummy.rotation.set(tiltX, turn, tiltZ);
  dummy.scale.setScalar(scale);
  dummy.updateMatrix();
  mesh.setMatrixAt(index, dummy.matrix);
}

/** A stack that leans and turns a little, as a real one does. Returns the next free index. */
export function stack(mesh, from, x, y, z, count, thick, seed = 0) {
  for (let level = 0; level < count; level += 1) {
    const k = seed * 37 + level;
    setCoin(mesh, from + level, x + (noise(k) - 0.5) * 0.035, y + level * thick + thick / 2, z + (noise(k + 9) - 0.5) * 0.035, noise(k + 3) * 6.3);
  }
  return from + count;
}

/** A cast bar with sloped sides, optionally stamped with its weight on top. */
export function ingot(width, height, depth, color, stamp) {
  const shape = new THREE.Shape();
  const inset = height * 0.34;
  shape.moveTo(-width / 2, 0);
  shape.lineTo(width / 2, 0);
  shape.lineTo(width / 2 - inset, height);
  shape.lineTo(-width / 2 + inset, height);
  shape.closePath();
  const bevel = height * 0.09;
  const geometry = new THREE.ExtrudeGeometry(shape, { depth: depth - bevel * 2, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 4 });
  geometry.translate(0, 0, -(depth - bevel * 2) / 2);
  const group = new THREE.Group();
  group.add(new THREE.Mesh(geometry, metal(color, { roughness: 0.24 })));
  if (stamp) {
    const marks = drawn(512, 256, (c) => {
      c.fillStyle = '#888'; c.fillRect(0, 0, 512, 256);
      c.strokeStyle = '#333'; c.lineWidth = 8; c.strokeRect(36, 36, 440, 184);
      c.fillStyle = '#222'; c.font = '700 84px Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText(stamp, 256, 132);
    });
    const plate = new THREE.Mesh(new THREE.PlaneGeometry((width - inset * 2) * 0.86, depth * 0.72), metal(color, { bumpMap: marks, bumpScale: 4, roughness: 0.34, map: marks, emissive: color, emissiveIntensity: 0.06 }));
    plate.rotation.x = -Math.PI / 2;
    plate.position.y = height + 0.002;
    group.add(plate);
  }
  return shadows(group);
}

// Polished stone: soft clouding and branching veins, so white marble and lapis read as cut slabs.
const stoneTexture = (base, vein) => drawn(1024, 1024, (c) => {
  c.fillStyle = base; c.fillRect(0, 0, 1024, 1024);
  c.fillStyle = vein;
  for (let i = 0; i < 1500; i += 1) {
    c.globalAlpha = 0.012 + noise(i + 5) * 0.028;
    c.beginPath(); c.arc(noise(i) * 1024, noise(i + 1) * 1024, 6 + noise(i + 2) * 38, 0, 7); c.fill();
  }
  c.strokeStyle = vein; c.lineCap = 'round';
  for (let i = 0; i < 16; i += 1) {
    let x = noise(i + 20) * 1024, y = noise(i + 40) * 1024;
    let turn = noise(i + 60) * 6.3;
    c.globalAlpha = 0.14 + noise(i + 80) * 0.34;
    c.lineWidth = 0.7 + noise(i + 90) * 2.6;
    c.beginPath(); c.moveTo(x, y);
    for (let step = 0; step < 24; step += 1) {
      turn += (noise(i * 31 + step) - 0.5) * 0.9;
      x += Math.cos(turn) * 24; y += Math.sin(turn) * 24;
      c.lineTo(x, y);
    }
    c.stroke();
  }
}, true);

export const stone = (base, vein) => new THREE.MeshStandardMaterial({ map: stoneTexture(base, vein), roughness: 0.22, metalness: 0.05 });

export function slab(width, height, depth, material, radius = 0.06) {
  const mesh = new THREE.Mesh(new RoundedBoxGeometry(width, height, depth, 3, Math.min(radius, height / 2.01, width / 2.01, depth / 2.01)), material);
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}

/** A written sheet: lines of "ink" on cream paper. */
export const paperTexture = (lines = 11, seed = 1) => drawn(256, 340, (c) => {
  c.fillStyle = '#f7f8fb'; c.fillRect(0, 0, 256, 340);
  c.fillStyle = '#24386e'; c.fillRect(28, 30, 110, 12);
  c.globalAlpha = 0.45;
  for (let i = 0; i < lines; i += 1) c.fillRect(28, 72 + i * 23, 120 + noise(seed + i) * 80, 4);
}, true);

/** An invisible floor that only shows the shadows falling on it. */
export function shadowFloor(size = 30, opacity = 0.26) {
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.ShadowMaterial({ opacity }));
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  return floor;
}

/** Turned shapes (dishes, columns, jars) from a list of [radius, height] points. */
export const turned = (points, material, segments = 48) => {
  const mesh = new THREE.Mesh(new THREE.LatheGeometry(points.map(([r, y]) => new THREE.Vector2(r, y)), segments), material);
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
};

/** A string of prayer beads lying loosely on the table. */
export function beads(color = '#1b3a80') {
  const group = new THREE.Group();
  const geometry = new THREE.SphereGeometry(0.11, 20, 14);
  const material = new THREE.MeshStandardMaterial({ color, roughness: 0.22 });
  for (let i = 0; i < 33; i += 1) {
    const a = (i / 33) * Math.PI * 2;
    const r = 1 + Math.sin(a * 3) * 0.13 + Math.sin(a * 2 + 1) * 0.08;
    const bead = new THREE.Mesh(geometry, material);
    bead.position.set(Math.cos(a) * r, 0.11, Math.sin(a) * r * 0.66);
    group.add(bead);
  }
  const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.1, 0.5, 16), material);
  tail.rotation.z = Math.PI / 2;
  tail.position.set(1.3, 0.1, 0);
  group.add(tail);
  return shadows(group);
}
