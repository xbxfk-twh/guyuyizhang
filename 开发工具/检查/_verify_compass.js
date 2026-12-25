/* 罗盘和地图必须以真实触摸往返，折叠时不能让屏外按钮参与命中。 */
const assert = require('node:assert/strict');
const {openBrowser, pressElement, navigateGame} = require('../../回归测试/helpers/browser');
let passed=0;
async function verify(width,height,tapHost){
 const skin=tapHost?'seasons':'ink';
 const b=await openBrowser({width,height,init:"localStorage.setItem('guyuyizhang_skin','"+skin+"');"+"localStorage.setItem('guyuyizhang_language','zh');localStorage.setItem('guyuyizhang_anim','2')"});
 const {ev,send,shot,sleep}=b;
 const tap=selector=>pressElement(send,ev,selector);
 const check=async (name,code)=>{assert.ok(await ev(code),name);console.log('OK',width,name);passed++;};
 try {
   await send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:1});
   const start=async (reload=false)=>{
     if(reload)await navigateGame(send,ev,'Page.reload');
     if(tapHost)await ev("document.documentElement.dataset.tapHost=''");
     if(reload)await check('重新加载模拟旅程', '!!Game.load()');
     else await ev("Game.newGame('fisher','normal');Game.S().scene='farm';Game.S().minute=510;Game.save()");
     await ev('const r=Game.S();r.tut=0;UI.begin()');
     for(let i=0;i<80&&await ev("!!document.querySelector('#loading')");i++)await sleep(100);
     await ev("document.querySelector('#modal .modal-x')?.click()");
     await sleep(450);
     await ev(`const el=s=>document.querySelector(s),rect=s=>el(s).getBoundingClientRect(),
       hit=s=>{const box=rect(s);return box.width>=44&&box.height>=44&&el(s).contains(document.elementFromPoint(box.x+box.width/2,box.y+box.height/2))}`);
   };
   const settings=async()=>{await tap('[data-nav=save]');await tap('[data-savemenu=settings]')};
   const dismiss=async()=>{await ev("for(let j=0;j<6&&el('#modal.open');j++)UI.handleBack()");await sleep(380)};
   const bottom=`!rect('#nav-toggle').width&&!rect('#scene-map').width&&rect('#main').bottom<=rect('#nav').top+1&&['map','craft','equip','inv','save'].every(id=>hit('[data-nav='+id+']'))`;
   await start();
   await check('首次游玩未存偏好时默认底栏，五键可点',`localStorage.getItem('guyuyizhang_bottom_nav')===null&&${bottom}`);
   await check('底栏引导从背包开始',`el('#tut .tut-text').textContent.includes('点底栏【背包】')`);
   await settings();
   await check('默认选中底栏操作',`!!el('[data-set="nav:bottom"].active')`);
   await tap('[data-set="nav:compass"]');await dismiss();
   await check('切换到悬浮导航后引导与当前入口一致',`hit('#nav-toggle')&&el('#tut .tut-text').textContent.includes('右上角罗盘')`);
   await start(true);
   await check('重载沿用主动选择的悬浮导航',`localStorage.getItem('guyuyizhang_bottom_nav')==='0'&&r.scene==='farm'&&el('#tut .tut-text').textContent.includes('右上角罗盘')`);
   await check('收起导航后场景铺到底，保留两个独立入口',`!rect('#nav').width && hit('#scene-map') && hit('#nav-toggle') &&
     !el('#anim-speed') && rect('#main').bottom===innerHeight && rect('#nav-toggle').top>=rect('#topbar').bottom+${tapHost?36:5}`);
   await tap('#nav-toggle');
   await check('罗盘展开五键并保持在屏幕内',`el('#nav-toggle').getAttribute('aria-expanded')==='true' &&
      getComputedStyle(el('#tut')).visibility==='hidden' && rect('#nav').left>0&&rect('#nav').right<=innerWidth &&
      [...document.querySelectorAll('#nav button')].map(b=>b.dataset.nav).join(',')==='map,craft,equip,inv,save' &&
      ['map','craft','equip','inv','save'].every(id=>hit('[data-nav='+id+']'))`);
   await send('Input.dispatchKeyEvent',{type:'keyDown',key:'Escape',code:'Escape',windowsVirtualKeyCode:27});
   await send('Input.dispatchKeyEvent',{type:'keyUp',key:'Escape',code:'Escape',windowsVirtualKeyCode:27});
   await check('退出键收起并回焦罗盘',"el('#nav').hidden && document.activeElement===el('#nav-toggle')");
   await check('导航关闭后恢复新手提示',"getComputedStyle(el('#tut')).visibility==='visible'");
   await ev("r.tut=null;UI.render()");
   await tap('#nav-toggle');
   await tap('#nav-shade');
   await check('点空白只收起，不误开田地或移动',"el('#nav').hidden&&!el('#modal.open')&&r.scene==='farm'");
   await tap('#nav-toggle');
   await check('手机返回键只关闭导航',"UI.handleBack() && el('#nav').hidden && !el('#modal.open')");
   await tap('#scene-map');
   await check('初始没有扩田缩影，地图可一键返回',"el('#map-img')&&!el('.island-farm')&&hit('#scene-map')");
   await tap('#scene-map');
   await ev("r.farmExt=1;r.crops=[{seed:'seedWheat',remain:0,plot:1}];UI.render()");
   await tap('#scene-map');
   await check('开垦后按实际田位显示两畦及成熟作物',`document.querySelectorAll('.island-farm .farm-bed').length===2 &&
    el('.island-farm .farm-bed:last-child').dataset.crop==='wheat-2' && rect('.island-farm').width>40`);
   await tap('.island-farm');
   await check('点击地图缩影进入耕地',"el('#scene-wrap')&&r.scene==='farm'&&!el('#modal.open')");
   await tap('#btn-rest-h');
   await check('调整休息时长与动画互不影响',"el('#btn-rest').textContent.includes('2')&&localStorage.getItem('guyuyizhang_anim')==='2'");
   await tap('[data-nav=save]');
   await tap('[data-savemenu=settings]');
   await check('设置沿用旧的倍速偏好，弹窗隐藏场景按钮',`el('[data-set="anim:2"].active')&&!rect('#nav-toggle').width&&!rect('#scene-map').width`);
   await tap('[data-set="anim:3"]');
   await check('更改为三倍并记住偏好',`!!el('[data-set="anim:3"].active') && localStorage.getItem('guyuyizhang_anim')==='3'`);
   await shot('compass-settings-'+width+'.png');
   await ev("for(let j=0;j<6&&el('#modal.open');j++)UI.handleBack();r.scene='camp';UI.render()");
   await sleep(520);
   await tap('[data-hotspot=room]');
   await check('室内可独立进入地图',"document.body.classList.contains('in-room')&&hit('#scene-map')");
   await tap('#scene-map');
   await check('室内直达大地图，不影响当前位置',"document.body.classList.contains('on-map') && r.scene==='camp'");
   await tap('#scene-map');
   await check('从地图返回营地',"!document.body.classList.contains('on-map')&&el('[data-hotspot=room]')!==null");
   await ev(`const clearPins=()=>[...document.querySelectorAll('.map-arrow .arrow-label')].every(label=>{
     const a=label.getBoundingClientRect();
     return ['#nav-toggle','#scene-map'].every(sel=>{
       const t=rect(sel);
       return a.right<=t.left||a.left>=t.right||a.bottom<=t.top||a.top>=t.bottom;
     });
   })`);
   for(const zone of ['habitat','abyss']){
     await ev(`r.scene='atlantis';r.zone='${zone}';UI.render()`);
     await tap('#scene-map');
     await check('海底地图地名避让右侧按钮 '+zone,`el('.map-arrow.here').dataset.zone==='${zone}'&&clearPins()&&!el('.island-farm')`);
     await tap('#scene-map');
   }
   await ev("r.scene='camp';UI.render()");
   await settings();await tap('[data-set="nav:bottom"]');
   await check('底栏模式设置已保存且被弹窗遮挡时不可点',`localStorage.getItem('guyuyizhang_bottom_nav')==='1'&&!rect('#nav').width`);
   await dismiss();
   await check('五个底栏按键均可触摸，场景不被压住',bottom);
   await shot('bottom-nav-'+width+'.png');
   await tap('[data-nav=map]');
   await check('底栏不吞返回操作',`document.body.classList.contains('on-map')&&UI.handleBack()&&!document.body.classList.contains('on-map')&&hit('[data-nav=map]')`);
   for(const name of ['inv','craft','equip']){
     await tap('[data-nav='+name+']');await check(name+' 打开面板',`!!el('#modal.open')&&!rect('#nav').width`);await dismiss();
   }
   await settings();await tap('[data-set="nav:compass"]');await dismiss();
   await check('恢复悬浮导航',`el('#nav').hidden&&hit('#nav-toggle')&&hit('#scene-map')&&rect('#main').bottom===innerHeight`);
   assert.deepEqual(b.errors,[]);
 }catch(e){await shot('compass-failure-'+width+'.png');throw e}finally{await b.close()}
}
(async()=>{await verify(568,320,true);await verify(844,390,false);console.log('通过 '+passed+' 项，失败 0 项\nRESULT:PASS')})().catch(e=>{console.error(e);console.log('RESULT:FAIL');process.exitCode=1});
