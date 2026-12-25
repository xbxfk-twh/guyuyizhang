/* objectives：业务规则的唯一实现；Game 保留调用接口与装配。 */
const ObjectiveRules = (() => {
  function create(deps) {
    const gameState=deps.gameState;
    const invCount=(...args)=>deps.invCount(...args);
    const hasItem=(...args)=>deps.hasItem(...args);
    const knowsBlueprint=(...args)=>deps.knowsBlueprint(...args);
    const seasonInfo=(...args)=>deps.seasonInfo(...args);
    const materialCount=(...args)=>deps.materialCount(...args);
    const priceOf=(...args)=>deps.priceOf(...args);
function pirateSchedule() {
      const run=gameState.run, day=run.day;
      const p=deps.sceneOf('sea').zones.sea.points.find(x=>x.id==='sea_pirate');
      const next=Math.max(p.cond.day,day+(run.pointUses[p.id]?1:0));
      const due=Math.ceil(next/p.cond.dayMod)*p.cond.dayMod;
      return {due,trackFrom:Math.max(p.cond.day,due-2)};
    }

function currentObjective(track) {
    if (!gameState.run) return '';
    const run=gameState.run,day=run.day;
    if(track==='pirate'){
      const {due}=pirateSchedule();
      return due===day?'头目今天在船上。去「海域 → 近海」，找标着「头目」的「海盗」。':`第 ${due} 天头目出海。去「海域 → 近海」找「海盗」。`;
    }
    if(track==='dive'&&run.scene!=='atlantis'){
      const route=deps.canTravel('atlantis');
      if(!route.ok)return route.reason;
      return run.atlantis?.stoneActive?'装备齐了。可从传送石下潜。':'装备齐了。去海域 → 沉船湾 → 远方的海沟。';
    }
    if(track==='furnace'){
      if(run.furniture.fr3)return '高炉已建好，可以熔炼玄铁和秘银了。';
      const id=run.furniture.fr2?'fr3':run.furniture.fr1?'fr2':'fr1';
      const f=FURNITURE.find(v=>v.id===id),result=deps.canBuildFurniture(id);
      return f.name+' · '+(result.ok?'材料已齐，去营地建造。':result.reasons[0]);
    }
    if(run.difficulty==='nightmare'&&!run.flags.ended_N&&(run.flags.boss_sunkenKing||run.killCount?.sunkenKing))return '回深水圣殿，挑战噩梦之源。';
    // 凑齐结局 C 材料后，直接指路山顶祭坛（传送石/亚克兰蒂斯的入口）
    if (gameState.run.scene !== 'atlantis' && !gameState.run.flags.ended_C && hasItem('relic') && invCount('slate') >= 3 && hasItem('dragonbone')) return '遗物、三块石板和龙骨都找齐了。回山顶祭坛举行仪式吧。';
    if (gameState.run.flags.ended_C && gameState.run.scene !== 'atlantis' && !gameState.run.atlantis?.stoneActive && !gameState.run.atlantis?.visited) return '回山顶查看传送石。按三块石板上的提示，记住符文的顺序，找出成对的符文，再点亮九格，就能去亚克兰蒂斯了。';
    if (gameState.run.difficulty === 'legend' && (gameState.run.buildings.house < 0 || gameState.run.buildings.storage < 0 || gameState.run.buildings.fire < 0)) return '传奇难度得自己搭帐篷、生篝火、造储物箱。先在附近收集材料，再回营地建造。';
    if (gameState.run.stats.hunger < 30 || gameState.run.stats.thirst < 30) return seasonInfo().name === '冬'
      ? '先解决吃喝。附近有野莓和野菜，河畔的雪带回去烧开就有淡水喝。'
      : '先解决吃喝。去河畔取水，路上摘些野莓或野菜。';
    if (gameState.run.scene === 'atlantis' || deps.story.known('king')) return deps.story.routeHint();
    if((day===1||Fieldwork.readyAt(run))&&run.tut==null){
      const tip=Fieldwork.roleTip(run);
      if(tip)return tip;
    }
    if (day === 1) return '帐篷和篝火都搭好了。点一下看看怎么用，再去附近找吃的。';
    if(gameState.run.atlantis?.unlocked)return '去礁石栖息地检查潜水装备，带上灯再去探索遗迹。';
    const hasAxe = hasItem('axeStone') || hasItem('axeIron') || hasItem('axeSteel');
    const hasPick = hasItem('pickStone') || hasItem('pickIron') || hasItem('pickSteel') || hasItem('pickBlack');
    if (!hasAxe && !hasPick) return '做一把石斧或石镐（各需木材×2、燧石×2）。';
    if (!gameState.run.furniture.wb1 && !gameState.run.furniture.wb2 && !gameState.run.furniture.wb3) return '用 4 块木板和 4 块石头搭个工具台，就能做更多东西了。';
    if(gameState.run.buildings.watch===0 && materialCount('plank')<8)return '在制作页削木板、制木杆，给瞭望台备料。4 份木材能削出 2 块木板，装备铁斧或钢斧能多削 1 块。';
    if (gameState.run.buildings.watch === 0) return '用木杆×8、木板×8、藤蔓×4 建一级瞭望台，就能看见草地、荒漠和山洞。';
    if (!gameState.run.flags.firstTrade && day < 5) return '这几天留心海面。要是有船靠岸，就可以拿多余的东西去换点盐。';
    if (run.laochao.arrived && run.minute>=360 && run.minute<22*60 && !run.flags.firstTrade && !run.flags.metTrader) return '老潮的船靠岸了。回营地找他，看看手里的东西能换些什么。';
    if (!gameState.run.furniture.fr1 && !gameState.run.furniture.fr2 && !gameState.run.furniture.fr3) return '造简易熔炉（黏土×6、石头×6），把铁矿石炼成铁锭。';
    if (!hasItem('axeIron') && !hasItem('pickIron')) return '先打把铁镐，去采石场深处挖铁矿。铁锭够了，再做把铁斧。';
    if (gameState.run.buildings.wall === 0 && day >= 5) return '夜里有野兽出没。用 20 份木材在营地围一圈栅栏。';
    if (gameState.run.buildings.watch === 1) return '把瞭望台升到二级，就能望见山顶和大海。需要木板×16、铁钉×8、绳索×2。';
    if (gameState.run.buildings.dock < 2) return '在营地建船坞，再用竹子×20、藤蔓×10、木材×10 扎一艘木筏。';
    if (gameState.run.buildings.watch === 2 && !hasItem('spyglass')) {
      const mats = Object.entries(deps.craftIn(recipe('r_spyglass'))).map(([id,n])=>ITEMS[id].name+'×'+n);
      return '去精工工具台做望远镜，升级三级瞭望台要用。' + mats.join('、');
    }
    if (!hasItem('seachart')) {
      if (gameState.run.fame < 2) return '想买海图，盐镇声望得达到 2。先去告示板接委托，再去酒馆找情报贩子。';
      return `盐镇酒馆的情报贩子卖海图，今天要 ${priceOf(150, false, 'seachart')} 金币。想攒金币，可以去打海盗或遗迹的守卫。`;
    }
    if(gameState.run.buildings.dock>=2&&!knowsBlueprint('bpDive'))return '去盐镇酒馆找情报贩子买潜水服图纸。下海前记得带上氧气罩和灯。';
    return '想去海底城，可以收集三块哨站石板，也可以带上海图，从沉船湾下潜。';
  }
    // 每段旅程只记配方编号。数量、仓库和工位状态每次都从实际制作规则读取。
    function recipe(id) {
      const raw=typeof id==='string' && RECIPES.find(r=>r.id===id && !r.legacyPlank);
      return raw ? deps.craftRecipe(raw) : null;
    }
    function trackRecipe(id) {
      const st=gameState.run, r=id && recipe(id);
      if (!st || st.combat || st.death || st.ending || (id!==null && (!r || r.needBp && !knowsBlueprint(r.needBp,materialCount)))) return {ok:false};
      const prev=st.recipeGoal;
      if (r) st.recipeGoal=r.id; else delete st.recipeGoal;
      const saved=deps.save();
      if (!saved.ok) {
        if (prev===undefined) delete st.recipeGoal; else st.recipeGoal=prev;
        return saved;
      }
      deps.change();
      return {ok:true};
    }
    function craftGoal() {
      const st=gameState.run;
      if (!st?.recipeGoal || st.death || st.combat || st.ending) return null;
      const r=recipe(st.recipeGoal);
      if (!r) return null;
      const stock=deps.warehouseSite()==='sea'?['sea']:['island','cellar'];
      const need=deps.craftIn(r), missing={}, stored={};
      for (const [id,qty] of Object.entries(need)) {
        const here=materialCount(id);
        if (qty<=here) continue;
        const available=Math.max(here,deps.supplyCount(id,stock));
        if (qty>available) missing[id]=qty-available;
        if (available>here) stored[id]=Math.min(qty,available)-here;
      }
      const status=deps.canCraft(r);
      return {id:r.id,name:r.name,station:r.station,missing,stored,ready:status.ok,reason:status.reason||''};
    }
    return Object.freeze({currentObjective,pirateSchedule,trackRecipe,craftGoal});
  }
  return Object.freeze({create});
})();
