import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const html = readFileSync('index.html', 'utf8');
const js = readFileSync('game.js', 'utf8');

const ids = [...html.matchAll(/\\bid="([^"]+)"/g)].map((m) => m[1]);
assert.equal(new Set(ids).size, ids.length, 'HTML contains duplicate IDs');

for (const match of js.matchAll(/byId\\('([^']+)'\\)/g)) {
  const id = match[1];
  const hasFallback =
    (id === 'gameCanvas' && /byId\\('game-canvas'\\) \\|\\| byId\\('gameCanvas'\\)/.test(js)) ||
    (id === 'nickname-input' && /byId\\('nickname-input'\\) \\|\\| byId\\('nickname'\\)/.test(js)) ||
    (id === 'room-code-input' && /byId\\('join-code-input'\\) \\|\\| byId\\('room-code-input'\\)/.test(js));
  assert.ok(ids.includes(id) || hasFallback, 'Missing HTML element referenced by JS: ' + id);
}

const modeBlock = js.match(/const MODES = \\[([\\s\\S]*?)\\];/);
assert.ok(modeBlock, 'Chaos mode list is missing');
const modes = [...modeBlock[1].matchAll(/'([^']+)'/g)].map((m) => m[1]);
assert.equal(modes.length, 13, 'Expected exactly 13 Chaos modes');
assert.equal(new Set(modes).size, modes.length, 'Chaos mode list contains duplicates');

assert.match(js, /normalizedMode === 'sandbox' \\? 'SANDBOX'/, 'Online guest mode mapping must preserve Sandbox Arena');
assert.match(js, /g\\.scoreL >= \\(g\\.targetScore \\|\\| WIN\\)/, 'Host scoring must use the selected match target');
assert.match(js, /g\\.scoreL >= \\(g\\.targetScore \\|\\| WIN\\) \\? 'left' : 'right'/, 'XP winner settlement must use the selected match target');

console.log('Source audit passed: unique HTML IDs, valid element references, 13 unique Chaos modes, Sandbox guest mapping, and target-score checks.');
