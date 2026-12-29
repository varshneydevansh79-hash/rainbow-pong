(() => {
  'use strict';

  const SPIN_COST = 125;
  const URL = 'https://tfkicssxhypdznspybzd.supabase.co';
  const KEY = 'sb_publishable_MJBhsMLTAaMj003OG0Nszw_ILXpIpDp';
  const db = window.supabase?.createClient
    ? window.supabase.createClient(URL, KEY)
    : null;

  const style = document.createElement('style');
  style.textContent = `
  .rp-wheel-card{padding:18px;border:1px solid #7c5cff;border-radius:16px;background:linear-gradient(160deg,#1a1435,#0b1020 55%,#121a2e);box-shadow:0 0 28px #7c5cff33;margin-bottom:14px}
  .rp-wheel-card h4{margin:0 0 6px;font-size:20px;color:#ffe77a;letter-spacing:.04em}
  .rp-wheel-card p{margin:0 0 12px;color:#b8c5dc;line-height:1.45;font-size:14px}
  .rp-wheel-visual{position:relative;width:min(220px,70vw);height:min(220px,70vw);margin:12px auto 16px;border-radius:50%;background:conic-gradient(#ff4fd8 0 45deg,#a855f7 45deg 90deg,#438bff 90deg 135deg,#42e8f5 135deg 180deg,#64e6a4 180deg 225deg,#ffd166 225deg 270deg,#ff8a32 270deg 315deg,#ef4444 315deg 360deg);box-shadow:0 0 0 6px #1a1435,0 0 30px #a855f788;transition:transform 4s cubic-bezier(.15,.85,.2,1)}
  .rp-wheel-visual.spinning{pointer-events:none}
  .rp-wheel-pointer{position:absolute;left:50%;top:-8px;transform:translateX(-50%);width:0;height:0;border-left:10px solid transparent;border-right:10px solid transparent;border-top:18px solid #ffe77a;filter:drop-shadow(0 2px 4px #000a);z-index:2}
  .rp-wheel-hub{position:absolute;inset:38%;border-radius:50%;background:#0b1020;border:3px solid #ffe77a;display:grid;place-items:center;font-size:22px;z-index:1}
  .rp-wheel-result{min-height:22px;margin:8px 0 12px;text-align:center;font-weight:800;color:#42e8f5}
  .rp-wheel-actions{display:flex;gap:10px;flex-wrap:wrap;justify-content:center}
  .rp-wheel-actions button{min-width:140px}
  .rp-wheel-actions button:disabled{opacity:.55;cursor:not-allowed}
  `;
  document.head.append(style);

  let spinning = false;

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

  function buildWheelCard() {
    const card = el('div', 'rp-wheel-card');
    card.id = 'rp-juice-wheel-card';
    card.append(el('h4', '', 'WHEEL OF JUICE WRLD'));
    card.append(
      el(
        'p',
        '',
        'Spin for trails, backgrounds, paddles, or bonus raincoins. Costs 125 RC. Always guaranteed a prize. Duplicates refund 80% of the item value.'
      )
    );

    const wrap = el('div');
    wrap.style.cssText = 'position:relative;display:flex;justify-content:center;';
    const pointer = el('div', 'rp-wheel-pointer');
    const visual = el('div', 'rp-wheel-visual');
    visual.id = 'rp-juice-wheel';
    visual.append(el('div', 'rp-wheel-hub', '999'));
    wrap.append(pointer, visual);
    card.append(wrap);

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

    if (wheelEl) {
      const extra = 360 * 5 + Math.floor(Math.random() * 360);
      const current = Number(wheelEl.dataset.rot || 0);
      const next = current + extra;
      wheelEl.dataset.rot = String(next);
      wheelEl.classList.add('spinning');
      wheelEl.style.transform = 'rotate(' + next + 'deg)';
    }

    try {
      const { data, error } = await db.rpc('rp_spin_juice_wheel');
      if (error) throw error;
      await new Promise((r) => setTimeout(r, 3200));
      const msg = data?.message || 'Spin complete.';
      if (resultEl) resultEl.textContent = msg;
      notice(msg);
      if (typeof window.__rpRefreshProgress === 'function') {
        await window.__rpRefreshProgress();
      }
    } catch (e) {
      if (resultEl) resultEl.textContent = '';
      notice(e.message || 'Spin failed.');
    } finally {
      spinning = false;
      if (btn) btn.disabled = false;
      if (wheelEl) wheelEl.classList.remove('spinning');
    }
  }

  function injectWheel() {
    if (document.getElementById('rp-juice-wheel-card')) return;

    const content = document.getElementById('rp-shop-content');
    if (!content) return;

    // Find the SPECIAL COLLECTIONS section notes and replace the wheel placeholder
    const notes = content.querySelectorAll('.rp-home-note');
    for (const note of notes) {
      const strong = note.querySelector('strong');
      if (strong && /WHEEL OF JUICE WRLD/i.test(strong.textContent || '')) {
        note.replaceWith(buildWheelCard());
        return;
      }
    }

    // Fallback: append under SPECIAL COLLECTIONS if present
    const sections = content.querySelectorAll('.rp-home-section');
    for (const s of sections) {
      const h = s.querySelector('h3');
      if (h && /SPECIAL COLLECTIONS/i.test(h.textContent || '')) {
        s.append(buildWheelCard());
        return;
      }
    }
  }

  // Watch for shop content being rendered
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
