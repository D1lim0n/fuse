// Переводит описание конкретной игры на русский через Google (endpoint dict-chrome-ex).
// Прогресс по кускам сохраняется в tools/tr_<id>.json, чтобы таймаут не терял работу.
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';

const id = process.argv[2];
const FILE = 'src-tauri/resources/about.json';
const about = JSON.parse(fs.readFileSync(FILE, 'utf8'));
const text = about[id];
if (!text) { console.log('no text for', id); process.exit(1); }
if (/[а-яё]/i.test(text.slice(0, 300))) { console.log('already russian', id); process.exit(0); }

const sleep = ms => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
const tr = (chunk) => {
  for (let a = 0; a < 4; a++) {
    try {
      const o = execFileSync('C:/Windows/System32/curl.exe', ['-s', '--compressed', '--max-time', '25', '-A', 'Mozilla/5.0',
        '--data-urlencode', 'q=' + chunk, 'https://clients5.google.com/translate_a/t?client=dict-chrome-ex&sl=en&tl=ru'],
        { maxBuffer: 1 << 24, timeout: 30000 }).toString();
      const j = JSON.parse(o);
      const t = Array.isArray(j) ? (Array.isArray(j[0]) ? j[0][0] : j[0]) : '';
      if (t && String(t).trim()) return String(t).trim();
      console.log('  empty resp', o.slice(0, 80));
    } catch (e) { console.log('  err', e.message.slice(0, 40)); }
    sleep(1500 * (a + 1));
  }
  return null;
};

const chunks = [];
for (const para of text.split(/\n{2,}/)) {
  const p = para.replace(/\s+/g, ' ').trim();
  if (!p) continue;
  let rest = p;
  while (rest.length > 450) {
    let cut = rest.lastIndexOf('. ', 440);
    if (cut < 150) cut = rest.lastIndexOf(' ', 440);
    if (cut < 120) cut = 440;
    chunks.push(rest.slice(0, cut + 1).trim());
    rest = rest.slice(cut + 1).trim();
  }
  if (rest) chunks.push(rest);
}

const progFile = `tools/tr_${id}.json`;
let out = fs.existsSync(progFile) ? JSON.parse(fs.readFileSync(progFile, 'utf8')) : [];
if (out.length > chunks.length) out = [];
for (let i = out.length; i < chunks.length; i++) {
  const t = tr(chunks[i]);
  if (!t) { console.log('FAILED chunk', i, ':', chunks[i].slice(0, 60)); fs.writeFileSync(progFile, JSON.stringify(out)); process.exit(1); }
  out.push(t);
  fs.writeFileSync(progFile, JSON.stringify(out));
  sleep(250);
}
about[id] = out.join('\n\n');
fs.writeFileSync(FILE, JSON.stringify(about));
try { fs.unlinkSync(progFile); } catch {}
console.log('translated', id, 'chunks', chunks.length, '=>', about[id].slice(0, 140).replace(/\n/g, ' / '));
