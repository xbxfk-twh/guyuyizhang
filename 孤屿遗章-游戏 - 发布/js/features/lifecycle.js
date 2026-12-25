/* lifecycle：业务规则的唯一实现；Game 保留调用接口与装配。 */
const RunLifecycle = (() => {
  function create(deps) {
    const gameState=deps.gameState;
    const persistPair=(...args)=>deps.persistPair(...args);
    const log=(...args)=>deps.log(...args);
    const change=(...args)=>deps.change(...args);
    const invCount=(...args)=>deps.invCount(...args);
    const removeItem=(...args)=>deps.removeItem(...args);
    const giveStart=(...args)=>deps.giveStart(...args);
    const ckGet=(...args)=>deps.ckGet(...args);
    const maxStam=(...args)=>deps.maxStam(...args);
    const diaryAdd=(...args)=>deps.diaryAdd(...args);
    const difficultyUnlocked=(...args)=>deps.difficultyUnlocked(...args);
    const identityUnlocked=(...args)=>deps.identityUnlocked(...args);
    const metaState=(...args)=>deps.metaState(...args);
    const metaBonus=(...args)=>deps.metaBonus(...args);
    const ensureRunId=(...args)=>deps.ensureRunId(...args);
    const rememberSettledRun=(...args)=>deps.rememberSettledRun(...args);
    const metaSettle=(...args)=>deps.metaSettle(...args);
    const validSave=(...args)=>deps.validSave(...args);
const RESCUE_KEY = 'guyuyizhang_rescue';

// 只有确认本地和已挂载的存档介质没有旧旅程，才可省去备份选择。
function emptyJourney() {
    try {
      const account = metaState();
      if (gameState.run || account.slots?.some(Boolean) || account.runs>0 || account.soul>0 || account.extraSlotUnlocked) return false;
      const keys = ['save','save_bak','save_corrupt','meta_corrupt','rescue','write_journal','alternate_save','rev','savedAt'];
      return !keys.some(k=>deps.storage.getItem('guyuyizhang_'+k)!=null) && !ckGet(deps.CK.save);
    } catch { return false; }
  }

function prepareRescue() {
    const primary = deps.storage.getItem('guyuyizhang_save');
    if (!primary) return null;
    const run = JSON.parse(primary);
    if (!validSave(run)) throw Error('当前存档无法读取');
    const before = deps.storage.getItem(RESCUE_KEY);
    const prior = before ? JSON.parse(before) : null;
    const next = {at:Date.now(), day:run.day, identity:run.identity, save:primary};
    const previous = prior?.save === primary ? prior.previous : prior;
    if (previous?.save) {
      const {at,day,identity,save} = previous;
      next.previous = {at,day,identity,save};
    }
    return {primary,before,next:JSON.stringify(next)};
  }

function rescueInfo() {
    try { const st = JSON.parse(deps.storage.getItem(RESCUE_KEY) || 'null'); return st?.save ? st : null; } catch { return null; }
  }

function originalSave() {
    const archived = deps.storage.getItem('guyuyizhang_save_corrupt');
    if (archived) return archived;
    const main = deps.storage.getItem('guyuyizhang_save');
    if (!main) return null;
    try { return validSave(JSON.parse(main)) ? null : main; }
    catch { return main; }
  }

function scanLocalSaves() {
    const out = [];
    const add = (src, label, raw, atHint) => {
      if (!raw) return;
      let j = null; try { j = JSON.parse(raw); } catch (e) { return; }
      if (!validSave(j)) return;
      out.push({ src, label, day: j.day, identity: j.identity, at: atHint || 0, size: String(raw).length });
    };
    add('main', '现在玩的这一局', deps.storage.getItem('guyuyizhang_save'), parseInt(deps.storage.getItem('guyuyizhang_savedAt') || '0', 10) || 0);
    const rs = rescueInfo();
    if (rs) add('rescue', '开新局前的存档', rs.save, rs.at);
    if (rs?.previous) add('rescuePrevious', '更早的那一局', rs.previous.save, rs.previous.at);
    const original = originalSave();
    add('corrupt', '恢复前的存档', original, 0);
    if (original && !out.some(entry => entry.src === 'corrupt')) {
      out.push({src:'corrupt', label:'恢复前的存档', rawOnly:true, at:0});
    }
    try{const other=JSON.parse(deps.storage.getItem('guyuyizhang_alternate_save')||'null');if(other)add('alternate','本机与云端冲突时保留的另一份进度',other.guyuyizhang_save,0);}catch(e){}
    add('bak', '上次保存的进度', deps.storage.getItem('guyuyizhang_save_bak'),
      (function () { try { return parseInt(deps.storage.getItem('guyuyizhang_savedAt') || '0', 10) || 0; } catch (e) { return 0; } })());
    try { const ck = ckGet(deps.CK.save); if (ck && ck !== deps.storage.getItem('guyuyizhang_save')) add('cookie', '本机备用存档', ck, parseInt(ckGet(deps.CK.saveAt) || '0', 10) || 0); } catch (e) {}
    const m = metaState();
    (m.slots || []).forEach((sl, i) => { if (sl && sl.data) add('slot' + i, `备份槽 ${i + 1}`, JSON.stringify(sl.data), 0); });
    return out.sort((a, b) => (b.at || 0) - (a.at || 0));
  }

function restoreLocalSave(src) {
    let raw = '';
    if (src === 'main') raw = deps.storage.getItem('guyuyizhang_save');
    else if (src === 'bak') raw = deps.storage.getItem('guyuyizhang_save_bak');
    else if (src === 'cookie') { try { raw = ckGet(deps.CK.save); } catch (e) {} }
    else if (src === 'rescue' || src === 'rescuePrevious') {
      const rs = rescueInfo();
      raw = (src === 'rescue' ? rs?.save : rs?.previous?.save) || '';
    }
    else if (src === 'corrupt') raw = originalSave();
    else if (src === 'alternate') { try{raw=JSON.parse(deps.storage.getItem('guyuyizhang_alternate_save')||'null')?.guyuyizhang_save;}catch(e){} }
    else if (/^slot\d$/.test(String(src))) {
      const i = parseInt(String(src).slice(4), 10);
      const m = metaState(); const sl = m.slots && m.slots[i];
      if (!sl || !sl.data) return { ok:false, reason:'这个备份槽是空的' };
      raw = JSON.stringify(sl.data);
    }
    if (!raw) return { ok:false, reason:'没找到这份备份。' };
    let j = null; try { j = JSON.parse(raw); } catch (e) { return { ok:false, reason:'这份备份打不开。' }; }
    if (!validSave(j)) return { ok:false, reason:'这份备份缺了一部分。' };
    const nextM = JSON.parse(JSON.stringify(metaState()));
    rememberSettledRun(gameState.run, nextM);
    ensureRunId(j, nextM);
    const result = persistPair(j, nextM, true);
    return result.ok ? {ok:true,day:j.day,identity:j.identity} : result;
  }

function checkpointState() {
    const state = {};
    for (const key of Object.keys(gameState.run)) {
      if (key[0] === '_' || ['dawnCheckpoint','combat','death','ending'].includes(key)) continue;
      state[key] = gameState.run[key];
    }
    return JSON.parse(JSON.stringify(state));
  }

function snapshot(kind) {
    const state = checkpointState();
    gameState.run._snap = gameState.run._snap || {};
    gameState.run._snap[kind] = state;
    if (kind === 'day' && state.stats.hp > 0) {
      const {log, diary, ...dawn} = state;
      gameState.run.dawnCheckpoint = {version:1,state:dawn,diaryLength:diary.length};
    }
  }

function reviveInfo() {
    if (!gameState.run || gameState.run.difficulty === 'legend') return {ok:false, reason:'传奇难度无法回溯。'};
    const point = gameState.run.dawnCheckpoint;
    const state = (point && point.version === 1 && point.state) || (gameState.run._snap && gameState.run._snap.day);
    if (!state || !state.stats || state.stats.hp <= 0 || !state.inv || state.day !== gameState.run.day)
      return {ok:false, reason:'今天还没有日出记录。下次天亮时会自动记下进度。也可以先读一份备份。'};
    if (metaState().soul < 50) return {ok:false, reason:'魂点不足（需 50 魂点）。'};
    return {ok:true, state};
  }

function newGame(identity, difficulty) {
    if (!DIFFICULTIES[difficulty] || !IDENTITIES[identity]) return {ok:false,reason:'重新选一下职业和难度吧。'};
    if (!identityUnlocked(identity)) return {ok:false,reason:'请先用 100 魂点永久解锁该角色。'};
    if (!difficultyUnlocked(difficulty)) return {ok:false,reason:'先用「幸存者」难度通关一次。'};
    let rescue, revision;
    try {
      rescue = prepareRescue();
      revision = parseInt(deps.storage.getItem('guyuyizhang_rev') || '0', 10) || 0;
    } catch {
      return {ok:false,reason:'这次没能备份，上一局仍然保留着。先恢复或导出进度，再开新局。'};
    }
    const meta = JSON.parse(JSON.stringify(metaState()));
    const next = {
      v:1, identity, difficulty, balanceMigrationVersion:1,
      _runId: 'run-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2),
      day:1, minute:8*60, tick:0, weather:'sun', weatherRolled:true,
      stats:{ hp:100, health:100, stamina: 100 + (DIFFICULTIES[difficulty].stamina || 0), hunger:100, thirst:100, spirit:100 },      statuses:{ bleed:0, poison:0, cold:false, fear:0 },
      storageChainVersion:2, inv:{}, capacity:15, foodExp:{}, foodBatches:{}, furnPending:{}, pendingLootBatches:[], relics:[], relicSlots:0, relicEquip:[null,null,null], dur:{}, toolDurs:{}, toolMaxDurs:{}, tut:null, equipIdx:{weapon:0, weapon2:0, armor:0, cloth:0, accessory:0}, weaponNames:{},
      equipment:{ weapon:null, weapon2:null, armor:null, cloth:null, accessory:null },
      buildings:{ house:difficulty === 'legend' ? -1 : 0, fire:difficulty === 'legend' ? -1 : 0, cellar:-1, storage:difficulty === 'legend' ? -1 : 0, wall:0, watch:0, dock:0, farm:0 },
      furniture:{}, rainWater:0, hiveHoney:0, lottery:{meter:0,day:0,uses:0}, permMade:{}, permUsed:{}, training:{run:0,lift:0,lastDay:0}, crops:[], farmBasePlots:1, farmExt:0, coopExt:0, migCombat2:1,
      tree:{ gather:{}, craft:{}, combat:{} }, skillPicks:{ gather:[], craft:[], combat:[] },
      scene:'camp', zone:null, weatherWarned:null, skill:{ craft:0, gather:0, combat:0 }, toolkit:[null, null, null],
      laochao:{ nextVisit:5, arrived:false, arrivedDay:0, done:{}, accepted:{} },
      fame:0,
      exp:{ gather:0, craft:0, combat:0 },
      flags:{}, diary:[], diaryReadCount:0, log:[], seen:{},   // tailorGift 是顶层字段（见 newGame 尾部）：新局不赠送裁缝台
      pointUses:{}, killCount:{}, sold:{}, hpLostTotal:0,
      livestock:{ pen:[], coop:[], autoFeed:true }, traps:{ placed:0 },
      death:null, ending:null, combat:null, pistolCalibrated:false,
     settings:{ roadAmbush:true },   // 赶路遇袭（危险度≥3 的区域会被狼/熊拦路）；玩家可在设置里关掉
     bookFocus:'', cellar:{items:[]}, learnedBlueprints:{}, blueprintKnowledgeVersion:1, satchelPref:{ food:'', drink:'' }, satchelChoices:{food:[],drink:[],blocked:[]},   // 食之包自动进食饮水优先用哪一件（空 = 自动挑最省的）
    };
    gameState.preview(next, meta, () => {
      if (difficulty === 'dev') {
        for (const id of Object.keys(ENEMIES)) gameState.run.seen['mon_'+id] = 1;
        for (const id of Object.keys(ITEMS)) gameState.run.seen[id] = 1;
      }
      if (difficulty === 'nightmare') log('沙上有两排脚印。你回过头，身后一个人也没有。点天数旁的眼睛，翻开守夜手记。','danger');
      if(difficulty!=='legend'){giveStart('reedPack',1,true);gameState.run.backpack='reedPack';}
      const idn = IDENTITIES[identity];
      for (const k in idn.items) giveStart(k, idn.items[k], true);
      // 樵夫一出门就能砍树。钓鱼只需背包里的竿，石矛的主副手留给猎人自己选。
      if (difficulty !== 'dev') {
        gameState.run.settings.shoreHints = true;
        if (idn.items.axeStone) gameState.run.toolkit[0] = 'axeStone';
      }
      // 新局：裁缝台不赠送（tailorGift=0），必须自己建；旧档兼容见 normalizeState 里的迁移。
      gameState.run.tailorGift = 0;
      // 传奇仅保留职业物品；其他难度另有序章基础补给。
      if (difficulty !== 'legend') {
        giveStart('wood', 6, true); giveStart('branch', 6, true); giveStart('thatch', 8, true);
        giveStart('flint', 2, true); giveStart('stone', 3, true); giveStart('water', 4, true);
        giveStart('fish', 2, true);
      }
      // 难度额外补给：求生者 12 份随机食物+长矛，冒险家 6 份。
      const stStart = (DIFFICULTIES[difficulty] && DIFFICULTIES[difficulty].start) || {};
      if (stStart.food) {
        const pool = ['berry','wildveg','fish','meat','mushroom','bambooShoot','cactusfruit'];
        for (let i = 0; i < stStart.food; i++) giveStart(pool[Math.floor(deps.rng.random() * pool.length)], 1, true);
      }
      if (stStart.spear) giveStart('spear', stStart.spear, true);
      // 历代遗章：家传补给
      const mbK = metaBonus();
      if (mbK.kit > 0) { giveStart('torch', mbK.kit, true); giveStart('herbPaste', mbK.kit, true); }
      // 《历代遗章》·各技能模块初始经验（作者 2026-09-17）：技能经验本身不跨局，改由传承给开局经验
      if (mbK.startG) gameState.run.exp.gather = Math.round(((gameState.run.exp.gather || 0) + mbK.startG) * 10) / 10;
      if (mbK.startC) gameState.run.exp.craft  = Math.round(((gameState.run.exp.craft  || 0) + mbK.startC) * 10) / 10;
      if (mbK.startF) gameState.run.exp.combat = Math.round(((gameState.run.exp.combat || 0) + mbK.startF) * 10) / 10;
      // 隐藏的开发者难度：全资源×100、背包 200 格、全图鉴、全神器
      if (difficulty === 'dev') {
        gameState.run.capacity = 10000;   // 开发者背包锁 10000 格
        for (const [id, item] of Object.entries(ITEMS)) giveStart(id, item.stack === 1 ? 1 : 100, true);
        gameState.run.relics = Object.keys(RELICS);
        gameState.run.relicSlots = 3;
        gameState.run.relicEquip = Object.keys(RELICS);
        for (const f of FURNITURE) gameState.run.furniture[f.id] = true;                 // 全家具
        for (const f of ATLANTIS_FURNITURE) { gameState.run.atlantis = gameState.run.atlantis || { camp:{ furniture:{} } }; if (!gameState.run.atlantis.camp) gameState.run.atlantis.camp = { furniture:{} }; if (!gameState.run.atlantis.camp.furniture) gameState.run.atlantis.camp.furniture = {}; gameState.run.atlantis.camp.furniture[f.id] = true; }
        gameState.run.houseExt = 3;                                                      // 扩建满
        gameState.run.storeExt = 4;                                                      // 仓库扩建也拉满
        gameState.run.buildings.house = BUILDING_CHAINS.house.length - 1;                // 营地全满级
        gameState.run.buildings.fire = BUILDING_CHAINS.fire.length - 1;
        gameState.run.buildings.storage = BUILDING_CHAINS.storage.length - 1;
        gameState.run.buildings.wall = BUILDING_CHAINS.wall.length - 1;
        gameState.run.buildings.watch = BUILDING_CHAINS.watch.length - 1;
        gameState.run.buildings.dock = BUILDING_CHAINS.dock.length - 1;
        gameState.run.buildings.farm = BUILDING_CHAINS.farm.length - 1;
        gameState.run.atlantis = gameState.run.atlantis || { camp:{ furniture:{}, buildings:{} } };
        gameState.run.atlantis.unlocked = 1; gameState.run.atlantis.stoneActive = 1;
      }
      gameState.run.stats.stamina = maxStam();   // 开局体力=满上限（含传承加成）
      if (difficulty !== 'dev') gameState.run.seen = {};
      gameState.run._rev = revision;
      diaryAdd('船沉了，海图也丢了。老水手说的避风湾，会不会就在这座岛上？');
      log(difficulty==='legend'
         ? '潮水快涨上来了。树林里能捡枯木，河边有芦苇，带回高处搭顶帐篷吧。'
         : '帐篷旁有堆火，灰里还埋着几颗红炭。谁比我先到了这儿？','sys');
       snapshot('day');
      snapshot('sleep');
    });
    const result = persistPair(next, meta, false, {primary:rescue?.primary ?? null, rescue});
    if (result.ok) change();
    return result;
  }

function die(reason) {
    // 不死丹：起死回生（只保住 reviveHp 点生命，不是满血）
    if (invCount('lotusPill') > 0) {
      removeItem('lotusPill', 1);
      const rv = Math.max(1, ITEMS.lotusPill.reviveHp || 30);
      gameState.run.stats.hp = rv;
      log(`不死丹在体内化开，把你从鬼门关拉了回来。（生命 ${rv}）`, 'good');
      diaryAdd('不死丹救了我一命。');
      change();
      return true;
    }
    gameState.run.death = reason;
    endingD(reason);
    return false;
  }

function endingD(reason) { gameState.run.ending = 'D'; const ms = metaSettle(); if (ms) log(`本局获得 ${ms.gain} 魂点，已记入《历代遗章》。`, 'good'); if (deps.callbacks.onEnding) deps.callbacks.onEnding('D', reason); }

function continueRun() {
    if (!gameState.run) return;
    if (gameState.run.ending) gameState.run.ending = undefined;
    if (gameState.run.death) gameState.run.death = undefined;
    change();
  }
    return Object.freeze({emptyJourney,rescueInfo,originalSave,scanLocalSaves,restoreLocalSave,checkpointState,snapshot,reviveInfo,newGame,die,continueRun});
  }
  return Object.freeze({create});
})();
