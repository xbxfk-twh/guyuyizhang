// 使用临时 Chrome 配置，不接触玩家档。独立执行 node 回归测试/steam-pc.test.js
const assert=require('node:assert/strict');
const {openBrowser,pressElement,navigateGame}=require('./helpers/browser');
async function run(){
 const b=await openBrowser({strictFiles:true,width:1280,height:720});
 const {send,ev,sleep,shot}=b;
 const key=async(key,modifiers=0,autoRepeat=false)=>{
  for(const type of ['keyDown','keyUp'])await send('Input.dispatchKeyEvent',{type,key,modifiers,autoRepeat});
  await sleep(300);
 };
 const click=async selector=>{await pressElement(send,ev,selector,{touch:false});await sleep(230);};
 const check=async(name,expr)=>{
  const result=await ev('!!('+expr+')');
  assert.ok(result,name);console.log('OK',name);
 };
 const resize=async(width,height)=>{
  await send('Emulation.setDeviceMetricsOverride',{width,height,mobile:false,deviceScaleFactor:1});
  await sleep(350);
 };
 const mode=async kind=>check('打开 '+kind,'document.querySelector("#modal [data-panel]")?.dataset.panel==='+JSON.stringify(kind));
 const ready="Game.newGame('fisher','normal');Game.S().tut=null;Game.markBatchTipSeen();UI.begin();document.querySelector('#modal .modal-x')?.click();true";
 try{
  await sleep(500);
  await check('Steam 独立渠道、中文、无激励广告与 Tap 云桥',"window.GUYU_CHANNEL==='steam'&&Locale.current()==='zh'&&!window.GuyuSaveBridge&&typeof TapAds==='undefined'&&document.querySelector('.steam-stamp')&&!document.querySelector('#btn-coop')");
  await shot('steam-title.png');
  await click('.steam-stamp');await check('标题操作手册',"document.querySelector('dialog[open] .pc-guide')");
  await click('.pc-keyboard button');
  await ev(ready);await sleep(750);
  await check('未遮挡主场景',"document.querySelector('#main').getBoundingClientRect().bottom<=document.querySelector('#nav-tools').getBoundingClientRect().top+1");
  await shot('steam-camp.png');
  await key('b');await mode('inv');
  await ev("document.querySelector('.inv-item[data-item]').focus()");
  await key('ArrowRight');
  await check('方向键和详情同步',"document.activeElement===document.querySelectorAll('.inv-item')[1] && document.querySelector('.pc-inspector h3').textContent===document.activeElement.querySelector('.inv-name').textContent");
  const pos=await ev("(()=>{const r=document.querySelectorAll('.inv-item')[2].getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2}})()");
  await send('Input.dispatchMouseEvent',{type:'mouseMoved',...pos});
  await check('仅悬停可预览',"document.querySelectorAll('.inv-item')[2].classList.contains('pc-preview')");
  await sleep(280);await shot('steam-bag.png');
  const before=await ev('JSON.stringify(Game.S().inv)');
  for(const type of ['mousePressed','mouseReleased'])await send('Input.dispatchMouseEvent',{type,...pos,button:'right',buttons:type==='mousePressed'?2:0,clickCount:1});
  await sleep(350);await mode('batchn');
  await check('右键丢弃默认一件，等待确认',"document.querySelector('#batchn-n').value==='1'&&document.querySelector('.discard-danger')");
  await key('Escape');await mode('inv');
  assert.equal(await ev('JSON.stringify(Game.S().inv)'),before);
  await key('c');await mode('craft');await shot('steam-craft.png');
  await key('e');await mode('equip');await shot('steam-equip.png');
  await key('Escape');await key('m');
  await check('地图快捷键',"!!document.querySelector('#map-wrap')");
  await shot('steam-map.png');
  await key('Escape');await check('返回营地',"document.querySelector('#scene-wrap')&&!document.querySelector('#modal.open')");
  await key('Escape');await mode('savemenu');await shot('steam-menu.png');
  await click('[data-savemenu=settings]');await mode('settings');
  await click('[data-pc-scale="130"]');await check('保存字号偏好',"localStorage.steam_pc_text_size==='130'");
  await shot('steam-settings.png');
  await key('Tab');await check('焦点留在当前窗口',"document.activeElement.closest('#modal.open')");
  await key('F1');await check('键鼠帮助可用',"document.querySelector('.pc-keyboard[open]')");
  await click('.pc-keyboard button');
  await key('Escape');await mode('savemenu');await key('Escape');
  for(const [w,h] of [[1024,600],[1366,768],[1920,1080],[2560,1440],[3440,1440]]){
    await resize(w,h);
    await check(w+' 导航按钮可点击且无横向溢出',"[...document.querySelectorAll('#nav button')].length===6&&[...document.querySelectorAll('#nav button')].every(e=>{const r=e.getBoundingClientRect();return e.scrollWidth<=e.clientWidth+1&&r.height>=40&&e.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2))})");
    await key('i');await mode('inv');
    await check(w+' 背包侧栏、关闭按钮与分类可见',"['.pc-inspector','.inventory-side','.work-modal .modal-x','.inv-grid'].every(s=>{const el=document.querySelector(s),r=el.getBoundingClientRect();return r.width>0&&r.x>=0&&r.right<=innerWidth+1&&r.y>=0&&r.bottom<=innerHeight+1})");
    await check(w+' 物品快捷键按行排列，预览没有横向滚动',`(()=>{
     const q=document.querySelector('.pc-inspector'),k=[...q.querySelectorAll('kbd')];
     return k.length===3&&q.scrollWidth<=q.clientWidth+1&&k.every((x,i)=>!i||x.offsetTop>k[i-1].offsetTop);
    })()`);
    if(w===1920||w===1024)await shot('steam-bag-'+w+'.png');
    await key('Escape');
  }
  await resize(844,390);await check('小窗口折叠为罗盘',"document.querySelector('#nav').hidden&&document.querySelector('#nav-toggle').offsetWidth>0&&document.querySelectorAll('#nav button').length===5");
  await resize(1280,720);
  await key('Escape');await click('[data-savemenu=mail]');await click('[data-mailtab=event]');
  await check('活动页可提建议，保持 Windows 无 APK、无广告',"document.querySelector('[data-open-letter]')&&!document.querySelector('[data-apk-url],.event-ad')");
  await click('[data-open-letter]');
  await check('仅在主动打开后显示建议表，手动提交，不附加存档参数',"document.querySelector('#letter-open').href==='https://www.taptap.cn/survey/6b2d55bad27b93fd8a752c44'&&document.querySelector('.letter-link input').readOnly");
  await key('Escape');await click('[data-mailtab=controls]');
  await check('无 APK 外链或活动广告',"document.querySelector('.pc-guide')&&!document.querySelector('[data-apk-url],.event-ad')");
  await key('Escape');await key('Escape');
  await ev("const testInput=document.createElement('input');document.body.append(testInput);testInput.focus()");
  await key('m');await check('输入不跳转',"!document.querySelector('#map-wrap')");await ev("testInput.remove()");
  await key('m',0,true);await check('长按不重复',"!document.querySelector('#map-wrap')");
  await ev("Game.S().flags.steamProbe='isolated';true");
  await key('s',2);await check('Ctrl+S 写入本机进度',"JSON.parse(localStorage.guyuyizhang_save).flags.steamProbe==='isolated'");
  await ev("Game.S().flags.steamProbe='button';true");
  await click('[data-nav=quick]');await check('鼠标快捷保存',"JSON.parse(localStorage.guyuyizhang_save).flags.steamProbe==='button'");
  await navigateGame(send,ev,'Page.reload');await sleep(450);await click('#btn-load');await sleep(400);
  await check('重新启动继续旅程，记住字号',"Game.S().flags.steamProbe==='button'&&document.documentElement.style.getPropertyValue('--pc-text')==='1.3'");
  await ev("Game.startFight({...ENEMIES.wolf,spd:1},true);UI.begin();true");await sleep(600);
  await key('b');await check('战斗不打开探索背包',"document.querySelector('.battle-board')&&!document.querySelector('.pc-inspector')");
  await shot('steam-battle.png');await key('q');await check('战技面板',"!document.querySelector('#battle-panel').hidden");
  await key('Escape');await key('f');await check('道具面板',"!document.querySelector('#battle-panel').hidden");
  await key('Escape');
 const depth=await ev('CombatField.open(Game.S().combat).player.depth');
 await key('s');await sleep(1100);
 await check('S 后退一格','CombatField.open(Game.S().combat).player.depth==='+ (depth-1));
 const beforeRound=await ev('Game.S().combat.round');
 await key('j');await sleep(1300);
 await check('J 对选中目标出手或接近','Game.S().combat.round==='+ (beforeRound+1));
 assert.deepEqual(b.errors,[]);console.log('RESULT:PASS');
 }catch(e){await shot('steam-test-failure.png');console.error(b.errors);throw e;}finally{await b.close();}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
