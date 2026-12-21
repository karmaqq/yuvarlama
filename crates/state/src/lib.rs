/* ═══════════════════════════════════════════════════════════════════════════ */
/*                          KALICILIK                                       */
/* ═══════════════════════════════════════════════════════════════════════════ */

use serde::{de::DeserializeOwned, Serialize};
use std::{fs, path::Path};

/* ─────────────────── load_or_default ─────────────────── */
pub fn load_or_default<T: DeserializeOwned + Default>(path: &Path) -> T {
    if let Ok(content) = fs::read_to_string(path) {
        if let Ok(value) = serde_json::from_str::<T>(&content) {
            return value;
        }
    }
    T::default()
}

/* ─────────────────── save ─────────────────── */
pub fn save<T: Serialize>(path: &Path, value: &T) -> std::io::Result<()> {
    if let Some(parent) = path.parent() {
        fs::create_dir_all(parent)?;
    }
    let text = serde_json::to_string_pretty(value).map_err(std::io::Error::other)?;
    fs::write(path, text)
}
