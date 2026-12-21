// Проверяет текущий статус выхода игр, которые в приложении выглядели невышедшими
// (нет года выхода или дата в будущем), и обновляет years.json/descriptions.json.
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36';
const yearsFile = 'src-tauri/resources/years.json';
const descFile = 'src-tauri/resources/descriptions.json';
const years = JSON.parse(fs.readFileSync(yearsFile, 'utf8'));
const desc = JSON.parse(fs.readFileSync(descFile, 'utf8'));

const ids = process.argv.slice(2);
const sleep = ms => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
const MONTHS = { янв: 1, фев: 2, мар: 3, апр: 4, ма: 5, мая: 5, июн: 6, июл: 7, авг: 8, сен: 9, окт: 10, ноя: 11, дек: 12 };

for (const id of ids) {
  let d = null;
  for (let a = 0; a < 5 && !d; a++) {
    try {
      const o = execFileSync('C:/Windows/System32/curl.exe', ['-s', '--compressed', '--max-time', '30', '-A', UA,
        `https://store.steampowered.com/api/appdetails?appids=${id}&l=russian&cc=US`], { maxBuffer: 32 << 20 }).toString().trim();
      if (!o || o === 'null' || o.startsWith('<')) { sleep(10000 + a * 5000); continue; }
      const j = JSON.parse(o)[id];
      if (j && j.success && j.data) d = j.data;
    } catch { sleep(4000); }
  }
  if (!d) { console.log(id, 'FETCH FAIL'); continue; }

  const rd = d.release_date || {};
  const dateStr = rd.date || '';
  let iso = '';
  const m = dateStr.match(/^(\d{1,2})\s+([а-яa-z]+)\.?,?\s+(\d{4})/i);
  if (m) {
    const mo = MONTHS[m[2].toLowerCase().slice(0, 3)] || 0;
    if (mo) iso = `${m[3]}-${String(mo).padStart(2, '0')}-${String(m[1]).padStart(2, '0')}`;
  } else if (/^\d{1,2}\s+[A-Z][a-z]+,?\s+\d{4}/.test(dateStr)) {
    const p = new Date(dateStr);
    if (!isNaN(p)) iso = p.toISOString().slice(0, 10);
  } else if (/^\d{4}$/.test(dateStr)) iso = `${dateStr}-01-01`;

  const released = !rd.coming_soon && iso && iso <= new Date().toISOString().slice(0, 10);
  const year = released ? iso.slice(0, 4) : '';
  const old = years[id] || {};
  const cur = desc[id] || {};
  const changed = (year || '') !== (old.r || '') || (iso || '') !== (cur.r || '');
  if (released && iso) {
    years[id] = { r: year, u: old.u || year };
    desc[id] = { d: cur.d || (d.short_description || ''), r: iso };
  }
  console.log(id, '|', d.name, '|', rd.coming_soon ? 'COMING SOON' : 'RELEASED', '|', dateStr, '=>', iso || '(none)', changed ? 'UPDATED' : 'ok');
  if (released && !cur.d) console.log('   (no short description)');
  sleep(2400);
}

fs.writeFileSync(yearsFile, JSON.stringify(years));
fs.writeFileSync(descFile, JSON.stringify(desc));
console.log('saved');
