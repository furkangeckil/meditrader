import { useMemo, useState } from "react";
import { W, H, useMapGeometry } from "./geo";
import {
  type RunView,
  type GoodId,
  type PortId,
  legLoads,
  legLosses,
  marketIndex,
  ratioColor,
  fmtRatio,
  fmtNum,
  goodName,
} from "./view";

export type MapLayer = "flow" | "loss";

export function MapView({
  view,
  month,
  year,
  good,
  layer,
  selected,
  onSelect,
}: {
  view: RunView;
  month: number;
  year: number;
  good: GoodId | "ALL";
  layer: MapLayer;
  selected: PortId | null;
  onSelect: (p: PortId | null) => void;
}) {
  const [hover, setHover] = useState<PortId | null>(null);

  const { landPath, xy } = useMapGeometry(view.map);

  const loads = useMemo(() => legLoads(view, year, good), [view, year, good]);
  const losses = useMemo(() => legLosses(view, year), [view, year]);
  const maxLoad = Math.max(...loads, 1);
  const maxPass = Math.max(...losses.pass, 1);

  const mi = useMemo(() => marketIndex(view), [view]);
  const pxAt = (p: PortId): number | null | undefined => {
    if (good === "ALL" || !view.px) return undefined;
    const i = mi.get(`${p}|${good}`);
    return i === undefined ? undefined : view.px[month]?.[i];
  };

  const legStyle = (i: number) => {
    if (layer === "flow") {
      const k = Math.sqrt(loads[i] / maxLoad);
      return { w: loads[i] > 0 ? 1 + 10 * k : 0.6, c: loads[i] > 0 ? "#2f5d62" : "#9aa5a6", o: loads[i] > 0 ? 0.35 + 0.5 * k : 0.5 };
    }
    const pass = losses.pass[i];
    const rate = pass > 0 ? losses.lost[i] / pass : 0;
    const k = Math.min(rate / 0.08, 1);
    return {
      w: pass > 0 ? 1 + 8 * Math.sqrt(pass / maxPass) : 0.6,
      c: pass > 0 ? `rgb(${Math.round(90 + 140 * k)},${Math.round(110 - 80 * k)},${Math.round(120 - 90 * k)})` : "#9aa5a6",
      o: 0.75,
    };
  };

  const shown = hover ?? selected;

  return (
    <div className="map-wrap">
      <svg viewBox={`0 0 ${W} ${H}`} className="map" onClick={() => onSelect(null)}>
        <rect width={W} height={H} className="sea" />
        <path d={landPath} className="land" />
        {view.map.legs.map((l, i) => {
          const a = xy.get(l.a)!;
          const b = xy.get(l.b)!;
          const s = legStyle(i);
          const tip =
            layer === "flow"
              ? `${l.a}–${l.b} · ${l.days} gün · ${year} taşıma (ref. değer): ${fmtNum(loads[i])}`
              : `${l.a}–${l.b} · ${year}: ${fmtNum(losses.pass[i])} geçiş, ~${losses.lost[i].toFixed(1)} kayıp`;
          return (
            <line key={i} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={s.c} strokeWidth={s.w} strokeOpacity={s.o} strokeLinecap="round">
              <title>{tip}</title>
            </line>
          );
        })}
        {view.map.ports.map((p) => {
          const [x, y] = xy.get(p.id)!;
          const r = 3 + Math.sqrt(p.pop) / 45;
          const v = pxAt(p.id);
          const fill = good === "ALL" ? (p.tier === "büyük" ? "#5b4a3a" : "#8a7a68") : v === undefined ? "none" : ratioColor(v);
          const isSel = p.id === selected;
          const boom = v !== undefined && v !== null && v >= 8;
          return (
            <g
              key={p.id}
              className="port"
              onClick={(e) => {
                e.stopPropagation();
                onSelect(isSel ? null : p.id);
              }}
              onMouseEnter={() => setHover(p.id)}
              onMouseLeave={() => setHover(null)}
            >
              {boom && <circle cx={x} cy={y} r={r + 5} className="boom" />}
              <circle
                cx={x}
                cy={y}
                r={r}
                fill={fill}
                stroke={isSel ? "#111" : v === undefined && good !== "ALL" ? "#8a8478" : "#3a332b"}
                strokeWidth={isSel ? 2.5 : 1}
                strokeDasharray={v === undefined && good !== "ALL" ? "2 2" : undefined}
              />
              {(p.tier === "büyük" || p.id === shown) && (
                <text x={x + r + 3} y={y + 4} className={p.id === shown ? "label strong" : "label"}>
                  {p.name}
                </text>
              )}
              <title>
                {p.name} ({p.id}) · {p.tier} · nüfus {fmtNum(p.pop)}
                {good !== "ALL" &&
                  (v === undefined ? `\n${goodName(good)} pazarı yok` : `\n${goodName(good)} fiyat/ref: ${fmtRatio(v)}`)}
              </title>
            </g>
          );
        })}
      </svg>
      <Legend layer={layer} good={good} />
    </div>
  );
}

function Legend({ layer, good }: { layer: MapLayer; good: GoodId | "ALL" }) {
  const stops = [0.35, 0.6, 1, 1.6, 3, 8];
  return (
    <div className="legend">
      {good !== "ALL" && (
        <span>
          {goodName(good)} fiyat/ref:{" "}
          {stops.map((s) => (
            <span key={s} className="chip" style={{ background: ratioColor(s) }}>
              {s}
            </span>
          ))}
          <span className="chip hollow">pazar yok</span>
        </span>
      )}
      <span>{layer === "flow" ? "Çizgi kalınlığı: yıllık taşınan değer (miktar × referans fiyat), motorun en kısa rotası" : "Çizgi rengi: kayıp oranı (kırmızı ≥ %8), kalınlık: geçen sefer"}</span>
    </div>
  );
}
