#!/usr/bin/env node
// Lists game/ into screen.web.files of kino-plugin.json (path, bytes, sha256) so nobody writes a hash by hand.
//   node sdk/game/build-files.mjs <pluginDir> [--entry game/index.html] [--sign <author-key.pem> --repo owner/repo]
// With --sign the manifest is signed as v2 (the signature covers these files): sign again after any change to a web file.
import { createHash } from "node:crypto";
import { readdirSync, readFileSync, realpathSync, statSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { contract } from "../contract.mjs";
import { fingerprint, signEntry } from "../seal.mjs";

const W = contract.manifest.screen.web;
const SEGMENT = /^[A-Za-z0-9._-]+$/;
/** Documentation next to the game is never shipped: it is skipped, not refused (every other extension must be allowed). */
const SKIPPED = new Set(["md"]);

function walk(root, rel, out) {
  for (const name of readdirSync(join(root, rel)).sort()) {
    const path = rel ? `${rel}/${name}` : name;
    if (statSync(join(root, path)).isDirectory()) walk(root, path, out);
    else out.push(path);
  }
}

/** The `screen.web.files` of [pluginDir]: every file under game/, sorted, `{ path, bytes, sha256 }`; throws a clear message on a refusal. */
export function buildFiles(pluginDir, { entry = "game/index.html" } = {}) {
  const root = resolve(pluginDir), paths = [];
  try { walk(root, "game", paths); } catch { throw new Error(`no game/ folder in ${root}`); }
  const files = [], seen = new Set();
  let total = 0;
  for (const path of paths.sort()) {
    const ext = path.includes(".") ? path.slice(path.lastIndexOf(".") + 1).toLowerCase() : "";
    if (SKIPPED.has(ext)) continue;
    if (!path.split("/").every((s) => SEGMENT.test(s))) throw new Error(`${path}: names may use only letters, digits, "." "_" and "-" (rename it)`);
    if (!W.extensions.includes(ext)) throw new Error(`${path}: the extension ".${ext}" is not allowed (${W.extensions.join(", ")}); remove the file`);
    const bytes = readFileSync(join(root, path));
    if (bytes.length === 0) throw new Error(`${path}: the file is empty`);
    if (bytes.length > W.maxFileBytes) throw new Error(`${path}: ${bytes.length} bytes is over the ${W.maxFileBytes} bytes a file may have`);
    if (seen.has(path.toLowerCase())) throw new Error(`${path}: another file differs only in upper/lower case`);
    seen.add(path.toLowerCase());
    total += bytes.length;
    files.push({ path, bytes: bytes.length, sha256: createHash("sha256").update(bytes).digest("hex") });
  }
  if (files.length > W.maxFiles) throw new Error(`${files.length} files is over the ${W.maxFiles} a game may have`);
  if (total > W.maxTotalBytes) throw new Error(`${total} bytes in total is over the ${W.maxTotalBytes} bytes a game may have`);
  if (!files.some((f) => f.path === entry)) throw new Error(`the entry ${entry} is not among the files of game/`);
  return files;
}

function main(argv) {
  const opt = (k) => { const i = argv.indexOf(k); return i === -1 ? undefined : argv[i + 1]; };
  const dir = argv[0];
  if (!dir || dir.startsWith("-")) {
    console.error("usage: node sdk/game/build-files.mjs <pluginDir> [--entry game/index.html] [--sign <author-key.pem> --repo owner/repo]");
    return 2;
  }
  try {
    const manifestFile = join(resolve(dir), "kino-plugin.json");
    const m = JSON.parse(readFileSync(manifestFile, "utf8"));
    if (!m.screen?.web) throw new Error(`${manifestFile} has no screen.web block`);
    const keyFile = opt("--sign");
    if (argv.includes("--sign") && (!keyFile || keyFile.startsWith("--") || !opt("--repo"))) throw new Error("--sign needs the author key file and --repo owner/repo");
    m.screen.web.files = buildFiles(dir, { entry: opt("--entry") ?? m.screen.web.entry });
    delete m.signature;
    if (keyFile) {
      m.signature = signEntry(readFileSync(join(resolve(dir), m.entry)), opt("--repo"), m.id, m.version, readFileSync(keyFile, "utf8"), m);
      console.error(`signed v2 with key ${fingerprint(Buffer.from(m.signature.authorKey, "hex"))}`);
    }
    writeFileSync(manifestFile, JSON.stringify(m, null, 2) + "\n");
    console.error(`${m.screen.web.files.length} files listed in ${manifestFile}`);
    return 0;
  } catch (e) {
    console.error(e.message);
    return 1;
  }
}

if (process.argv[1] && realpathSync(resolve(process.argv[1])) === realpathSync(fileURLToPath(import.meta.url))) process.exitCode = main(process.argv.slice(2));
