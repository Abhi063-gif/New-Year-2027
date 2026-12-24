import { firstLine, signOff, signature } from './wish.js';
import { LOOKS } from './config.js';
import { art, seal } from './art.js';

// The card as a picture to download. Everything on it is drawn here, so the canvas can always be exported.
const W = 1080, H = 1620, DISPLAY = '"Playfair Display Variable", Georgia, serif', LETTER = '"Cormorant Garamond Variable", Georgia, serif', BODY = '"Manrope Variable", sans-serif';
const picture = (svg, w, h) => new Promise((ok, bad) => { const i = new Image(w, h); i.onload = () => ok(i); i.onerror = () => bad(new Error('Could not draw the card')); i.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg.replace('<svg ', `<svg width="${w}" height="${h}" `))}`; });

function wrap(ctx, text, width) {
  const out = [];
  for (const para of text.split('\n')) {
    let line = '';
    for (let word of para.split(' ')) {
      while (ctx.measureText(word).width > width) { let n = word.length; while (n > 1 && ctx.measureText(word.slice(0, n)).width > width) n--; if (line) { out.push(line); line = ''; } out.push(word.slice(0, n)); word = word.slice(n); } // one very long word: break it rather than overflow
      const next = line ? `${line} ${word}` : word; if (ctx.measureText(next).width > width && line) { out.push(line); line = word; } else line = next;
    }
    out.push(line);
  }
  return out;
}
const fit = (ctx, text, size, min, width, font) => { do { ctx.font = font(size); } while (ctx.measureText(text).width > width && (size -= 2) > min); return size; };

export async function drawCard(wish) {
  const canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H; const ctx = canvas.getContext('2d'), mid = W / 2;
  const words = [wish.headline, wish.title, wish.message, signature(wish), firstLine(wish), signOff(wish)].join(' ');
  const [scene, wax] = await Promise.all([picture(art('band', { door: LOOKS.door.find((d) => d.id === wish.door).color }), W, 720), picture(seal.replace('class="seal" ', 'xmlns="http://www.w3.org/2000/svg" '), 150, 150), ...[`500 60px ${DISPLAY}`, `500 40px ${LETTER}`, `italic 500 40px ${LETTER}`, `600 20px ${BODY}`].map((f) => document.fonts.load(f, words))]);
  ctx.fillStyle = '#210d18'; ctx.fillRect(0, 0, W, H); ctx.drawImage(scene, 0, 0, W, 720);
  // The page has the same uneven gable as the homes above it.
  const page = (g) => { ctx.beginPath(); ctx.moveTo(48 + g, H - 48 - g); ctx.lineTo(48 + g, 736 + g); ctx.lineTo(430, 660 + g * 1.05); ctx.lineTo(W - 48 - g, 716 + g); ctx.lineTo(W - 48 - g, H - 48 - g); ctx.closePath(); };
  ctx.save(); ctx.shadowColor = 'rgba(33,13,24,.55)'; ctx.shadowBlur = 40; ctx.shadowOffsetY = 10; ctx.fillStyle = '#fffdf9'; page(0); ctx.fill(); ctx.restore(); ctx.strokeStyle = '#c79b4a'; ctx.lineWidth = 3; page(20); ctx.stroke(); ctx.lineWidth = 1; page(29); ctx.stroke();

  ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; let y = 812;
  ctx.fillStyle = '#b30e4c'; fit(ctx, firstLine(wish), 44, 24, 800, (s) => `italic 500 ${s}px ${LETTER}`); ctx.fillText(firstLine(wish), mid, y); y += 86;
  ctx.fillStyle = '#140a0f'; fit(ctx, wish.headline, 92, 40, 860, (s) => `500 ${s}px ${DISPLAY}`); ctx.fillText(wish.headline, mid, y); y += 40;
  ctx.strokeStyle = '#c79b4a'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(mid - 110, y); ctx.lineTo(mid - 26, y); ctx.lineTo(mid - 4, y - 18); ctx.lineTo(mid + 26, y); ctx.lineTo(mid + 110, y); ctx.stroke(); y += 64;
  ctx.fillStyle = '#b30e4c'; fit(ctx, wish.title, 46, 26, 820, (s) => `500 ${s}px ${DISPLAY}`); ctx.fillText(wish.title, mid, y); y += 26;
  const room = 1390 - y; let size = 45, lines; do { ctx.font = `500 ${size}px ${LETTER}`; lines = wrap(ctx, wish.message, 800); size -= 1; } while (lines.length * (size + 1) * 1.28 > room && size > 24); size += 1;
  let width = 800; for (let i = 0; i < 7; i++) { const next = wrap(ctx, wish.message, width - 40); if (next.length > lines.length) break; lines = next; width -= 40; } // even lines, no word left alone
  y += size + Math.max(0, (room - lines.length * size * 1.28) * 0.4); ctx.fillStyle = '#2b1a22'; for (const l of lines) { ctx.fillText(l, mid, y); y += size * 1.28; }
  ctx.fillStyle = '#5b4a53'; ctx.font = `italic 500 40px ${LETTER}`; ctx.fillText(signOff(wish), mid, 1446);
  ctx.fillStyle = '#b30e4c'; fit(ctx, signature(wish), 50, 24, 620, (s) => `500 ${s}px ${DISPLAY}`); ctx.fillText(signature(wish), mid, 1502);
  if (wish.sender) { ctx.fillStyle = '#5b4a53'; ctx.font = `600 19px ${BODY}`; ctx.fillText('sent with Best Property Agent', mid, 1540); }
  ctx.drawImage(wax, W - 238, 1396, 140, 140);
  return canvas;
}
