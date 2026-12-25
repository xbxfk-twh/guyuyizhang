/* endings：业务规则的唯一实现；Game 保留调用接口与装配。 */
const EndingRules = (() => {
  function create(deps) {
    const gameState=deps.gameState;
    const persistPair=(...args)=>deps.persistPair(...args);
    const log=(...args)=>deps.log(...args);
    const change=(...args)=>deps.change(...args);
    const invCount=(...args)=>deps.invCount(...args);
    const hasItem=(...args)=>deps.hasItem(...args);
    const save=(...args)=>deps.save(...args);
    const showOverlay=(...args)=>deps.showOverlay(...args);
    const diaryAdd=(...args)=>deps.diaryAdd(...args);
    const unlockChallenges=(...args)=>deps.unlockChallenges(...args);
    const metaState=(...args)=>deps.metaState(...args);
    const achUnlock=(...args)=>deps.achUnlock(...args);
    const metaSettle=(...args)=>deps.metaSettle(...args);
function checkEndingActions() {
    const acts = [];
    if (gameState.run.ending || gameState.run.difficulty==='nightmare') return acts;
    if (gameState.run.scene === 'camp') {
      const dock = BUILDING_CHAINS.dock[gameState.run.buildings.dock];
      if (dock.boat === 'ocean' && hasItem('seachart') && invCount('supplybox') >= 3 && !gameState.run.flags.ended_A) acts.push({ id:'endA', name:'扬帆远航（结局·归乡）', desc:'远洋船、海图、三箱补给都已备齐。是时候回家了。' });
      // 岛主结局：作者 2026-09-22 要求加难度 —— 盐镇声望从 2 提到 **4**（声望上限同时 3→5）。
      // 声望来源是告示板 c2~c5 四条委托各 +1，所以「声望 4」= 四条委托全部完成，
      // 不再是刷两条就能拿结局。
      if (gameState.run.flags['boss_pirateBoss'] && gameState.run.fame >= 4 && gameState.run.buildings.wall >= 3 && !gameState.run.flags.ended_B) acts.push({ id:'endB', name:'召集岛民（结局·岛主）', desc:'你打败了海盗头目，岛上也有了石墙。盐镇的乡亲托你召集大伙儿，商量今后怎么在岛上过日子。' });
    }
    // 山顶祭坛仪式不再是结局（章节目标）：不在这里按「结局」列出，也不进结算流程。
    // 仪式照旧触发（山顶祭坛点位 / 右下角章节目标按钮），由 doPeakRitual 处理，只发一次 50 魂点。
    if (deps.story.canChooseLighthouse()) {
      acts.push({id:'endS', name:'重启灯塔', desc:'重新点亮航灯，给海上的人指路。公主的侍卫会来找你。选定后不能更改。', confirm:true});
      acts.push({id:'endS2', name:'封存灯塔', desc:'关掉灯塔，第二章到此结束。你仍可以继续探索，但不能再点亮灯塔。', confirm:true});
    }
    // 已达成、这一局还没结算的结局 → 给"看结算画面"的入口。
    // ⚠️ 以前缺的正是这一步：settleEnding() 全项目没有任何界面调用，
    //    玩家点了「祭坛仪式（结局·秘辛）」只写一行日志，结算画面与结算文字永远看不到。
    // ⛔ 一个存档只认一个结算结局（作者 2026-09-18 定）。收尾之后**不再列出**其余的「结算」按钮：
    //    作者 2026-09-23 反馈"结局按钮貌似只消失一个，其他还是不能取消" ——
    //    老做法是把它们留着、标成「本局已收尾」，本意是"藏起来玩家会以为坏了"，
    //    但实际效果是打完几个结局之后，右下角常年挂着两个点了只会弹"请开新的一局"的按钮。
    //    ⚠️ 只藏「结算」，**不动「达成」**：其他结局照样能达成（照进日记与成就），
    //       那条路径由上面的 endX 分支和 askSettleEnding 里的说明负责交代原因，界面不会静默失败。
    const lockKey = gameState.run.flags.settledEnding;
    for (const [key, id] of [['A','endA'], ['B','endB'], ['S','endS'], ['S2','endS2']]) {
      if (gameState.run.flags['ended_' + key] && !gameState.run.flags['settled_' + key]) {
        if (lockKey) continue;   // 本存档已收尾 → 这个按钮点了什么也做不了，直接不列
        const nm = (ENDINGS[key] || {}).name || key;
        acts.push({ id:'settle_' + id, name:`结算 · 结局「${nm}」`, desc:'观看结局，领取魂点。看完后仍能留在岛上。' });
      }
    }
    return acts;
  }

function settlementHint() {
    const settled=gameState.run.flags.settledEnding;
    return settled ? `本局已结算《${(ENDINGS[settled] || {}).name || settled}》。每个存档只能结算一次。新结局仍会记入日记和成就。` : '想看结局时，打开「装备 → 属性」，在页面顶部选「结算」。';
  }

function doEnding(id) {
    if(gameState.run.difficulty==='nightmare') return {ok:false,reason:'想从噩梦里醒来，得打败噩梦之源。'};
    const lighthouse = id === 'endS' || id === 'endS2';
    if (lighthouse && !deps.story.canChooseLighthouse()) return {ok:false, reason:'灯塔的选择已经定了。'};
    // 兼容旧调用：C 已改为章节目标，任何遗留入口都统一走祭坛逻辑，不能再进入结局结算。
    if (id === 'endC') return doPeakRitual();
    if (id === 'endA') {
      if (gameState.run.flags['ended_A']) { log('船和补给都齐了，随时可以回家。', 'sys'); return; }
      gameState.run.flags['ended_A'] = 1;
      log(`归乡的船准备好了。（${settlementHint()}）`, 'good');
      diaryAdd('海图摊开在船头。我用手指沿着航线走了一遍，尽头就是家。');
    } else if (id === 'endB') {
      if (gameState.run.flags['ended_B']) { log('岛上的灯火已经亮起。', 'sys'); return; }
      gameState.run.flags['ended_B'] = 1;
      log(`大伙儿推举你当岛主。（${settlementHint()}）`, 'good');
      diaryAdd('今天有人敲我的门，问新来的那一家把房子盖在哪儿好。这还是头一回有人叫我岛主。');
    } else if (id === 'endS') {
      gameState.run.flags['ended_S'] = 1;
      achUnlock('lighthouse');
      log('灯塔亮了。石门旁的人鱼提着巡灯向你游来。', 'good');
      diaryAdd('灯塔亮了。海上的人还能循着光回来。');
    } else if (id === 'endS2') {
      gameState.run.flags['ended_S2'] = 1;
      achUnlock('abyssal');
      log('你封住了灯塔的供能口。最后一盏灯熄了。', 'good');
      diaryAdd('旧城的灯熄了。石门后的幸存者还在等消息。');
    }
    save();
    change();
    unlockChallenges();
    if (id === 'endS') deps.story.interact('escort');
    else if (id === 'endS2') showSealedEnding();
    else askSettleEnding(id);
    return { ok:true, key: String(id).replace('end', '') };
  }

function showSealedEnding() {
    const {line, sealedLighthouse} = StoryScenes;
    const choices = [];
    if (!gameState.run.flags.settledEnding) {
      choices.push({label:line('结算此局', 'Settle this journey'), ok:() => confirmSettleEnding('endS2')});
    }
    choices.push({label:line('继续探索', 'Keep exploring')});
    showOverlay({cinematic:sealedLighthouse(ENDINGS.S2.img), choices});
  }

function doPeakRitual() {
    if (gameState.run.flags.ended_C) {
      log('祭坛上的石板还亮着。你已经在这里举行过仪式了。', 'sys');
      return { ok:false, reason:'祭坛仪式已经完成过了。' };
    }
    if (!hasItem('relic') || invCount('slate') < 3 || !hasItem('dragonbone')) {
      log('祭坛上要放一件遗物、三块石板和一根龙骨。', 'warn');
      return { ok:false, reason:'材料不足：需要遗物 + 石板×3 + 龙骨。' };
    }
    // 局内完成标记与账号魂点必须一起落盘；任一写入失败就整体回滚，避免刷新后反复领 50 魂点。
    const next = JSON.parse(JSON.stringify(gameState.run));
    const meta = JSON.parse(JSON.stringify(metaState()));
    next.flags = next.flags || {};
    next.flags.ended_C = 1;
    next.atlantis = next.atlantis || { unlocked:1, visited:0, camp:{ furniture:{}, buildings:{} }, quest:0 };
    next.atlantis.unlocked = 1;
    next.diary = next.diary || [];
    next.diary.push({ day:next.day, line:'石板拼出了旧哨站的航路。山顶的传送石通向亚克兰蒂斯。' });
    // 日出回溯也必须保留这个已发放账号奖励的标记，否则死亡后可重复领取。
    const cp = next.dawnCheckpoint && next.dawnCheckpoint.state;
    if (cp && cp.day === next.day) {
      cp.flags = cp.flags || {};
      cp.flags.ended_C = 1;
      cp.atlantis = cp.atlantis || { unlocked:1, visited:0, camp:{ furniture:{}, buildings:{} }, quest:0 };
      cp.atlantis.unlocked = 1;
      next._snap = next._snap || {};
      next._snap.day = JSON.parse(JSON.stringify(cp));
    }
    meta.soul = (meta.soul || 0) + 50;
    const result = persistPair(next, meta, false);
    if (!result.ok) return result;
    log('石板上连成了一条通往亚克兰蒂斯的航路。祭坛旁出现了传送石。完成本章目标，获得 50 魂点。', 'good');
    change();
    return { ok:true, soul: 50 };
  }

function askSettleEnding(id) {
    const key = String(id).replace('end', '');
    const end = ENDINGS[key] || {};
    const name = end.name || key;
    const lockKey = gameState.run.flags.settledEnding;
    if (lockKey && lockKey !== key) {
      const lockName = (ENDINGS[lockKey] || {}).name || lockKey;
      showOverlay({
        title: '结局达成 · ' + name,
        text: `你已经用《${lockName}》结算过了。新达成的《${name}》会记入日记和成就。\n\n每个存档只能结算一次，复活后也一样。想换个结局结算，需要新开一局。`,
        choices: [ { label:'知道了', ok: () => {} } ],
      });
      return;
    }
    showOverlay({
      title: '结局达成 · ' + name,
      text: `现在就看《${name}》的结局吗？看完可以选「留在岛上」继续玩。\n\n也可以先去探索，等想看时再到「装备 → 属性」里结算。`,
      choices: [
        { label:'观看结算画面', hint:'查看结算详情', ok: () => { confirmSettleEnding(id); } },
        { label:'继续探索', hint:'先接着玩，之后再结算', ok: () => { log(`《${name}》已达成，稍后可以到「装备 → 属性」结算。`, 'sys'); } },
      ],
    });
  }

function confirmSettleEnding(id) {
    const key = String(id).replace('end', '');
    const end = ENDINGS[key] || {};
    const name = end.name || key;
    showOverlay({
      title: '结算前确认 · ' + name,
      text: `确定用《${name}》结算本局，领取魂点吗？\n\n每个存档只能结算一次。之后仍能继续探索，解锁其他结局和成就。`,
      choices: [
        { label:'确定结算', hint:'本存档只结算一次', ok: () => { settleEnding(id); } },
        { label:'再想想', hint:'先接着玩', ok: () => { log(`《${name}》先不结算。稍后可以到「装备 → 属性」再选。`, 'sys'); } },
      ],
    });
  }

function settleEnding(id) {
    const key = String(id).replace('end', '');
    if (!gameState.run.flags['ended_' + key]) return { ok:false, reason:'该结局尚未达成。' };
    const lockKey = gameState.run.flags.settledEnding;
    if (lockKey && lockKey !== key) {
      const lockName = (ENDINGS[lockKey] || {}).name || lockKey;
      return { ok:false, reason:`本局已经用《${lockName}》结算过了。每个存档只能结算一次。` };
    }
    gameState.run.flags['settled_' + key] = 1;   // 同一结局只结算一次（防"结算→留在岛上→再结算"刷魂点）
    gameState.run.flags.settledEnding = key;     // 本存档的唯一定局：此后不再结算别的结局
    gameState.run.ending = key;
    save();
    const ms = metaSettle();
    if (ms) log(`本局获得 ${ms.gain} 魂点，已记入《历代遗章》。`, 'good');
    if (deps.callbacks.onEnding) deps.callbacks.onEnding(gameState.run.ending, '');
    return { ok:true };
  }

function resIds() { return Object.keys(ITEMS).filter(k => !ITEMS[k].retired && ['mat','special','bp','seed'].includes(ITEMS[k].cat)); }

function monIds() { return Object.keys(ENEMIES).filter(k => !ENEMIES[k].noDex && (!ENEMIES[k].nightmare || (gameState.run && ['nightmare','dev'].includes(gameState.run.difficulty)))); }

function collection() {
    const mm = metaState();
    const seen = (gameState.run && gameState.run.seen) || {};   // 主界面（没有存档）也要能看账号图鉴
    const seenItems = mm.seenItems || {}, seenMon = mm.seenMon || {};
    return {
      res: resIds().filter(k => seen[k] || seenItems[k]).length,
      resTotal: resIds().length,
      mon: monIds().filter(k => seen['mon_' + k] || seenMon[k]).length,
      monTotal: monIds().length,
    };
  }
    return Object.freeze({checkEndingActions,doEnding,doPeakRitual,askSettleEnding,confirmSettleEnding,settleEnding,resIds,monIds,collection});
  }
  return Object.freeze({create});
})();
