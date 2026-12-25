/* journey：业务规则的唯一实现；Game 保留调用接口与装配。 */
const JourneyRules = (() => {
  function create(deps) {
    const gameState=deps.gameState;
    const chance=(...args)=>deps.chance(...args);
    const log=(...args)=>deps.log(...args);
    const change=(...args)=>deps.change(...args);
    const invCount=(...args)=>deps.invCount(...args);
    const hasItem=(...args)=>deps.hasItem(...args);
    const removeItem=(...args)=>deps.removeItem(...args);
    const capUsed=(...args)=>deps.capUsed(...args);
    const capacity=(...args)=>deps.capacity(...args);
    const autoStoreWarehouse=(...args)=>deps.autoStoreWarehouse(...args);
    const lanternRiskMul=(...args)=>deps.lanternRiskMul(...args);
    const addMin=(...args)=>deps.addMin(...args);
    const isNight=(...args)=>deps.isNight(...args);
    const pointsOf=(...args)=>deps.pointsOf(...args);
    const lightLevel=(...args)=>deps.lightLevel(...args);
    const triggerRandomEvent=(...args)=>deps.triggerRandomEvent(...args);
    const showOverlay=(...args)=>deps.showOverlay(...args);
    const temperatureInfo=(...args)=>deps.temperatureInfo(...args);
    const temperatureEntered=(...args)=>deps.temperatureEntered(...args);
    const startFight=(...args)=>deps.startFight(...args);
    const diaryAdd=(...args)=>deps.diaryAdd(...args);
    const nightmareEncounter=(...args)=>deps.nightmareEncounter(...args);
    const metaBonus=(...args)=>deps.metaBonus(...args);
    const hasRelic=(...args)=>deps.hasRelic(...args);
function sceneOf(id) { return SCENES.find(s => s.id === id); }

function sceneUnlocked(id) {
    const sc = sceneOf(id);
    if (!sc) return false;
    if (id==='shore' && gameState.run.chapter3?.arrived) return true;
    if (gameState.run.buildings.watch < sc.unlockWatch) return false;
    if (sc.needBoat) {
      const rank = { none:0, raft:1, boat:2, ship:3, ocean:4 };
      const dock = BUILDING_CHAINS.dock[gameState.run.buildings.dock];
      if (rank[dock.boat] < rank[sc.needBoat]) return false;
    }
    return true;
  }

function canTravel(id) {
    if (id === 'atlantis') {
      if (!hasItem('seachart') && !(gameState.run.atlantis && gameState.run.atlantis.unlocked)) return { ok:false, reason:'去亚克兰蒂斯，先到盐镇酒馆买张海图，或在山顶祭坛完成仪式。' };
      if (!['diveSuit','diveSuit2'].includes(gameState.run.equipment.cloth)) return { ok:false, reason:'下潜前，先在衣物栏穿上潜水服。' };
      const o2 = (gameState.run.toolkit||[]).includes('diveMask') || hasItem('diveMask') || hasRelic('atlantisSeed');
      if (!o2) return { ok:false, reason:'氧气罩放背包或工具栏都行。想用「亚特兰蒂斯之种」代替它，得先装进神物栏。' };
      return { ok:true };
    }
    if (!sceneUnlocked(id)) {
      const sc = sceneOf(id);
      if (gameState.run.buildings.watch < (sc.unlockWatch || 1)) return { ok:false, reason:`需要在营地建好 ${sc.unlockWatch} 级瞭望台才能看见这里` };
      if (sc.needBoat) { const dock = BUILDING_CHAINS.dock[gameState.run.buildings.dock]; const rank = { none:0, raft:2, boat:3, ship:4, ocean:5 }; if (rank[dock.boat] < rank[sc.needBoat]) return { ok:false, reason:`海雾太重，你现在的船（${dock.name}）渡不过去——需要${sc.needBoat === 'raft' ? '木筏' : sc.needBoat === 'boat' ? '小船' : sc.needBoat === 'ship' ? '大船' : '远洋船'}才行` }; }
      return { ok:false, reason:'尚未解锁' };
    }
    const sc = sceneOf(id);
    const w = WEATHER[gameState.run.weather];
    if (w.block && w.block.includes(id)) return { ok:false, reason:`雷暴天气，无法前往${sc.name}` };
    // 温度进入缓冲允许先抵达，再给 30 分钟换衣服。
    return { ok:true };
  }

function atlantisTeleport(dir) {
    const previousTemp = temperatureInfo();
    if (dir === 'to') {
      if (gameState.run.flags.ended_C && !(gameState.run.atlantis && gameState.run.atlantis.stoneActive)) { log('回山顶，用三块石板解开符文，传送石才能用。', 'warn'); return { ok:false }; }
      const chk = canTravel('atlantis');
      if (!chk.ok) { log(chk.reason, 'warn'); return { ok:false, reason:chk.reason }; }
      gameState.run.scene = 'atlantis'; gameState.run.zone = 'habitat'; temperatureEntered(previousTemp);
      log('传送石亮起，你瞬间出现在礁石栖息地。', 'good');
      change(); return { ok:true };
    }
    gameState.run.scene = 'camp'; gameState.run.zone = null; temperatureEntered(previousTemp);
    log('传送石把你送回了营地。', 'sys');
    change(); return { ok:true };
  }

function activatePortal() {
    if (!gameState.run.atlantis) gameState.run.atlantis = { unlocked:1, visited:0, camp:{ furniture:{}, buildings:{} }, quest:0 };
    gameState.run.atlantis.unlocked = 1; gameState.run.atlantis.stoneActive = 1;
    if (invCount('slate') >= 3) removeItem('slate', 3);
    log('三块石板刚拼好，传送石就亮了。以后在营地和亚克兰蒂斯之间来回，用它就行。', 'good');
    diaryAdd('石板的秘密解开了，传送石亮了。');
    change();
    return { ok:true };
  }

const LAND_SCENES = { camp:1, farm:1, river:1, forest:1, bamboo:1, quarry:1, grassland:1, desert:1, cave:1, peak:1 };

function travelDist(fromId, toId) {
    if (fromId === 'atlantis' || toId === 'atlantis') return 90;   // 海底往返都是游泳 1.5 小时
    const a = sceneOf(fromId), b = sceneOf(toId);
    if (!a || !b) return 0;
    if (fromId === 'camp') return b.distMin;
    if (toId === 'camp') return a.distMin;
    if (LAND_SCENES[fromId] && LAND_SCENES[toId]) return Math.max(10, Math.abs(a.distMin - b.distMin));
    return Math.round(Math.max(a.distMin, b.distMin) + Math.min(a.distMin, b.distMin) * 0.25);
  }

function staminaCost(value) { return Math.ceil(value * ((gameState.run.statuses.nauseaUntil || 0) > (gameState.run.tick || 0) ? 1.5 : 1)); }

function loadPenalty() {
    const excess=Math.max(0,capUsed()-capacity()),percent=Math.min(200,excess*10);
    return {excess,percent,multiplier:1+percent/100};
  }

function travelCost(id) {
    const dist = travelDist(gameState.run.scene, id);
    let mul = 1;
    if (gameState.run.weather === 'fog') mul *= 1.5;
    if (gameState.run.furniture.signpost) mul *= 0.9;
    if (gameState.run.flags.horse) mul *= 0.7;
    if (isNight() && !hasItem('torch')) mul *= 1.5;
    const time = Math.round(dist * mul * (1 - metaBonus().travel));
    const energy = Math.max(1, Math.round(time / 15) * 5);
    return { time, energy:Math.ceil(staminaCost(energy)*loadPenalty().multiplier) };
  }

function zoneSwimCost(from, to) {
    if (RefugeRules.isZone(from) || RefugeRules.isZone(to)) return deps.refuge.route(from,to) || {time:0,energy:0};
    const A = ATLANTIS_MAP_ARROWS[from], B = ATLANTIS_MAP_ARROWS[to];
    let t = (A && B) ? Math.max(15, Math.round(Math.hypot(A.x - B.x, A.y - B.y) * 2.4)) : 30;
    let ec = Math.max(5, Math.ceil(t / 6));
    const thruster = gameState.run.equipment.accessory === 'thruster';
    if (thruster) { t = Math.max(8, Math.round(t / 2)); ec = Math.max(3, Math.round(ec / 2)); }
    return { time: t, energy: Math.ceil(staminaCost(ec)*loadPenalty().multiplier), thruster };
  }

function roadAmbushChance(danger) { return Math.min(0.30, 0.05 * danger); }

function roadAmbushPool(danger) {
    // 狼随时可能成群（它的 pack 特性自带"50% 两只"，正好对应"1~2 条狼"）；熊只在危险度 ≥4 出现。
    // 洞穴熊还带 minDay:30 —— 前 30 天不出现（玩家反馈"有点强了"），统一在这里按门槛过滤。
    const pool = ['wolf', 'wolf', 'wolf'];
    if (danger >= 4 && chance(0.35)) pool.push('cavebear');
    return pool.filter(id => ENEMIES[id] && (!ENEMIES[id].minDay || gameState.run.day >= ENEMIES[id].minDay));
  }

function rollTravelAmbush(id, force) {
    // 作者 2026-09-17：设置里不再允许关闭赶路遇袭 —— 老存档里 settings.roadAmbush=false 也忽略
    if (gameState.run._testNoAmbush) return false;   // ⚠️ 只给回归测试用（checks.js 会设它），玩家存档里不存在这个字段
    if (id === 'atlantis' || gameState.run.scene === 'atlantis') return false;   // 海底有自己那套，这里只管第一章陆地
    const sc = sceneOf(id);
    const danger = sc.danger || 1;
    if (danger < deps.ROAD_AMBUSH_MIN_DANGER) return false;
    if (!force && !chance(roadAmbushChance(danger) * ((id === 'sea' || gameState.run.scene === 'sea') ? 1 : lanternRiskMul()))) return false;
    const pool = roadAmbushPool(danger);
    if (!pool.length) return false;
    const eid = pool[Math.floor(deps.rng.random() * pool.length)];
    const en = ENEMIES[eid];
    const isWolf = eid === 'wolf';
    const run = gameState.run, ambush = { id, enemy: eid };
    run._roadAmbush = ambush;
    const where = isWolf ? '石堆后传来一阵低吼。一头狼伏低身子，慢慢绕了出来' : '灌木丛里一阵乱响，一头洞穴熊钻了出来。它一站起来，足足比你高出一头';
    showOverlay({ title: isWolf ? '路被狼拦住了' : '路被熊拦住了',
      text: `${where}，挡住了去${sc.name}的路。`,
      choices: [
        { label:'迎战', hint:'打倒它才能过去', ok:() => {
          if (gameState.run !== run || run.combat || run._roadAmbush !== ambush || run.death || run.ending) return;
          run._roadAmbush = null;
          log(`${en.name}朝你扑了过来！`, 'danger');
          startFight(en, true, null, {roadDestination:id});
        } },
        { label:'退回去', hint:'退回原地再花 15 分钟，赶路消耗的体力不返还', ok:() => {
          if (gameState.run !== run || run._roadAmbush !== ambush) return;
          run._roadAmbush = null;
          addMin(15);
          log(`你慢慢后退，绕开了${en.name}，退回了出发的地方。`, 'warn');
          change();
        } },
      ] });
    return true;
  }

function travel(id) {
    if (id === gameState.run.scene) { log('你已经在这里了。', 'warn'); return; }
    const chk = canTravel(id);
    if (!chk.ok) { log(chk.reason, 'warn'); return; }
    const sc = sceneOf(id);
    const { time: t, energy: energyCost } = travelCost(id);
    if (gameState.run.stats.stamina < energyCost) { log('这段路太远了。先歇一会儿，等体力恢复再走吧。', 'warn'); return; }
    gameState.run.stats.stamina -= energyCost;
    log(`你向${sc.name}出发（${t} 分钟）。`, 'sys');
    if (sc.travelFrom) log(sc.travelFrom);
    if (isNight() && !hasItem('torch') && id !== 'camp') {
      log('夜色吞没了小路，你走得很慢，总感觉身后有脚步声。', 'warn');
    }
    addMin(t);
    // ⚠️ 拦路判定必须在"真正落地"之前：玩家选"退回"时就该留在原地，不该先到再退
    if (gameState.run.death || gameState.run.ending) return;
    if(nightmareEncounter('move',{},{scene:id,zone:id==='atlantis'?'habitat':null,arrive:()=>arriveAt(id,true)}))return;
    if (rollTravelAmbush(id)) { change(); return; }
    arriveAt(id);
  }

function arriveAt(id,intercepted=false) {
    const sc = sceneOf(id);
    const previousTemp = temperatureInfo();
    gameState.run.scene = id; gameState.run.zone = (id === 'atlantis') ? 'habitat' : null;   // 海底默认落在礁石栖息地
    temperatureEntered(previousTemp);
    gameState.run.tempActiveUntil = (gameState.run.tick || 0) + 30;
    autoStoreWarehouse();
    if (id === 'atlantis' && gameState.run.identity === 'linghui') log('灵灰贴着水面向下望，忽然安静下来：「我好像……见过这里。」', 'blue');
    const d = sceneDesc(sc);
    log(d);
    // 照明不够，进门就说（作者 2026-09-22：以前是玩家走进来、点到点位才发现"太黑了"，白跑一趟）
    // ⚠️ 必须用 pointsOf() 而不是 sc.points：needLight 是海底专属机制，海底点位挂在 sc.zones[zone] 下，
    //    sc.points 是空数组 —— 用错取数这条提醒永远不会触发（我第一版就写错了）。
    const darkPts = (pointsOf() || []).filter(p => p.needLight && lightLevel() < p.needLight);
    if (darkPts.length) {
      log(`这里光线太暗，还有 ${darkPts.length} 处看不清。换盏更亮的灯再来吧。`, 'warn');
    }
    // 凑齐结局 C 的材料回到山顶：明确告诉玩家下一步（祭坛热点会重新亮起）
    if (id === 'peak' && !gameState.run.flags.ended_C && hasItem('relic') && invCount('slate') >= 3 && hasItem('dragonbone')) {
      log('三块石板正好能嵌进凹槽。点山顶的祭坛，就能举行仪式。', 'good');
    }
    // 仪式做完、传送石还没激活：明确告诉玩家"下一步在哪、点什么"（很多人以为仪式做完就没事了）
    if (id === 'peak' && gameState.run.flags.ended_C && !(gameState.run.atlantis && gameState.run.atlantis.stoneActive)) {
      log('山顶出现了传送石。点一下传送石，用三块石板解开符文。', 'good');
    }
    if (!intercepted && chance(0.1) && !Fieldwork.quietOpening(gameState.run,id)) triggerRandomEvent(id);
    change();
  }

function sceneDesc(sc) {
    const w = gameState.run.weather;
    if (sc.id === 'sea' || sc.id === 'shore') {
      if (gameState.run.zone && sc.zones[gameState.run.zone]) return sc.zones[gameState.run.zone].name + '：' + (sc.zones[gameState.run.zone].desc || sc.desc.intro);
    }
    if (isNight() && sc.desc.night) return sc.desc.night;
    if ((w === 'rain' || w === 'snow' || w === 'storm') && sc.desc.rain) return sc.desc.rain;
    return sc.desc.intro;
  }

function setZone(z) {
    const sc = sceneOf(gameState.run.scene);
    if (!sc.zones || !sc.zones[z]) return;
    if (sc.id === 'shore' && z === 'ruins' && gameState.run.buildings.watch < 3) { log('海雾挡住了去遗迹的路。把瞭望台升到三级，再试着找找。', 'warn'); return; }
    if (sc.id === 'shore' && z === 'saltTown' && !sceneUnlocked('shore')) { log('你还没有能渡海的船。', 'warn'); return; }
    if (sc.id === 'sea' && z === 'cove' && gameState.run.buildings.watch < 2) { log('沉船湾被礁石遮挡，你找不到入口。', 'warn'); return; }
    // ⛔ 照明不够**直接进不去**（作者 2026-09-22）：以前能游进去，到了才发现整片区域的点位全是暗的 ——
    //    白跑一趟体力与时间，而且点得动却什么也做不了。区域门槛由 zone.needLight 明确声明；
    //    混合区域不按最深点位误锁整区，内部黑暗热点仍由 pointAvailable 单独拦截。
    const needLv = sc.zones[z].needLight || 0;
    if (needLv > lightLevel()) {
      const gear = ['', '潜水护目镜', '弱光防水手电', '防水强光潜水手电'][needLv] || '更强的照明装备';
      log(`前面黑得什么也看不见——需要「${gear}」才能进去。`, 'warn');
      return;
    }
    // 亚特兰蒂斯：区域之间移动要游过去，消耗时间与体力
    const fromZone = gameState.run.zone;
    const refugeTrip = sc.id==='atlantis' && (RefugeRules.isZone(fromZone) || RefugeRules.isZone(z));
    if (refugeTrip && fromZone !== z) {
      const reason=deps.refuge.routeReason(fromZone,z);
      if (reason) {log(reason,'warn');return;}
      const {time,energy,emergency}=deps.refuge.route(fromZone,z);
      if (gameState.run.stats.stamina < energy) {log('体力不足，歇一歇再走。','warn');return;}
      gameState.run.stats.stamina-=energy;
      if (time>0) addMin(time);
      if (gameState.run.death || gameState.run.ending) return;
      gameState.run.zone=z;
      log(emergency?'你扶着岩壁慢慢撤回了安全的路段。':'你来到'+sc.zones[z].name+'。');
      change();
      if(!emergency&&time>0&&nightmareEncounter('move'))return;
      deps.refuge.encounter(fromZone,z);
      return;
    }
    let swam = false;
    if (sc.id === 'atlantis' && gameState.run.zone && gameState.run.zone !== z) {
      const c = zoneSwimCost(gameState.run.zone, z);
      const t = c.time, ec = c.energy;
      if (gameState.run.stats.stamina < ec) { log('你筋疲力尽，游不动了，先回礁石栖息地歇歇。', 'warn'); return; }
      gameState.run.stats.stamina -= ec;
      addMin(t);
      if(gameState.run.death||gameState.run.ending||gameState.run.combat)return;
      log(`你在海底游了 ${t} 分钟（消耗体力 ${ec}）${c.thruster ? '——推进器让消耗减半' : ''}。`, 'sys');
      swam = true;
    }
    const previousTemp = temperatureInfo();
    gameState.run.zone = z;
    CompanionRules.visit(gameState.run);
    autoStoreWarehouse();
    temperatureEntered(previousTemp);
    gameState.run.tempActiveUntil = (gameState.run.tick || 0) + 30;
    log(`你来到${sc.zones[z].name}。`);
    if (sc.zones[z].desc) log(sc.zones[z].desc);
    change();
    if (fromZone !== z && nightmareEncounter('move')) return;
    const encounter = swam && (ATLANTIS_SWIM_ENCOUNTERS[z] || ATLANTIS_SWIM_ENCOUNTERS[fromZone]);
    if (encounter && !gameState.run.combat && chance(encounter.chance)) {
      let roll = deps.rng.random();
      const id = encounter.enemies.find(([, weight]) => (roll -= weight) < 0)?.[0]
        || encounter.enemies.at(-1)[0];
      const enemy = ENEMIES[id];
      log(`深水里一道影子直冲你而来——${enemy.name}拦住了去路！`, 'danger');
      startFight(enemy);
    }
    // ⚠️ 分区随机事件必须在这里掷（数值平衡 P1-4 的通用修法）。
    //    抵达场景那一步（arriveAt）会把 S.zone 重置成 null，所以带 `cond:{zone:...}` 的事件
    //    在"抵达"时条件恒假、永远不会触发 —— `re_shark`(沉船湾) 和 `re_pirates`(沉船湾)
    //    就属于这种情况。进入分区时补一次掷骰（概率与抵达时一致 10%）才能真正遇到它们。
    //    （注：曾经还有一条 re_peddler「神秘商人/亚特兰蒂斯之种」，已按作者要求删除；
    //      之种可从海底「神秘鱼人」换，或在商城购买。）
    if (swam || sc.id !== 'atlantis') {
      if (!gameState.run.combat && chance(0.1)) triggerRandomEvent(gameState.run.scene);
    }
  }
    return Object.freeze({sceneOf,sceneUnlocked,canTravel,atlantisTeleport,activatePortal,travelDist,staminaCost,loadPenalty,travelCost,zoneSwimCost,roadAmbushChance,roadAmbushPool,rollTravelAmbush,travel,arriveAt,sceneDesc,setZone});
  }
  return Object.freeze({create});
})();
