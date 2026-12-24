// Extracts Playfair Display's lining figures as outline commands for the 3D numerals.
// Needs the dev-only package "opentype.js" and a Playfair .woff file:
//   node tools/extract-numerals.mjs path/to/playfair-display-latin-800-normal.woff
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
const [,, file, pkgDir = '.'] = process.argv;
const require = createRequire(path.resolve(pkgDir, 'x.js'));
const opentype = require('opentype.js');
const buf = fs.readFileSync(file);
const font = opentype.parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
const lnum = font.substitution.getSingle('lnum', 'latn') ?? [];
const all = lnum.length ? lnum : font.substitution.getSingle('lnum');
const glyphs = {};
for (const ch of '01234567') {
  const base = font.charToGlyphIndex(ch);
  const g = font.glyphs.get(all.find((s) => s.sub === base)?.by ?? base);
  const p = g.getPath(0, 0, 1000);
  glyphs[ch] = { w: Math.round((g.advanceWidth / font.unitsPerEm) * 1000), c: p.commands.map((c) => [c.type, ...['x1', 'y1', 'x2', 'y2', 'x', 'y'].filter((k) => k in c).map((k) => Math.round(k[0] === 'y' ? -c[k] : c[k]))]) };
  const b = g.getPath(0, 0, 1000).getBoundingBox(); console.log(ch, g.name, glyphs[ch].w, Math.round(-b.y2), Math.round(-b.y1), p.commands.length);
}
fs.writeFileSync(new URL('../src/js/scene/numerals.json', import.meta.url), JSON.stringify(glyphs));
