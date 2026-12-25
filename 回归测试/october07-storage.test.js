// Independent memory storage: medicines, equipped packs, two hands and separate sea storage.
const fs=require('fs'),path=require('path'),assert=require('node:assert/strict');
let source=require('./helpers/runtime.js').logicFiles.map(f=>fs.readFileSync(path.join(__dirname,'../孤屿遗章-游戏 - 发布/js',f),'utf8')).join('\n');
source=source.replace('healthValue, pendingLootInfo','arriveAt, fitsInBag, gainItem, healthValue, pendingLootInfo');
function fresh(){const store={},math=Object.create(Math);math.random=()=>.99;const control={fail:false,autoNotify:true,overlays:[]};
 const e=new Function('localStorage','window','document','console','Math','setTimeout','clearTimeout',source+'\nreturn {G:Game,ITEMS,RECIPES,DURA,ATLANTIS_FURNITURE,SCENES,CROPS};')({getItem:k=>store[k]??null,setItem:(k,v)=>{if(control.fail){control.fail=false;throw Error('quota');}store[k]=String(v);},removeItem:k=>delete store[k]}, {},{cookie:''},{log(){},warn(){}},math,()=>1,()=>{});
 e.G.bind({onChange(){},onLog(){},onFight(){},onOverlay(cfg){control.overlays.push(cfg);if(control.autoNotify)cfg.onShown?.();},onEnding(){},onSaveFail(){}});e.G.newGame('fisher','normal');e.G.S().tut=null;return {...e,control};}
let passed=0,failed=0;function check(n,f){try{f();passed++;console.log('OK '+n);}catch(e){failed++;console.error('FAIL '+n+'\n'+e.stack);}}
function sea(g){g.S().scene='atlantis';g.S().zone='habitat';g.S().capacity=999;}

check('满包采集直接超载收入，重载不重复且没有代收入口',()=>{const {G:g,SCENES}=fresh();g.S().scene='forest';g.S().inv={ironSword:15};g.S().backpack=null;const p=SCENES.find(x=>x.id==='forest').points.find(x=>x.id==='forest_berry');g.doPoint(p);const n=g.invCount('berry');assert.ok(n>0);assert.ok(g.capUsed()>g.capacity());assert.deepEqual(g.pendingLootInfo(),[]);g.save();g.load();assert.equal(g.invCount('berry'),n);assert.deepEqual(g.S().furnPending,{});});
check('满包农田收获完整收入背包，不进入代收',()=>{const {G:g}=fresh();g.S().inv={ironSword:15};g.S().backpack=null;g.S().day=10;g.S().crops=[{seed:'seedCarrot',remain:0,fert:false}];const r=g.harvest(0);assert.equal(r.ok,true);assert.equal(g.invCount('carrot'),r.qty);assert.deepEqual(g.S().furnPending,{});});
check('归仓只保留一套出门用品，主动存入仍能取走最后一件',()=>{
  const {G:g}=fresh(), ids=['rod','net','trap','torch','lantern'];
  g.S().capacity=999;
  g.S().inv={wood:3};
  for (const id of ids) g.addItem(id,2,true);
  assert.ok(g.storeAllWarehouse().ok);
  for (const id of ids) {
    assert.equal(g.invCount(id),1,id);
    assert.equal(g.warehouseState().inv[id],1,id);
  }
  assert.equal(g.invCount('wood'),0);
  assert.ok(g.transferWarehouse('torch',1,true).ok);
  assert.equal(g.invCount('torch'),0);
});
check('一键存入保留装备实例，只填满仓库并保留余量',()=>{const {G:g}=fresh();g.S().capacity=999;g.S().inv={wood:400,ironSword:2};g.S().toolDurs.ironSword=[19,27];g.S().equipment.weapon='ironSword';g.S().equipIdx.weapon=1;const r=g.storeAllWarehouse();assert.equal(r.ok,true);assert.equal(g.warehouseState().used,15);assert.equal(g.invCount('wood'),100);assert.equal(g.invCount('ironSword'),2);g.transferWarehouse('wood',40,false);const second=g.storeAllWarehouse();assert.equal(second.ok,true);assert.equal(g.invCount('ironSword'),2);g.S().warehouse={items:[]};g.S().inv.wood=1;g.storeAllWarehouse();assert.equal(g.invCount('ironSword'),1);assert.equal(g.S().equipIdx.weapon,0);assert.equal(g.durOf('ironSword'),27);});
check('一键存入写盘失败不消耗当前批次，外出普通背包拒绝',()=>{const {G:g,control}=fresh();g.S().inv={wood:20};g.S().backpack=null;control.fail=true;assert.equal(g.storeAllWarehouse().ok,false);assert.equal(g.invCount('wood'),20);assert.equal(g.warehouseState().inv.wood||0,0);g.S().scene='forest';assert.equal(g.storeAllWarehouse().ok,false);});
check('满包蜂箱和滤雨器未取产出保持原容器，不进入丢弃路径',()=>{const {G:g}=fresh();g.S().inv={ironSword:15};g.S().backpack=null;g.S().furniture.beehive=1;g.S().furniture.rainfilter=1;g.S().hiveHoney=8;g.S().rainWater=10;assert.equal(g.collectHiveHoney().ok,false);assert.equal(g.collectRainWater().ok,false);assert.equal(g.S().hiveHoney,8);assert.equal(g.S().rainWater,10);});
check('一键存入保留货币图纸和主线物品，已满余量不丢',()=>{const {G:g,ITEMS}=fresh();g.S().inv={wood:400,beibi:100,coin:3};const bp=Object.keys(ITEMS).find(id=>ITEMS[id].cat==='bp');g.addItem(bp,1,true);const r=g.storeAllWarehouse();assert.equal(r.ok,true);assert.equal(g.invCount('beibi'),100);assert.equal(g.invCount('coin'),3);assert.equal(g.invCount(bp),1);assert.equal(g.warehouseState().inv.beibi,undefined);assert.equal(g.invCount('wood'),100);});
check('一键存入保留所有食品饮品药品，仍可手动存入',()=>{const {G:g,ITEMS}=fresh();g.S().capacity=999;g.S().inv={wood:20};const keep=Object.keys(ITEMS).filter(id=>['food','drink','med'].includes(ITEMS[id].cat));for(const id of keep)g.addItem(id,1,true);assert.ok(g.storeAllWarehouse().ok);assert.equal(g.invCount('wood'),0);for(const id of keep){assert.equal(g.invCount(id),1,id);assert.equal(g.warehouseState().inv[id],undefined,id);}assert.ok(g.transferWarehouse('honey',1,true).ok);assert.equal(g.warehouseState().inv.honey,1);});
console.log(`通过 ${passed} 项，失败 ${failed} 项\nRESULT:${failed?'FAIL':'PASS'}`);process.exitCode=failed?1:0;
