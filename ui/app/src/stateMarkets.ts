// Derived per-market figures for the state view (Aşama 0b). Everything here is computed from the view, not the engine.
import type { StateView, GoodId, PortId, MarketDetail } from "./view";

export interface MarketRow {
  i: number;
  port: PortId;
  good: GoodId;
  d: MarketDetail;
  /** kapan price / reference */
  kapan?: number;
  /** quantity traded in the kapan today */
  today?: number;
  demand: number;
  /** share-weighted shop ask / reference: the retail price the urban classes face */
  retail?: number;
  shops: number;
  shopStock: number;
  shopsOut: number;
  storers: number;
  storerStock: number;
  storerCap: number;
  farmSellable: number;
  /** goods in town (shops + storers) in days of urban demand */
  coverDays?: number;
  poolOutput?: number;
  buying: number;
  selling: number;
  inbound: number;
  inboundQty: number;
}

const sum = (xs: (number | null)[]) => xs.reduce<number>((a, b) => a + (b ?? 0), 0);

export function marketRows(v: StateView): MarketRow[] {
  const det = v.market_detail;
  if (!det) return [];
  // merchants by market
  const idx = new Map(v.markets.map((m, i) => [`${m.port}|${m.good}`, i]));
  const buying = new Array(v.markets.length).fill(0);
  const selling = new Array(v.markets.length).fill(0);
  const inbound = new Array(v.markets.length).fill(0);
  const inboundQty = new Array(v.markets.length).fill(0);
  for (const m of v.merchants) {
    if (m.state === "buying" && m.plan) {
      const i = idx.get(`${m.loc}|${m.plan.good}`);
      if (i !== undefined) buying[i]++;
    }
    if (m.state === "selling") {
      const l = m.lots.find((x) => x.active) ?? m.lots[0];
      const i = l ? idx.get(`${m.loc}|${l.good}`) : undefined;
      if (i !== undefined) selling[i]++;
    }
    if (m.state === "sailing" && m.dest) {
      for (const l of m.lots) {
        const i = idx.get(`${l.target ?? m.dest}|${l.good}`);
        if (i !== undefined) {
          inbound[i]++;
          inboundQty[i] += l.qty;
        }
      }
    }
  }
  return v.markets.map((mk, i) => {
    const d = det[i];
    const shopStock = sum(d.shops.map((s) => s[2]));
    const storerStock = sum(d.storers.map((s) => s[0]));
    const shares = sum(d.shops.map((s) => s[4]));
    const retail = d.shops.length && shares > 0 ? sum(d.shops.map((s) => (s[4] ?? 0) * (s[0] ?? 0))) / shares : undefined;
    return {
      i,
      port: mk.port,
      good: mk.good,
      d,
      kapan: d.kapan.price ?? undefined,
      today: d.kapan.traded_today ? (d.kapan.qty_today ?? undefined) : undefined,
      demand: d.demand_day,
      retail,
      shops: d.shops.length,
      shopStock,
      shopsOut: d.shops.filter((s) => s[7]).length,
      storers: d.storers.length,
      storerStock,
      storerCap: sum(d.storers.map((s) => s[1])),
      farmSellable: d.rural.sellable,
      coverDays: d.demand_day > 0 ? (shopStock + storerStock) / d.demand_day : undefined,
      poolOutput: d.pool?.output_stock,
      buying: buying[i],
      selling: selling[i],
      inbound: inbound[i],
      inboundQty: inboundQty[i],
    };
  });
}
