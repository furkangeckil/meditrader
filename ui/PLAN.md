# Arayüz yol haritası ve öneri
> Durum: taslak (Claude önerisi; kararlar kullanıcının)
> Son güncelleme: 2026-12-14
> İlgili: [README](README.md), `../docs/vision.md`, `../docs/design/rust-core.md`, `../docs/design/product-assessment.md`

## 0. Özet

**Kullanıcının çerçevesi (2026-12-14):** Motor sürerken arayüz de ilerlesin. Kafadaki oyunda bir **ofis** ve ofisten yönetilen bir **eylemler kümesi** var. Şimdilik **tıklanabilir tablolar + harita** yeter.

**Önerinin özü (Claude):**
- Arayüz motorun iç durumuna değil, motordan bağımsız bir **view sözleşmesine** (sürümlü JSON) bağlansın. Motor AT serisinde arz-talep yeniden kurulurken iç yapı değişecek; arayüz bundan etkilenmemeli.
- İlk aşama motorda hiçbir değişiklik gerektirmesin: motorun zaten ürettiği dosyalardan (tam durum dökümü, deney çıktısı, harita) okuyan, **salt okunur bir görüntüleyici**.
- Canlı simülasyon (adım adım ilerletme, durdurma, hız) ikinci aşama. Oyuncu ve emir API'si üçüncü. Ofis dördüncü.

## 1. Motorda bugün ne var, ne yok

| Konu | Durum | Not |
|---|---|---|
| Günlük adım | ✅ `World::step()` (kütüphanede) | CLI yalnız tüm koşuyu çalıştırıyor (`medi run`); dışarıya açık adım komutu yok |
| Durum okuma/yazma | ✅ `World::to_value()` / `World::from_json()`, snapshot | Tam iç durum: büyük ve iç yapıya bağlı; arayüz için doğrudan uygun değil |
| Tam durum dökümü | ✅ `MEDI_STATE=dosya medi run …` koşu sonunda yazar | Aşama 0'ın veri kaynağı |
| Deney çıktısı | ✅ `experiments/out/m2/*.json`: `px_log` (aylık fiyat/ref), `flows` (yıllık taşıma), `ledger`, `firm_log`, filo | Grafikler ve tablolar için hazır |
| Harita | ✅ `core/maps/east-med-v1.json`: 20 liman (lat/lon, nüfus, sınıflar, kademe), bölgeler, bacaklar (gün, deniz mili) | Harita katmanının temeli |
| Oyuncu | ⚠️ Tüccarda `is_player` alanı var, ama oyuncu yaratan, ona emir veren kod yok | Aşama 3 |
| Emir API'si | ❌ | Aşama 3 |
| Olay akışı (haber, varış, batma, iflas) | ⚠️ Bazı loglar var (`dep_log`, `elog`, `xlog`, haber paketleri), birleşik bir olay akışı yok | Aşama 1-2 |
| Belirlenimlilik | ✅ Aynı seed + aynı girdi = aynı sonuç | Oyuncu emirleri gün damgalı kaydedilirse kayıt/tekrar (replay) bedavaya gelir |

## 2. Mimari önerisi

```
 ┌───────────── mediui (bu klasör) ─────────────┐        ┌────────── medi (motor) ──────────┐
 │ Harita · Tablolar · Grafikler · (Ofis)       │  JSON  │ medi-core (World)                │
 │ veri katmanı: yalnız view sözleşmesi ────────┼────────┼─► view.rs: iç durum → view JSON  │
 └──────────────────────────────────────────────┘        │   session: step / pause / emir   │
                                                         └──────────────────────────────────┘
```

**Motor ile bağlantı, üç seçenek:**

