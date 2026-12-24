import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { packWish, readWish } from '../src/js/wish.js';
import { DEFAULT_WISH } from '../src/js/config.js';
import { createScript } from '../tools/apps-script-emulator.mjs';

const wish = (over = {}) => ({ id: randomUUID(), sender: 'Arjun', receiver: 'Priya', email: 'arjun@example.com', message: 'Happy New Year!', website: '', elapsed: 9000, campaign: 'New Year 2027', ...over });

test('a valid wish becomes one row with the requested columns', () => {
  const s = createScript(), w = wish();
  assert.deepEqual(s.post(w), { ok: true, saved: true, id: w.id, emailed: false });
  const [head, row] = s.rows();
  assert.deepEqual([...head], ['Timestamp', 'Sender Name', 'Receiver Name', 'Sender Email', 'Personalised Message', 'Campaign Source', 'Asked To Be Contacted']);
  assert.ok(!Number.isNaN(row[0].getTime()));
  assert.deepEqual([...row].slice(1), ['Arjun', 'Priya', 'arjun@example.com', 'Happy New Year!', 'New Year 2027', 'No']);
});
test('contact is only recorded as wanted when the box was ticked', () => {
  const s = createScript(), last = () => s.rows().at(-1)[6];
  s.post(wish({ contact: true })); assert.equal(last(), 'Yes');
  for (const contact of [undefined, false, 'true', 1, {}]) { s.post(wish({ contact })); assert.equal(last(), 'No', String(contact)); }
});
test('the emailed copy goes only to the sender and opens the same card', () => {
  const card = { ...DEFAULT_WISH, sender: 'ਗੁਰਪ੍ਰੀਤ', receiver: 'Priya', message: 'See you soon 🎆', door: 'blue' }, s = createScript({ siteUrl: 'https://ny.example' }), w = wish({ sender: card.sender, message: card.message, wish: packWish(card) });
  assert.equal(s.post(w).emailed, true); assert.equal(s.post(w).emailed, true); assert.equal(s.mail.length, 1, 'a retry does not email twice');
  const [m] = s.mail; assert.equal(m.to, 'arjun@example.com'); assert.ok(!m.cc && !m.bcc);
  assert.deepEqual(readWish(/#w=\S+/.exec(m.body)[0]), card);
  assert.ok(!m.body.includes('See you soon'), 'the message itself is not put in the email');
  const plain = packWish({ ...DEFAULT_WISH, sender: 'Arjun', receiver: 'Priya' }); for (let i = 0; i < 6; i++) assert.equal(s.post(wish({ wish: plain })).saved, true); assert.equal(s.mail.length, 5, 'copies are capped');
});
test('the script never emails a link it cannot vouch for', () => {
  const s = createScript({ siteUrl: 'https://ny.example' }), raw = (v) => Buffer.from(JSON.stringify(v)).toString('base64url'), rest = ['', '', '', '', '', '', '', '', ''];
  for (const bad of [undefined, '', 'x\n\nhttps://evil.example', 5, 'AAAAAAAAAAAA', raw([2, 'Someone', 'Else', ...rest]), raw([2, 'Priya', 'Arjun', 'Claim at www.evil.com', ...rest.slice(1)]), raw([2, 'Priya', 'Arjun', 'x'.repeat(401), ...rest.slice(1)]), raw([1, 'Priya', 'Arjun', ...rest]), raw({ a: 1 }), 'A'.repeat(6001)]) {
    const r = s.post(wish({ wish: bad })); assert.equal(r.saved, true, 'the wish is still saved'); assert.equal(r.emailed, false, String(bad).slice(0, 40));
  }
  assert.equal(s.mail.length, 0);
});
test('a failed email never loses the wish', () => {
  const s = createScript({ siteUrl: 'https://ny.example', mailWorks: false }), r = s.post(wish({ wish: packWish({ ...DEFAULT_WISH, sender: 'Arjun', receiver: 'Priya' }) })); assert.equal(r.saved, true); assert.equal(r.emailed, false); assert.equal(s.rows().length, 2);
});
test('retrying the same submission confirms it without a second row', () => {
  const s = createScript(), w = wish(); s.post(w);
  assert.equal(s.post(w).duplicate, true); assert.equal(s.rows().length, 2);
});
test('bots are turned away and nothing is stored', () => {
  const s = createScript();
  assert.equal(s.post(wish({ website: 'http://spam.example' })).ok, false);
  assert.equal(s.post(wish({ elapsed: 300 })).ok, false);
  assert.equal(s.post(wish({ elapsed: undefined })).ok, false);
  assert.equal(s.rows().length, 0);
});
test('bad fields are rejected by name', () => {
  const s = createScript();
  for (const [field, value] of [['sender', ''], ['sender', '<b>x</b>'], ['receiver', 'a'.repeat(41)], ['email', 'nope'], ['email', 'a@b'], ['email', 'a..b@example.com'], ['message', 'x'.repeat(401)], ['message', 'Win at www.spam.com']])
    assert.equal(s.post(wish({ [field]: value })).field, field, `${field}=${value}`);
  for (const body of ['', 'not json', 'null', '5', 'x'.repeat(9001)]) assert.equal(s.post(body).ok, false);
  assert.equal(s.rows().length, 0);
});
test('spreadsheet formulas are stored as text', () => {
  const s = createScript(); s.post(wish({ message: '=IMPORTXML("x")' })); s.post(wish({ message: '+61 calling' }));
  assert.equal(s.rows()[1][4], '\'=IMPORTXML("x")'); assert.equal(s.rows()[2][4], "'+61 calling");
});
test('names in other scripts are welcome', () => {
  const s = createScript(); for (const n of ['ਪ੍ਰੀਤ ਸਿੰਘ', 'प्रिया', '李娜', "Siobhán O'Neil", 'Mum & Dad']) assert.equal(s.post(wish({ receiver: n })).ok, true, n);
});
test('one address and the whole site are both rate limited, then recover', () => {
  let t = 1.8e12; const s = createScript({ now: () => t });
  for (let i = 0; i < 12; i++) assert.equal(s.post(wish()).ok, true);
  assert.equal(s.post(wish()).error, 'busy');
  t += 3601e3; assert.equal(s.post(wish()).ok, true);
  for (let i = 0; i < 59; i++) assert.equal(s.post(wish({ email: `a${i}@example.com` })).ok, true);
  assert.equal(s.post(wish({ email: 'late@example.com' })).error, 'busy');
});
