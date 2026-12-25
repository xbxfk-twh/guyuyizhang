const RefugeRules = (() => {
  const {map,rooms,locations,routes,materials,names} = RefugeData;
  const gateZones = {lanternGate:'ch3Lantern',pumpGate:'ch3Pumps'};
  const gateEnemies = {lanternGate:'refugeLanternGuard',pumpGate:'refugePumpGuard'};
  const safe = '干爽', shallow = '浅水', deep = '黑雾';
  const supplies = ['lanternSupplies','pumpSupplies'];
  const packId = 'refugePatrolPack';
  const porridgeDailyLimit = 3;
  const isInterior = zone => Object.hasOwn(rooms,zone);
  const isZone = zone => Object.hasOwn(map,zone) || isInterior(zone);
  const dryShelter = isZone;
  const opened = run => !!run?.flags?.storyClue_patrol;
  const stateOf = run => run?.chapter3 || {};
  const completed = state => state.lanternGate && state.pumpGate;
  const protectedNow = (run, tick=run.tick||0) =>
    run.equipment.accessory === 'refugeFilter' || (stateOf(run).filterUntil || 0) > tick;

  // 备用回路只能先接一路。任意一闸修好后，另一端恢复，闸和守卫仍要亲自处理。
  const powered=(s,line)=>!!(s && (s.feed===line||s.lanternGate||s.pumpGate));
  function level(zone,state,wellQuiet) {
    switch (zone) {
      case 'ch3Lantern': return state.lanternGate ? safe : shallow;
      case 'ch3Garden': return state.garden ? safe : shallow;
      case 'ch3West': return state.lanternGate ? shallow : deep;
      case 'ch3Pumps': return state.pumpGate ? safe : powered(state,'pumps') ? shallow : deep;
      case 'ch3Well': return wellQuiet ? safe : deep;
      default: return safe;
    }
  }

  function normalize(run) {
    if (!run?.chapter3 || typeof run.chapter3 !== 'object') return;
    const state = run.chapter3;
    for (const key of [...supplies, 'outerSeen', 'earlyInvite', 'royalBadge', 'plans', 'lanternGate', 'pumpGate', 'garden',
      'lanternCleared', 'pumpCleared', 'liftCleared', 'arrived', 'epilogue', 'names', 'signed', 'patrolPack']) {
      if (state[key]) state[key]=true; else delete state[key];
    }
    if (!state.plans||!['homes','pumps'].includes(state.feed)) delete state.feed;
    if (!['stay','leave'].includes(state.outcome)) delete state.outcome;
    if (state.outcome && !completed(state)) delete state.outcome;
    if (state.outcome !== 'leave') delete state.arrived;
    if (!Number.isFinite(state.filterUntil) || state.filterUntil < 0) delete state.filterUntil;
    if (!Number.isFinite(state.exposure) || state.exposure < 0 || state.exposure >= 30) delete state.exposure;
  }

  function escapeStep(zone) {
    return {ch3Well:'ch3Pumps',ch3Pumps:'ch3Lantern',ch3West:'ch3Lantern',
      ch3Lantern:'ch3Camp',ch3Garden:'ch3Camp',ch3Lift:'ch3Camp',ch3Camp:'habitat',ch3Lane:'ch3Camp'}[zone];
  }

  function create({gameState, tradeFunds, payTrade, change, log, showOverlay, startFight, invCount, metaState, persistPair, save,
    chance, story, addItem, removeItem, canSave, setZone, onGain}) {
    const mobile = () => gameState.run;
    const state = () => stateOf(mobile());
    const at = (zone,scene='atlantis') => mobile()?.scene === scene &&
      (mobile().zone || (scene === 'shore' ? 'saltTown' : '')) === zone;
    const canAct = () => !!mobile() && !mobile().combat && !mobile().death && !mobile().ending;
    const early = () => !!mobile() && mobile().difficulty !== 'nightmare' && !story.known('king') &&
      !mobile().flags.ended_S && !mobile().flags.ended_S2;
    const independent = () => opened(mobile()) && (mobile().difficulty !== 'nightmare'||story.known('king'));
    const porchOpen = () => !independent() && (state().earlyInvite || early() && supplies.every(id => state()[id]));
    const wellQuiet = () => !!mobile()?.killCount?.refugeBoss;
    const waterLevel = zone => isZone(zone)?level(zone,state(),wellQuiet()):'';
    const currentLevel = () => waterLevel(mobile().zone);
    const residentHere = () => independent() && !state().arrived;
    const room = () => residentHere() && mobile().scene==='atlantis' ? rooms[mobile().zone] : null;
    const borrowedBed = () => room()?.bed ? {...room(),heated:powered(state(),'homes')} : null;
    const borrowedWorkshop = station => /^work[1-3]$/.test(station) && Number(station.at(-1))<=(room()?.bench||0);
    const meetingPlace = () => independent() &&
      (at('ch3Camp') && !state().arrived || at('saltTown','shore') && state().arrived);
    const workstation = () => meetingPlace() || borrowedWorkshop('work3');
    const fixedVictory = (enemy, key) => !!(state()[key] || mobile().killCount[enemy]);

    function known(id) {
      const s = state();
      switch (id) {
        case 'refugeEarlyDoor': return porchOpen();
        case 'royalBadge': return !!s.royalBadge;
        case 'refugeOpen': return independent();
        case 'refugePlans': return !!s.plans;
        case 'refugePatrolPack': return !!s.patrolPack;
        case 'refugeLantern': return !!s.lanternGate;
        case 'refugePump': return !!s.pumpGate;
        case 'refugeGarden': return !!s.garden;
        case 'refugeUnseenPumps': return !s.plans;
        case 'refugeBoth': return !!completed(s);
        case 'refugeBossReady': return !!completed(s) && !mobile().killCount.refugeBoss;
        case 'refugeDecision': return wellQuiet() && !s.outcome;
        case 'refugeWellQuiet': return wellQuiet();
        case 'refugeSafeShortcut': return s.outcome==='stay'&&!!s.epilogue;
        case 'refugeOutcome': return !!s.outcome;
        case 'refugeStay': return !!s.epilogue && s.outcome==='stay';
        case 'refugeLeft': return !!s.arrived;
        case 'refugeEvacuating': return s.outcome === 'leave' && !s.arrived;
        case 'refugeReturn': return s.outcome === 'stay' && !s.epilogue;
        case 'refugeResidents': return residentHere();
        case 'refugeRelocated': return !!s.arrived;
        case 'refugeNames': return independent() && story.known('westGate') && !s.names;
        default: return undefined;
      }
    }

    function route(from,to) {
      const row = routes.find(([a,b,,,required]) => ((a===from && b===to)||(a===to && b===from)) &&
        (!required || known(required) || a===to && (required==='refugeEvacuating'||isInterior(from))));
      if (!row) return null;
      const exposed = [waterLevel(from),waterLevel(to)].includes(shallow);
      const multiplier = exposed && mobile().equipment.accessory!=='refugeBoots' ? 1.25 : 1;
      const emergency = mobile().stats.stamina < Math.ceil(row[3]*multiplier) && escapeStep(from)===to;
      return {time:Math.ceil(row[2]*multiplier),energy:emergency ? 0 : Math.ceil(row[3]*multiplier), emergency};
    }

    function routeReason(from,to) {
      if (!independent()) return '先跟澜进村，把桥上的巡灯人接回来。';
      if (to==='ch3Well' && !known('refugeBoth')) return '修好巡灯稳压闸和泵房排水闸，才能从能源泵房下总井。';
      if (!route(from,to)) return '这两处之间没有直路。沿地图上的连线绕过去吧。';
      return '';
    }

    function areas() {
      const from = mobile()?.zone;
      if (!independent() || !(isZone(from) || from==='habitat')) return [];
      const destinations = Object.entries(map)
        .filter(([id])=>id!=='ch3Lift'||known('refugeEvacuating')||from===id)
        .map(([id,[name,x,y]])=>({id,name,x,y,level:waterLevel(id),
          note:id==='ch3Pumps'&&!state().plans?'先往检修平台走。':'',
          kit:(id==='ch3Lantern'&&!state().lanternGate||id==='ch3Pumps'&&!state().pumpGate) ? invCount('refugeKit') : null,
          link:from!==id&&!!route(from,id),here:from===id,home:isInterior(from)&&id==='ch3Lane'}));
      return [{id:'habitat',name:'礁石栖息地',x:12,y:63,level:safe,link:!!route(from,'habitat'),here:from==='habitat'},...destinations];
    }

    function sceneArt(zone) {
      const s=state();
      if (zone==='ch3Camp' && s.outcome==='stay') return RefugeData.art('camp-dry');
      if (zone==='ch3Lantern' && s.lanternGate) return RefugeData.art('lantern-dry');
      if (zone==='ch3Garden' && s.garden) return RefugeData.art('garden-dry');
      if (zone==='ch3Pumps' && s.pumpGate) return RefugeData.art('pumps-dry');
      if (zone==='ch3Well' && wellQuiet()) return RefugeData.art('well-after');
      return '';
    }

    function hint() {
      if (!mobile()) return '';
      const s = state();
      if (!independent()) return '';
      if (s.arrived || s.epilogue) return '';
      if (s.outcome === 'leave') return '去长桌洞窟和大家会合，再走旧升降道，护送他们去盐镇码头。';
      if (s.outcome === 'stay') return '回长桌洞窟，看看大家把新屏障修得怎么样了。';
      if (wellQuiet()) return '回长桌洞窟找汐。是留下来修屏障，还是带大家上岸？';
      if (completed(s)) return '戴上滤雾面罩或喝下净水苔药剂。从能源泵房的「总井铁梯」下去，找找黑水是从哪儿冒出来的。';
      if (s.plans) {
        const kits=invCount('refugeKit');
        const recipe=RECIPES.find(r=>r.id==='r_refugeKit');
        if (!kits && recipe && Object.entries(recipe.in).every(([id,qty])=>invCount(id)>=qty)) return '材料够了。回长桌洞窟，在修械台做屏障修补套件，每道闸用一套。';
        if (!s.lanternGate && !s.pumpGate && kits) return kits>1 ? '两套都带齐了。巡灯道的稳压闸、能源泵房的排水闸，先修哪一道都行。' : '背包里有一套了。去巡灯道修稳压闸，或去能源泵房修排水闸。';
      }
      if (s.plans&&!s.lanternGate&&!s.pumpGate&&!s.feed)
        return '居民巷的备用电闸能先给住户或泵房送电。修闸用的零件在巡灯道的灯柱检修箱和旧巡灯备件箱里。';
      if (s.plans) return s.lanternGate ? '带上屏障修补套件，去能源泵房修「泵房排水闸」。'
        : s.pumpGate ? '带上屏障修补套件，去巡灯道修「巡灯稳压闸」。'
        : '巡灯道有两个箱子，胶垫不够就去旧西渠找「岩壁上的备件」。回长桌洞窟，在修械台做屏障修补套件，每道闸用一套。';
      return '去能源泵房，周砚在「检修平台」等你。';
    }

    function exposure(start, finish) {
      const run = mobile();
      if (!run || run.scene!=='atlantis' || !isZone(run.zone) || currentLevel()!==deep ||
          run.zone==='ch3Pumps' && !state().plans || run.death || run.ending) return;
      const unprotected = run.equipment.accessory==='refugeFilter' ? 0 :
        Math.max(0,finish - Math.max(start,state().filterUntil||0));
      if (!unprotected) return;
      const s = run.chapter3 ||= {};
      const total = (s.exposure||0) + unprotected;
      s.exposure=total%30;
      const ticks = Math.floor(total/30);
      if (ticks) {
        run.stats.health=Math.max(0,(run.stats.health??100)-2*ticks);
        run.stats.spirit=Math.max(0,run.stats.spirit-3*ticks);
        log('你吸进了一口黑雾，健康和精神都在下降。','warn');
      }
    }

    function tolerate(minutes) {
      if (!mobile() || !independent()) return false;
      const s = mobile().chapter3 ||= {};
      s.filterUntil=(mobile().tick||0)+minutes;
      return true;
    }

    function workReason(p) {
      if (!p?.protectedWork || currentLevel()!==deep || protectedNow(mobile())) return '';
      return '这里黑雾太浓。先戴上滤雾面罩，或喝下净水苔药剂。';
    }

    function encounter(from,to) {
      const run = mobile();
      if (!['ch3Lantern','ch3West','ch3Pumps'].includes(to) ||
          escapeStep(from)===to || run.combat || run.death || !state().plans && to==='ch3Pumps') return;
      const flood = level(to,state());
      if (chance(flood===deep ? .25 : flood===shallow ? .15 : .08)) {
        log('黑水里有什么东西撞上了石阶。','warn');
        startFight(ENEMIES.refugeEel,true);
      }
    }

    function offer(id) {
      const need=materials[id]||{};
      const items = Object.entries(need).map(([key,n])=>({name:ITEMS[key].name,n,have:invCount(key)}));
      return {id,name:names[id],items,done:!!state()[id],ready:items.every(p=>p.have>=p.n)};
    }

    function offers() {
      return mobile() && early() ? supplies.map(offer) : [];
    }

    function commit(update,need={},gain={},allowOverflow=false) {
      const run = mobile();
      if (!canAct()) return {ok:false,reason:'现在无法完成。'};
      if (!canSave()) return {ok:false,reason:'共享箱还在清点物品，稍等一下再试。'};
      for (const [id,n] of Object.entries(need)) {
        const have=id==='beibi'?tradeFunds():invCount(id);
        if (have<n) return {ok:false,reason:'材料不足：'+ITEMS[id].name+' '+have+'/'+n};
      }
      const next=JSON.parse(JSON.stringify(run)), meta=JSON.parse(JSON.stringify(metaState()));
      const inventory=gameState.preview(next,meta,()=>{
        for (const [id,n] of Object.entries(need)) {
          if (!(id==='beibi'?payTrade(id,n):removeItem(id,n))) return {ok:false,reason:'材料不足：'+ITEMS[id].name};
        }
        for (const [id,n] of Object.entries(gain)) {
          if (!addItem(id,n,true,allowOverflow)) return {ok:false,reason:'背包空间不足。'};
        }
        return {ok:true};
      });
      if (!inventory.ok) return inventory;
      update(next.chapter3 ||= {}, next);
      const saved=persistPair(next,meta,false);
      if (saved.ok) change();
      return saved;
    }

    function feedback(result) {
      if (!result.ok) log(result.reason,'warn');
      return result;
    }

    function say(title,text,label='知道了',ok) {
      showOverlay({title,text,choices:[{label,ok}]});
    }

    function cinema(cinematic, choices) {
      const {line}=StoryScenes;
      showOverlay({cinematic,choices:choices||[{label:line('继续旅程','Continue')}]});
    }

    function finish(id) {
      if (!at('shipwreck') || !early() || !supplies.includes(id) || state()[id]) {
        return {ok:false,reason:'这次巡查不再收补给了。'};
      }
      const result=commit(s=>s[id]=true,materials[id]);
      if (result.ok) log(porchOpen()?'澜收齐了补给。她会在礁石栖息地附近的石门等你。':'澜把补给收进巡灯袋。','good');
      return result;
    }

    function claimPatrolPack(enterVillage, recordVictory) {
      const first = !state().patrolPack;
      const gift = first && !invCount(packId);
      const result = feedback(commit((s,run)=>{
        if (enterVillage) run.zone = 'ch3Camp';
        recordVictory?.(run);
        if (!first) return;
        s.patrolPack = true;
        const equipped = run.inv[run.backpack] ? ITEMS[run.backpack] : null;
        if (!equipped || !equipped.remoteWarehouse && (equipped.packCapacity || 0) < ITEMS[packId].packCapacity) {
          run.backpack = packId;
        }
      },{},gift ? {[packId]:1} : {},gift));
      if (result.ok && first) {
        log(gift ? '澜把备用的巡灯大背包送给了你，还教你怎么自己做一个。' : '澜教会了你怎么缝巡灯大背包。','good');
        if (gift) onGain(packId,1);
      }
      return result.ok;
    }

    function enter() {
      if (!independent() || !canAct() || mobile().scene !== 'atlantis') {
        return false;
      }
      if (!claimPatrolPack(true)) return false;
      log('你穿过石门，回到长桌洞窟。','sys');
      return true;
    }

    function repair(gate) {
      if (!at(gateZones[gate]) || !canAct()) return;
      const s=state(), name=names[gate];
      if (s[gate]) {say(name,'闸已经修好，水正在退。');return;}
      if (!s.plans) {say(name,'先去能源泵房的检修平台，找周砚拿修闸的图纸。');return;}
      const enemy=gateEnemies[gate];
      const cleared=fixedVictory(enemy,gate==='lanternGate'?'lanternCleared':'pumpCleared');
      if (workReason({protectedWork:true})) {say(name,workReason({protectedWork:true}));return;}
      if (!cleared) {
        showOverlay({title:name,text:gate==='pumpGate'?'裂壳兽卡住了叶轮。它的壳硬，用破壳撬棍贴身打更省力。周砚工坊有铁件，旧西渠的裂壳兽掉甲片，巡灯道的鳗能取油脂。':'一条斑鳃鳗把尾巴缠在了闸轮上。得先赶走它，才能动手修闸。',choices:[
          {label:'迎战',ok:()=>{if(at(gateZones[gate])&&canAct()&&!workReason({protectedWork:true}))startFight(ENEMIES[enemy],true);}},
          {label:'退回'},
        ]});
        return;
      }
      const count=invCount('refugeKit');
      showOverlay({title:name,text:count?'屏障修补套件 '+count+'/1':'背包里还没有屏障修补套件。回长桌洞窟，在修械台做一套带来。',choices:[
        {label:count?'装上套件':'知道了',ok:count?()=>{
          if (!at(gateZones[gate]) || state()[gate] || workReason({protectedWork:true})) return;
          const result=feedback(commit(next=>next[gate]=true,materials.gate));
          if (result.ok) {
            log(name+'修好了。水一退，原来淹在水下的东西都露了出来。','good');
            if (!completed(state())) log('两边都通电了。居民巷亮起了灯，泵房也响了起来。','good');
            if (completed(state())) cinema(StoryScenes.ch3.drained);
          }
        }:undefined},
      ]});
    }

    function spring() {
      if (state().garden) {say('淡水暗泉','石渠里的水已经能喝了。');return;}
      const costs=Object.entries(materials.garden).map(([id,n])=>ITEMS[id].name+' '+invCount(id)+'/'+n).join('、');
      showOverlay({title:'修复淡水暗泉',text:costs,choices:[
        {label:'修好石渠',ok:()=>{
          if (!at('ch3Garden')||state().garden) return;
          if (feedback(commit(s=>s.garden=true,materials.garden)).ok) log('堵着泉眼的草根清干净了。淡水沿石渠流向长桌。','good');
        }},{label:'稍后再来'},
      ]});
    }

    function chooseOutcome(outcome) {
      if (!at('ch3Camp') || !known('refugeDecision')) return;
      if (!feedback(commit(s=>s.outcome=outcome)).ok) return;
      log(outcome==='stay'?'黑水不再往外涌了。汐和周砚开始给洞窟架起新的屏障。':'黑水不再往外涌了。大家决定用剩下的源能启动旧升降台。','good');
    }

    function decide() {
      const {ch3,line}=StoryScenes;
      cinema(ch3.decision,[
        {label:line('守住洞窟','Keep the cavern'),hint:line('修好屏障，留在洞窟。去泵房的路也不再积水。','Restore the barrier and stay in the caves. The path to the pumps will stay dry.'),ok:()=>chooseOutcome('stay')},
        {label:line('护送离开海底','Lead them to shore'),hint:line('启动旧升降台，护送大家到盐镇安家。','Start the old lift and help everyone settle in Salt Town.'),ok:()=>chooseOutcome('leave')},
      ]);
    }

    function epilogue(outcome) {
      const {ch3,line}=StoryScenes;
      const frames = ch3[outcome].frames.slice();
      if (story.known('westGate') && !state().names) {
        frames.push(ch3.bowl);
      }
      if (story.known('watch') && story.known('returned') && !state().signed) {
        frames.push(ch3.signature);
      }
      cinema({...ch3[outcome],frames},[{label:line('继续旅程','Continue'),ok:()=>{
        if (!canAct() || state().outcome!==outcome || state().epilogue) return;
        feedback(commit(s=>{
          s.epilogue=true;
          if (story.known('westGate')) s.names=true;
          if (story.known('watch')&&story.known('returned')) s.signed=true;
        }));
      }}]);
    }

    function lift() {
      if (!fixedVictory('refugeLiftGuard','liftCleared')) {
        showOverlay({title:'旧升降道',text:'澜和大家都在灯下等你，通往升降台的水道里还有一条鳗。',choices:[
          {label:'清出通路',ok:()=>{if(at('ch3Lift')&&canAct()&&known('refugeEvacuating'))startFight(ENEMIES.refugeLiftGuard,true);}},
          {label:'先回歇脚处'},
        ]});
        return;
      }
      showOverlay({title:'旧升降道',text:'汐数完人数，扶住了升降台的栏杆。',choices:[
        {label:'送大家上岸',ok:()=>{
          if (!at('ch3Lift')||!known('refugeEvacuating')) return;
          const result=feedback(commit((next,run)=>{next.arrived=true;run.scene='shore';run.zone='saltTown';}));
          if (result.ok) epilogue('leave');
        }},
      ]});
    }

    function porridgeBoughtToday() {
      const purchase = state().porridgePurchase;
      return purchase?.day === mobile().day ? purchase.count : 0;
    }

    function tradePorridge() {
      const title = '梁婶的热粥';
      const soldOut = '今天的热粥卖完了，明天再来。';
      const remaining = porridgeDailyLimit - porridgeBoughtToday();
      if (remaining <= 0) {
        say(title,soldOut);
        return;
      }
      const price = materials.porridge.beibi;
      showOverlay({title,text:`一碗热粥 ${price} 贝壳币。\n今日剩余 ${remaining}/${porridgeDailyLimit}`,choices:[
        {label:'买一碗',ok:()=>{
          if (!meetingPlace()) return;
          const bought = porridgeBoughtToday();
          if (bought >= porridgeDailyLimit) {
            say(title,soldOut);
            return;
          }
          const result = commit((chapter,run) => {
            chapter.porridgePurchase = {day:run.day,count:bought+1};
          },materials.porridge,{refugePorridge:1});
          if (feedback(result).ok) log('梁婶递给你一碗热粥。','good');
        }},
      ]});
    }

    function interact(id) {
      if (!canAct()) return false;
      if (id==='refugeOuterDoor' && at('habitat') && porchOpen()) {
        const {ch3,line}=StoryScenes;
        cinema(ch3.outer,[{label:line('回礁石栖息地','Return to the reef'),ok:()=>{
          if (at('habitat')&&porchOpen()&&!state().outerSeen) feedback(commit(s=>s.outerSeen=true));
        }},{label:line('跟澜进村','Follow Lan inside'),ok:()=>{
          if (!at('habitat') || !canAct() || !porchOpen()) return;
          if (!state().earlyInvite && !feedback(commit(s=>{s.outerSeen=true;s.earlyInvite=true;})).ok) return;
          story.openRefuge();
        }}]);
        return true;
      }
      if (!independent()) return false;
      if (id==='refugeEnter' && at('habitat')) return enter();
      const door=mobile().scene==='atlantis' && locations[mobile().zone]?.find(point=>point.id===id&&point.to);
      if (door) {
        if (routeReason(mobile().zone,door.to)) return false;
        setZone(door.to);
        return true;
      }
      if (id==='refugeReturnSea' && at('saltTown','shore') && state().arrived) {
        return feedback(commit((_,run)=>{run.scene='atlantis';run.zone='ch3Camp';})).ok;
      }
      if (id==='refugePrincess' && meetingPlace()) {
        if (state().earlyInvite && !story.known('king') && !state().royalBadge) {
          say('公主汐','汐从衣领上摘下一枚旧徽章。「你要是在圣殿见到我父亲，就把这个给他看看。他亲手给我别上的那年，我才这么高呢。」她伸手比了比桌沿。','收下旧徽章',()=>{
            if (meetingPlace() && !story.known('king') && !state().royalBadge && feedback(commit(s=>s.royalBadge=true)).ok) log('收下了汐的王室旧徽章。','good');
          });
        } else if (state().arrived && !state().epilogue) epilogue('leave');
        else {
          const s=state();
          const line=s.arrived?'「码头边给我们腾了间屋。今天有个孩子拉着我指着岸边问，海怎么到这儿就没了？」'
            :s.outcome==='stay'?'「昨晚忘了熄灯。早上一睁眼，它还亮着。我都记不清上次能这么用灯是什么时候了。」'
            :s.outcome==='leave'?'「最后一家也收拾好了。你先去升降道等我们，我挨家再看一眼，别落下谁。」'
            :wellQuiet()?'汐把耳朵贴在石桌上，招呼你过来。「你听，井底下那阵怪响总算停了。」'
            :completed(s)?'「你看我这杯水，刚倒的，杯底就积了一层黑渣。水是退了，可井底下还在往外冒脏东西。」'
            :s.lanternGate?'「巡灯道总算能走了。等泵房那边的水也退了，我就把孩子们接回来。」'
            :s.pumpGate?'「泵房的水退了。你回来时，巡灯道那头的灯还亮着吗？」'
            :'「澜说，桥上那两个人是你救回来的。我挨个儿数了三遍，一个都没少。这才吃了口热饭。」';
          say('公主汐',line);
        }
      } else if (id==='refugePorridge' && meetingPlace()) tradePorridge();
      else if (id==='refugeBriefing' && meetingPlace()) say('澜的委托',hint()||'「先歇会儿。我去把灯挨个点上。」');
      else if (id==='refugeWestNames' && meetingPlace() && known('refugeNames')) {
        if (feedback(commit(next=>next.names=true)).ok) cinema({...StoryScenes.ch3.stay,frames:[StoryScenes.ch3.bowl]});
      } else if (id==='refugeFindZhou' && at('ch3Pumps') && !state().plans) {
        const {ch3,line}=StoryScenes;
        cinema(ch3.leak,[{label:line('接过图纸','Take the plans'),ok:()=>{
          if (at('ch3Pumps')&&!state().plans&&feedback(commit(next=>next.plans=true)).ok) log('你收下了周砚的图纸，现在能做屏障修补套件了。','good');
        }}]);
      } else if (Object.hasOwn(gateZones,id) && at(gateZones[id])) repair(id);
      else if (id==='refugeSpring' && at('ch3Garden')) spring();
      else if (id==='refugeConfront' && at('ch3Well') && known('refugeBossReady')) {
        if (!protectedNow(mobile())) {say('总井','井底全是黑雾。下井前，先戴上滤雾面罩，或喝下净水苔药剂。');return true;}
        startFight(ENEMIES.refugeBoss,false,()=>at('ch3Well')&&known('refugeBossReady')&&protectedNow(mobile()));
      } else if (id==='refugeDecide' && at('ch3Camp') && known('refugeDecision')) decide();
      else if (id==='refugeEpilogue' && at('ch3Camp') && known('refugeReturn')) epilogue('stay');
      else if (id==='refugeEvacuate' && at('ch3Camp') && known('refugeEvacuating')) say('准备护送','「大家都到旧升降道口了。麻烦你先走一趟，看看去升降台的路好不好走。」');
      else if (id==='refugeLift' && at('ch3Lift') && known('refugeEvacuating')) lift();
      else return false;
      return true;
    }

    function afterVictory(id) {
      const key={refugeLanternGuard:'lanternCleared',refugePumpGuard:'pumpCleared',refugeLiftGuard:'liftCleared'}[id];
      if (key) {
        (mobile().chapter3 ||= {})[key]=true;
        log('路上那只怪物已经倒下了。现在能过去了。','good');
        return save().ok;
      }
      if (id==='refugeBoss' && at('ch3Well')) {
        const saved = save().ok;
        cinema(StoryScenes.ch3.wellAfter);
        return saved;
      }
    }

    return {known,claimPatrolPack,route,routeReason,areas,hint,exposure,tolerate,workReason,encounter,offers,finish,
      workstation,borrowedBed,borrowedWorkshop,enter,interact,afterVictory,canUseProtection:independent,protection:()=>!!mobile()&&protectedNow(mobile()),
      sceneArt, waterLevel};
  }

  return {create,normalize,isZone,isInterior,dryShelter,powered};
})();
