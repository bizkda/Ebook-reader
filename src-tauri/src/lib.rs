// src-tauri/src/lib.rs
use tauri::Manager;
pub mod commands;
pub mod db;
pub mod models;

use db::init_db;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let mut builder = tauri::Builder::default()
        .plugin(tauri_plugin_http::init())
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_dialog::init());

    // The updater plugin is desktop-only; Android updates are downloaded as
    // APKs from GitHub Releases in the frontend.
    #[cfg(desktop)]
    {
        builder = builder
            .plugin(tauri_plugin_updater::Builder::new().build())
            .plugin(tauri_plugin_process::init());
    }

    builder
        .setup(|app| {
            let db_state = init_db(app);
            app.manage(db_state);
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            commands::book::add_book,
            commands::book::download_catalog_book,
            commands::book::list_books,
            commands::book::get_book,
            commands::book::delete_book,
            commands::book::set_book_cover,
            commands::bookmark::add_bookmark,
            commands::bookmark::list_bookmarks,
            commands::bookmark::delete_bookmark,
            commands::bookmark::update_bookmark_note,
            commands::progress::upsert_progress,
            commands::progress::get_progress,
            commands::progress::list_recently_read,
            commands::progress::list_all_progress,
            commands::update::get_install_channel,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
