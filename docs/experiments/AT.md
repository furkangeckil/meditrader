# AT: Arz-talep modeli test serisi
> Not: seri önce "M3" diye açılmıştı; `trade-structure.md`'deki M3 (küçük limanlar) ile çakışmasın diye AT oldu (2026-12-14).
> Durum: taslak (seri sürüyor)
> Son güncelleme: 2026-12-14
> İlgili: [M2](M2.md), [arz-talep araştırması](../research/arz-talep/reports/Arz%20ve%20talep%20modeli%20araştırması.md), [durum 2026-12-14](../process/durum-2026-12-14.md), K-041, S-025, S-027, A20

## Amaç ve çerçeve (kullanıcıyla mutabakat, 2026-12-14)

Arz-talep araştırmasının önerdiği bileşenlerin hiçbiri doğrudan karar değil. Her biri bir bayrağın arkasında kodlanacak, aynı tabanda test edilecek, kararı sonuçlara bakarak kullanıcıyla birlikte vereceğiz.

**Yöntem:**
- Taban: **FC** (MK + `firm_capital`, K-041).
- Her bileşen önce tek başına tabana eklenir (ablation). İşe yarayanlar sonra birleştirilir. Tam faktöriyel yok.
- Her koşu 6 seed × 10 yıl (`core/tools/run_m.sh`).
- Bayraklar kapalıyken parity bozulmaz.
- Her deneme [experiment-log](../process/experiment-log.md)'a yazılır.
- Ölçüm: `core/tools/an_at.py`.

## Ölçütler (koşulardan önce yazıldı)

| Kod | Ölçüt | Hedef / tarihsel çapa |
|---|---|---|
| K1 | Fiyat kuyruğu: pazar-ayların > 3 × referans payı, p99, en yüksek | > 3 × payı birkaç yüzde; en yüksek ~10 × altı; 10^x patlaması yok |
| K2 | Fiyat düzeyi: mal başına medyan fiyat / referans | İthalatçı limanda ~1-1,5 |
| K3 | Tahıl kıtlık tepeleri: buğday/arpa p99 ve en yüksek | Normalin ~1,6-2,75 katı (Ragusa 1540, 1587; araştırma raporu) |
| K4 | Para: dış para girişi (`shop_entry`, `firm_entry`) ve çıkışı, yıllık; tüketici harcamasına oranı | Küçük ve dengeli |
| K5 | Tüccar toplam getirisi; filo | ~%8 (senet ~%4 + risk primi ~%4) |
| K6 | Ticaret karışımı: taşınan değerin mallara dağılımı (referans fiyatla), Herfindahl | Tek bir mala yığılmama (oynanış ölçütü) |
| K7 | Mal başına yıllık tüketim | Konfigürasyonlar arası kıyas |

Eksik ölçüt (sonra eklenecek): gerçekleşen bütçe payları ve ölçülen tahıl esnekliği (−0,4…−0,6 bandı).

## Taban değerleri (FC; MKr kıyas için)

| | MKr | FC |
|---|---|---|
| > 3 × payı (bütün pazarlar) | %38,4 | %16,8 |
| Buğday medyan / p99 / en yüksek | 1,79 / 34 / 314 | 1,35 / 5,3 / 16,6 |
| İnce kumaş p99 / en yüksek | 1,7·10^7 / 1,0·10^8 | 144 / 312 |
| Getiri | %7,2 | %6,4 |
| Dış para girişi / yıl (tüketici harcaması) | 369.107M (399M) | 193M (365M) |
| Ticaret karışımı: buğday, biber, ince kumaş | %30, %31, %0 | %35, %9, %23 |
| HHI | 0,243 | 0,211 |

**Okuma:** FC'de de dış para girişi tüketici harcamasının yarısından fazla. Para pompası FC'de de ciddi; bu yüzden T1 ilk sırada.

## Test sırası

