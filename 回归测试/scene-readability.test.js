/* Actual event targets, not just point coordinates. Use disposable profiles only. */
const assert=require('node:assert/strict');
const {openBrowser,pressElement}=require('./helpers/browser');
const before=process.argv.includes('--before');
const overlap=(a,b,pad=0)=>a.x<b.x+b.w+pad&&b.x<a.x+a.w+pad&&a.y<b.y+b.h+pad&&b.y<a.y+a.h+pad;
async function run(){
 const b=await openBrowser({width:1440,height:900,init:require('./helpers/tap-overlay').hostInit});
 const {ev,send,shot,sleep}=b;
 try{
 const pc=await ev('window.GUYU_CHANNEL==="steam"'),t=pc?'pc':'tap';
 const sizes=pc?[[1440,900],[1024,600],[1280,720],[1920,1080],[2560,1080]]:[[844,390],[568,320],[667,375],[915,412]];
 const pose=async(scene='river',zone='',day=4,pets={crab:{helped:true}})=>{
   await ev('Object.assign(Game.S(),'+JSON.stringify({scene,zone,day,companions:pets})+');Game.S().flags.cupTracks=true;UI.render();true');
   await sleep(105);await ev('Promise.all([...document.images].map(i=>i.decode().catch(()=>null))).then(()=>true)');await sleep(320);
 };
 await sleep(450);
 await ev("Game.newGame('hunter','normal');Game.markBatchTipSeen();Game.S().tut=null;UI.begin();true");
 await sleep(450);await ev("document.querySelector('#modal .modal-x')?.click();true");
 await pose();
 const boxes=()=>ev('('+function(){
    const rect=n=>{const r=n.getBoundingClientRect();return {x:Math.round(r.x),y:Math.round(r.y),w:Math.round(r.width),h:Math.round(r.height)}};
    return [...document.querySelectorAll('#hotspots .hotspot')].map(n=>{
     const l=n.querySelector('.hot-label'),r=rect(l),c=n.classList.contains('companion-place');
     return {id:n.dataset.hotspot,pet:c,area:rect(n),label:r,ok:n.contains(document.elementFromPoint(r.x+r.w*.5,r.y+r.h*.5))};
    });
 }.toString()+')()');
 const issues=[];
 async function inspect(w,scene,verbose=false){
  const data=await boxes();
  if(verbose)console.log(w,scene,data.map(d=>[d.id,d.area.x,d.area.y,d.area.w,d.area.h,d.ok?'Y':'X'].join(' ')).join(' | '));
  for(const pet of data.filter(d=>d.pet)){
   for(const n of data){
    if(n===pet)continue;
    if([pet.area,pet.label].some(a=>[n.area,n.label].some(b=>overlap(a,b,1))))issues.push([w,scene,pet.id,n.id]);
   }
   if(!pet.ok)issues.push([w,scene,pet.id,'not-clickable']);
  }
  return data;
 }
 for(const [w,h] of sizes){
  await send('Emulation.setDeviceMetricsOverride',{width:w,height:h,mobile:!pc,deviceScaleFactor:1});await sleep(480);
  await pose();
  const data=await inspect(w,'river',w===sizes[0][0]);
  if(!before)assert.ok(await ev(`(()=>{
    const art=document.querySelector('#scene-img'), img=art.getBoundingClientRect(),
      view=document.querySelector('#scene-wrap'), spots=document.querySelector('#hotspots').getBoundingClientRect();
    return img.height>=view.clientHeight-1 && Math.abs(img.width/img.height-art.naturalWidth/art.naturalHeight)<.002
      && Math.abs(spots.left-img.left)<1&&Math.abs(spots.width-img.width)<1;
  })()`),'River art and controls must fill and align at '+w);
  for(const id of ['river_water','river_clay','companion-crab'])if(!data.some(d=>d.id===id&&d.ok))issues.push([w,'river',id,'blocked']);
  const dest=t+'-river-'+w+'-'+(before?'before':'after');
  if(w===sizes[0][0]||w===sizes[1][0]||w===1920)await shot(dest+'.png');
  await ev("Game.addItem('clay',3,true);true");await sleep(120);
  const gain=await ev('('+function(){
   const c=document.querySelector('.item-gain-flight');if(!c)return null;
   const a=c.getAnimations()[0],d=a.effect.getTiming().duration;a.pause();a.currentTime=d*.35;
   const i=c.querySelector('.item-icon');
   return {d,font:parseFloat(getComputedStyle(c.querySelector('b')).fontSize),size:i.offsetWidth,txt:c.textContent};
  }.toString()+')()');
  console.log(w,gain);
  if(w===sizes[0][0]||w===sizes[1][0]||w===1920)await shot(dest+'-gain.png');
  await ev("document.querySelectorAll('.item-gain-flight').forEach(c=>c.getAnimations().forEach(a=>a.finish()));true");
  if(!before){
   assert.ok(gain&&gain.txt.includes('×3'));assert.ok(gain.d>=(pc?1050:800));
   assert.ok(gain.font>=(pc?21:16));assert.ok(gain.size>=(pc?60:40));
  }
  if(w===sizes[0][0]||w===sizes[1][0]){
   for(const [scene,zone,companions] of [
     ['forest','',{}],['camp','',{crab:{helped:true}}],['atlantis','coral',{}],
     ['atlantis','habitat',{cuttle:{helped:true}}],['atlantis','ch3Garden',{}],
     ['atlantis','ch3Camp',{shrew:{helped:true}}],['bamboo','',{active:'crab',crab:{joined:true}}]
   ]){await pose(scene,zone,zone?.startsWith('ch3')?50:zone?30:10,companions);await inspect(w,zone||scene,before&&w===sizes[1][0]);
    if(!before && (scene==='camp'||scene==='forest')){
     const frames=await ev(`(async()=>{
      function locate(){
       const actor=document.querySelector('#hotspots .companion-place');
       const r=actor.querySelector('.hot-label').getBoundingClientRect();
       return {x:r.left,y:r.top,hit:actor.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))};
      }
      const settled=locate();
      UI.render();
      const immediate=locate();
      await new Promise(requestAnimationFrame);
      return [settled,immediate,locate()];
     })()`);
     assert.ok(frames.every(r=>r.hit&&Math.abs(r.x-frames[0].x)<1&&Math.abs(r.y-frames[0].y)<1),
       w+' '+scene+' companion moved during redraw '+JSON.stringify(frames));
    }
    if(w===sizes[0][0])await shot(t+'-ground-'+(zone||scene)+(before?'-before':'-after')+'.png');}
  }
 }
  if(!before){
  const cases=[['crab','river','',3],['dog','forest','',10],['cuttle','atlantis','coral',30],['shrew','atlantis','ch3Garden',50]];
  for(const [id,scene,zone,first] of cases){
   const sel='[data-hotspot="companion-'+id+'"]';
   await pose(scene,zone,first-1,{});
   assert.equal(await ev('!!document.querySelector('+JSON.stringify(sel)+')'),false,id+' unlocked early');
   await pose(scene,zone,first,{});
   const data=await inspect(sizes.at(-1)[0],zone||scene);
   assert.ok(data.some(n=>n.id==='companion-'+id&&n.ok),id+' not clickable');
   await pressElement(send,ev,sel,{touch:!pc});await sleep(350);
   assert.ok(await ev("!!document.querySelector('.companion-dialog')"),id+' panel');
   await pressElement(send,ev,'#modal .modal-x',{touch:!pc});await sleep(300);
  }
  // Completing a rescue or building a nest updates the open page. Check before
  // the old one-second overlay could time out, while a player would be reading.
  await send('Emulation.setDeviceMetricsOverride',{width:sizes[0][0],height:sizes[0][1],mobile:!pc,deviceScaleFactor:1});
  await ev("Object.assign(Game.S().inv,{flint:1,clay:6,thatch:6,stone:4,roastFish:1});true");
  await pose('river','',3,{});
  const step=async target=>{
   await pressElement(send,ev,target,{touch:!pc});await sleep(200);
  };
  const checkStep=async(action,expected)=>{
   await step('[data-pet-action='+action+']');
   const info=await ev(`[document.querySelector('.companion-dialog section')?.innerText,!!document.querySelector('#center-toast.show')]`);
   assert.ok(info[0]?.includes(expected)&&info[0]?.includes('河畔')&&info[0]?.includes('烤鱼'),JSON.stringify(info));
   assert.equal(info[1],false,'duplicate message covers '+action);
   assert.ok(await ev("getComputedStyle(document.querySelector('#hud-bottomright')).visibility==='hidden'&&getComputedStyle(document.querySelector('#scene-img')).visibility==='visible'"));
   await shot(t+'-step-'+action+'.png');
   await step('#modal .modal-x');
  };
  await step('[data-hotspot=companion-crab]');
  await checkStep('help','伙伴窝');
  assert.ok(await ev('Game.S().companions.crab.helped'));
  await ev("Game.S().scene='camp';UI.render();true");await sleep(520);
  await step('[data-hotspot=companion-nest]');
  await checkStep('build','明天去接它');
  assert.equal(await ev('Game.S().companions.crab.built'),3);
  await pose('atlantis','ch3Garden',50,{});
  await send('Emulation.setDeviceMetricsOverride',{width:sizes.at(-1)[0],height:sizes.at(-1)[1],mobile:!pc,deviceScaleFactor:1});
  await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
  await ev("Game.addItem('clay',3,true);Game.addItem('wood',2,true);Game.addItem('clay',4,true);true");
  await sleep(160);
  const pop=await ev('('+function(){
   return [...document.querySelectorAll('.item-gain-flight')].map(e=>{
    const a=e.getAnimations()[0];a.pause();a.currentTime=300;
    const r=e.getBoundingClientRect();
    return {n:e.querySelector('b').textContent,x:r.x,y:r.y,w:r.width,h:r.height,still:a.effect.getKeyframes().every(f=>!f.transform||f.transform==='none')};
   });
  }.toString()+')()');
  assert.deepEqual(pop.map(p=>p.n),['×7','×2']);assert.ok(pop.every(p=>p.still));assert.equal(overlap(...pop),false);
  await pressElement(send,ev,'#nav [data-nav="equip"]',{touch:!pc});await sleep(180);
  assert.equal(await ev('!!document.querySelector("#modal.open [data-player-panel]")'),true,'gear opens');
  assert.equal(await ev('document.querySelectorAll(".item-gain-flight").length'),0,'scene gains dismissed on opening gear');
  await ev("Game.addItem('stone',1,true);true");await sleep(140);
  assert.equal(await ev('document.querySelector(".item-gain-flight b")?.textContent'),'×1','fresh gains still appear');
  await pressElement(send,ev,'#modal .modal-x',{touch:!pc});await sleep(300);
  await send('Emulation.setEmulatedMedia',{features:[]});
  await ev("Locale.set('en')");
  await send('Emulation.setDeviceMetricsOverride',{width:sizes[1][0],height:sizes[1][1],mobile:!pc,deviceScaleFactor:1});
  for(const [id,scene,zone,day] of cases){
   await pose(scene,zone,day,{});
   const found=await inspect(sizes[1][0],'en-'+(zone||scene),true);
   assert.ok(found.some(n=>n.id==='companion-'+id&&n.ok));
  }
  await shot(t+'-garden-en.png');
  await ev("Locale.set('zh')");
  // 镜头在树冠时刷新、换语言、改尺寸，再拖回地面。犬必须始终站在同一段小路。
  const w=pc?1920:915,h=pc?850:412;
  const resize=async(width,height)=>{
    await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:!pc});
    await sleep(380);
  };
  const scroll=async dy=>{
    await send('Input.dispatchMouseEvent',{type:'mouseWheel',x:Math.round(w*.48),y:Math.round(h*.5),deltaX:0,deltaY:pc?-dy:dy});
    await sleep(300);
  };
  const feet=async step=>{
    await sleep(160);
    const sample=await ev('('+function(){
      const tree=document.querySelector('#scene-img').getBoundingClientRect();
      const art=document.querySelector('[data-hotspot=companion-dog] img').getBoundingClientRect();
      const bar=document.querySelector('#topbar').getBoundingClientRect();
      const badges=[...document.querySelectorAll('#status-badges .badge')];
      return {x:(art.left+art.width/2-tree.left)/tree.width,y:(art.bottom-tree.top)/tree.height,top:tree.top,
        singleRow:badges.length>=2&&badges.every(b=>{
          const r=b.getBoundingClientRect();
          return r.width>0&&r.top>=bar.top-1&&r.bottom<=bar.bottom+1&&b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
        })};
    }.toString()+')()');
    assert.ok(Math.abs(sample.x-.75)<.006&&Math.abs(sample.y-.91)<.008,step+' dog feet '+JSON.stringify(sample));
    assert.ok(sample.singleRow,step+' status buttons must remain in the top bar');
    return sample.top;
  };
  await resize(w,h);await pose('forest','',10,{});
  const origin=await feet('open');await scroll(1200);
  const canopy=await feet('canopy');
  assert.ok(canopy-origin>100,'The camera must actually pan to the canopy');
  await ev('UI.render();true');await feet('redraw');
  await ev("Locale.set('en');UI.render();true");await feet('English');
  await resize(w-22,h-4);await feet('resize');
  await scroll(-1800);assert.ok(canopy-await feet('return')>100);
  await shot(t+'-forest-pan-en.png');
  assert.ok((await boxes()).some(s=>s.id==='companion-dog'&&s.ok),'dog hit target after panning');
  // A frozen panel will not trigger the usual clock redraw. Resize alone must reflow the HUD.
  await ev("Game.S().weather='sun';UI.render();true");
  for(const [width,height] of [[1366,768],[568,320],[740,360],[1024,576],[w-22,h-4]]){
    await resize(width,height);
    const bar=await ev("(()=>{const stats=document.querySelector('#topstats'), badges=document.querySelector('#status-badges');return [badges.children.length,stats.scrollWidth-stats.clientWidth,[...stats.querySelectorAll('.stat-num')].every(n=>n.scrollWidth<=n.clientWidth+1)]})()");
    assert.equal(bar[0],width>=900?3:2,'reflow status shortcuts '+width);
    assert.ok(bar[1]<=1&&bar[2],width+' normal English HUD clipped '+JSON.stringify(bar));
  }
  // 容量很大、处于雷暴和感染状态时，打开暂停中的小窗也必须能看全顶栏。
  await ev(`(()=>{
    const s=Game.S();
    Object.assign(s,{day:1288,scene:'camp',weather:'storm',capacity:10000,inv:{wood:5044,stone:99,clay:96,honey:100}});
    Object.assign(s.statuses,{bleed:0,poison:0,infection:2});s.stats.spirit=10;
    UI.render();
  })();true`);
  await sleep(340);
  await ev("document.querySelector('[data-buff-info=all]').click();true");
  await sleep(260);
  assert.match(await ev("document.querySelector('#modal.open').innerText"),/Severe infection: −4 HP per hour/);
  for(const [width,height] of pc?[[900,520],[1024,600],[1920,1080]]:[[568,320],[667,375],[915,412]]){
    await resize(width,height);
    const metrics=await ev(`(()=>{
      const q=s=>document.querySelector(s),stats=q('#topstats'),cap=q('#cap');
      return {overflow:stats.scrollWidth-stats.clientWidth,cut:cap.getBoundingClientRect().right-stats.getBoundingClientRect().right,
        parts:q('#topbar').textContent,weather:q('#top-weather').title,
        stats:stats.querySelectorAll('.stat-num').length};
    })()`);
    assert.ok(metrics.overflow<=1&&metrics.cut<=1,width+' storm HUD '+JSON.stringify(metrics));
    assert.equal(metrics.stats,6);
    assert.equal(metrics.weather,'Thunderstorm');
    assert.match(metrics.parts,/Infection II/);
    assert.match(metrics.parts,/\/10000/);
    assert.doesNotMatch(metrics.parts,/[\u3400-\u9fff]/);
    if(width===(pc?900:568))await shot(t+'-storm-status-en.png');
  }
  await ev("document.querySelector('#modal.open .modal-x').click();true");
  await sleep(250);
  await ev("Locale.set('zh');UI.render();true");
  console.log(t,'forest pan, redraw, language, resize, return OK');

 }
 console.log('issues',JSON.stringify(issues));
 if(!before){
  assert.deepEqual(issues,[]);
  await pose();await pressElement(send,ev,'[data-hotspot="companion-crab"]',{touch:!pc});await sleep(420);
  assert.ok(await ev("!!document.querySelector('.companion-dialog')"));
 }
 assert.deepEqual(b.errors,[]);
 console.log('RESULT:PASS');
 }catch(e){await shot('readability-fail.png');throw e;}finally{await b.close();}
}
run().catch(e=>{console.error(e);process.exitCode=1});
