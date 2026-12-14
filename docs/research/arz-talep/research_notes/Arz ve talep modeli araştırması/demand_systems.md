# Consumer demand systems and empirical elasticities (for household demand in an ABM)

> Durum: taslak (researcher notes)
> Son güncelleme: 2026-12-11
> Note on sourcing: Items marked **[fetched]** were read in this session from the linked source. Items marked **[textbook, not re-verified]** are standard results from Deaton & Muellbauer (1980) and the general demand literature. They are given from background knowledge, with the canonical reference named. The writer should treat them as reliable but not re-checked here. Nothing marked "doğrulanmadı" should be quoted as a number without checking.

## 1. Demand systems: properties, elasticities, luxuries, elastic demand, regularity, extreme-price behaviour

### Takeaway
Not one of the classical complete systems is both globally regular and flexible. In LES/Stone-Geary with γ≥0, every good has |own-price elasticity| ≤ 1 and Engel curves are linear (in quantity terms). So it cannot produce elastic demand, and luxuries appear only through the share of "supernumerary" income. AIDS, QUAIDS and EASI are flexible but can give negative budget shares at extreme prices or incomes. CES has a fixed own-price elasticity near -σ and is homothetic (all income elasticities = 1). For a daily-computed ABM, the practical choice is a hybrid: subsistence (Stone-Geary γ) for staples, plus a globally well-behaved allocation rule for discretionary spending (non-homothetic CES, logit with an outside good, or a reservation-price aggregation).

