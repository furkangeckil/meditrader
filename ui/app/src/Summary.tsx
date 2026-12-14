import { useMemo } from "react";
import type { EChartsOption } from "echarts";
import { Chart } from "./Chart";
import { type RunView, fmtNum } from "./view";

const TOTAL_NAMES: Record<string, string> = {
  n_init: "başlangıç tüccarı",
  entries: "giriş",
  exits: "çıkış",
  bankruptcies: "iflas",
  ships_lost: "kayıp gemi",
  prizes: "ele geçirilen gemi",
  prizes_sold: "satılan ganimet gemi",
  contracts: "satış anlaşması",
  reroutes: "rota değişikliği",
};

/** Run-level view: totals, fleet over time, money in/out of the economy (ledger). */
export function Summary({ view, viewB }: { view: RunView; viewB: RunView | null }) {
  const runs = viewB ? [view, viewB] : [view];

  const fleet = useMemo<EChartsOption | null>(() => {
    if (!view.fleet) return null;
    const start = new Date(view.meta.start_date + "T00:00:00Z").getTime();
    const pts = (v: RunView) =>
      v.fleet ? v.fleet.n.map((n, i) => [start + (v.fleet!.start_day + i * v.fleet!.step_days) * 864e5, n]) : [];
    return {
      animation: false,
      grid: { left: 48, right: 16, top: 30, bottom: 28 },
      legend: { top: 0 },
      tooltip: { trigger: "axis" },
      xAxis: { type: "time" },
      yAxis: { type: "value", name: "NPC tüccar", nameTextStyle: { fontSize: 10 } },
      series: runs.map((v, i) => ({
        type: "line",
        name: v.meta.name ?? `koşu ${i + 1}`,
        data: pts(v),
        showSymbol: false,
        lineStyle: i ? { type: "dashed" } : undefined,
      })),
    };
  }, [view, viewB]);

  const keys = useMemo(() => {
    const set = new Set<string>();
    for (const v of runs) for (const k of Object.keys(v.totals)) set.add(k);
    return [...set];
  }, [view, viewB]);

  return (
    <div className="summary">
      <section>
        <h3>Toplamlar</h3>
        <table className="grid compact">
          <thead>
            <tr>
              <th></th>
              {runs.map((v, i) => (
                <th key={i}>{v.meta.name ?? `koşu ${i + 1}`}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {keys.map((k) => (
              <tr key={k}>
                <td>{TOTAL_NAMES[k] ?? k}</td>
                {runs.map((v, i) => (
                  <td key={i}>{fmtNum(v.totals[k])}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </section>
      <section className="grow">
        <h3>Filo</h3>
        {fleet ? <Chart option={fleet} height={220} /> : <p className="muted">Filo kaydı yok.</p>}
      </section>
      {(["money_in", "money_out"] as const).map((side) => (
        <section key={side}>
          <h3>{side === "money_in" ? "Ekonomiye giren para" : "Ekonomiden çıkan para"}</h3>
          <LedgerTable runs={runs} side={side} />
        </section>
      ))}
    </div>
  );
}

function LedgerTable({ runs, side }: { runs: RunView[]; side: "money_in" | "money_out" }) {
  const rows = new Set<string>();
  for (const v of runs) for (const k of Object.keys(v.ledger?.[side] ?? {})) rows.add(k);
  const first = runs[0].ledger?.[side] ?? {};
  const sorted = [...rows].sort((a, b) => (first[b] ?? 0) - (first[a] ?? 0));
  if (!runs[0].ledger) return <p className="muted">Ledger yok.</p>;
  return (
    <table className="grid compact">
      <thead>
        <tr>
          <th>kalem</th>
          {runs.map((v, i) => (
            <th key={i}>{v.meta.name ?? `koşu ${i + 1}`}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {sorted.map((k) => (
          <tr key={k}>
            <td className="mono">{k}</td>
            {runs.map((v, i) => (
              <td key={i}>{fmtNum(v.ledger?.[side]?.[k])}</td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
