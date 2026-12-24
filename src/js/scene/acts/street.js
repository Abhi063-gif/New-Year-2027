import { CylinderGeometry, Fog, Group, HemisphereLight, IcosahedronGeometry, Mesh, PlaneGeometry, PointLight, RingGeometry, CircleGeometry, SphereGeometry, MeshBasicMaterial, Vector3, Color } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import gsap from 'gsap';
import { box, brass, canvasTexture, extrude, glow, keyLight, lacquer, matte, mesh, poly } from '../build.js';
import { advance, numeralGeometry } from '../numerals.js';
import { Rockets } from '../rockets.js';
import { tier } from '../../quality.js';
import { Act } from '../world.js';

const SKY = { midnight: { haze: '#251030', moon: '#a9b4ff', top: '#7a6cb0' }, rose: { haze: '#5a1434', moon: '#ffb3c8', top: '#b0647f' }, ocean: { haze: '#0c2a42', moon: '#9fd4ff', top: '#5f93b8' } };
const DOOR = { burgundy: '#b30e4c', gold: '#d9942b', green: '#1f6b55', blue: '#1d5fd6' };
const rnd = (seed) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const merged = (list) => mergeGeometries(list.map((g) => { const c = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(c.attributes)) if (!['position', 'normal', 'uv'].includes(k)) c.deleteAttribute(k); return c; }));
const slab = (w, h, d, x, y, z, bevel = 0.012) => { const g = extrude(poly(box(0, 0, w, h)), d, bevel, 1); g.translate(x, y, z); return g; };

/** One home on the crescent. Walls, roof and trim are merged so each house costs only a handful of draws. */
function house({ w = 2.1, h = 1.25, d = 1.9, peak = 0.2, rise = 0.95, wall, roof, verandah, door = '#2b1a20', chimney }, trim, gold) {
  const g = new Group(), x0 = -w / 2, x1 = w / 2, px = peak * w, z = d / 2;
  g.add(mesh(extrude(poly([[x0, 0], [x1, 0], [x1, h], [px, h + rise], [x0, h]]), d, 0.01, 1), wall));
  const slope = (ax, ay, bx, by) => { const l = Math.hypot(bx - ax, by - ay) + 0.24, a = Math.atan2(by - ay, bx - ax), s = extrude(poly(box(0, 0, l, 0.075)), d + 0.34, 0.012, 1); s.rotateZ(a); s.translate((ax + bx) / 2 - Math.cos(a) * 0.1 * Math.sign(bx - ax) * (ax < bx && ay < by ? 1 : -1) , (ay + by) / 2 + 0.035 - Math.abs(Math.sin(a)) * 0.09, 0); return s; };
  const roofs = [slope(x0, h, px, h + rise), slope(px, h + rise, x1, h)]; if (chimney) roofs.push(slab(0.2, 0.7, 0.24, x0 + w * 0.24, h + rise * 0.75, -0.2));
  const trims = [], panes = [];
  const pane = (x, y, pw, ph) => { const p = new PlaneGeometry(pw, ph); p.translate(x, y, z + 0.022); panes.push(p); trims.push(slab(pw + 0.09, 0.045, 0.05, x, y + ph / 2 + 0.02, z + 0.02), slab(pw + 0.13, 0.05, 0.09, x, y - ph / 2 - 0.02, z + 0.03), slab(0.028, ph, 0.03, x, y, z + 0.03), slab(0.045, ph, 0.05, x - pw / 2 - 0.02, y, z + 0.02), slab(0.045, ph, 0.05, x + pw / 2 + 0.02, y, z + 0.02)); };
  const dx = x0 + w * 0.26; pane(x1 - w * 0.26, 0.66, 0.56, 0.54); if (w > 2.2) pane(0.12, 0.66, 0.42, 0.54); pane(px * 0.6, h + rise * 0.3, 0.3, 0.32);
  const leaf = new Group(); leaf.position.set(dx - 0.2, 0.44, z + 0.03); leaf.add(mesh(slab(0.4, 0.86, 0.05, 0.2, 0, 0), lacquer(door)), mesh(new SphereGeometry(0.025, 10, 8), gold, [0.34, 0, 0.05])); g.add(leaf);
  trims.push(slab(0.06, 0.95, 0.07, dx - 0.25, 0.47, z + 0.02), slab(0.06, 0.95, 0.07, dx + 0.25, 0.47, z + 0.02), slab(0.56, 0.06, 0.07, dx, 0.95, z + 0.02), slab(0.74, 0.07, 0.4, dx, 0.03, z + 0.2));
  if (verandah) { roofs.push((() => { const s = extrude(poly(box(0, 0, w + 0.24, 0.05)), 0.8, 0.01, 1); s.rotateX(0.2); s.translate(0, 1.13, z + 0.36); return s; })()); for (const x of [x0 + 0.03, dx + 0.42, x1 - 0.03]) trims.push(slab(0.055, 1.02, 0.055, x, 0.52, z + 0.68)); trims.push(slab(w + 0.1, 0.06, 0.72, 0, 0.03, z + 0.36)); }
  g.add(mesh(merged(roofs), roof), mesh(merged(trims), trim));
  const light = glow('#ffb65c', 0.03); g.add(mesh(merged(panes), light, [0, 0, 0], false));
  return { group: g, light, leaf };
}

