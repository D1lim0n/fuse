use serde::{Deserialize, Serialize};
use std::collections::{HashMap, HashSet};
use std::fs;
use std::path::{Path, PathBuf};
use std::sync::OnceLock;

#[derive(Serialize, Deserialize, Clone, Debug)]
pub struct Game {
    pub id: String,
    pub title: String,
    pub source: String, // steam | folder | catalog
    pub genre: String,
    pub adult: bool,
    pub installed: bool,
    pub path: Option<String>,
    pub exe: Option<String>,
    pub appid: u64,
    pub cover: String,
    pub header: String,
    pub popular: bool,
    pub desc: String,
    pub release: String,
    #[serde(default)]
    pub release_year: String,
    #[serde(default)]
    pub update_year: String,
    #[serde(default)]
    pub byrut: String,
    #[serde(default)]
    pub about: String,
    #[serde(default)]
    pub size: String,
}

fn sizes() -> &'static HashMap<String, f64> {
    static MAP: OnceLock<HashMap<String, f64>> = OnceLock::new();
    MAP.get_or_init(|| {
        serde_json::from_str(include_str!("../resources/sizes.json")).unwrap_or_default()
    })
}

/// Человекочитаемый размер: «70 ГБ» или «650 МБ».
fn fmt_size(bytes: u64) -> String {
    let gb = bytes as f64 / (1024.0 * 1024.0 * 1024.0);
    if gb >= 1.0 {
        format!("{} ГБ", gb.round() as u64)
    } else {
        format!("{} МБ", (bytes as f64 / (1024.0 * 1024.0)).round() as u64)
    }
}

/// Размер из системных требований Steam (в ГБ), если известен.
fn size_for(appid: u64) -> String {
    if appid == 0 {
        return String::new();
    }
    match sizes().get(&appid.to_string()) {
        Some(&gb) if gb > 0.0 => {
            if gb >= 1.0 { format!("{} ГБ", gb.round() as u64) }
            else { format!("{} МБ", (gb * 1024.0).round() as u64) }
        }
        _ => String::new(),
    }
}

/// Суммарный размер папки игры (без захода в ярлыки и с ограничением глубины).
fn dir_size(path: &Path, depth: u8) -> u64 {
    let Ok(rd) = fs::read_dir(path) else { return 0 };
    let mut total = 0u64;
    for e in rd.flatten() {
        let p = e.path();
        if let Ok(md) = e.metadata() {
            if md.is_dir() {
                if depth < 8 { total += dir_size(&p, depth + 1); }
            } else {
                total += md.len();
            }
        }
    }
    total
}

#[derive(Deserialize, Default)]
struct YearEntry {
    #[serde(default)]
    r: String,
    #[serde(default)]
    u: String,
}

fn years() -> &'static HashMap<String, YearEntry> {
    static MAP: OnceLock<HashMap<String, YearEntry>> = OnceLock::new();
    MAP.get_or_init(|| {
        serde_json::from_str(include_str!("../resources/years.json")).unwrap_or_default()
    })
}

fn year_for(appid: u64) -> (String, String) {
    if appid == 0 {
        return (String::new(), String::new());
    }
    match years().get(&appid.to_string()) {
        Some(y) => (y.r.clone(), y.u.clone()),
        None => (String::new(), String::new()),
    }
}

// Ссылка на страницу игры в byrutgame.org (сопоставлено заранее).
fn byrut_for(appid: u64) -> String {
    if appid == 0 {
        return String::new();
    }
    byrut_links()
        .get(&appid.to_string())
        .cloned()
        .unwrap_or_default()
}

fn abouts() -> &'static HashMap<String, String> {
    static MAP: OnceLock<HashMap<String, String>> = OnceLock::new();
    MAP.get_or_init(|| {
        serde_json::from_str(include_str!("../resources/about.json")).unwrap_or_default()
    })
}

/// Полное официальное описание игры из Steam (на русском; для 18+ без
/// русского текста — машинный перевод).
fn about_for(appid: u64) -> String {
    if appid == 0 {
        return String::new();
    }
    abouts().get(&appid.to_string()).cloned().unwrap_or_default()
}