### Cited Findings
**LES / Stone-Geary** [textbook, not re-verified; Stone 1954; Deaton & Muellbauer 1980, ch. 3; survey: [Deaton, "Models of consumer behaviour"](https://www.princeton.edu/~deaton/downloads/Surveys_in_Applied_Economics_Models_of_Consumer_Behaviour.pdf)]
- Demand is p_i q_i = p_i γ_i + β_i (x − Σ_j p_j γ_j), with Σβ = 1.
- Income elasticity is η_i = β_i x / (p_i q_i) = β_i / w_i. A good is a luxury when β_i > w_i. This happens at low income for goods with small γ, and η_i → 1 for every good as x → ∞. So the "luxury" property fades with income.
- Own-price (Marshallian) elasticity is e_ii = −1 + (1 − β_i) γ_i / q_i. With γ_i ≥ 0 this lies in [−1, 0], so **elastic demand (|e|>1) is impossible**. With γ_i = 0, e_ii = −1 exactly: constant spending, no choke price. This is exactly the reported problem.
- Elastic demand appears only with γ_i < 0, which is often read as a "negative subsistence" or a bliss-type parameter. Regularity then holds only while q_i > γ_i.
- All goods are net (Hicksian) substitutes. There are no inferior goods (β_i > 0) and no complements.
- Additivity implies "Pigou's law": own-price elasticities are roughly proportional to income elasticities. Deaton showed that this restriction is empirically rejected. He wrote about additive preferences as "Pigou's law" (Deaton 1974, EJ) [textbook, not re-verified].
- If x < Σ p_j γ_j (income below the subsistence cost), the system is undefined: supernumerary income turns negative. An implementation must clamp this case or ration it explicitly.

**AIDS (Deaton & Muellbauer 1980, AER)** [textbook, not re-verified]
- Budget shares: w_i = α_i + Σ_j γ_ij ln p_j + β_i ln(x / P), with a translog-type price index P. A Stone index is often used instead (LA-AIDS).
- Income elasticity is η_i = 1 + β_i / w_i. Luxuries have β_i > 0 and necessities β_i < 0.
- Own-price elasticity is e_ii = −1 + γ_ii / w_i − β_i (α_i + Σ_k γ_ik ln p_k) / w_i. It can be elastic or inelastic, so this is flexible.
- Engel curves are linear in log x (PIGLOG, rank 2). Adding-up, homogeneity and symmetry are linear restrictions, but negativity is not guaranteed globally.
- **Shares can leave [0,1] at extreme prices or incomes.** This is a known global-regularity weakness, and it matters for a game with price spikes.
- There is no choke price. Quantity goes to zero only if the share hits zero, after which the share turns negative unless it is truncated.

**QUAIDS (Banks, Blundell & Lewbel 1997, REStat 79(4):527-539)** [fetched abstract/summary: [RePEc](https://ideas.repec.org/a/tpr/restat/v79y1997i4p527-539.html); [UCL PDF](https://discovery-pp.ucl.ac.uk/14165/1/14165.pdf)]
- The paper derives "the complete class of integrable quadratic logarithmic expenditure share systems". It nests AIDS and adds a rank-3 term (λ_i / b(p)) [ln(x / a(p))]² — [RePEc](https://ideas.repec.org/a/tpr/restat/v79y1997i4p527-539.html).
- Its motivation is that nonparametric analysis of UK FES data shows Engel curves need quadratic terms in log expenditure. Translog and AIDS Engel curves are linear in log x — [RePEc](https://ideas.repec.org/a/tpr/restat/v79y1997i4p527-539.html).
- The paper uses alcohol and clothing as examples of goods whose quadratic Engel curves matter. Rich and poor households can spend the same amount on them — [UCL PDF via search summary](https://discovery-pp.ucl.ac.uk/14165/1/14165.pdf).
- Implication [textbook, not re-verified]: a good can be a luxury at low income and a necessity at high income. Clothing in 16th-c. towns plausibly behaves this way. Global regularity problems are the same as in AIDS.
- Blundell & Robin (1999) estimated a 22-good QUAIDS on the UK FES — [PDF](https://www.sfu.ca/~pendakur/blundell_robin_99.pdf).

**EASI (Lewbel & Pendakur 2009, AER 99(3):827-63)** [fetched abstract: [RePEc](https://econpapers.repec.org/RePEc:aea:aecrev:v:99:y:2009:i:3:p:827-63); [replication](https://www.openicpsr.org/openicpsr/project/113307)]
- Shares are linear in parameters given "real expenditure" y, as in AIDS. Unlike AIDS, EASI demands can have any rank, and Engel curves can be polynomials or splines of any order in y.
- Error terms are random utility parameters, which represent unobserved preference heterogeneity.
- y is an implicit utility: log nominal expenditure deflated by a Stone-type index, which gives "implicit Marshallian demands". For agent-level use this means solving a fixed point, or using the approximate version, at every evaluation. A practical guide is Pendakur, "EASI made Easier" (2009) — [RePEc](https://ideas.repec.org/h/eme/ceazzz/s0573-8555(2009)0000288010.html).
- Estimation is by GMM or 3SLS. An approximate model can be estimated by linear regression.
- Regularity at extreme prices is again not guaranteed [inference].

**Rotterdam (Theil 1965; Barten)** [textbook, not re-verified]
- It is a differential system: w_i d ln q_i = θ_i d ln Q + Σ_j π_ij d ln p_j, with constant θ (marginal budget shares) and constant π (Slutsky terms).
- It is easy to estimate and was used by Clements & Selvanathan and by the USDA cross-country work, whose "Florida-PI"/Working-Preference-Independence models are Rotterdam-family. It is defined in changes, not levels, so it is a poor fit for simulating arbitrary price levels.
- With constant coefficients it is consistent with utility maximisation only in very restrictive cases (Cobb-Douglas type).

**CES and nested CES** [textbook, not re-verified]
- For a CES aggregator, e_ii = −σ + (σ − 1) s_i, where s_i is the expenditure share. The cross elasticity is (σ − 1) s_j... in Marshallian terms with unit income elasticity.
- All income elasticities equal 1 (homothetic). There are no luxuries and no subsistence.
- Nested CES gives within-nest substitution σ_in > between-nest σ_out. It is suitable for wheat↔barley (the current σ=2), fine↔coarse cloth, and pepper↔other spices.
- There is no finite choke price: q → 0 asymptotically as p → ∞. Spending on the good also → 0 if σ > 1, so there is a natural "brake".
- **Non-homothetic CES** (Comin, Lashkari & Mestieri 2021, Econometrica) gives each good a constant income-elasticity parameter while keeping a CES price structure. It is globally regular and well suited to a sectoral ABM. Exact form and properties: doğrulanmadı in this session.

**PIGLOG / Gorman aggregation** [textbook, not re-verified]
- Gorman polar form (indirect utility linear in income with identical slopes) is the condition for exact aggregation to a representative consumer. It means linear Engel curves with a common slope across consumers.
- PIGLOG (AIDS, translog) allows aggregation with a distribution-dependent income term: "representative" log income = mean x adjusted by an entropy/inequality index (Muellbauer 1975/76).
- Lewbel and Gorman showed that exactly aggregable demand systems have rank ≤ 3. QUAIDS sits at the maximum.

**Hildenbrand on aggregation** [fetched summaries: [Econometrica 1983](https://econometricsociety.org/publications/econometrica/1983/07/01/law-demand); [Nuffield WP](https://www.nuffield.ox.ac.uk/economics/Papers/2002/w18/hlp12.pdf)]
- Hildenbrand, "On the 'Law of Demand'", Econometrica 51(4):997-1020, 1983. Market demand is defined by integrating an individual demand function over an exogenous income distribution.
- If all households share the same demand function and the income density is decreasing, the mean income-effect matrix is positive semi-definite, and so all partial market demand curves slope down. The writer should verify the exact theorem conditions in the article.
- Follow-ups are Hildenbrand, *Market Demand* (1994); Chiappori (1985); Grandmont (1987, preference heterogeneity); and Härdle, Hildenbrand & Jerison (1991, empirical tests).

### Inferences
- The current engine's γ=0 goods (wine, coarse cloth, fine cloth, pepper) have exactly unit-elastic demand by construction. Spending on each is a fixed fraction β_i of supernumerary income, whatever the price. So when supply is scarce, the price rises until spending/quantity clears, with no ceiling: P = β_i·Y_super / Q_supply. This is a structural property of LES, not a calibration issue.
- Any system with shares linear in ln p (AIDS, QUAIDS, EASI) can be locally right but needs truncation at extreme prices. For a game with harvest failures and spikes of ×5 to ×10, this argues for systems that are globally regular by construction: CES or non-homothetic CES, logit or discrete choice, Stone-Geary with explicit rationing.
- A CES "upper tier" over discretionary goods with σ>1 automatically gives elastic demand at high prices. An outside good / savings option gives a real brake.

### Gaps
- I did not re-verify the exact AIDS/QUAIDS elasticity formulas or the Gorman-Lewbel rank theorem against the original papers in this session.
- Comin-Lashkari-Mestieri non-homothetic CES: not fetched. Check the functional form before adopting it.

## 2. Discrete-choice / random-utility demand and reservation-price aggregation

### Takeaway
Aggregate demand curves with choke prices emerge naturally from heterogeneous individual reservation prices: D(p) = N·[1 − F(p)], with elasticity = −p·f(p)/[1 − F(p)] (a hazard rate). This elasticity rises in absolute value as price rises, so demand becomes elastic at high prices and hits zero at the top of the support. Logit and nested logit with an "outside good" give the same qualitative behaviour smoothly and cheaply, and Anderson–de Palma–Thisse show that a CES representative consumer is equivalent to a logit population.

### Cited Findings
- Anderson, de Palma & Thisse, *Discrete Choice Theory of Product Differentiation* (MIT Press 1992), show that the CES representative consumer can be derived by aggregating logit (log-price) choices of heterogeneous consumers, and linear demand from uniformly distributed reservation prices [textbook, not re-verified].
- Logit with an outside good [textbook, not re-verified; Berry 1994; BLP 1995]:
  - s_j = exp(δ_j − α p_j) / (1 + Σ_k exp(δ_k − α p_k)).
  - Own-price elasticity is −α p_j (1 − s_j). It grows linearly with price, so demand becomes elastic at high prices.
  - Substitution follows IIA (proportional to shares).
  - Nested logit relaxes IIA within nests. Here those nests would be cloth grades, grains and spices.
  - Mixed logit / BLP add random coefficients on price, for example α_i tied to income: richer agents are less price-sensitive.
- Unit-demand reservation-price model [textbook / standard IO]:
  - Each consumer buys 1 unit if v_i ≥ p.
  - A uniform v gives linear demand with choke price v_max.
  - A log-normal v gives log-normal-cdf demand.
  - Income heterogeneity enters through v_i = g(income_i).
- Hildenbrand's (1983) framework of integrating over an income distribution is the general tool for building class-level demand from within-class heterogeneity — [Econometrica](https://econometricsociety.org/publications/econometrica/1983/07/01/law-demand).

### Inferences
- For a daily ABM with 3 classes × 20 ports, discrete choice need not be simulated per individual. A closed-form class-level curve can be used instead. One example: within-class reservation prices v ~ LogNormal(μ_class, σ) scaled by income. Demand is then N_class·[1 − Φ((ln p − μ)/σ)] units per period for semi-durables and luxuries (pepper, fine cloth, wine above the subsistence level). This gives a choke price and rising elasticity with no extra state.
- An outside option (save / hoard coin / postpone purchase) in a logit or CES upper tier is the cleanest "demand brake". It also links naturally to the missing savings/credit mechanism.
- Splitting each class into a few income quantiles (for example a Pareto or log-normal within class) is cheap. Under Hildenbrand-type conditions it produces downward-sloping, smooth aggregate demand even if the individual rule is kinky (choke prices, threshold purchases).

### Gaps
- I did not fetch Anderson–de Palma–Thisse or BLP texts in this session. The equivalence result is quoted from background knowledge.

## 3. Engel curves and empirical income and price elasticities in poor / pre-industrial-like economies

### Takeaway
Food income elasticity in low-income countries is about 0.78, against about 0.5 in high-income countries. Staples (cereals, oils) are near 0.5 in poor countries and near 0 in rich ones. Staple own-price elasticities in poor settings are typically −0.3 to −0.7. Historical grain demand is debated at "King's law" ≈ −0.4 (Fogel −0.2, Persson ≈ −0.6). The engine's aggregate grain elasticity of −0.38 is inside the historically plausible band.

### Cited Findings
- USDA ERS TB-1904 (Seale, Regmi & Bernstein 2003) covers 114 countries with 1996 ICP data and a two-stage cross-country system (9 broad categories, 8 food subcategories). Low-income countries are more responsive to income and food-price changes. Breads and cereals are 27% of the food budget in low-income countries against 12% in wealthier ones — [ERS](https://ers.usda.gov/publications/47430); [AgEcon PDF (403 to fetcher)](https://ageconsearch.umn.edu/record/33580/files/tb031904.pdf).
- TB-1929 (Muhammad, Seale, Meade & Regmi 2011) covers 144 countries with 2005 ICP data. Food income elasticity averages 0.78 in low-income countries against 0.50 in high-income ones. The income elasticity of cereals and of vegetable oils & fats averages >0.5 in low-income and <0.1 in high-income countries. Meat and dairy respond more than staples. Examples given are DR Congo and Ethiopia against the US, Canada and Germany — [ERS Amber Waves 2011 (fetched)](https://www.ers.usda.gov/amber-waves/2011/september/low-income-countries); [TB-1929 PDF](https://ageconsearch.umn.edu/record/120252/files/7637_tb1929.pdf).
- A newer edition, TB-1971 (2025), uses 2017 ICP data — [ERS PDF](https://ers.usda.gov/media/9146/tb-1971.pdf). Not fetched; its table values doğrulanmadı.
- Deaton (1997, *Analysis of Household Surveys*), as reproduced by a WFP manual, gives own-price elasticities of jowar (sorghum) −0.29, rice −0.67 and wheat −1.12. The table is labelled rural Maharashtra, but the note also mentions Pakistan 1984-85, so the attribution is unclear — [WFP doc](https://docs.wfp.org/stellent/groups/public/documents/manual_guide_proced/wfp187903.pdf). Pattern: the cheapest coarse grain is least elastic, and the "superior" grain (wheat in Maharashtra) is most elastic. That is a quality-ladder effect.
- Deaton (1988, AER) notes that unit values reflect quality choice and so are imperfect price proxies. Consumers trade down in quality when prices rise — [Princeton PDF](https://www.princeton.edu/~deaton/downloads/Quality_Quantity_and_Spatial_Variation_in_Price.pdf).
- Historical grain elasticity:
  - "King's law": elasticity of demand for basic foodstuffs ≈ −0.4.
  - Uebele, Grünebaum & Kopsidis (Saxony 1790–1830) confirm about −0.4. They reject Fogel's (1989) −0.2 as implausibly low, and say Persson's (1999) ≈ −0.6 can be reproduced only under simplifying assumptions — [Münster PDF](https://epflicht.ulb.uni-muenster.de/download/pdf/465462).
  - Barquín (2005, Revista de Historia Económica 23(2)) applies an improved Fogel method to Western European premodern data and "confirms Persson's estimate" — [RePEc](https://ideas.repec.org/a/cup/reveco/v23y2005i02p241-267_01.html).
  - **Conflict**: the Saxony study supports −0.4, while Barquín supports Persson's higher value.
- Persson, *Grain Markets in Europe 1500–1900* (CUP 1999), Table 3.2 lists grain elasticity estimates for Europe in the 16th–19th centuries — [IDEAS](https://ideas.repec.org/b/cup/cbooks/9780521023887.html). The −0.6 figure is known only second-hand.
- Danière (1958, JEH) argued that bread demand in late-18th-c. France was elastic over the relevant range. This contradicted the inelasticity premise of both Labrousse and Landes — [Cambridge](https://www.cambridge.org/core/journals/journal-of-economic-history/article/feudal-incomes-and-demand-elasticity-for-bread-in-late-eighteenthcentury-france/1E9B043D75DEB65D7742B445A7E12BF5).
- Engel's law (the food share falls with income) and Working–Leser Engel curves (w_i = a + b ln x) are the empirical basis of PIGLOG/AIDS [textbook, not re-verified].

### Inferences
- Rough target bands for poor 16th-c. urban consumers. These are inferred from the modern low-income evidence above plus history and are **not** directly measured:

  | Good | Income elasticity | Own-price elasticity |
  |---|---|---|
  | Bread grain (aggregate) | ~0.3–0.6 | −0.3 to −0.6 |
  | Coarse grain (barley/millet) | low, possibly <0 for richer classes (inferior) | ~−0.3 |
  | Superior grain | — | can be ≈ −1 for the poor |
  | Edible oil | ~0.5–0.8 | −0.4 to −0.8 |
  | Wine | ~1 | ~−0.5 to −1 |
  | Coarse cloth | ~1 | ~−0.5 to −1 short run |
  | Fine cloth, pepper/spices | >1 (luxury) | elastic (|e|>1) |

- Values for wine, clothing and spice in poor countries were not directly verified in this session (see Gaps).

### Gaps
- I could not fetch the TB-1904 or TB-1929 appendix tables (403), so there are no country-level numbers for clothing/footwear, beverages & tobacco, or fats & oils price elasticities.
- Clements & Selvanathan (e.g. "Clements, Wu & Zhang 2006" and Selvanathan's cross-country Rotterdam work): not fetched. Their well-known regularity, that the income-flexibility (Frisch) parameter is about −0.5 and price elasticities are roughly proportional to income elasticities, is doğrulanmadı here.
- Timmer, Falcon & Pearson (1983, *Food Policy Analysis*) staple elasticity tables: not fetched.
- Direct pre-industrial estimates for wine, oil, cloth or pepper demand elasticity: none found.

## 4. Durable and semi-durable goods (clothing)

### Takeaway
Clothing should be modelled as a stock, not a flow. In the stock-adjustment (state-adjustment) model of Houthakker & Taylor, purchases depend on income and price relative to a depreciating stock. Short-run purchase elasticities therefore exceed long-run consumption elasticities for durables, and purchases are postponed in income or price shocks. This gives a natural, historically grounded demand brake for cloth.

### Cited Findings
- Houthakker (1965, Econometrica, "New evidence on demand elasticities"): short- and long-run effects differ substantially, so an elasticity is meaningful only once the adjustment period is specified — [Econometric Society](https://www.econometricsociety.org/publications/econometrica/1965/04/01/new-evidence-demand-elasticities).
- Houthakker & Taylor (1970, *Consumer Demand in the United States, 1929–1970*, 2nd ed.) is the dynamic "state adjustment" model [textbook, not re-verified]:
  - q_t = α + β S_t + γ x_t + η p_t, with the stock evolving as dS/dt = q − δS.
  - β < 0 for durables ("inventory" effect), so short-run response > long-run.
  - β > 0 for habit-forming goods ("habit" effect), so long-run response > short-run.
  - A follow-up model by Comanor & Wilson extends it with advertising — [Stanford GSB](https://www.gsb.stanford.edu/faculty-research/working-papers/advertising-distribution-consumer-demand).
- Stone & Rowe (1957, 1960) on durable-goods stock adjustment, and (S,s) replacement models (Grossman & Laroque 1990; Caballero 1993): purchases are lumpy and triggered when the stock falls below a threshold. Aggregation smooths this but amplifies demand swings in response to income shocks [textbook, not re-verified].
- Clothing-specific H-T elasticity values: not found in this session.

### Inferences
- Suggested mechanism for cloth: each class has a cloth stock per capita, S, depreciating at δ. With wool garments lasting several years, δ ≈ 0.2–0.5/yr; this figure is doğrulanmadı and needs historical sourcing.
  - Desired stock is S* = f(income, price, status).
  - Daily purchase rate = max(0, κ (S* − S) + δ S).
  - Under a food-price shock, the replacement rate κ falls (postponement), which gives Labrousse-type crowding out of textiles.
  - This makes the cloth price elastic in the short run, with an implicit choke: if p is high, purchases can drop to ~0 for months while stocks run down.
- The habit form (β>0) may suit wine and pepper (taste persistence), but this is a Claude inference.

### Gaps
- Numeric short- versus long-run clothing elasticities (Houthakker-Taylor tables): not retrieved.
- Historical lifespans and depreciation of 16th-c. woollens: not researched here.

## 5. Substitution between grains and quality grades; Giffen behaviour

### Takeaway
Under subsistence stress, poor households substitute toward the cheapest calorie source and trade down in quality. Jensen & Miller (2008) found real Giffen behaviour for rice in Hunan among "poor but not the poorest" households, with an inverted-U in elasticity by staple calorie share. Elasticity therefore depends nonlinearly on how close a household is to subsistence. A single CES σ for wheat↔barley misses this. A calorie-constrained or Stone-Geary-with-calorie-floor formulation captures it.

### Cited Findings
All from Jensen & Miller, "Giffen Behavior and Subsistence Consumption", AER 98(4):1553-77, 2008 — [author PDF (fetched)](https://nmiller.web.illinois.edu/documents/research/giffen_subsistence.pdf); [RePEc](https://ideas.repec.org/a/aea/aecrev/v98y2008i4p1553-77.html):
- **Design**: randomized vouchers of 0.10, 0.20 or 0.30 yuan off each jin (500g) of rice (Hunan) or wheat flour (Gansu) for five months. Pre-intervention prices were 1.2 yuan/jin for rice and 1.04 yuan/jin for flour, so the price cuts were about 8–29%.
- **Diet**: rice was 330g per person per day and 64% of calories in Hunan. Wheat was 69% of calories in Gansu. All cereals together were 72% (Hunan) and 77% (Gansu) of calories, and edible oils were about 13% of calories in both.
- **Cheapest calories**: rice gave 1399 cal/yuan in Hunan and wheat 1655 cal/yuan in Gansu, the cheapest calorie sources in each province.
- **Theory**: three zones.
  - In the "standard" zone, consumers trade calories against taste normally.
  - In the "subsistence" zone, the staple is Giffen. A price rise cuts real income, and the household drops meat to keep calories, which raises staple quantity.
  - In the "calorie-deprived" zone, consumers maximize calories (iso-calorie indifference curves) and demand slopes down again.
- **Hunan rice, full sample**: elasticity +0.22, not significant (p = 0.14).
- **Hunan rice, initial staple calorie share (ISCS) < 0.80**: +0.45 (significant).
- **Hunan rice, ISCS > 0.80** (most deprived): about −0.56, normal downward slope.
- **Restricting to 0.60 ≤ ISCS < 0.80**: the point estimate rises to 0.64.
- **Nonparametric curve**: inverted U in ISCS. The Giffen range of point estimates is ISCS 0.53–0.84. The peak elasticity is ≈ 0.85 at ISCS 0.70, and the elasticity turns negative at ISCS ≈ 0.80. That threshold is close to the ISCS of a minimum-cost nutritionally adequate diet, which is 0.79–0.86 in Hunan.
- **Gansu wheat**: weaker evidence and not significant. The Giffen range is lower and narrower; the text gives about 0.40–0.60, which seems to be the ISCS window, though the source is ambiguous to the fetcher.
- **Indonesia 1997/98**: the mean rice price rose almost 200%, where households spent about 30% of the budget on rice. This is cited as the motivating setting.
- **Slutsky decomposition** (in the paper): ε_p = ε_ph − b·ε_w. A Giffen effect needs a large budget share b on an inferior good.

From Deaton's quality work:
- Quality substitution means that when prices rise, households switch to cheaper varieties within a category — [Deaton 1988](https://www.princeton.edu/~deaton/downloads/Quality_Quantity_and_Spatial_Variation_in_Price.pdf).
- The Maharashtra numbers above (jowar −0.29 vs wheat −1.12) show the ladder — [WFP](https://docs.wfp.org/stellent/groups/public/documents/manual_guide_proced/wfp187903.pdf).

### Inferences
- For the game, the barley/wheat nest should not be plain CES. Better: minimise cost subject to a calorie floor for the poor class (Stone-Geary γ expressed in calories, not in wheat units), then allocate the remaining budget by taste. This yields:
  - (a) trading down to barley when wheat is dear;
  - (b) possible Giffen-like rises in barley demand when barley's price rises, for the poor near subsistence;
  - (c) normal behaviour for rich classes.

  All three emerge from structure rather than tuning, which fits the project's "natural emergence" principle.
- Fine↔coarse cloth should be modelled as a quality ladder within a "cloth" nest. Middle-class agents trade down from fine to coarse when incomes fall or prices rise.
- Pepper↔other spices (ginger, cinnamon, cloves): a within-nest σ>1 gives substitution. There is no empirical σ for spices; doğrulanmadı.

### Gaps
- Jensen-Miller Gansu numbers: the exact table values were not extracted cleanly.
- Empirical wheat↔barley cross-price elasticities in premodern Europe: none found.

## 6. Behaviour under subsistence stress (Labrousse; minimum-subsistence models)

### Takeaway
Labrousse's "crise d'ancien type" is a harvest failure that raises grain prices. Because bread demand was thought inelastic, spending on bread crowds out demand for manufactures (textiles), which spreads the crisis to urban industry. Stone-Geary subsistence produces this mechanically: supernumerary income x − Σpγ collapses when p_grain jumps. But the premise of inelastic bread demand has been contested (Danière 1958).

### Cited Findings
- Labrousse, *La crise de l'économie française à la fin de l'Ancien Régime* (1944) formulated the short-cycle, "ancien type" food-driven crisis. Later French historiography refers to "économie des blés et des textiles" — [Menant, Crises de subsistance (PDF)](https://www.histoire.ens.psl.eu/IMG/file/Menant/Menant,%20Crisis%20de%20subsistencia%20(2007),%20fran%C3%A7ais.pdf); [Labrousse text (Paris 1)](https://cours.univ-paris1.fr/pluginfile.php/2449307/mod_resource/content/1/La_crise_de_l%C3%A9conomie_fran%C3%A7aise_%5B...%5DLabrousse_Ernest_bpt6k33627749-4.pdf).
- Bread demand as price-inelastic "had wide currency"; Danière (1958) argued that bread and grain demand should be elastic over the relevant region. This contradicts the inelasticity assumption that underlies both Labrousse's theory and Landes's criticism of it. Landes noted that the urban proletariat's situation is not discussed in Labrousse's main works — [Cambridge JEH, Danière 1958](https://www.cambridge.org/core/journals/journal-of-economic-history/article/feudal-incomes-and-demand-elasticity-for-bread-in-late-eighteenthcentury-france/1E9B043D75DEB65D7742B445A7E12BF5); [Landes reply](https://resolve.cambridge.org/core/journals/journal-of-economic-history/article/reply-to-mr-daniere-and-some-reflections-on-the-significance-of-the-debate/6B93D17F62D7C1E732D6CCF365445680).
- The explicit textile-crowding-out passage was not found in an accessible source in this session.
- The minimum-subsistence mechanism in Jensen & Miller (calorie floor, then zones) is the micro-foundation of the same phenomenon — [author PDF](https://nmiller.web.illinois.edu/documents/research/giffen_subsistence.pdf).

### Inferences
- The current LES already has crowding out for the four γ=0 goods: their spending is β_i·(x − p_g γ_g − p_o γ_o), which falls when grain or oil prices rise. What is missing is (a) a floor and rationing rule when x < Σpγ, and (b) postponable cloth purchases (stock model, section 4), which would make the textile collapse sharper and more realistic than a proportional cut.
- When x < Σpγ (famine), sensible rules are:
  - spend everything on calories, with the cheapest calories first;
  - draw down savings, borrow, or receive charity/annona;
  - otherwise let mortality or migration respond. That last option is a design choice, not a research finding.

### Gaps
- Quantitative evidence on how much textile demand fell in subsistence crises (for example 1590s Italy) was not researched in this session.

## 7. Recommendations for an ABM with daily per-class demand in ~20 ports

### Takeaway
Use a two-tier, globally regular structure. Tier 1 is Stone-Geary subsistence in calories, plus minimal clothing replacement. Tier 2 allocates supernumerary income across discretionary goods with a non-homothetic CES (or logit) that includes an outside good, savings. Cloth is a depreciating stock with postponable replacement. Within-class income heterogeneity (a few quantiles) or log-normal reservation prices give smooth choke prices. Avoid AIDS, QUAIDS and EASI as runtime engines: their extreme-price regularity is poor. Use them, if at all, only as a calibration target or diagnostic.

### Cited Findings
(These rest on the properties cited in sections 1–6.)
- LES with γ≥0 cannot give |e|>1, and γ=0 gives e = −1 (section 1, textbook).
- AIDS/QUAIDS/EASI are flexible but not globally regular (section 1; BBL 1997 — [RePEc](https://ideas.repec.org/a/tpr/restat/v79y1997i4p527-539.html); Lewbel-Pendakur 2009 — [RePEc](https://econpapers.repec.org/RePEc:aea:aecrev:v:99:y:2009:i:3:p:827-63)).
- Hildenbrand-style income-distribution aggregation guarantees downward-sloping market demand under a decreasing income density — [Econometrica](https://econometricsociety.org/publications/econometrica/1983/07/01/law-demand).
- Calorie-floor behaviour (trading down, Giffen zone) is empirically documented — [Jensen & Miller](https://nmiller.web.illinois.edu/documents/research/giffen_subsistence.pdf).
- Durables: short-run ≠ long-run elasticity — [Houthakker 1965](https://www.econometricsociety.org/publications/econometrica/1965/04/01/new-evidence-demand-elasticities).
- Calibration targets: aggregate grain elasticity about −0.4 (King's law) to −0.6 (Persson) — [Münster PDF](https://epflicht.ulb.uni-muenster.de/download/pdf/465462); [Barquín](https://ideas.repec.org/a/cup/reveco/v23y2005i02p241-267_01.html). Food income elasticity for the poor about 0.7–0.8; staples about 0.5 — [ERS](https://www.ers.usda.gov/amber-waves/2011/september/low-income-countries).

### Inferences
Concrete candidate architecture. All of this is Claude's proposal, not established practice.

1. **Calorie subsistence tier** (per class, per port):
   - Minimise cost of γ_cal calories over wheat, barley and oil (oil is also a calorie source: about 13% of calories in the J&M sample).
   - Add a taste premium for wheat that rises with class income.
   - The result is trading down plus Giffen-zone behaviour, with no tuning.
   - If x < cost(γ_cal): spend all, draw savings or credit, and register "distress" (hook for unrest, mortality or migration).
2. **Discretionary tier**:
   - Supernumerary money s = x − subsistence cost − stock-replacement spending.
   - Allocate s across {wine, coarse cloth top-up, fine cloth, pepper/spices, SAVINGS} with a CES (σ≈1.5–3, needs calibration) or a non-homothetic CES with class-specific income-elasticity parameters, so fine cloth and pepper are luxuries (η>1).
   - Savings as an outside good gives a demand brake: as prices rise, money flows to savings instead of driving prices to infinity.
   - With σ>1, own-price elasticities are >1 in absolute value for small-share goods (e_ii ≈ −σ).
   - Nest fine↔coarse cloth, pepper↔other spices, and wheat↔barley in the subsistence tier.
3. **Cloth as stock**:
   - Per-class per-capita stock S with depreciation δ and target S*(income, price).
   - Purchases = max(0, κ(S* − S) + δS), with κ cut under income stress.
   - This gives postponement, Labrousse crowding out, a short-run elastic response and an implicit choke.
4. **Choke prices and heterogeneity**:
   - Represent each class as 3–5 income quantiles (for example log-normal within class), so 9–15 sub-agents per port.
   - Or use log-normal reservation prices for unit-demand luxuries: D = N[1 − Φ((ln p − μ)/σ)].
   - Cost: about 20 ports × 15 sub-agents × 6–8 goods per day is trivial computationally.
5. **Validation targets**: aggregate grain −0.4 to −0.6; food share falling with class income (Engel); luxury η>1 for fine cloth and pepper; |e|>1 for pepper and fine cloth; cloth purchases falling sharply in grain-price spikes.
6. **Do not** use AIDS/QUAIDS/EASI at runtime. Their shares go negative under the ×5 price spikes the game must survive. They can be estimated offline on simulated data as a diagnostic, to check that emergent elasticities are realistic.

Provenance note (project rule 7d): the architecture above is a "Claude ekledi" proposal. Only the component properties are literature-based.

### Gaps
- σ for the discretionary tier and δ for cloth have no historical source yet.
- Non-homothetic CES functional form not verified in this session.
- No empirical premodern elasticity found for wine, pepper or cloth.
