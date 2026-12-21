// Убирает дубли по appid (издания одной игры) и исправляет чужие appid.
import fs from 'node:fs';

const FILE = 'src-tauri/resources/catalog.txt';
let rows = fs.readFileSync(FILE, 'utf8').split(/\r?\n/).filter(Boolean);

// Настоящие разные игры, которым ошибочно достался appid соседа.
const FIX = {
  'Half-Life 2: Episode Two': '420',
  'Black Mesa: Blue Shift': '130',
  'Street Fighter V': '310950',
  'Knights of the Old Republic II': '208580',
};

rows = rows.map(r => {
  const p = r.split('|');
  if (FIX[p[0]]) { console.log('fix appid', p[0], p[2], '->', FIX[p[0]]); p[2] = FIX[p[0]]; }
  return p.join('|');
});

// Издания/переиздания: оставляем по одному представителю на appid.
const seen = new Set();
const out = [];
for (const r of rows) {
  const p = r.split('|');
  const key = p[2] === '0' ? 'title:' + p[0].toLowerCase() : 'app:' + p[2];
  if (seen.has(key)) { console.log('drop dupe', p[0], p[2]); continue; }
  seen.add(key);
  out.push(r);
}

fs.writeFileSync(FILE, out.join('\n') + '\n');
const ids = new Set(out.map(r => r.split('|')[2]));
console.log('rows', out.length, 'unique appids', ids.size,
  'adult', out.filter(r => r.split('|')[1].includes('18+')).length);
