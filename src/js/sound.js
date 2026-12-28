// The music is an ordinary MP3 in an ordinary <audio> player, because that is what every phone and computer plays.
// iPhones mute sound made live by a page (Web Audio) when the ring switch is on silent, but not a playing file.
// Rockets, paper and chimes are still made live: they are extras, and a phone that can't play them loses nothing else.
//
// Music is on by default. Browsers that hold sound back until the visitor taps or presses a key let it through then.
const FILES = { party: '/audio/party.mp3', box: '/audio/box.mp3' };
let player, ctx, master, hiss, style = 'party', muted = false, music = false; const watchers = [];
try { muted = localStorage.getItem('ny27-sound') === 'off'; } catch { /* private browsing */ }
export const isPlaying = () => !muted && (style === 'none' ? ctx?.state === 'running' : music);
/** True once nothing is left for a tap to unlock. */
export const isUnlocked = () => isPlaying() && (!ctx || ctx.state === 'running');
const tell = () => watchers.forEach((f) => f({ playing: isPlaying(), muted }));
export const onSound = (f) => { watchers.push(f); tell(); };

function tune() {
  if (!player) {
    player = new Audio(); player.loop = true; player.preload = 'auto';
    player.addEventListener('playing', () => { music = true; tell(); });
    for (const e of ['pause', 'emptied', 'error']) player.addEventListener(e, () => { music = false; tell(); });
    // What an iPhone shows on its lock screen while the music plays.
    try { navigator.mediaSession.metadata = new MediaMetadata({ title: 'Happy New Year 2027', artist: 'Best Property Agent' }); } catch { /* older browsers */ }
  }
  const file = FILES[style]; if (file && !player.src.endsWith(file)) player.src = file;
  return player;
}
function effects() {
  const Context = window.AudioContext || window.webkitAudioContext; if (!Context) return;
  if (!ctx) {
    try { navigator.audioSession.type = 'playback'; } catch { /* newer iPhones only: lets the effects past the silent switch too */ }
    ctx = new Context(); master = ctx.createGain(); master.gain.value = muted ? 0 : 0.8; master.connect(ctx.createDynamicsCompressor()).connect(ctx.destination);
    hiss = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    ctx.addEventListener('statechange', tell);
  }
  // iPhones also report "interrupted" after a call or a locked screen, so anything but "running" is worth waking.
  if (ctx.state !== 'running' && !document.hidden) ctx.resume().catch(() => {});
}
/** Starts whatever should be heard. The player goes first: iPhones only allow it during the touch itself. */
function wake() {
  if (muted || document.hidden) return;
  if (style !== 'none' && tune().paused) player.play().catch(() => {}); // refused before the first tap; the next one tries again
  effects();
}
document.addEventListener('visibilitychange', () => { if (document.hidden) { player?.pause(); ctx?.suspend().catch(() => {}); } else if (player || ctx) wake(); });

/** Starts the music unless the visitor has switched it off. Safe to call as often as you like. */
export function startSound() { wake(); tell(); }
export function setMusic(id) { if (id === style) return; style = id; if (id === 'none') player?.pause(); else if (player || ctx) wake(); tell(); }
export function setMuted(on) { muted = on; try { localStorage.setItem('ny27-sound', on ? 'off' : 'on'); } catch { /* fine */ } if (on) player?.pause(); else wake(); if (ctx) master.gain.setTargetAtTime(on ? 0 : 0.8, ctx.currentTime, 0.06); tell(); }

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
