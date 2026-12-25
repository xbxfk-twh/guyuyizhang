/* trading：只读游戏查询并发送操作，拥有本功能的视图实现。 */
const TradingView = (() => {
  function create(deps) {
    const S=(...args)=>deps.S(...args);
    const esc=(...args)=>deps.esc(...args);
    const skinOn=(...args)=>deps.skinOn(...args);
    const addLog=(...args)=>deps.addLog(...args);
    const centerToast=(...args)=>deps.centerToast(...args);
    const bindPress=(button,tap,batch)=>{
      deps.bindPress(button,tap,batch);
      if(typeof PCMerchant!=='undefined' && batch)PCMerchant.register(button,batch);
    };
    const showModal=(...args)=>deps.showModal(...args);
function presentation(kind, html) {
    const merchantId = kind==='town' ? deps.townShopNow : ({laochao:'laochao',black:'black',fishman:'fishman',atlTrade:'atlTrade',info:'informant'})[kind];
    if (merchantId && MERCHANTS[merchantId]) {
      const changed=deps.activeMerchant!==merchantId;
      // 说起许遥时不招揽生意。点头像还能听他招呼，交易后沿用原来的台词。
      const personal=kind==='info' && (Game.storyKnown('map') || Game.storyKnown('watch') ||
        Game.storyKnown('receipt') || Game.storyKnown('returned'));
      if(changed) {
        deps.activeMerchant=merchantId; deps.merchantLine=0; deps.merchantTrades=0;
        if(personal) AudioFX.stopVoice();
        else AudioFX.playVoice(merchantId,0);
      }
      const quiet=personal && deps.merchantLine===0;
      const person=MERCHANTS[merchantId];
      const caption=quiet ? (Game.storyKnown('map') || Game.storyKnown('returned') ? '许遥的弟弟' : '盐镇酒馆') : person.lines[deps.merchantLine];
      html=`<div class="merchant-layout"><aside class="merchant-person"><div class="merchant-portrait${skinOn('seasons')?' art-colored':''}" role="button" tabindex="0" data-voice="${merchantId}"${quiet?' data-quiet-greeting':''} aria-label="听${esc(person.name)}说话"><img src="assets/img/merchants/${merchantId}-portrait.webp" alt="" width="512" height="512" draggable="false"></div><div class="merchant-caption"><b>${esc(person.name)}</b><p id="merchant-line" aria-live="polite">${esc(caption)}</p></div></aside><section class="merchant-goods">${html}</section></div>`;
      return {html,portrait:true,prepare:prepareMerchant};
    } else if (kind==='overlay' && deps.activeMerchant==='informant') AudioFX.stopVoice();
    else if (kind!=='batchn' && kind!=='overlay') { deps.activeMerchant=null; AudioFX.stopVoice(); }
    return {html};
  }

function bindMerchant(m) {
    const portrait=m.querySelector('.merchant-portrait[data-voice]');
    if (portrait) {
      portrait.onclick=()=>{
        if (portrait.hasAttribute('data-quiet-greeting') && deps.merchantLine===0) {
          deps.merchantLine=2;
          m.querySelector('#merchant-line').textContent=MERCHANTS.informant.lines[deps.merchantLine];
        }
        AudioFX.playVoice(portrait.dataset.voice,deps.merchantLine);
      };
      portrait.onkeydown=event=>{
        if (event.key==='Enter'||event.key===' ') { event.preventDefault(); portrait.click(); }
      };
    }
    m.querySelectorAll('[data-asell]').forEach(b=>bindSale(b,b.dataset.asell,deps.ATL_SHOP,'ATL','atlTrade'));
    m.querySelectorAll('[data-refuge-supply]').forEach(b => b.onclick = () => {
      const r=Game.refugeDeliver(b.dataset.refugeSupply);
      if (!r.ok) centerToast(r.reason);
      else showModal('fishman');
    });
    m.querySelectorAll('[data-fishman]').forEach(b => b.onclick = () => { const r = Game.fishmanBarter(b.dataset.fishman); if (!r.ok) { addLog(r.reason, 'warn'); centerToast(r.reason); } else { deps.merchantLine=1+Math.floor(Math.random()*2); AudioFX.play('trade'); AudioFX.playVoice('fishman',deps.merchantLine); } showModal('fishman'); });
    m.querySelectorAll('[data-adevice]').forEach(b => b.onclick = () => {
      const result = Game.buyVendorDevice();
      if (!result.ok) centerToast(result.reason);
      showModal('atlTrade');
    });
    m.querySelectorAll('[data-arelic]').forEach(b => b.onclick = () => { const r = Game.buyRelicFromVendor(); if (!r.ok) addLog(r.reason, 'warn'); showModal('atlTrade'); });
    m.querySelectorAll('[data-abuy]').forEach(b=>{
      const entry=deps.ATL_BUY.find(e=>e.id===b.dataset.abuy);
      bindPurchase(b,b.dataset.abuy,entry?[entry]:[],'ATL','atlTrade');
    });
    m.querySelectorAll('[data-ttab]').forEach(b => b.onclick = () => { deps.laoTab = b.dataset.ttab; m.querySelectorAll('[data-ttab]').forEach(x => x.classList.remove('active')); b.classList.add('active');
      showModal('laochao');
    });
    m.querySelectorAll('[data-shop]').forEach(b => b.onclick = () => {
      m.querySelectorAll('[data-shop]').forEach(x => x.classList.remove('active'));
      b.classList.add('active');
      if (b.classList.contains('locked')) { addLog('声望不够，摊主摆摆手。', 'warn'); return; }
      deps.townShopNow = b.dataset.shop;                 // 记住选的摊位：买完重建后还停在这家
      showModal('town');
    });
    m.querySelectorAll('[data-buy]').forEach(b=>bindPurchase(b,b.dataset.buy,LAOCHAO.sell,'LAOCHAO','laochao'));
    m.querySelectorAll('[data-sell]').forEach(b=>bindSale(b,b.dataset.sell,LAOCHAO.buy,'LAOCHAO','laochao'));
    const doExchange = (dir, want) => {
      const r = dir === 'coin' ? Game.exchangeGold(want) : Game.exchangeShells(want);
      if (!r || !r.ok) { const why = (r && r.reason) || '兑换失败。'; addLog(why, 'warn'); centerToast(why); }
      showModal('laochao');
    };
    m.querySelectorAll('[data-exshell]').forEach(b => {
      const doTap = () => doExchange('shell', 1);
      const doLong = () => showModal('batchn', { kind:'exchange', dir:'shell' });
      b.onclick = null; bindPress(b, doTap, doLong);
    });
    m.querySelectorAll('[data-exgold]').forEach(b => {
      const doTap = () => doExchange('coin', 1);
      const doLong = () => showModal('batchn', { kind:'exchange', dir:'coin' });
      b.onclick = null; bindPress(b, doTap, doLong);
    });
    const refreshCommissions=()=>showModal(deps.modal?.kind === 'mission' ? 'mission' : 'laochao');
    m.querySelectorAll('[data-comm]').forEach(b => b.onclick = () => {
      Game.completeCommission(Game.commissions().find(c => c.id === b.dataset.comm));
      refreshCommissions();
    });
    m.querySelectorAll('[data-acceptc]').forEach(b => b.onclick = () => {
      const r = Game.acceptCommission(Game.commissions().find(c => c.id === b.dataset.acceptc));
      if (!r.ok) addLog(r.reason, 'warn'); else centerToast('追踪期间，头目出海那天还有机会在近海撞见他。');
      refreshCommissions();
    });
    m.querySelectorAll('[data-firsttrade]').forEach(b => b.onclick = () => { Game.doFirstTrade(); showModal('laochao'); });
    m.querySelectorAll('[data-tbuy]').forEach(b=>{
      const [shop,id]=b.dataset.tbuy.split(':');
      const list = (TOWN[shop] && TOWN[shop].sell) || [];
      const back=deps.modal?.kind==='info'?'info':'town';
      bindPurchase(b,id,list,b.dataset.tbuy,back,()=>{if(TOWN[shop])deps.townShopNow=shop;});
    });
    m.querySelectorAll('[data-tsell]').forEach(b=>{
      const list = (TOWN[deps.townShopNow] && TOWN[deps.townShopNow].buy) || [];
      bindSale(b,b.dataset.tsell,list,'TOWN','town');
    });
    m.querySelectorAll('[data-bbuy]').forEach(b=>bindPurchase(b,b.dataset.bbuy,BLACKMARKET.sell,'BLACK','black'));
    m.querySelectorAll('[data-bsell]').forEach(b=>bindSale(b,b.dataset.bsell,BLACKMARKET.buy,'BLACK','black'));
  }

function bindPurchase(button,id,shelf,shop,back,beforeBatch) {
    const entry=shelf.find(item=>item.id===id);
    const currency=button.dataset.currency||entry?.currency||'beibi';
    const unit=Game.priceOf(entry?.base||0,false,id);
    const blueprint=shop==='LAOCHAO'?entry?.kind==='bp':ITEMS[id].cat==='bp';
    const buyOne=()=>{
      if (shop==='LAOCHAO' && blueprint && Game.invCount(id)>0) return;
      Game.buyFromMerchant(id,1,shelf,shop==='BLACK');
      showModal(back);
    };
    button.onclick=null;
    bindPress(button,buyOne,()=>{
      beforeBatch?.();
      const funds=Game.tradeFunds(currency);
      if (!blueprint && funds<unit && shop!=='ATL') { buyOne(); return; }
      const max=blueprint?1:Math.max(1,Math.min(99,Math.floor(funds/Math.max(1,unit))));
      showModal('batchn',{kind:'buy',item:id,shop,back,max,currency});
    });
  }

function bindSale(button,id,shelf,list,back) {
    button.onclick=null;
    bindPress(button,()=>{
      Game.sellToMerchant(id,1,shelf,list==='BLACK');
      showModal(back);
    },()=>{
      const offer=shopSellList(list).find(row=>row.id===id);
      showModal('batchn',{kind:'sell',item:id,list,saleUnit:offer?Game.priceOf(offer.base,true,id):0});
    });
  }

function prepareMerchant(root) {
      // 交易数据与按钮保持原有绑定；仅将同一货架的相邻行编排成双列卡片。
      root.querySelectorAll('.trade-grid,.merchant-goods .help-item').forEach(row=>{
        if (!row.querySelector('button')) { if(row.classList.contains('trade-grid')) row.classList.add('trade-heading'); return; }
        let grid=row.previousElementSibling;
        if (!grid || !grid.classList.contains('trade-cards')) { grid=document.createElement('div'); grid.className='trade-cards'; row.before(grid); }
        grid.appendChild(row); row.classList.add('trade-card');
        const button=row.querySelector('button');row.dataset.viewKey=[...button.attributes].filter(a=>a.name.startsWith('data-')&&!['data-reason','data-count','data-qty'].includes(a.name)).map(a=>a.name+'='+a.value).join('|');
      });
  }

function shopBuyList(key) {
    const k = String(key || '').split(':')[0];
    if (k === 'BLACK') return BLACKMARKET.sell;
    if (k === 'ATL') return deps.ATL_BUY;
    if (k === 'LAOCHAO') return LAOCHAO.sell;
    if (TOWN[k] && TOWN[k].sell) return TOWN[k].sell;
    return TOWN.grocer.sell;
  }

function shopSellList(key) {
    const k = String(key || 'LAOCHAO').split(':')[0];
    // 盐镇：把所有摊位的收购单并起来（原来也是硬编码三家，同样会把新店漏掉）
    if (k === 'TOWN') return Object.values(TOWN).reduce((a, sh) => a.concat((sh && sh.buy) || []), []);
    if (k === 'BLACK') return BLACKMARKET.buy;
    if (k === 'ATL') return deps.ATL_SHOP;
    return LAOCHAO.buy;
  }

function walletBar() {
    if (!S()) return '';
    return `<div class="wallet-bar">
      <div class="wallet-carried"><span>可用</span><span>贝壳币 <b>${Game.tradeFunds()}</b></span><span>金币 <b>${Game.invCount('coin')}</b></span></div>
      <span class="wallet-note">贝壳币含仓库余额</span>
    </div>`;
  }

function tradeName(id, suffix='') {
    const icon=deps.itemIcon(id);
    return `<div class="trade-col trade-product">${icon}<span>${ITEMS[id].name}${suffix}</span></div>`;
  }

function laochaoModal() {
    const st = S();
    let html = `<div class="modal-title">老潮的货摊 <span style="font-size:12px">（第${st.day}天，22 点离港）</span></div>
     ${walletBar()}
      <div class="tabs">
        <button class="tab ${deps.laoTab === 'buy' ? 'active' : ''}" data-ttab="buy">买他的货</button>
        <button class="tab ${deps.laoTab === 'sell' ? 'active' : ''}" data-ttab="sell">卖给他</button>
        <button class="tab ${deps.laoTab === 'comm' ? 'active' : ''}" data-ttab="comm">委托</button>
      </div><div id="trade-body">${laochaoTab(deps.laoTab || 'buy')}</div>
      <div class="modal-actions"><button id="modal-close">离 开</button></div>`;
    return html;
  }

function laochaoTab(tab) {
    const st = S();
    const day = st.day;
    if (tab === 'buy') {
      let html = '';
      if (!st.flags.firstTrade) {
        const have = Game.materialCount('smokedFish');
        html += `<div class="first-trade"><div><b>拿熏鱼换补给</b><small>熏鱼 ${have}/10</small></div>
          <span>盐×1 · 铁锭×4 · 萝卜种子×1</span>
          <button class="mini-btn" data-firsttrade="1" ${have >= 10 ? '' : 'disabled'}>交 换</button></div>`;
      }
      html += '<div class="trade-grid"><div class="trade-col"><b>货物</b></div><div class="trade-col"><b>价（贝壳）</b></div><div class="trade-col"><b>买</b></div></div>';

      for (const e of LAOCHAO.sell) {
        if (e.from > day) continue;
        const p = Game.priceOf(e.base, false, e.id);
        const cur = e.currency || 'beibi';
        const curName = cur === 'coin' ? '金币' : '贝壳';
        const afford = Game.tradeFunds(cur) >= p;
        html += `<div class="trade-grid">
          ${tradeName(e.id,e.kind === 'bp' && Game.invCount(e.id) > 0 ? '（已有）' : '')}
          <div class="trade-col">${p} ${curName}</div>
          <div class="trade-col"><button class="mini-btn" data-buy="${e.id}" data-currency="${cur}" ${afford && !(e.kind === 'bp' && Game.invCount(e.id) > 0) ? '' : 'disabled'}>购买</button></div>
        </div>`;
      }
      return html;
    }
    if (tab === 'sell') {
      let html = '<div class="trade-grid"><div class="trade-col"><b>他收</b></div><div class="trade-col"><b>收购价</b></div><div class="trade-col"><b>卖</b></div></div>';

      for (const e of LAOCHAO.buy) {
        const p = Game.priceOf(e.base, true, e.id);
        const have = Game.merchantSellCount(e.id,LAOCHAO.buy);
        html += `<div class="trade-grid">
          ${tradeName(e.id,`（有 ${have}）`)}
          <div class="trade-col">${p} 贝壳</div>
          <div class="trade-col"><button class="mini-btn" data-sell="${e.id}" ${have > 0 ? '' : 'disabled'}>卖出</button></div>
        </div>`;
      }
      // 兑换（贝壳 ⇄ 金币）：**和上面的出售行同一套样式/同一套操作**——点一下换 1 份、长按批量。
      //   作者 2026-09-25："贝壳换金币和金币换贝壳沿用前面的出售（除了他们的单价不会变），
      //   没有其他的说明，和前面一致的 ui，也没有单独批量，而是长按批量。"
      //   所以这里不再有说明文字、也没有单独的「全部」按钮（那套确认弹窗一起去掉了）。
      //   单价固定：汇率不吃行情七折，也不会随季节/声望变。
      const shellN = Game.tradeFunds(), coinN = st.inv.coin || 0;
      html += `<div class="trade-grid">
        <div class="trade-col">${ITEMS.beibi.glyph} 贝壳换金币（有 ${shellN}）</div>
        <div class="trade-col">${Game.SHELL_PER_COIN} 贝壳</div>
        <div class="trade-col"><button class="mini-btn" data-exshell="1" ${shellN >= Game.SHELL_PER_COIN ? '' : 'disabled'}>卖出</button></div>
      </div>`;
      html += `<div class="trade-grid">
        <div class="trade-col">${ITEMS.coin.glyph} 金币换贝壳（有 ${coinN}）</div>
        <div class="trade-col">${Game.SHELL_FOR_COIN} 贝壳</div>
        <div class="trade-col"><button class="mini-btn" data-exgold="1" ${coinN >= 1 ? '' : 'disabled'}>卖出</button></div>
      </div>`;
      return html;
    }
    if (tab === 'comm') return commissionList();
    return '';
  }

function townModal() {
    const st = S();
    const fame = st.fame;
    // ⚠️ 摊位标签必须从 TOWN **派生**（作者 2026-09-25 问"对岸美食家确定实装了吗"）：
    //    这里原来硬编码三家 grocer/smith/informant —— 于是 2026-09-24 加进 data 的「美食家」
    //    在界面上**根本没有入口**（数据、图纸、配方全都在，玩家就是打不开这个摊子）。
    //    TOWN_ORDER 现在只决定**排队顺序**（和战斗道具那个 pri 列表同一个用法）：
    //    没写进这里的新摊位照样会出现，只是排在后面 —— 少写一个名字不会再有"数据在、玩家摸不到"。
    const TOWN_ORDER = ['grocer', 'smith', 'informant', 'gourmet'];
    const shopIds = Object.keys(TOWN).sort((a, b) =>
      ((TOWN_ORDER.indexOf(a) + 1) || 99) - ((TOWN_ORDER.indexOf(b) + 1) || 99));
    const shops = shopIds.map(id => [id, TOWN[id].name, TOWN[id].needFame || 0]);
    // 声望掉下去（读档/换档）时别停在锁着的摊位上
    if ((TOWN[deps.townShopNow] || {}).needFame > fame) deps.townShopNow = 'grocer';
    const tabHtml = shops.map(([id, name, need]) =>
      `<button class="tab ${id === deps.townShopNow ? 'active' : ''} ${fame >= need ? '' : 'locked'}" data-shop="${id}">${name}${fame >= need ? '' : ' 🔒'}</button>`).join('');
    let html = `<div class="modal-title">盐镇集市 <span style="font-size:12px">（声望 ${Number(fame || 0).toFixed(2).replace(/0+$/, '').replace(/\.$/, '')}/5）</span></div>
      ${walletBar()}
      <div class="tabs">${tabHtml}</div><div id="trade-body">${townShop(deps.townShopNow)}</div>
      <div class="modal-actions"><button id="modal-close">离 开</button></div>`;
    return html;
  }

function townShop(shop) {
    const st = S();
    const sh = TOWN[shop];
    if (!sh) return '';
    if (sh.needFame > st.fame) return `<div class="hint">需要盐镇声望 ${sh.needFame}。</div>`;
    let html = `<div class="trade-grid"><div class="trade-col"><b>货</b></div><div class="trade-col"><b>价</b></div><div class="trade-col"><b>买</b></div></div>`;

    for (const e of sh.sell) {
      if (e.kind === 'bp' && Game.invCount(e.id) > 0) continue;
      const p = Game.priceOf(e.base, false, e.id);
      const cur = e.currency || 'beibi';
      const curName = cur === 'coin' ? '金币' : '贝壳';
      html += `<div class="trade-grid">${tradeName(e.id)}<div class="trade-col">${p} ${curName}</div>
        <div class="trade-col"><button class="mini-btn" data-tbuy="${shop}:${e.id}" ${(Game.tradeFunds(cur) || 0) >= p ? '' : 'disabled'}>买</button></div></div>`;
    }
    html += `<div class="trade-grid" style="margin-top:10px"><div class="trade-col"><b>他收</b></div><div class="trade-col"><b>价</b></div><div class="trade-col"><b>卖</b></div></div>`;
    for (const e of sh.buy) {
      const p = Game.priceOf(e.base, true, e.id);
      html += `<div class="trade-grid">${tradeName(e.id,`（有 ${st.inv[e.id] || 0}）`)}<div class="trade-col">${p} 贝壳</div>
        <div class="trade-col"><button class="mini-btn" data-tsell="${e.id}" ${(st.inv[e.id] || 0) > 0 ? '' : 'disabled'}>卖</button></div></div>`;
    }
    return html;
  }

function blackModal() {
    const st = S();
    let html = `<div class="modal-title">黑市 · 独眼</div>
    ${walletBar()}

      <div class="trade-grid"><div class="trade-col"><b>货</b></div><div class="trade-col"><b>价</b></div><div class="trade-col"><b>买</b></div></div>`;

    for (const e of BLACKMARKET.sell) {
      if (e.kind === 'bp' && Game.invCount(e.id) > 0) continue;
      const p = Game.priceOf(e.base, false, e.id);
      html += `<div class="trade-grid">${tradeName(e.id)}<div class="trade-col">${p} 贝壳</div>
        <div class="trade-col"><button class="mini-btn" data-bbuy="${e.id}" ${(Game.tradeFunds()) >= p ? '' : 'disabled'}>买</button></div></div>`;
    }
    html += `<div class="trade-grid" style="margin-top:10px"><div class="trade-col"><b>他收</b></div><div class="trade-col"><b>价</b></div><div class="trade-col"><b>卖</b></div></div>`;
    for (const e of BLACKMARKET.buy) {
      const p = Game.priceOf(e.base, true, e.id);
      html += `<div class="trade-grid">${tradeName(e.id,`（有 ${st.inv[e.id] || 0}）`)}<div class="trade-col">${p} 贝壳</div>
        <div class="trade-col"><button class="mini-btn" data-bsell="${e.id}" ${(st.inv[e.id] || 0) > 0 ? '' : 'disabled'}>卖</button></div></div>`;
    }
    html += `<div class="modal-actions"><button id="modal-close">离 开</button></div>`;
    return html;
  }

// 盐镇和老潮共用一张告示。三天是额外海上遭遇的追踪期，击败记录不会随追踪到期消失。
function commissionList() {
    const st = S();
    let html = '';
    for (const c of Game.commissions()) {
      if (c.from > st.day) continue;
      const done = Game.commissionDone(c);
      const hunt = c.type === 'kill', beaten = hunt && st.flags['boss_' + c.target];
      const accepted = Game.commissionAccepted(c);
      const tracking = accepted !== undefined && st.day >= accepted && st.day <= accepted + 2;
      const need = hunt ? '击败 ' + ENEMIES[c.target].name
        : Object.entries(c.need).map(([id,n]) => ITEMS[id].name + ' ' + Game.commissionStock(id) + '/' + n).join('、');
      const reward = Object.entries(c.reward).map(([id,n]) => id === 'fame' ? '声望+' + n : ITEMS[id].name + '×' + n).join('、');
      let detail = '需求：' + need;
      let action = `<button class="mini-btn" data-comm="${c.id}">${hunt ? '领赏' : '交任务'}</button>`;
      if (hunt && !done) {
        if (beaten) detail = '头目已被击败，可以领赏了。';
        else {
          const en=Locale.current()==='en',pirate=c.target==='pirateBoss';
          const dates=pirate?Game.pirateSchedule():null;
          if(pirate) detail=Game.currentObjective('pirate');
          if(tracking && (!dates || accepted+2>=dates.due)) {
            action=`<span class="hint">${en?'Tracking through day '+(accepted+2):'追踪至第 '+(accepted+2)+' 天'}</span>`;
          } else if(dates && st.day<dates.trackFrom) {
            action=`<span class="hint">${en?'Tracking available from day '+dates.trackFrom+'.':'第 '+dates.trackFrom+' 天起可追踪。'}</span>`;
          } else {
            action=`<button class="mini-btn" data-acceptc="${c.id}">${accepted === undefined ? '追踪 3 天' : '再追踪 3 天'}</button>`;
          }
        }
      }
      html += `<div class="mission ${done ? 'done' : ''}">
        <div class="mission-name">${c.name} ${done ? '✔' : ''}</div>
        <div class="mission-text">${c.text}</div>
        <div class="mission-need">${esc(detail)}</div>
        <div class="mission-reward">报酬：${reward}</div>
        ${done ? '' : action}
      </div>`;
    }
    return html || '<div class="hint">暂无委托。</div>';
  }

function missionModal() {
    return '<div class="modal-title">告示板（老潮也代收委托）</div>' + commissionList() +
      '<div class="modal-actions"><button id="modal-close">离 开</button></div>';
  }

function infoModal() {
    const st = S();
    const story = Game.informantStory();
    const required = TOWN.informant.needFame;
    let html = `<div class="modal-title">酒馆</div>
      <div class="informant-speech">${story.speech}</div>
      ${story.label ? `<button class="mini-btn" data-story="informant">${story.label}</button>` : ''}
      ${story.hint ? `<div class="hint">${story.hint}</div>` : ''}
      ${story.sailing ? `<div class="hint">${story.sailing}</div>` : ''}`;
    if (st.fame < required) {
      html += `<div class="hint">声望 ${st.fame}/${required} · 在告示板接委托，攒够声望就能买海图和图纸。</div>`;
    } else {
      html += '<div class="modal-title story-shelf">海图与图纸</div>' + walletBar();
      for (const e of TOWN.informant.sell) {
        if (e.kind === 'bp' && (Game.knowsBlueprint(e.id) || Game.invCount(e.id) > 0)) continue;
        const price = Game.priceOf(e.base, false, e.id);
        const currency = e.currency || 'beibi';
        html += `<div class="trade-grid">${tradeName(e.id)}<div class="trade-col">${price} ${currency === 'coin' ? '金币' : '贝壳'}</div>
          <div class="trade-col"><button class="mini-btn" data-tbuy="informant:${e.id}" ${Game.tradeFunds(currency) >= price ? '' : 'disabled'}>买</button></div></div>`;
      }
    }
    return html + '<div class="modal-actions"><button id="modal-close">离 开</button></div>';
  }
    return Object.freeze({presentation,bindMerchant,shopBuyList,shopSellList,walletBar,laochaoModal,laochaoTab,townModal,townShop,blackModal,missionModal,infoModal});
  }
  return Object.freeze({create});
})();
