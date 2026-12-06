# Travelling Plumber Optimization | 旅する配管工の数理最適化

An independent, unofficial case study of combinatorial optimization inspired by Mario Kart World speedrunning. The historical July 2025 model uses 30 courses and 202 directed transitions. This is not a current-patch route recommendation or a claim to a world record.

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
