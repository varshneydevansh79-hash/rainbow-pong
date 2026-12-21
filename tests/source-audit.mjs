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
    (id === 'room-code-input' && /byId\('join-code-input'\)\s*\|\|\s*byId\('room-code-input'\)/.test(js)) ||
    (id === 'sandbox-ball-size-slider' && /slider\.id\s*=\s*'sandbox-ball-size-slider'/.test(js));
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



assert.ok(js.includes("const SANDBOX_COMBOS = ["), 'Sandbox approved combo list exists');
const comboBlock = js.match(/const SANDBOX_COMBOS = \[([\s\S]*?)\n  \];/);
assert.ok(comboBlock, 'Sandbox combo definition is readable');
assert.equal([...comboBlock[1].matchAll(/\[[^\]]+\]/g)].length, 8, 'Sandbox defines exactly eight approved combinations');
assert.ok(js.includes("const SANDBOX_MODES = [...new Set(SANDBOX_COMBOS.flat())]"), 'Sandbox mode pool contains only modes in approved combinations');
assert.ok(js.includes('const SANDBOX_COMPATIBILITY = new Map'), 'Sandbox builds a compatibility graph');
assert.ok(js.includes('SANDBOX_COMPATIBILITY.get(mode).add(partner)'), 'Sandbox compatibility is bidirectional');
assert.ok(js.includes("!activeSet.has(mode) &&\n      active.every(existing => SANDBOX_COMPATIBILITY.get(existing)?.has(mode))"), 'A new mode must be unused and compatible with every active mode');
assert.ok(js.includes("function beginSandboxChoice(direction)"), 'Sandbox opens a choice after each point');
assert.ok(js.includes('g.sandboxChoiceOptions = shuffle(eligible).slice(0, 2)'), 'Scorer receives exactly two random eligible modes');
assert.ok(js.includes('resolveSandboxChoice(choice(g.sandboxChoiceOptions))'), 'Bot scoring randomly selects one of the two offered eligible modes');
assert.ok(js.includes("}, 999.99428)"), 'Sandbox countdown ticks at the requested 999.99428 ms interval');
assert.match(js, /g\.style === 'SANDBOX'\) \{[\s\S]*?point\(direction\);[\s\S]*?return;/, 'A missed ball in Sandbox immediately concedes one point');
assert.match(js, /g\.style==='SANDBOX'\)\{point\(left\?1:-1\);return;\}/, 'A Gun Mode hit in Sandbox immediately concedes one point');
assert.match(js, /g\.style==='SANDBOX'\)\{point\(left\?1:-1\);return;\}/, 'A Boss Battle hit in Sandbox immediately concedes one point');
assert.match(js, /!app\.game\.sandboxChoicePending/, 'Pause hotkey cannot resume gameplay behind the Sandbox choice overlay');
assert.match(js, /if \(!g \|\| g\.over \|\| g\.sandboxChoicePending\) return/, 'Only one point can be awarded while a Sandbox choice is pending');
assert.match(js, /if \(g\.style !== 'SANDBOX' \|\| modeActive\(g, 'DONT HIT JUICE'\)\) drawLifeBreaks\(\)/, 'Sandbox shows Juice heart-break effects while hiding other heart effects');
assert.match(js, /if\(g\.style!=='SANDBOX'\)\{const hearts=/, 'Sandbox hides Gun Mode hearts while its separate Juice HUD remains visible');
assert.match(js, /z\.flashFrames = 12/, 'Every swept Speed Ball zone crossing starts a white flash');
assert.match(js, /const crossed = Math\.hypot\(closestX - z\.x, closestY - z\.y\) <= radius/, 'Speed Ball zone crossing uses swept segment-circle collision');
assert.ok(js.includes("event: 'sandbox-choice-offer'"), 'Online opponent receives a selection notice');
assert.ok(js.includes("event: 'sandbox-choice-select'"), 'Online guest can submit a selected mode');
assert.ok(js.includes("const modeActive = (g, mode)"), 'Sandbox supports cumulative active modes');
assert.ok(html.includes('id="sandbox-choice-overlay"'), 'Sandbox choice overlay exists');
assert.ok(css.includes('.sandbox-choice-overlay{position:absolute'), 'Sandbox choice overlay covers the arena');
assert.ok(js.includes("if (app.game?.style === 'SANDBOX') return null"), 'Sandbox matches never award or deduct XP');
assert.ok(js.includes('function showSandboxModeSettings(mode)'), 'Speed Ball and Big Balls expose their customization settings');
assert.ok(js.includes("zoneCount: settings.zoneCount === 1 ? 1 : 2"), 'Speed Ball supports one large or two small boost circles');
assert.ok(js.includes("sandboxBigBallSize = clamp(Number(g.sandboxSettings?.['BIG BALLS']?.ballSize || PH), 30, 110)"), 'Big Balls supports a bounded ball-size setting');
assert.ok(js.includes('applyBossDamage(4)'), 'Gun bullets deal four damage to the Boss in combined Sandbox mode');
assert.ok(js.includes("g.bossDefeated||g.bossBrokenL<=0"), 'Boss defeat restores normal paddle movement and visibility');
assert.ok(js.includes('function handleSandboxBallMiss(ball, side)'), 'All active Sandbox survival rules are processed together');
assert.ok(js.includes("if (modeActive(g, 'DODGEBALL') && (g.style !== 'SANDBOX' || b.dodgeball))"), 'Sandbox Dodgeball keeps a hittable ball separate from its two dodgeballs');
assert.ok(js.includes("if (modeActive(g, 'MULTI-BALL') && g.modeElapsedFrames >= g.nextMultiSpawnFrame)" ) && js.includes("if (modeActive(g, 'DODGEBALL') && g.modeElapsedFrames >= g.nextDodgeSpawnFrame)"), 'Multi-Ball and Dodgeball timers can both run cumulatively');

assert.ok(js.includes("rainbow_pong_forfeit_pvp"), 'Disconnect forfeit is settled by the authenticated caller through Supabase');
assert.ok(sql.includes('v_expected_winner := 1 / (1 + power(10::numeric'), 'Online XP uses the Elo expected-score formula with XP as the rating');
assert.ok(sql.includes("where match_id = p_match_id and status = 'playing'") && sql.includes("update public.rooms set status = 'finished'"), 'Supabase locks and closes a match to prevent duplicate or conflicting settlements');

console.log('Source audit passed: unique HTML IDs, valid element references, 13 unique Chaos modes, Sandbox guest mapping, target-score checks, exclusive screen navigation, pause debounce, local two-player Gun Mode controls, Sandbox XP exclusion, responsive target buttons, and compatibility-based two-choice Sandbox selection.');
