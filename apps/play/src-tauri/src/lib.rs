//! The native shell of Zero1 Play.
//!
//! All features live in the shared web application. The shell adds what a browser
//! cannot do: native storage, file dialogs, updates, and opening `.zero1` files by
//! double-click. The page never receives a general "read any file" ability; opened
//! files are handed over one by one, and only when they are Zero1 files.

use std::path::{Path, PathBuf};
use std::sync::Mutex;

use tauri::ipc::Response;
use tauri::webview::{PermissionKind, PermissionResponse};
use tauri::{AppHandle, Emitter, Manager, State};

/// Generous, but it stops somebody from opening a film as an activity.
const MAX_FILE_BYTES: u64 = 600 * 1024 * 1024;

/// Files the user opened that the page has not picked up yet.
#[derive(Default)]
struct OpenedFiles(Mutex<Vec<PathBuf>>);

fn is_zero1_file(path: &Path) -> bool {
    path.extension()
        .and_then(|extension| extension.to_str())
        .is_some_and(|extension| matches!(extension.to_ascii_lowercase().as_str(), "zero1" | "zero1pack"))
}

/// Remembers the Zero1 files among some command line arguments and tells the page.
fn receive_files(app: &AppHandle, arguments: impl IntoIterator<Item = String>) {
    let files: Vec<PathBuf> = arguments
        .into_iter()
        .map(PathBuf::from)
        .filter(|path| is_zero1_file(path) && path.is_file())
        .collect();
    if files.is_empty() {
        return;
    }
    if let Ok(mut waiting) = app.state::<OpenedFiles>().0.lock() {
        waiting.extend(files);
    }
    let _ = app.emit("zero1://files-opened", ());
}

/// Hands the next opened file to the page: its name as UTF-8, a zero byte, then its
/// content. An empty answer means that no file is waiting. Raw bytes, because a pack
/// of many megabytes would take far too long as JSON.
#[tauri::command]
async fn take_opened_file(waiting: State<'_, OpenedFiles>) -> Result<Response, String> {
    let next = {
        let mut files = waiting.0.lock().map_err(|error| error.to_string())?;
        if files.is_empty() { None } else { Some(files.remove(0)) }
    };
    let Some(path) = next else {
        return Ok(Response::new(Vec::new()));
    };
    let size = std::fs::metadata(&path).map_err(|error| error.to_string())?.len();
    if size > MAX_FILE_BYTES {
        return Err("The file is too large.".to_string());
    }
    let name = path.file_name().map(|name| name.to_string_lossy().into_owned()).unwrap_or_default();
    let content = std::fs::read(&path).map_err(|error| error.to_string())?;
    let mut answer = Vec::with_capacity(name.len() + 1 + content.len());
    answer.extend_from_slice(name.as_bytes());
    answer.push(0);
    answer.extend_from_slice(&content);
    Ok(Response::new(answer))
}

/// Without a graphics card, the browser engine of Linux lets the processor imitate one.
/// Drawing without the detour is more than twice as fast. Older versions ignore the wish.
#[cfg(target_os = "linux")]
fn draw_fast_without_graphics_card() {
    const WISH: &str = "WEBKIT_SKIA_ENABLE_CPU_RENDERING";
    let has_card = std::fs::read_dir("/dev/dri")
        .is_ok_and(|devices| devices.flatten().any(|device| device.file_name().to_string_lossy().starts_with("renderD")));
    if !has_card && std::env::var_os(WISH).is_none() {
        std::env::set_var(WISH, "1");
    }
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    #[cfg(target_os = "linux")]
    draw_fast_without_graphics_card();

    let context: tauri::Context<tauri::Wry> = tauri::generate_context!();
    let mut builder = tauri::Builder::default();

    // Must be the first plugin: a second start only brings the running app to the
    // front and passes on the file that was opened.
    #[cfg(desktop)]
    {
        builder = builder.plugin(tauri_plugin_single_instance::init(|app, arguments, _folder| {
            receive_files(app, arguments.into_iter().skip(1));
            if let Some(window) = app.get_webview_window("main") {
                let _ = window.unminimize();
                let _ = window.set_focus();
            }
        }));
    }

    // App updates need an address and a public key. See docs/DEPLOYMENT.md.
    if context.config().plugins.0.contains_key("updater") {
        builder = builder.plugin(tauri_plugin_updater::Builder::new().build());
    }

    builder
        .plugin(tauri_plugin_sql::Builder::default().build())
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_process::init())
        .manage(OpenedFiles::default())
        .invoke_handler(tauri::generate_handler![take_opened_file])
        // The page asks when a grown-up presses "Record". Without an answer from us, Linux
        // refuses, and Windows asks on behalf of an address that nobody knows.
        .on_permission_request(|_webview, kind| match kind {
            PermissionKind::Microphone => PermissionResponse::Allow,
            _ => PermissionResponse::Default,
        })
        .setup(|app| {
            receive_files(app.handle(), std::env::args().skip(1));
            Ok(())
        })
        .build(context)
        .expect("Zero1 Play could not start")
        .run(|_app, _event| {
            // macOS delivers opened files as an event instead of an argument.
            #[cfg(any(target_os = "macos", target_os = "ios"))]
            if let tauri::RunEvent::Opened { urls } = _event {
                let files = urls
                    .into_iter()
                    .filter_map(|url| url.to_file_path().ok())
                    .map(|path| path.to_string_lossy().into_owned());
                receive_files(_app, files);
            }
        });
}

#[cfg(test)]
mod tests {
    use super::is_zero1_file;
    use std::path::Path;

    #[test]
    fn only_zero1_files_are_accepted() {
        assert!(is_zero1_file(Path::new("C:/Users/a/Farm_Animals.zero1")));
        assert!(is_zero1_file(Path::new("/media/usb/Christmas.ZERO1PACK")));
        assert!(!is_zero1_file(Path::new("C:/Windows/system32/cmd.exe")));
        assert!(!is_zero1_file(Path::new("zero1")));
    }
}
