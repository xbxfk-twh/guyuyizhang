/* 同行、栖位和寻物都属于这一局。营地外观由商城的收藏记录提供。 */
/* 本局伙伴的养护只随世界时间推进，旧档缺省值按刚接回家处理。 */
const CompanionCare = (() => {
  const profiles={
    crab:{maxHp:30,attack:4,range:1,period:3,skill:'缩壳',detail:'遇到反击时缩进杯子，受到的伤害减半。',food:{fish:40,roastFish:60,berry:25}},
    dog:{maxHp:64,attack:10,range:1,period:2,skill:'扑咬',detail:'每场第一次咬中敌人时，多造成 4 点伤害。',food:{roastMeat:60,roastFish:50,fish:35}},
    cuttle:{maxHp:46,attack:8,range:3,period:2,skill:'水箭',detail:'在三格内喷出水箭，无视 4 点防御。',food:{fish:50,roastFish:60}},
    shrew:{maxHp:22,attack:3,range:1,period:3,skill:'追伤',detail:'敌人生命不超过一半时，多造成 3 点伤害。',food:{berry:45,carrot:50,wheat:30}}
  };
  const medicines={bandage:20,herbPaste:32};
  const bounded=(v,max=100)=>Math.min(max,Math.max(0,Math.round(v)));
  function condition(pet,id) {
    const n=(key,initial,max=100)=>Number.isFinite(pet[key])?bounded(pet[key],max):initial;
    const max=profiles[id].maxHp;
    return {hp:n('hp',max,max),health:n('health',100),hunger:n('hunger',90),vigor:n('vigor',80),
      wounded:!!pet.wounded,deploy:pet.deploy!==false};
  }
  function reason(s) {
    return !s.hp?'倒下了，需要治疗':s.health<20?'健康太低，需要治疗':s.vigor<20?'活力不足，先休息':'';
  }
  function describe(pet,id,count) {
    const state=condition(pet,id), profile=profiles[id];
    const choices=items=>Object.entries(items).map(([item,amount])=>({item,amount,have:count(item)}));
    return {...profile,...state,reason:reason(state),food:choices(profile.food),medicine:choices(medicines)};
  }
  function care(pet,id,action,value,take) {
    const s=condition(pet,id);
    if (action==='deploy') {
      if (typeof value!=='boolean' || value===s.deploy) return;
      pet.deploy=value;
      return value?'跟随出战':'跟着我，不参战';
    }
    const feeding=action==='feed', choices=feeding?profiles[id].food:medicines;
    if (!Object.hasOwn(choices,value)) return;
    if (feeding ? s.hunger===100 : s.hp===profiles[id].maxHp && s.health===100 && !s.wounded) return;
    if (!take(value,1)) return;
    if (feeding) {
      pet.hunger=bounded(s.hunger+choices[value]);
      if (pet.hunger>=20) pet.hungryHours=0;
      return '吃饱了些。';
    }
    pet.wounded=false;
    pet.woundHours=0;
    pet.health=bounded(s.health+35);
    pet.hp=bounded(s.hp+choices[value],profiles[id].maxHp);
    return '伤口处理好了。';
  }
  function advance(r,hours) {
    if (!r.companions || hours<1) return;
    const following=CompanionRules.following(r);
    for (const [id,profile] of Object.entries(profiles)) {
      const p=r.companions[id];
      if (!p?.joined) continue;
      const s=condition(p,id), away=following===id;
      let hunger=bounded(p.hungryHours||0,6), wound=bounded(p.woundHours||0,6);
      for (let i=0;i<hours;i++) {
        if (away) s.hunger=bounded(s.hunger-2);
        else if (s.hunger<60) s.hunger=bounded(s.hunger+2);
        hunger=s.hunger<20?Math.min(6,hunger+1):0;
        wound=s.wounded?Math.min(6,wound+1):0;
        if (hunger===6 || wound===6) {
          s.vigor=bounded(s.vigor-(hunger===6?2:0)-(wound===6?2:0));
          if (wound===6) s.health=bounded(s.health-1);
        } else if (!s.wounded && s.hunger>=40 && s.hp>0 && s.health>=20) {
          s.health=bounded(s.health+1);
          s.vigor=bounded(s.vigor+1);
          s.hp=bounded(s.hp+(away?1:2),profile.maxHp);
        }
      }
      Object.assign(p,s,{hungryHours:hunger,woundHours:wound});
    }
  }
  function fighter(r) {
    const id=CompanionRules.following(r);
    if (!id || !Object.hasOwn(profiles,id)) return null;
    const state=condition(r.companions[id],id);
    return state.deploy&&!reason(state)?{id,...profiles[id],...state}:null;
  }
  function keepsWatch(r) {
    const pet=r.companions?.dog;
    if (!pet?.joined) return false;
    const state=condition(pet,'dog');
    return !reason(state) && !state.wounded && state.hunger>=20;
  }
  return Object.freeze({describe,care,advance,fighter,keepsWatch});
})();

