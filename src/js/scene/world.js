import { PerspectiveCamera, PCFShadowMap, Scene, WebGLRenderer } from 'three';
import { reducedMotion, tier } from '../quality.js';
import { goldDust } from './dust.js';
import { Fireworks } from './fireworks.js';
import { goldMaterial, studioEnvironment } from './numerals.js';

/**
 * The WebGL canvas behind the page. It draws one "act", a scene with its own camera, and owns what the act uses:
 * fireworks, dust, gold and light.
 */
export class World {
  constructor(canvas) {
    this.canvas = canvas;
    this.renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
    this.dpr = tier.dpr; this.renderer.setPixelRatio(this.dpr);
    this.renderer.shadowMap.enabled = true; this.renderer.shadowMap.type = PCFShadowMap;
    this.env = studioEnvironment(this.renderer);
    this.gold = goldMaterial();
    this.fire = new Fireworks(tier); this.sparks = new Fireworks({ ...tier, capacity: 2600 });
    this.dust = goldDust(tier.dust, { x: 22, y: 12, z: 12 });
    this.acts = {}; this.act = null; this.time = 0; this.slow = 0;
    this.look = { x: 0, y: 0 }; this.drift = { x: 0, y: 0 };
    this.resize();
    new ResizeObserver(() => { this.resize(); if (!this.running) this.draw(); }).observe(canvas);
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.stop(); document.documentElement.classList.remove('webgl'); });
    document.addEventListener('visibilitychange', () => (document.hidden ? this.stop() : this.start()));
    addEventListener('pointermove', (e) => { this.look.x = e.clientX / innerWidth - 0.5; this.look.y = e.clientY / innerHeight - 0.5; }, { passive: true });
  }

  add(name, Act, options) {
    if (!this.acts[name]) { this.acts[name] = new Act(this, options ?? {}); this.acts[name].resize(this.w, this.h); }
    return this.acts[name];
  }
  // Prepares every material in the background, so the page stays responsive while the street gets ready.
  async warm(act) { act.resize(this.w, this.h); act.scene.add(this.dust, this.fire.points); await this.renderer.compileAsync(act.scene, act.camera); }

  show(act) {
    if (this.act === act) return;
    this.act?.leave?.(); this.act = act; act.resize(this.w, this.h);
    if (reducedMotion) { act.still?.(); this.draw(); } else { act.enter?.(); this.start(); } // reduced motion gets one finished picture, never a frozen entrance
  }

  resize() {
    this.w = this.canvas.clientWidth || 1; this.h = this.canvas.clientHeight || 1;
    this.renderer.setSize(this.w, this.h, false);
    this.act?.resize(this.w, this.h);
  }

  draw() { if (this.act) { this.act.pose?.(this.time); this.renderer.render(this.act.scene, this.act.camera); } }

  start() {
    if (this.running || reducedMotion || !this.act || document.hidden) return;
    this.running = true; let last = performance.now();
    this.renderer.setAnimationLoop((now) => {
      const raw = Math.max(0, (now - last) / 1000), dt = Math.min(raw, 0.05); last = now;
      this.guard(raw); this.time += dt;
      const ease = 1 - Math.exp(-dt * 3);
      this.drift.x += (this.look.x - this.drift.x) * ease; this.drift.y += (this.look.y - this.drift.y) * ease;
      this.dust.material.uniforms.uTime.value = this.time;
      this.fire.update(this.time); this.sparks.update(this.time);
      this.act.update?.(dt, this.time);
      this.draw();
    });
  }
  stop() { this.running = false; this.renderer.setAnimationLoop(null); }

  // If the device can't keep up for about a second and a half, trade sharpness for smoothness.
  guard(dt) {
    if (dt > 0.2) return;
    this.slow = dt > 0.03 ? this.slow + 1 : Math.max(0, this.slow - 2);
    if (this.slow > 45 && this.dpr > 0.8) { this.slow = 0; this.dpr = Math.max(0.75, this.dpr - 0.35); this.renderer.setPixelRatio(this.dpr); this.resize(); }
  }
}

export class Act {
  constructor(world, { fov = 32, distance = 16 } = {}) {
    this.world = world; this.scene = new Scene(); this.scene.environment = world.env;
    this.camera = new PerspectiveCamera(fov, 1, 0.1, 80); this.distance = distance; this.camera.position.z = distance;
    this.dolly = { x: 0, y: 0, z: 0 };
  }
  resize(w, h) {
    this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
    this.viewH = 2 * this.distance * Math.tan((this.camera.fov * Math.PI) / 360); this.viewW = this.viewH * this.camera.aspect;
    const scale = (h * this.world.dpr) / (2 * Math.tan((this.camera.fov * Math.PI) / 360));
    this.pointScale = scale;
    this.world.dust.material.uniforms.uScale.value = scale; this.world.fire.material.uniforms.uScale.value = scale; this.world.sparks.material.uniforms.uScale.value = scale;
    this.layout?.(w, h);
  }
  // Fractions of the screen to world space.
  point(fx, fy, z = 0) { const k = (this.distance - z) / this.distance; return { x: (fx - 0.5) * this.viewW * k, y: (0.5 - fy) * this.viewH * k, z }; }
}
