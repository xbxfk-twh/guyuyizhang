const assert = require('node:assert/strict');
const {openBrowser, pressElement} = require('../../回归测试/helpers/browser');

const screen = '.story-screen';
const count = '.story-count';
const choose = n => '[data-story-choice="' + n + '"]';
let passed = 0;

async function visit(width, height, english = false) {
  const browser = await openBrowser({width, height, init:"localStorage.setItem('guyuyizhang_language','zh')"});
  const {ev, send, sleep} = browser;
  const tap = selector => pressElement(send, ev, selector);
  const check = async (name, expression) => {
    assert.ok(await ev(expression), name + ' ' + width);
    passed++;
    console.log('OK ' + width + ' ' + name);
  };
  const shot = async name => {
    await check('画格加载完成', "Promise.all([...document.querySelectorAll('.story-plate:last-child img')].map(i=>i.decode())).then(()=>true)");
    await browser.shot('story-' + name + '-' + width + '.png');
  };
  const finishEncounter = () => ev("Game.S().combat.enemies.forEach(e=>{e.ehp=0});Game.fightAction('attack')");
  const waitForScreen = async () => {
    for (let n = 0; n < 70 && !await ev("!!document.querySelector('.story-screen')"); n++) await sleep(100);
  };
  const advanceTo = async page => {
    for (let n = 0; n < 8; n++) {
      if (await ev('document.querySelector(' + JSON.stringify(count) + ').value.startsWith("' + page + ' /")')) return;
      // 中央可能有铜片或巡灯簿可调查，点插画左半边继续读。
      const point = {x:width * .25, y:height * .45};
      assert.ok(await ev("document.elementFromPoint("+point.x+","+point.y+").matches('.story-hit')"));
      await send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point]});
      await send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
      await sleep(400);
    }
    assert.fail('无法推进至 ' + page);
  };
  const full = `(() => {
    const r=document.querySelector('.story-screen').getBoundingClientRect();
    return r.x===0 && r.y===0 && Math.abs(r.width-innerWidth)<1 && Math.abs(r.height-innerHeight)<1
      && !document.querySelector('#modal .modal-content') && Game.timeFrozen();
  })()`;
  try {
    await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:2,mobile:true});
    await send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:1});
    await ev("Game.newGame('fisher','normal'); const s=Game.S(); s.tut=null;s.scene='atlantis';s.zone='shipwreck';Game.addItem('lightWeak',1,true);UI.begin();");
    await sleep(3200);

    await tap('[data-hotspot="atl_westgate"]');
    await waitForScreen();
    await check('热点打开四格全屏，未扣战斗体力', full + "&&document.querySelector('.story-count').value==='1 / 4'&&!Game.S().combat");
    await check('原画铺满视口，画面上只有台词和图标', `(() => {
      const r=document.querySelector('.story-art').getBoundingClientRect();
      const caption=document.querySelector('#story-caption');
      const chrome=document.querySelector('.story-tools');
      return r.x===0&&r.y===0&&Math.abs(r.width-innerWidth)<1&&Math.abs(r.height-innerHeight)<1
        &&!document.querySelector('.story-header,.story-footer,[data-story-next]')
        &&document.querySelector('.story-count').getBoundingClientRect().width<=1
        &&document.querySelector('#story-title').getBoundingClientRect().height<=1
        &&chrome.innerText.trim()===''&&caption.getBoundingClientRect().bottom<=r.bottom;
    })()`);
    const stamina = await ev('Game.S().stats.stamina');
    const point = await ev("(()=>{const r=document.querySelector('.story-hit').getBoundingClientRect();return {x:r.width/3,y:r.y+r.height/2,id:1}})()");
    await send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point]});
    await send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{...point,y:point.y+45}]});
    await send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    await check('拖动不翻格', "document.querySelector('.story-count').value==='1 / 4'");
    await tap('.story-hit');
    await check('点画面下推一格', "document.querySelector('.story-count').value==='2 / 4'");
    await tap('.story-hotspot');
    await check('调查读铜片，未提前写入首胜', "!document.querySelector('.story-detail').hidden&&/梁远/.test(document.querySelector('.story-detail p').textContent)&&!Game.storyKnown('westGate')");
    await shot('westgate-plaque');
    await ev('UI.handleBack()');
    await check('安卓返回先收调查', "document.querySelector('.story-detail').hidden&&document.querySelector('.story-count').value==='2 / 4'");
    await tap('[data-story-leave]');
    await check('撤退恢复游戏，无扣费', "!document.querySelector('.story-screen')&&!Game.timeFrozen()&&Game.S().stats.stamina===" + stamina);
    await tap('[data-hotspot="atl_westgate"]');
    await waitForScreen();
    await advanceTo(4);
    await check('末格需显式迎战', "document.querySelector('.story-hit').disabled&&!Game.S().combat");
    await shot('westgate-crab');
    await tap(choose(0));
    await check('巨蟹战场已加载', "Game.S().combat.enemy.id==='westgateCrab'&&!!document.querySelector('.battle-board')&&document.querySelector('.enemy-img').decode().then(()=>true)");
    await ev("Game.S().combat.accE=1;Game.fightAction('move','back')");
    await sleep(1150);
    await check('合钳两格预警', "(()=>{const e=document.querySelector('.board-threat');return e&&!e.hidden&&!e.classList.contains('surge')&&e.style.getPropertyValue('--threat-lane')==='1'&&e.getBoundingClientRect().height>0})()");
    await ev("Game.fightAction('move','left')");
    await sleep(1150);
    await check('换列避开并露出甲缝', "Game.S().combat.enemies[0].def===4&&document.querySelector('.board-threat').hidden");
    await finishEncounter();
    await waitForScreen();
    await check('首胜回声及旧西闸证据', "document.querySelector('.story-count').value==='1 / 1'&&Game.storyKnown('westGate')");
    await tap(choose(0));

    await ev("Game.S().killCount.sunkenKing=1;Game.S().zone='sanctum';Game.S().flags.settledEnding='A';UI.render()");
    await check('胜过国王后先选灯塔，两条路都可见', "document.querySelectorAll('#scene-actions .ending').length===2&&!document.querySelector('[data-hotspot=atl_escort]')");
    await tap('#scene-actions .ending:nth-of-type(1)');
    await tap('[data-choice="1"]');
    await check('确认前可以退出，不锁定剧情路线', "!Game.S().flags.ended_S&&document.querySelectorAll('#scene-actions .ending').length===2");
    await tap('#scene-actions .ending:nth-of-type(1)');
    await tap('[data-choice="0"]');
    await check('重启灯塔当场收到全屏邀请', full + "&&Game.S().flags.ended_S===1&&Game.storyKnown('villageInvitation')&&/海底的洞窟.*源能快用完了，你肯跟我去看看吗/.test(document.querySelector('#story-caption').textContent)&&!!document.querySelector('[data-hotspot=atl_escort]')");
    await shot('lighthouse-invitation');
    await tap(choose(0));
    await check('石门实际入口，全屏第一幕', full + "&&document.querySelector('.story-count').value==='1 / 6'");
    await shot('refuge-table');
    await advanceTo(2);
    await shot('refuge-book');
    await tap('.story-hotspot');
    await check('巡灯簿可点读', "!document.querySelector('.story-detail').hidden&&/七号灯的灯芯是我拔的，省点油，留给桥头/.test(document.querySelector('.story-detail p').textContent)");
    await tap('[data-story-detail-close]');
    await advanceTo(4);
    await shot('refuge-cup');
    await advanceTo(6);
    await check('救援代价在短横屏上完整可点', `[...document.querySelectorAll('[data-story-choice]')].length===2&&[...document.querySelectorAll('[data-story-choice]')].every(e=>{
      const r=e.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&r.bottom<=innerHeight&&r.height>=34
        &&e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
    })`);
    await shot('refuge-choice');
    const branch = width === 568 ? 0 : 1;
    await tap(choose(branch));
    await check('两条路线进入不同敌人数的实战', "Game.S().combat.enemy.id==='lampEel'&&Game.S().combat.enemies.length===" + (branch + 1));
    await check('战斗用聚落背景且斑鳃鳗素材可读', "document.querySelector('.battle-backdrop').src.includes('refuge-after.webp')&&document.querySelector('.enemy-img').decode().then(()=>true)");
    await browser.shot('story-refuge-battle-' + width + '.png');
    await finishEncounter();
    await waitForScreen();
    await check('收尾回写线索且保留结局', "document.querySelector('.story-count').value==='1 / 1'&&Game.storyKnown('patrol')&&Game.storyKnown('westChannel')===" + (branch === 1) + "&&Game.S().flags.settledEnding==='A'");
    await shot('refuge-after');
    await tap(choose(0));
    await ev("Game.newGame('fisher','normal');const sealed=Game.S();sealed.tut=null;sealed.scene='atlantis';sealed.zone='sanctum';sealed.killCount.sunkenKing=1;UI.render()");
    if (english) await ev("Locale.set('en');UI.render()");
    await tap('#scene-actions .ending:nth-of-type(2)');
    await tap('[data-choice="0"]');
    await waitForScreen();
    await check('封存直接播放全屏尾声', full + "&&document.querySelector('#story-title').textContent===" + JSON.stringify(english ? 'Sleep of the Deep' : '深海长眠') + "&&Game.S().flags.ended_S2===1");
    await shot('lighthouse-sealed');
    await tap(choose(1));
    await check('封存后两条选项和侍卫入口均消失', "!document.querySelector('.story-screen,#scene-actions .ending,[data-hotspot=atl_escort]')&&!Game.storyKnown('villageInvitation')");
    await ev("Game.S().zone='shipwreck';UI.render()");
    await tap('[data-hotspot="atl_fishman"]');
    await check('封存后沉船墓地仍可交易，且不会邀请进村', "!!document.querySelector('[data-panel=fishman]')&&!document.querySelector('[data-story=escort]')");
    await tap('[data-panel=fishman] .modal-x');
    if (english) {
      await ev("Locale.set('zh');UI.render()");
      await ev("document.querySelector('[data-nav=save]').click();document.querySelector('[data-savemenu=settings]').click();document.querySelector('[data-set=\\\"skin:seasons\\\"]').click();document.querySelector('[data-panel=settings] .modal-x').click()");
      await ev("Locale.set('en');Game.S().killCount.westgateCrab=0;Game.startFight(ENEMIES.westgateCrab)");
      await waitForScreen();
      await check('全彩皮肤显示原画', "getComputedStyle(document.querySelector('.story-art img')).filter==='none'");
      await check('英文漫画无混杂中文', "document.querySelector('#story-title').textContent==='The Old West Gate'&&!/[\\u3400-\\u9fff]/.test(document.querySelector('.story-screen').innerText)");
      await tap('[data-story-skip]');
      await check('明确跳过仍可开战', "Game.S().combat.enemy.id==='westgateCrab'");
      await finishEncounter();
      await waitForScreen();
      await tap(choose(0));
    }
    const bosses = await ev("Object.values(ENEMIES).filter(e=>e.boss&&e.id!=='westgateCrab').map(e=>e.id)");
    for (const id of bosses) {
      await ev('Game.startFight(ENEMIES['+JSON.stringify(id)+'])');
      await check(id+' 全屏并冻结时间', full);
      const images = new Set();
      for (let page = 1; page <= 4; page++) {
        await check(id+' 第'+page+'格', "document.querySelector('.story-count').value==='"+page+" / 4'&&!Game.S().combat");
        images.add(await ev("document.querySelector('.story-plate:last-child img').decode().then(()=>document.querySelector('.story-plate:last-child img').src)"));
        if (width===568) {
          await sleep(330);
          await browser.shot('story-'+id+'-'+page+'-zh.png');
        }
        if (page < 4) { await tap('.story-hit'); await sleep(320); }
      }
      assert.equal(images.size,4);
      await check(id+' 末格等待明确迎战', "document.querySelector('.story-hit').disabled&&document.querySelector('.story-engage').hasAttribute('aria-label')&&!document.querySelector('.story-engage').textContent.trim()");
      await tap('[data-story-leave]');
      await check(id+' 撤退返回场景', "!Game.S().combat&&!document.querySelector('.story-screen')");
    }
    assert.deepEqual(browser.errors, []);
  } finally {
    await browser.close();
  }
}

(async () => {
  await visit(568, 320);
  await visit(844, 390, true);
  console.log('通过 ' + passed + ' 项，失败 0 项\nRESULT:PASS');
})().catch(error => {
  console.error(error);
  console.log('RESULT:FAIL');
  process.exitCode = 1;
});
