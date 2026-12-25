const assert=require('node:assert/strict');
const {openBrowser}=require('./helpers/browser');
(async()=>{
 const b=await openBrowser({strictFiles:true,width:1280,height:720});
 const {ev,send,sleep,shot}=b;
 let count=0;
 async function key(key,modifiers=0){
   for(const type of ['keyDown','keyUp'])await send('Input.dispatchKeyEvent',{type,key,modifiers});
   await sleep(240);
 }
 async function check(name,q){assert.ok(await ev('!!('+q+')'),name);count++;console.log('OK',name);}
 try{
   await ev("Locale.set('en');true");await sleep(360);
   await check('开始页共用 PC 试玩标识',"document.querySelector('#title-screen .steam-stamp')?.textContent.includes('Playtest')");
   await ev("Locale.set('zh');true");await sleep(360);
   await check('中文开始页显示试玩版',"document.querySelector('#title-screen .steam-stamp')?.textContent.includes('试玩版')");
   await ev("Game.newGame('fisher','normal');Game.S().tut=null;Game.markBatchTipSeen();UI.begin();document.querySelector('#modal .modal-x')?.click();true");
   await sleep(700);
   await key('ArrowUp');
   await check('方向键进入营地热点',"document.activeElement.matches('.hotspot')");
   await ev("document.querySelector('[data-hotspot=warehouse]').focus()");
   await key('Enter');await check('回车操作仓库',"document.querySelector('#modal.open .inventory-dual')");
   await key('Escape');await key('m');
   await check('可访问的地图入口',"document.querySelectorAll('.map-arrow[tabindex]').length>5");
   await key('ArrowUp');
   await check('地图从当前地点起步',"document.activeElement.matches('.map-arrow.here')");
   await key('ArrowUp');
   await check('切换目的地不出发',"document.activeElement.matches('.map-arrow:not(.here)')&&Game.S().scene==='camp'&&!document.querySelector('#modal.open')");
   await ev("document.querySelector('.map-arrow[data-scene=river]').focus()");
   await check('河畔体力和时间预览与游戏一致',"(()=>{const c=Game.travelCost('river');const p=document.querySelector('.pc-route-cost');return !p.hidden&&p.textContent.includes(c.time+' 分钟')&&p.textContent.includes('体力 '+c.energy)})()");
   await shot('steam-route.png');
   const preTravel=await ev("JSON.stringify([Game.S().day,Game.S().minute,Game.S().stats.stamina])");
   await key('Enter');await sleep(450);
   await check('回车只进入旅行确认',"document.querySelector('#modal.open [data-choice]')&&Game.S().scene==='camp'");
   await key('Escape');
   await check('取消旅行无消耗',"Game.S().scene==='camp'&&!document.querySelector('#modal.open')&&document.querySelector('#map-wrap')");
   assert.equal(await ev("JSON.stringify([Game.S().day,Game.S().minute,Game.S().stats.stamina])"),preTravel);
   await key('Escape');
   await ev("Game.S().scene='river';UI.render();true");await sleep(600);
   const pos=await ev("(()=>{const pin=document.querySelector('.hotspot[data-point-id]:not(.locked)');const r=pin.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2}})()");
   const before=await ev("JSON.stringify([Game.S().stats.stamina,Game.S().inv])");
   for(const type of ['mousePressed','mouseReleased'])await send('Input.dispatchMouseEvent',{type,...pos,button:'right',buttons:type==='mousePressed'?2:0,clickCount:1});
   await sleep(400);
   await check('采集点右键只查看详情',"document.querySelector('#modal [data-panel=buffInfo]')");
   assert.equal(await ev("JSON.stringify([Game.S().stats.stamina,Game.S().inv])"),before);
   await key('Escape');await check('关闭采集详情',"!document.querySelector('#modal.open')");
   await ev("Locale.set('en')");await sleep(500);
   await check('英文窗口保留独立标识与快捷保存',"window.GUYU_CHANNEL==='steam'&&document.title.includes('PC Playtest')&&document.querySelector('[data-nav=quick]').textContent.includes('Quick save')");
   await key('m');await key('ArrowDown');await sleep(300);
   await check('英文地图当前位置标签已切换', "getComputedStyle(document.querySelector('#map-arrows .map-arrow.here .arrow-label'),'::after').content.includes('Here')");
   await shot('steam-map-en.png');
   assert.deepEqual(b.errors,[]);
   console.log('通过 '+count+' 项，失败 0 项\nRESULT:PASS');
 }catch(e){await shot('steam-route-failure.png');console.error(b.errors);throw e;}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
