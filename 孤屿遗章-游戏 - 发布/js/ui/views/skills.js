/* skills：只读游戏查询并发送操作，拥有本功能的视图实现。 */
const SkillView = (() => {
  function create(deps) {
    const inlineHelp=(...args)=>deps.inlineHelp(...args);
function stNodeCard(kind, n) {
    const dots = '●'.repeat(n.lv) + '○'.repeat(Math.max(0, n.max - n.lv));
    let requirement = n.req ? '需' + n.req : '';
    if (n.id === 'f_shield' && n.lv > 0) {
      requirement = Game.charStats().block > 0 ? '已装备盾牌' : '没拿盾，暂不生效';
    }
    if (n.id === 'f_vamp' && n.lv > 0) {
      requirement = n.dualReady ? '已装备两把匕首' : '需要两把匕首，暂不生效';
    }
    const reqTag = requirement ? `<span class="st-req">${requirement}</span>` : '';
    const ico = n.icon ? `<img class="st-icon" src="assets/img/skills/${n.icon}.png" alt="" onerror="this.style.display='none'">` : '';
    // 学习按钮：**不管能不能点，都把要花的经验写上**（作者 2026-09-18：按钮上要有消耗）
    const en = Locale.current() === 'en';
    const full = n.lv >= n.max;
    const act = full ? '' : n.canLearn
      ? `<button class="mini-btn" data-nodelearn="${kind}:${n.id}">${en ? `Learn · ${n.cost} XP` : `学习（花 ${n.cost} 经验）`}</button>`
      : `<button class="mini-btn lockedb" disabled>${en ? `Requires ${n.cost} XP` : `学习（需 ${n.cost === null ? '—' : n.cost} 经验）`}</button>`;
    return `<div data-skill-node="${n.id}" class="st-node ${n.lv > 0 ? 'on' : ''} ${n.canLearn ? 'can' : ''}">
      <div class="st-head"><b>${ico}${n.name}</b><span class="st-lv">${full ? (en ? 'MAX' : '满级') : dots}</span></div>
      ${reqTag ? `<div class="st-reqline">${reqTag}</div>` : ''}
      ${n.lv>0?`<div class="st-desc st-current">${n.id==='f_shield' ? (en?'With a shield · ':'持盾时，') : (en?'Current · ':'当前：')}<span>${n.desc[Math.min(n.lv-1,n.desc.length-1)]}</span></div>`:''}
      ${n.lv<n.max?`<div class="st-desc st-preview">${n.lv ? (en?'Upgrade · ':'升级后：') : ''}<span>${n.desc[Math.min(n.lv,n.desc.length-1)]}</span></div>`:''}
      <div class="st-foot">
        ${act}
        ${n.canForget ? `<button class="mini-btn st-forget" data-nodeforget="${kind}:${n.id}">${en ? `Forget (+${n.forgetGain} XP)` : `遗忘（返 ${n.forgetGain}）`}</button>` : ''}
      </div>
      ${n.canLearn || full ? '' : `<div class="st-lock">${lockMessage(n,en)}</div>`}
    </div>`;
  }

// 技能检查的原文保留给日志，这里只显示下一步。
function lockMessage(n,en) {
    if (n.mutexName && n.reason.includes('互斥')) return en ? `Forget <b>${n.mutexName}</b> first.` : `要学这个，先忘掉「${n.mutexName}」。`;
    if (n.needName && n.reason.includes('先学会')) return en ? `Learn <b>${n.needName}</b> first.` : `先学「${n.needName}」。`;
    if (n.reason.includes('主干')) return en ? `Reach level ${n.need} first.` : `主干到 ${n.need} 级就能学。`;
    if (n.reason.includes('不足')) return en ? 'Not enough XP.' : '经验还不够。';
    return n.reason;
  }

function skillTreeModal(kind) {
    const en = Locale.current() === 'en';
    const info = Game.skillTreeInfo();
    const t = info[kind];
    if (!t) return '<div class="modal-title">技能树</div><div class="hint">没有这棵树。</div>';
    const maxed = t.lv >= t.max, canUp = !maxed && t.exp >= t.cost;
    const byLevel = {};
    for (const n of (t.nodes || [])) { const k = n.need || 1; (byLevel[k] = byLevel[k] || []).push(n); }
    // 主干每一级一行：左侧专项 / 中间主干节点 / 右侧专项
    let rows = '';
    for (let lv = 1; lv <= t.max; lv++) {
      const list = byLevel[lv] || [];
      const left = list.filter(n => (n.side || 'r') === 'l'), right = list.filter(n => (n.side || 'r') !== 'l');
      const hasMutex = list.some(n => n.mutex && list.some(m => m.id === n.mutex));
      const done = lv <= t.lv;
      const isNext = (lv === t.lv + 1) && !maxed;
      // 这一级选过哪些方向
      const picked = (() => {
        if (!done) return '';
        const map = {};
        for (const p of t.picks.slice(0, lv)) map[p] = (map[p] || 0) + 1;
        return Object.keys(map).map(id => { const o = t.trunk.find(x => x.id === id) || {}; return `${o.name || id}×${map[id]}`; }).join('、');
      })();
      rows += `<div class="st-row ${done ? 'done' : ''} ${isNext ? 'next' : ''}">
        <div class="st-side left">${left.map(n => stNodeCard(kind, n)).join('')}</div>
        <div class="st-mid">
          ${hasMutex ? '<span class="st-mutex-line"></span>' : ''}
          <i class="st-dot ${done ? 'on' : (isNext ? 'next' : '')}"></i>
          <div class="st-lvname">Lv ${lv}${isNext ? (en ? ' · Next' : ' · 下一级') : ''}</div>
          <div class="st-picks">${done ? picked : (isNext ? (en ? 'Pick one' : '选一项') : (en ? 'Locked' : '未解锁'))}</div>
        </div>
        <div class="st-side right">${right.map(n => stNodeCard(kind, n)).join('')}</div>
        ${isNext ? `<div class="st-next-opts">${t.trunk.map(o => {
          const have = t.picks.filter(x => x === o.id).length;
          // 每个按钮都写明"要花多少经验"；不够时把"现有多少"也写出来，别让玩家猜为什么点不动
          const costLine = en ? `<span class="st-cost${canUp?'':' lack'}">${t.cost} XP${canUp?'':` · ${Math.floor(t.exp)} available, ${Math.ceil(t.cost-t.exp)} short`}</span>` : canUp
            ? `<span class="st-cost">花 ${t.cost} 点${t.expName}</span>`
            : `<span class="st-cost lack">花 ${t.cost} 点${t.expName} · 现有 ${Math.floor(t.exp)}（还差 ${Math.ceil(t.cost - t.exp)}）</span>`;
          const ico2 = o.icon ? `<img class="st-icon" src="assets/img/skills/${o.icon}.png" alt="" onerror="this.style.display='none'">` : '';
          return `<button class="st-opt ${canUp ? '' : 'lockedb'}" data-trunkup="${kind}:${o.id}" ${canUp ? '' : 'disabled'}>
            <b>${ico2}${o.name}</b>${have ? ` <span class="st-have">${en?'Picked ×':'已选 '}${have}</span>` : ''}<span>${o.desc}</span>${costLine}</button>`;
        }).join('')}</div>` : ''}
      </div>`;
    }
    const title = en ? ({combat:'Combat',gather:'Gathering',craft:'Crafting'})[kind] : t.name+'技能树';
    const help = en ? 'Pick the same upgrade again to stack it. Skills linked by a dashed line exclude each other. Forget the last skill in a branch to get half its XP back.' : '主干可以重复选，效果会叠加。红虚线连着的技能只能选一个。从分支末尾开始遗忘，能拿回一半经验。';
    const next = maxed ? '' : (en ? ` · Next ${t.cost} XP` : ` · 下一级 ${t.cost}`);
    return `<div class="modal-title"><b>${t.glyph} ${title}</b><span>Lv ${t.lv}/${t.max} · ${en?`${t.exp} XP`:`${t.expName} ${t.exp}`}${next}</span>${inlineHelp(help)}</div>
      <div class="st-scroll"><div class="st-tree">${rows}</div>
      <div class="modal-actions">${(() => {
        const ti = Game.trunkForgetInfo(kind);
        return ti.ok ? `<button class="mini-btn" data-trunkforget="${kind}">${en ? `Undo level ${ti.lv} · <span>${ti.optName}</span> (+${ti.gain} XP)` : `遗忘主干「${ti.optName}」第 ${ti.lv} 级 · 返还 ${ti.gain}`}</button>` : '';
      })()}<button id="st-back">${en?'Back':'返回'}</button><button id="modal-close">${en?'Close':'关闭'}</button></div></div>`;
  }
    function bindTree(m) {
      const refresh = (k,button) => {
        const scroller = m.querySelector('.st-scroll');
        const card = button.closest('[data-skill-node]');
        const y = scroller?.scrollTop || 0;
        const offset = card?.getBoundingClientRect().top;
        deps.showModal('skilltree', {kind:k});
        const target = m.querySelector('.st-scroll');
        if (!target) return;
        target.scrollTop = y;
        const next = card && m.querySelector(`[data-skill-node="${card.dataset.skillNode}"]`);
        if (next) target.scrollTop += next.getBoundingClientRect().top - offset;
      };
      m.querySelectorAll('[data-trunkup]').forEach(b => b.onclick = () => {
        const [k, o] = String(b.dataset.trunkup).split(':');
        const r = Game.skillUpTrunk(k, o);
        if (!r.ok) deps.addLog(r.reason, 'warn');
        refresh(k,b);
      });
      m.querySelectorAll('[data-nodelearn]').forEach(b => b.onclick = () => {
        const [k, id] = String(b.dataset.nodelearn).split(':');
        const r = Game.skillNodeLearn(k, id);
        if (!r.ok) deps.addLog(r.reason, 'warn');
        refresh(k,b);
      });
      m.querySelectorAll('[data-nodeforget]').forEach(b => b.onclick = () => {
        const [k, id] = String(b.dataset.nodeforget).split(':');
        const r = Game.skillNodeForget(k, id);
        if (!r.ok) deps.addLog(r.reason, 'warn');
        refresh(k,b);
      });
      // 主干遗忘：想换流派时把主干也退回去（只能从最末端退，返还一半）
      m.querySelectorAll('[data-trunkforget]').forEach(b => b.onclick = () => {
        const k = String(b.dataset.trunkforget);
        const r = Game.skillTrunkForget(k);
        if (!r.ok) deps.addLog(r.reason, 'warn');
        else try { deps.centerToast(`主干退到 ${r.lv} 级 · 返还 ${r.gain}`); } catch (e) {}
        refresh(k,b);
      });
      { const stb = m.querySelector('#st-back'); if (stb) stb.onclick = () => deps.showModal('skill'); }
    }
    return Object.freeze({bindTree,stNodeCard,skillTreeModal});
  }
  return Object.freeze({create});
})();
