"""AT criteria summary (supply-demand test series). Usage (repo root):
    python3 core/tools/an_at.py NAME [NAME ...]     # reads experiments/out/m2/NAME_{0..5}.json

Criteria (written before the runs, docs/experiments/AT.md):
  K1 price tail: share of market-months above 3x reference, p99, max (px_log: monthly kapan price / reference)
  K2 price level: median price / reference per good
  K3 grain dearth peaks: wheat/barley p99 and max (history: peaks ~1.6-2.75x normal)
  K4 money: outside money in (shop_entry, firm_entry) and out (shop_exit, firm_exit), per year, vs consumer spending
  K5 merchants: aggregate return (target ~8%), fleet at the end
  K6 trade mix: share of carried value by good (flows, valued at reference prices), Herfindahl index
  K7 consumption per year by good (ledger, whole run incl. warm-up; compare between configs only)
"""
import json, sys, math, statistics as st, pathlib, collections

ROOT = pathlib.Path(__file__).resolve().parents[2]
REF = {'WHT': 100, 'BRL': 60, 'OIL': 150, 'WIN': 80, 'WOL': 10, 'ALM': 50, 'PEP': 400, 'CLC': 22, 'CLF': 60}
GOODS = ['WHT', 'BRL', 'OIL', 'WIN', 'CLC', 'CLF', 'PEP', 'WOL', 'ALM']


def q(v, f):
    v = sorted(v)
    return v[int(f * (len(v) - 1))] if v else float('nan')


def summarize(n):
    px = collections.defaultdict(list)
    agg, fleet, mix, money, cons = [], [], [], [], []
    for s in range(6):
        p = ROOT / f'experiments/out/m2/{n}_{s}.json'
        if not p.exists():
            continue
        d = json.load(open(p))
        keys = d['market_keys']
        for row in d['px_log']:
            for mi, x in enumerate(row):
                if isinstance(x, (int, float)) and not math.isnan(x):
                    px[keys[mi][1]].append(x)
                    px['ALL'].append(x)
        agg.append(d['agg'])
        fleet.append(d['fleet'][-1] if isinstance(d['fleet'], list) else d['fleet'])
        val = collections.Counter()
        for r in d['flows']:
            if r[0] * 365 >= 0:
                val[r[3]] += r[4] * REF[r[3]]
        tot = sum(val.values()) or 1.0
        mix.append({g: val[g] / tot for g in GOODS})
        led = d['ledger']
        days = d['t0'] + 3650
        mi_, mo = led['money_in'], led['money_out']
        yr = 365.0 / days
        money.append({
            'in': (mi_.get('shop_entry', 0) + mi_.get('firm_entry', 0)) * yr,
            'out': (mo.get('shop_exit', 0) + mo.get('firm_exit', 0)) * yr,
            'cons': mi_.get('urban_consumers', 0) * yr,
        })
        cons.append({g: led['goods_out'].get(f'{g}|consumption', 0) * yr for g in GOODS})
    if not agg:
        return None
    m = st.median
    return {'px': px, 'agg': agg, 'fleet': fleet, 'mix': {g: m([x[g] for x in mix]) for g in GOODS},
            'money': {k: m([x[k] for x in money]) for k in ['in', 'out', 'cons']},
            'cons': {g: m([x[g] for x in cons]) for g in GOODS}, 'seeds': len(agg)}


res = {n: summarize(n) for n in sys.argv[1:]}
res = {n: r for n, r in res.items() if r}
names = list(res)
print('K1-K3 price / reference: median | p99 | max | >3x share (market-months)')
for g in GOODS + ['ALL']:
    line = f'{g:4s}'
    for n in names:
        v = res[n]['px'].get(g, [])
        if not v:
            line += f' | {n}: -'
            continue
        line += f' | {n}: {q(v, .5):5.2f} {q(v, .99):7.2f} {max(v):9.1f} {sum(1 for x in v if x > 3) / len(v):5.1%}'
    print(line)
print('\nK4-K5 (medians over seeds)')
for n in names:
    r = res[n]
    mo = r['money']
    print(f'{n:8s} seeds {r["seeds"]} | return {st.median(r["agg"]):.3f} [{min(r["agg"]):.3f}, {max(r["agg"]):.3f}]'
          f' | fleet {st.median(r["fleet"]):.0f} | outside money/yr in {mo["in"] / 1e6:.1f}M out {mo["out"] / 1e6:.1f}M'
          f' (consumer spending {mo["cons"] / 1e6:.0f}M)')
print('\nK6 trade mix (share of carried value at reference prices) and HHI')
print('         ' + ' '.join(f'{g:>5s}' for g in GOODS) + '   HHI')
for n in names:
    mx = res[n]['mix']
    print(f'{n:8s} ' + ' '.join(f'{mx[g]:5.1%}' for g in GOODS) + f'  {sum(v * v for v in mx.values()):.3f}')
print('\nK7 consumption per year (thousand units)')
print('         ' + ' '.join(f'{g:>7s}' for g in GOODS))
for n in names:
    c = res[n]['cons']
    print(f'{n:8s} ' + ' '.join(f'{c[g] / 1e3:7.0f}' for g in GOODS))
