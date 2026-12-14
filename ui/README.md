# mediui
> Durum: taslak
> Son güncelleme: 2026-12-14
> İlgili: [PLAN.md](PLAN.md), [schema/view-v0.md](schema/view-v0.md), motor bu deponun kökünde (`..`) (özellikle `docs/vision.md`, `docs/design/rust-core.md`, `core/maps/east-med-v1.json`)

Medi'nin (16. yy Akdeniz tüccar oyunu) arayüzü. Motor bu deponun kökünde (`..`) (Rust, `core/medi-core`); bu klasör arayüzü ve arayüzün motordan beklediği sözleşmeyi tutar.

- **Yol haritası, kararlar (UI-K), açık sorular (UI-S):** [PLAN.md](PLAN.md)
- **Şu anki aşama: 0a koşu gezgini + 0b durum gezgini.** 0a: motorun deney çıktılarını harita, pazar tablosu ve fiyat grafikleriyle gezmek; iki koşuyu karşılaştırmak. 0b: tek bir günün dünyası; tüccar tablosu ve tüccarın ayrıntısı (bildikleri dahil).

Çalışma kuralları `../CLAUDE.md` ile aynı ruhta: dokümanlar Türkçe, teknik terimler İngilizce; kararlar numaralı (burada `UI-K-001…`), açık sorular `UI-S-001…`.

## Çalıştırma
Gerekenler: Rust (`$HOME/.cargo/bin`), Node 18+.

```
tools/view.sh FC_0 MK_0 MKr_0        # koşular: ../experiments/out/m2/X.json → data/X.view.json
tools/view.sh FC_snap0               # durumlar: ../experiments/out/tmp/X.json → data/X.state.view.json
tools/end-state.sh FC 0              # koşu sonu durumu: motoru yeniden koşar (~8 dk), çıktıyı FC_0.json ile doğrular
cd app && npm install && npm run dev  # http://localhost:5173
```

Görünüm URL'de tutulur, bağlantıyla paylaşılabilir: `?a=FC_0.view.json&b=MK_0.view.json&good=CLF&m=1572-03&port=VEN&tab=prices`, `?a=FC_snap0.state.view.json&merchant=33&mg=WHT`, `?a=FC_snap0.state.view.json&mp=VEN&mk=CLF&stab=markets`.

## Yapı
| Yol | İçerik |
|---|---|
| `schema/view-v0.md` | View sözleşmesi: arayüzün bildiği tek veri biçimi |
| `tools/medi-view/` | Dönüştürücü (Rust): motor çıktısı → view JSON (`run.rs`, `state.rs`, `common.rs`). Mal tablosu, takvim, rotalar ve durum tipleri `medi-core`'dan (path bağımlılığı) |
| `tools/view.sh` | Birden çok koşuyu dönüştürür |
| `app/` | React + TypeScript + Vite. `src/view.ts` sözleşme tipleri ve türetilmiş veriler; `App` dosya seçimi; `RunExplorer` (0a: `MapView`, `MarketTable`, `PriceChart`, `PortPanel`, `Summary`); `StateExplorer` (0b: `StateMap`, `MerchantTable`, `MerchantPanel`, `StateMarketTable`, `MarketPanel`, `stateMarkets.ts`); `geo.ts` ortak harita geometrisi; `url.ts` URL durumu |
| `data/` | Üretilen view dosyaları (git dışı) |

## Ekranlar (Aşama 0a)
- **Üst çubuk:** koşu, karşılaştırılacak koşu, yerel dosya açma; ay kaydırıcı ve oynatma; mal seçimi; harita katmanı (taşıma / kayıp).
- **Harita:** liman rengi = seçili malın o ayki kapan fiyatı / referans (mavi ucuz, kırmızı pahalı, 8× üstü kesikli halka); kesikli boş daire = o mal için pazar yok. Çizgi kalınlığı = yıllık taşınan değer (miktar × referans fiyat), motorun en kısa rotası üzerinde. Kayıp katmanı: sefer başına kayıp oranı.
- **Liman paneli** (limana tıkla): malların bu ayki fiyatı, yıllık çıkış/giriş, limandaki bütün malların fiyat grafiği (B koşusu kesikli).
- **Pazarlar:** bütün liman × mal; bu ay, medyan, maks, maks ayı, >3× ay, fiyatsız ay, değişmeyen ay; B koşusunun maks ve >3× ayı.
- **Fiyatlar:** seçili malın bütün limanlardaki serisi (log eksen; grafiğe tıklamak ayı seçer).
- **Özet:** toplamlar, filo, ledger (giren / çıkan para), iki koşu yan yana.

