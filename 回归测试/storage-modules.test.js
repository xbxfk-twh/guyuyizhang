const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../孤屿遗章-游戏 - 发布');
const Transactions=new Function(fs.readFileSync(path.join(root,'js/storage/transactions.js'),'utf8')+';return SaveTransactions;')();
const Codec=new Function(fs.readFileSync(path.join(root,'js/storage/codec.js'),'utf8')+';return SaveCodec;')();
const Repository=new Function('SaveCodec',fs.readFileSync(path.join(root,'js/storage/repository.js'),'utf8')+';return SaveRepository;')(Codec);
const journal='guyuyizhang_write_journal',keys=['save','save_bak','savedAt','rev','meta','meta_bak'].map(k=>'guyuyizhang_'+k);
let passed=0;const check=(name,fn)=>{fn();passed++;console.log('OK '+name);};
function fixture(){
 const data=new Map(keys.map((key,i)=>[key,String(i)])),events=[];let writes=0,failAt=0,restoreFail=false,pair={save:{old:'save'},meta:{old:'meta'}};
 const storage={getItem:key=>data.get(key)??null,setItem(key,value){writes++;if(writes===failAt||restoreFail)throw Error('quota');data.set(key,value);},removeItem(key){writes++;if(writes===failAt||restoreFail)throw Error('quota');data.delete(key);}};
 const tx=Transactions.create({storage,getPair:()=>pair,setPair:(save,meta)=>{pair={save,meta};},migrateMeta:()=>events.push('migrate'),normalize:rev=>events.push('normalize:'+rev),reconcile:()=>events.push('reconcile'),saveRun:()=>{assert.ok(tx.active());for(const key of keys.slice(0,4))storage.setItem(key,'new');events.push('run');return {ok:true};},saveMeta:()=>{assert.ok(tx.active());for(const key of keys.slice(4))storage.setItem(key,'new');events.push('meta');return {ok:true};},mirror:()=>{assert.ok(!tx.active());events.push('mirror');},push:()=>events.push('push'),onFailure:()=>events.push('failure'),warn:()=>{}});
 return {data,storage,tx,events,pair:()=>pair,failAt:n=>failAt=n,restoreFail:on=>restoreFail=on};
}
check('主档和账号同一事务提交，顺序与既有流程一致',()=>{const f=fixture(),s={},m={};assert.ok(f.tx.commit(s,m,false).ok);assert.equal(f.pair().save,s);assert.equal(f.pair().meta,m);assert.deepEqual(f.events,['migrate','reconcile','run','meta','mirror','push']);assert.ok(!f.tx.pending());});
check('导入走归一化并恢复原版本计数，账号单独更新不写主档',()=>{const f=fixture();assert.ok(f.tx.commit({}, {},true).ok);assert.equal(f.events[1],'normalize:3');const g=fixture();assert.ok(g.tx.commit(null,{},false).ok);assert.deepEqual(g.events,['migrate','meta','mirror','push']);assert.equal(g.data.get(keys[0]),'0');});
check('账号事务在有限空间下只暂存账号，主档和滚动备份保持原样',()=>{
 const f=fixture(),write=f.storage.setItem,large='存'.repeat(9000);
 f.data.set(keys[0],large);f.data.set(keys[1],large);
 let undo;
 f.storage.setItem=(k,v)=>{if(k===journal){if(v.length>1000)throw Error('quota');undo=JSON.parse(v).before;}write(k,v);};
 assert.ok(f.tx.commit(null,{},false).ok);assert.deepEqual(Object.keys(undo),keys.slice(4));assert.equal(f.data.get(keys[0]),large);assert.equal(f.data.get(keys[1]),large);
});
check('事务日志静默丢写时不动主档和账号，撤销失败时保留恢复记录',()=>{
 const f=fixture(),write=f.storage.setItem,before=[...f.data];
 f.storage.setItem=(k,v)=>{if(k!==journal)write(k,v);};
 assert.equal(f.tx.commit({}, {},false).ok,false);assert.deepEqual([...f.data],before);assert.ok(!f.events.includes('run'));
 f.data.set(journal,JSON.stringify({version:1,before:Object.fromEntries(f.data)}));f.data.set(keys[0],'partial');
 f.storage.setItem=()=>{};f.tx.recover();assert.ok(f.tx.pending());f.storage.setItem=write;f.tx.recover();assert.ok(!f.tx.pending());assert.deepEqual([...f.data],before);
});
check('空间紧张恢复先释放变大的键，再还原原来的主档',()=>{
 const f=fixture(),write=f.storage.setItem,old='旧'.repeat(80);
 f.data.set(journal,JSON.stringify({version:1,before:{[keys[0]]:old,[keys[1]]:null}}));
 f.data.set(keys[0],'tiny');f.data.set(keys[1],'大'.repeat(100));
 f.storage.setItem=(k,v)=>{if(k===keys[0]&&f.data.has(keys[1]))throw Error('quota');write(k,v);};
 f.tx.recover();assert.equal(f.data.get(keys[0]),old);assert.ok(!f.data.has(keys[1])&&!f.tx.pending());
});
check('逐一注入八个写入阶段失败，磁盘和内存均回滚，不发送成功通知',()=>{
 for(let step=1;step<=8;step++){const f=fixture(),before=[...f.data],old=f.pair();f.failAt(step);assert.equal(f.tx.commit({}, {},false).ok,false,'stage '+step);assert.deepEqual([...f.data].sort(),before.sort());assert.equal(f.pair().save,old.save);assert.equal(f.pair().meta,old.meta);assert.ok(!f.tx.active());assert.ok(!f.events.includes('mirror')&&!f.events.includes('push'));assert.equal(f.events.filter(e=>e==='failure').length,1);}
});
check('已有恢复日志时拒绝新事务，恢复完整旧值后才允许写入',()=>{const f=fixture(),before=Object.fromEntries(f.data);before[keys[1]]=null;f.data.set(journal,JSON.stringify({version:1,before}));f.data.set(keys[0],'partial');assert.equal(f.tx.commit({}, {},false).ok,false);assert.equal(f.data.get(keys[0]),'partial');f.tx.recover();assert.ok(!f.tx.pending());assert.equal(f.data.get(keys[0]),'0');assert.equal(f.data.has(keys[1]),false);assert.ok(f.tx.commit({}, {},false).ok);});
check('恢复途中仍不可写时保留日志，下次恢复可重试',()=>{const f=fixture(),before=Object.fromEntries(f.data);f.data.set(journal,JSON.stringify({version:1,before}));f.data.set(keys[0],'partial');f.restoreFail(true);f.tx.recover();assert.ok(f.tx.pending());assert.equal(f.data.get(keys[0]),'partial');f.restoreFail(false);f.tx.recover();assert.ok(!f.tx.pending());assert.equal(f.data.get(keys[0]),'0');});
check('存档码中文往返与校验，解析不改变原载荷或写存储',()=>{const payload={v:1,t:'构建甲',meta:{soul:3,slots:[null,null,null]},save:{day:8,name:'灵灰'}};const code=Codec.encode(payload),snapshot=JSON.stringify(payload);let called=0;const parsed=Codec.read(code,s=>{called++;return s.day===8;});assert.ok(parsed.ok);assert.deepEqual(parsed.data,payload);assert.equal(called,1);assert.equal(JSON.stringify(payload),snapshot);assert.ok(Codec.read(code.replace(/(.{30})/g,'$1\n'),()=>true).ok);});
check('截断、网址、异版、校验错误及非法结构拒绝，旧码可只读预览',()=>{
 const pack=d=>btoa(unescape(encodeURIComponent(JSON.stringify(d))));
 for(const code of ['', 'https://example.com','GY-EXAMPLE','<html>', 'broken',pack({v:2,meta:{}}),pack({v:1,meta:[],checksum:'bad'}),pack({meta:{slots:[null]}}),Codec.encode({v:1,meta:{},save:{bad:true}})])assert.equal(Codec.read(code,()=>false).ok,false,code);
 const d={v:1,meta:{soul:0},save:null};const code=Codec.encode(d);d.meta.soul=999;assert.equal(Codec.read(pack(d),()=>true).ok,false);assert.ok(Codec.read(pack({meta:{slots:[null,null,null]}}),()=>false).ok);assert.ok(Codec.read(code,()=>true).ok);
});
function profileFixture(primary,backup,cookie=''){
 let meta=null,failWrite=false;const data=new Map();if(primary!==null)data.set('guyuyizhang_meta',primary);if(backup!==null)data.set('guyuyizhang_meta_bak',backup);
 const storage={getItem:key=>data.get(key)??null,setItem(key,value){if(failWrite&&key==='guyuyizhang_meta')throw Error('quota');data.set(key,value);}};
 const repo=Repository.create({storage,cookies:{text:cookie},getMeta:()=>meta,setMeta:value=>{meta=value;},isStaging:()=>false,transactions:{active:()=>false,pending:()=>false},migrateSaltMeta(){},migrateRedeemReceipts(){},onFailure(){},push(){}});
 return {repo,data,fail:()=>failWrite=true};
}
check('合法JSON但错误类型的账号主档使用本地备份，不清空账号或崩溃',()=>{
 for(const invalid of ['{}','{"_accountRev":999}','{"soul":"0"}','{"soul":5,"nodes":[]}','[]','"bad"','42','true','null']){const backup=JSON.stringify({soul:77,slots:[null,null,null],identityUnlocks:{beekeeper:1}}),f=profileFixture(invalid,backup);const profile=f.repo.metaLoad();assert.equal(profile.soul,77,invalid);assert.equal(profile.identityUnlocks.beekeeper,1);assert.equal(f.data.get('guyuyizhang_meta_corrupt'),invalid);}
});
check('账号从备份恢复后保存失败，坏主档不能覆盖最后一份有效备份',()=>{
 const backup=JSON.stringify({soul:77,slots:[null,null,null]}),f=profileFixture('[]',backup);assert.equal(f.repo.metaLoad().soul,77);f.fail();assert.equal(f.repo.metaSave().ok,false);assert.equal(f.data.get('guyuyizhang_meta_bak'),backup);assert.equal(f.data.get('guyuyizhang_meta'),'[]');
});
check('账号cookie损坏时阻止清空记录，合法旧镜像可恢复',()=>{
 for(const invalid of ['{}','[]','"bad"','42']){const f=profileFixture(null,null,'guyu_meta='+encodeURIComponent(invalid));assert.throws(()=>f.repo.metaLoad(),/账号记录损坏/);assert.equal(f.data.has('guyuyizhang_meta'),false);}
 assert.equal(profileFixture(null,null,'guyu_meta='+encodeURIComponent('{"soul":88}')).repo.metaLoad().soul,88);
});
console.log(`通过 ${passed} 项，失败 0 项\nRESULT:PASS`);
