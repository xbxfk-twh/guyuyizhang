const {spawn}=require('node:child_process');
const path=require('node:path');
const {once}=require('node:events');
const {openBrowser,pressElement}=require('./browser');
const serverScript=`import pathlib,sys,tempfile,threading
from server import make_server
with tempfile.TemporaryDirectory(prefix="guyu-coop-") as tmp:
 with make_server("127.0.0.1",0,pathlib.Path(tmp)/"test.sqlite") as server:
  worker=threading.Thread(target=server.serve_forever,daemon=True)
  worker.start()
  print(server.server_port,flush=True)
  sys.stdin.readline()
  server.shutdown()
  worker.join()`;
async function withRoom(fn,readInvitation){
 const proc=spawn('python',['-X','utf8','-B','-c',serverScript],{
  cwd:path.resolve(__dirname,'../../开发工具/联机房间'),stdio:['pipe','pipe','pipe'],windowsHide:true});
 let text='';proc.stderr.on('data',chunk=>{text=(text+chunk).slice(-2000)});
 const peers=[];
 try{
  const port=await Promise.race([once(proc.stdout,'data').then(([data])=>Number(String(data).trim())),once(proc,'exit').then(()=>{throw Error(text)})]);
  if(!Number.isInteger(port)||port<1)throw Error('临时房间端口无效');
  const url='http://127.0.0.1:'+port+'/?coop=1';
  for(const [width,height] of [[1440,900],[1024,650]]){
   const p=await openBrowser({width,height,strictFiles:true});
   peers.push(p);
   p.wait=async(expr,ms=8500)=>{
    const limit=Date.now()+ms;
    while(Date.now()<limit){if(await p.ev(expr))return;await p.sleep(130)}
    throw Error('未等到 '+expr+'\n'+await p.ev("document.body.innerText.slice(-360)"));
   };
   p.click=async sel=>{
    await p.wait('(()=>{const n=document.querySelector('+JSON.stringify(sel)+');return n&&n.offsetWidth&&!n.disabled})()');
    await p.ev('document.querySelector('+JSON.stringify(sel)+').scrollIntoView({block:"nearest",behavior:"instant"});true');
    await p.sleep(80);await pressElement(p.send,p.ev,sel,{touch:false});await p.sleep(320);
   };
   if(await p.ev("!!document.querySelector('#btn-coop')||CoopSession.available()"))throw Error('离线版误开双人入口');
   await p.navigate(url);
   await p.wait("document.querySelector('#btn-coop')!==null");
  }
  const [a,b]=peers;
  async function join(p,code){
   await p.click('#btn-coop');
   if(code){
    await p.ev('document.querySelector("#room-join input").value='+JSON.stringify(code));
    await p.click('#room-join button');
   }else await p.click('[data-room-open="create"]');
   await p.click('.identity[data-id="hunter"]');
   await p.click('.identity[data-id="normal"]');
   await p.wait('!!Game.S()&&!!document.querySelector("#top-day")');
   await p.wait(`!!document.querySelector('.story-hit')?.offsetWidth`);
   if(await p.ev("!!document.querySelector('[data-story-skip]:not([hidden])')"))await p.click('[data-story-skip]');
   for(let frame=0;frame<18&&await p.ev("!!document.querySelector('.story-hit:enabled')?.offsetWidth");frame++)await p.click('.story-hit');
   if(await p.ev("!!document.querySelector('[data-story-choice]')?.offsetWidth"))await p.click('[data-story-choice]');
   await p.wait("!document.querySelector('.story-hit')?.offsetWidth");
   await p.ev("Game.markBatchTipSeen();Game.S().tut=null;UI.render();true");
   await p.sleep(420);
   await p.ev("document.querySelector('#modal.open .modal-x')?.click();true");await p.sleep(350);
  }
  await join(a);
  const code=readInvitation?await readInvitation(a):await a.ev('CoopSession.status().code');
  await join(b,code);
  await Promise.all(peers.map(p=>p.wait("CoopSession.status().peer?.scene==='camp'")));
  await fn(a,b,url);
  for(const p of peers)if(p.errors.length)throw Error(p.errors.join('\n'));
 }catch(err){
  for(const [i,p] of peers.entries()){
   try{console.error('seat',i+1,p.errors,await p.ev("document.body.innerText.slice(-300)"));await p.shot('room-failed-'+i+'.png')}catch{}
  }
  if(text.includes('Traceback'))console.error(text);
  throw err;
 }finally{
  await Promise.all(peers.map(p=>p.close()));
  if(proc.exitCode==null){proc.stdin.end('\n');await once(proc,'exit');}
 }
}
// Advance only the isolated test run. Seeing the tracks alone must not open the site.
async function examineCrab(p){
 const previous=await p.ev("({scene:Game.S().scene,day:Game.S().day})");
 await p.ev("Game.S().day=3;Game.S().scene='river';Game.S().flags.cupTracks=true;UI.render();true");
 await p.wait("!!document.querySelector('[data-hotspot=companion-crab]')?.offsetWidth");
 if(!await p.ev("Game.saveAndFlush().then(r=>r.ok&&!CoopSession.status().shelter.unlocked)"))
   throw Error('地图线索不应解锁雨棚');
 await p.click('[data-hotspot=companion-crab]');
 await p.wait("!!document.querySelector('[data-portrait=crab]')?.offsetWidth");
 await p.ev("Game.saveAndFlush().then(r=>r.ok)");
 await p.wait("!!CoopSession.status().shelter.unlocked");
 await p.click('#modal .modal-x');
 // Restore both pieces of the fixture. Leaving one clock two days ahead invalidates night receipts.
 await p.ev("Object.assign(Game.S(),"+JSON.stringify(previous)+");UI.render();Game.saveAndFlush().then(r=>r.ok)");
}
module.exports={withRoom,examineCrab};
