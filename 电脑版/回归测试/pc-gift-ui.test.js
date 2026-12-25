const assert=require('node:assert/strict');
const {openBrowser,pressElement,navigateGame}=require('./helpers/browser');
(async()=>{
 const b=await openBrowser({width:1280,height:720,strictFiles:true,
   init:"window.tap={createRewardedVideoAd:()=>{throw Error('unexpected mobile adapter')}};"});
 const {ev,send,sleep,shot}=b;
 const click=async selector=>{await pressElement(send,ev,selector,{touch:false});await sleep(350);};
 const key=async key=>{for(const type of ['keyDown','keyUp'])await send('Input.dispatchKeyEvent',{type,key});await sleep(350);};
 try{
  await ev("Game.newGame('fisher','normal');Game.S().tut=null;Game.markBatchTipSeen();UI.begin();document.querySelector('#modal .modal-x')?.click();true");
  await sleep(520);await key('Escape');await click('[data-savemenu=starshop]');
  const language=require('node:fs').readFileSync(require('node:path').join(b.root,'孤屿遗章-游戏 - 发布/js/i18n.js'),'utf8');
  assert.doesNotMatch(language,/看视频|未知视频用途|完整观看后入账|视频操作未完成/,'PC 词库不展示移动端激励用语');
  assert.equal(await ev("typeof Game.claimAdReward+' '+typeof TapAds"),'undefined undefined');
  assert.ok(await ev("!document.querySelector('#watch-reward-ad,.shop-video-button')&&!document.body.innerText.includes('广告')"));
  const state=()=>ev('[Game.metaState().soul||0,Game.backupPoints(),Game.starBalance()]');
  const before=await state();
  assert.match(await ev("document.querySelector('[data-shop-gift]').title"),/20.+2.+2.+10/);
  await shot('pc-gift.png');await click('[data-shop-gift]');
  const after=await state();
  assert.equal(after[0]-before[0],20);assert.equal(after[1]-before[1],2);assert.ok([2,10].includes(after[2]-before[2]));
  assert.ok(await ev("document.querySelector('[data-shop-gift]').disabled"));
  await shot('pc-gift-claimed.png');
  await navigateGame(send,ev,'Page.reload');await sleep(500);
  await click('#btn-load');await sleep(500);await key('Escape');await click('[data-savemenu=starshop]');
  assert.deepEqual(await state(),after);
  assert.ok(await ev("document.querySelector('[data-shop-gift]').disabled"));
  assert.deepEqual(b.errors,[]);console.log('通过 11 项，失败 0 项\nRESULT:PASS');
 }catch(err){console.error(b.errors);await shot('pc-gift-failed.png');throw err;}finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
