// Короткие описания и даты выхода из Steam (русский язык, cc=US: из RU каталог скрыт).
import fs from 'node:fs';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const run = promisify(execFile);
const CURL = 'C:/Windows/System32/curl.exe';
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36';
const curl = async (args, timeout = 60000) => {
  try { const { stdout } = await run(CURL, ['-s', '-A', UA, ...args], { maxBuffer: 64 << 20, timeout }); return stdout; }
  catch { return ''; }
};

const FILE = 'src-tauri/resources/descriptions.json';
const prev = fs.existsSync(FILE) ? JSON.parse(fs.readFileSync(FILE, 'utf8')) : {};
const rows = fs.readFileSync('src-tauri/resources/catalog.txt', 'utf8').split(/\r?\n/).filter(Boolean);
const all = [...new Set(rows.map(r => Number(r.split('|')[2] || 0)).filter(Boolean))];
const ids = all.filter(id => !prev[id] || (!prev[id].d && !prev[id].r));
console.log('ids', all.length, 'to fetch', ids.length);

const out = { ...prev };
let ok = 0;
for (let i = 0; i < ids.length; i += 30) {
  const chunk = ids.slice(i, i + 30);
  const input = JSON.stringify({
    ids: chunk.map(appid => ({ appid })),
    context: { language: 'russian', country_code: 'US' },
    data_request: { include_basic_info: true, include_release: true },
  });
  const raw = await curl(['-G', '--data-urlencode', `input_json=${input}`,
    'https://api.steampowered.com/IStoreBrowseService/GetItems/v1/']);
  try {
    const items = JSON.parse(raw).response.store_items || [];
    for (const it of items) {
      const id = Number(it.appid ?? it.id);
      const bi = it.basic_info || {};
      const desc = (bi.short_description || '').trim();
      const rel = it.release && it.release.steam_release_date
        ? new Date(it.release.steam_release_date * 1000).toISOString().slice(0, 10)
        : '';
      if (id && (desc || rel)) { out[id] = { d: desc, r: rel }; ok++; }
    }
  } catch { console.log('fail batch', i); }
  if (i % 150 === 0) console.log('batch', i, 'ok', ok);
}
fs.writeFileSync(FILE, JSON.stringify(out));
console.log('added', ok, 'total', Object.keys(out).length,
  'size KB', Math.round(fs.statSync(FILE).size / 1024));
