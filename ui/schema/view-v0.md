# View sözleşmesi v0 (`kind: run`, `kind: state`)
> Durum: taslak (Claude önerisi, UI-K-003)
> Son güncelleme: 2026-12-14
> İlgili: [PLAN](../PLAN.md) Aşama 0a ve 0b, üretici `tools/medi-view`, TS tipleri `app/src/view.ts`

Arayüz motoru değil, yalnız bu dosyayı bilir. Üretim: `tools/view.sh` ya da `tools/medi-view/target/release/medi-view INPUT.json VIEW.json [--map MAP.json]`. Girdinin türü içeriğinden anlaşılır:
- `medi run` çıktısı (ör. `../experiments/out/m2/FC_0.json`) → `kind: "run"` (Aşama 0a). Varsayılan harita `east-med-v1`; koşunun limanları haritada yoksa hata.
- Tam dünya durumu (snapshot `experiments/out/tmp/X_snapK.json` ya da `MEDI_STATE` dökümü) → `kind: "state"` (Aşama 0b). Motorun kendi tipleriyle okunur (`World::from_json`); harita durumun `cfg.map` alanından.

**Sürüm geçmişi:** 0.1.0 (2026-12-14) `kind: run`. 0.2.0 (2026-12-14) `kind: state` eklendi; `run` değişmedi. 0.3.0 (2026-12-14) `state.market_detail` eklendi.

**Kurallar**
- `schema_version` semver: alan eklemek minor, alan silmek/anlam değiştirmek major. Arayüz major uyuşmazlığında yüklemeyi reddeder.
- Motorda yapılandırmaya bağlı veriler (`px`, `flows`, `voyages`, `fleet`, `firms`, `ledger`) yoksa `null`; `meta.available` hangilerinin olduğunu listeler.
- Sayılar gösterim içindir: fiyat oranları 4, diğerleri 4-5 anlamlı basamağa yuvarlanır. Ölçüm için motorun ham çıktısı kullanılır.
- NaN/sonsuz değerler `null` olur (ör. o ay hiç işlem yoksa kapan fiyatı).
- Liman ve mal kimlikleri motorun kısaltmaları (`VEN`, `WHT`).

## Alanlar: `kind: "run"`

