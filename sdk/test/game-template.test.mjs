// init --kind game + game/build-files.mjs: the starter template, automatic file hashes, v2 signing, validate's screen.web checks.
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { scaffold } from "../init.mjs";
import { validate } from "../validate.mjs";
import { buildFiles } from "../game/build-files.mjs";
import { generateAuthorKey, verifyEntry } from "../seal.mjs";

const SDK = join(dirname(fileURLToPath(import.meta.url)), "..");
const sha = (b) => createHash("sha256").update(b).digest("hex");
const fresh = (name = "mi-juego") => {
  const root = mkdtempSync(join(tmpdir(), "kino-game-"));
  const dir = join(root, name);
  scaffold(dir, { kind: "game" });
  return { root, dir };
};
const manifestOf = (dir) => JSON.parse(readFileSync(join(dir, "kino-plugin.json"), "utf8"));

test("init --kind game writes a folder validate accepts, with the kit inside and no network host", async () => {
  const { root, dir } = fresh();
  try {
    const m = manifestOf(dir);
    assert.equal(m.apiVersion, 41);
    assert.deepEqual(m.capabilities, ["screen"]);
    assert.deepEqual(m.hosts, []);
    assert.equal(m.screen.web.entry, "game/index.html");
    assert.equal(m.screen.web.orientation, "any");
    assert.equal(m.screen.web.offline, true);
    for (const f of ["game/index.html", "game/main.js", "game/kit/index.mjs", "game/kit/engine.mjs", "game/sprites/README.md", "game/sprites/box.png", "plugin.js", "README.md", "package.json"]) assert.ok(existsSync(join(dir, f)), f);
    assert.ok(!existsSync(join(dir, "game/kit/build-files.mjs")), "the build tool is not shipped to the page");
    assert.ok(!existsSync(join(dir, "game/kit/pack-atlas.mjs")) && existsSync(join(dir, "game/kit/debug.mjs")), "the atlas packer is a tool, the debug module ships");
    assert.ok(m.screen.web.files.some((f) => f.path === "game/index.html"));
    assert.ok(m.screen.web.files.every((f) => !f.path.endsWith(".md")), "README.md of sprites is not an allowed extension and is not listed");
    const r = await validate(dir);
    assert.deepEqual(r.problems, []);
    assert.deepEqual(r.warnings ?? [], [], "no placeholder-host warning");
  } finally { rmSync(root, { recursive: true, force: true }); }
});

test("buildFiles hashes match crypto sha256, sorted, and a changed sprite changes only its entry", () => {
  const { root, dir } = fresh();
  try {
    const a = buildFiles(dir);
    assert.deepEqual(a.map((f) => f.path), [...a.map((f) => f.path)].sort());
    for (const f of a) {
      const b = readFileSync(join(dir, f.path));
      assert.equal(f.bytes, b.length);
      assert.equal(f.sha256, sha(b));
    }
    writeFileSync(join(dir, "game/sprites/box.png"), Buffer.from("different png bytes"));
    const b = buildFiles(dir);
    const diff = b.filter((f, i) => JSON.stringify(f) !== JSON.stringify(a[i]));
    assert.deepEqual(diff.map((f) => f.path), ["game/sprites/box.png"]);
  } finally { rmSync(root, { recursive: true, force: true }); }
});

test("a disallowed extension, an empty file and an over-limit total are refused with a clear message", () => {
  const { root, dir } = fresh();
  try {
    writeFileSync(join(dir, "game/evil.exe"), "x");
    assert.throws(() => buildFiles(dir), /game\/evil\.exe.*extension/);
    rmSync(join(dir, "game/evil.exe"));
    writeFileSync(join(dir, "game/empty.txt"), "");
    assert.throws(() => buildFiles(dir), /game\/empty\.txt.*empty/);
    rmSync(join(dir, "game/empty.txt"));
    writeFileSync(join(dir, "game/big.json"), Buffer.alloc(8000001, 97));
    assert.throws(() => buildFiles(dir), /game\/big\.json.*8000000/);
    rmSync(join(dir, "game/big.json"));
    mkdirSync(join(dir, "game/data"));
    for (let i = 0; i < 4; i++) writeFileSync(join(dir, `game/data/p${i}.json`), Buffer.alloc(7000000, 97));
    assert.throws(() => buildFiles(dir), /24000000/);
  } finally { rmSync(root, { recursive: true, force: true }); }
});

