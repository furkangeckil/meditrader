// View contract v0 (schema/view-v0.md). The UI knows only this; never the engine's internal state.
// Hand-written for v0; to be generated from the schema once it moves to the engine repo (UI-K-003).

export const SUPPORTED_MAJOR = 0;

export type GoodId = string;
export type PortId = string;

export interface Good {
  id: GoodId;
  ref: number;
  bulk: number;
  kind: "harvest" | "continuous" | "produced";
  harvest_month: number | null;
}

export interface PortDef {
  id: PortId;
  name: string;
  tier: string;
  lat: number;
  lon: number;
  pop: number;
  classes: [number, number, number];
}

export interface Leg {
  a: PortId;
  b: PortId;
  days: number;
  nm: number;
  regions: string[];
}

export interface RunView {
  schema: "medi-view";
  schema_version: string;
  kind: "run";
  scope: "god";
  meta: {
    name: string | null;
    seed: number | null;
    source: string | null;
    start_date: string;
    t0_day: number;
    t0_date: string;
    end_day: number | null;
    end_date: string | null;
    months: string[];
    available: string[];
    generator: string;
  };
  goods: Good[];
  map: {
    name: string;
    home: PortId;
    ports: PortDef[];
    regions: { id: string; winter_mult: number; corsair: number }[];
    legs: Leg[];
  };
  markets: { port: PortId; good: GoodId }[];
  /** [from, to, shortest days, leg indices] */
  routes: [PortId, PortId, number, number[]][];
  /** [month][market] kapan price / reference */
  px: (number | null)[][] | null;
  /** [year, from, to, good, qty] */
  flows: [number, PortId, PortId, GoodId, number | null][] | null;
  /** [year, from, to, departures, loaded, lost to corsairs, wrecked, mean sea days] */
  voyages: [number, PortId, PortId, number, number, number, number, number][] | null;
  fleet: { start_day: number; step_days: number; n: number[] } | null;
  firms: { columns: string[]; rows: (number | null)[][] } | null;
  ledger: Record<string, Record<string, number>> | null;
  totals: Record<string, number>;
}

// ---------- kind "state" (Aşama 0b): one day of the world

export type MerchantState = "buying" | "selling" | "sailing";

export interface Lot {
  good: GoodId;
  qty: number;
  /** cost basis */
  cost: number;
  target: PortId | null;
  /** the active lot (being sold / carried now); others are in the hold */
  active: boolean;
}

export interface Merchant {
  id: number;
  /** measurement bot (greedy player stand-in), not an NPC */
  bot: boolean;
  informed: boolean;
  state: MerchantState;
  loc: PortId;
  dest: PortId | null;
  depart_day: number | null;
  depart_estimated: boolean;
  arrive_day: number | null;
  lots: Lot[];
  cash: number;
  net_worth: number;
  equity: number;
  debt: { principal: number; port: PortId; rate: number; day: number } | null;
  start_capital: number;
  dividends: number;
  ship_built_day: number | null;
  ship_on_order: boolean;
  capacity: number;
  home: PortId;
  born_day: number;
  plan: { good: GoodId; target: PortId; max_price: number; qty: number } | null;
  contract_left: number;
  broke: boolean;
  retire: boolean;
  traits: {
    level: number;
    risk_aversion: number;
    imitation: number;
    overconf: number;
    p_hear: number;
    dara: boolean;
    w_fund: number;
  };
  voyages: {
    n: number;
    profit: number;
    cargo_cost: number;
    net_on_cargo: number | null;
    /** last ≤20: [end day, gross margin, cargo cost, net profit, days] */
    last: [number, number | null, number | null, number | null, number][];
  };
  /** per market (column order of `markets`): [known price / reference, age in days] or null */
  know: ([number, number] | null)[];
}

/** shops[]: [ask, bid, stock, cash, share, markup, unmet_frac, stocked_out, broke_months, avg_cost]; prices / reference */
export type ShopRow = [number | null, number | null, number | null, number | null, number | null, number | null, number | null, boolean, number, number | null];
/** storers[]: [stock, capacity, cash, bid, sell_floor, normal, r12, born day]; prices / reference */
export type StorerRow = [number | null, number | null, number | null, number | null, number | null, number | null, number | null, number | null];

