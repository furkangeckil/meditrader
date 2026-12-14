# ABM'lerde hane talebi, firma fiyat/stok kuralları ve emtia arz tarafı

> Durum: taslak (araştırma notu, rapor yazarı için)
> Son güncelleme: 2026-12-11
> İlgili: kapan mekanizması, perakende markup, hasat/storer tasarımı

Kaynak notu: Lengnick 2013, Dosi et al. (K+S, LEM WP 2008/21) ve Caiani et al. 2016'nın tam metinleri okundu ve denklemler/parametreler oradan aktarıldı. Diğer kaynaklar için bibliyografik/özet sayfaları kullanıldı. Tam metninden doğrulanmamış parametreler **[doğrulanmadı]** diye işaretli.

## 1. ABM'lerde hane tüketim kuralları ve satıcı seçimi

### Takeaway
Temel macro-ABM'lerin hiçbirinde tüketim "gelir / fiyat" (unit-elastic, harcaması sabit) olarak modellenmiyor. Hepsinde harcama, **sonlu ve kapalı bir para stokundan** besleniyor, servete göre içbükey ya da gelir ve servetin doğrusal bir fonksiyonu ve 1'in altında bir propensity ile. Talebin fiyata tepkisi büyük ölçüde **satıcılar arası geçişten** (switching) geliyor; fiyat yükseldikçe müşteri ucuz rakibe kayıyor. Firma düzeyindeki talep bu yüzden elastik, toplam talep ise değil.

