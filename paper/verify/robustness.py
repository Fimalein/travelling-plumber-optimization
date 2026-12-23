#!/usr/bin/env python3
"""How far does the optimum in solve.py depend on averaging the runners?

Usage: python3 robustness.py TABLE.xlsx > robustness.json   (about 1-2 minutes on 4 cores)

TABLE.xlsx is the whole community workbook (reference [6]) exported as XLSX. It is
third-party data and is not redistributed. The "Average" sheet averages seven runner
sheets for the 202 connections, and three of them for the first race (its row 32).
"""
import json, random, statistics as st, sys
from collections import Counter
from multiprocessing import get_context
import openpyxl
from solve import solve, tour_arcs, START, FINISH

RUNNERS = ["Get Lucky", "Archive", "Jords2Good", "Frozen", "Hypnoshark", "Jhay", "Jcool114"]
FIRST_RACE_RUNNERS = ["Jords2Good", "Jhay", "Jcool114"]
DRAWS, SEED, T6 = 300, 1, 2.4469          # T6: two-sided 95% Student t quantile, 6 d.o.f.

def number(v): return isinstance(v, (int, float)) and v < 1e6
def read(ws, names):
    moves = {(a, b): ws.cell(i + 2, j + 2).value / 60 for i, a in enumerate(names) for j, b in enumerate(names)
             if a != b and number(ws.cell(i + 2, j + 2).value)}
    first = {(START, b): ws.cell(32, j + 2).value / 60 for j, b in enumerate(names)
             if b != FINISH and number(ws.cell(32, j + 2).value)}
    return moves, first
def moves_of(route): return set(zip(route, route[1:]))
def cost(route, arcs): return sum(arcs[a] for a in zip([START] + route, route))
def job(args): return solve(*args)[:2]

if __name__ == "__main__":
    wb = openpyxl.load_workbook(sys.argv[1], data_only=True)
    names = [wb["Average"].cell(1, j + 2).value.strip() for j in range(30)]
    moves, first = read(wb["Average"], names)
    avg = {**moves, **first}
    data = {r: read(wb[r], names) for r in RUNNERS}
    for a in moves: assert abs(moves[a] - st.mean(data[r][0][a] for r in RUNNERS)) < 1e-5
    for a in first: assert abs(first[a] - st.mean(data[r][1][a] for r in FIRST_RACE_RUNNERS)) < 1e-5
    solo = {r[0].value: r[1].value for r in wb["Solo Tracks"].iter_rows() if r[0].value}
    for (_, b), v in first.items(): assert abs(solo[b] / 60 - v) < 1e-5

    best, route, _ = solve(names, avg)
    second, route2, _ = solve(names, avg, excluded=[tour_arcs(route)])
    A, B = moves_of(route), moves_of(route2)
    diff = {r: sum(data[r][0][a] for a in B - A) - sum(data[r][0][a] for a in A - B) for r in RUNNERS}
    m, se = st.mean(diff.values()), st.stdev(diff.values()) / len(RUNNERS) ** .5

    rng = random.Random(SEED)
    draws = [[rng.choice(RUNNERS) for _ in RUNNERS] for _ in range(DRAWS)]
    inputs = [{**data[r][0], **first} for r in RUNNERS]
    inputs += [{**data[r][0], **data[r][1]} for r in FIRST_RACE_RUNNERS]
    # The rules also allowed starting with a connecting route X -> Y, which visits only Y.
    inputs += [{**moves, **{(START, b): min([v] + [moves[a, b] for a in names if (a, b) in moves]) for (_, b), v in first.items()}}]
    inputs += [{**{a: st.mean(data[r][0][a] for r in d) for a in moves}, **first} for d in draws]
    # spawn, not fork: HiGHS keeps threads alive that do not survive a fork
    with get_context("spawn").Pool() as pool: res = pool.map(job, [(names, c) for c in inputs], chunksize=4)
    def row(c, z, r): return {"optimum": round(z, 3), "start": r[0], "loss_of_report_route": round(cost(route, c) - z, 3), "shared_moves_of_29": len(moves_of(r) & A)}
    n, k = len(RUNNERS), len(FIRST_RACE_RUNNERS)
    boot = res[n + k + 1:]; loss = sorted(cost(route, c) - z for c, (z, _) in zip(inputs[n + k + 1:], boot))
    count = Counter(tuple(r) for _, r in boot)

    # Stability radius: Dinkelbach iteration on (c'x - c'x*) / |x - x*|_1.
    S, q = set(tour_arcs(route)), (second - best) / 6
    while True:
        r = solve(names, {a: avg[a] + (q if a in S else -q) for a in avg})[1]
        D = len(S ^ set(tour_arcs(r)))
        if D == 0: break
        new = (cost(r, avg) - best) / D
        rival = {"extra_seconds": round(cost(r, avg) - best, 6), "moves_replaced": len(A - moves_of(r)), "symmetric_difference": D}
        if q - new < 1e-10: break
        q = new
    sd = [st.stdev(data[r][0][a] for r in RUNNERS) for a in moves]
    json.dump({
        "runners": RUNNERS, "first_race_runners": FIRST_RACE_RUNNERS,
        "connection_sd_seconds": {"median": round(st.median(sd), 2), "min": round(min(sd), 2), "max": round(max(sd), 2)},
        "second_minus_best": {"by_runner": {r: round(v, 2) for r, v in diff.items()}, "mean": round(m, 3), "se": round(se, 3), "ci95": [round(m - T6 * se, 2), round(m + T6 * se, 2)]},
        "per_runner_average_first_race": {r: row(c, *x) for r, c, x in zip(RUNNERS, inputs, res)},
        "per_runner_own_first_race": {r: row(c, *x) for r, c, x in zip(FIRST_RACE_RUNNERS, inputs[n:], res[n:])},
        "first_race_may_be_a_connection": row(inputs[n + k], *res[n + k]),
        "bootstrap": {"draws": DRAWS, "seed": SEED, "report_route_optimal": count[tuple(route)], "second_route_optimal": count[tuple(route2)], "distinct_optima": len(count), "loss_mean": round(st.mean(loss), 2), "loss_p95": round(loss[int(.95 * DRAWS)], 2), "loss_max": round(loss[-1], 2)},
        "stability_radius": {"seconds": round(q, 6), "rival": rival}}, sys.stdout, ensure_ascii=False, indent=1); print()
