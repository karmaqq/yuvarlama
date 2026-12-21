/* ═══════════════════════════════════════════════════════════════════════════ */
/*                          DELTA ARACI                                     */
/* ═══════════════════════════════════════════════════════════════════════════ */

use std::{env, fs, process::ExitCode};

const USAGE: &str = "yuvarlama-delta <diff|apply|verify> <eski> <yeni|yasak> <cikti>";

/* ─────────────────── fail ─────────────────── */
fn fail(message: &str) -> ExitCode {
    eprintln!("delta: {message}");
    ExitCode::from(1)
}

/* ─────────────────── read ─────────────────── */
fn read(path: &str) -> Result<Vec<u8>, String> {
    fs::read(path).map_err(|error| format!("{path} okunamadı: {error}"))
}

/* ─────────────────── write ─────────────────── */
fn write(path: &str, data: &[u8]) -> Result<(), String> {
    fs::write(path, data).map_err(|error| format!("{path} yazılamadı: {error}"))
}

/* ─────────────────── run_diff ─────────────────── */
fn run_diff(old_path: &str, new_path: &str, patch_path: &str) -> Result<(), String> {
    let old = read(old_path)?;
    let new = read(new_path)?;
    let mut patch = Vec::new();
    bsdiff::diff(&old, &new, &mut patch).map_err(|error| format!("diff başarısız: {error}"))?;
    write(patch_path, &patch)?;
    println!("yasak yazıldı: {patch_path} ({} bayt)", patch.len());
    Ok(())
}

/* ─────────────────── run_apply ─────────────────── */
fn run_apply(old_path: &str, patch_path: &str, out_path: &str) -> Result<(), String> {
    let old = read(old_path)?;
    let patch = read(patch_path)?;
    let mut source = patch.as_slice();
    let mut output = Vec::new();
    bsdiff::patch(&old, &mut source, &mut output)
        .map_err(|error| format!("patch uygulanamadı: {error}"))?;
    write(out_path, &output)?;
    println!("uygulandı: {out_path} ({} bayt)", output.len());
    Ok(())
}

/* ─────────────────── run_verify ─────────────────── */
fn run_verify(old_path: &str, patch_path: &str, expected_path: &str) -> Result<(), String> {
    let old = read(old_path)?;
    let patch = read(patch_path)?;
    let expected = read(expected_path)?;
    let mut source = patch.as_slice();
    let mut output = Vec::new();
    bsdiff::patch(&old, &mut source, &mut output)
        .map_err(|error| format!("patch uygulanamadı: {error}"))?;
    if output != expected {
        return Err("patch sonucu beklenen dosyayla eşleşmiyor".into());
    }
    println!("doğrulandı: {} bayt", output.len());
    Ok(())
}

/* ─────────────────── main ─────────────────── */
fn main() -> ExitCode {
    let mut args = env::args().skip(1);
    let command = args.next();
    let first = args.next();
    let second = args.next();
    let third = args.next();

    if command.as_deref() == Some("--help") || command.is_none() {
        println!("{USAGE}");
        return ExitCode::SUCCESS;
    }
    let (Some(first), Some(second), Some(third)) = (first, second, third) else {
        println!("{USAGE}");
        return ExitCode::from(2);
    };

    let result = match command.as_deref() {
        Some("diff") => run_diff(&first, &second, &third),
        Some("apply") => run_apply(&first, &second, &third),
        Some("verify") => run_verify(&first, &second, &third),
        _ => {
            println!("{USAGE}");
            return ExitCode::from(2);
        }
    };

    match result {
        Ok(()) => ExitCode::SUCCESS,
        Err(message) => fail(&message),
    }
}
