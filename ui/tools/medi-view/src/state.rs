//! Full world state (snapshot or `MEDI_STATE` dump) → view `kind: "state"` (schema/view-v0.md, Aşama 0b).
//! Parsed with the engine's own types (`World::from_json`), so field meanings come from `medi-core`, not from guesses
//! about the JSON; a state the engine cannot read is refused here too.

use medi_core::consts::{self, Good, Port};
use medi_core::world::{MState, World, M5};
use serde_json::{json, Value};

use crate::common::{goods_json, map_json, sig, ymd};

fn opt(x: f64, n: i32) -> Value {
    if x.is_finite() {
        json!(sig(x, n))
    } else {
        Value::Null
    }
}

fn merchant(w: &World, m: &M5, days: &[Vec<f64>]) -> Value {
    let c = &w.core;
    let day = c.day;
    let refp = |g: Good| consts::goods5(g).reff;

    // voyage under way: departure from the active lot's voyage record if it matches, else estimated from the route
    let sailing = m.state == MState::Sailing;
    let (depart, depart_est) = match (sailing, m.dest, m.voy) {
        (true, Some(d), Some(v)) if v.6 == m.loc && v.7 == d => (Some(v.0), false),
        (true, Some(d), _) => (Some(m.arrive_day - days[m.loc.idx()][d.idx()].round() as i64), true),
        _ => (None, false),
    };

    let mut lots = Vec::new();
    if let (Some(g), true) = (m.good, m.qty > 0.0) {
        lots.push(json!({"good": g.name(), "qty": sig(m.qty, 4), "cost": sig(m.cost_basis, 4),
                         "target": m.dest.map(|p| p.name()), "active": true}));
    }
    for l in &m.hold {
        lots.push(json!({"good": l.g.name(), "qty": sig(l.qty, 4), "cost": sig(l.cost_basis, 4),
                         "target": l.target.map(|p| p.name()), "active": false}));
    }

    let rec = &m.record;
    let n = rec.len();
    // record row (finance.rs `settle`): (end day, gross margin on cargo cost before overhead, cargo cost, net profit, days)
    let profit: f64 = rec.iter().map(|r| r.3).sum();
    let volume: f64 = rec.iter().map(|r| r.2).sum();
    let net_on_cargo = if volume > 0.0 { profit / volume } else { f64::NAN };
    let last: Vec<Value> = rec
        .iter()
        .rev()
        .take(20)
        .rev()
        .map(|r| json!([r.0, opt(r.1, 4), opt(r.2, 4), opt(r.3, 4), r.4]))
        .collect();

    // what this merchant knows: per market (price / reference, age in days); None if never observed
    let know: Vec<Value> = c
        .market_keys
        .iter()
        .enumerate()
        .map(|(i, &(_, g))| match m.obs.get(i) {
            Some(&(p, d)) if p.is_finite() && p > 0.0 && d >= 0 => json!([sig(p / refp(g), 4), day - d]),
            _ => Value::Null,
        })
        .collect();

    json!({
        "id": m.id,
        "bot": m.is_player,
        "informed": m.informed,
        "state": match m.state { MState::Buying => "buying", MState::Selling => "selling", MState::Sailing => "sailing" },
        "loc": m.loc.name(),
        "dest": m.dest.map(|p| p.name()),
        "depart_day": depart,
        "depart_estimated": depart_est,
        "arrive_day": if sailing { json!(m.arrive_day) } else { Value::Null },
        "lots": lots,
        "cash": sig(m.cash, 5),
        "net_worth": sig(m.net_worth(), 5),
        "equity": sig(m.equity(), 5),
        "debt": m.debt.map(|d| json!({"principal": sig(d.0, 5), "port": d.1.name(), "rate": sig(d.2, 3), "day": d.3})),
        "start_capital": sig(m.start_capital, 5),
        "dividends": sig(m.divs, 5),
        "ship_built_day": m.ship,
        "ship_on_order": m.on_order >= 0,
        "capacity": m.capacity,
        "home": m.home.name(),
        "born_day": m.born_day,
        "plan": m.plan.map(|p| json!({"good": p.0.name(), "target": p.1.name(), "max_price": sig(p.2, 4), "qty": sig(p.3, 4)})),
        "contract_left": sig(m.contract_left(), 4),
        "broke": m.broke,
        "retire": m.retire,
        "traits": {
            "level": m.level, "risk_aversion": sig(m.risk_aversion, 3), "imitation": sig(m.imitation, 3),
            "overconf": sig(m.overconf, 3), "p_hear": sig(m.p_hear, 3), "dara": m.dara, "w_fund": sig(m.w_fund, 3),
        },
        "voyages": {"n": n, "profit": sig(profit, 5), "cargo_cost": sig(volume, 5), "net_on_cargo": opt(net_on_cargo, 4), "last": last},
        "know": know,
    })
}

