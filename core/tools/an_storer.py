"""AT storer diagnosis: why do storers lose money? Usage (repo root):
    python3 core/tools/an_storer.py NAME     # reads experiments/out/m2/NAME_{0..5}.json

storer_exit_log rows: [day, market, born, cap0, cash, stock value, bought qty, bought money, sold qty,
                       sold money (net of fee), spoiled qty, owner draw, broke 0/1]
storer_entry_log rows: [day, market, kapan price, usual price, one-off gain, convinced share]
Only storers that left after the snapshot are counted (born may be before it).
"""
import json, sys, statistics as st, pathlib, collections

ROOT = pathlib.Path(__file__).resolve().parents[2]
n = sys.argv[1]
rows, ents, keys = [], [], None
for s in range(6):
    p = ROOT / f'experiments/out/m2/{n}_{s}.json'
    if not p.exists():
        continue
    d = json.load(open(p))
    keys = d['market_keys']
    rows += [r + [s] for r in d.get('storer_exit_log', []) if r[0] >= d['t0']]
    ents += [r for r in d.get('storer_entry_log', []) if r[0] >= d['t0']]
if not rows:
    sys.exit(f'{n}: no storer_exit_log')
m = st.median


def life(r):
    day, mi, born, cap0, cash, stockv, bq, bv, sq, sv, spq, drawn, broke = r[:13]
    end = cash + stockv + drawn
    return {
        'good': keys[int(mi)][1], 'age_m': (day - born) / 30.4, 'ret': end / cap0 - 1 if cap0 > 0 else float('nan'),
        'buy_px': bv / bq if bq > 0 else float('nan'), 'sell_px': sv / sq if sq > 0 else float('nan'),
        'turn': bv / cap0 if cap0 > 0 else 0.0, 'spoil': spq / bq if bq > 0 else 0.0,
        'draw': drawn / cap0 if cap0 > 0 else 0.0, 'broke': broke, 'never_bought': bq <= 0,
    }


L = [life(r) for r in rows]
print(f'{n}: {len(L)} storer exits after the snapshot (6 seeds), {len(ents)} entries')
print(f'  lifetime: median age {m([x["age_m"] for x in L]):.1f} months; median lifetime return '
      f'{m([x["ret"] for x in L]):+.1%}; share with return < 0: {sum(x["ret"] < 0 for x in L) / len(L):.0%}; '
      f'broke {sum(x["broke"] for x in L) / len(L):.0%}; never bought {sum(x["never_bought"] for x in L) / len(L):.0%}')
print('  by good: exits | median age m | median return | buy px | sell px | sell/buy | capital turned | spoiled/bought | owner draw/cap0')
by = collections.defaultdict(list)
for x in L:
    by[x['good']].append(x)
for g, v in sorted(by.items(), key=lambda kv: -len(kv[1])):
    bp = [x['buy_px'] for x in v if x['buy_px'] == x['buy_px']]
    sp = [x['sell_px'] for x in v if x['sell_px'] == x['sell_px']]
    sb = [x['sell_px'] / x['buy_px'] for x in v if x['sell_px'] == x['sell_px'] and x['buy_px'] == x['buy_px']]
    print(f'  {g:4s} {len(v):6d} | {m([x["age_m"] for x in v]):5.1f} | {m([x["ret"] for x in v]):+7.1%} | '
          f'{m(bp) if bp else float("nan"):7.1f} | {m(sp) if sp else float("nan"):7.1f} | '
          f'{m(sb) if sb else float("nan"):5.2f} | {m([x["turn"] for x in v]):5.2f} | '
          f'{m([x["spoil"] for x in v]):5.1%} | {m([x["draw"] for x in v]):5.1%}')
if ents:
    print(f'  entries: median kapan/usual price {m([e[2] / e[3] for e in ents if e[3] > 0]):.2f}, '
          f'median one-off gain {m([e[4] for e in ents]):+.1%}, median convinced share {m([e[5] for e in ents]):.2f}')
