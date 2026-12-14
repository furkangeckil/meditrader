//! Shared by both view kinds: number rounding, dates, the goods table and the map block.

use std::collections::BTreeMap;

use medi_core::consts::{self, Good, GoodKind};
use medi_core::date::Date;
use serde_json::{json, Value};

/// Rounds to `n` significant digits: the view is for eyes, and this halves the file.
pub fn sig(x: f64, n: i32) -> f64 {
    if x == 0.0 || !x.is_finite() {
        return x;
    }
    let m = 10f64.powi(n - 1 - x.abs().log10().floor() as i32);
    (x * m).round() / m
}

/// A number from the engine's JSON: NaN and infinities are written as strings ("nan", "inf"); those become null.
pub fn num(v: &Value) -> Option<f64> {
    v.as_f64().filter(|x| x.is_finite())
}

pub fn num_sig(v: &Value, n: i32) -> Value {
    num(v).map(|x| json!(sig(x, n))).unwrap_or(Value::Null)
}

pub fn ymd(d: Date) -> String {
    let (y, m, dd) = d.ymd();
    format!("{y:04}-{m:02}-{dd:02}")
}

pub fn goods_json() -> Vec<Value> {
    Good::ALL
        .iter()
        .map(|&g| {
            let x = consts::goods5(g);
            let kind = match x.kind {
                GoodKind::Harvest => "harvest",
                GoodKind::Continuous => "continuous",
                GoodKind::Produced => "produced",
            };
            json!({"id": g.name(), "ref": x.reff, "bulk": x.bulk, "kind": kind,
                   "harvest_month": if x.kind == GoodKind::Harvest { json!(x.harvest_month) } else { Value::Null }})
        })
        .collect()
}

/// The `map` block from a map file (already parsed).
pub fn map_view(m: &Value) -> Value {
    let legs = m["edges"].as_array().unwrap_or_else(|| crate::die("map: no edges"));
    json!({
        "name": m["name"],
        "home": m["home"],
        "ports": m["ports"].as_array().unwrap().iter().map(|p| json!({
            "id": p["id"], "name": p["name"], "tier": p["tier"], "lat": p["lat"], "lon": p["lon"],
            "pop": p["pop"], "classes": p["classes"],
        })).collect::<Vec<_>>(),
        "regions": m["regions"],
        "legs": legs.iter().map(|e| json!({
            "a": e["a"], "b": e["b"], "days": e["days"], "nm": e["nm"], "regions": e["regions"],
        })).collect::<Vec<_>>(),
    })
}

/// Reads a map file into the `map` block.
pub fn map_json(path: &str) -> Value {
    let v: Value = serde_json::from_str(&crate::read(path)).unwrap_or_else(|e| crate::die(format!("{path}: {e}")));
    map_view(&v)
}

/// (a, b) of a `map.legs` entry → its index.
pub fn leg_index(map_block: &Value) -> BTreeMap<(String, String), usize> {
    map_block["legs"]
        .as_array()
        .unwrap()
        .iter()
        .enumerate()
        .map(|(i, e)| ((e["a"].as_str().unwrap().to_string(), e["b"].as_str().unwrap().to_string()), i))
        .collect()
}
