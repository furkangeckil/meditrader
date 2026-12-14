//! K-041 (S-027): capital entry and exit for storers and producer pools (flag `firm_capital`).
//! Origin: user decision (signal and channel, 2026-12-11); mechanism Claude. Not settled.
//!
//! - Entry looks at today's margin, shrunk towards the public record (the merchants' `belief`); the share of
//!   investors convinced comes from `convinced()` (bond + lognormal premium). No new behavioural parameter.
//! - Exit looks at the realised 12-month record.
//! - Storers: the number of firms changes (a warehouse is a building of fixed size). Broke storers close;
//!   below-bond storers wind down (stop buying, leave when empty).
//! - Pools: investors first refill working capital, then buy capacity (price `cap_cost_days`, a proxy ⚠️);
//!   below-bond pools are not sold, they wear out.

use super::*;
use crate::consts::{goods5, WAGE};
use crate::market::{FirmBook, Life, Storer};
use crate::pymath::{exp, max, min};

#[derive(Default)]
struct Month {
    entries: f64,
    exits: f64,
    broke: f64,
    pool_wc: f64,
    pool_cap: f64,
}

impl World {
    pub(super) fn firm_capital(&mut self) {
        let nm = self.core.markets.len();
        if self.core.storer_tpl.is_empty() {
            self.core.storer_tpl = self.core.markets.iter().map(|mk| mk.storers.first().cloned()).collect();
        }
        // storers holding an open sale agreement cannot leave this month (agreements point at their index)
        let mut locked: Vec<Vec<usize>> = vec![Vec::new(); nm];
        for m in &self.merchants {
            if m.contract.is_empty() {
                continue;
            }
            if let Some(mi) = self.core.mi(m.loc, m.good.expect("cargo good")) {
                locked[mi].extend(m.contract.iter().map(|c| c.0));
            }
        }
        let mut st = Month::default();
        for (mi, lk) in locked.iter().enumerate() {
            if let Some(remap) = self.core.storers_month(mi, lk, &mut st) {
                for m in self.merchants.iter_mut() {
                    if m.contract.is_empty() || self.core.mi(m.loc, m.good.expect("cargo good")) != Some(mi) {
                        continue;
                    }
                    for c in m.contract.iter_mut() {
                        c.0 = remap[c.0].expect("storer under agreement removed");
                    }
                }
            }
        }
        self.core.pools_month(&mut st);
        let c = &mut self.core;
        let n: usize = c.markets.iter().map(|mk| mk.storers.len()).sum();
        let cash = pymath::sum(c.markets.iter().flat_map(|mk| mk.storers.iter().map(|s| s.cash)));
        let capv = pymath::sum(c.pools.iter().map(|(k, p)| p.capacity * c.cfg.cap_cost_days * goods5(k.1).reff));
        let day = c.day as f64;
        c.firm_log.push(vec![day, n as f64, st.broke, st.entries, st.exits, cash, st.pool_wc, st.pool_cap, capv]);
    }
}

