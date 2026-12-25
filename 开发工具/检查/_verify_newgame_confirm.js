/* 真机同类路径回归：点「空白备份槽」必须能开新游戏。
   2026-09-21 iPhone/Taptap 反馈"点空白槽没反应" —— 根因是那条分支调了原生 confirm()，
   WKWebView 宿主不实现 runJavaScriptConfirmPanel 时 confirm 不返回，回调整段卡死。
   这里用独立 Chrome 配置跑真实触控，并**主动把原生 confirm 变成陷阱**：
   只要还有代码走原生弹窗，陷阱就会记到并让流程失败。 */
const assert=require('node:assert/strict');
const {openBrowser,pressElement}=require('../../回归测试/helpers/browser');
let browser,passed=0;
async function main(){
  browser=await openBrowser({width:844,height:390});
  const {send,ev,sleep}=browser;
  const check=async(name,expression)=>{assert.ok(await ev(expression),name);passed++;console.log('OK '+name);};
  const tap=selector=>pressElement(send,ev,selector);
  await send('Emulation.setTouchEmulationEnabled',{enabled:true});
  // 从标题页进入备份槽页（showJourneySelect 由标题上的「开始新的旅程」按钮触发）
  const toJourney=async()=>{ await ev('UI.showTitle();'); await sleep(300); await tap('#btn-new'); };
  // 原生弹窗陷阱：真被调用就记下来并返回 false（旧代码会因此直接 return，什么也不发生）。
  await ev(`window.__nativeDialog=0; for (const k of ['confirm','alert','prompt']) window[k]=function(){ window.__nativeDialog++; return false; };`);

  // ① 页面里存着一份第 5 天的进行中存档 → 点空白槽应该弹"自己的"确认窗，而不是原生 confirm
  await ev(`localStorage.setItem('guyuyizhang_save', JSON.stringify({v:1,identity:'fisher',difficulty:'normal',day:5,minute:480,stats:{hp:100,stamina:100,hunger:80,thirst:80,spirit:80}}));`);
  await toJourney();
  await check('空白槽渲染为"点击开始新游戏"',`/空白/.test(document.querySelector('.identity').textContent)`);
  await tap('.identity');
  await check('点空白槽弹的是游戏自己的确认窗',`!!document.querySelector('#modal [data-choice]')`);
  await check('没有调用原生 confirm/alert/prompt',`window.__nativeDialog===0`);
  await check('确认窗文案说明了会覆盖进行中的存档',`/第 5 天/.test(document.querySelector('#modal').textContent)`);
  await browser.shot('newgame-confirm-dialog.png');

  // ② 点「取消」→ 什么都不做，仍停在备份槽页
  await tap('#modal [data-choice="1"]');
  await check('取消后仍停在备份槽页',`!!document.querySelector('.identity-list') && /开始新的旅程/.test(document.body.textContent)`);

  // ③ 再点一次并确认 → 必须真的进入角色选择页
  await tap('.identity');
  await tap('#modal [data-choice="0"]');
  await check('确认后进入身份选择（新游戏真的开始了）',`!!document.querySelector('.profile-select [data-id="fisher"]') && !document.querySelector('#modal.open')`);
  await check('全程仍未调用原生弹窗',`window.__nativeDialog===0`);

  await ev(`const firstDay=JSON.parse(localStorage.getItem('guyuyizhang_save'));firstDay.day=1;localStorage.setItem('guyuyizhang_save',JSON.stringify(firstDay));`);
  await toJourney();await tap('.identity');
  await check('第一天也先确认再替换',`document.querySelector('#modal').textContent.includes('第 1 天')&&JSON.parse(localStorage.getItem('guyuyizhang_save')).day===1`);
  await tap('#modal [data-choice="1"]');
  // ④ 移除唯一进度，点新游戏应直接进入身份选择，不弹确认
  await ev(`localStorage.removeItem('guyuyizhang_save');`);
  await toJourney();
  await check('空白设备不先展示备份槽',`!document.querySelector('[data-slot]')`);
  await check('无进行中存档时直接进入身份选择',`!!document.querySelector('.profile-select [data-id="fisher"]') && !document.querySelector('#modal.open')`);
  await check('无进行中存档时不弹确认窗',`!document.querySelector('#modal [data-choice]')`);
  await check('人物名在立绘上，返回按钮始终在列表外',`(()=>{
    const image=document.querySelector('[data-id="fisher"] .id-card img');
    const name=document.querySelector('[data-id="fisher"] .art-caption');
    const picture=image.getBoundingClientRect(),caption=name.getBoundingClientRect();
    const list=document.querySelector('.identity-profiles').getBoundingClientRect();
    const back=document.querySelector('#sel-back').getBoundingClientRect();
    return name.textContent==='渔夫'&&caption.height>0&&caption.bottom<=picture.bottom&&
      caption.top>picture.top&&back.top>=list.bottom&&back.bottom<=innerHeight;
  })()`);

  await check('健身教练和养蜂人显示100魂点永久解锁',`['trainer','beekeeper'].every(id=>document.querySelector('[data-id="'+id+'"]')?.textContent.includes('100 魂点永久解锁'))`);
  await browser.shot('identity-unlock.png');
  await ev(`Game.metaState().soul=200`);
  await tap('[data-id="trainer"]');
  await check('角色购买先显示确认且尚未扣费',`!!document.querySelector('#modal [data-choice]')&&Game.metaState().soul===200`);
  await tap('#modal [data-choice="0"]');
  await check('购买教练扣100魂点并刷新已解锁卡面',`Game.identityUnlocked('trainer')&&Game.metaState().soul===100&&!document.querySelector('[data-id="trainer"]').textContent.includes('100 魂点永久解锁')`);
  await tap('[data-id="beekeeper"]');await tap('#modal [data-choice="0"]');
  await check('养蜂人独立再扣100魂点',`Game.identityUnlocked('beekeeper')&&Game.metaState().soul===0`);
  await tap('[data-id="trainer"]');
  await check('已解锁教练进入难度页而不再扣费',`document.body.textContent.includes('选择难度')&&Game.metaState().soul===0`);
  await tap('#sel-back');

  await browser.shot('newgame-confirm.png');
  console.log(`通过 ${passed} 项，失败 0 项`);
  console.log('RESULT:PASS');
}
main().catch(e=>{console.error('FAIL '+e.message);console.log('RESULT:FAIL');process.exitCode=1;}).finally(()=>browser?.close());
