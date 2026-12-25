/* 岛上的发现以本局为单位。触发只跟随已完成的采集，打开、关闭、路过都不结算。 */
const Fieldwork = (() => {
  const lang=(zh,en)=>typeof Locale!=='undefined'&&Locale.current()==='en'?en:zh;
  const spotNames={forest:['树林','Forest'],river:['河畔','River']};
  const roles={
    fisher:['river',58,72,['搁浅的鱼篓','The stranded creel'],
      ['退潮后，浅滩上搁着一只破鱼篓。里面还有两条鱼。你可以带走这两条，也可以补好篓口，放回水里再等两天。','The tide has left a torn creel in the shallows. Take the two fish inside or mend it, set it again and come back in two days.'],
      {fish:2},['补好篓口','Mend and reset it'],{thatch:2},{fish:5}],
    hunter:['forest',56,77,['断掉的套索','A broken snare'],
      ['灌木里缠着一段旧弓弦，是用兽筋做的。拆下兽筋带走，还是顺着兔脚印再下个套？','An old bowstring is caught in the brush. Take the sinew or set a fresh snare across those rabbit tracks.'],
      {sinew:1},['沿兽径下套','Set a snare'],{vine:2},{hide:1,meat:1}],
    trainer:['river',41,80,['礁缝里的绳结','A rope under the rocks'],
      ['石缝里卡着一大捆绳子。割一截就能带走。想要整捆？找两根木头把石头撬开，再把绳子摊开晾两天。','One end of a rope is trapped under a rock. Cut off a length or lever the bundle free and leave it to dry.'],
      {rope:1},['撬出整捆','Lift the rock'],{wood:2},{rope:3}],
    woodcutter:['forest',24,77,['风倒木','Windfall'],
      ['倒下的树还没烂。现在就能劈些木材带走，也可以锯成木板，留在这里晾干。','The fallen tree is still sound. Split off some wood now or saw it into planks and leave them here to dry.'],
      {wood:3},['把木板晾上','Season boards'],{vine:2},{plank:3}],
    herbalist:['forest',68,77,['石缝里的药根','Roots in the rocks'],
      ['药根旁还有嫩芽。可以挖走药根，或浇水留苗，等新叶长出来再制药。','Shoots are growing from a cluster of roots. Dig them up or water the shoots and make salve later.'],
      {herb:3},['浇水留苗','Tend the shoots'],{water:1},{herbPaste:2}],
    beekeeper:['forest',33,77,['新分的蜂群','A young swarm'],
      ['老蜂巢底下落了半块蜜脾。现在能取点蜜，或者搭个草窝，把刚分出来的蜂群留下来。','Half a comb lies beneath the old hive. Take the honey now or weave a straw hive for the new swarm.'],
      {honey:1},['用草束引蜂','Set a straw hive'],{thatch:3},{honey:2}],
    smith:['river',18,71,['烧红过的河石','A fired river stone'],
      ['拨开黑沙就能捡到燧石。旁边还有个现成的土坑，垒个小窑就能烧炭。','There’s flint under the black sand. The pit beside it would make a good charcoal kiln.'],
      {flint:3},['封土烧炭','Fire a kiln'],{wood:3},{charcoal:3}],
    linghui:['forest',29,74,['夹在树皮里的书页','A page in the bark'],
      ['照着图找到了熏鱼。树上的布包得先绑好，等风小了再取。','There\'s a sketch on the back. A smoked fish is hidden under the roots and a bundle hangs high in the tree. To get the bundle, tie a line now and come back when the wind dies down.'],
      {smokedFish:1},['绑好布包','Rig a line'],{vine:2},{cloth:2,bandage:1}]
  };
  const walks={
    fisher:['river_fish','鱼竿还在。去河畔钓点鱼，晚上烤着吃。','Still got my rod. I could fish in the river for supper.','这片水面一直在冒泡。下竿试试。','Bubbles on the water. A good place to cast.'],
    hunter:['forest_vine','树林里有兔子。割点藤蔓，找个地方下套。','Rabbits in the woods. I could cut vines for a snare.','拨开藤蔓，看看有没有兔子留下的脚印。','Check under the vines for rabbit tracks.'],
    woodcutter:['forest_tree','石斧带上了。去树林砍点木头回来。','Axe ready. I can cut timber in the forest.','这棵老松树够粗。砍几段，回去好做木板。','That pine looks sound. A few logs would make good planks.'],
    herbalist:['forest_herb','树林里有草药。趁天还亮，去采点回来敷伤口。','Some herbs from the forest would make a good salve.','树荫底下那几株草药，叶子还嫩着呢。','Look at those young herbs in the shade.'],
    trainer:['river_reeds','河边长了不少芦苇。割一捆，带回去铺床。','The reeds by the river would make good bedding.','割些芦苇，顺便看看底下缠着什么。','Cut some reeds. Something is tangled underneath.'],
    beekeeper:['forest_berry','有蜜蜂往树林里飞。去野莓丛那边看看。','Bees are heading into the forest. Try the berry bushes.','蜜蜂在野莓丛里打转。摘几颗看看。','Bees are circling the berries. Pick a few.'],
    smith:['river_stones','河滩上能捡到燧石，打把斧子用得上。','There’s flint by the river. I could use it for an axe.','翻翻河边的石头。断口发亮的就是燧石。','Turn over the stones. Look for the glossy edge of flint.'],
    linghui:['forest_berry','灵灰指了指树林。「有张纸飞进去了。去野莓丛那边找找？」','Linghui points into the woods. “A page blew into the berry bushes. Shall we look?”','「那张纸就在野莓丛里。咱们扒开看看？」','“I’ll look for my page. Can you pick some berries?”']
  };
  const clues={
    fisher:["水里有个破鱼篓，里面还有鱼在扑腾。","There’s a torn creel in the shallows. Something is splashing inside."],
    hunter:["兔脚印旁边，草里还缠着一截弓弦。","A piece of bowstring lies in the grass by the rabbit tracks."],
    woodcutter:["旁边那棵倒了的树，木头还挺结实。","The fallen tree nearby still looks sound."],
    herbalist:["石缝里还有棵药草，根上刚冒了芽。","A little herb is sprouting between the rocks."],
    trainer:["石缝里露出半截绳子。底下还压着多少？","A frayed rope pokes out of the rocks. How much is buried underneath?"],
    beekeeper:["树底下掉了块蜜脾，蜜蜂还围着它转。","Bees are circling a piece of fallen comb."],
    smith:["河石上有烧过的痕迹。谁在这儿烧过炭？","Scorched stones. Who was making charcoal here?"],
    linghui:["那张纸卡在树皮里了，上面还画着什么。","There’s a sketch on that page caught in the bark."]
  };
  // 到达和采集看同一个计数。换地点、开关提示、读档都不刷新。
  function quietOpening(r,scene){
    if(r.day!==1 || r.minute<360 || r.minute>=1080 || (scene!=='forest' && scene!=='river'))return false;
    const limit=r.difficulty==='easy'?2:r.difficulty==='normal'?1:0;
    return (r.gatherCount||0)<limit;
  }
  function firstWalk(r){
    const walk=walks[r.identity], role=roles[r.identity];
    if(!role||!walk)return null;
    const [point,away,enAway,here,enHere]=walk;
    return {scene:role[0],point,away:lang(away,enAway),here:lang(here,enHere),found:lang(...clues[r.identity]),name:lang(...role[3])};
  }
  function notice(run,point) {
    const role=roles[run.identity];
    if(role&&run.scene===role[0]&&point.startsWith(role[0]+'_')&&!run.fieldwork?.role){
      (run.fieldwork ||= {}).role={kind:run.identity};
    }
    if(run.scene==='atlantis'&&run.zone==='shipwreck'&&['atl_wreck','atl_cabin'].includes(point))
      (run.fieldwork ||= {}).hold=true;
  }
  function readyAt(run) {
    const site=run.fieldwork?.role;
    if(!site||site.kind!==run.identity||site.done||!site.due||site.due>run.day)return null;
    return roles[run.identity]?.[0]||null;
  }
  // 只从已存的身份和领取日派生。读档、跨日和切换语言都重新取景。
  const tended={
    fisher:[['鱼篓','Creel'],['篓口已经补牢。水草一晃，鱼群又游回了浅滩。','The mended creel sits among the reeds. Fish are returning to the shallows.'],['篓底传来一阵拍水声。','Fish thrash against the wicker.']],
    hunter:[['套索','Snare'],['你把绳圈藏进落叶里，正好横在野兔常走的小路上。','The loop lies hidden under leaves, just ahead of a trail of paw prints.'],['套索绷紧了。灌木底下的落叶散了一地。','The snare is taut. Scattered leaves mark the catch.']],
    trainer:[['晾绳架','Rope rack'],['绳子搭在岩石上，水沿着绳结往下滴。','The rope drips as it dries over the rocks.'],['绳子晾干了。盘起来，正好能搭在肩上。','The rope is dry. Coil it up and take it with you.']],
    woodcutter:[['晾板架','Boards'],['枝条把木板一层层隔开，让风从中间穿过。','Twigs keep the boards apart so air can pass through.'],['木板已经干透，拆掉绑绳就能用。','The boards are dry. Untie the bundle and put them to use.']],
    herbalist:[['药苗','Herbs'],['浇过水的药苗直起了腰。','New leaves rise from the damp crevice.'],['叶片已经长开，够捣一罐药膏了。','There are enough leaves to grind into a jar of salve.']],
    beekeeper:[['草蜂箱','Hive'],['蜂群钻进了草束。凑近些，能听见细细的嗡鸣。','The swarm has moved into the straw. A low hum comes from inside.'],['蜂巢沉甸甸的，巢沿挂着蜜珠。','Drops of honey glisten along the heavy comb.']],
    smith:[['炭窑','Kiln'],['窑口已用泥封住，细细一线烟从顶上冒出来。','The kiln is sealed with mud. A thread of smoke rises above it.'],['窑口已经凉了。拨开泥封就能取炭。','The kiln is cool. Lift the seal to get the charcoal.']],
    linghui:[['树梢布包','Bundle'],['绳子拴好了。等风小一点，就能把布包从树梢放下来。','The line is secure. You\'ll be able to lower the bundle when the wind drops.'],['风停了。顺着绳子把布包慢慢放下来。','The wind has dropped. Ease the bundle down the line.']]
  };
  const leftBehind={
    fisher:['河畔那只破鱼篓还在。拿点茅草去补一补？','The torn creel is still by the river. Bring some thatch to mend it.'],
    hunter:['还记得树林里那串兔脚印吗？带点藤蔓去下个套吧。','Remember those rabbit tracks? Take some vines to the forest to set a snare.'],
    trainer:['河畔那捆绳子还压在石头底下。带两根木头去撬吧。','Two logs should free the rope under the river rocks.'],
    woodcutter:['树林里那棵倒下的松树，正好能锯几块板。','That fallen pine in the forest would make good planks.'],
    herbalist:['树林里那株药草刚冒了芽。带点水去浇浇吧。','The herb in the woods has sprouted. Take some water for it.'],
    beekeeper:['树林里那群蜜蜂还在找窝。拿些茅草去吧。','The bees in the woods still need a hive. Bring some thatch.'],
    smith:['河畔那个土坑正好能烧炭。捎几根木头去试试。','Try firing some charcoal in the pit by the river. Take a few logs.'],
    linghui:['灵灰翻了翻书。「还少一页。咱们再去树林里找找？」','Linghui flips through her book. “Still a page missing. Back to the woods?”']
  };
  const collectActions={
    fisher:['收鱼篓','empty the creel'],hunter:['查看套索','check the snare'],
    trainer:['收起晾干的绳子','collect the dry rope'],woodcutter:['收起晾干的木板','pick up the dry planks'],
    herbalist:['摘几片新叶捣成药膏','make salve from the fresh leaves'],beekeeper:['从草蜂箱里取蜜','collect honey from the hive'],
    smith:['开窑取炭','take the charcoal out of the kiln'],linghui:['取下树梢上的布包','lower the bundle in the tree']
  };
  // 物件跟着现场变化。拾到的弓弦要下套，烧黑的河石垒成窑以后，才显示套索和炭窑。
  function marker(id,prepared){
    if(id==='hunter' && !prepared)return 'assets/img/items/sinew.webp';
    if(id==='smith' && !prepared)return 'assets/img/items/flint.webp';
    if(id==='woodcutter' && prepared)return 'assets/img/items/plank.webp';
    if(id==='trainer' && prepared)return 'assets/img/items/rope.webp';
    const name={fisher:'creel',hunter:'snare',trainer:'coil',woodcutter:'fallen',herbalist:'plant',
      beekeeper:'comb',smith:'kiln',linghui:prepared?'bundle':'paper'}[id];
    return 'assets/img/story/shore-'+name+'.webp';
  }
  function roleTip(run){
    const role=roles[run.identity], state=run.fieldwork?.role;
    if(!role||state?.done)return '';
    const where=lang(...spotNames[role[0]]);
    if(state?.due){
      const action=lang(...collectActions[run.identity]);
      const when=run.day>=state.due?'':lang('第 '+state.due+' 天','From day '+state.due+', ');
      if(!when && run.scene===role[0])return lang(...tended[run.identity][2]);
      return when+lang('回'+where+action+'。',(when?'return':'Return')+' to the '+where.toLowerCase()+' to '+action+'.');
    }
    if(state && run.scene===role[0])return firstWalk(run).found;
    if(state)return lang(...leftBehind[run.identity]);
    return firstWalk(run)?.away||'';
  }
  // 潮沟只存一批漂木。捞走后重新算两天，晚回来不会错过，也不能按离线天数补领。
  const driftCatch=3;
  function onDawn(s){
    if(s.day===4 && s.difficulty!=='dev' && !s.flags.story_e_laochao && !s.flags.offshoreLight && s.weather!=='storm' && s.weather!=='rain'){
      s.flags.offshoreLight=true;
      s.diary.push({day:s.day,line:lang('天亮前，海上有盏灯晃了两下。隔了一会儿，又是两下。','Before dawn a light out at sea blinked twice. A pause, then twice more.')});
    }
    if(s.day<2 || s.day>7 || s.difficulty==='dev' || s.fieldwork?.shore)return;
    (s.fieldwork ||= {}).shore={phase:'stranded'};
    s.diary.push({day:s.day,line:lang('潮水退了。营地边的石头缝里卡着半截船板。','The tide went out, leaving half a hull wedged in the rocks by camp.')});
  }
  function energy(p,run) {
    return run?.fieldwork?.pry && ['atl_wreck','atl_cabin'].includes(p.id)?4:0;
  }
  // 画与事件共用同一张表。只存亲眼见过的那一天，翻日记时再按当前语言排字。
  const seasons=[
    {id:'spring',name:'春',scene:'river',x:55,y:63,
      title:['梨花船','Pear blossom boat'],
      brief:['小船打了个转，漂远了。','Off it goes.'],
      text:['挑了片最大的叶子，放上两朵梨花。小船在岸边打了个转，慢悠悠地漂走了。','I put two pear blossoms on the biggest leaf I could find. My little boat spun around once and drifted off.']},
    {id:'summer',name:'夏',scene:'grassland',x:67,y:68,
      title:['草丛里的光','A light in the grass'],
      brief:['满山坡都是萤火虫。','Fireflies everywhere!'],
      text:['有只萤火虫落在我手心里。我一松手，才看见草坡上到处都是。','A firefly landed in my palm. When I opened my hand, I saw the whole hillside flicker.']},
    {id:'autumn',name:'秋',scene:'forest',x:32,y:72,
      title:['半颗松果','Half a pine cone'],
      brief:['咔嚓，又啃上了。','Crunch, crunch.'],
      text:['我把松果放回树桩上，故意背过身去。咔嚓，咔嚓。那小家伙又啃上了。','I put the pine cone back on the stump. I turned my back on purpose. Crunch, crunch. There goes my little friend again.']},
    {id:'winter',name:'冬',scene:'camp',x:15,y:77,
      title:['一串小脚印','Tiny tracks'],
      brief:['哎呀，一脸雪！','A face full of snow!'],
      text:['脚印到这儿就没了。我蹲下去找，一只小鸟扑棱一声飞了起来，抖了我一脸雪。','The tracks ended here. I crouched for a closer look and a little bird flew up, scattering snow all over my face.']},
  ];
  // 美术可以扩到其他地点，彩蛋仍只出现在对应故事的地点。
  const seasonalViews={
    春:['camp','river'], 夏:['grassland'], 秋:['camp','forest'],
    冬:['camp','river','farm','forest','grassland']
  };
  function seasonArt(scene,name){
    if(!seasonalViews[name]?.includes(scene))return '';
    const entry=seasons.find(o=>o.name===name);
    return 'assets/img/seasons/'+entry.id+'-'+scene+'.webp';
  }
  function fireflyEvening(s,name){
    return name==='夏' && (s.minute>=18*60 || s.minute<5*60) && !['rain','storm','snow'].includes(s.weather);
  }
  function memento(entry,day) {
    return {id:entry.id,day,x:entry.x,y:entry.y,title:lang(...entry.title),text:lang(...entry.text),brief:lang(...entry.brief),art:seasonArt(entry.scene,entry.name)};
  }
  function create({gameState,metaState,persistPair,seasonInfo,invCount,addItem,removeItem,canSave,onGain,log,change,diveWarn,lightLevel,crew=()=>null}){
    const option=(id,label,need={},gain={},hint='')=>({id,label,need,gain,hint});
    const blocked=text=>({ok:false,reason:text});
    const unavailable=()=>blocked(lang('现在无法完成。','Unavailable right now.'));
    function seasonMemories(){
      const flags=gameState.run?.flags;
      return seasons.map(o=>memento(o,flags?.['seasonSeen_'+o.id]))
        .filter(o=>Number.isSafeInteger(o.day)&&o.day>0).sort((a,b)=>a.day-b.day);
    }
    function seasonMoment(){
      const s=gameState.run;
      if(!s || s.combat || s.death || s.ending)return null;
      const name=seasonInfo().name;
      const entry=seasons.find(o=>o.name===name&&o.scene===s.scene);
      if(!entry || s.flags?.['seasonSeen_'+entry.id])return null;
      if(entry.id==='summer' && !fireflyEvening(s,name))return null;
      const item=memento(entry,s.day);
      // 围墙占了海滩近景，别让鸟印爬上木桩。
      if(item.id==='winter' && s.buildings?.wall>0){item.x=18;item.y=69;}
      return item;
    }
    function discoverSeason(id){
      const here=seasonMoment();
      if(!here || here.id!==id || !canSave())return unavailable();
      const next=JSON.parse(JSON.stringify(gameState.run)), meta=JSON.parse(JSON.stringify(metaState()));
      (next.flags ||= {})['seasonSeen_'+id]=here.day;
      const result=persistPair(next,meta,false);
      if(!result.ok)return result;
      log(here.text,'good');change();
      return {ok:true,memory:here};
    }
    function find(){
      const s=gameState.run;
      if(!s || s.combat || s.death || s.ending)return null;
      const f=s.fieldwork||{},r=f.role, profile=roles[s.identity], choices=[];
      if(profile && s.scene===profile[0] && r?.kind===s.identity && !r.done){
        const [,x,y,name,desc,now,verb,cost,later]=profile;
        const site={key:'role',x,y,choices,sprite:marker(s.identity,!!r.due),art:Object.keys(r.due?later:now)[0]};
        if(r.due){
          const ready=s.day>=r.due, [subject,waiting,done]=tended[s.identity];
          const title=lang(...subject),label=title+' · '+(ready?lang('可取','Ready'):lang('第 '+r.due+' 天','Day '+r.due));
          if(ready)choices.push(option('collect',lang('收取','Collect'),{},later));
          return {...site,title,label,text:lang(...(ready?done:waiting)),ready,due:r.due,expected:later};
        }
        choices.push(option('take',lang('现在带走','Take now'),{},now),
          option('tend',lang(...verb),cost,later,lang('第 '+(s.day+2)+' 天可取','Ready on day '+(s.day+2))));
        return {...site,title:lang(...name),text:lang(...desc)};
      }
      if(s.scene==='camp' && f.shore){
        const {phase,due}=f.shore;
        const site={key:'shore',x:61,y:26,choices};
        if(phase==='stranded'){
          choices.push(option('split',lang('拆成木材','Break it up'),{},{wood:4}),
            option('rig',lang('扎个拦木排','Tie a driftwood boom'),{vine:2},{wood:driftCatch},
              lang('第 '+(s.day+2)+' 天起，隔天捞一次','First haul on day '+(s.day+2)+', then every other day')));
          return {...site,title:lang('半截船板','A broken hull'),sprite:'assets/img/story/shore-hull.webp',
            text:lang('船板上刻着个「潮」字。木头还结实，拆了就能用。也可以去树林割两根藤蔓，把它拴在礁石之间，等涨潮时拦些漂木。','Someone carved “Tide” into the boards. The wood is sound. Take it apart now or lash it between the rocks to catch driftwood on the tide.')};
        }
        if(phase==='rigged'){
          const ready=s.day>=due, expected={wood:driftCatch};
          if(ready)choices.push(option('haul',lang('捞起来','Bring it in'),{},expected));
          return {...site,title:lang('拦木排','Driftwood boom'),sprite:'assets/img/story/shore-'+(ready?'catch':'boom')+'.webp',
            label:ready?lang('捞漂木','Haul driftwood'):lang('拦木排','Boom'),ready,due,expected,
            text:ready?lang('几根漂木卡在藤蔓上，正好够你抱一趟。','The vines have caught an armful of driftwood.'):
              lang('浪头打过来，船板晃了晃。两头的藤蔓还扎得很牢。','A wave rocks the boom. Both ends are still tied tight.')};
        }
      }
      if(s.scene!=='atlantis')return null;
      const c=s.chapter3;
      if(['ch3Lane','ch3Lantern'].includes(s.zone)&&!s.flags?.storyClue_patrol)return null;
      if(s.zone==='ch3Lane' && c?.plans && !c.arrived && !c.lanternGate && !c.pumpGate && !c.feed && (s.difficulty!=='nightmare'||s.flags?.storyClue_patrol)){
        choices.push(option('homes',lang('先给住户送电','Light the houses'),{},{},lang('借宿一晚，额外恢复 8 点生命','Restore 8 extra HP on an overnight stay')),
          option('pumps',lang('先开排水泵','Drain the pumps'),{},{},lang('泵房的黑雾会散去，地上还有浅水','Clear the mist from the pump room. Shallow water remains.')));
        return {key:'feed',x:36,y:45,title:lang('备用电闸','Backup switch'),art:'refugeValve',choices,
          text:lang('梁婶正把孩子的湿被子搭到窗台上。巷子那头，周砚还在一桶桶往外舀水。现在的电只够一边用。先给哪边送电？等任意一道闸修好，两边就都有电了。','Auntie Liang hangs a wet quilt out to dry. Down the lane, Zhou Yan is still bailing water. You can power just one circuit now. Repair either gate to bring both back on.')};
      }
      if(s.zone==='ch3Lantern' && f.log && !f.cache && c?.patrolPack && !c.arrived && (s.difficulty!=='nightmare'||s.flags?.storyClue_patrol)){
        choices.push(option('cache',lang('取出封存的零件','Take the spare part'),{},{refugeGasket:1}));
        return {key:'cache',x:43,y:29,title:lang('第三盏巡灯','The third lamp'),art:'refugeGasket',choices,
          text:lang('你照着航海日志上的记号，把灯座转了半圈。里面藏着一只用油纸包好的胶垫。翻过油纸，背面是几个歪歪扭扭的字。「等你回来。」','Following the captain’s sketch, you give the lamp base a half turn. Inside is a gasket wrapped in oilpaper. On the back, in a child\'s uneven hand, “Waiting for you.”')};
      }
      if(s.zone!=='shipwreck')return null;
      const helper=crew();
      if(!f.hold||f.pry&&f.log){
        if(!helper?.canBrace)return null;
      }
      const second=!!(f.pry||f.log);
      const need=second&&!helper?.braced?{shipwood:2,rope:1}:{};
      const air=diveWarn();
      const reason=air?.o2?lang('带上氧气罩，或者在神物栏装备「亚特兰蒂斯之种」。','Bring an oxygen mask or the Seed of Atlantis.'):
        air?.pressure?lang('先穿好潜水服。','Put on your diving suit.'):
        lightLevel()<2?lang('这里太暗，得带上 2 级或更亮的灯。','It’s too dark here. Bring a level 2 light or better.'):'';
      if(f.hold&&!f.pry)choices.push(option('pry',lang('取铜柄撬杆','Salvage the pry bar'),need,{},lang('以后搜沉船残骸和船长室各省 4 体力','Save 4 stamina each time you search the wreck or cabin.')));
      if(f.hold&&!f.log)choices.push(option('log',lang('取出航海日志','Save the captain’s log'),need,{},lang('按日志上的线索，去巡灯道找备用胶垫','Follow a clue to a spare gasket on the Lampwalk')));
      if(helper?.canBrace)choices.push(helper.holding
        ?option('brace',lang('松开船梁','Let go of the beam'),{},{},lang('松手后，队友打捞时得自己支撑船梁','If you let go, your partner will need to prop up the beam.'))
        :option('brace',lang('替队友撑梁','Brace for teammate'),{},{},lang('留在这里撑住船梁，队友有 30 秒可以省下材料','Stay here and hold the beam for 30 seconds so your partner can salvage without supplies.')));
      const text=!f.hold||f.pry&&f.log?lang('队友可以趁你撑住船梁时打捞另一件遗物。','Hold the beam so your teammate can reach the remaining find.'):
        !second?lang('船梁快塌了，一头压着撬杆，另一头压着船长的日志。先拿一样。要拿另一样，得用船木和绳索把梁撑住。','The beam is giving way. There\'s a pry bar under one end and the captain\'s log under the other. Take one now. You\'ll need ship timber and rope to prop up the beam for the second.'):
        helper?.braced?lang('队友帮你撑住了船梁，快把剩下的东西拿出来。','Your partner is holding up the beam. Grab the other item while you can.'):
        lang('另一件东西还压在梁底下。带上船木和绳索就能把梁撑起来。','The other item is pinned under the beam. Prop it up with ship timber and rope.');
      return {key:'wreck',x:54,y:43,title:lang('坍塌的货舱','Collapsed hold'),art:'shipPlate',choices,reason,text};
    }
    function act(key,id,quote){
      const card=find(),o=card?.choices.find(c=>c.id===id);
      if(!card||card.key!==key||!o||!canSave())return unavailable();
      if(card.reason)return blocked(card.reason);
      // 帮手可能在弹窗打开后走开。重新展示实价，不能悄悄改扣背包。
      if(quote!==undefined&&quote!==JSON.stringify(o.need))
        return blocked(lang('船梁现在需要的支撑材料变了，请看清用量再选一次。','The cost of supporting the beam has changed. Check the materials and choose again.'));
      if(id==='brace')return crew()?.start?.()||unavailable();
      const current=gameState.run;
      const next=JSON.parse(JSON.stringify(current)), meta=JSON.parse(JSON.stringify(metaState()));
      const f=next.fieldwork ||= {};
      const fail=gameState.preview(next,meta,()=>{
        for(const [item,n] of Object.entries(o.need)){
          if(invCount(item)<n||!removeItem(item,n))return blocked(lang('背包材料不足。','Missing materials in your pack.'));
        }
        for(const [item,n] of Object.entries(o.gain)){
          if(id!=='tend'&&id!=='rig'&&!addItem(item,n,true,false))return blocked(lang('背包空间不足。','No room in your pack.'));
        }
        return null;
      });
      if(fail)return fail;
      let message=card.title+' · '+o.label;
      if(key==='shore'){
        if(id==='split'){
          f.shore={phase:'split'};
          message=lang('船板拆出了四块好木头。不知道那个「潮」字是谁刻的。','Four sound pieces of timber. I wonder who carved that name.');
        }else{
          f.shore={phase:'rigged',due:next.day+2};
          message=lang((id==='rig'?'拦木排扎好了。':'漂木捞上来了。')+'第 '+f.shore.due+' 天再来看看。',
            (id==='rig'?'The boom is tied. ':'Driftwood collected. ')+'Check again on day '+f.shore.due+'.');
        }
      }else if(id==='tend'){
        f.role.due=next.day+2;
        message=roleTip(next);
      } else if(key==='role'){
        f.role.done=true;
        const pack=Object.entries(o.gain).map(([item,n])=>(typeof Locale==='undefined'?ITEMS[item].name:Locale.text(ITEMS[item].name))+' ×'+n);
        message=lang('收好了'+pack.join('、')+'。','Packed '+pack.join(', ')+'.');
      }
      else if(key==='feed'){
        next.chapter3.feed=id;
        message=id==='homes'?lang('居民巷的灯亮了。现在借宿一晚，能多恢复 8 点生命。','The houses light up. An overnight stay now restores 8 extra HP.'):
          lang('泵房的黑雾退了，仍要修好排水闸。','The pump room is clear of mist. The drainage gate still needs repairs.');
      }else{
        f[id]=true;
        if(id==='log')message=lang('船长在日志里写道「去巡灯道找第三盏灯，把灯座转半圈。备用胶垫就藏在里面。」','The captain wrote, “Find the third lamp on the Lampwalk. Turn its base halfway round. I hid a spare gasket inside.”');
        if(id==='pry')message=lang('你收好了撬杆。以后搜索沉船残骸和船长室，每次都能省 4 点体力。','You put the pry bar away. Each search of the wreck or the captain’s cabin now costs 4 less stamina.');
      }
      next.diary.push({day:next.day,line:message});
      const result=persistPair(next,meta,false);
      if(!result.ok)return result;
      log(message,'good');change();
      if(id!=='tend'&&id!=='rig')for(const [item,n] of Object.entries(o.gain))onGain(item,n);
      return {ok:true,message};
    }
    return {find,act,seasonMemories,seasonMoment,discoverSeason};
  }
  return Object.freeze({create,energy,notice,roleTip,readyAt,firstWalk,quietOpening,onDawn,seasonArt,fireflyEvening});
})();