impl Core {
    /// One market's storers: close the month's books, exits, at most one entry. Returns the index map if
    /// storers were removed.
    fn storers_month(&mut self, mi: usize, locked: &[usize], st: &mut Month) -> Option<Vec<Option<usize>>> {
        let tpl = self.storer_tpl[mi].clone()?;
        let g = self.market_keys[mi].1;
        // AT-A2: storage firms only for harvest goods (spices and cloth are held by merchants and producers)
        let no_storers = self.cfg.storers_harvest_only && goods5(g).kind != crate::consts::GoodKind::Harvest;
        if no_storers {
            for s in self.markets[mi].storers.iter_mut() {
                s.capacity = 0.0;
            }
        }
        let px = self.kapan_price[mi].unwrap_or(goods5(g).reff);
        let bond = self.cfg.bond_rate;
        let agg = self.cfg.storer_agg_track;
        let nm = self.markets.len();
        // AT-T8e: value stock at the public usual price (median of the last 12 monthly kapan prices), not the spot
        // price, which freezes at the last trade and can sit far above what the stock would fetch
        let val = match self.firm_px.get(mi) {
            Some(h) if agg && h.len() >= 12 => pymath::np_median(h),
            _ => px,
        };
        let (mut num, mut den) = (0.0, 0.0);
        let mk = &mut self.markets[mi];
        for s in mk.storers.iter_mut() {
            let eq = s.cash + s.stock * val;
            if let Some(b) = &s.firm {
                num += eq + b.paid - b.eq_prev;
                den += b.eq_prev;
            }
            let born = self.day;
            s.firm
                .get_or_insert_with(|| FirmBook {
                    eq_prev: eq,
                    life: Life { born, cap0: eq, ..Default::default() },
                    ..Default::default()
                })
                .close_month(eq);
        }
        let r12s: Vec<f64> = mk.storers.iter().filter_map(|s| s.firm.as_ref().and_then(|b| b.r12())).collect();
        let mut track = if r12s.is_empty() { bond } else { pymath::np_median(&r12s) };
        if agg {
            // AT-T8e: public record = aggregate return on all storer capital in this market over the last 12 months,
            // including storers that leave this month (no survivorship bias; cf. K-025 for merchants)
            if self.storer_agg.len() < nm {
                self.storer_agg.resize(nm, Vec::new());
            }
            let h = &mut self.storer_agg[mi];
            if den > 0.0 {
                h.push(num / den);
                if h.len() > 12 {
                    h.remove(0);
                }
            }
            track = if h.len() >= 12 { h.iter().fold(1.0, |a, r| a * (1.0 + r)) - 1.0 } else { bond };
        }

        // exits
        let n = mk.storers.len();
        let mut keep = vec![true; n];
        let mut broke_flag = vec![false; n];
        #[allow(clippy::needless_range_loop)] // `self` is borrowed mutably inside
        for i in 0..n {
            if locked.contains(&i) {
                continue;
            }
            let s = &self.markets[mi].storers[i];
            let broke = s.cash < 0.01 * tpl.working_capital && s.stock < 0.01 * tpl.capacity;
            let empty_winding = s.capacity <= 0.0 && s.stock < 1.0;
            if broke || empty_winding {
                keep[i] = false;
                broke_flag[i] = broke;
                st.broke += broke as i64 as f64;
                continue;
            }
            let below = s.capacity > 0.0
                && s.firm.as_ref().and_then(|b| b.r12()).is_some_and(|r| r < bond - self.cfg.storer_exit_band);
            if below && self.rng.get("firm_capital").random() < self.cfg.exit_prob {
                self.markets[mi].storers[i].capacity = 0.0; // winds down: stops buying, leaves when empty
            }
        }
        let mut remap = None;
        if keep.iter().any(|k| !k) {
            let mut map = vec![None; n];
            let old = std::mem::take(&mut self.markets[mi].storers);
            for (i, s) in old.into_iter().enumerate() {
                if keep[i] {
                    map[i] = Some(self.markets[mi].storers.len());
                    self.markets[mi].storers.push(s);
                } else {
                    self.ledger.money_sink("firm_exit", s.cash);
                    self.ledger.goods_sink(g, "firm_exit", s.stock);
                    st.exits += 1.0;
                    if let Some(b) = &s.firm {
                        let l = &b.life;
                        self.storer_exit_log.push(vec![
                            self.day as f64,
                            mi as f64,
                            l.born as f64,
                            l.cap0,
                            s.cash,
                            s.stock * px,
                            l.buy_q,
                            l.buy_v,
                            l.sell_q,
                            l.sell_v,
                            l.spoil_q,
                            l.drawn,
                            broke_flag[i] as i64 as f64,
                            l.con_q,
                            l.con_v,
                            l.con_del,
                        ]);
                    }
                }
            }
            remap = Some(map);
        }

        // entry: one-off gain of buying at today's price and selling later at the usual (public) price.
        // Usual price = median monthly kapan price of the last 12 months (FC-v1 used the storers' own `fair`,
        // which follows shop bids and sits above the kapan price: a permanent phantom gain).
        if self.firm_px.len() < self.markets.len() {
            self.firm_px.resize(self.markets.len(), Vec::new());
        }
        let hist = &mut self.firm_px[mi];
        hist.push(px);
        if hist.len() > 12 {
            hist.remove(0);
        }
        if hist.len() < 12 || no_storers {
            return remap;
        }
        let usual = pymath::np_median(hist);
        let mk = &self.markets[mi];
        let active: Vec<&Storer> = mk.storers.iter().filter(|s| s.capacity > 0.0).collect();
        let t = max(1.0, mk.days_to_harvest() as f64);
        let sale = usual * (1.0 + tpl.carry_per_year / 2.0);
        let gain = sale * exp(-mk.cfg.farm_spoilage_per_day * t) / (px * (1.0 + self.cfg.kapan_fee)) - 1.0;
        let belief = self.belief(0.0, gain, Some(track));
        let hurdle = self.cfg.storer_sunk * (bond + 0.1);
        let share = self.convinced(belief - bond - hurdle, 0.0);
        let port = self.market_keys[mi].0;
        let like = active.first().map(|s| (*s).clone()).unwrap_or(tpl.clone());
        if self.rng.get("firm_capital").random() < share && self.draw_capital(port, tpl.working_capital, true) > 0.0 {
            let mut ns = tpl.clone();
            ns.id = format!("st{}f", self.firm_entries_total());
            ns.cash = tpl.working_capital;
            ns.stock = 0.0;
            ns.normal = like.normal;
            ns.fair = like.fair;
            ns.season_history = like.season_history.clone();
            ns.season_sum = like.season_sum;
            ns.season_n = like.season_n;
            ns.season_pos = like.season_pos;
            ns.firm = Some(FirmBook {
                eq_prev: ns.cash,
                life: Life { born: self.day, cap0: ns.cash, ..Default::default() },
                ..Default::default()
            });
            self.storer_entry_log.push(vec![
                self.day as f64,
                mi as f64,
                px,
                usual,
                gain,
                share,
                track,
                r12s.len() as f64,
            ]);
            self.ledger.money_source("firm_entry", ns.cash);
            self.markets[mi].storers.push(ns);
            st.entries += 1.0;
        }
        remap
    }