| Test | Bileşen | Köken | Bayrak | Durum |
|---|---|---|---|---|
| T1 | Dükkân giriş sermayesi referans fiyatla değerlenir (para pompasını kesme) | Claude (M2 dükkân incelemesi, test 4) | `shop_entry_ref` | koşuyor |
| T2 | Hinterland payı: tüketimin bir kısmını tüccarın giremeyeceği yerel kanal karşılar; yerel hasat kötüyse açık pazara taşar | **Kullanıcı fikri**, tasarım Claude | `hinterland` | koşuyor (T2a tahıl, T2b + şarap ve yağ) |
| T3 | Lüks mallarda vazgeçme fiyatı, harcanmayan para tasarruf | Claude (S-025 ara çözümü, araştırma raporu) | `wtp` (mevcut) | sırada |
| T4 | Dükkân alım teklifi: üst basamak 1,5 → 1,0; `price_discovery` kapalı | Claude (M2 dükkân testleri 2-3) | `bid_cap`, `price_discovery` | sırada |
| T5 | Kumaş yarı dayanıklı stok (hane stoku eskir, alım ertelenebilir) | Literatürden uyarlama (stock adjustment), Claude | yeni | tasarım |
| T6 | Dış dünya: harita dışından ithalat fiyat tavanı (ör. Baltık tahılı) | Araştırma raporu, Claude | yeni | tasarım |
| T7 | Kapalı para devresi: hane geliri ekonomideki ödemelerden (ücret, çiftçi, kâr payı) beslenir | Araştırma raporu, Claude | yeni | tasarım (büyük iş) |
| T8 | FC depocu devri: batık depo maliyeti, yumuşak tasfiye | Claude (FC okuması) | yeni | sırada |

Sıranın gerekçesi: önce dış para kaynağı kesilir (T1), çünkü kirli bir tabanda yapılan her test yanıltır. Sonra yapısal talep bileşenleri (T2-T3), sonra fiyatlama kuralları (T4), sonra büyük yapı değişiklikleri (T5-T7) gelir.

## T1 tasarımı: dükkân giriş sermayesi

Eski kural: giren dükkânın kasası = 2 × kapsama günü × günlük talep × **o anki** maliyet fiyatı (`cost_ref` ya da kapan kotası). Fiyat 100 katına çıkınca giren sermaye de 100 kat oluyor; bu para dışarıdan geliyor ve fiyatı besliyor. Yeni kural (`shop_entry_ref`): aynı formül, fiyat yerine malın **referans fiyatı**. Bu da geçici bir vekil ⚠️. Doğrusu, sermayenin kentteki tasarruftan gelmesi (T7).

## T2 tasarımı: hinterland payı (kullanıcı fikri)

**Fikir (kullanıcı, 2026-12-14):** Halk buğdayın bir kısmını yerel ağlardan alıyordu: civar köylerin pazarları, kendi tarlası, bölgesel tüccarlar. Uzak mesafe tüccarı bu kısma giremez, kalanını ayarlar. Böylece hem ticaret birkaç mala yığılmaz, hem pazar kısmı daha esnek olur ("halk ölmez"), hem de modelin hane bütçesindeki tahıl payı yapısı korunur.

**Tarihsel dayanak:** Braudel'e göre deniz yoluyla taşınan tahıl toplam tüketimin küçük bir kısmıydı (rakam doğrulanacak; hinterland araştırması sürüyor).

