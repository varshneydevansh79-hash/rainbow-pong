(() => {
  'use strict';

  const SPIN_COST = 125;
  const URL = 'https://tfkicssxhypdznspybzd.supabase.co';
  const KEY = 'sb_publishable_MJBhsMLTAaMj003OG0Nszw_ILXpIpDp';
  const db = window.supabase?.createClient
    ? window.supabase.createClient(URL, KEY)
    : null;

  // 8 fixed prizes. Weights = relative chance. Sector size scales with weight.
  // common ~66%, uncommon ~24%, rare ~10%
  const PRIZES = [
    { key: 'blue',        name: 'Blue',              category: 'trail',      rarity: 'common',   weight: 22, emoji: '🔵', color: '#8c929d' },
    { key: 'orange',      name: 'Orange',            category: 'trail',      rarity: 'common',   weight: 22, emoji: '🟠', color: '#8c929d' },
    { key: 'green',       name: 'Green',             category: 'trail',      rarity: 'common',   weight: 22, emoji: '🟢', color: '#8c929d' },
    { key: 'volcano',     name: 'Volcano',           category: 'background', rarity: 'uncommon', weight: 12, emoji: '🌋', color: '#39ff78' },
    { key: 'forest',      name: 'Enchanted Forest',  category: 'background', rarity: 'uncommon', weight: 12, emoji: '🌲', color: '#39ff78' },
    { key: 'phoenix',     name: 'Phoenix Rebirth',   category: 'trail',      rarity: 'rare',     weight: 4,  emoji: '🔥', color: '#27cfff' },
    { key: 'neon',        name: 'Neon Metropolis',   category: 'background', rarity: 'rare',     weight: 3,  emoji: '🌃', color: '#27cfff' },
    { key: 'blackhole',   name: 'Black Hole',        category: 'background', rarity: 'rare',     weight: 3,  emoji: '🕳️', color: '#27cfff' }
  ];

  const TOTAL_WEIGHT = PRIZES.reduce((s, p) => s + p.weight, 0);

  const style = document.createElement('style');
  style.textContent = `
  .rp-wheel-card{padding:18px;border:1px solid #7c5cff;border-radius:16px;background:linear-gradient(160deg,#1a1435,#0b1020 55%,#121a2e);box-shadow:0 0 28px #7c5cff33;margin-bottom:14px}
  .rp-wheel-card h4{margin:0 0 6px;font-size:20px;color:#ffe77a;letter-spacing:.04em}
  .rp-wheel-card p{margin:0 0 10px;color:#b8c5dc;line-height:1.45;font-size:14px}
  .rp-wheel-stage{position:relative;width:min(280px,78vw);height:min(280px,78vw);margin:14px auto 16px}
  .rp-wheel-canvas{width:100%;height:100%;border-radius:50%;display:block;box-shadow:0 0 0 6px #1a1435,0 0 30px #a855f788;transition:transform 4.2s cubic-bezier(.12,.82,.08,1)}
  .rp-wheel-canvas.spinning{pointer-events:none}
  .rp-wheel-pointer{position:absolute;left:50%;top:-6px;transform:translateX(-50%);width:0;height:0;border-left:12px solid transparent;border-right:12px solid transparent;border-top:22px solid #ffe77a;filter:drop-shadow(0 2px 4px #000a);z-index:3}
  .rp-wheel-hub{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:22%;height:22%;border-radius:50%;background:#0b1020;border:3px solid #ffe77a;display:grid;place-items:center;font-size:clamp(14px,4vw,20px);font-weight:900;color:#ffe77a;z-index:2;box-shadow:0 0 16px #ffe77a55}
  .rp-wheel-result{min-height:22px;margin:8px 0 12px;text-align:center;font-weight:800;color:#42e8f5}
  .rp-wheel-actions{display:flex;gap:10px;flex-wrap:wrap;justify-content:center}
  .rp-wheel-actions button{min-width:140px}
  .rp-wheel-actions button:disabled{opacity:.55;cursor:not-allowed}
  #rp-wheel-reward-modal{position:fixed;inset:0;z-index:1300;display:none;place-items:center;background:#030612dd}
  #rp-wheel-reward-modal.open{display:grid}
  .rp-wheel-reward-card{width:min(400px,92vw);padding:26px;border-radius:20px;background:#17233d;border:1px solid #7c5cff;text-align:center;box-shadow:0 20px 60px #000a}
  .rp-wheel-reward-card h2{margin:0 0 8px;color:#ffe77a}
  .rp-wheel-reward-card .rp-wheel-reward-art{font-size:56px;margin:12px 0}
  .rp-wheel-reward-card p{color:#b8c5dc;margin:6px 0}
  .rp-wheel-reward-actions{display:flex;gap:10px;margin-top:16px;flex-wrap:wrap}
  .rp-wheel-reward-actions button{flex:1;min-width:120px}
  `;
  document.head.append(style);

  let spinning = false;
  let currentRotation = 0;

  function el(tag, cls, txt) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (txt !== undefined) n.textContent = txt;
    return n;
  }

  function notice(msg) {
    let n = document.querySelector('.rp-notice');
    if (!n) {
      n = el('div', 'rp-notice');
      document.body.append(n);
    }
    n.replaceChildren(document.createTextNode(msg));
    const x = el('button', '', '×');
    x.setAttribute('aria-label', 'Dismiss');
    x.addEventListener('click', () => n.remove());
    n.append(x);
    setTimeout(() => { if (n.isConnected) n.remove(); }, 3500);
  }

  function drawWheel(canvas) {
    const size = canvas.width;
    const ctx = canvas.getContext('2d');
    const cx = size / 2;
    const cy = size / 2;
    const r = size / 2 - 2;

    ctx.clearRect(0, 0, size, size);

    let angle = -Math.PI / 2; // start at top
    for (const prize of PRIZES) {
      const slice = (prize.weight / TOTAL_WEIGHT) * Math.PI * 2;
      // sector fill
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, r, angle, angle + slice);
      ctx.closePath();
      ctx.fillStyle = prize.color;
      ctx.fill();
      ctx.strokeStyle = '#0b1020';
      ctx.lineWidth = 3;
      ctx.stroke();

      // emoji / preview in middle of slice
      const mid = angle + slice / 2;
      const pr = r * 0.62;
      const px = cx + Math.cos(mid) * pr;
      const py = cy + Math.sin(mid) * pr;
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(mid + Math.PI / 2);
      ctx.font = Math.floor(size * 0.09) + 'px "Apple Color Emoji","Segoe UI Emoji",sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(prize.emoji, 0, 0);
      ctx.restore();

      angle += slice;
    }

    // outer ring
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.strokeStyle = '#ffe77a';
    ctx.lineWidth = 4;
    ctx.stroke();
  }

  function pickPrize() {
    let roll = Math.random() * TOTAL_WEIGHT;
    for (const p of PRIZES) {
      roll -= p.weight;
      if (roll <= 0) return p;
    }
    return PRIZES[0];
  }

  // Cumulative end angles (from top, clockwise) for each prize index
  function sectorCenterAngle(index) {
    let start = 0;
    for (let i = 0; i < index; i++) start += (PRIZES[i].weight / TOTAL_WEIGHT) * 360;
    const slice = (PRIZES[index].weight / TOTAL_WEIGHT) * 360;
    // pointer is at top; wheel rotates clockwise in CSS positive rotate
    // we want the sector center under the pointer
    return start + slice / 2;
  }

  function ensureRewardModal() {
    if (document.getElementById('rp-wheel-reward-modal')) return;
    const modal = el('div');
    modal.id = 'rp-wheel-reward-modal';
    const card = el('div', 'rp-wheel-reward-card');
    card.id = 'rp-wheel-reward-card';
    modal.append(card);
    document.body.append(modal);
  }

  function showRewardPopup(result) {
    ensureRewardModal();
    const modal = document.getElementById('rp-wheel-reward-modal');
    const card = document.getElementById('rp-wheel-reward-card');
    card.replaceChildren();

    if (result.type === 'duplicate') {
      card.append(el('h2', '', 'DUPLICATE'));
      card.append(el('div', 'rp-wheel-reward-art', result.emoji || '✨'));
      card.append(el('p', '', result.item_name || 'Item'));
      card.append(el('p', '', 'You already own this. Refunded ' + (result.refund || 0) + ' RC (80%).'));
      const ok = el('button', 'green', 'OK');
      ok.addEventListener('click', () => modal.classList.remove('open'));
      const actions = el('div', 'rp-wheel-reward-actions');
      actions.append(ok);
      card.append(actions);
    } else if (result.type === 'coins') {
      card.append(el('h2', '', 'YOU WON'));
      card.append(el('div', 'rp-wheel-reward-art', '💰'));
      card.append(el('p', '', (result.amount || 0) + ' RC'));
      const ok = el('button', 'green', 'OK');
      ok.addEventListener('click', () => modal.classList.remove('open'));
      const actions = el('div', 'rp-wheel-reward-actions');
      actions.append(ok);
      card.append(actions);
    } else {
      card.append(el('h2', '', 'YOU WON'));
      card.append(el('div', 'rp-wheel-reward-art', result.emoji || '✨'));
      card.append(el('p', '', result.item_name || 'Item'));
      card.append(el('p', '', (result.rarity || '').toUpperCase() + ' · ' + (result.category || '')));

      const actions = el('div', 'rp-wheel-reward-actions');
      const equipBtn = el('button', 'green', 'EQUIP');
      const storeBtn = el('button', 'account-button', 'STORE IN INVENTORY');

      equipBtn.addEventListener('click', async () => {
        equipBtn.disabled = true;
        storeBtn.disabled = true;
        try {
          if (result.item_id && db) {
            const { error } = await db.rpc('rp_equip_item', { p_item_id: result.item_id });
            if (error) throw error;
          }
          notice('Equipped ' + (result.item_name || 'item') + '!');
          if (typeof window.__rpRefreshProgress === 'function') await window.__rpRefreshProgress();
        } catch (e) {
          notice(e.message || 'Could not equip.');
        }
        modal.classList.remove('open');
      });

      storeBtn.addEventListener('click', async () => {
        notice('Stored in inventory.');
        if (typeof window.__rpRefreshProgress === 'function') await window.__rpRefreshProgress();
        modal.classList.remove('open');
      });

      actions.append(equipBtn, storeBtn);
      card.append(actions);
    }

    modal.classList.add('open');
  }

  function buildWheelCard() {
    const card = el('div', 'rp-wheel-card');
    card.id = 'rp-juice-wheel-card';
    card.append(el('h4', '', 'WHEEL OF JUICE WRLD'));
    card.append(
      el(
        'p',
        '',
        '8 sectors · 125 RC per spin · commons most likely, rares least. Always wins something.'
      )
    );

    const stage = el('div', 'rp-wheel-stage');
    const pointer = el('div', 'rp-wheel-pointer');
    const canvas = document.createElement('canvas');
    canvas.className = 'rp-wheel-canvas';
    canvas.id = 'rp-juice-wheel';
    canvas.width = 560;
    canvas.height = 560;
    drawWheel(canvas);

    const hub = el('div', 'rp-wheel-hub', '999');
    stage.append(pointer, canvas, hub);
    card.append(stage);

    const result = el('div', 'rp-wheel-result');
    result.id = 'rp-wheel-result';
    card.append(result);

    const actions = el('div', 'rp-wheel-actions');
    const btn = el('button', 'green', 'SPIN · 125 RC');
    btn.id = 'rp-wheel-spin';
    btn.addEventListener('click', spin);
    actions.append(btn);
    card.append(actions);
    return card;
  }

  async function spin() {
    if (spinning || !db) return;
    const btn = document.getElementById('rp-wheel-spin');
    const resultEl = document.getElementById('rp-wheel-result');
    const wheelEl = document.getElementById('rp-juice-wheel');

    spinning = true;
    if (btn) btn.disabled = true;
    if (resultEl) resultEl.textContent = 'Spinning…';

    // Server decides prize + deducts 125 RC (and grants item / refund)
    let data;
    try {
      const res = await db.rpc('rp_spin_juice_wheel');
      if (res.error) throw res.error;
      data = res.data;
    } catch (e) {
      spinning = false;
      if (btn) btn.disabled = false;
      if (resultEl) resultEl.textContent = '';
      notice(e.message || 'Spin failed.');
      return;
    }

    // Map server result to a prize index for animation targeting
    let prizeIndex = 0;
    const wonName = (data?.item_name || data?.label || '').toLowerCase();
    const found = PRIZES.findIndex(
      (p) =>
        wonName.includes(p.name.toLowerCase()) ||
        p.name.toLowerCase().includes(wonName) ||
        (data?.type === 'coins' && false)
    );
    if (found >= 0) prizeIndex = found;
    else {
      // fallback: pick matching rarity sector or random common
      prizeIndex = PRIZES.findIndex((p) => p.rarity === (data?.rarity || '').toLowerCase());
      if (prizeIndex < 0) prizeIndex = 0;
    }

    const prize = PRIZES[prizeIndex];
    const centerDeg = sectorCenterAngle(prizeIndex);
    // Rotate so sector center lands under top pointer.
    // CSS rotate is clockwise; pointer is at top.
    // Final rotation modulo 360 should put centerDeg at top => rotate by (360 - centerDeg)
    const targetMod = (360 - centerDeg + 360) % 360;
    const spins = 5;
    const next = currentRotation + spins * 360 + targetMod - (currentRotation % 360);
    currentRotation = next;

    if (wheelEl) {
      wheelEl.classList.add('spinning');
      wheelEl.style.transform = 'rotate(' + next + 'deg)';
    }

    await new Promise((r) => setTimeout(r, 4300));

    const msg = data?.message || 'You won!';
    if (resultEl) resultEl.textContent = msg;

    showRewardPopup({
      type: data?.type || 'item',
      item_id: data?.item_id,
      item_name: data?.item_name || prize.name,
      category: data?.category || prize.category,
      rarity: data?.rarity || prize.rarity,
      emoji: prize.emoji,
      refund: data?.refund || 0,
      amount: data?.amount || 0
    });

    if (typeof window.__rpRefreshProgress === 'function') {
      await window.__rpRefreshProgress();
    }

    spinning = false;
    if (btn) btn.disabled = false;
    if (wheelEl) wheelEl.classList.remove('spinning');
  }

  function injectWheel() {
    if (document.getElementById('rp-juice-wheel-card')) return;
    const content = document.getElementById('rp-shop-content');
    if (!content) return;

    const notes = content.querySelectorAll('.rp-home-note');
    for (const note of notes) {
      const strong = note.querySelector('strong');
      if (strong && /WHEEL OF JUICE WRLD/i.test(strong.textContent || '')) {
        note.replaceWith(buildWheelCard());
        return;
      }
    }

    const sections = content.querySelectorAll('.rp-home-section');
    for (const s of sections) {
      const h = s.querySelector('h3');
      if (h && /SPECIAL COLLECTIONS/i.test(h.textContent || '')) {
        s.prepend(buildWheelCard());
        return;
      }
    }
  }

  const observer = new MutationObserver(() => injectWheel());
  function start() {
    const root = document.getElementById('rp-shop-overlay') || document.body;
    observer.observe(root, { childList: true, subtree: true });
    injectWheel();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else {
    start();
  }
})();
