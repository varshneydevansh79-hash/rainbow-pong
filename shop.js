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
  .rp-rarity-common{border-color:#8c929d}.rp-rarity-uncommon{border-color:#9be7a3}.rp-rarity-rare{border-color:#27d9ff;box-shadow:0 0 13px #27d9ff30}.rp-rarity-epic{border-color:#c38cff;box-shadow:0 0 13px #c38cff30}.rp-rarity-legendary{border-color:#a87920;box-shadow:0 0 13px #d4a52a30}.rp-rarity-mythic{border-color:#ffe77a;box-shadow:0 0 18px #ffe77a80}
  .rp-shop-empty{padding:28px;text-align:center;color:#aab6d0;border:1px dashed #53617e;border-radius:14px}
  .rp-home-section{margin:18px 0 24px}
  .rp-home-section h3{margin:0 0 10px;font-size:18px;color:#f3f6ff}
  .rp-home-note{padding:16px;border:1px solid #34415f;border-radius:14px;background:#101a30;color:#b8c5dc;line-height:1.5}
  .rp-loan-row{display:flex;align-items:center;gap:10px;flex-wrap:wrap;padding:16px;border:1px solid #34415f;border-radius:14px;background:#101a30}
  .rp-loan-row input,.rp-loan-pay-input{width:150px;max-width:100%;padding:11px 12px;border:1px solid #526080;border-radius:9px;background:#080f20;color:#fff;font:700 16px Arial,sans-serif}
  .rp-loan-row button,.rp-loan-card button{min-width:120px}
  .rp-loan-help{flex-basis:100%;margin:0;color:#aab6d0;font-size:12px}
  #rp-loans-overlay{position:fixed;inset:0;z-index:10500;display:none;align-items:center;justify-content:center;padding:16px;background:#030612e8;backdrop-filter:blur(8px)}
  #rp-loans-overlay.open{display:flex}
  .rp-loans-window{width:min(760px,96vw);max-height:min(780px,92vh);overflow:auto;padding:22px;border:1px solid #526080;border-radius:20px;background:linear-gradient(145deg,#17233d,#0b1020);box-shadow:0 25px 90px #000b}
  .rp-loans-head{display:flex;justify-content:space-between;align-items:center;gap:12px}
  .rp-loans-head h2{margin:0}
  .rp-loan-card{margin:12px 0;padding:15px;border:1px solid #34415f;border-radius:13px;background:#101a30}
  .rp-loan-card h3{margin:0 0 8px}
  .rp-loan-card p{margin:5px 0;color:#c2cde0}
  .rp-loan-card .rp-loan-status{color:#7ce8ce;font-weight:800}
  .rp-loan-pay{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:12px}
  .rp-loan-pay input{width:130px}
  .rp-loans-empty{padding:24px;text-align:center;color:#aab6d0;border:1px dashed #53617e;border-radius:14px}
  @media(max-width:600px){.rp-loans-window{padding:15px}.rp-loan-row input{flex:1;min-width:100px}}
  .rp-home-note strong{display:block;color:#fff;margin-bottom:5px}
  #rp-claim-modal{position:fixed;inset:0;z-index:1100;display:none;place-items:center;background:#030612dd}
  #rp-claim-modal.open{display:grid}.rp-claim-card{width:min(420px,90vw);padding:26px;border-radius:20px;background:#17233d;border:1px solid #ffd166;text-align:center}
  #rp-claim-modal button{width:100%}
  .rp-notice{position:fixed;right:18px;top:80px;z-index:1200;max-width:310px;padding:14px 42px 14px 16px;border:1px solid #42e8f5;border-radius:12px;background:#121d35;box-shadow:0 10px 35px #0009;text-align:left}
  .rp-notice button{position:absolute;right:2px;top:2px;min-width:28px;width:28px;height:28px;padding:0;margin:0;background:transparent;color:white}
  .rp-shop-filter{width:auto;min-height:38px;margin:4px;padding:8px 10px;background:#202c47;color:white}
  @media(max-width:600px){.rp-shop-window{padding:16px}.rp-shop-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.rp-shop-art{height:90px}}
  `;
  const style=document.createElement('style');style.textContent=css;document.head.append(style);
  let user=null,profile=null,items=[],inventory=[],loans=[],simWallet={normal_balance:100,loan_balance:0,debt:0},simInventory=[],tab='trail',view='home',pendingClaim=null,pendingLevels=[];
  const el=(tag,cls,txt)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=txt;return n;};
  function ensureUI(){
    let launch=document.getElementById('rp-shop-launch');
    const bar=document.querySelector('.topbar-actions');
    if(!launch&&bar){launch=el('button','account-button','SHOP');launch.id='rp-shop-launch';bar.prepend(launch);}
    if(bar&&!document.getElementById('rp-view-loans-launch')){
      const viewButton=el('button','account-button','VIEW LOANS');viewButton.id='rp-view-loans-launch';
      if(launch&&launch.nextSibling)bar.insertBefore(viewButton,launch.nextSibling);else bar.append(viewButton);
      viewButton.addEventListener('click',openLoans);
    }
    if(document.getElementById('rp-shop-overlay'))return;
    const overlay=el('div');overlay.id='rp-shop-overlay';
    const win=el('section','rp-shop-window');win.setAttribute('role','dialog');win.setAttribute('aria-modal','true');win.setAttribute('aria-label','Rainbow Pong shop');
    const head=el('div','rp-shop-head');head.append(el('h2','', 'RAINCOIN MARKET'));const close=el('button','rp-shop-close','×');close.setAttribute('aria-label','Close shop');head.append(close);
    const balance=el('div','rp-shop-balance','RAINCOINS: 0 RC');balance.id='rp-shop-balance';
    const controls=el('div','rp-shop-tabs');controls.id='rp-shop-tabs';
    const content=el('div');content.id='rp-shop-content';
    win.append(head,balance,controls,content);overlay.append(win);(document.getElementById('app')||document.body).append(overlay);
    const loansOverlay=el('div');loansOverlay.id='rp-loans-overlay';
    const loansWindow=el('section','rp-loans-window');loansWindow.setAttribute('role','dialog');loansWindow.setAttribute('aria-modal','true');loansWindow.setAttribute('aria-label','Loan history');
    const loansHead=el('div','rp-loans-head');loansHead.append(el('h2','','YOUR LOANS'));
    const loansClose=el('button','rp-shop-close','×');loansClose.setAttribute('aria-label','Close loan history');loansClose.addEventListener('click',closeLoans);loansHead.append(loansClose);
    const loansContent=el('div');loansContent.id='rp-loans-content';loansWindow.append(loansHead,loansContent);loansOverlay.append(loansWindow);
    (document.getElementById('app')||document.body).append(loansOverlay);
    loansOverlay.addEventListener('click',e=>{if(e.target===loansOverlay)closeLoans();});
    const claim=el('div');claim.id='rp-claim-modal';const card=el('div','rp-claim-card');card.id='rp-claim-card';claim.append(card);(document.getElementById('app')||document.body).append(claim);
    launch?.addEventListener('click',openShop);close.addEventListener('click',closeShop);overlay.addEventListener('click',e=>{if(e.target===overlay)closeShop();});
    document.addEventListener('keydown',e=>{if(e.key==='Escape'){closeShop();closeLoans();}});
  }
  function openShop(){view='home';document.getElementById('rp-shop-overlay')?.classList.add('open');render();}
  function closeShop(){document.getElementById('rp-shop-overlay')?.classList.remove('open');}
  async function openLoans(){try{await refresh();}catch(e){notice(e.message||'Could not refresh loan history.');}document.getElementById('rp-loans-overlay')?.classList.add('open');renderLoans();}
  function closeLoans(){document.getElementById('rp-loans-overlay')?.classList.remove('open');}
  function currency(n){return Math.max(0,Math.floor(Number(n)||0)).toLocaleString()+' RC';}
  async function refresh(){
    if(!db){profile=null;render();throw new Error('Supabase client did not load.');}
    const {data:{user:u}}=await db.auth.getUser();user=u;
    if(!user||user.is_anonymous)return;
    const p=await db.from('profiles').select('id,username,total_xp').eq('id',user.id).maybeSingle();
    if(p.error)throw p.error;profile=p.data;
    const {error:accrualError}=await db.rpc('rp_accrue_loan_simulations');if(accrualError)throw accrualError;
    const [wallet,shop,owned,loanRows,paymentRows,simState,simOwned]=await Promise.all([
      db.from('rp_wallets').select('balance').eq('user_id',user.id).maybeSingle(),
      db.from('rp_shop_items').select('*').eq('active',true).order('created_at',{ascending:false}),
      db.from('rp_inventory').select('item_id,acquired_at,equipped').eq('user_id',user.id),
      db.from('rp_loan_simulations').select('*').eq('user_id',user.id).order('created_at',{ascending:false}),
      db.from('rp_loan_simulation_payments').select('loan_id,amount,created_at').eq('user_id',user.id).order('created_at',{ascending:true}),
      db.rpc('rp_sim_wallet_state'),
      db.from('rp_sim_inventory').select('item_id').eq('user_id',user.id)
    ]);
    if(wallet.error)throw wallet.error;if(shop.error)throw shop.error;if(owned.error)throw owned.error;
    if(loanRows.error)throw loanRows.error;if(paymentRows.error)throw paymentRows.error;if(simState.error)throw simState.error;if(simOwned.error)throw simOwned.error;
    profile.balance=wallet.data?.balance||0;items=shop.data||[];inventory=owned.data||[];loans=loanRows.data||[];simWallet=simState.data||simWallet;simInventory=simOwned.data||[];
    loans.forEach(loan=>{loan.payments=(paymentRows.data||[]).filter(p=>p.loan_id===loan.id);});
    const equippedTrail=inventory.find(i=>i.equipped && items.some(x=>x.id===i.item_id && x.category==='trail'));
    const trailItem=equippedTrail ? items.find(x=>x.id===equippedTrail.item_id) : null;
    const trailColors={Red:'#ef4444',Orange:'#f97316',Yellow:'#facc15',Green:'#22c55e',Blue:'#3b82f6',Indigo:'#4f46e5',Violet:'#8b5cf6'};
    window.__rpEquippedTrail=trailItem?{id:trailItem.id,name:trailItem.name,color:trailColors[trailItem.name]||'#ffffff'}:null;
    render();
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
      const loanSection=section('LOANS');
      const loanRow=el('div','rp-loan-row');
      const loanAmount=el('input');loanAmount.id='rp-loan-request-amount';loanAmount.type='text';loanAmount.inputMode='numeric';loanAmount.autocomplete='off';loanAmount.maxLength=4;loanAmount.placeholder='Amount (max 2500)';loanAmount.setAttribute('aria-label','Loan amount in RC');
      loanAmount.addEventListener('input',()=>{loanAmount.value=loanAmount.value.replace(/[^0-9]/g,'').slice(0,4);});
      const applyLoan=el('button','green','SIMULATE LOAN');
      applyLoan.addEventListener('click',()=>createLoanSimulation(loanAmount.value));
      loanRow.append(loanAmount,applyLoan,el('p','rp-loan-help','Educational simulation only. This does not add RC to or deduct RC from your actual wallet. Maximum simulated amount: 2,500 RC. Interest: 3.18% daily for up to 60 days.'));
      loanSection.append(loanRow);
      const loanSummary=el('div','rp-home-note');
      const activeCount=loans.filter(l=>l.status==='active').length;
      loanSummary.append(el('strong','','LOAN HISTORY'),document.createTextNode(activeCount+' active · '+loans.filter(l=>l.status==='repaid').length+' repaid'));
      const viewButton=el('button','account-button','VIEW LOANS');viewButton.style.marginTop='10px';viewButton.addEventListener('click',openLoans);loanSummary.append(viewButton);loanSection.append(loanSummary);
      const practice=section('TWO-WALLET PRACTICE');
      const practiceNote=el('div','rp-home-note');
      practiceNote.append(el('strong','','PRACTICE BALANCES'),document.createTextNode('Normal: '+currency(simWallet.normal_balance)+'  ·  Loan: '+currency(simWallet.loan_balance)+'  ·  Total debt: '+currency(simWallet.debt)));
      practiceNote.append(el('p','rp-loan-help','These are separate practice balances. The normal practice wallet starts at 100 RC. Neither balance touches your real wallet or real inventory.'));
      const borrowRow=el('div','rp-loan-row');const borrowAmount=el('input');borrowAmount.type='number';borrowAmount.min='1';borrowAmount.max='2500';borrowAmount.step='1';borrowAmount.placeholder='Borrow 1–2500 RC';borrowAmount.setAttribute('aria-label','Practice loan amount');
      const borrowButton=el('button','green','BORROW PRACTICE RC');borrowButton.addEventListener('click',()=>createLoanSimulation(borrowAmount.value));borrowRow.append(borrowAmount,borrowButton);practice.append(practiceNote,borrowRow);
      const practiceGrid=el('div','rp-shop-grid');const practiceItems=available.filter(i=>['trail','background','paddle'].includes(i.category));
      practiceItems.forEach(item=>{const card=el('article','rp-shop-item '+rarityClass(item.rarity));card.append(el('div','rp-shop-art',item.art_emoji||'🌈'),el('div','rp-shop-name',item.name),el('div','rp-shop-meta',currency(item.price)+' · PRACTICE ONLY'));const ownedSim=simInventory.some(x=>x.item_id===item.id);const payRow=el('div','rp-loan-row');payRow.style.padding='8px';const normal=el('input');normal.type='number';normal.min='0';normal.step='1';normal.placeholder='Normal RC';normal.value=String(Math.min(Number(item.price)||0,Number(simWallet.normal_balance)||0));const loan=el('input');loan.type='number';loan.min='0';loan.step='1';loan.placeholder='Loan RC';loan.value=String(Math.max(0,(Number(item.price)||0)-Number(normal.value||0)));const buy=el('button',ownedSim?'account-button':'green',ownedSim?'PRACTICE OWNED':'BUY IN PRACTICE');buy.disabled=ownedSim;buy.addEventListener('click',()=>simPurchase(item.id,normal.value,loan.value));payRow.append(normal,loan,buy);card.append(payRow);practiceGrid.append(card);});
      practice.append(practiceGrid);
      const specials=section('SPECIAL COLLECTIONS');
      const wheel=el('div','rp-home-note');
      wheel.append(el('strong','', 'WHEEL OF JUICE WRLD'),document.createTextNode('Special Personal Paddle collection. Special items can be displayed here; randomized paid spins are not available.'));
      const chests=el('div','rp-home-note');
      chests.append(el('strong','', 'SPECIAL CHESTS'),document.createTextNode('Special trails and arena backgrounds. Special items can be listed here for direct purchase; randomized paid chest openings are not available.'));
      specials.append(wheel,chests);
      return;
    }
    let list=view==='inventory'?inventory.map(i=>items.find(x=>x.id===i.item_id)).filter(Boolean):available.filter(i=>i.category===view);
    if(view==='inventory'){
      const filter=el('select','rp-shop-filter');
      [['az','A–Z'],['za','Z–A'],['new','Most recently bought'],['old','Oldest bought'],['rarity','Rarity'],['price','Most expensive']].forEach(([v,t])=>{const o=el('option','',t);o.value=v;filter.append(o);});
      filter.addEventListener('change',()=>{const v=filter.value;list.sort((a,b)=>v==='az'?a.name.localeCompare(b.name):v==='za'?b.name.localeCompare(a.name):v==='new'?new Date((inventory.find(x=>x.item_id===b.id)?.acquired_at)||0)-new Date((inventory.find(x=>x.item_id===a.id)?.acquired_at)||0):v==='old'?new Date((inventory.find(x=>x.item_id===a.id)?.acquired_at)||0)-new Date((inventory.find(x=>x.item_id===b.id)?.acquired_at)||0):v==='rarity'?['common','uncommon','rare','epic','legendary','mythic'].indexOf(b.rarity)-['common','uncommon','rare','epic','legendary','mythic'].indexOf(a.rarity):Number(b.price)-Number(a.price));drawItems(body,list,true);});
      body.append(filter);
    }
    drawItems(body,list,view==='inventory');
  }
  function drawItems(body,list,ownedView){
    const grid=el('div','rp-shop-grid');
    if(!list.length){body.append(el('div','rp-shop-empty',ownedView?'Your inventory is empty.':'No items are available in this category yet.'));return;}
    list.forEach(item=>{
      const card=el('article','rp-shop-item '+rarityClass(item.rarity));const art=el('div','rp-shop-art',item.art_emoji|| (item.category==='paddle'?'🏓':item.category==='trail'?'🌈':'🏟️'));art.title='Preview '+item.name;art.addEventListener('click',()=>{card.classList.toggle('preview');art.textContent=card.classList.contains('preview')?'✓ '+item.name:(item.art_emoji||'🌈');});
      card.append(art,el('div','rp-shop-name',item.name),el('div','rp-shop-meta',String(item.rarity||'common').toUpperCase()+(item.limited?' · LIMITED EDITION':'')));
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
  async function createLoanSimulation(raw){
    const amount=Number(raw);
    if(!Number.isInteger(amount)||amount<1||amount>2500){notice('Enter a whole number from 1 to 2,500 RC.');return;}
    try{
      const {data,error}=await db.rpc('rp_sim_borrow',{p_amount:amount});
      if(error)throw error;
      await refresh();
      notice('Added '+currency(amount)+' to your practice loan wallet. Actual wallet unchanged.');
      openLoans();
    }catch(e){notice(e.message||'Could not create loan simulation.');}
  }
  async function repayLoanSimulation(loanId,input){
    const amount=Number(input.value);
    if(!Number.isInteger(amount)||amount<=0){notice('Enter a whole-number repayment amount greater than 0.');return;}
    try{
      const {data,error}=await db.rpc('rp_sim_repay',{p_loan_id:loanId,p_amount:amount});
      if(error)throw error;
      await refresh();renderLoans();
      notice('Practice repayment recorded. Your actual wallet was not changed.');
    }catch(e){notice(e.message||'Could not record repayment.');}
  }
  function renderLoans(){
    const content=document.getElementById('rp-loans-content');if(!content)return;content.replaceChildren();
    if(!profile){content.append(el('div','rp-loans-empty','Log in with a permanent account to view loan simulations.'));return;}
    if(!loans.length){content.append(el('div','rp-loans-empty','You have no loans.'));return;}
    loans.forEach(loan=>{
      const card=el('article','rp-loan-card');
      const isActive=loan.status==='active';
      card.append(el('h3','',fmtRC(loan.original_amount)+' simulated loan'));
      card.append(el('p','rp-loan-status',isActive?'ACTIVE':'REPAID'));
      card.append(el('p','','Taken out: '+fmtDate(loan.created_at)));
      card.append(el('p','','Due date: '+fmtDate(loan.due_at)));
      card.append(el('p','','Original amount: '+fmtRC(loan.original_amount)));
      card.append(el('p','','Current simulated balance: '+fmtRC(loan.outstanding_balance)));
      const paidTotal=(loan.payments||[]).reduce((sum,p)=>sum+Number(p.amount||0),0);
      card.append(el('p','','Total simulated repayments: '+fmtRC(paidTotal)));
      if(!isActive)card.append(el('p','','Fully repaid: '+fmtDate(loan.repaid_at)));
      if((loan.payments||[]).length){
        const history=el('div','rp-loan-payments');history.append(el('p','','PAYMENT HISTORY'));
        loan.payments.forEach(payment=>history.append(el('p','',''+fmtDate(payment.created_at)+' · '+fmtRC(payment.amount))));
        card.append(history);
      }
      if(isActive){
        const pay=el('div','rp-loan-pay');const amount=el('input','rp-loan-pay-input');amount.type='number';amount.min='1';amount.step='1';amount.max=String(Number(loan.outstanding_balance));amount.placeholder='Repayment RC';amount.setAttribute('aria-label','Simulated repayment amount');
        const button=el('button','green','RECORD PAYMENT');button.addEventListener('click',()=>repayLoanSimulation(loan.id,amount));
        pay.append(amount,button);card.append(pay);
        card.append(el('p','rp-loan-help','Repay any amount at any time. Payments reduce the simulated balance used for future interest.'));
      }
      content.append(card);
    });
  }
  async function simPurchase(id,normalRaw,loanRaw){
    const normal=Number(normalRaw),loan=Number(loanRaw);
    if(!Number.isInteger(normal)||!Number.isInteger(loan)||normal<0||loan<0){notice('Enter whole-number payment amounts.');return;}
    try{const {data,error}=await db.rpc('rp_sim_purchase_item',{p_item_id:id,p_from_normal:normal,p_from_loan:loan});if(error)throw error;await refresh();notice(data?.message||'Practice purchase complete.');}
    catch(e){notice(e.message||'Practice purchase failed.');}
  }
  async function surrenderPaddle(){if(!confirm('Surrender your Personal Paddle permanently? You will receive 0 RC.'))return;try{const {error}=await db.rpc('rp_surrender_paddle');if(error)throw error;await refresh();notice('Personal Paddle surrendered. No RC refunded.');}catch(e){notice(e.message||'Could not surrender paddle.');}}
  async function purchase(id){
    try{const {data,error}=await db.rpc('rp_purchase_item',{p_item_id:id});if(error)throw error;await refresh();notice(data?.message||'Purchase complete.');}catch(e){notice(e.message||'Purchase failed.');}
  }
  async function equip(id){
    try{const {data,error}=await db.rpc('rp_equip_item',{p_item_id:id});if(error)throw error;await refresh();notice('Equipped.');}catch(e){notice(e.message||'Could not equip item.');}
  }
  function updateCountdown(node){const end=Date.parse(node.dataset.ends);if(!Number.isFinite(end)){node.textContent='Limited edition';return;}const ms=Math.max(0,end-Date.now());if(ms<=0){node.textContent='EXPIRED';return;}const total=Math.floor(ms/1000),d=Math.floor(total/86400),h=Math.floor(total%86400/3600),m=Math.floor(total%3600/60),s=total%60;node.textContent='ENDS IN '+[d,h,m,s].map(n=>String(n).padStart(2,'0')).join(':');}
  function notice(message){
    let n=document.querySelector('.rp-notice');if(!n){n=el('div','rp-notice');document.body.append(n);}n.replaceChildren(document.createTextNode(message));const x=el('button','','×');x.addEventListener('click',()=>n.remove());n.append(x);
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