const CompanionRules = (() => {
  const animals = {
    crab: {
      name:'借壳蟹', firstDay:3, place:'river', site:'河畔', home:'camp', nest:'浅水窝', clue:'会动的杯子',
      story:'一只茶杯在往后挪。你低头一看，杯底下的螃蟹让渔线缠住了，正用小钳子使劲扯。',
      rescue:'割断渔线', tools:{flint:1}, build:{clay:4,thatch:4,stone:2}, meal:{roastFish:1},
      skills:['翻找','寻旧物'],
      details:['带它去河畔、竹林或旧西渠。它停下来时，点一下「探缝」，每天最多能找两处。','它会带你去看前人留下的痕迹。这时可以读到小故事，找不到物资。'],
      bond:'跟着它在两个不同的地方找到物资'
    },
    dog: {
      name:'豁耳犬', firstDay:10, place:'forest', site:'树林', home:'camp', nest:'避雨犬舍', clue:'受伤的狗',
      story:'一只狗坐在兽径边。你一蹲下，它就歪着脑袋看你。它试着站起来，受伤的前爪却不敢沾地。',
      rescue:'包扎前脚', help:{bandage:1}, build:{plank:3,thatch:6,rope:1}, meal:{roastMeat:2},
      skills:['拦截','护退'],
      details:['选「偏防守」后，普通敌人从两格内靠近时，豁耳犬会拦住它一次。','选「偏防守」后，你在绿色撤离区挨的第一下普通攻击只受一半伤害。'],
      bond:'让豁耳犬拦住敌人，和它一起成功撤离'
    },
    cuttle: {
      name:'墨斗仔', firstDay:30, place:'coral', site:'珊瑚生长带', home:'habitat', nest:'避流石池', clue:'石缝里的墨迹',
      story:'一只小墨鱼困在礁石缝里，怎么也游不出来。拿条鱼在前面晃一晃，把它引到深水里去。',
      rescue:'引回水里', help:{fish:1}, build:{clay:6,stone:4,pearlGranule:2}, meal:{fish:2},
      skills:['喷墨','借流'],
      details:['选「偏防守」后，墨斗仔会喷墨，替你挡下一次普通敌人的远程攻击。','选「偏防守」后，它会把同列两格内的普通敌人推远一格。敌人身后得有空位。'],
      bond:'让墨斗仔挡下一次远程攻击，再带它游过两处海底地点'
    },
    shrew: {
      name:'听水鼠', firstDay:50, place:'ch3Garden', site:'滴水菜园', home:'ch3Camp', nest:'苔床', clue:'松动的瓦片',
      story:'瓦片压住了排水口。听水鼠急得直转圈，里面还有一窝小鼠。用木板撑起瓦片，让它把孩子一只只叼出来。',
      rescue:'支起瓦片', help:{plank:1}, build:{plank:2,cloth:2,refugeMoss:2}, meal:{berry:3},
      skills:['寻物','听漏'],
      details:['选一样想找的材料。附近要是有，它就会在能采到的地方留下爪印。','带它去巡灯道、能源泵房或滴水菜园，它能听见哪里在滴水。每天能接一份淡水。'],
      bond:'跟着爪印找到两种材料，再修好淡水暗泉'
    }
  };
  const nests = {camp:'孤岛营地',habitat:'礁石栖息地',ch3Camp:'长桌洞窟',saltTown:'盐镇码头'};
  const scents = ['herb','berry','fiber','clay','refugeMoss','refugeGasket'];
  const cracks = {
    river:['clay','河泥下压着一只小手印。五根手指，少了小指的最后一截。'],
    bamboo:['fiber','竹节上刻着一条小船。船尾挤了两个人，船头趴着一条狗。'],
    ch3West:['cloth','布边还缝着半个名字。翻过来，背面歪歪扭扭地绣了一只杯子。']
  };
  const location = r => r.scene==='atlantis' ? r.zone : r.scene==='shore' ? (r.zone||'saltTown') : r.scene;
  const home = (r,id) => id==='shrew' && r.chapter3?.arrived ? 'saltTown' : animals[id].home;
  const base = r => location(r)==='saltTown' ? !!r.chapter3?.arrived : !!nests[location(r)];
  const isDeep = r => r.scene==='atlantis' && !RefugeRules.isZone(r.zone);
  function available(r,id) {
    if (id==='cuttle') return isDeep(r) || ['ch3Well','ch3West','ch3Lantern','ch3Pumps','ch3Garden'].includes(location(r));
    if (id==='dog' || id==='shrew') return !isDeep(r) && r.scene!=='sea';
    return id==='crab';
  }
  function following(r) {
    const id=r?.companions?.active;
    return id && r.companions[id]?.joined && available(r,id) ? id : null;
  }
  function working(r) {
    const id=following(r);
    return id && r.companions[id].hp!==0 ? id : null;
  }
  function familiar(r,id) {
    const pet=r.companions?.[id];
    if (!pet?.joined) return false;
    switch (id) {
      case 'crab': return Object.keys(pet.found||{}).length>=2;
      case 'dog': return !!(pet.blocked && pet.escaped);
      case 'cuttle': return !!pet.blocked && Object.keys(pet.visits||{}).length>=2;
      case 'shrew': return !!r.chapter3?.garden && Object.keys(pet.found||{}).length>=2;
    }
  }
  function visit(r) {
    if (working(r)==='cuttle' && isDeep(r) && r.zone!=='habitat') {
      (r.companions.cuttle.visits ||= {})[r.zone]=true;
    }
  }
  function scent(r) {
    if (working(r)!=='shrew' || r.companions.shrew.alt) return null;
    return r.companions.shrew.scent || 'herb';
  }
  // 搭好窝、过了一夜，沿着蟹钳的动静可在原有浅滩找一次小鱼。找石头仍照常花时间。
  function pointsToFish(r) {
    const crab=r.companions?.crab;
    return !!crab?.built && r.day>crab.built && r.day<=10 && !crab.joined && !r.flags?.cupPoolFished;
  }
  function onGather(r,point,item) {
    if (['river_water','river_snow','river_reeds'].includes(point.id)) r.flags.cupTracks=true;
    if (scent(r)===item) (r.companions.shrew.found ||= {})[item]=true;
  }
  // The map may suggest a place. Only encounter() authorises the on-site action.
  function trail(r,place) {
    const key=place==='shore'?'saltTown':place;
    for(const [id,animal] of Object.entries(animals)) {
      const pet=r.companions?.[id];
      if(pet?.joined)continue;
      if(pet?.helped&&!pet.built){
        if(home(r,id)===key)return {id,step:'build'};
      }else if(animal.place===key){
        if(pet?.built){if(r.day>pet.built)return {id,step:'join'};}
        else if(discoverable(r,id))return {id,step:'help'};
      }
    }
    return null;
  }
  function discoverable(r,id) {
    const animal=animals[id];
    return !!animal && r.day>=animal.firstDay && (id!=='crab'||!!r.flags?.cupTracks);
  }
  function encounter(r,id) {
    const animal=animals[id], pet=r.companions?.[id];
    if (!animal || location(r)!==animal.place || pet?.joined) return false;
    // 初见只限制新线索。旧旅程已经救过的伙伴仍在原地等你。
    if (pet?.helped || pet?.built) return true;
    return discoverable(r,id);
  }
  function create({gameState,metaState,persistPair,materialCount,takeMats,supplyCount,takeSupply,addItem,
                   fitsInBag,change,log,onGain,canSave,refuge}) {
    const run=()=>gameState.run;
    function find() {
      const r=run(), id=working(r), key=location(r);
      if (id!=='crab' && id!=='shrew') return null;
      if (r.scene==='atlantis' && refuge.workReason({protectedWork:true})) return null;
      if (id==='crab' && cracks[key]) {
        const pet=r.companions.crab, [item,text]=cracks[key];
        if (pet.alt) return {id,key,text};
        const today=pet.day===r.day ? (pet.searched||[]) : [];
        if (today.length<2 && !today.includes(key)) return {id,key,item};
      }
      if (id==='shrew' && r.companions.shrew.alt && r.companions.shrew.day!==r.day &&
          ['ch3Lantern','ch3Pumps','ch3Garden'].includes(key)) return {id,key,item:'water'};
      return null;
    }
    function nestRoute(animal,site) {
      return '回'+nests[site]+'，点「伙伴窝」，选择「搭'+animal.nest+'」。';
    }
    function pickUp(animal) {
      const units={fish:'条',roastFish:'条',roastMeat:'块',berry:'颗'};
      const food=Object.entries(animal.meal).map(([key,n])=>n+(units[key]||'份')+ITEMS[key].name).join('、');
      return '带上'+food+'，去'+animal.site+'接它。';
    }
    function info(id) {
      const r=run(), animal=animals[id], pet=r.companions?.[id] || {};
      const site=home(r,id), atHome=location(r)===site, wild=encounter(r,id);
      let action='', need={}, note=animal.story, label='';
      if (pet.joined) {
        note=animal.details[pet.alt?1:0];
        if (base(r)) {
          action=r.companions.active===id?'rest':'follow';
          label=action==='rest'?'留在窝里':'一起走';
        }
      } else if (!pet.helped) {
        if (wild) {action='help'; need=animal.help||animal.tools; label=animal.rescue;}
        else note='去'+animal.site+'找找它的踪迹。';
      } else if (!pet.built) {
        need=animal.build;
        note=(atHome?'用下面这些材料就能给它搭个窝。':nestRoute(animal,site))+'搭好窝的第二天，'+pickUp(animal);
        if (atHome) {action='build'; label='搭'+animal.nest;}
      } else {
        need=animal.meal;
        note=r.day<=pet.built ? '窝搭好了。第'+(pet.built+1)+'天起，'+pickUp(animal)
          : wild ? '把下面的食物喂给它，它就愿意跟你回家了。' : pickUp(animal);
        if (wild && r.day>pet.built) {action='join'; label='接它回家';}
      }
      const count=action==='build'?materialCount:supplyCount;
      const costs=Object.entries(need).map(([item,n])=>({item,n,have:count(item)}));
      const care=pet.joined?CompanionCare.describe(pet,id,materialCount):null;
      return {id,animal,pet,site,action,label,note,costs,care,ready:costs.every(c=>c.have>=c.n),
        wild,atHome,known:familiar(r,id),active:r.companions?.active===id,canTravel:available(r,id)};
    }
    function transact(action,id,value) {
      const r=run();
      const fail=reason=>({ok:false,reason});
      if (!r || r.combat || r.ending || r.death || !canSave()) return fail('眼下走不开。');
      const next=JSON.parse(JSON.stringify(r)), meta=JSON.parse(JSON.stringify(metaState()));
      const group=next.companions ||= {};
      const invalid=fail('眼下做不了这件事。');
      let message='', reward='';
      const result=gameState.preview(next,meta,()=>{
        if (action==='lamp') {
          if (!base(next) || !meta.skins?.shadowLamp || typeof value!=='boolean' || !!group.lamp===value) return invalid;
          group.lamp=value===true;
          message=group.lamp?'走马影灯转了起来，墙上映出了伙伴的影子。':'收起了走马影灯。';
          return;
        }
        if (!Object.hasOwn(animals,id)) return invalid;
        const {animal,ready,action:expected,wild,known}=info(id);
        const pet=group[id] ||= {};
        if (['feed','treat','deploy'].includes(action)) {
          if (!pet.joined || (!base(next) && following(next)!==id)) return invalid;
          message=CompanionCare.care(pet,id,action,value,item=>takeMats({[item]:1}));
          if (!message) return invalid;
          return;
        }
        if (action==='search') {
          const spot=find();
          if (!spot?.item || spot.id!==id || spot.key!==value) return invalid;
          reward=spot.item;
          if (!fitsInBag({[reward]:1}) || !addItem(reward,1,true)) return fail('背包满了，腾个位置再来。');
          if (id==='crab') {
            if (pet.day!==next.day || !pet.searched) pet.searched=[];
            pet.searched.push(spot.key);
            (pet.found ||= {})[spot.key]=true;
          }
          pet.day=next.day;
          message=animal.name+'找到了'+ITEMS[reward].name+'。';
          return;
        }
        if (action==='mode' || action==='scent') {
          if (!base(next) || !pet.joined) return invalid;
          if (action==='mode') {
            if (!known || typeof value!=='boolean') return invalid;
            pet.alt=value;
            message=animal.name+' · '+animal.skills[value?1:0];
          } else {
            if (id!=='shrew' || !scents.includes(value)) return invalid;
            pet.scent=value;
            message='记住了'+ITEMS[value].name+'的味道。';
          }
          return;
        }
        if (!action || expected!==action || !ready) return invalid;
        if (action==='help' || action==='join') {
          if (!wild) return invalid;
          const cost=action==='join'?animal.meal:animal.help;
          for (const [item,n] of Object.entries(cost||{})) if (!takeSupply(item,n)) return invalid;
        }
        switch (action) {
          case 'help':
            pet.helped=true;
            message=nestRoute(animal,home(next,id));
            break;
          case 'build':
            if (!takeMats(animal.build)) return invalid;
            pet.built=next.day;
            message='窝搭好了。第'+(next.day+1)+'天起，'+pickUp(animal);
            break;
          case 'join':
            pet.joined=true;
            if (!group.active) group.active=id;
            visit(next);
            message=animal.name+(group.active===id?'跟上了你。':'回窝里等你了。');
            break;
          case 'follow': group.active=id; visit(next); message=animal.name+'准备出发了。'; break;
          case 'rest': group.active=null; message=animal.name+'回窝歇下了。'; break;
          default: return invalid;
        }
      });
      if (result) return result;
      const saved=persistPair(next,meta,false);
      if (!saved.ok) return saved;
      if (reward) onGain(reward,1);
      log(message,'good');
      change();
      return {ok:true,message};
    }
    return {find,info,transact};
  }
  return Object.freeze({animals,nests,scents,location,home,base,following,familiar,visit,scent,onGather,pointsToFish,trail,encounter,create});
})();

