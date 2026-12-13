# Player clock: a plugin in the player slot

An example of the **player slot** (apiVersion 23, Kino 0.9.83): the time and the date in the top-right corner of the TV player and, with `surfaces` (apiVersion 38), on the phone's video and music players too,
with no network. One `overlay` text element (shown with the controls, not all the time), `HH:mm` on the first line and the date on the second, in Spanish or English by the
person's language; Kino asks again every 60 seconds (the longest `refreshMs` it allows).

- **Manifest:** `capabilities: ["playerSlot"]` and `"slot": { "surfaces": ["tv", "phone", "music"], "elements": [{ "id": "clock", "kind": "text", "mode": "overlay" }] }` (drop `surfaces` for the TV only).
  An `overlay` element asks for no approval at install (a `fixed` one, always on screen, asks with a red line); change `mode` to `fixed` for a clock that never hides.
- **`hosts`:** the manifest rules require at least one entry (empty is allowed only with a `url` setting), so the manifest names
  `kinotvapp.github.io`; the plugin never calls it.
- **Exports:** `playerSlot(context)` answers `{ items: [{ id: "clock", text }], refreshMs: 60000 }`; `playerSlotAction` is required
  by the capability but this slot has no button, so Kino never calls it.
- **Pure text:** `src/clock.js` turns a `Date` into the two lines (local time); a test feeds it fixed instants.

## How it is built

```
src/
  clock.js        clockText(date, lang): "21:05\nmié 4 nov"
  index.js        the entry: playerSlot, playerSlotAction
scripts/
  build.mjs       bundles src/ into plugin.js
plugin.js         what Kino loads: one ES module, generated
kino-plugin.json
```

`node scripts/build.mjs` writes `plugin.js` (`--check` fails when it is out of date; a test in `plugins/sdk/test/player-slot.test.mjs`
compares them). Kino loads exactly one file, so the bundle is what ships.

## Try it

```bash
node sdk/run.mjs docs/plugins/examples/player-clock playerSlot            # the frame Kino keeps
node sdk/run.mjs --context '{"lang":"en-US"}' docs/plugins/examples/player-clock playerSlot
node sdk/validate.mjs docs/plugins/examples/player-clock                   # also prints the red consent line
```

The guide's [player slot section](../../README.md#15-the-player-slot-playerslot-apiversion-23) has every rule.