fn byrut_links() -> &'static HashMap<String, String> {
    static MAP: OnceLock<HashMap<String, String>> = OnceLock::new();
    MAP.get_or_init(|| {
        serde_json::from_str(include_str!("../resources/byrut.json")).unwrap_or_default()
    })
}

#[derive(Deserialize, Default)]
struct DescEntry {
    #[serde(default)]
    d: String,
    #[serde(default)]
    r: String,
}

fn descriptions() -> &'static HashMap<String, DescEntry> {
    static MAP: OnceLock<HashMap<String, DescEntry>> = OnceLock::new();
    MAP.get_or_init(|| {
        serde_json::from_str(include_str!("../resources/descriptions.json")).unwrap_or_default()
    })
}

fn desc_for(appid: u64) -> (String, String) {
    if appid == 0 {
        return (String::new(), String::new());
    }
    match descriptions().get(&appid.to_string()) {
        Some(d) => (d.d.clone(), d.r.clone()),
        None => (String::new(), String::new()),
    }
}

#[derive(Deserialize, Default)]
struct CoverEntry {
    #[serde(default)]
    c: String,
    #[serde(default)]
    h: String,
}

fn covers() -> &'static HashMap<String, CoverEntry> {
    static MAP: OnceLock<HashMap<String, CoverEntry>> = OnceLock::new();
    MAP.get_or_init(|| {
        serde_json::from_str(include_str!("../resources/covers.json")).unwrap_or_default()
    })
}

/// Точные URL обложек из Steam API: у части игр файлы лежат в папке с хешем.
/// Если записи нет — пробуем предсказуемый адрес, а UI ещё и подставит
/// горизонтальную капсулу, если вертикальная не открылась.
fn cover_for(appid: u64) -> (String, String) {
    if appid == 0 {
        return (String::new(), String::new());
    }
    if let Some(e) = covers().get(&appid.to_string()) {
        if !e.c.is_empty() {
            return (e.c.clone(), e.h.clone());
        }
    }
    let base = format!("https://cdn.cloudflare.steamstatic.com/steam/apps/{appid}");
    (format!("{base}/library_600x900.jpg"), format!("{base}/header.jpg"))
}

/// Ключ для поиска дублей: регистр, пунктуация и «— Remastered» не должны создавать копию.
fn norm_title(s: &str) -> String {
    let mut out = String::new();
    for c in s.to_lowercase().chars() {
        if c.is_alphanumeric() {
            out.push(c);
        } else if !out.ends_with(' ') {
            out.push(' ');
        }
    }
    out.trim().to_string()
}

#[derive(Serialize, Deserialize, Default, Clone)]
pub struct ImportedEntry {
    pub id: String,
    pub path: String,
}

pub fn data_dir() -> PathBuf {
    let d = dirs::data_dir()
        .unwrap_or_else(|| PathBuf::from("."))
        .join("FUSE");
    let _ = fs::create_dir_all(&d);
    d
}

pub fn games_dir() -> PathBuf {
    // Портативная папка рядом с exe: сюда пользователь кидает папки с играми.
    if let Ok(exe) = std::env::current_exe() {
        if let Some(dir) = exe.parent() {
            let d = dir.join("Games");
            if fs::create_dir_all(&d).is_ok() {
                return d;
            }
        }
    }
    let d = data_dir().join("games");
    let _ = fs::create_dir_all(&d);
    d
}

fn slug(s: &str) -> String {
    s.to_lowercase()
        .chars()
        .map(|c| if c.is_alphanumeric() { c } else { '-' })
        .collect::<String>()
        .trim_matches('-')
        .to_string()
}

pub fn read_json<T: for<'de> Deserialize<'de>>(name: &str) -> Option<T> {
    let p = data_dir().join(name);
    let txt = fs::read_to_string(p).ok()?;
    serde_json::from_str(&txt).ok()
}

