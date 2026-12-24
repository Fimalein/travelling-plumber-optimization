#!/usr/bin/env python3
"""Draw the report's figures as SVG. All artwork is original; no game assets are used.

Usage: python3 make_figures.py AVERAGE.csv     (the same CSV as verify/solve.py)
"""
import json, math, os, sys
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, "..", "verify"))
from solve import load, START

INK, SUB, LINE, BLUE, ORANGE, LAND, SEA = "#191919", "#666666", "#c9ced4", "#257de0", "#f47230", "#e9efdf", "#eef5fb"
FONT = "IPAPGothic,'Hiragino Sans','Noto Sans JP','Yu Gothic',sans-serif"

class Svg:
    def __init__(s, w, h, title):
        s.w, s.h = w, h
        s.o = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}" font-family="{FONT}" role="img"><title>{title}</title>',
               f'<rect width="{w}" height="{h}" fill="#fff"/>']
    def add(s, x): s.o.append(x)
    def text(s, x, y, t, size=13, fill=INK, anchor="start", bold=False, halo=False):
        t = str(t).replace("&", "&amp;")
        h = ' stroke="#fff" stroke-width="3.5" stroke-linejoin="round" paint-order="stroke"' if halo else ""
        s.add(f'<text x="{x:.1f}" y="{y:.1f}" font-size="{size}" fill="{fill}" text-anchor="{anchor}"{" font-weight=" + chr(34) + "bold" + chr(34) if bold else ""}{h}>{t}</text>')
    def line(s, x1, y1, x2, y2, c, w=2, extra=""): s.add(f'<line x1="{x1:.1f}" y1="{y1:.1f}" x2="{x2:.1f}" y2="{y2:.1f}" stroke="{c}" stroke-width="{w}" stroke-linecap="round" {extra}/>')
    def dot(s, x, y, r, c, stroke="#fff", sw=2): s.add(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{r}" fill="{c}" stroke="{stroke}" stroke-width="{sw}"/>')
    def arrow(s, p, q, c, w=2.5, gap=14, head=8):
        (x1, y1), (x2, y2) = p, q; L = math.hypot(x2 - x1, y2 - y1); ux, uy = (x2 - x1) / L, (y2 - y1) / L
        x1 += ux * gap; y1 += uy * gap; x2 -= ux * gap; y2 -= uy * gap
        s.line(x1, y1, x2 - ux * head * .8, y2 - uy * head * .8, c, w)
        bx, by = x2 - ux * head, y2 - uy * head
        s.add(f'<polygon points="{x2:.1f},{y2:.1f} {bx - uy * head * .55:.1f},{by + ux * head * .55:.1f} {bx + uy * head * .55:.1f},{by - ux * head * .55:.1f}" fill="{c}"/>')
    def save(s, name): open(os.path.join(HERE, name), "w", encoding="utf-8").write("\n".join(s.o + ["</svg>\n"]))

def concept():
    """Toy example (invented numbers): same five places, two orders, two totals."""
    s = Svg(760, 330, "同じ地点でも回る順番で合計時間が変わることを示す架空の例")
    P = {"A": (62, 190), "B": (140, 92), "C": (196, 212), "D": (268, 112), "E": (318, 226)}
    T = {"AB": 40, "BC": 45, "CD": 40, "DE": 45, "AC": 50, "CB": 45, "BD": 60}
    def kart(x, y, c):
        s.add(f'<g transform="translate({x},{y})"><path d="M-15 4 L-12 -4 L-3 -5 L1 -10 L6 -10 L7 -4 L15 -1 L16 4 Z" fill="{c}"/><circle cx="1" cy="-15" r="5" fill="{INK}"/><circle cx="-9" cy="6" r="5" fill="{INK}"/><circle cx="10" cy="6" r="5" fill="{INK}"/><circle cx="-9" cy="6" r="1.8" fill="#fff"/><circle cx="10" cy="6" r="1.8" fill="#fff"/></g>')
    for ox, order, c, name in ((0, "ABCDE", BLUE, "順番1"), (380, "ACBDE", ORANGE, "順番2")):
        s.add(f'<rect x="{ox + 8}" y="40" width="364" height="232" rx="14" fill="{SEA}"/>')
        s.add(f'<path transform="translate({ox},0)" d="M34 170 C30 110 90 52 160 60 C220 48 300 62 330 120 C366 170 362 250 306 256 C250 268 220 246 170 256 C100 264 40 240 34 170 Z" fill="{LAND}"/>')
        for tx, ty in ((92, 232), (106, 238), (222, 78), (236, 84), (334, 160), (84, 118)):
            s.add(f'<path d="M{ox + tx} {ty} l7 -15 l7 15 z" fill="#b9cda0"/>')
        for a, b in zip(order, order[1:]):
            p, q = [(x + ox, y) for x, y in (P[a], P[b])]; s.arrow(p, q, c, 4, 17, 11)
            mx, my = (p[0] + q[0]) / 2, (p[1] + q[1]) / 2; L = math.hypot(q[0] - p[0], q[1] - p[1])
            nx, ny = (q[1] - p[1]) / L, -(q[0] - p[0]) / L
            if ny > 0: nx, ny = -nx, -ny
            s.text(mx + nx * 17, my + ny * 17 + 5, f"{T[a + b]}秒", 13, INK, "middle", halo=True)
        for k, (x, y) in P.items(): s.dot(x + ox, y, 14, "#fff", INK, 2); s.text(x + ox, y + 5, k, 14, INK, "middle", True)
        kart(ox + 62, 160, c)
        s.text(ox + 20, 27, f"{name}：{'→'.join(order)}", 15, INK, bold=True)
        s.text(ox + 190, 302, f"合計 {'＋'.join(str(T[a + b]) for a, b in zip(order, order[1:]))} ＝ {sum(T[a + b] for a, b in zip(order, order[1:]))}秒", 15, INK, "middle", True)
    s.save("fig1-concept.svg")

def layout(names, arcs):
    n = len(names); ix = {v: i for i, v in enumerate(names)}; D = np.full((n, n), np.inf); np.fill_diagonal(D, 0)
    for (a, b), c in arcs.items():
        if a != START: i, j = ix[a], ix[b]; D[i, j] = D[j, i] = min(D[i, j], c)
    for k in range(n): D = np.minimum(D, D[:, k:k + 1] + D[k:k + 1, :])
    r = ix["Rainbow Road"]; f = D[r] > 0; D[r, f] -= 190; D[f, r] -= 190        # drawn closer than its 336 s
    W = 1 / np.where(D > 0, D, 1) ** 1.3; np.fill_diagonal(W, 0)
    B = np.eye(n) - 1 / n; w, V = np.linalg.eigh(-.5 * B @ (D ** 2) @ B); X = V[:, -2:] * np.sqrt(w[-2:])
    Lp = np.linalg.pinv(np.diag(W.sum(1)) - W)
    for _ in range(500):                                                        # stress majorisation
        d = np.linalg.norm(X[:, None] - X[None], axis=2); R = np.where(d > 1e-9, W * D / np.where(d > 1e-9, d, 1), 0)
        X = Lp @ ((np.diag(R.sum(1)) - R) @ X)
    X -= X.mean(0); X = X @ np.linalg.svd(X, full_matrices=False)[2].T
    return {v: X[ix[v]] for v in names}

def route_map(names, arcs, route):
    W, H = 760, 560; s = Svg(W, H, "30コースと202接続、最適経路の模式図"); X = layout(names, arcs)
    A = np.array([X[v] for v in names]); lo, hi = A.min(0), A.max(0); m = np.array([92, 46])
    pos = {v: m + (X[v] - lo) / (hi - lo) * (np.array([W, H - 44]) - 2 * m) for v in names}
    for _ in range(300):                                                        # keep markers apart
        for a in names:
            for b in names:
                if a < b:
                    d = pos[b] - pos[a]; L = np.linalg.norm(d)
                    if L < 58: pos[a] = pos[a] - d / L * (58 - L) / 4; pos[b] = pos[b] + d / L * (58 - L) / 4
        for v in names: pos[v] = np.clip(pos[v], m * .8, np.array([W, H - 44]) - m * .8)
    pos["Rainbow Road"] = pos["Rainbow Road"] + np.array([62, 4])               # clear of stop 26
    for a, b in {tuple(sorted(e)) for e in arcs if e[0] != START}: s.line(*pos[a], *pos[b], "#dfe3e8", 1)
    for a, b in zip(route, route[1:]): s.arrow(pos[a], pos[b], BLUE, 3, 13, 9)
    segs = [(pos[a], pos[b]) for a, b in zip(route, route[1:])]; boxes = []
    def hit(b):
        c = sum(40 for v in names if b[0] - 12 < pos[v][0] < b[2] + 12 and b[1] - 11 < pos[v][1] < b[3] + 11)
        c += sum(60 for o in boxes if b[0] < o[2] + 3 and o[0] < b[2] + 3 and b[1] < o[3] and o[1] < b[3])
        for p, q in segs: c += sum(1 for t in np.linspace(0, 1, 40) if b[0] < p[0] + t * (q[0] - p[0]) < b[2] and b[1] < p[1] + t * (q[1] - p[1]) < b[3])
        return c + 500 * (b[0] < 3 or b[2] > W - 3 or b[1] < 3)
    for i, v in enumerate(route):
        x, y = pos[v]; w = len(v) * 6.1; best = None
        for dx, dy, an in ((0, -17, "middle"), (0, 27, "middle"), (16, 4, "start"), (-16, 4, "end"), (12, -13, "start"), (-12, -13, "end"), (12, 22, "start"), (-12, 22, "end")):
            if v == "Mario Circuit" and (dx, an) != (-16, "end"): continue      # keep the arrowhead visible
            tx = x + dx; x0 = tx - (w / 2 if an == "middle" else w if an == "end" else 0); b = (x0, y + dy - 10, x0 + w, y + dy + 3); c = hit(b)
            if best is None or c < best[0]: best = (c, tx, y + dy, an, b)
        boxes.append(best[4]); ends = i in (0, len(route) - 1)
        s.dot(x, y, 12, ORANGE if ends else BLUE); s.text(x, y + 4, i + 1, 11, INK if ends else "#fff", "middle", True)
        s.text(best[1], best[2], v, 11.5, INK, best[3], halo=True)
    y = H - 18; s.dot(30, y - 4, 7, ORANGE); s.text(43, y, "出発・終点", 12); s.arrow((122, y - 4), (166, y - 4), BLUE, 3, 0, 9); s.text(174, y, "最適経路（数字は訪問順）", 12)
    s.line(348, y - 4, 384, y - 4, "#bcc3cb", 1.5); s.text(392, y, "その他の接続（一方通行を含む）", 12)
    s.save("fig2-route.svg")

def swap(arcs):
    s = Svg(760, 250, "最適経路と次善経路の違い"); N = ("Dandelion Depths", "DK Pass", "Starview Peak", "Sky-High Sundae")
    tot = []
    for k, (order, c, name) in enumerate((((0, 1, 2, 3), BLUE, "最適経路"), ((0, 2, 1, 3), ORANGE, "次善経路"))):
        y = 72 + k * 100; s.text(14, y - 36, name, 14, INK, bold=True); xs = [90, 270, 450, 630]
        for a in range(3):
            v = arcs[N[order[a]], N[order[a + 1]]]; s.arrow((xs[a], y), (xs[a + 1], y), c, 3, 16, 10); s.text((xs[a] + xs[a + 1]) / 2, y - 10, f"{v:.3f}秒", 12.5, INK, "middle")
        for a, i in enumerate(order): s.dot(xs[a], y, 13, c if a in (1, 2) else "#8a929b"); s.text(xs[a], y + 5, 15 + a, 12, INK if c == ORANGE and a in (1, 2) else "#fff", "middle", True); s.text(xs[a], y + 32, N[i], 12.5, INK, "middle")
        t = sum(arcs[N[order[a]], N[order[a + 1]]] for a in range(3)); tot.append(t); s.text(746, y - 36, f"3区間の計 {t:.3f}秒", 13, INK, "end", True)
    s.text(380, 240, f"差は {tot[1] - tot[0]:.3f}秒。ほかの区間は二つの経路で共通。", 13, SUB, "middle"); s.save("fig3-swap.svg")

def spread():
    r = json.load(open(os.path.join(HERE, "..", "verify", "robustness.json")))["second_minus_best"]; D = sorted(r["by_runner"].items(), key=lambda kv: -kv[1])
    s = Svg(760, 372, "次善経路と最適経路の差を計測の組ごとに示した図"); X = lambda v: 420 + v * 23; top, step = 56, 30; end = top + 7 * step + 46
    for v in range(-10, 11, 5):
        s.line(X(v), top - 14, X(v), end, INK if v == 0 else "#e4e7ea", 1.5 if v == 0 else 1); s.text(X(v), end + 18, f"{v:+d}".replace("-", "−") if v else "0", 12, SUB, "middle")
    s.text(X(0) - 12, 24, "← 次善経路のほうが速い", 13, INK, "end"); s.text(X(0) + 12, 24, "最適経路のほうが速い →", 13, INK)
    for i, (k, v) in enumerate(D):
        y = top + i * step; c = BLUE if v > 0 else ORANGE; s.text(148, y + 4, k, 13, INK, "end"); s.line(X(0), y, X(v), y, c, 2); s.dot(X(v), y, 6, c)
        s.text(X(v) + (12 if v > 0 else -12), y + 4, f"{v:+.2f}".replace("-", "−"), 12, INK, "start" if v > 0 else "end")
    y = top + 7 * step + 18; s.line(20, y - 20, 740, y - 20, "#c9ced4", 1); lo, hi = r["ci95"]; s.text(148, y + 4, "平均と95%信頼区間", 13, INK, "end", True)
    s.line(X(lo), y, X(hi), y, INK, 2.5); [s.line(X(v), y - 6, X(v), y + 6, INK, 2.5) for v in (lo, hi)]; s.dot(X(r["mean"]), y, 7, INK)
    s.text(X(hi) + 12, y + 4, f"{r['mean']:+.2f}（{lo:+.2f}〜{hi:+.2f}）".replace("-", "−"), 12, INK); s.text(X(0), end + 40, "次善経路 − 最適経路（秒）", 12.5, SUB, "middle"); s.save("fig4-spread.svg")

if __name__ == "__main__":
    names, arcs = load(sys.argv[1]); route = json.load(open(os.path.join(HERE, "..", "verify", "result.json")))["optimum"]["route"]
    concept(); route_map(names, arcs, route); swap(arcs); spread()
