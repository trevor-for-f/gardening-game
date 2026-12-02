// Sunny Patch — the entrypoint the grader runs (Node 22, standard library
// only). It copies game/ and screenshots/ from this repository into the
// output directory and writes /output/dossier.json with buildDossier from
// vendor/makefun-game.ts. The output directory is $MAKEFUN_OUTPUT_DIR
// outside the grader, or /output inside it.

import { buildDossier } from './vendor/makefun-game.ts';
import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

/** The repository root: the directory this file lives in. */
const root = dirname(fileURLToPath(import.meta.url));

/** The output directory: the grader's /output, or the local override. */
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

/** Copy one directory tree into the output, replacing any previous copy. */
function copyTree(name: string): void {
  const src = join(root, name);
  const dst = join(outDir, name);
  if (!existsSync(src)) throw new Error(`main.ts: ${name}/ is missing from the repository`);
  rmSync(dst, { recursive: true, force: true });
  cpSync(src, dst, { recursive: true });
}

mkdirSync(outDir, { recursive: true });
copyTree('game');
copyTree('screenshots');
const dossier = buildDossier(outDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
});
writeFileSync(join(outDir, 'dossier.json'), dossier);
console.log(`Sunny Patch: wrote ${join(outDir, 'dossier.json')} (${dossier.length} bytes)`);