pub fn write_json<T: Serialize>(name: &str, v: &T) -> Result<(), String> {
    let p = data_dir().join(name);
    let tmp = p.with_extension("tmp");
    let txt = serde_json::to_string_pretty(v).map_err(|e| e.to_string())?;
    fs::write(&tmp, txt).map_err(|e| e.to_string())?;
    fs::rename(&tmp, &p).map_err(|e| e.to_string())
}

// ---------- избранное и добавленные вручную папки ----------

pub fn load_favorites() -> Vec<String> {
    read_json("favorites.json").unwrap_or_default()
}

pub fn toggle_favorite(id: &str) -> Result<bool, String> {
    let mut favs = load_favorites();
    let added = if let Some(pos) = favs.iter().position(|x| x == id) {
        favs.remove(pos);
        false
    } else {
        favs.push(id.to_string());
        true
    };
    write_json("favorites.json", &favs)?;
    Ok(added)
}

pub fn load_imports() -> Vec<ImportedEntry> {
    read_json("library.json").unwrap_or_default()
}

/// Регистрирует внешнюю папку с игрой без копирования файлов.
pub fn import_folder(path: &str) -> Result<Game, String> {
    let p = PathBuf::from(path);
    if !p.is_dir() {
        return Err("Папка не найдена".into());
    }
    let title = p
        .file_name()
        .map(|s| s.to_string_lossy().to_string())
        .filter(|s| !s.is_empty())
        .unwrap_or_else(|| "Игра".into());
    let id = format!("folder:{}", slug(&title));
    let mut list = load_imports();
    if !list.iter().any(|i| i.id == id) {
        list.push(ImportedEntry {
            id: id.clone(),
            path: p.to_string_lossy().to_string(),
        });
        write_json("library.json", &list)?;
    }
    let meta = catalog_games()
        .into_iter()
        .find(|g| norm_title(&g.title) == norm_title(&title));
    let (appid, cover, header, genre, adult) = match meta {
        Some(m) => (m.appid, m.cover, m.header, m.genre, m.adult),
        None => (0, String::new(), String::new(), "Импортированная".to_string(), false),
    };
    let (desc, release) = desc_for(appid);
    Ok(Game {
        id,
        title,
        source: "folder".into(),
        genre,
        adult,
        installed: true,
        exe: exe_deep(&p),
        path: Some(p.to_string_lossy().to_string()),
        appid,
        cover,
        header,
        popular: false,
        desc,
        release,
        release_year: year_for(appid).0,
        update_year: year_for(appid).1,
        byrut: byrut_for(appid),
        about: about_for(appid),
        size: {
            let bytes = dir_size(&p, 0);
            if bytes > 0 { fmt_size(bytes) } else { size_for(appid) }
        },
    })
}

pub fn forget_folder(id: &str) -> Result<(), String> {
    let mut list = load_imports();
    list.retain(|i| i.id != id);
    write_json("library.json", &list)
}

fn exe_in(dir: &Path) -> Option<String> {
    let mut best: Option<(u64, String)> = None;
    let rd = fs::read_dir(dir).ok()?;
    for e in rd.flatten() {
        let p = e.path();
        if p.extension().map(|x| x.eq_ignore_ascii_case("exe")) == Some(true) {
            let name = p.file_name()?.to_string_lossy().to_lowercase();
            if name.starts_with("unins") || name.contains("crash") || name.contains("setup") {
                continue;
            }
            let size = e.metadata().map(|m| m.len()).unwrap_or(0);
            if best.as_ref().map(|b| size > b.0).unwrap_or(true) {
                best = Some((size, p.to_string_lossy().to_string()));
            }
        }
    }
    best.map(|b| b.1)
}