export interface MarketDetail {
  kapan: {
    price: number | null;
    quote: number | null;
    bid: number | null;
    traded_today: boolean | null;
    qty_today: number | null;
    qty_total: number | null;
  };
  /** urban demand per day at reference prices (goods units) */
  demand_day: number;
  rural: {
    stock: number;
    annual_capacity: number;
    own_daily: number;
    sellable: number;
    floor: number | null;
    expected: number | null;
    days_to_harvest: number;
    harvest_ratio: number | null;
    continuous: boolean;
  };
  shops: ShopRow[];
  storers: StorerRow[];
  pool: {
    capacity: number;
    util: number;
    output_stock: number;
    cash: number;
    rate: number;
    inputs: [GoodId, number][];
    recipe: [GoodId, number][];
    r12: number | null;
  } | null;
  /** the port's price current: [price / reference, age in days] */
  board: [number, number] | null;
}

export interface StateView {
  schema: "medi-view";
  schema_version: string;
  kind: "state";
  scope: "god";
  meta: { source: string | null; seed: number; start_date: string; day: number; date: string; generator: string };
  goods: Good[];
  map: RunView["map"];
  markets: { port: PortId; good: GoodId }[];
  routes: [PortId, PortId, number, number[]][];
  /** per market: kapan price / reference today */
  px_now: (number | null)[];
  /** per market (column order of `markets`); schema ≥ 0.3 */
  market_detail?: MarketDetail[];
  merchants: Merchant[];
  totals: Record<string, number>;
}

export type AnyView = RunView | StateView;

export function checkView(x: unknown): AnyView {
  const v = x as AnyView;
  if (!v || v.schema !== "medi-view") throw new Error("Bu dosya bir medi-view dosyası değil.");
  const major = Number(v.schema_version.split(".")[0]);
  if (major !== SUPPORTED_MAJOR)
    throw new Error(`Şema sürümü ${v.schema_version}; arayüz ${SUPPORTED_MAJOR}.x okuyor.`);
  if (v.kind !== "run" && v.kind !== "state") throw new Error(`Bilinmeyen kind: ${(v as { kind: string }).kind}`);
  return v;
}

export function checkRun(x: unknown): RunView {
  const v = checkView(x);
  if (v.kind !== "run") throw new Error("Karşılaştırma için bir koşu (kind=run) dosyası gerekli.");
  return v;
}

/** Calendar date of an engine day (days since start_date). */
export function dayDate(start: string, day: number): string {
  const t = new Date(start + "T00:00:00Z").getTime() + day * 864e5;
  return new Date(t).toISOString().slice(0, 10);
}

export const STATE_NAMES: Record<MerchantState, string> = { buying: "alıyor", selling: "satıyor", sailing: "yolda" };

// ---------- display names (UI text, Turkish)

export const GOOD_NAMES: Record<string, string> = {
  WHT: "buğday",
  BRL: "arpa",
  OIL: "zeytinyağı",
  WIN: "şarap",
  WOL: "yün",
  ALM: "şap",
  PEP: "biber",
  CLC: "kaba kumaş",
  CLF: "ince kumaş",
};

export const goodName = (g: GoodId) => GOOD_NAMES[g] ?? g;

// ---------- derived data

/** Index of a market (port, good) → column of `px`. */
export function marketIndex(v: RunView): Map<string, number> {
  const m = new Map<string, number>();
  v.markets.forEach((k, i) => m.set(`${k.port}|${k.good}`, i));
  return m;
}

export function pxSeries(v: RunView, port: PortId, good: GoodId): (number | null)[] | null {
  const i = marketIndex(v).get(`${port}|${good}`);
  if (i === undefined || !v.px) return null;
  return v.px.map((row) => row[i]);
}

export interface MarketStats {
  port: PortId;
  good: GoodId;
  now: number | null;
  median: number | null;
  max: number | null;
  maxMonth: string | null;
  over3: number;
  empty: number;
  /** months whose value equals the previous month's: a frozen kapan price usually means no kapan trade */
  frozen: number;
}

