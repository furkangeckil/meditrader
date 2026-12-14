//! Engine run output (`medi run … OUT.json`) → view `kind: "run"` (schema/view-v0.md, Aşama 0a).

use std::collections::BTreeMap;

use medi_core::consts::{self, Port};
use medi_core::date::{Date, START_DATE};
use medi_core::map;
use serde_json::{json, Map, Value};

use crate::common::{goods_json, map_view, num, num_sig, sig, ymd};
use crate::{die, read};

fn arr<'a>(run: &'a Value, key: &str) -> Option<&'a Vec<Value>> {
    run.get(key).and_then(Value::as_array).filter(|a| !a.is_empty())
}

fn port(s: &Value) -> Port {
    let s = s.as_str().unwrap_or_else(|| die(format!("port name expected, got {s}")));
    Port::by_name(s).unwrap_or_else(|| die(format!("port {s} is not on the map (wrong --map?)")))
}

pub fn convert(text: &str, source: Option<String>, map_path: &str) -> Value {
    let map_text = read(map_path);
    map::install(&map_text).unwrap_or_else(|e| die(e));
    let map_json: Value = serde_json::from_str(&map_text).unwrap_or_else(|e| die(format!("{map_path}: {e}")));
    let run: Value = serde_json::from_str(text).unwrap_or_else(|e| die(format!("run: {e}")));

    let start = Date::new(START_DATE.0, START_DATE.1, START_DATE.2);
    let t0 = run.get("t0").and_then(Value::as_i64).unwrap_or(0);
    let date_of = |day: i64| start.add_days(day);
    let mut available = Vec::new();

    // --- map: as in the map file, plus the leg index the routes refer to
    let legs = map_json["edges"].as_array().unwrap_or_else(|| die("map: no edges"));
    let leg_ix: BTreeMap<(String, String), usize> = legs
        .iter()
        .enumerate()
        .map(|(i, e)| ((e["a"].as_str().unwrap().to_string(), e["b"].as_str().unwrap().to_string()), i))
        .collect();
    let _ = &map_json;
    let view_map = map_view(&map_json);

    let goods = goods_json();

    // --- markets (column order of `px`)
    let markets: Vec<Value> = arr(&run, "market_keys")
        .map(|ks| {
            ks.iter()
                .map(|k| {
                    port(&k[0]);
                    json!({"port": k[0], "good": k[1]})
                })
                .collect()
        })
        .unwrap_or_default();

    // --- monthly price / reference; a row is logged on the 1st of each month from t0's date on
    let mut first_month = date_of(t0);
    while first_month.day() != 1 {
        first_month = first_month.add_days(1);
    }
    let (fy, fm, _) = first_month.ymd();
    let px = arr(&run, "px_log").map(|rows| {
        available.push("px");
        rows.iter()
            .map(|r| r.as_array().unwrap().iter().map(|v| num_sig(v, 4)).collect::<Vec<_>>())
            .collect::<Vec<_>>()
    });
    let n_months = px.as_ref().map_or(0, Vec::len) as i64;
    let months: Vec<String> = (0..n_months)
        .map(|k| {
            let m0 = fm as i64 - 1 + k;
            format!("{:04}-{:02}", fy + m0.div_euclid(12), m0.rem_euclid(12) + 1)
        })
        .collect();

    // --- routes: legs of the engine's shortest route for every pair that shows up in flows or voyages
    let days = consts::shortest_days();
    let route_legs = consts::route_legs(&days);
    let mut pairs: BTreeMap<(String, String), ()> = BTreeMap::new();

    // --- flows: (year, from, to, good) → quantity
    let flows = arr(&run, "flows").map(|rows| {
        available.push("flows");
        rows.iter()
            .map(|r| {
                pairs.insert((r[1].as_str().unwrap().into(), r[2].as_str().unwrap().into()), ());
                json!([r[0], r[1], r[2], r[3], num(&r[4]).map(|x| sig(x, 4))])
            })
            .collect::<Vec<_>>()
    });

    // --- voyages: dep_log row = (day, from, to, lost, cause, month, loaded, ship age, days in port, sea days)
    let voyages = arr(&run, "dep_log").map(|rows| {
        available.push("voyages");
        // (year, from, to) → [departures, loaded, lost to corsairs, wrecked, sea days sum]
        let mut agg: BTreeMap<(i64, String, String), [f64; 5]> = BTreeMap::new();
        for r in rows {
            let (from, to) = (r[1].as_str().unwrap().to_string(), r[2].as_str().unwrap().to_string());
            pairs.insert((from.clone(), to.clone()), ());
            let y = date_of(r[0].as_i64().unwrap()).year();
            let a = agg.entry((y, from, to)).or_insert([0.0; 5]);
            a[0] += 1.0;
            if r[6].as_bool() == Some(true) {
                a[1] += 1.0;
            }
            if r[3].as_bool() == Some(true) {
                match r[4].as_str() {
                    Some("corsair") => a[2] += 1.0,
                    _ => a[3] += 1.0,
                }
            }
            a[4] += r[9].as_f64().unwrap_or(0.0).max(0.0);
        }
        agg.into_iter()
            .map(|((y, f, t), a)| {
                let sea = if a[0] > 0.0 { sig(a[4] / a[0], 3) } else { 0.0 };
                json!([y, f, t, a[0] as i64, a[1] as i64, a[2] as i64, a[3] as i64, sea])
            })
            .collect::<Vec<_>>()
    });

    let routes: Vec<Value> = pairs
        .keys()
        .map(|(a, b)| {
            let path = &route_legs[port(&json!(a)).idx()][port(&json!(b)).idx()];
            let ix: Vec<usize> = path
                .iter()
                .map(|(x, y)| {
                    *leg_ix
                        .get(&(x.name().to_string(), y.name().to_string()))
                        .unwrap_or_else(|| die(format!("leg {}-{} not in map file", x.name(), y.name())))
                })
                .collect();
            json!([a, b, days[port(&json!(a)).idx()][port(&json!(b)).idx()], ix])
        })
        .collect();

    // --- fleet: NPC count every 30 days from t0
    let fleet = arr(&run, "fleet").map(|v| {
        available.push("fleet");
        json!({"start_day": t0, "step_days": 30, "n": v})
    });

    // --- firms (K-041): monthly record
    let firms = arr(&run, "firm_log").map(|rows| {
        available.push("firms");
        json!({
            "columns": ["day", "storers", "storers_broke", "storer_entries", "storer_exits", "storer_cash",
                        "pool_working_capital_in", "pool_capacity_in", "pool_capacity_value"],
            "rows": rows.iter().map(|r| r.as_array().unwrap().iter().map(|v| num_sig(v, 5)).collect::<Vec<_>>())
                .collect::<Vec<_>>(),
        })
    });

    let ledger = run.get("ledger").filter(|l| l.is_object()).cloned();
    if ledger.is_some() {
        available.push("ledger");
    }

    let mut totals = Map::new();
    for k in ["entries", "exits", "bankruptcies", "ships_lost", "prizes", "prizes_sold", "contracts", "reroutes", "n_init"] {
        if let Some(v) = run.get(k) {
            totals.insert(k.into(), v.clone());
        }
    }

    let end_day = arr(&run, "dep_log").and_then(|r| r.last()).and_then(|r| r[0].as_i64());
    let view = json!({
        "schema": "medi-view",
        "schema_version": crate::SCHEMA_VERSION,
        "kind": "run",
        "scope": "god",
        "meta": {
            "name": run.get("name").cloned().unwrap_or(Value::Null),
            "seed": run.get("seed").cloned().unwrap_or(Value::Null),
            "source": source,
            "start_date": ymd(start),
            "t0_day": t0,
            "t0_date": ymd(date_of(t0)),
            "end_day": end_day,
            "end_date": end_day.map(|d| ymd(date_of(d))),
            "months": months,
            "available": available,
            "generator": format!("medi-view {}", env!("CARGO_PKG_VERSION")),
        },
        "goods": goods,
        "map": view_map,
        "markets": markets,
        "routes": routes,
        "px": px,
        "flows": flows,
        "voyages": voyages,
        "fleet": fleet,
        "firms": firms,
        "ledger": ledger,
        "totals": totals,
    });
    view
}
