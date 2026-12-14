use std::sync::Mutex;

use base64::{Engine, engine::general_purpose::STANDARD};
use tauri::{Manager, State};
use tauri_plugin_dialog::DialogExt;
use venus_core::{Counts, Db, Note, NoteFilter, NotePatch, NoteSummary, Notebook, TagCount};

type DbState<'a> = State<'a, Mutex<Db>>;

fn with<T>(db: DbState, f: impl FnOnce(&mut Db) -> venus_core::Result<T>) -> Result<T, String> {
    let mut db = db.lock().map_err(|e| e.to_string())?;
    f(&mut db).map_err(|e| e.to_string())
}

#[tauri::command]
async fn list_notebooks(db: DbState<'_>) -> Result<Vec<Notebook>, String> {
    with(db, |d| d.list_notebooks())
}

#[tauri::command]
async fn create_notebook(db: DbState<'_>, name: String, parent_id: Option<String>) -> Result<Notebook, String> {
    with(db, |d| d.create_notebook(&name, parent_id.as_deref()))
}

#[tauri::command]
async fn rename_notebook(db: DbState<'_>, id: String, name: String) -> Result<Notebook, String> {
    with(db, |d| d.rename_notebook(&id, &name))
}

#[tauri::command]
async fn set_notebook_icon(db: DbState<'_>, id: String, icon: Option<String>) -> Result<Notebook, String> {
    with(db, |d| d.set_notebook_icon(&id, icon.as_deref()))
}

#[tauri::command]
async fn move_notebook(db: DbState<'_>, id: String, parent_id: Option<String>) -> Result<Notebook, String> {
    with(db, |d| d.move_notebook(&id, parent_id.as_deref()))
}

#[tauri::command]
async fn place_notebook(db: DbState<'_>, id: String, parent_id: Option<String>, index: usize) -> Result<Notebook, String> {
    with(db, |d| d.place_notebook(&id, parent_id.as_deref(), index))
}

#[tauri::command]
async fn delete_notebook(db: DbState<'_>, id: String) -> Result<(), String> {
    with(db, |d| d.delete_notebook(&id))
}

#[tauri::command]
async fn list_notes(db: DbState<'_>, filter: NoteFilter) -> Result<Vec<NoteSummary>, String> {
    with(db, |d| d.list_notes(&filter))
}

#[tauri::command]
async fn get_note(db: DbState<'_>, id: String) -> Result<Note, String> {
    with(db, |d| d.get_note(&id))
}

#[tauri::command]
async fn create_note(db: DbState<'_>, notebook_id: Option<String>, template: Option<bool>) -> Result<Note, String> {
    with(db, |d| d.create_note(notebook_id.as_deref(), template.unwrap_or(false)))
}

#[tauri::command]
async fn update_note(db: DbState<'_>, id: String, patch: NotePatch) -> Result<Note, String> {
    with(db, |d| d.update_note(&id, patch))
}

#[tauri::command]
async fn reorder_notes(db: DbState<'_>, ids: Vec<String>) -> Result<(), String> {
    with(db, |d| d.reorder_notes(&ids))
}

#[tauri::command]
async fn trash_note(db: DbState<'_>, id: String) -> Result<(), String> {
    with(db, |d| d.trash_note(&id))
}

#[tauri::command]
async fn restore_note(db: DbState<'_>, id: String) -> Result<(), String> {
    with(db, |d| d.restore_note(&id))
}

#[tauri::command]
async fn empty_trash(db: DbState<'_>) -> Result<(), String> {
    with(db, |d| d.empty_trash())
}

#[tauri::command]
async fn delete_note_forever(db: DbState<'_>, id: String) -> Result<(), String> {
    with(db, |d| d.delete_note_forever(&id))
}

#[tauri::command]
async fn list_tags(db: DbState<'_>) -> Result<Vec<TagCount>, String> {
    with(db, |d| d.list_tags())
}

#[tauri::command]
async fn get_counts(db: DbState<'_>) -> Result<Counts, String> {
    with(db, |d| d.get_counts())
}

#[tauri::command]
async fn get_setting(db: DbState<'_>, key: String) -> Result<Option<String>, String> {
    with(db, |d| d.get_setting(&key))
}

#[tauri::command]
async fn set_setting(db: DbState<'_>, key: String, value: String) -> Result<(), String> {
    with(db, |d| d.set_setting(&key, &value))
}

#[tauri::command]
async fn save_file(db: DbState<'_>, request: tauri::ipc::Request<'_>) -> Result<String, String> {
    let tauri::ipc::InvokeBody::Raw(data) = request.body() else {
        return Err("expected raw bytes".into());
    };
    with(db, |d| d.add_file(data))
}

#[tauri::command]
async fn file_data_url(db: DbState<'_>, id: String) -> Result<String, String> {
    let (mime, data) = with(db, |d| d.get_file(&id))?;
    Ok(format!("data:{mime};base64,{}", STANDARD.encode(data)))
}

#[tauri::command]
async fn save_markdown_file(window: tauri::WebviewWindow, db: DbState<'_>, name: String, contents: String) -> Result<bool, String> {
    let picked = window.dialog().file().set_parent(&window).set_file_name(name).blocking_save_file();
    let Some(file) = picked else {
        return Ok(false);
    };
    let path = file.into_path().map_err(|e| e.to_string())?;
    let (text, images) = with(db, |d| d.detach_files(&contents, "images"))?;
    if !images.is_empty() {
        let folder = path.with_file_name("images");
        std::fs::create_dir_all(&folder).map_err(|e| e.to_string())?;
        for (name, data) in images {
            std::fs::write(folder.join(name), data).map_err(|e| e.to_string())?;
        }
    }
    std::fs::write(path, text).map_err(|e| e.to_string())?;
    Ok(true)
}

#[tauri::command]
async fn save_text_file(window: tauri::WebviewWindow, name: String, contents: String) -> Result<bool, String> {
    let picked = window.dialog().file().set_parent(&window).set_file_name(name).blocking_save_file();
    let Some(file) = picked else {
        return Ok(false);
    };
    let path = file.into_path().map_err(|e| e.to_string())?;
    std::fs::write(path, contents).map_err(|e| e.to_string())?;
    Ok(true)
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_dialog::init())
        .register_uri_scheme_protocol("venusfile", |ctx, request| {
            let id = request.uri().path().trim_start_matches('/');
            let db = ctx.app_handle().state::<Mutex<Db>>();
            let found = db.lock().ok().and_then(|d| d.get_file(id).ok());
            let (status, mime, data) = match found {
                Some((mime, data)) => (200, mime, data),
                None => (404, "text/plain".to_string(), Vec::new()),
            };
            tauri::http::Response::builder()
                .status(status)
                .header("Content-Type", mime)
                .header("Cache-Control", "max-age=31536000, immutable")
                .body(data)
                .unwrap()
        })
        .setup(|app| {
            let dir = app.path().app_data_dir()?;
            std::fs::create_dir_all(&dir)?;
            let db = Db::open(dir.join("venus.db"))?;
            app.manage(Mutex::new(db));
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            list_notebooks,
            create_notebook,
            rename_notebook,
            set_notebook_icon,
            move_notebook,
            place_notebook,
            delete_notebook,
            list_notes,
            get_note,
            create_note,
            update_note,
            reorder_notes,
            trash_note,
            restore_note,
            delete_note_forever,
            empty_trash,
            list_tags,
            get_counts,
            get_setting,
            set_setting,
            save_text_file,
            save_markdown_file,
            file_data_url,
            save_file
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
