// main.ts — The Keeper's Lantern, handed in.
// Node 22, standard library only. It copies game/ and screenshots/ from
// beside this file into /output (or MAKEFUN_OUTPUT_DIR outside the grader)
// and writes /output/dossier.json with the vendored make.fun library, so
// the sealed scorer can check the entry and the judge can read it.
// It never deletes /output itself: it only clears the entries inside it,
// making copied entries writable first, because a copied file may keep a
// read-only mode. Both runs write the same bytes.

import { chmodSync, cpSync, existsSync, lstatSync, mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  DOSSIER_MAX_BYTES,
  DOSSIER_MAX_IMAGES,
  DossierError,
  GAME_PATH_MAX_BYTES,
  INDEX_HTML_MAX_BYTES,
  buildDossier,
  type DossierCaps,
} from "./vendor/makefun-game.ts";

const here = fileURLToPath(new URL(".", import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

function clearInside(dir: string): void {
  if (!existsSync(dir)) return;
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    const st = lstatSync(path);
    if (st.isDirectory()) {
      for (const inner of readdirSync(path, { recursive: true })) {
        const p = join(path, String(inner));
        try { chmodSync(p, lstatSync(p).isDirectory() ? 0o700 : 0o600); } catch { /* gone mid-walk */ }
      }
      chmodSync(path, 0o700);
    } else {
      chmodSync(path, 0o600);
    }
    rmSync(path, { recursive: true, force: true });
  }
}

mkdirSync(out, { recursive: true });
clearInside(out);
cpSync(join(here, "game"), join(out, "game"), { recursive: true });
mkdirSync(join(out, "screenshots"), { recursive: true });
if (existsSync(join(here, "screenshots"))) {
  cpSync(join(here, "screenshots"), join(out, "screenshots"), { recursive: true });
}

// The scorer's caps: text_max_bytes shapes the dossier's bytes; the rest
// refuse an entry the scorer would refuse, so a local run reads them here.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function walkProblems(dir: string): string[] {
  const found: string[] = [];
  const gameDir = join(dir, "game");
  if (!existsSync(gameDir) || !lstatSync(gameDir).isDirectory()) {
    found.push("dossier: game/ is missing or not a directory");
    return found;
  }
  let entries = 0;
  let bytes = 0;
  const stack: string[] = [gameDir];
  while (stack.length > 0) {
    const d = stack.pop()!;
    for (const e of readdirSync(d, { withFileTypes: true })) {
      entries++;
      const p = join(d, e.name);
      const rel = p.slice(gameDir.length + 1);
      if (Buffer.byteLength(rel) > GAME_PATH_MAX_BYTES) found.push(`dossier cap: game/${rel} path over ${GAME_PATH_MAX_BYTES} bytes`);
      if (e.isDirectory()) stack.push(p);
      else if (e.isFile()) bytes += lstatSync(p).size;
      else found.push(`dossier: game/${rel} is not a plain file`);
    }
  }
  if (entries > 993) found.push(`dossier cap: game/ has ${entries} entries (max 993)`);
  if (bytes > 50331648) found.push(`dossier cap: game/ is ${bytes} bytes (max 50331648)`);
  const index = join(gameDir, "index.html");
  if (!existsSync(index)) found.push("dossier: game/index.html is missing");
  else if (lstatSync(index).size > INDEX_HTML_MAX_BYTES) found.push("dossier cap: game/index.html over 1 MiB");
  const shotsDir = join(dir, "screenshots");
  if (!existsSync(shotsDir)) {
    found.push("dossier: screenshots/ is missing");
  } else {
    const shots = readdirSync(shotsDir).filter((n) => !n.startsWith(".")).sort();
    if (shots.length === 0) found.push("dossier: screenshots/ holds no image");
    if (shots.length > 4) found.push(`dossier cap: screenshots/ has ${shots.length} files (max 4)`);
    for (const name of shots) {
      if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) found.push(`dossier: screenshots/${name}: bad name`);
      const size = lstatSync(join(shotsDir, name)).size;
      if (size > DOSSIER_MAX_BYTES) found.push(`dossier cap: screenshots/${name} is ${size} bytes (max ${DOSSIER_MAX_BYTES})`);
    }
    void DOSSIER_MAX_IMAGES;
  }
  return found;
}

try {
  writeFileSync(join(out, "dossier.json"), buildDossier(out, caps));
  console.log("dossier.json written");
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  const problems = walkProblems(out);
  console.error("main.ts: no dossier.json written: buildDossier refuses this entry:");
  for (const line of problems.length > 0 ? problems : [err.message]) console.error(`  ${line}`);
  console.error(`(buildDossier stopped at: ${err.message})`);
  process.exitCode = 1;
}
