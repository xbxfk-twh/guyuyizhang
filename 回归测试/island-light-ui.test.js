// 用隔离页面的真实点按检查命中区、日记、换季与夜色。只在本地测试档设置时间。
const assert=require('node:assert/strict');
const {openBrowser,pressElement}=require('./helpers/browser');
(async()=>{
 const b=await openBrowser({width:844,height:390,init:require('./helpers/tap-overlay').hostInit,touch:true});
 const {ev,send,sleep}=b;
 try{
  const click=async selector=>{await pressElement(send,ev,selector,{touch:true});await sleep(180);};
  const show=async (scene,day,minute,more={})=>{
   await ev('Object.assign(Game.S(),'+JSON.stringify({scene,zone:'',day,minute,weather:'sun',...more})+');UI.render();true');
   for(let i=0;i<70;i++){
    if(await ev('!!document.querySelector("#scene-img")?.naturalWidth && !!document.querySelector("#hotspots.ready")'))break;
    await sleep(80);
   }
   await sleep(150);
   return ev('document.querySelector("#scene-img").style.filter');
  };
  await ev("Locale.set('zh');Game.newGame('hunter','normal');Game.markBatchTipSeen();Game.S().tut=null;UI.begin();true");
  await sleep(500);
  const found=async(id,name)=>{
   const spot='[data-hotspot="season-'+id+'"]';
   assert.equal(await ev('!!document.querySelector("#scene-img").naturalWidth && document.querySelector("#scene-img").src.endsWith("seasons/'+name+'.webp")'),true,name);
   const clashes=selector=>ev(`(()=>{
     const item=document.querySelector("${selector}"),a=item.getBoundingClientRect();
     const bugs=[];
     for(const node of document.querySelectorAll('.hotspot,.hot-label,.coast-sail,#hud-bottomright,#scene-map,#nav-toggle,#scene-name,#zones,#tut.shore-line')){
       const r=node.getBoundingClientRect();
       if(r.width>0&&r.height>0&&a.x<r.right&&a.right>r.x&&a.y<r.bottom&&a.bottom>r.y)bugs.push(node.dataset.hotspot||node.id||node.className);
     }
     return bugs;
   })()`);
   assert.deepEqual(await clashes('.season-find'),[],id);
   // 按眼前看到的位置点，不靠滚动把原本被遮住的按钮搬到屏幕中心。
   assert.ok(await ev(`(()=>{const el=document.querySelector('.season-find'),r=el.getBoundingClientRect();
     return r.width>=44&&r.height>=44&&el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))})()`));
   await b.tap(spot,{scroll:false,touch:true});
   await sleep(190);
   assert.equal(await ev('Game.seasonMemories().at(-1)?.id'),id);
   assert.ok(await ev('!document.querySelector(".season-find,#modal.open") && !!document.querySelector(".season-caption")'));
   assert.deepEqual(await clashes('.season-caption'),[],id+' 旁白压住操作');
   const fx={spring:'season-boat',summer:'season-flight',autumn:'season-thief',winter:'season-bird'}[id];
   assert.ok(await ev(`[...document.querySelectorAll('.season-trace svg,.season-trace i,.season-trace .nut-thief,.season-trace .snow-bird')].some(n=>getComputedStyle(n).animationName==='${fx}')`),id+' 缺少发现动效');
   if(id==='autumn'||id==='winter'){
     const pose=await ev(`(()=>{const b=document.querySelector('.season-trace span b');if(!b)return '';const c=getComputedStyle(b);return c.animationName+' '+c.backgroundImage})()`);
     assert.match(pose,id==='autumn'?/season-chew.*wildlife\.webp/:/season-wing.*wildlife\.webp/);
   }
  };
  // 同一地点跨季不重建整个舞台，校验图片实际解码和现有皮肤。
  for (const [day,scene,key] of [[15,'camp','spring-camp'],[31,'camp','autumn-camp'],[46,'camp','winter-camp'],
                               [46,'forest','winter-forest'],[51,'grassland','winter-grassland'],[56,'farm','winter-farm']]){
    await show(scene,day,730);
    assert.ok(await ev(`(()=>{const im=document.querySelector('#scene-img');return im.complete&&im.naturalWidth>0&&im.currentSrc.endsWith('/seasons/${key}.webp')})()`),key);
  }
  assert.ok(await ev(`(()=>{const root=document.querySelector('#scene-wrap').getBoundingClientRect(),im=document.querySelector('#scene-img').getBoundingClientRect();
    return im.top<=root.top+2&&im.bottom>=root.bottom-2&&[...document.querySelectorAll('.farm-bed')].every(el=>el.getBoundingClientRect().left>=0)})()`),'耕地不能有黑边或裁去第一块田');
  await show('river',10,700,{identity:'fisher',fieldwork:{role:{kind:'fisher'}},weather:'rain'});
  await found('spring','spring-river');
  await show('grassland',20,1350,{weather:'storm'});
  assert.ok(await ev('!document.querySelector(".air-glint,.season-find")'));
  await show('grassland',20,1350);
  assert.ok(await ev('document.querySelectorAll(".air-glint").length>8'));
  await found('summer','summer-grassland');
  await show('forest',36,540,{identity:'hunter',fieldwork:{role:{kind:'hunter'}},weather:'rain'});
  await found('autumn','autumn-forest');
  await show('river',48,560);
  assert.ok(await ev('document.querySelector("#scene-img").src.endsWith("winter-river.webp") && !!document.querySelector("[data-hotspot=river_snow]") && !document.querySelector("[data-hotspot=river_water]")'));
  await ev('Object.assign(Game.S().buildings,{fire:-1,house:-1});true');
  await show('camp',48,1350);
  assert.ok(await ev('!document.querySelector(".air-glow")'));
  await ev('Object.assign(Game.S().buildings,{fire:1,house:2,wall:2});true');
  await show('camp',48,1350);
  assert.ok(await ev('!!document.querySelector(".air-glow.fire") && !!document.querySelector(".air-glow.home") && document.querySelector(".air-shade").style.maskImage.includes("radial-gradient")'));
  await found('winter','winter-camp');
  assert.ok(await ev('!!Game.load() && Game.seasonMemories().length===4'));
  await show('camp',48,1350);
  await click('[data-hotspot=room]');
  assert.ok(await ev('!!document.querySelector(".room-stage .air-glow.door") && !document.querySelector(".air-glint,.season-find")'));
  await click('#room-exit');
  await click('#nav [data-nav="save"]');
  await click('[data-savemenu=diary]');
  assert.equal(await ev('document.querySelectorAll(".season-album figure").length'),4);
  await ev(`(()=>{const b=document.querySelector('.season-album');b.closest('details').open=true;
    const play=AudioFX.play;window.heard=[];AudioFX.play=n=>{heard.push(n);return play(n)};
    window.beforeReplay=JSON.stringify(Game.seasonMemories());return true})()`);
  await click('[data-memento="winter"]');
  assert.ok(await ev("heard.filter(n=>n==='snowflight').length===1&&beforeReplay===JSON.stringify(Game.seasonMemories())"),'日记回听不要重复结算');
  await ev("document.querySelector('#modal-close,#modal .modal-x')?.click();true");
  for(const scene of ['forest','cave','sea','atlantis']){
    const zone=scene==='atlantis'?'habitat':scene==='sea'?'sea':'';
    const day=await show(scene,34,730,{zone}),night=await show(scene,34,1340,{zone});
    const value=s=>Number(s.match(/brightness\(([\d.]+)\)/)[1]);
    if(['atlantis','sea'].includes(scene))assert.equal(day,night);
    else assert.ok(value(night)<value(day));
    assert.ok(await ev('!document.querySelector(".air-glow,.air-glint")'));
  }
  // 用命中测试点击分区，不通过 JS 调 click() 绕过透明层。
  const coast=async(art,id,visible)=>{
   for(let i=0;i<50;i++){
    if(await ev(`document.querySelector('#scene-img')?.src.endsWith('${art}.webp')&&!!document.querySelector('#scene-img').naturalWidth&&!!document.querySelector('[data-hotspot=${id}]')===${visible}`))return;
    await sleep(100);
   }
   assert.fail(art+' 与交互点 '+id+' 的状态不一致');
  };
  await ev("Game.newGame('fisher','normal');Game.S().tut=null;Game.S().flags.firstWalkDone=true;Game.markBatchTipSeen();Object.assign(Game.S().buildings,{dock:3,watch:3});Game.addItem('water',3);UI.begin();true");
  await show('sea',11,700,{zone:'sea'});
  await coast('tide-bare','sea_rescue',false);
  await show('sea',12,700,{zone:'sea'});
  await coast('tide-flat','sea_rescue',true);
  const water=await ev("Game.invCount('water')");
  await click('[data-hotspot=sea_rescue]');
  await click('[data-choice="0"]');
  await coast('tide-bare','sea_rescue',false);
  assert.ok(await ev('!!Game.load()&&Game.S().flags.xiaoman&&Game.S().flags.pt_sea_rescue'));
  assert.equal(await ev("Game.invCount('water')"),water-2);
  await ev('delete Game.S().flags.pt_sea_rescue;UI.render();true');
  await coast('tide-bare','sea_rescue',false);
  await click('#zones [data-zone=cove]');
  assert.equal(await ev('Game.S().zone'),'cove');
  assert.ok(await ev('!document.querySelector(".mast-lamp")'));
  await show('sea',13,1340,{zone:'cove'});
  assert.ok(await ev('!!document.querySelector(".mast-lamp")'));
  await show('shore',14,670,{zone:'saltTown'});
  await coast('salt-town','town_info',true);
  await click('#zones [data-zone=ruins]');
  await coast('salt-ruins','ruins_slate',true);
  const slate=await ev("Game.invCount('slate')");
  await click('[data-hotspot=ruins_slate]');
  await click('[data-choice="0"]');
  await coast('salt-vault','ruins_slate',false);
  assert.ok(await ev('!!Game.load()&&Game.S().flags.pt_ruins_slate'));
  assert.equal(await ev("Game.invCount('slate')"),slate+1);
  await click('#zones [data-zone=saltTown]');
  await coast('salt-town','town_info',true);
  await click('#zones [data-zone=ruins]');
  await coast('salt-vault','ruins_slate',false);
  console.log('OK 近海救人、夜灯、分区、石板与重读后的场景状态');
  assert.deepEqual(b.errors,[]);
  console.log('OK 四季拾遗可点、落盘、翻阅，海域亮度稳定，室内外灯光跟随建筑');
  console.log('RESULT:PASS');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
