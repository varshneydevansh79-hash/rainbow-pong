import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const html = readFileSync('index.html', 'utf8');
const js = readFileSync('game.js', 'utf8');
const css = readFileSync('style.css', 'utf8');

const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]);
assert.equal(new Set(ids).size, ids.length, 'HTML contains duplicate IDs');

for (const match of js.matchAll(/byId\('([^']+)'\)/g)) {
  const id = match[1];
  const hasFallback =
    (id === 'gameCanvas' && /byId\('game-canvas'\)\s*\|\|\s*byId\('gameCanvas'\)/.test(js)) ||
    (id === 'nickname-input' && /byId\('nickname-input'\)\s*\|\|\s*byId\('nickname'\)/.test(js)) ||
    (id === 'room-code-input' && /byId\('join-code-input'\)\s*\|\|\s*byId\('room-code-input'\)/.test(js));
  assert.ok(ids.includes(id) || hasFallback, 'Missing HTML element referenced by JS: ' + id);
}

const modeBlock = js.match(/const MODES = \[([\s\S]*?)\];/);
assert.ok(modeBlock, 'Chaos mode list is missing');
const modes = [...modeBlock[1].matchAll(/'([^']+)'/g)].map((m) => m[1]);
assert.equal(modes.length, 13, 'Expected exactly 13 Chaos modes');
assert.equal(new Set(modes).size, modes.length, 'Chaos mode list contains duplicates');

assert.match(js, /normalizedMode === 'sandbox'\s*\?\s*'SANDBOX'/, 'Online guest mode mapping must preserve Sandbox Arena');
assert.match(js, /g\.scoreL >= \(g\.targetScore \|\| WIN\)/, 'Host scoring must use the selected match target');
assert.match(js, /g\.scoreL >= \(g\.targetScore \|\| WIN\) \? 'left' : 'right'/, 'XP winner settlement must use the selected match target');
assert.match(js, /: payload\.scoreR >= targetScore/, 'Online guest must be declared winner when the right side reaches the target');
assert.match(js, /document\.querySelectorAll\('#app > \.screen'\)/, 'Screen navigation must hide every top-level screen before showing one');
assert.match(js, /k === 'p' \|\| k === 'escape'\) && down && !wasDown/, 'Pause hotkey must ignore repeated keydown events');
assert.match(js, /e\.key === 'Enter'.*app\.playerCount === 2/, 'Local Player 2 must have a Gun Mode keyboard fire control');
assert.match(js, /clickedRight.*app\.playerCount === 2/, 'Local two-player canvas firing must select the side that was clicked');
assert.match(js, /if \(app\.game\?\.style === 'SANDBOX'\) return null/, 'Sandbox match settlement must never award or deduct XP');
assert.match(js, /const sandbox = app\.game\.style === 'SANDBOX';[\s\S]*?if \(!sandbox\) \{[\s\S]*?rainbow_pong_settle_pvp/, 'Sandbox disconnect forfeits must not settle XP');
assert.match(js, /if \(app\.game\.style !== 'SANDBOX'\) refreshProgress\(\)/, 'Sandbox match completion must not trigger progression refresh');
assert.match(css, /font: 800 clamp\(10px, 1\.1vw, 14px\) \/ 1\.25 var\(--font-display\)/, 'Sandbox target buttons must use responsive text sizing');
assert.match(css, /white-space: normal;[\s\S]*?overflow-wrap: anywhere;/, 'Sandbox target labels must wrap instead of overlapping');



assert.match(js, /const SANDBOX_MODES = MODES\\.filter\\(mode => !\\['AIR HOCKEY', 'CIRCULAR MODE'\\]/, 'Sandbox pool excludes incompatible arena modes');
assert.match(js, /function beginSandboxChoice\\(direction\\)/, 'Sandbox opens a mode choice after each point');
assert.match(js, /shuffle\\(remaining\\)\\.slice\\(0, 4\\)/, 'Human scorer receives four random unused modes');
assert.match(js, /app\\.playerCount === 1 && scorer === 'RIGHT'\\) \\{ resolveSandboxChoice\\(choice\\(remaining\\)\\)/, 'Bot scoring selects a mode automatically');
assert.match(js, /}, 5000\\)/, 'Sandbox selection falls back after five seconds');
assert.match(js, /event: 'sandbox-choice-offer'/, 'Online opponent receives a selection notice');
assert.match(js, /event: 'sandbox-choice-select'/, 'Online guest can submit a selected mode');
assert.match(js, /function modeActive\\(g, mode\\)/, 'Sandbox supports cumulative active modes');
assert.match(html, /id="sandbox-choice-overlay"/, 'Sandbox choice overlay exists');
assert.match(css, /\\.sandbox-choice-overlay\\s*\\{[\\s\\S]*?position:\\s*absolute/, 'Sandbox choice overlay covers the arena');

console.log('Source audit passed: unique HTML IDs, valid element references, 13 unique Chaos modes, Sandbox guest mapping, target-score checks, exclusive screen navigation, pause debounce, and local two-player Gun Mode controls, Sandbox XP exclusion, and responsive target buttons.');
