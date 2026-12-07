# Sunset Strikers — 5v5 Soccer

[![bounty](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/gshop0164-commits/soccer-sunset-strikers/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/gshop0164-commits/soccer-sunset-strikers/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)

A complete 5v5 soccer game played in the browser from static files — no network
needed. Sunset Strikers (coral) host Teal Tide (teal) in a two-minute match under
a sunset sky, with a roaring crowd, stamina-driven sprints, and a full-time whistle.

## How to play

- **WASD / arrow keys** — move the highlighted player (control auto-switches to
  the teammate nearest the ball)
- **Space** — shoot at goal, aimed with the mouse
- **X** — pass to the best teammate in the mouse's direction
- **Click** — pass toward the mouse
- **Shift** — sprint (drains stamina, shown above the controlled player)
- **Enter** — kick off · **R** — restart after full time

## What is inside

- A striped pitch with marked penalty boxes, centre circle, goals with nets,
  and stands full of fans who jump when a goal goes in
- Real match flow: kickoff, goals with a celebration banner and confetti,
  a 2:00 clock, and a full-time screen with the final score
- Team AI: goalkeepers hold their line and rush loose balls, defenders and
  midfielders shape around the ball, forwards push up when their team has it
- Ball physics: rolling friction, rising shots that arc and land, goal-net
  containment, and defender steals on slow balls
- Synthesised WebAudio sounds: kicks, passes, whistles, and crowd cheers

## Play it

Serve `game/` with any static server and open `game/index.html`, or run
`node serve.ts` if present. Screenshots live in `screenshots/`.
