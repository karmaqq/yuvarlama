/* ═══════════════════════════════════════════════════════════════════════════ */
/*                          MASAÜSTÜ KÖPRÜSÜ                                */
/* ═══════════════════════════════════════════════════════════════════════════ */

use std::{path::PathBuf, sync::Mutex, time::Duration};
use tauri::{Emitter, Manager, State};
use rollid_runtime::{ClientCommand, Game, GameEvent, Snapshot};

pub struct AppState {
    game: Mutex<Game>,
}

/* ─────────────────── snapshot ─────────────────── */
#[tauri::command]
fn snapshot(state: State<'_, AppState>) -> Result<Snapshot, String> {
    let game = state
        .game
        .lock()
        .map_err(|_| "Oyun kilidi alınamadı".to_string())?;
    Ok(game.snapshot())
}

/* ─────────────────── tick ─────────────────── */
#[tauri::command]
fn tick(state: State<'_, AppState>) -> Result<Vec<GameEvent>, String> {
    let mut game = state
        .game
        .lock()
        .map_err(|_| "Oyun kilidi alınamadı".to_string())?;
    Ok(game.tick_due())
}

/* ─────────────────── command ─────────────────── */
#[tauri::command]
fn command(state: State<'_, AppState>, cmd: ClientCommand) -> Result<Vec<GameEvent>, String> {
    let mut game = state
        .game
        .lock()
        .map_err(|_| "Oyun kilidi alınamadı".to_string())?;
    Ok(game.apply(cmd))
}

/* ─────────────────── resolve_save_path ─────────────────── */
fn resolve_save_path(directory: PathBuf) -> PathBuf {
    let save_path = directory.join("state.json");
    if save_path.exists() {
        return save_path;
    }
    if let Some(parent) = directory.parent() {
        let legacy = parent.join("com.esad.yuvarlama").join("state.json");
        if legacy.exists() {
            return legacy;
        }
    }
    save_path
}

/* ─────────────────── run ─────────────────── */
pub fn run() {
    tauri::Builder::default()
        .setup(|app| {
            let directory = app.path().app_data_dir()?;
            std::fs::create_dir_all(&directory)?;
            let save_path = resolve_save_path(directory);
            let game = Game::load(save_path);
            app.manage(AppState {
                game: Mutex::new(game),
            });

            let handle = app.handle().clone();
            tauri::async_runtime::spawn(async move {
                loop {
                    tokio::time::sleep(Duration::from_millis(120)).await;
                    let events = match handle.state::<AppState>().game.lock() {
                        Ok(mut game) => game.tick_due(),
                        Err(_) => Vec::new(),
                    };
                    for event in events {
                        let _ = handle.emit("game_event", event);
                    }
                }
            });
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![snapshot, tick, command])
        .run(tauri::generate_context!())
        .expect("Tauri başlatılamadı");
}
