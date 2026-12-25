/* 引导进度由规则层修改，界面只发送已完成的操作。 */
const TutorialRules = (() => {
  function create(deps) {
    const {getState,changed,items}=deps;
    function skip() {
      const state=getState(); if(!state)return false;
      if(state.settings?.shoreHints)return setHints(false);
      state.tut=null; changed(); return true;
    }
    function bagViewed() {
      const state=getState(); if(!state || state.tut!==0)return false;
      const equipped=state.toolkit?.some(id=>items[id]?.tool);
      const carried=Object.keys(state.inv||{}).some(id=>state.inv[id]>0&&items[id]?.tool);
      state.tut=equipped?null:carried?2:1;
      changed(); return true;
    }
    function setHints(on){
      const r=getState();
      if(!r)return false;
      r.settings={...r.settings,shoreHints:!!on};
      r.tut=null;
      changed();
      return true;
    }

    // 从现有旅程推断去处。查看线索不会掷骰、推进时间、扣材料或创建任务。
    function shoreLead(en=false){
      const r=getState();
      if(!r?.settings?.shoreHints || r.day>7 || r.death || r.ending || r.combat || r.difficulty==='dev')return null;
      const {scene,day,minute,stats,fieldwork={},buildings,flags,laochao}=r;
      if(!['camp','forest','river','quarry','bamboo','farm'].includes(scene))return null;
      const t=(zh,eng)=>en?eng:zh;
      const atCamp=scene==='camp', beforeDawn=minute<360;
      const late=minute>=18*60 || beforeDawn;
      const have=deps.materialCount, carry=deps.supplyCount;
      const local=(key,text,spot,nav)=>({key,text,scene,spot,nav});
      function place(id,key,text,spot){
        if(id===scene)return local(key,text,spot);
        if((atCamp && beforeDawn) || !deps.canTravel(id).ok || stats.stamina<deps.travelCost(id).energy)return null;
        return {key,text,scene:id,nav:'map'};
      }
      function gather(id,point,away,here){
        const p=deps.sceneOf(id)?.points?.find(p=>p.id===point);
        if(!p || deps.pointStatus(p)!=='ok')return null;
        // 从营地动身时给返程留体力。到达后按当前天气和负重重新计算。
        const out=scene===id?0:deps.travelCost(id).energy;
        const back=atCamp?out:deps.travelCost('camp').energy;
        if(stats.stamina<deps.pointEnergy(p)+out+back)return null;
        return place(id,point,scene===id?here:away,point);
      }
      function craft(id,text){
        const recipe=RECIPES.find(q=>q.id===id);
        if(!recipe || !deps.canCraft(recipe).ok)return null;
        return {...local(id,text,null,'craft'),recipe};
      }
      const home=text=>place('camp','home',text,buildings.house>=0?'room':'camp');
      const water=()=>gather('river','river_water',t('去河畔打点水吧，路上用得着。','Fill up at the river. You’ll want water on the road.'),t('先在浅滩打点水，路上要喝。','Fill up at the shallows before moving on.'));
      const sticks=()=>gather('forest','forest_deadwood',t('树林里有倒下的枯木，空着手也能捡。','You can collect deadwood in the forest by hand.'),t('扒开树皮，里头还有能用的木头。','There’s sound wood under the bark.'));
      const flint=()=>gather('river','river_stones',t('还差燧石。去河边翻翻石头。','Look for flint among the river stones.'),t('这片浅滩能捡到燧石。','Look for flint in the shallows.'));
      const fuel=()=>gather('forest','forest_tree',t('带上斧子，去树林砍些木头。','Take your axe to the woods.'),t('这棵松树能出不少木头。','That pine should yield some good timber.'))||sticks();
      const roast=()=>buildings.fire>=0 && !carry('roastFish') && craft('r_roastfish',t('火还旺着，烤条鱼吃吧。','The fire is hot. Grill a fish for supper.'));
      const hand=fieldwork.shore||{};
      const catchReady=hand.phase==='rigged' && hand.due<=day;
      const role=fieldwork.role, walk=Fieldwork.firstWalk(r);
      const interest=role&&!role.done&&(!role.due||role.due<=day);
      const cup=r.companions?.crab;

      // 晚饭要能吃到嘴里。生鱼、生肉先烤，不拿毒菇和已经坏掉的食物指路。
      const snack=id=>items[id]?.cat==='food' && items[id].food>0 && !items[id].negChance &&
        id!=='fish' && id!=='meat' && !id.startsWith('rareFish');
      const inChest=id=>atCamp && buildings.storage>=0 && deps.supplyCount(id,'island')>carry(id);
      const sleep=atCamp && late ? deps.sleepForecast('normal') : null;
      const hungry=stats.hunger<=28 || sleep?.hungerAfter===0;
      const thirsty=stats.thirst<=28 || sleep?.thirstAfter===0;
      if(thirsty && carry('water'))
        return local('drink',t('口渴了，背包里还有淡水。','There’s water in your bag.'),null,'inv');
      if(thirsty && inChest('water'))
        return local('storedWater',t('仓库里还有淡水，去拿点喝吧。','There’s drinking water in storage.'),'warehouse');
      if(thirsty && carry('honeyWater'))
        return local('drink',t('包里还有蜂蜜水，先喝点吧。','There’s honey water in your bag.'),null,'inv');
      if(thirsty && atCamp && r.furniture?.rainfilter && r.rainWater>0 && buildings.house>=0)
        return local('rainwater',t('屋里的滤雨器攒了些水，去接一壶吧。','There’s water in the rain filter inside.'),'room');
      if(thirsty && atCamp && buildings.fire>=0 && have('snow')>=2){
        const melt=craft('r_meltwater',t('回营地，用篝火把积雪烧成淡水。','Boil snow over the campfire for drinking water.'));
        if(melt)return melt;
      }
      if(hungry){
        const food=Object.keys(r.inv).find(id=>snack(id) && carry(id));
        if(food)return local('eat',t('饿了，先吃点包里的'+items[food].name+'吧。','You have food in your bag. Grab a bite.'),null,'inv');
      }
      if(hungry && atCamp){
        const food=r.warehouse?.items?.find(row=>snack(row.id) && inChest(row.id));
        if(food)return local('storedFood',t('记得仓库里还有'+items[food.id].name+'，先去拿点吃吧。','There’s food in storage.'),'warehouse');
        if(buildings.fire>=0){
          const meal=roast() || craft('r_roastmeat',t('肚子饿了。把那块肉架在火上烤一烤吧。','Grill some meat over the fire.'));
          if(meal)return meal;
        }
      }
      // 入夜前还来得及补水。找不到安全的补给时，不把会饿醒或渴醒的人往床上带。
      if(thirsty && (!late || scene==='river' || (atCamp && !beforeDawn && minute<=20*60))){
        const fill=water();if(fill)return fill;
      }
      if(thirsty && (late || stats.thirst<15)){
        const juicy=['vegSoup','meatSoup','mushroomSoup','cactusfruit'].find(id=>snack(id)&&carry(id));
        if(juicy)return local('juicy',t('没水了，包里的'+items[juicy].name+'也能解渴。','Out of water? There’s something in your bag that will help.'),null,'inv');
      }
      if(hungry && !late){
        if(!atCamp && (carry('fish') || carry('meat')) && buildings.fire>=0 && carry('wood')){
          const back=home(t('带回营地烤一烤吧。生吃容易闹肚子。','Cook it at camp. Eating it raw can upset your stomach.'));
          if(back)return back;
        }
        const berries=gather('forest','forest_berry',t('去树林找点浆果吧，摘下来就能吃。','You can eat berries straight off the bush in the forest.'),t('灌木上有熟透的浆果，摘几颗垫垫肚子吧。','Pick some ripe berries to eat.'));
        if(berries)return berries;
      }
      if(!atCamp && stats.stamina<deps.travelCost('camp').energy)
        return local('rest',t('走不动了。歇一会儿再回营地。','Rest a while before heading back to camp.'));
      if(!atCamp && (late||stats.stamina<18))
        return home(late?t('天黑了。沿原路回营地吧。','It’s getting dark. Head back to camp.'):t('趁还有力气，先回营地歇歇。','There’s enough strength left to get home.'));
      if(atCamp && flags.wolfRaidPending && deps.sleepForecast('nap')?.raid?.story){
        if(deps.sleepForecast('watch')?.coversNight)return local('watch',
          t('狼在外头转悠。今晚守夜，或者先装备好武器再睡。','Wolves are prowling outside. Stand watch or equip a weapon before you sleep.'),buildings.house>=0?'room':'sleep');
        return local('tracks',t('营地里有狼爪印。等天黑了，守一夜吧。','Wolf tracks in camp. Keep watch after dark.'));
      }
      if(atCamp && late && (!beforeDawn || stats.stamina<60)){
        if(stats.hunger<60){const meal=roast();if(meal)return meal;}
        if(sleep?.starveRisk)return null;
        if(buildings.house>=0)return home(t('天黑了。进屋找个地方睡吧。','It’s dark. Go inside and find a place to sleep.'));
        if(r.difficulty==='legend' && stats.stamina<45)
          return local('restHere',t('快走不动了。先在营地找块干地歇一晚。','Find a dry spot to sleep at camp.'),'sleep');
      }

      // 留在眼前的发现优先于去别处。领过、已经入队和未到期的目标不会反复催促。
      if(interest && scene===walk?.scene)
        return local('role',role.due?Fieldwork.roleTip(r):walk.found,'field-role');
      if(scene==='river' && day>=3 && !cup?.joined && CompanionRules.encounter(r,'crab')){
        if(!cup?.helped && carry('flint'))return local('crab',t('刚才那只茶杯……是不是往后挪了一下？','Did that cup just move?'),'companion-crab');
        if(!cup?.helped && !carry('flint')){
          const chip=flint();if(chip)return {...chip,text:t('渔线缠住了杯底的小螃蟹。找块燧石把线割开吧。','The crab under the cup is caught in a fishing line. Find some flint to cut it free.')};
        }
        if(cup?.built && day>cup.built){
          if(carry('roastFish'))return local('welcome',t('小螃蟹还在这儿。把烤鱼递给它吧。','There’s the crab. Offer it the grilled fish.'),'companion-crab');
          if(carry('fish'))return home(t('有鱼了。回营地烤熟了，再带给它吃。','Grill the fish at camp before bringing it back to the crab.'));
          const pool=CompanionRules.pointsToFish(r) && gather('river','river_stones','',t('小螃蟹一直在敲那块石头。翻开看看？','The crab keeps tapping that stone. Turn it over?'));
          if(pool)return pool;
          return gather('river','river_fish','',t('它爱吃烤鱼。咱们先钓一条。','Catch a fish to grill for the crab.'))
            ||gather('river','river_net','',t('河湾有鱼。撒一网，回去烤一条。','Cast a net here, then grill a fish at camp.'));
        }
      }
      if(atCamp && laochao.arrived && laochao.firstDock===day && minute>=360 && minute<1320 && !flags.firstTrade && !flags.metTrader)
        return local('trade',t('老潮靠岸了。没凑够熏鱼也能跟他换东西。','Old Tide is ashore. You can trade even if you’re short on smoked fish.'),'trade');
      if(atCamp && catchReady)return local('haul',t('退潮了。拦木排上挂着几根木头，去捞吧。','The tide went out. Check the logs caught in the boom.'),'field-shore');
      if(atCamp && hand.phase==='stranded' && day===2 && buildings.house>=0)
        return local('shore',t('海边卡着半截船板，上面好像刻了个字。','A broken hull washed up. There’s a name on it.'),'field-shore');

      if(r.difficulty==='legend' && buildings.house<0){
        const tent=BUILDING_CHAINS.house[0].mats;
        if(have('wood')<tent.wood || have('branch')<tent.branch){
          const wood=deps.hasTool('axe') && have('branch')>=tent.branch ? fuel() : sticks();
          if(wood)return wood;
          if(have('branch')<tent.branch && have('wood')>=tent.wood+2){
            const split=craft('r_split',t('搭帐篷还缺树枝。劈点木头就够了。','Split some wood for the tent poles.'));
            if(split)return split;
          }
        }
        if(have('thatch')<tent.thatch){
          const reed=gather('river','river_reeds',t('搭帐篷还缺茅草。去河畔割点芦苇吧。','You need thatch for the tent. Cut some reeds by the river.'),t('割下来的芦苇就能当茅草，正好拿去搭帐篷。','Cut these reeds for thatch. You can use it to pitch a tent.'));
          if(reed)return reed;
        }
        if(Object.entries(tent).every(([id,n])=>have(id)>=n))
          return place('camp','pitch',t(atCamp?'木料和茅草都齐了。在高处搭顶帐篷吧。':'材料够了，回营地搭帐篷。','You can pitch a tent at camp now.'),'camp');
      }
      if(interest && walk && atCamp)
        return place(walk.scene,'role',Fieldwork.roleTip(r),'field-role');
      if(!role && day<=2 && walk && (atCamp || scene===walk.scene)){
        const start=gather(walk.scene,walk.point,walk.away,walk.here);
        if(start)return start;
        const alternate=walk.scene==='river'?water():sticks();
        if(alternate)return alternate;
      }
      if(!atCamp){
        if(scene==='forest' && day<=4 && hand.phase==='stranded' && carry('vine')<2){
          const vines=gather('forest','forest_vine','',t('割两根藤蔓，回去就能把船板扎成排。','Two vines will secure the driftwood boom.'));
          if(vines)return vines;
        }
        if(scene==='river' && day>=3 && day<=4 && !flags.cupTracks&&!cup){
          const fill=water();if(fill)return {...fill,text:t('取水的地方有串小脚印，一直通到芦苇丛。','Tiny footprints cross the shallows. Fill up and take a look.')};
        }
        if(scene==='river' && cup?.helped && !cup.built){
          const need=CompanionRules.animals.crab.build;
          if(carry('clay')<need.clay){
            const mud=gather('river','river_clay','',t('挖点黏土，回去给螃蟹搭个浅水窝。','Dig some clay to make a pool for the crab.'));
            if(mud)return mud;
          }
          if(carry('thatch')<need.thatch){
            const reeds=gather('river','river_reeds','',t('再割把芦苇，给小螃蟹铺窝。','Gather reeds to line the pool.'));
            if(reeds)return reeds;
          }
          if(carry('stone')<need.stone){
            const rocks=gather('river','river_stones','',t('浅水窝还缺石头。去浅滩找找吧。','Find stones in the shallows to line the pool.'));
            if(rocks)return rocks;
          }
          if(Object.entries(need).every(([id,n])=>carry(id)>=n))
            return place('camp','nest',t('材料齐了。回营地给小螃蟹搭个窝吧。','Take these back to camp and build the crab a pool.'));
          // 风雨会让同一片滩少出泥。只在今天确实挖完时约明天，不把体力不足说成滩上没泥。
          const bank=deps.sceneOf('river').points.find(p=>p.id==='river_clay');
          if(carry('clay')<need.clay && bank?.daily && r.pointUses?.[bank.id]>=bank.daily)
            return home(t('今天能挖的泥都挖完了。先回去吧，明天再来。','That’s all the clay for today. Come back tomorrow.'));
        }
        if(scene==='forest' && day>=6 && !buildings.watch){
          const need=BUILDING_CHAINS.watch[1].mats;
          if(carry('plank')<need.plank && carry('wood')<4)return fuel();
          if(carry('vine')<need.vine)return gather('forest','forest_vine','',t('割些藤蔓，把瞭望台的木杆绑牢。','Cut vines to lash the lookout poles together.'));
        }
        if(day===1 && role?.due>day && scene===walk?.scene)return place('camp','wait',
          t('第 '+role.due+' 天再来看看。回营地弄点吃的吧。','Come back on day '+role.due+'. Head home for now.'));
        if(day===1 && role?.done && scene===walk?.scene)return place('camp','supper',t('东西收好了，回营地生火做饭吧。','All packed. Head back to camp for supper.'));
        return null;
      }
      if(day===4 && flags.offshoreLight && !flags.story_e_laochao && !cup?.helped)
        return local('light',t('天亮前海上有盏灯，晃了两下。也许是条船。','A light blinked twice offshore before dawn. A boat, perhaps.'));
      if(day>=3 && (day<=4 || cup?.helped && day<=5) && !cup?.joined){
        if(cup?.helped&&!cup.built){
          const need=CompanionRules.animals.crab.build;
          if(have('clay')<need.clay){
            const mud=gather('river','river_clay',t('给螃蟹搭窝还缺点黏土。去河畔挖一些吧。','Dig clay by the river for the crab’s pool.'),'');
            if(mud)return mud;
          }
          if(have('thatch')<need.thatch){
            const reeds=gather('river','river_reeds',t('还缺茅草。去河边割些芦苇，给螃蟹铺窝。','Cut some reeds by the river to line the pool.'),'');
            if(reeds)return reeds;
          }
          if(have('stone')<need.stone){
            const stones=gather('river','river_stones',t('浅水窝还缺石头，去浅滩翻翻。','Look for stones in the shallows to finish the pool.'),'');
            if(stones)return stones;
          }
          if(Object.entries(need).every(([id,n])=>have(id)>=n))
            return local('nest',t('材料齐了，给小螃蟹搭个浅水窝吧。','Build a shallow pool at the companion shelter.'),'companion-nest');
          return null;
        }
        if(cup?.built && day>cup.built && !carry('roastFish')){
          const cooked=roast();if(cooked)return cooked;
          if(have('fish') && !have('wood'))return fuel();
          if(have('fish') && buildings.fire<0)return local('fire',t('还没地方烤鱼。先在营地搭个篝火吧。','Build a campfire so you can grill the fish.'),'camp');
          if(CompanionRules.pointsToFish(r)){
            const rocks=gather('river','river_stones',t('窝搭好了，去河边看看那只小螃蟹吧。','The pool is ready. Look for the crab by the river.'),'');
            if(rocks)return rocks;
          }
          return gather('river','river_fish',t('小螃蟹爱吃烤鱼。先去河畔钓一条吧。','The crab likes grilled fish. Try fishing for one.'),'')
            ||gather('river','river_net',t('小螃蟹爱吃烤鱼。带上网，去河边捞一条。','Take the net to catch a fish for the crab.'),'');
        }
        if(!cup?.built || (day>cup.built && carry('roastFish')))return place('river','tracks',
          cup?.built?t('带上烤鱼，去河畔接小螃蟹。','Bring grilled fish to the river for the crab.'):
          flags.cupTracks?t('上次在河边见到的那串脚印，会是谁留下的？','What left those tiny tracks by the river?'):
          t('河畔的芦苇在动。去打水的时候，留意一下脚边。','The reeds are moving. Watch your step when you fetch water.'));
      }
      if(day>=5 && !flags.story_e_laochao && laochao.nextVisit>day && day+2===laochao.nextVisit)
        return local('delay',t('浪太大，船靠不了岸。过两天再看看吧。','Rough seas kept the boat away. Check in two days.'));
      if(day===1 && role){
        const meal=roast();if(meal)return meal;
      }
      if(day<=2 && hand.phase==='stranded')return local('shore',t('潮水把半截船板冲上了岸。','A broken hull washed ashore.'),'field-shore');
      if(day<=2 && role && !deps.hasTool('axe') && carry('axeStone') && !r.toolkitManualKinds?.axe)
        return local('kit',t('石斧还在包里。把它装进工具栏，就能去砍树了。','Put the stone axe in a tool slot to start chopping.'),null,'equip');
      if(day<=2 && role && !deps.hasTool('axe') && !have('axeStone')){
        const axe=craft('r_axestone',t('做把石斧吧。砍树比捡枯木快得多。','A stone axe is quicker than gathering deadwood.'));
        if(axe)return axe;
        if(have('flint')<2)return flint();
        if(have('wood')<2)return sticks();
      }
      if(day>=6 && !buildings.watch){
        const watch=BUILDING_CHAINS.watch.find(w=>w.tier===1).mats;
        if(have('plank')<watch.plank){
          const board=craft('r_plank',t('先削几块木板，给瞭望台铺地。','Cut planks for a lookout over the island.'));
          if(board)return board;
          return fuel();
        }
        if(have('pole')<watch.pole)return craft('r_pole',t('削几根木杆，搭个瞭望台的架子。','Shape branches into poles for the lookout.'))
          ||craft('r_split',t('缺树枝？劈点木头就有了。','Split wood for branches.'))||sticks();
        if(have('vine')<watch.vine)return gather('forest','forest_vine',t('瞭望台还缺藤蔓。树林里有。','Find vines in the forest to lash the lookout.'),'');
        return local('lookout',t('材料齐了。搭好瞭望台，就能望见山洞口了。','Build the lookout with what you’ve gathered. You’ll see the cave entrance from up there.'),'camp');
      }
      return null;
    }
    function visitedTrader(){
      const r=getState();
      if(!r || r.flags.metTrader || !deps.laochaoAvailable())return;
      r.flags.metTrader=r.day;
      if(r.fieldwork?.shore && !r.flags.firstTrade)
        deps.diaryAdd('我问起船板上的字。老潮笑了。「我刻的。船板没捞回来，倒先替我来认了门。」');
      changed();
    }
    return Object.freeze({skip,bagViewed,shoreLead,setHints,visitedTrader});
  }
  return Object.freeze({create});
})();
