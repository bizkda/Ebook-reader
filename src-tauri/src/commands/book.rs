// src-tauri/src/commands/book.rs
use crate::db::DbState;
use crate::models::book::{Book, NewBook};
use rusqlite::params;
use rusqlite::OptionalExtension;
use tauri::{Manager, State};
use uuid::Uuid;

/// Downloads a catalog EPUB straight into `<app_data>/books/<file_name>`.
///
/// Doing the download in Rust avoids sending large binary payloads back to the
/// webview, which is unreliable when Tauri falls back from the custom IPC
/// protocol to `postMessage`.
#[tauri::command]
pub async fn download_catalog_book(
    app: tauri::AppHandle,
    url: String,
    file_name: String,
) -> Result<String, String> {
    let parsed = reqwest::Url::parse(&url).map_err(|e| format!("Invalid URL: {e}"))?;
    if parsed.scheme() != "https" {
        return Err("Only https URLs are allowed".into());
    }
    let host = parsed.host_str().unwrap_or_default();
    if host != "gutenberg.org" && !host.ends_with(".gutenberg.org") {
        return Err(format!("Refusing to download from {host}"));
    }
    if file_name.is_empty()
        || file_name.contains('/')
        || file_name.contains('\\')
        || file_name.contains("..")
    {
        return Err("Invalid file name".into());
    }

    let books_dir = app
        .path()
        .app_data_dir()
        .map_err(|e| format!("Could not resolve app data dir: {e}"))?
        .join("books");
    std::fs::create_dir_all(&books_dir).map_err(|e| e.to_string())?;

    let res = reqwest::get(parsed)
        .await
        .map_err(|e| format!("Download failed: {e}"))?
        .error_for_status()
        .map_err(|e| format!("Download failed: {e}"))?;
    let bytes = res
        .bytes()
        .await
        .map_err(|e| format!("Download failed while reading body: {e}"))?;

    if bytes.len() < 4 || &bytes[..2] != b"PK" {
        return Err("Downloaded file is not a valid EPUB".into());
    }

    let dest = books_dir.join(&file_name);
    std::fs::write(&dest, &bytes).map_err(|e| format!("Could not save book: {e}"))?;
    Ok(dest.to_string_lossy().into_owned())
}

#[tauri::command]
pub fn add_book(state: State<DbState>, new: NewBook) -> Result<Book, String> {
    let conn = state.conn.lock().map_err(|e| e.to_string())?;
    let now = chrono::Utc::now().to_rfc3339();
    let id = Uuid::new_v4().to_string();

    conn.execute(
        "INSERT INTO books (id, title, author, file_path, cover_path, format, added_at, total_pages, updated_at)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?7)",
        params![id, new.title, new.author, new.file_path, new.cover_path, new.format, now, new.total_pages],
    )
    .map_err(|e| e.to_string())?;

    Ok(Book {
        id,
        title: new.title,
        author: new.author,
        file_path: new.file_path,
        cover_path: new.cover_path,
        format: new.format,
        added_at: now.clone(),
        total_pages: new.total_pages,
        updated_at: now,
    })
}

#[tauri::command]
pub fn list_books(state: State<DbState>) -> Result<Vec<Book>, String> {
    let conn = state.conn.lock().map_err(|e| e.to_string())?;
    let mut stmt = conn
        .prepare(
            "SELECT id, title, author, file_path, cover_path, format, added_at, total_pages, updated_at
             FROM books ORDER BY added_at DESC",
        )
        .map_err(|e| e.to_string())?;

    let rows = stmt
        .query_map([], |row| {
            Ok(Book {
                id: row.get(0)?,
                title: row.get(1)?,
                author: row.get(2)?,
                file_path: row.get(3)?,
                cover_path: row.get(4)?,
                format: row.get(5)?,
                added_at: row.get(6)?,
                total_pages: row.get(7)?,
                updated_at: row.get(8)?,
            })
        })
        .map_err(|e| e.to_string())?;

    rows.collect::<Result<Vec<_>, _>>()
        .map_err(|e| e.to_string())
}

#[tauri::command]
pub fn get_book(state: State<DbState>, id: String) -> Result<Option<Book>, String> {
    let conn = state.conn.lock().map_err(|e| e.to_string())?;
    conn.query_row(
        "SELECT id, title, author, file_path, cover_path, format, added_at, total_pages, updated_at
         FROM books WHERE id = ?1",
        params![id],
        |row| {
            Ok(Book {
                id: row.get(0)?,
                title: row.get(1)?,
                author: row.get(2)?,
                file_path: row.get(3)?,
                cover_path: row.get(4)?,
                format: row.get(5)?,
                added_at: row.get(6)?,
                total_pages: row.get(7)?,
                updated_at: row.get(8)?,
            })
        },
    )
    .optional()
    .map_err(|e| e.to_string())
}

#[tauri::command]
pub fn delete_book(state: State<DbState>, id: String) -> Result<(), String> {
    let conn = state.conn.lock().map_err(|e| e.to_string())?;
    conn.execute("DELETE FROM books WHERE id = ?1", params![id])
        .map_err(|e| e.to_string())?;
    Ok(())
}
#[tauri::command]
pub fn set_book_cover(state: State<DbState>, id: String, cover_path: String) -> Result<(), String> {
    let conn = state.conn.lock().map_err(|e| e.to_string())?;
    let now = chrono::Utc::now().to_rfc3339();
    conn.execute(
        "UPDATE books SET cover_path = ?1, updated_at = ?2 WHERE id = ?3",
        params![cover_path, now, id],
    )
    .map_err(|e| e.to_string())?;
    Ok(())
}