/* 伙伴与主人各占一格。房间由服务端排位，伤害仍由对应玩家结算。 */
const CompanionBattle = (() => {
  function guard(r,p) { return r.companions[p.id].stance==='guard'; }
  function toggle(r) {
    const p=CompanionCare.fighter(r);
    if (!p || !r.combat) return;
    r.companions[p.id].stance=guard(r,p)?'attack':'guard';
  }
  function place(r) {
    const c=r.combat, p=CompanionCare.fighter(r);
    if (!p && !CombatField.active(c)) return;
    CombatField.open(c,r.equipment);
    const cell=CombatField.petCell(c,p);
    CombatField.checkpoint(c);
    return cell;
  }
  function act(r,target,lines,fx) {
    const c=r.combat, p=CompanionCare.fighter(r);
    if (!p || c.fled || r.stats.hp<=0) return;
    const field=CombatField.open(c),pet=field.pet;
    if (!pet || field.shared?.receipt?.petMoved || field.petSwapped) return;
    const living=c.enemies.filter(e=>e.ehp>0&&field.enemies.has(e));
    const reachable=e=>living.includes(e)&&CombatField.inReach(pet,field.enemies.get(e),'attack',p.range);
    const e=reachable(target)?target:living.find(reachable);
    const foe=e||(living.includes(target)?target:living[0]);
    if(!foe||CombatField.follow(c,foe,p.range,guard(r,p))||!e||c.round<(c.petTurn?.next||1))return;
    const previous=c.petTurn?.hits||0;
    let attack=p.attack, defense=e.def||0;
    const bonus=(p.id==='dog' && !previous) || (p.id==='shrew' && e.ehp*2<=e.emax);
    if (bonus) attack+=p.id==='dog'?4:3;
    if (p.id==='cuttle') defense=Math.max(0,defense-4);
    const cover=c.enemies.some(other=>other.ehp>0&&other.cover);
    const amount=Math.max(1,Math.round((attack-defense)*(cover ? .7 : 1)));
    const dealt=BossEncounters.damage(c,e,amount,p.id,lines);
    if (dealt<=0) return;
    e.ehp=Math.max(0,e.ehp);
    const hits=previous+1;
    c.petTurn={hits,next:c.round+p.period};
    const name=CompanionRules.animals[p.id].name;
    const action=bonus || p.id==='cuttle'?p.skill:'出击';
    const message=name+' · '+action+'，'+e.name+' −'+dealt;
    lines.push(message);
    fx(e,'hit',dealt,{pet:p.id,message});
  }
  // 近战相邻（含斜角）同权，远程随距离衰减。只在两者都够得着时掷骰。
  function targetPet(r,e,reach,roll) {
    const p=CompanionCare.fighter(r),field=CombatField.open(r.combat);
    const origin=field.enemies.get(e);
    if(!p||!field.pet||!origin||!CombatField.inReach(origin,field.pet,'attack',reach))return false;
    if(!CombatField.inReach(origin,field.player,'attack',reach))return true;
    const weight=(point,id)=>{
      const range=reach===1?1:Math.max(1,CombatField.distance(point,origin));
      return ((e.lastAttacker||e.petTarget)===id?3:1)/range;
    };
    const pet=weight(field.pet,p.id),player=weight(field.player,'player');
    return roll(pet/(pet+player));
  }
  function hurt(r,e,damage,lines,fx) {
    const p=CompanionCare.fighter(r);
    if (!p) return;
    const boss=!!(e.isBoss || r.combat.enemy.boss);
    const pet=r.companions[p.id];
    const loss=Math.min(p.hp,Math.max(1,Math.ceil(damage*(boss ? .25 : .65)*(p.id==='crab' ? .5 : 1))));
    pet.hp=p.hp-loss;
    pet.health=Math.max(0,p.health-Math.ceil(loss*20/p.maxHp));
    if (!pet.wounded && (pet.hp<=p.maxHp/2 || loss>=p.maxHp/4)) {
      pet.wounded=true;
      pet.woundHours=0;
    }
    const name=CompanionRules.animals[p.id].name;
    const message=name+(p.id==='crab'?' · 缩壳':'')+' −'+loss+
      (!pet.hp?' · 倒下了':pet.wounded&&!p.wounded?' · 受伤了':'');
    lines.push(message);
    fx(null,'taken',loss,{attacker:e,pet:p.id,petHp:pet.hp,message});
    if(!CompanionCare.fighter(r))place(r);
  }
  return Object.freeze({act,guard,toggle,place,targetPet,hurt});
})();

