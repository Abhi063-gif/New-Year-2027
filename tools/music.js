// The music, written as notes. tools/render-music.html turns it into the MP3 files in public/audio.
// The tune is "Auld Lang Syne" (traditional), so there is nothing to license. Each bar is a list of [note, beats].
const VERSE = [
  [[65, 1.5], [65, 0.5], [65, 1], [69, 1]], [[67, 1.5], [65, 0.5], [67, 1], [69, 1]], [[65, 1.5], [65, 0.5], [69, 1], [72, 1]], [[74, 3], [74, 1]],
  [[72, 1.5], [69, 0.5], [69, 1], [65, 1]], [[67, 1.5], [65, 0.5], [67, 1], [69, 1]], [[65, 1.5], [62, 0.5], [62, 1], [60, 1]], [[65, 3], [74, 1]],
];
const CHORUS = [
  [[72, 1.5], [69, 0.5], [69, 1], [65, 1]], [[67, 1.5], [65, 0.5], [67, 1], [74, 1]], [[72, 1.5], [69, 0.5], [69, 1], [72, 1]], [[74, 3], [74, 1]],
  [[72, 1.5], [69, 0.5], [69, 1], [65, 1]], [[67, 1.5], [65, 0.5], [67, 1], [69, 1]], [[65, 1.5], [62, 0.5], [62, 1], [60, 1]], [[65, 4]],
];
const BREAK = [[[81, 0.5], [84, 0.5], [89, 3]], [[77, 0.5], [81, 0.5], [86, 3]], [[77, 0.5], [82, 0.5], [86, 3]], [[79, 0.5], [84, 0.5], [88, 2], [60, 1]]];
const F = [41, 65, 69, 72], C = [36, 64, 67, 72], Bb = [34, 62, 65, 70], Dm = [38, 62, 65, 69];
const TUNE = [...VERSE.map((notes, i) => ({ notes, chord: [F, C, F, Bb, F, C, Bb, F][i], turn: i === 6 && C, part: 0 })), ...CHORUS.map((notes, i) => ({ notes, chord: [F, C, F, Bb, F, C, Bb, F][i], turn: i === 6 && C, part: 1 })), ...BREAK.map((notes, i) => ({ notes, chord: [F, Dm, Bb, C][i], part: 2 }))];
const hz = (m) => 440 * 2 ** ((m - 69) / 12);

export class Band {
  constructor(ctx, out) {
    this.ctx = ctx; this.dry = ctx.createGain(); this.dry.connect(out);
    // A small hall, made from fading noise.
    const len = Math.floor(ctx.sampleRate * 2), ir = ctx.createBuffer(2, len, ctx.sampleRate); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 3.2; }
    const hall = ctx.createConvolver(); hall.buffer = ir; this.wet = ctx.createGain(); this.wet.gain.value = 0.3; this.wet.connect(hall).connect(out);
    this.hiss = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const h = this.hiss.getChannelData(0); for (let i = 0; i < h.length; i++) h[i] = Math.random() * 2 - 1;
  }
  voice(type, freq, at, dur, gain, { attack = 0.005, pan = 0, wet = 1, hold = false, cut } = {}) {
    const { ctx } = this, o = ctx.createOscillator(), g = ctx.createGain(), p = ctx.createStereoPanner(); o.type = type; o.frequency.value = freq; p.pan.value = pan;
    g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(gain, at + attack); if (hold) g.gain.setValueAtTime(gain, at + dur * 0.7); g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    let tail = o; if (cut) { tail = ctx.createBiquadFilter(); tail.type = 'lowpass'; tail.frequency.value = cut; o.connect(tail); }
    tail.connect(g).connect(p); p.connect(this.dry); if (wet) p.connect(this.wet); o.start(at); o.stop(at + dur + 0.03);
  }
  bell(m, at, gain, pan = 0) { const f = hz(m); this.voice('sine', f, at, 1.7, gain, { pan }); this.voice('sine', f * 2.756, at, 0.5, gain * 0.22, { pan }); this.voice('sine', f * 5.4, at, 0.12, gain * 0.1, { pan }); }
  pluck(m, at, gain, pan = 0) { this.voice('triangle', hz(m), at, 0.42, gain, { pan }); this.voice('sine', hz(m) * 2, at, 0.18, gain * 0.35, { pan }); }
  brush(at, dur, gain, type, freq) { const { ctx } = this, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = this.hiss; f.type = type; f.frequency.value = freq; g.gain.setValueAtTime(gain, at); g.gain.exponentialRampToValueAtTime(0.0001, at + dur); s.connect(f).connect(g).connect(this.dry); s.start(at, Math.random() * 0.5, dur + 0.05); }

  /** Writes one bar starting at time t and returns when the next one starts. */
  bar(n, t, style) {
    const { notes, chord, turn, part } = TUNE[n % TUNE.length], box = style === 'box', beat = box ? 0.66 : 0.5; let at = t;
    for (const [m, b] of notes) {
      const up = part === 2 ? 0 : 12; this.bell(m + up, at, box ? 0.13 : 0.12, 0.1);
      if (!box && part !== 2) { this.pluck(m, at, part ? 0.13 : 0.08, -0.1); if (part) this.bell(m + 24, at, 0.022, 0.35); }
      at += b * beat;
    }
    const chordAt = (i) => (turn && i >= 4 ? turn : chord);
    for (let i = 0; i < 8; i++) { const c = chordAt(i), m = c[[1, 2, 3, 2, 1, 2, 3, 2][i]]; box ? i % 2 === 0 && this.bell(m, t + i * beat * 0.5, 0.045, -0.3) : this.pluck(m, t + i * beat * 0.5, i % 2 ? 0.05 : 0.036, i % 2 ? 0.45 : -0.45); }
    if (!box) {
      for (const i of [0, 2]) { const c = chordAt(i * 2), low = c[0] + (i === 2 && !turn ? 7 : 0); this.voice('triangle', hz(low + 12), t + i * beat, beat * 1.7, 0.15, { wet: 0 }); this.voice('sine', hz(low), t + i * beat, beat * 1.7, 0.15, { wet: 0 }); }
      chord.slice(1).forEach((m, i) => [-4, 4].forEach((cents) => this.voice('sawtooth', hz(m - 12) * 2 ** (cents / 1200), t, beat * 4.1, 0.011, { attack: 0.18, hold: true, cut: 900, pan: (i - 1) * 0.5 })));
      if (part !== 2) for (let i = 0; i < 8; i++) this.brush(t + i * beat * 0.5, 0.05, i % 2 ? 0.05 : 0.022, 'highpass', 7200);
      if (part === 1) for (const i of [1, 3]) this.brush(t + i * beat, 0.11, 0.11, 'bandpass', 1900);
      if (part !== 2) for (const i of [0, 2]) { const o = this.ctx.createOscillator(), g = this.ctx.createGain(), T = t + i * beat; o.frequency.setValueAtTime(125, T); o.frequency.exponentialRampToValueAtTime(46, T + 0.12); g.gain.setValueAtTime(0.24, T); g.gain.exponentialRampToValueAtTime(0.0001, T + 0.2); o.connect(g).connect(this.dry); o.start(T); o.stop(T + 0.22); }
    }
    return t + beat * 4;
  }
}
export const BARS = TUNE.length;
