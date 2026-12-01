// Ashen Vale: Last Hearth — entry builder.
//
// Running `node main.ts` copies the playable game and its screenshots
// into the output folder the scorer reads, then writes dossier.json
// with the vendored make.fun helper. Node standard library only, so the
// same command runs anywhere Node 22 does, and two runs write the
// same bytes.

import { cpSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { buildDossier, DossierError } from './vendor/makefun-game.ts';

// Paths resolve from this file's folder, so the build works from any
// working directory the grader chooses.
const here = dirname(fileURLToPath(import.meta.url));

// The grader sets MAKEFUN_OUTPUT_DIR; a local run falls back to /output.
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(outDir, { recursive: true });
cpSync(join(here, 'game'), join(outDir, 'game'), { recursive: true });
cpSync(join(here, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });

// Caps mirror the bounty's gate: a 160 KiB dossier text budget, at most
// four screenshots of 256 KiB each, and room for the game tree itself.
try {
  const dossier = buildDossier(outDir, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
    game_path_max_bytes: 1000,
  });
  writeFileSync(join(outDir, 'dossier.json'), dossier);
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`main.ts: dossier refused: ${err.message}`);
    process.exitCode = 1;
  } else {
    throw err;
  }
}

console.log(`Ashen Vale: game + screenshots copied to ${outDir}, dossier.json written.`);
