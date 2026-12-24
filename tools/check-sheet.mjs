// Sends one clearly labelled test row to a deployed Apps Script web app, then repeats it to check duplicates are ignored.
//   npm run check-sheet -- https://script.google.com/macros/s/.../exec
import { randomUUID } from 'node:crypto';
const url = process.argv[2];
if (!/^https?:\/\/.+\/exec$/.test(url ?? '')) { console.error('Give the web app URL that ends in /exec.'); process.exit(1); }
const body = JSON.stringify({ id: randomUUID(), sender: 'Setup Test', receiver: 'Setup Test', email: 'setup-test@example.com', message: 'Test row. Safe to delete.', website: '', elapsed: 9999, campaign: 'New Year 2027' });
const send = async () => {
  const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body, signal: AbortSignal.timeout(25000) });
  const text = await res.text();
  try { return JSON.parse(text); } catch { throw new Error('The answer was not from the script. Set "Who has access" to Anyone and deploy again.'); }
};
try {
  const first = await send(); if (!first.saved) throw new Error(`The script refused the test row: ${JSON.stringify(first)}`);
  console.log('Saved: a "Setup Test" row is now in your sheet.');
  const second = await send(); if (!second.duplicate) throw new Error('The same row was accepted twice.');
  console.log('Duplicates: ignored, as expected.\nEverything works. You can delete the test row.');
} catch (err) { console.error(err.message); process.exit(1); }