test("a missing entry and a bad file name are refused", () => {
  const { root, dir } = fresh();
  try {
    assert.throws(() => buildFiles(dir, { entry: "game/nope.html" }), /entry/);
    writeFileSync(join(dir, "game/bad name.png"), "x");
    assert.throws(() => buildFiles(dir), /bad name\.png/);
  } finally { rmSync(root, { recursive: true, force: true }); }
});

test("the CLI writes files into the manifest and --sign signs v2 so verifyEntry accepts it", () => {
  const { root, dir } = fresh();
  try {
    const key = generateAuthorKey();
    writeFileSync(join(dir, "author.pem"), key.pem);
    const run = (...args) => spawnSync(process.execPath, [join(SDK, "game", "build-files.mjs"), dir, ...args], { encoding: "utf8" });
    let r = run();
    assert.equal(r.status, 0, r.stderr);
    assert.deepEqual(manifestOf(dir).screen.web.files, buildFiles(dir));
    r = run("--sign", join(dir, "author.pem"), "--repo", "owner/repo");
    assert.equal(r.status, 0, r.stderr);
    const m = manifestOf(dir);
    assert.ok(verifyEntry(m.signature, readFileSync(join(dir, "plugin.js")), "owner/repo", m.id, m.version, m));
    // signed with the files: a changed sprite without re-signing no longer verifies
    writeFileSync(join(dir, "game/sprites/box.png"), "changed");
    const m2 = { ...m, screen: { ...m.screen, web: { ...m.screen.web, files: buildFiles(dir) } } };
    assert.ok(!verifyEntry(m.signature, readFileSync(join(dir, "plugin.js")), "owner/repo", m.id, m.version, m2));
    assert.notEqual(run("--sign", join(dir, "author.pem")).status, 0, "--sign needs --repo");
  } finally { rmSync(root, { recursive: true, force: true }); }
});

test("validate reports a declared web file that is missing, changed or undeclared-entry", async () => {
  const { root, dir } = fresh();
  try {
    const mf = join(dir, "kino-plugin.json");
    writeFileSync(join(dir, "game/main.js"), readFileSync(join(dir, "game/main.js"), "utf8") + "\n// edited\n");
    let r = await validate(dir);
    assert.ok(r.problems.some((p) => /game\/main\.js/.test(p) && /sha256|hash/i.test(p)), r.problems.join("|"));
    buildAgain(dir);
    rmSync(join(dir, "game/sprites/box.png"));
    r = await validate(dir);
    assert.ok(r.problems.some((p) => /game\/sprites\/box\.png/.test(p) && /not found|missing/i.test(p)), r.problems.join("|"));
    const m = manifestOf(dir);
    m.screen.web.entry = "game/other.html";
    writeFileSync(mf, JSON.stringify(m));
    r = await validate(dir);
    assert.ok(r.problems.some((p) => /entry/.test(p)), r.problems.join("|"));
  } finally { rmSync(root, { recursive: true, force: true }); }
});

function buildAgain(dir) {
  const r = spawnSync(process.execPath, [join(SDK, "game", "build-files.mjs"), dir], { encoding: "utf8" });
  assert.equal(r.status, 0, r.stderr);
}

test("buildFiles accepts BMFont .fnt and .xml files", () => {
  const { root, dir } = fresh();
  try {
    writeFileSync(join(dir, "game/font.fnt"), "info face=x\n");
    writeFileSync(join(dir, "game/font.xml"), "<font/>");
    const paths = buildFiles(dir).map((f) => f.path);
    assert.ok(paths.includes("game/font.fnt") && paths.includes("game/font.xml"));
  } finally { rmSync(root, { recursive: true, force: true }); }
});