/* 防守时按实际站位自动援护，只有生效才扣次数。 */
const CompanionAid = (() => {
  const kinds={dog:['block','guard'],cuttle:['ink','push']};
  const messages={
    block:'豁耳犬抢先一步，拦住了对方。', guard:'豁耳犬掩护你后退，伤害减半。',
    ink:'墨斗仔喷出一团墨，那一击落空了。', push:'墨斗仔借着水流把对方推远了一格。'
  };
  function automatic(r,e) {
    const c=r.combat, p=CompanionCare.fighter(r);
    if (!c || !p || !kinds[p.id] || !CompanionBattle.guard(r,p) || r.stats.hp<=0) return null;
    if (!e || e.ehp<=0 || !c.enemies.includes(e) || e.isBoss || c.enemy.boss) return null;
    const field=CombatField.open(c,r.equipment), shared=field.shared;
    if (!field.pet || (c.roomEncounter && !shared?.aid)) return null;
    const meter=shared?.aid||c.aid, turn=shared?shared.turn+1:c.round;
    if (meter?.used>=2 || meter?.ready>turn) return null;
    const key=kinds[p.id][r.companions[p.id].alt?1:0];
    if (key==='guard') return field.player.depth===0 ? key : null;
    if (key==='push') return CombatField.pushSpot(c,e) ? key : null;
    const reach=CombatField.enemyRange(Game.enemyRangeOf(e));
    const canHit=CombatField.reaches(c,e,'attack',reach);
    if (key==='ink') return reach>1 && canHit ? key : null;
    return CombatField.range(c,e)<=2 && !canHit && !CombatField.inReach(field.enemies.get(e),field.pet,'attack',reach) ? key : null;
  }
  function credit(r,key) {
    if (key==='block' || key==='ink') {
      const id=key==='block'?'dog':'cuttle';
      if (r.companions?.[id]?.joined) r.companions[id].blocked=true;
    }
    return messages[key];
  }
  function prepare(r,lines) {
    const c=r.combat;
    const p=CompanionCare.fighter(r);
    if (!p || !kinds[p.id] || !CompanionBattle.guard(r,p)) return null;
    return (key,e)=>{
      if (automatic(r,e)!==key) return false;
      c.aid={used:(c.aid?.used||0)+1,ready:c.round+3};
      lines.push(credit(r,key));
      return true;
    };
  }
  return Object.freeze({automatic,credit,prepare});
})();
