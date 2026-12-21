/* FUSE — UI. Всё локально; сеть нужна только для обложек Steam. */
const { invoke } = window.__TAURI__.core;

/* ---------- иконки ---------- */
const I = {
  home: `<path d="M3 9.5 12 3l9 6.5V20a1.5 1.5 0 0 1-1.5 1.5h-4.5v-6h-6v6H4.5A1.5 1.5 0 0 1 3 20Z"/>`,
  library: `<rect x="3" y="3" width="7.6" height="7.6" rx="2.2"/><rect x="13.4" y="3" width="7.6" height="7.6" rx="2.2"/><rect x="3" y="13.4" width="7.6" height="7.6" rx="2.2"/><rect x="13.4" y="13.4" width="7.6" height="7.6" rx="2.2"/>`,
  settings: `<circle cx="12" cy="12" r="3.2"/><path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/>`,
  search: `<circle cx="10.5" cy="10.5" r="6.5"/><path d="m20 20-4.4-4.4"/>`,
  funnel: `<path d="M3 4.5h18l-7 8.2v6.1l-4 2.2v-8.3z"/>`,
  heart: `<path d="M12 20s-7-4.4-7-9.2A4.2 4.2 0 0 1 12 8a4.2 4.2 0 0 1 7 2.8C19 15.6 12 20 12 20Z"/>`,
  folder: `<path d="M3 7.5A2.5 2.5 0 0 1 5.5 5h3.2l2 2.4h7.8A2.5 2.5 0 0 1 21 9.9v7.6a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 17.5Z"/>`,
  play: `<path d="M7 4.8v14.4L20 12Z"/>`,
  gamepad: `<rect x="2.5" y="7" width="19" height="10" rx="5"/><path d="M7.5 10v4M5.5 12h4"/><circle cx="16" cy="11" r="1.1" fill="currentColor" stroke="none"/><circle cx="18.2" cy="13.2" r="1.1" fill="currentColor" stroke="none"/>`,
  spark: `<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M18 6l-2.5 2.5M8.5 15.5 6 18"/>`,
  check: `<path d="m4 12.5 5 5L20 6.5"/>`,
  copy: `<rect x="9" y="9" width="11" height="11" rx="2.5"/><path d="M15 5.5A2.5 2.5 0 0 0 12.5 3h-7A2.5 2.5 0 0 0 3 5.5v7A2.5 2.5 0 0 0 5.5 15"/>`,
  eye: `<path d="M2 12s3.8-6.5 10-6.5S22 12 22 12s-3.8 6.5-10 6.5S2 12 2 12Z"/><circle cx="12" cy="12" r="2.6"/>`,
  eyeOff: `<path d="M3 3l18 18"/><path d="M10.6 5.7A10.9 10.9 0 0 1 12 5.5c6.2 0 10 6.5 10 6.5a17 17 0 0 1-3.3 4M6.6 6.9A17.4 17.4 0 0 0 2 12s3.8 6.5 10 6.5c1.6 0 3-.4 4.2-1"/>`,
  close: `<path d="M6 6l12 12M18 6 6 18"/>`,
  min: `<path d="M5 12h14"/>`,
  max: `<rect x="5.5" y="5.5" width="13" height="13" rx="2.5"/>`,
  trash: `<path d="M4 7h16M9 7V4.5h6V7M6.5 7l1 13.5h9L17.5 7"/><path d="M10 11v6M14 11v6"/>`,
  shield: `<path d="M12 3l8 3v6c0 4.6-3.4 7.7-8 9-4.6-1.3-8-4.4-8-9V6Z"/><path d="m8.7 12 2.3 2.3 4.3-4.3"/>`,
  arrow: `<path d="M5 12h14m0 0-5.5-5.5M19 12l-5.5 5.5"/>`,
  back: `<path d="M19 12H5m0 0 5.5-5.5M5 12l5.5 5.5"/>`,
  info: `<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.6v.4"/>`,
  plus: `<path d="M12 5v14M5 12h14"/>`,
};
function ic(name, size = 18, stroke = 1.8) {
  return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor"
    stroke-width="${stroke}" stroke-linecap="round" stroke-linejoin="round">${I[name]}</svg>`;
}
function icf(name, size = 18) {
  return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="currentColor" stroke="none">${I[name]}</svg>`;
}
function logo(uid) {
  return `<svg viewBox="0 0 96 96" width="100%" height="100%">
    <defs><linearGradient id="fg-${uid}" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#ffb570"/><stop offset="1" stop-color="#f2620f"/>
    </linearGradient></defs>
    <rect x="4" y="4" width="88" height="88" rx="25" fill="#120f0d"/>
    <rect x="7.5" y="7.5" width="81" height="81" rx="22" fill="none" stroke="#ff7a2f" stroke-opacity=".38"/>
    <path d="M26 71c14 0 12-21 25-25" stroke="url(#fg-${uid})" stroke-width="7.5" stroke-linecap="round" fill="none"/>
    <circle cx="61" cy="42" r="11.5" fill="url(#fg-${uid})"/>
    <circle cx="61" cy="42" r="4.2" fill="#ffe3c8"/>
    <path d="M61 20v7M83 42h-7M77 26l-5 5M77 58l-5-5" stroke="#ffb570" stroke-width="4.6" stroke-linecap="round"/>
  </svg>`;
}

/* ---------- состояние ---------- */
const S = {
  acc: null, games: [], catalog: [], favs: new Set(), gamesDir: '', settings: null,
  page: 'home', gameId: null, setTab: 'general', libTab: 'all', query: '', genres: new Set(),
  sort: 'installed', nsfw: false, requests: [], version: '1.8', authMode: 'login',
  searchOpen: false, avatarIndex: null, adminOk: false, adminItems: [],
};

const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => Array.from(document.querySelectorAll(sel));
const call = (cmd, args) => invoke(cmd, args);

function toast(msg, kind) {
  const el = document.createElement('div');
  el.className = 'toast' + (kind ? ' ' + kind : '');
  el.textContent = msg;
  $('#toasts').appendChild(el);
  setTimeout(() => { el.style.opacity = '0'; el.style.transition = 'opacity .2s'; }, 2600);
  setTimeout(() => el.remove(), 2900);
}
function replayErr(e) {
  const msg = typeof e === 'string' ? e : (e && e.message) ? e.message : String(e);
  toast(msg, 'err');
  return msg;
}

/* ---------- аватары: портреты персонажей ---------- */
const FALLBACK_AVATARS = Array.from({ length: 250 }, (_, i) => {
  const cat = i < 198 ? 'f' : i < 230 ? 'm' : 'a';
  return { i, female: cat === 'f', cat, src: `avatars/${i}.jpg` };
});
let AVATARS = FALLBACK_AVATARS;
async function loadAvatars() {
  try {
    const r = await fetch('avatars/manifest.json', { cache: 'no-store' });
    const m = await r.json();
    if (Array.isArray(m) && m.length) {
      AVATARS = m.map((x, i) => ({ i, female: x.cat === 'f', cat: x.cat, src: `avatars/${i}.jpg` }));
    }
  } catch { /* остаёмся на заглушках */ }
}

