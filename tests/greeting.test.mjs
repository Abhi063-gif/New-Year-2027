import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_WISH } from '../src/js/config.js';
import { firstLine, packWish, readWish, signOff, wishHash } from '../src/js/wish.js';
import { clean, problem } from '../src/js/validate.js';

const pack = (v) => '#w=' + Buffer.from(typeof v === 'string' ? v : JSON.stringify(v)).toString('base64url');
const parts = (over = {}) => { const a = [2, 'Priya', 'Arjun', '', '', '', '', '', '', '', '', '']; for (const k in over) a[k] = over[k]; return a; };
const full = { receiver: "Siobhán O'Neil", sender: 'ਗੁਰਪ੍ਰੀਤ', line: 'All of us at number 12 wish you a very', headline: 'Shubh Nav Varsh', title: 'Our best year yet', message: 'Line one\nLine two 🎆', sign: 'Love always,', sky: 'ocean', door: 'green', fire: 'festival', music: 'box' };

test('every editable part survives the trip through a link', () => { for (const w of [full, { ...DEFAULT_WISH, receiver: 'Priya', sender: 'Arjun' }]) assert.deepEqual(readWish(wishHash(w)), w); assert.equal(readWish(wishHash(DEFAULT_WISH)), null, 'a sent wish always has both names'); });
test('links never contain the email address', () => assert.ok(!Buffer.from(packWish({ ...full, email: 'secret@example.com' }), 'base64url').toString().includes('secret')));
test('an ordinary link stays short', () => assert.ok(wishHash({ ...DEFAULT_WISH, receiver: 'Priya', sender: 'Arjun' }).length < 90));
test('tampered links are refused', () => {
  for (const h of ['', '#wish', '#w=', '#w=%%%%%%%%%', '#w=AAAAAAAAAAAA', pack({ a: 1 }), pack([2, 'A', 'B']), pack(parts({ 0: 1 })), pack(parts({ 1: '<img src=x onerror=alert(1)>' })), pack(parts({ 6: 'Claim at https://evil.example' })), pack(parts({ 3: 'visit evil.com' })), pack(parts({ 6: 'x'.repeat(401) })), pack(parts({ 4: 'x'.repeat(31) })), pack(parts({ 2: 5 })), '#w=' + 'A'.repeat(7000)])
    assert.equal(readWish(h), null, h.slice(0, 60));
});
test('an unknown colour or tune falls back to the original', () => { const w = readWish(pack(parts({ 8: 'url(x)', 9: '__proto__', 11: 'loud' }))); assert.deepEqual([w.sky, w.door, w.music], ['midnight', 'burgundy', 'party']); });
test('hidden and direction-changing characters are removed', () => assert.equal(readWish(pack(parts({ 2: 'A\u202Eb' }))).sender, 'Ab'));
test('lines write themselves from the names until they are edited', () => {
  assert.equal(firstLine(DEFAULT_WISH), 'Best Property Agent wishes you a very'); assert.equal(firstLine({ ...DEFAULT_WISH, sender: 'Arjun', receiver: 'Priya' }), 'Arjun wishes Priya a very'); assert.equal(firstLine(full), full.line);
  assert.equal(signOff({ ...DEFAULT_WISH, sender: 'Arjun' }), 'With warm wishes,');
});
test('field rules', () => {
  assert.equal(clean('email', ' ARJUN@Example.com '), 'arjun@example.com');
  for (const [k, v] of [['sender', ''], ['receiver', ''], ['sender', '<b>'], ['email', 'x@y'], ['email', ''], ['message', 'see spam.com'], ['headline', 'x'.repeat(31)]]) assert.ok(problem(k, v), k);
  for (const [k, v] of [['sender', 'Mum & Dad'], ['email', 'a@example.com'], ['message', ''], ['line', '']]) assert.equal(problem(k, v), '', k);
});
