import { useEffect, useMemo, useState } from "react";
import { type StateView, type MerchantState, type PortId, STATE_NAMES, goodName, fmtNum } from "./view";
import { StateMap } from "./StateMap";
import { MerchantTable, merchantRow } from "./MerchantTable";
import { MerchantPanel } from "./MerchantPanel";
import { MarketPanel } from "./MarketPanel";
import { StateMarketTable } from "./StateMarketTable";
import { marketRows } from "./stateMarkets";
import { useInitial, updateQuery } from "./url";

/** Aşama 0b: one day of the world (kind "state"). Map + merchant table share the same filters. */
export function StateExplorer({ view }: { view: StateView }) {
  const q = {
    st: useInitial("st"),
    mg: useInitial("mg"),
    mp: useInitial("mp"),
    bots: useInitial("bots"),
    merchant: useInitial("merchant"),
    mk: useInitial("mk"),
    stab: useInitial("stab"),
  };
  const [tab, setTab] = useState<"merchants" | "markets">(q.stab === "markets" ? "markets" : "merchants");
  const [marketGood, setMarketGood] = useState<string | null>(q.mk);
  const [states, setStates] = useState<Set<MerchantState>>(() => {
    const s = q.st;
    return new Set((s ? s.split(",") : ["buying", "selling", "sailing"]) as MerchantState[]);
  });
  const [good, setGood] = useState<string>(q.mg ?? "");
  const [port, setPort] = useState<PortId | null>(q.mp);
  const [bots, setBots] = useState(q.bots === "1");
  const [selected, setSelected] = useState<number | null>(() => {
    return q.merchant ? Number(q.merchant) : null;
  });

  useEffect(() => {
    updateQuery({
      st: states.size === 3 ? null : [...states].join(","),
      mg: good || null,
      mp: port,
      bots: bots ? "1" : null,
      merchant: selected === null ? null : String(selected),
      mk: marketGood,
      stab: tab === "merchants" ? null : tab,
      good: null,
      m: null,
      port: null,
      layer: null,
      tab: null,
    });
  }, [states, good, port, bots, selected, marketGood, tab]);

  const allMarkets = useMemo(() => marketRows(view), [view]);
  const marketList = useMemo(
    () => allMarkets.filter((r) => (!port || r.port === port) && (!good || good === "-" || r.good === good)),
    [allMarkets, port, good],
  );
  const portMarkets = useMemo(() => (port ? allMarkets.filter((r) => r.port === port) : []), [allMarkets, port]);

  const rows = useMemo(
    () =>
      view.merchants
        .filter((m) => states.has(m.state))
        .filter((m) => bots || !m.bot)
        .filter((m) => !good || m.lots.some((l) => l.good === good) || (good === "-" && m.lots.length === 0))
        .filter((m) => !port || m.loc === port || m.dest === port)
        .map((m) => merchantRow(view, m)),
    [view, states, good, port, bots],
  );
  const shown = useMemo(() => rows.map((r) => r.m), [rows]);
  const sel = selected === null ? null : (view.merchants.find((m) => m.id === selected) ?? null);

  const totals = useMemo(() => {
    const eq = shown.map((m) => m.equity).sort((a, b) => a - b);
    return {
      n: shown.length,
      equity: eq.reduce((a, b) => a + b, 0),
      median: eq.length ? eq[Math.floor(eq.length / 2)] : null,
      debt: shown.filter((m) => m.debt).length,
    };
  }, [shown]);

  const toggle = (s: MerchantState) =>
    setStates((cur) => {
      const n = new Set(cur);
      if (n.has(s)) n.delete(s);
      else n.add(s);
      return n;
    });

  const portName = (p: PortId) => view.map.ports.find((x) => x.id === p)?.name ?? p;

  return (
    <>
      <div className="controls">
        <div className="chips">
          {(["buying", "selling", "sailing"] as MerchantState[]).map((s) => (
            <button key={s} className={states.has(s) ? "on" : ""} onClick={() => toggle(s)}>
              {STATE_NAMES[s]} ({view.merchants.filter((m) => m.state === s && (bots || !m.bot)).length})
            </button>
          ))}
        </div>
        <span className="sep" />
        <label>
          Yük{" "}
          <select value={good} onChange={(e) => setGood(e.target.value)}>
            <option value="">hepsi</option>
            <option value="-">yüksüz</option>
            {view.goods.map((g) => (
              <option key={g.id} value={g.id}>
                {goodName(g.id)}
              </option>
            ))}
          </select>
        </label>
        <label>
          Liman{" "}
          <select value={port ?? ""} onChange={(e) => setPort(e.target.value || null)}>
            <option value="">hepsi</option>
            {view.map.ports.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </label>
        <label title="add_bots: ölçüm için konan iki greedy bot (bilgili / bilgisiz); NPC değiller">
          <input type="checkbox" checked={bots} onChange={(e) => setBots(e.target.checked)} /> botlar
        </label>
        <span className="sep" />
        <span className="muted">
          {totals.n} tüccar · toplam öz sermaye {fmtNum(totals.equity)} · medyan {fmtNum(totals.median)} · borçlu {totals.debt}
          {port && ` · ${portName(port)}: orada olan ya da oraya giden`}
        </span>
      </div>

      <div className="main">
        <StateMap view={view} shown={shown} selected={sel} onSelect={setSelected} port={port} onPort={setPort} />
        {sel ? (
          <MerchantPanel key={sel.id} view={view} m={sel} onClose={() => setSelected(null)} />
        ) : (
          port &&
          view.market_detail && (
            <MarketPanel
              view={view}
              port={port}
              good={marketGood}
              rows={portMarkets}
              onGood={setMarketGood}
              onMerchant={setSelected}
              onClose={() => setPort(null)}
            />
          )
        )}
      </div>

      <nav className="tabs">
        <button className={tab === "merchants" ? "on" : ""} onClick={() => setTab("merchants")}>
          Tüccarlar ({rows.length})
        </button>
        <button className={tab === "markets" ? "on" : ""} onClick={() => setTab("markets")}>
          Pazarlar ({marketList.length})
        </button>
      </nav>
      <section className="tab-body">
        {tab === "merchants" && <MerchantTable rows={rows} selected={selected} onSelect={setSelected} />}
        {tab === "markets" && (
          <StateMarketTable
            view={view}
            rows={marketList}
            selected={port && marketGood ? (marketList.find((r) => r.port === port && r.good === marketGood)?.i ?? null) : null}
            onPick={(r) => {
              setPort(r.port);
              setMarketGood(r.good);
              setSelected(null);
            }}
          />
        )}
        <p className="muted small">
          Dünya: {view.totals.entries} giriş, {view.totals.exits} çıkış, {view.totals.bankruptcies} iflas, {view.totals.ships_lost} kayıp gemi;{" "}
          {view.totals.ships_for_sale} gemi satılık, {view.totals.ships_being_built} gemi donatılıyor (koşu başından beri).
        </p>
      </section>
    </>
  );
}