| Seçenek | Artı | Eksi |
|---|---|---|
| **A. Yerel sunucu** (`medi serve`: HTTP/JSON ya da WebSocket; Rust, ör. `tiny_http` / `axum`) | Motor ayrı süreçte, hata ayıklaması kolay; aynı sunucu deney çıktılarını da sunar; arayüz herhangi bir web teknolojisi olabilir | Kurulumda iki süreç; masaüstü paketi sonra (Tauri sunucuyu gömebilir) |
| B. WASM (motor tarayıcıda) | Tek dosya, sunucusuz; paylaşması kolay | Derleme hattı daha karmaşık; büyük durum tarayıcıda; motor değiştikçe yeniden paketleme |
| C. Tauri (Rust çekirdek + web arayüz, masaüstü) | Nihai ürün biçimine yakın | Erken aşamada fazla altyapı |

**Öneri: A ile başla, C'ye evril.** Aşama 0'da sunucu bile gerekmez: arayüz dosya okur. A'nın view sözleşmesi aynen korunarak ileride Tauri'ye taşınabilir; B istenirse sonra eklenir.

**Arayüz teknolojisi (öneri):**
- TypeScript + Vite; bileşen için React ya da Svelte (kullanıcının tercihi; UI-S-001).
- Tablolar: TanStack Table (sıralama, filtre, sanal kaydırma).
- Grafikler: uPlot ya da ECharts (çok sayıda zaman serisi; hızlı).
- Harita: kendi SVG katmanı (lat/lon → basit equirectangular ya da Mercator projeksiyon) + Natural Earth kıyı çizgisi (GeoJSON, açık lisans). Tile sunucusuna gerek yok, çevrimdışı çalışır, dönem havasına uygun stil verilebilir. Alternatif: MapLibre (sonra).

## 3. View sözleşmesi (taslak, v0)

Arayüz yalnız bunları bilir. Alan adları İngilizce; sürüm alanı zorunlu.

