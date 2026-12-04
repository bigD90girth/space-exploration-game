// Veyl Reach — entry hand-in (Node 22, standard library only). Copies game/
// and screenshots/ from beside this file to /output and writes
// /output/dossier.json with the vendored make.fun library. The game itself is
// plain static files a desktop browser loads offline: game/index.html and its
// ES-classic scripts, no library and no network request.
//
// Serve it locally with `node serve.ts`, then open http://localhost:8080.
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });

// The scorer's own caps: only text_max_bytes shapes the dossier's bytes; the
// rest refuse an entry the scorer would refuse (more than 4 screenshots or one
// over 256 KiB; more than 993 files in game/ or 48 MiB of game files in all,
// or a path under game/ over 1000 bytes).
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};
try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`main.ts: no dossier.json written: ${err.message}`);
  console.error(dossierHint(out));
  process.exitCode = 1;
}

// A short pointer for a local run when buildDossier refuses: which of the
// handed-in trees is over a cap, so the fix is visible without re-reading the
// whole dossier. buildDossier's own message above names the first refusal.
function dossierHint(dir: string): string {
  const lines: string[] = [];
  const walk = (path: string, rel: string): { files: number; bytes: number } => {
    let files = 0;
    let bytes = 0;
    for (const e of readdirSync(path, { withFileTypes: true })) {
      const p = join(path, e.name);
      const r = rel ? `${rel}/${e.name}` : e.name;
      if (e.isDirectory()) {
        const sub = walk(p, r);
        files += sub.files;
        bytes += sub.bytes;
      } else if (e.isFile()) {
        files += 1;
        bytes += lstatSync(p).size;
      } else {
        lines.push(`  ${r}: not a plain file`);
      }
    }
    return { files, bytes };
  };
  try {
    const game = walk(join(dir, 'game'), 'game');
    lines.push(`  game/: ${game.files} files, ${game.bytes} bytes (caps: 993 files, 50331648 bytes)`);
  } catch {
    lines.push('  game/: cannot be read');
  }
  try {
    const shots = readdirSync(join(dir, 'screenshots'), { withFileTypes: true })
      .filter((e) => e.isFile() && !e.name.startsWith('.'));
    lines.push(`  screenshots/: ${shots.length} files (cap: 4)`);
    for (const s of shots) {
      const size = lstatSync(join(dir, 'screenshots', s.name)).size;
      lines.push(`    ${s.name}: ${size} bytes (cap: 262144)`);
    }
  } catch {
    lines.push('  screenshots/: cannot be read');
  }
  return lines.join('\n');
}
