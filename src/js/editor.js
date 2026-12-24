import { DEFAULT_WISH, LOOKS, SITE_URL, STARTERS } from './config.js';
import { FIRES } from './scene/palette.js';
import { reducedMotion } from './quality.js';
import { burstIcon, peek } from './art.js';
import { drawCard } from './card.js';
import { submitLead } from './leads.js';
import { chime, setMusic, startSound } from './sound.js';
import { firstLine, packWish, signOff, wishHash } from './wish.js';
import { LIMITS, clean, problem } from './validate.js';

const FIELDS = ['receiver', 'sender', 'message', 'line', 'headline', 'title', 'sign', 'email'], NEEDED = ['receiver', 'sender', 'email'], ORIGINAL = ['headline', 'title', 'message'];
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

/** The "make your own" section. Every change goes to show(wish), so the opening and the card above are already updated. */
export function setupEditor({ start, show, onPreview }) {
  const root = document.querySelector('#make'), $ = (s) => root.querySelector(s), form = $('#wish-form'), keep = document.querySelector('[data-keep]'), more = $('[data-more]');
  const submit = $('[data-submit]'), label = $('[data-submit-label]'), status = $('[data-status]'), feedback = $('[data-feedback]'), retry = $('[data-retry]');
  let wish = { ...DEFAULT_WISH, ...start }, startedAt = 0, busy = false, sent = null, drawn = '';
  const own = new Set(); // the lines this person has written themselves; the others keep following the names

  /* Choices */
  const option = (box, name, { id, name: text, color }, picture = '') => { const l = document.createElement('label'); l.className = picture ? 'swatch' : 'chip'; l.innerHTML = `<input type="radio" name="${name}" value="${id}" />${picture || (color ? `<i style="--c:${color}"></i>` : '')}<span></span>`; l.lastChild.textContent = text; box.append(l); };
  for (const o of LOOKS.door) option($('[data-pick=door]'), 'door', o, `<svg viewBox="0 0 40 56" aria-hidden="true"><path d="M2 55V14L16 2L38 11V55Z" fill="#fff6e6"/><path d="M6 55V17L17 7.5L34 14.5V55Z" fill="${o.color}"/><circle cx="29" cy="35" r="2" fill="#f7e2ab"/></svg>`);
  for (const o of LOOKS.fire) option($('[data-pick=fire]'), 'fire', o, burstIcon(FIRES[o.id].map((f) => f.core)));
  for (const k of ['sky', 'music']) for (const o of LOOKS[k]) option($(`[data-pick=${k}]`), k, o);
  for (const s of STARTERS) { const b = document.createElement('button'); b.type = 'button'; b.className = 'chip'; b.textContent = s.label; b.dataset.text = s.text; b.addEventListener('click', () => { form.message.value = s.text; edited('message'); }); $('[data-starters]').append(b); }

  /* The little picture beside the form */
  const paint = () => {
    const key = [wish.door, wish.sky, wish.fire].join(); if (key !== drawn) { drawn = key; $('[data-peek]').innerHTML = peek({ door: LOOKS.door.find((d) => d.id === wish.door).color, sky: wish.sky, fire: FIRES[wish.fire].map((f) => f.core) }); }
    $('[data-peek-line]').textContent = firstLine(wish); $('[data-peek-big]').textContent = wish.headline;
  };
  const update = (changed) => { paint(); show(wish, changed); };

  const showError = (name, text) => { const input = form.elements[name]; form.querySelector(`[data-error="${name}"]`).textContent = text; if (text) input.setAttribute('aria-invalid', 'true'); else input.removeAttribute('aria-invalid'); };
  const starters = () => { for (const b of $('[data-starters]').children) b.setAttribute('aria-pressed', String(form.message.value === b.dataset.text)); };
  // Lines nobody has touched are rewritten as the names change, and their boxes show the result.
  const follow = () => { if (!own.has('line')) form.line.value = firstLine({ ...wish, line: '' }); if (!own.has('sign')) form.sign.value = signOff({ ...wish, sign: '' }); };
  const edited = (name) => {
    if (name === 'line' || name === 'sign') { if (form.elements[name].value.trim()) own.add(name); else own.delete(name); }
    const v = clean(name, form.elements[name].value), wrong = v ? problem(name, v) : '';
    if (!wrong) wish[name] = v || (ORIGINAL.includes(name) ? DEFAULT_WISH[name] : ''); // never show something that could not be sent
    if (name === 'sender' || name === 'receiver') follow(); if (name === 'message') starters();
    if (form.elements[name].getAttribute('aria-invalid') || (v && !NEEDED.includes(name))) showError(name, wrong);
    update();
  };
  const fill = () => {
    own.clear(); if (wish.line) own.add('line'); if (wish.sign) own.add('sign');
    for (const k of FIELDS) if (k !== 'email') form.elements[k].value = wish[k]; for (const k of Object.keys(LOOKS)) form.elements[k].value = wish[k];
    FIELDS.forEach((k) => showError(k, '')); follow(); starters(); paint();
  };

  form.addEventListener('focusin', () => { startedAt ||= performance.now(); });
  form.addEventListener('input', ({ target: { name, value } }) => { startedAt ||= performance.now(); if (name === 'email') { if (form.email.getAttribute('aria-invalid')) showError('email', problem('email', clean('email', value))); } else if (FIELDS.includes(name)) edited(name); });
  form.addEventListener('focusout', ({ target: { name, value } }) => { if (!FIELDS.includes(name)) return; if (value.trim()) showError(name, problem(name, clean(name, value))); else if (ORIGINAL.includes(name)) { form.elements[name].value = DEFAULT_WISH[name]; edited(name); } else if (name === 'line' || name === 'sign') follow(); });
  form.addEventListener('change', ({ target: { name, value } }) => { if (!LOOKS[name]) return; wish[name] = value; if (name === 'music') { startSound(); setMusic(value); } update(name); });

  /* Finishing */
  const views = (name) => { root.querySelectorAll('[data-view]').forEach((v) => { v.hidden = v.dataset.view !== name; }); };
  const top = () => root.scrollIntoView({ behavior: reducedMotion ? 'instant' : 'smooth', block: 'start' });
  const loading = (on) => { busy = on; form.classList.toggle('is-loading', on); submit.setAttribute('aria-disabled', on); label.textContent = on ? 'Making your link' : 'Get the link'; };
  // Only says what the sheet has confirmed.
  const report = ({ state, emailed }) => {
    status.textContent = state === 'saved' ? (emailed ? `Now send it to ${sent.receiver}. We’ve emailed the link to ${sent.email} as well.` : `Now send it to ${sent.receiver}. We couldn’t email your copy, so keep the link somewhere safe.`)
      : state === 'unconfigured' ? `Now send it to ${sent.receiver}. Your details weren’t saved and no copy was emailed, so keep the link somewhere safe.`
      : state === 'busy' ? 'You can send it now. We’re receiving a lot of wishes, so your details haven’t been saved yet. Try again in a few minutes.'
      : 'You can send it now, but we couldn’t confirm that your details were saved. Check your connection and try again.';
    status.dataset.state = state === 'saved' ? 'saved' : 'error'; retry.hidden = state === 'saved' || state === 'unconfigured';
  };

  form.addEventListener('submit', async (e) => {
    e.preventDefault(); if (busy) return;
    FIELDS.forEach((f) => { const v = clean(f, form.elements[f].value); showError(f, v || NEEDED.includes(f) ? problem(f, v) : ''); });
    const bad = FIELDS.find((f) => form.elements[f].getAttribute('aria-invalid')); if (bad) { if (more.contains(form.elements[bad])) more.open = true; form.elements[bad].focus(); return; }
    loading(true); const data = { sender: wish.sender, receiver: wish.receiver, email: clean('email', form.email.value), message: wish.message === DEFAULT_WISH.message ? '' : wish.message, contact: form.contact.checked, wish: packWish(wish) };
    try {
      const [result] = await Promise.all([submitLead(data, { website: form.website.value, startedAt }), wait(700)]);
      if (result.state === 'invalid' && FIELDS.includes(result.field)) { showError(result.field, 'We couldn’t accept this. Check it and try again.'); if (more.contains(form.elements[result.field])) more.open = true; form.elements[result.field].focus(); return; }
      sent = { ...data, look: { ...wish }, link: `${SITE_URL || location.origin + location.pathname.replace(/\/(index\.html)?$/, '')}/${wishHash(wish)}` };
      $('[data-result-title]').textContent = `${sent.receiver}’s wish is ready.`; feedback.textContent = '';
      $('[data-whatsapp]').href = `https://wa.me/?text=${encodeURIComponent(`${sent.receiver}, I made you a New Year wish. Turn your sound on and open it here: ${sent.link}`)}`;
      views('result'); report(result); chime(); $('[data-result-title]').focus({ preventScroll: true }); top();
    } finally { loading(false); }
  });
  retry.addEventListener('click', async () => { if (busy) return; busy = true; retry.setAttribute('aria-disabled', 'true'); status.dataset.state = ''; status.textContent = 'Saving your details…'; const { link, look, ...data } = sent; report(await submitLead(data, { startedAt })); busy = false; retry.removeAttribute('aria-disabled'); });

  /* Sending */
  $('[data-copy]').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(sent.link); feedback.textContent = 'Greeting link copied.'; }
    catch { const t = document.createElement('textarea'); t.value = sent.link; t.style.cssText = 'position:fixed;opacity:0'; root.append(t); t.select(); const done = document.execCommand('copy'); t.remove(); feedback.textContent = done ? 'Greeting link copied.' : 'Copying is blocked in this browser. Use Share on WhatsApp instead.'; }
  });
  $('[data-download]').addEventListener('click', async () => {
    try {
      const canvas = await drawCard(sent.look), blob = await new Promise((r) => canvas.toBlob(r, 'image/png')); if (!blob) throw new Error('empty picture');
      const a = document.createElement('a'), slug = sent.receiver.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); a.href = URL.createObjectURL(blob); a.download = `happy-new-year-2027${slug ? `-${slug}` : ''}.png`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); feedback.textContent = 'Greeting card downloaded.';
    } catch (err) { console.error(err); feedback.textContent = 'The card couldn’t be downloaded. Take a screenshot instead.'; }
  });
  const edit = (focus) => { sent = null; startedAt = performance.now(); views('form'); top(); focus.focus({ preventScroll: true }); };
  $('[data-change]').addEventListener('click', () => edit($('#make-title')));
  $('[data-again]').addEventListener('click', () => { wish = { ...wish, receiver: '', line: '', message: DEFAULT_WISH.message }; fill(); update(); edit(form.receiver); });
  $('[data-preview]').addEventListener('click', () => { keep.hidden = false; startSound(); onPreview(); });
  keep.addEventListener('click', () => { keep.hidden = true; $('[data-result-title]').focus({ preventScroll: true }); top(); });
  document.querySelector('[data-to-make]').addEventListener('click', () => { top(); (sent ? $('[data-result-title]') : $('#make-title')).focus({ preventScroll: true }); });
  fill();
}
