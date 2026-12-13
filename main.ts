/**
 * This is PRISMFALL — The Rainbow Spire, an original bright saturated roguelike deckbuilder
 * (144 procedurally-templated cards, 48 foes, 36 relics, 18 potions, 3 acts x 15 floors of branching map rooms —
 * battle, elite, event, shop, rest, treasure, boss; a Prism Knight plays a hand of cards with an energy
 * counter against enemies showing their intents, builds a deck from rewards, and climbs to the Solar Crown,
 * drawn in a 1280x720 frame); run loop: branching map of rooms -> card battle against telegraphed enemy intents -> card/relic/potion rewards -> shop, rest and event rooms -> act boss, three acts to the Solar Crown;
 * controls: mouse clicks plus number keys 1-6 to pick cards and Space to end the turn; the run auto-saves in the browser; the game itself is the static files under game/ (game/index.html and its
 * ES modules, loaded offline by a desktop browser); this program copies game/ and screenshots/ from
 * beside itself into the output directory and writes dossier.json there, the summary the judge reads,
 * built with the vendored make.fun library; locally you serve it with `node serve.ts` and open
 * http://localhost:8080; outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output,
 * with the example lines: mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts.
 */

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { closeSync, lstatSync, openSync, readdirSync, readSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';
import {
  DOSSIER_MAX_BYTES,
  DOSSIER_MAX_IMAGES,
  DossierError,
  GAME_PATH_MAX_BYTES,
  INDEX_HTML_MAX_BYTES,
  type DossierCaps
} from './vendor/makefun-game.ts';

function copyDirectoryRecursive(src: string, dest: string): void {
  if (!existsSync(src)) {
    return;
  }
  mkdirSync(dest, { recursive: true });
  cpSync(src, dest, { recursive: true });
}

function checkCapsAndListRefusals(outDir: string, caps: DossierCaps): void {
  // Walk output directory and re-check constraints if buildDossier threw a DossierError.
  // This helper inspects the files to print every refusal it carries.
  const files: { path: string; size: number; pathBytes: number }[] = [];
  
  function walk(dir: string, base: string) {
    if (!existsSync(dir)) return;
    const entries = readdirSync(dir, { withFileTypes: true });
    for (const entry of entries) {
      const fullPath = join(dir, entry.name);
      const relPath = join(base, entry.name);
      const stat = lstatSync(fullPath);
      if (stat.isDirectory()) {
        walk(fullPath, relPath);
      } else if (stat.isFile()) {
        files.push({
          path: relPath,
          size: stat.size,
          pathBytes: Buffer.byteLength(relPath, 'utf8')
        });
      }
    }
  }

  walk(outDir, '');

  let gameFileCount = 0;
  let gameTotalBytes = 0;
  let screenshotCount = 0;

  for (const f of files) {
    if (f.path.startsWith('game') || f.path.startsWith('/game')) {
      gameFileCount++;
      gameTotalBytes += f.size;
      if (f.pathBytes > caps.game_path_max_bytes) {
        console.error(`Refusal: path '${f.path}' exceeds game_path_max_bytes (${f.pathBytes} > ${caps.game_path_max_bytes})`);
      }
    }
    if (f.path.startsWith('screenshots') || f.path.startsWith('/screenshots')) {
      screenshotCount++;
      if (f.size > caps.screenshots.max_bytes) {
        console.error(`Refusal: screenshot '${f.path}' exceeds screenshots.max_bytes (${f.size} > ${caps.screenshots.max_bytes})`);
      }
    }
  }

  if (gameFileCount > caps.game_max_files) {
    console.error(`Refusal: game file count exceeds game_max_files (${gameFileCount} > ${caps.game_max_files})`);
  }
  if (gameTotalBytes > caps.game_max_bytes) {
    console.error(`Refusal: game total size exceeds game_max_bytes (${gameTotalBytes} > ${caps.game_max_bytes})`);
  }
  if (screenshotCount > caps.screenshots.max) {
    console.error(`Refusal: screenshot count exceeds screenshots.max (${screenshotCount} > ${caps.screenshots.max})`);
  }
}

function main() {
  const currentDir = fileURLToPath(new URL('.', import.meta.url));
  const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

  mkdirSync(out, { recursive: true });

  const gameSrc = join(currentDir, 'game');
  const gameDest = join(out, 'game');
  copyDirectoryRecursive(gameSrc, gameDest);

  const screenshotsSrc = join(currentDir, 'screenshots');
  const screenshotsDest = join(out, 'screenshots');
  copyDirectoryRecursive(screenshotsSrc, screenshotsDest);

  // Only text_max_bytes shapes the bytes while the others refuse an entry the scorer would refuse
  // (more than 4 screenshots or one over 256 KiB; more than 993 files in game/ or 48 MiB of game files in all,
  // or a path under game/ over 1000 bytes)
  const caps: DossierCaps = {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
    game_path_max_bytes: 1000
  };

  try {
    const dossierContent = buildDossier(out, caps);
    writeFileSync(join(out, 'dossier.json'), dossierContent, 'utf8');
  } catch (err) {
    if (err instanceof DossierError) {
      console.error('DossierError encountered:', err.message);
      checkCapsAndListRefusals(out, caps);
      process.exit(1);
    }
    throw err;
  }
}

main();