/// Per market (in `markets` order): kapan, farmers, shops, storers, producer pool, the port's price current.
/// Prices are given as price / reference; quantities in goods units; demand per day at reference prices.
fn market_detail(w: &World, mi: usize) -> Value {
    let c = &w.core;
    let (p, g) = c.market_keys[mi];
    let rf = consts::goods5(g).reff;
    let r = |x: f64| opt(x / rf, 4);
    let ro = |x: Option<f64>| x.map_or(Value::Null, |v| r(v));
    let mk = &c.markets[mi];
    let ru = &mk.rural;
    let demand = c.demand(p, g);

    let shops: Vec<Value> = mk
        .shops
        .iter()
        .map(|s| {
            json!([r(s.ask()), r(s.bid()), opt(s.stock, 4), opt(s.cash, 4), opt(s.share, 3), opt(s.markup, 3),
                   opt(s.unmet_frac, 3), s.stocked_out, s.broke_months, r(s.avg_cost)])
        })
        .collect();
    let storers: Vec<Value> = mk
        .storers
        .iter()
        .map(|s| {
            json!([opt(s.stock, 4), opt(s.capacity, 4), opt(s.cash, 4), r(s.bid()), r(s.sell_floor()), r(s.normal),
                   s.firm.as_ref().and_then(|f| f.r12()).map_or(Value::Null, |x| opt(x, 3)),
                   s.firm.as_ref().map_or(Value::Null, |f| json!(f.life.born))])
        })
        .collect();
    let pool = c.pools.iter().find(|(k, _)| *k == (p, g)).map(|(_, pl)| {
        json!({
            "capacity": sig(pl.capacity, 4), "util": sig(pl.util, 3), "output_stock": sig(pl.output, 4),
            "cash": sig(pl.cash, 4), "rate": sig(pl.rate(), 4),
            "inputs": pl.inputs.iter().map(|(ig, q)| json!([ig.name(), sig(*q, 4)])).collect::<Vec<_>>(),
            "recipe": pl.recipe.inputs.iter().map(|(ig, q)| json!([ig.name(), q])).collect::<Vec<_>>(),
            "r12": pl.firm.as_ref().and_then(|f| f.r12()).map_or(Value::Null, |x| opt(x, 3)),
        })
    });
    let board = c.current.get(p).and_then(|v| v.get(mi)).map_or(Value::Null, |&(price, d)| {
        if price.is_finite() && d >= 0 { json!([r(price), c.day - d]) } else { Value::Null }
    });

    json!({
        "kapan": {
            "price": ro(c.kapan_price[mi]), "quote": ro(c.kapan_quote[mi]), "bid": ro(c.kapan_bid[mi]),
            "traded_today": c.kapan_traded[mi], "qty_today": c.kapan_today[mi].map(|x| sig(x, 4)),
            "qty_total": c.kapan_volume[mi].map(|x| sig(x, 4)),
        },
        "demand_day": sig(demand, 4),
        "rural": {
            "stock": sig(ru.stock, 4), "annual_capacity": sig(ru.annual_capacity, 4), "own_daily": sig(ru.own_daily, 4),
            "sellable": sig(ru.sellable(mk.days_to_harvest()), 4), "floor": r(ru.floor_price),
            "expected": r(if ru.adaptive_ref { ru.expected_price } else { ru.ref_price }),
            "days_to_harvest": mk.days_to_harvest(), "harvest_ratio": mk.harvest_ratio.map(|x| sig(x, 3)),
            "continuous": mk.cfg.continuous_supply,
        },
        "shops": shops,
        "storers": storers,
        "pool": pool,
        "board": board,
    })
}

pub fn convert(text: &str, source: Option<String>, map_override: Option<&str>) -> Value {
    let w = World::from_json(text).unwrap_or_else(|e| crate::die(format!("state: {e}")));
    let c = &w.core;
    let map_name = if c.cfg.map.is_empty() { "classic6".to_string() } else { c.cfg.map.clone() };
    let map_path = map_override.map(str::to_string).unwrap_or_else(|| crate::map_path_for(&map_name));
    let days = consts::shortest_days();
    let legs = consts::route_legs(&days);

    // markets now: kapan price / reference, and the volume traded today
    let px_now: Vec<Value> = c
        .market_keys
        .iter()
        .enumerate()
        .map(|(i, &(_, g))| c.kapan_price[i].map_or(Value::Null, |p| opt(p / consts::goods5(g).reff, 4)))
        .collect();

    let merchants: Vec<Value> = w.merchants.iter().map(|m| merchant(&w, m, &days)).collect();

    // routes for every voyage under way (leg indices into map.legs, in the map file's order)
    let map_v = map_json(&map_path);
    let leg_ix = crate::common::leg_index(&map_v);
    let mut pairs = std::collections::BTreeSet::new();
    for m in &w.merchants {
        if let (MState::Sailing, Some(d)) = (m.state, m.dest) {
            pairs.insert((m.loc, d));
        }
    }
    let routes: Vec<Value> = pairs
        .into_iter()
        .map(|(a, b): (Port, Port)| {
            let ix: Vec<usize> = legs[a.idx()][b.idx()]
                .iter()
                .map(|(x, y)| leg_ix[&(x.name().to_string(), y.name().to_string())])
                .collect();
            json!([a.name(), b.name(), days[a.idx()][b.idx()], ix])
        })
        .collect();

    json!({
        "schema": "medi-view",
        "schema_version": crate::SCHEMA_VERSION,
        "kind": "state",
        "scope": "god",
        "meta": {
            "source": source,
            "seed": c.cfg.seed,
            "start_date": ymd(medi_core::date::Date::new(
                medi_core::date::START_DATE.0, medi_core::date::START_DATE.1, medi_core::date::START_DATE.2)),
            "day": c.day,
            "date": ymd(c.date),
            "generator": format!("medi-view {}", env!("CARGO_PKG_VERSION")),
        },
        "goods": goods_json(),
        "map": map_v,
        "markets": c.market_keys.iter().map(|k| json!({"port": k.0.name(), "good": k.1.name()})).collect::<Vec<_>>(),
        "routes": routes,
        "px_now": px_now,
        "market_detail": (0..c.market_keys.len()).map(|mi| market_detail(&w, mi)).collect::<Vec<_>>(),
        "merchants": merchants,
        "totals": {
            "merchants": w.merchants.len(), "gone": w.gone.len(), "entries": c.entries, "exits": c.exits,
            "bankruptcies": c.bankruptcies, "ships_lost": c.ships_lost, "ships_for_sale": c.ship_list.len(),
            "ships_being_built": c.pending.len(),
        },
    })
}