**Mekanizma (Claude; geçici vekil ⚠️):**
- Mal başına pay h (`hinterland`: [[mal, h], …]). İlk değerler: buğday ve arpa 0,5 (kullanıcının "kabaca yarısı"); T2b'de ayrıca şarap 0,5, yağ 0,3.
- Modellenen ekonomi (1 − h) ile ölçeklenir: tüccarın gördüğü pazar talebi (`demand_l`), çiftçi kapasitesi, ihracat planı, başlangıç filosu. Kentli tüketimin referans değeri (`local_cons`) olduğu gibi kalır.
- Hane talebi LES ile eskisi gibi hesaplanır (toplam tüketim). Her gün yerel kanal h × referans tüketim × **limanın o yılki hasat oranı** kadarını pazar dışından verir; pazardan yalnız kalan alınır.
- Kötü hasatta yerel teslimat düşer, açık pazara taşar: kıtlık yılında buğday büyük fırsat olur. İyi hasatta pazar talebi düşer (en çok 2 × hasat oranına kadar).
- Limanın o malda kendi üretimi yoksa hasat oranı 1 alınır (harita dışı hinterland).
- Para ve mal yerel kanalda deftere girmez: hane geliri zaten dışsal, yerel tahıl da modellenen ekonominin dışında.
- Beklenen etki: pazar kısmının esnekliği yaklaşık toplam/pazar oranında artar (h = 0,5'te ~2 kat), çünkü toplam talepteki düşüş pazar kısmına yığılır.

**Bilinen eksikler:**
- Yerel fiyat yok: pazar fiyatı çok yükselince köylünün malını kente getirmesi (sızıntı) modellenmedi.
- Hasat oranı bölgesel değil, limanın kendi pazarından alınıyor.
- Pay yerleşime göre değişmiyor. Araştırma sonuçlarına göre yerleşim başına pay düşünülecek (Venedik düşük, iç bölge yüksek).
- Çift sayım yok: `consts::self_share` (buğday 0,4) çiftçinin **kendi** tüketimi; kırsal kapasiteden düşülüyor. Hinterland ise **kentli** tüketimin yerel kanaldan gelen kısmı. Farklı nüfuslar.

**Araştırmanın önerdiği iyileştirmeler** ([Mal ve yerleşim yelpazesi](../research/arz-talep/reports/Mal%20ve%20yerleşim%20yelpazesi.md); hepsi aday):
- Tarihsel dayanak güçlü: Braudel'e göre deniz yoluyla taşınan tahıl toplam tüketimin ~%1-8'i (rakamın okunuşu tartışmalı, doğrulanmadı). Kent düzeyinde yerel pay: Modena ~%58-67, Cenova ~%40, Venedik ~%31-37 (türetilmiş, Terraferma'nın dahil olup olmadığı belirsiz), Ragusa ~%0-33.
- Yerleşim tipine göre h: kayalık kent devleti / ada 0,05-0,2; büyük ticaret limanı 0,3-0,4; bölgesel artık başkenti / ihraç limanı 0,7-0,9; İstanbul ~0, ama ayrı bir devlet iaşe kanalıyla.
- Hasat şoku liman başına değil, bölgesel ve komşular arasında korelasyonlu olmalı. Kötü yılda yerel teslimat orantıdan fazla düşer (Modena 1590: yerel pay yarıya indi).
- Fiyata bağlı sızıntı tarihsel olarak zayıf: köylü tahılı kente zorla (ihraç yasağı, zorunlu teslim) geliyordu, fiyat yüzünden değil. Yerel fiyatın olmaması bu yüzden büyük bir eksik değil.

## Sonuçlar

### Tur 1: T1, T2a, T2b, T3, T4b (6 seed × 10 yıl; `an_at.py`)

| Ölçüt | FC | T1 | T2a | T2b | T3 | T4b |
|---|---|---|---|---|---|---|
| Hepsi > 3 × payı | %16,8 | %16,7 | %16,7 | %13,7 | %20,5 | **%8,7** |
| Hepsi p99 | 20,9 | 28,5 | 20,1 | 15,2 | 243 | **7,2** |
| Buğday medyan / p99 / en yüksek | 1,35 / 5,3 / 16,6 | 1,31 / 4,8 / 17,3 | **1,07 / 3,4 / 6,9** | 1,13 / 4,6 / 9,0 | 1,56 / 56 / 927 | 1,38 / 5,2 / 32 |
| İnce kumaş medyan / p99 / en yüksek | 3,8 / 144 / 312 | 3,7 / 103 / 1.323 | 3,2 / 53 / 110 | 2,4 / 142 / 5.815 | 4,7 / 2.960 / 3.437 | **1,5 / 53 / 89** |
| Biber medyan / p99 | 1,6 / 14 | 1,7 / 22 | 1,9 / 31 | 2,3 / 43 | 1,7 / 34 | **1,0 / 9,7** |
| Getiri | %6,4 | %5,5 | %7,9 | %8,7 | %5,8 | %8,0 |
| Filo (son) | 671 | 466 | 409 | 408 | 181 | 588 |
| Dış para girişi / yıl | 193M | 198M | 166M | 126M | 355M | 181M |
| Ticarette buğday payı; HHI | %35; 0,211 | %34; 0,196 | **%18; 0,169** | %23; 0,161 | %38; 0,214 | %42; 0,232 |

**Okuma (Claude):**
1. **T2a (hinterland, tahıl) tahılı tarihsel banda çekti.** Buğday p99 3,4 ve en yüksek 6,9 oldu; tarihsel kıtlık tepesi normalin ~2,75 katı, normal düzey referansın biraz üstü. Ticaret de çeşitlendi: buğday taşınan değerin %35'inden %18'ine indi, HHI 0,211'den 0,169'a. İki amaç da tuttu (kullanıcının fikri). Yan etki: biber kuyruğu büyüdü. Tahıldan çıkan tüccar sermayesi lükse kayıyor olabilir (hipotez).
2. **T4b (`price_discovery` kapalı) lüks mallardaki patlamanın ana motorunu gösteriyor.** Stok tükenince dükkânın istediği fiyatı yükseltmesi (ratchet) kapatılınca ince kumaş ve biber kuyrukları yarı yarıya ve daha fazla kısaldı. M2'deki "dükkân teklif döngüsü" hipotezini destekliyor. Tahılı etkilemedi; tahılın sorunu talep yapısı (T2a).
3. **T1 etkisiz,** çünkü FC'de dış paranın asıl kaynağı dükkân değil, depocu girişleri: `firm_entry` ~170M/yıl, `shop_entry` ~15M. Depocu devri (T8) para pompası olarak da öncelikli.
4. **T3 (`wtp`) kötüleştirdi.** Talep düşünce dükkânlar batıyor; yerine fiyatla orantılı sermayeyle yeni dükkân açılıyor (`shop_entry` 15M'den 257M'ye). Vazgeçme fiyatı kendi başına değil, pompa kesikken test edilmeli (T3r).
5. **T2b:** Şarap ve yağı da hinterlanda vermek şarabı sakinleştirdi, ama bir seed'de ince kumaş patladı ve ince kumaş tüketimi açıklanamayan biçimde düştü. Araştırmaya göre şarap ve yağ payları zaten iki kutuplu (üretici bölgede yüksek, ithalatçıda düşük). Düz pay yerine yerleşim başına pay gerekiyor.

### Tur 2: T4a, T3r, T8 serisi, bileşimler C1-C3

| Ölçüt | FC | T4a | C1 (T2a + T4b) | **C2 (C1 + T4a)** | C3 (C1 + `wtp` + T1) |
|---|---|---|---|---|---|
| Hepsi medyan / p99 / > 3 × | 1,32 / 20,9 / %16,8 | 1,15 / 36 / %9,7 | 1,12 / 9,8 / %9,9 | **1,01 / 6,8 / %5,0** | 1,09 / 42 / %9,8 |
| Buğday medyan / p99 / en yüksek | 1,35 / 5,3 / 16,6 | 1,16 / 3,3 / 9,2 | 1,08 / 3,5 / 9,6 | **1,03 / 2,8 / 6,1** | 1,10 / 3,8 / 12,8 |
| İnce kumaş medyan / p99 / en yüksek | 3,8 / 144 / 312 | 2,3 / 2,3·10^5 / 3,3·10^6 | 2,1 / 24 / 111 | **1,35 / 15 / 54** | 2,2 / 1.018 / 13.675 |
| Biber medyan / p99 / en yüksek | 1,6 / 14 / 26 | 1,9 / 66 / 564 | 1,4 / 19 / 70 | 1,25 / 14 / 337 | 1,3 / 11 / 183 |
| Getiri (seed aralığı) | %6,4 (4,5-10,3) | %7,2 | %6,8 (0,5-11,9) | **%7,2 (5,7-9,6)** | %7,7 (−0,5-15,6) |
| HHI; buğday payı | 0,211; %35 | 0,199; %34 | 0,162; %18 | 0,161; %20 | 0,170; %21 |
| Dış para girişi / yıl | 193M | 188M | 154M | 156M | 171M |

T8 serisi (depocu devri; hepsi FC tabanında):

| | FC | T8 (batık 0,5) | T8b (batık 1,0) | T8c (çıkış bandı 0,04) | T8d (bant + batık 0,5) |
|---|---|---|---|---|---|
| Depocu giriş / çıkış / batan, yılda | 523 / 516 / 1 | 385 / 373 / 6 | 308 / 311 / 1 | 628 / 599 / 28 | 522 / 488 / 11 |
| Hepsi > 3 × | %16,8 | %19,1 | %19,1 | %27,2 | %28,1 |
| İnce kumaş medyan | 3,8 | 9,9 | 10,2 | 7,1 | 6,4 |

**Okuma (Claude):**
1. **C2 bugüne kadarki en iyi kurulum.** Fiyatlar referans etrafında (medyan 1,01). Buğday kıtlık tepesi (p99 2,8) tarihsel çapaya (~2,75) oturuyor. Lüks mallarda kuyruk 10^8'den onlar mertebesine indi. Getiri hedefte ve seedler arasında tutarlı, ticaret çeşitli. Üç bileşenin üçü de işe yarıyor: talep yapısı (hinterland), stok tükenince fiyat beklentisini yükseltme kuralının kapatılması ve teklif tavanı. Teklif tavanı tek başına güvensiz (T4a'da 3·10^6), ratchet kapalıyken güvenli.
2. **`wtp` ara çözümü (S-025) her tabanda istikrarı bozdu** (T3, T3r, C3). Önerim: elenmesi. Vazgeçme fiyatı ihtiyacı başka bir biçimde karşılanmalı: tasarruf / dış seçenek (araştırma raporu) ya da kumaş stoku (T5).
3. **Depocu devri eşik ayarıyla çözülmüyor.** Batık maliyet girişi biraz azaltıyor; çıkış bandı devri hiç azaltmıyor, depocular gerçekten zarar edip batıyor. Kök büyük olasılıkla giriş sinyali ya da depoculuğun kendi kâr modeli (hipotez). Ayrıca devir dış paranın ana kaynağı: C2'de bile yılda ~156M, tüketici harcamasının (185M) yarısından fazlası. Eşik ayarı yerine teşhis gerekiyor: giren depocuların kâr-zarar dökümü (alış fiyatı, satış fiyatı, bozulma, ücretler). Ya da yapısal çözüm: girişin sınırlı bir yerel tasarruf havuzundan finanse edilmesi (T7'nin parçası).

