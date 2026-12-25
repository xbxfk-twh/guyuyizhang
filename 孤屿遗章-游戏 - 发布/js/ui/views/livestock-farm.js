/* livestock-farm：只读游戏查询并发送操作，拥有本功能的视图实现。 */
const FarmView = (() => {
  function create(deps) {
    const $=(...args)=>deps.$(...args);
    const S=(...args)=>deps.S(...args);
    const esc=(...args)=>deps.esc(...args);
    const addLog=(...args)=>deps.addLog(...args);
    const matsOk=(...args)=>deps.matsOk(...args);
    const missingReason=(...args)=>deps.missingReason(...args);
    const matsStr=(...args)=>deps.matsStr(...args);
    const showModal=(...args)=>deps.showModal(...args);
    const closeModal=(...args)=>deps.closeModal(...args);
const farmArt=(name)=>`<img class="farm-art" src="assets/img/farm/${name}.webp" alt="">`;
function livestockModal(cfg) {
    const kind = (cfg && cfg.kind) || 'pen';
    const i = Game.liveInfo(kind);
    const name = kind === 'pen' ? '羊圈' : '鸡舍';
    let html = `<div class="farm-banner">${farmArt(kind)}<strong>${name} · ${i.count}/${i.cap} 只</strong></div><div class="help-list">`;
    html += `<div class="help-item"><b>自动喂食</b><span>每天清晨自动消耗 ${i.feedName}（每只 1 份），并结算羊毛 / 鸡蛋</span><button class="mini-btn" data-livefeed="1">${i.autoFeed ? '已开启 · 关掉' : '已关闭 · 打开'}</button></div>`;
    html += `<div class="help-item"><b>饲料</b><span>${i.feedName} 总量 ×${i.feedHave}（背包${i.feedBag}＋岛仓${i.feedStore}） · 每日需要${i.feedNeed} · 缺口${Math.max(0,i.feedNeed-i.feedHave)}${i.autoFeed ? '' : '（自动喂食关闭中）'}</span></div>`;
    if (!i.count) html += `<div class="hint">圈里还空着。</div>`;
    for (const a of i.list) html += `<div class="help-item"><b>${a.label}</b><span>${a.text}</span></div>`;
    if (kind === 'coop') {
      const have = Game.invCount('chick');
      const canAdd = have > 0 && i.count < i.cap;
      html += `<div class="help-item"><b>装填小鸡</b><span>背包里有 ${have} 只（外岛·盐镇杂货商 80 贝壳一只）</span><button class="mini-btn" data-liveadd="1" ${canAdd ? '' : 'disabled'}>放 进 鸡 舍</button></div>`;
      // 扩建：3 只 → 4 只 → 5 只（作者 2026-09-17 要求）
      const ex = i.ext || 0, exMax = i.extMax || 2;
      if (ex < exMax) {
        const emats = Game.coopExtMats(ex + 1) || {};
        const okE = matsOk(emats);
        const rsn = okE ? '' : missingReason(emats, '');
        html += `<div class="build-next">→ 扩建鸡舍（${i.cap} 只 → ${i.cap + 1} 只）<span class="mats">${matsStr(emats)}</span><button class="mini-btn ${okE ? '' : 'lockedb'}" data-coopext="1" ${rsn ? `data-reason="${esc(rsn)}"` : ''}>扩 建</button></div>`;
      } else {
        html += '<div class="hint">鸡舍已扩建到极限（最多 5 只）。</div>';
      }
    }
    html += '</div>';
    html += `<div class="overlay-text">${kind === 'pen'
      ? '一只羊每天吃 1 份干草，长出 1 份羊毛。能养 40～60 天，最后留下 3 份兽肉。<br>在「手工」里用 5 份茅草晒 2 份干草，也可以去盐镇杂货商那儿买。想再养一只，就去草地布陷阱。晨报里要是有羊羔，选「放回羊圈」。'
      : '小鸡连喂 5 天小麦长成母鸡；母鸡每天吃 1 份小麦、下一颗蛋（鸡蛋能存一周），20~30 天后寿终，留下 1 份兽肉。小麦靠耕地种，小鸡在外岛（盐镇的杂货商）买。'}</div>`;
    html += '<div class="modal-actions"><button id="modal-back">返 回</button><button id="modal-close">关 闭</button></div>';
    return html;
  }

function growthStage(c) {
    return c.remain <= 0 ? 2 : c.remain === 1 ? 1 : 0;
  }

// 图集每行一种作物，每列与管理页的生长阶段一致。
function farmBeds(st, color, miniature=false) {
    const slots = Game.farmLayout();
    const rows = {wheat:0, carrot:1, herb:2};
    const beds = slots.map((index, plot) => {
      const c = index === null ? null : st.crops[index];
      const crop = c && CROPS[c.seed];
      const stage = crop ? growthStage(c) : -1;
      const key = crop ? crop.out+'-'+stage : 'empty';
      const foliage = crop ? `<span class="farm-leaves" style="--row:${rows[crop.out]*50}%;--col:${stage*50}%"><i></i><i></i><i></i><i></i><i></i></span>` : '';
      return `<div class="farm-bed" data-view-key="bed-${plot}" data-crop="${key}" data-stage="${stage}" data-crop-index="${index ?? ''}">${foliage}</div>`;
    }).join('');
    const field=`<div class="farm-beds${color?' in-color':''}" aria-hidden="true">${beds}</div>`;
    if(miniature) return field;
    const animals = (kind, positions) => (st.livestock?.[kind] || []).map((a,i)=>{
      const pos=positions[i];
      if(!pos) return '';
      const species=kind==='pen'?'sheep':a.type==='hen'?'hen':'chick';
      return `<i class="farm-animal ${species}" style="left:${pos[0]}%;top:${pos[1]}%;--face:${pos[2]}"></i>`;
    }).join('');
    return `${field}
      <div class="farm-yard" aria-hidden="true">${animals('pen',[[83,50,1],[75,54,-1],[90,52,1]])}${animals('coop',[[79,59,1],[91,61,-1],[84,61,-1],[74,60,1],[88,57,1]])}</div>`;
  }

function plotCard(c,i,hasHoe,rot) {
    const crop = CROPS[c.seed], ready = c.remain <= 0;
    const progress = Math.max(0, Math.min(100, 100 * (1 - c.remain / crop.days)));
    const status = ready ? '已成熟' : c.remain === 1 ? '明天成熟' : `<span>还需</span> ${c.remain} <span>天</span>`;
    const actions = [];
    if (!ready && !c.tilled && hasHoe) actions.push(`<button class="mini-btn" data-loosen="${i}">松土</button>`);
    if (!c.fert && rot >= 2) actions.push(`<button class="mini-btn" data-fert="${i}">施肥</button>`);
    if (ready) actions.push(`<button class="mini-btn" data-harvest="${i}">收获</button>`);
    const stage=growthStage(c);
    return `<article data-crop-index="${i}" class="crop-row${ready?' ripe':''}">
      <div class="plot-art">${farmArt(crop.out+'-'+stage)}</div>
      <div class="plot-care">
        <div class="plot-status"><b>${crop.name}</b><strong>${status}</strong></div><div class="plot-tags">${c.tilled?'<span>已松土</span>':''}${c.fert?'<span>已施肥</span>':''}</div>
        <div class="plot-growth" aria-hidden="true"><i style="width:${progress}%"></i></div>
        ${actions.length ? `<div class="plot-actions">${actions.join('')}</div>` : ''}
      </div>
    </article>`;
  }

function farmModal(cfg) {
    const st = S(), farm = BUILDING_CHAINS.farm[st.buildings.farm];
    const plots = Game.farmPlots();
    const hasHoe = Game.invCount('hoe') > 0, rot = Game.invCount('rot');
    if (cfg?.section==='till') {
      const {mats,time,reason,max}=Game.tillInfo();
      if (!mats) return '<div class="hint">没有荒地了。</div>';
      return `<div class="farm-banner till-land">${farmArt('till')}<strong>开垦新田 · ${plots} → ${plots+1} / ${max}</strong></div>
        <div class="plot-expand"><span class="mats">${matsStr(mats)}</span><span>${time/60}h</span>
        ${reason?'<span>'+reason+'</span>':'<button class="mini-btn" data-till="1">开垦</button>'}</div>`;
    }
    if (cfg?.section==='ranch') return ranchModal(st);
    let html = `<div class="modal-title farm-heading"><span>${farm.name}</span><small>已种 ${st.crops.length}/${plots}</small></div>`;
    if (st.crops.length) html += `<section class="farm-plots">${Game.farmLayout().filter(i=>i!==null).map(i=>plotCard(st.crops[i],i,hasHoe,rot)).join('')}</section>`;
    else html+=`<div class="farm-banner">${farmArt('empty')}<strong>空田</strong></div>`;
    if (st.crops.length < plots) {
      let seeds = 0;
      html += '<div class="plant-row"><b>播种</b>';
      for (const [id,crop] of Object.entries(CROPS)) {
        const qty = Game.invCount(id);
        seeds += qty;
        html += `<button class="mini-btn" data-plant="${id}" ${qty ? '' : 'disabled'}>${deps.itemIcon(crop.out)}<span>${crop.name} ×${qty}</span></button>`;
      }
      html += '</div>';
      if (!seeds) html += '<p class="plot-notes">背包里没有种子。老潮和盐镇杂货商有卖。</p>';
    }
    const growing = st.crops.some(c=>c.remain>0);
    const canLoosen = st.crops.some(c=>c.remain>0 && !c.tilled);
    const notes = [];
    if (growing) notes.push('<span>雨天和松土各可提前一天成熟。</span>');
    if (st.crops.some(c=>!c.fert)) notes.push(`<span>施肥增产 50%</span><span>腐烂物 ${rot}/2</span>`);
    if (canLoosen && !hasHoe) notes.push('<span>请先在手工里制作锄头。</span>');
    if (notes.length) html += '<div class="plot-notes">'+notes.join('')+'</div>';
    return html;
  }
function ranchModal(st) {
    const cap = Game.farmLiveSlots(), used = Game.farmLiveUsed();
    const liveIds = Game.FARM_LIVESTOCK_IDS;
    let html = `<div class="modal-title">农田畜牧位（${used}/${cap}）</div>`;
    html += `<div class="hint">鸡舍和羊圈不占住房家具位。升级农田可增加畜牧位。</div>`;
    html += '<div class="furn-grid pasture">';
    for (const id of liveIds) {
      const f = FURNITURE.find(x => x.id === id);
      if (!f) continue;
      const built = !!st.furniture[id];
      if (built) {
        const i = Game.liveInfo(id);
        html += `<div class="furn built">${farmArt(id)}<span class="furn-name">✔ ${f.name}（${i.count}/${i.cap}）</span>`
          + `<button class="mini-btn" data-live="${id}">管理</button>`
          + `<button class="mini-btn demolish" data-demolish="${id}">拆除</button></div>`;
        continue;
      }
      const free = used < cap;
      const okF = matsOk(f.mats) && free;
      const reason = !free ? `农田畜牧位满了（${used}/${cap}）——升级农田（营地·农田）会多一个位子。`
                           : (matsOk(f.mats) ? '' : missingReason(f.mats));
      html += `<div class="furn">${farmArt(id)}<span class="furn-name">${f.name}<span class="slot-tag free" title="不占住房家具位，占 1 个农田畜牧位">农田 1 格</span></span><span class="furn-mats">${matsStr(f.mats)}</span>
        <button class="mini-btn ${okF ? '' : 'lockedb'}" data-fid="${f.id}" ${reason ? `data-reason="${esc(reason)}"` : ''}>建造(${(f.time/60).toFixed(1)}h)</button></div>`;
    }
    html += '</div>';
    html += `<div class="modal-actions"><button id="modal-close">关 闭</button></div>`;
    return html;
  }

function bindFarm() {
    const m = $('#modal');
    m.querySelectorAll('[data-plant]').forEach(b => b.onclick = () => { Game.plant(b.dataset.plant); showModal('farm'); });
    m.querySelectorAll('[data-harvest]').forEach(b => b.onclick = () => { Game.harvest(+b.dataset.harvest); showModal('farm'); });
    m.querySelectorAll('[data-fert]').forEach(b => b.onclick = () => { const r = Game.fertilize(+b.dataset.fert); if (r && !r.ok) addLog(r.reason, 'warn'); showModal('farm'); });
    m.querySelectorAll('[data-loosen]').forEach(b => b.onclick = () => { const r = Game.loosenPlot(+b.dataset.loosen); if (r && !r.ok) addLog(r.reason, 'warn'); showModal('farm'); });
    m.querySelectorAll('[data-till]').forEach(b => b.onclick = () => { if (b.disabled) return; b.disabled=true; const r = Game.tillPlot(); if(!r.ok) b.disabled=false; if (!r.ok) addLog(r.reason, 'warn'); else if (!S().death && !S().combat) showModal('farm'); });
    m.querySelectorAll('#modal-close').forEach(b => b.onclick = closeModal);
  }
    return Object.freeze({livestockModal,farmModal,bindFarm,farmBeds});
  }
  return Object.freeze({create});
})();
