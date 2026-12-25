const assert = require('node:assert/strict');
const {openBrowser, pressElement} = require('../../回归测试/helpers/browser');

let count=0;
async function visit(width,height) {
  const browser=await openBrowser({width,height,init:"localStorage.setItem('guyuyizhang_language','zh');localStorage.setItem('guyuyizhang_animSpeed','3')"});
  const {ev,send,sleep}=browser;
  const tap=selector=>pressElement(send,ev,selector);
  const spot=id=>tap('[data-hotspot="'+id+'"]');
  async function wait(expression) {
    for(let n=0;n<120;n++){
      if(await ev(expression))return;
      await sleep(85);
    }
    throw Error('等待超时 '+width+' '+expression);
  }
  async function check(label,expression) {
    assert.ok(await ev(expression),label+' '+width);
    console.log('OK '+width+' '+label);
    count++;
  }
  async function scene(zone,image) {
    await wait(`Game.S().zone==='${zone}'&&document.querySelector('#scene-img')?.src.endsWith('/${image}.webp')`);
    await ev("document.querySelector('#scene-img').decode()");
    await browser.shot('refuge-'+image+'-'+width+'.png');
  }
  try {
    await send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:1});
    await ev(`Game.newGame('fisher','normal');
      const s=Game.S();s.scene='atlantis';s.zone='ch3Camp';s.tut=null;s.flags.storyClue_patrol=true;
      Object.assign(s.stats,{stamina:26,hp:58,spirit:82,hunger:100,thirst:100});
      Game.addItem('bpBlack',1,true);Game.addItem('blackingot',2,true);Game.addItem('wood',2,true);UI.begin();`);
    await spot('refugeHousing');
    await scene('ch3Lane','residential-lane');
    await check('巷子里可走进两户人家和工坊',`['refugeLiangHome','refugeKeeperHome','refugeZhouShop'].every(id=>!!document.querySelector('[data-hotspot='+id+']'))`);
    await spot('refugeLiangHome');
    await scene('ch3Liang','liang-home');
    await spot('refugeGuestBed');
    await check('梁婶家打开借宿面板，可小睡或留宿',`document.querySelector('#modal .modal-title').textContent.includes('梁婶家')&&
      document.querySelectorAll('[data-sleep]').length===2&&!!document.querySelector('[data-sleep=normal]')`);
    await browser.shot('refuge-lodging-'+width+'.png');
    const tick=await ev('Game.S().tick');
    const stamina=await ev('Game.S().stats.stamina');
    await tap('[data-sleep=normal]');
    await wait('Game.S().tick>='+ (tick+480));
    await check('留宿结算了时间和体力，人在原屋',`Game.S().zone==='ch3Liang'&&Game.S().stats.stamina>${stamina}`);
    await spot('refugeLeaveHouse');
    await wait("Game.S().zone==='ch3Lane'");
    await spot('refugeKeeperHome');
    await scene('ch3Keeper','keeper-home');
    await spot('refugeGuestBed');
    await check('守灯人家有独立场景和对应床位',`document.querySelector('#modal .modal-title').textContent.includes('守灯人家')&&Game.refugeBed().bed==='bed3'`);
    await tap('#modal .modal-x');
    await tap('[data-nav=map]');
    await wait("!!document.querySelector('.refuge-pin.here[data-zone=ch3Lane]')");
    await tap('.refuge-pin.here[data-zone=ch3Lane]');
    await wait("Game.S().zone==='ch3Lane'");
    await spot('refugeZhouShop');
    await scene('ch3Zhou','zhou-workshop');
    await spot('refugeBorrowBench');
    await check('周砚的工作台展示可制作的三级配方',`document.querySelector('[data-station=work1].active')?.textContent.includes('高级工作台')&&
      !!document.querySelector('[data-recipe=r_pickblack]:not(.lockedb)')`);
    await tap('[data-craftgroup=tool]');
    await ev("document.querySelector('[data-recipe=r_pickblack]').scrollIntoView({block:'center',behavior:'instant'})");
    await sleep(3500);
    await browser.shot('refuge-borrowed-workbench-'+width+'.png');
    await tap('[data-recipe=r_pickblack]');
    await wait("Game.invCount('pickBlack')===1");
    await check('消耗两份玄铁锭并制成玄铁镐，个人营地没有新增工作台',
      "Game.invCount('blackingot')===0&&!Game.S().furniture.wb3");
    assert.deepEqual(browser.errors,[]);
  } catch(error) {
    await browser.shot('refuge-homes-failure-'+width+'.png');
    console.error(await ev("({zone:Game.S().zone,modal:document.querySelector('#modal.open')?.innerText.slice(0,300)})"));
    console.error(browser.errors.slice(-4));
    throw error;
  } finally {await browser.close();}
}

(async()=>{
  await visit(568,320);
  await visit(844,390);
  console.log('通过 '+count+' 项，失败 0 项\nRESULT:PASS');
})().catch(error=>{console.error(error);console.log('RESULT:FAIL');process.exitCode=1;});

