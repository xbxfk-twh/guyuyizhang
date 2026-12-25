const assert = require('node:assert/strict');
const {openBrowser, pressElement} = require('../../回归测试/helpers/browser');
async function verify(kind,width,height) {
  const browser=await openBrowser({width,height,init:"localStorage.setItem('guyuyizhang_language','zh')"});
  const {ev,send,sleep}=browser;
  const tap=selector=>pressElement(send,ev,selector);
  try {
    await ev(`Game.newGame('fisher','normal');const s=Game.S();s.tut=null;s.scene='camp';s.buildings.house=1;
      s.furniture.grindstone=true;Game.addItem('spear',2,true);Game.equip('spear');
      s.toolDurs.spear=[3,1];s.equipIdx.weapon=1;s.dur.spear=1;
      Game.addItem('flint',4,true);Game.addItem('stone',6,true);UI.begin()`);
    await sleep(2600);
    if(kind==='craft'){
      await tap('[data-nav=craft]');await tap('[data-station=grind]');
    } else {
      await ev("[...document.querySelectorAll('#hotspots .hotspot')].find(e=>e.textContent.includes('进屋')).id='enter-grind-room'");
      await tap('#enter-grind-room');await tap('[data-furniture=grindstone]');
    }
    const state=()=>ev(`({flint:Game.invCount('flint'),stone:Game.invCount('stone'),dur:Game.durOf('spear',1),
      other:Game.durOf('spear',0),max:Game.durMaxOf('spear',1),sharp:Game.S().weaponSharpen?.fights||0,
      text:document.querySelector('.care-bench').innerText,
      sharpOff:document.querySelector('[data-grind=sharpen]').disabled,full:document.querySelector('[data-grind=repair]').disabled})`);
    const before=await state();
    assert.match(before.text,/主手武器/);assert.match(before.text,/1 \/ 12/);
    await tap('[data-grind=sharpen]');
    const sharp=await state();
    assert.equal(sharp.flint,before.flint-1);assert.equal(sharp.sharp,3);assert.ok(sharp.sharpOff);
    assert.match(sharp.text,/剩 3 场/);
    await tap('[data-grind=sharpen]');assert.equal((await state()).flint,sharp.flint);
    await tap('[data-grind=repair]');
    const full=await state();
    assert.equal(full.stone,before.stone-2);assert.equal(full.other,3);assert.equal(full.dur,full.max);
    assert.ok(full.full);assert.match(full.text,/耐久已满/);await tap('[data-grind=repair]');
    assert.equal((await state()).stone,full.stone);
    await sleep(1100);await browser.shot('whetstone-'+kind+'-'+width+'.png');
    assert.deepEqual(browser.errors,[]);
    console.log('OK '+kind+' '+width+' 触摸磨刀、修补指定主手、面板反馈及重复点击保护');
  } finally {await browser.close();}
}
(async()=>{await verify('craft',568,320);await verify('grind',844,390);console.log('通过 2 项，失败 0 项\nRESULT:PASS');})().catch(e=>{console.error(e);process.exitCode=1;});
