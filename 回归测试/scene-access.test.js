const assert=require('node:assert/strict');
const {openBrowser}=require('./helpers/browser');
const {hostInit,behindCapsule}=require('./helpers/tap-overlay');
async function run(){
 const b=await openBrowser({width:1280,height:720,init:hostInit}),{ev,send,shot,sleep}=b;
 try{
 await ev('window.__tapCovered='+behindCapsule.toString()+';true');
 const pc=await ev("window.GUYU_CHANNEL==='steam'"),tag=pc?'pc':'tap';
 const before=process.argv.includes('--before');
 const full=process.argv.includes('--full');
 const sizes=pc?[[1024,600],[1440,900],[2560,1080]]:[[568,320],[844,390],[740,338]];
 const scenes=await ev("SCENES.flatMap(s=>s.zones?Object.keys(s.zones).map(z=>[s.id,z]):[[s.id,'']])");
 await ev("Game.newGame('hunter','normal');Game.markBatchTipSeen();Game.S().tut=null;UI.begin();true");
 await sleep(410);await ev("document.querySelector('#modal .modal-x')?.click();true");
 await ev("Object.assign(Game.S(),{day:54,companions:{},weather:'sun'});Object.assign(Game.S().flags,{cupTracks:true});Object.assign(Game.S().buildings,{house:3,watch:3,wall:2,storage:2,dock:2,farm:1});true");
 // 逐个覆盖交换机的六个地点，不依赖测试恰好抽到某个岛区。
 const rolls=await ev(`(()=>{
   const s=Game.S(),was=s.scene,run=s._runId,seeds={};
   s.scene='atlantis';
   try{
     for(let i=0;i<256;i++){
       s._runId='survey-'+i;
       const state=Game.lotteryState();
       seeds[state.active?state.zone:'off']=s._runId;
     }
   }finally{s.scene=was;s._runId=run;}
   return seeds;
 })()`);
 assert.deepEqual(Object.keys(rolls).sort(),['city','coral','coralForest','off','pearlCave','shipwreck','trench']);
 const discoveries=[
 ...['hunter','woodcutter','herbalist','beekeeper','linghui','smith','fisher','trainer'].map(role=>
  [['smith','fisher','trainer'].includes(role)?'river':'forest','',role]),
 ...['shipwreck','ch3Lane','ch3Lantern'].map(zone=>['atlantis',zone,'hunter'])
 ];
 const problems=[];let sum=0;
 for(const [width,height] of (full?sizes:sizes.slice(0,1))){
 await send('Emulation.setDeviceMetricsOverride',{width,height,mobile:!pc,deviceScaleFactor:1});
 for(const lang of ['zh','en']){
 await ev('Locale.set("'+lang+'")');
 for(const [scene,zone,role] of [...scenes,...discoveries]){
   const id=(zone||scene)+(role?'-'+role:'');
   const data=role?{identity:role,fieldwork:{role:{kind:role},hold:true,log:true},chapter3:{plans:true,patrolPack:true}}:{identity:'hunter',fieldwork:{},chapter3:{}};
   if(role&&zone)await ev('Game.S().flags.storyClue_patrol=1');
   await ev('Object.assign(Game.S(),'+JSON.stringify({scene,zone,_runId:rolls[zone]||rolls.off,...data})+');UI.render();true');
   if(rolls[zone])assert.ok(await ev("!!document.querySelector('[data-hotspot=lottery]')?.offsetWidth"),'交换机 '+id);
   if(role) assert.ok(await ev("document.querySelector('.field-site')?.clientWidth>0"),id);
   await ev('Promise.all([...document.querySelectorAll("#scene-img,#hotspots img")].map(i=>i.decode().catch(()=>null))).then(()=>true)');
   await sleep(150);
   const result=await ev('('+function(){
    const layer=document.querySelector('#hotspots'),stage=document.querySelector('#scene-wrap');
    if(!layer||!stage) return {count:0,issues:[]};
    const bounds=stage.getBoundingClientRect(),box=layer.getBoundingClientRect(),issues=[];
    const title=document.querySelector('#scene-name'),dots=title?.querySelector('.name-danger');
    if(title?.offsetWidth){
      if(title.scrollWidth>title.clientWidth+1||title.scrollHeight>title.clientHeight+1)issues.push('scene title clipped');
      if(dots){
        const d=dots.getBoundingClientRect(),r=title.getBoundingClientRect();
        if(d.x<r.x||d.right>r.right+1||d.width<5*dots.textContent.length)issues.push('danger level clipped');
      }
    }
    const els=[...layer.querySelectorAll('.hotspot')].filter(e=>!!e.offsetWidth);
    const entries=els.map(el=>({el,id:el.dataset.hotspot,r:el.querySelector('.hot-label').getBoundingClientRect()}));
    for(const [i,{el,id,r}] of entries.entries()){
      const x=(r.left+r.right)/2,y=(r.top+r.bottom)/2;
      if (window.__tapCovered(r))issues.push(id+' behind Tap');
      if (r.left<bounds.left-1||r.right>bounds.right+1) issues.push(id+' edge');
      if(y>=bounds.top&&y<bounds.bottom&&!el.contains(document.elementFromPoint(x,y))){
        const blocker=document.elementFromPoint(x,y);
        issues.push(id+' behind '+(blocker?.closest('.hotspot')?.dataset.hotspot||blocker?.id||blocker?.className||'hud'));
      }
      if(y<box.top||y>box.bottom) issues.push(id+' outside');
      for(const other of entries.slice(i+1)){
        const t=other.r;
        if(r.left<t.right-1&&r.right>t.left+1&&r.top<t.bottom-1&&r.bottom>t.top+1)issues.push(id+' & '+other.id);
      }
    }
    return {count:entries.length,issues};
   }.toString()+')()');
   sum+=result.count;
   if(result.issues.length)problems.push([width,lang,id,...result.issues]);
   if((result.issues.length&&width===sizes[0][0])||id==='coral'||id==='forest')await shot([tag,'survey',width,lang,id,before?'before':'after'].join('-')+'.png');
 }
 }
 }
 console.log('checked',sum,'in',scenes.length,'places');
 console.log(problems.map(p=>p.join(' ')).join('\n'));
 assert.ok(sum>30);assert.deepEqual(b.errors,[]);
 if(!before)assert.deepEqual(problems,[]);
 console.log('RESULT:PASS');
 }finally{await b.close();}
}
run().catch(e=>{console.error(e);process.exitCode=1;});