    fn firm_entries_total(&self) -> i64 {
        pymath::sum(self.firm_log.iter().map(|r| r[3])) as i64
    }

    /// Producer pools: books, working capital, capacity, wear on a bad record.
    fn pools_month(&mut self, st: &mut Month) {
        let bond = self.cfg.bond_rate;
        for pi in 0..self.pools.len() {
            let (p, g) = self.pools[pi].0;
            let asks: Vec<(Good, f64)> =
                self.pools[pi].1.recipe.inputs.iter().map(|&(i, _)| (i, self.best_ask(self.mix(p, i)))).collect();
            let bids: Vec<f64> = self.markets[self.mix(p, g)].shops.iter().map(|s| s.bid()).collect();
            let out_bid = if bids.is_empty() { goods5(g).reff } else { pymath::np_mean(&bids) };
            let cap_cost = self.cfg.cap_cost_days * goods5(g).reff;
            let pool = &self.pools[pi].1;
            let ask = |i: Good| asks.iter().find(|x| x.0 == i).unwrap().1;
            let unit_cost = pymath::sum(pool.recipe.inputs.iter().map(|&(i, q)| q * ask(i))) + pool.recipe.labor * WAGE;
            let eq = pool.cash
                + pool.output * out_bid
                + pymath::sum(pool.inputs.iter().map(|&(i, q)| q * ask(i)))
                + pool.capacity * cap_cost;
            let u = if pool.util_hist.len() >= 90 {
                Some(pymath::np_mean(&pool.util_hist[pool.util_hist.len() - 90..]))
            } else {
                None
            };
            let margin = (out_bid - unit_cost) / unit_cost;
            // the margin is earned once per input cycle while the price gap lasts (~revert_days)
            let gain = max(0.0, margin) * self.cfg.revert_days / pool.input_days;
            let pool = &mut self.pools[pi].1;
            let book = pool.firm.get_or_insert_with(|| FirmBook { eq_prev: eq, ..Default::default() });
            book.close_month(eq);
            let r12 = book.r12();
            let track = r12.unwrap_or(bond);
            let belief = self.belief(0.0, gain, Some(track));
            let share =
                if unit_cost.is_finite() && out_bid.is_finite() { self.convinced(belief - bond, 0.0) } else { 0.0 };
            // 1) working capital: investors fill the convinced share of the gap to 60 days of normal output
            let wstar = 60.0 * 0.85 * self.pools[pi].1.capacity * unit_cost;
            let want = if share > 0.0 && self.pools[pi].1.cash < wstar {
                pymath::round((wstar - self.pools[pi].1.cash) * share) as f64
            } else {
                0.0
            };
            let inj = if want > 0.0 { self.draw_capital(p, want, false) } else { 0.0 };
            let cap_cost_now = cap_cost;
            let inv_want = match u {
                Some(u) if u > 0.92 && belief > bond => {
                    let pool = &self.pools[pi].1;
                    let cost = pymath::round(0.01 * pool.capacity * cap_cost_now) as f64;
                    let own = max(0.0, pymath::int(min(cost, pool.cash + inj - wstar)) as f64);
                    pymath::round((cost - own) * share) as f64
                }
                _ => 0.0,
            };
            let inv_got = if inv_want > 0.0 { self.draw_capital(p, inv_want, true) } else { 0.0 };
            let pool = &mut self.pools[pi].1;
            let book = pool.firm.as_mut().unwrap();
            if inj > 0.0 {
                pool.cash += inj;
                book.eq_prev += inj;
                self.ledger.money_source("firm_entry", inj);
                st.pool_wc += inj;
            }
            // 2) capacity: bought, not free; own spare cash first, then investors
            if let Some(u) = u {
                if u > 0.92 && belief > bond {
                    let cost = pymath::round(0.01 * pool.capacity * cap_cost) as f64;
                    let own = max(0.0, pymath::int(min(cost, pool.cash - wstar)) as f64);
                    let inv = if self.cfg.money_circuit { inv_got } else { pymath::round((cost - own) * share) as f64 };
                    pool.capacity += (own + inv) / cap_cost;
                    pool.cash -= own;
                    book.eq_prev += inv;
                    self.ledger.money_source("firm_entry", inv);
                    self.ledger.money_sink("pool_capacity", own + inv);
                    st.pool_cap += own + inv;
                } else if u < 0.6 {
                    pool.capacity *= 0.99;
                }
            }
            // 3) bad record: no reinvestment, the capacity wears out
            if r12.is_some_and(|r| r < bond) && self.rng.get("firm_capital").random() < self.cfg.exit_prob {
                pool.capacity *= 0.99;
            }
        }
    }
}
