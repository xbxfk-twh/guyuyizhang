const RefugeData = (() => {
  const art = name => 'assets/img/story/chapter3/' + name + '.webp';
  const map = {
    ch3Camp: ['长桌洞窟', 31, 58, 'camp'],
    ch3Lane: ['居民巷', 22, 32, 'residential-lane'],
    ch3Lantern: ['巡灯道', 52, 34, 'lantern'],
    ch3West: ['旧西渠', 75, 32, 'west'],
    ch3Garden: ['滴水菜园', 48, 77, 'garden'],
    ch3Pumps: ['能源泵房', 70, 58, 'pumps'],
    ch3Well: ['总井', 88, 61, 'well'],
    ch3Lift: ['旧升降道', 42, 23, 'lift'],
  };
  const rooms = {
    ch3Liang: {name:'梁婶家', image:'liang-home', bed:'bed2'},
    ch3Keeper: {name:'守灯人家', image:'keeper-home', bed:'bed3'},
    ch3Zhou: {name:'周砚工坊', image:'zhou-workshop', bench:3},
  };
  const routes = [
    ['habitat','ch3Camp', 5, 1], ['ch3Camp','ch3Lane', 3, 0],
    ['ch3Camp','ch3Lantern', 8, 1], ['ch3Camp','ch3Garden', 5, 1],
    ['ch3Lantern','ch3West', 7, 2], ['ch3Lantern','ch3Pumps', 9, 2],
    ['ch3West','ch3Pumps', 4, 1, 'refugeLantern'], ['ch3West','ch3Garden', 5, 1, 'refugeGarden'],
    ['ch3Pumps','ch3Well', 5, 2, 'refugeBoth'], ['ch3Camp','ch3Lift', 6, 1, 'refugeEvacuating'],
    ['ch3Camp','ch3Pumps', 5, 1, 'refugeSafeShortcut'],
    ...Object.keys(rooms).map(id=>['ch3Lane',id,0,0,'refugeResidents']),
  ];
  const materials = {
    lanternSupplies:{glowCrystal:2}, pumpSupplies:{ironpart:1,cloth:1},
    gate:{refugeKit:1}, garden:{refugeValve:1,refugeMoss:2}, porridge:{beibi:2},
  };
  const names = {
    lanternSupplies:'巡灯补给',pumpSupplies:'修闸备件', lanternGate:'巡灯稳压闸', pumpGate:'泵房排水闸',
  };
  const action = (story,name,x,y,afterStory) => ({id:story,name,x,y,afterStory,type:'story',story,time:0,energy:0,need:{}});
  const door = (id,name,x,y,to,afterStory) => ({...action(id,name,x,y,afterStory),to});
  const collect = (id,name,x,y,item,qty,afterStory,protectedWork=false) =>
    ({id,name,x,y,type:'gather',time:10,energy:2,need:{},daily:1,afterStory,protectedWork,
      yields:[{id:item,min:qty,max:qty,fixed:true}]});
  const locations = {
    ch3Camp:[
      door('refugeHousing','居民巷',87,44,'ch3Lane'),
      action('refugePrincess','公主汐',23,42,'refugeResidents'),
      action('refugeWorkshop','修械台',48,38,'refugeResidents'),
      action('refugePorridge','热粥',67,61,'refugeResidents'),
      collect('rp_cloth','备用布卷',19,68,'cloth',2,'refugeResidents'),
      collect('rp_pot_water','备用淡水',84,69,'water',2,'refugeResidents'),
      action('refugeBriefing','澜的委托',38,72,'refugeResidents'),
      action('refugeWestNames','西闸撤离名单',76,36,'refugeNames'),
      action('refugeEvacuate','准备护送',33,33,'refugeEvacuating'),
      action('refugeDecide','与汐商量去向',64,44,'refugeDecision'),
      action('refugeEpilogue','长桌上的灯',70,45,'refugeReturn'),
    ],
    ch3Lane:[
      door('refugeLiangHome','梁婶家',18,65,'ch3Liang','refugeResidents'),
      door('refugeKeeperHome','守灯人家',51,58,'ch3Keeper','refugeResidents'),
      door('refugeZhouShop','周砚工坊',78,56,'ch3Zhou','refugeResidents'),
      door('refugeBackTable','回长桌',62,76,'ch3Camp'),
    ],
    ch3Liang:[
      action('refugeGuestBed','借宿',83,57,'refugeResidents'),
      door('refugeLeaveHouse','回居民巷',8,50,'ch3Lane'),
    ],
    ch3Keeper:[
      action('refugeGuestBed','借宿',72,60,'refugeResidents'),
      door('refugeLeaveHouse','回居民巷',18,57,'ch3Lane'),
    ],
    ch3Zhou:[
      collect('rp_zhou_parts','拆旧的铁件',36,47,'ironpart',1,'refugePlans'),
      action('refugeBorrowBench','借用高级工作台',65,59,'refugeResidents'),
      door('refugeLeaveHouse','回居民巷',11,54,'ch3Lane'),
    ],
    ch3Lantern:[
      collect('rp_gaskets','灯柱检修箱',30,43,'refugeGasket',3),
      collect('rp_fittings','旧巡灯备件箱',64,43,'refugeValve',2),
      action('lanternGate','巡灯稳压闸',74,70),
      collect('rp_lantern_cache','退水后的胶垫',47,69,'refugeGasket',2,'refugeLantern'),
      {id:'rp_patrol_eel',name:'水面上的鳗影',x:48,y:53,type:'hunt',time:15,energy:7,need:{},daily:1,enemies:['refugeEel']},
    ],
    ch3West:[
      collect('rp_outer_gasket','岩壁上的备件',22,46,'refugeGasket',2),
      collect('rp_glow','西渠残余源晶',78,65,'glowCrystal',2,'refugeLantern'),
      {id:'rp_shell',name:'裂壳兽',x:65,y:44,type:'hunt',time:20,energy:9,need:{},daily:1,enemies:['refugeShell'],protectedWork:true},
    ],
    ch3Garden:[
      collect('rp_moss','浅水净水苔',29,49,'refugeMoss',4),
      action('refugeSpring','修复淡水暗泉',69,37),
      collect('rp_water','淡水暗泉',56,65,'water',5,'refugeGarden'),
      collect('rp_garden_moss','石渠净水苔',72,68,'refugeMoss',2,'refugeGarden'),
    ],
    ch3Pumps:[
      action('refugeFindZhou','检修平台',33,39,'refugeUnseenPumps'),
      action('pumpGate','泵房排水闸',67,57),
      collect('rp_pump_parts','退水后的铜阀',46,69,'refugeValve',2,'refugePump'),
      action('refugeWellOpen','总井铁梯',82,36,'refugeBoth'),
    ],
    ch3Well:[
      action('refugeConfront','举灯下井',49,45,'refugeBossReady'),
      action('refugeWellReturn','返回泵房',24,70,'refugeWellQuiet'),
    ],
    ch3Lift:[
      action('refugeLift','护送居民',57,47,'refugeEvacuating'),
    ],
  };

  const atlantis = SCENES.find(s => s.id==='atlantis');
  const salt = SCENES.find(s => s.id==='shore').zones.saltTown;
  function addPoints(zone, points) {
    zone.points.push(...points);
    zone.hotspots.push(...points.map(({id,name,x,y})=>({point:id,label:name,x,y})));
  }
  const areas = Object.fromEntries(Object.entries(map).map(([id,[name,,,image]])=>[id,{name,image}]));
  for (const [id,{name,image}] of Object.entries({...areas,...rooms})) {
    const zone = {name,img:art(image),hotspots:[],points:[]};
    addPoints(zone,locations[id]);
    atlantis.zones[id]=zone;
  }
  addPoints(atlantis.zones.habitat, [
    action('refugeOuterDoor','石门外',61,38,'refugeEarlyDoor'),
    action('refugeEnter','前往地下聚落',61,38,'refugeOpen'),
  ]);
  addPoints(salt, [
    action('refugePrincess','码头上的汐',74,59,'refugeRelocated'),
    action('refugeWorkshop','聚落修械台',60,39,'refugeRelocated'),
    action('refugePorridge','梁婶的热粥',37,53,'refugeRelocated'),
    action('refugeWestNames','西闸撤离名单',82,36,'refugeNames'),
    action('refugeReturnSea','旧升降道',22,68,'refugeRelocated'),
  ]);

  const entry = (id,name,cat,glyph,desc,extra={}) => ({id,name,cat,glyph,desc,stack:20,price:0,chapterArt:art('items/'+id),...extra});
  Object.assign(ITEMS,{
    refugeGasket:entry('refugeGasket','耐压胶垫','mat','垫','换掉闸门上被海水冲裂的旧垫，堵住漏水的缝隙。'),
    refugeValve:entry('refugeValve','旧铜阀件','mat','阀','擦去铜绿，配上耐压胶垫，就能做屏障修补套件。'),
    refugeMoss:entry('refugeMoss','净水苔','mat','苔','在暗泉边长的苔。能做滤雾面罩和净水苔药剂。'),
    refugeFat:entry('refugeFat','斑鳃鳗脂','mat','脂','从斑鳃鳗身上取的油脂。做破壳撬棍用得上。'),
    refugeShellPlate:entry('refugeShellPlate','裂壳甲片','mat','甲','从裂壳兽身上脱落的硬甲，可以用来做破壳撬棍。'),
    refugeKit:entry('refugeKit','屏障修补套件','mat','修','巡灯稳压闸和泵房排水闸各要一套。去长桌洞窟的修械台做。'),
    refugeBoots:entry('refugeBoots','防滑涉水靴','accessory','靴','穿上后，在洞窟里蹚浅水和走干路一样快。',{stack:1}),
    refugeFilter:entry('refugeFilter','滤雾面罩','accessory','滤','戴上后就能在洞窟的黑雾里干活。',{stack:1}),
    refugeTonic:entry('refugeTonic','净水苔药剂','med','药','喝下后，能在黑雾里活动 1 小时。',{refugeProtection:60}),
    refugePry:entry('refugePry','破壳撬棍','weapon','撬','用它近身打裂壳兽，甲壳只能挡住平时一半的伤害。',{stack:1,atk:22,spd:8,tier:3,hand:1,durabilityOnAcquire:true}),
    refugePatrolPack:entry('refugePatrolPack','巡灯大背包','special','包','巡灯队用帆布和熟皮缝的大背包。装备后多 35 格。',{stack:1,packCapacity:35}),
    refugePorridge:entry('refugePorridge','热粥','food','粥','刚从梁婶的锅里盛出来。',{food:30,water:12,sta:8,spoil:24}),
  });

  DURA.refugePry=96;

  const recipe = (id,time,input,unlock) =>
    ({id:'r_'+id,name:ITEMS[id].name,station:'refugeWork',out:{[id]:1},in:input,time,refugeUnlock:unlock});
  RECIPES.push(
    recipe('refugeBoots',30,{leather:2,refugeGasket:1}),
    recipe('refugeFilter',30,{cloth:2,refugeMoss:2}),
    recipe('refugeTonic',15,{refugeMoss:1,water:1}),
    recipe('refugeKit',30,{refugeGasket:2,refugeValve:1},{id:'refugePlans',reason:'去能源泵房，找检修平台上的周砚拿图纸。'}),
    recipe('refugePatrolPack',45,{canvas:3,leather:2,ironpart:1},{id:'refugePatrolPack',reason:'救回巡灯队即可学会。'}),
    recipe('refugePry',45,{ironpart:1,refugeShellPlate:1,refugeFat:1}),
  );

  const eel = ENEMIES.lampEel;
  const elite = (id,name,img,hp,atk,def,spd,drops=[]) =>
    ({id,name,img,hp,atk,def,spd,drops,storyOnly:true,elite:true,traits:[],desc:'管壁里的黑晶随着它的呼吸一明一暗。'});
  Object.assign(ENEMIES,{
    refugeEel:{...eel,id:'refugeEel',storyOnly:true,backdrop:'',drops:[{id:'refugeFat',ch:1,qty:1}]},
    refugeShell:elite('refugeShell','裂壳兽',art('shell'),110,21,15,8,[{id:'refugeShellPlate',ch:1,qty:1}]),
    refugeLanternGuard:elite('refugeLanternGuard','巡灯闸的斑鳃鳗',eel.img,82,19,7,10),
    refugePumpGuard:elite('refugePumpGuard','泵口裂壳兽',art('shell'),118,23,14,8),
    refugeLiftGuard:elite('refugeLiftGuard','沿井爬出的斑鳃鳗',eel.img,94,22,9,9),
    refugeBoss:{...elite('refugeBoss','伏流',art('boss'),Math.round(ENEMIES.sunkenKing.hp*1.2),
      Math.round(ENEMIES.sunkenKing.atk*.9),ENEMIES.sunkenKing.def,8),
      boss:true,range:25,backdrop:art('well'),desc:'先走到两侧的阀门旁，把它们都关上。只要还开着一个，伏流就能回血，最后 1 点生命也打不掉。半血后注意双潮，往没起浪的那一列躲。'},
  });

  return {art,map,rooms,locations,routes,materials,names};
})();