/// Walk up to two levels deep: dropped folders are often `<Game Title>\<Game Title>\bin\game.exe`.
fn exe_deep(dir: &Path) -> Option<String> {
    if let Some(e) = exe_in(dir) {
        return Some(e);
    }
    let skip = ["redist", "_commonredist", "directx", "vcredist", "dotnet", "support", "engine"];
    let rd = fs::read_dir(dir).ok()?;
    for e in rd.flatten() {
        let p = e.path();
        if !p.is_dir() {
            continue;
        }
        let name = p.file_name().map(|s| s.to_string_lossy().to_lowercase()).unwrap_or_default();
        if skip.iter().any(|s| name.contains(s)) {
            continue;
        }
        if let Some(x) = exe_in(&p) {
            return Some(x);
        }
        if let Ok(sub) = fs::read_dir(&p) {
            for s in sub.flatten() {
                if s.path().is_dir() {
                    let sn = s.file_name().to_string_lossy().to_lowercase();
                    if skip.iter().any(|k| sn.contains(k)) {
                        continue;
                    }
                    if let Some(x) = exe_in(&s.path()) {
                        return Some(x);
                    }
                }
            }
        }
    }
    None
}

pub fn folder_games() -> Vec<Game> {
    let mut out = Vec::new();
    let mut seen: Vec<String> = Vec::new();
    let mut push = |p: PathBuf, out: &mut Vec<Game>| {
        let title = p
            .file_name()
            .map(|s| s.to_string_lossy().to_string())
            .unwrap_or_default();
        if title.is_empty() || !p.is_dir() {
            return;
        }
        let id = format!("folder:{}", slug(&title));
        if seen.contains(&id) {
            return;
        }
        seen.push(id.clone());
        // Папку импорта часто называют как игру из каталога — берём оттуда обложку.
        let key = norm_title(&title);
        let meta = catalog_games()
            .into_iter()
            .find(|g| norm_title(&g.title) == key);
        let (appid, cover, header, genre, adult) = match meta {
            Some(m) => (m.appid, m.cover, m.header, m.genre, m.adult),
            None => (0, String::new(), String::new(), "Импортированная".to_string(), false),
        };
        let (desc, release) = desc_for(appid);
        out.push(Game {
            id,
            title,
            source: "folder".into(),
            genre,
            adult,
            installed: true,
            exe: exe_deep(&p),
            path: Some(p.to_string_lossy().to_string()),
            appid,
            cover,
            header,
            popular: false,
            desc,
            release,
            release_year: year_for(appid).0,
            update_year: year_for(appid).1,
            byrut: byrut_for(appid),
            about: about_for(appid),
            size: {
                let b = dir_size(&p, 0);
                if b > 0 { fmt_size(b) } else { size_for(appid) }
            },
        });
    };
    if let Ok(rd) = fs::read_dir(games_dir()) {
        for e in rd.flatten() {
            push(e.path(), &mut out);
        }
    }
    for i in load_imports() {
        push(PathBuf::from(i.path), &mut out);
    }
    out
}

#[cfg(windows)]
fn steam_root() -> Option<PathBuf> {
    use winreg::enums::HKEY_CURRENT_USER;
    use winreg::RegKey;
    let hkcu = RegKey::predef(HKEY_CURRENT_USER);
    let k = hkcu.open_subkey("Software\\Valve\\Steam").ok()?;
    let p: String = k.get_value("SteamPath").ok()?;
    Some(PathBuf::from(p))
}

#[cfg(not(windows))]
fn steam_root() -> Option<PathBuf> {
    None
}

fn vdf_value(text: &str, key: &str) -> Option<String> {
    let needle = format!("\"{}\"", key);
    let i = text.find(&needle)? + needle.len();
    let rest = &text[i..];
    let start = rest.find('"')? + 1;
    let end = rest[start..].find('"')? + start;
    Some(rest[start..end].to_string())
}