### Tur 3: taban C2 (K-042), yerleşime göre hinterland, depocu teşhisi

| | B0 (= C2) | T2c (yerleşime göre h) | T8e (toplam sicil) | C4 (T2c + T8e) |
|---|---|---|---|---|
| Hepsi medyan / p99 / > 3 × | 1,01 / 6,8 / %5,0 | 1,02 / 8,4 / %6,3 | 0,97 / 6,4 / %4,3 | 0,96 / 5,7 / %3,5 |
| İnce kumaş p99 / en yüksek | 15 / 54 | 73 / 323 | 21 / 33.539 | 52 / 2.720 |
| Biber p99 / en yüksek | 14 / 337 | 21 / 2.113 | 8,8 / 1.173 | 7,5 / 95 |
| Getiri | %7,2 | %10,3 | **%3,2** | **%1,3** |
| Depocu giriş / yıl | 403 | — | 141 | 116 |
| Dış para girişi / yıl | 156M | 164M | 84M | 76M |

**Depocu teşhisi (B0, `an_storer.py`):**
- Çıkan depocuların %91'i zararda; ömür boyu getiri medyanı −%59.
- Her malda satış fiyatı alış fiyatının altında (oran 0,78-0,98). Depocu pahalıya alıp ucuza satıyor.
- Girişler kapan fiyatı olağanın 1,18 katıyken oluyor. Bir kerelik kazanç negatif (−%15), ama ikna payı 1,00.
- **Neden (tek seed B0d):** Giriş sicili, yani 12 aylık kaydı olan canlı depocuların medyanı, %36; üst onda bir %164. İki çarpıklık var:
  - Hayatta kalan yanlılığı: zarardaki erken çıkanlar sicilde görünmüyor. Tüccarda K-025 ile düzeltilen hatanın aynısı.
  - Stokun donmuş kapan fiyatıyla değerlenmesi.