### Cited Findings
- **Lengnick 2013 (baseline model).** Planlanan aylık reel tüketim `c_h = min( (m_h/P_h)^α , m_h/P_h )`, α = 0.9. Burada m_h hanenin likiditesi, P_h ise bağlı olduğu 7 firmanın ortalama fiyatı. Gerekçe olarak Souleles (1999) ile Carroll & Kimball (1996) gösteriliyor: "consumption expenditure increases with personal wealth but at a decaying rate". Tüketim faize değil yalnızca servete bağlı ve tasarrufun güdüsü precautionary. — [Lengnick 2013, JEBO 86:102–120](https://ideas.repec.org/a/eee/jeborg/v86y2013icp102-120.html) (tam metin: [TU Wien kopyası](https://legacy.econ.tuwien.ac.at/lva/compeco.se/artikel/jebo_2013_agent_based_macroeconomics_a_baseline_model.pdf))
- Lengnick'te satın alma şöyle işliyor. Aylık plan 21 güne eşit bölünüyor. Hane her gün bağlı olduğu firmalardan rastgele birini ziyaret ediyor. Stok yetmezse bir sonraki firmaya geçiyor ve bu süreç n = 7 firmaya ulaşınca ya da planın %95'i karşılanınca duruyor. "Eventually remaining demand vanishes", yani karşılanmayan talep birikmiyor ve fiyatı da yukarı itmiyor. — [Lengnick 2013](https://legacy.econ.tuwien.ac.at/lva/compeco.se/artikel/jebo_2013_agent_based_macroeconomics_a_baseline_model.pdf)
- Lengnick'te iki ayrı switching kuralı var:
  - **Fiyat araması.** ψ_price = 0.25 olasılıkla hane bağlı olduğu firmalardan birini ve bağlı olmadığı bir firmayı (çalışan sayısıyla orantılı seçilmiş) karşılaştırır. Yeni firma en az ξ = %1 ucuzsa bağlantıyı değiştirir.
  - **Miktar araması.** ψ_quant = 0.25 olasılıkla, geçen ay talebi karşılanmayan hane, karşılayamayan firmalardan birini (kısıtın büyüklüğüyle orantılı olasılıkla) bırakıp yeni bir firma seçer.
  - Sonuç: "the goods demand that one individual firm encounters is negatively correlated with its price and with its failure to satisfy past demand". — [Lengnick 2013](https://legacy.econ.tuwien.ac.at/lva/compeco.se/artikel/jebo_2013_agent_based_macroeconomics_a_baseline_model.pdf)
- Lengnick'te para stoku sabit: "we are restricted to changes of the exogenous quantity Σm_h + Σm_f". Firmanın ay sonundaki likiditesi önce ücretlere gidiyor, sonra ücret faturasının χ = 0.1 katı kadar buffer ayrılıyor, kalanın tamamı kâr olarak hanelere likiditeleriyle orantılı dağıtılıyor. Böylece para devresi kapanıyor. — [Lengnick 2013](https://legacy.econ.tuwien.ac.at/lva/compeco.se/artikel/jebo_2013_agent_based_macroeconomics_a_baseline_model.pdf)
- **Caiani et al. 2016 (benchmark AB-SFC).** `c_D = α1·NI^e/p^e + α2·NW/p^e`, yani beklenen reel disponible gelir ve beklenen reel servet üzerinden. α1 = 0.386 (steady state'ten çözülmüş), α2 = 0.25 (wealth propensity). Godley & Lavoie 2007'ye atıf var. İşsizler devletten ortalama ücretin ω katı kadar dole alıyor ve gelire düz oranlı vergi uygulanıyor. — [Caiani et al. 2016, JEDC 69:375–408](https://econpapers.repec.org/RePEc:eee:dyncon:v:69:y:2016:i:c:p:375-408) (tam metin: [Columbia kopyası](https://business.columbia.edu/sites/default/files-efs/imce-uploads/Joseph_Stiglitz/Agent%20based-stock%20flow.pdf))
- Caiani'de satıcı seçimi şöyle. Alıcı, χ_c = 5 rastgele potansiyel satıcının fiyatını görüyor ve en iyisine Pr_s olasılığıyla geçiyor. Pr_s fiyat farkının yüzdesine bağlı, doğrusal olmayan bir fonksiyon ve şekli "intensity of choice" parametresi ε ile belirleniyor (Delli Gatti et al. 2010a'dan). Kalibrasyonda tüketim malında %15, sermaye malında %20 fiyat farkı geçiş olasılığını %50 yapıyor. Satıcının stoku bittiğinde alıcı aynı alt küme içinde başka bir satıcı arıyor. — [Caiani et al. 2016](https://business.columbia.edu/sites/default/files-efs/imce-uploads/Joseph_Stiglitz/Agent%20based-stock%20flow.pdf). Fonksiyonun açık hali Delli Gatti et al. 2010'da `Pr = 1 − exp(ε·(p_new − p_old)/p_new)` (p_new < p_old için) **[doğrulanmadı, hafızadan]**.
- **Dosi et al. K+S (Schumpeter meeting Keynes).** İşçiler gelirlerinin tamamını harcıyor ("fully consume the income they receive"), devlet de işsizlik ödeneği veriyor. Firma talebi bireysel alıcılardan gelmiyor; aggregate demand market share'e göre paylaştırılıyor. Market share quasi-replicator dynamics ile evriliyor: `f_j(t) = f_j(t−1)·(1 + χ·(E_j − Ē)/Ē)` ve `E_j = −ω1·p_j − ω2·l_j` (l_j = karşılanmamış talep). Parametreler χ = 1, ω1 = ω2 = 1. Market share'i sıfıra yaklaşan firma ölüyor. — [Dosi, Fagiolo, Roventini, LEM WP 2008/21](https://www.lem.sssup.it/WPLem/files/2008-21.pdf); [JEDC 2010 34(9):1748–1767](https://econpapers.repec.org/RePEc:eee:dyncon:v:34:y:2010:i:9:p:1748-1767)
- Dosi et al. bu yapıyı açıkça Phelps & Winter 1970, Klemperer 1987 ve Rotemberg 2008'deki imperfect price knowledge'a bağlıyor: "consumers do not instantaneously switch to products made by more competitive firms". χ'yi yükseltmek "fiercer competition" demek. — [LEM WP 2008/21](https://www.lem.sssup.it/WPLem/files/2008-21.pdf)
- **Godley & Lavoie, model SIM.** `C = α1·YD + α2·H_{t−1}`. Ders kitabındaki değerler α1 = 0.6, α2 = 0.4 ve steady state'te `Y* = G/θ`. Yani dışsal harcama ile vergi sızıntısının oranı ekonominin büyüklüğünü sabitliyor. — Godley & Lavoie 2007, *Monetary Economics*, Palgrave **[parametre değerleri hafızadan, doğrulanmadı]**. Caiani'nin tüketim fonksiyonu da bu forma atıf yapıyor ([Caiani 2016](https://business.columbia.edu/sites/default/files-efs/imce-uploads/Joseph_Stiglitz/Agent%20based-stock%20flow.pdf)).
- **Eurace / Eurace@Unibi (Deissenberg, van der Hoog, Dawid 2008; Dawid et al.).** Tüketim bütçesi Carroll buffer-stock kuralına dayanıyor: `C = ȳ + κ·(W − Φ·ȳ)`. Burada Φ hedef servet/gelir oranı, κ ise hedefe yakınsama hızı. Haneler mallar arasında logit (multinomial) seçim yapıyor ve fiyat duyarlılığı γ_C ile belirleniyor. — [Deissenberg, van der Hoog, Dawid 2008, Applied Math. & Computation 204:541–552](https://doi.org/10.1016/j.amc.2008.05.116) **[kuralın formu ve DOI hafızadan, doğrulanmadı]**. Buffer-stock teorisinin kendisi Carroll 1997 (QJE 112(1)) **[doğrulanmadı]**.
- **JAMEL (Seppecher 2012).** Haneler bir tasarruf hedefi tutuyor ve tüketim bütçesi, hedefi aşan tasarruf ile gelirin bir fonksiyonu. Para endojen (banka kredisi). — Seppecher 2012, *Macroeconomic Dynamics* 16(S2) **[detaylar doğrulanmadı]**.
- **Gaffeo et al. 2008 / Delli Gatti et al. "CATS" ailesi.** Haneler rastgele seçilmiş Z firmayı ziyaret ediyor ve en ucuzdan başlayarak alıyor. Lengnick'in tüketim kuralı Gaffeo'ya dayanıyor (Table 2'deki notlar). — [Lengnick 2013 Table 2](https://legacy.econ.tuwien.ac.at/lva/compeco.se/artikel/jebo_2013_agent_based_macroeconomics_a_baseline_model.pdf); Z değeri **[doğrulanmadı]**.

### Inferences
- Bizim kuralımızda (non-staple talep = gelir/p, yani unit-elastic, ve gelir dışsal bir tap) **harcama fiyattan bağımsız, sabit bir para akışı**. Arz Q inceldikçe `p ≈ M_flow / Q` olur ve Q→0 iken p→∞. Hiçbir referans ABM bu yapıyı kullanmıyor. Hepsinde ya harcamayı sınırlayan bir servet stoku var (Lengnick'in α<1 içbükey kuralı, Caiani'nin α2·NW'si), ya da talebin bir kısmı rakip satıcıya veya başka bir mala kayıyor.
- Lengnick'in "remaining demand vanishes" kuralı kritik. Stockout, bir sonraki dönemin fiyat beklentisini yükseltmiyor; yalnızca o firmadan müşteri kaçırıyor (ψ_quant). Bizim "stockout'ta expected customer price ratchet up" kuralımız bunun tam tersi bir işaret taşıyor.
- Firma düzeyindeki elastikiyet, switching parametrelerinin bir fonksiyonu. Caiani'nin "%15 fiyat farkı → %50 geçiş" kalibrasyonu, tek bir satıcının algıladığı talebi piyasa talebinden çok daha elastik yapıyor.

### Gaps
- Eurace@Unibi'deki κ, Φ, γ_C ve JAMEL'in tasarruf hedefi parametrelerinin tam metinleri okunamadı.
- Ashraf–Gershman–Howitt (JEBO 2017; shop-based Howitt-Clower 2000 ekonomisi) hane kuralları kontrol edilemedi. Bilinen kadarıyla shop'lar wholesale maliyet üzerine markup koyuyor, giriş setup cost'lu, çıkış başarısızlıkla oluyor **[doğrulanmadı]**. Bizim "shop + wholesale" yapımıza en yakın model bu olduğu için ileride doğrudan okunmalı.

## 2. Firma fiyat ve stok kuralları, runaway spiral'leri engelleyen frenler

### Takeaway
ABM firmaları fiyatı ya (a) **stok sinyaline göre küçük, sınırlı ve rastgele adımlarla** ya da (b) **maliyet üzerine, stok veya market share'e göre yavaşça ayarlanan bir markup** ile belirliyor. Hiçbiri talep elastikiyetinden türetilen bir Lerner markup kullanmıyor. Spiral'i durduran frenler beş tane: (i) adım başına küçük tavan (%2 ile %0.75 arası), (ii) Calvo tipi olasılıklı uygulama, (iii) marginal cost'a göre fiyat bantları, (iv) müşterinin rakibe geçmesi ve (v) rakip ortalama fiyata göre koşullandırma.

### Cited Findings
- **Lengnick fiyat kuralı.** Fiyat değişikliği yalnızca stok hedef bandın dışına çıkınca düşünülüyor. Bandın alt sınırı `0.25·d_old`, üst sınırı `1·d_old` (d_old = geçen ayın talebi). Stok alt sınırın altındaysa fiyat artışı, üst sınırın üstündeyse indirim düşünülüyor. Ancak fiyat, marginal cost'a göre bir bandın içinde kalmak zorunda: indirim yalnızca fiyat 1.025·mc'nin üstündeyken, artış yalnızca 1.15·mc'nin altındayken yapılıyor. Adım `p_new = p_old·(1 ± η)`, η ~ U[0, ϑ = 0.02]. Yeni fiyat yalnızca θ = 0.75 olasılıkla uygulanıyor (Calvo 1983'e benzer). Fiyat kararı ayda bir kez veriliyor. — [Lengnick 2013 eq. 6–10, Table 1](https://legacy.econ.tuwien.ac.at/lva/compeco.se/artikel/jebo_2013_agent_based_macroeconomics_a_baseline_model.pdf)
- Lengnick'te miktar kararı da aynı stok sinyaline bağlı. Stok alt sınırın altındaysa bir işçi alınıyor, üst sınırın üstündeyse bir işçi çıkarılıyor; ayda en fazla bir kişi. Yani fiyat ve miktar birlikte ve yavaş ayarlanıyor. — [Lengnick 2013](https://legacy.econ.tuwien.ac.at/lva/compeco.se/artikel/jebo_2013_agent_based_macroeconomics_a_baseline_model.pdf)
- **Caiani et al. 2016.** `p = (1 + mu)·W^e·N/y` (beklenen unit labor cost üzerine markup). Markup her dönem adaptif olarak güncelleniyor: `mu_t = mu_{t−1}(1 + FN)` (geçen dönem inv/sales ≤ ν ise) ve `mu_{t−1}(1 − FN)` (aksi halde). FN Folded Normal (0, 0.0094) dağılımından çekiliyor ve beklenen değeri 0.0075, yani adım başına ortalama yaklaşık %0.75 (dönem = çeyrek). Hedef stok beklenen satışların ν = 0.1 katı. Üretim `y_D = s^e·(1 + ν) − inv_{t−1}`. — [Caiani et al. 2016 eq. 3.2, 3.6, Appendix](https://business.columbia.edu/sites/default/files-efs/imce-uploads/Joseph_Stiglitz/Agent%20based-stock%20flow.pdf)
- Caiani'de markup'lar counter-cyclical ve inflation pro-cyclical çıkıyor. Yazarlar bunu şöyle açıklıyor: markup beklenen maliyete uygulanıyor, ücretler hızlanınca maliyet eksik tahmin ediliyor ve gerçekleşen markup düşüyor. Bu sonuç ampirik bulgularla (Bils 1987; Rotemberg & Woodford 1999) uyumlu. — [Caiani et al. 2016](https://business.columbia.edu/sites/default/files-efs/imce-uploads/Joseph_Stiglitz/Agent%20based-stock%20flow.pdf)
- **Dosi K+S.** `p_j = (1 + µ_j)·c_j` ve `µ_j(t) = µ_j(t−1)·(1 + υ·(f_j(t−1) − f_j(t−2))/f_j(t−2))`, υ = 0.04. Markup, market share büyüyünce artıyor, küçülünce azalıyor. Yazarlar bunu "close to the spirit of customer market models (Phelps & Winter 1970)" diye tanımlıyor. İstenen stok ι = 0.10 × beklenen talep ve `Q_d = D^e + N_d − N`. Sermaye malı firmalarında sabit markup µ1 = 0.04. — [LEM WP 2008/21, eq. 8, 11, Table](https://www.lem.sssup.it/WPLem/files/2008-21.pdf)
- **Assenza, Delli Gatti & Grazzini 2015 (CATS/JEDC 50:5–28) ve Gaffeo et al. 2008.** Fiyat ve miktar kararı, firmanın stok (veya excess demand) durumu ile kendi fiyatının **ortalama piyasa fiyatına göre** konumunun birlikte değerlendirildiği dört durumlu bir kurala göre veriliyor. Excess demand varken fiyat ortalamanın altındaysa fiyat artırılıyor, üstündeyse miktar artırılıyor. Stok birikmişken fiyat ortalamanın üstündeyse fiyat düşürülüyor, altındaysa miktar azaltılıyor. Adımlar U(0, h) ile rastgele. — [Assenza et al. 2015 RePEc](https://econpapers.repec.org/RePEc:eee:dyncon:v:50:y:2015:i:c:p:5-28), [CESifo WP 4765](https://www.cesifo-group.de/DocDL/cesifo1_wp4765.pdf). **[Kuralın yapısı hafızadan; tam metin SSL hatası nedeniyle okunamadı; h değeri (≈0.1?) doğrulanmadı]**
- **Customer markets ve ampirik fiyatlama.** Phelps & Winter 1970 modelinde müşteri yavaş akıyor, bu yüzden firma bugünkü fiyatı yükseltirse gelecekteki müşteri tabanını kaybediyor ve bu kısa vadeli markup'ı frenliyor (Dosi bu argümanı kendi kuralının gerekçesi olarak kullanıyor: [LEM WP 2008/21](https://www.lem.sssup.it/WPLem/files/2008-21.pdf)). Okun 1981 (*Prices and Quantities*) "customer markets" kavramını, yani müşteri ilişkisini korumak için fiyatın talep şoklarına değil maliyete göre ayarlandığını öne sürüyor **[özet hafızadan]**. Blinder et al. 1998, 200 firma yöneticisiyle 12 fiyat yapışkanlığı teorisini test etti — [Russell Sage](https://www.russellsage.org/node/13684). Bulgu özetleri (medyan firmanın fiyatını yılda yaklaşık bir kez değiştirmesi; coordination failure ve maliyete dayalı fiyatlamanın en çok kabul gören teoriler olması) **[hafızadan, doğrulanmadı]**.

### Inferences
- **Lerner kuralımız teorik olarak tanımsız.** `p/mc = e/(e−1)` yalnızca e > 1 için geçerli. e = 0.7 iken `1/(e−1) = −3.33`. İnelastik talep karşısında kâr maksimizasyonu yapan bir tekelcinin optimum fiyatı yoktur; fiyatı sınırsızca artırmak her zaman kârlıdır. Bu standart bir mikro sonucu. Uygulamada mutlak değer ya da benzeri bir dönüşüm alındıysa (kodda kontrol edilmeli), sonuç büyük ve sabit bir markup olur. Daha önemlisi, **tek bir dükkânın algıladığı elastikiyet piyasa elastikiyeti değildir**: switching varsa dükkân düzeyindeki e çok daha büyüktür (örneğin Caiani'de %15 fiyat farkı müşterilerin yarısını kaybettiriyor).
- Bizim döngümüz şöyle işliyor: maliyet takibi (3 günlük lag) → markup → stockout ratchet → bir sonraki wholesale bid referansı kendi geçmiş perakende fiyatı. Bu, **fiyatı kendi geçmiş fiyatına bağlayan, birden büyük kazançlı bir feedback**. ABM'ler aynı döngüyü dört yolla kırıyor: (a) rakip ortalamaya koşullandırma (Gaffeo/Assenza), (b) marginal cost'a göre fiyat tavanı (Lengnick'te 1.15·mc), (c) adım tavanı (%2/ay; %0.75/çeyrek), (d) stockout sinyalinin fiyat yerine miktarı (üretim veya alım hacmi) artırması.

### Gaps
- Assenza 2015'in h parametresi ve tam dört durum denklemleri tam metinden doğrulanamadı.
- Okun ve Phelps-Winter'ın formel sonuçları birincil kaynaktan okunmadı.
- Tarihsel perakende (16. yy narh / fiyat tavanı) bu notun kapsamı dışında kalıyor ve başka bir araştırmacının alanı olabilir.

## 3. Stock-flow consistency ve para devresinin kapanması

### Takeaway
SFC disiplininde her harcama başka birinin geliri, her akış da bir stoku değiştirir. "Dışarıdan para musluğu açık, hiçbir sızıntı yok" yapısında para stoku sürekli büyür ve fiyatlar nominal olarak yükselmek zorundadır. Bu bir model hatası değil, muhasebenin sonucu.

### Cited Findings
- Caiani et al. 2016, AB-SFC'yi her ajanın bilanço ve akış tablolarının toplamda tutarlı olması olarak tanımlıyor. Model, bu tutarlılığı sağlayan "set of rules and tools for building, calibrating, validating" sunuyor. Para hanelere ücret, dividend (servetle orantılı), mevduat faizi ve dole olarak geri dönüyor, vergiyle de devlete sızıyor. — [Caiani et al. 2016](https://business.columbia.edu/sites/default/files-efs/imce-uploads/Joseph_Stiglitz/Agent%20based-stock%20flow.pdf)
- Lengnick'te para sabit ve firma kâr ve ücretlerle tüm likiditeyi hanelere geri veriyor. Dışsal para enjeksiyonu deneyleri ("monetary policy" bölümü) kısa vadede non-neutral, uzun vadede neutral sonuç veriyor, yani fiyatlar para miktarıyla orantılı yükseliyor. — [Lengnick 2013](https://legacy.econ.tuwien.ac.at/lva/compeco.se/artikel/jebo_2013_agent_based_macroeconomics_a_baseline_model.pdf)
- Godley-Lavoie SIM'de steady state `Y* = G/θ`. Dışsal enjeksiyon (G) ancak bir sızıntıyla (vergi oranı θ) dengelenince durağan bir seviye çıkıyor. — Godley & Lavoie 2007 **[hafızadan, doğrulanmadı]**

### Inferences
- Bizim sabit günlük para musluğumuz G'ye karşılık geliyor. Para stoku sızıntısız büyüyorsa (kimse parayı sistemden çıkarmıyorsa) **sürekli inflation kaçınılmaz**. Arzın ince olduğu mallarda bu inflation patlamaya dönüşüyor. Devreyi kapatmanın yolları: (1) çiftçiler, üreticiler ve storer'lar gelirlerini şehir mallarına ve hizmetlerine harcasın; (2) vergi, rant ya da kira (toprak sahibi, devlet) ile para musluğun kaynağına geri dönsün; (3) dış ticaret açığıyla para dışarı aksın (ithalat). Tarihsel olarak (2) ve (3) mantıklı. "Gelir = ücret" bağlantısı kurulursa gelir de endojen hale gelir.
- Basit bir sınama önerisi: her tick'te `Σ para (hane + dükkân + çiftçi + storer + devlet)` loglanmalı. Musluk açıkken bu toplam doğrusal büyüyorsa fiyat seviyesinin de aynı oranda büyümesi beklenir.

### Gaps
- Godley & Lavoie'nın tam metni ve SIM parametreleri doğrulanmadı.
- Ön-modern ekonomiler için SFC uygulaması bulunamadı.

## 4. Tarımsal arz tepkisi: Nerlove, elastikiyetler, cobweb

### Takeaway
Geleneksel tarımda arz kısa vadede çok inelastik. Ürün bazında ekim alanı elastikiyeti kısa vadede 0 ile 0.8 arasında, toplam (caloric) arz elastikiyeti yaklaşık 0.1. Uzun vadeli elastikiyet Nerlove partial adjustment ile daha yüksek. Cobweb dinamiği adaptive expectations altında stabil ya da unstable olabiliyor. Deneylerde fiyat ortalaması RE dengesine yakın ama varyansı fazla.

### Cited Findings
- **Nerlove modeli.** Nerlove'un adaptive expectations ve partial adjustment modeli, dinamik tarımsal arz tepkisinin ampirik analizine onlarca yıl yön verdi. — [ageconsearch kaynak (Nerlove yaklaşımı)](https://ageconsearch.umn.edu/record/284234/files/19-00105AAEA_0910.pdf). Standart form:
  - `A*_t = a0 + a1·P^e_t + u_t`
  - `A_t − A_{t−1} = γ(A*_t − A_{t−1})`
  - `P^e_t − P^e_{t−1} = β(P_{t−1} − P^e_{t−1})`
  - Uzun dönem elastikiyet = kısa dönem / γ.
  - **[Formül standart ders kitabı formu, kaynak sayfasından birebir doğrulanmadı]**
- **Askari & Cummings 1977** ("Estimating agricultural supply response with the Nerlove model: a survey", *International Economic Review* 18(2)) bu literatürü derliyor. — [econbiz kaydı](https://econbiz.de/Record/estimating-agricultural-supply-response-with-the-nerlove-model-a-survey-askari-hossein/10005400784). Nerlove 1979, Askari & Cummings'in "600'den fazla" tahmine yer verdiğini söylüyor ([AAEA 1979](https://ageconsearch.umn.edu/record/277829/files/aaea-1979-043.pdf)). Başka bir kaynak 190 çalışmadan söz ediyor ([ageconsearch](https://ageconsearch.umn.edu/record/29468/files/18010011.pdf)). İki sayı farklı; muhtemelen biri tahmin, diğeri çalışma sayısı.
- **Rao 1989** (gelişmekte olan ülkeler): "crop-specific acreage elasticities range between zero and 0.8 in the short run while long-run elasticities tend to be higher". Toplam tarımsal arz elastikiyeti çok daha düşük (0.1–0.3 aralığı sıkça aktarılıyor **[bu aralık doğrulanmadı]**). — [Rao 1989, Agricultural Economics 3(1)](https://ageconsearch.umn.edu/record/172151/files/agec1989v003i001a001.pdf)
- **Roberts & Schlenker 2013 (AER 103(6))** buğday, pirinç, mısır ve soya için (dünya kalori üretiminin yaklaşık %75'i) yield shock'larını instrument olarak kullanıyor. Talebi cari şoklarla, arzı ise stoklar üzerinden beklenen fiyatı etkileyen geçmiş şoklarla tanımlıyor. — [NBER w15921](https://www.nber.org/papers/w15921). Berry, Roberts & Schlenker (2012 taslağı) kalori için talep elastikiyetini yaklaşık −0.05, arz elastikiyetini yaklaşık 0.11 olarak raporluyor ([NBER konferans](https://conference.nber.org/conf_papers/f63751.pdf)). Bu değerler AER 2013 makalesine değil, taslak çalışmaya ait.
- **Cobweb.** Ezekiel 1938 (QJE 52(2), "The Cobweb Theorem") naive expectations ile arz bir dönem gecikmeli tepki verdiğinde, arz eğrisinin eğimi talep eğrisinin eğiminden küçükse salınımın sönümlendiğini, büyükse patladığını gösterdi. Muth 1961 (Econometrica 29(3)) rational expectations'ı tam bu cobweb bağlamında önerdi; RE altında salınım yok. **[bibliyografik detaylar hafızadan]**
- **Hommes et al. 2007, "Learning in cobweb experiments"** (Macroeconomic Dynamics 11(S1):8–33). Stabil treatment'ta "prices remain close to the RE steady state". Unstable treatment'larda fiyatların ortalaması RE dengesine yakın, ancak "the variance is significantly larger than under RE, implying persistent excess volatility". Tahminlerde istismar edilebilir bir yapı yok. Daha önceki tek kişilik deneyde (Hommes, Sonnemans, van de Velden 2000) deneklerin yaklaşık %35'i RE dengesini öğrenebildi. — [Tinbergen WP 03-020](https://papers.tinbergen.nl/03020.pdf), [RePEc](https://econpapers.repec.org/RePEc:cup:macdyn:v:11:y:2007:i:s1:p:8-33_06)

### Inferences
- Modelimizde planting response yok, bu yüzden uzun vadede arz fiyata hiç tepki vermiyor. Nerlove tipi bir kural (kapasite_{y+1} = kapasite_y + γ·(hedef(P^e) − kapasite_y), kısa dönem elastikiyet yaklaşık 0.1–0.3, γ yaklaşık 0.3–0.5/yıl) **literatürden uyarlanacak bir aday**. Ancak tek başına bir cobweb yaratabilir. Arz tepkisi talep elastikiyetinden büyükse (talep −0.05 ile −0.3 arasıyken) naive beklentiyle sistem unstable olur. Fren olarak (i) adaptive expectations (β < 1), (ii) storer'lar ve (iii) düşük γ kullanılabilir. Cobweb'in çıkması bir bug değil; literatürde bilinen bir sonuç (Ezekiel 1938) ve oyun için ilgi çekici bir dinamik olabilir.
- Hommes deneylerine göre insan oyuncular da unstable cobweb'te fazla volatilite üretir. Bu da oyunun "cobweb'i fark et ve stoklayarak kazan" fırsatını oyuncuya sunabileceğini gösteriyor.

### Gaps
- Askari & Cummings'in birincil elastikiyet tabloları okunamadı.
- Ön-modern (16. yy) tahıl arz tepkisi için ampirik bir elastikiyet bulunamadı.
- Daha güncel meta-analizler aranmadı (örneğin Haile, Kalkuhl & von Braun 2016 **[doğrulanmadı]**).

## 5. Competitive storage modeli

### Takeaway
Rekabetçi storage, fiyat dağılımını sağa çarpık hale getiriyor. Stok varken fiyatlar yakın aralıkta ve otokorelasyonlu. Stok sıfıra indiğinde (stockout) ise fiyat yalnızca cari hasat ve talep elastikiyetiyle belirleniyor ve sert spike'lar çıkıyor. Storage spike'ları tamamen önleyemiyor ama sıklıklarını azaltıyor ve dipleri dolduruyor.

### Cited Findings
- **Deaton & Laroque 1992** (RES 59(1):1–23) standart rational expectations competitive storage modelini 13 emtiaya uyguladı. "The nonlinearities turn out to be a crucial ingredient in matching the stylized facts, particularly the asymmetries and the sharp upward flares." Koşullu beklenti ve varyans tahminleri tutuyor, ancak yüksek otokorelasyonu açıklayamıyor. — [IDEAS](https://ideas.repec.org:443/a/oup/restud/v59y1992i1p1-23..html), [UCL PDF](https://discovery-pp.ucl.ac.uk/id/eprint/16840/1/16840.pdf)
- **Deaton & Laroque 1996** (JPE), "Competitive storage and commodity price dynamics". — [Princeton PDF](https://www.princeton.edu/~deaton/downloads/Competitive_Storage_and_Commodity_Price_Dynamics.pdf)
- Modelin çekirdeği, standart formda bir **arbitrage koşulu**: `p_t ≥ ((1−δ)/(1+r))·E_t[p_{t+1}]` (veya per-unit storage maliyeti k ile `p_t + k ≥ E_t[p_{t+1}]/(1+r)`). Stok pozitifse koşul eşitlikle, stok sıfırsa eşitsizlikle sağlanıyor. Bunun sonucunda bir eşik fiyat p* ortaya çıkıyor: p < p* iken stoklanıyor, p > p* iken tüm stok satılıyor. **[Bu eşitsizliğin birebir gösterimi kaynak sayfalarında doğrulanamadı; teorinin standart formu]**
- **FAO özeti:** storage arbitrage, temel şoklar serially uncorrelated olsa bile fiyatlarda serial correlation yaratıyor. Spike'lar "the possibility of occurrence of stockouts, i.e. periods when discretionary stocks are zero" ile bağlantılı. — [FAO i2107e15](https://www.fao.org/4/i2107e/i2107e15.pdf)
- **Cafiero, Bobenrieth, Bobenrieth & Wright 2011** (J. Econometrics 162(1):44–54). Eşit aralıklı daha ince bir grid ile Deaton-Laroque tahminleri değişiyor ve kahve, bakır, jüt, mısır, palm yağı, şeker ve kalay için **pozitif sabit marjinal storage maliyeti ve deterioration olmayan** (Gustafson 1958 tipi) spesifikasyon destekleniyor. Gerçekçi fiyat varyasyonuna kalibre edildiğinde model gözlemlenen yüksek serial correlation'ı üretebiliyor. — [IDEAS](https://ideas.repec.org/a/eee/econom/v162y2011i1p44-54.html), [FAO agris](https://agris.fao.org/search/en/records/65df6c320f3e94b9e5d85c33)
- Gustafson 1958 (USDA Technical Bulletin 1178) ve Williams & Wright 1991 (*Storage and Commodity Markets*, CUP) bu literatürün temelini oluşturuyor. Williams & Wright'a göre stockout olasılığı, storage maliyeti, faiz ve talep elastikiyetinin bir fonksiyonu **[bibliyografik, içerik hafızadan]**.

### Inferences
- Bizim storer'larımız "fundamentalist carry trader" olarak tasarlandı. Competitive storage modeli, carry kuralını beklenen fiyat ile cari fiyat arasındaki farkın storage maliyeti ve faizi aşıp aşmamasına bağlıyor. Yani storer'ın "fundamental" fiyatı kendi beklentisi (ortalama hasada dayalı), cari fiyat değil. Bu tasarım tutarlı.
- **Stockout'ta spike olması gerçekçi.** Yine de spike'ın üst sınırı talep elastikiyetinden gelir. Kalori talebi −0.05 civarında, ama non-staple mallarda elastikiyet çok daha yüksek ve ikame mümkün. Bizim unit-elastic + para musluğu yapımızda talep miktarı fiyatla düşüyor ama harcama düşmüyor. Bu yüzden spike'ın tavanı yok ve 10^8 kat gibi patlamalar çıkıyor; storage modelinde böyle bir şey görülmüyor. **Spike'ı sınırlayan şey talep tarafındaki ikamedir, storage değil.**
- Simülasyon için bir kontrol ölçütü: yıllık fiyat dağılımı pozitif çarpıklık göstermeli, stoklu yıllarda otokorelasyon yüksek olmalı, stockout yıllarında spike görülmeli. Deaton-Laroque/Cafiero'nun sonuçları (Cafiero'da gözlenen fiyat varyasyonu) bir hedef stylized fact olarak kullanılabilir.

### Gaps
- Cafiero 2011'in sayısal parametre tahminleri (k, talep eğimi, stockout frekansı) tam metinden okunamadı.
- Stockout olasılığının tipik değeri (birkaç yılda bir mi, on yılda bir mi) doğrulanamadı.

## 6. Sunk cost'lu kapasite ve yatırım, giriş/çıkış ve churn

### Takeaway
Dixit 1989'a göre entry eşiği "değişken maliyet + entry maliyetinin faizinin" üstünde, exit eşiği ise "değişken maliyet − exit maliyetinin faizinin" altında. Aradaki hysteresis bandı küçük sunk cost'larla bile geniş. ABM'ler churn'ü sabit firma sayısı, küçük ve ortalama altı sermayeli girişler ve market share ya da net servet eşiğine dayalı çıkışlarla kontrol ediyor.

### Cited Findings
- **Dixit 1989** (JPE 97(3):620–638): "the entry trigger exceeds the variable cost plus the interest on the entry cost, and the exit trigger is less than the variable cost minus the interest on the exit cost. These gaps produce 'hysteresis'", ve "hysteresis is found to be significant even with small sunk costs". — [RePEc](https://econpapers.repec.org/RePEc:ucp:jpolec:v:97:y:1989:i:3:p:620-38). Daha sonraki bir yeniden formülasyonda sunk cost k ve faiz ρ ile doğal sınır `w + ρk` olarak geçiyor ve gerçek eşik bunun da üstünde — [arXiv 1412.1384](https://arxiv.org/pdf/1412.1384)
- **Dosi K+S.** Market share'i yaklaşık sıfır olan ya da net servete göre iflas eden firmalar ölüyor. Firma sayısı sabit tutuluyor ve her ölen firmanın yerine yenisi giriyor. Girenler "on average smaller than incumbents": sermayeleri ve likit varlıkları, incumbent ortalamasının U[0.10, 0.90] katı. — [LEM WP 2008/21](https://www.lem.sssup.it/WPLem/files/2008-21.pdf)
- **Lengnick** firma sayısını sabit tutuyor. İflası önlemek için, buffer bittiğinde işçilerin ücret kesintisini kabul ettiği varsayılıyor ("such wage cuts happen only very rarely"). — [Lengnick 2013](https://legacy.econ.tuwien.ac.at/lva/compeco.se/artikel/jebo_2013_agent_based_macroeconomics_a_baseline_model.pdf)
- Caiani'de iflaslar dolaylı olarak hanelere ve bankalara yansıyor (non-performing loans, net servetle orantılı recapitalization) ve sermaye stokunun SFC içinde kalmasını sağlıyor. — [Caiani et al. 2016](https://business.columbia.edu/sites/default/files-efs/imce-uploads/Joseph_Stiglitz/Agent%20based-stock%20flow.pdf)

### Inferences
- Bizdeki yeni dükkân girişlerinin sermayesi cari fiyatla orantılı. Bu iki açıdan sorunlu: (a) her girişte yoktan para yaratılıyor (money pump, SFC ihlali) ve (b) fiyat yükseldikçe girişe daha fazla sermaye geliyor, bu da bid'leri ve fiyatı artırıyor. Dosi'deki gibi girenlerin sermayesi **incumbent ortalamasının bir kesri** olmalı ve **mevcut bir stoktan** (hane tasarrufu, tüccar sermayesi) finanse edilmeli. Giriş eşiği Dixit'teki gibi "beklenen marj > değişken maliyet + ρ·setup maliyeti" olmalı ve buna bir bekleme süresi eklenmeli. Böylece churn azalır.

### Gaps
- Dixit & Pindyck 1994'teki sayısal örnekler (sunk cost oranına göre bant genişliği) okunmadı.
- Ön-modern dükkân giriş maliyetleri (lonca ücretleri, gedik) bu notun kapsamı dışında.

## 7. Piyasa takas kurumları ve geçmiş fiyatı kovalayan bid'lere karşı frenler

### Takeaway
İncelenen macro-ABM'ler merkezi bir takas mekanizması yerine posted price + decentralized matching kullanıyor (Lengnick açıkça "no central mechanism (queuing list, matching mechanism)" diyor). Fiyat keşfi yavaş ve rakip fiyatlara karşılaştırmalı. Call auction kullanılacaksa, bid referansının alıcının kendi geçmiş fiyatına değil, dışsal ya da piyasa genelindeki bir çapaya bağlanması gerekiyor.

### Cited Findings
- Lengnick: "We have replaced the auctioneer ... by a straight bottom up approach ... do not rely on any central mechanism". Fiyatlar firmalar tarafından ilan ediliyor (posted). — [Lengnick 2013](https://legacy.econ.tuwien.ac.at/lva/compeco.se/artikel/jebo_2013_agent_based_macroeconomics_a_baseline_model.pdf)
- Caiani tüm piyasalarda (mal, emek, kredi, mevduat) Riccetti et al. 2014'ün ortak matching protokolünü kullanıyor: alıcı χ rastgele satıcı görüyor, olasılıklı olarak geçiyor ve stok biterse aynı alt küme içinde başka bir satıcı arıyor. — [Caiani et al. 2016](https://business.columbia.edu/sites/default/files-efs/imce-uploads/Joseph_Stiglitz/Agent%20based-stock%20flow.pdf)
- Hommes cobweb deneyleri, fiyat beklentisinin geçmiş fiyatlara dayalı (adaptive/trend-following) olduğu durumda unstable rejimde excess volatility'nin kalıcı olduğunu gösteriyor. — [Hommes et al. 2007](https://papers.tinbergen.nl/03020.pdf)

### Inferences
- Kapan'daki stepped bid'ler, kendi geçmiş perakende fiyatının 0.6–1.5 katı aralığında. Bu, her gün +%50'ye kadar yükselişe izin veren bir **referans kayması**. Perakende fiyatı wholesale'i takip ettiği için referans da bir sonraki gün yükseliyor: kendi kendini besleyen bir döngü. Frenler:
  - (i) Bid referansı, perakendecinin **satış hızına göre beklediği wholesale fiyat** olsun. Bunun için Caiani tarzında inventory/sales hedefi kullanılabilir: hedefin altında stok varsa referans küçük bir adımla artar, üstündeyse azalır.
  - (ii) Bid tavanı tüketicinin ödeme gücüne bağlansın. Dükkân, perakende fiyatın son N günde ne kadar satış getirdiğini biliyorsa, wholesale fiyatına perakende marjını ekleyince müşterinin alamayacağı bir fiyat çıkıyorsa teklif vermesin.
  - (iii) Lengnick'teki gibi günlük ya da aylık değişime bir tavan (örneğin %2) konsun.
  - (iv) Talep tarafında switching ya da ikame kurulsun ve pahalı mal satılmayınca dükkân bunu stok birikmesi olarak görsün.
- Bunlar Claude'un önerileri (literatürden uyarlanmış). Deneyle test edilmeleri gerekiyor.

### Gaps
- Call auction ABM'lerinde (örneğin finansal ABM'lerde) bid referansına dair bir kaynak okunmadı.
- Tarihsel kapan (Osmanlı) işleyişi başka bir araştırmanın kapsamında.

## 8. Simülasyonumuz için somut öneriler (Claude önerisi; literatürden uyarlama, deneyle test edilmeli)

### Takeaway
Fiyat patlamasının dört kök nedeni var: (1) fiyattan bağımsız harcama akışı (unit-elastic talep + sızıntısız para musluğu), (2) e < 1 iken tanımsız olan Lerner markup, (3) fiyatı kendi geçmişine bağlayan bid referansı ve stockout ratchet'i ve (4) fiyatla orantılı giriş sermayesi. Literatürdeki her ABM bu dördünden en az ikisini farklı kuruyor.

### Cited Findings
- Tüketim, servete içbükey (`c = min((m/P)^0.9, m/P)`) ya da `α1·gelir + α2·servet` ile tanımlanıyor (α2 yaklaşık 0.25). — [Lengnick 2013](https://legacy.econ.tuwien.ac.at/lva/compeco.se/artikel/jebo_2013_agent_based_macroeconomics_a_baseline_model.pdf), [Caiani 2016](https://business.columbia.edu/sites/default/files-efs/imce-uploads/Joseph_Stiglitz/Agent%20based-stock%20flow.pdf)
- Fiyat adımları küçük ve stok sinyaline bağlı (%2/ay ve θ = 0.75; ya da markup adımı FN ortalaması %0.75), mc'ye göre bant içinde (1.025–1.15). — aynı kaynaklar
- Switching sabit küçük olasılıklarla ya da fiyat farkına göre logit benzeri bir kuralla işliyor (%15 fark → %50 geçiş). — aynı kaynaklar
- Girenler ortalama sermayenin U[0.1, 0.9] katıyla giriyor ve firma sayısı sabit tutuluyor. — [Dosi LEM WP 2008/21](https://www.lem.sssup.it/WPLem/files/2008-21.pdf)

### Inferences
1. **Talep:** Non-staple talep `harcama = α1·gelir + α2·servet` (α1 < 1) olsun ve mal başına harcama paylarında fiyata göre ikame (CES/logit) olsun. Pahalı bir mal, harcamayı diğer mallara kaydırır. Karşılanmayan talep ertesi güne taşınmasın ("vanishes").
2. **Perakende fiyatı:** Lerner yerine, maliyete Caiani/Dosi tarzı adaptif bir markup uygulansın (stok/satış hedefi ν ≈ 0.1–0.25 × beklenen satış; adım ≈ %1–2; markup tabanı ve tavanı, örneğin [0.025, 0.5]). Stockout'ta önce **alım miktarı** artsın, fiyat ancak küçük adımla ve rakip ortalamanın altındaysa artsın (Gaffeo/Assenza).
3. **Kapan bid referansı:** Kendi geçmiş fiyatı yerine bir önceki günün kapan takas fiyatı ile mevsimsel normal fiyatın ağırlıklı ortalaması kullanılsın ve tavan, perakendecinin satış gelirinden türetilen ödeme gücüyle sınırlansın.
4. **Para devresi:** Çiftçi, üretici ve storer gelirleri şehir harcamasına dönsün. Musluk varsa karşılığında bir sızıntı olsun (vergi, rant ya da ithalat). Toplam para her tick loglansın.
5. **Arz:** Hasat malları için Nerlove kapasite ayarı eklensin (yıllık γ ≈ 0.2–0.5; kısa dönem elastikiyet ≈ 0.1–0.3; beklenti adaptif ve β ≈ 0.3–0.5). Cobweb çıkarsa bu literatürde bilinen bir sonuç olarak not edilsin. Storer kuralı competitive storage arbitrage koşuluna bağlansın.
6. **Giriş:** Girenlerin sermayesi mevcut bir sermaye havuzundan ve incumbent ortalamasının bir kesri olarak gelsin. Giriş eşiği Dixit tipi olsun (beklenen marj > değişken maliyet + ρ·setup) ve histerezis bandı bulunsun.
7. **Dış dünya:** Bir mal ithal edilebiliyorsa, uzak bir referans fiyatı ile taşıma maliyetinin toplamı yerel fiyatın tavanını belirler (literatürde bilinen tek fiyat yasası / arbitraj sınırı). "İthalat yok" varsayımı spike'lara tavan bırakmıyor.

### Gaps
- Önerilen sayısal aralıklar (γ, β, ν, adım boyu) 16. yüzyıl için kalibre edilmedi. Hepsi modern veya teorik değerlerden ödünç alındı ve geçici proxy olarak işaretlenmeli.