pub fn steam_games() -> Vec<Game> {
    let mut out = Vec::new();
    let Some(root) = steam_root() else {
        return out;
    };
    let mut libs = vec![root.clone()];
    if let Ok(vdf) = fs::read_to_string(root.join("steamapps\\libraryfolders.vdf")) {
        for line in vdf.lines() {
            let l = line.trim();
            if l.starts_with("\"path\"") {
                if let Some(p) = vdf_value(l, "path") {
                    let pb = PathBuf::from(p.replace("\\\\", "\\"));
                    if !libs.contains(&pb) {
                        libs.push(pb);
                    }
                }
            }
        }
    }
    for lib in libs {
        let apps = lib.join("steamapps");
        let Ok(rd) = fs::read_dir(&apps) else {
            continue;
        };
        for e in rd.flatten() {
            let p = e.path();
            let name = p.file_name().map(|s| s.to_string_lossy().to_string()).unwrap_or_default();
            if !name.starts_with("appmanifest_") || !name.ends_with(".acf") {
                continue;
            }
            let Ok(txt) = fs::read_to_string(&p) else {
                continue;
            };
            let Some(title) = vdf_value(&txt, "name") else {
                continue;
            };
            let Some(dir) = vdf_value(&txt, "installdir") else {
                continue;
            };
            // Служебные пакеты Steam не игры.
            let ld = dir.to_lowercase();
            if ["steamworks common", "steam linux runtime", "proton", "steamvr", "steam controller"]
                .iter()
                .any(|s| ld.contains(s))
            {
                continue;
            }
            let install = apps.join("common").join(&dir);
            let appid: u64 = name[12..name.len() - 4].parse().unwrap_or(0);
            let (cover, header) = cover_for(appid);
            let (desc, release) = desc_for(appid);
            // Steam хранит реальный размер в манифесте; если поля нет — считаем папку.
            let size_bytes: u64 = vdf_value(&txt, "SizeOnDisk")
                .and_then(|v| v.parse().ok())
                .unwrap_or(0);
            let size = if size_bytes > 0 { fmt_size(size_bytes) } else {
                let b = dir_size(&install, 0);
                if b > 0 { fmt_size(b) } else { size_for(appid) }
            };
            out.push(Game {
                id: format!("steam:{appid}"),
                title,
                source: "steam".into(),
                genre: String::new(),
                adult: false,
                installed: true,
                path: Some(install.to_string_lossy().to_string()),
                exe: exe_deep(&install),
                appid,
                cover,
                header,
                popular: false,
                desc,
                release,
                release_year: year_for(appid).0,
                update_year: year_for(appid).1,
                byrut: byrut_for(appid),
                about: about_for(appid),
                size,
            });
        }
    }
    out
}

/// Каталог игр: данные, а не код. Строки вида "Название|Жанр,Жанр|appid".
const CATALOG: &str = include_str!("../resources/catalog.txt");

/// Сколько игр каталога показываем на главной прокруткой; остальные — только через поиск.
const HOME_CATALOG: usize = 500;

pub fn catalog_games() -> Vec<Game> {
    CATALOG
        .lines()
        .filter_map(|l| {
            let l = l.trim();
            if l.is_empty() || l.starts_with('#') {
                return None;
            }
            let mut parts = l.split('|');
            let title = parts.next().unwrap_or("").trim();
            let genre = parts.next().unwrap_or("").trim();
            if title.is_empty() {
                return None;
            }
            let appid: u64 = parts.next().unwrap_or("0").trim().parse().unwrap_or(0);
            let (cover, header) = cover_for(appid);
            let (desc, release) = desc_for(appid);
            Some(Game {
                id: format!("catalog:{}", slug(title)),
                title: title.to_string(),
                source: "catalog".into(),
                genre: genre.replace("Взрослый 18+", "18+"),
                adult: genre.contains("18+"),
                installed: false,
                path: None,
                exe: None,
                appid,
                cover,
                header,
                popular: false,
                desc,
                release,
                release_year: year_for(appid).0,
                update_year: year_for(appid).1,
                byrut: byrut_for(appid),
                about: about_for(appid),
                size: size_for(appid),
            })
        })
        .collect()
}

