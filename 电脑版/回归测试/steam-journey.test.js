/* 从标题页实点开局，检查首次教学、键盘与存档保护。 */
const {openBrowser,pressElement,navigateGame}=require('./helpers/browser');
const assert=require('node:assert/strict');
(async()=>{
 const b=await openBrowser({strictFiles:true,width:1366,height:768});
 const {ev,send,sleep,shot}=b;
 async function click(selector){
   await pressElement(send,ev,selector,{touch:false});
   await sleep(315);
 }
 async function key(key){
   for(const type of ['keyDown','keyUp'])await send('Input.dispatchKeyEvent',{type,key});
   await sleep(230);
 }
 let count=0;
 async function ok(label,expr){
  assert.ok(await ev('!!('+expr+')'),label);
  console.log('OK',label);++count;
 }
 try{
  await sleep(460);
  await key('ArrowDown');
  await ok('主菜单可用方向键',"document.activeElement.id==='btn-new'");
  await click('#btn-new');
  await ok('首次登录直接选身份，没有备份选择步骤',"!document.querySelector('[data-slot]') && Game.emptyJourney()");
  await ok('身份选择',"document.querySelectorAll('.identity-profile').length===8");
  await key('Home');await key('ArrowRight');
  await ok('键盘预览身份',"document.activeElement.dataset.id==='hunter' && document.querySelector('.pc-scene-print h2').textContent==='猎人'");
  await shot('steam-profiles.png');
  await click('.identity[data-id=fisher]');
  await ok('难度界面显示渔夫与锁定状态',"document.querySelector('.pc-scene-print h2').textContent==='渔夫' && document.querySelector('.difficulty-nightmare').disabled");
  await shot('steam-difficulty.png');
  await key('Escape');await ok('返回上级身份选择',"!!document.querySelector('.identity-profile')");
  await click('.identity[data-id=fisher]');
  await click('.difficulty-normal');
  await sleep(650);
  await ok('开场保留，教学不盖住分镜',"document.querySelector('.story-screen') && !document.getElementById('tut')?.offsetWidth");
  await key('b');await ok('看分镜不会误开背包',"!document.querySelector('.pc-inspector')");
  await click('[data-story-leave]');await sleep(520);
  await ok('新局渔夫可直接去河畔',"Game.S().tut===null && document.querySelector('#tut [data-week-open=map]')?.textContent.includes('河畔') && document.querySelector('#tut').offsetWidth>0");
  await shot('steam-start.png');
  await ev("delete Game.S().settings.shoreHints;Game.S().tut=0;UI.begin();true");
  await ok('旧教学按键与底栏一致',"Game.S().tut===0 && document.querySelector('#tut kbd').textContent==='B' && document.querySelector('#tut').offsetWidth>0");
  await click('#tut [data-pc-open]');
  await ok('点击引导可打开背包，已有鱼竿跳至装备步骤',"document.querySelector('.pc-inspector')&&Game.S().tut===2");
  await key('Escape');await ok('显示持有的工具',"document.querySelector('#tut').textContent.includes('鱼竿')");
  await key('e');await click('[data-eqpick=tool]');await click('[data-equiptool=rod]');
  await ok('装备后结束教学',"Game.S().toolkit.includes('rod')&&Game.S().tut==null");
  await ev('Game.save();true');
  await navigateGame(send,ev,'Page.reload'); await sleep(450);await click('#btn-new');
  await ok('已有进度的旅程页含四个槽位',"document.querySelectorAll('[data-slot]').length===4");
  await shot('steam-slots.png');
  await click('[data-slot="1"]');
  await ok('第 1 天也必须确认覆盖',"document.querySelector('#modal.open')?.textContent.includes('自动存档')");
  await click('[data-choice="1"]');
  await ok('取消后进度保留',"JSON.parse(localStorage.guyuyizhang_save).toolkit.includes('rod')");
  await key('Escape');await click('#btn-load');
  await ok('继续旅程后保留装备与引导状态',"Game.S().toolkit.includes('rod') && Game.S().tut==null");
  await navigateGame(send,ev,'Page.reload');await sleep(480);
  await ev("Game.metaState().slots=[{day:1},{day:2},{day:3}];true");
  await click('#btn-new');await key('End');
  await ok('手动备份已满时仍可键盘选择新旅程',"document.activeElement.matches('[data-pc-new]')");
  await click('[data-pc-new]');await key('Escape');
  await ok('Esc 关闭带提示的覆盖确认且不进入身份选择',"!document.querySelector('#modal.open')&&!document.querySelector('.identity-profile')");
  await ok('取消新旅程后仍能查看所有手动备份',"document.querySelector('[data-pc-new]') && Game.slotList().map(x=>x?.day).join()==='1,2,3,'");
  await click('[data-pc-new]');await click('[data-choice="0"]');
  await click('.identity[data-id=hunter]');await click('.difficulty-normal');await sleep(650);
  await ok('满槽开始新旅程保留手动备份',"Game.S().identity==='hunter'&&Game.slotList().map(x=>x?.day).join()==='1,2,3,'");
  assert.deepEqual(b.errors,[]);
  console.log('通过 '+count+' 项，失败 0 项\nRESULT:PASS');
 }catch(e){console.error(b.errors);await shot('steam-journey-failure.png');throw e;}
 finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