| Alan | Biçim | Kaynak |
|---|---|---|
| `schema`, `schema_version`, `kind`, `scope` | `"medi-view"`, `"0.3.0"`, `"run"`, `"god"` | — |
| `meta` | `name, seed, source, start_date, t0_day, t0_date, end_day, end_date, months[], available[], generator` | koşu + takvim (`medi_core::date`) |
| `goods[]` | `{id, ref, bulk, kind: harvest\|continuous\|produced, harvest_month}` | `consts::goods5` |
| `map` | `{name, home, ports[{id,name,tier,lat,lon,pop,classes}], regions[{id,winter_mult,corsair}], legs[{a,b,days,nm,regions}]}` | harita dosyası |
| `markets[]` | `{port, good}`; `px` sütun sırası | `market_keys` |
| `routes[]` | `[from, to, shortest_days, [leg index…]]`: `flows` ve `voyages`'ta geçen her çift için motorun en kısa rotası | `consts::route_legs` |
| `px` | `[ay][pazar]` kapan fiyatı / referans; satır *i* = `meta.months[i]` (ayın 1'i) | `px_log` |
| `flows` | `[[yıl, from, to, good, qty]]`: yıl içinde yüklenen miktar (varış limanı = hedef, aradaki bacaklar `routes`'tan) | `flows` |
| `voyages` | `[[yıl, from, to, kalkış, yüklü kalkış, korsana kayıp, batma, ort. deniz günü]]` | `dep_log` |
| `fleet` | `{start_day, step_days: 30, n[]}`: NPC tüccar sayısı | `fleet` |
| `firms` | `{columns[], rows[][]}`: aylık depocu/havuz kaydı (K-041) | `firm_log` |
| `ledger` | `{money_in, money_out, goods_in, goods_out, money_start, goods_start}` | `ledger` |
| `totals` | `entries, exits, bankruptcies, ships_lost, prizes, prizes_sold, contracts, reroutes, n_init` | koşu |

## Alanlar: `kind: "state"`

Ortak alanlar (`goods`, `map`, `markets`, `routes`) `run` ile aynı biçimde. `routes` burada yoldaki her seferin (çıkış, hedef) çiftini kapsar.

| Alan | Biçim | Kaynak |
|---|---|---|
| `meta` | `source, seed, start_date, day, date, generator` | `Core.day`, `Core.date` |
| `px_now[]` | pazar başına bugünkü kapan fiyatı / referans (`markets` sırası) | `kapan_price` |
| `market_detail[]` | pazar başına ayrıntı (`markets` sırası; 0.3.0+), aşağıda | `Core.markets`, `kapan_*`, `pools`, `current`, `demand_L` |
| `merchants[]` | aşağıda | `World.merchants` (`M5`) |
| `totals` | `merchants, gone, entries, exits, bankruptcies, ships_lost, ships_for_sale, ships_being_built` (son dördü koşu başından beri) | `Core` |

**Tüccar (`merchants[]`):**

| Alan | Anlam | Motor |
|---|---|---|
| `id`, `bot`, `informed` | kimlik; `bot` = ölçüm için konan greedy bot (oyuncu değil) | `id`, `is_player`, `informed` |
| `state`, `loc`, `dest` | `buying` / `selling` / `sailing`; yoldaysa `loc` çıkış limanı | `state`, `loc`, `dest` |
| `depart_day`, `depart_estimated`, `arrive_day` | etkin yükün sefer kaydı bu rotaya aitse kalkış oradan; değilse (ör. balast) varış − en kısa rota süresi, `depart_estimated: true` | `voy.0`, `arrive_day` |
| `lots[]` | `{good, qty, cost, target, active}`; `active` = etkin yük, diğerleri ambarda (K-040) | `good/qty/cost_basis`, `hold` |
| `cash`, `net_worth`, `equity` | nakit; nakit + yük maliyeti; − borç | `net_worth()`, `equity()` |
| `debt` | `{principal, port, rate, day}` ya da `null` | `debt` |
| `start_capital`, `dividends` | başlangıç sermayesi; dışarı ödenen kâr payı | `start_capital`, `divs` |
| `ship_built_day`, `ship_on_order`, `capacity` | gemi yapım günü (`null` = gemi yok; negatif = başlangıçtan önce) | `ship`, `on_order`, `capacity` |
| `home`, `born_day`, `plan`, `contract_left`, `broke`, `retire` | | aynı adlar (`plan` = `{good, target, max_price, qty}`) |
| `traits` | `level, risk_aversion, imitation, overconf, p_hear, dara, w_fund` | aynı adlar |
| `voyages` | `{n, profit, cargo_cost, net_on_cargo, last[≤20]}`; `last` satırı `[bitiş günü, brüt marj, yük maliyeti, net kâr, gün]`. Brüt marj genel giderlerden önce, net kâr sonra (`finance.rs` `settle`); `net_on_cargo` = Σ net kâr / Σ yük maliyeti | `record` |
| `know[]` | pazar başına `[bildiği fiyat / referans, bilgi yaşı (gün)]` ya da `null`. Yaş, bilginin kaynaktaki gününden bugüne. Kaynak: bulunduğu limanda en iyi alış teklifi, liman fiyat cetveli, söylenti (`info.rs`) | `obs` |

**Pazar ayrıntısı (`market_detail[]`).** Fiyatlar referansa oranla, miktarlar mal biriminde.

| Alan | Anlam | Motor |
|---|---|---|
| `kapan` | `{price, quote, bid, traded_today, qty_today, qty_total}`: son işlem fiyatı, kotasyon, o günkü en yüksek alış teklifi, bugün işlem oldu mu ve miktarı, koşu başından toplam | `kapan_price/quote/bid/traded/today/volume` |
| `demand_day` | referans fiyatta günlük kent talebi | `demand_L` (`Core::demand`) |
| `rural` | `{stock, annual_capacity, own_daily, sellable, floor, expected, days_to_harvest, harvest_ratio, continuous}` köylü arzı | `Market.rural` (`Rural`), `days_to_harvest()` |
| `shops[]` | `[ask, bid, stock, cash, share, markup, unmet_frac, stocked_out, broke_months, avg_cost]` | `Shop` (`ask()`, `bid()`) |
| `storers[]` | `[stock, capacity, cash, bid, sell_floor, normal, r12, born]`; `r12` = son 12 ayın bileşik getirisi (K-041; yoksa `null`) | `Storer` (`bid()`, `sell_floor()`, `firm.r12()`) |
| `pool` | `{capacity, util, output_stock, cash, rate, inputs[[mal, stok]], recipe[[mal, birim başına]], r12}` ya da `null` | `Core.pools` (`Pool`) |
| `board` | limanın fiyat cetveli: `[fiyat / referans, yaş (gün)]` | `Core.current` |

Durum dosyasında aylık seri yok (`px`, `flows` vb. yalnız `run`'da).

## Sonraki sürümler (plan)
- `kind: "state"` genişlemesi: çekilmiş tüccarlar (`gone`), kent sınıflarının bütçesi.
- `scope: "merchant:<id>"`: bir tüccarın bildikleri (bilgi yaşı + kaynak).
- `map.legs[].waypoints`: kıyıdan geçmeyen çizim için ara noktalar.
