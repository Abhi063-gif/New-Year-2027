import { CanvasTexture, DirectionalLight, ExtrudeGeometry, Mesh, MeshPhysicalMaterial, MeshStandardMaterial, Path, RepeatWrapping, SRGBColorSpace, Shape } from 'three';
import { tier } from '../quality.js';

// Small helpers for the modelled objects: everything is built from code, so there are no model files to download.
export const poly = (points, holes = []) => {
  const s = new Shape(); points.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y))); s.closePath();
  for (const h of holes) { const p = new Path(); h.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y))); p.closePath(); s.holes.push(p); }
  return s;
};
export const box = (x, y, w, h) => [[x - w / 2, y - h / 2], [x + w / 2, y - h / 2], [x + w / 2, y + h / 2], [x - w / 2, y + h / 2]];
export const extrude = (shape, depth, bevel = 0.02, segments = 2) => {
  const g = new ExtrudeGeometry(shape, { depth, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: segments, curveSegments: 20 });
  g.translate(0, 0, -depth / 2); return g;
};
export const mesh = (geometry, material, [x, y, z] = [0, 0, 0], shadow = true) => {
  const m = new Mesh(geometry, material); m.position.set(x, y, z); m.castShadow = shadow; m.receiveShadow = shadow; return m;
};
export const matte = (color, roughness = 0.8, extra = {}) => new MeshStandardMaterial({ color, roughness, metalness: 0, ...extra });
export const lacquer = (color) => new MeshPhysicalMaterial({ color, roughness: 0.42, clearcoat: 0.7, clearcoatRoughness: 0.22 });
export const brass = () => new MeshStandardMaterial({ color: '#d9a24a', metalness: 1, roughness: 0.24 });
export const glow = (color, power = 1) => new MeshStandardMaterial({ color: '#000', emissive: color, emissiveIntensity: power, roughness: 1 });

export function keyLight(color, power, [x, y, z], reach = 6) {
  const l = new DirectionalLight(color, power); l.position.set(x, y, z); l.castShadow = true;
  l.shadow.mapSize.setScalar(tier.shadow); l.shadow.radius = 5; l.shadow.bias = -0.0004; l.shadow.normalBias = 0.02;
  Object.assign(l.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 0.5, far: 40 });
  return l;
}
export function canvasTexture(w, h, draw, { repeat, color = true } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new CanvasTexture(c); if (color) t.colorSpace = SRGBColorSpace; t.anisotropy = 4;
  if (repeat) { t.wrapS = t.wrapT = RepeatWrapping; t.repeat.set(...repeat); } return t;
}
// The tooth of good paper stock.
let grainTexture;
export const paperGrain = () => (grainTexture ??= canvasTexture(256, 256, (x, w, h) => {
  const d = x.createImageData(w, h); for (let i = 0; i < d.data.length; i += 4) { const v = 118 + Math.random() * 34; d.data.set([v, v, v, 255], i); }
  x.putImageData(d, 0, 0); x.globalAlpha = 0.25; x.strokeStyle = '#fff'; for (let i = 0; i < 260; i++) { const a = Math.random() * 6.3, X = Math.random() * w, Y = Math.random() * h; x.beginPath(); x.moveTo(X, Y); x.lineTo(X + Math.cos(a) * 9, Y + Math.sin(a) * 9); x.stroke(); }
}, { repeat: [3, 2.2], color: false }));
