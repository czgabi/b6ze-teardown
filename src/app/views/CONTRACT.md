# Views: pages beside the 3D engine

One file per view: `src/app/views/<id>.js` plus `src/app/views/<id>.css`. The page's owner (main.js) keeps the registry, the navigation and the layout.

```js
export const view = {
  id: 'bolts', name: 'Bolts and torques', tip: 'one short sentence',
  engine: 'beside',              // 'beside' keeps the live engine next to the view, 'none' gives the view the whole stage
  make({ host, app, facts, D, K, flows }) {   // called once, on first opening. host = empty scroll container, class "v v-<id>"
    return { show() {}, hide() {}, sync(S) {}, frame(A, th) {} };  // all optional
  } };
```

- `show` / `hide`: opened or closed. `sync(S)`: the state changed (selected part `S.part`, hovered part `S.hover`, step, direction). `frame(A, th)`: every drawn frame, only while visible; must stay under 1 ms: change existing nodes, create none.
- Host width runs from 340 to 1600 px. Use CSS container queries (`container-type: inline-size` is set on the host) or a ResizeObserver, never window width.
- Talk to the engine only through `app`: `select(id)`, `hover(id|null)`, `goTo(i)`, `setMode('guide'|'run'|'explore')`, `set({...})`, `preset(name)`, `togglePlay()`. Read `app.S`. If something is missing, ask the page's owner; do not edit main.js.
- `app.openView(id | null, args)` opens a view; `args` arrive in `show(args)`. In the address bar: `#/<id>/<item>`. From the address `args.exact` is true: show exactly that, also when no item follows (then the list).
- A view that needs the engine in another mode says `mode: 'run'` or `mode: 'explore'`. main.js borrows that mode, and gives back mode, step, angle, cut, camera and a broken belt when the view closes. Keep no copy of your own.
- A setting has one owner, `app.S`. A control in a view calls `app.set({...})` and shows what `sync(S)` brings back.
- Links into the guide use `app.goTo(i, dir?)`. It closes the view, keeps the direction and offers the way back. Say "Go to the step"; for lighting a part, "Show the part". A second click on a lit part clears it.
- Every rule in `<id>.css` starts with `.v-<id>`. Use the variables and small components already in `src/app/style.css` (chips for ratings, buttons, table styles, `srcs`) so that all pages look like one.
- DOM helpers: `src/app/dom.js`. Data: `facts` (`src/app/facts.js`) and `facts.P` (parts.json). Nothing is typed into a view that parts.json does not hold: missing data goes to the lead with its source, or is shown as not found.
- Every claim carries its rating and link, as on the cards. INFERRED, INVENTED, GENERAL KNOWLEDGE, CONTESTED and "not re-checked" stay visible without hovering.
- Keyboard works, focus is visible, colour is never the only sign, reduced motion is respected, works from file:// offline.
