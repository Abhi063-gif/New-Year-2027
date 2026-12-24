import { DEFAULT_WISH, LOOKS } from './config.js';
import { clean, problem } from './validate.js';

// A wish travels in the part of the link after "#", which browsers never send to a server.
// It holds the names, the words and the look. The sender's email is never put in a link.
const TEXT = ['receiver', 'sender', 'line', 'headline', 'title', 'message', 'sign'], LOOK = ['sky', 'door', 'fire', 'music'];

export function packWish(wish) {
  // Anything left as it was is stored as a blank, which keeps links short.
  const bytes = new TextEncoder().encode(JSON.stringify([2, ...[...TEXT, ...LOOK].map((k) => (wish[k] === DEFAULT_WISH[k] ? '' : wish[k] ?? ''))]));
  let binary = ''; for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
export const wishHash = (wish) => `#w=${packWish(wish)}`;
export const looksLikeWish = (hash) => (hash || '').startsWith('#w=');

/** Returns a clean wish, or null for a link that is damaged, tampered with or against the rules. */
export function readWish(hash) {
  const match = /^#w=([A-Za-z0-9_-]{8,6000})$/.exec(hash || ''); if (!match) return null;
  try {
    const bytes = Uint8Array.from(atob(match[1].replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
    const data = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
    if (!Array.isArray(data) || data.length !== 12 || data[0] !== 2 || data.slice(1).some((v) => typeof v !== 'string')) return null;
    const wish = {};
    TEXT.forEach((k, i) => { wish[k] = clean(k, data[i + 1]) || DEFAULT_WISH[k]; });
    LOOK.forEach((k, i) => { wish[k] = LOOKS[k].some((o) => o.id === data[i + 8]) ? data[i + 8] : DEFAULT_WISH[k]; });
    return TEXT.some((k) => problem(k, wish[k])) ? null : wish;
  } catch { return null; }
}

// Lines that write themselves from the names until someone edits them.
export const firstLine = ({ line, sender, receiver }) => line || (sender ? `${sender} wishes ${receiver || 'you'} a very` : receiver ? `${receiver}, Best Property Agent wishes you a very` : 'Best Property Agent wishes you a very');
export const signOff = ({ sign, sender }) => sign || (sender ? 'With warm wishes,' : 'Happy New Year,');
export const signature = ({ sender }) => sender || 'from all of us at Best Property Agent';
