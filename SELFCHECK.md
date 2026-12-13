# SELFCHECK — TIDE & TALLY vs best-fishing-game-20261213-1200 rules

Checked 2026-12-13 evening (Beijing) against the bounty page and
the kit's RULES.txt. Bounty: $100 USDC / 50 places, 1st $20,
opened 2026-12-13 20:00 Beijing, closes 2026-12-14 20:00 Beijing.
No entry fee shown on the page or in the full brief — 0 cost.

| # | Rule | Verdict |
|---|------|---------|
| 1 | Complete fishing game in screenshots: water, a line, a fish on the end of it, a catch that is counted, a log or shop showing what the day was worth | PASS — cover: lake, taut line, Pearl Sturgeon leaping on the line, tally sidebar counting 5 fish / 367 coins + species log; bite shot: bobber + !; catch card: Moon Koi counted as catch #6; dusk shot: full log & dock shop with sell price |
| 2 | Played with keyboard and mouse in desktop Chrome | PASS — SPACE/mouse hold-release cast, strike, reel; 1/2/3 spots, B bait, L log/shop, M mute, R restart; buttons mirror every key |
| 3 | Static files under game/, no build step, no network request; everything loaded is under game/ or a data: URI | PASS — index.html + style.css + ES modules only; grep shows zero http(s) URLs in game/; no external assets/fonts/libraries |
| 4 | Original idea, art, sounds, music, names | PASS — TIDE & TALLY, 12 invented species, all art drawn in code, all sound WebAudio-synthesised |
| 5 | main.ts at repo root copies game/ + screenshots/ to /output and writes dossier.json via buildDossier from vendor/makefun-game.ts | PASS — hand-in run twice locally, outputs byte-identical (diff clean), dossier.json 611,946B ≤ 1.5 MiB |
| 6 | vendor/makefun-game.ts is the kit's copy, unchanged | PASS — sha256 dc671875… matches the kit starter byte for byte |
| 7 | LICENSE at root is OSI-approved | PASS — MIT (kit starter license) |
| 8 | screenshots/: 3–4 PNG/JPEG, real renders, first by name is cover, each ≤256 KiB, long side ≤1280, short side ≥480 | PASS — 4 JPEGs, 1280×812, 89–110 KB, rendered headless-Chrome from ?shot= scenes staged by real play |
| 9 | game/ caps: ≤993 entries, ≤48 MiB, index.html ≤1 MiB | PASS — 10 files, ~64 KB total |
| 10 | Public GitHub repo owned by the entrant, created at/after opening (2026-12-13T12:00Z) | PASS — vu4292361-hub/tide-and-tally created 2026-12-13T12:14:11Z, public |
| 11 | README carries the competition's three live make.fun badges, no placeholders | PASS — competition + rank + reward badges with vu4292361-hub/tide-and-tally filled in |
| 12 | GitHub About: description, website link, makefun topic | PASS — description set, homepage = bounty page, topics include makefun |
| 13 | Session started at/after opening; transcripts bundled for the gate | Session began 2026-12-13 20:05 Beijing (after 20:00 opening); bundle + kit check prepared before the signature step — see SUBMISSION.md |
| 14 | Entry signed by the account-linked Solana wallet; prize claimed to that wallet | NOT DONE BY DESIGN — Vũ's own step; nothing signed, nothing submitted, 0 spend |
| 15 | Game actually plays end to end | PASS — `node main.ts --self-test` 16/16: bot plays a full day to dusk, lands counted catches, sells, buys upgrades, rolls to day 2; determinism, ranges, spook, snap paths covered |

Blind rounds (Beijing): 2026-12-14 02:00 / 08:00 / 14:00 /
20:00 final (= deadline). Earlier submission enters more rounds;
latest graded entry counts (max 10/day, 20 total).
