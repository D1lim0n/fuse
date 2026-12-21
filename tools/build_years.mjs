// Собирает годы: выхода игры и последнего обновления (по Steam API).
import fs from 'node:fs';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
const run = promisify(execFile);
const CURL = 'C:/Windows/System32/curl.exe';
const curl = async (args, timeout = 90000) => {
  try { const { stdout } = await run(CURL, ['-s', '--max-time', '45', ...args], { maxBuffer: 64 << 20, timeout }); return stdout; }
  catch { return ''; }
};

const rows = fs.readFileSync('src-tauri/resources/catalog.txt', 'utf8').split(/\r?\n/).filter(Boolean);
const ids = [...new Set(rows.map(r => Number(r.split('|')[2] || 0)).filter(Boolean))];
console.log('appids', ids.length);

// Прошлые годы сохраняем: у части старых игр Steam API не отдаёт дату релиза.
const prev = fs.existsSync('src-tauri/resources/years.json')
  ? JSON.parse(fs.readFileSync('src-tauri/resources/years.json', 'utf8')) : {};
const out = {};
let failed = [];
for (let i = 0; i < ids.length; i += 30) {
  const chunk = ids.slice(i, i + 30);
  const input = JSON.stringify({
    ids: chunk.map(appid => ({ appid })),
    context: { language: 'russian', country_code: 'US' },
    data_request: { include_assets: true, include_release: true },
  });
  const raw = await curl(['-G', '--data-urlencode', `input_json=${input}`,
    'https://api.steampowered.com/IStoreBrowseService/GetItems/v1/']);
  let items = [];
  try { items = JSON.parse(raw).response.store_items || []; } catch { console.log('batch fail', i); }
  for (const id of chunk) {
    const it = items.find(x => Number(x.appid ?? x.id) === id);
    if (!it || !it.success) { failed.push(id); continue; }
    const relTs = it.release && Number(it.release.steam_release_date || 0);
    const updTs = it.assets && Number(it.assets.last_modified || 0);
    const relYear = relTs > 0 ? new Date(relTs * 1000).getUTCFullYear() : '';
    const updYear = updTs > 0 ? new Date(updTs * 1000).getUTCFullYear() : '';
    const old = prev[id] || {};
    out[id] = { r: String(relYear || old.r || ''), u: String(updYear || old.u || '') };
  }
  if ((i / 30) % 10 === 0) console.log('batch', i, 'have', Object.keys(out).length);
}
// Второй проход для упавших батчей (сеть).
for (const id of failed.slice()) {
  const input = JSON.stringify({
    ids: [{ appid: id }],
    context: { language: 'russian', country_code: 'US' },
    data_request: { include_assets: true, include_release: true },
  });
  const raw = await curl(['-G', '--data-urlencode', `input_json=${input}`,
    'https://api.steampowered.com/IStoreBrowseService/GetItems/v1/']);
  try {
    const it = (JSON.parse(raw).response.store_items || [])[0];
    if (it && it.success) {
      const relTs = it.release && Number(it.release.steam_release_date || 0);
      const updTs = it.assets && Number(it.assets.last_modified || 0);
      const old = prev[id] || {};
      out[id] = {
        r: relTs > 0 ? String(new Date(relTs * 1000).getUTCFullYear()) : String(old.r || ''),
        u: updTs > 0 ? String(new Date(updTs * 1000).getUTCFullYear()) : String(old.u || ''),
      };
      failed = failed.filter(x => x !== id);
    }
  } catch {}
}
fs.writeFileSync('src-tauri/resources/years.json', JSON.stringify(out));
const noRel = Object.entries(out).filter(([, v]) => !v.r).length;
const noUpd = Object.entries(out).filter(([, v]) => !v.u).length;
console.log('years', Object.keys(out).length, 'failed', failed.length, 'noRel', noRel, 'noUpd', noUpd, failed.slice(0, 10).join(','));
