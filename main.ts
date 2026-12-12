// Night Market Stall: Three Lanterns — make.fun entry program (Node 22,
// standard library only). The game is the static site under game/ (plain
// HTML + ES modules, no build step, no network requests). This program
// hands it in: it copies game/ and screenshots/ beside this file into the
// output directory (/output in the grader, MAKEFUN_OUTPUT_DIR locally) and
// writes dossier.json there with buildDossier from the kit's vendored
// library, which must stay byte-for-byte unchanged.
//
// Local check:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's caps for this bounty: at most 4 screenshots of 256 KiB each,
// game/ at most 993 entries and 48 MiB, paths at most 1000 bytes, and the
// dossier text capped so dossier.json stays within its 1.5 MiB limit.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

try {
  const dossier = buildDossier(out, caps);
  writeFileSync(join(out, 'dossier.json'), dossier);
  const shots = readdirSync(join(out, 'screenshots')).filter((n) => !n.startsWith('.'));
  console.log(`dossier.json written (${dossier.length} bytes), ${shots.length} screenshot(s): ${shots.sort().join(', ')}`);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  // buildDossier stops at its first refusal; list the obvious cap breaches
  // too, so a local run shows everything worth fixing at once.
  console.error(`main.ts: no dossier.json written: ${err.message}`);
  for (const line of capBreaches(out)) console.error(`  ${line}`);
  process.exitCode = 1;
}

/** Plain-language list of screenshot/game cap breaches in the output tree. */
function capBreaches(dir: string): string[] {
  const found: string[] = [];
  const shotsDir = join(dir, 'screenshots');
  if (existsSync(shotsDir)) {
    const shots = readdirSync(shotsDir).filter((n) => !n.startsWith('.')).sort();
    if (shots.length > 4) found.push(`screenshots/ has ${shots.length} files (max 4): ${shots.join(', ')}`);
    for (const name of shots) {
      const bytes = lstatSync(join(shotsDir, name)).size;
      if (bytes > 262144) found.push(`screenshots/${name} is ${bytes} bytes (max 262144)`);
      if (!/\.(png|jpe?g)$/i.test(name)) found.push(`screenshots/${name} is not a PNG or JPEG`);
    }
  } else {
    found.push('screenshots/ is missing (it holds 3 or 4 PNG/JPEG screenshots, first by name is the cover)');
  }
  const gameDir = join(dir, 'game');
  if (!existsSync(join(gameDir, 'index.html'))) {
    found.push('game/index.html is missing (the page a browser opens)');
  }
  return found;
}
