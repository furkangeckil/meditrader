import { useMemo } from "react";
import type { EChartsOption, LineSeriesOption } from "echarts";
import { Chart } from "./Chart";
import { type RunView, type GoodId, type PortId, pxSeries, goodName, fmtRatio } from "./view";

export interface SeriesKey {
  port: PortId;
  good: GoodId;
}

/** Monthly price / reference on a log axis. Run B (if loaded) is drawn dashed, aligned by month label. */
export function PriceChart({
  view,
  viewB,
  keys,
  month,
  onMonth,
  height = 300,
  labelBy = "port",
}: {
  view: RunView;
  viewB: RunView | null;
  keys: SeriesKey[];
  month: number;
  onMonth: (m: number) => void;
  height?: number;
  labelBy?: "port" | "good";
}) {
  const option = useMemo<EChartsOption>(() => {
    const months = view.meta.months;
    const names = new Map(view.map.ports.map((p) => [p.id, p.name]));
    const label = (k: SeriesKey) => (labelBy === "port" ? (names.get(k.port) ?? k.port) : goodName(k.good));
    const series: LineSeriesOption[] = [];
    for (const k of keys) {
      const s = pxSeries(view, k.port, k.good);
      if (!s) continue;
      series.push({
        type: "line",
        name: label(k),
        data: s.map((x) => (x === null ? null : Math.max(x, 1e-3))),
        showSymbol: false,
        connectNulls: false,
        lineStyle: { width: 1.6 },
        emphasis: { focus: "series" },
      });
      if (viewB) {
        const sb = pxSeries(viewB, k.port, k.good);
        if (sb) {
          const at = new Map(viewB.meta.months.map((m, i) => [m, sb[i]]));
          series.push({
            type: "line",
            name: `${label(k)} · ${viewB.meta.name ?? "B"}`,
            data: months.map((m) => {
              const x = at.get(m);
              return x === null || x === undefined ? null : Math.max(x, 1e-3);
            }),
            showSymbol: false,
            lineStyle: { width: 1.2, type: "dashed" },
            emphasis: { focus: "series" },
          });
        }
      }
    }
    if (series.length) {
      series[0].markLine = {
        silent: true,
        symbol: "none",
        lineStyle: { color: "#555", type: "solid", width: 1 },
        label: { show: false },
        data: [{ yAxis: 1 }, { xAxis: months[month] }],
      };
    }
    return {
      animation: false,
      grid: { left: 52, right: 16, top: 36, bottom: 40 },
      legend: { type: "scroll", top: 0, textStyle: { fontSize: 11 } },
      tooltip: {
        trigger: "axis",
        valueFormatter: (v) => fmtRatio(v as number | null),
      },
      xAxis: { type: "category", data: months, axisLabel: { fontSize: 10 } },
      yAxis: {
        type: "log",
        logBase: 10,
        name: "fiyat / ref",
        nameTextStyle: { fontSize: 10 },
        axisLabel: { fontSize: 10, formatter: (v: number) => fmtRatio(v) },
      },
      dataZoom: [{ type: "inside" }, { type: "slider", height: 14, bottom: 6 }],
      series,
    };
  }, [view, viewB, keys, month, labelBy]);

  if (!view.px) return <p className="muted">Bu koşuda aylık fiyat kaydı (`px_log`) yok.</p>;
  if (!keys.length) return <p className="muted">Gösterilecek pazar yok.</p>;
  return (
    <Chart
      option={option}
      height={height}
      onClick={(p) => {
        if (typeof p.dataIndex === "number") onMonth(p.dataIndex);
      }}
    />
  );
}
