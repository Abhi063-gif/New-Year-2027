import './css/base.css';
import './css/site.css';
import gsap from 'gsap';
import { reducedMotion, use3D } from './js/quality.js';
import { art, coverFire } from './js/art.js';
import { DEFAULT_WISH, LOOKS } from './js/config.js';
import { setupEditor } from './js/editor.js';
import { setFire } from './js/scene/palette.js';
import { burst, isPlaying, isUnlocked, onSound, paper, setMusic, setMuted, startSound, whoosh } from './js/sound.js';
import { firstLine, looksLikeWish, readWish, signOff } from './js/wish.js';

window.__booted = true;
const root = document.documentElement, $ = (s) => document.querySelector(s), behavior = reducedMotion ? 'instant' : 'smooth';
root.classList.toggle('no3d', !use3D);
const received = readWish(location.hash);
if (!received && looksLikeWish(location.hash)) history.replaceState(null, '', location.pathname + location.search);
addEventListener('hashchange', () => { if (readWish(location.hash)) location.reload(); });

/* What the wish says and how it looks */
let world, street, wish = received ?? { ...DEFAULT_WISH }, door;
const text = (s, v) => { const el = $(s); if (el.textContent !== v) el.textContent = v; };
// "Arjun" and "wishes Priya a very" are kept apart so phones can put them on two lines. Wider screens show one.
function openingLine(line) {
  const [, who, wish] = line.match(/^(.+?)\s+(wish(?:es)?\s.+)$/i) ?? [], span = (name, words) => Object.assign(document.createElement('span'), { className: name, textContent: words });
  $('[data-line]').replaceChildren(...(who ? [span('open__who', who), ' ', span('open__wish', wish)] : [line]));
}
function show(next) {
  wish = { ...next }; root.dataset.sky = wish.sky;
  openingLine(firstLine(wish)); text('[data-headline]', wish.headline); $('[data-headline]').classList.toggle('is-long', wish.headline.length > 17);
  $('[data-dear]').hidden = !wish.receiver; text('[data-dear]', `Dear ${wish.receiver},`); text('[data-title]', wish.title.replace(/(^| )(\p{L}) /gu, '$1$2\u00a0')); text('[data-sign]', signOff(wish)); text('[data-from]', wish.sender ? '' : 'from all of us at'); text('[data-signature]', wish.sender || 'Best Property Agent'); text('[data-cover-for]', wish.receiver ? `For ${wish.receiver}` : 'For you');
  const message = $('[data-message]'); if (message.dataset.now !== wish.message) { message.dataset.now = wish.message; message.replaceChildren(...wish.message.split('\n').map((t) => Object.assign(document.createElement('p'), { textContent: t }))); message.classList.toggle('is-long', wish.message.length > 260); }
  if (door !== wish.door) { door = wish.door; const color = LOOKS.door.find((d) => d.id === door).color; for (const el of document.querySelectorAll('[data-art]')) el.innerHTML = art(el.dataset.art, { door: color }); if (!use3D) $('[data-flat]').innerHTML = art('tall', { door: color }); }
  setFire(wish.fire); street?.look(wish);
  if (reducedMotion && street) { street.still(); world.draw(); }
}
$('[data-cover-fire]').innerHTML = coverFire(); show(wish); setMusic(wish.music);
if (received) { document.title = `${received.receiver || 'You'}, Happy New Year 2027`; text('[data-to-card-label]', 'Open your card'); }

/* The cover stays closed for three seconds once the page has come to rest on it, then opens by itself. A tap opens it sooner.
   After that nothing moves the page or closes the card: it stays until the visitor scrolls on. */
const COVER_MS = 3000;
const folio = $('[data-folio]'), cover = $('[data-cover]'), cardPage = $('#card');
const openCard = (on = true) => { if (folio.classList.contains('is-open') === on) return; folio.classList.toggle('is-open', on); cover.setAttribute('aria-label', on ? 'Close the card' : 'Open the card'); paper(); if (on && street && !reducedMotion) { street.rocket(0.1, 0.24, { delay: 0.5 }); street.rocket(0.9, 0.2, { delay: 0.9 }); } };
cover.addEventListener('click', () => { auto = false; openCard(!folio.classList.contains('is-open')); });
let auto = true, soon, inView = false;
const countdown = () => { clearTimeout(soon); if (inView && auto && !folio.classList.contains('is-open')) soon = setTimeout(() => openCard(), COVER_MS); };
new IntersectionObserver(([e]) => { inView = e.isIntersecting; countdown(); }, { threshold: 0.25 }).observe(folio); // a quarter: a phone held sideways never fits much more
addEventListener('scroll', countdown, { passive: true });
const toCard = () => cardPage.scrollIntoView({ behavior, block: 'start' });
// Only a key press moves the focus: some phones scroll to whatever is focused, which would push the card up.
$('[data-to-card]').addEventListener('click', (e) => { toCard(); if (e.detail === 0) $('[data-title]').focus({ preventScroll: true }); });

