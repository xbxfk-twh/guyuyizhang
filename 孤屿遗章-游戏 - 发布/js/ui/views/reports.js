/* reports：只读游戏查询并发送操作，拥有本功能的视图实现。 */
const ReportView = (() => {
  function create(deps) {
    const S=(...args)=>deps.S(...args);
function dailyReportModal() {
    const st = S() || {};
    const rep = st.dailyReport || null;
    if (!rep) {
      return `<div class="modal-title">第 ${st.day || '?'} 天 · 晨报</div>
        <div class="overlay-text">今天没有什么新消息。</div>
        <div class="modal-actions"><button id="modal-close">知 道 了</button></div>`;
    }
    let html = `<div class="modal-title">第 ${rep.day} 天 · 晨报</div>`;
    // —— 牧场 ——
    const r = rep.ranch;
    if (r) {
      html += '<div class="help-list">';
      const line = (b, span) => `<div class="help-item"><b>${b}</b><span>${span}</span></div>`;
      html += line('牧场', `羊 ${r.pen} 只 · 鸡 ${r.coop} 只` + (r.autoFeed ? '（自动喂食：开）' : '（自动喂食：<b>关</b>）'));
      if (r.hayUsed || r.wool) html += line('羊圈', `吃干草 ${r.hayUsed || 0} · 产羊毛 <b>+${r.wool || 0}</b>`);
      if (r.wheatUsed || r.egg) html += line('鸡舍', `吃小麦 ${r.wheatUsed || 0} · 产鸡蛋 <b>+${r.egg || 0}</b>`);
      if (r.grown) html += line('成长', `小鸡长成了母鸡 ×${r.grown}`);
      if (r.meat) html += line('寿终', `留下兽肉 ×${r.meat}`);
      if (r.lackHay) html += line('⚠ 干草不足', `<b>${r.lackHay}</b> 只羊今天没吃上，没产毛（羊不会饿死，补上干草即可）`);
      if (r.lackWheat) html += line('⚠ 小麦不足', `<b>${r.lackWheat}</b> 只鸡今天没吃上，没下蛋（鸡不会饿死，补上小麦即可）`);
      if (!r.parts.length && !r.lackHay && !r.lackWheat) html += line('产出', '今天牧场没有变化。');
      html += '</div>';
    } else {
      html += `<div class="overlay-text">还没有鸡舍 / 羊圈。</div>`;
    }
    // —— 陷阱 ——
    const tp = rep.trap;
    html += '<div class="help-list" style="margin-top:8px">';
    if (!tp) {
      html += `<div class="help-item"><b>草地陷阱</b><span>没布陷阱。用「陷阱」道具去草地布一个，次日起每天清晨会汇报。</span></div>`;
    } else if (tp.waiting) {
      html += `<div class="help-item"><b>草地陷阱</b><span>陷阱已布好（${tp.placed} 处），明早再来看看。</span></div>`;
    } else if (tp.caught && !tp.done) {
      html += `<div class="help-item"><b>草地陷阱 · 有收获！</b><span>你拨开草丛，一只羊羔正咩咩叫，腿上缠着绳子。</span></div>`;
    } else if (tp.done) {
      html += `<div class="help-item"><b>草地陷阱</b><span>${Locale.current()==='en'?'Lamb collected. Traps left: '+(st.traps?.placed||0):'羊羔已带回。草地上还剩 '+(st.traps?.placed||0)+' 处陷阱。'}</span></div>`;
    } else {
      html += `<div class="help-item"><b>草地陷阱</b><span>还没被触发（共 ${tp.placed} 处），明天再来看看。</span></div>`;
    }
    html += '</div>';
    // 按钮：抢到羊羔时给两个选择，否则"知道了"
    const btns = (tp && tp.caught && !tp.done)
      ? `<button data-dailytrap="kill">取肉<span class="choice-hint">收获兽肉×2、兽皮×1</span></button><button data-dailytrap="pen">放回羊圈<span class="choice-hint">羊圈未满就能留下它</span></button>`
      : `<button id="modal-close">知 道 了</button>`;
    return html + `<div class="modal-actions">${btns}</div>`;
  }

function winterModal() {
    const st = S();
    return `<div class="modal-title">❄ 冬季来临 · 第 ${st.day} 天</div>
      <div class="help-list">
        <div class="help-item"><b>河面结冰了</b><span>河畔每天能采雪 3 次。回到篝火旁选「烧雪水」，2 份积雪和 1 份木材能烧出 1 份淡水。</span></div>
        <div class="help-item"><b>出门前看看体温</b><span>打开「状态」看体温。换衣缓冲结束后，体温还在 35.5℃ 或以下，<strong>${Locale.current()==='en'?' −5 HP per hour':'每小时 -5 生命'}</strong>。回营地后，房子和火堆都能帮你取暖。</span></div>
        <div class="help-item"><b>趁天晴多囤一点</b><span>冬天采集的收成只剩六成，下雪时还会更少。采雪不受降雪影响。兽皮能卖个好价钱。</span></div>
        <div class="help-item"><b>睡前先处理伤口</b><span>睡着了也会流血，中毒也不会停。先止血、解毒，再过夜。</span></div>
      </div>
      <div class="modal-actions"><button id="winter-go">去河畔采雪</button><button id="modal-close">知道了</button></div>`;
  }
    return Object.freeze({dailyReportModal,winterModal});
  }
  return Object.freeze({create});
})();
