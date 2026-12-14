import { useMemo, useState } from "react";
import type { EChartsOption } from "echarts";
import { Chart } from "./Chart";
import { goodColor } from "./StateMap";
import { type StateView, type Merchant, type GoodId, STATE_NAMES, dayDate, fmtNum, fmtRatio, goodName, ratioColor, ratioInk } from "./view";

const TRAITS: [keyof Merchant["traits"], string, string][] = [
  ["level", "level-k düzeyi", "0 = rakipleri hesaba katmaz; 1+ = rakiplerin ne yapacağını düşünür"],
  ["risk_aversion", "risk aversion", "yüksek = temkinli"],
  ["imitation", "imitation", "başkalarının rotasını taklit etme eğilimi"],
  ["overconf", "overconfidence", "kendi tahminine aşırı güven"],
  ["p_hear", "söylenti duyma olasılığı", "limanda bir söylentiyi duyma şansı"],
  ["dara", "DARA", "servet arttıkça risk kaçınması azalır mı"],
  ["w_fund", "temel beklenti ağırlığı", "beklentide 'olağan fiyata dönüş' payı"],
];

/** Age of a piece of information → background (fresh = green, a month = pale, two months+ = grey). */
function ageColor(age: number): string {
  if (age <= 7) return "#cfe6c8";
  if (age <= 30) return "#e8efd8";
  if (age <= 60) return "#eeeae0";
  return "#d9d4ca";
}

