mod auth;
mod games;
mod requests;
mod settings;

use serde::Serialize;
use std::sync::Mutex;
use std::time::{Duration, Instant};
use tauri::menu::{Menu, MenuItem};
use tauri::tray::TrayIconBuilder;
use tauri::{Manager, State, WindowEvent};

pub const AVATAR_COUNT: u32 = 250;

#[derive(Default)]
struct Session {
    user: Option<String>,
    fails: u32,
    locked_until: Option<Instant>,
}

impl Session {
    fn require(&self) -> Result<(), String> {
        if self.user.is_some() {
            Ok(())
        } else {
            Err("Нужно войти в аккаунт".into())
        }
    }
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct GamesPayload {
    games: Vec<games::Game>,
    catalog: Vec<games::Game>,
    favorites: Vec<String>,
    games_dir: String,
    nsfw: bool,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct AccountView {
    id: String,
    username: String,
    nick: String,
    avatar: u32,
    avatar_count: u32,
}

fn view(a: auth::PublicAccount) -> AccountView {
    AccountView {
        id: a.id,
        username: a.username,
        nick: a.nick,
        avatar: a.avatar,
        avatar_count: AVATAR_COUNT,
    }
}

#[tauri::command]
fn account(s: State<'_, Mutex<Session>>) -> Option<AccountView> {
    let s = s.lock().ok()?;
    if s.user.is_none() {
        return None;
    }
    auth::load().map(|a| view(a.into()))
}

#[tauri::command]
fn register(
    s: State<'_, Mutex<Session>>,
    username: String,
    password: String,
    confirm: String,
) -> Result<AccountView, String> {
    if password != confirm {
        return Err("Пароли не совпадают".into());
    }
    let acc = auth::register(username.trim(), &password)?;
    let mut s = s.lock().map_err(|_| "state")?;
    s.user = Some(acc.username.clone());
    remember_session(&acc.username);
    Ok(view(acc))
}

#[tauri::command]
fn login(s: State<'_, Mutex<Session>>, username: String, password: String) -> Result<AccountView, String> {
    let mut s = s.lock().map_err(|_| "state")?;
    if let Some(until) = s.locked_until {
        if Instant::now() < until {
            let left = (until - Instant::now()).as_secs() + 1;
            return Err(format!("Слишком много попыток. Подождите {left} с"));
        }
        s.locked_until = None;
        s.fails = 0;
    }
    match auth::login(username.trim(), &password) {
        Ok(acc) => {
            s.user = Some(acc.username.clone());
            s.fails = 0;
            remember_session(&acc.username);
            Ok(view(acc))
        }
        Err(e) => {
            s.fails += 1;
            if s.fails >= 5 {
                s.locked_until = Some(Instant::now() + Duration::from_secs(60));
                s.fails = 0;
            }
            Err(e)
        }
    }
}

#[tauri::command]
fn logout(s: State<'_, Mutex<Session>>) {
    if let Ok(mut s) = s.lock() {
        s.user = None;
    }
    forgot_session();
}

/// Запоминаем вход между запусками, чтобы не спрашивать пароль каждый раз.
fn remember_session(user: &str) {
    let _ = games::write_json("session.json", &user.to_string());
}

fn forgot_session() {
    let _ = std::fs::remove_file(games::data_dir().join("session.json"));
}

fn remembered_session() -> Option<String> {
    let user: String = games::read_json("session.json")?;
    // Сессия валидна, только пока на устройстве тот же аккаунт.
    auth::load().filter(|a| a.username == user).map(|a| a.username)
}

#[tauri::command]
fn save_profile(s: State<'_, Mutex<Session>>, nick: String, avatar: u32) -> Result<AccountView, String> {
    s.lock().map_err(|_| "state")?.require()?;
    let nick = nick.trim().to_string();
    if !(2..=24).contains(&nick.chars().count()) {
        return Err("Ник: от 2 до 24 символов".into());
    }
    if avatar >= AVATAR_COUNT {
        return Err("Такого аватара нет".into());
    }
    auth::update(|a| {
        a.nick = nick;
        a.avatar = avatar;
        Ok(())
    })
    .map(view)
}

#[tauri::command]
fn list_games(s: State<'_, Mutex<Session>>) -> Result<GamesPayload, String> {
    s.lock().map_err(|_| "state")?.require()?;
    let cfg = settings::load();
    let (games, favorites, games_dir) = games::snapshot();
    Ok(GamesPayload {
        games,
        catalog: games::catalog_only(),
        favorites,
        games_dir,
        nsfw: cfg.nsfw,
    })
}

#[tauri::command]
fn toggle_favorite(s: State<'_, Mutex<Session>>, id: String) -> Result<Vec<String>, String> {
    s.lock().map_err(|_| "state")?.require()?;
    games::toggle_favorite(&id)?;
    Ok(games::load_favorites())
}

#[tauri::command]
fn import_folder(s: State<'_, Mutex<Session>>, path: String) -> Result<games::Game, String> {
    s.lock().map_err(|_| "state")?.require()?;
    games::import_folder(&path)
}

#[tauri::command]
fn forget_folder(s: State<'_, Mutex<Session>>, id: String) -> Result<(), String> {
    s.lock().map_err(|_| "state")?.require()?;
    games::forget_folder(&id)
}

#[tauri::command]
fn open_games_folder() -> Result<(), String> {
    let dir = games::games_dir();
    std::process::Command::new("explorer")
        .arg(dir)
        .spawn()
        .map(|_| ())
        .map_err(|e| e.to_string())
}

#[tauri::command]
fn open_path(s: State<'_, Mutex<Session>>, path: String) -> Result<(), String> {
    s.lock().map_err(|_| "state")?.require()?;
    let p = std::path::PathBuf::from(&path);
    if !p.exists() {
        return Err("Папка не найдена".into());
    }
    std::process::Command::new("explorer")
        .arg(if p.is_file() {
            p.parent().map(|x| x.to_path_buf()).unwrap_or(p)
        } else {
            p
        })
        .spawn()
        .map(|_| ())
        .map_err(|e| e.to_string())
}

/// Открывает внешнюю ссылку в браузере по умолчанию. Допустимы только
/// страницы Steam и byrutgame.org — команда не должна запускать что угодно.
#[tauri::command]
fn open_url(s: State<'_, Mutex<Session>>, url: String) -> Result<(), String> {
    s.lock().map_err(|_| "state")?.require()?;
    let ok = url.starts_with("https://store.steampowered.com/")
        || url.starts_with("https://byrutgame.org/")
        || url.starts_with("https://www.google.com/search?q=site%3Abyrutgame.org");
    if !ok || url.contains(['"', '\n', '\r']) {
        return Err("Недопустимая ссылка".into());
    }
    std::process::Command::new("cmd")
        .args(["/C", "start", "", &url])
        .spawn()
        .map(|_| ())
        .map_err(|e| e.to_string())
}

#[tauri::command]
fn launch_game(s: State<'_, Mutex<Session>>, id: String) -> Result<(), String> {
    s.lock().map_err(|_| "state")?.require()?;
    let (list, _, _) = games::snapshot();
    let g = list
        .into_iter()
        .find(|g| g.id == id)
        .ok_or("Игра не найдена")?;
    let exe = g.exe.ok_or("В папке игры не найден .exe")?;
    let exe_path = std::path::PathBuf::from(&exe);
    let dir = exe_path.parent().map(|p| p.to_path_buf());
    let mut cmd = std::process::Command::new(&exe_path);
    if let Some(d) = dir {
        cmd.current_dir(d);
    }
    cmd.spawn().map(|_| ()).map_err(|e| format!("Не удалось запустить: {e}"))
}

#[tauri::command]
fn get_settings(s: State<'_, Mutex<Session>>) -> Result<settings::Settings, String> {
    s.lock().map_err(|_| "state")?.require()?;
    Ok(settings::load())
}

#[tauri::command]
fn save_settings(s: State<'_, Mutex<Session>>, settings: settings::Settings) -> Result<settings::Settings, String> {
    s.lock().map_err(|_| "state")?.require()?;
    settings::save(&settings)?;
    Ok(settings::load())
}

/// Админ-пароль даёт доступ к списку всех заявок на игры.
const ADMIN_PASSWORD: &str = "1234";

#[tauri::command]
fn admin_requests(s: State<'_, Mutex<Session>>, password: String) -> Result<Vec<requests::Request>, String> {
    s.lock().map_err(|_| "state")?.require()?;
    if password != ADMIN_PASSWORD {
        return Err("Неверный пароль".into());
    }
    let mut items = requests::list();
    // Новые заявки сверху, старые — внизу.
    items.sort_by(|a, b| b.created.cmp(&a.created));
    Ok(items)
}

#[tauri::command]
fn app_version() -> String {
    // «1.8.0» показываем как «1.8» — так же, как версия на странице релиза.
    env!("CARGO_PKG_VERSION").trim_end_matches(".0").to_string()
}

#[tauri::command]
fn delete_account(s: State<'_, Mutex<Session>>, password: String) -> Result<(), String> {
    let mut s = s.lock().map_err(|_| "state")?;
    s.require()?;
    auth::delete_account(&password)?;
    s.user = None;
    forgot_session();
    Ok(())
}

#[tauri::command]
fn list_requests(s: State<'_, Mutex<Session>>) -> Result<Vec<requests::Request>, String> {
    s.lock().map_err(|_| "state")?.require()?;
    Ok(requests::list())
}

#[tauri::command]
fn request_cheat(s: State<'_, Mutex<Session>>, title: String) -> Result<Vec<requests::Request>, String> {
    s.lock().map_err(|_| "state")?.require()?;
    requests::add(&title)
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let mut session = Session::default();
    if let Some(user) = remembered_session() {
        session.user = Some(user);
    }
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .manage(Mutex::new(session))
        .invoke_handler(tauri::generate_handler![
            account,
            register,
            login,
            logout,
            save_profile,
            list_games,
            toggle_favorite,
            import_folder,
            forget_folder,
            open_games_folder,
            open_path,
            open_url,
            launch_game,
            get_settings,
            save_settings,
            admin_requests,
            app_version,
            delete_account,
            list_requests,
            request_cheat
        ])
        .setup(|app| {
            // Размер и позиция через Win32: при масштабе Windows 125% winit
            // позиционирует окно в логических координатах и уводит его за экран.
            if let Some(w) = app.get_webview_window("main") {
                #[cfg(windows)]
                if let Ok(hwnd) = w.hwnd() {
                    unsafe {
                        #[link(name = "user32")]
                        extern "system" {
                            fn SetWindowPos(h: isize, after: isize, x: i32, y: i32, cx: i32, cy: i32, flags: u32) -> i32;
                            fn GetSystemMetrics(i: i32) -> i32;
                        }
                        let sw = GetSystemMetrics(0);
                        let sh = GetSystemMetrics(1);
                        let cw = (sw - 60).min(1480);
                        let ch = (sh - 110).min(940);
                        let x = (sw - cw) / 2;
                        let y = (sh - ch) / 2 - 10;
                        // SWP_NOZORDER | SWP_NOACTIVATE
                        SetWindowPos(hwnd.0 as isize, 0, x, y, cw, ch, 0x0004 | 0x0010);
                    }
                }
            }
            let open = MenuItem::with_id(app, "open", "Открыть FUSE", true, None::<&str>)?;
            let quit = MenuItem::with_id(app, "quit", "Выход", true, None::<&str>)?;
            let menu = Menu::with_items(app, &[&open, &quit])?;
            let icon = tauri::image::Image::from_bytes(include_bytes!("../icons/icon.png"))?;
            TrayIconBuilder::new()
                .icon(icon)
                .tooltip("FUSE")
                .menu(&menu)
                .show_menu_on_left_click(false)
                .on_menu_event(|app, e| match e.id().as_ref() {
                    "open" => {
                        if let Some(w) = app.get_webview_window("main") {
                            let _ = w.show();
                            let _ = w.unminimize();
                            let _ = w.set_focus();
                        }
                    }
                    "quit" => app.exit(0),
                    _ => {}
                })
                .on_tray_icon_event(|tray, event| {
                    if let tauri::tray::TrayIconEvent::Click { .. } = event {
                        if let Some(w) = tray.app_handle().get_webview_window("main") {
                            let _ = w.show();
                            let _ = w.set_focus();
                        }
                    }
                })
                .build(app)?;
            Ok(())
        })
        .on_window_event(|window, event| {
            if let WindowEvent::CloseRequested { api, .. } = event {
                if settings::load().close_to_tray {
                    api.prevent_close();
                    let _ = window.hide();
                }
            }
        })
        .run(tauri::generate_context!())
        .expect("error while running FUSE");
}
