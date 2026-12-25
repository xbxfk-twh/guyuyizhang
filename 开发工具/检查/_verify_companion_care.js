const assert=require('node:assert/strict');
const {openBrowser,pressElement}=require('../../回归测试/helpers/browser');

async function play(width,height) {
  const b=await openBrowser({width,height,init:"localStorage.setItem('guyuyizhang_language','zh')"});
  const {ev,send,sleep}=b;
  const tap=selector=>pressElement(send,ev,selector);
  const read=()=>ev('Game.companions.info("dog").care');
  const shot=async(name)=>{
    await sleep(350);
    await ev('Promise.all([...document.querySelectorAll("#modal img")].map(img=>img.decode())).then(()=>true)');
    await b.shot('companion-'+name+'-'+width+'.png');
    const clipped=await ev(`[...document.querySelectorAll('.pet-panel button,.pet-body,.player-panel-tabs button,.modal-x')].filter(el=>{
      const r=el.getBoundingClientRect(),p=el.closest('.pet-body');
      return r.width && (el.scrollWidth>el.clientWidth+1 || !el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
        || (p && r.bottom>p.getBoundingClientRect().bottom+1));
    }).map(el=>el.outerHTML.slice(0,100))`);
    assert.deepEqual(clipped,[],name+' 控件完整可触');
  };
  try {
    await send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:1});
    await ev(`document.documentElement.dataset.tapHost='';
      Game.newGame('hunter','normal'); Game.S().tut=null; Game.S().scene='forest';
      Game.S().companions={active:'dog',dog:{joined:true,helped:true,built:1,wounded:true,health:52,hp:12,hunger:25,vigor:57}};
      Game.addItem("roastMeat",2,true);Game.addItem("bandage",1,true);
      UI.begin()`);
    await tap('[data-nav=inv]');
    await shot('entry');
    await tap('[data-player-panel=companions]');
    await shot('care');
    assert.ok(await ev(`!document.querySelector('[data-pet-action=rest],[data-pet-action=follow]') && document.querySelectorAll('.pet-vital').length===4`));
    assert.equal((await read()).deploy,true);
    await tap('[data-pet-action=deploy]');
    assert.equal((await read()).deploy,false);
    await tap('[data-pet-picker=feed]');
    await shot('feed');
    await tap('[data-pet-use=roastMeat]');
    let care=await read();
    assert.equal(care.hunger,85);
    assert.equal(care.food.find(e=>e.item==='roastMeat').have,1);
    await tap('[data-pet-picker=treat]');
    await shot('treat');
    await tap('[data-pet-use=bandage]');
    care=await read();
    assert.equal(care.hp,32); assert.equal(care.health,87); assert.equal(care.wounded,false);
    assert.equal(care.medicine.find(e=>e.item==='bandage').have,0);
    await tap('[data-pet-page=battle]');
    await shot('abilities');
    assert.ok(await ev(`document.querySelector('.pet-body').innerText.includes('扑咬')`));
    await tap('[data-pet-action=deploy]');
    assert.equal((await read()).deploy,true);
    assert.ok(await ev(`document.querySelector('[data-pet-page=battle]').getAttribute('aria-pressed')==='true'`));
    await ev('Locale.set("en")');
    await shot('abilities-en');
    assert.doesNotMatch(await ev('document.querySelector(".pet-panel").innerText'),/[\u3400-\u9fff]/);
    await tap('[data-pet-page=care]');
    await shot('care-en');
    assert.doesNotMatch(await ev('document.querySelector(".pet-panel").innerText'),/[\u3400-\u9fff]/);
    await tap('#modal .modal-x');
    await shot('entry-en');
    assert.ok(await ev(`!!document.querySelector('.inventory-modal')`));
    assert.deepEqual(b.errors,[]);
    console.log('OK '+width+'×'+height+' 随行照料、治疗与喂食扣款、出战开关、翻译、弹窗返回');
  } catch(e) {
    await b.shot('companion-care-failure-'+width+'.png');
    console.error(b.errors,await ev('document.querySelector("#modal").innerText.slice(0,300)'));
    throw e;
  } finally {await b.close();}
}
(async()=>{await play(844,390);await play(568,320);console.log('RESULT:PASS');})().catch(e=>{console.error(e);process.exitCode=1;});
