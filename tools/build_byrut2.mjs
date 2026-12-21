// Сопоставляет игры каталога со страницами byrutgame.org.
// Матчинг строгий, по словам: «Grand Theft Auto V» больше не цепляет
// страницу «Grand Theft Auto: Vice City».
import fs from 'node:fs';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
const run = promisify(execFile);
const CURL = 'C:/Windows/System32/curl.exe';
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126 Safari/537.36';
const sleep = ms => new Promise(r => setTimeout(r, ms));

const ROMAN = { viii: '8', vii: '7', iii: '3', ii: '2', iv: '4', vi: '6', v: '5', ix: '9' };
const tokens = s => String(s || '')
  .toLowerCase()
  .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .replace(/[’‘`´]/g, "'")
  .replace(/ё/g, 'е')
  .replace(/&/g, ' and ')
  .replace(/[^a-zа-я0-9]+/g, ' ')
  .trim()
  .split(' ')
  .filter(Boolean)
  .map(w => ROMAN[w] || w)
  // издания и служебные слова не должны мешать совпадению
  .filter(w => !['the', 'a', 'and', 'edition', 'definitive', 'remastered', 'remake', 'complete', 'deluxe',
    'ultimate', 'gold', 'goty', 'game', 'of', 'year', 'final', 'mod', 'plus', 'hd', 'collection'].includes(w));

// Все слова названия игры каталога должны идти в начале названия страницы.
const matches = (want, got) => {
  if (!want.length || !got.length) return false;
  if (want.length > got.length) return false;
  for (let i = 0; i < want.length; i++) if (want[i] !== got[i]) return false;
  return true;
};

const search = async (q) => {
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const { stdout } = await run(CURL, ['-s', '--max-time', '25', '-A', UA,
        '-H', 'X-Requested-With: XMLHttpRequest',
        '-G', '--data-urlencode', 'mod=game_search', '--data-urlencode', 'action=suggest',
        '--data-urlencode', `q=${q}`, 'https://byrutgame.org/engine/ajax/controller.php'],
        { maxBuffer: 8 << 20, timeout: 40000 });
      const j = JSON.parse(stdout);
      if (Array.isArray(j.items)) return j.items;
    } catch {}
    await sleep(700 + attempt * 1200);
  }
  return null;
};

const rows = fs.readFileSync('src-tauri/resources/catalog.txt', 'utf8').split(/\r?\n/).filter(Boolean);
const items = rows.map(r => { const [title, , appid] = r.split('|'); return { title, appid }; })
  .filter(x => x.appid && x.appid !== '0');

const out = {};
const ambiguous = [];
const none = [];
const queue = items.slice();
let done = 0;

const worker = async () => {
  while (queue.length) {
    const it = queue.shift();
    const want = tokens(it.title);
    const res = await search(it.title);
    done++;
    if (res === null) { none.push(it.title); continue; }
    const hit = res.find(x => tokens(x.title).join(' ') === want.join(' '))
      || res.find(x => matches(want, tokens(x.title)));
    if (hit && hit.url) out[it.appid] = hit.url;
    else if (res.length) ambiguous.push(it.title);
    else none.push(it.title);
    if (done % 50 === 0) {
      fs.writeFileSync('src-tauri/resources/byrut.json', JSON.stringify(out));
      console.log('done', done, '/', items.length, 'matched', Object.keys(out).length);
    }
    await sleep(90);
  }
};
await Promise.all(Array.from({ length: 5 }, worker));

// Один URL не может принадлежать двум разным играм: оставляем лучшее совпадение.
const byUrl = new Map();
for (const [appid, url] of Object.entries(out)) {
  const title = items.find(x => x.appid === appid).title;
  const prev = byUrl.get(url);
  if (!prev) { byUrl.set(url, { appid, title }); continue; }
  const score = (t) => tokens(t).length;
  const keepNew = score(title) > score(prev.title);
  if (keepNew) byUrl.set(url, { appid, title });
}
const final = {};
for (const [url, v] of byUrl) final[v.appid] = url;

fs.writeFileSync('src-tauri/resources/byrut.json', JSON.stringify(final));
console.log('matched', Object.keys(final).length, 'of', items.length,
  '| no result', none.length, '| ambiguous', ambiguous.length);
console.log('ambiguous sample:', ambiguous.slice(0, 25).join(' | '));
