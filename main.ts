// TIDE & TALLY — make.fun entry point (Node 22, standard library only).
// A day of fishing, counted: this file hands the game in, and
// nothing else in the repo needs a build step.
//
//   node main.ts                 hand-in: copy game/ + screenshots/ to
//                                $MAKEFUN_OUTPUT_DIR (or /output) and write
//                                dossier.json with the vendored library
//   node main.ts --self-test     headless verification of the game rules
//   node main.ts serve [--port]  play game/ locally in a browser

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const args = process.argv.slice(2);

if (args.includes('--self-test')) {
  const { runSelfTest } = await import('./game/src/selftest.js');
  process.exit((await runSelfTest()) ? 0 : 1);
} else if (args[0] === 'serve') {
  const { serveGame } = await import('./serve.ts');
  serveGame(args.slice(1));
} else {
  handIn();
}

function handIn(): void {
  const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
  mkdirSync(out, { recursive: true });
  cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
  mkdirSync(join(out, 'screenshots'), { recursive: true });
  if (existsSync(join(here, 'screenshots'))) {
    cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
  }
  // The scorer's caps, so a local run refuses exactly what the gate would.
  const caps: DossierCaps = {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
    game_path_max_bytes: 1000,
  };
  try {
    writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
    console.log('TIDE & TALLY dossier written to ' + join(out, 'dossier.json'));
    reportSizes(out);
  } catch (err) {
    if (!(err instanceof DossierError)) throw err;
    console.error('main.ts: no dossier.json written: ' + err.message);
    for (const line of explainRefusal(out, caps)) console.error('  ' + line);
    process.exitCode = 1;
  }
}

function reportSizes(out: string): void {
  const dossier = statSync(join(out, 'dossier.json')).size;
  const shots = readdirSync(join(out, 'screenshots'))
    .map((name) => `${name} ${statSync(join(out, 'screenshots', name)).size}B`)
    .join(', ');
  console.log(`dossier.json ${dossier}B · screenshots: ${shots}`);
}

// buildDossier stops at its first refusal; this lists every obvious
// one — screenshot count/size and game tree size — so one local run
// shows all the fixes needed instead of one at a time.
function explainRefusal(out: string, caps: DossierCaps): string[] {
  const lines: string[] = [];
  const shotsDir = join(out, 'screenshots');
  const shots = existsSync(shotsDir) ? readdirSync(shotsDir) : [];
  if (shots.length < 3 || shots.length > caps.screenshots.max) {
    lines.push(`screenshots/: ${shots.length} files, need 3-${caps.screenshots.max}`);
  }
  for (const name of shots) {
    const size = statSync(join(shotsDir, name)).size;
    if (size > caps.screenshots.max_bytes) {
      lines.push(`screenshots/${name}: ${size}B over ${caps.screenshots.max_bytes}B cap`);
    }
  }
  let files = 0;
  let bytes = 0;
  const walk = (dir: string): void => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      files += 1;
      const path = join(dir, entry.name);
      if (entry.isDirectory()) walk(path);
      else bytes += statSync(path).size;
    }
  };
  walk(join(out, 'game'));
  if (files > caps.game_max_files) lines.push(`game/: ${files} entries over ${caps.game_max_files}`);
  if (bytes > caps.game_max_bytes) lines.push(`game/: ${bytes}B over ${caps.game_max_bytes}B`);
  if (lines.length === 0) lines.push('no obvious cap breach; see the refusal above');
  return lines;
}
