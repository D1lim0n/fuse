// Размечает взрослые игры поджанрами, чтобы фильтр по жанрам был полезнее.
import fs from 'node:fs';

const FILE = 'src-tauri/resources/catalog.txt';
const rows = fs.readFileSync(FILE, 'utf8').split(/\r?\n/).filter(Boolean);

const WEB = [
  'WebCam: Behind The Screen', 'Webcam Sex', 'Webcam Girlfriends', 'WEBCAM LOVE',
  'Webcam Studio', 'webcam strained', 'CamGirl Simulator',
  'Sex Simulator - CamGirl Audition', 'Sex Simulator - CamGirl Audition 2',
  'CamGirls: Sophie X Rias', 'Adult Puzzles - CamGirls',
];
const ANIME = [
  'Bongo Waifu', 'Koikatsu', 'Honey come come come party', 'Hypnotic idol', 'NTR idol',
  'Nekopara Vol. 1', 'Nekopara Vol. 2', 'Nekopara Vol. 3', 'Nekopara Vol. 4',
  'Sakura Spirit', 'Sakura Angels', 'Sakura Beach', 'Sakura Beach 2', 'Sakura MMO',
  'Sakura MMO 2', 'Sakura MMO 3', 'Sakura Nova', 'Sakura Dungeon', 'Sakura Swim Club',
  'Sakura Succubus', 'Sakura Succubus 2', 'Sakura Succubus 3', 'Sakura Fox Adventure',
  'Sakura Knight', 'Sakura Knight 2', 'Custom Order Maid 3D2', 'Super Naughty Maid',
  'Super Naughty Maid 2', 'Hentai Girl', 'Hentai Girl Hime', 'Hentai Senpai',
  'Pretty Neko', 'Hentai Mosaique Neko Waifus', 'Lovely Heroines', 'Tropical Liquor',
  'Neko-Nin exHeart', 'Neko-Nin exHeart 2', 'LoveKami -Divinity Stage-',
  'Gal*Gun 2', 'Onechanbara Z2: Chaos', 'Valkyrie Drive -Bhikkhuni-',
  'Senran Kagura Peach Beach Splash', 'Senran Kagura Estival Versus',
];
const NOVEL = [
  ...ANIME.filter(t => /^Sakura|^Nekopara|Neko-Nin|LoveKami|Bongo Waifu/.test(t)),
  'CamGirls: Sophie X Rias',
];
const RPG = ['Warrior of Lust', "Karryn's Prison", 'Sakura Dungeon', 'Third Crisis'];
const ACTION = ['Succubus', 'Lust from Beyond', 'Onechanbara Z2: Chaos', 'Valkyrie Drive -Bhikkhuni-',
  'Senran Kagura Peach Beach Splash', 'Senran Kagura Estival Versus', 'Gal*Gun 2', 'Hentai vs. Evil'];
const PUZZLE = ['Adult Puzzles - CamGirls', 'HuniePop', 'HuniePop 2: Double Date', 'Mirror',
  'Mirror 2: Project X', 'Hentai Mosaique Neko Waifus', 'Hentai Girl'];
const DATING = ['Being a DIK', 'Summertime Saga', 'Milfy City', 'Acting Lessons', 'Leap of Faith',
  'FreshWomen - Season 3', 'College Kings', 'Our Red String', 'House Party',
  'Love&Sex: Second Base', 'My Cute Roommate', 'My Cute Roommate 2', 'Summer Memories',
  'Winter Memories', 'Project Exhibitionist', 'SQUIRT GAME', 'Sex, Secrets & Used Tech',
  'The Married Woman Nextdoor', 'XXX Pussy House', 'My Sexy Neighbour 2', 'Treasure of Nadia',
  'Lust Epidemic'];

const TAGS = new Map();
const put = (list, tag) => list.forEach(t => {
  if (!TAGS.has(t)) TAGS.set(t, new Set());
  TAGS.get(t).add(tag);
});
put(WEB, 'Вебкам');
put(ANIME, 'Аниме');
put(NOVEL, 'Визуальная новелла');
put(RPG, 'RPG');
put(ACTION, 'Экшен');
put(PUZZLE, 'Пазл');
put(DATING, 'Симулятор свиданий');

const missing = [];
const out = rows.map(r => {
  const p = r.split('|');
  const set = TAGS.get(p[0]);
  if (!set) return r;
  const genres = p[1].split(',').map(x => x.trim()).filter(Boolean);
  for (const tag of set) if (!genres.includes(tag)) genres.push(tag);
  return [p[0], genres.join(','), p[2]].join('|');
});

for (const t of TAGS.keys()) {
  if (!rows.some(r => r.split('|')[0] === t)) missing.push(t);
}
fs.writeFileSync(FILE, out.join('\n') + '\n');
console.log('titles tagged', TAGS.size, 'missing', missing.length, missing.join(' | '));

const counts = {};
for (const r of out) {
  const p = r.split('|');
  if (!p[1].includes('18+')) continue;
  for (const g of p[1].split(',')) counts[g] = (counts[g] || 0) + 1;
}
console.log(counts);
