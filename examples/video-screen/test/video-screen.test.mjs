// The video-screen example run with Node's kit: the tree passes the screen validator with the video node kept, and a tap swaps `source`.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createKino } from "../../../sdk/kino-shim.mjs";
import { loadPlugin } from "../../../sdk/sandbox.mjs";
import { checkScreenTree } from "../../../sdk/screen.mjs";

const DIR = join(dirname(fileURLToPath(import.meta.url)), "..");
const MANIFEST = JSON.parse(readFileSync(join(DIR, "kino-plugin.json"), "utf8"));
const quiet = { log() {}, info() {}, warn() {}, error() {} };
const { kino } = createKino(MANIFEST, { lang: "es-CO" });
const { plugin: P } = await loadPlugin(join(DIR, "plugin.js"), kino, { console: quiet });

const videoOf = (t) => JSON.stringify(t).match(/"type":"video"[^}]*\}[^}]*\}/)?.[0];

test("the tree keeps the video node, defaulting to the first channel", async () => {
  const tree = await P.screen({ state: {} });
  const r = checkScreenTree(tree, "es", undefined, { apiVersion: 36 });
  assert.deepEqual(r.dropped, []);
  assert.ok(videoOf(r.tree));
  assert.match(videoOf(tree), /"channel":"one"/);
});

test("a tap sets the state and the re-render swaps the source, same key", async () => {
  const ans = await P.screenEvent({ name: "pick", arg: "two", state: {} });
  assert.deepEqual(JSON.parse(JSON.stringify(ans)), { state: { channel: "two" } });
  const v = videoOf(await P.screen({ state: ans.state }));
  assert.match(v, /"key":"tv"/);
  assert.match(v, /"channel":"two"/);
  assert.equal(await P.screenEvent({ name: "pick", arg: "nope", state: {} }), null);
});
