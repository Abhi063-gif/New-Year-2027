import { AdditiveBlending, BufferAttribute, BufferGeometry, Color, Points, ShaderMaterial } from 'three';
import { pickFire } from './palette.js';

const vertex = /* glsl */ `
  attribute vec3 aVel; attribute vec3 aEdge; attribute vec4 aTime; // birth, life, tail delay, size
  attribute vec2 aPhys; // drag, gravity
  uniform float uTime, uScale;
  varying vec3 vColor; varying float vAlpha;
  void main() {
    float t = uTime - aTime.x, age = t - aTime.z;
    if (age < 0.0 || t > aTime.y) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); gl_PointSize = 0.0; return; }
    float k = aPhys.x, travel = (1.0 - exp(-k * age)) / k;
    vec3 p = position + aVel * travel;
    p.y -= aPhys.y * (age - travel) / k;
    float life = t / aTime.y, tail = 1.0 - aTime.z * 2.1;
    float glimmer = life > 0.55 ? 0.62 + 0.38 * sin(uTime * 38.0 + position.x * 7.0 + aVel.x * 91.0 + aVel.y * 57.0) : 1.0;
    vAlpha = pow(1.0 - life, 1.35) * tail * tail * glimmer;
    vColor = mix(color, aEdge, smoothstep(0.02, 0.42, life + aTime.z * 0.8));
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_PointSize = max(1.0, aTime.w * uScale * mix(0.5, 1.0, tail) / -mv.z);
    gl_Position = projectionMatrix * mv;
  }`;
const fragment = /* glsl */ `
  varying vec3 vColor; varying float vAlpha;
  void main() {
    float d = length(gl_PointCoord - 0.5) * 2.0;
    float glow = exp(-d * d * 5.5) - 0.004;
    if (glow <= 0.0) discard;
    vec3 c = mix(vColor, vec3(1.0, 0.97, 0.9), smoothstep(0.45, 0.0, d) * 0.55);
    gl_FragColor = vec4(c * glow * vAlpha * 1.5, glow * vAlpha);
    #include <colorspace_fragment>
  }`;

// Every spark's flight is solved in the vertex shader, so launching is the only CPU work.
export class Fireworks {
  constructor({ stars, trail, bursts, capacity }) {
    this.stars = stars; this.trail = trail;
    this.block = stars * trail; this.climb = 26;
    this.count = capacity ?? (this.block + this.climb) * bursts;
    this.cursor = 0; this.time = 0;
    const g = new BufferGeometry();
    const attr = (n) => new BufferAttribute(new Float32Array(this.count * n), n);
    this.a = { position: attr(3), color: attr(3), aVel: attr(3), aEdge: attr(3), aTime: attr(4), aPhys: attr(2) };
    for (const [name, value] of Object.entries(this.a)) g.setAttribute(name, value);
    this.material = new ShaderMaterial({ vertexShader: vertex, fragmentShader: fragment, vertexColors: true, transparent: true, depthWrite: false, blending: AdditiveBlending, uniforms: { uTime: { value: 0 }, uScale: { value: 1 } } });
    this.points = new Points(g, this.material);
    this.points.frustumCulled = false;
  }

  put(i, p, v, core, edge, birth, life, lag, size, drag, gravity) {
    const a = this.a;
    a.position.setXYZ(i, p.x, p.y, p.z); a.aVel.setXYZ(i, v[0], v[1], v[2]);
    a.color.setXYZ(i, core.r, core.g, core.b); a.aEdge.setXYZ(i, edge.r, edge.g, edge.b);
    a.aTime.setXYZW(i, birth, life, lag, size); a.aPhys.setXY(i, drag, gravity);
  }

  // Launch a shell that climbs to {x,y,z} and opens there.
  launch({ x, y, z = 0, power = 1, fire = pickFire(), kind, climb = true, delay = 0 }) {
    kind ??= ['peony', 'peony', 'willow', 'crossette'][(Math.random() * 4) | 0];
    const core = new Color(fire.core), edge = new Color(fire.edge);
    const rise = climb ? 0.85 : 0, start = this.time + delay, open = start + rise;
    let i = this.cursor;
    const next = () => { const n = i; i = (i + 1) % this.count; return n; };

    if (climb) {
      const drop = 4.2 * power, p = { x: x + (Math.random() - 0.5) * 0.8, y: y - drop, z };
      const k = 1.5, reach = (1 - Math.exp(-k * rise)) / k;
      const v = [(x - p.x) / reach, drop / reach, 0];
      for (let n = 0; n < this.climb; n++) this.put(next(), p, v, core, edge, start, rise + 0.1, n * 0.012, 0.07, k, 0);
    }

    const willow = kind === 'willow';
    const drag = willow ? 1.35 : 2.1, gravity = willow ? 1.7 : 1.05, life = (willow ? 3.1 : 2.2) * (0.92 + Math.random() * 0.2);
    const speed = (willow ? 3.9 : 6.1) * power, at = { x, y, z };
    for (let s = 0; s < this.stars; s++) {
      // Fibonacci sphere with a little jitter: round like a real shell, never a perfect dome.
      const f = (s + 0.5) / this.stars, phi = Math.acos(1 - 2 * f), th = Math.PI * (1 + Math.sqrt(5)) * s + Math.random() * 0.25;
      const inner = kind === 'crossette' && s % 3 === 0;
      const m = speed * (inner ? 0.48 : 0.9 + Math.random() * 0.17);
      const v = [Math.sin(phi) * Math.cos(th) * m, Math.cos(phi) * m, Math.sin(phi) * Math.sin(th) * m];
      const l = life * (0.72 + Math.random() * 0.28), size = (0.062 + Math.random() * 0.03) * Math.sqrt(power);
      for (let n = 0; n < this.trail; n++) this.put(next(), at, v, inner ? edge : core, edge, open, l, n * (willow ? 0.036 : 0.024), n ? size : size * 1.7, drag, gravity);
    }
    this.cursor = i;
    for (const k in this.a) this.a[k].needsUpdate = true;
  }

  // One loose spark: rocket tails, glitter under the pointer.
  spark(p, v, core, edge, birth, life, size, gravity = 1.1) { this.put(this.cursor, p, v, core, edge, birth, life, 0, size, 1.6, gravity); this.cursor = (this.cursor + 1) % this.count; this.dirty = true; }
  commit() { if (!this.dirty) return; this.dirty = false; for (const k in this.a) this.a[k].needsUpdate = true; }

  // The cracker sound made visible: tiny white pops scattered through the falling stars.
  crackle({ x, y, z }, power, fire) {
    const white = new Color('#ffffff'), edge = new Color(fire.core);
    for (let i = 0; i < 46; i++) {
      const f = 1 - 2 * Math.random(), th = Math.random() * 6.283, r = (1.1 + Math.random() * 1.5) * power, s = Math.sqrt(1 - f * f), at = { x: x + s * Math.cos(th) * r, y: y + f * r - 0.5 * power, z: z + s * Math.sin(th) * r }, when = this.time + 0.55 + Math.random() * 1.1;
      for (let k = 0; k < 3; k++) this.spark(at, [(Math.random() - 0.5) * 1.6, (Math.random() - 0.5) * 1.6, 0], white, edge, when, 0.22 + Math.random() * 0.2, 0.05 + Math.random() * 0.05);
    }
    this.commit();
  }

  update(time) { this.time = time; this.material.uniforms.uTime.value = time; }
}
