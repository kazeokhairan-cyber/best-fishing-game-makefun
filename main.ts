// Dawnwater Ledger — a lake fishing game entered in make.fun's best-fishing-game bounty.
// One lake, three spots (Reed Shallows, Lily Cove, Deep Channel), nine invented species,
// and a ledger that counts every catch: aim the ring, charge the cast, read the bobber,
// then fight the fish on a tension meter — reel in the green, give line on the run.
// Sell the creel, buy better rod, line and lure, and chase Old Lantern at dusk.
// The game is this directory's game/ folder: plain static files (index.html, one
// stylesheet, ES modules under src/: species, world, fishing, render, panels, audio,
// particles) that a desktop browser loads offline, no library, no network request.
// This program hands it in: it copies game/ and screenshots/ from beside this file to
// /output and writes /output/dossier.json with the vendored make.fun library.
// Screenshots: 1-cover.jpg is Old Lantern leaping on the line at dusk with the tension
// meter up, then a Moonmirror landed and logged, the ledger and tackle shop showing
// what the day was worth, and the title over Lily Cove.
//
// Serve it locally with `node serve.ts`, then open http://localhost:8080.
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The scorer's caps: only text_max_bytes shapes the dossier bytes; the rest refuse an
// entry the scorer would refuse anyway (over 4 screenshots or one over 256 KiB, over
// 993 entries in game/, over 48 MiB of game files, a game/ path over 1000 bytes).
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  console.log('dossier.json written to', out);
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`main.ts: no dossier.json written: ${err.message}`);
    process.exitCode = 1;
  } else {
    throw err;
  }
}
