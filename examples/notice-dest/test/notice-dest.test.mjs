// The notice-dest example run with Node's kit: route.args.dest picks the detail or home.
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

const json = (t) => JSON.stringify(t);
const render = async (route) => {
  const tree = await P.screen({ state: {}, route });
  assert.deepEqual(checkScreenTree(tree, "es", undefined, { apiVersion: 36 }).dropped, []);
  return json(tree);
};

test("no args -> home", async () => {
  const t = await render({});
  assert.match(t, /"key":"home"/);
  assert.doesNotMatch(t, /couldn't find/);
});

test("dest movie:2 -> its detail, on first render and on open", async () => {
  assert.match(await render({ args: { dest: "movie:2" } }), /Second Movie/);
  const ans = await P.screenEvent({ name: "open", state: {}, route: { args: { dest: "movie:2" } } });
  assert.match(json(await P.screen({ state: ans.state })), /"key":"detail"[\s\S]*movie:2/);
});

test("unknown dest -> home with the not-found line", async () => {
  const t = await render({ args: { dest: "nope:9" } });
  assert.match(t, /"key":"home"/);
  assert.match(t, /couldn't find/);
  const ans = await P.screenEvent({ name: "open", state: {}, route: { args: { dest: "home" } } });
  assert.match(json(await P.screen({ state: ans.state })), /"key":"home"/);
});