export function MerchantPanel({ view, m, onClose }: { view: StateView; m: Merchant; onClose: () => void }) {
  const day = view.meta.day;
  const date = (d: number) => dayDate(view.meta.start_date, d);
  const cargo = m.lots.reduce((a, l) => a + l.cost, 0);
  const firstGood = m.lots.find((l) => l.active)?.good ?? m.lots[0]?.good ?? m.plan?.good ?? "WHT";
  const [kGood, setKGood] = useState<GoodId>(firstGood);

  const sailing = m.state === "sailing" && m.dest && m.arrive_day !== null && m.depart_day !== null;
  const progress = sailing ? Math.min(Math.max((day - m.depart_day!) / Math.max(m.arrive_day! - m.depart_day!, 1), 0), 1) : 0;

  const know = useMemo(() => {
    const ages = m.know.filter((k): k is [number, number] => k !== null).map((k) => k[1]).sort((a, b) => a - b);
    const rows = view.markets
      .map((mk, i) => ({ ...mk, i, k: m.know[i], real: view.px_now[i] }))
      .filter((r) => r.good === kGood);
    return { n: ages.length, median: ages.length ? ages[Math.floor(ages.length / 2)] : null, rows };
  }, [view, m, kGood]);

  const names = useMemo(() => new Map(view.map.ports.map((p) => [p.id, p.name])), [view]);

  const voyChart = useMemo<EChartsOption>(() => {
    const last = m.voyages.last;
    return {
      animation: false,
      grid: { left: 52, right: 8, top: 10, bottom: 24 },
      tooltip: {
        trigger: "axis",
        formatter: (ps: unknown) => {
          const i = (ps as { dataIndex: number }[])[0].dataIndex;
          const [end, margin, cost, profit, days] = last[i];
          return `${date(end)} bitti · ${days} gün<br/>yük maliyeti ${fmtNum(cost)}<br/>brüt marj ${margin === null ? "—" : (margin * 100).toFixed(1) + "%"}<br/>net kâr ${fmtNum(profit)}`;
        },
      },
      xAxis: { type: "category", data: last.map((r) => date(r[0]).slice(0, 7)), axisLabel: { fontSize: 9 } },
      yAxis: { type: "value", axisLabel: { fontSize: 9, formatter: (v: number) => fmtNum(v) } },
      series: [
        {
          type: "bar",
          data: last.map((r) => ({ value: r[3], itemStyle: { color: (r[3] ?? 0) < 0 ? "#b04a3a" : "#2f5d62" } })),
        },
      ],
    };
  }, [m, view]);

  return (
    <aside className="panel">
      <header>
        <h2>
          Tüccar #{m.id} {m.bot && <span className="tag">bot</span>}
          {m.broke && <span className="tag neg">battı</span>}
          {m.retire && <span className="tag">çekiliyor</span>}
        </h2>
        <button onClick={onClose} title="Kapat">
          ×
        </button>
      </header>
      <p className="muted">
        {STATE_NAMES[m.state]} · ev limanı {names.get(m.home) ?? m.home} · {((day - m.born_day) / 365).toFixed(1)} yıldır ticarette
        {m.bot && <> · ölçüm botu ({m.informed ? "bilgili" : "bilgisiz"}), NPC değil</>}
      </p>

      <h3>Konum</h3>
      {sailing ? (
        <div>
          {names.get(m.loc)} → <b>{names.get(m.dest!)}</b> · kalkış {date(m.depart_day!)}
          {m.depart_estimated && <span className="muted" title="Etkin yükün sefer kaydı bu rotaya ait değil (ör. balast); kalkış en kısa rota süresinden tahmin edildi"> (tahmini)</span>} · varış {date(m.arrive_day!)} ({m.arrive_day! - day} gün)
          <div className="bar">
            <div style={{ width: `${progress * 100}%` }} />
          </div>
        </div>
      ) : (
        <p>
          {names.get(m.loc)} limanında, {STATE_NAMES[m.state]}.
          {m.plan && (
            <>
              {" "}
              Plan: {goodName(m.plan.good)} → {names.get(m.plan.target) ?? m.plan.target}, en çok {fmtNum(m.plan.qty)} birim, birim fiyatı en çok{" "}
              {fmtNum(m.plan.max_price)}.
            </>
          )}
        </p>
      )}

      <h3>Yük</h3>
      {m.lots.length ? (
        <table className="grid compact">
          <thead>
            <tr>
              <th>Mal</th>
              <th>Miktar</th>
              <th>Maliyet</th>
              <th>Birim</th>
              <th>Hedef</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {m.lots.map((l, i) => (
              <tr key={i}>
                <td>
                  <span className="chip" style={{ background: goodColor(l.good), color: "#fff" }}>
                    {goodName(l.good)}
                  </span>
                </td>
                <td>{fmtNum(l.qty)}</td>
                <td>{fmtNum(l.cost)}</td>
                <td>{fmtNum(l.qty > 0 ? l.cost / l.qty : null)}</td>
                <td>{l.target ? (names.get(l.target) ?? l.target) : "—"}</td>
                <td className="muted">{l.active ? "etkin" : "ambarda"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <p className="muted">Yük yok{m.state === "sailing" ? " (balast seferi)" : ""}.</p>
      )}

      <h3>Finans</h3>
      <table className="grid compact kv">
        <tbody>
          <tr>
            <td>Nakit</td>
            <td>{fmtNum(m.cash)}</td>
            <td>Başlangıç sermayesi</td>
            <td>{fmtNum(m.start_capital)}</td>
          </tr>
          <tr>
            <td>Yük (maliyet)</td>
            <td>{fmtNum(cargo)}</td>
            <td>Ödenen kâr payı</td>
            <td>{fmtNum(m.dividends)}</td>
          </tr>
          <tr>
            <td>Borç</td>
            <td>{m.debt ? `${fmtNum(m.debt.principal)} (${m.debt.port}, %${(m.debt.rate * 100).toFixed(1)}/yıl)` : "—"}</td>
            <td>Gemi</td>
            <td>
              {m.ship_built_day !== null ? `${((day - m.ship_built_day) / 365).toFixed(1)} yaşında` : "yok"}
              {m.ship_on_order && " · siparişte"}
            </td>
          </tr>
          <tr>
            <td>
              <b>Öz sermaye</b>
            </td>
            <td>
              <b>{fmtNum(m.equity)}</b>
            </td>
            <td>Kapasite</td>
            <td>{fmtNum(m.capacity)}</td>
          </tr>
        </tbody>
      </table>
      <p className="muted small">Öz sermaye = nakit + yükün maliyeti − borç (motorun `equity()` tanımı; yük piyasa değeriyle değil maliyetle).</p>

      <h3>Kişilik</h3>
      <table className="grid compact kv">
        <tbody>
          {TRAITS.map(([k, label, tip]) => (
            <tr key={k} title={tip}>
              <td>{label}</td>
              <td>{typeof m.traits[k] === "boolean" ? (m.traits[k] ? "evet" : "hayır") : String(m.traits[k])}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <h3>
        Seferler · {m.voyages.n} sefer · toplam net kâr {fmtNum(m.voyages.profit)}
        {m.voyages.net_on_cargo !== null && ` · yük maliyetine oranı ${(m.voyages.net_on_cargo * 100).toFixed(1)}%`}
      </h3>
      {m.voyages.last.length ? <Chart option={voyChart} height={150} /> : <p className="muted">Henüz tamamlanmış sefer yok.</p>}
      <p className="muted small">Son {m.voyages.last.length} sefer, net kâr (genel giderler düşülmüş). Üzerine gel: brüt marj, süre.</p>

      <h3>
        Bildikleri · {know.n}/{view.markets.length} pazar{know.median !== null && `, medyan bilgi yaşı ${know.median} gün`}
      </h3>
      <div className="chips">
        {view.goods.map((g) => (
          <button key={g.id} className={g.id === kGood ? "on" : ""} onClick={() => setKGood(g.id)}>
            {goodName(g.id)}
          </button>
        ))}
      </div>
      <table className="grid compact">
        <thead>
          <tr>
            <th>Liman</th>
            <th>Bildiği</th>
            <th>Yaş (gün)</th>
            <th>Gerçek (bugün)</th>
            <th>Sapma</th>
          </tr>
        </thead>
        <tbody>
          {know.rows.map((r) => {
            const err = r.k && r.real ? r.k[0] / r.real - 1 : null;
            return (
              <tr key={r.i}>
                <td>{names.get(r.port) ?? r.port}</td>
                <td>
                  <span className="ratio" style={{ background: ratioColor(r.k?.[0]), color: ratioInk(r.k?.[0]) }}>
                    {fmtRatio(r.k?.[0])}
                  </span>
                </td>
                <td style={{ background: r.k ? ageColor(r.k[1]) : undefined }}>{r.k ? r.k[1] : "bilmiyor"}</td>
                <td>
                  <span className="ratio" style={{ background: ratioColor(r.real), color: ratioInk(r.real) }}>
                    {fmtRatio(r.real)}
                  </span>
                </td>
                <td className={err !== null && Math.abs(err) > 0.2 ? "warn" : undefined}>
                  {err === null ? "—" : `${err > 0 ? "+" : ""}${(err * 100).toFixed(0)}%`}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <p className="muted small">
        Fiyat / referans. "Bildiği": tüccarın o pazar için en yeni bilgisi (`obs`) ve bilginin kaynaktaki tarihinden bu yana geçen gün. Kaynaklar:
        bulunduğu limanda o günün kapan fiyatı (kapan'da işlem olmadıysa en yüksek alış teklifi, `best_bid`), limanın fiyat cetveli (price current),
        söylenti. "Gerçek":
        bugünkü kapan fiyatı (tanrı görünümü). Sapma ±%20'yi aşınca turuncu. Oyuncunun göreceği bilgi bandının ham hali.
      </p>
    </aside>
  );
}
