/* nightmare：业务规则的唯一实现；Game 保留调用接口与装配。 */
/* 噩梦手记。所有读操作都从旧档推导缺省值。只在真实行动发生时写入 nightmare.watch。
   不使用游戏随机流来刷新手记、选每日征兆或绘制战场。 */
const NightWatch=(()=>{
  const soulIds=['nightmareSoul','nightmareSoul2','nightmareSoul3'];
  const days=[1,20,40,60,80,120];
  const active=s=>s?.difficulty==='nightmare'&&!s.flags?.ended_N;
  const living=s=>active(s)&&!s.death&&!s.ending&&!s.combat&&s.stats?.hp>0;
  const king=s=>!!(s?.flags?.boss_sunkenKing||s?.killCount?.sunkenKing);
  const clue=s=>s?.flags?.storyClue_patrol;
  const atDepth=s=>!!(s.atlantis?.visited||s.scene==='atlantis'||s.atlantis?.stoneActive||s.flags?.storyClue_ledger||s.flags?.storyClue_guard||s.killCount?.deepGuard);
  const campfire=s=>s?.scene==='camp'&&Number.isInteger(s.buildings?.fire)&&s.buildings.fire>=0;
  const limit=(value,max=100)=>Math.min(max,Math.max(0,Math.floor(Number(value)||0)));
  function read(s){
    const w=s?.nightmare?.watch||{};
    return {
      heat:limit(w.heat),grace:limit(w.grace,3),quiet:limit(w.quiet,2),ward:!!w.ward,
      planDay:limit(w.planDay,1e9),plan:['bell','fire','ward'].includes(w.plan)?w.plan:'',baitDay:limit(w.baitDay,1e9),
      last:w.day===s.day?w.last||'':'',done:w.day===s.day&&!!w.done,day:s.day,
      hearth:!!w.hearth,notes:limit(w.notes,63),restDay:limit(w.restDay,1e9)
    };
  }
  function write(s,w){
    if(!s.nightmare||typeof s.nightmare!=='object')s.nightmare={};
    s.nightmare.watch=w;
  }
  // 首天固定，其后每六天走完一轮。轮内不重复，轮与轮的首尾也不相同。
  function cycleOrder(seed,cycle){
    const list=[0,1,2,3,4,5];
    // 每一轮独立洗牌，按存档和轮次算，不消耗战斗和掉落的随机数。
    let n=(seed^Math.imul(cycle+1,0x9e3779b9))||1;
    for(let i=5;i>0;i--){
      n^=n<<13;n^=n>>>17;n^=n<<5;
      const j=(n>>>0)%(i+1);
      [list[i],list[j]]=[list[j],list[i]];
    }
    if(cycle===0){
      const start=list.indexOf(0);
      [list[0],list[start]]=[list[start],list[0]];
    }
    return list;
  }
  function omen(s,day=s.day){
    if(day<=1)return 0;
    let seed=7;
    for(const c of String(s._runId||'island'))seed=(seed*31+c.charCodeAt(0))>>>0;
    const cycle=Math.floor((day-1)/6), slot=(day-1)%6;
    const list=cycleOrder(seed,cycle);
    // 轮首撞上昨天就换前两个。末位从不参与换位，所以只需再看前一轮的末位。
    if(slot<2&&cycle>0&&list[0]===cycleOrder(seed,cycle-1)[5])return list[1-slot];
    return list[slot];
  }
  function unlocked(s){
    if(s.killCount?.refugeBoss||s.chapter3?.epilogue)return 6;
    if(king(s))return 5;
    if(s.flags?.storyClue_ledger||s.flags?.storyClue_guard||s.killCount?.deepGuard)return 4;
    if(atDepth(s))return 3;
    if(s.flags?.ended_C||s.flags?.storyClue_map||s.atlantis?.unlocked)return 2;
    return 1;
  }
  function info(s){
    const day=Math.max(1,s?.day||1), step=Math.min(10,Math.floor(day/20));
    const maxTier=Math.max(days.filter(d=>day>=d).length,active(s)?unlocked(s):1);
    const tiers=day>=200?[5,6]:Array.from({length:maxTier},(_,i)=>i+1);
    const weights=tiers.map(t=>Math.pow(t,1+step*.16));
    const base={active:!!active(s),day,maxTier,tiers,weights,moveChance:.05+step*.02,gatherChance:.03+step*.01,bossReady:king(s)};
    if(!base.active)return base;
    const w=read(s);
    const stories=days.map((_,i)=>!!(s.killCount?.['nightmare'+(i+1)]||(w.notes&(1<<i))));
    return {...base,...w,stories,found:stories.filter(Boolean).length,omen:omen(s),tomorrow:omen(s,day+1),
      atDepth:atDepth(s),canStoke:campfire(s),nextDay:days[maxTier],rescued:!!clue(s),gates:Number(!!s.chapter3?.pumpGate)+Number(!!s.chapter3?.lanternGate),
      well:!!s.killCount?.refugeBoss};
  }
  const channels=['ch3West','ch3Lantern','ch3Pumps','ch3Well'];
  const shelter=(scene,zone)=>scene==='camp'||scene==='shore'&&zone==='saltTown'||
    scene==='atlantis'&&(zone==='habitat'||/^ch3/.test(zone||'')&&!channels.includes(zone));
  function shift(s,n,amount,log){
    const old=n.heat;
    n.heat=limit(n.heat+amount);
    if(log&&old<100&&n.heat>=100)log('那阵脚步声停在你身后。再去野外赶路或采集，它就会现身。','danger');
  }
  // 危险随行动累积，满格只在下一次未受保护的野外行动触发。避难所和营地始终可以安全抵达。
  function forecast(s,kind,{scene=s.scene,zone=s.zone,id='',minute=s.minute,light=0,lantern=false}={}){
    const n=info(s);
    if(!n.active)return {active:false};
    const move=kind==='move',night=minute<360||minute>=1320,sea=scene==='sea',deep=scene==='atlantis';
    const protectedSite=shelter(scene,zone);
    const shield=n.grace?'grace':n.quiet?'quiet':'';
    const lit=deep?light>=2:lantern;
    const badWeather=!deep&&['rain','storm','snow','fog'].includes(s.weather);
    const changeSpot=!move&&id&&n.last&&id!==n.last;
    const hungry=s.stats.hunger<40||s.stats.thirst<40;
    const cause=[
      move&&!s.flags.horse&&!lit,
      !move&&!!id&&id===n.last,
      false,
      hungry,
      !lit&&(night||badWeather||deep||scene==='cave'),
      s.stats.spirit<55
    ][n.omen];
    const channel=channels.includes(zone);
    const path=channel?(n.gates===2?0:3):deep?(lit?1:4):sea?3:0;
    const gain=(move?7:5)+(n.maxTier>=4?2:0)+path+
      (night&&!lit?5:0)+(badWeather&&!lit?2:0)+(cause?8:0);
    const counter=!n.done&&(
      (n.omen===0&&move&&(lit||s.flags.horse))||
      (n.omen===1&&changeSpot)||
      (n.omen===3&&!move&&!hungry)||
      (n.omen===4&&lit&&(night||badWeather||deep||scene==='cave'))||
      (n.omen===5&&!move&&s.stats.spirit>=75));
    const next=protectedSite||shield||n.heat>=100?0:Math.max(-100,Math.round(gain*(lit ? .68 : 1))-(counter?22:0));
    const fixed=n.heat>=100, onEdge=n.heat>=70;
    const base=move?n.moveChance:n.gatherChance;
    const chance=protectedSite||shield?0:fixed?1:
      Math.min(.56,(base+(onEdge ? .135 : n.heat>=35 ? .035 : 0)+(cause ? .03 : 0)+(deep||sea ? .02 : 0))*
        (lantern ? .5 : deep&&lit ? .78 : 1));
    return {active:true,chance,delta:limit(n.heat+next)-n.heat,shield,protectedSite,
      counter:!!counter&&!protectedSite&&!shield&&!fixed,cause,night,lit};
  }
  function step(s,f,kind,id,log){
    if(f.protectedSite)return;
    const w=read(s);
    if(f.shield)w[f.shield]--;
    else{
      if(f.counter){w.done=true;log('身后的声音远了些。今天这招管用。','good');}
      shift(s,w,f.delta,log);
    }
    if(kind==='gather')w.last=id;
    write(s,w);
  }
  // 制作时不强行开战。按真实工时计声响，拆单不会少算，一次做一批也不会被连拦。
  function work(s,minutes,quiet,log){
    if(!active(s)||!minutes||s.combat||s.death||s.ending)return;
    const w=read(s),echo=omen(s)===2;
    const calm=quiet||s.scene==='atlantis'&&s.chapter3?.pumpGate&&s.zone==='ch3Zhou';
    if(calm&&!echo)return;
    if(echo&&quiet&&!w.done){
      w.done=true;shift(s,w,-22);
      log('饭香一冒出来，耳边那阵敲打声就停了。','good');
    }else if(!calm){
      const rate=echo?14:4;
      shift(s,w,Math.min(40,Math.ceil(minutes*rate/60)),log);
    }
    write(s,w);
  }
  function rest(s,mode,night,heated=false){
    if(!active(s))return null;
    const w=read(s),watch=mode==='watch',nap=mode==='nap';
    const hearth=campfire(s)&&w.hearth;
    const lit=heated||hearth||campfire(s);
    const once=!nap&&w.restDay!==s.day;
    const relief=!once?0:watch?(night?34:10):hearth?54:lit?20:8;
    const shaken=night&&!nap&&!watch&&!hearth&&!heated&&w.heat>=60;
    return {lit,once,staminaLoss:shaken?(lit?9:18):0,relief:Math.min(relief,w.heat),
      useFire:!!(hearth&&!watch&&!nap&&once)};
  }
  function slept(s,r){
    if(!r?.once||s.death||s.ending)return;
    const w=read(s);w.restDay=s.day;
    shift(s,w,-r.relief);
    if(r.useFire){w.hearth=false;w.grace=Math.max(1,w.grace);}
    write(s,w);
  }
  function result(s,en,win,log,diaryAdd){
    if(!active(s)||!(en?.nightmare>=1)||en.nightmare>7)return;
    const w=read(s);
    if(win){
      w.grace=2;w.heat=0;
      if(en.nightmare<=6){
        const bit=1<<(en.nightmare-1);
        if(!(w.notes&bit)){
          w.notes|=bit;
          log(typeof Locale!=='undefined' && Locale.current()==='en' ? 'I sketched the moves of '+Locale.text(en.name.split('·').pop())+' in my journal.' : '我把'+en.name.split('·').pop()+'的招数画进了手记。','good');
          diaryAdd(stories[en.nightmare-1][0]);
        }
      }
    }else{
      w.grace=1;w.heat=Math.min(68,Math.max(44,w.heat));
    }
    write(s,w);
  }
  const plans={
    bell:{branch:2,flint:1},
    fire:{wood:2,thatch:2},
    ward:{charcoal:1,herb:2}
  };
  const stories=[
    ['我举起手，它也举手。收手慢了半拍的那个，才是我。','I raised my hand. So did it. The one who lowered it a heartbeat late was me.'],
    ['沙上有两排脚印。浅的那排，走到我水壶底下就断了。','Two sets of tracks ran across the sand. The faint ones ended under my canteen.'],
    ['骨缝里卡着一小截红线。我小时候也用这种线把钥匙拴在脖子上。','A bit of red thread was caught between its ribs. As a child I wore my key on a thread like that.'],
    ['它喊我回家吃饭。声音太像了，我差点应了一声。','It called me in for supper. The voice was so familiar I almost answered.'],
    ['我把灯往水里一照，几百只眼睛一起闭上了。只剩船底下那一只。','Hundreds of eyes shut when I turned my lamp on the water. One stayed open under the boat.'],
    ['裂缝合上前，有人把灯推了出来。灯柄还是温的。','Just before the rift closed, someone pushed a lamp through. The handle was still warm.']
  ];
  return Object.freeze({active,living,read,write,info,forecast,step,shelter,work,rest,slept,result,plans,stories,soulIds});
})();


