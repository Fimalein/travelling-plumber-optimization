# Game data audit — 2026-12-06 (JST)

## Conclusion
The built-in base-course connectivity is corroborated by two public community implementations, not independently verified against a console running 1.9.1. Retain the 30-node model; do not claim full current-category legality or current timings. Added sub-courses and alternate layouts require separate modeling if the category permits or requires them.

## Reproducible comparison
- App `docs/index.html` blob `1a1072e90a786a382c17f0768302dff11747661a`: extract presetRows.
- [routes-bot](https://github.com/cypress-city/routes-bot/blob/main/modules/routes.py), blob `7a483b815ffe85e2d4b7fff654170949bec26f4c`, CC0 repository license.
- [mkw-pathgen adjacency](https://github.com/mctipper/mkw-pathgen/blob/main/public/data/adjacency.json), blob `7052e0949402a101682b7d6fdac9caedd93126b4`, and [track names](https://github.com/mctipper/mkw-pathgen/blob/main/public/data/tracks.json), blob `e7484f98e01e9f42a8339b778ae13743f655c978`. Convert IDs to English names, normalize Wario's Galleon to Wario Shipyard, compare directed pairs as sets. The comparison was performed via GitHub file reads and JavaScript.
- Results: 30 courses in both; 202 unique edges each; intersection 202; both set differences empty. 10 asymmetric edges, 96 bidirectional pairs. Rainbow Road has exactly one incoming edge (Peach Stadium) and no outgoing edges.
- [Super Mario Wiki — Route](https://www.mariowiki.com/Route) reports 202 routes and the same ten one-way connections. Its [game article](https://www.mariowiki.com/Mario_Kart_World) describes 30 main and 18 sub-courses. Community evidence may share upstream observations; no independence of data collection is established.

## Patch impact
[Nintendo US update history](https://en-americas-support.nintendo.com/app/answers/detail/a_id/68580/) and [UK update history](https://www.nintendo.com/en-gb/Support/Nintendo-Switch-2/Game-Updates/How-to-Update-Mario-Kart-World-2842542.html) list 1.8.0 (2026-09-09), 1.9.0 (2026-11-24) and 1.9.1 (US 2026-12-03). 1.8.0 added 10 sub-courses; 1.9.0 added eight more and changed routes/physics. The six directly identified directed VS legs below already exist in the 202-edge graph; their times need remeasurement, not new endpoint pairs.

| From | To | Change | On historical CW S route |
|---|---|---|---|
| DK Pass | Cheep Cheep Falls | river path | no |
| Sky-High Sundae | Cheep Cheep Falls | river path | no |
| Salty Salty Speedway | Cheep Cheep Falls | river path | yes |
| Starview Peak | Cheep Cheep Falls | river path | no |
| Wario Shipyard | Cheep Cheep Falls | river path | no |
| Moo Moo Meadows | Mario Circuit | curve changed | no |

This list is a priority list, not an exhaustive accounting of timing changes. General physics and item changes can affect all edges. Do not apply old timing values to the latest patch by default.

## Category evidence
[Speedrun.com leaderboard](https://www.speedrun.com/mkworld) and [news](https://www.speedrun.com/ja-JP/mkworld/news) show separate 40 Tracks and Travelling Plumber categories, patch partitions Pre-1.8 / 1.8+, COM/item settings, and rewind metadata. The older [community description](https://www.reddit.com/r/MarioKartWorld/comments/1mubfr5/) describes each of the 30 locations once and Peach Stadium to Rainbow Road last. The dynamic current detailed rules were not retrievable; do not infer the exact treatment of variant courses, race-menu choices, rewind, or timing boundaries from the historical rules alone. Confirm with category moderators before declaring submission compatibility.

## Timing data and release gate
- [July 2025 community spreadsheet](https://docs.google.com/spreadsheets/d/1zbeTlCvm7pjsyWCRCuac9uCZOjsYG8vDkB06YDepGaY/edit) remains a historical reference, not licensed for bundling here; explicit reuse permission and timing definition are unresolved.
- [2025 timing discussion](https://www.reddit.com/r/MarioKartWorld/comments/1ltf57c/) describes average measurements from video. [Historical record](https://www.speedrun.com/mkworld/runs/m7l60j0y) provides contributor credit. No fresh time samples extracted in this audit.
- Another [community practice spreadsheet](https://www.reddit.com/r/MarioKartWorld/comments/1t8hy2b/reflection_after_practicing_every_intermission_in/) is a candidate lead only; data, conditions and reuse permission have not been checked.
- Minimum metadata for each sample: game patch, directed from/to or initial race, route variant/shortcut, COM/items category, rewind policy, vehicle/character, timing convention (in-game vs wall clock, menu/load inclusion), source video and start/end offsets, permission, count. Do not mix these settings merely because endpoints match.
- Next gate: confirm current category rules; acquire permission or independently measure the 6 priority legs plus every other edge and 29 potentially feasible start costs; verify a complete actual 1.9.1 run including timing convention. Current browser records do not yet partition by game patch or COM settings; use separate profiles/records and avoid pooling until metadata support is added.
- No in-game verification, current category certification, new timing dataset, or measured fastest route in this audit.

## Recommended product decision
Keep the current topology planner, do not silently expand to 48 vertices. Change UI language to state that two community source graphs agree on 202 base-course connections, with actual 1.9.1 compatibility not verified. Prioritize patch/category-specific timing profiles and reproducible data collection over adding further optimization features.
