/* 仅用隔离浏览器和模拟存储验证 Android 宿主的暂停、保存与返回键。 */
const assert=require('node:assert/strict'), fs=require('node:fs'), path=require('node:path');
const {openBrowser}=require('../../回归测试/helpers/browser');
const root=path.resolve(__dirname,'../..');
let passed=0;
(async()=>{
  const b=await openBrowser({width:667,height:375});
  const {ev,send,shot,errors,sleep}=b;
  const check=async(name,expr)=>{
    if(!await ev(expr)){
      await shot('android-host-failure.png');
      assert.fail(name);
    }
    passed++;
    console.log('OK '+name);
  };
  try{
    const hostSource=fs.readFileSync(path.join(root,'安卓包装/app/src/main/java/top/guyuyizhang/game/MainActivity.java'),'utf8');
    assert.doesNotMatch(hostSource,/\bweb\.(?:pauseTimers|resumeTimers)\s*\(/,'宿主不得暂停进程内所有WebView，避免冻结原生广告页面');
    assert.ok(hostSource.includes('UI.setHostSuspended(true)')&&hostSource.includes('web.onPause()')&&hostSource.includes('web.onResume()'),'保留游戏自身的保存、暂停及恢复');
    passed++;console.log('OK 只暂停游戏WebView及游戏状态，不干扰广告WebView计时器');
    for (const [w, h] of [
      [667, 375],
      [1366, 768]
    ]) {
      await send('Emulation.setDeviceMetricsOverride', {
        width: w,
        height: h,
        deviceScaleFactor: 1,
        mobile: w < 1000
      });
      if(w!==667) await b.navigate(await ev('location.href'));
      await sleep(2500);
      await ev("Game.newGame('fisher','normal');Game.S().tut=null;UI.begin()");
      await sleep(4500);
      await ev(
        "document.querySelector('[data-nav=inv]').click();UI.setHostSuspended(true)"
      );
      await check(
        '宿主暂停不解除面板暂停且保存成功 ' + w,
        "Game.hostSuspended()&&Game.timeFrozen()&&localStorage.getItem('guyuyizhang_save')!==null"
      );
      await ev('UI.setHostSuspended(false)');
      await check(
        '恢复后面板依然暂停 ' + w,
        '!Game.hostSuspended()&&Game.timeFrozen()'
      );
      await ev('UI.handleBack()');
      await check(
        '返回键关闭普通面板 ' + w,
        "!document.querySelector('#modal.open')&&!Game.timeFrozen()"
      );
      await ev(
        'window.testTick=Game.S().tick;UI.setHostSuspended(true);Game.addMin(5)'
      );
      await check('后台不推进游戏时间 ' + w, 'Game.S().tick===window.testTick');
      // 同一个页面任务内读取，避免前台实时时钟在两次调试消息之间推进。
      await check(
        '前台只推进明确的一分钟 ' + w,
        'UI.setHostSuspended(false);Game.addMin(1);!Game.hostSuspended()&&Game.S().tick===window.testTick+1'
      );
      await check('场景返回交原生退出确认 ' + w, 'UI.handleBack()===false');
      await shot('android-host-' + w + '.png');
    }
    assert.deepEqual(errors, []);
    passed++;
    console.log('OK 无脚本异常');
  }finally{
    await b.close();
  }
  console.log(`通过 ${passed} 项，失败 0 项\nRESULT:PASS`);
})().catch(error=>{console.error(error);console.log('RESULT:FAIL');process.exitCode=1;});
