import { CAMPAIGN, REQUEST_TIMEOUT_MS, SHEETS_ENDPOINT } from './config.js';

const MIN_FILL_MS = 2700; // the script treats anything faster than 2.5 seconds as a bot, so quick typists wait out the difference
const newId = () => crypto.randomUUID?.() ?? Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('');
const known = new Map(); // the same details always travel with the same id, so a retry can never add a second row
const saved = new Map();

/**
 * Sends one submission to the Google Apps Script web app.
 * Resolves to 'saved' only when the script answers that this exact submission was recorded.
 * Other results: 'unconfigured', 'busy', 'invalid', 'failed'.
 */
export async function submitLead(data, { website = '', startedAt = 0 } = {}) {
  if (!SHEETS_ENDPOINT) { console.warn('VITE_SHEETS_ENDPOINT is empty, so this submission was not saved. See docs/GOOGLE-SHEETS-SETUP.md'); return { state: 'unconfigured' }; }
  const signature = JSON.stringify(data);
  if (!known.has(signature)) known.set(signature, newId());
  const id = known.get(signature);
  if (saved.has(id)) return { state: 'saved', emailed: saved.get(id) };

  const early = MIN_FILL_MS - (performance.now() - startedAt);
  if (early > 0) await new Promise((r) => setTimeout(r, early));

  const abort = new AbortController(), timer = setTimeout(() => abort.abort(), REQUEST_TIMEOUT_MS);
  try {
    const res = await fetch(SHEETS_ENDPOINT, {
      method: 'POST', redirect: 'follow', credentials: 'omit', signal: abort.signal,
      headers: { 'Content-Type': 'text/plain;charset=utf-8' }, // a "simple" request: Apps Script cannot answer CORS preflights
      body: JSON.stringify({ id, ...data, website, elapsed: Math.round(performance.now() - startedAt), campaign: CAMPAIGN }),
    });
    if (!res.ok) return { state: 'failed' };
    const reply = await res.json();
    if (reply.ok === true && reply.saved === true && reply.id === id) { saved.set(id, reply.emailed === true); return { state: 'saved', emailed: reply.emailed === true }; }
    if (reply.error === 'busy') return { state: 'busy' };
    return { state: reply.error === 'invalid' ? 'invalid' : 'failed', field: reply.field };
  } catch { return { state: 'failed' }; } finally { clearTimeout(timer); }
}
