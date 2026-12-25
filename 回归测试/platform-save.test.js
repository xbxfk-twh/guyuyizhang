const fs=require('node:fs'),assert=require('node:assert/strict');
const source=fs.readFileSync('孤屿遗章-游戏 - 发布/js/storage/platform.js','utf8').split("\nif(typeof window")[0];
const Platform=new Function(fs.readFileSync('孤屿遗章-游戏 - 发布/js/storage/codec.js','utf8')+source+'\nreturn PlatformSaveStore')();
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const valid=s=>!!s&&Number.isInteger(s.day)&&s.day>0&&s.stats&&Number.isFinite(s.stats.hp);
const run=(day=12,rev=4,id='run-A')=>({day,_rev:rev,_runId:id,stats:{hp:90},inv:{wood:20},difficulty:'normal'});
const keys=(s=run(),m={soul:75,slots:[{day:8,data:run(8)},null,null]})=>({guyuyizhang_save:JSON.stringify(s),guyuyizhang_meta:JSON.stringify(m),guyuyizhang_rev:String(s._rev)});
function fixture(initial={},shared={files:new Map(),archives:[]}){
 const data=new Map(Object.entries(initial)),control={writeFail:false,readFail:false,listFail:false,listDelay:false,uploads:0,updates:0,inFlight:0,overlap:false,cloudBodies:[]};
 const size=()=>[...data].reduce((n,[k,v])=>n+2*(k.length+v.length),0);
 const storage={getItem:k=>data.get(k)??null,setItem:(k,v)=>{v=String(v);const used=size()- (data.has(k)?2*(k.length+data.get(k).length):0)+2*(k.length+v.length);if(control.localFail||used>(control.limit??Infinity)||control.failKey===k){control.failKey=null;throw new DOMException('quota','QuotaExceededError');}data.set(k,v);},removeItem:k=>data.delete(k)};
 const fsm={writeFile(o){if(control.writeFail){shared.files.set(o.filePath,'{partial');return o.fail({errMsg:'disk full'});}shared.files.set(o.filePath,o.data);o.success({});},readFile(o){if(control.readFail)return o.fail({errMsg:'I/O error'});if(!shared.files.has(o.filePath))return o.fail({errno:400101,errMsg:'no such file'});o.success({data:shared.files.get(o.filePath)});}};
 const manager={getArchiveList(o){if(control.listDelay){control.reply=o;return;}if(control.listFail)return o.fail({errMsg:'offline'});o.success({saves:shared.archives.map(({body,...a})=>a)});},getArchiveData(o){const a=shared.archives.find(a=>a.uuid===o.archiveUUID);if(!a)return o.fail({errMsg:'not found'});shared.files.set(o.targetFilePath,a.body);o.success({filePath:o.targetFilePath});},createArchive(o){control.uploads++;const body=shared.files.get(o.archiveFilePath);shared.archives.push({uuid:'cloud-A',fileId:'file-A',name:o.archiveMetaData.name,body});control.cloudBodies.push(body);o.success({uuid:'cloud-A',fileId:'file-A'});},updateArchive(o){control.updates++;const a=shared.archives.find(a=>a.uuid===o.archiveUUID);a.body=shared.files.get(o.archiveFilePath);control.cloudBodies.push(a.body);o.success({uuid:a.uuid,fileId:a.fileId});}};
 const host={env:{USER_DATA_PATH:'tapfile://usr'},getFileSystemManager:()=>fsm,getCloudSaveManager:()=>manager};
 let now=Date.now();const opts={storage,getHost:()=>host,timeout:35,clock:()=>now,timer:(fn,ms)=>{const t=setTimeout(fn,ms);t.unref();return t;},cancel:clearTimeout};
 const bridge=Platform.create(opts);return {bridge,data,control,shared,storage,host,opts,size,advance:n=>now+=n};
}
let pass=0;
async function check(name,fn){await fn();pass++;console.log('OK '+name);}
(async()=>{
await check('无本机旅程时恢复云端旅程并保留修订号更高的钱包与备份点',async()=>{
  for(const field of ['guyuyizhang_meta','guyuyizhang_meta_bak']){
    const local={soul:0,runs:0,nodes:{},slots:[null],_accountRev:9,backupPoints:2,adWallet:{video:{coins:3,soul:0}}};
    const cloud={soul:0,runs:0,nodes:{},_accountRev:2};
    const shared={files:new Map(),archives:[{uuid:'older',fileId:'f',name:'guyuyizhang_main',body:JSON.stringify({save:run(30),meta:cloud})}]};
    const f=fixture({[field]:JSON.stringify(local)},shared);
    const result=await f.bridge.initialize(valid);
    assert.equal(result.conflict,undefined);
    assert.equal(JSON.parse(f.data.get('guyuyizhang_save')).day,30);
    assert.deepEqual(JSON.parse(f.data.get(field)),local);
  }
});
await check('普通浏览器保持本地模式和原字段',async()=>{const f=fixture(keys());const b=Platform.create({...f.opts,getHost:()=>undefined});await b.initialize(valid);assert.equal(b.ready(),true);assert.equal(b.status().supported,false);assert.equal(JSON.parse(f.data.get('guyuyizhang_save')).day,12);});
await check('异步云列表返回前不开放写入；迟到回调不覆盖本地',async()=>{const f=fixture();f.control.listDelay=true;const p=f.bridge.initialize(valid);await wait(5);assert.equal(f.bridge.ready(),false);assert.throws(()=>f.bridge.storage.setItem('guyuyizhang_save','{}'));const fail=assert.rejects(p,/超时/);await wait(55);await fail;f.control.reply.success({saves:[]});await wait(3);assert.equal(f.bridge.ready(),false);assert.equal(f.data.has('guyuyizhang_save'),false);});
await check('读云失败且无本地进度时阻止创建空档',async()=>{const f=fixture();f.control.listFail=true;await assert.rejects(f.bridge.initialize(valid),/offline/);assert.equal(f.control.uploads,0);assert.equal(f.data.size,0);});
await check('云离线时已有本机进度仍可玩且不上传覆盖',async()=>{const f=fixture(keys());f.control.listFail=true;await f.bridge.initialize(valid);assert.equal(f.bridge.ready(),true);f.bridge.schedule();assert.ok((await f.bridge.flush()).ok);await wait(10);assert.equal(f.control.uploads,0);assert.equal(JSON.parse(f.data.get('guyuyizhang_save')).day,12);});
await check('持久双槽轮换，清空网页存储后恢复账号、备份槽和当前局',async()=>{const f=fixture(keys());await f.bridge.initialize(valid);f.bridge.schedule();assert.ok((await f.bridge.flush()).ok);await wait(10);const r=run(20,8);f.storage.setItem('guyuyizhang_save',JSON.stringify(r));f.bridge.schedule();assert.ok((await f.bridge.flush()).ok);assert.ok(f.shared.files.has('tapfile://usr/guyu_progress_0.json'));assert.ok(f.shared.files.has('tapfile://usr/guyu_progress_1.json'));const next=fixture({},f.shared);await next.bridge.initialize(valid);assert.equal(JSON.parse(next.data.get('guyuyizhang_save')).day,20);assert.equal(JSON.parse(next.data.get('guyuyizhang_meta')).soul,75);assert.equal(JSON.parse(next.data.get('guyuyizhang_meta')).slots[0].day,8);});
await check('最新持久文件损坏，仍保留上一槽有效进度',async()=>{const f=fixture(keys());await f.bridge.initialize(valid);f.bridge.schedule();await f.bridge.flush();await wait(10);f.storage.setItem('guyuyizhang_save',JSON.stringify(run(25,10)));f.bridge.schedule();await f.bridge.flush();f.shared.files.set('tapfile://usr/guyu_progress_1.json','{broken');f.shared.archives=[];const n=fixture({},f.shared);await n.bridge.initialize(valid);assert.equal(JSON.parse(n.data.get('guyuyizhang_save')).day,12);});
await check('设备写入中断不破坏上一槽，手动保存报告失败',async()=>{const f=fixture(keys());await f.bridge.initialize(valid);f.bridge.schedule();await f.bridge.flush();await wait(10);f.storage.setItem('guyuyizhang_save',JSON.stringify(run(30,20)));f.control.writeFail=true;f.bridge.schedule();assert.equal((await f.bridge.flush()).ok,false);assert.ok(f.bridge.decode(f.shared.files.get('tapfile://usr/guyu_progress_0.json')));assert.equal(JSON.parse(f.data.get('guyuyizhang_save')).day,30);});
await check('校验和拒绝被截断或篡改的持久备份',async()=>{const f=fixture(keys());await f.bridge.initialize(valid);f.bridge.schedule();await f.bridge.flush();const body=f.shared.files.get('tapfile://usr/guyu_progress_0.json');assert.equal(f.bridge.decode(body.slice(0,-3)),null);assert.equal(f.bridge.decode(body.replace('wood\\\":20','wood\\\":99')),null);});
await check('同一局网页记录落后于持久文件，恢复较新修订',async()=>{const f=fixture(keys(run(40,20)));await f.bridge.initialize(valid);f.bridge.schedule();await f.bridge.flush();f.shared.archives=[];const n=fixture(keys(run(10,2)),f.shared);await n.bridge.initialize(valid);assert.equal(JSON.parse(n.data.get('guyuyizhang_save')).day,40);});
await check('新设备从历史字符串云档恢复，保持技能和物品',async()=>{const shared={files:new Map(),archives:[{uuid:'old',fileId:'old-file',name:'legacy',body:JSON.stringify({savedAt:1,save:JSON.stringify({...run(60,33),skills:{gather:4}}),meta:JSON.stringify({soul:150,slots:[null,null,null]})})}]};const f=fixture({},shared);await f.bridge.initialize(valid);assert.equal(JSON.parse(f.data.get('guyuyizhang_save')).skills.gather,4);assert.equal(JSON.parse(f.data.get('guyuyizhang_meta')).soul,150);});
await check('云端存在坏档时不当作新账号，不新增空云档',async()=>{const shared={files:new Map(),archives:[{uuid:'bad',fileId:'f',name:'guyuyizhang_main',body:'[]'}]};const f=fixture({},shared);await assert.rejects(f.bridge.initialize(valid),/完整性/);assert.equal(f.control.uploads,0);assert.equal(shared.archives[0].body,'[]');});
await check('两边不同局必须选择，选择云档保留本机恢复记录',async()=>{const shared={files:new Map(),archives:[{uuid:'other',fileId:'f',name:'guyuyizhang_main',body:JSON.stringify({save:run(35,20,'run-B'),meta:{soul:90}})}]};const f=fixture(keys(run(8,3)),shared);const r=await f.bridge.initialize(valid);assert.equal(r.conflict.localDay,8);assert.equal(f.bridge.ready(),false);assert.equal(JSON.parse(f.data.get('guyuyizhang_save')).day,8);f.bridge.choose('cloud');assert.equal(f.bridge.ready(),true);assert.equal(JSON.parse(f.data.get('guyuyizhang_save')).day,35);assert.equal(JSON.parse(JSON.parse(f.data.get('guyuyizhang_alternate_save')).guyuyizhang_save).day,8);});
await check('同局云修订较旧不会回退本机；云端较新需确认',async()=>{for(const rev of [2,8]){const shared={files:new Map(),archives:[{uuid:'same',fileId:'f',name:'guyuyizhang_main',body:JSON.stringify({save:run(20,rev),meta:{soul:90}})}]};const f=fixture(keys(run(15,5)),shared);const r=await f.bridge.initialize(valid);assert.equal(!!r.conflict,rev===8);assert.equal(JSON.parse(f.data.get('guyuyizhang_save')).day,15);}});
await check('两端从同一局各保存一次，修订号相同也要保留不同进度',async()=>{
  const a={...run(18,12),minute:570},b={...run(18,12),minute:720,inv:{wood:51}};
  const entry=save=>({uuid:'split',fileId:'f',name:'guyuyizhang_main',body:JSON.stringify({save,meta:{soul:75}})});
  const f=fixture(keys(a),{files:new Map(),archives:[entry(b)]});
  const result=await f.bridge.initialize(valid);
  assert.ok(result.conflict,'相同修订号的两份不同进度应先让玩家选择');
  assert.equal(result.conflict.localMinute,570);assert.equal(result.conflict.cloudMinute,720);
  assert.equal(f.bridge.ready(),false);
  assert.equal(f.bridge.schedule(),false);
  assert.deepEqual(JSON.parse(f.data.get('guyuyizhang_save')),a);
  f.bridge.choose('cloud');
  assert.deepEqual(JSON.parse(f.data.get('guyuyizhang_save')),b);
  assert.deepEqual(JSON.parse(JSON.parse(f.data.get('guyuyizhang_alternate_save')).guyuyizhang_save),a);
  const same=fixture(keys(a),{files:new Map(),archives:[entry(Object.fromEntries(Object.entries(a).reverse()))]});
  assert.equal((await same.bridge.initialize(valid)).conflict,undefined,'同一进度只改变字段排列时不应打扰玩家');
  const later=fixture(keys(a));
  await later.bridge.initialize(valid);
  later.shared.archives.push(entry(b));
  later.bridge.schedule();await later.bridge.flush();await wait(20);
  assert.equal(later.control.updates,0,'打开游戏后另一台设备出现分歧也不能自动覆盖');
  assert.deepEqual(later.shared.archives[0],entry(b));
  assert.equal(later.bridge.status().pending,true);
});
await check('同一主档且账号修订次数相同，云端钱包与备份槽仍不能静默丢失',async()=>{
  const local={soul:1,slots:[null],_accountRev:12},remote={soul:200,slots:[{day:8,data:run(8)}],_accountRev:12};
  const original=JSON.stringify({save:run(),meta:remote});
  const f=fixture(keys(run(),local),{files:new Map(),archives:[{uuid:'split',fileId:'f',name:'guyuyizhang_main',body:original}]});
  const result=await f.bridge.initialize(valid);
  assert.equal(result.conflict?.cloudSoul,200);
  assert.equal(result.conflict.cloudSlots,1);
  assert.equal(f.bridge.ready(),false);
  assert.equal(f.bridge.schedule(),false);await f.bridge.flush();await wait(10);
  assert.equal(f.control.updates,0);assert.equal(f.shared.archives[0].body,original);
  f.bridge.choose('cloud');
  assert.deepEqual(JSON.parse(f.data.get('guyuyizhang_meta')),remote);
  assert.deepEqual(JSON.parse(JSON.parse(f.data.get('guyuyizhang_alternate_save')).guyuyizhang_meta),local);
});
await check('事务未完成时不镜像半份账号',async()=>{const f=fixture(keys());await f.bridge.initialize(valid);f.storage.setItem('guyuyizhang_write_journal','{}');assert.equal(f.bridge.schedule(),false);await f.bridge.flush();assert.equal(f.shared.files.size,0);});
await check('连续保存合并最新值，云上传遵守一分钟节流',async()=>{const f=fixture(keys());await f.bridge.initialize(valid);for(let day=12;day<=18;day++){f.storage.setItem('guyuyizhang_save',JSON.stringify(run(day,day)));f.bridge.schedule();}await f.bridge.flush();await wait(10);assert.equal(f.control.uploads,1);assert.equal(f.bridge.decode(f.control.cloudBodies[0]).keys.guyuyizhang_save,JSON.stringify(run(18,18)));f.storage.setItem('guyuyizhang_save',JSON.stringify(run(19,19)));f.bridge.schedule();await f.bridge.flush();await wait(10);assert.equal(f.control.updates,0);});
await check('缺失账号的半份进度不覆盖持久双槽，重启找回魂点和备份槽',async()=>{const f=fixture(keys());await f.bridge.initialize(valid);f.bridge.schedule();await f.bridge.flush();await wait(10);f.shared.archives=[];const original=f.shared.files.get('tapfile://usr/guyu_progress_0.json');f.storage.removeItem('guyuyizhang_meta');assert.equal(f.bridge.schedule(),false);await f.bridge.flush();assert.equal(f.shared.files.get('tapfile://usr/guyu_progress_0.json'),original);const n=fixture({guyuyizhang_save:JSON.stringify(run(16,7))},f.shared);await n.bridge.initialize(valid);assert.equal(JSON.parse(n.data.get('guyuyizhang_meta')).soul,75);assert.equal(JSON.parse(n.data.get('guyuyizhang_save')).day,16);assert.equal(JSON.parse(n.data.get('guyuyizhang_meta')).slots[0].day,8);});
await check('只缺主档时找回设备当前局并保留网页较新的魂点',async()=>{const f=fixture(keys());await f.bridge.initialize(valid);f.bridge.schedule();await f.bridge.flush();await wait(10);f.shared.archives=[];const n=fixture({guyuyizhang_meta:JSON.stringify({soul:200,slots:[null,null,null]})},f.shared);await n.bridge.initialize(valid);assert.equal(JSON.parse(n.data.get('guyuyizhang_save')).day,12);assert.equal(JSON.parse(n.data.get('guyuyizhang_meta')).soul,200);});
await check('恢复到网页过程中配额失败不抹掉持久文件',async()=>{const f=fixture(keys());await f.bridge.initialize(valid);f.bridge.schedule();await f.bridge.flush();await wait(10);f.shared.archives=[];const before=[...f.shared.files];const n=fixture({},f.shared);n.control.localFail=true;await assert.rejects(n.bridge.initialize(valid),/存储空间不足/);assert.equal(n.bridge.ready(),false);assert.deepEqual([...f.shared.files],before);});
await check('云列表缺标识的记录不能被忽略并覆盖',async()=>{const f=fixture({}, {files:new Map(),archives:[{uuid:'known-but-not-readable',body:'{}'}]});await assert.rejects(f.bridge.initialize(valid),/无法读取/);assert.equal(f.control.uploads,0);});
await check('设备只更新账号也能找回魂点；网页更新账号不被旧设备记录倒退',async()=>{for(const localRev of [2,8]){const f=fixture(keys(run(30,10),{soul:80,_accountRev:5}));await f.bridge.initialize(valid);f.bridge.schedule();await f.bridge.flush();await wait(10);f.shared.archives=[];const n=fixture(keys(run(25,5),{soul:localRev===8?200:20,_accountRev:localRev}),f.shared);await n.bridge.initialize(valid);assert.equal(JSON.parse(n.data.get('guyuyizhang_meta')).soul,localRev===8?200:80);assert.equal(JSON.parse(n.data.get('guyuyizhang_save')).day,30);}});
await check('同局天数未变但云账号较新时也要求确认，不覆盖魂点',async()=>{const r=run(),shared={files:new Map(),archives:[{uuid:'same',fileId:'f',name:'guyuyizhang_main',body:JSON.stringify({save:r,meta:{soul:150,_accountRev:8}})}]};const f=fixture(keys(r,{soul:50,_accountRev:3}),shared);const result=await f.bridge.initialize(valid);assert.ok(result.conflict);assert.equal(JSON.parse(f.data.get('guyuyizhang_meta')).soul,50);f.bridge.choose('cloud');assert.equal(JSON.parse(f.data.get('guyuyizhang_meta')).soul,150);});
await check('上传前发现另一设备新进度时不覆盖；明确新开局可替换已核对的旧云档',async()=>{const f=fixture(keys());await f.bridge.initialize(valid);f.shared.archives.push({uuid:'new-phone',fileId:'f',name:'guyuyizhang_main',body:JSON.stringify({save:run(80,60,'other-device'),meta:{soul:300}})});f.bridge.schedule();await f.bridge.flush();await wait(10);assert.equal(f.control.uploads+f.control.updates,0);assert.match(f.bridge.status().msg,/另一份/);const shared={files:new Map(),archives:[{uuid:'known',fileId:'f',name:'guyuyizhang_main',body:JSON.stringify({save:run(),meta:{soul:75}})}]};const n=fixture(keys(),shared);await n.bridge.initialize(valid);n.storage.setItem('guyuyizhang_save',JSON.stringify(run(1,5,'explicit-new-game')));n.bridge.schedule();await n.bridge.flush();await wait(10);assert.equal(n.control.updates,1);assert.equal(JSON.parse(n.bridge.decode(shared.archives[0].body).keys.guyuyizhang_save).day,1);});
await check('Tap云故障时从自有服务器恢复，后续快照仅走备用',async()=>{const f=fixture();f.control.listFail=true;let savedBody=JSON.stringify({save:run(42,12),meta:{soul:88}}),saves=0;const b=Platform.create({...f.opts,fallback:{load:async()=>({found:true,body:savedBody,version:1}),save:async body=>{savedBody=body;saves++;}}});await b.initialize(valid);assert.equal(JSON.parse(f.data.get('guyuyizhang_save')).day,42);f.storage.setItem('guyuyizhang_save',JSON.stringify(run(43,13)));b.schedule();await b.flush();await wait(10);assert.equal(saves,1);assert.equal(b.decode(savedBody).keys.guyuyizhang_save,JSON.stringify(run(43,13)));assert.match(b.status().msg,/服务器备用/);assert.equal(f.control.uploads,0);});
await check('Tap正常时不调用备用服务器，Tap和备用均失败不创建空档',async()=>{const f=fixture(keys());let calls=0;const b=Platform.create({...f.opts,fallback:{load:async()=>{calls++;throw Error('offline');},save:async()=>{calls++;}}});await b.initialize(valid);b.schedule();await b.flush();await wait(10);assert.equal(calls,0);const n=fixture();n.control.listFail=true;const fail=Platform.create({...n.opts,fallback:{load:async()=>{throw Error('server down');}}});await assert.rejects(fail.initialize(valid),/没有创建或覆盖/);assert.equal(n.data.size,0);});
await check('备用服务器与本机不同局也必须明确选择',async()=>{const f=fixture(keys(run(15,10)));f.control.listFail=true;const b=Platform.create({...f.opts,fallback:{load:async()=>({found:true,body:JSON.stringify({save:run(80,60,'server-run'),meta:{soul:200}})})}});const r=await b.initialize(valid);assert.equal(r.conflict.cloudDay,80);assert.equal(b.ready(),false);assert.equal(JSON.parse(f.data.get('guyuyizhang_save')).day,15);b.choose('cloud');assert.equal(JSON.parse(f.data.get('guyuyizhang_save')).day,80);assert.ok(f.data.get('guyuyizhang_alternate_save'));});
await check('Tap成功返回空列表的新设备仍核对并恢复已有服务器备用',async()=>{const f=fixture();let reads=0;const b=Platform.create({...f.opts,fallback:{supported:()=>true,load:async()=>{reads++;return{found:true,body:JSON.stringify({save:run(99,30),meta:{soul:111}})};}}});await b.initialize(valid);assert.equal(reads,1);assert.equal(JSON.parse(f.data.get('guyuyizhang_save')).day,99);assert.equal(JSON.parse(f.data.get('guyuyizhang_meta')).soul,111);});
await check('空对象账号不能进入持久快照，损坏网页账号可从设备找回完整记录',async()=>{const profile={soul:321,nodes:{hp:2},runs:4,totalSoul:700,slots:[null,null,null],_accountRev:5},f=fixture(keys(run(),profile));await f.bridge.initialize(valid);f.bridge.schedule();await f.bridge.flush();await wait(10);f.shared.archives=[];const before=[...f.shared.files];f.storage.setItem('guyuyizhang_meta','{}');assert.equal(f.bridge.schedule(),false);assert.deepEqual([...f.shared.files],before);const n=fixture(keys(run(18,8),{}),f.shared);await n.bridge.initialize(valid);assert.deepEqual(JSON.parse(n.data.get('guyuyizhang_meta')),profile);assert.equal(JSON.parse(n.data.get('guyuyizhang_save')).day,18);});
await check('空对象云账号即便修订较高也不覆盖本机天赋和魂点',async()=>{const shared={files:new Map(),archives:[{uuid:'empty',fileId:'f',name:'guyuyizhang_main',body:JSON.stringify({save:run(80,999),meta:{_accountRev:999}})}]},f=fixture(keys(run(),{soul:200,nodes:{hp:3}}),shared);await f.bridge.initialize(valid);assert.equal(JSON.parse(f.data.get('guyuyizhang_meta')).soul,200);assert.deepEqual(JSON.parse(f.data.get('guyuyizhang_meta')).nodes,{hp:3});assert.equal(f.control.uploads,0);const n=fixture({},shared);await assert.rejects(n.bridge.initialize(valid),/完整性/);assert.equal(n.bridge.ready(),false);assert.equal(n.data.size,0);});
await check('有效零魂点、旧部分字段与修订较新账号可正常恢复',async()=>{for(const meta of [{soul:0,nodes:{hp:3},_accountRev:8},{nodes:{hp:1}},{soul:5,slots:[null]}]){const shared={files:new Map(),archives:[{uuid:'valid',fileId:'f',name:'guyuyizhang_main',body:JSON.stringify({save:run(),meta})}]},f=fixture({},shared);await f.bridge.initialize(valid);assert.deepEqual(JSON.parse(f.data.get('guyuyizhang_meta')),meta);}});
await check('接近配额时选择本机或云端不复制未改变的大账号和恢复记录',async()=>{
 for(const which of ['local','cloud']){
  const meta={soul:200,slots:[{data:{...run(3),diary:['旧记录'.repeat(30000)]}},null,null]},local=keys(run(8,3),meta),distant=keys(run(35,20,'run-B'),meta);
  local.guyuyizhang_rescue=JSON.stringify({save:JSON.stringify({...run(5),diary:['恢复'.repeat(30000)]})});
  distant.guyuyizhang_rescue=local.guyuyizhang_rescue;
  const shared={files:new Map(),archives:[{uuid:'other',fileId:'f',name:'guyuyizhang_main',body:JSON.stringify({save:JSON.parse(distant.guyuyizhang_save),meta})}]},f=fixture(local,shared);
  await f.bridge.initialize(valid);
  const other=which==='local'?f.bridge.decode(shared.archives[0].body).keys:Object.fromEntries(Platform.keys.map(k=>[k,f.data.get(k)??null]));delete other.guyuyizhang_alternate_save;
  f.control.limit=f.size()+JSON.stringify(other).length*2+4096;
  // 用同样配额重演老实现：全量回滚日志与备用进度一起存在时超限。
  const legacy=fixture(Object.fromEntries(f.data)),selected={...(which==='local'?Object.fromEntries(f.data):f.bridge.decode(shared.archives[0].body).keys),guyuyizhang_alternate_save:JSON.stringify(other)};legacy.control.limit=f.control.limit;
  assert.throws(()=>{legacy.storage.setItem('guyuyizhang_platform_import',JSON.stringify({before:Object.fromEntries(Platform.keys.map(k=>[k,legacy.data.get(k)??null]))}));for(const k of Platform.keys){if(selected[k]==null)legacy.storage.removeItem(k);else legacy.storage.setItem(k,selected[k]);}},/quota/);
  f.bridge.choose(which);assert.equal(f.bridge.ready(),true);
  assert.equal(JSON.parse(f.data.get('guyuyizhang_save')).day,which==='local'?8:35);
  assert.equal(JSON.parse(JSON.parse(f.data.get('guyuyizhang_alternate_save')).guyuyizhang_save).day,which==='local'?35:8);
  assert.deepEqual(JSON.parse(f.data.get('guyuyizhang_meta')).slots,meta.slots);
  assert.equal(f.data.has('guyuyizhang_platform_import'),false);
 }
});
await check('真实空间不足或逐键写失败时保留两端原文，解除限制后可重选',async()=>{
 for(const failure of ['full','guyuyizhang_save','guyuyizhang_meta','guyuyizhang_alternate_save','guyuyizhang_platform_import']){
  const body=JSON.stringify({save:run(35,20,'run-B'),meta:{soul:500}}),shared={files:new Map(),archives:[{uuid:'other',fileId:'f',name:'guyuyizhang_main',body}]},f=fixture(keys(run(8,3)),shared);
  await f.bridge.initialize(valid);const before=[...f.data].sort();if(failure==='full')f.control.limit=f.size()+150;else f.control.failKey=failure;
  assert.throws(()=>f.bridge.choose('cloud'),/存储空间不足/);assert.equal(f.bridge.ready(),false);assert.deepEqual([...f.data].sort(),before);assert.equal(shared.archives[0].body,body);assert.equal(f.control.uploads+f.control.updates,0);
  f.control.limit=Infinity;f.bridge.choose('local');assert.equal(f.bridge.ready(),true);assert.equal(JSON.parse(f.data.get('guyuyizhang_save')).day,8);
 }
});
await check('旧全量与新差量的中断恢复均支持，差量不删除无关存档',async()=>{
 for(const full of [false,true]){
  const seed=keys(),f=fixture(seed),before=full?Object.fromEntries(Platform.keys.map(k=>[k,seed[k]??null])):{guyuyizhang_save:seed.guyuyizhang_save,guyuyizhang_alternate_save:null};
  f.data.set('guyuyizhang_platform_import',JSON.stringify(full?{before}:{version:2,before:{guyuyizhang_save:false},changes:before}));f.data.set('guyuyizhang_save',JSON.stringify(run(99)));f.data.set('guyuyizhang_alternate_save','partial');
  const b=Platform.create({...f.opts,getHost:()=>null});await b.initialize(valid);assert.deepEqual([...f.data].sort(),Object.entries(seed).sort());assert.equal(b.ready(),true);
 }
});
await check('回滚也暂不可写时保留日志，重试先恢复原记录再切换',async()=>{
 const shared={files:new Map(),archives:[{uuid:'other',fileId:'f',name:'guyuyizhang_main',body:JSON.stringify({save:run(35,20,'run-B'),meta:{soul:500}})}]},f=fixture(keys(run(8,3)),shared),before=[...f.data].sort();await f.bridge.initialize(valid);
 const set=f.storage.setItem;let block=true;f.storage.setItem=(k,v)=>{if(block&&k==='guyuyizhang_alternate_save'){f.control.localFail=true;throw new DOMException('quota','QuotaExceededError');}return set(k,v);};
 assert.throws(()=>f.bridge.choose('cloud'),/存储空间不足/);assert.ok(f.data.has('guyuyizhang_platform_import'));assert.equal(f.bridge.ready(),false);
 const pending=f.data.get('guyuyizhang_platform_import');assert.throws(()=>f.bridge.choose('local'));assert.equal(f.data.get('guyuyizhang_platform_import'),pending);
 // 缓存中的旧读取器必须在第一键停下，不能将差量里未列出的账号/备份删除。
 const interrupted=[...f.data].sort();assert.throws(()=>{const j=JSON.parse(pending);for(const key of Platform.keys){const v=j.before[key];if(v==null)f.storage.removeItem(key);else if(typeof v==='string')f.storage.setItem(key,v);else throw Error('存档恢复记录不完整。');}},/不完整/);assert.deepEqual([...f.data].sort(),interrupted);
 block=false;f.control.localFail=false;const b=Platform.create({...f.opts,getHost:()=>null});await b.initialize(valid);assert.deepEqual([...f.data].sort(),before);
});
console.log('通过 '+pass+' 项，失败 0 项\nRESULT:PASS');
})().catch(e=>{console.error(e.stack);console.log('RESULT:FAIL');process.exitCode=1;});
