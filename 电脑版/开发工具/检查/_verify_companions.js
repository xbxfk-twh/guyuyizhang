const assert=require('node:assert/strict');
const {openBrowser,pressElement}=require('../../回归测试/helpers/browser');
async function check(width,height) {
  const b=await openBrowser({width,height,init:"localStorage.setItem('guyuyizhang_language','zh')"});
  const {ev,send,sleep}=b;
  const tap=sel=>pressElement(send,ev,sel);
  const spot=id=>'[data-hotspot="companion-'+id+'"]';
  const action=id=>'[data-pet-action="'+id+'"]';
  const go=async (scene,zone='')=>{
    await ev(`Object.assign(Game.S(),{scene:'${scene}',zone:'${zone}'});UI.render()`);
    await sleep(600);
  };
  async function shot(name) {
    await sleep(450);
    assert.ok(await ev(`Promise.all([...document.querySelectorAll('.companion-portrait,.companion-place img')].map(i=>i.decode())).then(()=>true)`));
    await b.shot('companion-'+name+'-'+width+'.png');
    if (await ev('!!document.querySelector(".companion-portrait")')) {
      assert.ok(await ev(`(()=>{const panel=document.querySelector(".companion-dialog"), art=panel.querySelector("figure"), actions=panel.querySelector("section");
        const box=panel.getBoundingClientRect();
        return box.top>document.querySelector('#top-time').getBoundingClientRect().bottom && box.bottom<=innerHeight-5&&!document.querySelector('#nav-toggle').offsetWidth && art.clientHeight>panel.clientHeight*.95 && art.getBoundingClientRect().right<=actions.getBoundingClientRect().left+1 && actions.scrollWidth<=actions.clientWidth+1;})()`),name+' 立绘和操作分栏');
    }
  }
  try {
    await send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:1});
    await ev(`Game.newGame('hunter','normal');Game.S().tut=null;Game.S().day=10;Game.S().scene='forest';
      Math.random=()=>.99;
      for(const [id,n] of Object.entries({bandage:1,plank:3,thatch:6,rope:1,roastMeat:2}))Game.addItem(id,n,true);
      Game.metaState().adWallet={test:{coins:20}};UI.begin();`);
    await tap(spot('dog'));
    await shot('meet');
    await tap(action('help'));
    assert.ok(await ev('Game.S().companions.dog.helped'));
    await tap('#modal .modal-x');
    await go('camp');
    await tap(spot('nest'));
    await shot('nest');
    await tap(action('build'));
    assert.equal(await ev('Game.S().companions.dog.built'),10);
    assert.equal(await ev('Game.companions.info("dog").action'),"");
    await tap('#modal .modal-x');
    await ev('Game.S().day++;Game.S().tick+=1440');
    await go('forest');
    await tap(spot('dog'));
    await tap(action('join'));
    assert.equal(await ev('Game.S().companions.active'),'dog');
    await go('camp');
    await tap('[data-nav="save"]');await tap('[data-savemenu="starshop"]');
    await shot('shop');
    await tap('[data-starbuy="shadowLamp"]');await tap('[data-choice="0"]');
    assert.ok(await ev('Game.skinOwned("shadowLamp")&&document.querySelector("[data-starbuy=shadowLamp]").disabled'));
    await tap('#modal .modal-x');
    await go('camp');
    await tap(spot('lamp'));
    await tap(action('lamp'));
    assert.ok(await ev('Game.S().companions.lamp'));
    await sleep(1800);await shot('lamp');
    await tap('#modal .modal-x');
    await ev(`Game.S().companions.crab={joined:true,helped:true,built:1};UI.render()`);
    await tap(spot('nest'));
    await shot('roster');
    await tap('[data-resident="crab"]');
    await tap(action('follow'));
    await go('river');
    await tap(spot('search'));
    assert.ok(await ev('Game.S().companions.crab.found.river'));
    await go('camp');
    await tap(spot('nest'));await tap('[data-resident="dog"]');await tap(action('follow'));
    await go('forest');
    await ev(`Game.startFight([{...ENEMIES.boar,spd:Game.combatSpeed(false),hp:220,traits:[]}],true);
      const battle=Game.S().combat;
      CompanionBattle.toggle(Game.S());
      Game.fightAction("move","back");UI.render()`);
    await sleep(600);
    assert.ok(await ev('!document.querySelector(".companion-aid") && !document.querySelector(".buddy-health").hidden'));
    assert.ok(await ev('battle.round===2 && battle.aid?.used===1 && battle.log.at(-1).includes("拦住了对方")'));
    await shot('battle');
    await tap('.battle-auto');
    assert.equal(await ev('document.querySelector(".battle-auto").getAttribute("aria-pressed")'),"true");
    for(let n=0;n<30 && !(await ev("battle.round>2"));n++) await sleep(100);
    assert.ok(await ev("battle.round>2 && battle.aid?.used===1 && Game.S().companions.dog.blocked"));
    assert.deepEqual(b.errors,[]);
    console.log('OK '+width+'×'+height+' 救助、搭窝、接回、购买摆件、随行、寻物、防守援护和自动战斗');
  } catch (error) {
    await b.shot('companion-failure-'+width+'.png');
    console.error(b.errors,await ev('document.querySelector("#modal")?.innerText?.slice(0,180)'));
    throw error;
  } finally {await b.close();}
}
(async()=>{await check(844,390);await check(568,320);console.log('RESULT:PASS');})().catch(e=>{console.error(e);process.exitCode=1;});
