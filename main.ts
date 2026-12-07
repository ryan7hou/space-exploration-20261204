// Voidlight Prospector — the hand-in program (Node 22, standard library only).
// One job: copy game/ and screenshots/ from this repository into the output
// directory and write the dossier the scorer re-derives with buildDossier.
// It runs twice in the grader and both runs must write the same bytes, so
// it works from a fixed file list in sorted order and writes nothing else.
import { cpSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function copyTree(name: string): void {
  const src = join(repoRoot, name);
  const dst = join(outDir, name);
  cpSync(src, dst, { recursive: true });
}

// Start from a clean output directory so a stale file from an earlier run
// can never make the two grader runs differ.
rmSync(outDir, { recursive: true, force: true });
mkdirSync(outDir, { recursive: true });
copyTree('game');
copyTree('screenshots');
writeFileSync(join(outDir, 'dossier.json'), buildDossier(outDir, caps));