/* 出招时把落点写入战斗存档。棋盘、自动战斗、回合结算都用这一份。
   一道印记替代本体这一轮的所有普攻，不随速度追加。分身仍按原本的格子行动。 */
const NightStrike=(()=>{
  const names=['','偷影','吸水','绊脚','回声','凝视','地裂'];
  const shapes=['','脚下','竖列','横排','两条斜线','交错格','裂口'];
  const host=C=>C.enemies.find(e=>e.ehp>0&&e.id===C.enemy.id);
  const code=p=>p.depth*3+p.lane;
  const inside=(sign,point)=>!!sign?.cells?.includes(code(point));
  function cells(t,center,round){
    const points=[];
    for(let depth=0;depth<CombatField.ROWS;depth++)for(let lane=0;lane<CombatField.LANES;lane++){
      const dx=lane-center.lane,dy=depth-center.depth;
      const marked=t===1?!dx&&!dy:t===2?!dx:t===3?!dy:t===4?Math.abs(dx)===Math.abs(dy):
        t===5?(dx+dy)%2===0:(dx+(round%2?1:-1)*dy)%3===0;
      if(marked)points.push(code({lane,depth}));
    }
    return points;
  }
  function setup(s,C){
    if(!C.enemy.nightmare||!NightWatch.active(s)||C.roomEncounter)return;
    const body=host(C),board=CombatField.open(C,s.equipment);
    if(board.shared||!body){delete C.nightSign;return;}
    const rank=C.enemy.nightmare,round=C.round;
    const phase=rank===7?(body.ehp<=body.emax*.32?3:body.ehp<=body.emax*.67?2:1):0;
    if(phase && phase!==(C.nightPhase||0)){
      C.nightPhase=phase;
      if(phase>1)C.log.push(phase===2?'王座裂开了。那张脸，又换成了你见过的样子。':'水淹过了王座。脚底的石板开始下沉。');
    }
    // 普通梦魇留一轮认识对手，后两阶在普攻间穿插变招。源头的两次换相都保留还手机会。
    let t=0;
    if(rank<7){
      const every=[0,4,4,3,3,3][rank];
      // 裂渊连掀三道裂口再变向。中间留一拍给它反扑，不能一直左右来回走。
      if(round>=2&&(rank===6?[0,2,4].includes((round-2)%7):(round-2)%every===0))t=rank;
    }else if(round>1){
      if(round%4===1)t=phase===1?1:phase===2?3:6;
      if(round%4===2&&phase>=2)t=phase===2?2:5;
      if(round%4===3&&phase===3)t=4;
    }
    if(!t||C.nightStun>0||body.ehp<=1){delete C.nightSign;return;}
    const anchor={lane:board.player.lane,depth:board.player.depth};
    const beat=rank===6?Math.floor((round-2)/2):round;
    let area=cells(t,anchor,beat);
    // 同伴和敌群可能封死唯一的安全方向。此时收窄为脚下一格，别逼没有盾的玩家硬吃。
    const exits=Object.keys(CombatField.directions).map(dir=>CombatField.availableStep(C,dir)).filter(Boolean);
    if(!exits.some(p=>!area.includes(code(p)))){
      if(!exits.length){delete C.nightSign;return;}
      area=[code(anchor)];
    }
    C.nightSign={round,t,cells:area};
    if(!C.nightExplained){
      C.nightExplained=1;
      C.log.push('脚下有动静！走出红纹，或举盾挡住。躲开后，它会反伤自己。');
    }
  }
  function current(C){
    const a=C?.nightSign;
    if(!a||a.round!==C.round||!names[a.t]||!Array.isArray(a.cells)||!host(C)||C.roomEncounter)return null;
    return a;
  }
  function answer(s,C,body,sign,lines,fx,harm){
    const p=CombatField.open(C).player,t=sign.t,boss=!!body.isBoss;
    const w=NightWatch.read(s),n=NightWatch.info(s);
    if(!inside(sign,p)){
      // 反噬只会造成伤害，必须由玩家或同伴解决最后一击。
      const loss=Math.min(body.ehp-1,Math.ceil(body.emax*(boss ? .055 : .14)));
      // 普通梦魇扑空后，下一回合玩家先动。惊惧战中重武器也能靠读招争到先机。
      if(!boss)C.nightOpening=C.round+1;
      if(loss>0){body.ehp-=loss;fx(body,'hit',loss);}
      lines.push(loss?'你闪开了。它扑了个空，反伤 '+loss+' 点。':'你闪开了。它扑了个空。');
      if(boss){
        const field=CombatField.open(C);
        for(const e of C.enemies){
          if(e.id!=='nightmareEcho'||e.ehp<=0)continue;
          const pos=field.enemies.get(e);
          if(!pos||!inside(sign,pos))continue;
          const shattered=Math.min(e.ehp,Math.ceil(e.emax*.55));
          e.ehp-=shattered;
          fx(e,'hit',shattered);
          lines.push(e.ehp>0?'红纹爬上了残像的面具，裂开一道缝。':'面具碎了。那道残像跟着消失了。');
        }
      }
      return;
    }
    if(C.defending){lines.push('你举起盾，脚下的红纹散开了。');fx(null,'guard',0,{attacker:body});return;}
    const favors=boss?Number(n.found>=3)+Number(n.well):0;
    if((C.nightAids||0)<favors){
      C.nightAids=(C.nightAids||0)+1;
      lines.push(C.nightAids===1&&n.found>=3?'手记里画过这一招。你及时避开了。':'井底那盏灯又亮了。红纹在灯下退了回去。');
      fx(null,'dodge',0,{attacker:body});return;
    }
    if(w.ward){
      w.ward=false;NightWatch.write(s,w);
      lines.push('手上的炭灰散了。它替你挡了一次。');fx(null,'guard',0,{attacker:body});return;
    }
    const costs=[null,['spirit',5,'精神'],['thirst',9,'水分'],['stamina',14,'体力'],['spirit',9,'精神'],['hunger',10,'饱食'],['stamina',10,'体力']];
    const [key,amt,label]=costs[t];
    const cost=Math.min(amt,Math.max(0,s.stats[key]||0));
    s.stats[key]-=cost;
    const hurt=[0,3,5,7,8,11,16][t]+(boss?7:0);
    harm(hurt);fx(null,'taken',hurt,{attacker:body});
    lines.push('【'+names[t]+'】你没能及时避开。生命 −'+hurt+'，'+label+' −'+cost+'。');
  }
  return Object.freeze({names,shapes,setup,current,inside,answer});
})();

