"""K-041 firm capital summary (storers and producer pools) for M-series runs.

Usage (repo root): python3 core/tools/an_firm.py NAME [NAME ...]   # reads experiments/out/m2/NAME_{0..5}.json
firm_log rows: [day, storers, broke storers, storer entries, storer exits, storer cash,
                money into pools (working capital), money into pool capacity, pool capacity value]
"""
import json, sys, statistics as st, pathlib

ROOT = pathlib.Path(__file__).resolve().parents[2]


def load(n, s):
    return json.load(open(ROOT / f'experiments/out/m2/{n}_{s}.json'))


for n in sys.argv[1:]:
    agg, n0, n1, broke, ent, ex, cash0, cash1, wc, cap, capv0, capv1, src, sink = ([] for _ in range(14))
    for s in range(6):
        d = load(n, s)
        agg.append(d['agg'])
        led = d['ledger']
        src.append(led['money_in'].get('firm_entry', 0.0))
        sink.append(led['money_out'].get('firm_exit', 0.0))
        fl = [r for r in d.get('firm_log', []) if r[0] >= d['t0']]
        if not fl:
            continue
        yrs = len(fl) / 12
        n0.append(fl[0][1]); n1.append(fl[-1][1])
        broke.append(sum(r[2] for r in fl) / yrs)
        ent.append(sum(r[3] for r in fl) / yrs); ex.append(sum(r[4] for r in fl) / yrs)
        cash0.append(fl[0][5]); cash1.append(fl[-1][5])
        wc.append(sum(r[6] for r in fl) / yrs); cap.append(sum(r[7] for r in fl) / yrs)
        capv0.append(fl[0][8]); capv1.append(fl[-1][8])
    m = st.median
    print(f'== {n}: return (agg) median {m(agg):.3f}  [{min(agg):.3f}, {max(agg):.3f}]')
    if n0:
        print(f'  storers: start {m(n0):.0f} -> end {m(n1):.0f}; per year: broke {m(broke):.1f}, '
              f'entries {m(ent):.1f}, exits {m(ex):.1f}')
        print(f'  storer cash: start {m(cash0)/1e6:.2f}M -> end {m(cash1)/1e6:.2f}M')
        print(f'  pools per year: working capital in {m(wc)/1e6:.2f}M, capacity bought {m(cap)/1e6:.2f}M; '
              f'capacity value {m(capv0)/1e6:.2f}M -> {m(capv1)/1e6:.2f}M')
        print(f'  ledger (whole run incl. warm-up years after snapshot): firm_entry {m(src)/1e6:.2f}M, '
              f'firm_exit {m(sink)/1e6:.2f}M')
