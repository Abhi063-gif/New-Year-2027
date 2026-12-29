import glyphs from './scene/numerals.json';

// The illustration on the card: a street on New Year's Eve, drawn as flat colour with gold foil line work.
// It is one SVG, used on the page, on the downloadable card and as the backdrop where 3D is unavailable.
const random = (seed) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const n = (v) => +v.toFixed(1);

export function yearPath(width) {
  const k = width / [...'2027'].reduce((t, c) => t + glyphs[c].w, 0); let x = 0, d = '';
  for (const ch of '2027') { for (const [t, ...p] of glyphs[ch].c) d += t + p.map((v, i) => n(i % 2 ? -v * k : (x + v) * k)).join(' '); x += glyphs[ch].w; }
  return { d, height: 716 * k };
}
function firework(x, y, radius, rays, color, seed) {
  const r = random(seed); let lines = '', dots = '';
  for (let i = 0; i < rays; i++) {
    const a = (i / rays) * Math.PI * 2 + (r() - 0.5) * 0.05, long = radius * (i % 2 ? 0.62 + r() * 0.1 : 0.92 + r() * 0.08), s = radius * 0.2, ex = Math.cos(a) * long, ey = Math.sin(a) * long + (long / radius) ** 2 * radius * 0.06;
    lines += `M${n(Math.cos(a) * s)} ${n(Math.sin(a) * s)}Q${n(Math.cos(a) * long * 0.6)} ${n(Math.sin(a) * long * 0.6)} ${n(ex)} ${n(ey)}`;
    dots += `M${n(ex)} ${n(ey)}h0`; if (i % 2 === 0) dots += `M${n(ex * 1.12)} ${n(ey * 1.12)}h0`;
  }
  return `<g transform="translate(${x} ${y})" fill="none" stroke="${color}" stroke-linecap="round"><path d="${lines}" stroke-width="1.6" opacity=".75"/><path d="${dots}" stroke-width="4.6"/></g>`;
}
function rocket(x, y, turn, s, id) {
  return `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${s})"><path d="M0 40V150" stroke="#c79b6a" stroke-width="4"/><path d="M-3 58q-9 34 -26 70M4 60q4 40 20 76M0 62v92" fill="none" stroke="#f3e2b4" stroke-width="2.4" stroke-linecap="round" stroke-dasharray="1 9"/><rect x="-13" y="-34" width="26" height="76" fill="url(#${id}-wrap)"/><path d="M-20 -32L0 -68L20 -32Z" fill="url(#${id}-foil)"/><rect x="-14" y="-32" width="28" height="6" fill="url(#${id}-foil)"/></g>`;
}
function house({ x, base, w, h, rise, peak = 0, wall, roof, door = '#210d18', wide = 2, verandah, chimney }, id) {
  const l = x - w / 2, r = x + w / 2, top = base - h, px = x + peak * w, unit = w / 100; let o = '';
  if (chimney) o += `<path d="M${n(l + w * 0.18)} ${n(top - rise * 0.05)}V${n(top - rise * 0.95)}h${n(unit * 11)}V${n(top)}Z" fill="${roof}"/>`;
  o += `<path d="M${n(l)} ${base}V${n(top)}L${n(px)} ${n(top - rise)}L${n(r)} ${n(top)}V${base}Z" fill="${wall}"/>`;
  for (let i = 1; i < 7; i++) o += `<path d="M${n(l)} ${n(top + (h * i) / 7)}H${n(r)}" stroke="#210d18" stroke-opacity=".12" stroke-width="1.5"/>`;
  o += `<path d="M${n(l - unit * 7)} ${n(top + unit * 5)}L${n(px)} ${n(top - rise)}L${n(r + unit * 7)} ${n(top + unit * 5)}" fill="none" stroke="${roof}" stroke-width="${n(unit * 9)}" stroke-linejoin="miter"/><path d="M${n(l - unit * 10)} ${n(top + unit)}L${n(px)} ${n(top - rise - unit * 5.4)}L${n(r + unit * 10)} ${n(top + unit)}" fill="none" stroke="#e9c987" stroke-width="2"/>`;
  const pane = (cx, cy, pw, ph) => `<rect x="${n(cx - pw / 2)}" y="${n(cy - ph / 2)}" width="${n(pw)}" height="${n(ph)}" fill="url(#${id}-lamp)" stroke="#fff3df" stroke-width="${n(unit * 2.4)}"/><path d="M${n(cx)} ${n(cy - ph / 2)}V${n(cy + ph / 2)}M${n(cx - pw / 2)} ${n(cy)}H${n(cx + pw / 2)}" stroke="#fff3df" stroke-width="${n(unit * 1.4)}"/>`;
  const dx = l + w * 0.24, dh = h * 0.62, dw = w * 0.2;
  o += `<rect x="${n(dx - dw / 2 - unit * 3)}" y="${n(base - dh - unit * 3)}" width="${n(dw + unit * 6)}" height="${n(dh + unit * 3)}" fill="#fff3df"/><rect x="${n(dx - dw / 2)}" y="${n(base - dh)}" width="${n(dw)}" height="${n(dh)}" fill="${door}"/><circle cx="${n(dx + dw * 0.3)}" cy="${n(base - dh * 0.46)}" r="${n(unit * 1.8)}" fill="#e9c987"/>`;
  if (wide === 2) o += pane(l + w * 0.55, base - h * 0.45, w * 0.17, h * 0.4) + pane(l + w * 0.8, base - h * 0.45, w * 0.17, h * 0.4); else o += pane(l + w * 0.68, base - h * 0.45, w * 0.32, h * 0.4);
  o += pane(px, top - rise * 0.3, w * 0.14, rise * 0.34);
  if (verandah) { const y = top + h * 0.12; o += `<path d="M${n(l - unit * 6)} ${n(y + unit * 9)}Q${n(l)} ${n(y)} ${n(l + unit * 6)} ${n(y)}H${n(r - unit * 6)}Q${n(r)} ${n(y)} ${n(r + unit * 6)} ${n(y + unit * 9)}Z" fill="${roof}"/><path d="M${n(l + unit)} ${n(y + unit * 9)}V${base}M${n(l + w * 0.4)} ${n(y + unit * 9)}V${base}M${n(r - unit)} ${n(y + unit * 9)}V${base}" stroke="#fff3df" stroke-width="${n(unit * 2.6)}"/>`; }
  return o;
}
const tree = (x, base, s, c) => `<path d="M${x} ${base}V${n(base - 70 * s)}" stroke="#2b1320" stroke-width="${n(7 * s)}"/><g fill="${c}"><ellipse cx="${x}" cy="${n(base - 100 * s)}" rx="${n(36 * s)}" ry="${n(44 * s)}"/><ellipse cx="${n(x - 24 * s)}" cy="${n(base - 78 * s)}" rx="${n(26 * s)}" ry="${n(28 * s)}"/><ellipse cx="${n(x + 25 * s)}" cy="${n(base - 80 * s)}" rx="${n(27 * s)}" ry="${n(29 * s)}"/></g>`;

