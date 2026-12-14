"""AT-C closed money circuit summary. Usage (repo root): python3 core/tools/an_circuit.py NAME [NAME ...]

circuit_log rows (monthly): [day, household purses (port order), capital pools (port order)]
Prints per run (median over seeds): purses and pools at the start / middle / end of the run, the share of all
household money held by the 3 richest ports at the end, and the net money that still enters from outside per year.
"""
import json, sys, statistics as st, pathlib

ROOT = pathlib.Path(__file__).resolve().parents[2]
CIRCUIT = {'hh_income', 'cap_income', 'hh_spend', 'cap_draw', 'circuit_init', 'urban_consumers',
           'firm_entry', 'shop_entry', 'from_investors'}

for n in sys.argv[1:]:
    rows = []
    for s in range(6):
        p = ROOT / f'experiments/out/m2/{n}_{s}.json'
        if not p.exists():
            continue
        d = json.load(open(p))
        log = [r for r in d.get('circuit_log', []) if r[0] >= d['t0']]
        if not log:
            continue
        k = (len(log[0]) - 1) // 2
        hh = [sum(r[1:1 + k]) for r in log]
        cap = [sum(r[1 + k:]) for r in log]
        end = sorted(log[-1][1:1 + k], reverse=True)
        led = d['ledger']
        yr = 365.0 / (d['t0'] + 3650)
        outside = sum(v for kk, v in led['money_in'].items() if kk not in CIRCUIT) * yr
        leaves = led['money_out'].get('import', 0.0) * yr
        rows.append((hh[0], hh[len(hh) // 2], hh[-1], cap[0], cap[len(cap) // 2], cap[-1],
                     sum(end[:3]) / max(sum(end), 1.0), outside, leaves))
    if not rows:
        print(f'{n}: no circuit_log')
        continue
    m = lambda i: st.median(r[i] for r in rows)
    print(f'{n}: purses {m(0) / 1e6:.1f}M -> {m(1) / 1e6:.1f}M -> {m(2) / 1e6:.1f}M | pools {m(3) / 1e6:.1f}M -> '
          f'{m(4) / 1e6:.1f}M -> {m(5) / 1e6:.1f}M | top-3 ports hold {m(6):.0%} of purses | outside money in '
          f'{m(7) / 1e6:.2f}M/yr, out (imports) {m(8) / 1e6:.2f}M/yr')
