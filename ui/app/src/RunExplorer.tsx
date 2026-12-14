import { useEffect, useMemo, useRef, useState } from "react";
import { type RunView, type GoodId, type PortId, goodName, marketIndex, yearOfMonth } from "./view";
import { MapView, type MapLayer } from "./MapView";
import { MarketTable } from "./MarketTable";
import { PriceChart } from "./PriceChart";
import { PortPanel } from "./PortPanel";
import { Summary } from "./Summary";
import { useInitial, updateQuery } from "./url";

type Tab = "markets" | "prices" | "summary";

/** Month labels for the time bar: the price log's months, or (runs without one) every month from t0 to the end. */
function timeline(v: RunView): string[] {
  if (v.meta.months.length) return v.meta.months;
  const [y0, m0] = v.meta.t0_date.split("-").map(Number);
  const [y1, m1] = (v.meta.end_date ?? v.meta.t0_date).split("-").map(Number);
  const out: string[] = [];
  for (let k = y0 * 12 + m0 - 1; k <= y1 * 12 + m1 - 1; k++) out.push(`${Math.floor(k / 12)}-${String((k % 12) + 1).padStart(2, "0")}`);
  return out;
}

/** Aşama 0a: one engine run over time (kind "run"), optionally against a second run. */
export function RunExplorer({ view, viewB }: { view: RunView; viewB: RunView | null }) {
  const q = { good: useInitial("good"), layer: useInitial("layer"), port: useInitial("port"), tab: useInitial("tab"), m: useInitial("m") };
  const [month, setMonth] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [good, setGood] = useState<GoodId | "ALL">(q.good ?? "WHT");
  const [layer, setLayer] = useState<MapLayer>(q.layer === "loss" ? "loss" : "flow");
  const [port, setPort] = useState<PortId | null>(q.port);
  const [tab, setTab] = useState<Tab>((q.tab as Tab | null) ?? "markets");

  const monthFromUrl = useRef<string | null>(q.m);
  const months = useMemo(() => (view ? timeline(view) : []), [view]);
  useEffect(() => {
    if (!months.length) return;
    const want = monthFromUrl.current;
    monthFromUrl.current = null;
    const i = want ? months.indexOf(want) : -1;
    setMonth((m) => (i >= 0 ? i : Math.min(m, Math.max(months.length - 1, 0))));
  }, [months]);

  useEffect(() => {
    updateQuery({ good, m: months[month], port, layer: layer === "flow" ? null : layer, tab, merchant: null, mtab: null });
  }, [good, month, months, port, layer, tab]);

  useEffect(() => {
    if (!playing) return;
    const t = setInterval(() => setMonth((m) => (m + 1 < months.length ? m + 1 : (setPlaying(false), m))), 350);
    return () => clearInterval(t);
  }, [playing, months.length]);

  const year = months.length ? yearOfMonth(months[month]) : 0;

  const priceKeys = useMemo(() => {
    if (!view) return [];
    const g = good === "ALL" ? "WHT" : good;
    const mi = marketIndex(view);
    return view.map.ports.filter((p) => mi.has(`${p.id}|${g}`)).map((p) => ({ port: p.id, good: g }));
  }, [view, good]);

  return (
        <>
          <div className="controls">
            <button onClick={() => setPlaying((p) => !p)} disabled={months.length < 2}>
              {playing ? "❚❚" : "▶"}
            </button>
            <input
              type="range"
              min={0}
              max={Math.max(months.length - 1, 0)}
              value={month}
              onChange={(e) => setMonth(Number(e.target.value))}
            />
            <strong className="mono">{months[month] ?? "—"}</strong>
            <span className="sep" />
            <div className="chips">
              {(["ALL", ...view.goods.map((g) => g.id)] as const).map((g) => (
                <button key={g} className={g === good ? "on" : ""} onClick={() => setGood(g)}>
                  {g === "ALL" ? "tüm mallar" : goodName(g)}
                </button>
              ))}
            </div>
            <span className="sep" />
            <div className="chips">
              <button className={layer === "flow" ? "on" : ""} onClick={() => setLayer("flow")} disabled={!view.flows}>
                taşıma
              </button>
              <button className={layer === "loss" ? "on" : ""} onClick={() => setLayer("loss")} disabled={!view.voyages}>
                kayıp
              </button>
            </div>
          </div>

          <div className="main">
            <MapView view={view} month={month} year={year} good={good} layer={layer} selected={port} onSelect={setPort} />
            {port && (
              <PortPanel
                view={view}
                viewB={viewB}
                port={port}
                month={month}
                year={year}
                onMonth={setMonth}
                onGood={setGood}
                onClose={() => setPort(null)}
              />
            )}
          </div>

          <nav className="tabs">
            {(
              [
                ["markets", "Pazarlar"],
                ["prices", `Fiyatlar · ${goodName(good === "ALL" ? "WHT" : good)}`],
                ["summary", "Özet"],
              ] as [Tab, string][]
            ).map(([t, label]) => (
              <button key={t} className={t === tab ? "on" : ""} onClick={() => setTab(t)}>
                {label}
              </button>
            ))}
          </nav>
          <section className="tab-body">
            {tab === "markets" && (
              <MarketTable
                view={view}
                viewB={viewB}
                month={month}
                good={good}
                onPick={(p, g) => {
                  setPort(p);
                  setGood(g);
                }}
              />
            )}
            {tab === "prices" && <PriceChart view={view} viewB={viewB} keys={priceKeys} month={month} onMonth={setMonth} height={380} />}
            {tab === "summary" && <Summary view={view} viewB={viewB} />}
          </section>
        </>
  );
}
