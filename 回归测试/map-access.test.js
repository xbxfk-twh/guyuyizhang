const assert=require('node:assert/strict');
const {openBrowser}=require('./helpers/browser');
const {hostInit,behindCapsule}=require('./helpers/tap-overlay');
(async()=>{
 const b=await openBrowser({width:1280,height:720,init:hostInit}),{ev,send,shot,sleep}=b;
 await ev('window.__tapCovered='+behindCapsule.toString()+';true');
 const pc=await ev("window.GUYU_CHANNEL==='steam'"),tag=pc?'pc':'tap';
 const before=process.argv.includes('--before'),full=before||process.argv.includes('--full');
 const sizes=pc?[[1024,600],[1280,720],[1440,900],[2560,1080]]:[[568,320],[667,375],[844,390],[896,414]];
 const inspect=()=>{
  const rect=e=>e.getBoundingClientRect(),area=rect(document.querySelector('#map-wrap'));
  const name=n=>n.closest('.map-arrow')?.dataset.scene||n.closest('.map-arrow')?.dataset.zone||n.id||n.className;
  const nodes=[...document.querySelectorAll('#map-caption,#btn-rest,#btn-rest-h,#nav-toggle,#objective.recipe-goal,.map-arrow .arrow-label')].filter(e=>{
   const r=rect(e);return r.width&&r.height&&r.bottom>area.top+2&&r.y<area.bottom-2;
  });
  const issues=[];
  for(const [i,el] of nodes.entries()){
   const a=rect(el), x=a.x+a.width/2,y=a.y+a.height/2;
   if(y>=area.y+2&&y<=area.bottom-2){
    if(window.__tapCovered(a))issues.push(name(el)+' behind Tap');
    if(a.x<-1||a.right>innerWidth+1)issues.push(name(el)+' edge');
    const other=document.elementFromPoint(x,y);
    if(el.closest('.map-arrow')&&!el.closest('.map-arrow').contains(other))issues.push(name(el)+' blocked by '+(other?name(other):'-'));
   }
   for(const n of nodes.slice(i+1)){
    const c=rect(n);
    if(Math.min(a.right,c.right)-Math.max(a.x,c.x)>1&&Math.min(a.bottom,c.bottom)-Math.max(a.y,c.y)>1)
     issues.push(name(el)+' & '+name(n));
   }
  }
  return {issues,count:nodes.length};
 };
 try{
  await ev("Game.newGame('hunter','normal');Game.markBatchTipSeen();Object.assign(Game.S(),{tut:null,day:12,fieldwork:{role:{kind:'hunter',due:10}}});UI.begin();true");
  await sleep(490);await ev("document.querySelector('#modal.open .modal-x')?.click();document.querySelector('[data-nav=map]').click();true");
  await sleep(480);
  const errors=[];let sum=0;
  if(!before){
   const marker=()=>ev("document.querySelector('.map-arrow[data-scene=forest]')?.dataset.trailHint||''");
   for(const [day,dog,word] of [[9,null,''],[10,null,'绷带'],[10,{helped:true},''],[10,{helped:true,built:10},''],[11,{helped:true,built:10},'接豁耳犬回家'],[11,{helped:true,built:10,joined:true},'']]){
    await ev('Object.assign(Game.S(),'+JSON.stringify({day,companions:dog?{dog}:{}})+');UI.render();true');
    await sleep(160);const trace=await marker();
    if(word)assert.ok(trace.includes(word),word+' at '+day+' '+trace);
    else assert.equal(trace,'','No sign before discovery, when waiting or after join');
   }
   await ev("Object.assign(Game.S(),{day:12,companions:{}});UI.render();true");
  }
  for(const [width,height] of full?sizes:sizes.slice(0,1)){
   await send('Emulation.setDeviceMetricsOverride',{width,height,mobile:!pc,deviceScaleFactor:1});
   for(const lang of ['zh','en']){
    if(pc) await ev('document.documentElement.style.setProperty("--pc-text","1.3");true');
    assert.ok(await ev('Locale.set("'+lang+'")'));
    assert.equal(await ev('Locale.current()'),lang);
    for(const [scene,zone] of [['forest',''],['camp',''],['atlantis','shipwreck'],['atlantis','ch3Lane']]){
     await ev('Object.assign(Game.S(),'+JSON.stringify({scene,zone,chapter3:{plans:true,patrolPack:true},atlantis:{unlocked:true}})+');Game.S().flags.storyClue_patrol=1;UI.render();true');
     await ev("document.querySelector('#map-img').decode().catch(()=>null).then(()=>true)");
     await sleep(410);
     if(!before&&zone==='ch3Lane'&&lang==='en')
      assert.match(await ev("document.querySelector('[data-zone=ch3Well] .arrow-label').textContent"),/Main Well/);
     for(const dy of [0,-1200,2400]){
      if(dy){
       await ev("document.querySelector('#map-wrap').dispatchEvent(new WheelEvent('wheel',{deltaY:"+dy+"}));true");
       await sleep(245);
      }
      const {issues,count}=await ev('('+inspect.toString()+')()');sum+=count;
      if(issues.length)errors.push([width,lang,zone||scene,dy,...issues].join(' '));
      if(width===sizes[0][0]&&((dy===0&&(scene==='forest'||zone==='ch3Lane'))||issues.length))
       await shot([tag,'map',lang,zone||scene,before?'before':'after',...(dy?[dy]:[])].join('-')+'.png');
     }
     if(!before&&scene==='camp'){
      const hint=await ev("document.querySelector('.map-arrow[data-scene=forest]').dataset.trailHint");
      assert.ok(hint.includes(lang==='zh'?'绷带':'bandage'),hint);
     }
    }
   }
  }
  console.log('map labels checked',sum,'problems',errors.length);console.log(errors.slice(0,18).join('\n'));
  assert.ok(sum>30);assert.deepEqual(b.errors,[]);
  if(!before)assert.deepEqual(errors,[]);
  console.log('RESULT:PASS');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1});