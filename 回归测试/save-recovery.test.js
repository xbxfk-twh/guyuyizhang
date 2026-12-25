const fs=require('node:fs'),assert=require('node:assert/strict');
const Source=fs.readFileSync('孤屿遗章-游戏 - 发布/js/storage/repository.js','utf8'),Repository=new Function(fs.readFileSync('孤屿遗章-游戏 - 发布/js/storage/codec.js','utf8')+Source+';return SaveRepository')();
const good=(day=30)=>({day,stats:{hp:80},difficulty:'normal',inv:{wood:30},_rev:3});
function fixture(){const data=new Map(),control={readFail:null,writeFail:null,active:false,failDay:null,rejectCookie:false},state={run:good(),meta:{soul:40,slots:[null,null,null]}};const storage={getItem(k){if(k===control.readFail)throw Error('temporarily unavailable');return data.get(k)??null;},setItem(k,v){if(k===control.writeFail)throw Error('quota');data.set(k,String(v));},removeItem:k=>data.delete(k)};const jar=new Map(),cookies={get text(){return [...jar].map(([k,v])=>k+'='+v).join('; ');},set text(value){if(control.rejectCookie)return;const [pair]=value.split(';'),i=pair.indexOf('=');jar.set(pair.slice(0,i),pair.slice(i+1));}};let failures=0,lastError;const repo=Repository.create({storage,cookies,getState:()=>state.run,setState:v=>state.run=v,getMeta:()=>state.meta,setMeta:v=>state.meta=v,transactions:{active:()=>control.active,pending:()=>false},isStaging:()=>false,LOG_KEEP:80,validSave:s=>!!s?.stats&&s.day>0,normalizeState(){if(state.run.day===control.failDay)throw Error("migration failed");},migrateSaltMeta(){},migrateRedeemReceipts(){},onFailure(error){failures++;lastError=error;},push(){}});return{data,state,repo,control,jar,failures:()=>failures,lastError:()=>lastError};}
let pass=0;function check(name,fn){fn();pass++;console.log('OK '+name);}
check('仅滚动备份存在时显示继续并恢复',()=>{const f=fixture();f.data.set('guyuyizhang_save_bak',JSON.stringify(good(50)));assert.equal(f.repo.hasSave(),true);assert.equal(f.repo.load(),true);assert.equal(f.state.run.day,50);});
check('垃圾主档不会伪装为有效继续游戏',()=>{const f=fixture();f.data.set('guyuyizhang_save','{}');assert.equal(f.repo.hasSave(),false);});
check('坏主档保存前先留底，且不冲掉最后的有效备份',()=>{const f=fixture(),bak=JSON.stringify(good(29));f.data.set('guyuyizhang_save','{broken');f.data.set('guyuyizhang_save_bak',bak);assert.equal(f.repo.save().ok,true);assert.equal(f.data.get('guyuyizhang_save_bak'),bak);assert.equal(f.data.get('guyuyizhang_save_corrupt'),'{broken');});
check('空运行状态不能覆盖已有主档或备份',()=>{const f=fixture(),raw=JSON.stringify(good());f.data.set('guyuyizhang_save',raw);f.state.run=null;assert.equal(f.repo.save().ok,false);assert.equal(f.data.get('guyuyizhang_save'),raw);});
check('主档暂不可读时不得拿旧备份覆盖主档',()=>{const f=fixture(),raw=JSON.stringify(good(60));f.data.set('guyuyizhang_save',raw);f.data.set('guyuyizhang_save_bak',JSON.stringify(good(4)));f.control.readFail='guyuyizhang_save';assert.equal(f.repo.load(),false);assert.equal(f.data.get('guyuyizhang_save'),raw);assert.equal(f.failures(),1);});
check('账号读取故障不能当作空账号继续',()=>{const f=fixture();f.data.set('guyuyizhang_meta',JSON.stringify({soul:150}));f.control.readFail='guyuyizhang_meta';assert.throws(()=>f.repo.metaLoad(),/暂时无法读取/);assert.equal(JSON.parse(f.data.get('guyuyizhang_meta')).soul,150);});
check('空账号状态不能覆盖有效主档',()=>{const f=fixture(),raw=JSON.stringify({soul:150});f.data.set('guyuyizhang_meta',raw);f.state.meta=null;assert.equal(f.repo.metaSave().ok,false);assert.equal(f.data.get('guyuyizhang_meta'),raw);});
check('主档写入失败返回失败且保留原进度',()=>{const f=fixture(),raw=JSON.stringify(good(60));f.data.set('guyuyizhang_save',raw);f.control.writeFail='guyuyizhang_save';assert.equal(f.repo.save().ok,false);assert.equal(f.data.get('guyuyizhang_save'),raw);});
check('保存的修订号与当前实例一致',()=>{const f=fixture();assert.equal(f.repo.save().ok,true);assert.equal(JSON.parse(f.data.get('guyuyizhang_save'))._rev,f.state.run._rev);assert.equal(f.state.run._rev,4);});
check('账号修订递增且旧页面不能覆盖新魂点',()=>{const f=fixture();assert.equal(f.repo.metaSave().ok,true);const first=f.state.meta._accountRev;assert.equal(f.repo.metaSave().ok,true);assert.equal(f.state.meta._accountRev,first+1);const raw=f.data.get('guyuyizhang_meta');f.state.meta={soul:0,_accountRev:first};assert.equal(f.repo.metaSave().ok,false);assert.equal(f.data.get('guyuyizhang_meta'),raw);});
check('账号主档暂时不可读也不能用旧魂点备份取代',()=>{const f=fixture(),raw=JSON.stringify({soul:500});f.data.set('guyuyizhang_meta',raw);f.data.set('guyuyizhang_meta_bak',JSON.stringify({soul:10}));f.control.readFail='guyuyizhang_meta';assert.throws(()=>f.repo.metaLoad(),/无法读取/);assert.equal(f.data.get('guyuyizhang_meta'),raw);assert.equal(f.state.meta.soul,40);});
check('空对象主档恢复魂点、天赋、结算史和备份槽，不接受高修订空账号',()=>{for(const raw of ['{}','{"_accountRev":999}','{"soul":"0"}','{"soul":0,"nodes":[]}']){const f=fixture(),backup={soul:320,nodes:{hp:2},runs:5,totalSoul:900,settledRuns:{runA:1},slots:[{day:12},null,null],_accountRev:6};f.data.set('guyuyizhang_meta',raw);f.data.set('guyuyizhang_meta_bak',JSON.stringify(backup));const m=f.repo.metaLoad();for(const k of Object.keys(backup))assert.deepEqual(m[k],backup[k]);assert.equal(f.data.get('guyuyizhang_meta_corrupt'),raw);assert.ok(f.repo.metaSave().ok);assert.equal(JSON.parse(f.data.get('guyuyizhang_meta')).soul,320);}});
check('损坏账号没有可用备份时阻止启动及覆盖，保留原文与原内存',()=>{const f=fixture();f.data.set('guyuyizhang_meta','{}');f.data.set('guyuyizhang_meta_bak','broken');const before=[...f.data];assert.throws(()=>f.repo.metaLoad(),/账号记录损坏/);assert.equal(f.state.meta.soul,40);for(const [k,v]of before)assert.equal(f.data.get(k),v);});
check('有效零魂点不是坏账号，不用旧高余额替代或重发天赋',()=>{const f=fixture();f.data.set('guyuyizhang_meta',JSON.stringify({soul:0,nodes:{hp:2},_accountRev:8}));f.data.set('guyuyizhang_meta_bak',JSON.stringify({soul:999,nodes:{},_accountRev:7}));const m=f.repo.metaLoad();assert.equal(m.soul,0);assert.deepEqual(m.nodes,{hp:2});});
check('空存储首次账号仍正常初始化，早期短备份槽仍补齐',()=>{const f=fixture();assert.equal(f.repo.metaLoad().soul,0);assert.ok(f.repo.metaSave().ok);const g=fixture();g.data.set('guyuyizhang_meta',JSON.stringify({soul:5,slots:[null]}));assert.equal(g.repo.metaLoad().slots.length,3);});
check('空账号存档码不能导入，合法零余额和旧部分字段可以读取',()=>{const codec=new Function(fs.readFileSync('孤屿遗章-游戏 - 发布/js/storage/codec.js','utf8')+';return SaveCodec')();for(const meta of [{},{_accountRev:999},{soul:'0'},{soul:0,nodes:[]}])assert.equal(codec.read(codec.encode({v:1,meta,save:null}),()=>true).ok,false);for(const meta of [{soul:0},{nodes:{}},{slots:[null,null,null]}])assert.equal(codec.read(codec.encode({v:1,meta,save:null}),()=>true).ok,true);});
check('主账号损坏时旧页面也不能覆盖修订较新的有效备份',()=>{const f=fixture(),backup=JSON.stringify({soul:321,nodes:{hp:2},_accountRev:8});f.data.set('guyuyizhang_meta','{}');f.data.set('guyuyizhang_meta_bak',backup);f.state.meta={soul:0,nodes:{},_accountRev:7};assert.equal(f.repo.metaSave().ok,false);assert.equal(f.data.get('guyuyizhang_meta'),'{}');assert.equal(f.data.get('guyuyizhang_meta_bak'),backup);});
check('事务内仓库失败由外层统一通知，普通保存失败仍通知',()=>{for(const active of [false,true]){const f=fixture();f.control.active=active;f.control.writeFail='guyuyizhang_save';assert.equal(f.repo.save().ok,false);assert.equal(f.failures(),active?0:1);}});
check('迁移异常时保留最新主档、滚动备份和内存状态，修复后可继续',()=>{
 const f=fixture(),prev=f.state.run,raw=JSON.stringify(good(60)),bak=JSON.stringify(good(18));
 f.data.set('guyuyizhang_save',raw);f.data.set('guyuyizhang_save_bak',bak);f.control.failDay=60;
 assert.equal(f.repo.load(),false);assert.equal(f.lastError().code,'SAVE_MIGRATION');
 assert.equal(f.state.run,prev);assert.equal(f.repo.save().ok,false);assert.equal(f.data.get('guyuyizhang_save'),raw);assert.equal(f.data.get('guyuyizhang_save_bak'),bak);
 f.control.failDay=null;assert.ok(f.repo.load());assert.equal(f.state.run.day,60);
});
check('备份迁移成功且坏主档留底可回读后才能恢复主档',()=>{
 const f=fixture(),raw='{broken',bak=JSON.stringify(good(18));
 f.data.set('guyuyizhang_save',raw);f.data.set('guyuyizhang_save_bak',bak);f.control.failDay=18;
 assert.equal(f.repo.load(),false);assert.equal(f.data.get('guyuyizhang_save'),raw);assert.equal(f.data.has('guyuyizhang_save_corrupt'),false);
 f.control.failDay=null;f.control.writeFail='guyuyizhang_save_corrupt';assert.equal(f.repo.load(),false);
 assert.equal(f.data.get('guyuyizhang_save'),raw);
 f.control.writeFail=null;assert.ok(f.repo.load());assert.equal(f.state.run.day,18);assert.equal(f.data.get('guyuyizhang_save_corrupt'),raw);
 assert.equal(f.data.get('guyuyizhang_save'),bak);assert.equal(f.data.get('guyuyizhang_save_bak'),bak);
});
check('Cookie 镜像按编码结果限制长度，读回失败时不更新时间',()=>{
 const f=fixture(),{save,saveAt}=Repository.keys;
 const short=JSON.stringify({...good(6),note:'荒岛'}),large=JSON.stringify({...good(6),note:'荒'.repeat(600)});
 assert.ok(large.length<4096);assert.ok(encodeURIComponent(large).length>4096);
 f.control.rejectCookie=true;assert.equal(f.repo.mirror(save,saveAt,short),false);assert.equal(f.jar.has(saveAt),false);
 f.control.rejectCookie=false;assert.ok(f.repo.mirror(save,saveAt,short));const at=f.jar.get(saveAt);
 assert.equal(f.repo.mirror(save,saveAt,large),false);assert.equal(f.repo.cookieGet(save),short);assert.equal(f.jar.get(saveAt),at);
 assert.ok(f.repo.load());assert.equal(f.state.run.day,6);
});
console.log('通过 '+pass+' 项，失败 0 项\nRESULT:PASS');
