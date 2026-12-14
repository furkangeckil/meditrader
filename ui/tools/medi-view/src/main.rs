//! medi-view: engine files → view contract v0 (`schema/view-v0.md`).
//!
//!   medi-view RUN.json VIEW.json [--map MAP.json]     run output (`medi run`)            → kind "run"   (Aşama 0a)
//!   medi-view STATE.json VIEW.json [--map MAP.json]   snapshot or `MEDI_STATE` dump      → kind "state" (Aşama 0b)
//!
//! The kind is detected from the input (a state has a `merchants` list). Reads only files the engine already writes;
//! touches nothing in the engine. Goods table, calendar and shortest-route legs come from `medi-core`.

mod common;
mod run;
mod state;

pub const SCHEMA_VERSION: &str = "0.3.0";
const MAPS_DIR: &str = concat!(env!("CARGO_MANIFEST_DIR"), "/../../../core/maps");

pub fn die(msg: impl std::fmt::Display) -> ! {
    eprintln!("medi-view: {msg}");
    std::process::exit(1)
}

pub fn read(p: &str) -> String {
    std::fs::read_to_string(p).unwrap_or_else(|e| die(format!("{p}: {e}")))
}

/// Map file for a map name, as the engine resolves it (`map::install_from_cfg`).
pub fn map_path_for(name: &str) -> String {
    if name.ends_with(".json") {
        name.to_string()
    } else {
        format!("{MAPS_DIR}/{name}.json")
    }
}

fn main() {
    let args: Vec<String> = std::env::args().collect();
    let mut pos = Vec::new();
    let mut map_override: Option<String> = None;
    let mut i = 1;
    while i < args.len() {
        if args[i] == "--map" {
            map_override = Some(args.get(i + 1).cloned().unwrap_or_else(|| die("--map needs a path")));
            i += 2;
        } else {
            pos.push(args[i].clone());
            i += 1;
        }
    }
    if pos.len() != 2 {
        die("usage: medi-view INPUT.json VIEW.json [--map MAP.json]");
    }
    let (in_path, out_path) = (&pos[0], &pos[1]);
    let text = read(in_path);
    let source = std::path::Path::new(in_path).file_name().map(|s| s.to_string_lossy().to_string());

    // a state has a top-level "merchants" list; a run output does not
    let is_state = text.contains("\"merchants\":") || text.contains("\"merchants\": ");
    let view = if is_state {
        state::convert(&text, source, map_override.as_deref())
    } else {
        let mp = map_override.unwrap_or_else(|| map_path_for("east-med-v1"));
        run::convert(&text, source, &mp)
    };
    drop(text);

    let s = serde_json::to_string(&view).unwrap();
    let tmp = format!("{out_path}.tmp");
    std::fs::write(&tmp, &s).unwrap_or_else(|e| die(format!("{tmp}: {e}")));
    std::fs::rename(&tmp, out_path).unwrap_or_else(|e| die(format!("{out_path}: {e}")));
    eprintln!(
        "medi-view: {} → {} ({}, {} KB)",
        in_path,
        out_path,
        view["kind"].as_str().unwrap_or("?"),
        s.len() / 1024
    );
}
