// Сопоставляет игры каталога со страницами byrutgame.org (строгий пословный матчинг).
// Перезапуск идемпотентен: перепроверяет все appid из каталога.
import fs from 'node:fs';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
const run = promisify(execFile);
const CURL = 'C:/Windows/System32/curl.exe';
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36';
const sleep = ms => new Promise(r => setTimeout(r, ms));

const ROMAN = { i: '1', ii: '2', iii: '3', iv: '4', v: '5', vi: '6', vii: '7', viii: '8', ix: '9', x: '10', xi: '11', xii: '12', xiii: '13', xiv: '14', xv: '15', xvi: '16' };
const WORDNUM = { one: '1', two: '2', three: '3', four: '4', five: '5', six: '6', seven: '7', eight: '8', nine: '9', ten: '10' };
const STOP = new Set(['the', 'a', 'an', 'and', 'of', 'for', 'edition', 'definitive', 'remastered', 'remaster', 'remake',
  'complete', 'deluxe', 'ultimate', 'gold', 'goty', 'game', 'year', 'final', 'mod', 'plus', 'hd', 'collection', 'pc',
  'classic', 'next', 'gen', 'redux', 'enhanced', 'version', 'ed', 'steam']);

const tokens = (s) => {
  let t = String(s || '').toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[’‘`´']/g, '')     // Assassin's → assassins
    .replace(/ё/g, 'е')
    .replace(/&/g, ' and ')
    .replace(/([a-zа-я])(\d)/g, '$1 $2')
    .replace(/(\d)([a-zа-я])/g, '$1 $2')
    .replace(/[^a-zа-я0-9]+/g, ' ')
    .trim();
  let arr = t.split(' ').filter(Boolean);
  // S.T.A.L.K.E.R. → s t a l k e r → stalker
  const merged = [];
  for (let i = 0; i < arr.length;) {
    if (arr[i].length === 1) {
      let j = i;
      while (j < arr.length && arr[j].length === 1) j++;
      if (j - i >= 2) { merged.push(arr.slice(i, j).join('')); i = j; continue; }
    }
    merged.push(arr[i]); i++;
  }
  arr = merged.map(w => ROMAN[w] || WORDNUM[w] || w)
    .filter(w => !STOP.has(w))
    .filter(w => !/^(19|20)\d\d$/.test(w));
  // NFS → need for speed (for уже выкинут)
  const expanded = [];
  for (const w of arr) {
    if (w === 'nfs') expanded.push('need', 'speed'); else expanded.push(w);
  }
  arr = expanded;
  // убираем издательские префиксы
  const strip = (pre) => { if (pre.every((w, k) => arr[k] === w)) arr = arr.slice(pre.length); };
  strip(['ea', 'sports']);
  strip(['tom', 'clancys']);
  strip(['star', 'wars']);
  return arr;
};

const ALIAS = {
  "Uncharted 4: A Thief's End": 'https://byrutgame.org/5740-uncharted-4-put-vora.html',
  'The Witcher 2: Assassins of Kings': 'https://byrutgame.org/2481-vedmak-2-ubijcy-korolej.html',
  'The Witcher: Enhanced Edition': 'https://byrutgame.org/3249-vedmak-enhanced-edition.html',
  'S.T.A.L.K.E.R.: Shadow of Chernobyl': 'https://byrutgame.org/3667-stalker-ten-chernobylja.html',
  'S.T.A.L.K.E.R.: Call of Pripyat': 'https://byrutgame.org/3009-stalker-zov-pripjati.html',
  'Hitman 3': 'https://byrutgame.org/7935-hitman-world-of-assassination.html',
  'eFootball 2024': 'https://byrutgame.org/53302-efootball.html',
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

const eq = (a, b) => a.length === b.length && a.every((w, i) => w === b[i]);

const rows = fs.readFileSync('src-tauri/resources/catalog.txt', 'utf8').split(/\r?\n/).filter(Boolean);
const items = rows.map(r => { const [title, , appid] = r.split('|'); return { title, appid }; })
  .filter(x => x.appid && x.appid !== '0');

const out = {};
const byrutTitles = {};
const none = [];
const queue = items.slice();
let done = 0;

const worker = async () => {
  while (queue.length) {
    const it = queue.shift();
    done++;
    if (ALIAS[it.title]) {
      out[it.appid] = ALIAS[it.title];
      byrutTitles[it.appid] = '(alias)';
      continue;
    }
    const want = tokens(it.title);
    const res = await search(it.title);
    if (res === null) { none.push(it.title); continue; }
    const exact = res.find(x => eq(want, tokens(x.title)));
    let pick = exact;
    if (!pick && want.length >= 1) {
      // Префикс допускаем только без «лишних» цифр (Half-Life ≠ Half-Life 2),
      // выбираем вариант с минимальным лишним хвостом.
      const cand = res.map(x => ({ x, got: tokens(x.title) }))
        .filter(({ got }) => got.length > want.length && want.every((w, i) => got[i] === w)
          && got.slice(want.length).every(w => !/^\d+$/.test(w)))
        .sort((a, b) => a.got.length - b.got.length);
      if (cand.length) pick = cand[0].x;
      // Если кандидатов несколько и они ведут в разные стороны — лучше не угадывать.
      if (cand.length > 1) {
        const same = cand.filter(c => c.got.length === cand[0].got.length);
        if (same.length > 1) pick = null;
      }
    }
    if (pick && pick.url) { out[it.appid] = pick.url; byrutTitles[it.appid] = pick.title; }
    else none.push(it.title);
    if (done % 100 === 0) console.log('done', done, '/', items.length, 'matched', Object.keys(out).length);
    await sleep(90);
  }
};
await Promise.all(Array.from({ length: 5 }, worker));

// Один URL — одна игра: при коллизии оставляем более точное совпадение.
const byUrl = new Map();
for (const [appid, url] of Object.entries(out)) {
  const title = items.find(x => x.appid === appid).title;
  const prev = byUrl.get(url);
  if (!prev) { byUrl.set(url, { appid, title }); continue; }
  const exactNew = eq(tokens(title), tokens(byrutTitles[appid] || ''));
  const exactOld = eq(tokens(prev.title), tokens(byrutTitles[prev.appid] || ''));
  if (exactNew && !exactOld) byUrl.set(url, { appid, title });
}
const final = {};
for (const [url, v] of byUrl) final[v.appid] = url;

fs.writeFileSync('src-tauri/resources/byrut.json', JSON.stringify(final));
fs.writeFileSync('tools/byrut_titles.json', JSON.stringify(byrutTitles, null, 1));
fs.writeFileSync('tools/byrut_none.json', JSON.stringify(none, null, 1));
console.log('matched', Object.keys(final).length, 'of', items.length, '| none', none.length);
console.log('none:', none.join(' | '));