/** The whole site happens on this street: homes light up, the year stands behind the rooftops and rockets go up from the lawns. */
export class StreetAct extends Act {
  constructor(world, { place }) {
    super(world, { fov: 30, distance: 15 }); this.fireworks = true; this.placeAt = place; this.scene.environmentIntensity = 0.1; this.scene.fog = new Fog(SKY.midnight.haze, 15, 36);
    const r = rnd(27), trim = matte('#efe6e2', 0.7), gold = brass(), W = ['#cfc3bb', '#6e362f', '#4a4552', '#a98d78', '#e6dcd4', '#5f3a34'].map((c) => matte(c, 0.92)), R = ['#2a2730', '#3b2020', '#22252c'].map((c) => matte(c, 0.85));
    this.stage = new Group(); this.scene.add(this.stage); this.homes = [];
    const plan = [[-4, 2.5, 3, true], [-3, 2.0, 1, false], [-2, 2.3, 0, true], [-1, 1.95, 2, false], [0, 2.5, 4, true], [1, 2.0, 5, false], [2, 2.4, 0, true], [3, 1.95, 2, false], [4, 2.4, 3, true]];
    const RAD = 13; // all homes face the same green
    for (const [i, w, c, verandah] of plan) {
      const a = i * 0.235, home = house({ w, wall: W[c], roof: R[Math.abs(i) % 3], verandah, chimney: i % 2 !== 0, peak: i === 0 ? 0.16 : (r() - 0.5) * 0.5, rise: i === 0 ? 1.15 : 0.75 + r() * 0.4, h: i === 0 ? 1.35 : 1.15 + r() * 0.2, door: i === 0 ? '#b30e4c' : ['#1f3b3a', '#2b1a20', '#3d2c1a'][Math.abs(i) % 3] }, trim, gold);
      home.group.position.set(Math.sin(a) * RAD, 0, RAD - Math.cos(a) * RAD - 2.2 + Math.abs(i) * 0.05); home.group.rotation.y = -a; this.stage.add(home.group); this.homes[i + 4] = home;
    }
    const our = this.homes[4]; our.leaf.rotation.y = -1.25; // ours is open
    const hall = mesh(new PlaneGeometry(0.42, 0.88), glow('#ffc978', 1.7), [our.leaf.position.x + 0.2, 0.46, 0.965], false); our.group.add(hall);
    this.porch = new PointLight('#ffb65e', 0, 6, 1.5); this.porch.position.set(our.leaf.position.x + 0.2, 0.85, 1.75); our.group.add(this.porch);

    // Trees, hedges, lawns, road and lamps. The trees beside the middle house stay low so the year can be read above it.
    const leaves = [], bark = [], hedge = [];
    const tree = (x, z, s) => { const t = new CylinderGeometry(0.05 * s, 0.09 * s, 1.5 * s, 7); t.translate(x, 0.75 * s, z); bark.push(t); for (let k = 0; k < 5; k++) { const b = new IcosahedronGeometry((0.42 + r() * 0.28) * s, 1); b.scale(1, 0.8, 1); b.translate(x + (r() - 0.5) * 0.95 * s, (1.45 + r() * 0.75) * s, z + (r() - 0.5) * 0.8 * s); leaves.push(b); } };
    for (let i = -4; i < 5; i++) { const a = (i + 0.5) * 0.235; tree(Math.sin(a) * (RAD + 0.7), RAD - Math.cos(a) * (RAD + 0.7) - 2.4, i === 0 || i === -1 ? 0.62 : 1.0 + r() * 0.65); if (i % 2 === 0 && i) tree(Math.sin(a) * (RAD - 2.3), RAD - Math.cos(a) * (RAD - 2.3) - 2.2, 0.62 + r() * 0.15); }
    for (let i = -4; i <= 4; i++) for (const s of [-1, 1]) for (let k = 0; k < 4; k++) { const a = i * 0.235 + s * (0.045 + k * 0.022), b = new IcosahedronGeometry(0.15 + r() * 0.05, 1); b.translate(Math.sin(a) * (RAD - 1.95), 0.13, RAD - Math.cos(a) * (RAD - 1.95) - 2.2); hedge.push(b); }
    this.stage.add(mesh(merged(leaves), matte('#22382a', 1)), mesh(merged(bark), matte('#3a2a25', 1)), mesh(merged(hedge), matte('#2d4a33', 1)));
    const flat = (g, m, y) => { g.rotateX(-Math.PI / 2); const o = mesh(g, m, [0, y, RAD - 2.2]); o.castShadow = false; this.stage.add(o); };
    flat(new CircleGeometry(60, 60), matte('#16241a', 1), -0.012); flat(new RingGeometry(RAD - 3.05, RAD - 2.75, 120), matte('#8d827f', 1), 0.004); flat(new RingGeometry(RAD - 5.0, RAD - 3.05, 120), matte('#2c282d', 0.85), 0.0); flat(new RingGeometry(RAD - 5.3, RAD - 5.0, 120), matte('#8d827f', 1), 0.004);
    const path = mesh(new PlaneGeometry(0.46, 2.0), matte('#9b8f8a', 1), [our.leaf.position.x + 0.2, 0.006, 2.0]); path.rotation.x = -Math.PI / 2; path.castShadow = false; our.group.add(path);
    const poles = [], bulbs = []; this.lamps = [];
    for (const i of [-2.5, -0.62, 1.5]) { const a = i * 0.235, x = Math.sin(a) * (RAD - 2.9), z = RAD - Math.cos(a) * (RAD - 2.9) - 2.2, p = new CylinderGeometry(0.025, 0.04, 2.1, 8); p.translate(x, 1.05, z); const cap = new CylinderGeometry(0.03, 0.13, 0.09, 12); cap.translate(x, 2.24, z); poles.push(p, cap); const b = new SphereGeometry(0.08, 14, 10); b.translate(x, 2.14, z); bulbs.push(b); const l = new PointLight('#ffc67d', 5, 6, 1.5); l.position.set(x, 2.0, z + 0.1); this.stage.add(l); this.lamps.push(l); }
    this.stage.add(mesh(merged(poles), matte('#17121a', 0.6)), mesh(merged(bulbs), glow('#ffd799', 3), [0, 0, 0], false));

    const moon = keyLight('#a9b4ff', 1.15, [-6, 9, 9], 11); this.moonLight = moon; this.sky = new HemisphereLight('#7a6cb0', '#2a1016', 0.75); this.scene.add(moon, moon.target, this.sky);
    this.flash = new PointLight('#ffdf9c', 0, 40, 1); this.flash.position.set(0, 9, 4); this.scene.add(this.flash); this.energy = 0; this.lit = false; this.ourDoor = our;

    // The year in gold, standing behind the rooftops.
    this.year = new Group(); let x = 0; for (const ch of '2027') { const m = new Mesh(numeralGeometry(ch, tier.stars > 80 ? 12 : 8), world.gold); m.position.x = x + advance(ch) / 2; x += advance(ch) - 0.012; this.year.add(m); } this.year.children.forEach((m) => { m.position.x -= x / 2; }); this.scene.add(this.year);

    // The sign on the lawn has had one last update.
    const sign = new Group(), post = matte('#efe6e2', 0.7), face = canvasTexture(420, 300, (c, w, h) => {
      c.fillStyle = '#b30e4c'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.textAlign = 'center'; c.font = '700 62px "Manrope Variable", sans-serif'; c.fillText('NEW YEAR', w / 2, 92); c.font = '500 118px "Playfair Display Variable", Georgia, serif'; c.fillText('2027', w / 2, 200);
      c.fillStyle = '#f3e2b4'; c.fillRect(0, 230, w, 70); c.fillStyle = '#210d18'; c.font = '800 36px "Manrope Variable", sans-serif'; c.fillText('JUST ARRIVED', w / 2, 279);
    });
    sign.add(mesh(slab(0.05, 0.95, 0.05, -0.36, 0.47, 0), post), mesh(slab(0.05, 0.95, 0.05, 0.36, 0.47, 0), post), mesh(slab(0.7, 0.5, 0.03, 0, 0.66, 0), post)); const panel = new Mesh(new PlaneGeometry(0.67, 0.478), new MeshBasicMaterial({ map: face, color: '#d8c8cc', fog: false })); panel.position.set(0, 0.66, 0.03); sign.add(panel);
    sign.position.set(0.95, 0, 2.35); sign.rotation.y = -0.16; our.group.add(sign);

    this.scene.add(world.sparks.points); this.rockets = new Rockets(world.fire, world.sparks, { count: tier.stars > 80 ? 8 : 5, sparks: tier.stars > 80 ? 6 : 3 }); this.scene.add(this.rockets.group);
    this.next = 6; this.where = 0; this.v = new Vector3();
  }
  look({ sky, door }) {
    const s = SKY[sky] ?? SKY.midnight; this.scene.fog.color.set(s.haze); this.moonLight.color.set(s.moon); this.sky.color.set(s.top);
    this.ourDoor.leaf.children[0].material.color.set(DOOR[door] ?? DOOR.burgundy);
  }
  layout(w, h) {
    const at = this.placeAt(w, h); this.at = at; this.stage.scale.setScalar(Math.max(0.5, Math.min(1.15, this.viewW / 13, this.viewH / 6.4))); this.baseY = (0.5 - at.ground) * this.viewH;
    const size = Math.min((this.viewW * at.wide * 1.25) / 2.29, at.tall * this.viewH * 1.25 / 0.708); this.year.scale.setScalar(size); this.year.position.set(0, 0, -4); this.yearSize = size;
  }
  // Where a fraction of the screen meets a given depth, whatever the camera is doing.
  hit(fx, fy, z) { const { camera } = this; camera.updateMatrixWorld(); const d = this.v.set(fx * 2 - 1, 1 - fy * 2, 0.5).unproject(camera).sub(camera.position), k = (z - camera.position.z) / d.z; return { x: camera.position.x + d.x * k, y: camera.position.y + d.y * k, z }; }
  rocket(fx, fy, { near = false, ...o } = {}) {
    const z = near ? 1.5 : -3 - Math.random() * 3, to = this.hit(fx, fy, z), start = this.hit(fx + (0.5 - fx) * 0.25 + (Math.random() - 0.5) * 0.12, near ? 1.12 : 0.98, near ? 5 : 3.2);
    return this.rockets.launch(start, to, { power: Math.min(1, 0.5 + this.viewW / 30) * (near ? 0.75 : 1), size: near ? 1.25 : 1, time: 1 + Math.random() * 0.3, ...o });
  }
  // The opening volley.
  salute(delay = 0) { const low = this.viewW < this.viewH ? 0.2 : 0; for (const [x, y, d, near] of [[0.13, 0.2, 0, true], [0.87, 0.24, 0.45, true], [0.24, 0.13, 1.1], [0.77, 0.12, 1.5], [0.08, 0.36, 2.3], [0.93, 0.38, 2.7]]) this.rocket(x, y + low, { near, delay: delay + d }); this.next = delay + 4.6; }
  glitter(fx, fy) { const p = this.hit(fx, fy, 2); for (let i = 0; i < 3; i++) this.world.sparks.spark({ x: p.x + (Math.random() - 0.5) * 0.15, y: p.y + (Math.random() - 0.5) * 0.15, z: 2 }, [(Math.random() - 0.5) * 1.1, Math.random() * 0.7, 0], HOT, WARM, this.world.time, 0.5 + Math.random() * 0.7, 0.035 + Math.random() * 0.045); this.world.sparks.commit(); }

