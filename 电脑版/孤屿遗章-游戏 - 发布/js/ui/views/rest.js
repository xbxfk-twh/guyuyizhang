/* rest：只读游戏查询并发送操作，拥有本功能的视图实现。 */
const RestView = (() => {
  function create(deps) {
    const S=(...args)=>deps.S(...args);
function raidNote({raid}) {
    if (!raid) return '';
    const parts=[raid.story?'狼群来袭':'夜袭 '+Math.round(raid.raid*100)+'%'];
    if (raid.guarded) parts.push('豁耳犬守营');
    if (raid.winter && !raid.story) parts.push('冬季翻倍');
    return ' · '+parts.join(' · ');
  }
  function watchInfo(f){
    const r=f?.night;
    if(!r)return '';
    const wake=[];
    if(r.relief)wake.push('惊惧 −'+r.relief);
    if(r.useFire)wake.push('火会烧到天亮');
    if(r.staminaLoss)wake.push('噩梦让你少回 '+r.staminaLoss+' 体力');
    return wake.length?'<br>'+wake.join(' · '):'';
  }
  function sleepGains(st,forecast) {
    const spirit=Math.max(0,Math.min(forecast.sp,100-st.stats.spirit));
    const changes=[];
    if (forecast.sta) changes.push('体力+'+forecast.sta);
    if (spirit) changes.push('精神+'+spirit);
    changes.push('预计生命 '+forecast.hpNow+' → '+forecast.hpAfter);
    return changes.join(' · ')+watchInfo(forecast);
  }
  function wakeInfo(f) {
    return '醒来约 '+f.endClock+' · 饱食 '+f.hungerAfter+' · 水分 '+f.thirstAfter;
  }
function sleepModal() {
    const st = S();
    const lodging=Game.refugeBed?.();
    const wu = st.scene==='camp' && st.day >= Game.raidDay();   // 守夜在第一次夜袭那天解锁（简单14/普通12/困难10/传奇7）
    const r = sleepRec();
    const nr = napRec();
    const risk=raidNote(r), shortRisk=raidNote(nr);
    const sharedRisk=risk===shortRisk?risk:'';
    const watchHint=wu && r.raid?.story
      ? (Game.sleepForecast('watch').coversNight?'你守着营地，狼就不敢靠近。':'现在守不到半夜，天黑再来吧。') : '';
    // 作者 2026-09-21：会掉血就明确提示 —— 只写个小小的"生命-14"，玩家根本不会注意
    const tips = [];
    if (r.hp < 0) tips.push('现在睡整觉会掉血。先吃饱、喝足，等到晚上再睡。');
    if (r.debuffHp > 0) {
      const conditions = [st.statuses.infection && '感染', r.poisonTicks && '中毒', r.bleedTicks && '流血'].filter(Boolean);
      const care = [st.statuses.infection && '用草药膏治感染', r.poisonTicks && '服解毒剂', r.bleedTicks && '用绷带止血'].filter(Boolean);
      tips.push(`<b>${conditions.join('、')}会让你在睡梦中掉血。睡满 ${r.hours} 小时预计损失 ${r.debuffHp} 点生命。</b><br>建议先${care.join('、')}。`);
    } else if (Game.healthValue()<40) tips.push('健康低于 40，有感染风险。建议先处理伤口。');
    if (r.starveRisk || r.lowOnWake) {
      const low = [];
      if (r.hungerAfter < 20) low.push('饱食 '+r.hungerAfter);
      if (r.thirstAfter < 20) low.push('水分 '+r.thirstAfter);
      tips.push(`睡到 ${r.endClock}，${low.join('、')}。${r.starveRisk?'降到 0 后会掉血，先补充再睡。':'睡前记得补充。'}`);
    }
    return `<div class="modal-title">${lodging ? Locale.text(lodging.name)+' · '+Locale.text('借宿')+(lodging.heated?(Locale.current()==='en'?' · Heated':' · 已供暖'):'') : '睡眠方式'}${sharedRisk}</div>
      ${tips.length ? `<div class="sleep-warn">${tips.join('<br>')}</div>` : ''}
      <div class="modal-actions">
        <button data-sleep="nap" class="${nr.hpAfter<nr.hpNow?'danger-btn':''}">😴 小睡一会 · 2小时${sharedRisk?'':shortRisk}<br><small>${sleepGains(st,nr)}<br>${wakeInfo(nr)}</small></button>
        <button data-sleep="normal" class="${r.hpAfter<r.hpNow?'danger-btn':''}">🌙 ${r.raid?.story?'睡一觉':'安稳睡觉'} · ${r.hours}小时${sharedRisk?'':risk}<br><small>${sleepGains(st,r)}<br>${wakeInfo(r)}</small></button>
        ${wu ? `<button data-sleep="watch">🔥 ${watchHint?'守夜 · 8小时':'守夜 · 防备夜袭'}${watchHint?'<br><small>'+watchHint+'</small>':''}<small>${watchInfo(Game.sleepForecast('watch'))}</small></button>` : ''}
      </div>`;
  }

function napRec() {
    return Game.sleepForecast('nap') || { sta:0, hp:0, sp:1, hours:2, endClock:'--:--', hungerAfter:0, thirstAfter:0, hpNow:0, hpAfter:0, starveRisk:false };
  }

function sleepRec() {
    // 公式只有 game.js 的 sleepMath 一份，这里不再抄一遍（抄的那份和真实恢复会差一两点）
    const f = Game.sleepForecast('normal');
    return f || { sta:0, hp:0, sp:5, hours:8, endClock:'--:--', hungerAfter:0, thirstAfter:0, hpNow:0, hpAfter:0, starveRisk:false };
  }

function bedDesc() { const r = sleepRec(); return `睡 ${r.hours} 小时 · ${sleepGains(S(),r)}`; }
    function bindSleep(m) {
      m.querySelectorAll('[data-sleep]').forEach(b => b.onclick = () => {
        const k = b.dataset.sleep;
        deps.closeModal();
        if (k === 'watch' && !CoopSession.active()) { Game.sleep(k); return; }          // 守夜是清醒的，不放睡觉动画
        const lbl = { nap:'小睡 2 小时', normal:'安稳睡觉 8 小时' }[k] || '睡觉';
        const hours=k==='watch'?8:Game.sleepForecast(k)?.hours;
        if (k==='watch') {deps.withAnimation('rest','守夜',()=>Game.sleep(k),'rest',hours*60);return;}
        deps.withAnimation('sleep', lbl, () => Game.sleep(k), k==='nap'?'sleep_nap':'sleep_night',hours*60);
      });
    }
    return Object.freeze({bindSleep,sleepModal,napRec,sleepRec,bedDesc});
  }
  return Object.freeze({create});
})();
