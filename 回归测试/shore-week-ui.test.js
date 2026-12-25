/* 隔离的首次游玩。按真实触屏/鼠标路径操作，只快进空等的时间。 */
'use strict';
const assert=require('node:assert/strict');
const {openBrowser,pressElement}=require('./helpers/browser');
const pc=false;
(async()=>{
  // 暂停独立的 10 秒实时时钟。赶路、采集和睡眠依然走真实的耗时逻辑。
  const init=(pc?'':"window.GUYU_CHANNEL='taptap';")+`{
    const schedule=window.setInterval.bind(window);
    window.setInterval=(cb,ms,...args)=>ms===10000&&String(cb).includes('Game.timePass')?0:schedule(cb,ms,...args);
  }`;
  const b=await openBrowser({width:pc?1440:844,height:pc?900:390,touch:!pc,init});
  const {ev,sleep,send}=b;
  const shot=id=>b.shot((pc?'PC':'Tap')+'-119-'+id+'.png');
  const press=selector=>pressElement(send,ev,selector,{touch:!pc});
  async function until(expr){
    for(let i=0;i<85;i++){if(await ev(expr))return;await sleep(100);}
    throw Error('未出现预期状态 '+expr);
  }
  async function go(where,tag=where){
    const tick=await ev('Game.S().tick');
    await press('[data-week-open=map]');
    await until('!!document.querySelector(\'#map-arrows .shore-mark[data-scene="'+where+'"]\')');
    assert.equal(await ev('Game.S().tick'),tick);
    await shot('where-'+tag);
    await press('#map-arrows [data-scene='+where+']');
    await press('[data-choice="0"]');
    await until("Game.S().scene==='"+where+"'&&!document.body.classList.contains('on-map')");
    assert.ok(await ev('Game.S().tick')>tick,'只在确认赶路后耗时');
    await sleep(640);await shot('on-'+tag);
  }
  async function character(){
    await until("!!document.getElementById('btn-new')");
    await press('#btn-new');
    await until("!!document.querySelector('.profile-select [data-id=fisher]')");
    assert.equal(await ev("document.querySelectorAll('#select-screen [data-slot]').length"),0);
    await press('[data-id=fisher]');
    await until("!!document.querySelector('.difficulty-select .mode-copy')");
    const modes=await ev("[...document.querySelectorAll('.difficulty-select .mode-copy')].map(n=>n.textContent)");
    assert.ok(modes.length>=5);assert.doesNotMatch(modes.join(''),/[%％]|攻击加成|血量加成|生命值加成/);
  }
  try{
    // 选择期间另一页面补回旧进度，最终点选不能直接开局。
    await character();
    await ev('Game.metaState().slots=[{day:8}];true');
    await press('[data-id=easy]');
    await until("!!document.querySelector('#select-screen [data-slot]')");
    assert.equal(await ev('!!Game.S()'),false);
    await b.navigate(await ev("location.href+'?shore-test'"));
    await character();
    await press('[data-id=easy]');await press('[data-story-leave]');
    await until('!!document.querySelector("#tut.shore-line [data-week-open=map]")');
    await sleep(400);await shot('land');
    assert.ok(await ev("Game.S().scene==='camp' && Game.shoreLead().key==='river_fish' && !document.querySelector('#modal.open')"));
    await go('river');
    await until("!!document.querySelector('[data-hotspot=river_fish].shore-mark')");
    await press('[data-hotspot=river_fish]');await until('!!Game.S().fieldwork?.role');await sleep(480);
    assert.ok(await ev("!document.querySelector('#modal.open') && !Game.S().combat"));
    await shot('fished');
    await press('[data-week-open=field-role]');
    await until("document.querySelector('.field-plate img[src$=\"find-fisher.webp\"]')?.naturalWidth===552");
    await sleep(300);await shot('creel');
    await press('[data-find-act=tend]');await until('Game.S().fieldwork.role.due===3');
    await go('camp');
    await press('#tut .shore-text');
    await until("!!document.querySelector('#modal .recipe-found [data-recipe=r_roastfish]')");
    await sleep(250);await shot('craft');
    await press('#modal [data-recipe=r_roastfish]');await until("Game.invCount('roastFish')>0");
    await sleep(500);
    if(await ev("!!document.querySelector('#modal.open .modal-x')"))await press('#modal.open .modal-x');
    await until("!document.querySelector('#modal.open')");
    await ev("Game.S().minute=1280;UI.begin();true");
    await press('[data-week-open=room]');await press('[data-roomact=sleep]');await press('[data-sleep=normal]');
    await until('Game.S().day===2');await sleep(1200);
    if(await ev("!!document.querySelector('#room-exit')"))await press('#room-exit');
    await until("!!document.querySelector('[data-week-open=field-shore]')");
    await shot('morning');await press('[data-week-open=field-shore]');
    await until("document.querySelector('.field-plate img[src$=\"tide-plank.webp\"]')?.naturalWidth===720");
    assert.ok(await ev("document.querySelector('[data-find-act=rig]').disabled"));
    await sleep(300);await shot('wood');
    await press('[data-find-act=split]');
    await until('!Game.fieldFind()');
    await ev("Game.S().day=3;Game.S().minute=480;UI.begin();true");
    await go('river','river-back');
    // 第三天可能正下雨。只有真实的涨水事件可以先处理，其他遮挡仍让点击断言报错。
    if(await ev("document.querySelector('#modal.open')?.innerText.includes('上游涨水')")){
      assert.match(await ev('document.querySelector(\'#modal.open [data-choice="1"]\').innerText'),/远离河岸/);
      await press('#modal.open [data-choice="1"]');
      await until("Game.S().flags.choiceDay_re_flood===3 && !document.querySelector('#modal.open')");
    }
    await press('[data-week-open=field-role]');await sleep(250);await shot('return');
    await press('[data-find-act=collect]');await until("Game.S().fieldwork.role.done && !Game.fieldFind()");
    assert.ok(await ev("Game.shoreLead()?.key!=='role'"));
    await press('#tut [data-tutskip]');await until("!document.getElementById('tut') && Game.S().settings.shoreHints===false");
    // 合上引导后，远处只有灯，靠岸后可以直接到摊上。开着引导过第七天也会自动收起。
    await ev("Object.assign(Game.S(),{scene:'camp',day:4,minute:310,zone:null});Game.S().flags.offshoreLight=true;UI.begin();true");
    await until("!!document.querySelector('span.coast-sail.offshore.lamplit')");
    assert.equal(await ev("document.querySelector('#tut,button.coast-sail,#modal.open')===null"),true);
    await ev("Object.assign(Game.S(),{day:5,minute:490});Game.S().laochao.arrived=true;Game.S().laochao.firstDock=5;UI.render();true");
    await until("!!document.querySelector('button.coast-sail[aria-label]')");
    await press("button.coast-sail");
    await until("Game.S().flags.metTrader===5&&document.querySelector('#modal.open')?.innerText.includes('老潮的货摊')");
    await ev("UI.handleBack();true");await until("!document.querySelector('#modal.open')");
    await ev("Game.S().minute=1320;UI.render();true");
    await until("!document.querySelector('.coast-sail,.action-btn.trade')");
    await ev("Object.assign(Game.S(),{day:7,difficulty:'nightmare',minute:1210});Game.S().laochao.arrived=false;Game.S().flags.wolfRaidPending=1;Game.S().settings.shoreHints=true;UI.render();true");
    await until("!!document.querySelector('.camp-tracks svg')&&!!document.querySelector('[data-week-open=room]')");
    await sleep(320);await shot('paw');
    await press('[data-week-open=room]');await press('[data-roomact=sleep]');
    await until("document.querySelector('[data-sleep=watch]')?.textContent.includes('你守着营地')");
    await sleep(300);await shot('guard');
    await press('[data-sleep=watch]');
    await until("Game.S().day===8 && Game.S().flags.firstRaidDone===1 && !Game.S().flags.wolfRaidPending");
    if(await ev("!!document.querySelector('#room-exit')"))await press('#room-exit');
    await until("!document.querySelector('.camp-tracks') && Game.S().settings.shoreHints");
    await until("!Game.shoreLead()&&!document.querySelector('#tut,.coast-sail.offshore')");
    assert.deepEqual(b.errors,[]);
    console.log('OK 空档与并发进度、难度、上岸、垂钓与修篓、烤鱼过夜、取船板、第三天回访、关闭提示、看灯、交易、夜间离港、爪印、守夜与第八天\nRESULT:PASS');
  }catch(error){
    console.error(error,await ev("document.body.innerText.slice(-240)"),b.errors.slice(0,2));
    await shot('debug');process.exitCode=1;
  }finally{await b.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
