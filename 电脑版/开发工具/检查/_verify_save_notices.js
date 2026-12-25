/* 手机实际输入：健康存档安静进入，失败不抢弹窗，手动备份按需编码。 */
const assert=require('node:assert/strict'),{openBrowser,pressElement}=require('../../回归测试/helpers/browser');
let b,passed=0;async function check(name,expression){assert.ok(await b.ev(expression),name);passed++;console.log('OK '+name);}
(async()=>{try{
 b=await openBrowser({width:844,height:390,init:`
    window.GUYU_PUBLIC_ENTRY_POINTS=false;
    window.__set=Storage.prototype.setItem;
    window.__blocked=true;
    Storage.prototype.setItem=function(k,v){if(window.__blocked)throw new DOMException('full','QuotaExceededError');return window.__set.call(this,k,v);};
 `});
 await check('首屏没有写权限仍可进入标题，未误报进度丢失',`!!document.querySelector('#btn-new')&&!document.querySelector('#modal.open')&&!document.querySelector('#floating-notice.show')`);
 await check('单机攻略显示备份导入步骤，不指向取件码',`!JSON.stringify(GUIDE).includes('取件码')&&JSON.stringify(GUIDE).includes('导出备份')`);
 await b.ev(`document.querySelector('#btn-new').click();`);
 await check('确认没有旧进度时直接选身份，不先创建旅程',`!!document.querySelector('.profile-select [data-id="fisher"]')&&!document.querySelector('[data-slot]')&&!Game.S()&&!Game.hasSave()`);
 await b.ev(`document.querySelector('[data-id="fisher"]').click();document.querySelector('[data-id="normal"]').click();`);
 await check('第一局写入失败停在选难度，给出腾空间指引且不要求备份空局',`!Game.S()&&!Game.hasSave()&&document.querySelector('#modal').textContent.includes('存储空间不足')&&!/备份|取件码/.test(document.querySelector('#modal').textContent)&&!document.querySelector('#floating-notice.show')`);
 await b.shot('storage-first-run-quota.png');
 await b.ev(`window.__blocked=false;document.querySelector('[data-choice="0"]').click();document.querySelector('[data-id="normal"]').click();`);
 await check('恢复空间后原地重试，主档和账号落盘',`Game.S()?.day===1&&Game.hasSave()&&!!localStorage.getItem('guyuyizhang_meta')`);
 await b.ev(`Game.S().ending='D';Game.S().death='受伤';Game.S().stats.hp=0;UI.begin();window.__blocked=true;document.querySelector('#end-title').click();`);
 await b.sleep(150);
 await check('结局写入失败不会刷新或清除死亡状态',`!!document.querySelector('#end-title')&&Game.S().ending==='D'&&Game.S().death==='受伤'&&!document.querySelector('#ending-screen').inert`);
 await b.ev(`window.__blocked=false;document.querySelector('#end-title').click();`);
 for(let i=0;i<100;i++){
  await b.sleep(100);
  try{if(await b.ev("!!document.querySelector('#btn-load')")) break;}catch{}
 }
 await check('结局保存重试成功回到标题，死亡标记保留',`!!document.querySelector('#btn-load')&&JSON.parse(localStorage.getItem('guyuyizhang_save')).ending==='D'`);
 assert.deepEqual(b.errors,[]);await b.close();b=null;
 b=await openBrowser({width:844,height:390});
 const fixture=await b.ev(`(()=>{Game.newGame('fisher','normal');Game.S().day=31;Game.S().tut=null;Game.metaState().soul=321;Game.save();return {save:localStorage.getItem('guyuyizhang_save'),meta:JSON.stringify(Game.metaState())}})()`);
 await b.close();b=null;
 b=await openBrowser({width:844,height:390,init:`if(!sessionStorage.seeded){localStorage.setItem('guyuyizhang_save',${JSON.stringify(fixture.save)});localStorage.setItem('guyuyizhang_meta',${JSON.stringify(fixture.meta)});for(const k of ['guyuyizhang_savecrash','guyuyizhang_crashes'])localStorage.setItem(k,'99');localStorage.setItem('guyuyizhang_boot',JSON.stringify({at:Date.now()-5000,ok:false}));sessionStorage.seeded='1';}`});await b.send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:1});await b.sleep(250);
 await check('历史崩溃标记存在时正常显示继续，无安全模式或回档弹窗',`!!document.querySelector('#btn-load')&&!document.querySelector('#modal')?.textContent.trim()&&Game.metaState().soul===321`);
 await b.shot('nov15-save-title-mobile.png');await pressElement(b.send,b.ev,'#btn-load');
 await check('继续原本的31天进度和321魂点',`Game.S().day===31&&Game.metaState().soul===321`);
 await pressElement(b.send,b.ev,'[data-nav="save"]');await pressElement(b.send,b.ev,'[data-savemenu="backup"]');
 await check('备份页保留手动本机恢复入口',`document.querySelector('#modal').textContent.includes('恢复本机备份')`);
 await b.shot('nov15-save-backup-mobile.png');
 await b.ev(`window.GUYU_PUBLIC_ENTRY_POINTS=true;window.__exports=0;window.__realExport=Game.exportCode;Game.exportCode=(...args)=>{window.__exports++;return window.__realExport(...args);}`);
 await pressElement(b.send,b.ev,'[data-codex="export"]');
 await check('打开取件码页面不编码大存档，手机控件可用',`window.__exports===0&&!!document.querySelector('#codex-generate')&&document.querySelector('#codex-text').value===''&&!document.querySelector('#codex-download')`);
 await b.shot('nov15-save-export-mobile.png');
 await b.ev(`window.__fetch=window.fetch;window.fetch=async(url,options)=>{if(!String(url).endsWith('/transfer/create'))throw Error('Unexpected network call');const p=JSON.parse(options.body);window.__uploaded=Game.inspectCode(p.body);return {status:200,json:async()=>({ok:true,code:'ABCD1234',expiresAt:Date.now()/1000+600})};};Game.S().day=32;`);
 await pressElement(b.send,b.ev,'#codex-generate');
 await check('点击生成才编码，并包含点击时的新进度',`window.__exports===1&&window.__uploaded.ok&&window.__uploaded.day===32&&document.querySelector('#codex-text').value==='ABCD1234'&&!document.querySelector('#codex-copy').disabled`);
 await b.ev(`window.fetch=window.__fetch;Game.S().day=31;`);
 await pressElement(b.send,b.ev,'#modal-close');
 await b.ev(`window.__before=localStorage.getItem('guyuyizhang_save');window.__set=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(k==='guyuyizhang_save')throw new DOMException('quota test','QuotaExceededError');return window.__set.call(this,k,v);};window.__modalBefore=document.querySelector('#modal').innerHTML;window.__failResults=[Game.save(),Game.save(),Game.save()];`);
 await check('连续真实写入失败明确返回失败，原存档保留，当前面板不被覆盖',`window.__failResults.every(r=>r.ok===false)&&localStorage.getItem('guyuyizhang_save')===window.__before&&document.querySelector('#modal').innerHTML===window.__modalBefore`);
 await check('保存失败只留一次非阻塞提示，不刷屏',`[...document.querySelectorAll('#logbody .logline')].filter(x=>x.textContent.includes('本次存档未能保存')).length===1&&document.querySelector('#floating-notice').textContent.includes('本次未能保存')`);
 await b.shot('nov15-save-failure-mobile.png');
 await b.ev(`window.__clock=Date.now;Date.now=()=>__clock()+600000;document.querySelector('#floating-notice').textContent='';Game.save();Date.now=__clock;`);
 await check('同一故障十分钟后自动保存重试不再冒通知',`Game.hasSaveFailure()&&!document.querySelector('#floating-notice').textContent&&[...document.querySelectorAll('#logbody .logline')].filter(x=>x.textContent.includes('本次存档未能保存')).length===1`);
 await b.ev(`Storage.prototype.setItem=window.__set;Game.exportCode=window.__realExport;`);
 await check('解除模拟配额故障后仍能正常保存',`Game.save().ok===true&&Game.S().day===31`);
 await b.ev(`Storage.prototype.setItem=function(k,v){if(k==='guyuyizhang_meta')throw new DOMException('quota test','QuotaExceededError');return window.__set.call(this,k,v);};Game.markBatchTipSeen();`);
 await check('恢复后新故障重新提醒，主档成功不掩盖账号故障',`(async()=>{const r=await Game.saveAndFlush();return !r.ok&&Game.hasSaveFailure()&&document.querySelector('#floating-notice').textContent.includes('本次未能保存');})()`);
 await b.ev(`Storage.prototype.setItem=window.__set;`);
 await check('再次保存时未落盘的账号一起重试',`(async()=>{const r=await Game.saveAndFlush();return r.ok&&!Game.hasSaveFailure()&&JSON.parse(localStorage.getItem('guyuyizhang_meta')).batchTipSeen===1;})()`);
 await b.ev(`window.GuyuFileBackup={save:code=>{window.__nativeSaved=Game.inspectCode(code);},open:()=>{window.__nativePicked=true;}};`);
 await pressElement(b.send,b.ev,'[data-codex="export"]');
 await pressElement(b.send,b.ev,'#codex-download');
 await check('APK原生文件桥存在时手机可保存完整备份',`window.__nativeSaved?.ok&&window.__nativeSaved.day===31`);
 await b.shot('nov15-save-native-file-mobile.png');
 await pressElement(b.send,b.ev,'#modal-close');await pressElement(b.send,b.ev,'[data-codex="import"]');await pressElement(b.send,b.ev,'#codex-file-pick');
 await check('APK手机可打开原生文件导入，覆盖前仍有预览步骤',`window.__nativePicked&&!!document.querySelector('#codex-preview')&&document.querySelector('#codex-text').value===''&&Game.S().day===31`);
 await pressElement(b.send,b.ev,'#modal-close');
 await b.ev(`localStorage.setItem('guyuyizhang_rev',String(Game.S()._rev+1));window.__beforeForced=localStorage.getItem('guyuyizhang_save');window.__forcedSuccess=[...document.querySelectorAll('#logbody .logline')].filter(x=>x.textContent.includes('已用本页进度覆盖存档')).length;Game.save();Storage.prototype.setItem=function(k,v){if(k==='guyuyizhang_save')throw new DOMException('quota test','QuotaExceededError');return window.__set.call(this,k,v);};`);
 await check('真实标签页修订冲突仍要求选择',`document.querySelector('.modal-title').textContent==='检测到另一个标签页'`);
 await pressElement(b.send,b.ev,'[data-choice="0"]');
 await check('强制覆盖失败不报成功，原档保留并允许再尝试',`localStorage.getItem('guyuyizhang_save')===window.__beforeForced&&!window.__guyuSaveConflictShown&&[...document.querySelectorAll('#logbody .logline')].filter(x=>x.textContent.includes('已用本页进度覆盖存档')).length===window.__forcedSuccess`);
 await b.ev(`Storage.prototype.setItem=window.__set;`);
 assert.deepEqual(b.errors,[]);console.log(`通过 ${passed} 项，失败 0 项\nRESULT:PASS`);
}catch(e){console.error(e.stack);await b?.shot('nov15-save-notices-failure.png');console.log('RESULT:FAIL');process.exitCode=1;}finally{await b?.close();}})();
