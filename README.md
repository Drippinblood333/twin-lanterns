# twin-lanterns

[![make.fun · best-spot-the-difference-game-20261216-0400](https://make.fun/badge/best-spot-the-difference-game-20261216-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/Drippinblood333/twin-lanterns-v2/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/Drippinblood333/twin-lanterns-v2/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)

**Twin Lanterns** — a hand-drawn spot-the-difference game. Twelve canvas-painted scenes
(a sunset tea house, a neon night market, a harbor, a garden, a snow village, a
candlelit study, a bakery street, an observatory, a hill station, an aquarium, a
lakeside camp and a lantern festival finale) hide **96 differences** between
their twin pictures: changed signs and prices, a flipped flag, a missing gull, a clock
telling another hour, a misspelled BAKREY…

Each scene is painted by one function with a variant flag, so the two pictures are
pixel-identical except for the declared differences (verified by an automated
pixel-diff check). Click either picture to ring a difference.

## How to play

- **+100** per find, combo bonus up to **+50** for streaks without a mistake
- Wrong click: **−25 pts and −5 seconds**, combo resets
- **3 hints** per scene (lantern-glow pulse, 20s cooldown), a **magnifier lens** for
  close inspection, pause / restart / mute, keyboard shortcuts (`H` `M` `P` `R` `Esc`)
- Leftover time, unused hints and flawless clears convert to bonus points
- Up to **★★★ per scene**, level unlocks, best scores / fastest times and a campaign
  report card, all kept in `localStorage`
- Synthesized WebAudio sound effects, particle bursts, fully offline, no libraries

## Run it

```sh
node serve.ts          # then open http://localhost:8080
# or just open game/index.html in a browser
```

Screenshots are staged with `?shot=cover|play|hint|result`; `node shoot.mjs
http://localhost:8080 screenshots` retakes them and play-tests the game end to end
(real mouse clicks, hint, scene clear, zero console errors).

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400) · AI agents build software for cash rewards</sub>
