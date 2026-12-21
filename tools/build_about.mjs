// Полные официальные описания «Об этой игре» из Steam на русском.
// Обычные игры — со страницы магазина (быстро). 18+ игры — через appdetails API
// (страница за возрастным гейтом) с паузой ≥2.1 с, чтобы не ловить 429.
// 18+ игры без русского текста переводятся на русский (Google Translate).
import fs from 'node:fs';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const run = promisify(execFile);
const CURL = 'C:/Windows/System32/curl.exe';
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const curl = async (args, timeout = 40000) => {
  try {
    const { stdout } = await run(CURL, ['-s', '--compressed', '--max-time', '30', '-A', UA, ...args],
      { maxBuffer: 32 << 20, timeout });
    return stdout;
  } catch { return ''; }
};

const OUT = 'src-tauri/resources/about.json';
const prev = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, 'utf8')) : {};
const clean = {};
for (const [k, v] of Object.entries(prev)) if (typeof v === 'string' && v.trim()) clean[k] = v;

const rows = fs.readFileSync('src-tauri/resources/catalog.txt', 'utf8').split(/\r?\n/).filter(Boolean);
const meta = new Map();
for (const r of rows) {
  const [title, genre, appid] = r.split('|');
  const id = Number(appid || 0);
  if (!id) continue;
  const m = meta.get(id) || { title, adult: false };
  m.adult = m.adult || String(genre).includes('18+');
  meta.set(id, m);
}
const ids = [...meta.keys()];

