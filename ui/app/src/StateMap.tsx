import { useMemo } from "react";
import { W, H, useMapGeometry, alongRoute } from "./geo";
import { type StateView, type Merchant, type PortId, goodName, fmtNum, STATE_NAMES } from "./view";

export const GOOD_COLORS: Record<string, string> = {
  WHT: "#c9a227",
  BRL: "#9c7f3c",
  OIL: "#6b8e23",
  WIN: "#8e2c48",
  WOL: "#8d8d8d",
  ALM: "#5f9ea0",
  PEP: "#c0392b",
  CLC: "#7b5e9b",
  CLF: "#3d5a99",
};
export const goodColor = (g: string | undefined) => (g ? (GOOD_COLORS[g] ?? "#555") : "#fff");

/** Where a sailing merchant is today: along the engine's shortest route, by elapsed share of the voyage. */
export function shipPosition(
  view: StateView,
  geo: ReturnType<typeof useMapGeometry>,
  m: Merchant,
): { pos: [number, number]; path: [number, number][] } | null {
  if (m.state !== "sailing" || !m.dest || m.arrive_day === null || m.depart_day === null) return null;
  const r = view.routes.find((x) => x[0] === m.loc && x[1] === m.dest);
  if (!r) return null;
  // ports along the route, in sailing order
  const ports: PortId[] = [m.loc];
  for (const li of r[3]) {
    const l = view.map.legs[li];
    ports.push(l.a === ports[ports.length - 1] ? l.b : l.a);
  }
  const path = ports.map((p) => geo.xy.get(p)!);
  const days = r[3].map((li) => view.map.legs[li].days);
  const span = Math.max(m.arrive_day - m.depart_day, 1);
  const t = (view.meta.day - m.depart_day) / span;
  return { pos: alongRoute(path, days, t), path };
}

/** One day of the world: merchants in port (count by port) and at sea (dot on the route, colour = cargo). */
export function StateMap({
  view,
  shown,
  selected,
  onSelect,
  port,
  onPort,
}: {
  view: StateView;
  /** merchants passing the table's filters */
  shown: Merchant[];
  selected: Merchant | null;
  onSelect: (id: number | null) => void;
  port: PortId | null;
  onPort: (p: PortId | null) => void;
}) {
  const geo = useMapGeometry(view.map);
  const { landPath, xy } = geo;

  const inPort = useMemo(() => {
    const c = new Map<PortId, number>();
    for (const m of shown) if (m.state !== "sailing") c.set(m.loc, (c.get(m.loc) ?? 0) + 1);
    return c;
  }, [shown]);

  const ships = useMemo(
    () =>
      shown
        .map((m) => ({ m, p: shipPosition(view, geo, m) }))
        .filter((x): x is { m: Merchant; p: NonNullable<ReturnType<typeof shipPosition>> } => x.p !== null),
    [shown, view, geo],
  );
  const sel = selected ? shipPosition(view, geo, selected) : null;

  return (
    <div className="map-wrap">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="map"
        onClick={() => {
          onSelect(null);
          onPort(null);
        }}
      >
        <rect width={W} height={H} className="sea" />
        <path d={landPath} className="land" />
        {view.map.legs.map((l, i) => {
          const a = xy.get(l.a)!;
          const b = xy.get(l.b)!;
          return <line key={i} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke="#9aa5a6" strokeWidth={0.8} strokeOpacity={0.6} />;
        })}
        {sel && (
          <polyline
            points={sel.path.map((p) => p.join(",")).join(" ")}
            fill="none"
            stroke="#111"
            strokeWidth={2.5}
            strokeDasharray="6 4"
          />
        )}
        {ships.map(({ m, p }) => {
          const g = m.lots.find((l) => l.active)?.good ?? m.lots[0]?.good;
          const isSel = selected?.id === m.id;
          return (
            <circle
              key={m.id}
              cx={p.pos[0]}
              cy={p.pos[1]}
              r={isSel ? 6 : 3.2}
              fill={goodColor(g)}
              stroke={isSel ? "#111" : "#333"}
              strokeWidth={isSel ? 2 : 0.6}
              className="ship"
              onClick={(e) => {
                e.stopPropagation();
                onSelect(isSel ? null : m.id);
              }}
            >
              <title>
                #{m.id} · {m.loc} → {m.dest} · {g ? goodName(g) : "boş (balast)"} · öz sermaye {fmtNum(m.equity)}
              </title>
            </circle>
          );
        })}
        {view.map.ports.map((p) => {
          const [x, y] = xy.get(p.id)!;
          const n = inPort.get(p.id) ?? 0;
          const r = 4 + Math.sqrt(n) * 2.2;
          const isSel = p.id === port || (selected && selected.state !== "sailing" && selected.loc === p.id);
          return (
            <g
              key={p.id}
              className="port"
              onClick={(e) => {
                e.stopPropagation();
                onPort(p.id === port ? null : p.id);
              }}
            >
              <circle cx={x} cy={y} r={r} fill="#f4efe4" fillOpacity={0.92} stroke={isSel ? "#111" : "#5b4a3a"} strokeWidth={isSel ? 2.5 : 1.2} />
              {n > 0 && (
                <text x={x} y={y + 3.5} className="count">
                  {n}
                </text>
              )}
              {(p.tier === "büyük" || isSel) && (
                <text x={x + r + 3} y={y + 4} className={isSel ? "label strong" : "label"}>
                  {p.name}
                </text>
              )}
              <title>
                {p.name} ({p.id}) · limanda {n} tüccar (filtreye uyan)
              </title>
            </g>
          );
        })}
      </svg>
      <div className="legend">
        <span>
          Gemi rengi = yük:{" "}
          {Object.entries(GOOD_COLORS).map(([g, c]) => (
            <span key={g} className="chip" style={{ background: c, color: "#fff" }}>
              {goodName(g)}
            </span>
          ))}
          <span className="chip hollow">boş</span>
        </span>
        <span>
          Liman dairesindeki sayı: limanda {STATE_NAMES.buying} / {STATE_NAMES.selling} tüccar. Gemi konumu: kalkış ile varış günü arasında
          rota üzerinde doğrusal (motor konum tutmuyor; yaklaşık).
        </span>
      </div>
    </div>
  );
}
