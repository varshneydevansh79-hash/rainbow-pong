(() => {
  'use strict';
  const URL='https://tfkicssxhypdznspybzd.supabase.co';
  const KEY='sb_publishable_MJBhsMLTAaMj003OG0Nszw_ILXpIpDp';
  const db=window.supabase?.createClient ? window.supabase.createClient(URL,KEY) : null;
  const css=`
  #rp-shop-launch{position:relative}
  #rp-shop-overlay{position:fixed;inset:0;z-index:1000;display:none;align-items:center;justify-content:center;padding:20px;background:#030612d9;backdrop-filter:blur(8px)}
  #rp-shop-overlay.open{display:flex}
  .rp-shop-window{position:relative;width:min(980px,96vw);max-height:min(790px,92vh);overflow:auto;padding:24px;border:1px solid #526080;border-radius:22px;background:linear-gradient(145deg,#17233d,#0b1020);box-shadow:0 25px 90px #000b;text-align:left}
  .rp-shop-head{display:flex;align-items:center;justify-content:space-between;gap:12px}
  .rp-shop-head h2{margin:0;font-size:clamp(24px,4vw,38px)}
  .rp-shop-close{min-width:42px;width:42px;height:42px;padding:0;border-radius:50%;color:white;background:linear-gradient(135deg,#ff4fd8,#42e8f5);font-size:26px}
  .rp-shop-close{box-sizing:border-box;flex:0 0 42px;min-height:42px;aspect-ratio:1/1;margin:0;display:grid;place-items:center;line-height:1;border:0;border-radius:50%;padding:0;font-size:25px}
  .rp-shop-window{scrollbar-width:thin;scrollbar-color:#a855f7 #0b1020}
  .rp-shop-window::-webkit-scrollbar{width:14px;height:14px}
  .rp-shop-window::-webkit-scrollbar-track{background:linear-gradient(180deg,#111a30,#090e1c);border-left:1px solid #34415f;border-radius:10px}
  .rp-shop-window::-webkit-scrollbar-thumb{border:3px solid #0b1020;border-radius:999px;background:linear-gradient(180deg,#ff4fd8 0%,#a855f7 25%,#438bff 50%,#42e8f5 72%,#64e6a4 100%);background-clip:padding-box}
  .rp-shop-window::-webkit-scrollbar-thumb:hover{filter:brightness(1.25)}
  .rp-shop-window::-webkit-scrollbar-button:single-button{display:block;height:14px;background:linear-gradient(135deg,#ff4fd8,#a855f7 35%,#438bff 65%,#42e8f5);border-radius:4px}
  .rp-shop-window::-webkit-scrollbar-button:single-button:vertical:decrement{background:linear-gradient(135deg,#ff4fd8,#a855f7 55%,#438bff);border-radius:4px 4px 2px 2px}
  .rp-shop-window::-webkit-scrollbar-button:single-button:vertical:increment{background:linear-gradient(135deg,#438bff,#42e8f5 55%,#64e6a4);border-radius:2px 2px 4px 4px}
  .rp-shop-balance{margin:12px 0;padding:12px 16px;border:1px solid #4e5277;border-radius:12px;background:#0a1326;color:#ffd166;font-weight:800}
  .rp-shop-tabs{display:flex;gap:8px;flex-wrap:wrap;margin:18px 0}
  .rp-shop-tabs button{min-width:0}
  .rp-shop-tabs button.active{outline:2px solid #42e8f5}
  .rp-shop-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:14px}
  .rp-shop-item{padding:12px;border:1px solid #34415f;border-radius:15px;background:#101a30}
  .rp-shop-art{height:116px;display:grid;place-items:center;border-radius:10px;background:radial-gradient(circle,#35446b,#0a1020);font-size:38px;cursor:pointer}
  .rp-shop-name{font-weight:800;margin:10px 0 3px}
  .rp-shop-meta{font-size:12px;color:#aab6d0}
  .rp-shop-item button{width:100%;min-width:0;margin:10px 0 0}
  .rp-rarity-common{border-color:#8c929d}.rp-rarity-uncommon{border-color:#9be7a3}.rp-rarity-rare{border-color:#27d9ff;box-shadow:0 0 13px #27d9ff30}.rp-rarity-epic{border-color:#c38cff;box-shadow:0 0 13px #c38cff30}.rp-rarity-legendary{border-color:#a87920;box-shadow:0 0 13px #d4a52a30}.rp-rarity-mythic{border-color:#ffe77a;box-shadow:0 0 18px #ffe77a80}.rp-rarity-label-common{color:#aab6d0}.rp-rarity-label-uncommon{color:#39ff78;text-shadow:0 0 8px #39ff7840}.rp-rarity-label-rare{color:#27cfff;text-shadow:0 0 8px #27cfff55}
  .rp-shop-empty{padding:28px;text-align:center;color:#aab6d0;border:1px dashed #53617e;border-radius:14px}
  .rp-home-section{margin:18px 0 24px}
  .rp-home-section h3{margin:0 0 10px;font-size:18px;color:#f3f6ff}
  .rp-home-note{padding:16px;border:1px solid #34415f;border-radius:14px;background:#101a30;color:#b8c5dc;line-height:1.5}
  #rp-claim-modal{position:fixed;inset:0;z-index:1100;display:none;place-items:center;background:#030612dd}
  #rp-claim-modal.open{display:grid}.rp-claim-card{width:min(420px,90vw);padding:26px;border-radius:20px;background:#17233d;border:1px solid #ffd166;text-align:center}
  #rp-claim-modal button{width:100%}
  .rp-notice{position:fixed;right:18px;top:80px;z-index:1200;max-width:310px;padding:14px 42px 14px 16px;border:1px solid #42e8f5;border-radius:12px;background:#121d35;box-shadow:0 10px 35px #0009;text-align:left}
  .rp-notice button{position:absolute;right:2px;top:2px;min-width:28px;width:28px;height:28px;padding:0;margin:0;background:transparent;color:white}
  .rp-notice{transition:opacity .25s ease,transform .25s ease}
  .rp-notice.rp-notice-hiding{opacity:0;transform:translateY(-8px);pointer-events:none}
  .rp-shop-filter{width:auto;min-height:38px;margin:4px;padding:8px 10px;background:#202c47;color:white}
  .rp-inventory-filters{display:flex;gap:10px;flex-wrap:wrap;margin:4px 0 16px}
  .rp-inventory-filters .rp-shop-filter{min-width:110px;border:1px solid #526080;border-radius:10px;font-weight:800;cursor:pointer}
  .rp-inventory-filters .rp-shop-filter.active{background:linear-gradient(100deg,#a855f7,#438bff);border-color:#8feaff;box-shadow:0 0 14px #438bff66}
  @media(max-width:600px){.rp-shop-window{padding:16px}.rp-shop-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.rp-shop-art{height:90px}}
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
