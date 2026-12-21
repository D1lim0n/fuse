// Ищет appid игр по названию через Steam storesearch.
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
const run = promisify(execFile);
const CURL = 'C:/Windows/System32/curl.exe';
const curl = async (args, timeout = 30000) => {
  try { const { stdout } = await run(CURL, ['-s', ...args], { maxBuffer: 8 << 20, timeout }); return stdout; }
  catch { return ''; }
};
const terms = process.argv.slice(2);
for (const term of terms) {
  let out = await curl(['--get', '--data-urlencode', `term=${term}`,
    'https://store.steampowered.com/api/storesearch/?l=english&cc=US']);
  let j = {};
  try { j = JSON.parse(out); } catch {}
  let list = (j.items || []).map(x => ({ id: x.id, name: x.name }));
  if (!list.length) {
    const raw = await curl([`https://steamcommunity.com/actions/SearchApps/${encodeURIComponent(term)}`]);
    try { list = JSON.parse(raw); } catch {}
  }
  console.log(`== ${term}`);
  for (const it of list.slice(0, 5)) console.log(`   ${it.id}  ${it.name}`);
  if (!list.length) console.log('   (none)');
}
