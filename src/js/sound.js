import { Band } from './music.js';

// The music is on by default. It is started as the page opens, and browsers that hold sound back until the visitor
// taps, clicks or presses a key let it through at that moment.
let ctx, master, tune, band, style = 'party', bar = 0, next = 0, timer = 0, muted = false, hiss; const watchers = [];
try { muted = localStorage.getItem('ny27-sound') === 'off'; } catch { /* private browsing */ }
const level = () => (muted ? 0 : 0.8);
export const isPlaying = () => ctx?.state === 'running' && !muted;
const tell = () => watchers.forEach((f) => f({ playing: isPlaying(), muted }));

function audio() {
  if (!ctx) {
    ctx = new AudioContext(); master = ctx.createGain(); master.gain.value = level(); master.connect(ctx.createDynamicsCompressor()).connect(ctx.destination);
    tune = ctx.createGain(); tune.gain.value = 0.92; tune.connect(master);
    hiss = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    ctx.addEventListener('statechange', tell);
    document.addEventListener('visibilitychange', () => (document.hidden ? ctx.suspend() : ctx.resume()).catch(() => {}));
  }
  if (ctx.state === 'suspended' && !document.hidden) ctx.resume().catch(() => {});
  return ctx;
}
export const onSound = (f) => { watchers.push(f); tell(); };

function play() {
  clearInterval(timer); if (style === 'none') return;
  band ??= new Band(ctx, tune); bar = 0; next = ctx.currentTime + 0.25; tune.gain.cancelScheduledValues(0); tune.gain.setTargetAtTime(0.92, ctx.currentTime, 0.1);
  timer = setInterval(() => { if (ctx.state !== 'running') return; next = Math.max(next, ctx.currentTime + 0.02); while (next < ctx.currentTime + 1.3) next = band.bar(bar++, next, style); }, 250);
}
/** Starts the music unless the visitor has switched it off. Safe to call as often as you like. */
export function startSound() { if (muted) return; const fresh = !ctx; audio(); if (fresh) play(); tell(); }
export function setMusic(id) { if (id === style) return; style = id; if (!ctx) return; clearInterval(timer); tune.gain.cancelScheduledValues(0); tune.gain.setTargetAtTime(0, ctx.currentTime, 0.12); band = null; const old = tune; tune = ctx.createGain(); tune.gain.value = 0.92; tune.connect(master); setTimeout(() => old.disconnect(), 1500); play(); }
export function setMuted(on) { muted = on; try { localStorage.setItem('ny27-sound', on ? 'off' : 'on'); } catch { /* fine */ } audio(); if (!timer) play(); master.gain.setTargetAtTime(level(), ctx.currentTime, 0.06); tell(); }

const ready = () => ctx && !muted && ctx.state === 'running';
function noise(at, dur, gain, type, freq, to) {
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = hiss; f.type = type; f.frequency.setValueAtTime(freq, at); if (to) f.frequency.exponentialRampToValueAtTime(to, at + dur);
  g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(gain, at + Math.min(0.03, dur / 4)); g.gain.exponentialRampToValueAtTime(0.0001, at + dur); s.connect(f).connect(g).connect(master); s.start(at, Math.random()); s.stop(at + dur + 0.05);
}
function tone(freq, at, dur, gain, type = 'sine', to) {
  const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(freq, at); if (to) o.frequency.exponentialRampToValueAtTime(to, at + dur);
  g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(gain, at + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, at + dur); o.connect(g).connect(master); o.start(at); o.stop(at + dur + 0.05);
}
// A rocket leaving: a rush of air with a thin rising whistle.
export const whoosh = (dur = 1) => { if (!ready()) return; const t = ctx.currentTime; noise(t, dur, 0.05, 'bandpass', 700, 3600); tone(620, t, dur, 0.012, 'sine', 2100); };
// A rocket bursting: a soft thump, then crackle falling away. Kept well under the music.
export const burst = (soft = 1) => { if (!ready()) return; const t = ctx.currentTime; noise(t, 0.7, 0.26 * soft, 'lowpass', 260); for (let i = 0; i < 12; i++) noise(t + 0.45 + Math.random() * 0.9, 0.02 + Math.random() * 0.03, (0.014 + Math.random() * 0.03) * soft, 'highpass', 4200); };
export const paper = () => { if (!ready()) return; const t = ctx.currentTime; noise(t, 0.4, 0.1, 'bandpass', 3200); noise(t + 0.3, 0.4, 0.07, 'bandpass', 5000); };
export const chime = () => { if (!ready()) return; [84, 88, 91].forEach((m, i) => tone(440 * 2 ** ((m - 69) / 12), ctx.currentTime + i * 0.08, 1.4, 0.05)); };
