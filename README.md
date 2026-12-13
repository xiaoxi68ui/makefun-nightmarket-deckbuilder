# THREE LANTERNS — Kept cards ferment: 11 → 17 → 26 · 64 Cards, 27 Relics, 16 Customers, 12 Events, 3 Acts (v2)

[![bounty](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/xiaoxi68ui/makefun-nightmarket-deckbuilder/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/xiaoxi68ui/makefun-nightmarket-deckbuilder/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)

Entry for the make.fun bounty **“Make the best roguelike deckbuilder game”**:
<https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600>

## The idea

You run a night-market food stall under three lanterns. **Your deck is your
menu** — and the menu rewrites itself while you cook.

- **Fuse:** drop two ingredients into one of three lane pots — **Wok, Grill, Dessert** — then cook. The fusion becomes a brand-new dish
  card that goes to your discard, shuffles back into your deck, and stays in
  your menu for the rest of the night. Named recipes (Chili + Pork =
  Firecracker Pork), lane tags, heat and seasoning all make bigger dishes.
- **Ferment:** you never discard your hand. Cards you keep ferment and gain
  serve value every turn — but you only draw back up to five, so hoarding
  power clogs your draw.
- **Customers are the enemies:** each queues with an intent — a craving
  (spicy / sweet / hot / smoky / fresh / cheap / fancy), patience turns
  before they storm off, and gold pay. Match the craving for +50%
  satisfaction and a tip. Picky critics accept only fused or signature
  dishes; influencers pay double but barely wait; rain can close your
  dessert lane.
- **One night route, 3 acts:** Lantern Row → Smoke Alley → Dawn Gate, a
  visible map of rooms — open stall, busy stalls, challenges (relics),
  night market (buy / remove / upgrade), rain shelter, old regular events —
  ending at the **Dawn Inspection**, a three-phase boss
  (Hygiene Check → Ledger Audit tax → Final Taste, dishes only).
- **64-card pool** (23 ingredients, 10 fire, 11 seasoning, 10 signature
  dishes, 10 equipment); **27 relics**; **20 named fusion recipes**;
  **16 customer archetypes**; **12 night events**; **12 route stops**;
  an in-game **Atlas** (press `A`) proving every count;
  **Lantern Combo**: craving-matched serves light the three lanterns on
  the string over your stall — three lit bursts into +1 Flame and a draw,
  and your stall visibly
  levels up (Lv.1-5) as you serve more customers; gold / reputation / freshness resources; heat
  difficulty (0–3 🌶), quick-night mode, seeded runs, and a localStorage
  save so you can continue tonight.

## Play

Keyboard, mouse and touch all work: click a card, then click its target (a
customer or intent card to serve, a pot or fusion preview to fuse, season,
cook or reclaim). Keys `1–9`/`0` or `Tab` pick a card, `Q/W/E` aim at pots
(and cook/reclaim with no card picked), `Z/X/C` at customers, `Space` ends
the turn, `1–3` choose rooms/rewards, `A` opens the Atlas, `D` views your
deck, `P` pauses, `M` mutes. Quitting from pause replays the current stop
from the last map checkpoint.

Everything is procedural: the lantern-lit street, queueing customers with
distinct builds and expressions, steaming pots, card illustrations, and a
pentatonic WebAudio score with synthesized sizzle/coin/bell SFX. No
libraries, no image or audio files, no network requests.

## How it is built

Plain static files, no build step. All art, code, names and sounds are
original to this entry; there are no external assets.

| File | What |
| --- | --- |
| `game/index.html` | Page shell |
| `game/src/data.js` | 64 cards, 27 relics, 20 recipes, 16 customers, 12 events, 3 acts, boss phases, map nodes |
| `game/src/logic.js` | Pure rules: deck/hand, fusion, fermentation, serving, patience, boss, shop, save (shared by browser + tests) |
| `game/src/art.js` | Procedural street scene, customers, pots, lanterns, steam |
| `game/src/icons.js` | One procedural illustration per card/relic icon |
| `game/src/render.js` | Battle / map / market / choice rendering, cards, intents, HUD |
| `game/src/main.js` | Screens, input, animation, persistence, screenshot staging (`?shot=cover\|map\|relic\|boss`): EXACT winning cover, route map, relic choice, Dawn Inspector boss |
| `game/src/audio.js` | Procedural WebAudio music + SFX |
| `tests/run.mjs` | Automated tests: draw/shuffle, fusion, fermentation, settlement, patience, boss phases, seed reproducibility, save round-trip, full-run simulation |
| `main.ts` | make.fun entry program: copies `game/` + `screenshots/` to the output dir, writes `dossier.json` |
| `vendor/makefun-game.ts` | Official kit library, unchanged |

## Run it

```sh
python3 -m http.server --directory game 8080   # then open http://localhost:8080
node tests/run.mjs                             # automated tests
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # build the dossier
```

MIT licensed — see `LICENSE`.
