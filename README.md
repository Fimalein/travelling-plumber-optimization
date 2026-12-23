# Travelling Plumber Optimization | 旅する配管工の数理最適化

## Technical report / 技報

[「旅する配管工」の最適経路（Technical Report v1.0、査読なし）](paper/travelling-plumber.md) · [PDF](paper/travelling-plumber.pdf) — 第1報の最適経路を本編、第2–32報を補足とした構成。主結果は [`paper/verify/solve.py`](paper/verify/solve.py) で再計算済み（第三者の時間表は同梱しない）。

## Research reports / 研究報告

[研究報告一覧（第1–32報）](research/reports/README.md) · [第1–18報の統合概要](research/reports/integrated-v1-18.md) · [第19報：最小計測証明](research/reports/vol19.md) · [第20報：問い合わせ戦略比較](research/reports/vol20.md) · [第21報：競合再利用](research/reports/vol21.md) · [第22報：計測費用最適化](research/reports/vol22.md) · [第23報：最適適応方策](research/reports/vol23.md) · [第24報：状態縮約](research/reports/vol24.md) · [第25報：先読み方策](research/reports/vol25.md) · [第26報：Anytime探索](research/reports/vol26.md) · [第27報：上下界強化](research/reports/vol27.md) · [第28報：選択的界強化](research/reports/vol28.md) · [第29報：Bellman感度解析](research/reports/vol29.md) · [第30報：感度誘導型探索](research/reports/vol30.md) · [第31報：差分更新と頻度制御](research/reports/vol31.md) · [第32報：別問題集合・実時間検証](research/reports/vol32.md)

The primary aim is mathematical optimization research and reproducible records; the web app is an optional demonstration. No proactive community outreach is required. Historical reports and simulated experiments do not claim current-patch speedrun records.


An independent, unofficial case study of combinatorial optimization inspired by Mario Kart World speedrunning. The historical July 2025 model uses 30 courses and 202 directed transitions. This is not a current-patch route recommendation or a claim to a world record.

## Game data audit (2026-12-06)

[Full audit](research/game-data-audit-2026-12-06.md): all 202 directed base-course connections match the mkw-pathgen dataset after one English-name normalization. Six specifically changed 1.9.0 VS legs are already present. Actual 1.9.1 gameplay, detailed current rules and timing compatibility remain unverified; no timing data were added.

## v0.7.1: quality audit

Fixed data-tab feedback and added a direct calculate button; saved timed profiles now trigger optimization on restoration. Invalid share-link warnings survive asynchronous results. Stale worker messages are ignored, file-read errors are handled, and sub-millisecond observations are rejected. Added visible keyboard focus and narrow-screen layout rules.

25 checks passed in a lightweight simulated DOM with the actual planner/solver worker code: initialization, 30-course data, language switch, tab navigation, invalid/valid CSV, timed solve, profile persistence and restore, valid/invalid share links, stale worker handling, active run, practice recording and residual replan. JavaScript syntax also passed. This simulation is not a real-browser or visual test. LiveSplit import, actual mobile layout, current-game route verification and runner feedback remain pending.

Nintendo's [update history](https://support.nintendo.com/jp/switch2/software_support/aaaaa/index.html) lists 1.9.1 as of 2026-12-06; the historical 30-course graph does not claim complete current-version support.

## v0.7: clearer navigation, route sharing and LiveSplit

