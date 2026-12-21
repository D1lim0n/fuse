import { execFileSync } from 'node:child_process';
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/126 Safari/537.36';
for (const q of process.argv.slice(2)) {
  try {
    const o = execFileSync('C:/Windows/System32/curl.exe', ['-s', '--max-time', '25', '-A', UA,
      '-H', 'X-Requested-With: XMLHttpRequest', '-G', '--data-urlencode', 'mod=game_search',
      '--data-urlencode', 'action=suggest', '--data-urlencode', `q=${q}`,
      'https://byrutgame.org/engine/ajax/controller.php'], { maxBuffer: 8 << 20 }).toString();
    const j = JSON.parse(o);
    console.log(`== ${q} (total ${j.total})`);
    for (const it of (j.items || []).slice(0, 4)) console.log(`   ${it.title} | ${it.url}`);
  } catch (e) { console.log(`== ${q} ERR`); }
}