| View | İçerik | Kaynak (Aşama 0'da) |
|---|---|---|
| `meta` | `schema_version`, tarih, gün, seed, harita adı, yapılandırma özeti | durum dökümü |
| `map` | limanlar (id, ad, lat, lon, kademe, nüfus, sınıf payları), bacaklar (a, b, gün, deniz mili, bölgeler), bölgeler (kış çarpanı, korsan riski) | `core/maps/*.json` |
| `markets` | liman × mal: kapan fiyatı, referans, fiyat/ref, köylü stoğu, dükkân sayısı ve stokları, depocu sayısı ve stokları, günlük talep | durum dökümü |
| `merchants` | id, konum, durum (alıyor / satıyor / yolda), mal, miktar, gemi, nakit, varış ve hedef, oyuncu mu | durum dökümü |
| `prices` | liman × mal aylık fiyat serisi | `px_log` |
| `flows` | yıl × çıkış × varış × mal × miktar | `flows` |
| `ledger` | para ve mal kaynak/çıkış kalemleri | `ledger` |
| `events` | gün damgalı olaylar: varış, satış, batma, korsan, iflas, giriş/çıkış, hasat | Aşama 1'de motorda birleşik olay akışı |
| `player` | oyuncunun varlıkları, açık işleri, bildiği fiyatlar (bilgi modeli: oyuncu her şeyi görmez) | Aşama 3 |

**Önemli tasarım ilkesi, bilgi modeli:** Oyunda oyuncu bütün fiyatları anında görmüyor (`../docs/design/information-model.md`; gemiler fiyat taşıyor, haber gecikmeli). Geliştirme için **"tanrı görünümü"** (her şey) ile **"oyuncu görünümü"** (yalnız oyuncunun bildiği) ayrı modlar olmalı. Sözleşmeye en baştan `scope: god | player` alanı koymak sonradan büyük bir yeniden yazımı önler.

## 4. Aşamalar

### Aşama 0 revizyonu (2026-12-14, Claude değerlendirmesi; kullanıcı "öneriye uygun ilerle" dedi)
- **Aşama 0 ikiye bölündü.** Bugünkü ihtiyaç M3 hata ayıklaması; fiyat patlaması tek bir anlık görüntüde değil, zaman serisinde görünür.
  - **0a: Koşu gezgini** (önce). Girdi: deney çıktısı (`px_log`, `flows`, `dep_log`, `fleet`, `firm_log`, `ledger`) + harita. Ekranlar: harita (yol kalınlığı = taşıma), fiyat/ref grafiği, pazar tablosu (ay seçilebilir), liman paneli, iki koşuyu yan yana karşılaştırma.
  - **0b: Anlık durum görüntüleyici** (sonra). Girdi: tam durum dökümü (`MEDI_STATE`). Tüccar tablosu, stoklar, dükkân/depocu.
- **Dönüştürücü zorunlu, opsiyonel değil.** Bir m2 çıktısı 7-15 MB, `experiments/out/m2` toplam ~2 GB; tam durum daha büyük. Tarayıcı ham dosyayı açmaz; dönüştürücü küçük, şemalı bir view JSON üretir (`tools/medi-view`, bkz. [schema/view-v0.md](schema/view-v0.md)).
- **Eksik alan durumu şemada tanımlı.** `px_log`, `flows`, `firm_log` yapılandırma bayrağına bağlı; eski koşularda (ör. `B6`) yok. View bunları `null` verir, `meta.available` listesi neyin olduğunu söyler.
- **Deniz yolları için ara noktalar gerekecek.** 31 bacak düz çizgiyle çizilince kıyıların üstünden geçiyor. Aşama 0a'da düz çizgi; ara noktalar (`waypoints`) harita verisine sonra eklenir (motor/veri işi, küçük).
- **Bilgi kapsamına üçüncü değer: `scope: merchant:<id>`.** Motorda tüccarların bilgi durumu zaten var (`current`, söylenti, paketler, `MarketInfo` = değer + gün). Aşama 1-2'de bir NPC'nin gözünden bakmak, `information-model.md`'deki belirsizlik bandını Aşama 3'ü beklemeden gerçek veriyle prototiplemeyi sağlar. Oyunun en özgün UI parçası sona kalmamalı.
- **Aşama 3'ün gerçek kapsamı.** Bugünkü `is_player` iki ölçüm botu (`add_bots`, greedy, `informed` true/false); oyuncu değil. Vizyondaki erken oyun (gemisiz tüccar, navlun payı, senet, colleganza) gemili ve tek mal taşıyan `M5` modeline uymuyor. Aşama 3 "emir API'si" değil, **yeni bir ajan türü + emir API'si**: büyük ve tasarım gerektiren iş.
- **Aşama 1 hız seçenekleri ölçüme bağlı.** Tam haritada gün başına süre `bench` ile ölçülüp 1×/5×/20× buna göre konacak.

**0a durumu (2026-12-14): ilk sürüm çalışıyor.** Dönüştürücü (`tools/medi-view`, FC_0: 15 MB → 528 KB), şema v0.1.0, uygulama (`app/`): harita (taşıma/kayıp katmanı), liman paneli, pazar tablosu, fiyat grafiği, özet, iki koşu karşılaştırması, URL'de görünüm. Ekranlar ve sınırlar: [README](README.md). İlk gözlemler (motor ekibine not, ölçüm değil):
- MK'de biber kapan fiyatı referansın ~10-1000 katında, 120 ayın çoğunda >3×; FC'de ince kumaş maks ~10-14×.
- MK'de ince kumaşın kapan fiyatı bütün koşu boyunca sabit (kapan'da işlem yok gibi); durum notundaki "ince kumaş max 10^8" başka bir ölçümden (dükkân fiyatı?) gelmiş olmalı. `px_log` yalnız kapan fiyatını tutuyor; perakende fiyatı view'da yok (0a için eklenmesi değerli olabilir: motor tarafında aylık `shop_px` kaydı).