- Plan, Run, Practice and Data tabs separate the workflow. The first candidate opens its course order; other candidates can be expanded. The display is a schematic ordered list, not a geographic map.
- Share a validated historical 30-course route with a compact versioned URL fragment. The receiving browser checks the course set and every directed connection. The shared route is displayed as a feasible candidate without a time estimate. Personal timing data, practice history and saved profile are not included or overwritten. Custom routes outside the historical graph cannot be shared by this mechanism.
- Export a blank LiveSplit 1.7.0 XML (.lss) template with numbered course segments, for manual splitting. No fictional personal best, best-segment times or attempts are supplied. The structure follows the [LiveSplit XMLRunSaver](https://github.com/LiveSplit/LiveSplit/blob/master/src/LiveSplit.Core/Model/RunSavers/XMLRunSaver.cs); importing into LiveSplit itself has not yet been tested.
- Start run switches to the Run tab; active run state is preserved while navigating between tabs.

Validation: nine share-code and XML-template checks passed (round-trip, malformed and invalid path rejection, 30 segments, no invented times, XML escaping); JavaScript syntax checked. Actual-browser and LiveSplit import verification remain pending.

## v0.6: personal route and practice coach

- The coach displays coverage of the selected dataset, measurement type and minimum samples per leg (default 3; 1 for exploratory use, or 5).
- With the historical connection preset, only adequately measured directed legs and initial races are admitted to the timing model. Unmeasured legs are not imputed. A full route may not exist in this restricted graph. Optimality applies only to the selected measured subgraph, not to every game route.
- With a custom timing matrix, eligible sample means replace baseline costs; other costs and any existing free-start convention remain unchanged. Personal optimization minimizes the total mean, not the record probability. Results identify measured, baseline and free-start legs separately; the original dataset is not changed.
- Start a personalized route directly from its result; the active run retains the computed timing snapshot and records observations under the original dataset identifier. Manual and stopwatch samples remain separate.
- For the active route or first candidate, practice priorities rank sufficiently sampled legs (at least two observations and the selected threshold) by observed mean minus personal best. The sample standard deviation and count are displayed. This is a descriptive consistency indicator, not a causal or guaranteed time saving.
- Raw practice records stay on the device; no fabricated default timing data is introduced.

Validation: seven algorithm/data-handling fixtures, including a synthetic 30-course complete route, and a lightweight simulated DOM initialization, route rendering, coverage and personal optimization check passed. JavaScript syntax checked. Actual-browser interaction, current game data and real runner observations remain unverified.

## v0.5: run assist and practice history

- Start an active run from any generated route. Mark courses completed, optionally enter each actual leg time or use a manually started stopwatch. Stopwatch samples include wall-clock delays, menus and pauses; no game telemetry is collected.
- Before driving the next leg, choose another connected unvisited course or avoid the planned next leg. The planner preserves the completed prefix, visits every remaining course once and preserves the finish. Infeasible or time-limited unsuccessful requests keep the existing route. Timed datasets use the assignment-relaxation solver; topology-only datasets use bounded feasibility search.
- Accepted exclusions last for the active run and can be cleared. The active run uses a snapshot of the selected dataset; editing the main input does not change it.
- Practice observations are saved locally when storage is available; sample count, mean and best time are shown per directed leg, dataset fingerprint and measurement type. Export raw samples as CSV. These observations do not automatically replace baseline costs or constitute a complete timing matrix.
- The route strip is a schematic sequence, not a geographic map. Active run progress itself is session-only.

Validation: six historical route-prefix cases, three small weighted replan/avoidance/infeasibility cases, and one aggregation case passed; JavaScript syntax checked. Real-browser UI, current game compatibility, actual in-game timings and user testing remain unverified.

## v0.4: zero-input route planner

Open the [web app](https://fimalein.github.io/travelling-plumber-optimization/) and generate a route immediately. The built-in dataset has 30 courses and 202 directed connections, sourced from [cypress-city/routes-bot](https://github.com/cypress-city/routes-bot/blob/main/modules/routes.py) (source blob `7a483b815ffe85e2d4b7fff654170949bec26f4c`; repository [CC0 1.0 license](https://github.com/cypress-city/routes-bot/blob/main/LICENSE)). It represents the historical base-course graph, not validated coverage of current game variants. No third-party timing matrix is bundled.

- The default **30-course route planner** returns feasible, unranked paths using bounded depth-first search. The historical [CW S route](https://www.reddit.com/r/MarioKartWorld/comments/1m0ks5n/) is included first when compatible. No estimated completion time is shown.
- Import a complete custom timing CSV to use the existing assignment-relaxation optimizer. The historical preset can export a blank timing template; blank times must be filled before importing it. Initial race costs remain optional but should be supplied for a meaningful total.
- Course names display in Japanese or English without changing CSV keys; names are based on the [Japanese course list](https://mariokart.mtwildwood.net/ja/courses/) and [Nintendo's world introduction](https://www.nintendo.com/jp/games/switch2/aaaaa/world/index.html). Unknown custom course names stay unchanged.
- Each candidate has a mobile-friendly progress checklist and next-course display. It is a sequential list, not a geographic game map.
- The topology planner has a 1.5-second/250,000-node search cap. A cutoff without a route is not a proof of infeasibility.

Verification: 30 distinct courses, 202 distinct connections, and all three generated default candidates checked for permitted transitions, unique visits and Rainbow Road finish. JavaScript syntax checked; real-browser UI and current game validation remain pending.

## v0.3: language selection

Choose English or 日本語 at the top of the app. The first visit uses the browser language, and subsequent visits restore the selected language from local storage. Controls, results, editor headings, and application messages are localized without resetting the timing dataset or search settings. Imported course names and CSV column identifiers remain unchanged. Browser-native dialogs and unexpected browser errors may use the system language.

## v0.2: easier timing input

- Paste a spreadsheet matrix directly (tab-separated or simple comma-separated); include course names on the first row and column. Select row/column direction and seconds or 60-fps tick conversion explicitly. Empty cells and dashes are forbidden transitions; use an `@START` row for initial costs if applicable.
- Edit individual transition times and delay allowances in a searchable table; apply edits before optimizing.
- Save an applied dataset and search settings to this browser, restore them automatically on the next visit, or delete the saved profile. No server receives your personal timing data.
- Link to the original historical community timing sheet rather than redistributing it. The source's current availability, reuse permission and game-version compatibility are unconfirmed. The default demonstration remains synthetic.

Matrix conversion was checked with five small cases (unit conversion, direction and invalid inputs). Full browser integration and live deployment verification remain pending.

## Browser optimizer

The [single-file app](docs/index.html) runs a best-first assignment-relaxation search in a Web Worker. It accepts a user's directed transition CSV, selects start and finish, ranks up to five routes, and optionally minimizes mean plus a delay allowance. The provided demonstration is entirely synthetic; current Mario Kart World data is **not included or validated**.

To use offline, download [docs/index.html](https://raw.githubusercontent.com/Fimalein/travelling-plumber-optimization/main/docs/index.html) and open it in a modern browser. The app sends no timing data to a server.

### Input format

```csv
from,to,seconds,spread
@START,A,20,2
A,B,70,12
B,C,55,4
C,Finish,80,3
```

List all permitted transitions, omit forbidden transitions, and use one row per directed edge. Course names must not contain commas or quotation marks. `spread` is an optional nonnegative delay allowance in seconds (not a calibrated standard deviation). Initial race costs are zero if no `@START` rows exist; if any exist, only listed initial edges are allowed. Set the finish explicitly. Every listed course is visited once. The optimizer rounds edge weights to milliseconds and supports 2–60 courses, subject to search limits. Stability objectives minimize the sum of mean plus 1× or 2× allowance, not actual record probability. Returned ranks are optimal in the rounded additive model; a search limit without a route does not prove infeasibility.

Solver validation: top-five objective values matched brute-force enumeration on 100 seeded random directed graphs (3–7 courses), with varying fixed starts, initial costs and allowance factors. Browser UI and real-game benchmark testing remain pending.

### GitHub Pages

In repository Settings → Pages, choose Deploy from a branch, main, /docs, Save. The expected address is https://fimalein.github.io/travelling-plumber-optimization/ (not verified live yet).

## Results of the historical model

- Optimal modeled time: 69 min 09.265 s, reproducing the previously known community route.
- Feasible paths: 235,959,721,270; top 10,000 paths ranked.
- Methods studied: assignment-based branch-and-bound, frontier dynamic programming, sensitivity, robust and stochastic optimization, cost distributions, Gibbs sampling, rare-event analysis and edge dependence.
- Research archive: 18 reports, integrated Japanese report v2.2 (23 pages). Archive import is pending.

## Prior art and contribution

Route optimization for this game was already investigated by the speedrunning community and Yan Wittmann. Frontier-based counting, cost-bounded enumeration and random sampling are also established techniques. This project is a worked case study of the entire feasible route space, not a claim of a new general algorithm or first optimal route.

- [Yan Wittmann, Finding the optimal MK World Route](https://www.yanwittmann.de/blog/optimal-mk-world-route)
- [Historical community run and data project credits](https://www.speedrun.com/mkworld/runs/m7l60j0y)
- [Clockwise S route discussion](https://www.reddit.com/r/MarioKartWorld/comments/1m0ks5n/)
- [ZDDs and Frontier-Based Search for Solving Combinatorial Problems](https://doi.org/10.1007/978-981-96-0668-9_3)
- [Fast enumeration of all cost-bounded solutions for combinatorial problems using ZDDs](https://www.sciencedirect.com/science/article/pii/S0166218X2400427X)

## Data and limitations

The third-party [historical timing matrix](https://docs.google.com/spreadsheets/d/1zbeTlCvm7pjsyWCRCuac9uCZOjsYG8vDkB06YDepGaY/edit) is not redistributed without confirmed permission. Timing conversion and initial race cost interpretation are model assumptions. Published aggregate results do not validate actual player behavior, current game versions or real RTA elapsed time.

## 日本語

本研究は旧30コースモデルの最適解だけでなく、実行可能経路集合全体の構造を解析する事例研究。既存の最速経路を再現したことを明示し、手法自体の新規性は主張しない。現行版の区間時間の実測・独立検証、一般ベンチマーク比較は今後の課題。第1〜18報の公開用アーカイブは登録準備中。

This project is unofficial and not affiliated with Nintendo.