let used = 0;
const SKIES = { card: ['#1b0a1c', '#4d0c2e', '#b30e4c', '#e2688f'], midnight: ['#07060f', '#140d2e', '#341441', '#6a2450'], rose: ['#1d0513', '#4b0a2c', '#8a1440', '#d65a83'], ocean: ['#020a16', '#062138', '#0f4268', '#4d93a8'] };
/** kind: "tall" for a full card page, "band" for a wide strip, "peek" for the small preview with words above the roofs. */
export function art(kind = 'tall', { door = '#b30e4c', sky = 'card', fire = ['#ecd08f', '#ff9dbd', '#ecd08f'] } = {}) {
  const id = `art${used++}`, band = kind !== 'tall', small = kind === 'peek', w = 600, h = small ? 620 : band ? 400 : 840, base = h - (band ? 34 : 74), r = random(11), yw = band ? 350 : 440, { d, height } = yearPath(yw), yearBase = base - (band ? 138 : 196), tone = SKIES[sky] ?? SKIES.card, [f1, f2, f3] = [fire[0], fire[1 % fire.length], fire[2 % fire.length]].map((f, i, all) => (i && f === all[0] ? fire.at(-1) : f));
  let stars = ''; for (let i = 0; i < (band ? 34 : 70); i++) stars += `M${n(r() * w)} ${n(r() ** 1.3 * h * 0.62)}h0`;
  const k = band ? 0.72 : 1, H = (o) => house({ ...o, base, w: o.w * k, h: o.h * k, rise: o.rise * k }, id);
  return `<svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMax slice" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <defs><linearGradient id="${id}-sky" x2="0" y2="1"><stop stop-color="${tone[0]}"/><stop offset=".42" stop-color="${tone[1]}"/><stop offset=".78" stop-color="${tone[2]}"/><stop offset="1" stop-color="${tone[3]}"/></linearGradient>
  <linearGradient id="${id}-foil" x2=".12" y2="1"><stop stop-color="#fff4d2"/><stop offset=".3" stop-color="#e9c67b"/><stop offset=".53" stop-color="#b5853a"/><stop offset=".6" stop-color="#f7e2ab"/><stop offset="1" stop-color="#b88a3e"/></linearGradient>
  <linearGradient id="${id}-lamp" x2="0" y2="1"><stop stop-color="#ffd27a"/><stop offset="1" stop-color="#ffefc0"/></linearGradient>
  <pattern id="${id}-wrap" width="16" height="16" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="16" height="16" fill="#fff3df"/><rect width="8" height="16" fill="#b30e4c"/></pattern></defs>
  <rect width="${w}" height="${h}" fill="url(#${id}-sky)"/><path d="${stars}" stroke="#ffeec8" stroke-width="2.4" stroke-linecap="round" opacity=".7"/>
  ${small ? firework(96, 300, 84, 26, f1, 5) + firework(512, 282, 74, 24, f2, 9) + firework(404, 262, 34, 16, f3, 17) + rocket(196, 330, 12, 0.46, id) : band ? firework(92, 104, 86, 26, f1, 5) + firework(520, 86, 74, 24, f2, 9) + rocket(478, 226, 14, 0.42, id) : firework(150, 178, 132, 34, f1, 5) + firework(468, 128, 104, 30, f2, 9) + firework(424, 330, 62, 20, f3, 17) + rocket(268, 366, 12, 0.72, id) + rocket(70, 430, -9, 0.52, id)}
  <g transform="translate(${n((w - yw) / 2)} ${n(yearBase)})"><path d="${d}" transform="translate(${band ? 4 : 6} ${band ? 5 : 7})" fill="#5a0a2c"/><path d="${d}" fill="url(#${id}-foil)"/></g>
  <path d="M0 ${base - 60 * k}Q150 ${base - 118 * k} 300 ${base - 74 * k}T600 ${base - 70 * k}V${h}H0Z" fill="#6d0d35"/>
  ${tree(182 - (band ? 6 : 0), base, 1.25 * k, '#4a1029')}${tree(424, base, 1.35 * k, '#4a1029')}
  ${H({ x: 82, w: 176, h: 104, rise: 78, peak: -0.12, wall: '#f0c9b6', roof: '#3b1026', chimney: true, wide: 1, door: '#1f6b55' })}${H({ x: 522, w: 182, h: 108, rise: 74, peak: 0.14, wall: '#d9a0a4', roof: '#3b1026', wide: 1, door: '#d9a441', chimney: true })}
  ${H({ x: 304, w: 228, h: 126, rise: 104, peak: 0.1, wall: '#fff0e0', roof: '#210d18', verandah: true, door })}
  <path d="M0 ${base - 1}H${w}V${h}H0Z" fill="#210d18"/><g fill="#38132a">${[24, 58, 176, 206, 430, 462, 494, 566].map((x, i) => `<circle cx="${x}" cy="${base - 4}" r="${n((13 + (i % 3) * 3) * k)}"/>`).join('')}</g>
  ${tree(20, base + 8, 1.05 * k, '#38132a')}${tree(584, base + 8, 0.95 * k, '#38132a')}
  <path d="M0 ${base + 6}H${w}" stroke="#e9c987" stroke-width="2.5"/></svg>`;
}
export const seal = '<svg class="seal" viewBox="0 0 100 100" aria-hidden="true"><path d="M50 4c9 0 13 5 21 8s15 6 18 15 1 14 4 23 4 15-2 22-7 14-16 18-15 1-24 5-15 2-22-3-15-7-19-15 0-15-4-23-3-16 3-23 5-14 14-18 17-9 27-9Z" fill="#b30e4c"/><path d="M50 4c9 0 13 5 21 8s15 6 18 15 1 14 4 23 4 15-2 22-7 14-16 18-15 1-24 5-15 2-22-3-15-7-19-15 0-15-4-23-3-16 3-23 5-14 14-18 17-9 27-9Z" fill="none" stroke="#7c0c37" stroke-width="2.5"/><circle cx="50" cy="51" r="31" fill="#9c0b41" stroke="#d6386f" stroke-width="1.6"/><path d="M33 68V46L56 32l11 11v25Z" fill="none" stroke="#f3e2b4" stroke-width="3.2" stroke-linejoin="round"/><path d="M45 68V55h10v13" fill="none" stroke="#f3e2b4" stroke-width="3.2"/></svg>';
/** The seal on the site's card: the same wax with the phone number pressed into it. */
export const phoneSeal = '<svg class="seal" viewBox="0 0 100 100" role="img" aria-label="1800 BEST 01"><path d="M50 4c9 0 13 5 21 8s15 6 18 15 1 14 4 23 4 15-2 22-7 14-16 18-15 1-24 5-15 2-22-3-15-7-19-15 0-15-4-23-3-16 3-23 5-14 14-18 17-9 27-9Z" fill="#b30e4c"/><path d="M50 4c9 0 13 5 21 8s15 6 18 15 1 14 4 23 4 15-2 22-7 14-16 18-15 1-24 5-15 2-22-3-15-7-19-15 0-15-4-23-3-16 3-23 5-14 14-18 17-9 27-9Z" fill="none" stroke="#7c0c37" stroke-width="2.5"/><circle cx="50" cy="51" r="35.5" fill="#9c0b41" stroke="#d6386f" stroke-width="1.4"/><g fill="#f8ebc6" text-anchor="middle"><text x="50" y="40" font-size="16">1800</text><text x="50" y="59" font-size="21.5">BEST</text><text x="50" y="75.5" font-size="16">01</text></g></svg>';
export const coverFire = () => `<svg viewBox="0 0 400 260" aria-hidden="true">${firework(200, 138, 104, 34, '#f0d596', 5)}${firework(88, 186, 44, 18, '#f0d596', 9)}${firework(318, 190, 50, 20, '#f0d596', 3)}</svg>`;
export const peek = (look) => art('peek', look);
/** The round picture on the fireworks choices: one burst whose sparks take turns through the colours. */
export const burstIcon = (colors) => { let o = ''; for (let i = 0; i < 15; i++) { const t = (i / 15) * Math.PI * 2, c = Math.cos(t), s = Math.sin(t), r = i % 2 ? 27 : 37; o += `<path d="M${n(50 + c * 9)} ${n(50 + s * 9)}L${n(50 + c * r)} ${n(50 + s * r)}" stroke-width="3"/><path d="M${n(50 + c * (r + 5))} ${n(50 + s * (r + 5))}h0" stroke-width="7"/>`.replaceAll('/>', ` stroke="${colors[i % colors.length]}"/>`); } return `<svg viewBox="0 0 100 100" fill="none" stroke-linecap="round" aria-hidden="true"><circle cx="50" cy="50" r="49" fill="#170a22"/>${o}</svg>`; };
