/**
 * Spec conformance tests: `npm test` (Node 22+, type stripping).
 */
import assert from "node:assert/strict";
import {
  decodeFlipcodeFromUrl,
  defaultProject,
  encodeFlipcodeForUrl,
  parseFlipcode,
  projectFromUrlParams,
  serializeProject,
} from "../src/index.ts";

// serialize → parse is a fixpoint
const base = defaultProject("trainboard");
const code = serializeProject(base);
const { project, warnings } = parseFlipcode(code, base);
assert.equal(serializeProject(project), code);
assert.deepEqual(warnings, []);

// forgiving parsing: aliases, percents, clamps
const messy = parseFlipcode(`
board: station board 6x20
output: 1200x630@25
sound: off volume 90%
speed: 1.5x
---
hold: 99s
flip: dissolve 50 2 3
| HELLO
`);
assert.equal(messy.project.template, "trainboard");
assert.equal(messy.project.output.fps, 25);
assert.equal(messy.project.sound.volume, 0.9);
assert.equal(messy.project.slides[0].hold, 60);
assert.equal(messy.project.slides[0].transition.mode, "randomDissolve");
assert.equal(messy.project.slides[0].transition.flipRate, 30);
assert.equal(messy.project.slides[0].transition.jitter, 1);
assert.equal(messy.project.slides[0].transition.stagger, 1.5);

// share-link encoding survives unicode
const dots = "board: flipdot 2x4\n---\n: ●●..\n";
assert.equal(decodeFlipcodeFromUrl(encodeFlipcodeForUrl(dots)), dots);

// readable URL parameters overlay
const overlay = projectFromUrlParams(
  new URLSearchParams("title=BRUNCH&slide=EGGS|COFFEE&flip=wave,6"),
  base
);
assert.ok(overlay);
assert.equal(overlay.project.title, "BRUNCH");
assert.equal(overlay.project.slides[0].rows?.[1], "COFFEE");
assert.equal(overlay.project.slides[0].transition.mode, "wave");

// empty input is the only hard error
assert.throws(() => parseFlipcode("// nothing\n"));

console.log("flipcode spec tests passed");