/// Каталог без установленных игр — именно он идёт на главную.
pub fn catalog_only() -> Vec<Game> {
    let (installed, _, _) = snapshot();
    let keys: HashSet<String> = installed
        .iter()
        .filter(|g| g.installed)
        .map(|g| norm_title(&g.title))
        .collect();
    let apps: HashSet<u64> = installed
        .iter()
        .filter(|g| g.installed && g.appid > 0)
        .map(|g| g.appid)
        .collect();
    let mut list: Vec<Game> = catalog_games()
        .into_iter()
        .filter(|g| !keys.contains(&norm_title(&g.title)) && (g.appid == 0 || !apps.contains(&g.appid)))
        .collect();
    // Сначала игры с обложкой — главная не должна начинаться с серых заглушек.
    list.sort_by_key(|g| g.cover.is_empty());
    list.into_iter()
        .enumerate()
        .map(|(i, mut g)| {
            g.popular = i < HOME_CATALOG;
            g
        })
        .collect()
}
/// Всё, что показывает приложение: своя библиотека + каталог.
pub fn snapshot() -> (Vec<Game>, Vec<String>, String) {
    let favs = load_favorites();
    let meta: Vec<Game> = catalog_games();

    let mut installed: Vec<Game> = Vec::new();
    installed.extend(steam_games());
    installed.extend(folder_games());

    // Дубли: одна и та же игра из двух библиотек Steam или папка с тем же названием.
    let mut seen_app: HashSet<u64> = HashSet::new();
    let mut seen_title: HashSet<String> = HashSet::new();
    installed.retain(|g| {
        let key = norm_title(&g.title);
        if seen_title.contains(&key) || (g.appid > 0 && seen_app.contains(&g.appid)) {
            return false;
        }
        seen_title.insert(key);
        if g.appid > 0 {
            seen_app.insert(g.appid);
        }
        true
    });
    installed.sort_by(|a, b| a.title.to_lowercase().cmp(&b.title.to_lowercase()));

    // Жанр и обложку установленной игры берём из каталога (по appid или названию).
    for g in installed.iter_mut() {
        let m = meta.iter().find(|m| {
            (g.appid > 0 && m.appid == g.appid) || norm_title(&m.title) == norm_title(&g.title)
        });
        if let Some(m) = m {
            if g.genre.is_empty() || g.genre == "Импортированная" {
                g.genre = m.genre.clone();
            }
            g.adult = m.adult;
            if g.cover.is_empty() {
                g.cover = m.cover.clone();
                g.header = m.header.clone();
            }
            if g.appid == 0 {
                g.appid = m.appid;
            }
            if g.desc.is_empty() {
                g.desc = m.desc.clone();
                g.release = m.release.clone();
            }
            if g.size.is_empty() {
                g.size = m.size.clone();
            }
        }
    }

    let mut out = installed;
    for g in meta {
        if seen_title.contains(&norm_title(&g.title)) || (g.appid > 0 && seen_app.contains(&g.appid)) {
            continue;
        }
        out.push(g);
    }
    (out, favs, games_dir().to_string_lossy().to_string())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn vdf_parsing() {
        let t = "\"AppState\"\n{\n\t\"appid\"\t\t\"123\"\n\t\"name\"\t\t\"Test Game\"\n\t\"installdir\"\t\t\"TestGame\"\n}";
        assert_eq!(vdf_value(t, "name").as_deref(), Some("Test Game"));
        assert_eq!(vdf_value(t, "installdir").as_deref(), Some("TestGame"));
        assert_eq!(slug("Half-Life 2!"), "half-life-2");
        assert_eq!(fmt_size(70 * 1024 * 1024 * 1024), "70 ГБ");
        assert_eq!(fmt_size(650 * 1024 * 1024), "650 МБ");
    }

    #[test]
    fn catalog_is_well_formed() {
        let games = catalog_games();
        assert!(games.len() > 250, "каталог подозрительно мал: {}", games.len());
        assert!(games.iter().any(|g| g.adult));
        assert!(games.iter().all(|g| !g.title.is_empty()));
        let ids: std::collections::HashSet<_> = games.iter().map(|g| &g.id).collect();
        assert_eq!(ids.len(), games.len(), "дубли id в каталоге");
    }
}
