# LAST FLIGHT

[![make.fun bounty](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?ref=400yns85)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/hlm428/card-game-20261218/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000?ref=400yns85)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/hlm428/card-game-20261218/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?ref=400yns85)

Submitted to the [make.fun Best Card Game bounty](https://make.fun/bounty/best-card-game-20261218-0000?ref=400yns85).

## About & Rules

**LAST FLIGHT** is a tactical airship courier card duel built in plain static HTML, CSS, and ES modules with zero external requests. You pilot the last licensed mail airship carrying three delivery crates across five sky-pirate routes (Black Gull Pass, Broken Cloud, Iron Atoll, Wreckwind, and Crown of Storms). The 36-card deck holds four suits—**WING**, **CRATE**, **GEAR**, and **FLARE**—with values 1–9 (costing 1 fuel for 1–3, 2 fuel for 4–6, and 3 fuel for 7–9; you start each duel at 3 fuel and gain +2 per turn up to 5). Suits form a counter wheel (**WING > CRATE > GEAR > FLARE > WING** for +2 effective value) with unique suit abilities: **WING** gains +2 against higher raw rival values, **CRATE** gains +3 when paired after another Crate, **GEAR** discounts your next card by 1 fuel, and **FLARE** lowers the rival's effective value by 2. Sequence your hand to trigger four combos (**SPECIALIST** +3 damage, **DELIVERY CHAIN** +2 damage, **VERSATILE CREW** heal 3 hull, and **INTERCEPTION** cancel 3 incoming damage) while reading each of the five blockade captains' three face-up cards and visible tells. Higher effective value deals difference + 2 hull damage (ties deal 1 to both); win all five duels to earn every route stamp, or lose all three crates and watch the home island go dark.

## Play Locally

```bash
node serve.ts
```

Then open `http://localhost:8080` in a desktop browser. Use mouse clicks or keys `1`–`5` to play cards, `H` for rules, `M` to mute sound, and `R` to restart.