**T8e (sicil düzeltmesi, Claude):** Devir üçte birine indi, dış para yarıya. Ama iki önemli bulgu çıktı:
1. **Depocular düzeltilmiş sicille de zararda.** Sorun yalnız giriş sinyali değil, depocunun alım-satım kuralı. `fair`, kötü hasat haberinde normalin 3 katına kadar çıkıyor; depocu bu yüksek "adil fiyat"ın biraz altından alıyor. Sonraki hasatta `fair` düşünce, stoğu alış fiyatının altında satıyor. Tarihsel depoculuk bunun tersi: hasattan sonra ucuz al, hasattan önce pahalı sat. (Hipotez, doğrulanmadı.)
2. **Tüccar getirisi depocu sübvansiyonuna dayanıyordu.** Dışarıdan para getirip zararına alıp satan depocular azalınca tüccar getirisi %7,2'den %3,2'ye düştü. C2'deki "hedefte getiri" kısmen bu dış paranın ürünü.

**Sonuç:** C2 tabanının fiyat davranışı iyi, ama para dengesi sağlıklı değil. Sıradaki iş depocunun iş modeli: alım-satım kuralı, ve girişin dış para yerine sınırlı bir yerel sermayeden finanse edilmesi (T7'nin parçası).

### Tur 4: depocu kuralı yamaları (T9, T9b, T10, T10b)

| | B0 | T9 (T8e + ucuz al) | **T9b (B0 + ucuz al)** | T10 (T9b + maliyet tabanı) | T10b (T9 + maliyet tabanı) |
|---|---|---|---|---|---|
| Hepsi p99 / > 3 × | 6,8 / %5,0 | 4,4 / %2,6 | **3,7 / %2,1** | 10,1 / %6,0 | 4,7 / %2,9 |
| Buğday p99 | 2,8 | 2,9 | 2,5 | 2,9 | 2,8 |
| İnce kumaş p99 / en yüksek | 15 / 54 | 15 / 69 | 8,6 / 22 | 3.282 / 46.959 | 33 / 68 |
| Getiri | %7,2 | %2,6 | %6,8 | %6,8 | %7,1 |
| Depocu giriş / yıl; zarardaki çıkan payı | 403; %91 | 224; %79 | 398; %85 | 488; %75 | 274; %71 |
| Dış para girişi / yıl | 156M | 108M | 151M | 202M | 128M |

**Okuma (Claude):**
- `storer_buy_low` (T9b) fiyatlar için şimdiye kadarki en iyi sonuç: bütün pazarlarda p99 3,7, buğday p99 2,5, ince kumaş p99 8,6.
- Ama depoculuk hiçbir yamayla kârlı olmadı. Tek seed teşhisi: kayıp alım-satım farkından geliyor (~70'e alıp ~65'e satış, sermaye ~4 kez dönüyor). Kalan kaynak büyük olasılıkla çekilen depocunun stoğu yarı fiyata tasfiye etmesi; depocu sicille (olağan fiyatla değerlenince) sık sık çekiliyor (hipotez).
- **Sonuç:** Depocu, D serisinden kalma "adil fiyat ± marj" kuralıyla çalışıyor. Bu kural mevsimlik arbitrajı (hasattan sonra ucuz al, mevsim sonunda pahalı sat) doğrudan kurmuyor. Yamalar yerine literatürdeki competitive storage kuralıyla (Williams-Wright, Deaton-Laroque: beklenen gelecek fiyat − taşıma maliyeti > bugünkü fiyat ise stokla; araştırma raporunda var) yeniden tasarım gerekiyor. Bu bir tasarım kararı; kullanıcıyla.

### Tur 5: A (depocu yeniden tasarımı) ve B'nin ilk denemeleri

Kullanıcı kararı (2026-12-14): sırayla A (depocu competitive storage), B (T5, T6), C (kapalı para devresi).

| | B0 | T9b | A1b (competitive storage) | A1 (A1b + toplam sicil) | A2 (A1b + depocu yalnız hasat mallarında) | T5 (kumaş stoku) | T6 (dış dünya) |
|---|---|---|---|---|---|---|---|
| Hepsi medyan / p99 / en yüksek | 1,01 / 6,8 / 337 | 0,94 / 3,7 / 2.176 | 0,87 / 2,6 / 8,7 | 0,88 / 3,0 / 8,9 | 0,88 / 3,3 / 7,4 | 1,07 / 56 / 1.281 | 1,03 / 5.056 / 1,5·10^7 |
| Biber medyan; tüketim (bin/yıl) | 1,25; 15 | 0,92; 14 | 0,67; 9 | 0,57; 8 | 0,43; 2 | 1,19; 13 | 1,00; 14 |
| Getiri | %7,2 | %6,8 | %4,0 | −%1,1 | −%4,2 | %5,7 | %2,5 |
| Filo | 394 | 406 | 294 | 174 | 200 | 328 | 246 |
| Depocu: zarardaki çıkan payı; ömür boyu medyan | %91; −%59 | %85; −%43 | %78; −%41 | %70; −%20 | %80; −%45 | — | — |
| Dış para girişi / yıl | 156M | 151M | 93M | 57M | 76M | 167M | 9.059M (pompa) |

**Okuma (Claude):**
1. **Competitive storage kuralı fiyat kuyruklarını tamamen kesti.** Hiçbir pazarda 10 katın üstü kalmadı, en yüksek 9. Ama iki yan etki var:
   - Sürekli mallarda (biber, kumaş) aşağı sarmal: depocu "olağan fiyatın" altından alıyor, olağan fiyat kendi alımlarının kapan fiyatından hesaplanıyor, fiyat her döngüde düşüyor.
   - Depocular yine zararda.
2. **A2 asıl yapısal bulguyu verdi: lüks mallarda tüccar yükünün alıcısı depocu.** Varıştaki satış anlaşmaları (K-040 S1) yoluyla alıyor. Dükkânlar az az alıyor (kapsama günü kadar), toplu yükü kaldıramıyor. Depocu kaldırılınca biber ve ince kumaş ticareti durdu, tüketim çöktü.
3. **Birleşik tablo:** Tüccar ekonomisi, dışarıdan para getirip zararına alan depoculara dayanıyor:
   - Depocuyu akıllı yapmak (sicil, ucuz al, competitive storage) tüccar getirisini düşürüyor.
   - Depocuyu kaldırmak lüks ticaretini bitiriyor.

   Toptan talep (bulk liquidity) eksik. Tarihte toptan tüccar yükünü başka tüccara, perakendeciye, atölyeye veresiye satardı; bu ağ modelde yalnız depocudan ibaret ve depocu da sübvansiyonla yaşıyor. Hipotez, doğrulanmadı.
4. **T5 ve T6 bu tabanda yorumlanamaz.** İkisinde de ince kumaş pazarı dükkân giriş pompasına düştü (T6'da bir seed'de `shop_entry` yılda 1,26·10^6 M). B0'da `shop_entry_ref` kapalı. Bundan sonraki tabana eklenmeli; T5 ve T6 o tabanda yeniden koşulmalı.
5. **C (kapalı para devresi) artık en öncelikli iş.** Depocu ve dükkân sermayesi sınırlı bir yerel tasarruftan gelmeden sübvansiyon da, pompa da kapanmaz. Bunun üstüne toptan talebin tasarımı (kim, hangi parayla toplu yük alır) gelmeli.

### C tasarım taslağı: kapalı para devresi (Claude; kullanıcı onayı bekliyor)

**Bugün:**
- Hane geliri dışsal bir musluk (`urban_consumers` para kaynağı).
- Ödenen ücret, çiftçi geliri, kâr payı, geçim gideri, vergi gibi kalemler ekonomiden çıkıp yok oluyor (sink).
- Firma, dükkân ve tüccar sermayesi dışarıdan geliyor (`firm_entry`, `shop_entry`, `from_investors`).

**Öneri: her limanda bir hane kesesi ve bir yerel sermaye havuzu.**
1. **Gelir:** Bugün sink olan her ödeme, ödendiği limanın hane kesesine akar: ücret, çiftçi geliri, kâr payları, geçim, kira, vergi ve harçlar (devlet harcaması olarak yerelde).
2. **Harcama:** Hane kesesinden düzgünleştirilmiş bir oranla harcanır (ör. kesenin 1/90'ı günde). LES aynı kalır; y = bu harcama.
3. **Tasarruf:** Gelirin bir payı (sınıfa göre; zenginde yüksek) yerel sermaye havuzuna gider. Bu havuz, senet getirisinin karşılığıdır.
4. **Sermaye:** Dükkân, depocu ve tüccar girişleri yerel havuzdan finanse edilir. Çıkan firmanın parası havuza döner. Havuz boşsa giriş olmaz; pompa ve sübvansiyon kendiliğinden kapanır.
5. **Toplam para sabit kalır.** Değişebileceği tek yer dış dünya (T6): ithalat parayı dışarı, ihracat içeri taşır. Tarihte gümüş akışı (Levant'a para çıkışı) buna karşılık gelir.
6. **Kalibrasyon:** Başlangıç para stoku, durağan hâlde gelir bugünkü `income_ref` düzeyine yakın olacak biçimde seçilir.

**Riskler:**
- Para belli limanlarda birikebilir (ticaret dengesizliği). Tarihte de vardı; ölçülmeli.
- Durağanlık için bir bağlanma kuralı gerekebilir.
- Büyük iş: bütün sink'lerin yerelleştirilmesi.

### Tur 6: C, kapalı para devresi v1 (kullanıcı onayı 2026-12-14; mekanizma Claude ⚠️)

| | B0 | MC0 (B0 + `shop_entry_ref`) | MC1 (MC0 + devre) | MC2 (MC1 + toplam sicil) |
|---|---|---|---|---|
| Hepsi medyan / p99 / >3× | 1,01 / 6,8 / %5,0 | 0,98 / 10,8 / %5,0 | 1,53 / 10,8 / %12,4 | 1,04 / 7,2 / %4,9 |
| Buğday medyan / p99 | 1,03 / 2,8 | 1,02 / 2,8 | 1,77 / 4,7 | 1,21 / 3,6 |
| İnce kumaş p99 / en yüksek | 15 / 54 | 766 / 6.498 | 59 / 357 | 31 / 110 |
| Getiri; filo | %7,2; 394 | %7,0; 440 | %13,1; 379 | %5,6 (−4,0…9,5); 229 |
| Dışarıdan giren para / yıl | 156M | 163M | 0,3M | 0,1M |
| Hane keseleri baş → son | — | — | 207M → 252M | 147M → 134M |
| Sermaye havuzları baş → son | — | — | 138M → 41M | 298M → 300M |
| Tüketici harcaması / yıl | 185M | 184M | 284M | 200M |

(`an_at.py`'nin "outside money" satırı devre açıkken `firm_entry` ve `shop_entry`'yi de sayıyor; bunlar artık havuzdan geliyor. Gerçek dış para `an_circuit.py` satırıdır.)

**Okuma (Claude):**
1. **Devre kapandı.** Dışarıdan para girişi yılda ~160M'den ~0'a indi. Pompa artık sınırsız değil, havuzla sınırlı. MC0, `shop_entry_ref`'in pompayı tek başına kesmediğini gösterdi.
2. **MC1'de depocu zararı görünür hale geldi.** Zararına alan depocular sermaye havuzunu eritti; bu para ücret, çiftçi geliri ve harç yoluyla hanelere geçti. Keseler büyüdü, talep ve fiyatlar yükseldi (temel mallarda ~1,75×). Tüccar getirisi bu enflasyonla %13'e çıktı. Eski modelde aynı aktarım dış parayla örtülüyordu.
3. **MC2 (depocu toplam sicille girer, tur 4'teki T8e) neredeyse durağan.** Keseler ve havuzlar yatay, fiyat medyanları ~1, kuyruklar küçük, dış para yok. Bedeli: getiri %5,6 ve geniş aralık (bir seed −%4), filo 229.
4. **Durağanlık bir kalibrasyon sonucu değil, depocu davranışının sonucu.** Kesenin büyüyüp büyümemesi sermayenin harcanıp harcanmadığına bağlı. Bu tasarımın istenen özelliği: para kendiliğinden yaratılmıyor.

**Açık konular:**
- v2: geliri ödendiği limana bağlamak (şu an referans gelire göre dağıtılıyor; ilk üç liman keselerin %56'sını tutuyor).
- `hh_spend_days`, `save_rate`, `capital_init_years` proxy'leri.
- Toptan talep (kullanıcı kararı: C'den sonra ayrı konu).
- T5 ve T6 bu tabanda yeniden.

### Tur 7: B, kapalı devre tabanında (MC2)

| | MC2 | T5c (+ kumaş stoku) | T6c (+ dış dünya) |
|---|---|---|---|
| Hepsi medyan / p99 / >3× | 1,04 / 7,2 / %4,9 | 1,09 / 5,0 / %4,8 | 1,05 / 6,5 / %6,3 |
| Buğday p99 | 3,6 | 3,9 | 3,6 |
| İnce kumaş p99 / >3× | 31 / %16 | 47 / %10 | 50 / %31 |
| Biber en yüksek | 32 | 29.047 (tek seed) | 3.665 |
| Getiri (aralık); filo | %5,6 (−4,0…9,5); 229 | %6,6 (0,7…8,8); 237 | %2,4 (0,5…18,2); 224 |

**Okuma (Claude):**
- **T5 (kumaş stoku):** Belirgin bir iyileşme yok. Lüks kuyruklarındaki değişim seed gürültüsü düzeyinde. Mekanizma zararsız; kumaş talebini zamana yaymak istendiğinde açılabilir, ama sorunun çözümü değil.
- **T6 (dış dünya):** Bu parametrelerle (ithalat 2× referans) tavan nadiren devreye giriyor. Buğday ithalatı tüketimin %1-2'si, para çıkışı küçük. Buğday zirvesi zaten tarihsel aralığa yakın olduğundan tavanın işi az. Lüks kuyruğunu çözmüyor. Mekanizma tarihsel olarak yerinde (Baltık/Karadeniz tahılı, Levant'a gümüş çıkışı); kapalı devrede de para defterini doğru tutuyor. Açık tutulabilir, ama parametreleri araştırmayla belirlenmeli.
- **Ortak sonuç:** A, B ve C'den sonra kalan baskın sorun lüks mallardaki (ince kumaş, biber) kuyruk ve düşük tüccar getirisi. İkisi de **toptan talep** eksiğini gösteriyor; bir sonraki tasarım konusu bu (kullanıcı kararı).

**Önerilen sıradaki adımlar (kullanıcıyla görüşülecek, 2026-12-14 öncesi liste):**
- Yeni taban adayı **C2**.
- Hinterland payı yerleşime göre (araştırma: ticaret limanı 0,3-0,4, ihraç bölgesi 0,7-0,9, ada/kent devleti ~0,1).
- Depocu kâr-zarar teşhisi.
- T5 (kumaş stoku), T6 (dış dünya), T7 (kapalı para devresi) tasarımları.
