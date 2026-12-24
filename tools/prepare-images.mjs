// Turns the supplied brand logos into the web-ready images in public/img.
// Run with: node tools/prepare-images.mjs
import sharp from 'sharp';

const SRC = new URL('../assets-source/', import.meta.url);
const OUT = new URL('../public/img/', import.meta.url);
const src = (n) => decodeURIComponent(new URL(n, SRC).pathname.slice(process.platform === 'win32' ? 1 : 0));
const out = (n) => decodeURIComponent(new URL(n, OUT).pathname.slice(process.platform === 'win32' ? 1 : 0));

// The supplied cut-outs carry faint leftovers in their transparent areas; clear them so no box shows on dark sky.
const clean = async (file) => {
  const { data, info } = await sharp(src('brand/' + file)).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  for (let i = 3; i < data.length; i += 4) data[i] = data[i] < 48 ? 0 : Math.min(255, (data[i] - 48) * 1.24);
  return sharp(data, { raw: info }).png().toBuffer();
};
const logo = async (file, name, h) => sharp(await sharp(await clean(file)).trim().png().toBuffer()).resize({ height: h }).png({ compressionLevel: 9 }).toFile(out(name));

await Promise.all([
  logo('logo-dark.png', 'logo-dark.png', 200),
  sharp(await sharp(src('brand/mark-light.png')).trim().png().toBuffer()).resize(180, 180, { fit: 'contain', background: '#ffffff' }).extend({ top: 24, bottom: 24, left: 24, right: 24, background: '#ffffff' }).flatten({ background: '#ffffff' }).resize(192).png().toFile(out('icon-192.png')),
]);
console.log('images ready');
