// Runs the real google-apps-script/Code.gs on this computer against an in-memory sheet, answering the way Google does
// (a 302 to a second address, readable from any site). Used by the tests and for trying the form before deploying.
//   node tools/apps-script-emulator.mjs        then set VITE_SHEETS_ENDPOINT=http://localhost:5299/exec in .env.local
import fs from 'node:fs';
import http from 'node:http';
import vm from 'node:vm';
import { randomUUID } from 'node:crypto';
import { pathToFileURL } from 'node:url';

export function createScript({ now = () => Date.now(), siteUrl = '', mailWorks = true } = {}) {
  const sheets = new Map(), cache = new Map(), mail = [];
  const makeSheet = () => { const rows = []; return { rows, appendRow: (r) => rows.push(r), getLastRow: () => rows.length, setFrozenRows() {} }; };
  const FakeDate = class extends Date { constructor(...a) { a.length ? super(...a) : super(now()); } static now() { return now(); } };
  const context = vm.createContext({
    console, Date: FakeDate,
    SpreadsheetApp: { flush() {}, getActiveSpreadsheet: () => ({ getSheetByName: (n) => sheets.get(n) ?? null, insertSheet: (n) => { sheets.set(n, makeSheet()); return sheets.get(n); } }) },
    LockService: { getScriptLock: () => ({ tryLock: () => true, releaseLock() {} }) },
    CacheService: { getScriptCache: () => ({ get: (k) => { const v = cache.get(k); return v && v.until > now() ? v.value : null; }, put: (k, value, s) => { if (k.length > 250) throw new Error('Cache key too long'); cache.set(k, { value, until: now() + s * 1000 }); } }) },
    MailApp: { getRemainingDailyQuota: () => 100, sendEmail: (m) => { if (!mailWorks) throw new Error('mail is down'); mail.push(m); } }, // nothing is ever really sent
    Utilities: { Charset: { UTF_8: 'utf8' }, base64DecodeWebSafe: (t) => { if (t.length % 4) throw new Error('Could not decode string.'); return Buffer.from(t, 'base64url'); }, newBlob: (bytes) => ({ getDataAsString: () => Buffer.from(bytes).toString('utf8') }) },
    ContentService: { MimeType: { JSON: 'application/json' }, createTextOutput: (text) => ({ text, setMimeType() { return this; } }) },
  });
  vm.runInContext(fs.readFileSync(new URL('../google-apps-script/Code.gs', import.meta.url), 'utf8').replace("var SITE_URL = ''", `var SITE_URL = '${siteUrl}'`), context);
  return {
    mail,
    post: (contents) => JSON.parse(context.doPost({ postData: { contents: typeof contents === 'string' ? contents : JSON.stringify(contents) } }).text),
    get: () => JSON.parse(context.doGet().text),
    rows: () => sheets.get('Wishes')?.rows ?? [],
  };
}

export function serve({ port = 5299, delay = 700 } = {}) {
  const script = createScript({ siteUrl: 'http://localhost:5227' }), replies = new Map(); let mode = 'ok', posts = 0;
  const server = http.createServer(async (req, res) => {
    const url = new URL(req.url, `http://localhost:${port}`), open = { 'Access-Control-Allow-Origin': '*' };
    if (url.pathname === '/mode') { mode = url.searchParams.get('set'); res.writeHead(200, open).end(mode); return; }
    if (url.pathname === '/rows') { res.writeHead(200, { ...open, 'Content-Type': 'application/json' }).end(JSON.stringify({ posts, rows: script.rows(), mail: script.mail })); return; }
    if (url.pathname === '/echo') { res.writeHead(200, { ...open, 'Content-Type': 'application/json' }).end(replies.get(url.searchParams.get('k')) ?? '{}'); return; }
    if (req.method === 'OPTIONS') { res.writeHead(405).end(); return; } // Google does not answer preflights either
    let body = ''; for await (const c of req) body += c;
    await new Promise((r) => setTimeout(r, delay));
    if (req.method === 'POST') posts++;
    if (mode === 'down') { res.writeHead(500).end('error'); return; }
    if (mode === 'html') { res.writeHead(200, { ...open, 'Content-Type': 'text/html' }).end('<html>Sign in</html>'); return; }
    if (mode === 'lost') { script.post(body); req.socket.destroy(); return; } // saved, but the answer never arrives
    const key = randomUUID(); replies.set(key, JSON.stringify(req.method === 'POST' ? script.post(body) : script.get()));
    res.writeHead(302, { ...open, Location: `http://localhost:${port}/echo?k=${key}` }).end();
  });
  return new Promise((ok) => server.listen(port, () => ok(server)));
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) { await serve(); console.log('Apps Script emulator on http://localhost:5299/exec  (rows: http://localhost:5299/rows)'); }
