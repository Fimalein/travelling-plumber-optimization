#!/usr/bin/env python3
"""Independent re-computation of the main result of the paper.

Usage: python3 solve.py AVERAGE.csv

AVERAGE.csv is the "Average" sheet of the community timing table (reference [6] of the
paper) exported as CSV. The table is third-party data and is not redistributed here.

Model: rows are origins, columns are destinations, values are divided by 60 to get
seconds, the unlabeled last row holds the first-race costs (the "Solo Tracks" sheet). Sentinels (9999999), errors
and the diagonal are forbidden. Rainbow Road is the finish and not a start candidate.
Method: degree-constrained 0-1 program (HiGHS via SciPy) with subtour elimination
constraints added lazily until the solution is a single cycle.
"""
import csv, json, sys, time
import numpy as np
from scipy.optimize import milp, LinearConstraint, Bounds

FINISH, START, SENTINEL = "Rainbow Road", "@START", 1e6

def load(path):
    rows = list(csv.reader(open(path, newline="", encoding="utf-8")))
    names = rows[0][1:]
    arcs = {}
    for r in rows[1:]:
        src = r[0].strip() or START
        for dst, v in zip(names, r[1:]):
            try: x = float(v)
            except ValueError: continue
            if x >= SENTINEL or src == dst or (src == START and dst == FINISH): continue
            arcs[(src, dst)] = x / 60.0
    return names, arcs

def solve(names, arcs, start=None, excluded=()):
    """Minimum-cost Hamiltonian path ending at FINISH. Returns (cost, route, ip_solves)."""
    arcs = {a: c for a, c in arcs.items() if not (start and a[0] == START and a[1] != start)}
    arcs[(FINISH, START)] = 0.0
    nodes = [START] + names
    keys = list(arcs); col = {a: i for i, a in enumerate(keys)}
    c = np.array([arcs[a] for a in keys])
    rows, lo, hi = [], [], []
    def add(idx, l, h):
        row = np.zeros(len(keys)); row[idx] = 1; rows.append(row); lo.append(l); hi.append(h)
    for v in nodes:
        add([col[a] for a in keys if a[0] == v], 1, 1)
        add([col[a] for a in keys if a[1] == v], 1, 1)
    for tour in excluded:                      # no-good cuts: forbid previously found tours
        add([col[a] for a in tour], 0, len(tour) - 1)
    solves = 0
    while True:
        res = milp(c, constraints=LinearConstraint(np.array(rows), lo, hi), integrality=np.ones(len(keys)),
                   bounds=Bounds(0, 1), options={"mip_rel_gap": 0.0})
        solves += 1
        if res.status == 2: return None, None, solves          # proven infeasible
        if res.status != 0: raise RuntimeError(f"solver stopped without a proof: {res.message}")
        nxt = {a[0]: a[1] for a, x in zip(keys, res.x) if x > 0.5}
        seen, cycles = set(), []
        for v in nodes:
            if v in seen: continue
            cyc = []
            while v not in seen: seen.add(v); cyc.append(v); v = nxt[v]
            cycles.append(cyc)
        if len(cycles) == 1:
            route = cycles[0][1:]
            return sum(arcs[(a, nxt[a])] for a in nodes), route, solves
        for cyc in cycles:                     # DFJ cut for every subtour found
            s = set(cyc); add([col[a] for a in keys if a[0] in s and a[1] in s], 0, len(s) - 1)

def tour_arcs(route):
    path = [START] + route
    return list(zip(path, path[1:])) + [(FINISH, START)]

if __name__ == "__main__":
    names, arcs = load(sys.argv[1])
    moves = [a for a in arcs if a[0] != START]
    out = {"courses": len(names), "directed_connections": len(moves), "first_race_arcs": len(arcs) - len(moves),
           "arcs_into_finish": [a[0] for a in moves if a[1] == FINISH]}
    assert (len(names), len(moves), len(arcs) - len(moves)) == (30, 202, 29), "unexpected table shape"
    t = time.perf_counter(); best, route, n = solve(names, arcs); dt = time.perf_counter() - t
    out["optimum"] = {"seconds": round(best, 6), "route": route, "ip_solves": n, "wall_seconds": round(dt, 3),
                      "first_race": round(arcs[(START, route[0])], 6)}
    second, route2, _ = solve(names, arcs, excluded=[tour_arcs(route)])
    out["second_best"] = {"seconds": round(second, 6), "gap": round(second - best, 6), "route": route2,
                          "differing_positions": [i + 1 for i, (a, b) in enumerate(zip(route, route2)) if a != b]}
    starts = {}
    for s in names:
        if s == FINISH: continue
        v, _, _ = solve(names, arcs, start=s)
        starts[s] = None if v is None else round(v, 3)
    out["fixed_start"] = dict(sorted(starts.items(), key=lambda kv: (kv[1] is None, kv[1])))
    json.dump(out, sys.stdout, ensure_ascii=False, indent=1); print()
