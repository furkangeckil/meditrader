import { useMemo } from "react";
import { type RunView, type GoodId, type PortId, marketIndex, fmtRatio, fmtNum, ratioColor, ratioInk, goodName } from "./view";
import { PriceChart } from "./PriceChart";

/** Selected port: identity, goods this month, a year of trade in and out, price chart of its goods. */
export function PortPanel({
  view,
  viewB,
  port,
  month,
  year,
  onMonth,
  onGood,
  onClose,
}: {
  view: RunView;
  viewB: RunView | null;
  port: PortId;
  month: number;
  year: number;
  onMonth: (m: number) => void;
  onGood: (g: GoodId) => void;
  onClose: () => void;
}) {
  const p = view.map.ports.find((x) => x.id === port)!;
  const mi = useMemo(() => marketIndex(view), [view]);
  const goods = view.goods.filter((g) => mi.has(`${port}|${g.id}`));

  const trade = useMemo(() => {
    const ref = new Map(view.goods.map((g) => [g.id, g.ref]));
    const out = new Map<GoodId, { exp: number; imp: number }>();
    for (const [y, a, b, g, q] of view.flows ?? []) {
      if (y !== year || q === null || (a !== port && b !== port)) continue;
      const e = out.get(g) ?? { exp: 0, imp: 0 };
      if (a === port) e.exp += q * (ref.get(g) ?? 1);
      if (b === port) e.imp += q * (ref.get(g) ?? 1);
      out.set(g, e);
    }
    return out;
  }, [view, port, year]);

  const voy = useMemo(() => {
    let dep = 0,
      lost = 0;
    for (const [y, a, , d, , c, w] of view.voyages ?? []) {
      if (y === year && a === port) {
        dep += d;
        lost += c + w;
      }
    }
    return { dep, lost };
  }, [view, port, year]);

  const keys = goods.map((g) => ({ port, good: g.id }));

  return (
    <aside className="panel">
      <header>
        <h2>
          {p.name} <span className="muted">{p.id}</span>
        </h2>
        <button onClick={onClose} title="Kapat">
          ×
        </button>
      </header>
      <p className="muted">
        {p.tier} liman · nüfus {fmtNum(p.pop)} · sınıflar (zengin/orta/yoksul) {p.classes.map((c) => Math.round(c * 100) + "%").join(" / ")}
        {view.voyages && (
          <>
            <br />
            {year}: buradan {fmtNum(voy.dep)} kalkış, {voy.lost} kayıp
          </>
        )}
      </p>
      <table className="grid compact">
        <thead>
          <tr>
            <th>Mal</th>
            <th>Fiyat/ref ({view.meta.months[month]})</th>
            <th>{year} çıkış</th>
            <th>{year} giriş</th>
          </tr>
        </thead>
        <tbody>
          {goods.map((g) => {
            const v = view.px?.[month]?.[mi.get(`${port}|${g.id}`)!] ?? null;
            const t = trade.get(g.id);
            return (
              <tr key={g.id} onClick={() => onGood(g.id)}>
                <td>{goodName(g.id)}</td>
                <td>
                  <span className="ratio" style={{ background: ratioColor(v), color: ratioInk(v) }}>
                    {fmtRatio(v)}
                  </span>
                </td>
                <td>{fmtNum(t?.exp ?? 0)}</td>
                <td>{fmtNum(t?.imp ?? 0)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <p className="muted small">Çıkış/giriş: yıl içinde yüklenen ya da bu limana gönderilen malın referans fiyatla değeri.</p>
      <PriceChart view={view} viewB={viewB} keys={keys} month={month} onMonth={onMonth} height={260} labelBy="good" />
    </aside>
  );
}