function avatarHTML(i, size) {
  const a = AVATARS[Math.max(0, Math.min(AVATARS.length - 1, i))] || AVATARS[0];
  return `<img src="${a.src}" width="${size}" height="${size}" alt="" loading="lazy"
    style="width:100%;height:100%;object-fit:cover;object-position:center;display:block"
    onerror="this.style.visibility='hidden'">`;
}

/* ---------- обложки ---------- */
function hash(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return Math.abs(h);
}
function coverBody(g, small, noYears) {
  const h = hash(g.id);
  const h1 = h % 360, h2 = (h1 + 38 + (h % 60)) % 360;
  const first = (g.title.match(/[A-Za-zА-Яа-яЁё0-9]/g) || ['F']).slice(0, 2).join('').toUpperCase();
  const title = escapeHtml(g.title);
  const genres = escapeHtml(shortGenre(g.genre, small ? 1 : 2));
  return `<div class="cover-wrap">
    <div class="cover-fallback" style="background:linear-gradient(155deg,hsl(${h1} 46% 31%),hsl(${h2} 50% 11%))">
      <div class="cover-pattern"></div>
      <span class="cover-initials">${first}</span>
    </div>
    ${g.cover || g.appid ? `<img class="cover-img" src="${escapeHtml(g.cover || appidCover(g.appid))}" alt="" loading="lazy"
      data-appid="${g.appid || ''}" onerror="coverFallback(this)">` : ''}
    ${g.source === 'steam' ? '<span class="badge-src">Steam</span>'
      : g.source === 'folder' ? '<span class="badge-src">Папка</span>' : ''}
    ${!noYears && (g.release_year || g.update_year) ? `<div class="badge-years">
      ${g.release_year ? `<span class="by" title="Год создания игры">${escapeHtml(g.release_year)}</span>` : ''}
      ${g.update_year ? `<span class="uy" title="Год последнего обновления">обн. ${escapeHtml(g.update_year)}</span>` : ''}
    </div>` : ''}
  </div>`;
}
function coverHTML(g, small, noYears) {
  return coverBody(g, small, noYears);
}
// Годы рядом с названием (для компактных списков, где на обложке они не читаются).
function yearsInline(g) {
  if (!g.release_year && !g.update_year) return '';
  return `<span class="years-line">${g.release_year ? `<span class="yi" title="Год создания игры">${escapeHtml(g.release_year)}</span>` : ''}${
    g.update_year ? `<span class="yi u" title="Год последнего обновления">обн. ${escapeHtml(g.update_year)}</span>` : ''}</span>`;
}
const STEAM_CDN = 'https://cdn.cloudflare.steamstatic.com/steam/apps';
const COVER_TRIES = ['library_600x900.jpg', 'capsule_616x353.jpg', 'header.jpg'];
function appidCover(appid) { return `${STEAM_CDN}/${appid}/${COVER_TRIES[0]}`; }
// Если вертикальной капсулы нет, пробуем горизонтальную, затем шапку.
function coverFallback(img) {
  const appid = img.dataset.appid;
  const n = Number(img.dataset.try || 0) + 1;
  if (!appid || n >= COVER_TRIES.length) { img.classList.add('failed'); return; }
  img.dataset.try = n;
  img.src = `${STEAM_CDN}/${appid}/${COVER_TRIES[n]}`;
}
function shortGenre(g, n) {
  return (g || '').split(',').map(s => s.trim()).filter(Boolean).slice(0, n).join(' · ');
}
function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

/* ---------- запуск ---------- */
async function boot() {
  $('#bootLogo').innerHTML = logo('boot');
  await loadAvatars();
  $('#authLogo').innerHTML = logo('auth');
  $('#sideLogo').innerHTML = logo('side');
  $('#fEye').innerHTML = ic('eye', 16);
  $$('[data-icon]').forEach(el => { el.innerHTML = ic(el.dataset.icon, 19, 1.7); });
  bindGlobal();
  const acc = await safe(call, 'account');
  if (acc) { S.acc = acc; await enterApp(); }
  else showAuth('login');
  $('#boot').hidden = true;
}
async function safe(fn, ...args) {
  try { return await fn(...args); } catch (e) { return null; }
}

function showAuth(mode) {
  S.authMode = mode;
  $('#auth').hidden = false;
  $('#shell').hidden = true;
  $$('#authTabs button').forEach(b => b.classList.toggle('on', b.dataset.auth === mode));
  $('#fConfirmWrap').hidden = mode === 'login';
  $('#authSubmit').textContent = mode === 'login' ? 'Войти' : 'Создать аккаунт';
  $('#authHint').textContent = mode === 'login'
    ? 'Нет аккаунта? Нажмите «Регистрация».'
    : 'Аккаунт создаётся только на этом устройстве. Пароль восстановить нельзя — сохраните его.';
  $('#authErr').hidden = true;
  $('#fPass').setAttribute('autocomplete', mode === 'login' ? 'current-password' : 'new-password');
  setTimeout(() => $('#fUser').focus(), 60);
}

async function enterApp() {
  $('#auth').hidden = true;
  $('#shell').hidden = false;
  renderIdentity();
  await loadAll();
  go('home');
}

async function loadAll() {
  const [payload, cfg, reqs, ver] = await Promise.all([
    safe(call, 'list_games'), safe(call, 'get_settings'), safe(call, 'list_requests'), safe(call, 'app_version'),
  ]);
  if (payload) {
    S.games = payload.games || [];
    S.catalog = payload.catalog || [];
    S.popularIds = new Set(S.catalog.filter(g => g.popular).map(g => g.id));
    S.favs = new Set(payload.favorites || []);
    S.gamesDir = payload.gamesDir;
  }
  if (cfg) S.settings = cfg;
  if (reqs) S.requests = reqs;
  if (ver) S.version = ver;
  S.nsfw = !!(S.settings && S.settings.nsfw);
  document.body.classList.toggle('nsfw', S.nsfw);
}

function renderIdentity() {
  if (!S.acc) return;
  $('#sideAva').innerHTML = avatarHTML(S.acc.avatar, 32);
  $('#sideNick').textContent = S.acc.nick;
}

/* ---------- навигация ---------- */
function go(page, arg) {
  S.page = page;
  if (page === 'game') S.gameId = arg;
  const titles = { home: 'Главная', library: 'Библиотека игр', settings: 'Настройки', account: 'Настройки', game: 'Игра' };
  $('#pageTitle').textContent = titles[page] || 'FUSE';
  $$('#nav button').forEach(b => b.classList.toggle('on',
    b.dataset.page === page || (page === 'account' && b.dataset.page === 'settings')
    || (page === 'game' && b.dataset.page === 'library')));
  closeSearch();
  if (page === 'home') renderHome();
  if (page === 'library') renderLibrary();
  if (page === 'game') renderGame(arg);
  if (page === 'settings') { S.setTab = 'general'; renderSettings(); }
  if (page === 'account') { S.setTab = 'account'; renderSettings(); }
  $('#view').scrollTop = 0;
}

