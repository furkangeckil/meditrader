//! AT-C (user approved the design 2026-12-14; mechanism Claude, proxy ⚠️): closed money circuit (flag `money_circuit`).
//!
//! - Every port has a household purse and a local capital pool (both money holders, counted in the money total).
//! - Money that used to leave the economy (wages, farmers' receipts, dividends, living costs, rent, fees, duties...)
//!   flows back each day: to household purses, a share `save_rate` of it to the capital pools. Capital returns
//!   (firm/shop/merchant exits, bonds) go straight to the pools. Only payments to the world beyond the map (`import`)
//!   leave. v1 simplification: the flows are spread over ports by their reference household income, not by where
//!   they were paid (localisation is v2).
//! - Households spend from their purse: the daily LES budget is purse / `hh_spend_days`, so a richer purse spends more.
//! - New shops, storers, pool working capital and merchants are financed from the port's capital pool; an empty pool
//!   means no entry (`draw_capital`). Investor money no longer comes from outside.

use super::*;
use crate::pymath::max;

/// Sinks that are capital returns (to the pools) and sinks that really leave (not recycled).
const TO_CAPITAL: [&str; 5] = ["firm_exit", "shop_exit", "merchant_exit", "to_bonds", "loan_out"];
const LEAVES: [&str; 1] = ["import"];
/// Ledger names the circuit itself books (never recycled).
const OWN: [&str; 5] = ["hh_income", "cap_income", "hh_spend", "cap_draw", "circuit_init"];

impl Core {
    fn circuit_weights(&self) -> Vec<(Port, f64)> {
        let w: Vec<(Port, f64)> =
            self.port_list.iter().map(|&p| (p, pymath::sum(self.income_ref[p].iter().copied()))).collect();
        let tot = pymath::sum(w.iter().map(|x| x.1));
        w.into_iter().map(|(p, x)| (p, x / tot)).collect()
    }

    /// Splits an integer amount over ports by weight (integer shares; the remainder goes to the last port).
    fn split(&self, amount: f64) -> Vec<(Port, f64)> {
        let w = self.circuit_weights();
        let mut out = Vec::new();
        let mut left = amount;
        for (i, (p, x)) in w.iter().enumerate() {
            let v = if i + 1 == w.len() { left } else { pymath::int(amount * x) as f64 };
            left -= v;
            out.push((*p, v));
        }
        out
    }

    fn circuit_init(&mut self) {
        let n = consts::n_ports();
        self.hh_cash = vec![0.0; n];
        self.cap_pool = vec![0.0; n];
        for p in self.port_list.clone() {
            let day_income = pymath::sum(self.income_ref[p].iter().copied());
            let purse = pymath::round(day_income * self.cfg.hh_spend_days) as f64;
            let pool = pymath::round(day_income * 365.0 * self.cfg.capital_init_years) as f64;
            self.hh_cash[p.idx()] = purse;
            self.cap_pool[p.idx()] = pool;
            self.ledger.money_source("circuit_init", purse + pool);
        }
        self.circ_prev = self.ledger.money_out.clone();
    }

    /// Household budget multiplier for a port: today's spendable budget over the reference income.
    pub fn hh_budget_factor(&self, p: Port) -> f64 {
        if !self.cfg.money_circuit || self.hh_cash.is_empty() {
            return 1.0;
        }
        let r = pymath::sum(self.income_ref[p].iter().copied());
        if r <= 0.0 {
            return 1.0;
        }
        max(0.0, self.hh_cash[p.idx()]) / self.cfg.hh_spend_days / r
    }

    /// Households paid `paid` to shops (the shops' side is booked as `urban_consumers`).
    pub fn hh_paid(&mut self, p: Port, paid: f64) {
        if !self.cfg.money_circuit || self.hh_cash.is_empty() || paid <= 0.0 {
            return;
        }
        self.hh_cash[p.idx()] -= paid;
        self.ledger.money_sink("hh_spend", paid);
    }

    /// Takes up to `amount` from the port's capital pool. `all_or_nothing`: grant either all of it or nothing.
    /// Flag off: grants everything (investor money from outside, the old rule).
    pub fn draw_capital(&mut self, p: Port, amount: f64, all_or_nothing: bool) -> f64 {
        if !self.cfg.money_circuit {
            return amount;
        }
        if self.hh_cash.is_empty() {
            self.circuit_init();
        }
        let have = max(0.0, self.cap_pool[p.idx()]);
        let got = if amount <= have {
            amount
        } else if all_or_nothing {
            0.0
        } else {
            pymath::int(have) as f64
        };
        if got > 0.0 {
            self.cap_pool[p.idx()] -= got;
            self.ledger.money_sink("cap_draw", got);
        }
        got
    }

    /// End of day: recycle today's sinks to households and capital pools.
    pub fn circuit_day(&mut self) {
        if self.hh_cash.is_empty() {
            self.circuit_init();
            return;
        }
        let (mut hh, mut cap) = (0.0, 0.0);
        for (k, v) in self.ledger.money_out.iter() {
            let d = v - self.circ_prev.get(k).copied().unwrap_or(0.0);
            if d == 0.0 || OWN.contains(&k.as_str()) || LEAVES.contains(&k.as_str()) {
                continue;
            }
            if TO_CAPITAL.contains(&k.as_str()) {
                cap += d;
            } else {
                hh += d;
            }
        }
        let saved = pymath::round(hh * self.cfg.save_rate) as f64;
        let hh = hh - saved;
        let cap = cap + saved;
        for (p, v) in self.split(hh) {
            self.hh_cash[p.idx()] += v;
        }
        for (p, v) in self.split(cap) {
            self.cap_pool[p.idx()] += v;
        }
        self.ledger.money_source("hh_income", hh);
        self.ledger.money_source("cap_income", cap);
        self.circ_prev = self.ledger.money_out.clone();
        if self.date.day() == 1 {
            let row: Vec<f64> = std::iter::once(self.day as f64)
                .chain(self.port_list.iter().map(|p| self.hh_cash[p.idx()]))
                .chain(self.port_list.iter().map(|p| self.cap_pool[p.idx()]))
                .collect();
            self.circuit_log.push(row);
        }
    }
}
