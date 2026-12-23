#!/usr/bin/env python3
"""Second method, sharing no optimisation code with solve.py: frontier dynamic programming.

Usage: python3 frontier.py AVERAGE.csv > frontier.json

Decides the arcs one by one while keeping only the state of the active vertices, and
carries (number of routes, minimum cost, number of routes attaining it). Table values are
scaled by 10^6 and rounded, so everything is exact integer arithmetic (no solver).
"""
import json, sys, time
from solve import load, START, FINISH

def vertex_order(names, arcs, width=3000):
    near = {v: set() for v in names}
    for a, b in arcs:
        if START not in (a, b): near[a].add(b); near[b].add(a)
    beam = [((0, 0), frozenset(), ())]
    for _ in names:
        nxt = {}
        for (peak, work), done, order in beam:
            for v in names:
                if v in done: continue
                s = done | {v}; f = sum(1 for u in s if near[u] - s); key = (max(peak, f), work + 3 ** f)
                if s not in nxt or key < nxt[s][0]: nxt[s] = (key, s, order + (v,))
        beam = sorted(nxt.values(), key=lambda x: x[0])[:width]
    return beam[0][2]

def frontier(names, cost):
    pos = {v: i for i, v in enumerate((START,) + vertex_order(names, cost))}
    arcs = sorted(cost, key=lambda e: (max(pos[e[0]], pos[e[1]]), min(pos[e[0]], pos[e[1]])))
    last = {v: i for i, e in enumerate(arcs) for v in e}
    # Per active vertex: (start of its fragment if it still needs an out-arc,
    #                     end of its fragment if it still needs an in-arc).
    states, active, seen, total, peak = {(): (1, 0, 1)}, [], set(), (0, None, 0), 0
    def merge(x, y):
        if x is None or x[1] is None: return y
        lo = min(x[1], y[1]); return (x[0] + y[0], lo, x[2] * (x[1] == lo) + y[2] * (y[1] == lo))
    for i, (a, b) in enumerate(arcs):
        for v in (a, b):
            if v not in active: active.append(v); seen.add(v); states = {s + ((v, v),): c for s, c in states.items()}
        at = {v: k for k, v in enumerate(active)}; ia, ib = at[a], at[b]
        gone = {k for v, k in at.items() if last[v] == i}; new = {}
        def keep(s, val):
            if all(s[k] == (None, None) for k in gone):
                t = tuple(x for k, x in enumerate(s) if k not in gone); new[t] = merge(new.get(t), val)
        for s, val in states.items():
            keep(s, val)                                              # arc not used
            head, tail = s[ia][0], s[ib][1]
            if head is None or tail is None: continue
            used = (val[0], val[1] + cost[a, b], val[2])
            if head == b:                                             # arc closes a cycle
                if len(seen) == len(pos) and all(x == (None, None) for k, x in enumerate(s) if k not in (ia, ib)): total = merge(total, used)
                continue
            q = list(s); q[ia] = (None, q[ia][1]); q[ib] = (q[ib][0], None)
            q[at[head]] = (q[at[head]][0], tail); q[at[tail]] = (head, q[at[tail]][1]); keep(tuple(q), used)
        active = [v for k, v in enumerate(active) if k not in gone]; states = new; peak = max(peak, len(states))
    return total, peak

if __name__ == "__main__":
    names, arcs = load(sys.argv[1]); t = time.perf_counter()
    cost = {a: round(c * 60 * 10 ** 6) for a, c in arcs.items()}; cost[FINISH, START] = 0
    (n, best, ties), peak = frontier(names, cost)
    json.dump({"routes": n, "minimum_seconds": round(best / 60e6, 6), "routes_attaining_minimum": ties, "peak_states": peak,
               "wall_seconds": round(time.perf_counter() - t, 1)}, sys.stdout, indent=1); print()
