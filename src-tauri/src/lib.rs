use std::fs::{self, OpenOptions};
use std::io::{self, Write};
use std::path::{Path, PathBuf};
use tauri::Manager;
use tauri::ipc::{InvokeBody, Request};

fn save_new(dir: &Path, name: &str, data: &[u8]) -> io::Result<PathBuf> {
    fs::create_dir_all(dir)?;
    let name: String = name
        .chars()
        .take(130)
        .map(|ch| {
            if ch.is_control() || "\\/:*?\"<>|".contains(ch) {
                '_'
            } else {
                ch
            }
        })
        .collect();
    let stem = name
        .strip_suffix(".png")
        .unwrap_or(&name)
        .trim_matches([' ', '.']);
    let stem = if stem.is_empty() { "慢递" } else { stem };
    for n in 0..10_000 {
        let file = if n == 0 {
            format!("{stem}.png")
        } else {
            format!("{stem} ({n}).png")
        };
        let path = dir.join(file);
        match OpenOptions::new().create_new(true).write(true).open(&path) {
            Ok(mut f) => {
                let result = f.write_all(data).and_then(|_| f.sync_all());
                drop(f);
                if let Err(error) = result {
                    let _ = fs::remove_file(&path);
                    return Err(error);
                }
                return Ok(path);
            }
            Err(e) if e.kind() == io::ErrorKind::AlreadyExists => continue,
            Err(e) => return Err(e),
        }
    }
    Err(io::Error::new(io::ErrorKind::AlreadyExists, "同名文件太多"))
}

#[tauri::command]
fn save_exported_png(app: tauri::AppHandle, request: Request<'_>) -> Result<String, String> {
    let InvokeBody::Raw(bytes) = request.body() else {
        return Err("未收到图片数据".into());
    };
    let split = bytes.iter().position(|b| *b == 0).ok_or("缺少文件名")?;
    let name = std::str::from_utf8(&bytes[..split]).map_err(|_| "文件名无效")?;
    let png = &bytes[split + 1..];
    if !png.starts_with(b"\x89PNG\r\n\x1a\n") || !png.ends_with(b"IEND\xaeB\x60\x82") {
        return Err("图片数据不完整，请重试".into());
    }
    let dir = if cfg!(windows) && Path::new(r"E:\codex").is_dir() {
        PathBuf::from(r"E:\codex\图片\慢递导出")
    } else {
        app.path().download_dir().map_err(|_| "无法定位下载目录")?
    };
    save_new(&dir, name, png)
        .map(|p| p.to_string_lossy().into_owned())
        .map_err(|e| {
            format!(
                "无法保存到 {}，请检查磁盘空间和写入权限。{e}",
                dir.display()
            )
        })
}

// WebView2 stores the previous version's localStorage under the application ID.
// Copy only that store, once, keeping the original profile and the source intact.
#[cfg(windows)]
fn migrate_profile(old: &Path, new: &Path) -> io::Result<()> {
    let rel = Path::new(r"EBWebView\Default\Local Storage\leveldb");
    let source = old.join(rel);
    let dest = new.join(rel);
    if dest.try_exists()? || !source.try_exists()? {
        return Ok(());
    }
    let staging = dest.with_file_name(format!("import-{}", std::process::id()));
    fs::create_dir_all(&staging)?;
    for entry in fs::read_dir(&source)? {
        let entry = entry?;
        if entry.file_type()?.is_file() && entry.file_name() != "LOCK" {
            fs::copy(entry.path(), staging.join(entry.file_name()))?;
        }
    }
    fs::rename(&staging, dest)
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .setup(|app| {
            let config = &app.config().app.windows[0];
            let mut window = tauri::WebviewWindowBuilder::from_config(app, config)?;
            #[cfg(windows)]
            if Path::new(r"E:\codex").is_dir()
                && std::env::var_os("WEBVIEW2_USER_DATA_FOLDER").is_none()
            {
                let target = PathBuf::from(r"E:\codex\工作区\慢递-本地数据");
                migrate_profile(&app.path().app_local_data_dir()?, &target)?;
                window = window.data_directory(target);
            }
            window.build()?;
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![save_exported_png])
        .run(tauri::generate_context!())
        .expect("无法启动慢递");
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn files_are_never_replaced() {
        let dir = std::env::temp_dir().join(format!("slowpost-test-{}", std::process::id()));
        let a = save_new(&dir, "../新:图.png", b"first").unwrap();
        let b = save_new(&dir, "../新:图.png", b"next").unwrap();
        assert_ne!(a, b);
        assert_eq!(a.parent(), Some(dir.as_path()));
        assert_eq!(fs::read(a).unwrap(), b"first");
        assert_eq!(fs::read(b).unwrap(), b"next");
    }
}