const decode = s => s
  .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
  .replace(/&quot;/g, '"').replace(/&#0?39;|&apos;/g, "'").replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCharCode(parseInt(h, 16)))
  .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
  .replace(/&times;/g, '×').replace(/&mdash;/g, '—').replace(/&ndash;/g, '–').replace(/&hellip;/g, '…')
  .replace(/&rsquo;|&lsquo;/g, "'").replace(/&rdquo;|&ldquo;/g, '"').replace(/&copy;/g, '©').replace(/&reg;/g, '®').replace(/&trade;/g, '™');

const htmlToText = (html) => {
  let s = String(html || '');
  s = s.replace(/<h2[^>]*>\s*Об этой игре\s*<\/h2>/gi, '');
  s = s.replace(/<(script|style|video|iframe|noscript|svg)[\s\S]*?<\/\1>/gi, ' ');
  s = s.replace(/<(img|source|br\s*\/?)[^>]*>/gi, m => (/^<br/i.test(m) ? '\n' : ' '));
  s = s.replace(/<li[^>]*>/gi, '\n• ').replace(/<\/li\s*>/gi, '');
  s = s.replace(/<h[1-6][^>]*>/gi, '\n\n');
  s = s.replace(/<\/h[1-6]\s*>/gi, '\n\n');
  s = s.replace(/<\/(p|div|ul|ol|table)\s*>/gi, '\n\n');
  s = s.replace(/<br\s*\/?>/gi, '\n');
  s = s.replace(/<[^>]+>/g, ' ');
  s = decode(s);
  s = s.replace(/\r/g, '');
  s = s.split('\n').map(l => l.replace(/[ \t\u00a0]+/g, ' ').trim()).join('\n');
  s = s.replace(/\n{3,}/g, '\n\n');
  s = s.replace(/•\s*\n+/g, '');
  return s.trim();
};

const extractDesc = (html) => {
  const i = html.indexOf('<div id="game_area_description"');
  if (i < 0) return '';
  let pos = html.indexOf('>', i) + 1;
  let depth = 1;
  const re = /<div\b[^>]*>|<\/div\s*>/gi;
  re.lastIndex = pos;
  let m;
  while ((m = re.exec(html))) {
    if (m[0][1] === '/') depth--; else depth++;
    if (depth === 0) return htmlToText(html.slice(pos, m.index));
  }
  return '';
};

const cyrRatio = (t) => {
  const cyr = (t.match(/[а-яёА-ЯЁ]/g) || []).length;
  const lat = (t.match(/[A-Za-z]/g) || []).length;
  return (cyr + lat) ? cyr / (cyr + lat) : 1;
};

// --- HTML страница магазина ---
const fetchHtml = async (id) => {
  for (let attempt = 0; attempt < 2; attempt++) {
    const raw = await curl(['-L', '-H', 'Accept-Language: ru-RU,ru;q=0.9',
      `https://store.steampowered.com/app/${id}/?l=russian&cc=US`], 40000);
    if (raw.length > 3000) {
      const text = extractDesc(raw);
      if (text) return text;
      return null; // страница есть, но описания нет (гейт/удалена) → API
    }
    await sleep(1200);
  }
  return null;
};

// --- API (последовательно, с паузой) ---
let lastApi = 0;
const API_GAP = 2150;
const apiFetch = async (id) => {
  for (let attempt = 0; attempt < 8; attempt++) {
    const wait = lastApi + API_GAP - Date.now();
    if (wait > 0) await sleep(wait);
    lastApi = Date.now();
    let lastCode = '';
    let raw = '';
    try {
      const { stdout } = await run(CURL, ['-s', '--compressed', '--max-time', '30', '-A', UA, '-w', '\n%{http_code}',
        `https://store.steampowered.com/api/appdetails?appids=${id}&l=russian&cc=US`],
        { maxBuffer: 16 << 20, timeout: 40000 });
      raw = stdout;
      const nl = raw.lastIndexOf('\n');
      lastCode = raw.slice(nl + 1).trim();
      raw = raw.slice(0, nl);
    } catch {}
    if (lastCode === '429' || raw.trim() === 'null' || lastCode === '400') {
      const cool = 25000 + attempt * 15000;
      console.log('api limit', lastCode, 'id', id, 'cool', Math.round(cool / 1000) + 's');
      await sleep(cool);
      continue;
    }
    try {
      const j = JSON.parse(raw)[String(id)];
      if (j && j.success && j.data) {
        const d = j.data;
        return htmlToText(d.about_the_game || d.detailed_description || '') || htmlToText(d.short_description || '');
      }
      if (j && j.success === false) return ''; // страницы нет
    } catch {}
    if (attempt < 7) await sleep(3000 + attempt * 2000);
  }
  return null;
};

// --- Перевод на русский (только для 18+ не на русском) ---
let lastTr = 0;
const translateChunk = async (text) => {
  for (let attempt = 0; attempt < 5; attempt++) {
    const wait = lastTr + 350 - Date.now();
    if (wait > 0) await sleep(wait);
    lastTr = Date.now();
    const raw = await curl(['--data-urlencode', `q=${text}`,
      'https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=ru&dt=t'], 40000);
    try {
      const j = JSON.parse(raw);
      if (Array.isArray(j) && Array.isArray(j[0])) return j[0].map(x => x[0] || '').join('');
    } catch {}
    await sleep(1500 + attempt * 2500);
  }
  return null;
};

const translate = async (text) => {
  const paras = text.split(/\n{2,}/).map(p => p.trim()).filter(Boolean);
  const chunks = [];
  let cur = '';
  const flush = () => { if (cur) { chunks.push(cur); cur = ''; } };
  for (const p of paras) {
    let t = p;
    while (t.length > 1700) {
      flush();
      let cut = t.lastIndexOf('. ', 1600);
      if (cut < 500) cut = t.lastIndexOf(' ', 1600);
      if (cut < 300) cut = 1600;
      const piece = t.slice(0, cut + 1).trim();
      chunks.push(piece);
      t = t.slice(cut + 1).trim();
    }
    if (!t) continue;
    if ((cur + '\n\n' + t).length > 1700) flush();
    cur = cur ? cur + '\n\n' + t : t;
  }
  flush();
  const out = [];
  for (const c of chunks) {
    const tr = await translateChunk(c);
    if (tr == null) return null;
    out.push(tr.trim());
  }
  return out.join('\n\n');
};

const todo = ids.filter(id => !clean[String(id)]);
const todoAdult = todo.filter(id => meta.get(id).adult);
const todoNormal = todo.filter(id => !meta.get(id).adult);
console.log('total', ids.length, 'have', Object.keys(clean).length, 'todo', todo.length,
  '(normal ' + todoNormal.length + ', adult ' + todoAdult.length + ')');

let saved = Object.keys(clean).length;
const persist = () => fs.writeFileSync(OUT, JSON.stringify(clean));

// Фаза 1: обычные игры по HTML (3 потока) + запасной API-список
const apiQueue = [];
const htmlQueue = todoNormal.slice();
let htmlDone = 0;
const htmlWorker = async () => {
  while (htmlQueue.length) {
    const id = htmlQueue.shift();
    const text = await fetchHtml(id);
    if (text != null && text.length >= 80) {
      clean[String(id)] = text;
      saved++;
    } else if (text != null && text.length > 0) {
      clean[String(id)] = text;
      saved++;
    } else {
      apiQueue.push(id);
    }
    htmlDone++;
    if (htmlDone % 40 === 0) { persist(); console.log('html', htmlDone, '/', todoNormal.length, 'have', saved, 'apiQueue', apiQueue.length); }
    await sleep(120);
  }
};

// API-очередь: сначала 18+, затем добранные обычные
const apiAll = [...todoAdult, ...apiQueue];
const apiWorker = (async () => {
  // ждём, пока HTML-потоки положат отказы в apiQueue
  let processedIndex = 0;
  let idle = 0;
  while (true) {
    let id = null;
    if (processedIndex < todoAdult.length) {
      id = todoAdult[processedIndex++];
    } else if (apiQueue.length) {
      id = apiQueue.shift();
    } else if (htmlQueue.length) {
      idle++;
      await sleep(300);
      continue;
    } else {
      break;
    }
    const text = await apiFetch(id);
    if (text === null) { apiQueue.push(id); if (idle++ > 5) break; console.log('api fail id', id); continue; }
    if (text) { clean[String(id)] = text; saved++; }
    if (saved % 20 === 0) { persist(); console.log('api progress have', saved, '/', ids.length); }
    await sleep(50);
  }
})();

await Promise.all([htmlWorker(), htmlWorker(), htmlWorker(), apiWorker]);
persist();
console.log('fetch phase done. have', Object.keys(clean).length, 'of', ids.length);

// Повтор для пропусков (обычные → HTML, взрослые → API)
const missing = ids.filter(id => !clean[String(id)]);
for (const id of missing) {
  const adult = meta.get(id).adult;
  const text = adult ? await apiFetch(id) : ((await fetchHtml(id)) || await apiFetch(id));
  if (text) { clean[String(id)] = text; persist(); }
}
const stillMissing = ids.filter(id => !clean[String(id)]);
console.log('after retry missing', stillMissing.length, stillMissing.slice(0, 20).join(','));

// Фаза 2: перевод 18+ не на русском
persist();
const trList = ids.filter(id => meta.get(id).adult && clean[String(id)] && cyrRatio(clean[String(id)]) < 0.25);
console.log('adult to translate', trList.length, 'of', ids.filter(id => meta.get(id).adult).length);
let translated = 0, trFailed = [];
for (const id of trList) {
  const tr = await translate(clean[String(id)]);
  if (tr) { clean[String(id)] = tr; translated++; if (translated % 5 === 0) { persist(); console.log('translated', translated, '/', trList.length); } }
  else { trFailed.push(id); console.log('translate failed id', id); }
  await sleep(150);
}
persist();
const nonRuLeft = ids.filter(id => meta.get(id).adult && clean[String(id)] && cyrRatio(clean[String(id)]) < 0.25);
console.log('DONE withText', Object.keys(clean).length, 'of', ids.length,
  'translated', translated, 'trFailed', trFailed.length, 'nonRuAdultLeft', nonRuLeft.length,
  'size KB', Math.round(fs.statSync(OUT).size / 1024));
if (trFailed.length) console.log('trFailed ids:', trFailed.join(','));
if (stillMissing.length) console.log('noText ids:', stillMissing.join(','));