**0b durumu (2026-12-14): tüccar görünümü çalışıyor.** Girdi: koşunun başlangıç snapshot'ı (`experiments/out/tmp/X_snapK.json`, ~90-150 MB → ~1 MB view); `MEDI_STATE` dökümü de okunur. Şema `kind: "state"` (0.2.0). Ekran: harita (limandaki tüccar sayısı, yoldaki gemiler rota üzerinde, renk = yük), tüccar tablosu (durum / yük / liman / bot filtresi, haritayla ortak), tüccar paneli (konum ve sefer ilerlemesi, yük ve ambar, finans, kişilik, son seferler, **bildikleri**: pazar başına bildiği fiyat, bilgi yaşı, bugünkü gerçek fiyat, sapma). "Bildikleri" bölümü `scope: merchant:<id>` fikrinin ilk prototipi.
- Sınır: elimizde yalnız koşu *başı* durumları var (snapshot). Koşu *sonu* ya da ara günler için motoru `MEDI_STATE=… medi run` ile yeniden koşmak gerekir; ara gün dökümü motorda yok (Aşama 1'in `serve`'ü bunu çözer).
- Sınır: gemi konumu motorda tutulmuyor; kalkış-varış arasında rota üzerinde doğrusal yaklaşık konum.
- **Pazar ayrıntısı (2026-12-14):** şema 0.3.0 `market_detail`; "Pazarlar" sekmesi ve pazar paneli (kapan, köylü arzı, atölye, dükkânlar, depocular, ilgili tüccarlar). FC_snap0'da (1568-08-01) göze çarpanlar, motor ekibine not (ölçüm değil, tek gün):
  - Venedik buğdayı: 30 dükkânın hepsi ortalama maliyetinin (~1,35-1,40) altında satıyor (~0,95). İki depocunun kapasitesi 0, "olağan fiyat" beklentisi 1,60, 12 ay getirisi −%58 / −%39.
  - Venedik ince kumaş: dükkânların ortalama maliyeti ~4,9-5,6, satış 4,01. Atölyenin yün girdisi 1 günlük. Kapan'daki en yüksek alış teklifi (5,05) son işlem fiyatının (3,96) üstünde.
  - Venedik yünü: depolarda 1,65 M birim (~300 günlük talep); şap: 340 K (780 gün).
