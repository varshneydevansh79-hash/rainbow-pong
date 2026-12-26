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
  `;
  const style=document.createElement('style');style.textContent=css;document.head.append(style);
  let user=null,profile=null,items=[],inventory=[],tab='trail',view='home',inventoryFilter='trail',pendingClaim=null,pendingLevels=[];
  const el=(tag,cls,txt)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=txt;return n;};
  function ensureUI(){
    let launch=document.getElementById('rp-shop-launch');
    const bar=document.querySelector('.topbar-actions');
    if(!launch&&bar){launch=el('button','account-button','SHOP');launch.id='rp-shop-launch';bar.prepend(launch);}
    if(document.getElementById('rp-shop-overlay'))return;
    const overlay=el('div');overlay.id='rp-shop-overlay';
    const win=el('section','rp-shop-window');win.setAttribute('role','dialog');win.setAttribute('aria-modal','true');win.setAttribute('aria-label','Rainbow Pong shop');
    const head=el('div','rp-shop-head');head.append(el('h2','', 'PONG MARKET'));const close=el('button','rp-shop-close','×');close.setAttribute('aria-label','Close shop');head.append(close);
    const balance=el('div','rp-shop-balance','RAINCOINS: 0 RC');balance.id='rp-shop-balance';
    const controls=el('div','rp-shop-tabs');controls.id='rp-shop-tabs';
    const content=el('div');content.id='rp-shop-content';
    win.append(head,balance,controls,content);overlay.append(win);(document.getElementById('app')||document.body).append(overlay);
    const claim=el('div');claim.id='rp-claim-modal';const card=el('div','rp-claim-card');card.id='rp-claim-card';claim.append(card);(document.getElementById('app')||document.body).append(claim);
    launch?.addEventListener('click',openShop);close.addEventListener('click',closeShop);overlay.addEventListener('click',e=>{if(e.target===overlay)closeShop();});
    document.addEventListener('keydown',e=>{if(e.key==='Escape'){closeShop();}});
  }
  function openShop(){view='home';document.getElementById('rp-shop-overlay')?.classList.add('open');render();}
  function closeShop(){document.getElementById('rp-shop-overlay')?.classList.remove('open');}
  function currency(n){return Math.max(0,Math.floor(Number(n)||0)).toLocaleString()+' RC';}
  async function refresh(){
    if(!db){profile=null;render();throw new Error('Supabase client did not load.');}
    const {data:{user:u}}=await db.auth.getUser();user=u;
    if(!user||user.is_anonymous)return;
    const p=await db.from('profiles').select('id,username,total_xp').eq('id',user.id).maybeSingle();
    if(p.error)throw p.error;profile=p.data;
    const [wallet,shop,owned]=await Promise.all([
      db.from('rp_wallets').select('balance').eq('user_id',user.id).maybeSingle(),
      db.from('rp_shop_items').select('*').eq('active',true).order('created_at',{ascending:false}),
      db.from('rp_inventory').select('item_id,acquired_at,equipped').eq('user_id',user.id)
    ]);
    if(wallet.error)throw wallet.error;if(shop.error)throw shop.error;if(owned.error)throw owned.error;
    profile.balance=wallet.data?.balance||0;items=shop.data||[];inventory=owned.data||[];
    const equippedTrail=inventory.find(i=>i.equipped && items.some(x=>x.id===i.item_id && x.category==='trail'));
    const trailItem=equippedTrail ? items.find(x=>x.id===equippedTrail.item_id) : null;
    const trailColors={Red:'#ef4444',Orange:'#f97316',Yellow:'#facc15',Green:'#22c55e',Blue:'#3b82f6',Indigo:'#4f46e5',Violet:'#8b5cf6','Arctic Mist':'#8bdcff','Aqua Ribbon':'#22e6d0','Starlight':'#ff72d2',"Nature's Path":'#8fe66b','Crystal Shards':'#56baff','Ember Rush':'#ff8a32','Silverline':'#dce7f5','Bubble Pop':'#42dff5','Sunset Flow':'#ff987d','Purple Haze':'#ae79ff','Emerald Flow':'#55e6a2','Static Pulse':'#65aaff','Rose Stardust':'#ff8cae','Aqua Splash':'#39cfff','Prism Flow':'#e08cff'};
    const equippedItem = category => {
      const owned = inventory.find(i => i.equipped && items.some(x => x.id === i.item_id && x.category === category));
      return owned ? items.find(x => x.id === owned.item_id) : null;
    };
    const backgroundItem = equippedItem('background');
    const paddleItem = equippedItem('paddle');
    window.__rpEquippedTrail=trailItem?{id:trailItem.id,name:trailItem.name,color:trailColors[trailItem.name]||`hsl(${(trailItem.name.length*47)%360} 95% 62%)`}:null;
    window.__rpEquippedCosmetics = {
      trail: window.__rpEquippedTrail,
      background: backgroundItem ? {id:backgroundItem.id,name:backgroundItem.name,emoji:backgroundItem.art_emoji||'✨'} : null,
      paddle: paddleItem ? {id:paddleItem.id,name:paddleItem.name,emoji:paddleItem.art_emoji||'🏓'} : null
    };
    window.dispatchEvent(new CustomEvent('rp-cosmetics-updated'));
    render();
  }
  const COUNTRY_BACKGROUND_NAMES = new Set(['USA','Japan','Brazil','Mexico','Spain','France','Portugal','Vatican City','Canada','England','India','UAE']);
  const RARE_BACKGROUND_NAMES = new Set(['Aurora Borealis','Black Hole','Neon Metropolis', 'Celestial Realm', "Dragon's Lair"]);
  function displayRarity(item){
    if(item?.category==='trail' && ['Phoenix Rebirth','Cosmic Collapse','Thunderstrike','Enchanted Wings','Crimson Tempest'].includes(String(item.name||'').trim())) return 'rare';
    if(item?.category!=='background') return String(item?.rarity||'common').toLowerCase();
    const name=String(item.name||'').trim();
    if(RARE_BACKGROUND_NAMES.has(name)) return 'rare';
    return COUNTRY_BACKGROUND_NAMES.has(name) ? 'common' : 'uncommon';
  }
  function rarityClass(r){return 'rp-rarity-'+String(r||'common').toLowerCase();}
  function render(){
    const bal=document.getElementById('rp-shop-balance');if(!bal)return;
    bal.textContent='BALANCE: '+currency(profile?.balance||0);
    const tabs=document.getElementById('rp-shop-tabs');tabs.replaceChildren();
    [['home','HOME'],['trail','TRAIL'],['background','ARENA BACKGROUND'],['paddle','PERSONAL PADDLE'],['inventory','INVENTORY']].forEach(([id,label])=>{
      const b=el('button','account-button'+(view===id?' active':''),label);
      b.classList.toggle('active',view===id);
      b.addEventListener('click',()=>{view=id;render();});
      tabs.append(b);
    });
    const body=document.getElementById('rp-shop-content');body.replaceChildren();
    if(!profile){body.append(el('div','rp-shop-empty','Log in to use the shop.'));return;}
    const now=Date.now();
    const available=items.filter(i=>!i.ends_at||new Date(i.ends_at).getTime()>now);
    if(view==='home'){
      const section=(heading)=>{const s=el('section','rp-home-section');s.append(el('h3','',heading));body.append(s);return s;};
      const newest=section('NEWLY ADDED ITEMS');
      const recent=available.filter(i=>i.created_at).sort((a,b)=>new Date(b.created_at)-new Date(a.created_at)).slice(0,4);
      if(recent.length)drawItems(newest,recent,false);
      else newest.append(el('div','rp-shop-empty','No newly added items yet.'));
      const limited=section('LIMITED EDITIONS');
      const limitedItems=available.filter(i=>i.limited&&Number(i.stock_remaining)>0);
      if(limitedItems.length)drawItems(limited,limitedItems,false);
      else limited.append(el('div','rp-shop-empty','No limited-edition items are currently available.'));
      const specials=section('SPECIAL COLLECTIONS');
      const wheel=el('div','rp-home-note');
      wheel.append(el('strong','', 'WHEEL OF JUICE WRLD'),document.createTextNode('Special Personal Paddle collection. Special items can be displayed here; randomized paid spins are not available.'));
      const chests=el('div','rp-home-note');
      chests.append(el('strong','', 'SPECIAL CHESTS'),document.createTextNode('Special trails and arena backgrounds. Special items can be listed here for direct purchase; randomized paid chest openings are not available.'));
      specials.append(wheel,chests);
      return;
    }
    const ownedItems=inventory.map(owned=>{
      const item=items.find(x=>x.id===owned.item_id);
      return item?{...item,acquired_at:owned.acquired_at,equipped:owned.equipped}:null;
    }).filter(Boolean);
    const list=view==='inventory'
      ? ownedItems
          .filter(item=>item.category===inventoryFilter)
          .sort((a,b)=>{
            if(inventoryFilter==='paddle')return 0;
            const aTime=Date.parse(a.acquired_at)||0;
            const bTime=Date.parse(b.acquired_at)||0;
            return bTime-aTime;
          })
      : available.filter(i=>i.category===view);
    if(view==='inventory'){
      const filters=el('div','rp-inventory-filters');
      [['trail','TRAIL'],['background','BACKGROUND'],['paddle','PADDLE']].forEach(([value,label])=>{
        const button=el('button','rp-shop-filter'+(inventoryFilter===value?' active':''),label);
        button.type='button';
        button.setAttribute('aria-pressed',String(inventoryFilter===value));
        button.addEventListener('click',()=>{inventoryFilter=value;render();});
        filters.append(button);
      });
      body.append(filters);
    }
    drawItems(body,list,view==='inventory');
  }
  function drawItems(body,list,ownedView){
    const grid=el('div','rp-shop-grid');
    if(!list.length){body.append(el('div','rp-shop-empty',ownedView?'Your inventory is empty.':'No items are available in this category yet.'));return;}
    list.forEach(item=>{
      const countryFlagFiles={'USA':'us','Japan':'jp','Brazil':'br','Mexico':'mx','Spain':'es','France':'fr','Portugal':'pt','Vatican City':'va','Canada':'ca','England':'gb-eng','India':'in','UAE':'ae'};
      const countryFlagFile=countryFlagFiles[item.name]||null;
      const rareTrailArt={'Phoenix Rebirth':'🔥','Cosmic Collapse':'🌌','Thunderstrike':'⚡','Enchanted Wings':'🦋','Crimson Tempest':'🌹'};
      const art=el('div','rp-shop-art',item.category==='paddle'?'':(rareTrailArt[item.name]||item.art_emoji||(item.category==='trail'?'🌈':'🏟️')));
      const itemRarity=displayRarity(item);
      const card=el('article','rp-shop-item'+(item.category==='paddle'?'':' '+rarityClass(itemRarity)));
      if(item.category==='background'&&countryFlagFile){
        art.replaceChildren();
        const flag=document.createElement('img');
        flag.src='https://flagcdn.com/w320/'+countryFlagFile+'.png';
        flag.alt=item.name+' flag';
        flag.loading='lazy';
        flag.decoding='async';
        flag.style.cssText='width:min(82%,190px);height:88px;object-fit:contain;filter:drop-shadow(0 5px 12px rgba(0,0,0,.45));';
        flag.onerror=()=>{art.textContent=item.name+' flag';};
        art.append(flag);
      }
      art.title='Preview '+item.name;if(item.category==='paddle'){const paddleArt={'Inferno':'linear-gradient(135deg,#ff3b0a,#ffb000 48%,#4a0800)','Frostbite':'linear-gradient(135deg,#c9fbff,#35c8ff 48%,#063a72)','Thunderstrike':'linear-gradient(135deg,#fff45a,#9a63ff 48%,#21105d)','Royal Gold':'linear-gradient(135deg,#fff0a3,#bd851d 48%,#422000)','Liquid Chrome':'linear-gradient(135deg,#f5fbff,#73859b 48%,#172538)','Obsidian':'linear-gradient(135deg,#a15bff,#171126 48%,#020207)','Holo Shift':'linear-gradient(135deg,#8ffcff,#ff62dc 48%,#542bff)','Neon Circuit':'linear-gradient(135deg,#76ff54,#00b7ff 48%,#061b2a)','Plasma Core':'linear-gradient(135deg,#ff8cff,#762cff 48%,#170a39)','Andromeda':'linear-gradient(135deg,#ff82d5,#7c4cff 48%,#101044)','Supernova':'linear-gradient(135deg,#fff4a0,#ff5b31 48%,#641046)','Black Hole':'linear-gradient(135deg,#a78cff,#24203f 48%,#02030b)'};art.style.background=paddleArt[item.name]||'linear-gradient(135deg,#8b5cf6,#111827)';art.style.border='1px solid rgba(255,255,255,.5)';art.style.position='relative';art.style.overflow='hidden';const glyph=el('span','','▮');glyph.style.cssText='display:inline-grid;place-items:center;width:22px;height:86px;border-radius:7px;background:linear-gradient(90deg,rgba(255,255,255,.95),rgba(255,255,255,.15),rgba(0,0,0,.45));box-shadow:0 0 18px rgba(255,255,255,.7);color:transparent';art.append(glyph);art.style.backgroundImage='radial-gradient(circle at 50% 50%,rgba(255,255,255,.18),transparent 55%),'+paddleArt[item.name];}else if(item.category==='background'){art.style.fontSize='64px';art.style.fontFamily='"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';art.style.fontVariantEmoji='emoji';art.style.textShadow='0 4px 18px rgba(0,0,0,.55)';art.style.cursor='default';}else{art.addEventListener('click',()=>{card.classList.toggle('preview');art.textContent=card.classList.contains('preview')?'✓ '+item.name:(item.art_emoji||'🌈');});}
      card.append(art,el('div','rp-shop-name',item.name));if(item.category!=='paddle')card.append(el('div','rp-shop-meta rp-rarity-label rp-rarity-label-'+itemRarity,itemRarity.toUpperCase()));if(item.limited)card.append(el('div','rp-shop-meta','LIMITED EDITION'));
      if(item.limited){const stock=el('div','rp-shop-meta',(item.stock_remaining+'/'+item.stock_total)+' copies');card.append(stock);if(item.ends_at){const timer=el('div','rp-shop-meta','');timer.dataset.ends=item.ends_at;card.append(timer);updateCountdown(timer);}}
      const has=inventory.some(i=>i.item_id===item.id);
      const button=el('button',has?'account-button':'green',has?(item.category==='paddle'?'OWNED':'OWNED'):('BUY · '+currency(item.price)));
      if(ownedView){button.textContent=item.category==='paddle'?(item.equipped?'EQUIPPED':'EQUIP'):(inventory.find(i=>i.item_id===item.id)?.equipped?'EQUIPPED':'EQUIP');button.disabled=false;button.addEventListener('click',()=>equip(item.id));if(item.category==='paddle'){const give=el('button','pink','SURRENDER · NO REFUND');give.addEventListener('click',surrenderPaddle);card.append(give);}}
      else if(has){button.disabled=true;}
      else {button.disabled=item.sold_out||item.stock_remaining===0;button.textContent=item.sold_out?'SOLD OUT':button.textContent;button.addEventListener('click',()=>purchase(item.id));}
      card.append(button);grid.append(card);
    });body.append(grid);
  }
  function fmtDate(value){return value?new Date(value).toLocaleDateString(undefined,{year:'numeric',month:'short',day:'numeric'}):'—';}
  function fmtRC(value){return Math.max(0,Math.round(Number(value)||0)).toLocaleString()+' RC';}
  async function surrenderPaddle(){if(!confirm('Surrender your Personal Paddle permanently? You will receive 0 RC.'))return;try{const {error}=await db.rpc('rp_surrender_paddle');if(error)throw error;await refresh();notice('Personal Paddle surrendered. No RC refunded.');}catch(e){notice(e.message||'Could not surrender paddle.');}}
  async function purchase(id){
    const purchasedItem=items.find(item=>item.id===id);
    try{
      const {data,error}=await db.rpc('rp_purchase_item',{p_item_id:id});
      if(error)throw error;
      const shouldAutoEquip=localStorage.getItem('rp-auto-equip')==='true' &&
        purchasedItem && (purchasedItem.category==='trail'||purchasedItem.category==='background');
      if(shouldAutoEquip){
        const {error:equipError}=await db.rpc('rp_equip_item',{p_item_id:id});
        if(equipError){
          await refresh();
          notice('Purchase complete, but auto-equip failed: '+(equipError.message||'Unknown error'));
          return;
        }
        await refresh();
        notice((data?.message||'Purchase complete.')+' Automatically equipped.');
        return;
      }
      await refresh();
      notice(data?.message||'Purchase complete.');
    }catch(e){notice(e.message||'Purchase failed.');}
  }
  async function equip(id){
    try{const {data,error}=await db.rpc('rp_equip_item',{p_item_id:id});if(error)throw error;await refresh();notice('Equipped.');}catch(e){notice(e.message||'Could not equip item.');}
  }
  function updateCountdown(node){const end=Date.parse(node.dataset.ends);if(!Number.isFinite(end)){node.textContent='Limited edition';return;}const ms=Math.max(0,end-Date.now());if(ms<=0){node.textContent='EXPIRED';return;}const total=Math.floor(ms/1000),d=Math.floor(total/86400),h=Math.floor(total%86400/3600),m=Math.floor(total%3600/60),s=total%60;node.textContent='ENDS IN '+[d,h,m,s].map(n=>String(n).padStart(2,'0')).join(':');}
  let noticeDismissTimer=null;
  function notice(message){
    let n=document.querySelector('.rp-notice');
    if(!n){n=el('div','rp-notice');document.body.append(n);}
    if(noticeDismissTimer){clearTimeout(noticeDismissTimer);noticeDismissTimer=null;}
    n.replaceChildren(document.createTextNode(message));
    const x=el('button','','×');
    x.setAttribute('aria-label','Dismiss notification');
    x.addEventListener('click',()=>{if(noticeDismissTimer)clearTimeout(noticeDismissTimer);noticeDismissTimer=null;n.remove();});
    n.append(x);
    n.classList.remove('rp-notice-hiding');
    n.setAttribute('role','status');
    n.setAttribute('aria-live','polite');
    noticeDismissTimer=setTimeout(()=>{
      n.classList.add('rp-notice-hiding');
      setTimeout(()=>{if(n.isConnected)n.remove();},250);
      noticeDismissTimer=null;
    },3000);
  }
  function showClaim(level,amount){
    const modal=document.getElementById('rp-claim-modal'),card=document.getElementById('rp-claim-card');card.replaceChildren(el('h2','','LEVEL UP!'),el('p','', 'You reached Level '+level+'!'),el('p','', 'You earned '+amount+' RC from this level up!'));
    const claim=el('button','green','CLAIM NOW');claim.addEventListener('click',async()=>{claim.disabled=true;try{const {error}=await db.rpc('rp_claim_level_reward',{p_level:level});if(error)throw error;modal.classList.remove('open');await refresh();notice('+'+amount+' RC claimed!');if(pendingLevels.length){const next=pendingLevels.shift();showClaim(next,Math.max(1,Math.round(25*Math.log(next+1))));}}catch(e){claim.disabled=false;notice(e.message);}});card.append(claim);modal.classList.add('open');
  }
  let previousLevel=1;
  async function watchLevels(){
    if(!profile)return;const level=1+Math.floor(Math.sqrt(Math.max(0,Number(profile.total_xp||0))/25)); // refreshed below from DB helper
    const {data:actual}=await db.rpc('rainbow_pong_level_for_xp',{p_total_xp:profile.total_xp||0});
    const next=actual||level;
    if(next>previousLevel){for(let l=previousLevel+1;l<=next;l++)pendingLevels.push(l);if(pendingLevels.length){const l=pendingLevels.shift();showClaim(l,Math.max(1,Math.round(25*Math.log(l+1))));}}
    previousLevel=next;
  }
  if(db)db.auth.onAuthStateChange(()=>setTimeout(()=>refresh().then(watchLevels).catch(console.error),0));
  async function init(){ensureUI();try{await refresh();if(profile){const {data}=await db.rpc('rainbow_pong_level_for_xp',{p_total_xp:profile.total_xp||0});previousLevel=data||1;}}catch(e){console.error('Shop initialization:',e);}setInterval(async()=>{try{await refresh();await watchLevels();}catch(e){console.warn(e);}},30000);setInterval(()=>document.querySelectorAll('[data-ends]').forEach(updateCountdown),1000);}
  const oldRefresh=window.__rpRefreshProgress;window.__rpRefreshProgress=async()=>{await refresh();await watchLevels();if(typeof oldRefresh==='function')await oldRefresh();};
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();