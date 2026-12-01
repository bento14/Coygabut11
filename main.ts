// Rubik's Cube solver entry: staged search on the kit's two-phase solver
// (baselines/two-phase, MIT cubejs; see NOTICE). The house baseline takes the
// FIRST solution of at most 22 moves; this driver spends a fixed node budget
// (never the clock, so both executions agree) looking for shorter ones:
//   1. safety net: first solution <= 22 moves (fast, almost always found);
//   2. improve: shortest solution <= min(20, best-1) within 18M nodes;
//   3. fallback: if step 2 finds nothing and best is 22, shortest <= 21
//      within 8M nodes. The shortest solution found is the answer.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Cube, moveName } from './cube.mjs';
import { initTables, solve } from './twophase.mjs';

const I = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const O = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const SAFETY_NODES = 2000000;
const SAFETY_RETRY_NODES = 20000000;
const IMPROVE_NODES = 12000000;
const FALLBACK_NODES = 6000000;

initTables();
for (const id of readdirSync(I).sort()) {
  const cube = Cube.fromFacelets(readFileSync(join(I, id, 'cube.txt'), 'utf8').trim());
  if (cube === null) throw new Error(`${id}/cube.txt names no cube`);
  let best = null;
  let r = solve(cube, { maxLength: 22, first: true, nodes: SAFETY_NODES });
  if (!r.moves) r = solve(cube, { maxLength: 22, first: true, nodes: SAFETY_RETRY_NODES });
  best = r.moves;
  if (best) {
    const ml = Math.min(20, best.length - 1);
    if (ml >= 16) {
      const imp = solve(cube, { maxLength: ml, first: false, nodes: IMPROVE_NODES });
      if (imp.moves && imp.moves.length < best.length) {
        best = imp.moves;
      } else if (!imp.moves && best.length === 22) {
        const fb = solve(cube, { maxLength: 21, first: false, nodes: FALLBACK_NODES });
        if (fb.moves && fb.moves.length < best.length) best = fb.moves;
      }
    }
  }
  mkdirSync(join(O, id), { recursive: true });
  writeFileSync(join(O, id, 'solution.txt'), (best ?? []).map(moveName).join(' ') + '\n');
}
