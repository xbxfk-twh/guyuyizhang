/* dialogs：只读游戏查询并发送操作，拥有本功能的视图实现。 */
const DialogView = (() => {
  function create(deps) {
    const itemIcon=(...args)=>deps.itemIcon(...args);
    const $=(...args)=>deps.$(...args);
    const S=(...args)=>deps.S(...args);
    const esc=(...args)=>deps.esc(...args);
    const inlineHelp=(...args)=>deps.inlineHelp(...args);
    const bindPress=(...args)=>deps.bindPress(...args);
    const bindWarehouseCard=(...args)=>deps.bindWarehouseCard(...args);
    const dragTransferQuantity=(...args)=>deps.dragTransferQuantity(...args);
    const centerToast=(...args)=>deps.centerToast(...args);
    const maybeBatchTip=(...args)=>deps.maybeBatchTip(...args);
    const addLog=(...args)=>deps.addLog(...args);
    const skinOn=(...args)=>deps.skinOn(...args);
    const render=(...args)=>deps.render(...args);
    const withAnimation=(...args)=>deps.withAnimation(...args);
    const repairModal=(...args)=>deps.repairModal(...args);
    const renderRuneModal=(...args)=>deps.renderRuneModal(...args);
    const bindRune=(...args)=>deps.bindRune(...args);
    const renderHeirloom=(...args)=>deps.renderHeirloom(...args);
    const devpwModal=(...args)=>deps.devpwModal(...args);
    const rescueModal=(...args)=>deps.rescueModal(...args);
    const renderBackup=(...args)=>deps.renderBackup(...args);
    const comHelpModal=(...args)=>deps.comHelpModal(...args);
    const shopBuyList=(...args)=>deps.shopBuyList(...args);
    const shopSellList=(...args)=>deps.shopSellList(...args);
    const batchnModal=(...args)=>deps.batchnModal(...args);
    const batchModal=(...args)=>deps.batchModal(...args);
    const renderCampHelp=(...args)=>deps.renderCampHelp(...args);
    const livestockModal=(...args)=>deps.livestockModal(...args);
    const campModal=(...args)=>deps.campModal(...args);
    const renderCraft=(...args)=>deps.renderCraft(...args);
    const renderInventory=(...args)=>deps.renderInventory(...args);
    const warehouseModal=(...args)=>deps.warehouseModal(...args);
    const buffInfoModal=(...args)=>deps.buffInfoModal(...args);
    const equipmentPickModal=(...args)=>deps.equipmentPickModal(...args);
    const renderEquip=(...args)=>deps.renderEquip(...args);
    const bindCellarControls=(...args)=>deps.bindCellarControls(...args);
    const itemDetail=(...args)=>deps.itemDetail(...args);
    const restoreCombatView=(...args)=>deps.restoreCombatView(...args);
    const renderCombat=(...args)=>deps.renderCombat(...args);
    const backupSummary=(...args)=>deps.backupSummary(...args);
    const downloadBackup=(...args)=>deps.downloadBackup(...args);
    const dailyReportModal=(...args)=>deps.dailyReportModal(...args);
    const winterModal=(...args)=>deps.winterModal(...args);
    const guideModal=(...args)=>deps.guideModal(...args);
    const askConfirm=(...args)=>deps.askConfirm(...args);
    const farmModal=(...args)=>deps.farmModal(...args);
    const bindFarm=(...args)=>deps.bindFarm(...args);
    const itemInfoModal=(...args)=>deps.itemInfoModal(...args);
    const shareModal=(...args)=>deps.shareModal(...args);
    const showTitle=(...args)=>deps.showTitle(...args);
    const showJourneySelect=(...args)=>deps.showJourneySelect(...args);
    const begin=(...args)=>deps.begin(...args);
const transferIdentity=ServerSaveStore.create({storage:localStorage,getHost:()=>window.tap});
let comTab = 'p1';
const modalHistory=[];
let stockObserver;
// 分页只移动原来的滚动容器。两侧各自记位置，保留滑动、长按和键盘操作。
function bindStockPages(m) {
    const refresh=[];
    m.querySelectorAll('[data-stock-pages]').forEach(group=>{
      const pane=m.querySelector('#stock-'+group.dataset.stockPages+' .work-scroll');
      if(!pane)return;
      const [up,down]=group.querySelectorAll('button');
      const sync=()=>{
        const end=pane.scrollHeight-pane.clientHeight;
        group.hidden=end<=1;
        up.disabled=pane.scrollTop<1;
        down.disabled=pane.scrollTop>=end-1;
      };
      const turn=dir=>{
        const height=pane.clientHeight, limit=pane.scrollHeight-height;
        const origin=pane.getBoundingClientRect().top-pane.scrollTop;
        const stops=[0];
        // 按实际行高翻页，被裁掉一部分的行会完整出现在下一页。
        for(const tile of pane.querySelectorAll('.inv-item')){
          const r=tile.getBoundingClientRect(), last=stops[stops.length-1];
          if(r.bottom-origin<=last+height+.5)continue;
          const top=Math.round(r.top-origin);
          if(top>last+1&&top<limit)stops.push(top);
        }
        stops.push(limit);
        const here=pane.scrollTop;
        const next=dir>0?stops.find(y=>y>here+1):stops.reverse().find(y=>y<here-1);
        pane.scrollTop=next??(dir>0?limit:0);
        sync();
      };
      up.onclick=()=>turn(-1);
      down.onclick=()=>turn(1);
      pane.onscroll=sync;
      refresh.push(sync);
      sync();
    });
    if(typeof ResizeObserver!=='undefined'){
      stockObserver=new ResizeObserver(()=>refresh.forEach(fn=>fn()));
      m.querySelectorAll('.inventory-pane .work-scroll,.inventory-pane .inv-grid').forEach(el=>stockObserver.observe(el));
    }
  }
let restoringParent=false;
let backStoryScreen;
const scrollSnapshot=()=>[...$('#modal').querySelectorAll('.modal-content,.col-body,.work-scroll,.recipe-list,.help-list,.merchant-goods')].map(e=>e.scrollTop);
function backModal() {
    if (backStoryScreen) { backStoryScreen(); return; }
    if(deps.modal?.cfg?.requiredChoice)return;
    if(restoreCombatView()){modalHistory.length=0;return;}
    const previous=modalHistory.pop();
    if(!previous){closeModal();return;}
    restoringParent=true;
    try{showModal(previous.kind,previous.cfg);}finally{restoringParent=false;}
    $('#modal').querySelectorAll('.modal-content,.col-body,.work-scroll,.recipe-list,.help-list,.merchant-goods').forEach((e,i)=>{e.scrollTop=previous.scroll[i] || 0;});
  }


function brokenWeaponRows() {
    if (!S().furniture.grindstone || S().scene!=='camp') return '';
    const ids=Object.keys(S().weaponNames||{}).filter(id=>Game.invCount(id)>0&&ITEMS[id]&&ITEMS[id].cat==='weapon'&&id!=='divineBow'&&Game.durOf(id)===0);
    return ids.map(id=>{ const cost=Game.repairMatOf(id); return cost?`<div class="recipe-row"><b>${esc(Game.wNameOf(id))} · 已损坏</b><span class="rcost">修复到上限 · ${ITEMS[cost[0]].name}×${cost[1]}</span><button class="mini-btn" data-repair-broken="${id}">修复</button></div>`:''; }).join('');
  }

function grindPanel() {
    const st = S();
    const en = Locale.current() === 'en';
    const t = (zh, english) => en ? english : zh;
    if (st.scene !== 'camp' || !st.furniture.grindstone) return '<p class="hint">' + t('回营地，找块磨刀石再动手吧。', 'Use the whetstone at camp.') + '</p>';
    const w = st.equipment.weapon;
    if (!ITEMS[w]) return '<p class="hint">' + t('先装备一把主手武器。', 'Equip a main-hand weapon first.') + '</p>' + brokenWeaponRows();
    const idx = st.equipIdx?.weapon || 0;
    const dur = Game.durOf(w, idx), max = Game.durMaxOf(w, idx);
    const fights = st.weaponSharpen?.fights || 0;
    const mat = Game.repairMatOf(w);
    const row = (action, title, effect, cost, reason) => {
      const [id, qty] = cost;
      const have = Game.invCount(id);
      const label = reason || (have < qty ? t('材料不足', 'Need materials') : title);
      return `<div class="care-row"><div><b>${title}</b><small>${effect}</small></div><span class="care-cost">${esc(Locale.text(ITEMS[id].name))} ×${qty}<small>${t('背包', 'Bag')} ${have}</small></span><button class="mini-btn" data-grind="${action}" ${reason || have < qty ? 'disabled' : ''}>${label}</button></div>`;
    };
    const weapon = esc(Locale.text(ITEMS[w].name));
    const engraved = st.weaponNames?.[w]?.name;
    const card = `<div class="care-weapon">${itemIcon(w)}<div><small>${t('主手武器', 'Main hand')}</small><strong>${engraved ? esc(engraved) : weapon}</strong></div>${max ? `<div class="care-dur"><span>${t('耐久', 'Durability')} <b>${dur} / ${max}</b></span><progress value="${dur}" max="${max}"></progress></div>` : ''}</div>`;
    const sharp = row('sharpen', t('磨刀', 'Sharpen'), t('+3 攻击 · 20% 流血 · ', '+3 attack · 20% bleed · ') + (fights ? t(`剩 ${fights} 场`, `${fights} fights left`) : t('持续 3 场', '3 fights')), ['flint',1], fights >= 3 ? t('已磨好', 'Sharp') : '');
    const repair = mat && max ? row('repair', t('修补', 'Repair'), t('恢复全部耐久', 'Restore durability'), mat, dur >= max ? t('耐久已满', 'Full') : '') : `<p class="hint">${t('此武器无法修补。','This weapon cannot be repaired.')}</p>`;
    const name = row('name', t('命名', 'Engrave'), t('永久伤害 +1', 'Permanent damage +1'), ['namecard',1], engraved ? t('已命名', 'Engraved') : '');
    return `<section class="care-bench">${card}${sharp}${repair}${name}</section>` + brokenWeaponRows();
  }

function gameMenu() {
  const noJourney = S() ? '' : 'disabled';
  const mailCount = Game.mailboxCount();
  return `<div class="game-menu">
    <div class="game-menu-art" aria-hidden="true">
      <img src="assets/img/ui/dialog-menu.webp" width="640" height="960" alt="" draggable="false">
    </div>
    <div class="game-menu-index">
      <h2 class="modal-title game-menu-title" id="game-menu-title">菜单</h2>
      <div class="game-menu-groups">
        <section class="game-menu-group" aria-labelledby="menu-journal-title">
          <h3 id="menu-journal-title">旅途档案</h3>
          <button data-savemenu="rename"><span>重命名</span></button>
          <button data-savemenu="guide"><span>攻略</span>${deps.guideBadge()}</button>
          ${Game.nightmareInfo().active?'<button data-savemenu="nightBook"><span>守夜手记</span></button>':''}
          <button data-savemenu="diary" ${noJourney}><span>日记</span>${NoticeBadges.dot('diary')}</button>
          <button data-savemenu="col"><span>图鉴</span>${NoticeBadges.dot('collection')}</button>
        </section>
        <section class="game-menu-group" aria-labelledby="menu-supplies-title">
          <h3 id="menu-supplies-title">补给与来信</h3>
          <button data-savemenu="mail"><span>邮箱 · 活动</span>${mailCount ? `<span class="game-menu-count">${mailCount}</span>` : ''}${NoticeBadges.dot('mailbox')}</button>
          <button data-savemenu="adshop"><span>商城</span>${NoticeBadges.dot('adshop')}</button>
        </section>
        <section class="game-menu-group" aria-labelledby="menu-game-title">
          <h3 id="menu-game-title">游戏管理</h3>
          <button data-savemenu="save" ${noJourney}><span>${S() && Game.hasSaveFailure() ? '重试保存' : '保存进度'}</span></button>
          <button data-savemenu="backup"><span>备份·读档</span></button>
          <button data-savemenu="settings"><span>设置</span></button>
          ${CoopSession.active() ? '<button data-savemenu="room"><span>双人联机</span></button>' : ''}
          <button data-savemenu="title" ${noJourney}><span>回到主菜单</span></button>
        </section>
      </div>
    </div>
  </div>`;
}

function showModal(kind, cfg) {
    if (cfg?.cinematic) kind = 'storyScreen';
    if(kind==='loot')kind='inv';
    if (kind==='roomLobby' && window.GUYU_PUBLIC_ENTRY_POINTS===false) return;
    if(kind==='codex'&&CoopSession.active()){
      centerToast('下次回到同一个房间，坐回原来的位置就能接着玩。');
      return;
    }
    if(restoreCombatView())return;
    const m = $('#modal');
    const openedNow = Date.now();   // 记下"刚打开"的时刻，配合防点击穿透（见文件末尾的捕获监听）
    const wasOpen = m.classList.contains('open');
    const samePanel = wasOpen && deps.modal && deps.modal.kind === kind;
    stockObserver?.disconnect();stockObserver=null;
    const stockScroll=samePanel && kind==='warehouse'
      ? Array.from(m.querySelectorAll('.inventory-pane .work-scroll'),e=>e.scrollTop) : null;
    if(!samePanel)deps.dismissFlights();
    if(!wasOpen)modalHistory.length=0;
    if(wasOpen && deps.modal && !samePanel && !restoringParent){
      const ancestor=modalHistory.findIndex(p=>p.kind===kind);
      const siblings=['inv','warehouse','equip','craft'];
      if(ancestor>=0)modalHistory.splice(ancestor);
      else if(!(siblings.includes(kind) && siblings.includes(deps.modal.kind)))modalHistory.push({...deps.modal,scroll:scrollSnapshot()});
    }
    if(!samePanel)deps.modalOpenedAt=openedNow;
    const previousCategory=m.dataset.category || '';
    const category=kind==='warehouse'?deps.warehouseCat:kind==='craft'?deps.craftTab:kind==='inv'?deps.invCat:kind==='equip'?deps.equipTab:'';
    m.dataset.category = category;
    clearTimeout(deps.lotteryTimer); deps.lotteryTimer=null;
    m.classList.toggle('story-screen-open', !!cfg?.cinematic);
    backStoryScreen = undefined;
    if(!samePanel)deps.panels.get(deps.modal?.kind).dispose?.();
    deps.modal = { kind, cfg };
    if(kind==='lootExpiry'){deps.lootExpiryQueued=false;cfg.onShown?.();}
    if(kind==='diary' || kind==='collection')Game.markNoticeRead(kind,deps.colTab);
    if(kind==='mailbox' && deps.mailTab==='event')Game.markNoticeRead('event');
    maybeBatchTip(kind);
    // 开管理面板 → 冻结时间；并重绘一次顶栏，让时间前的 ⏸ 标记立刻出现（否则要等下次渲染才看得到）
    if (Game.setTimeFreeze) {
      const wasFrozen = Game.timeFrozen && Game.timeFrozen();
      Game.setTimeFreeze(!!deps.panels.get(kind).freeze);
      if (wasFrozen !== Game.timeFrozen() && document.getElementById('top-time')) render();
    }
    if (cfg?.cinematic) {
      deps.dom.dispose(m);
      m.classList.add('open');
      document.body.classList.add('modal-open');
      const finish = choice => {
        if (deps.modal?.cfg !== cfg) return;
        closeModal();
        choice?.ok?.();
      };
      backStoryScreen = StoryScreen.mount(m, cfg, index => finish(cfg.choices[index]), () => finish(cfg.choices[cfg.leaveChoice]), skinOn('seasons'));
      return;
    }
    const panel = deps.panels.get(kind);
    let html = '';
    if (panel.render) html = panel.render(cfg);
    else if (kind === 'camp') html = campModal(cfg?.building);
    else if (kind === 'livestock') html = livestockModal(cfg);
    else if (kind === 'camphelp') html = renderCampHelp((cfg && cfg.mode) || 'build');
    else if (kind === 'craft') html = renderCraft();
    else if (kind === 'warehouse') html=warehouseModal();
    else if (kind === 'cellar') html=renderInventory('cellar');
    else if (kind === 'cellarDeposit') html='<div class="modal-title">存入地窖</div><p>轻点存入一份，长按选数量。</p><div class="inv-grid">'+Object.keys(S().inv).filter(id=>['food','drink'].includes(ITEMS[id]?.cat)).map(id=>'<button class="inv-item" data-cellar-store="'+id+'">'+itemIcon(id)+'<span>'+esc(ITEMS[id].name)+'</span><b>×'+Game.invCount(id)+'</b></button>').join('')+'</div>';
    else if (kind === 'transferHelp')html='<div class="modal-title">仓库存取</div><p>点一下搬1份。长按物品，左右拖动选数量，松开再确认。</p><p>每栏上面的箭头都能翻页，也能直接上下滑。</p><div class="modal-actions"><button data-warehouse-open>返回仓库</button></div>';
    else if (kind === 'bookFocus') html='<div class="modal-title">书架 · 集中</div><p>想多练哪一项？选好后，每次拿到这项经验都有一半机会翻倍。随时能换。</p><div class="focus-options">'+[['craft','制造集中'],['gather','采集集中'],['combat','战斗集中']].map(([id,name])=>'<button data-book-focus="'+id+'" class="'+(S().bookFocus===id?'active':'')+'">'+name+(S().bookFocus===id?' · 已选择':'')+'</button>').join('')+'</div>';
    else if (kind === 'inv') html = renderInventory();
    else if (kind === 'guide') html = guideModal();
    else if (kind === 'share') html = shareModal();
    else if (kind === 'naming') html = `<div class="modal-title">为武器命名 <span style="font-size:11px">${Game.S().weaponNames && Game.S().weaponNames[Game.S().equipment.weapon] ? '已命名' : '消耗 1 命名牌 · 伤害永久+1 · 最多8字'}</span></div><div class="overlay-text">你的主手武器：${Game.S().equipment.weapon ? `「${Game.wNameOf(Game.S().equipment.weapon)}」` : '未装备'}</div><div class="batch-row"><span>名字</span><input id="name-input" style="flex:1" maxlength="8" placeholder="输入武器名"></div><div class="modal-actions"><button id="name-do">确 定</button><button id="modal-close">取 消</button></div>`;
    else if (kind === 'grind') html = '<div class="modal-title">磨刀石</div>' + grindPanel();
    else if (kind === 'farm') html = farmModal(cfg);
    else if (kind === 'itemInfo') html = itemInfoModal(cfg && cfg.id);
    else if (kind === 'nightmareInfusion') {
      const ids=['nightmareSoul','nightmareSoul2','nightmareSoul3'],selected=ids.includes(cfg?.soul)?cfg.soul:ids[0],used=(S().nightmareInfusions?.[selected] || []).length,ready=used<2&&Game.invCount(selected)>=30;
      const emblems={hard:'<path d="M50 8 83 27 77 69 50 92 23 69 17 27Z M50 18 50 80 M28 32 72 32 M28 32 50 55 72 32"/>',blade:'<path d="M70 8 65 42 38 70 30 62 58 35Z M22 54 46 78 M33 67 18 82 M14 78 23 87"/>',agile:'<path d="M15 62Q55 4 84 31Q47 24 23 78 M27 57Q65 38 85 52Q51 49 30 75 M36 68Q67 63 76 75Q49 67 38 84"/>'};
      const en=Locale.current()==='en',held=Game.invCount(selected);
      const status=used>=2 ? (en?'No upgrades left in this tier.':'这一阶已经强化过两次了。') :
        !ready ? (en?`Collect ${30-held} more in this tier.`:`还差 ${30-held} 份${ITEMS[selected].name}。`) :
        (en?'Upgrade twice per tier. You can pick the same skill twice.':'每阶能选两次，两次可以选同一种。');
      html=`<div class="infusion-sanctum">
        <small class="infusion-warning">${en?"Choices are permanent.":"选好就不能改了。"}</small>
        <h2>${en?"Choose an upgrade":"想强化哪一项？"}</h2>
        <div class="infusion-tiers">${ids.map((id,i)=>`<button data-infusion-tier="${id}" class="${id===selected?'active':''}" aria-pressed="${id===selected}">${en?"Tier "+(i+1):["一阶","二阶","三阶"][i]} ×${Game.invCount(id)} · ${Math.min(2,(S().nightmareInfusions?.[id] || []).length)}/2</button>`).join('')}</div>
        <p class="infusion-cost">${en?`Cost: ${ITEMS[selected].name} ×30`:`每次消耗 30 份${ITEMS[selected].name}`}</p>
        <div class="infusion-choices">${Object.entries(Game.infusionEffects).map(([id,info])=>{
          const gain=`${Locale.text(info.stat).replace(/^[a-z]/,c=>c.toUpperCase())} +${info.amount}${id==='agile'?'%':''}`;
          return `<button class="infusion-choice infusion-${id}" data-infuse="${id}" data-soul="${selected}" ${ready?"":"disabled"}><svg viewBox="0 0 100 100" aria-hidden="true">${emblems[id]}</svg><b>${info.label}</b><span>${gain}</span></button>`;
        }).join("")}</div>
        <p role="status">${status}</p></div>`;
    }
    else if(kind==='separator') html=`<div class="modal-title">解魂器 ${inlineHelp('一阶只出普通材料。二阶有 1% 的机会出稀有材料，三阶有 2%。只有三阶能出秘银，概率是 0.05%。每份另有 20% 的机会得 1 魂点、3% 的机会得 1 星之点。')}</div><div class="soul-separator"><img src="assets/img/build/soulSeparator.webp" alt="解魂器"><div>${['nightmareSoul','nightmareSoul2','nightmareSoul3'].map(id=>`<section><b>${ITEMS[id].name} · ${Game.invCount(id)}份</b><div class="modal-actions">${[1,10,100].map(n=>`<button data-separate="${n}" data-soul-id="${id}" ${Game.invCount(id)<n?'disabled':''}>分解${n}份</button>`).join('')}</div></section>`).join('')}<div id="separate-result" role="status"></div></div></div>`;
    else if (kind === 'autoHelp')html='<div class="modal-title">自动存入</div><p>选好材料和消耗品。以后回营地，它们就会自动放进仓库。武器、装备和图纸得自己放。</p><p>仓库满了，余下的留在背包里。岛上和海底各用各的仓库。</p><p>想现在就收好，选「保存并立即存入」。只点「保存」，下次回营地才会存。</p><div class="modal-actions"><button data-warehouse-open>返回仓库</button></div>';
    else if (kind === 'warehouseAuto') {const selected=Game.warehouseAutoItems(),ids=[...new Set([...Object.keys(S().inv),...Object.keys(Game.warehouseState().inv),...selected])].filter(Game.warehouseAutoEligible);html='<div class="modal-title">自动存入</div><p class="hint">回营地就存入选中的物品。放不下的留在背包里。</p><div class="warehouse-auto-grid">'+ids.map(id=>`<label><input type="checkbox" data-auto-item="${id}" ${selected.includes(id)?'checked':''}>${itemIcon(id)}${esc(ITEMS[id].name)}</label>`).join('')+'</div><div class="modal-actions"><button data-save-warehouse-auto>保存</button><button data-save-warehouse-auto data-store-now>保存并立即存入</button><button data-warehouse-open>返回仓库</button></div>';}

    else if (kind === 'rune') html = renderRuneModal();
    else if (kind === 'repair') html = repairModal();
    else if (kind === 'savemenu') html = gameMenu();
    else if (kind === 'nightBook') html=NightBook.show(cfg,itemIcon,skinOn('seasons'));
    else if (kind === 'letter') html=IslandLetter.view();
    else if (kind === 'heirloom') html = renderHeirloom();
    else if (kind === 'equip') html = renderEquip();
    else if (kind === 'equipPick') html = equipmentPickModal(cfg);
    else if (kind === 'backup') html = renderBackup();
    else if (kind === 'rescue') html = rescueModal();
    else if (kind === 'batch') html = batchModal(cfg);
    else if (kind === 'batchn') html = batchnModal(cfg);
    else if (kind === 'comhelp') html = comHelpModal();
    else if (kind === 'crafthelp') html = `<div class="modal-title">制造说明</div><div class="overlay-text">手工配方在路上也能做。要用工具台或炉子，就回营地，或到聚落里借用。<br><br>点一下「制作」做一份。想批量做，就长按「制作」选数量。每份都要花时间，也都能拿到经验。<br><br>晾肉架一次只能挂一批。挂好后要等 20 小时，收下肉干才能接着晾。</div><div class="modal-actions"><button id="modal-close">关 闭</button></div>`;
    else if (kind === 'buybp') html = `<div class="modal-title">购买备份点</div><div class="overlay-text">是否用 20 魂点购买一个备份点？</div><div class="modal-actions"><button data-buybp-yes="1">是</button><button data-buybp-no="1">否</button></div>`;
    else if (kind === 'buyslot') html = `<div class="modal-title">解锁第四存档位</div><div class="overlay-text">花 100 魂点永久解锁第四个备份槽？以后备份时仍要用备份点。</div><div class="modal-actions"><button data-buyslot-yes="1">确认解锁</button><button data-buyslot-no="1">取消</button></div>`;
    else if (kind === 'codex') {
      const nativeFiles=typeof window.GuyuFileBackup?.save==='function'&&typeof window.GuyuFileBackup?.open==='function';
      const mobile=!nativeFiles&&(/Android|iPhone|iPad|Mobile/i.test(navigator.userAgent)||matchMedia('(pointer:coarse)').matches);
      if (window.GUYU_PUBLIC_ENTRY_POINTS===false) {
        html = cfg?.mode === 'export'
          ? `<div class="modal-title">备份存档</div><div class="overlay-text">保存文件，或长按下方文字框复制完整备份。</div>
             <textarea id="codex-text" class="backup-code-text" aria-label="存档备份" data-no-translate spellcheck="false" readonly>${esc(Game.exportCode())}</textarea>
             <div class="modal-actions"><button id="codex-copy-local">复制备份</button><button id="codex-download">保存备份文件</button><button id="modal-close">关闭</button></div>`
          : `<div class="modal-title">导入存档</div><div class="overlay-text">选择备份文件或粘贴完整备份文字。</div>
             <textarea id="codex-text" class="backup-code-text" aria-label="备份文字" data-no-translate spellcheck="false"></textarea>
             <div class="batch-hint" id="codex-preview" aria-live="polite"></div><input id="codex-file" type="file" accept=".txt,text/plain" hidden>
             <div class="modal-actions"><button id="codex-file-pick">选择备份文件</button><button id="codex-do">预览并导入</button><button id="modal-close">取消</button></div>`;
      } else html = cfg && cfg.mode === 'export'
        ? `<div class="modal-title">临时取件码</div><div class="overlay-text">8位字母和数字，10分钟有效；每账号每小时最多生成3次。</div>
           <input id="codex-text" readonly aria-label="临时取件码" placeholder="点击生成取件码" style="width:100%;padding:10px;box-sizing:border-box;background:var(--paper);color:var(--ink);border:2px solid var(--ink);font-size:18px;text-align:center">
           <div class="batch-hint" id="transfer-status" role="status">进度会在点击生成或下载时备份。</div><div class="modal-actions"><button id="codex-generate">生成取件码</button><button id="codex-copy" disabled>复制取件码</button>${mobile?'':'<button id="codex-download">保存备份文件</button>'}<button id="modal-close">关 闭</button></div>`
        : `<div class="modal-title">导入存档</div><div class="overlay-text">输入8位取件码，预览后确认导入。</div>
           <input id="codex-text" aria-label="取件码" maxlength="8" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="8位字母和数字" style="width:100%;font-size:20px;letter-spacing:3px;padding:10px;box-sizing:border-box;background:var(--paper);color:var(--ink);border:2px solid var(--ink)">
           <div class="batch-hint" id="codex-preview" aria-live="polite">请先输入取件码</div>${mobile?'':'<input id="codex-file" type="file" accept=".txt,text/plain" hidden>'}<div class="modal-actions">${mobile?'':'<button id="codex-file-pick">选择备份文件</button><button id="codex-current-backup">备份当前进度</button>'}<button id="codex-do">预览并导入</button><button id="modal-close">取 消</button></div>`;
    }
    else if (kind === 'devpw') html = devpwModal();
    else if (kind === 'daily') html = dailyReportModal();
    else if (kind === 'winter') html = winterModal();
    else if (kind === 'buffInfo') html = buffInfoModal(cfg);
    else if (kind === 'overlay' || kind === 'lootExpiry') {
      const product=cfg.product;
      const summary=product?`<div class="cabinet-detail">${itemIcon(product.id)}<b>${esc(product.name)}</b><span>${esc(product.price)}</span></div>`:'';
      html = `<div class="modal-title">${esc(cfg.title || '')}</div>${summary}<div class="overlay-text">${esc(cfg.text || '').replace(/\n/g, '<br>')}</div><div class="modal-actions">${(cfg.choices || []).map((c, i) => `<button data-choice="${i}"${c.danger?' class="discard-danger"':''}><span class="choice-label">${esc(c.label)}</span>${c.hint ? `<span class="choice-hint">${esc(c.hint)}</span>` : ''}</button>`).join('')}</div>`;
    }
    else if (kind === 'medpick') {
      const leftNow = Math.max(0, 2 - ((Game.S().combat && Game.S().combat.usedItems) || 0));
      html = `<div class="modal-title">使用道具 <span style="font-size:11px">本场还能用 ${leftNow} 次</span></div><div class="modal-actions">${cfg.meds.map(md => `<button data-med-id="${md}">${ITEMS[md].glyph} ${ITEMS[md].name}（有${Game.invCount(md)}）</button>`).join('')}<button id="modal-back">返 回</button></div>`;
    }
    const merchant = deps.trading.presentation(kind, html);
    html = merchant.html;
    const workPanel = !!panel.work;
    m.classList.toggle('work-open', workPanel);
    // winter-modal 这个类只用来给「冬季来临」在横屏手机上压紧排版（见 css/ui-polish.css）：
    // 4 条提醒 + 两个按钮要塞进 375px 高，默认的 .help-item 内边距会让第 4 条藏进内滚动里。
    const panelMarkup = `<div class="modal-content${workPanel ? ' work-modal' : ''}${kind==='overlay' && (cfg?.compact || (cfg?.text?.length<160 && cfg?.choices?.length<=2))?' compact-prompt':''}${['inv','warehouse','cellar'].includes(kind)?' inventory-modal':''}${['warehouse','roomBox'].includes(kind)?' warehouse-dual-modal':''}${['inv','equip','craft'].includes(kind)?' player-panel-modal':''}${merchant.portrait ? ' merchant-modal' : ''}${panel.className ? ' '+panel.className : ''}${kind === 'equipPick' ? ' equipment-pick-modal' : ''}${kind === 'nightmareInfusion' ? ' infusion-modal' : ''}${kind === 'winter' ? ' winter-modal' : ''}${kind === 'guide' ? ' guide-modal' : ''}" data-panel="${kind}"${kind==='roomRules'?' aria-labelledby="room-rules-title"':kind==='savemenu'?' aria-labelledby="game-menu-title"':''} role="dialog" aria-modal="true">${html}</div>`;
    // 关闭按钮属于面板外壳，必须在比较之前加入，避免每次重建。
    const withClose=(!cfg || !cfg.requiredChoice)?panelMarkup.replace('aria-modal="true">','aria-modal="true"><button class="modal-x" aria-label="关闭">×</button>'):panelMarkup;
    if (samePanel) deps.dom.html(m,withClose,merchant.prepare);
    else {deps.dom.dispose(m);m.innerHTML=withClose;merchant.prepare?.(m);}
    const mcx = m.querySelector('.modal-content');
    // A transfer updates this open window; it must not replay the opening animation.

    if (!cfg || !cfg.requiredChoice) {
      mcx.querySelector('.modal-x').onclick = backModal;
      mcx.querySelector('.modal-x').setAttribute('aria-label',modalHistory.length?'返回上一级':'关闭');
    }
    m.classList.add('open'); document.body.classList.add('modal-open');
    if(kind!=='warehouse' && samePanel && previousCategory!==category)m.querySelectorAll('.work-scroll').forEach(node=>{node.scrollTop=0;});
    if (kind === 'rune') bindRune();
    if (kind === 'winter') {
      // 「去河畔采雪」：顺手把玩家送到河畔（能不能去由 travel 自己判，失败会 toast 说明原因）
      const wg = m.querySelector('#winter-go');
      if (wg) wg.onclick = () => { closeModal(); Game.travel('river'); };
    }
    if(kind==='guide') deps.markGuideRead();
    bindModal(kind, cfg);
    // 先让电脑端加好操作栏，再恢复位置，避免最后一页被临时较高的视口截短。
    if(kind==='warehouse'){
      if(stockScroll){
        m.querySelector('#stock-bag .work-scroll').scrollTop=m.dataset.bagCategory===deps.invCat?stockScroll[0]:0;
        m.querySelector('#stock-warehouse .work-scroll').scrollTop=previousCategory===category?stockScroll[1]:0;
      }
      m.dataset.bagCategory=deps.invCat;
      bindStockPages(m);
    }
    NoticeBadges.refresh();
  }

function bindModal(kind, cfg) {
    const m = $('#modal');deps.panels.get(kind).bind?.(m,cfg);
    if(kind==='nightBook')NightBook.bind(m,{showModal,closeModal,centerToast});
    if(kind==='letter')IslandLetter.bind(m);
    const letter=m.querySelector('[data-open-letter]');
    if(letter)letter.onclick=()=>showModal('letter');
    m.querySelectorAll('#modal-close').forEach(b => b.onclick = backModal);
    m.querySelectorAll('#modal-back').forEach(b => b.onclick = () => { if (kind === 'medpick') renderCombat('start', Game.S().combat); else backModal(); });
    m.querySelectorAll('[data-panel-jump]').forEach(b=>b.onclick=()=>$('#nav [data-nav="'+b.dataset.panelJump+'"]')?.click());
    m.querySelectorAll('[data-player-panel]').forEach(b=>b.onclick=()=>{if(b.dataset.playerPanel==='equip')deps.equipTab='p1';showModal(b.dataset.playerPanel);});
    m.querySelectorAll('[data-building-detail]').forEach(b=>b.onclick=()=>showModal('camp',{building:b.dataset.buildingDetail}));
    m.querySelectorAll('[data-camp-back]').forEach(b=>b.onclick=()=>showModal('camp'));
    m.querySelectorAll('[data-chain]').forEach(b => b.onclick = () => { if (b.dataset.reason) { addLog(b.dataset.reason, 'warn'); return; } withAnimation('build', '建造', () => { const previous = deps.modal; Game.buildChain(b.dataset.chain); if (deps.modal === previous && !S().death) showModal('camp'); }); });
    m.querySelectorAll('[data-fid]').forEach(b => b.onclick = () => {
      if (b.dataset.reason) { addLog(b.dataset.reason, 'warn'); return; }
      const fid = b.dataset.fid;
      const f = FURNITURE.find(x => x.id === fid) || {};
      const si = Game.furnSlotInfo(fid);
      const fromFarm = (deps.modal && deps.modal.kind) === 'farm';
      const doBuild = () => withAnimation('build', '打造家具', () => { const previous = deps.modal; Game.buildFurniture(fid); if (deps.modal === previous && !S().death) showModal(fromFarm ? 'farm' : 'camp',fromFarm?{section:'ranch'}:undefined); });
      // 作者 2026-09-23："最大的坑是家具限制，新手一般注意不到，如果制作家具前加一个弹窗提示……就会好很多"
      // 只有**会占位**的家具才问；不占位的（旗帜/书架/水壶/升级替换…）直接造，别拿废话拦人。
      if (!si.takes) { doBuild(); return; }
      showModal('overlay', {
        title: '确认打造',
        compact: true,
        text: `打造「${f.name}」占1格家具位：${si.used}/${si.cap} → ${si.used+1}/${si.cap}。`,
        choices: [
          { label: '继续打造', hint: `占用 1 格（还剩 ${Math.max(0,si.left-1)} 格）`, ok: () => doBuild() },
          { label: '取消', hint: '回到营地', ok: () => showModal('camp') },
        ],
      });
    });
    m.querySelectorAll('[data-live]').forEach(b => b.onclick = () => { showModal('livestock', { kind: b.dataset.live }); });
    m.querySelectorAll('[data-livefeed]').forEach(b => b.onclick = () => { Game.toggleAutoFeed(); showModal('livestock', deps.modal && deps.modal.cfg); });
    m.querySelectorAll('[data-liveadd]').forEach(b => b.onclick = () => { const r = Game.addChick(); if (!r.ok) addLog(r.reason, 'warn'); showModal('livestock', deps.modal && deps.modal.cfg); });
    m.querySelectorAll('[data-hsext]').forEach(b => b.onclick = () => { if (b.dataset.reason) { addLog(b.dataset.reason, 'warn'); return; } const r = Game.buildHouseExt(); if (!r.ok) addLog(r.reason, 'warn'); showModal('camp'); });
    m.querySelectorAll('[data-coopext]').forEach(b => b.onclick = () => { if (b.dataset.reason) { addLog(b.dataset.reason, 'warn'); return; } const r = Game.buildCoopExt(); if (!r.ok) addLog(r.reason, 'warn'); showModal('coop'); });
    m.querySelectorAll('[data-stext]').forEach(b => b.onclick = () => { if (b.dataset.reason) { addLog(b.dataset.reason, 'warn'); return; } const r = Game.buildStoreExt(); if (!r.ok) addLog(r.reason, 'warn'); showModal('camp'); });
    m.querySelectorAll('[data-afid]').forEach(b => b.onclick = () => { if (b.dataset.reason) { addLog(b.dataset.reason, 'warn'); return; } const r = Game.buildAtlantisFurniture(b.dataset.afid); if (!r.ok) addLog(r.reason, 'warn'); showModal('camp'); });
    m.querySelectorAll('[data-rfix]').forEach(b => b.onclick = () => { const k = b.dataset.rfix; if (k.startsWith('dive:')) { const r = Game.repairDive(k.slice(5)); if (!r.ok) addLog(r.reason, 'warn'); } else if (k === 'pistol') { Game.repairPistol(); } else { Game.fixBrokenPistol(); } showModal('repair'); });
    m.querySelectorAll('[data-story]').forEach(b => b.onclick = () => Game.storyInteract(b.dataset.story));
    m.querySelectorAll('[data-sort-inv]').forEach(b => b.onclick = () => {
      try { localStorage.setItem('guyuyizhang_inventory_sort', b.getAttribute('aria-pressed') === 'true' ? '0' : '1'); }
      catch (_) { centerToast('暂时无法保存排序设置。'); }
      showModal(kind);
    });
    m.querySelectorAll('[data-store-matching]').forEach(b=>b.onclick=()=>{
      const result=Game.storeMatchingMaterials();
      if (result.ok) showModal('warehouse');
      centerToast(result.reason||'暂时无法归仓。');
    });
    m.querySelectorAll('[data-warehouse-all]').forEach(b => b.onclick = () => {
      const result = Game.storeAllWarehouse();
      centerToast(result.reason);
      showModal('warehouse');
    });


    m.querySelectorAll('[data-help]').forEach(b => b.onclick = () => { showModal('camphelp', { mode: b.dataset.help }); });
    m.querySelectorAll('[data-invcat]').forEach(b=>b.onclick=()=>{if(b.dataset.invsource==='warehouse')deps.warehouseCat=b.dataset.invcat;else deps.invCat=b.dataset.invcat;showModal(deps.modal?.kind==='warehouse'?'warehouse':'inv');});
    m.querySelectorAll('[data-auto-help]').forEach(b=>b.onclick=()=>showModal('autoHelp'));

    m.querySelectorAll('[data-invback]').forEach(b => b.onclick = () => showModal('inv'));
    m.querySelectorAll('[data-equip]').forEach(b => b.onclick = () => { const id = b.dataset.equip; const cat = ITEMS[id].cat; const idx = b.dataset.idx !== undefined ? +b.dataset.idx : undefined; if(b.dataset.targetSlot){const r=Game.equipToSlot(id,b.dataset.targetSlot,idx);if(!r.ok)centerToast(r.reason);showModal('equip');return;} if (cat === 'weapon') { const eq = S().equipment; const ei = S().equipIdx||{}; const SL = ['weapon','weapon2','armor','cloth','accessory']; const slotWith = idx !== undefined ? SL.find(s => eq[s]===id && ei[s]===idx) : SL.find(s => eq[s]===id); if (slotWith) Game.unequip(id, idx); else Game.equip(id, idx); } else { const eq = S().equipment; const on = (eq.weapon===id||eq.weapon2===id||eq.armor===id||eq.cloth===id||eq.accessory===id); if (on) Game.unequip(id); else Game.equip(id, idx); } rerenderEquip(); });
    m.querySelectorAll('[data-unlockslot]').forEach(b => b.onclick = () => { const r = Game.unlockRelicSlot(); if (!r.ok) addLog(r.reason, 'warn'); showModal('equip'); });
    m.querySelectorAll('[data-unequip]').forEach(b => b.onclick = () => { Game.unequipRelic(b.dataset.unequip); showModal('equip'); });
    m.querySelectorAll('[data-equiprelic]').forEach(b => {const equip=()=>{const r=Game.equipRelic(b.dataset.equiprelic);if(!r.ok)addLog(r.reason,'warn');rerenderEquip();};if(b.hasAttribute('data-satchel-settings')){b.onclick=null;bindPress(b,equip,()=>showModal('satchelSettings'));}else b.onclick=equip;});
    m.querySelectorAll('[data-toolslot]').forEach(b => b.onclick = () => { const tk = (Game.S().toolkit || []); const id = tk[+b.dataset.toolslot]; if (id) { Game.unequipTool(id); showModal('equip'); } });
    m.querySelectorAll('[data-equiptool]').forEach(b => b.onclick = () => { const r = Game.equipTool(b.dataset.equiptool); if (!r.ok) addLog(r.reason, 'warn'); rerenderEquip(); });
    m.querySelectorAll('[data-unequiptool]').forEach(b => b.onclick = () => { const r = Game.unequipTool(b.dataset.unequiptool); if (!r.ok) centerToast(r.reason); showModal('equip'); });
    m.querySelectorAll('[data-emptyslot]').forEach(b => b.onclick = () => addLog('从下面挑一件神物，点一下就能装备。', 'warn'));
    const confirmSlot=(index,action,proceed)=>{
      const slot=Game.slotList()[index];
      if(!slot)return;
      showModal('overlay',{title:action,text:`槽 ${index+1} · 第 ${slot.day} 天`,choices:[
        {label:action,ok:proceed},{label:'取消',ok:()=>showModal('backup')}
      ]});
    };
    m.querySelectorAll('[data-bk]').forEach(b => b.onclick = () => {
      const index=+b.dataset.bk;
      const backup=()=>{
        const r=Game.backupSlot(index);
        if (r.ok) {
          addLog(`已备份到备份槽 ${index+1}（第 ${r.day} 天）。`,'good');
          centerToast(`已备份到槽 ${index+1}`);
        } else centerToast(r.reason);
        showModal('backup');
      };
      if(Game.slotList()[index])confirmSlot(index,'确认覆盖备份',backup);
      else backup();
    });
    m.querySelectorAll('[data-delslot]').forEach(b => b.onclick = () => {
      const index=+b.dataset.delslot;
      confirmSlot(index,'确认删除备份',()=>{
        const r=Game.delSlot(index);
        centerToast(r.ok ? `已删除槽 ${index+1}` : r.reason);
        showModal('backup');
      });
    });
    const reconnect=m.querySelector('[data-reconnect]');
    if(reconnect)reconnect.onclick=()=>location.reload();
    // 救援：扫描本机所有存档痕迹 → 挑一份恢复
    m.querySelectorAll('[data-rescue="scan"]').forEach(b => b.onclick = () => showModal('rescue'));
    const original = m.querySelector('[data-rescue-original]');
    if (original) original.onclick = () => downloadBackup(Game.originalSave(), {original:true});
    m.querySelectorAll('[data-rescue-go]').forEach(b => b.onclick = () => {
      const src = b.dataset.rescueGo;
      askConfirm('用这份备份覆盖当前进度吗？', () => {
        const r = Game.restoreLocalSave(src);
        if (!r.ok) { addLog('【救援】' + r.reason, 'warn'); centerToast(r.reason); return; }
        addLog(`【救援】已恢复到第 ${r.day} 天（来源：${src}）。`, 'good');
        centerToast(`已恢复到第 ${r.day} 天`);
        closeModal();
        if (document.querySelector('#title-screen')) showTitle(); else begin();
      }, '恢复这一份');
    });
    m.querySelectorAll('[data-ld]').forEach(b => b.onclick = () => {
      // 「从此继续」= 用备份槽这份覆盖当前这一局，先说清再动
      const cur = S();
      const doLoad = () => {
        const r = Game.loadSlot(+b.dataset.ld);
        if (r.ok) { closeModal(); begin(); } else addLog(r.reason, 'warn');
      };
      if (cur || Game.hasSave()) {
        askConfirm(cur ? `「从此继续」会用这份备份覆盖你当前这一局（第 ${cur.day} 天）。确定吗？` : '用这份备份覆盖当前进度吗？', doLoad, '从这份继续');
        return;
      }
      doLoad();
    });
    m.querySelectorAll('[data-buybp]').forEach(b => b.onclick = () => { const r = Game.buyBackupPoint(); if (r.ok) { addLog('购买了 1 个备份点。', 'good'); } else addLog(r.reason, 'warn'); showModal('backup'); });
    m.querySelectorAll('[data-codex]').forEach(b => b.onclick = () => showModal('codex', { mode: b.dataset.codex }));
    const transfer=TemporarySaveTransfer.create({owner:()=>Game.transferOwner(),authorize:force=>transferIdentity.authorize(force),send:(url,data)=>RedeemTransport.send(window,url,data,{timeoutMs:12000}),inspect:code=>Game.inspectCode(code)});
    const ccopy = m.querySelector('#codex-copy'); if (ccopy) ccopy.onclick = () => { const t = m.querySelector('#codex-text'); try { t.select(); if(!document.execCommand('copy'))throw Error('copy');centerToast('已复制取件码，请在10分钟内使用。'); } catch (e) { centerToast('复制失败，请长按文本框手动复制'); } };
    const localCopy=m.querySelector('#codex-copy-local');
    if (localCopy) localCopy.onclick=()=>{
      const field=m.querySelector('#codex-text');
      if (!field.value) return centerToast('导出失败，请重试。');
      field.select();
      let copied=false;
      try { copied=document.execCommand('copy'); } catch (_) {}
      centerToast(copied?'备份已复制。':'请长按文字框手动复制。');
    };
    const cd=m.querySelector('#codex-download');
    if(cd)cd.onclick=()=>downloadBackup(localCopy?m.querySelector('#codex-text').value:Game.exportCode());
    const cb=m.querySelector('#codex-current-backup');if(cb)cb.onclick=()=>downloadBackup(Game.exportCode());
    const codeText=m.querySelector('#codex-text'),preview=m.querySelector('#codex-preview');
    const generate=m.querySelector('#codex-generate');
    if(generate)generate.onclick=async()=>{
      const status=m.querySelector('#transfer-status');generate.disabled=true;status.textContent='正在生成……';
      try{const result=await transfer.upload(Game.exportCode());if(!codeText.isConnected)return;codeText.value=result.code;codeText.dataset.expires=String(result.expiresAt);ccopy.disabled=false;status.textContent='10分钟内有效，请只发给自己。';}
      catch(e){if(codeText.isConnected)status.textContent=e.message;}
      finally{if(generate.isConnected)generate.disabled=false;}
    };
    const updatePreview=()=>{
      if(!preview)return;
      const body=codeText.dataset.fileBody || codeText.value.trim();
      if(codeText.dataset.fileBody || window.GUYU_PUBLIC_ENTRY_POINTS===false) {
        preview.textContent=body?backupSummary(Game.inspectCode(body)):'';
      } else {
        preview.textContent=TemporarySaveTransfer.isCode(body)?'点击「预览并导入」取档，确认后才会覆盖进度。':'请输入8位字母和数字取件码。';
      }
      window.Locale?.apply();
    };
    if(preview)codeText.onchange=updatePreview;
    if(preview)codeText.oninput=()=>{delete codeText.dataset.fileBody;updatePreview();};
    const file=m.querySelector('#codex-file');
    if(file){m.querySelector('#codex-file-pick').onclick=()=>{if(window.GuyuFileBackup?.open)window.GuyuFileBackup.open();else file.click();};file.onchange=async()=>{
      const picked=file.files?.[0];if(!picked)return;
      if(picked.size>20*1024*1024){centerToast('备份文件过大，请确认选择的是存档文本文件。');return;}
      try{const text=await picked.text();if(!codeText.isConnected)return;codeText.dataset.fileBody=text;codeText.value='';updatePreview();}catch(e){centerToast('无法读取文件，请重新选择或粘贴存档码。');}
    };}
    const cdo=m.querySelector('#codex-do');if(cdo)cdo.onclick=async()=>{
      if(cdo.disabled)return;cdo.disabled=true;
      const inputCode=codeText.value, fileBody=codeText.dataset.fileBody;
      let code=fileBody||inputCode;
      try{if(!fileBody && window.GUYU_PUBLIC_ENTRY_POINTS!==false){preview.textContent='正在取档……';code=await transfer.download(inputCode);}if(!codeText.isConnected)return;}
      catch(e){if(codeText.isConnected){preview.textContent=e.message;centerToast(e.message);}return;}
      finally{if(cdo.isConnected)cdo.disabled=false;}
      const info=Game.inspectCode(code);if(!info.ok){preview.textContent=info.reason;centerToast(info.reason);return;}
      showModal('overlay',{title:'确认导入备份',text:backupSummary(info)+'\n导入会覆盖对应进度。',choices:[
        {label:'确认导入',ok:()=>{const r=Game.importCode(code);if(!r.ok){showModal('codex',{mode:'import'});centerToast(r.reason);return;}centerToast(`导入成功：魂点 ${r.soul}、传世 ${r.runs} 世、备份槽 ${r.slots} 个`);if(r.currentGame)begin();else showModal('backup');}},
        {label:'返回',ok:()=>{showModal('codex',{mode:'import'});const t=document.querySelector('#codex-text');t.value=inputCode;if(fileBody)t.dataset.fileBody=fileBody;t.dispatchEvent(new Event('change'));}}
      ]});
    };
    m.querySelectorAll('[data-titlebuybp]').forEach(b => b.onclick = () => showModal('buybp'));
    m.querySelectorAll('[data-buybp-yes]').forEach(b => b.onclick = () => { const r = Game.buyBackupPoint(); addLog(r.ok ? '购买了 1 个备份点。' : r.reason, r.ok ? 'good' : 'warn'); closeModal(); if ($('#select-screen') && $('.select-title') && $('#select-screen .identity-list').children.length) showJourneySelect(); });
    m.querySelectorAll('[data-buybp-no]').forEach(b => b.onclick = closeModal);
    m.querySelectorAll('[data-buyslot]').forEach(b => b.onclick = () => showModal('buyslot'));
    m.querySelectorAll('[data-buyslot-yes]').forEach(b => b.onclick = () => {
      const r = Game.buyExtraSlot();
      centerToast(r.ok ? '第四存档位已解锁' : r.reason);
      if (r.ok) addLog('用 100 魂点解锁了第四存档位。', 'good');
      if ($('#select-screen')) { closeModal(); showJourneySelect(); } else showModal('backup');
    });
    m.querySelectorAll('[data-buyslot-no]').forEach(b => b.onclick = () => { if ($('#select-screen')) closeModal(); else showModal('backup'); });
    m.querySelectorAll('[data-collectrain]').forEach(b => b.onclick = () => { const r = Game.collectRainWater(); if (!r.ok) addLog(r.reason, 'warn'); showModal('camp'); });
    m.querySelectorAll('[data-collecthoney]').forEach(b => b.onclick = () => { const r = Game.collectHiveHoney(); if (!r.ok) addLog(r.reason, 'warn'); showModal('camp'); });
    m.querySelectorAll('[data-train]').forEach(b => b.onclick = () => { const r = Game.train(b.dataset.train); if (!r.ok && r.reason !== '等待确认') addLog(r.reason, 'warn'); else if (r.ok) showModal('camp'); });
    m.querySelectorAll('[data-demolish]').forEach(b => b.onclick = () => {
      const fid = b.dataset.demolish, ranch = deps.modal?.kind==='farm';
      const furn = FURNITURE.find(f => f.id === fid);
      askConfirm(`确定拆除${furn ? furn.name : '这件家具'}吗？只返还部分材料，拆除后无法撤销。`, () => { Game.demolishFurniture(fid); showModal(ranch?'farm':'camp',ranch?{section:'ranch'}:undefined); }, '确认拆除');
    });
    m.querySelectorAll('[data-savemenu]').forEach(b => b.onclick = async () => {
      const v = b.dataset.savemenu;
    if (v === 'save' || v === 'title') {
      b.disabled=true;
      const saved=await Game.saveAndFlush({manual:true});
      if(!saved.ok){
        b.disabled=false;
        if (saved.reason==='other-tab') return;
        const label=m.querySelector('[data-savemenu="save"] span');
        if (label) label.textContent='重试保存';
        return;
      }
      if (v==='title') {closeModal();showTitle();return;}
      addLog('已保存。', 'sys');
      showModal('savemenu');
    }
    else if (v === 'rename') showModal('playerName');
    else if (v === 'nightBook') showModal('nightBook');
    else if (v === 'diary') showModal('diary');
      else if (v === 'col') showModal('collection');
      else if (v === 'skill') showModal('skill');
      else if (v === 'backup') showModal('backup');
      else if (v === 'settings') showModal('settings');
    else if (v === 'room') showModal('roomSession');
    else if (v === 'guide') showModal('guide');
    else if (v === 'mail') {deps.mailTab='mail';showModal('mailbox');}
    else if (v === 'adshop') showModal('adshop');
    else closeModal();
  });
    m.querySelectorAll('[data-open]').forEach(b => b.onclick = () => {
      const target = b.dataset.open;
      if (!['collection','roomRules'].includes(target)) return;
      AudioFX.init();
      showModal(target);
    });
    m.querySelectorAll('[data-meta-buy]').forEach(b => b.onclick = () => {
      if (b.dataset.reason) { addLog(b.dataset.reason, 'warn'); return; }
      const nd = META_NODES.find(n => n.id === b.dataset.metaBuy);
      const r = Game.metaBuy(b.dataset.metaBuy);
      if (!r.ok) addLog(r.reason, 'warn');
      else { addLog(`${nd.name} 升至 Lv${r.level}！`, 'good'); AudioFX.play('good'); }
      showModal('heirloom');
    });
    const dp = $('#devpw'); if (dp) dp.focus();
    const doDev = (pw) => { const r = Game.unlockDev(pw); if (r.ok) { addLog('开发者模式已解锁！获得 10000 魂点。', 'good'); closeModal(); } else addLog(r.reason, 'warn'); };
    m.querySelectorAll('#devpw-ok').forEach(b => b.onclick = () => { const i = $('#devpw'); doDev(i ? i.value.trim() : ''); });
    m.querySelectorAll('#devpw').forEach(i => i.onkeydown = (e) => { if (e.key === 'Enter') doDev(i.value.trim()); });
    m.querySelectorAll('[data-sleeplock]').forEach(b => b.onclick = () => { addLog(`守夜将在第一次夜袭（第 ${Game.raidDay()} 天清晨）后解锁。`, 'warn'); });
    m.querySelectorAll('[data-pin-recipe]').forEach(b=>b.onclick=()=>{
      const id=b.dataset.pinRecipe;
      const result=Game.trackRecipe(S().recipeGoal===id?null:id);
      if(!result.ok)return centerToast(result.reason||'暂时无法追踪。');
      rerenderCraft();
      const active=[...m.querySelectorAll('[data-pin-recipe]')].find(n=>n.dataset.pinRecipe===id);
      active?.focus({preventScroll:true});
      centerToast(S().recipeGoal?'已追踪 · '+Game.craftGoal().name:'已取消追踪。');
    });
    m.querySelectorAll('[data-craftbatch]').forEach(b => b.onclick = () => showModal('batch', {recipe:b.dataset.craftbatch}));
    m.querySelectorAll('[data-recipe]').forEach(b => {
      const doTap = () => {
        if (b.dataset.reason) { addLog(b.dataset.reason, 'warn'); return; }
        const r = Game.craftRecipe(RECIPES.find(x => x.id === b.dataset.recipe)); const cook = ['fire','pot','stove'].includes(r.station);
        withAnimation('craft', r.name, () => { const previous = deps.modal; Game.craft(r); if (deps.modal === previous && !S().death) rerenderCraft(); }, cook ? 'pot' : 'hammer_icon', r.hang ? 0 : Game.craftMinutes(r), r);
      };
      const doLong = () => {
        if (b.dataset.reason) { addLog(b.dataset.reason, 'warn'); return; }
        const r = Game.craftRecipe(RECIPES.find(x => x.id === b.dataset.recipe));
        // 晾肉架这类"挂上去等时间"的配方没有批量：一副架子一次只挂一批，长按只提醒一句
        if (r && r.hang) {
          addLog(`${r.name}一次只能挂一批（${Object.entries(Game.craftIn(r)).map(([k, v]) => `${ITEMS[k].name}×${v}`).join('、')}），晾好取下来再挂。`, 'sys');
          return;
        }
        showModal('batch', { recipe: r.id });
      };
      bindPress(b, doTap, doLong);
    });
    m.querySelectorAll('[data-item]').forEach(b=>{b.onclick=null;if(kind==='warehouse'){bindWarehouseCard(b,b.dataset.item,'in');return;}bindPress(b,()=>{const mc=m.querySelector('.work-scroll');invScroll=mc?mc.scrollTop:0;openItemDetail(b.dataset.item);},()=>showModal('batchn',{kind:'discard',item:b.dataset.item,fromWarehouse:false,returnKind:deps.modal?.kind}));});
    m.querySelectorAll('[data-station]').forEach(b => b.onclick = () => {
      if (b.classList.contains('locked')) { addLog(b.dataset.station === 'fire' && S().scene === 'camp' ? '先在营地搭个篝火。' : S().scene !== 'camp' ? '这些工坊都在营地里，回营地才能使用。' : b.dataset.station === 'furniture' ? '这个工位还没建好。回营地看看缺什么材料吧。' : '还没有这个工位，先去营地建造吧。', 'warn'); return; }
      deps.craftTab = b.dataset.station;
      deps.craftGroup = 'all';
      showModal('craft');
    });
    m.querySelectorAll('[data-craftgroup]').forEach(b => b.onclick = () => {
      deps.craftGroup = b.dataset.craftgroup;
      showModal('craft');
    });
    bindCellarControls(m);
    m.querySelectorAll('[data-book-open]').forEach(b=>b.onclick=()=>showModal('bookFocus'));
    m.querySelectorAll('[data-cellar-open]').forEach(b=>b.onclick=()=>showModal('cellar'));
    m.querySelectorAll('[data-book-focus]').forEach(b=>b.onclick=()=>{const r=Game.setFocus(b.dataset.bookFocus);centerToast(r.ok?'练习的项目换好了。':r.reason);if(r.ok)showModal('bookFocus');});
    m.querySelectorAll('[data-cellar-deposit]').forEach(b=>b.onclick=()=>showModal('cellarDeposit'));
    m.querySelectorAll('[data-cellar-item]').forEach(b=>bindPress(b,()=>openItemDetail(b.dataset.cellarItem,'cellar'),()=>showModal('batchn',{kind:'discard',item:b.dataset.cellarItem,fromWarehouse:'cellar'})));
    m.querySelectorAll('[data-transfer-help]').forEach(b=>bindPress(b,()=>showModal('transferHelp')));
    m.querySelectorAll('[data-warehouse-auto]').forEach(b=>{b.onclick=null;bindPress(b,()=>{const a=Game.warehouseAccessCheck(false);if(!a.ok){centerToast(a.reason);return;}showModal('warehouseAuto');});});
    m.querySelectorAll('[data-save-warehouse-auto]').forEach(b=>b.onclick=()=>{const ids=[...m.querySelectorAll('[data-auto-item]:checked')].map(e=>e.dataset.autoItem),r=Game.setWarehouseAutoItems(ids);if(r.ok){if(b.hasAttribute('data-store-now')){const stored=Game.autoStoreWarehouse();centerToast(stored?.ok?(stored.moved?'已存入'+stored.moved+'份物品。':'没找到能存的东西，或者仓库已经满了。'):(stored?.reason||'现在无法存入仓库。'));}else centerToast('已保存，下次回营时自动存入。');showModal('warehouse');}else centerToast(r.reason);});
    m.querySelectorAll('[data-eqpick]').forEach(b=>{const open=e=>{if(e?.target?.closest('[data-unequip-slot]'))return;e?.stopPropagation();showModal('equipPick',{kind:b.dataset.eqpick});};if(b.hasAttribute('data-satchel-settings')){b.onclick=null;bindPress(b,open,()=>showModal('satchelSettings'));}else b.onclick=open;b.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();open(e);}};});
    m.querySelectorAll('[data-loadout-back]').forEach(b=>b.onclick=()=>showModal('equip'));
    if (kind === 'equip') deps.endings.bindReplay(m);
    m.querySelectorAll('[data-unpack]').forEach(b=>b.onclick=()=>{Game.equipBackpack(null);showModal('equip');});
    m.querySelectorAll('[data-equiptab]').forEach(b => b.onclick = () => { deps.equipTab = b.dataset.equiptab; showModal('equip'); });
    // 「装备 → 属性」里的结局结算按钮（作者 2026-09-23 从右下角搬来）。
    // ⚠️ 结算成功会走 onEnding → showEnding 铺一层全屏 #ending-screen；
    //    不先关掉装备面板的话，结局画面会盖在面板上、面板还留着（时间被冻结看不出，但视觉是叠的）。
    // data-settle 已包含完整结局 ID，例如 endA，与 settleEnding 的参数一致。
    // 作者 2026-09-25："属性栏任务下面的点击之后也应该出现确认弹窗，而不是直接结算。"
    //   —— 结算**一局只能做一次、做完不能撤销**，手滑点一下就把这一生的收尾方式定死了，值得问一句。
    //   ⚠️ 这里不能图省事用 askConfirm()：它的「取消」是写死的空回调，而 [data-choice] 的处理器
    //      会**先 closeModal() 再调 ok()** —— 那样点「取消」会把整个装备面板关掉。
    //      所以自己写 overlay，两个分支各自回到该回的地方。
    const doSettle = (id) => {
      const r = Game.settleEnding(id);
      if (r && r.ok === false && r.reason) { addLog(r.reason, 'warn'); centerToast(r.reason); showModal('equip'); return; }
      closeModal();
    };
    m.querySelectorAll('[data-settle]').forEach(b => b.onclick = () => {
      const id = b.dataset.settle;
      const label = b.textContent.trim();
      showModal('overlay', {
        title: '确认结算',
        text: `${label}\n每个存档只能结算一个结局，选好就不能改了。魂点会记进「历代遗章」，看完还能接着玩。`,
        choices: [
          { label: '确定结算', ok: () => doSettle(id) },
          { label: '取消', hint: '回到属性面板', ok: () => showModal('equip') },
        ],
      });
    });
    m.querySelectorAll('[data-pack]').forEach(b=>b.onclick=()=>{const r=Game.equipBackpack(b.dataset.pack);if(!r.ok)centerToast(r.reason);showModal(deps.modal?.kind==='equipPick'?'equip':'inv');});
    m.querySelectorAll('[data-bag-open]').forEach(b=>b.onclick=()=>showModal('inv'));
    m.querySelectorAll('[data-warehouse-item]').forEach(b=>{b.onclick=null;bindWarehouseCard(b,b.dataset.warehouseItem,'out');});
    m.querySelectorAll('[data-room-box-open]').forEach(b=>b.onclick=()=>showModal('roomBox'));
    m.querySelectorAll('[data-warehouse-open]').forEach(b=>b.onclick=()=>showModal('warehouse'));
    m.querySelectorAll('[data-infusion-open]').forEach(b=>b.onclick=()=>showModal('nightmareInfusion'));
    m.querySelectorAll('[data-infusion-tier]').forEach(b=>b.onclick=()=>showModal('nightmareInfusion',{soul:b.dataset.infusionTier}));
    m.querySelectorAll('[data-infuse]').forEach(b=>b.onclick=()=>{const gain=b.querySelector('span').textContent;b.disabled=true;const r=Game.infuseNightmare(b.dataset.soul,b.dataset.infuse);showModal('nightmareInfusion',{soul:b.dataset.soul});centerToast(r.ok?gain:r.reason);});
    m.querySelectorAll('[data-separator-open]').forEach(b=>b.onclick=()=>showModal('separator'));
    m.querySelectorAll('[data-separate]').forEach(b=>b.onclick=()=>{const r=Game.separateSouls(+b.dataset.separate,b.dataset.soulId);showModal('separator');const out=document.getElementById('separate-result');if(out)out.textContent=r.ok?Object.entries(r.rewards).map(([id,n])=>ITEMS[id].name+'×'+n).join('、')+(r.soul?' · 魂点+'+r.soul:'')+(r.coins?' · 星之点+'+r.coins:''):r.reason;});
    m.querySelectorAll('[data-unequip-slot]').forEach(b => b.onclick = () => { const k = b.dataset.unequipSlot; const id = S().equipment[k]; if (id) { Game.unequip(id, (S().equipIdx || {})[k] || 0); } rerenderEquip(); });
    m.querySelectorAll('[data-crafthelp]').forEach(b => b.onclick = () => showModal('crafthelp'));
    m.querySelectorAll('[data-dry]').forEach(b => b.onclick = () => {
      const r = Game.dryCollect('rack');
      if (r && !r.ok) addLog(r.reason, 'warn');
      rerenderCraft();
    });
    const finishCare = (result, zh, en) => {
      if (S()?.death || deps.modal?.kind !== kind) return;
      showModal(kind, cfg);
      centerToast(result.ok ? (Locale.current()==='en' ? en : zh) : Locale.text(result.reason));
    };
    m.querySelectorAll('[data-repair-broken]').forEach(b => b.onclick = () => finishCare(Game.repairWeapon(b.dataset.repairBroken), '修补完成', 'Repaired'));
    m.querySelectorAll('[data-grind]').forEach(b => b.onclick = () => {
      if (b.disabled) return;
      const a = b.dataset.grind;
      if (a === 'sharpen') finishCare(Game.sharpen(), '磨刀完成', 'Sharpened');
      else if (a === 'repair') finishCare(Game.repairWeapon(), '修补完成', 'Repaired');
      else showModal('naming');
    });
    m.querySelectorAll('[data-mailtab]').forEach(b => b.onclick = () => { deps.mailTab = b.dataset.mailtab; showModal('mailbox'); });
    const changeGuidePage = page => {
      deps.guidePage = Math.max(0, Math.min(GUIDE.length - 1, page));
      const host = kind === 'mailbox' ? 'mailbox' : 'guide';
      showModal(host, {guidePageChange:true});
      const content = $('#modal .modal-content'); if (content) content.scrollTop = 0;
    };
    m.querySelectorAll('[data-guide-step]').forEach(b => b.onclick = () => changeGuidePage(deps.guidePage + Number(b.dataset.guideStep)));
    m.querySelectorAll('[data-guide-endings]').forEach(b=>b.onclick=()=>changeGuidePage(Number(b.dataset.guideEndings)));
    m.querySelectorAll('[data-guide-page]').forEach(b => b.onchange = () => changeGuidePage(Number(b.value)));
    // ⚠️ 这里以前写的是一个裸的 change 调用 —— 但 ui.js 的作用域里根本没有这个函数（那是 game.js 内部的），
    //    一调用就 ReferenceError：领邮件不会刷新、兑换码不切页、新手引导点"跳过"没反应。
    //    统一改成公开 API Game.change()（它会走到界面绑定的 onChange → render()）。
    m.querySelectorAll('[data-claimmail]').forEach(b => b.onclick = () => { const r = Game.claimMailbox(+b.dataset.claimmail); centerToast(r.msg || r.reason); Game.change(); showModal('mailbox'); });
    // 每日晨报里的陷阱选择
    m.querySelectorAll('[data-dailytrap]').forEach(b => b.onclick = () => {
      const r = Game.claimDailyTrap(b.dataset.dailytrap);
      if (r && !r.ok) addLog(r.reason, 'warn');
      closeModal();
    });
    const rd = m.querySelector('[data-revive2]') || null;
    const rdo=m.querySelector('#redeem-do'), codeField=m.querySelector('#redeem-code');
    if(rdo && codeField)codeField.onkeydown=e=>{
      if(e.key==='Enter'&&!e.isComposing&&!e.repeat){e.preventDefault();rdo.click();}
    };
    if (rdo) rdo.onclick = async () => {
      if (rdo.disabled) return;
      const code = codeField?.value || '';
      rdo.disabled = true; rdo.textContent = '正在兑换…';
      let r;
      try { r = await Game.redeemCode(code); }
      catch (_) { r = {ok:false,reason:'兑换暂未完成，请保留兑换码并重试'}; }
      const here=m.classList.contains('open') && m.contains(rdo);
      if(!r.ok){
        centerToast(r.reason);
        addLog(r.reason,'warn');
        if(here){rdo.disabled=false;rdo.textContent='兑 换';}
        return;
      }
      if(here)deps.mailTab='mail';
      Game.change();
      if(here){
        showModal('mailbox');
        m.querySelector('.modal-content').scrollTop=0;
      }else centerToast(r.msg);
    };
    const ndo = m.querySelector('#name-do'); if (ndo) ndo.onclick = () => { Game.nameWeapon(m.querySelector('#name-input').value); rerenderCraft(); };
    m.querySelectorAll('[data-helprules]').forEach(b => b.onclick = () => { comTab = 'p1'; showModal('comhelp'); });
    m.querySelectorAll('[data-commtab]').forEach(b => b.onclick = () => { comTab = b.dataset.commtab; showModal('comhelp'); });
    // ---- 技能树（B1）----
    m.querySelectorAll('[data-skilltree]').forEach(b => b.onclick = () => showModal('skilltree', { kind: b.dataset.skilltree }));
    // 云存档：手动上传一次（内部仍受 60 秒节流保护，顶多提示"等一会儿"）
    const bn = $('#batch-n');
    if (bn) {
      const recipe = Game.craftRecipe(RECIPES.find(x => x.id === cfg.recipe));
      const up = () => { $('#batch-count').textContent = bn.value; $('#batch-time').textContent = Game.craftMinutes(recipe) * Number(bn.value); $('#batch-output').textContent = '产出：' + Object.entries(recipe.out).map(([k,v]) => `${ITEMS[k].name}×${v * Number(bn.value)}`).join('、') + ' · 材料：' + Object.entries(Game.craftIn(recipe,Number(bn.value))).map(([k,v]) => `${ITEMS[k].name}×${v}`).join('、'); };
      bn.oninput=up; bn.onchange=up;
      m.querySelectorAll('[data-cset]').forEach(b => b.onclick = () => {
        bn.value = b.dataset.cset === '1' ? 1 : b.dataset.cset === 'half' ? Math.max(1, Math.floor(+bn.max / 2)) : bn.max; up();
      });
      $('#batch-do').onclick = () => {
        const n=+bn.value,cook=['fire','pot','stove'].includes(recipe.station);
        const res=Game.craftBatch(recipe,n,(run,actual)=>{
          const previous=deps.modal;
          withAnimation('craft',recipe.name+' ×'+actual,()=>{
            // 数量选择暂停被动时间；确认的制作仍须结算实际耗时。
            const frozen=Game.timeFrozen();let result;
            Game.setTimeFreeze(false);
            try{result=run();}finally{Game.setTimeFreeze(frozen);}
            if(result.pending||deps.modal!==previous||S().death)return;
            if(!result.ok){centerToast(result.reason||'无法制作');return;}rerenderCraft();
          },cook?'pot':'hammer_icon',recipe.hang ? 0 : Game.craftMinutes(recipe)*actual, recipe);
        });
        if(!res.pending&&!res.ok)centerToast(res.reason||'无法制作');
      };
    }
    // 数量快捷档（手机端不用精确拖滑块）：1 / 一半 / 全部
    m.querySelectorAll('[data-bset]').forEach(x => x.onclick = () => {
      const inp = $('#batchn-n'); if (!inp) return;
      const mx = +inp.max || 1;
      const v = x.dataset.bset === '1' ? 1 : x.dataset.bset==='10'?Math.min(10,mx):(x.dataset.bset === 'half' ? Math.max(1, Math.round(mx / 2)) : mx);
      inp.value = v; inp.dispatchEvent(new Event('input'));
      const c = $('#batchn-count'); if (c) c.textContent = v;
    });
    // 批量条：数量/合计实时更新；确定后按商店类型回到正确的界面
    const bnn = $('#batchn-n');
    m.querySelectorAll('#modal-transfer-back').forEach(b=>b.onclick=()=>{if(cfg.returnKind==='warehouse'){showModal('warehouse');restoreInvScroll();}else openItemDetail(cfg.item,cfg.dir!=='in');});
    if (bnn) {
      const bc2 = $('#batchn-count');
      const up2 = () => {
        if (bc2) bc2.textContent = bnn.value;
        const tt = $('#batchn-total');
        if (tt && deps.modal && deps.modal.cfg) {
          const n2 = +bnn.value || 0;
          if (deps.modal.cfg.kind === 'exchange') tt.textContent = deps.modal.cfg.dir === 'coin' ? `${n2 * Game.SHELL_FOR_COIN} 贝壳` : `${n2} 金币`;
          else if (deps.modal.cfg._unit) tt.textContent = deps.modal.cfg._unit * n2;
        }
      };
      bnn.oninput=up2; bnn.onchange=up2;
      const bd2 = $('#batchn-do');
      if (bd2) bd2.onclick = () => {
        const cfg2 = deps.modal.cfg, n = +bnn.value;
        if(cfg2.kind==='cellar'){const r=Game.transferCellar(cfg2.item,n,cfg2.dir==='in');if(!r.ok){centerToast(r.reason);return;}centerToast((cfg2.dir==='in'?'存入':'取出')+ITEMS[cfg2.item].name+'×'+r.moved);showModal('cellar');return;}
        if(cfg2.kind==='warehouse'){const deposit=cfg2.dir==='in',r=Game.transferWarehouse(cfg2.item,n,deposit);if(!r.ok){centerToast(r.reason);return;}centerToast((deposit?'存入':'取出')+ITEMS[cfg2.item].name+'×'+r.moved);showModal(cfg2.returnKind||(deposit?'inv':'warehouse'));if(cfg2.returnKind==='warehouse')restoreInvScroll();return;}
        if(cfg2.kind==='discard'){
          const discard=()=>{const r=Game.discardItems(cfg2.item,n,cfg2.fromWarehouse||false);if(!r.ok)centerToast(r.reason);else centerToast('丢弃'+ITEMS[cfg2.item].name+'×'+r.moved);showModal(cfg2.returnKind||(cfg2.fromWarehouse==='cellar'?'cellar':cfg2.fromWarehouse?'warehouse':'inv'));};
          if(cfg2.fromWarehouse==='cellar') showModal('overlay',{
            title:'确认丢弃',text:`丢弃地窖中的${ITEMS[cfg2.item].name} ×${n}？\n丢弃后无法找回。`,
            choices:[{label:'取消',ok:()=>showModal('cellar')},{label:'丢弃',danger:true,ok:discard}]
          });
          else discard();
          return;
        }
        if (cfg2.kind === 'exchange') {
          const r = cfg2.dir === 'coin' ? Game.exchangeGold(n) : Game.exchangeShells(n);
          if (!r || !r.ok) { const why = (r && r.reason) || '兑换失败。'; addLog(why, 'warn'); centerToast(why); }
          backModal(); return;
        }
        if (cfg2.kind === 'buy') {
          const key = String(cfg2.shop || '').split(':')[0];
          Game.buyFromMerchant(cfg2.item, n, shopBuyList(cfg2.shop), key === 'BLACK');
          backModal();
          return;
        }
        const lk = cfg2.list || 'LAOCHAO';
        Game.sellToMerchant(cfg2.item, n, shopSellList(lk), lk === 'BLACK');
        backModal();
      };
    }
    m.querySelectorAll('[data-iteminfo]').forEach(b => b.onclick = () => showModal('itemInfo',{id:b.dataset.iteminfo}));

    m.querySelectorAll('[data-choice]').forEach(b => b.onclick = () => {
      if (b.disabled || !deps.modal || deps.modal.cfg !== cfg) return;
      m.querySelectorAll('[data-choice]').forEach(x=>x.disabled=true);
      const c = cfg.choices[Number(b.dataset.choice)];
      if (deps.modal && deps.modal.cfg && deps.modal.cfg.requiredChoice) deps.modal.cfg.requiredChoice = false;
      closeModal();
      if (c && c.ok) c.ok();
    });
    m.querySelectorAll('[data-med-id]').forEach(b => b.onclick = () => { Game.useItemInFight(b.dataset.medId); if (Game.S().combat) renderCombat('start', Game.S().combat); else closeModal(); });
    // ⚠️ 战斗中点「道具」→ 这里右上角的 ✕ 原本是"关闭整个弹窗"= 直接把战斗界面关掉，
    //    玩家反馈"点道具再点叉就直接结束本次战斗了"。道具面板的 ✕ 应该 = 返回战斗。
    if (kind === 'medpick') m.querySelectorAll('#modal-close, .modal-x').forEach(b => b.onclick = () => renderCombat('start', Game.S().combat));
    if (kind === 'farm') bindFarm();
  }

let invScroll = 0;

function openItemDetail(id,fromWarehouse=false) {
    if(['inv','warehouse','cellar'].includes(deps.modal?.kind))deps.inventoryReturn=deps.modal.kind;
    const panes=$('#modal').querySelectorAll('.inventory-pane .work-scroll');
    if(panes.length===2)deps.inventoryDualScroll=[...panes].map(e=>e.scrollTop);
    const m = $('#modal');
    deps.modalOpenedAt=Date.now(); // pointerup切页后的补发click不得关闭详情
    deps.dom.dispose(m);m.innerHTML = `<div class="modal-content item-detail-modal"><button class="modal-x" aria-label="返回${fromWarehouse==='cellar'?'地窖':fromWarehouse?'仓库':'背包'}">×</button>${itemDetail(id,fromWarehouse)}</div>`;
    m.querySelector('.modal-x').onclick=()=>{showModal(deps.inventoryReturn);restoreInvScroll();};
    const mc = m.querySelector('.modal-content'); if (mc) mc.scrollTop = 0;
    bindItemDetail(id,fromWarehouse);
  }

function restoreInvScroll() {
    const panes=$('#modal').querySelectorAll('.inventory-pane .work-scroll');
    if(panes.length===2){panes.forEach((e,i)=>e.scrollTop=deps.inventoryDualScroll[i]||0);return;}
    const mc = $('#modal .work-scroll')||$('#modal .modal-content');
    if (mc && invScroll) mc.scrollTop = invScroll;
  }

function afterItemUse(id,source=false) {
    if(S().death||S().ending)return;
    if (Game.itemUseCount(id,source) > 0) openItemDetail(id,source);
    else { showModal(deps.inventoryReturn); restoreInvScroll(); }
  }

function bindItemDetail(id,fromWarehouse=false) {
    const m = $('#modal');
    bindCellarControls(m);
    m.querySelectorAll('[data-ware-transfer]').forEach(b=>{const transfer=()=>{const r=Game.transferWarehouse(b.dataset.wareTransfer,b.dataset.qty==='all'?(b.dataset.dir==='in'?Game.warehouseDepositCount(b.dataset.wareTransfer):Game.warehouseState().inv[b.dataset.wareTransfer]||0):+b.dataset.qty,b.dataset.dir==='in');if(!r.ok){centerToast(r.reason);return;}centerToast((b.dataset.dir==='in'?'存入':'取出')+ITEMS[id].name+'×'+r.moved);const n=fromWarehouse?Game.warehouseState().inv[id]:Game.invCount(id);if(n>0)openItemDetail(id,fromWarehouse);else showModal(deps.inventoryReturn);};b.onclick=null;b.style.touchAction='pan-y';bindPress(b,transfer,start=>{showModal('batchn',{kind:'warehouse',item:b.dataset.wareTransfer,dir:b.dataset.dir});dragTransferQuantity(start);});});
    m.querySelectorAll('[data-use]').forEach(b => b.onclick = () => { const id = b.dataset.use; const frozen=Game.timeFrozen();Game.setTimeFreeze(false);try{Game.consume(id,fromWarehouse);}finally{Game.setTimeFreeze(frozen);}afterItemUse(id,fromWarehouse); });
    m.querySelectorAll('[data-med]').forEach(b => b.onclick = () => { const id = b.dataset.med; Game.useMed(id,fromWarehouse); afterItemUse(id,fromWarehouse); });
    m.querySelectorAll('[data-equip]').forEach(b => b.onclick = () => { const id = b.dataset.equip; const idx = b.dataset.idx !== undefined ? +b.dataset.idx : undefined; const eq = S().equipment; const on = (eq.weapon===id||eq.weapon2===id||eq.armor===id||eq.cloth===id||eq.accessory===id); if (on) Game.unequip(id); else Game.equip(id, idx); showModal('inv'); restoreInvScroll(); });
    m.querySelectorAll('[data-learn]').forEach(b=>b.onclick=()=>{const r=Game.learnBlueprint(b.dataset.learn,fromWarehouse);centerToast(r.ok?'已学会'+ITEMS[b.dataset.learn].name:r.reason);if(r.ok)openItemDetail(b.dataset.learn,fromWarehouse);});
    // 限定 · 神弓：存入邮箱（跨局）
    m.querySelectorAll('[data-storebow]').forEach(b => b.onclick = () => {
      const r = Game.storeDivineBow();
      if (r && !r.ok) { addLog(r.reason, 'warn'); showModal('inv'); return; }
      showModal('mailbox'); deps.mailTab = 'mail';
    });
    m.querySelectorAll('[data-plant]').forEach(b => b.onclick = () => { closeModal(); Game.travel('farm'); });
  }

function closeModal() {
    stockObserver?.disconnect();stockObserver=null;
    if(restoreCombatView())return;
    if (deps.modal && deps.modal.cfg && deps.modal.cfg.requiredChoice) return;
    modalHistory.length=0;
    backStoryScreen = undefined;
    clearTimeout(deps.lotteryTimer); deps.lotteryTimer=null; deps.activeMerchant=null; AudioFX.stopVoice();
    const m = $('#modal');deps.dom.dispose(m); m.classList.remove('open','story-screen-open'); document.body.classList.remove('modal-open'); m.innerHTML = ''; deps.modal = null;
    if (Game.setTimeFreeze) Game.setTimeFreeze(false); render();   // 关弹窗 → 恢复时间
    // 排队的提示性弹窗：等这个关掉再弹（作者 2026-09-25 要求"不要和其他弹窗冲突"）。
    // 用 setTimeout(0) 而不是直接 showModal：先让上面这轮 render() 跑完，弹窗换得干净。
    showNextPendingPanel();
  }

function showNextPendingPanel() {
    if(deps.modal || deps.battleView || !deps.pendingPanels.length)return;
    const cfg=deps.pendingPanels.shift();
    setTimeout(()=>{
      if(deps.modal || deps.battleView){deps.pendingPanels.unshift(cfg);return;}
      const kind=['lootExpiry','farm','black','town','mission','info','atlTrade','fishman','daily','winter'].includes(cfg.kind)?cfg.kind:'overlay';
      showModal(kind,cfg);
    },0);
  }

function rerenderEquip() { const mc = $('#modal .modal-content'); const st = mc ? mc.scrollTop : 0; showModal('equip'); const mc2 = $('#modal .modal-content'); if (mc2) mc2.scrollTop = st; }

function rerenderCraft() { const mc = $('#modal .recipe-list'); const st = mc ? mc.scrollTop : 0; showModal('craft'); const mc2 = $('#modal .recipe-list'); if (mc2) mc2.scrollTop = st; }
    return Object.freeze({grindPanel,showModal,bindModal,openItemDetail,restoreInvScroll,afterItemUse,bindItemDetail,closeModal,backModal,showNextPendingPanel,rerenderEquip,rerenderCraft});
  }
  return Object.freeze({create});
})();
