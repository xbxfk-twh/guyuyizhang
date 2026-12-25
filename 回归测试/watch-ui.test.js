/* 隔离存档。只核对问卷地址、本机按钮和二维码资源，永不向后台写测试反馈。 */
const assert=require('node:assert/strict');
const {openBrowser}=require('./helpers/browser');
const survey='https://www.taptap.cn/survey/6b2d55bad27b93fd8a752c44';
(async()=>{
 const touch=true;
 const b=await openBrowser({width:844,height:390,init:require('./helpers/tap-overlay').hostInit, touch,chromeFlags:['--mute-audio']});
 const {ev,sleep}=b;
 const until=async(condition,label)=>{
   for(let i=0;i<80;i++){if(await ev(condition))return;await sleep(80)}
   throw Error(label+' '+JSON.stringify(b.errors.slice(0,2)));
 };
 const hit=async sel=>{
   await until(`(()=>{const e=document.querySelector(${JSON.stringify(sel)});if(!e)return false;
     const r=e.getBoundingClientRect();return r.width>0&&r.height>0&&e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))})()`,sel);
   await b.tap(sel,{touch,scroll:false});
 };
 try{
   await ev(`Locale.set('zh');Game.metaState().challengeUnlocked=true;Game.newGame('hunter','nightmare');
   const run=Game.S();run.tut=null;run.day=47;run.scene='camp';run.stats.stamina=145;
   run.buildings.fire=1;run.capacity=123;run.nightmare={watch:{heat:62,notes:5}};
   for(const key of ['wood','thatch','branch','flint','fish'])Game.addItem(key,5,true);
   Game.markBatchTipSeen();UI.begin();true`);
   await until('!!document.querySelector("#hotspots.ready")','场景还没准备好');
   await hit('#top-watch');
   await hit('[data-watch="bell"]');
   assert.equal(await ev('Game.nightmareInfo().quiet'),2);
   await hit('[data-night-tab="tracks"]');
   await hit('[data-track-night="3"]');
   await hit('.modal-x');
   await hit('#nav [data-nav="save"]');
   await hit('[data-savemenu="mail"]');
   await hit('[data-mailtab="event"]');
   await hit('[data-open-letter]');
   await until('!!document.querySelector(".letter-form img")?.naturalWidth','二维码没加载');
   const info=await ev('document.querySelector(".letter").textContent');
   for(const word of ['给作者提建议','去 TapTap 写建议','别填联系方式、密码或存档码'])assert.ok(info.includes(word),word);
   assert.doesNotMatch(info,/私信|我提了建议|采纳|星之点|兑换码|领奖|领取|加群|群号|发帖/);
   assert.deepEqual(await ev('(()=>{const e=document.querySelector("#letter-open");return [e.href,e.target,e.rel,document.querySelector(".letter-link input").value]})()'),
      [survey,'_blank','noopener noreferrer',survey]);
   await ev('Object.defineProperty(navigator,"clipboard",{configurable:true,value:{writeText:async value=>window.copied=value}});true');
   await hit('#letter-copy');
   assert.equal(await ev('window.copied'),survey);
   await hit('.modal-x');
   await until('!!document.querySelector("[data-mailtab=event].active")','应返回活动页');
   await b.tap('[data-copy-group]',{touch,scroll:true});
   await until('window.copied==="1014679931"','复制的应为纯数字群号');
   assert.equal(await ev('document.querySelector("#group-number").value'), '1014679931');
   await hit('.modal-x');
   await ev('Object.assign(Game.S(),{scene:"forest",zone:"",day:210});UI.render();true');
   await hit('#top-watch');await hit('[data-night-tab="tracks"]');
   await hit('[data-track-night="6"]');await hit('[data-watch="bait"]');
   await until('Game.S().combat?.enemy.id==="nightmare6"&&!!document.querySelector(".nightmare-fight .enemy-img")?.naturalWidth','高阶追猎');
   await ev("Game.S().combat.enemies[0].atk=2;Game.fightAction('move','left');true");
   await until('Game.S().combat?.nightSign?.t===6','六阶印记');
   assert.deepEqual(b.errors,[]);
   console.log('OK 记事、准备、追猎、活动页反馈与复制地址');
   console.log('RESULT:PASS');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
