/* 开场分镜通过真实标题页、存档槽、身份和难度入口验收。 */
const assert = require('node:assert/strict');
const {openBrowser, pressElement} = require('../../回归测试/helpers/browser');

let passed = 0;
async function visit(language, width, height) {
  const b = await openBrowser({width, height, init:
    'localStorage.setItem("guyuyizhang_language",' + JSON.stringify(language) + ')'});
  const tap = selector => pressElement(b.send, b.ev, selector);
  const wait = async expression => {
    for (let i = 0; i < 70; i++) {
      if (await b.ev(expression)) return;
      await b.sleep(100);
    }
    assert.fail('页面未在时限内就绪：' + expression);
  };
  const check = async (name, expression) => {
    assert.ok(await b.ev(expression), name + ' ' + width);
    passed++;
    console.log('OK ' + width + ' ' + name);
  };
  try {
    await b.send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:1});
    await wait("!!document.querySelector('#btn-new')");
    await tap('#btn-new');
    await check('首次进入直接选身份', "!!document.querySelector('.profile-select [data-id=fisher]')&&!document.querySelector('[data-slot]')");
    await tap('[data-id="fisher"]');
    if (language === 'zh') await b.ev("StoryScenes.opening.frames[2].art='assets/img/comic/test-missing-panel.webp'");
    await tap('[data-id="normal"]');
    await check('开局已初始化且没有固定等待遮罩', "Game.S()?.day===1&&!document.querySelector('#loading')");
    await wait("!!document.querySelector('.story-screen')&&!document.querySelector('#loading')");
    await check('开场第 1 格铺满且不消耗游戏时间', "document.querySelector('.story-count').value==='1 / 5' && (()=>{const r=document.querySelector('.story-screen').getBoundingClientRect();return r.x===0&&r.y===0&&r.width===innerWidth&&r.height===innerHeight&&Game.timeFrozen();})()");
    await check('只显示画面字幕和可触摸的跳过键', "!document.querySelector('.comic-bar,.comic-step,.story-header,.story-footer')&&document.querySelector('.story-count').getBoundingClientRect().width===1&&document.querySelector('[data-story-leave]').getBoundingClientRect().width>=42&&getComputedStyle(document.querySelector('#tut')).display==='none'");
    await check('开场确实加载传闻插画', "document.querySelector('.story-art img').decode().then(()=>document.querySelector('.story-art img').src.includes('1_legend.webp'))");
    await b.shot('chapter-one-opening-' + width + '.png');
    if (language==='zh') {
      await check('老水手说起海底的城和躲风的海湾', "/亚克兰蒂斯.*那座城就沉在这儿.*记住这个湾.*起风了，往这儿躲/.test(document.querySelector('#story-caption').textContent)");
      for (let page=2;page<=5;page++) {
        await tap('.story-hit');
        await check('翻到第 '+page+' 格', "document.querySelector('.story-count').value==='"+page+" / 5'");
        if (page===3) {
          const fallback = "Array.from(document.querySelectorAll('.story-art img')).some(i=>i.src.endsWith('/assets/img/sea.webp')&&i.naturalWidth>0)";
          await wait(fallback);
          await check('缺图时显示海面后备画', fallback);
        }
      }
      await check('末格明确上岸', "document.querySelector('.story-hit').disabled&&document.querySelector('[data-story-choice]').textContent==='上岸'");
      await tap('[data-story-choice="0"]');
    } else {
      await check('英语开场全英且可跳过', "/Atlantis.*went down.*cove.*wind picks up/i.test(document.querySelector('#story-caption').textContent)&&!/[\\u3400-\\u9fff]/.test(document.querySelector('.story-screen').innerText)&&document.querySelector('[data-story-leave]').ariaLabel==='Go ashore'");
      await tap('[data-story-leave]');
    }
    await check('完成后直接进场景', "!!document.querySelector('#scene-wrap')&&!document.querySelector('.story-screen')&&!document.querySelector('#modal.open')&&getComputedStyle(document.querySelector('#tut')).display!=='none'");
    await b.ev('Game.save();UI.showTitle()');
    await tap('#btn-load');
    await wait("!!document.querySelector('#scene-wrap')&&!document.querySelector('#loading')");
    await check('读档不重播开场', "!document.querySelector('.story-screen')&&Game.S().day===1");
    assert.deepEqual(b.errors, []);
  } finally {
    await b.close();
  }
}
(async () => {
  await visit('zh',568,320);
  await visit('en',844,390);
  console.log('通过 '+passed+' 项，失败 0 项\nRESULT:PASS');
})().catch(err => { console.error(err); process.exitCode = 1; });
