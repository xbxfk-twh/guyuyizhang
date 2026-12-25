'use strict';

const assert = require('node:assert/strict');
const { openBrowser, pressElement } = require('../../回归测试/helpers/browser');

async function main() {
  const browser = await openBrowser({ width: 844, height: 390, init: "window.tap={};localStorage.setItem('guyuyizhang_bottom_nav','0');" });
  const { ev, send, shot } = browser;
  const click = selector => pressElement(send, ev, selector, { touch: false });
  let checks = 0;
  async function check(label, expression) {
    assert.ok(await ev(expression), label);
    checks++;
    console.log(label);
  }
  try {
    await check('默认标题页收起多人入口，并识别 TapTap 宿主',
      "!document.querySelector('#btn-coop')&&!!document.querySelector('html[data-tap-host]')");
    await ev(`Game.newGame('fisher','normal');Game.S().tut=null;Game.S().day=7;Game.save();UI.showTitle();
      window.originalRun=localStorage.getItem('guyuyizhang_save');
      window.realGetItem=Storage.prototype.getItem;
      Storage.prototype.getItem=function(key){
        if(key==='guyuyizhang_save')throw new Error('test read error');
        return window.realGetItem.call(this,key);
      };`);
    await click('#btn-load');
    await ev('Storage.prototype.getItem=window.realGetItem;');
    await check('读档失败时可以直接查看备份与导入入口',
      "document.querySelector('.modal-title').textContent==='无法继续旅程'&&document.querySelectorAll('[data-choice]').length===3&&!document.querySelector('#floating-notice')?.textContent.includes('未能保存')");
    await click('[data-choice="0"]');
    await check('进入恢复列表时原始存档仍在',
      "!!document.querySelector('[data-panel=rescue]')&&localStorage.getItem('guyuyizhang_save')===window.originalRun");
    await ev('UI.handleBack();');
    await click('#btn-bak');
    await click('[data-codex="export"]');
    await check('本机备份是有效的完整进度，没有取件码按钮',
      "Game.inspectCode(document.querySelector('#codex-text').value).day===7&&!document.querySelector('#codex-generate')");
    const code = await ev("document.querySelector('#codex-text').value");
    await ev('window.GuyuFileBackup={save:body=>{window.exportedBackup=body;}}');
    await click('#codex-download');
    assert.equal(await ev('window.exportedBackup'), code);
    await ev('UI.handleBack()');
    await click('[data-codex="import"]');
    await ev(`document.querySelector('#codex-text').value=${JSON.stringify(code)};
      document.querySelector('#codex-text').dispatchEvent(new Event('input'));`);
    await click('#codex-do');
    await check('本地导入先预览并确认，预览不会写入存档',
      "document.querySelector('.modal-title').textContent==='确认导入备份'&&localStorage.getItem('guyuyizhang_save')===window.originalRun");
    await click('[data-choice="0"]');
    await check('完整备份确认后恢复同一进度', 'Game.S().day===7');
    await click('[data-nav="craft"]');
    await check('制造弹窗与顶栏、屏幕底边均留足间距',
      `(()=>{const rect=s=>document.querySelector(s).getBoundingClientRect();
        const work=rect('[data-panel=craft]'), close=rect('[data-panel=craft] .modal-x');
        // 胶囊固定在视口右上角。面板左右已各收进 10vw，连同外侧空间核算避让。
        return work.top-rect('#topbar').bottom>=5&&innerHeight-work.bottom>=5&&!rect('#nav-toggle').width&&
          close.width>=32&&close.height>=32&&work.right-close.right>=30&&innerWidth-close.right>=Math.max(74,innerWidth*.14);
      })()`);
    for (let i=0;i<30 && await ev("!!document.querySelector('#center-toast.show')");i++) {
      await browser.sleep(100);
    }
    await shot('dec06-craft-tap-layout.png');
    await click('[data-panel=craft] .modal-x');
    await check('关闭键能关掉制造面板，回到收起的罗盘', "!document.querySelector('#modal.open')&&document.querySelector('#nav').hidden&&document.querySelector('#nav-toggle').offsetWidth>=44");
    assert.deepEqual(browser.errors, []);
    console.log(`通过 ${checks} 项，失败 0 项\nRESULT:PASS`);
  } finally {
    await browser.close();
  }
}

main().catch(error => {
  console.error(error);
  console.log('RESULT:FAIL');
  process.exitCode = 1;
});