export function marketStats(v: RunView, month: number): MarketStats[] {
  const px = v.px;
  return v.markets.map((k, i) => {
    const s = px ? px.map((r) => r[i]) : [];
    const vals = s.filter((x): x is number => x !== null);
    const sorted = [...vals].sort((a, b) => a - b);
    let max: number | null = null;
    let maxAt = -1;
    s.forEach((x, t) => {
      if (x !== null && (max === null || x > max)) {
        max = x;
        maxAt = t;
      }
    });
    return {
      port: k.port,
      good: k.good,
      now: px ? (s[month] ?? null) : null,
      median: sorted.length ? sorted[Math.floor(sorted.length / 2)] : null,
      max,
      maxMonth: maxAt >= 0 ? v.meta.months[maxAt] : null,
      over3: vals.filter((x) => x > 3).length,
      empty: s.length - vals.length,
      frozen: s.filter((x, t) => t > 0 && x !== null && x === s[t - 1]).length,
    };
  });
}

/** Load on each leg in a year: quantity × reference price (value at reference), routed along the engine's shortest route. */
export function legLoads(v: RunView, year: number, good: GoodId | "ALL"): number[] {
  const out = new Array(v.map.legs.length).fill(0);
  if (!v.flows) return out;
  const route = new Map<string, number[]>();
  for (const [a, b, , legs] of v.routes) route.set(`${a}>${b}`, legs);
  const ref = new Map(v.goods.map((g) => [g.id, g.ref]));
  for (const [y, a, b, g, q] of v.flows) {
    if (y !== year || q === null || (good !== "ALL" && g !== good)) continue;
    const val = q * (ref.get(g) ?? 1);
    for (const li of route.get(`${a}>${b}`) ?? []) out[li] += val;
  }
  return out;
}

/** Per leg in a year: [voyages passing, lost] (a voyage's loss is spread over its legs, as the leg is not recorded). */
export function legLosses(v: RunView, year: number): { pass: number[]; lost: number[] } {
  const pass = new Array(v.map.legs.length).fill(0);
  const lost = new Array(v.map.legs.length).fill(0);
  if (!v.voyages) return { pass, lost };
  const route = new Map<string, number[]>();
  for (const [a, b, , legs] of v.routes) route.set(`${a}>${b}`, legs);
  for (const [y, a, b, dep, , cors, wreck] of v.voyages) {
    if (y !== year) continue;
    const legs = route.get(`${a}>${b}`) ?? [];
    for (const li of legs) {
      pass[li] += dep;
      lost[li] += (cors + wreck) / Math.max(legs.length, 1);
    }
  }
  return { pass, lost };
}

export const yearOfMonth = (m: string) => Number(m.slice(0, 4));

// ---------- formatting

export function fmtRatio(x: number | null | undefined): string {
  if (x === null || x === undefined) return "—";
  if (x >= 1000) return x.toExponential(1).replace("e+", "e");
  if (x >= 10) return x.toFixed(0);
  return x.toFixed(2);
}

export function fmtNum(x: number | null | undefined): string {
  if (x === null || x === undefined) return "—";
  const a = Math.abs(x);
  if (a >= 1e9) return (x / 1e9).toFixed(2) + " B";
  if (a >= 1e6) return (x / 1e6).toFixed(2) + " M";
  if (a >= 1e4) return (x / 1e3).toFixed(1) + " K";
  // no thousands separator: "8.776" (Turkish grouping) reads like 8.8 next to "1.18 M"
  return a >= 100 ? x.toFixed(0) : x.toLocaleString("tr-TR", { maximumFractionDigits: 1, useGrouping: false });
}

/** Price / reference → colour. Below 1 cool, above 1 warm, log scale; 8× and above saturated. */
export function ratioColor(x: number | null | undefined): string {
  if (x === null || x === undefined) return "#b9b4aa";
  const t = Math.log2(Math.max(x, 1e-6));
  if (t < 0) {
    const k = Math.min(-t / 1.5, 1);
    return mix([236, 232, 222], [52, 104, 160], k);
  }
  const k = Math.min(t / 3, 1);
  return k < 0.5 ? mix([236, 232, 222], [222, 150, 60], k * 2) : mix([222, 150, 60], [170, 30, 30], (k - 0.5) * 2);
}

/** Text colour readable on `ratioColor(x)`. */
export function ratioInk(x: number | null | undefined): string {
  return x != null && (x >= 3 || x <= 0.45) ? "#fff" : "#222";
}

function mix(a: number[], b: number[], k: number): string {
  const c = a.map((x, i) => Math.round(x + (b[i] - x) * k));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}
