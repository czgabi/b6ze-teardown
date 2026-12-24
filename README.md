# B6ZE teardown

The 1.6 engine of the first Mazda MX-5 (NA, 1989 to 1993) in 3D. Take it apart and put it together step by step, watch it run, watch it fail, and look up torques, part numbers, faults, engine versions, swaps and tuning.

The rule of the project: every fact has a source and a rating. Where nothing was found, it says "not found".

## Open it

**[czgabi.github.io/b6ze-teardown](https://czgabi.github.io/b6ze-teardown/)**, on a computer or a phone. It loads about 8.5 MB once.

The whole app is one file, `index.html`, which also works from the disk without internet: build it as below, or [download it](https://czgabi.github.io/b6ze-teardown/b6ze-teardown.html) (right click, save as).

It needs a browser from 2023 or later with WebGL 2. Tried on Windows with a GTX 1070 Ti: Edge, Firefox, and Safari's engine (WebKit) at iPhone size. The phone layouts, upright and on the side, are tested in a small window with touch input. Not tried yet: real phones, Safari on a Mac, graphics built into the processor.

## Build it

Node 22 or later.

```sh
npm install
npm run geometry     # the solids, about two minutes; a group name after it builds only that group
npm run page         # index.html
npm run view         # http://localhost:5178, rebuilds while you edit
```

## What is where

| Place | What |
|---|---|
| `parts.json` | The engine of the model: parts, sizes, steps, torques, sources. Made by `npm run parts` |
| `more.json` | Other engines, swaps and tuning. Made by `npm run more` |
| `SOURCES.md` | What is verified, what is estimated, what conflicts, and the weakest parts |
| `research/` | What was found, by topic. Edit here, never in the two files above. `overrides.json` and `fixes_*.json` have the last word |
| `research/checks/` | Second readings by somebody else |
| `src/model/` | The solids, in code. Rules and shared positions in `docs/MODEL.md` |
| `src/app/` | The page. `views/` holds one file per page, and `views/CONTRACT.md` how they plug in |
| `src/*.mjs` | Mechanism, teardown order, jobs, poses |
| `tools/` | Build and checks. The first line of each file says what it does |
| `tests/` | `npm run test:data` takes seconds, `npm test` takes minutes |
| `LICENSE`, `THIRD_PARTY_NOTICES.md` | Ours, and those of the libraries and fonts inside the page |
| `docs/` | Progress, model rules, evidence rules, parts list, and notes on conflicts and gaps in the sources |
| `reference/` | Photos and models for measuring. Only its README is in git |

## The two cranks

SNC, short nose crank: four slots in the crank pulley. LNC, long nose crank: eight slots. The model is an SNC engine from 1990. Several torques and parts differ, so look before you order or tighten.

## Before you rely on it

This is a hobby project, not a Mazda publication, and Mazda has nothing to do with it. Mazda, MX-5 and Miata are trade marks of Mazda Motor Corporation. No shape in the model is a factory drawing. Check torques against the workshop manual for your own car.

## Licence

[MIT](LICENSE): use it, change it, share it, keep the notice. That covers the code, the model and the texts written here. It does not cover what the sources link to, nor the libraries and fonts inside the page, which have [their own licences](THIRD_PARTY_NOTICES.md).
