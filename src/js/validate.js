// Rules for everything a visitor can type. The same rules for names, email and message run again in google-apps-script/Code.gs.
export const LIMITS = { sender: 40, receiver: 40, email: 254, line: 70, headline: 30, title: 50, message: 400, sign: 30 };

const INVISIBLE = /[\u0000-\u0009\u000b-\u001f\u007f-\u009f\u200b\u200e\u200f\u202a-\u202e\u2060-\u2069\ufeff]/g; // keeps newlines and the joiners Indic scripts need
const NAME = /^[\p{L}\p{M}][\p{L}\p{M}\p{N}\u200c\u200d .,'’&()-]*$/u;
const EMAIL = /^[a-z0-9][a-z0-9._%+'-]*@[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)*\.[a-z]{2,}$/i;
const LINK = /https?:|www\.|\/\/|\b[a-z0-9-]+\.(?:com|net|org|au|io|co|me|info|biz|ru|cn|xyz|top|link|ly|app|site|online|shop)\b/i;

export const cleanLine = (v) => String(v ?? '').normalize('NFC').replace(INVISIBLE, '').replace(/\s+/g, ' ').trim();
export const cleanText = (v) => String(v ?? '').normalize('NFC').replace(/\r\n?/g, '\n').replace(INVISIBLE, '').replace(/[^\S\n]+/g, ' ').replace(/ ?\n ?/g, '\n').replace(/\n{2,}/g, '\n').trim();
export const clean = (field, v) => (field === 'message' ? cleanText(v) : field === 'email' ? cleanLine(v).toLowerCase() : cleanLine(v));

/** Returns a sentence saying what to fix, or an empty string. Blank text fields are fine: the original words are used. */
export function problem(field, value) {
  if (field === 'email') return !value ? 'Enter your email address.' : value.length > LIMITS.email || value.includes('..') || !EMAIL.test(value) ? 'Enter a full email address, like name@example.com.' : '';
  if (field === 'sender' || field === 'receiver') {
    if (!value) return field === 'sender' ? 'Enter your name so they know who it’s from.' : 'Enter the name of the person you’re wishing.';
    if (value.length > LIMITS[field]) return `Keep the name to ${LIMITS[field]} characters or fewer.`;
    return LINK.test(value) || !NAME.test(value) ? 'Use letters, spaces and simple punctuation only.' : '';
  }
  if (value.length > LIMITS[field]) return `Keep this to ${LIMITS[field]} characters or fewer.`;
  return LINK.test(value) ? 'Links can’t be added to a wish. Remove the web address to continue.' : '';
}
