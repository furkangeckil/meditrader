import { type StateView, type GoodId, type PortId, type Merchant, goodName, fmtNum, fmtRatio, ratioColor, ratioInk, dayDate } from "./view";
import type { MarketRow } from "./stateMarkets";

const R = ({ x }: { x: number | null | undefined }) => (
  <span className="ratio" style={{ background: ratioColor(x), color: ratioInk(x) }}>
    {fmtRatio(x)}
  </span>
);
const pct = (x: number | null | undefined, d = 1) => (x === null || x === undefined ? "—" : `${(x * 100).toFixed(d)}%`);

/** A port's markets on the day, and one market in full: kapan, farmers, workshop, shops, storers, merchants. */
export function MarketPanel({
  view,
  port,
  good,
  rows,
  onGood,
  onMerchant,
  onClose,
}: {
  view: StateView;
  port: PortId;
  good: GoodId | null;
  /** this port's markets */
  rows: MarketRow[];
  onGood: (g: GoodId) => void;
  onMerchant: (id: number) => void;
  onClose: () => void;
}) {
  const p = view.map.ports.find((x) => x.id === port)!;
  const r = rows.find((x) => x.good === good) ?? null;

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
        {p.tier} liman · nüfus {fmtNum(p.pop)} · {view.meta.date}
      </p>
      <table className="grid compact">
        <thead>
          <tr>
            <th>Mal</th>
            <th>Kapan</th>
            <th>Perakende</th>
            <th title="dükkân + depocu stoku / günlük talep">Stok (gün)</th>
            <th title="alan / satan / gelen tüccar">Tüccar</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((x) => (
            <tr key={x.good} className={x.good === good ? "sel" : undefined} onClick={() => onGood(x.good)}>
              <td>{goodName(x.good)}</td>
              <td>
                <R x={x.kapan} />
              </td>
              <td>
                <R x={x.retail} />
              </td>
              <td className={x.coverDays !== undefined && x.coverDays < 7 ? "warn" : undefined}>
                {x.coverDays === undefined ? "—" : x.coverDays >= 1000 ? "1000+" : x.coverDays.toFixed(0)}
              </td>
              <td className="muted">
                {x.buying} / {x.selling} / {x.inbound}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {r ? <MarketDetailView view={view} r={r} onMerchant={onMerchant} /> : <p className="muted small">Ayrıntı için bir mal seç.</p>}
    </aside>
  );
}

function MarketDetailView({ view, r, onMerchant }: { view: StateView; r: MarketRow; onMerchant: (id: number) => void }) {
  const d = r.d;
  const k = d.kapan;
  const shops = [...d.shops].sort((a, b) => (b[4] ?? 0) - (a[4] ?? 0));
  const related = (pred: (m: Merchant) => boolean) => view.merchants.filter(pred);
  const buying = related((m) => m.state === "buying" && m.loc === r.port && m.plan?.good === r.good);
  const selling = related((m) => m.state === "selling" && m.loc === r.port && (m.lots.find((l) => l.active) ?? m.lots[0])?.good === r.good);
  const inbound = related((m) => m.state === "sailing" && m.lots.some((l) => l.good === r.good && (l.target ?? m.dest) === r.port));
  const Ids = ({ ms }: { ms: Merchant[] }) =>
    ms.length ? (
      <>
        {ms.map((m) => (
          <button key={m.id} className="link" onClick={() => onMerchant(m.id)}>
            #{m.id}
          </button>
        ))}
      </>
    ) : (
      <span className="muted">—</span>
    );

  return (
    <div>
      <h3>
        {goodName(r.good)} · {view.map.ports.find((x) => x.id === r.port)?.name}
      </h3>

      <h3>Kapan (toptan)</h3>
      <table className="grid compact kv">
        <tbody>
          <tr>
            <td>Son işlem fiyatı</td>
            <td>
              <R x={k.price} />
            </td>
            <td>En yüksek alış teklifi</td>
            <td>
              <R x={k.bid} />
            </td>
          </tr>
          <tr>
            <td>Bugün</td>
            <td>{k.traded_today ? `${fmtNum(k.qty_today)} birim işlem` : "işlem yok"}</td>
            <td>Koşu başından beri</td>
            <td>{fmtNum(k.qty_total)}</td>
          </tr>
          <tr>
            <td>Fiyat cetveli</td>
            <td>{d.board ? <><R x={d.board[0]} /> <span className="muted">{d.board[1]} gün önce</span></> : "—"}</td>
            <td>Kent talebi</td>
            <td>{fmtNum(d.demand_day)}/gün</td>
          </tr>
        </tbody>
      </table>

      {(d.rural.annual_capacity > 0 || d.rural.stock > 0) && (
        <>
          <h3>Köylü arzı</h3>
          <table className="grid compact kv">
            <tbody>
              <tr>
                <td>Stok</td>
                <td>{fmtNum(d.rural.stock)}</td>
                <td>Satılabilir</td>
                <td>{fmtNum(d.rural.sellable)}</td>
              </tr>
              <tr>
                <td>Yıllık kapasite</td>
                <td>{fmtNum(d.rural.annual_capacity)}</td>
                <td>Kendi tüketimi</td>
                <td>{fmtNum(d.rural.own_daily)}/gün</td>
              </tr>
              <tr>
                <td>Taban fiyat</td>
                <td>
                  <R x={d.rural.floor} />
                </td>
                <td>Beklediği fiyat</td>
                <td>
                  <R x={d.rural.expected} />
                </td>
              </tr>
              <tr>
                <td>{d.rural.continuous ? "Arz" : "Hasada"}</td>
                <td>{d.rural.continuous ? "sürekli" : `${d.rural.days_to_harvest} gün (${dayDate(view.meta.start_date, view.meta.day + d.rural.days_to_harvest).slice(0, 7)})`}</td>
                <td>Son hasat / normal</td>
                <td>{d.rural.harvest_ratio === null ? "—" : d.rural.harvest_ratio.toFixed(2)}</td>
              </tr>
            </tbody>
          </table>
        </>
      )}

      {d.pool && (
        <>
          <h3>Atölye (üretici havuzu)</h3>
          <table className="grid compact kv">
            <tbody>
              <tr>
                <td>Kapasite / kullanım</td>
                <td>
                  {fmtNum(d.pool.capacity)}/gün · {pct(d.pool.util, 0)}
                </td>
                <td>Çıktı stoku</td>
                <td>{fmtNum(d.pool.output_stock)}</td>
              </tr>
              <tr>
                <td>Nakit</td>
                <td>{fmtNum(d.pool.cash)}</td>
                <td>12 ay getiri</td>
                <td>{pct(d.pool.r12)}</td>
              </tr>
              {d.pool.recipe.map(([g, per]) => {
                const have = d.pool!.inputs.find((x) => x[0] === g)?.[1] ?? 0;
                const need = per * d.pool!.rate;
                return (
                  <tr key={g}>
                    <td>Girdi: {goodName(g)}</td>
                    <td>
                      {fmtNum(have)} <span className="muted">({per}/birim)</span>
                    </td>
                    <td>Yeter</td>
                    <td className={need > 0 && have / need < 7 ? "warn" : undefined}>{need > 0 ? `${(have / need).toFixed(0)} gün` : "—"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </>
      )}

      <h3>
        Dükkânlar · {shops.length}
        {r.shopsOut > 0 && <span className="tag neg">{r.shopsOut} boş</span>}
      </h3>
      {shops.length ? (
        <div className="table-wrap" style={{ maxHeight: 220 }}>
          <table className="grid compact">
            <thead>
              <tr>
                <th title="pazar payı">Pay</th>
                <th>Satış</th>
                <th>Alış</th>
                <th title="stoğun ortalama maliyeti">Ort. maliyet</th>
                <th>Stok</th>
                <th>Nakit</th>
                <th title="Lerner markup">Markup</th>
                <th title="karşılanamayan talep payı">Karşılanmayan</th>
              </tr>
            </thead>
            <tbody>
              {shops.map((s, i) => (
                <tr key={i} className={s[7] ? "dim" : undefined}>
                  <td>{pct(s[4])}</td>
                  <td>
                    <R x={s[0]} />
                  </td>
                  <td>
                    <R x={s[1]} />
                  </td>
                  <td className={s[9] !== null && s[0] !== null && s[9] > s[0] ? "warn" : undefined}>{fmtRatio(s[9])}</td>
                  <td>{fmtNum(s[2])}</td>
                  <td>{fmtNum(s[3])}</td>
                  <td>{pct(s[5])}</td>
                  <td>{pct(s[6], 0)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="muted">Dükkân yok.</p>
      )}
      <p className="muted small">Ort. maliyet satış fiyatının üstündeyse turuncu (dükkân maliyetinin altında satıyor). Soluk satır: stoku tükenmiş.</p>

      <h3>Depocular · {d.storers.length}</h3>
      {d.storers.length ? (
        <div className="table-wrap" style={{ maxHeight: 220 }}>
          <table className="grid compact">
            <thead>
              <tr>
                <th>Stok</th>
                <th>Kapasite</th>
                <th>Nakit</th>
                <th>Alış</th>
                <th title="bu fiyatın altında satmaz">Satış tabanı</th>
                <th title="depocunun 'olağan fiyat' beklentisi">Olağan</th>
                <th>12 ay getiri</th>
              </tr>
            </thead>
            <tbody>
              {d.storers.map((s, i) => (
                <tr key={i}>
                  <td>{fmtNum(s[0])}</td>
                  <td className={s[1] === 0 ? "warn" : undefined}>{fmtNum(s[1])}</td>
                  <td>{fmtNum(s[2])}</td>
                  <td>
                    <R x={s[3]} />
                  </td>
                  <td>
                    <R x={s[4]} />
                  </td>
                  <td>
                    <R x={s[5]} />
                  </td>
                  <td className={s[6] !== null && s[6] < 0 ? "neg" : undefined}>{pct(s[6])}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="muted">Depocu yok.</p>
      )}
      <p className="muted small">Kapasitesi 0 olan depocu turuncu (mal alamaz).</p>

      <h3>Tüccarlar</h3>
      <table className="grid compact kv">
        <tbody>
          <tr>
            <td>Almayı planlayan</td>
            <td>
              <Ids ms={buying} />
            </td>
          </tr>
          <tr>
            <td>Satan</td>
            <td>
              <Ids ms={selling} />
            </td>
          </tr>
          <tr>
            <td>Getiren (yolda)</td>
            <td>
              <Ids ms={inbound} />
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}
