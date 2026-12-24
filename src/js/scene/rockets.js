import { CylinderGeometry, ConeGeometry, Color, Group, Mesh, MeshStandardMaterial, Quaternion, Vector3 } from 'three';
import { canvasTexture } from './build.js';
import { pickFire } from './palette.js';

const UP = new Vector3(0, 1, 0), WRAPS = [['#b30e4c', '#f3e2b4'], ['#d9a441', '#7c0c37'], ['#fff6e6', '#b30e4c']];
function model([a, b]) {
  const g = new Group(), gold = new MeshStandardMaterial({ color: '#d9a24a', metalness: 0.9, roughness: 0.3, emissive: '#6b3d08', emissiveIntensity: 0.6 });
  const wrap = canvasTexture(128, 128, (x, w, h) => { x.fillStyle = a; x.fillRect(0, 0, w, h); x.strokeStyle = b; x.lineWidth = 17; for (let i = -2; i < 5; i++) { x.beginPath(); x.moveTo(i * 43, h + 8); x.lineTo(i * 43 + 86, -8); x.stroke(); } });
  const paper = new MeshStandardMaterial({ map: wrap, roughness: 0.5, emissive: '#ffffff', emissiveMap: wrap, emissiveIntensity: 0.35 });
  const part = (geo, m, y, x = 0) => { const o = new Mesh(geo, m); o.position.set(x, y, 0); g.add(o); };
  part(new CylinderGeometry(0.085, 0.085, 0.46, 20), paper, 0); part(new ConeGeometry(0.125, 0.22, 20), gold, 0.34); part(new CylinderGeometry(0.092, 0.092, 0.035, 20), gold, 0.2); part(new CylinderGeometry(0.092, 0.075, 0.05, 20), gold, -0.24);
  part(new CylinderGeometry(0.014, 0.014, 1.05, 6), new MeshStandardMaterial({ color: '#c79b6a', roughness: 0.9, emissive: '#3b2413' }), -0.42, 0.095);
  g.visible = false; return g;
}

/** Paper-wrapped rockets that climb on a tail of sparks and burst where they are aimed. */
export class Rockets {
  constructor(fire, glitter, { count = 6, sparks = 5 } = {}) {
    this.fire = fire; this.glitter = glitter; this.sparks = sparks; this.group = new Group(); this.pool = Array.from({ length: count }, (_, i) => { const m = model(WRAPS[i % 3]); this.group.add(m); return { m, busy: false }; });
    this.p = new Vector3(); this.q = new Vector3(); this.dir = new Vector3(); this.turn = new Quaternion(); this.hot = new Color('#fff1c4'); this.warm = new Color('#ff9a3d');
  }
  launch(from, to, { power = 1, size = 1, time = 1.15, delay = 0, colors = pickFire(), kind } = {}) {
    const r = this.pool.find((x) => !x.busy); if (!r) return false;
    Object.assign(r, { busy: true, t: -delay, time, from: new Vector3(from.x, from.y, from.z), to: new Vector3(to.x, to.y, to.z), power, colors, kind, sway: (Math.random() - 0.5) * 1.1, spin: Math.random() * 6, gone: false });
    r.m.scale.setScalar(size); return true;
  }
  // Fast off the ground, slowing towards the top, with a slight bow in the path.
  along(r, k, out) { const e = 1 - (1 - k) ** 1.9; out.lerpVectors(r.from, r.to, e); out.x += Math.sin(k * Math.PI) * r.sway; return out; }
  update(dt, time) {
    const burst = [];
    for (const r of this.pool) {
      if (!r.busy) continue; r.t += dt; if (r.t < 0) continue;
      if (!r.gone) { r.gone = true; r.m.visible = true; this.onLaunch?.(r.time); }
      const k = r.t / r.time;
      if (k >= 1) { r.busy = false; r.m.visible = false; this.fire.launch({ x: r.to.x, y: r.to.y, z: r.to.z, power: r.power, climb: false, fire: r.colors, kind: r.kind }); this.glitter.crackle(r.to, r.power, r.colors); burst.push(r); continue; }
      this.along(r, k, this.p); this.along(r, Math.min(1, k + 0.02), this.q); this.dir.subVectors(this.q, this.p); if (this.dir.lengthSq() > 1e-8) this.turn.setFromUnitVectors(UP, this.dir.normalize());
      r.m.position.copy(this.p); r.m.quaternion.copy(this.turn); r.m.rotateY(r.spin + r.t * 7);
      const s = r.m.scale.x;
      for (let i = 0; i < this.sparks; i++) { const v = 0.35 + Math.random() * 0.9; this.glitter.spark({ x: this.p.x - this.dir.x * (0.3 + Math.random() * 0.3) * s, y: this.p.y - this.dir.y * (0.3 + Math.random() * 0.3) * s, z: this.p.z }, [(-this.dir.x * v + (Math.random() - 0.5) * 0.7) * s * 2, (-this.dir.y * v + (Math.random() - 0.5) * 0.5) * s * 2, (Math.random() - 0.5) * 0.5], this.hot, this.warm, time, 0.35 + Math.random() * 0.75, (0.05 + Math.random() * 0.06) * s); }
    }
    this.glitter.commit(); return burst;
  }
}
