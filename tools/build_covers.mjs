// Собирает точные URL обложек из Steam API (пути с хешем — обычные прямые ссылки 404).
import fs from 'node:fs';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const run = promisify(execFile);
const CURL = 'C:/Windows/System32/curl.exe';
const curl = async (args, timeout = 90000) => {
  try { const { stdout } = await run(CURL, ['-s', ...args], { maxBuffer: 64 << 20, timeout }); return stdout; }
  catch { return ''; }
};

const rows = fs.readFileSync('src-tauri/resources/catalog.txt', 'utf8').split(/\r?\n/).filter(Boolean);
const ids = [...new Set(rows.map(r => Number(r.split('|')[2] || 0)).filter(Boolean))];
console.log('appids', ids.length);

const out = {};
const missing = [];
for (let i = 0; i < ids.length; i += 30) {
  const chunk = ids.slice(i, i + 30);
  const input = JSON.stringify({
    ids: chunk.map(appid => ({ appid })),
    context: { language: 'russian', country_code: 'US' },
    data_request: { include_assets: true },
  });
  const raw = await curl(['-G', '--data-urlencode', `input_json=${input}`,
    'https://api.steampowered.com/IStoreBrowseService/GetItems/v1/']);
  let items = [];
  try { items = JSON.parse(raw).response.store_items || []; } catch { console.log('batch fail', i); }
  for (const id of chunk) {
    const it = items.find(x => Number(x.appid ?? x.id) === id);
    const a = it && it.assets;
    if (!a) { missing.push(id); continue; }
    const fmt = a.asset_url_format || `steam/apps/${id}/\${FILENAME}`;
    const url = (f) => f ? `https://shared.akamai.steamstatic.com/store_item_assets/${fmt.replace('${FILENAME}', f)}` : '';
    const c = url(a.library_capsule || a.main_capsule || a.header);
    const h = url(a.library_hero || a.hero_capsule);
    if (c) out[id] = { c, h };
    else missing.push(id);
  }
  console.log('batch', i, 'have', Object.keys(out).length);
}
fs.writeFileSync('src-tauri/resources/covers.json', JSON.stringify(out));
console.log('covers', Object.keys(out).length, 'missing', missing.length, missing.join(','));