## Ekranlar (Aşama 0b, durum gezgini)
- **Filtreler:** durum (alıyor / satıyor / yolda), yük, liman (orada olan ya da oraya giden), ölçüm botları. Harita ve tablo aynı filtreyi kullanır.
- **Harita:** liman dairesindeki sayı = limanda alan/satan tüccar; noktalar = yoldaki gemiler (renk = etkin yük, beyaz = boş). Gemiye ya da tablo satırına tıklamak tüccarı seçer, rotası kesikli çizilir.
- **Tüccar tablosu:** durum, konum, varışa gün, yük, yük maliyeti, nakit, öz sermaye, borç, gemi yaşı, sefer sayısı, net kâr / yük maliyeti, toplam net kâr, level-k düzeyi, risk aversion, ev limanı, yaş.
- **Tüccar paneli:** sefer ilerlemesi, yük ve ambar, finans, kişilik, son 20 seferin net kârı, **bildikleri** (seçili mal için her limanda bildiği fiyat, bilgi yaşı, bugünkü gerçek fiyat, sapma).
- **Pazarlar sekmesi:** bütün liman × mal; kapan fiyatı ve bugünkü işlem, perakende fiyatı (dükkân paylarıyla ağırlıklı), günlük talep, kentteki stokun kaç günlük talep olduğu, dükkân/depocu sayısı ve stokları, köylünün satabileceği, atölye stoku, alan / satan / gelen tüccar.
- **Pazar paneli** (limana ya da pazar satırına tıkla): limanın bütün malları; seçili mal için kapan, fiyat cetveli, köylü arzı (hasada kalan gün), atölye (girdi kaç gün yeter), her dükkân (pay, satış/alış, ortalama maliyet, stok, nakit, markup, karşılanmayan talep), her depocu (stok, kapasite, alış, satış tabanı, olağan fiyat, 12 ay getiri), ilgili tüccarlar (tıklanınca tüccar paneli).

## Bilinen sınırlar
- `px` kapan fiyatıdır; dükkân (perakende) fiyatı değildir. Kapan'da işlem yoksa fiyat donar ("değişmeyen ay" sütunu bunu gösterir). Örnek: MK'de ince kumaşın kapan fiyatı 10 yıl boyunca sabit.
- Deniz yolları düz çizgi; kıyı üstünden geçebilir (ara noktalar sonra, PLAN Aşama 0 revizyonu).
- Kayıp katmanında bir seferin kaybı rotasındaki bacaklara eşit bölünür (motor kaybın hangi bacakta olduğunu kaydetmiyor).
- Tek seed: `X_0`. Seed'ler arası özet henüz yok.
- Durum dosyaları: koşu başı snapshot'ları (`X_snapK`: seed K'nin başladığı dünya, seed 1000+K ile kurulmuş) ve `tools/end-state.sh` ile üretilen koşu sonu durumları (`X_S_end`). Ara günler yok.
- `end-state.sh` motoru deponun bir commit'inden (varsayılan HEAD) derler; yeniden koşunun çıktısı deposundaki `X_S.json` ile byte byte aynı değilse durumu atar. Ham döküm büyük (FC: 0,8 GB, çoğu çekilmiş tüccarlar) ve dönüştürmesi ~10 GB bellek ister.
- Gemi konumu yaklaşık (motor tutmuyor). Kalkış günü bazı seferlerde tahmini (panelde "tahmini" yazar).
