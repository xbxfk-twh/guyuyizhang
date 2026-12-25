const assert=require('node:assert/strict');
const {openBrowser,pressElement}=require('../../回归测试/helpers/browser');

async function walk() {
  const b=await openBrowser({width:720,height:330,init:"localStorage.setItem('guyuyizhang_language','zh')"});
  const {ev,send,sleep}=b;
  const tap=sel=>pressElement(send,ev,sel);
  const spot=id=>'[data-hotspot="companion-'+id+'"]';
  const visit=async (scene,zone='',patch='')=>{
    await ev(`Object.assign(Game.S(),{scene:'${scene}',zone:'${zone}'});${patch};UI.render()`);
    await sleep(400);
    await ev('document.querySelector("#scene-img").decode()');
    await b.shot('companion-place-'+(zone||scene)+'.png');
    const missed=await ev(`[...document.querySelectorAll('.companion-place')].filter(e=>{
      const p=e.getBoundingClientRect(), area=document.querySelector('#scene-wrap').getBoundingClientRect();
      const label=e.querySelector('.hot-label').getBoundingClientRect();
      return !e.contains(document.elementFromPoint(p.x+p.width/2,p.y+p.height/2)) || p.top<area.top-1 || label.bottom>area.bottom+1;
    }).map(e=>e.dataset.hotspot)`);
    assert.deepEqual(missed,[],scene+' '+zone+' 热点互相遮挡');
  };
  try {
    await send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:1});
    await ev(`document.documentElement.dataset.tapHost='';Game.newGame('hunter','normal');Game.S().tut=null;Game.S().day=50;
      Math.random=()=>.99;Game.metaState().skins={shadowLamp:1};
      Game.S().flags.ended_C=1;Game.S().atlantis={camp:{furniture:{},buildings:{}},unlocked:1,visited:1};
      Game.S().chapter3={garden:true,lanternGate:true,pumpGate:true,plans:true,outerSeen:true};
      Game.S().companions={dog:{built:1,joined:true,helped:true},lamp:true,active:'dog'};UI.begin()`);
    for(let n=0;n<100&&await ev("!!document.querySelector('#loading')");n++)await sleep(100);
    await visit('camp');
    await visit('river','','Game.doPoint(Game.pointsOf().find(p=>p.id==="river_reeds"))');
    await tap(spot('crab'));
    await b.shot('companion-crab.png');
    await tap('.modal-x');
    for(const [zone,id] of [['coral','cuttle'],['ch3Garden','shrew']]) {
      await visit('atlantis',zone);
      await tap(spot(id));
      await b.shot('companion-'+id+'.png');
      await tap('.modal-x');
    }
    await visit('atlantis','habitat');
    await visit('atlantis','ch3Camp',`for (const id of ['shrew','crab','cuttle']) Game.S().companions[id]={joined:true,built:1,helped:true};
      Game.S().companions.active='shrew'`);
    await tap(spot('nest'));
    await b.shot('companion-tracking.png');
    assert.ok(await ev('document.querySelector(".companion-dialog .modal-x").getBoundingClientRect().right < innerWidth-100'));
    await tap('[data-scent=refugeMoss]');
    await tap('.modal-x');
    await visit('atlantis','ch3Garden');
    assert.ok(await ev('!!document.querySelector("[data-hotspot=rp_moss].scent-trail")'));
    await visit('atlantis','ch3Lantern',`Object.assign(Game.S().companions.shrew,{alt:true,found:{refugeMoss:true,herb:true}})`);
    await visit('atlantis','ch3Pumps');
    await visit('atlantis','ch3West',`Game.S().companions.active='crab'`);
    await visit('bamboo');
    await visit('shore','saltTown',`Object.assign(Game.S().chapter3,{outcome:"leave",arrived:true})`);
    await tap(spot('lamp'));
    await b.shot('companion-shadows.png');
    await tap('.modal-x');
    await tap(spot('nest'));
    await ev('Locale.set("en")');
    await sleep(650);
    await b.shot('companion-english.png');
    const txt=await ev('document.querySelector(".companion-dialog").innerText');
    assert.doesNotMatch(txt,/[\u3400-\u9fff]/);
    assert.deepEqual(b.errors,[]);
    console.log('OK 孤岛、海底、聚落、盐镇热点和伙伴操作，切换语言');
  } catch(err) {
    console.error(b.errors);
    throw err;
  } finally {await b.close();}
}
walk().then(()=>console.log('RESULT:PASS')).catch(e=>{console.error(e);process.exitCode=1;});
