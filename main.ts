// Voidlight Prospector — the hand-in program (Node 22, standard library only).
// One job: copy game/ and screenshots/ from this repository into the output
// directory and write the dossier the scorer re-derives with buildDossier.
// It runs twice in the grader and both runs must write the same bytes, so
// it works from a fixed file list in sorted order and writes nothing else.
import { chmodSync, cpSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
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

// Set a copied tree to the modes the grader wants to read (files 0644,
// directories 0755). Copies from the read-only repository arrive read-only
// (0444/0555); writable modes also let a second run into the same output
// directory clear them again.
function chmodTree(path: string): void {
  if (statSync(path).isDirectory()) {
    chmodSync(path, 0o755);
    for (const entry of readdirSync(path)) chmodTree(join(path, entry));
  } else {
    chmodSync(path, 0o644);
  }
}

function copyTree(name: string): void {
  const src = join(repoRoot, name);
  const dst = join(outDir, name);
  cpSync(src, dst, { recursive: true });
  chmodTree(dst);
}

// Start from a clean output directory so a stale file from an earlier run
// can never make the two grader runs differ. Clear only the entries inside
// the output directory, never the directory itself: in the grader /output
// is a mount point the program may not remove, rename or chmod, and it
// starts empty for each execution.
mkdirSync(outDir, { recursive: true });
for (const entry of readdirSync(outDir)) {
  const path = join(outDir, entry);
  chmodTree(path);
  rmSync(path, { recursive: true, force: true });
}
copyTree('game');
copyTree('screenshots');
const dossierPath = join(outDir, 'dossier.json');
writeFileSync(dossierPath, buildDossier(outDir, caps));
// The grader reads the output as another user, so the dossier must be
// readable by anyone regardless of this process's umask.
chmodSync(dossierPath, 0o644);