- **Koşu sonu durumu (2026-12-14):** `tools/end-state.sh FC 0` → `FC_0_end` (1578-08-01). Motor HEAD'den (f6b9a7d) derlendi; yeniden koşunun çıktısı `FC_0.json` ile byte byte aynı (SHA-1 c11c910…), yani durum gerçekten FC seed 0'ın sonu. Koşu 8 dk 20 sn. Ham döküm 797 MB (636 MB'ı `gone`); dönüştürme tepe belleği 10 GB → dönüştürücü `gone`'u tip ayrıştırmasından önce atmalı (yapılacak).
  - Göze çarpan (tek gün, tanı değil): Ancona biberi kapan 16,6×; kent talebi 1,5/gün, 44 depocu (her biri kapasite 185, stok ~6, çoğunun nakdi 0) "olağan fiyat" 15× ile alıyor, 12 ay getirileri %45-77; o gün kapan'da 0,1 birim işlem; limana 20 gemi 570 birim (~380 günlük talep) getiriyor. Beklentinin kendi yüksek fiyatına demirlenmesine benziyor; motor ekibi için bakılacak yer.
- Sırada (0b): çekilmiş tüccarlar (`gone`), kent sınıflarının bütçesi; dönüştürücünün bellek kullanımı.

### Aşama 0 (ilk taslak; 0b için hâlâ geçerli)
- **Girdi:** harita JSON + bir durum dökümü (`MEDI_STATE`) + bir deney çıktısı (`experiments/out/m2/X_s.json`).
- **Ekranlar:**
  1. **Harita:** limanlar (büyüklük = nüfus, renk = kademe), bacaklar (kalınlık = taşınan değer, `flows`), tıklayınca liman paneli.
  2. **Liman paneli:** mal başına fiyat/ref, stoklar, dükkân/depocu; mini fiyat grafiği.
  3. **Pazar tablosu:** bütün liman × mal; sıralanabilir (ör. fiyat/ref'e göre en pahalı pazarlar).
  4. **Tüccar tablosu:** filtre (durum, mal, liman); tıklayınca tüccar ayrıntısı.
  5. **Fiyat grafikleri:** seçili mal(lar) ve limanlar için aylık seri.
- **Motor tarafında tek küçük iş (opsiyonel):** durum dökümünden view JSON üreten bir dönüştürücü (Python ya da Rust `medi view STATE.json OUT.json`). Böylece arayüz iç duruma hiç dokunmaz.
- **Bitti ölçütü:** bir deney koşusunu haritada ve tablolarda gezip bir fiyat patlamasını gözle bulabilmek. Bu, AT (arz-talep) testlerine de doğrudan yarar.

### Aşama 1: Canlı simülasyon (motorda `session`)
- Motor: `medi serve CFG [SNAPSHOT]`: komutlar `step(n)`, `run` / `pause`, `speed`, `save`, `load`, `view(name, scope)`.
- Motor: birleşik olay akışı (`events`), son N gün halkası.
- Arayüz: zaman çubuğu (EU4 tarzı: durdur, 1×, 5×, 20×), tarih, olay akışı paneli; harita üzerinde yoldaki gemiler (bacak üzerinde konum = geçen gün / toplam gün).
- **Bitti ölçütü:** dünyayı izleyip durdurup okuyabilmek (vizyondaki "dünya akar, oyuncu durdurur, okur, düşünür").

### Aşama 2: İnceleme derinliği
- Tıklanabilir her şey: tüccar geçmişi (seferler, kârlar), liman tarihi (kıtlık, hasat), mal zinciri (yün → kumaş).
- Olaydan nesneye bağlantı (ör. "korsan saldırısı" → gemi → tüccar).
- Codex bağlantıları: kavramlara (`../docs/codex/`) oyuncu metni ile ipucu.

### Aşama 3: Oyuncu ve emirler (motorda en büyük iş)
- Motor: oyuncu ajanı (`is_player` tüccar ya da yeni bir "hane/ofis" ajanı); NPC'lerle **aynı kurallar** (vizyon).
- Motor: emir API'si; her emir gün damgalı, doğrulanır (nakit, konum, kapasite) ve kaydedilir (replay).
- İlk emir kümesi (vizyondaki erken oyunla uyumlu, küçük):
  1. Limanda kapan'dan mal al / sat.
  2. Var olan bir sefere yük payı / navlun satın al.
  3. Borç senedi al / bozdur.
  4. Gemi kirala ya da gemi payı al; rota ver.
- Arayüz: emir formları, onay, sonuç bildirimi; oyuncu görünümü (bilgi modeli) varsayılan olur.
- **Bitti ölçütü:** tek bir oyuncunun Venedik'te başlayıp bir yıl ticaret yapabildiği kaba ama oynanabilir dilim (`product-assessment.md`'nin önerdiği "kaba oynanabilir dilim").

### Aşama 4: Ofis
- Ofis ekranı: masa, defterler (hesap defteri = ledger), mektuplar (haber ve fiyat paketleri), temsilciler (fattori), gemiler.
- Eylemler ofisten verilir; tablolar ve harita ofisin "defterleri ve haritası" olarak kalır. Aşama 0-3'te yapılan her şey ofisin içine taşınır, atılmaz.

## 5. Sıra, bağımlılıklar ve iş bölümü

| Aşama | Arayüz (mediui) | Motor (medi) | Motoru bekler mi? |
|---|---|---|---|
| 0 | Harita, tablolar, grafikler | (opsiyonel) `medi view` dönüştürücü | Hayır |
| 1 | Zaman çubuğu, olay paneli, gemiler | `medi serve`, olay akışı | Evet (küçük-orta iş) |
| 2 | Ayrıntı ekranları | Olay ↔ nesne kimlikleri | Kısmen |
| 3 | Emir formları, oyuncu görünümü | Oyuncu ajanı, emir API, bilgi kapsamı | Evet (büyük iş; AT arz-talep oturduktan sonra) |
| 4 | Ofis | Temsilci ajanları vb. | Evet |

**Motor tarafı sırası (öneri):** AT arz-talep serisi bitmeden motorda yalnız Aşama 0 dönüştürücüsü ve Aşama 1 `serve` yapılsın; ikisi de motorun ekonomisine dokunmuyor (parity'yi etkilemez). Oyuncu ve emir API'si arz-talep modeli oturduktan sonra yapılsın, çünkü emirler kapan'a ve pazara doğrudan bağlanıyor.

## 6. Açık sorular (UI-S)

- **UI-S-001:** Bileşen çatısı: React mı, Svelte mi? (Kullanıcı tercihi.)
- **UI-S-002:** Bağlantı biçimi: yerel sunucu (öneri) mi, WASM mı? Masaüstü (Tauri) ne zaman?
- **UI-S-003:** Harita stili: dönem haritası (portolan) havası mı, sade veri haritası mı? İlk aşamada sade, sonra stil önerilir.
- **UI-S-004:** Geliştirme sırasında "tanrı görünümü" varsayılan mı? (Öneri: geliştirmede evet, oyunda hayır.)
- **UI-S-005:** View sözleşmesi nerede yaşasın: motor deposunda mı (`medi/core/…/view.rs` + şema), arayüzde mi? (Öneri: şema motor deposunda, çünkü motor üretiyor; arayüz bir kopyasını sürümle izler.)
- **UI-S-006:** mediui ayrı bir git deposu mu, yoksa medi deposuna bir klasör mü? (Not: medi deposu public; arayüz de public olacak mı?)

## 7. Kararlar (UI-K)

Kullanıcı 2026-12-14'te "önerine uygun şekilde ilerleyelim" dedi; aşağıdakiler Claude önerisi olarak kabul edildi, kesin değil.

- **UI-K-001 (UI-S-001):** React + TypeScript + Vite. Gerekçe: TanStack Table ve ECharts ekosistemi React'te daha olgun.
- ~~**UI-K-002 (UI-S-006):** mediui ayrı depo (ayrı görünürlük kararı). Henüz `git init` yapılmadı.~~ Geçersiz, bkz. UI-K-007.
- **UI-K-003 (UI-S-005, geçici):** Aşama 0a'da şema ve dönüştürücü **mediui'de** (`schema/`, `tools/medi-view`); dönüştürücü motor kütüphanesine path bağımlılığıyla bağlanır (mal tablosu, takvim motordan gelir, kopyalanmaz). Gerekçe: dönüştürücü yalnız motorun çıktı dosyalarını okuyor ve motor deposunda başka bir oturumun commit'lenmemiş işleri var. `medi serve` (Aşama 1) yazılınca şema ve view kodu motor deposuna taşınır (önceki öneri geçerli); TS tipleri şemadan üretilir.
- **UI-K-004 (UI-S-002):** Aşama 0a dosya tabanlı; Aşama 1'de yerel sunucu (seçenek A), sonra Tauri.
- **UI-K-005 (UI-S-003):** Aşama 0a'da sade veri haritası (Natural Earth kara poligonu, `world-atlas` paketi).
- **UI-K-006 (UI-S-004):** Geliştirmede tanrı görünümü varsayılan.
- **UI-K-007 (UI-S-006, kullanıcı kararı 2026-12-14):** Arayüz medi deposunda `ui/` klasöründe (public depo). Motora yollar deponun kökünden (`..`); `~/mediui` bu klasöre symlink.
