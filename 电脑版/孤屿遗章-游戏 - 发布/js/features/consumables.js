/* consumables：业务规则的唯一实现；Game 保留调用接口与装配。 */
const ConsumableRules = (() => {
  function create(deps) {
    const gameState=deps.gameState;
    const chance=(...args)=>deps.chance(...args);
    const log=(...args)=>deps.log(...args);
    const change=(...args)=>deps.change(...args);
    const applyHarm=(...args)=>deps.applyHarm(...args);
    const restoreHealth=(...args)=>deps.restoreHealth(...args);
    const addMin=(...args)=>deps.addMin(...args);
    const maxStam=(...args)=>deps.maxStam(...args);
    const medHeal=(...args)=>deps.medHeal(...args);
    const itemUseCount=(...args)=>deps.itemUseCount(...args);
    const takeUseItem=(...args)=>deps.takeUseItem(...args);
    const hpMax=(...args)=>deps.hpMax(...args);
function consume(id,source=false) {
    const it = ITEMS[id];
    if (!it || itemUseCount(id,source)<1 || gameState.run.death || gameState.run.ending || gameState.run.stats.hp<=0) return;
    if (it.cat !== 'food' && it.cat !== 'drink' && !(it.food || it.water || it.curePoison || it.stopBleed)) { log('这个不能吃。', 'warn'); return; }
    if(!takeUseItem(id,source))return;
    const drink=it.cat==='drink'||/汤$/.test(it.name);
    log((drink?'你喝了':'你吃了')+it.name+'。', 'sys');
    applyFoodEffects(id);
    addMin(it.cat === 'drink' ? 1 : 5);
    change();
  }

// 食物和药品都只汇报这次实际补上的量。精神会影响体力上限，先算精神。
function gain(stat, cap, amount, label, notes) {
    if (!amount) return;
    const s=gameState.run.stats, before=s[stat];
    const delta=amount>0 ? Math.max(0,Math.min(amount,cap-before)) : Math.max(-before,amount);
    if (!delta) return;
    s[stat]=before+delta;
    notes.push(label+(delta>0?'+':'')+delta);
  }

function recover(it) {
    const {stats,statuses}=gameState.run;
    const notes=it.healthRestore ? restoreHealth(it,false) : [];
    if (it.heal) {
      const before=stats.hp;
      gain('hp',hpMax(),medHeal(it.heal),'生命',notes);
      if (stats.hp-before>it.heal) notes[notes.length-1]+='（药师加成）';
    }
    if (it.stopBleed && statuses.bleed>0) { statuses.bleed=0; notes.push('血止住了'); }
    if (it.curePoison && statuses.poison>0) { statuses.poison=0; notes.push('毒解了'); }
    gain('hunger',100,it.food,'饱食',notes);
    gain('thirst',100,it.water,'水分',notes);
    gain('spirit',100,it.spirit,'精神',notes);
    if (it.sta || it.spirit<0) {
      const cap=maxStam();
      if (it.spirit<0 && stats.stamina>cap) {
        stats.stamina=cap;
        notes.push('精神不足，体力上限降到 '+cap);
      }
      gain('stamina',cap,it.sta,'体力',notes);
    }
    return notes;
  }

function applyFoodEffects(id) {
    const it=ITEMS[id];
    if(['fish','meat'].includes(id) && chance(0.2)) { gameState.run.statuses.nauseaUntil=(gameState.run.tick||0)+720; log('反胃：12 小时内体力消耗 +50%。','warn'); }
    const notes=[];
    if (it.buffStat==='spirit') gain('spirit',100,it.buffVal,'精神',notes);
    else if (it.buffStat) {
      const r=gameState.run, hours=it.buffH||24;
      r.buffs=r.buffs||{};
      r.buffs[it.buffStat]={v:it.buffVal||0,until:(r.tick||0)+hours*60};
      notes.push((deps.BUFF_NAMES[it.buffStat]||'属性')+'+'+it.buffVal+'（'+hours+' 小时）');
    }
    if (it.negChance && chance(it.negChance)) {
      const r=gameState.run;
      if (it.negHp) {
        const loss=Math.min(it.negHp,Math.max(0,r.stats.hp-1));
        if (loss) { applyHarm(loss); log('这鱼吃得你直犯恶心，生命-'+loss+'。','danger'); }
      }
      if (it.negPoison) {
        r.statuses.poison=Math.max(r.statuses.poison,it.poisonHours||6);
        log('你中毒了，还要持续 '+r.statuses.poison+' 小时。','danger');
      }
    }
    notes.push(...recover(it));
    if (notes.length) log(notes.join('，')+'。','good');
  }

function useMed(id,source=false) {
    // ⚠️ 本局已经结束（死亡结算中）就不许再吃药：以前"回标题 → 继续上次游戏 → 吃口药又活了"
    //    等于死亡没代价（玩家反馈）。真正的复活只有结局画面那条 50 魂点的路。
    if (gameState.run.ending === 'D' || gameState.run.death || gameState.run.stats.hp <= 0) { log('这一局已经结束了。', 'warn'); return; }
    const it = ITEMS[id];
    if (!it || it.cat !== 'med' || itemUseCount(id,source)<1) return;
    if (id === 'tideVitalPill' || id === 'abyssBreathPill') {
      gameState.run.permUsed = gameState.run.permUsed || {};
      if(!takeUseItem(id,source))return;
      gameState.run.permUsed[id] = (gameState.run.permUsed[id] || 0) + 1;
      if (id === 'tideVitalPill') { gameState.run.stats.hp += 2; log('潮生丹生效：本局生命上限永久 +2。', 'good'); }
      else { gameState.run.stats.stamina = Math.min(maxStam(), gameState.run.stats.stamina + 3); log('渊息丹生效：本局体力上限永久 +3。', 'good'); }
      addMin(10); change(); return;
    }
    if (it.refugeProtection && !deps.refuge.canUseProtection()) {log('净水苔药剂用于地下聚落。','warn');return;}
    if(!takeUseItem(id,source))return;
    if (it.refugeProtection && deps.refuge.tolerate(it.refugeProtection)) log('药剂生效，可抵御 60 分钟黑雾。','good');
    const notes=recover(it);
    log('你用了'+it.name+(notes.length?'，'+notes.join('，'):'')+'。',notes.length?'good':'sys');
    change();
  }
    return Object.freeze({consume,applyFoodEffects,useMed,recover});
  }
  return Object.freeze({create});
})();