const NightmareRules = (() => {
  function create(deps) {
    const gameState=deps.gameState;
    const persistPair=(...args)=>deps.persistPair(...args);
    const chance=(...args)=>deps.chance(...args);
    const log=(...args)=>deps.log(...args);
    const change=(...args)=>deps.change(...args);
    const invCount=(...args)=>deps.invCount(...args);
    const removeItem=(...args)=>deps.removeItem(...args);
    const lanternRiskMul=(...args)=>deps.lanternRiskMul(...args);
    const gainItem=(...args)=>deps.gainItem(...args);
    const startFight=(...args)=>deps.startFight(...args);
    const metaState=(...args)=>deps.metaState(...args);
    const lotteryRandom=(...args)=>deps.lotteryRandom(...args);
    const walletEntry=(...args)=>deps.walletEntry(...args);
function hardCompleted(st) {
    return !!(st && st.difficulty==='hard' && st.flags && (['A','B','S','S2'].some(k=>st.flags['ended_'+k]) || (st.ending && st.ending!=='D')));
  }

function difficultyUnlocked(id) {
    if(!['legend','nightmare'].includes(id)) return true;
    const m=metaState();
    if(m.challengeUnlocked || hardCompleted(gameState.run)) return true;
    // Old completed hard saves retain their qualification; deaths and chapter rituals do not qualify.
    let primary=null;try{primary=JSON.parse(deps.storage.getItem('guyuyizhang_save') || 'null');}catch(_){}
    const qualified=hardCompleted(primary) || (m.slots || []).some(sl=>sl && hardCompleted(sl.data));
    if(qualified) m.challengeUnlocked=true;
    return qualified;
  }

function unlockChallenges() {
    if(!hardCompleted(gameState.run) || metaState().challengeUnlocked) return;
    const next=JSON.parse(JSON.stringify(gameState.run)),meta=JSON.parse(JSON.stringify(metaState()));meta.challengeUnlocked=true;
    if(persistPair(next,meta,false).ok) log('传奇与噩梦模式已解锁。','good');
  }

function nightmareInfo(){
    return NightWatch.info(gameState.run);
  }
  function nightmareForecast(kind,route={}){
    const s=gameState.run;
    if(!NightWatch.active(s))return {active:false};
    const scene=route.scene||s.scene;
    const minutes=s.minute+Math.max(0,Number(route.after)||0);
    const at=route.after?{...s,day:s.day+Math.floor(minutes/1440),minute:minutes%1440}:s;
    return NightWatch.forecast(at,kind,{...route,scene,light:deps.lightLevel(),lantern:lanternRiskMul(scene)<1});
  }
  function nightmareEncounter(kind,continuation={},route={}){
    const s=gameState.run;
    if(!NightWatch.living(s))return false;
    const id=continuation.harvest?.id||'';
    const f=nightmareForecast(kind,{...route,id});
    if(f.protectedSite)return false;
    const hit=f.chance>=1||f.chance>0&&chance(f.chance);
    NightWatch.step(s,f,kind,id,log);
    if(!hit)return false;
    const n=nightmareInfo();
    let roll=deps.rng.random()*n.weights.reduce((a,b)=>a+b,0),tier=n.tiers[n.tiers.length-1];
    for(let i=0;i<n.tiers.length;i++){roll-=n.weights[i];if(roll<0){tier=n.tiers[i];break;}}
    // 只调用一次正式抵达。这里不再排第二次随机事件或普通拦路。
    route.arrive?.();
    if(!NightWatch.living(gameState.run))return true;
    const line=[
      '你站住了。背后那个人又往前走了两步。',
      '脚边的影子往树丛里缩了缩。你没动。',
      '敲击声从地下传来，一下，又一下。',
      '一股腥味直冲鼻子。你低头看了眼，手上干干净净。',
      '光照过去，你的影子还留在原地。',
      '有人贴着你的耳朵喊了一声。'
    ];
    log(line[n.omen],'danger');
    startFight(ENEMIES['nightmare'+tier],true,null,continuation);
    return true;
  }
  function nightOption(action,tier){
    const r=gameState.run, pick=action==='bait';
    if(!NightWatch.living(r)||!deps.canPrepare())return {ok:false,reason:'现在腾不出手。'};
    const n=nightmareInfo();
    const fail=reason=>({ok:false,reason});
    let mats=NightWatch.plans[action];
    if(pick){
      if(!Number.isInteger(tier)||tier<1||tier>n.maxTier)return fail('还没见过这种足迹。');
      if(n.baitDay===n.day)return fail('今天已经放过诱饵了。');
      if(NightWatch.shelter(r.scene,r.zone))return fail('到野外再放诱饵，别把它引进住处。');
      mats=invCount('fish')?{fish:1}:{meat:1};
      if(!invCount('fish')&&!invCount('meat'))return fail('带一条生鱼或一块生肉来。');
    }else{
      if(!Object.hasOwn(NightWatch.plans,action))return fail('请选择一种准备。');
      if(n.planDay===n.day)return fail('今天已经准备过了。');
      if(action==='fire'&&!n.canStoke)return fail('回营地点起篝火再来添柴。');
      if(action==='bell'&&n.quiet||action==='ward'&&n.ward||action==='fire'&&n.hearth)return fail('上次备的还没用完。');
    }
    if(Object.keys(mats).some(id=>deps.materialCount(id)<mats[id]))return fail('材料还不够。');
    return {ok:true,mats};
  }
  // 备料和状态同一笔落盘。重复点击、共享箱未同步、材料不够、写入失败都不消耗。
  function nightPrepare(action,tier){
    const check=nightOption(action,tier);
    if(!check.ok)return check;
    const next=JSON.parse(JSON.stringify(gameState.run)),meta=JSON.parse(JSON.stringify(metaState()));
    const ready=gameState.preview(next,meta,()=>{
      if(!deps.takeMats(check.mats))return false;
      const w=NightWatch.read(next);
      if(action==='bait'){
        w.baitDay=next.day;
        startFight(ENEMIES['nightmare'+tier],true);
        if(!next.combat)return false;
      }
      else{
        w.planDay=next.day;w.plan=action;
        if(action==='bell')w.quiet=2;
        if(action==='fire')w.hearth=true;
        if(action==='ward')w.ward=true;
      }
      NightWatch.write(next,w);
      return true;
    });
    if(!ready)return {ok:false,reason:'材料还不够。'};
    const result=persistPair(next,meta,false);
    if(!result.ok)return result;
    const lines={
      bell:'你把响片系在岔路口。接下来两次在野外赶路或采集，都能甩开梦魇。',
      fire:'你把干草压在柴下。下次在营地睡整觉，火能一直烧到天亮。',
      ward:'你用炭灰和草汁画了一道符。下次踩中梦魇的印记，它能替你挡一次。',
      bait:'你把诱饵丢在脚边，握紧了武器。'
    };
    log(lines[action],action==='bait'?'warn':'good');
    if(action==='bait')deps.onLure();
    change();return {ok:true,line:lines[action],mats:check.mats};
  }

function challengeNightmareBoss() {
    if(!nightmareInfo().active || !nightmareInfo().bossReady || gameState.run.scene!=='atlantis' || gameState.run.zone!=='sanctum' || gameState.run.combat || gameState.run.death || gameState.run.ending)return {ok:false,reason:'击败沉没之王后，可在深水圣殿挑战噩梦之源。'};
    startFight(ENEMIES.nightmareBoss);return {ok:true};
  }

function reconcileNightmareSouls() {
    if(!gameState.run || !gameState.run._runId)return false;
    const track=(metaState().nightmareRuns||{})[gameState.run._runId];if(!track)return false;
    gameState.run.nightmare=gameState.run.nightmare||{};gameState.run.nightmare.consumedByTier=gameState.run.nightmare.consumedByTier||{};
    let blocked=false;
    for(const id of ['nightmareSoul','nightmareSoul2','nightmareSoul3']){
      const first=id==='nightmareSoul',already=first?(gameState.run.nightmare.consumed||0):(gameState.run.nightmare.consumedByTier[id]||0),total=first?(track.consumed||0):(track.consumedByTier?.[id]||0),owed=Math.max(0,total-already),take=Math.min(owed,invCount(id));
      if(take){removeItem(id,take);if(first)gameState.run.nightmare.consumed=already+take;else gameState.run.nightmare.consumedByTier[id]=already+take;}if(owed>take)blocked=true;
    }
    return blocked;
  }

const NIGHTMARE_SOULS = ['nightmareSoul','nightmareSoul2','nightmareSoul3'];

const infusionEffects = Object.freeze({
  hard:Object.freeze({label:'坚硬',stat:'防御',amount:1}),
  blade:Object.freeze({label:'利刃',stat:'攻击',amount:2}),
  agile:Object.freeze({label:'灵活',stat:'闪避',amount:5})
});
function nightmareInfusionBonus() {
    const choices=Object.values((gameState.run && gameState.run.nightmareInfusions) || {}).flat();
    const total=id=>choices.filter(x=>x===id).length*infusionEffects[id].amount;
    return {def:total('hard'),atk:total('blade'),dodge:choices.filter(x=>x==='agile').length*(infusionEffects.agile.amount/100)};
  }

function infuseNightmare(id,choice) {
    if(!gameState.run || gameState.run.difficulty!=='nightmare' || gameState.run.scene!=='camp' || !gameState.run.furniture.nightmareExtractor || gameState.run.combat || gameState.run.death || gameState.run.ending)return {ok:false,reason:'需要在营地使用噩梦汲取仪。'};
    if(!NIGHTMARE_SOULS.includes(id) || !Object.keys(infusionEffects).includes(choice))return {ok:false,reason:'无效的选择。'};
    const next=JSON.parse(JSON.stringify(gameState.run)),meta=JSON.parse(JSON.stringify(metaState()));const failure=gameState.preview(next,meta,()=>{try {
      next.nightmareInfusions=next.nightmareInfusions || {};const choices=next.nightmareInfusions[id] || [];
      if(choices.length>=2)throw Error('这一阶已经强化过两次了。');
      if(invCount(id)<30 || !removeItem(id,30))throw Error('要攒够 30 份同一阶的魂魄。');
      next.nightmareInfusions[id]=[...choices,choice];
    } catch(e){return {ok:false,reason:e.message};}});
    if(failure)return failure;
    const result=persistPair(next,meta,false);if(!result.ok)return result;
    log('汲取仪里那团黑雾散了。你试着握了握拳。','good');change();return {ok:true};
  }

function separateSouls(qty=1,soulId='nightmareSoul') {
    if(!gameState.run || gameState.run.difficulty!=='nightmare' || gameState.run.scene!=='camp' || !gameState.run.furniture.soulSeparator || gameState.run.combat || gameState.run.death || gameState.run.ending)return {ok:false,reason:'需要在营地使用解魂器。'};
    if(!NIGHTMARE_SOULS.includes(soulId))return {ok:false,reason:'请选择魂魄等级。'};
    qty=Number(qty);if(![1,10,100].includes(qty))return {ok:false,reason:'请选择1、10或100份。'};
    const next=JSON.parse(JSON.stringify(gameState.run)),meta=JSON.parse(JSON.stringify(metaState()));let rewards={},soul=0,coins=0;
    const failure=gameState.preview(next,meta,()=>{try {
      if(reconcileNightmareSouls())throw Error('旧档中还有已分解魂魄待补足。');
      if(invCount(soulId)<qty || !removeItem(soulId,qty))throw Error('噩梦魂魄不足。');
      meta.nightmareRuns=meta.nightmareRuns || {};
      const track=meta.nightmareRuns[next._runId]=meta.nightmareRuns[next._runId] || {consumed:0};
      const tier=NIGHTMARE_SOULS.indexOf(soulId),basic=['wood','branch','stone','thatch','clay','flint','fiber'],rare=tier===2?['ironingot','steelingot','crystal','mithrilingot']:['ironingot','crystal'];
      track.sequence=track.sequence??track.consumed??0;track.consumedByTier=track.consumedByTier||{};
      for(let i=0;i<qty;i++) {
        const nonce=++track.sequence,rareDrop=lotteryRandom(next._runId,nonce,'soul-rare')<[0,.01,.02][tier],pool=rareDrop?rare:basic;
        const roll=lotteryRandom(next._runId,nonce,'soul-material'),id=rareDrop&&tier===2?(roll<.025?'mithrilingot':rare[Math.min(2,Math.floor((roll-.025)/.975*3))]):pool[Math.floor(roll*pool.length)],n=rareDrop?1:1+Math.floor(lotteryRandom(next._runId,nonce,'soul-qty')*3);
        rewards[id]=(rewards[id] || 0)+n;
        if(lotteryRandom(next._runId,nonce,'soul-point')<.2)soul++;
        if(lotteryRandom(next._runId,nonce,'soul-ad')<.03)coins++;
      }
      if(soulId==='nightmareSoul')track.consumed+=qty;else track.consumedByTier[soulId]=(track.consumedByTier[soulId]||0)+qty;
      next.nightmare=next.nightmare || {};next.nightmare.consumed=track.consumed;next.nightmare.consumedByTier={...track.consumedByTier};
      for(const [id,n]of Object.entries(rewards))gainItem(id,n);
      if(soul || coins){walletEntry(meta,`nightmare:${next._runId}:${track.sequence}`,coins,soul);meta.soul+=soul;}
    } catch(e){return {ok:false,reason:e.message};}});
    if(failure)return failure;
    const res=persistPair(next,meta,false);if(!res.ok)return res;
    log(`分解${qty}份魂魄：${Object.entries(rewards).map(([id,n])=>ITEMS[id].name+'×'+n).join('、')}${soul?'；魂点+'+soul:''}${coins?'；星之点+'+coins:''}。`,'good');change();
    return {ok:true,rewards,soul,coins};
  }
    return Object.freeze({hardCompleted,difficultyUnlocked,unlockChallenges,nightmareInfo,nightmareForecast,nightOption,nightPrepare,nightmareEncounter,challengeNightmareBoss,reconcileNightmareSouls,infusionEffects,nightmareInfusionBonus,infuseNightmare,separateSouls});
  }
  return Object.freeze({create});
})();