/* ---------- главная ---------- */
function installedGames() { return S.games.filter(g => g.installed); }
function favGames() { return S.games.filter(g => S.favs.has(g.id)); }
function visibleCatalog() { return S.catalog.filter(g => !g.adult || S.nsfw); }
// На главной только «обычные» игры: 18+ живут в библиотеке и поиске.
function homeCatalog() { return S.catalog.filter(g => !g.adult && g.popular); }
// Топы — только неустановленные игры без 18+, чтобы каталог не повторял библиотеку.
function tops() {
  return S.catalog.filter(g => !g.adult).slice(0, 10);
}
const HOME_STEP = 48;

function renderHome() {
  const inst = installedGames();
  const cat = visibleCatalog();
  const home = homeCatalog();
  const clean = S.catalog.filter(g => !g.adult);
  const day = new Date().getDate();
  const heroGame = clean[day % Math.max(1, Math.min(20, clean.length))] || clean[0];
  const h = heroGame ? hash(heroGame.id) : 20;
  S.homeShown = Math.min(HOME_STEP, home.length);

  $('#view').innerHTML = `
  <div class="home">
    <div class="hero">
      ${heroGame && heroGame.header
        ? `<img class="hero-img" src="${escapeHtml(heroGame.header)}" alt="" onerror="this.remove()">`
        : `<div class="hero-art" style="background:
        radial-gradient(70% 120% at 78% 45%,hsl(${h} 62% 32%) 0%,transparent 62%),
        radial-gradient(50% 90% at 96% 8%,hsl(${h + 60} 70% 42%) 0%,transparent 58%),
        linear-gradient(100deg,#160f0b,#0f0b09)"></div>`}
      <div class="hero-fade"></div>
      <div class="hero-in">
        <span class="hero-badge">${ic('shield', 12)} Читы добавляются вручную и проверяются</span>
        <h2>${heroGame ? escapeHtml(heroGame.title) : 'Каталог игр'}</h2>
        <p>${heroGame
          ? `${escapeHtml(shortGenre(heroGame.genre, 3) || 'Популярная игра')}. Читов пока нет — оставьте заявку, и игра попадёт в очередь.`
          : 'Импортируйте папку с игрой или установите её в Steam — FUSE найдёт её автоматически.'}</p>
        <div class="row">
          <button class="btn" data-act="library">Открыть каталог</button>
          <button class="btn ghost" data-act="import">${ic('folder', 15)} Импортировать папку</button>
        </div>
      </div>
    </div>

    <div class="stats">
      <div class="stat"><span class="ico">${ic('gamepad', 17)}</span><div><div class="v">${inst.length}</div><div class="k">Установлено игр</div></div></div>
      <div class="stat"><span class="ico">${ic('library', 17)}</span><div><div class="v">${S.games.length}</div><div class="k">Игр в каталоге</div></div></div>
      <div class="stat"><span class="ico">${ic('heart', 17)}</span><div><div class="v">${favGames().length}</div><div class="k">В избранном</div></div></div>
      <div class="stats-note">В каталоге ${cat.length} игр. На главной — до 500; остальные ищите через поиск вверху.</div>
    </div>

    <div class="panel">
      <div class="panel-head">${ic('spark', 17)} Топы каталога
        <span class="right"><button data-act="library">Все игры ${ic('arrow', 13)}</button></span>
      </div>
      <div class="reco">
        ${tops().map(g => `
          <button class="reco-item" data-game="${escapeHtml(g.id)}">
            <span class="mini">${coverHTML(g, true, true)}</span>
            <span class="reco-txt">
              <span class="nm">${escapeHtml(g.title)}</span>
              <span class="gn">${escapeHtml(shortGenre(g.genre, 2) || 'Каталог')}${g.size ? ` · ${escapeHtml(g.size)}` : ''}</span>
            </span>
            ${yearsInline(g)}
            <span class="plus">${ic('plus', 15)}</span>
          </button>`).join('') || '<div class="muted" style="padding:8px">Каталог пуст</div>'}
      </div>
    </div>

    <div class="panel">
      <div class="panel-head">${ic('library', 17)} Каталог игр
        <span class="right"><span class="muted">${home.length} на главной</span></span>
      </div>
      ${home.length ? `<div class="grid g6" id="homeGrid">${home.slice(0, S.homeShown).map(cardHTML).join('')}</div>
        <div id="homeMore" class="home-more">${S.homeShown < home.length
          ? `<button class="btn ghost sm" data-act="home-more">Показать ещё</button>`
          : ''}</div>`
        : `<div class="empty">${ic('library', 38)}<b>Нет игр</b><p>Проверьте установку приложения.</p></div>`}
    </div>
  </div>`;
  observeHome();
}

function appendHome() {
  const home = homeCatalog();
  const grid = $('#homeGrid');
  if (!grid) return;
  const next = Math.min(S.homeShown + HOME_STEP, home.length);
  const frag = document.createElement('div');
  frag.innerHTML = home.slice(S.homeShown, next).map(cardHTML).join('');
  while (frag.firstChild) grid.appendChild(frag.firstChild);
  S.homeShown = next;
  const more = $('#homeMore');
  if (more) more.innerHTML = next < home.length ? `<button class="btn ghost sm" data-act="home-more">Показать ещё</button>` : '';
  observeHome();
}

function observeHome() {
  const more = $('#homeMore');
  if (!more) return;
  const io = new IntersectionObserver((entries) => {
    if (entries.some(e => e.isIntersecting)) { io.disconnect(); appendHome(); }
  }, { root: $('#view'), rootMargin: '400px' });
  io.observe(more);
}

function cardHTML(g) {
  const adultBlocked = g.adult && !S.nsfw;
  const fav = S.favs.has(g.id);
  return `<div class="card${adultBlocked ? ' adult' : ''}">
    <div class="cover-hit" data-game="${escapeHtml(g.id)}">${coverHTML(g)}</div>
    <button class="fav${fav ? ' on' : ''}" data-fav="${escapeHtml(g.id)}" title="${fav ? 'Убрать из избранного' : 'В избранное'}">${ic('heart', 15)}</button>
    <div class="cap" data-game="${escapeHtml(g.id)}">${escapeHtml(g.title)}</div>
    <div class="sub"><span class="sub-t">${adultBlocked ? '18+ контент' : escapeHtml(shortGenre(g.genre, 2) || (g.installed ? 'Установлена' : 'Каталог'))}</span>${g.size ? `<span class="sz" title="Размер игры на диске">${escapeHtml(g.size)}</span>` : ''}</div>
  </div>`;
}

/* ---------- библиотека ---------- */
// Всё, что можно показать: каталог + установленные игры, которых в нём нет.
function allGames() {
  const ids = new Set(S.catalog.map(g => g.id));
  return S.catalog.concat(S.games.filter(g => !ids.has(g.id)));
}
function adultGenres() {
  const adult = new Set();
  const normal = new Set();
  allGames().forEach(g => g.genre.split(',').map(x => x.trim()).filter(Boolean)
    .forEach(x => (g.adult ? adult : normal).add(x)));
  return new Set(Array.from(adult).filter(x => !normal.has(x)));
}
function allGenres() {
  const set = new Set();
  allGames().forEach(g => g.genre.split(',').map(x => x.trim()).filter(Boolean).forEach(x => set.add(x)));
  const adult = adultGenres();
  const normal = Array.from(set).filter(g => !adult.has(g)).sort((a, b) => a.localeCompare(b, 'ru'));
  const grown = Array.from(set).filter(g => adult.has(g)).sort((a, b) => a.localeCompare(b, 'ru'));
  return { normal, grown };
}

function filteredGames() {
  let list = allGames();
  if (S.libTab === 'installed') list = list.filter(g => g.installed);
  if (S.libTab === 'fav') list = list.filter(g => S.favs.has(g.id));
  const q = S.query.trim().toLowerCase();
  if (q) list = list.filter(g => g.title.toLowerCase().includes(q) || g.genre.toLowerCase().includes(q));
  if (S.genres.size) {
    // Взрослые жанры не работают, пока не включён «Контент 18+».
    const locked = S.nsfw ? null : adultGenres();
    list = list.filter(g => {
      const gs = g.genre.split(',').map(x => x.trim());
      return gs.some(x => S.genres.has(x) && !(locked && locked.has(x)));
    });
  }
  if (S.sort === 'title') list.sort((a, b) => a.title.localeCompare(b.title, 'ru'));
  else if (S.sort === 'genre') list.sort((a, b) => a.genre.localeCompare(b.genre, 'ru'));
  else list.sort((a, b) => Number(b.installed) - Number(a.installed));
  return list;
}

function renderLibrary() {
  const instCount = installedGames().length;
  const favCount = favGames().length;
  const list = filteredGames();

  $('#view').innerHTML = `
  <div class="lib-head">
    <div class="lib-row">
      <div class="tabs" id="libTabs">
        <button data-tab="all" class="${S.libTab === 'all' ? 'on' : ''}">Все игры <span class="cnt">${allGames().length}</span></button>
        <button data-tab="installed" class="${S.libTab === 'installed' ? 'on' : ''}">Установленные <span class="cnt">${instCount}</span></button>
        <button data-tab="fav" class="${S.libTab === 'fav' ? 'on' : ''}">Избранные <span class="cnt">${favCount}</span></button>
      </div>
      <div class="search">${ic('search', 15)}
        <input id="q" placeholder="Поиск игры или жанра" value="${escapeHtml(S.query)}" spellcheck="false">
        <kbd>Ctrl K</kbd>
      </div>
    </div>
    <div class="lib-row">
      <div class="filterwrap">
        <button class="fbtn" id="fbtn">${ic('funnel', 15)} Жанры <span class="badge ${S.genres.size ? 'on' : ''}">${S.genres.size}</span></button>
      </div>
      <select class="sel" id="sortSel" title="Сортировка">
        <option value="installed" ${S.sort === 'installed' ? 'selected' : ''}>Сначала установленные</option>
        <option value="title" ${S.sort === 'title' ? 'selected' : ''}>По названию</option>
        <option value="genre" ${S.sort === 'genre' ? 'selected' : ''}>По жанру</option>
      </select>
      <button class="btn ghost sm" data-act="import">${ic('folder', 14)} Добавить папку</button>
      <span class="lib-total">Найдено: ${list.length}</span>
    </div>
  </div>
  ${list.length ? `<div class="grid g6">${list.map(cardHTML).join('')}</div>` : emptyState()}`;
  bindLibrary();
}

function emptyState() {
  if (S.libTab === 'fav') return `<div class="empty">${ic('heart', 38)}<b>В избранном пусто</b><p>Нажмите на сердечко у игры, чтобы она появилась здесь.</p></div>`;
  if (S.libTab === 'installed') return `<div class="empty">${ic('gamepad', 38)}<b>Игры не найдены</b><p>Установите игру в Steam или положите папку с игрой в папку импорта.</p>
    <button class="btn ghost sm" data-act="games-dir">${ic('folder', 14)} Открыть папку импорта</button></div>`;
  if (S.query || S.genres.size) return `<div class="empty">${ic('search', 38)}<b>Ничего не найдено</b><p>Измените запрос или сбросьте фильтры.</p>
    <button class="btn ghost sm" data-act="reset-filter">Сбросить фильтры</button></div>`;
  return `<div class="empty">${ic('library', 38)}<b>Каталог пуст</b><p>Проверьте установку приложения.</p></div>`;
}

function filterPanel() {
  const { normal, grown } = allGenres();
  const chipL = (g) => `<button data-genre="${escapeHtml(g)}" class="${S.genres.has(g) ? 'on' : ''}">${escapeHtml(g)}</button>`;
  const chipA = (g) => `<button data-genre="${escapeHtml(g)}" data-adult="1"
      class="${S.genres.has(g) ? 'on' : ''}${S.nsfw ? '' : ' locked'}">${escapeHtml(g)}</button>`;
  return `<div class="fgroup">Жанры · ${normal.length}</div>
    <div class="chips">${normal.map(chipL).join('')}</div>
    <div class="fgroup">Для взрослых · ${grown.length}</div>
    <div class="chips">${grown.map(chipA).join('')}</div>
    ${S.nsfw ? '' : `<div class="fnote">Жанры 18+ откроются после включения «Контент 18+» в настройках.</div>`}
    <div class="ffoot"><span class="cnt">Найдено: ${filteredGames().length}</span>
      <button class="btn ghost sm" data-act="clear-genres">Сбросить</button>
      <button class="btn sm" data-act="close-filter">Показать</button></div>`;
}

function openFilterModal() {
  openModal(`<h3>Жанры</h3>
    <p class="muted" style="margin:4px 0 2px">Можно выбрать несколько — покажутся игры, подходящие хотя бы под один.</p>
    ${filterPanel()}`);
}

function bindLibrary() {
  const q = $('#q');
  if (q) {
    q.addEventListener('input', (e) => {
      S.query = e.target.value;
      renderLibrary();
      const nq = $('#q');
      if (nq) { nq.focus(); nq.setSelectionRange(nq.value.length, nq.value.length); }
    });
  }
  const s = $('#sortSel');
  if (s) s.addEventListener('change', (e) => { S.sort = e.target.value; renderLibrary(); });
}

/* ---------- страница игры ---------- */
function findGame(id) { return S.games.find(g => g.id === id) || S.catalog.find(g => g.id === id); }

function renderGame(id) {
  const g = findGame(id);
  if (!g) { go('library'); return; }
  const fav = S.favs.has(g.id);
  const src = g.source === 'steam' ? 'Steam' : g.source === 'folder' ? 'Папка' : 'Каталог';
  const blocked = g.adult && !S.nsfw;
  const h = hash(g.id);
  const hero = g.header || (g.appid ? `${STEAM_CDN}/${g.appid}/library_hero.jpg` : '');
  const steamUrl = g.appid ? `https://store.steampowered.com/app/${g.appid}/` : '';
  const byrUrl = g.byrut;

  $('#view').innerHTML = `
  <div class="gpage">
    <button class="gback" data-act="back">${ic('back', 15)} Назад к каталогу</button>

    <div class="ghead">
      <div class="glinks">
        ${steamUrl ? `<button class="glink" data-openurl="${escapeHtml(steamUrl)}" title="Открыть страницу игры в Steam">Steam ↗</button>` : ''}
        ${byrUrl ? `<button class="glink byr" data-openurl="${escapeHtml(byrUrl)}" title="Открыть страницу игры на byrutgame.org">byrutgame.org ↗</button>` : ''}
      </div>
      ${hero && !blocked ? `<img class="ghead-img" src="${escapeHtml(hero)}" alt="" onerror="this.remove()">` : ''}
      <div class="ghead-bg" style="background:linear-gradient(120deg,hsl(${h % 360} 55% 26%),#0d0a09 70%)"></div>
      <div class="ghead-fade"></div>
      <div class="ghead-in">
        <div class="gcover${blocked ? ' adult' : ''}">${coverHTML(g, true)}</div>
        <div class="gmeta">
          <div class="gtags">
            <span class="tag ${g.installed ? 'ok' : ''}">${g.installed ? 'Установлена' : 'Не установлена'}</span>
            <span class="tag">${src}</span>
            ${g.adult ? '<span class="tag acc">18+</span>' : ''}
          </div>
          <h2>${escapeHtml(g.title)}</h2>
          <div class="ggenres">${blocked ? 'Жанры скрыты' : (g.genre.split(',').map(x => x.trim()).filter(Boolean).map(x => `<span class="gchip">${escapeHtml(x)}</span>`).join('') || '<span class="muted">Жанр не указан</span>')}</div>
          <div class="gactions">
            ${g.installed && g.exe ? `<button class="btn" data-launch="${escapeHtml(g.id)}">${icf('play', 14)} Запустить</button>` : ''}
            <button class="btn ghost" data-fav="${escapeHtml(g.id)}">${ic('heart', 15)} ${fav ? 'В избранном' : 'В избранное'}</button>
            ${g.path ? `<button class="btn ghost" data-openpath="${escapeHtml(g.path)}">${ic('folder', 15)} Открыть папку</button>` : ''}
          </div>
        </div>
      </div>
    </div>

    <div class="gcols">
      <div class="gmain">
        <div class="panel">
          <div class="panel-head">${ic('spark', 17)} Читы для этой игры</div>
          <div class="cheats-empty">
            ${ic('shield', 34)}
            <b>Читы ещё не добавлены</b>
            <p>Мы добавляем читы по одной игре: сначала популярные одиночные проекты и заявки пользователей.
              Оставьте заявку — она попадёт в очередь, и функции появятся здесь.</p>
            <button class="btn" data-request="${escapeHtml(g.title)}">${ic('plus', 15)} Запросить читы</button>
          </div>
        </div>

        <div class="panel">
          <div class="panel-head">${ic('info', 17)} Об игре</div>
          ${g.desc ? `<p class="gdesc">${escapeHtml(g.desc)}</p>` : `<p class="gnote">Описание пока недоступно.</p>`}
          <div class="grows">
            ${g.release ? `<div class="grow"><span class="lab">Дата выхода</span><span>${escapeHtml(g.release)}</span></div>` : ''}
            ${g.size ? `<div class="grow"><span class="lab">Размер на диске</span><span>${escapeHtml(g.size)}</span></div>` : ''}
            <div class="grow"><span class="lab">Источник</span><span>${src}</span></div>
            <div class="grow"><span class="lab">Статус</span><span>${g.installed ? 'Найдена на этом компьютере' : 'Есть в каталоге, не установлена'}</span></div>
            ${g.path ? `<div class="grow"><span class="lab">Папка</span><span class="path" title="${escapeHtml(g.path)}">${escapeHtml(g.path.replace(/\//g, '\\'))}</span></div>` : ''}
            ${g.exe ? `<div class="grow"><span class="lab">Файл запуска</span><span class="path" title="${escapeHtml(g.exe)}">${escapeHtml(g.exe.split('\\').pop())}</span></div>` : ''}
          </div>
        </div>
      </div>

      <aside class="gside">
        <div class="panel">
          <div class="panel-head">${ic('gamepad', 17)} Запуск</div>
          ${g.installed
            ? (g.exe
              ? `<button class="btn wide" data-launch="${escapeHtml(g.id)}">${icf('play', 14)} Запустить игру</button>
                 <p class="hint" style="text-align:left">Читы подключаются к запущенной игре автоматически, когда появятся.</p>`
              : `<p class="gnote">Игра найдена, но .exe не обнаружен. Укажите папку игры через импорт.</p>`)
            : `<p class="gnote">Игра не установлена на этом компьютере. Установите её или положите папку в <b>Games</b> рядом с приложением.</p>
               <button class="btn ghost wide" data-act="games-dir">Открыть папку игр</button>`}
        </div>
        <div class="panel">
          <div class="panel-head">${ic('heart', 17)} Избранное</div>
          <button class="btn ghost wide" data-fav="${escapeHtml(g.id)}">${ic('heart', 15)} ${fav ? 'Убрать из избранного' : 'Добавить в избранное'}</button>
          ${g.source === 'folder' ? `<button class="btn danger wide" style="margin-top:8px" data-forget="${escapeHtml(g.id)}">${ic('trash', 14)} Убрать из библиотеки</button>` : ''}
        </div>
        ${g.about ? `<div class="panel">
          <div class="panel-head">${ic('info', 17)} Описание из Steam</div>
          <div class="gabout">${escapeHtml(g.about)}</div>
        </div>` : ''}
      </aside>
    </div>
  </div>`;
}

/* ---------- глобальный поиск ---------- */
function searchAll(q) {
  const s = q.trim().toLowerCase();
  if (!s) return [];
  const scored = [];
  for (const g of S.games) {
    const t = g.title.toLowerCase();
    let score = 0;
    if (t === s) score = 100;
    else if (t.startsWith(s)) score = 70;
    else if (t.includes(s)) score = 50;
    else if (g.genre.toLowerCase().includes(s)) score = 20;
    if (score) scored.push({ g, score: score + (g.installed ? 5 : 0) });
  }
  scored.sort((a, b) => b.score - a.score || a.g.title.localeCompare(b.g.title, 'ru'));
  return scored.slice(0, 9).map(x => x.g);
}

function renderSearchPop() {
  const q = $('#globalSearch').value;
  const pop = $('#searchPop');
  if (!q.trim()) { pop.hidden = true; pop.innerHTML = ''; return; }
  const res = searchAll(q);
  S.searchOpen = true;
  pop.hidden = false;
  pop.innerHTML = res.length
    ? res.map(g => `<button class="sres" data-game="${escapeHtml(g.id)}">
        <span class="scover">${coverHTML(g, true)}</span>
        <span class="stxt"><span class="snm">${escapeHtml(g.title)}</span>
        <span class="sgn">${escapeHtml(shortGenre(g.genre, 2) || 'Каталог')}${g.size ? ` · ${escapeHtml(g.size)}` : ''}</span></span>
        ${g.installed ? '<span class="stag">Установлена</span>' : ''}
      </button>`).join('')
    : `<div class="snone">Ничего не найдено</div>`;
}

function closeSearch() {
  S.searchOpen = false;
  const pop = $('#searchPop');
  if (pop) { pop.hidden = true; pop.innerHTML = ''; }
  const inp = $('#globalSearch');
  if (inp) inp.value = '';
}

/* ---------- настройки ---------- */
function renderSettings() {
  const cfg = S.settings || {};
  const tab = S.setTab;
  $('#view').innerHTML = `
  <div class="settings">
    <nav class="setnav">
      <button data-stab="general" class="${tab === 'general' ? 'on' : ''}">Общие настройки</button>
      <button data-stab="account" class="${tab === 'account' ? 'on' : ''}">Информация об аккаунте</button>
      <button data-stab="admin" class="${tab === 'admin' ? 'on' : ''}">Админ-панель</button>
    </nav>
    <div class="rows" id="setRows">
      ${tab === 'general' ? generalRows(cfg) : tab === 'admin' ? adminRows() : accountRows()}
    </div>
  </div>`;
  bindSettings();
}

function generalRows(cfg) {
  return `
  <div class="rowset">
    <div class="txt"><div class="t">При закрытии сворачивать в трей</div>
      <div class="d">Выключено — крестик закрывает FUSE полностью. Включено — окно скрывается, приложение работает в трее, выход через меню его иконки.</div></div>
    <div class="r"><button class="sw ${cfg.closeToTray ? 'on' : ''}" data-set="closeToTray" aria-label="Сворачивать в трей"></button></div>
  </div>

  <div class="rowset">
    <div class="txt"><div class="t">Язык интерфейса</div>
      <div class="d">Другие языки появятся позже — сейчас интерфейс полностью на русском.</div></div>
    <div class="r"><select class="sel" disabled><option>Русский</option></select></div>
  </div>

  <div class="rowset">
    <div class="txt"><div class="t">Звуки при использовании читов</div>
      <div class="d">Короткий сигнал при включении и выключении функции в игре.</div></div>
    <div class="r">
      <div class="range"><input type="range" id="vol" min="0" max="100" value="${cfg.soundVolume ?? 80}" ${cfg.soundOn ? '' : 'disabled'}>
        <span id="volVal">${cfg.soundVolume ?? 80}</span></div>
      <button class="sw ${cfg.soundOn ? 'on' : ''}" data-set="soundOn" aria-label="Звуки"></button>
    </div>
  </div>

  <div class="rowset">
    <div class="txt"><div class="t">Контент 18+</div>
      <div class="d">Подтверждаю, что мне есть 18 лет. Пока выключено, обложки игр 18+ размываются, а жанры для взрослых заблокированы в фильтре.</div></div>
    <div class="r"><button class="sw ${cfg.nsfw ? 'on' : ''}" data-set="nsfw" id="nsfwSw" aria-label="Контент 18+"></button></div>
  </div>

  <div class="rowset">
    <div class="txt"><div class="t">Папка игр</div>
      <div class="d">Положите сюда папку с любой игрой — она появится в библиотеке. Файлы не копируются.</div></div>
    <div class="r">
      <button class="btn ghost sm" data-act="games-dir">${ic('folder', 14)} Открыть</button>
      <button class="btn ghost sm" data-act="import">Добавить папку</button>
    </div>
  </div>

  <div class="rowset">
    <div class="txt"><div class="t">Текущая версия: ${escapeHtml(S.version)}</div>
      <div class="d">Обложки подгружаются из Steam; остальное работает без сети.</div></div>
    <div class="r"><span class="ver">Windows · x64</span></div>
  </div>

  <div class="rowset">
    <div class="txt"><div class="t">Пользовательское соглашение</div>
      <div class="d">Читы предназначены только для одиночных оффлайн-игр. Использование в сетевых режимах и в играх с анти-читом запрещено.</div></div>
  </div>

  <div class="rowset">
    <div class="txt"><div class="t">Удаление аккаунта</div>
      <div class="d">Удаляет профиль, избранное и заявки с этого устройства. Действие необратимо.</div></div>
    <div class="r"><button class="btn danger sm" data-act="delete-acc">${ic('trash', 14)} Удалить</button></div>
  </div>`;
}

function adminRows() {
  if (!S.adminOk) {
    return `
    <div class="rowset">
      <div class="txt"><div class="t">Заявки пользователей</div>
        <div class="d">Список всех запросов на игры с числом голосов. Доступен по админ-паролю.</div></div>
    </div>
    <div class="panel">
      <div class="inline-form">
        <input id="admPass" type="password" placeholder="Админ-пароль" spellcheck="false">
        <button class="btn sm" id="admGo">Открыть</button>
      </div>
      <div class="form-error" id="admErr" hidden></div>
    </div>`;
  }
  const total = S.adminItems.reduce((n, r) => n + (r.count || 1), 0);
  const rows = S.adminItems.length
    ? S.adminItems.map(r => `<div class="reqitem"><span>${escapeHtml(r.title)}</span>
        <span class="st">x${r.count || 1}</span></div>`).join('')
    : '<div class="muted" style="font-size:12px;padding:6px 0">Заявок пока нет.</div>';
  return `
  <div class="rowset">
    <div class="txt"><div class="t">Заявки пользователей</div>
      <div class="d">Всего голосов: ${total}. Повторные заявки на ту же игру складываются в один пункт.</div></div>
    <div class="r"><button class="btn ghost sm" id="admReload">Обновить</button>
      <button class="btn ghost sm" id="admLock">Выйти</button></div>
  </div>
  <div class="panel"><div class="reqlist">${rows}</div></div>`;
}

function accountRows() {
  const a = S.acc || { nick: '', id: '', avatar: 0 };
  return `
  <div class="acct">
    <div class="big" id="acctAva">${avatarHTML(a.avatar, 60)}</div>
    <div>
      <div class="nm">${escapeHtml(a.nick)}
        <button class="btn ghost sm" data-act="edit-nick">Изменить</button>
      </div>
      <div class="id">ID: <span>${escapeHtml(a.id)}</span>
        <button data-act="copy-id" title="Скопировать ID">${ic('copy', 13)}</button>
      </div>
    </div>
    <div class="r"><button class="btn ghost sm" data-act="logout">Выйти</button></div>
  </div>

  <div class="rowset">
    <div class="txt"><div class="t">Аватар</div>
      <div class="d">${AVATARS.length} портретов персонажей игр и аниме. Выберите любой — он сохранится сразу.</div></div>
  </div>

  <div class="panel">
    <div class="panel-head">${ic('spark', 17)} Сменить аватар <span class="right">${AVATARS.length} шт</span></div>
    <div class="chiprow" id="avaFilters">
      <button data-avaf="all" class="on">Все</button>
      <button data-avaf="f">Девушки</button>
      <button data-avaf="m">Парни</button>
      <button data-avaf="a">Звери</button>
      <span class="count" id="avaPick">Выбран: ${a.avatar + 1}</span>
    </div>
    <div class="avatars" id="avaGrid">${avatarGrid('all', a.avatar)}</div>
  </div>`;
}

function avatarGrid(filter, selected) {
  let out = '';
  for (const a of AVATARS) {
    if (filter === 'f' && a.cat !== 'f') continue;
    if (filter === 'm' && a.cat !== 'm') continue;
    if (filter === 'a' && a.cat !== 'a') continue;
    out += `<button data-avatar="${a.i}" class="${a.i === selected ? 'sel' : ''}" title="Аватар ${a.i + 1}">${avatarHTML(a.i, 54)}</button>`;
  }
  return out;
}

function bindSettings() {
  const admGo = $('#admGo');
  if (admGo) {
    const submit = async () => {
      try {
        S.adminItems = await call('admin_requests', { password: $('#admPass').value });
        S.adminPass = $('#admPass').value;
        S.adminOk = true;
        renderSettings();
        toast('Доступ открыт', 'ok');
      } catch (e) {
        const el = $('#admErr');
        el.hidden = false;
        el.textContent = 'Неверный пароль';
      }
    };
    admGo.addEventListener('click', submit);
    $('#admPass').addEventListener('keydown', (e) => { if (e.key === 'Enter') submit(); });
  }
  const admReload = $('#admReload');
  if (admReload) {
    admReload.addEventListener('click', async () => {
      try {
        S.adminItems = await call('admin_requests', { password: S.adminPass || '' });
      } catch {
        toast('Сессия истекла — введите пароль заново');
        S.adminOk = false;
        renderSettings();
      }
    });
  }
  $('#admLock')?.addEventListener('click', () => {
    S.adminOk = false;
    S.adminPass = '';
    S.adminItems = [];
    renderSettings();
  });
  const vol = $('#vol');
  if (vol) {
    vol.addEventListener('input', (e) => { $('#volVal').textContent = e.target.value; });
    vol.addEventListener('change', async (e) => { await saveSetting('soundVolume', Number(e.target.value)); });
  }
  const grid = $('#avaGrid');
  if (grid) {
    grid.addEventListener('click', async (e) => {
      const b = e.target.closest('[data-avatar]');
      if (!b) return;
      const idx = Number(b.dataset.avatar);
      try {
        S.acc = await call('save_profile', { nick: S.acc.nick, avatar: idx });
        renderIdentity();
        $('#acctAva').innerHTML = avatarHTML(idx, 60);
        grid.querySelectorAll('button').forEach(x => x.classList.toggle('sel', Number(x.dataset.avatar) === idx));
        $('#avaPick').textContent = `Выбран: ${idx + 1}`;
        toast('Аватар обновлён', 'ok');
      } catch (e2) { replayErr(e2); }
    });
  }
}

async function saveSetting(key, value) {
  const next = { ...S.settings, [key]: value };
  try {
    S.settings = await call('save_settings', { settings: next });
    S.nsfw = !!S.settings.nsfw;
    document.body.classList.toggle('nsfw', S.nsfw);
    return true;
  } catch (e) { replayErr(e); return false; }
}

/* ---------- модальные окна ---------- */
function openModal(html) {
  $('#modalBody').innerHTML = html;
  $('#modal').hidden = false;
}
function closeModal() { $('#modal').hidden = true; $('#modalBody').innerHTML = ''; }

async function requestsModal(prefill) {
  let items = S.requests;
  const render = () => `
    <h3>Заявки на читы</h3>
    <p class="muted">Оставьте название игры. Заявки копятся на этом устройстве и уходят в работу вместе с обновлением каталога читов.</p>
    <div class="inline-form">
      <input id="reqTitle" placeholder="Название игры" maxlength="80" spellcheck="false" value="${escapeHtml(prefill || '')}">
      <button class="btn sm" id="reqAdd">Добавить</button>
    </div>
    <div class="reqlist">
      ${items.length ? items.slice().reverse().map(r => `<div class="reqitem"><span>${escapeHtml(r.title)}</span><span class="st">В очереди${r.count > 1 ? ` · x${r.count}` : ''}</span></div>`).join('')
      : '<div class="muted" style="font-size:12px;padding:6px 0">Пока заявок нет.</div>'}
    </div>`;
  openModal(render());
  const bind = () => {
    $('#reqAdd').addEventListener('click', async () => {
      const title = $('#reqTitle').value.trim();
      if (!title) return;
      try {
        items = await call('request_cheat', { title });
        S.requests = items;
        openModal(render());
        bind();
        toast('Заявка сохранена', 'ok');
      } catch (e) { replayErr(e); }
    });
    $('#reqTitle').addEventListener('keydown', (e) => { if (e.key === 'Enter') $('#reqAdd').click(); });
  };
  bind();
}

function adultConfirm() {
  openModal(`
    <h3>Подтверждение возраста</h3>
    <p class="muted" style="margin-top:6px">Включение контента 18+ снимает размытие с обложек и открывает соответствующие жанры в фильтре.</p>
    <div class="fnote" style="margin-top:14px">Подтверждаю, что мне исполнилось 18 лет и я хочу видеть контент для взрослых.</div>
    <div class="mact">
      <button class="btn danger" id="nsfwYes">Мне есть 18 — включить</button>
      <button class="btn ghost" data-close>Отмена</button>
    </div>`);
  $('#nsfwYes').addEventListener('click', async () => {
    closeModal();
    if (await saveSetting('nsfw', true)) {
      renderSettings();
      toast('Контент 18+ включён', 'ok');
    }
  });
}

function deleteAccountModal() {
  openModal(`
    <h3>Удалить аккаунт</h3>
    <p class="muted" style="margin-top:6px">Будут удалены профиль, избранное и заявки. Игры на диске останутся на месте. Введите пароль, чтобы подтвердить.</p>
    <div class="field" style="margin-top:14px"><span>Пароль</span>
      <input id="delPass" type="password" maxlength="128" autocomplete="current-password">
    </div>
    <div class="form-error" id="delErr" hidden></div>
    <div class="mact">
      <button class="btn danger" id="delYes">Удалить навсегда</button>
      <button class="btn ghost" data-close>Отмена</button>
    </div>`);
  $('#delYes').addEventListener('click', async () => {
    try {
      await call('delete_account', { password: $('#delPass').value });
      S.acc = null;
      closeModal();
      toast('Аккаунт удалён', 'ok');
      setTimeout(() => location.reload(), 500);
    } catch (e) {
      const box = $('#delErr');
      box.textContent = replayErr(e);
      box.hidden = false;
    }
  });
}

function editNickModal() {
  openModal(`
    <h3>Изменить ник</h3>
    <div class="field" style="margin-top:12px"><span>Ник</span>
      <input id="nickInput" maxlength="24" value="${escapeHtml(S.acc.nick)}" spellcheck="false">
    </div>
    <div class="form-error" id="nickErr" hidden></div>
    <div class="mact"><button class="btn" id="nickSave">Сохранить</button><button class="btn ghost" data-close>Отмена</button></div>`);
  $('#nickSave').addEventListener('click', async () => {
    try {
      S.acc = await call('save_profile', { nick: $('#nickInput').value, avatar: S.acc.avatar });
      closeModal();
      renderIdentity();
      renderSettings();
      toast('Ник сохранён', 'ok');
    } catch (e) {
      const box = $('#nickErr');
      box.textContent = replayErr(e);
      box.hidden = false;
    }
  });
}

/* ---------- действия ---------- */
async function importFolder() {
  try {
    const path = await invoke('plugin:dialog|open', {
      options: { directory: true, multiple: false, title: 'Выберите папку с игрой' },
    });
    if (!path) return;
    const g = await call('import_folder', { path });
    await loadAll();
    toast(`Добавлено: ${g.title}`, 'ok');
    if (S.page === 'library') renderLibrary(); else if (S.page === 'game') renderGame(S.gameId); else renderHome();
  } catch (e) { replayErr(e); }
}

async function toggleFav(id) {
  try {
    const list = await call('toggle_favorite', { id });
    S.favs = new Set(list);
    toast(S.favs.has(id) ? 'Добавлено в избранное' : 'Убрано из избранного', 'ok');
    if (S.page === 'library') renderLibrary();
    else if (S.page === 'home') renderHome();
    else if (S.page === 'game') renderGame(S.gameId);
  } catch (e) { replayErr(e); }
}

async function launch(id) {
  try {
    await call('launch_game', { id });
    toast('Игра запускается', 'ok');
  } catch (e) { replayErr(e); }
}

/* ---------- события ---------- */
function bindGlobal() {
  const w = window.__TAURI__.window.getCurrentWindow();
  $('#btnMin').innerHTML = ic('min', 14);
  $('#btnMax').innerHTML = ic('max', 14);
  $('#btnClose').innerHTML = ic('close', 14);
  $('#btnMin').addEventListener('click', () => w.minimize());
  $('#btnMax').addEventListener('click', () => w.toggleMaximize());
  $('#btnClose').addEventListener('click', () => w.close());

  // глобальный поиск
  const gs = $('#globalSearch');
  gs.addEventListener('input', renderSearchPop);
  gs.addEventListener('focus', () => { if (gs.value.trim()) renderSearchPop(); });
  gs.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { gs.blur(); closeSearch(); }
    if (e.key === 'Enter') {
      const first = $('#searchPop .sres');
      if (first) { first.click(); }
    }
  });

  $('#authTabs').addEventListener('click', (e) => {
    const b = e.target.closest('[data-auth]');
    if (b) showAuth(b.dataset.auth);
  });
  $('#fEye').addEventListener('click', () => {
    const p = $('#fPass');
    const show = p.type === 'password';
    p.type = show ? 'text' : 'password';
    $('#fEye').innerHTML = ic(show ? 'eyeOff' : 'eye', 16);
  });
  $('#authForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const err = $('#authErr');
    err.hidden = true;
    const username = $('#fUser').value.trim();
    const password = $('#fPass').value;
    const btn = $('#authSubmit');
    btn.disabled = true;
    try {
      if (S.authMode === 'register') {
        if (password !== $('#fConfirm').value) throw 'Пароли не совпадают';
        S.acc = await call('register', { username, password, confirm: $('#fConfirm').value });
      } else {
        S.acc = await call('login', { username, password });
      }
      $('#fPass').value = '';
      $('#fConfirm').value = '';
      await enterApp();
    } catch (e2) {
      err.textContent = typeof e2 === 'string' ? e2 : (e2.message || String(e2));
      err.hidden = false;
    } finally { btn.disabled = false; }
  });

  $('#nav').addEventListener('click', (e) => {
    const b = e.target.closest('[data-page]');
    if (b) go(b.dataset.page);
  });
  $('#sideUser').addEventListener('click', () => go('account'));

  document.addEventListener('click', async (e) => {
    const t = e.target;

    if (!t.closest('.topsearch')) closeSearch();
    if (t.closest('[data-close]')) { closeModal(); return; }

    const page = t.closest('[data-page]');
    if (page) { go(page.dataset.page); return; }

    const game = t.closest('[data-game]');
    if (game) { go('game', game.dataset.game); return; }

    const fav = t.closest('[data-fav]');
    if (fav) { e.stopPropagation(); await toggleFav(fav.dataset.fav); return; }

    const tab = t.closest('[data-tab]');
    if (tab) { S.libTab = tab.dataset.tab; renderLibrary(); return; }

    const stab = t.closest('[data-stab]');
    if (stab) { S.setTab = stab.dataset.stab; renderSettings(); return; }

    const genre = t.closest('[data-genre]');
    if (genre) {
      const key = genre.dataset.genre;
      if (genre.dataset.adult && !S.nsfw) { toast('Сначала включите «Контент 18+» в настройках'); return; }
      if (S.genres.has(key)) S.genres.delete(key); else S.genres.add(key);
      openFilterModal();
      return;
    }

    const setBtn = t.closest('[data-set]');
    if (setBtn) {
      const key = setBtn.dataset.set;
      if (key === 'nsfw') {
        if (S.settings.nsfw) { if (await saveSetting('nsfw', false)) { renderSettings(); toast('Контент 18+ выключен'); } }
        else adultConfirm();
        return;
      }
      const val = !S.settings[key];
      if (await saveSetting(key, val)) renderSettings();
      return;
    }

    const avaf = t.closest('[data-avaf]');
    if (avaf) {
      $$('#avaFilters button').forEach(b => b.classList.toggle('on', b === avaf));
      $('#avaGrid').innerHTML = avatarGrid(avaf.dataset.avaf, S.acc.avatar);
      return;
    }

    const act = t.closest('[data-act]');
    if (act) {
      const a = act.dataset.act;
      if (a === 'library') go('library');
      if (a === 'home-more') appendHome();
      if (a === 'back') go('library');
      if (a === 'import') await importFolder();
      if (a === 'games-dir') { try { await call('open_games_folder'); } catch (err) { replayErr(err); } }
      if (a === 'requests') await requestsModal();
      if (a === 'reset-filter') { S.query = ''; S.genres.clear(); renderLibrary(); }
      if (a === 'clear-genres') { S.genres.clear(); openFilterModal(); }
      if (a === 'close-filter') { closeModal(); renderLibrary(); }
      if (a === 'delete-acc') deleteAccountModal();
      if (a === 'edit-nick') editNickModal();
      if (a === 'logout') { await call('logout'); S.acc = null; showAuth('login'); }
      if (a === 'copy-id') {
        try { await navigator.clipboard.writeText(S.acc.id); toast('ID скопирован', 'ok'); }
        catch { toast('Не удалось скопировать', 'err'); }
      }
      return;
    }

    const launchBtn = t.closest('[data-launch]');
    if (launchBtn) { await launch(launchBtn.dataset.launch); return; }

    const reqBtn = t.closest('[data-request]');
    if (reqBtn) { await requestsModal(reqBtn.dataset.request); return; }

    const openPath = t.closest('[data-openpath]');
    if (openPath) { try { await call('open_path', { path: openPath.dataset.openpath }); } catch (err) { replayErr(err); } return; }

    const openUrl = t.closest('[data-openurl]');
    if (openUrl) { try { await call('open_url', { url: openUrl.dataset.openurl }); } catch (err) { replayErr(err); } return; }

    const forget = t.closest('[data-forget]');
    if (forget) {
      try {
        await call('forget_folder', { id: forget.dataset.forget });
        await loadAll();
        toast('Игра убрана из библиотеки', 'ok');
        go('library');
      } catch (err) { replayErr(err); }
      return;
    }

    if (t.closest('#fbtn')) { openFilterModal(); return; }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { closeModal(); closeSearch(); }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      const q = $('#q');
      if (S.page === 'library' && q) q.focus();
      else $('#globalSearch').focus();
    }
  });
}

boot();
