const assert=require('node:assert/strict');
const {createEngine}=require('./helpers/engine');
const check=(desc,test)=>{
 const ctx=createEngine(),g=ctx.G;
 g.newGame('hunter','normal');g.S().tut=null;g.S().inv={};g.S().capacity=99;
 g.S().buildings.storage=0;
 g.S().warehouse={items:[]};
 test(ctx,g);
 console.log('OK '+desc);
};
check('钉住配方后材料跟随现场、回营和库存，未完成不消失，完成后撤下',({RECIPES},g)=>{
 const rec=RECIPES.find(r=>r.id==='r_axestone');
 assert.equal(g.craftGoal(),null);assert.equal(g.trackRecipe('wrong').ok,false);
 assert.equal(g.trackRecipe(rec.id).ok,true);
 assert.deepEqual(g.craftGoal().missing,g.craftIn(rec));
 assert.ok(g.save().ok);assert.ok(g.load());assert.equal(g.craftGoal().id,rec.id);
 g.craft(rec);assert.equal(g.craftGoal().id,rec.id);
 g.addItem('wood',2,true);assert.ok(g.transferWarehouse('wood',2,true).ok);
 g.S().scene='river';assert.deepEqual(g.craftGoal().stored,{wood:2});assert.deepEqual(g.craftGoal().missing,{flint:2});
 g.addItem('flint',2,true);assert.equal(g.craftGoal().ready,false);assert.deepEqual(g.craftGoal().missing,{});
 g.S().scene='camp';assert.equal(g.craftGoal().ready,true);
 g.craft(rec);assert.equal(g.craftGoal(),null);assert.equal(g.invCount('axeStone'),1);
});
check('一次只追踪一项，解除、失败回滚、切换新旅程',({storage,RECIPES},g)=>{
 assert.ok(g.trackRecipe('r_axestone').ok);assert.ok(g.trackRecipe('r_plank').ok);
 assert.equal(g.craftGoal().id,'r_plank');assert.ok(g.trackRecipe(null).ok);assert.equal(g.craftGoal(),null);
 assert.ok(g.trackRecipe('r_axestone').ok);
 const set=storage.setItem;storage.setItem=()=>{throw Error('write failed');};
 assert.equal(g.trackRecipe('r_plank').ok,false);assert.equal(g.craftGoal().id,'r_axestone');storage.setItem=set;
 assert.ok(g.trackRecipe('r_plank').ok);
 g.newGame('hunter','normal');assert.equal(g.craftGoal(),null);
});
check('同类入库只放已有的材料，保留补给、钱、工具和未入库的材料',(_,g)=>{
 g.S().inv={wood:12,branch:7,stone:2,water:4,axeStone:1,bandage:1,beibi:2};
 g.S().warehouse.items=['wood','branch','water','axeStone','bandage','beibi'].map(id=>({id,qty:1}));
 const r=g.storeMatchingMaterials();assert.ok(r.ok,r.reason);assert.equal(r.moved,19);
 for(const [id,n] of Object.entries({wood:13,branch:8,water:1,axeStone:1,bandage:1,beibi:1}))assert.equal(g.warehouseState().inv[id],n,id);
 assert.equal(g.invCount('stone'),2);assert.equal(g.invCount('water'),4);
 assert.equal(g.storeMatchingMaterials().moved,0);
 g.S().scene='river';g.S().inv.wood=1;assert.equal(g.storeMatchingMaterials().ok,false);
});
check('满仓仅补已有堆叠，多种入库单次提交，写失败零变更',({storage},g)=>{
 const cap=g.warehouseCapacity();assert.ok(cap>2);
 g.S().warehouse.items=[{id:'wood',qty:19},{id:'branch',qty:16},{id:'stone',qty:20*(cap-2)}];
 g.S().inv={wood:11,branch:11};
 const put=storage.setItem;
 storage.setItem=()=>{throw Error('write failed');};
 const r=g.storeMatchingMaterials();assert.equal(r.ok,false);assert.equal(r.moved,0);
 assert.equal(g.invCount('wood'),11);assert.equal(g.invCount('branch'),11);
 assert.equal(g.warehouseState().inv.wood,19);
 storage.setItem=put;assert.equal(g.storeMatchingMaterials().moved,5);
 assert.equal(g.warehouseState().used,cap);assert.equal(g.invCount('wood'),10);assert.equal(g.invCount('branch'),7);
 assert.equal(g.storeMatchingMaterials().moved,0);
});
console.log('RESULT:PASS');