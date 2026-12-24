// Qingyun hand-in.
//
// Copies the playable game and its screenshots to the output directory
// (/output in the grader, MAKEFUN_OUTPUT_DIR anywhere else) and writes
// dossier.json with the kit's own library, so the dossier the judge reads
// is byte for byte the one the gate rebuilds.
//
// Run it locally with:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = dirname(fileURLToPath(import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The competition's caps: dossier text, and the screenshot count and size
// the gate allows. Passing them here means a local run refuses exactly
// what the gate would refuse, before anything is submitted.
const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
};

writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
console.log(`Qingyun (open world): game, screenshots and dossier.json written to ${out}`);