  enter() { this.lit = false; this.homes.forEach((h) => { h.light.emissiveIntensity = 0.03; }); this.porch.intensity = 0; this.light(); gsap.killTweensOf([this.dolly, this.rise]); gsap.fromTo(this.dolly, { z: 3.5, y: 1 }, { z: 0, y: 0, duration: 2.8, ease: 'expo.out' }); gsap.fromTo(this.rise, { v: 1 }, { v: 0, duration: 2.6, delay: 0.9, ease: 'expo.out' }); this.salute(1.1); }
  rise = { v: 0 };
  light(now) {
    if (this.lit) return; this.lit = true;
    [4, 3, 5, 2, 6, 1, 7, 0, 8].forEach((n, k) => { const m = this.homes[n].light; now ? (m.emissiveIntensity = 1.5) : gsap.timeline({ delay: 0.3 + k * 0.16 }).to(m, { emissiveIntensity: 1.1, duration: 0.05 }).to(m, { emissiveIntensity: 0.2, duration: 0.08 }).to(m, { emissiveIntensity: 1.5, duration: 0.5 }); });
    now ? (this.porch.intensity = 8) : gsap.to(this.porch, { intensity: 8, duration: 1.2, delay: 0.4 });
  }
  // Reduced motion: one finished picture with fireworks caught mid-bloom.
  still() {
    this.lit = false; this.light(true); const { fire } = this.world; this.pose(0); this.world.time = 5; fire.update(5);
    for (const [x, y, power, kind] of [[0.13, 0.22, 0.8, 'peony'], [0.88, 0.2, 0.85, 'willow'], [0.76, 0.42, 0.5, 'peony']]) fire.launch({ ...this.hit(x, y, -4), power, kind, climb: false });
    fire.update(5.6); this.world.time = 5.6;
  }
  update(dt, t) {
    for (const f of this.rockets.update(dt, t).map((r) => ({ power: r.power, color: r.colors.core }))) { this.energy = Math.min(1, this.energy + 0.5 * f.power); this.flash.color.set(f.color); this.onBurst?.(f.power); }
    this.energy *= Math.exp(-dt * 2.4); this.flash.intensity = this.energy * 60;
    if ((this.next -= dt) < 0) { const away = Math.abs(this.where - 1) < 0.5, l = Math.random() < 0.5, low = this.viewW < this.viewH && !away ? 0.17 : 0; this.next = (away ? 1.7 : 1) + Math.random() * 1.2; this.rocket(l ? 0.05 + Math.random() * 0.2 : 0.75 + Math.random() * 0.2, low + 0.1 + Math.random() * 0.3, { near: Math.random() < 0.25 }); if (Math.random() < 0.35) this.rocket(l ? 0.78 + Math.random() * 0.18 : 0.04 + Math.random() * 0.18, low + 0.08 + Math.random() * 0.2, { delay: 0.25 }); }
  }
  get lift() { const k = Math.max(0, 1 - Math.abs(this.where - 1)); return Math.max(k * k * (3 - 2 * k), Math.max(0, this.where - 1) * 0.2); }
  // "where" follows the scroll: 0 is the opening, 1 looks up at the sky behind the card, 2 is back on the street.
  pose(t) {
    const { drift } = this.world, side = Math.max(0, this.where - 1), up = this.lift;
    this.stage.position.y = this.baseY;
    this.camera.position.set(Math.sin(t * 0.13) * 0.6 + drift.x * 1.4 + side * 2.2, this.baseY + 2.5 - drift.y * 0.5 + this.dolly.y + up * 1.5, this.distance + this.dolly.z - side * 1.2);
    this.camera.lookAt(side * 0.4, this.dolly.y * 0.3 + this.baseY * 0.12 + up * 9.5, 0);
    this.year.position.y = this.yearY - Math.min(1, this.rise.v + Math.max(0, side - 0.4) * 1.7) * this.yearSize * 1.3; this.year.rotation.set(-0.04, Math.sin(t * 0.32) * 0.1 + drift.x * 0.12, 0);
  }
  get yearY() { return this.baseY + (this.stage.scale.x * 1.45) + this.yearSize * 0.354 * 0.9; }
}
const HOT = new Color('#fff1c4'), WARM = new Color('#d6912f');
