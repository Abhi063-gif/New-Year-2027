// Everything a campaign manager may need to change lives here or in .env
const env = import.meta.env ?? {}; // the unit tests load this file outside Vite
export const SHEETS_ENDPOINT = (env.VITE_SHEETS_ENDPOINT || '').trim();
export const SITE_URL = (env.VITE_SITE_URL || '').trim().replace(/\/+$/, '');
export const CAMPAIGN = 'New Year 2027';
export const REQUEST_TIMEOUT_MS = 20000;

// The wish visitors see before anyone changes it. Every line of it can be edited on the site.
export const DEFAULT_WISH = {
  receiver: '', sender: '',
  line: '',                       // blank means it is written from the names, see firstLine() in wish.js
  headline: 'Happy New Year',
  title: 'A New Year. A New Chapter.',
  message: 'Every new year brings new dreams, new opportunities and new possibilities.\nMay 2027 open doors to happiness, prosperity and countless beautiful memories.\nHere’s to finding new beginnings and making every moment feel like home.',
  sign: '',                       // blank means "Happy New Year," from the company or "With warm wishes," from a person
  sky: 'midnight', door: 'burgundy', fire: 'gold', music: 'party',
};

export const LOOKS = {
  sky: [{ id: 'midnight', name: 'Midnight', color: '#1a1436' }, { id: 'rose', name: 'Rose dusk', color: '#8a1440' }, { id: 'ocean', name: 'Harbour blue', color: '#0f4268' }],
  door: [{ id: 'burgundy', name: 'Burgundy', color: '#b30e4c' }, { id: 'gold', name: 'Gold', color: '#d9a441' }, { id: 'green', name: 'Gum green', color: '#1f6b55' }, { id: 'blue', name: 'Bondi blue', color: '#1d5fd6' }],
  fire: [{ id: 'gold', name: 'Gold' }, { id: 'rose', name: 'Pink and gold' }, { id: 'festival', name: 'Every colour' }, { id: 'silver', name: 'Silver' }],
  music: [{ id: 'party', name: 'Celebration' }, { id: 'box', name: 'Music box' }, { id: 'none', name: 'No music' }],
};

// Ideas offered beside the message. Each can be edited after it is chosen.
export const STARTERS = [
  { label: 'For family', text: 'Wherever we all end up this year, home is still wherever you are. Happy New Year, with all my love.' },
  { label: 'For a friend', text: 'Thank you for being the person I can always call. Here’s to more long dinners and fewer excuses in 2027.' },
  { label: 'After a hard year', text: 'Last year asked a lot of you. I hope this one is gentler, and I’ll be here for all of it.' },
  { label: 'For a new home', text: 'Your first New Year in the new place. May it fill up with noise, visitors and far too many cushions.' },
];
