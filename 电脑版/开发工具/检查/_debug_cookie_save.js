/* 本地 HTTP 验证 Chrome 的 Cookie 和本机恢复入口。使用独立浏览器配置。 */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {openBrowser}=require('../../回归测试/helpers/browser');
const root=path.resolve(__dirname,'../../孤屿遗章-游戏 - 发布');
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.webp':'image/webp'};
const server=http.createServer((req,res)=>{
 const file=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));
 if(!file.startsWith(root+path.sep)){res.writeHead(404).end();return;}
 fs.readFile(file,(err,body)=>{
  if(err){res.writeHead(404).end();return;}
  res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream'}).end(body);
 });
});

(async()=>{
 let b,count=0;
 try{
  await new Promise((resolve,reject)=>server.listen(0,'127.0.0.1',resolve).once('error',reject));
  b=await openBrowser();await b.navigate(`http://127.0.0.1:${server.address().port}/index.html`);
  const check=async(name,expr)=>{assert.ok(await b.ev(expr),name);count++;console.log('OK '+name);};
  const details=await b.ev(`(()=>{
    Game.newGame('fisher','normal');
    const raw=localStorage.getItem('guyuyizhang_save');
    return {bytes:encodeURIComponent(raw).length, mirrored:document.cookie.includes('guyu_save='), account:document.cookie.includes('guyu_meta=')};
  })()`);
  const cookieOverhead='guyu_save=; expires=Fri, 04 Dec 2026 00:00:00 GMT; path=/; SameSite=Lax'.length;
  assert.equal(details.mirrored,details.bytes+cookieOverhead<=4096);
  assert.ok(details.account);
  count++;console.log('OK 真实开局存档编码后 '+details.bytes+' 字节，主档镜像 '+(details.mirrored?'已写入':'未写入'));
  await check('Chrome 可读短镜像；超长内容保留旧镜像及其时间',`(()=>{
    const cookie=k=>document.cookie.split('; ').find(x=>x.startsWith(k+'='));
    const run=Game.S(),rev=run._rev;
    window.__full=JSON.parse(JSON.stringify(run));
    for(const k of Object.keys(run))delete run[k];
    Object.assign(run,{day:6,difficulty:'normal',stats:{hp:80},inv:{wood:42},_rev:rev});
    if(!Game.save().ok)return false;
    const short=cookie('guyu_save'),at=cookie('guyu_saveAt');
    run.diary=[{day:6,line:'荒'.repeat(600)}];
    return !!short&&!!at&&Game.save().ok&&cookie('guyu_save')===short&&cookie('guyu_saveAt')===at;
  })()`);
  await check('模拟主档和滚动备份同时丢失后，可读回短镜像',`(()=>{
    localStorage.removeItem('guyuyizhang_save');localStorage.removeItem('guyuyizhang_save_bak');
    return Game.hasSave()&&Game.load()&&Game.S().day===6&&Game.invCount('wood')===42;
  })()`);
  await b.ev(`(()=>{
    const rev=Game.S()._rev;
    Object.assign(Game.S(),__full,{_rev:rev});
    Game.S().day=9;Game.save();
    const primary='guyuyizhang_save',backup=primary+'_bak';
    localStorage.setItem(backup,localStorage.getItem(primary));
    window.__failedMigration=JSON.stringify({...JSON.parse(localStorage.getItem(primary)),day:17,pendingLootBatches:{}});
    localStorage.setItem(primary,__failedMigration);
    UI.showTitle();
  })()
  `);
  await b.tap('#btn-load');
  await check('打开无法迁移的主档后留在标题页，而且主档没有被覆盖',`!!document.querySelector('#title-screen')&&
    JSON.parse(localStorage.getItem('guyuyizhang_save_bak')).day===9&&localStorage.getItem('guyuyizhang_save')===window.__failedMigration`);
  await b.ev(`(()=>{
    const primary='guyuyizhang_save';
    window.__malformed='{"day":65';
    localStorage.setItem(primary,__malformed);
    if(!Game.load())throw Error('无法从隔离备份恢复');
  })()`);
  // PC 的下载入口经由 Blob 和带 download 属性的链接。用隔离目录接收真实文件。
  const downloadPath=fs.mkdtempSync(path.join(b.out,'pc-recovery-'));
  await b.send('Browser.setDownloadBehavior',{behavior:'allow',downloadPath});
  await b.tap('[data-choice="0"]');
  await check('恢复列表展示真正损坏的原件，并允许下载',`document.querySelector('[data-rescue-original]')?.closest('.help-item')?.textContent.includes('内容不完整')`);
  await b.tap('[data-rescue-original]');
  let file;
  for(let i=0;i<100&&!file;i++){
   file=fs.readdirSync(downloadPath).find(name=>/^Isle-of-Lost-Chapters-original-save-.*\.txt$/.test(name));
   if(!file)await b.sleep(50);
  }
  assert.ok(file,'找不到原始文件下载');
  const actual=fs.readFileSync(path.join(downloadPath,file));
  assert.deepEqual(actual,Buffer.from(await b.ev('window.__malformed'),'utf8'),'下载原件必须逐字节保留');
  await check('下载拿到原始字节，恢复后的主档仍是此前的进度',`JSON.parse(localStorage.getItem('guyuyizhang_save')).day===9`);
  assert.deepEqual(b.errors,[]);
  console.log('通过 '+count+' 项，失败 0 项\nRESULT:PASS');
 }catch(error){
  console.error(error.stack);console.log('RESULT:FAIL');process.exitCode=1;
 }finally{await b?.close();server.close();}
})();
