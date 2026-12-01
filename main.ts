// Sunny Patch — the entrypoint the grader runs (Node 22, stdlib only).
// It hands the game in: copies game/ and screenshots/ from beside this
// file into /output (or $MAKEFUN_OUTPUT_DIR) and writes /output/dossier.json
// with buildDossier from the vendored make.fun library. The program runs
// twice and both runs must write the same bytes, so nothing here depends
// on time, randomness or the environment beyond the output directory.
import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildDossier,
  DossierError,
  type DossierCaps,
} from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(outDir, { recursive: true });
cpSync(join(here, 'game'), join(outDir, 'game'), { recursive: true });
mkdirSync(join(outDir, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });
}

// The caps the scorer enforces: 160 KiB of source text, at most 4
// screenshots of 256 KiB each, game/ under 993 entries / 48 MiB.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(outDir, 'dossier.json'), buildDossier(outDir, caps));
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`main.ts: no dossier.json written: ${err.message}`);
    process.exitCode = 1;
  } else {
    throw err;
  }
}

// The grader reads /output as another user, so every file it holds must
// be world-readable and every directory world-traversable — including
// files the copy above may have brought in with tighter modes.
import { chmodSync, readdirSync, statSync } from 'node:fs';

function makeReadable(dir: string): void {
  chmodSync(dir, 0o755);
  for (const entry of readdirSync(dir)) {
    const path = join(dir, entry);
    const st = statSync(path);
    if (st.isDirectory()) makeReadable(path);
    else if (st.isFile()) chmodSync(path, 0o644);
  }
}

if (process.exitCode !== 1) {
  makeReadable(outDir);
  console.log(`Sunny Patch handed in: ${outDir}/dossier.json written.`);
}
