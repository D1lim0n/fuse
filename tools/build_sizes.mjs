// Размер игры на диске (ГБ) из системных требований Steam.
// Обычные игры — со страницы магазина (быстро, без лимитов), 18+ и остальные —
// через appdetails с паузами, чтобы не ловить 429.
import fs from 'node:fs';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const run = promisify(execFile);
const CURL = 'C:/Windows/System32/curl.exe';
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36';
const OUT = 'src-tauri/resources/sizes.json';
const prev = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, 'utf8')) : {};
const sleep = ms => new Promise(r => setTimeout(r, ms));

const SIZE_RE = /(?:Место на диске|Свободное место|Storage|Hard Drive|Hard disk space|Жесткий диск|Дисковое пространство)[^0-9]{0,24}([0-9]+(?:[.,][0-9]+)?)\s*(GB|ГБ|MB|МБ)/i;
const parseSize = (html) => {
  const plain = String(html || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  const m = plain.match(SIZE_RE);
  if (!m) return 0;
  let n = Number(m[1].replace(',', '.'));
  if (!isFinite(n) || n <= 0) return 0;
  if (/MB|МБ/i.test(m[2])) n = n / 1024;
  return Math.round(n * 10) / 10;
};

const curl = async (args) => {
  try {
    const { stdout } = await run(CURL, ['-s', '--compressed', '--max-time', '30', '-A', UA, '-w', '\n@@%{http_code}', ...args],
      { maxBuffer: 64 << 20, timeout: 40000 });
    const i = stdout.lastIndexOf('@@');
    return { code: stdout.slice(i + 2).trim(), body: stdout.slice(0, i) };
  } catch { return { code: '000', body: '' }; }
};

const fromHtml = async (id) => {
  const { code, body } = await curl(['-L', '-H', 'Accept-Language: ru-RU,ru;q=0.9',
    `https://store.steampowered.com/app/${id}/?l=russian&cc=US`]);
  if (code !== '200' || body.length < 3000) return 0;
  return parseSize(body);
};

let coolUntil = Date.now();
const fromApi = async (id) => {
  for (let a = 0; a < 12; a++) {
    const wait = Math.max(coolUntil, 0) - Date.now();
    if (wait > 0) await sleep(wait);
    const { code, body } = await curl([`https://store.steampowered.com/api/appdetails?appids=${id}&l=russian&cc=US`]);
    coolUntil = Date.now() + 1500;
    if (code === '429' || code === '403' || code === '000') {
      coolUntil = Date.now() + 15000 + a * 8000;
      console.log('throttle', id, code, Math.round((coolUntil - Date.now()) / 1000) + 's');
      continue;
    }
    const t = body.trim();
    if (!t || t === 'null' || t.startsWith('<')) { await sleep(2000); continue; }
    try {
      const j = JSON.parse(t)[String(id)];
      if (!j || !j.success || !j.data) return -1;
      const req = j.data.pc_requirements || {};
      return parseSize(`${req.minimum || ''} ${req.recommended || ''}`) || -1;
    } catch { await sleep(2000); }
  }
  return 0;
};

const rows = fs.readFileSync('src-tauri/resources/catalog.txt', 'utf8').split(/\r?\n/).filter(Boolean);
const ids = [...new Set(rows.map(r => Number(r.split('|')[2] || 0)).filter(Boolean))];
const adult = new Set();
for (const r of rows) {
  const [, genre, appid] = r.split('|');
  if (String(genre).includes('18+')) adult.add(Number(appid));
}
const todo = ids.filter(id => !(String(id) in prev));
console.log('ids', ids.length, 'have', Object.keys(prev).length, 'todo', todo.length);

const save = () => fs.writeFileSync(OUT, JSON.stringify(prev));
const htmlQueue = todo.filter(id => !adult.has(id)).slice();
const apiQueue = todo.filter(id => adult.has(id)).slice();
let done = 0, empty = 0; const failed = [];

const htmlWorker = async () => {
  while (htmlQueue.length) {
    const id = htmlQueue.shift();
    const gb = await fromHtml(id);
    if (gb > 0) prev[String(id)] = gb;
    else if (gb === 0) apiQueue.push(id);
    done++;
    if (done % 25 === 0) { save(); console.log('html done', done, '/', todo.length, 'have', Object.keys(prev).length, 'apiQueue', apiQueue.length); }
    await sleep(120);
  }
};

const apiWorker = async () => {
  while (apiQueue.length || htmlQueue.length) {
    if (!apiQueue.length) { await sleep(400); continue; }
    const id = apiQueue.shift();
    const gb = await fromApi(id);
    if (gb === 0) { failed.push(id); continue; }
    if (gb > 0) prev[String(id)] = gb; else empty++;
    if (Object.keys(prev).length % 20 === 0) { save(); console.log('api have', Object.keys(prev).length, 'failed', failed.length); }
  }
};

await Promise.all([htmlWorker(), htmlWorker(), htmlWorker(), htmlWorker(), apiWorker()]);
save();
const noSize = ids.filter(id => !(prev[String(id)] > 0));
console.log('DONE sizes', ids.length - noSize.length, 'of', ids.length, 'noSize', noSize.length, 'failed', failed.length,
  'size KB', Math.round(fs.statSync(OUT).size / 1024));
if (noSize.length) console.log('noSize ids:', noSize.join(','));
