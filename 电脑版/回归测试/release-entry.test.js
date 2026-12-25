/* 直接提供发行工具的内存清单，不生成包。包含注入的入口和 PC 网页合并脚本。 */
const assert=require('node:assert/strict');
const fs=require('node:fs'), path=require('node:path'), http=require('node:http');
const {execFileSync}=require('node:child_process'),{once}=require('node:events');
const {openBrowser,navigateGame}=require('./helpers/browser');
const pc=true;
const release=String.raw`
import _release as r, json, base64, sys
kind=sys.argv[1]
files=r.release_files('', True) if kind=='itch' else r.release_files(taptap=kind=='tap')
if kind=='tap':r.verify_mobile(files)
print(json.dumps({k:({'base64':base64.b64encode(v).decode()} if isinstance(v,bytes) else {'source':str(v)}) for k,v in files.items()}))
`;
const mime={'.js':'application/javascript','.html':'text/html','.css':'text/css','.mp4':'video/mp4','.json':'application/json','.png':'image/png','.svg':'image/svg+xml','.webp':'image/webp','.jpg':'image/jpeg','.mp3':'audio/mpeg','.ogg':'audio/ogg','.woff2':'font/woff2'};
async function test(variant){
 const files=JSON.parse(execFileSync(process.env.PYTHON||'python',['-B','-X','utf8','-c',release,variant],{cwd:path.resolve(__dirname,'../开发工具/打包'),maxBuffer:20*1024*1024,encoding:'utf8',windowsHide:true}));
 const entry=variant==='itch'?'index.html':'guyuyizhang/index.html';
 const seen=new Set(), missing=new Set();
 const server=http.createServer((req,res)=>{
   const name=decodeURIComponent(req.url.split('?')[0].slice(1));
   if(!Object.hasOwn(files,name)){
     if(name!=='favicon.ico')missing.add(name);
     res.writeHead(404);return res.end();
   }
   const item=files[name];seen.add(name);
   res.setHeader('Content-Type',mime[path.extname(name)]||'application/octet-stream');
   res.setHeader('Cache-Control','no-store');
   res.end(item.source?fs.readFileSync(item.source):Buffer.from(item.base64,'base64'));
 });
 server.listen(0,'127.0.0.1');await once(server,'listening');
 let b;
 try{
  b=await openBrowser({width:pc?1440:844,height:pc?900:390,strictFiles:true});
  const {ev,navigate,send,shot,sleep}=b;
  await navigate('http://127.0.0.1:'+server.address().port+'/'+entry);
  await sleep(450);
  assert.deepEqual(await ev("[window.GUYU_CHANNEL,window.GUYU_PUBLIC_ENTRY_POINTS,!!document.querySelector('#btn-coop'),!!document.querySelector('.steam-stamp'),typeof Game.claimAdReward]"),[pc?'steam':'taptap',false,false,pc,pc?'undefined':'function']);
  assert.equal([...seen].some(f=>f.endsWith('/ads.js')),!pc);
  if(variant==='itch') assert.ok(seen.has('js/core.bundle.js')&&seen.has('js/ui.bundle.js'));
  await shot(variant+'-entry-title.png');
  await ev("Game.newGame('hunter','normal');Game.S().tut=null;Game.markBatchTipSeen();UI.begin();document.querySelector('#modal .modal-x')?.click();true");
  await sleep(600);
  assert.equal(await ev("!!document.querySelector('[data-nav=quick]')"),pc);
  await shot(variant+'-entry-camp.png');
  const values=()=>ev("[Game.metaState().soul||0,Game.backupPoints(),(Game.starBalance||Game.adCoinBalance)()]");
  const before=await values();
  const gift=await ev('Game.claimDailyGift()');assert.ok(gift.ok,JSON.stringify(gift));
  const after=await values();
  const scale=pc?2:1;
  assert.deepEqual(after,[before[0]+10*scale,before[1]+scale,before[2]+gift.amount]);
  assert.ok([scale,scale*5].includes(gift.amount));
  await navigateGame(send,ev,'Page.reload',{ignoreCache:true});
  assert.equal(await ev('Game.claimDailyGift().ok'),false);
  assert.deepEqual(await values(),after);
  assert.deepEqual([...missing],[]);assert.deepEqual(b.errors,[]);
  console.log('PASS',variant,'entry, menu, gift & reload',files[entry].source?'source':'injected',seen.size,'requests');
 } finally {
  server.close();server.closeAllConnections();
  if(b)await b.close();
 }
}
(async()=>{for(const variant of pc?['steam','itch']:['tap'])await test(variant); console.log('RESULT:PASS')})().catch(err=>{console.error(err);process.exitCode=1});