/* The music is on by default. Where the browser blocks sound at first, the visitor's first tap or key press lets it in */
const sound = $('[data-sound]');
for (const e of ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown']) addEventListener(e, (ev) => { if (!isUnlocked() && !ev.target.closest?.('[data-sound]')) startSound(); }, { capture: true });
let was = null; // what the button said when it was pressed, in case the music starts by itself during the press
sound.addEventListener('pointerdown', () => { was = isPlaying(); });
sound.addEventListener('click', () => { setMuted(was ?? isPlaying()); was = null; });
onSound(({ playing, muted }) => { sound.lastElementChild.textContent = playing ? 'Sound off' : 'Play music'; sound.classList.toggle('is-on', playing); sound.classList.toggle('is-calling', !playing && !muted); });

/* The 3D street loads after the words are on screen; everything reads and works without it */
const make = $('#make'), screens = [$('#open'), cardPage, $('.last')];
const place = () => { // 0 at the opening, 1 while the card is on screen, 2 at the end
  const y = scrollY, h = innerHeight, a = cardPage.offsetTop, b = Math.max(a, screens[2].offsetTop - h), c = screens[2].offsetTop; return y < a ? y / a : y <= b ? 1 : Math.min(2, 1 + (y - b) / Math.max(1, Math.min(c, root.scrollHeight - h) - b));
};
const follow = () => { const r = make.getBoundingClientRect(); root.classList.toggle('in-make', r.top < 90 && r.bottom > 90); if (!street) return; street.where = place(); $('.sky').style.setProperty('--tall', 1 + Math.min(0.2, street.lift) * 2.4); if (r.top <= 1 && r.bottom >= innerHeight) world.stop(); else { world.start(); if (!world.running) world.draw(); } }; // nothing to draw while the form covers the street
addEventListener('scroll', follow, { passive: true }); addEventListener('resize', follow);
async function begin() {
  if (!use3D) return;
  try {
    const [{ World }, { StreetAct }] = await Promise.all([import('./js/scene/world.js'), import('./js/scene/acts/street.js'), document.fonts.load('500 60px "Playfair Display Variable"', '2027'), document.fonts.load('700 40px "Manrope Variable"', 'NEW YEAR')]);
    world = new World($('.world')); street = world.add('street', StreetAct, { place: (w, h) => (w < h * 0.95 ? { ground: 0.8, wide: 0.8, tall: 0.2 } : { ground: 0.9, wide: 0.5, tall: 0.21 }) });
    street.rockets.onLaunch = whoosh; street.onBurst = burst; street.where = place(); street.look(wish); await world.warm(street); world.show(street); root.classList.add('webgl');
    gsap.fromTo('.world', { opacity: 0 }, { opacity: 1, duration: reducedMotion ? 0 : 0.9 });
  } catch (err) { console.warn('3D is unavailable, showing the simple version.', err); root.classList.add('no3d'); $('[data-flat]').innerHTML = art('tall', { door: LOOKS.door.find((d) => d.id === wish.door).color }); }
}
begin().then(() => setTimeout(startSound, 300)); // after the street, because opening the sound device can hold the page up for a moment
$('#open').addEventListener('click', (e) => { if (!street || reducedMotion || e.target.closest('button, a')) return; const r = $('.world').getBoundingClientRect(); street.rocket(e.clientX / r.width, Math.min(0.62, e.clientY / r.height), { near: Math.random() < 0.4 }); });
if (matchMedia('(hover: hover)').matches && !reducedMotion) addEventListener('pointermove', (e) => { if (street && world.running) street.glitter(e.clientX / innerWidth, e.clientY / innerHeight); }, { passive: true });

if (!reducedMotion) gsap.from('.open__line, .open__big, .open__sub, .open__end', { opacity: 0, y: 26, filter: 'blur(8px)', duration: 1.2, stagger: 0.18, delay: 0.25, ease: 'power3.out', clearProps: 'all' });

/* Making your own changes the opening and the card above straight away */
setupEditor({
  // Someone who received a wish starts with the names swapped round and their friend's choice of street.
  start: received ? { receiver: received.sender, sender: received.receiver, sky: received.sky, door: received.door, fire: received.fire, music: received.music } : {},
  show,
  onPreview: () => { auto = true; openCard(false); scrollTo({ top: 0, behavior: 'instant' }); $('#open-title').focus({ preventScroll: true }); if (street && !reducedMotion) street.enter(); },
});
if (import.meta.env.DEV) window.__app = { get world() { return world; }, get street() { return street; }, get wish() { return wish; } };
