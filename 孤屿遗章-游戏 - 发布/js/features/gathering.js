/* gathering：业务规则的唯一实现；Game 保留调用接口与装配。 */
const GatheringRules = (() => {
  function create(deps) {
    const gameState=deps.gameState;
    const rnd=(...args)=>deps.rnd(...args);
    const chance=(...args)=>deps.chance(...args);
    const pick=(...args)=>deps.pick(...args);
    const log=(...args)=>deps.log(...args);
    const change=(...args)=>deps.change(...args);
    const qtyParse=(...args)=>deps.qtyParse(...args);
    const invCount=(...args)=>deps.invCount(...args);
    const hasItem=(...args)=>deps.hasItem(...args);
    const notifyBagFull=(...args)=>deps.notifyBagFull(...args);
    const addItem=(...args)=>deps.addItem(...args);
    const removeItem=(...args)=>deps.removeItem(...args);
    const selectedTool=(...args)=>deps.selectedTool(...args);
    const bestToolTier=(...args)=>deps.bestToolTier(...args);
    const autoToolsEnabled=(...args)=>deps.autoToolsEnabled(...args);
    const wearSelectedTool=(...args)=>deps.wearSelectedTool(...args);
    const autoToolkit=(...args)=>deps.autoToolkit(...args);
    const drainById=(...args)=>deps.drainById(...args);
    const hasTool=(...args)=>deps.hasTool(...args);
    const applyHarm=(...args)=>deps.applyHarm(...args);
    const lanternRiskMul=(...args)=>deps.lanternRiskMul(...args);
    const addMin=(...args)=>deps.addMin(...args);
    const gainItem=(...args)=>deps.gainItem(...args);
    const seasonInfo=(...args)=>deps.seasonInfo(...args);
    const isNight=(...args)=>deps.isNight(...args);
    const die=(...args)=>deps.die(...args);
    const sceneOf=(...args)=>deps.sceneOf(...args);
    const canTravel=(...args)=>deps.canTravel(...args);
    const staminaCost=(...args)=>deps.staminaCost(...args);
    const travel=(...args)=>deps.travel(...args);
    const triggerRandomEvent=(...args)=>deps.triggerRandomEvent(...args);
    const showOverlay=(...args)=>deps.showOverlay(...args);
    const gxYieldMul=(...args)=>deps.gxYieldMul(...args);
    const gxTimeMul=(...args)=>deps.gxTimeMul(...args);
    const gxEnergyMul=(...args)=>deps.gxEnergyMul(...args);
    const gxPineBonus=(...args)=>deps.gxPineBonus(...args);
    const gxWoodExtra=(...args)=>deps.gxWoodExtra(...args);
    const awardExperience=(...args)=>deps.awardExperience(...args);
    const startFight=(...args)=>deps.startFight(...args);
    const diaryAdd=(...args)=>deps.diaryAdd(...args);
    const doPeakRitual=(...args)=>deps.doPeakRitual(...args);
    const nightmareEncounter=(...args)=>deps.nightmareEncounter(...args);
    const achUnlock=(...args)=>deps.achUnlock(...args);
// 按游戏日轮换，不靠刷新或退出重掷。只给当日第一次实际采集加一份副产物。
  const tides=[
    {zone:'coral',point:'atl_coral',label:'鱼群过礁',item:'fish',qty:2,experts:['fisher','hunter'],text:'水刚退了一半，几条鱼被困在珊瑚间的水洼里。'},
    {zone:'shipwreck',point:'atl_wreck',label:'舱底露出',item:'ironpart',qty:1,experts:['smith','woodcutter'],text:'暗流冲走了舱底的沙。你从压舱石下摸到一截带螺纹的铁件。'},
    {zone:'coralForest',point:'atl_cforest',label:'夜光藻漂来',item:'glowCrystal',qty:1,experts:['herbalist','beekeeper'],text:'藻枝缠住了一粒发亮的碎晶，你顺手把它摘下来。'}
  ];
function tideQuantity(t){return t.qty+(t.experts.includes(gameState.run.identity)?1:0);}
function tideInfo(){
    const run=gameState.run;
    if(run?.scene!=='atlantis')return null;
    const t=tides[(Math.max(1,run.day||1)-1)%tides.length];
    const zone=sceneOf('atlantis').zones[t.zone];
    return {...t,place:zone.name,spot:zone.points.find(p=>p.id===t.point).name,
      qty:tideQuantity(t),spent:!!run.pointUses?.[t.point]};
  }

function pointsOf() {
    const sc = sceneOf(gameState.run.scene);
    if (sc.zones) {
      const z = gameState.run.zone ? sc.zones[gameState.run.zone] : sc.zones[Object.keys(sc.zones)[0]];
      return (z?.points || []).filter(p => !p.afterStory || deps.story.known(p.afterStory));
    }
    return sc.points || [];
  }

function lightLevel() { if (invCount('lightStrong') > 0) return 3; if (invCount('lightWeak') > 0) return 2; if (invCount('goggles') > 0) return 1; return 0; }

function altarReady(p) {
    return !!p && p.id === 'peak_altar' && !gameState.run.flags.ended_C && hasItem('relic') && invCount('slate') >= 3 && hasItem('dragonbone');
  }

function onceRewardMissing(p) {
    if (!p || !p.once || !gameState.run.flags['pt_' + p.id]) return false;
    if (p.firstYield && !gameState.run.flags['harvestFirst_'+p.id]) return true;
    if (p.id === 'peak_altar') return !hasItem('relic') && !gameState.run.flags.ended_C;   // 没遗物 = 当时没拿走
    return false;
  }

function pointAvailable(p) {
    if (!p) return false;                     // 兜底：坏点位（数据缺项/找不到 id）不该让整局崩掉
    if (p.afterStory && !deps.story.known(p.afterStory)) return false;
    if (deps.refuge?.workReason(p)) return false;
    if (p.onceBoss && gameState.run.killCount[p.onceBoss]) return false;
    if (riverNetBanned(p)) return false;
    // 山顶祭坛例外：遗物虽然拿过了，但凑齐"遗物+石板×3+龙骨"要能再点开举行仪式（结局 C 的入口）
    if (p.once && gameState.run.flags['pt_'+p.id] && !altarReady(p) && !onceRewardMissing(p)) return false;
    if (p.firstDays && gameState.run.day > p.firstDays) return false;   // 仅前N天有，过期不可用
    if (p.id === 'grass_horse' && gameState.run.flags.horse) return false;   // 野马已驯服则不再出现
    if (p.id === 'sea_rescue' && gameState.run.flags.xiaoman) return false;  // 小满已经在营地里了（老存档没打标记也能收口）
    if (p.id === 'peak_slate' && gameState.run.flags.slateGuardDone) return false;   // 石板守卫已击败
    if (p.id === 'grass_wolfden' && gameState.run.flags.wolfKingDone) return false;   // 狼王已击败
    if (p.id === 'sea_pirate') { if (gameState.run.day < 20) return false; }   // 第20天起可反复讨伐（每天一次）
    if (p.daily) { const used = (gameState.run.pointUses[p.id] || 0); if (used >= p.daily) return false; }
    if (p.cond) {
      if (p.cond.rain && !(gameState.run.weather==='rain'||gameState.run.weather==='storm')) return false;
      if (p.cond.season && !p.cond.season.includes(seasonInfo().name)) return false;
      if (p.cond.day && gameState.run.day < p.cond.day) return false;
      // ⚠️ 例外：「海盗出没」不吃 dayMod 的整点门槛 —— 头目每 5 天露面一次，但**其余日子船上有小喽啰**，
      //    所以点位每天都能来（作者 2026-09-22 定案）。谁出场由 doPoint 里按天分流决定。
      if (p.cond.dayMod && p.id !== 'sea_pirate' && (gameState.run.day % p.cond.dayMod) !== 0) return false;   // 例：海盗船长只在 5 的倍数天露面
      if (p.cond.boat) {
        const rank = { none:0, raft:1, boat:2, ship:3, ocean:4 };
        const dock = BUILDING_CHAINS.dock[gameState.run.buildings.dock];
        if (rank[dock.boat] < rank[p.cond.boat]) return false;
      }
      if (p.cond.houseBelow && gameState.run.buildings.house >= p.cond.houseBelow) return false;
    }
    if (p.nightOnly && !isNight()) return false;
    if (p.needLight && lightLevel() < p.needLight) return false;
    if (p.needCore && invCount('deepCore') < p.needCore) return false;
    if (p.need) {
      if (p.need.tool && !hasTool(p.need.tool, p.need.tier || 1)) return false;
      if (p.need.item && !hasItem(p.need.item)) return false;
    }
    return true;
  }

function shortPt(p) { return (p.name || '').replace(/[圈丛坡滩矿点露头层径点区场堆湾深处风带洞]/g, '') || '它'; }

function pointStatus(p) {
    if (!p) return '这里现在做不了这件事。';
    const work=deps.refuge?.workReason(p);
    if (work) return work;
    if (riverNetBanned(p)) return `鱼群还没聚回来。第 ${Number(gameState.run.flags.riverNetBan)+1} 天能再撒网，今天仍可用鱼竿钓。`;
    if (!pointAvailable(p)) {
      if (p.onceBoss && gameState.run.killCount[p.onceBoss]) return '这里安静下来了。西闸的名单已记在日记里。';
      if (p.needLight && lightLevel() < p.needLight) return `太黑了，需要${['','潜水护目镜','弱光防水手电','防水强光潜水手电'][p.needLight] || '照明装备'}才能探索这里。`;
      if (p.needCore && invCount('deepCore') < p.needCore) return `圣殿之门需要 ${p.needCore} 块深殿核心（当前 ${invCount('deepCore')} 块）。去四片海域的遗迹里找齐吧。`;
      if (p.need && p.need.item && !hasItem(p.need.item)) {
        if (p.need.item === 'torch') return '洞里太黑，做支火把带进来吧。';
        if (p.need.item === 'rod') return '到简易工具台用竹子和藤蔓做一根鱼竿，就能在这里钓鱼了。';
        return `需要${ITEMS[p.need.item].name}。`;
      }
      if (p.need && p.need.tool && !hasTool(p.need.tool, p.need.tier||1)) {
        const tier = p.need.tier || 1;
        const available=selectedTool(p.need.tool,true);
        if(available && available.tier>=tier)return `已有${ITEMS[available.id].name}，请装备到工具栏，或在设置中开启「自动取用工具」。`;
        // ⚠️ 名字必须和物品表一致（作者 2026-09-25："割树脂显示改成需要石质匕首（命名一致防止玩家误解）"）：
        //    这里原来硬写「石刀」，可物品早就叫「石质匕首」了。现在按 tool.kind + tier 反查真名，
        //    斧/镐/锄/网的文案也跟着统一（石斧、铁镐…），不再出现对不上的旧名字。
        const tKey = Object.keys(ITEMS).find(k => ITEMS[k].tool && ITEMS[k].tool.kind === p.need.tool && (ITEMS[k].tool.tier || 1) === tier);
        const tN = tKey ? ITEMS[tKey].name : ({ axe:'斧', pick:'镐', knife:'匕首', hoe:'锄', net:'渔网' }[p.need.tool] || '工具');
        if (tier === 1) return `需要${tN}。在「制作」里做好，再放进工具栏。`;
        return `需要${tN}（${tier} 级）才能凿开这里的岩石。`;
      }
      if (p.nightOnly && !isNight()) return `${p.name}只在夜里出现，天黑了再来吧。`;
      if (p.cond && p.cond.rain && !(gameState.run.weather === 'rain' || gameState.run.weather === 'storm')) return `或许应该等雨天再来找${shortPt(p)}。`;
      if (p.cond && p.cond.season && !p.cond.season.includes(seasonInfo().name)) return `${shortPt(p)}只在${p.cond.season.join('、')}才有，现在不是时候。`;
      if (p.cond && p.cond.day && gameState.run.day < p.cond.day) return `要等到第${p.cond.day}天才会出现。`;
      if (p.cond && p.cond.dayMod && (gameState.run.day % p.cond.dayMod) !== 0) {
        const nextDay = gameState.run.day + (p.cond.dayMod - (gameState.run.day % p.cond.dayMod));
        return `海面上今天没有船影——${shortPt(p)}每 ${p.cond.dayMod} 天才会露面一次，下一次是第 ${nextDay} 天。`;
      }
      if (p.id==='grass_horse'&&gameState.run.pointUses[p.id]) return '它还在躲你。明天再来试试吧。';
    if (p.daily && (gameState.run.pointUses[p.id]||0) >= p.daily) return '今天这儿已经采完了，明天再来吧。';
    if (p.once && gameState.run.flags['pt_'+p.id] && !altarReady(p)) return '这里已经找过了。';
      if (p.id === 'grass_horse' && gameState.run.flags.horse) return '这匹野马已被你驯服了。';
      return '现在还做不了这件事。';
    }
    return 'ok';
  }

function riverNetBanned(p) {
    if (!p || p.id !== 'river_net') return false;
    return (gameState.run.flags.riverNetBan || 0) >= gameState.run.day;
  }

function pointMinutes(p, tier) {
    if(p.type==='atlantisGate')return deps.travelCost('atlantis').time;
    if (p.type === 'story') return 0;
    const tt=tier ?? (p.need?.tool ? bestToolTier(p.need.tool) : 1);
    const slow=(gameState.run.stats.spirit ?? 100)<20 && ['gather','fish','trap','drift'].includes(p.type) ? 1.1 : 1;
    return Math.max(1,Math.round((p.time||15)*(1-(tt-1)*0.2)*slow*gxTimeMul()));
  }

function pointEnergy(p) {
    if(p.type==='atlantisGate')return deps.travelCost('atlantis').energy;
    if (p.type === 'story') return 0;
    const tt=p.need && p.need.tool ? bestToolTier(p.need.tool) : 1;
    const cost=staminaCost(Math.max(2,Math.round((p.energy || 10)*(1-(tt-1)*0.12)*gxEnergyMul())));
    const saving=Fieldwork.energy(p,gameState.run);
    return saving?Math.max(1,cost-saving):cost;
  }

function pointReason(p) {
    if (!pointAvailable(p)) return '现在做不了这件事。';
    if(p.type==='atlantisGate'){
      const route=canTravel('atlantis');
      if(!route.ok)return route.reason;
      const needed=pointEnergy(p),current=Math.floor(gameState.run.stats.stamina);
      if(current<needed)return `体力不够，走不动这么远（需要 ${needed}，当前 ${current}）。`;
    }
    if (gameState.run.stats.stamina < pointEnergy(p)) return '体力不支，先休息吧。';
    return null;
  }

function doPoint(p, passedGuard = false, passedNightmare = false) {
    if (p?.type !== 'story' && !autoToolsEnabled() && (!gameState.run.toolkit || !gameState.run.toolkit.some(Boolean))) autoToolkit();
    if (!pointAvailable(p)) { const why = pointStatus(p); log(why && why !== 'ok' ? why : '现在做不了这件事。', 'warn'); return; }
    if (p.type === 'story') { deps.story.interact(p.story); return; }
    // 海沟只负责发起赶路。体力和时间统一交给 travel，不能在采集点再扣一遍。
    if(p.type==='atlantisGate'){
      const blocked=pointReason(p);
      if(blocked){log(blocked,'warn');return;}
      log('你朝沟底那点微光游去……');
      if(deps.callbacks.onOverlay)deps.callbacks.onOverlay({kind:'atlAnim'});
      else travel('atlantis');
      return;
    }
    const st = gameState.run.stats;
    const usedTool = p.need?.tool ? selectedTool(p.need.tool) : null;
    const tt = usedTool?.tier || 1;   // 本次收益与磨损绑定同一件工具
    const en = pointEnergy(p);   // 工具等级越高越省体力；技能树的「耐劳/精细/粗放」也在这里生效
    if (st.stamina < en && !['farm','trade','townTrade','townMission','townInfo','atlTrade'].includes(p.type)) { log('体力不支，先休息吧。','warn'); return; }
    if (!passedGuard && !passedNightmare && ['gather','fish'].includes(p.type) &&
        nightmareEncounter('gather',harvestContext(p,'nightmare'))) return;
    const diff = DIFFICULTIES[gameState.run.difficulty].resMul;
    let ambush = null;   // 本次采集的遇袭判定结果（先记下，采集结算完再开战）

    // 采集守护（雪羽鹰守矿脉 / 深殿核心的守卫）：必须先打倒守卫，打完再重新走一遍本函数真正采集。
    // 关键：这一判定要在「计次、打一次性标记、扣体力」之前——否则守卫会把这次采集机会顶掉，
    // 一次性点位（如深殿核心）会永久失去奖励。
    if (p.guard && !passedGuard && chance(p.guardChance === undefined ? 0.8 : p.guardChance)) {
      const gid = Array.isArray(p.guard) ? p.guard[Math.floor(deps.rng.random() * p.guard.length)] : p.guard;
      if (ENEMIES[gid]) {
        log(`你刚动手，${ENEMIES[gid].name}就扑了过来——先解决它！`, 'danger');
        startFight(ENEMIES[gid],false,null,harvestContext(p,'guard'));
        return;   // 不扣体力、不占次数、不消耗一次性点位
      }
    }
    // 山顶石像拦路（雪莲 / 秘银）：50% 概率触发，玩家可以跑，也可以殊死一搏。
    // 和守卫一样：先问、后算，选"打"就先开战，赢了再回来采（次数与体力都没被扣）。
    if (p.guardChoice && !passedGuard && chance(p.guardChoice.chance)) {
      const gid = p.guardChoice.enemy;
      if (ENEMIES[gid]) {
        showOverlay({ title:'石像动了', text:`你刚要动手，碑前的石像轰然转过身——${ENEMIES[gid].name}踩着碎石朝你冲了过来！`, choices:[
          { label:'不采了，直接跑', hint:'退回去要 10 分钟，今天还能再来采。', ok:()=>{
            addMin(10);
            log(`你收起工具，一路退到雪线下面。${ENEMIES[gid].name}停在碑前，没有追。`, 'warn');
            change();
          } },
          { label:'殊死一搏', hint:'打赢了就能接着采', ok:()=>{
            log(`${ENEMIES[gid].name}的石拳砸在地上，碎石四溅！`, 'danger');
            startFight(ENEMIES[gid],true,null,harvestContext(p,'guard'));
          } },
        ]});
        return;
      }
    }

    // ⚠️ 弹窗类点位（耕地 / 交易 / 告示板 / 酒馆…）本身不"干活"，也不该动体力或当日次数：
    //    它们只是打开一个界面，真正的动作（开垦/播种/收获/买卖）由弹窗里的按钮各自结算。
    //    以前这判断放在类型分发里（很靠后），而通用扣体力在上面先执行了 ——
    //    结果【每打开一次耕地弹窗就白扣 10 体力】（farm_plant 带 energy:10 且 daily:3，一天能白烧 30）。
    //    必须在任何扣除之前就返回。
    const MODAL_TYPES = ['farm', 'trade', 'townTrade', 'townMission', 'townInfo', 'atlTrade'];
    if (MODAL_TYPES.includes(p.type)) {
      // ⚠️ 这里必须把"点位类型"映射成"弹窗 kind"：ui.js 的 onOverlay 认的是短名
      //    （town / mission / info / black / atlTrade），直接把 p.type 传出去的话
      //    盐镇集市、告示板、酒馆、黑市全都会渲染成空壳弹窗。
      const overlayKind = p.type === 'townTrade' ? 'town' : p.type === 'townMission' ? 'mission'
        : p.type === 'townInfo' ? 'info' : (p.type === 'trade' && p.id === 'cove_black') ? 'black'
        : (p.type === 'trade' && p.id === 'atl_fishman') ? 'fishman' : p.type;
      if (deps.callbacks.onOverlay) deps.callbacks.onOverlay({ kind: overlayKind, title: p.name, p });
      return;
    }

    // ⚠️ 扣体力/扣当日次数统一走这里 —— "确认这次真能干成"之后才调。
    //    玩家反馈"不满足条件点进不去、体力却照扣"，根子就是有些分支在下面扣完钱才 return。
    const tide=p.type==='gather'&&gameState.run.scene==='atlantis'?tideInfo():null;
    const tideBonus=tide&&!tide.spent&&p.id===tide.point&&gameState.run.zone===tide.zone?tide:null;
    const firstUseOfDay = !(gameState.run.pointUses[p.id] > 0);
    const pointCharge = () => {
      gameState.run.pointUses[p.id] = (gameState.run.pointUses[p.id] || 0) + 1;
      // ⚠️ 一次性点位**不能在这里**打标记：adventure 类点位是先弹窗、等玩家选完才给奖励，
      // 提前打标记会让 adventure() 读到"自己刚打上的 pt_ 标记"而直接跳到"这里已被搜刮"分支
      // （山顶祭坛就是这样永远拿不到遗物的）。adventure 类由 reward 回调里的 markDone() 负责打标记。
      if (p.once && p.type !== 'adventure' && p.type !== 'gather') gameState.run.flags['pt_'+p.id] = 1;
      st.stamina -= en;
      const dm2 = (DIFFICULTIES[gameState.run.difficulty] && DIFFICULTIES[gameState.run.difficulty].drainMul) || 1;
      st.hunger = Math.max(0, st.hunger - Math.round(4 * dm2));
      st.thirst = Math.max(0, st.thirst - Math.round(5 * dm2));
    };

    // ---- 动手之前先确认"这次真的能进行"（不能干的事一律不扣体力、不占当日次数）----
    // 狩猎：猎物是随机抽的，可能抽不到（比如全是夜行猎物、白天来）；首领还要先弹"确定讨伐？"。
    //       以前这些都发生在扣费之后 → 玩家在蛛巢点开、看到蜘蛛女王、点撤退，体力就白没了，
    //       而且当日次数也被占掉，再点只会显示"今天这里已经来过了"。
    let huntTarget = null;
    if (p.type === 'hunt') {
      // 过滤器：夜行猎物白天不出现；带 minDay 的（洞穴熊=第30天起）没到日子也不出现
      // ⚠️ 山洞里的洞穴熊：作者 2026-09-17 定「山洞内一直有概率出现洞穴熊」——所以洞内狩猎点
      //    （p.id 以 cave_ 开头）不吃 minDay 门槛，洞外拦路那条还按第 30 天起算。
      const caveNow = /^cave_/.test(p.id || '');
      let pool = p.enemies.map(e => ENEMIES[e]).filter(e => e && !(e.nightOnly && !isNight()) && (caveNow || !e.minDay || gameState.run.day >= e.minDay));
      // 「海盗出没」作者 2026-09-22 定案：**海盗头目不是每次都在**。
      //   头目按 cond.dayMod（每 5 天）出现一次；其余日子船上只有小喽啰（海盗×2）。
      //   这样这个点位每天可刷、不会空转，玩家也能稳定练手/取材，而头目的稀有掉落不会被刷烂。
      if (p.id === 'sea_pirate') {
        const bossDay = !p.cond || !p.cond.dayMod || (gameState.run.day % p.cond.dayMod === 0);
        pool = bossDay ? pool.filter(e => e.boss) : pool.filter(e => !e.boss);
        if (!pool.length) pool = [ENEMIES.pirate].filter(Boolean);
        // 非头目日固定来两只小喽啰（作者要求"放上海盗小怪"，不是 50% 概率来一只——
        // 那样这个点位有时只剩一只杂兵，点起来很没意思）
        if (!bossDay) {
          const tg0 = pool[0];
          if (tg0 && !tg0.boss) {
            pointCharge();
            // ⚠️ 小喽啰日必须用 textMinion：以前这里直接 log(p.text)，而 p.text 写的是
            //    "船长站在船头磨刀——是海盗头目！"，于是打两只杂兵也在喊头目来了
            //    （作者 2026-09-23 反馈"普通海盗的文案和海盗头目的文案一样"）。
            log(p.textMinion || p.text);
            startFight([tg0, tg0], true);
            return;
          }
        }
      }
      if (!pool.length) { log('现在这里没有猎物。', 'warn'); return; }
      huntTarget = pick(pool);
      const bonusDrops = p.huntDrops?.[huntTarget.id];
      if (bonusDrops) huntTarget = {...huntTarget, drops:[...huntTarget.drops, ...bonusDrops]};
      if (huntTarget.id === 'boneguard' && !isNight()) huntTarget = ENEMIES['scorpion'];
      if (huntTarget.boss) {
        const tgt = huntTarget;
        const run = gameState.run, {scene, zone} = run;
        startFight(tgt, false, () => {
          if (gameState.run !== run || scene !== run.scene || zone !== run.zone) return false;
          if (!pointAvailable(p) || run.stats.stamina < en) {
            log(!pointAvailable(p) ? pointStatus(p) : '体力不支，先休息吧。', 'warn');
            return false;
          }
          pointCharge();
          log(p.text);
          return true;
        });
        return;
      }
    }
    // 只在选了喂草之后才计时和扣费。关闭窗口、没带草或重复点选都不扣。
    if(p.id==='grass_horse'){
      const run=gameState.run;
      let tried=false;
      showOverlay({title:p.name,text:p.text,choices:[
        {label:'拿茅草喂它',hint:'茅草×5，成功率 50%。驯服后赶路时间缩短 30%。',ok:()=>{
          if(tried||run!==gameState.run||run.scene!=='grassland'||!pointAvailable(p)||run.combat||run.death)return;
          if(run.stats.stamina<en){log('体力不支，先休息吧。','warn');return;}
          if(!hasItem('thatch',5)||!removeItem('thatch',5)){log('野马一见你就往后退。带 5 份茅草来喂它，才有机会靠近。','warn');return;}
          tried=true;
          pointCharge();
          if(chance(.5)){
            run.flags.horse=1;
            log('野马低头吃起了你手里的草，肯跟你回营地了。以后赶路少花 30% 的时间。','good');
            diaryAdd('我驯服了一匹野马。');
          }else{
            applyHarm(10);
            log('野马把你掀翻了。生命 −10，茅草也撒了一地。明天还能再试。','danger');
            if(run.stats.hp<=0){die('野马的一蹄要了你的命。');return;}
          }
          addMin(pointMinutes(p,tt));change();
        }},
        {label:'不打扰它',hint:'',ok:()=>{tried=true;}}
      ]});
      return;
    }
    // 守卫已清（或无守卫）且确认能干：这里才真正开始本次采集
    pointCharge();
    // 采集类先扣时间（作者 2026-09-19：先花时间，再遇怪，打赢才收获）——末尾那次 addMin 会跳过它
    const timePaidEarly = (p.type === 'gather');
    const quiet=timePaidEarly && !p.guard && !p.risk && Fieldwork.quietOpening(gameState.run,gameState.run.scene);
    if (timePaidEarly) {
      addMin(pointMinutes(p,tt));
    }

    if (p.type === 'gather') {
      // ⚠️ 作者 2026-09-19 定次序：**先花时间 → 可能遇到怪（打赢再继续）→ 才收获**。
      //    以前是先把产出算完、日志写"获得：…"，最后才扣时间；真遇到怪时东西也已经进包了，
      //    日志看着像"白拿到手之后才花时间"。现在遇袭就先去打，赢了才按本场战斗的记录结算。
      // 本次作业已经打过梦魇或噩梦难度守卫，不再额外抽一次野兽袭击。
      // 固定守卫仍照常守矿。读档后由战斗保存的采集阶段恢复同一条规则。
      if(!quiet && !passedNightmare && !(passedGuard && NightWatch.active(gameState.run))) {
        const sc0 = sceneOf(gameState.run.scene);
        const danger = sc0 ? sc0.danger : 3;
        const pool = (typeof AMBUSH_MONSTERS !== 'undefined' ? AMBUSH_MONSTERS[gameState.run.scene] : []) || [];
        let amb = 0.10, rabbit = 0;
        if (danger <= 2) { amb = 0.05; rabbit = 0.10; }
        else if (danger >= 4) { amb = 0.20; }
        const protection = lanternRiskMul();
        amb *= protection; rabbit *= protection;
        if (rabbit && chance(rabbit) && ENEMIES.rabbit) ambush = ENEMIES.rabbit;
        else if (pool.length && chance(amb)) ambush = ENEMIES[pool[Math.floor(deps.rng.random() * pool.length)]];
        if (!ambush && p.risk && ENEMIES[p.risk] && chance(0.25 * protection)) ambush = ENEMIES[p.risk];
        // 海底远程精英只在海沟、深渊和圣殿出没，作者 2026-09-19
        if (!passedGuard && !ambush && gameState.run.scene === 'atlantis' && ['trench','abyss','sanctum'].includes(gameState.run.zone) && ENEMIES.atlSentry && chance(0.12)) ambush = ENEMIES.atlSentry;
      }
      if (ambush) {
        log(`你刚动手，${ambush.name}突然窜了出来！`, 'danger');
        const tool=usedTool?{id:usedTool.id,source:usedTool.source}:null;
        startFight(ambush,false,null,harvestContext(p,'paid',{firstUseOfDay,tool,tidePoint:tideBonus?.point}));
        return;
      }
      doHarvest(p,usedTool,firstUseOfDay,tideBonus);
    } else if (p.type === 'fish') {
      let q = rnd(1,3) * diff;
      if (gameState.run.identity === 'fisher') q = Math.round(q * 1.5);
      q = Math.max(1, Math.round(q * (WEATHER[gameState.run.weather].eff)));
      const intoBag = gainItem('fish', q);
      log(p.text || '鱼线一动，你提起一条银亮的鱼。');
      if (intoBag) {
        Fieldwork.notice(gameState.run,p.id);
        log(`获得：鱼×${q}。`, 'good');
      }
      awardExperience('gather',deps.EXP_GATHER);
      if (p.need && p.need.item && DURA[p.need.item] !== undefined) drainById(p.need.item);
    } else if (p.type === 'hunt') {
      // 猎物已经在上面 pre-flight 里抽好（首领还得等玩家点"迎战"才会扣费开打）
      log(p.text);
      startFight(huntTarget);
    } else if (p.type === 'trap') {
      if (!removeItem('trap', 1)) { log('没有陷阱了。', 'warn'); return; }
      gameState.run.traps = gameState.run.traps || { placed: 0 };
      gameState.run.traps.placed++;
      gameState.run.traps.day = gameState.run.day;
      // 立刻更新晨报里的陷阱条目：让玩家在"每日晨报"里能看到"已经埋好了，等明天"
      gameState.run.dailyReport = gameState.run.dailyReport || { day: gameState.run.day, ranch: null, trap: null };
      const prev=gameState.run.dailyReport.trap;
      if(prev?.caught&&!prev.done)prev.placed=gameState.run.traps.placed;
      else gameState.run.dailyReport.trap = { waiting: true, placed: gameState.run.traps.placed };
      log('你在兽径旁设了陷阱。明早打开「每日晨报」，就能看看逮到了什么。', 'good');
      awardExperience('gather',deps.EXP_GATHER);
    } else if (p.type === 'drift') {
      const foundBottle = p.id === 'river_drift' && deps.story.findBottle();
      if (chance(0.6)) {
        const roll = deps.rng.random();
        if (roll < 0.5) { const q = rnd(1,3); gainItem('wood', q); log(`你捞起几根上游漂来的木头（木材×${q}）。`, 'good'); }
        else if (roll < 0.8) { gainItem('plank', 1); log('你捞起一块完整的木板。', 'good'); }
        else if (!foundBottle) log('只有水草和泡沫。');
      } else if (!foundBottle) log('今天河里很干净，什么也没漂来。');
      awardExperience('gather',deps.EXP_GATHER);
    } else if (p.type === 'adventure') {
      adventure(p);
    } else {
      // （farm / trade / townTrade / townMission / townInfo / atlTrade 这些弹窗类点位
      //   已在前面统一提前返回，不会走到这里，也不再扣体力/当日次数）
    }

    // 精神见底（<20）时手会抖、脑子发木：采集类点位耗时 +10%
    const spiritLow = (st.spirit === undefined ? 100 : st.spirit) < 20;
    const spiritSlow = (spiritLow && ['gather','fish','trap','drift'].includes(p.type)) ? 1.1 : 1;
    // 工具每高一级，干活快 20%（斧/镐/刀/网都一样）
    if (!timePaidEarly) addMin(Math.max(1, Math.round((p.time || 15) * (1 - (tt - 1) * 0.2) * spiritSlow * gxTimeMul())));
    if (['fish','trap','drift'].includes(p.type)) gameState.run.gatherCount = (gameState.run.gatherCount || 0) + 1;
    if (p.type === 'gather' && !quiet && chance(0.05)) triggerRandomEvent(gameState.run.scene);
    change();
  }

// 只在真正开战时记录点位。守卫战还没有扣费，普通遇袭则只差收获。
function harvestContext(p,stage,details={}){
    return {harvest:{id:p.id,scene:gameState.run.scene,zone:gameState.run.zone,stage,...details}};
  }

function resumeHarvest(pending){
    const run=gameState.run;
    if(run.scene!==pending.scene||run.zone!==pending.zone)return;
    const p=pointsOf().find(entry=>entry.id===pending.id);
    if(!p)return;
    if(pending.stage==='nightmare'&&['gather','fish'].includes(p.type)){doPoint(p,false,true);return;}
    if(p.type!=='gather')return;
    if(pending.stage==='guard'){doPoint(p,true);return;}
    if(pending.stage!=='paid')return;
    const tool=p.need?.tool?selectedTool(p.need.tool,undefined,pending.tool):null;
    const t=pending.tidePoint===p.id&&tides.find(t=>t.point===p.id&&t.zone===run.zone);
    doHarvest(p,tool,pending.firstUseOfDay,t?{...t,qty:tideQuantity(t)}:null);
  }

function doHarvest(p,usedTool,firstUseOfDay,tide){
      const diff=DIFFICULTIES[gameState.run.difficulty].resMul;
      const tt=usedTool?.tier||1;
      let got = [];
      let weff = (gameState.run.scene === 'atlantis') ? 1 : WEATHER[gameState.run.weather].eff;
      if (p.id === 'river_snow') weff = 1; // 降雪不应反过来减少可收集的积雪；季节减产仍保留。
      if (p.cond && p.cond.rain && (gameState.run.weather === 'rain' || gameState.run.weather === 'storm')) weff = 1.0;   // 雨天专属资源(蘑菇等)雨天不扣收益
      if (weff < 1 && p.yields.some(y=>!y.fixed) && gameState.run.weatherWarned !== gameState.run.weather) { gameState.run.weatherWarned = gameState.run.weather; log(`【${WEATHER[gameState.run.weather].name}】这天气采到的东西会少 ${Math.round((1 - weff) * 100)}%，雨天才有的东西不受影响。`, 'warn'); }
      let bagFull = 0;
      const flags = gameState.run.flags;
      const onceKey = 'pt_'+p.id;
      const firstKey = 'harvestFirst_'+p.id;
      const first = p.firstYield && !flags[firstKey] ? p.firstYield : null;
      const daily = p.dailyFirstYield && firstUseOfDay ? p.dailyFirstYield : null;
      const bonus = first || daily;
      const yields = (p.once && flags[onceKey] ? [] : p.yields).filter(y => !bonus || y.id !== bonus.id);
      if (bonus) yields.push({id:bonus.id,min:bonus.qty,max:bonus.qty,fixed:true});
      if(tide){
        yields.push({id:tide.item,min:tide.qty,fixed:true});
      }
      for (const y of yields) {
        if (y.chance && !chance(y.chance)) continue;
        let q = qtyParse(y.min === undefined ? 1 : y.min);
        if (y.max !== undefined) q = rnd(y.min, y.max);
        // 季节采集倍率（数值平衡 P2-3a）：SEASONS 里写着 gatherMul（春 1.1 / 冬 0.6），
        // 季节描述也写着"采集+10%""严寒采集-40%"，但产量公式**从来没读过这个字段** —— 死数据。
        // 接上之后，"冬天外出采集变少"这条设计才真正兑现。
        const seasonMul = seasonInfo().gatherMul || 1;
        const exact=q * diff * weff * (1 + (tt - 1) * 0.18) * gxYieldMul() * seasonMul;
        // 高级工具的零头跨次累计，不再每次独立取整抹掉收益。低于1的保底不欠债。
        const carryKey=`${p.id}:${y.id}:${tt}`;
        const carry=tt>1 && Number.isFinite(gameState.run.gatherRemainders?.[carryKey]) ? Math.max(-0.5,Math.min(0.5,gameState.run.gatherRemainders[carryKey])) : 0;
        q=Math.max(1,Math.round(exact+carry));
        if(tt>1 && exact>=1){gameState.run.gatherRemainders=gameState.run.gatherRemainders||{};gameState.run.gatherRemainders[carryKey]=exact+carry-q;}

        if (y.id === 'wood' && gameState.run.identity === 'woodcutter') q = Math.round(q * 1.5);
        if ((y.id === 'herb') && gameState.run.identity === 'herbalist') q = q * 2;
        if (y.fixed) q = y.min;
        // 小满只帮忙收常规物资。把每种物品的零头存成十分之一，失败时也不会消耗它。
        const helpKey = flags.xiaoman && !p.once && !y.fixed && ['mat','food','drink'].includes(ITEMS[y.id]?.cat)
          ? 'xiaoman:' + y.id : '';
        let remainder = 0;
        if (helpKey) {
          const tenths = q + Math.round((gameState.run.gatherRemainders?.[helpKey] || 0) * 10);
          const extra = Math.round(tenths / 10);
          q += extra;
          remainder = (tenths - extra * 10) / 10;
        }
        if (gainItem(y.id, q)) {
          if (helpKey) (gameState.run.gatherRemainders ||= {})[helpKey] = remainder;
          if(tide&&y.id===tide.item&&y.fixed)log(tide.text);
          CompanionRules.onGather(gameState.run,p,y.id);
          if (first && y.id === first.id) flags[firstKey] = 1;
          const prefix = `${ITEMS[y.id].name}×`, existing = got.findIndex(v => v.startsWith(prefix));
          if (existing >= 0) got[existing] = prefix + (Number(got[existing].slice(prefix.length)) + q);
          else got.push(prefix + q);
        }
        else bagFull++;
      }
      // 伐木专精：每次砍树额外 +0.5 / +1 木材。0.5 这种零头攒够 1 份才给（日志写明是技能给的）
      if (gxWoodExtra() > 0 && p.need && p.need.tool === 'axe' && (p.yields || []).some(y => y.id === 'wood')) {
        gameState.run.woodBonus = (gameState.run.woodBonus || 0) + gxWoodExtra();
        const ex = Math.floor(gameState.run.woodBonus);
        if (ex > 0) {
          gameState.run.woodBonus -= ex;
          if (gainItem('wood', ex)) { got.push(`木材×${ex}`); log(`【伐木专精】额外多得 木材×${ex}。`, 'good'); }
        }
      }
      if (bagFull) { log('有些东西没能装进背包。', 'danger'); notifyBagFull(); }
      if (p.text) log(p.text);
      // 砍树彩蛋：所有身份通用，10% 概率遇到超大美人松，额外 +7 木材；连着两次遇上解锁紫成就
      if (p.need && p.need.tool === 'axe' && (p.yields || []).some(y => y.id === 'wood')) {
        if (chance(0.1 + gxPineBonus())) {
          gainItem('wood', 7);
          log('这棵美人松真粗！你多砍了 7 份木材。', 'blue');
          // 别在"获得"清单里另起一个名字，免得玩家以为"美人松木材"是另一种材料——直接并进木材那一项
          const wi = got.findIndex(s => s.indexOf('木材×') === 0);
          if (wi >= 0) got[wi] = `木材×${parseInt(got[wi].slice(3), 10) + 7}`;
          else got.push('木材×7');
          gameState.run.pineStreak = (gameState.run.pineStreak || 0) + 1;
          if (gameState.run.pineStreak >= 2) achUnlock('bigPine');
        } else {
          gameState.run.pineStreak = 0;   // 断了一次就得重新连
        }
      }
      if (p.rareFishChance && chance(p.rareFishChance)) {
        const RF = ['rareFishA','rareFishB','rareFishC','rareFishD','rareFishE'];
        const rid = RF[Math.floor(deps.rng.random() * RF.length)];
        if (gainItem(rid, 1)) got.push(`${ITEMS[rid].name}×1`);
        log(`网里还兜着一条罕见的鱼：${ITEMS[rid].name}！`, 'good');
      }
      if (p.id==='river_stones' && CompanionRules.pointsToFish(gameState.run) && gainItem('fish',1)) {
        flags.cupPoolFished=true;
        got.push(ITEMS.fish.name+'×1');
        log('小螃蟹敲了敲石头。你翻过来一看，底下还真藏着条鱼。','good');
      }
      if (p.once && !bagFull && got.length) flags[onceKey] = 1;
      if (p.once && !bagFull && yields.some(y => y.id === 'deepCore')) flags.corePointRecords = 1;
      if (got.length) {
        Fieldwork.notice(gameState.run,p.id);
        log(`获得：${got.join('、')}。`, 'good');
      }
      else log('一无所获。', 'warn');
      // 河畔撒网后隔一天恢复，只暂停渔网，不影响鱼竿。
      if (p.id === 'river_net') {
        gameState.run.flags.riverNetBan = gameState.run.day + 1;
        log('鱼群散开了，后天再来撒网吧。这两天还可以用鱼竿钓。', 'sys');
      }
      awardExperience('gather',deps.EXP_GATHER);
      if (p.need) { if (p.need.tool) wearSelectedTool(usedTool); if (p.need.item && DURA[p.need.item] !== undefined) drainById(p.need.item); }
      gameState.run.gatherCount=(gameState.run.gatherCount||0)+1;
  }

function adventure(p) {
    const id = p.id;
    // adventure 类点位是"先弹窗、玩家选完才给奖励"，所以一次性标记要等真正拿到东西才打。
    // 否则玩家关掉弹窗/选了"算了"，这个只该搜刮一次的点位就白白作废（山顶祭坛拿不到遗物就是这个坑）。
    const markDone = () => { if (p.once) gameState.run.flags['pt_' + p.id] = 1; };
    // 点位已扣过体力与次数。选完才结算奖励，不能再按日限、天气重判。
    const showOnce = (opts) => {
      const run = gameState.run;
      let picked = false;
      (opts.choices || []).forEach(c => {
        const orig = c && c.ok; if (typeof orig !== 'function') return;
        c.ok = function () {
          if (picked || run !== gameState.run || run.ending || run.death) return;
          if (p.once && gameState.run.flags['pt_' + p.id] && !altarReady(p) && !onceRewardMissing(p)) { log(pointStatus(p) || '这里已经找过了。', 'warn'); return; }
          if (p.id === 'sea_rescue' && run.flags.xiaoman) return;
          picked = true;
          const result = orig.apply(this, arguments);
          // 弹窗是在回调前关的。此处再刷新，布条、石板和背包才会一起更新。
          if (run === gameState.run && !run.combat && !run.ending && !run.death) {
            change();
            if (p.once && run.flags['pt_'+p.id] && !run.death && !run.ending) deps.save();
          }
          return result;
        };
      });
      showOverlay(opts);
    };
    const choices = [];
    if (id === 'forest_hive') {
      // 养蜂人：蜂群认得他 —— 必定拿到蜂蜜，还额外多产（30% +1、10% 再 +2），也不会被蛰
      {
        const isBee = (gameState.run.identity === 'beekeeper');
        choices.push({ label:'冒险取蜜', hint: isBee ? '养蜂人能安全取蜜，还有机会多拿几份。' : '有 60% 的机会取到一份蜂蜜，失手会中毒并损失 8 点生命。', text:'你屏住呼吸，把手伸进蜂巢。', ok:()=>{
          if (isBee) {
            let q = 1;
            if (chance(0.30)) q += 1;
            if (chance(0.10)) q += 2;
            if (gainItem('honey', q)) {
          Fieldwork.notice(gameState.run,'forest_hive');
          log(`你绕开蜂群，从巢边取了蜂蜜×${q}。`, 'good');
        }
            addMin(20);
            return;
          }
          if (chance(0.6)) { if (gainItem('honey',1)) log('你抢到了一块滴着蜜的蜂房！获得：蜂蜜×1。','good'); }
          else { applyHarm(8); gameState.run.statuses.poison = Math.max(gameState.run.statuses.poison, 3); log('野蜂追了上来，你被蜇了好几下。生命 −8，已中毒。','danger'); if (gameState.run.stats.hp<=0) die('野蜂的毒要了你的命。'); }
          addMin(20);
        } });
      }
      choices.push({ label:'还是算了', hint:'无风险', ok:()=>{ log('你悄悄退开，蜂群没有发现你。'); } });
    } else if (id === 'quarry_pit') {
      choices.push({ label:'进去看看', hint:'可能挖到矿石，也可能惊动洞里的蜘蛛。', ok:()=>{ if (chance(0.35)) { log('蛛网后闪过黑影！'); startFight(ENEMIES.spider); } else { gainItem('stone', rnd(2,4)); gainItem('ironore', rnd(1,2)); log('你在废矿坑里敲下不少矿石。','good'); addMin(30);} } });
      choices.push({ label:'太黑了，退出来', hint:'无风险', ok:()=>{ log('你退回了阳光下。'); } });
    } else if (id === 'desert_remains') {
      // 白骨旁的破包裹只搜一次：翻过就没了（无论翻到金币还是被沙蝎咬）。
      // 以前没打标记 → 能反复翻，等于无限金币。选"合十离开"不打标记，后悔了还能回来翻。
      choices.push({ label:'搜刮包裹', hint:'可能得金币，或窜出沙蝎（-8 生命）', ok:()=>{ if (chance(0.5)) { const n = rnd(2,4); if (gainItem('coin', n)) log(`破包裹里竟有几枚古金币！获得：金币×${n}。`,'good'); } else { applyHarm(8); log('包裹里蹿出一只沙蝎，蜇了你一下。生命 −8。','danger'); if (gameState.run.stats.hp<=0) die('你倒在了白骨旁。'); } markDone(); addMin(20);} });
      choices.push({ label:'合十离开', hint:'精神+1', ok:()=>{ gameState.run.stats.spirit = Math.min(100, gameState.run.stats.spirit+1); log('你为他掩上一点沙，心里平静了一些。'); } });
    } else if (id === 'cave_slate') {
      showOnce({ title:'洞中遗迹', text:'岩壁上刻着「亚克兰蒂斯陆上哨站」。字下画着几个人，正从小船上把伤者抬进洞里。石缝里卡着一块脱落的石板。', choices:[{ label:'带走石板', ok:()=>{ if (gainItem('slate',1)) { markDone(); log('获得：石板×1。','good'); deps.story.found('cave'); } } }]});
      return;
    } else if (id === 'peak_altar') {
      // 材料齐了就直接在这里开仪式（原来只有右下角那个小按钮，玩家极容易漏看）
      if (!gameState.run.flags.ended_C && hasItem('relic') && invCount('slate') >= 3 && hasItem('dragonbone')) {
        showOnce({ title:'远古祭坛', text:'三块石板正好能拼进凹槽。你把遗物靠近祭坛，手里的龙骨就跟着颤了起来。', choices:[
          { label:'举行祭坛仪式', hint:'遗物 + 石板×3 + 龙骨（记为章节目标，获得 50 魂点）', ok:()=>{ doPeakRitual(); } },
          { label:'再等等', hint:'先不举行', ok:()=>{ log('你把手收了回来。'); } },
        ]});
        return;
      }
      if (gameState.run.flags['pt_' + p.id] && !onceRewardMissing(p)) {
        showOnce({ title:'远古祭坛', text:'祭坛的凹槽还没填满。得把遗物、三块石板和龙骨都带来。', choices:[{ label:'知道了', ok:()=>{} }]});
        return;
      }
      showOnce({ title:'远古祭坛', text:'祭坛上刻着和石板一样的字。你搬开凹槽里的碎石，底下藏着一件落满灰的遗物。', choices:[{ label:'带走遗物', ok:()=>{ if (!gainItem('relic',1)) return; markDone(); log('你找到了遗物。先收好，山顶祭坛的仪式要用。','good'); diaryAdd('我把祭坛下找到的遗物揣进了怀里。走了好远，隔着衣服还能感觉到那股凉意。'); } }]});
      return;
    } else if (id === 'peak_eagle') {
      choices.push({ label:'攀上岩壁', hint:'60% 得鹰羽；失手会惊动雪羽鹰', ok:()=>{
        const ok60 = chance(0.6);
        if (ok60) { const n = rnd(1,2); if (gainItem('eaglefeather', n)) log(`鹰不在巢里。获得：鹰羽×${n}。`,'good'); }
        addMin(20);
        if (!ok60) { log('你刚摸到巢沿，一道白影尖啸着俯冲下来——是雪羽鹰！', 'danger'); startFight(ENEMIES.eagle); }
      } });
      choices.push({ label:'太危险了', hint:'无风险', ok:()=>{ log('你放弃了。'); } });
    } else if (id === 'sea_rescue') {
      showOnce({ title:'求救信号', text:'礁石上绑着一条破布。一个年轻人扶着石头，勉强抬起头。「我叫小满……昨晚从商船上掉下来的。你船上还有水吗？」', choices:[
        // ⚠️ 救成功必须 markDone()：这点位是 once:true，但 adventure 类不会自动打标记
        //    （doPoint 只给非 adventure 打），漏了就会像玩家反馈的那样"救了四个小满"。
        { label:'救他上筏（需要淡水×2）', need:{ water:2 }, ok:()=>{ if (invCount('water') < 2) { log('还得带两份淡水来。', 'warn'); return; } removeItem('water',2); gameState.run.flags.xiaoman = 1; markDone(); log('小满留在营地帮忙。日常采集的材料、食物和饮水多 10%，夜里有野兽来袭时他会叫醒你。','good'); diaryAdd('我救了一个叫小满的人。岛上不再只有我一个了。'); } },
        { label:'先回去准备', ok:()=>{ log('你指了指绑着布条的礁石。「我认得这儿，等我带水回来！」'); } },
      ]});
      return;
    } else if (id === 'cove_chest') {
      choices.push({ label:'撬开它', hint:'有 70% 的机会找到金币，失手会触发机关，损失 10 点生命。', ok:()=>{ if (chance(0.7)) { const n = rnd(2,5); if (gainItem('coin', n)) log(`生锈的宝箱里滚出金币！获得：金币×${n}。`,'good'); } else { applyHarm(10); log('箱子里有机关！飞针擦过你的手臂。（-10 生命）','danger'); if (gameState.run.stats.hp<=0) die('锈箱里的机关要了你的命。'); } addMin(20);} });
      choices.push({ label:'不敢碰', hint:'无风险', ok:()=>{ log('你离开了宝箱。'); } });
    } else if (id === 'ruins_slate') {
      showOnce({ title:'遗迹石板', text:'断柱间立着一块完整的石板。一条刻出来的航线从避风湾出发，尽头标着山顶哨站。', choices:[{ label:'带走石板', ok:()=>{ if (gainItem('slate',1)) { markDone(); log('获得：石板×1。','good'); deps.story.found('ruins'); } } }]});
      return;
    } else if (id === 'ruins_explore') {
      choices.push({ label:'摸进废墟', hint:'可能找到金币，也可能遇到守卫或迷路。', ok:()=>{ const r = deps.rng.random(); if (r < 0.4) { const n = rnd(2,5); if (gainItem('coin', n)) log(`你在废墟里找到古金币×${n}。`,'good'); if (chance(0.3) && gainItem('crystal',1)) log('你还捡到了一块水晶。','good'); } else if (r < 0.7) { log('石像的阴影动了！'); startFight(ENEMIES.guard); } else { gameState.run.stats.spirit = Math.max(0, gameState.run.stats.spirit-8); log('你在断壁间迷了路，许久才转出来。（精神-8）','warn'); } addMin(30);} });
      choices.push({ label:'只在边缘看看', hint:'无风险', ok:()=>{ log('你沿着外墙走了一圈。'); } });
    } else {
      log('你在这里转了一圈，没什么特别的。');
    }
    if (choices.length) showOnce({ title:p.name, text:p.text, choices });
  }
    return Object.freeze({pointsOf,tideInfo,lightLevel,altarReady,onceRewardMissing,pointAvailable,shortPt,pointStatus,riverNetBanned,pointMinutes,pointEnergy,pointReason,doPoint,resumeHarvest,adventure});
  }
  return Object.freeze({create});
})();
