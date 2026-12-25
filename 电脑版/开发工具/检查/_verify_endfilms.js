/* 真实媒体解码、战后剧情顺序与故障恢复。只操作独立 Chrome 的临时存储。 */
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const {openBrowser, pressElement} = require('../../回归测试/helpers/browser');
let b, passed = 0;
const tap = selector => pressElement(b.send, b.ev, selector);
const video = "document.querySelector('#ending-film video')";
const skip = "document.querySelector('#ending-film .film-skip')";
const hidden = `${skip} && getComputedStyle(${skip}).opacity==='0' && getComputedStyle(${skip}).pointerEvents==='none'`;
const visible = `${skip} && getComputedStyle(${skip}).opacity==='1' && getComputedStyle(${skip}).pointerEvents!=='none'`;
async function touchSkip() {
  await tap('.film-frame');
  await until(visible);
  await tap('.film-skip');
}
async function key(name,code) {
  for(const type of ['keyDown','keyUp']) await b.send('Input.dispatchKeyEvent',{type,key:name,code:name,windowsVirtualKeyCode:code});
}
async function check(name, expr) {
  assert.ok(await b.ev(expr), name);
  console.log('OK ' + name);
  passed++;
}
async function until(expr) {
  for (let i=0; i<80; i++) {
    if (await b.ev(expr)) return;
    await b.sleep(100);
  }
  throw Error('等待超时 ' + expr);
}
async function reload() {
  await b.navigate(await b.ev('location.href'));
  await b.ev('if(!Game.load())throw Error("读档失败"); UI.begin()');
  await until("!document.querySelector('#loading')");
}
async function playing(id) {
  await until(`${video}?.currentTime > 0 && !${video}.paused`);
  await check('影片铺满视口，画幅完整，跳过键可用 ' + id, `(()=>{
    const d=document.querySelector('#ending-film'), v=d.querySelector('video');
    const box=d.getBoundingClientRect(), r=v.getBoundingClientRect(), s=d.querySelector('.film-skip');
    return v.src.endsWith('/${id}.mp4') && v.playsInline && v.videoWidth>0 && !v.controls &&
      getComputedStyle(v).objectFit==='contain' && box.width===innerWidth && box.height===innerHeight &&
      r.width<=innerWidth+1 && r.height<=innerHeight+1 && s.offsetHeight>=44 && d.contains(document.activeElement);
  })()`);
  await check('无需操作就能看见干净的首帧 '+id,hidden);
}
// 使用浏览器解码的媒体时钟核对实际字幕，不用播放器自己的时间表生成期望值。
async function caption(id, time, contains, shot = '') {
  const lang = await b.ev('Locale.current()');
  if (time != null) {
    await b.ev(`${video}.pause(); ${video}.currentTime=${time}`);
    await until(`!${video}?.seeking && Math.abs(${video}?.currentTime-${time})<.05`);
  }
  const node = "document.querySelector('#ending-film .film-caption')";
  await until(contains ? `${node}?.textContent.includes(${JSON.stringify(contains)}) && getComputedStyle(${node}).opacity==='1'` : `${node}?.textContent===''`);
  await check(`字幕按播放进度显示或清空 ${id} ${lang} ${time ?? '开场'}`, `(()=>{
    const el=${node}, r=el.getBoundingClientRect(), v=${video}.getBoundingClientRect();
    if(!el.textContent) return !r.height;
    return el.scrollWidth<=el.clientWidth && r.height>0 && r.top>=v.top-1 && r.bottom<=v.bottom+1 &&
      r.left>=v.left-1 && r.right<=v.right+1 && parseFloat(getComputedStyle(el).fontSize)>=15 &&
      (Locale.current()==='zh')===/[\\u3400-\\u9fff]/.test(el.textContent);
  })()`);
  if (shot) await b.shot('endfilms/browser-'+id+'-'+lang+'-'+shot+'.png');
}
async function replayCaptions() {
  for (const [id,time,zh,en,gap] of [
    ['A',7.4,'航线，我画了上百遍','the way home a hundred times',12.3],
    ['B',15.7,'有人给我留灯','left a light on for me',19.5],
    ['S2',23.3,'姐姐，外头黑吗','Is it dark out there',16.5],
    ['S',31.8,'那晚出海的船','Every boat came home',21.2]
  ]) {
    await b.ev("Locale.set('zh')");
    await b.ev(`Game.newGame('fisher','normal'); Game.S().tut=null; UI.begin();
      Game.S().flags.ended_${id}=1; Game.settleEnding('end${id}')`);
    await playing(id);
    await caption(id,time,zh,'story');
    await caption(id,gap,'');
    await touchSkip();
    await b.ev("Locale.set('en')");
    await tap(`[data-ending-replay="${id}"]`);
    await playing(id);
    await check('切换语言后重播从头开始 '+id,`${video}.currentTime<3 && !document.querySelector('.film-caption').textContent.includes('${zh}')`);
    await caption(id,time,en,'story');
    if (id === 'B') {
      await caption('B',23.4,'Supper’s','line');
      await check('英文撇号使用西文宽度',`(()=>{
        const el=document.querySelector('.film-caption'), i=el.textContent.indexOf('’');
        const range=document.createRange();
        range.setStart(el.firstChild,i);
        range.setEnd(el.firstChild,i+1);
        return range.getBoundingClientRect().width<parseFloat(getComputedStyle(el).fontSize)*.6;
      })()`);
    }
    await caption(id,gap,'');
    await touchSkip();
    await tap('#end-stay');
  }
}
(async()=>{
  try {
    b=await openBrowser({width:667,height:320,chromeFlags:['--autoplay-policy=no-user-gesture-required'],
      init:"localStorage.setItem('guyuyizhang_language','zh')"});
    fs.mkdirSync(path.join(b.out,'endfilms'),{recursive:true});
    await b.ev(`Game.newGame('fisher','normal'); Game.S().tut=null; UI.begin(); AudioFX.init();
      Game.metaState().soul=100; Game.addItem('lotusPill',1,true);
      Game.S().stats.hp=0; Game.die('测试受伤');`);
    await check('不死丹生效，未触发死亡或预载影片', `Game.S().stats.hp>0 && !Game.S().ending && !${video} &&
      !performance.getEntriesByType('resource').some(x=>x.name.includes('/endfilms/'))`);
    await b.ev(`const nativePlay=HTMLVideoElement.prototype.play;
      window.__plays=[];
      HTMLVideoElement.prototype.play=function(){
        __plays.push(this.muted);
        return this.muted ? nativePlay.call(this) : Promise.reject(new DOMException('policy','NotAllowedError'));
      };
      Game.S().stats.hp=0; Game.die('受伤');
      const deathCaption=document.querySelector('.film-caption');
      window.__deathText=deathCaption.textContent!=='';
      const observer=new MutationObserver(()=>{__deathText=true;});
      observer.observe(deathCaption,{subtree:true,childList:true,characterData:true});
      window.__deathEnded=false;
      ${video}.addEventListener('ended',()=>{__deathEnded=true; observer.disconnect();},{once:true});`);
    await playing('D');
    await check('有声自动播放被拒后静音重试，先完成结算和落盘', `__plays.join(',')==='false,true' &&
      ${video}.muted && AudioFX.enabledState() && AudioFX.out().context.state==='suspended' &&
      Game.metaState().runs===1 && JSON.parse(localStorage.getItem('guyuyizhang_save')).ending==='D'`);
    await b.ev('HTMLVideoElement.prototype.play=nativePlay');
    await until(`${video}?.currentTime>=1.7`);
    await caption('D',null,'','first');
    await until(`${video}?.currentTime>=6.3`);
    await caption('D',null,'','last');
    await until(`!${video} && AudioFX.out().context.state==='running'`);
    await check('死亡影片从开头到自然结束均无外挂字幕', '__deathEnded && !__deathText');
    await check('自然播完后保留回溯与重播', `!!document.querySelector('#end-revive') && !!document.querySelector('[data-ending-replay=D]')`);
    await reload();
    await check('死亡读档不会再次自动播放', `!${video} && Game.S().ending==='D' &&
      !!document.querySelector('#end-revive') && !performance.getEntriesByType('resource').some(x=>x.name.includes('/endfilms/'))`);
    await b.ev("AudioFX.init(); AudioFX.toggle(); window.__soul=Game.metaState().soul;");
    await b.ev("Locale.set('en')");
    await tap('[data-ending-replay=D]');
    await playing('D');
    await check('重播遵守关闭音乐的偏好', `${video}.muted && !AudioFX.enabledState()`);
    await caption('D',1.7,'','first');
    await b.ev('UI.setHostSuspended(true)');
    await check('退到后台暂停影片', `${video}.paused && Game.hostSuspended()`);
    await b.ev('UI.setHostSuspended(false)');
    await until(`!${video}.paused`);
    await caption('D',6.4,'','last');
    // 在跳过键原来所在的位置真实轻触。第一次只能唤醒，不能点穿。
    await b.tap('.film-skip');
    await until(visible);
    await check('隐藏位置轻触只显示跳过键',`!!${video} && ${skip}.textContent.includes('Skip')`);
    await until(hidden);
    await key('Tab',9);
    await until(visible);
    await check('键盘可唤醒跳过键且焦点保持在影片内',`document.activeElement===${skip}`);
    await check('切回前台仅恢复影片，返回键退出且不影响结算', `AudioFX.out().context.state==='suspended' &&
      UI.handleBack() && !${video} && !!document.querySelector('#end-revive') &&
      Game.metaState().runs===1 && Game.metaState().soul===__soul && !AudioFX.enabledState()`);
    await tap('#end-revive');
    await check('按原有规则回溯至日出', `Game.S().stats.hp>0 && !Game.S().ending && Game.metaState().soul===__soul-50 &&
      !document.querySelector('#ending-screen.open')`);

    await b.ev("Locale.set('zh')");
    await b.ev(`AudioFX.toggle(); Game.metaState().challengeUnlocked=true;
      Game.newGame('fisher','nightmare'); Game.S().tut=null; UI.begin();
      Game.addItem('steelSword',1,true); Game.equip('steelSword');
      Game.startFight(ENEMIES.nightmareBoss,true);
      const run=Game.S(); run.stats.hp=100; run.stats.stamina=999; run.combat.dist=0;
      Object.assign(run.combat.enemies[0],{ehp:1,atk:0,spd:1});
      const roll=Math.random;
      try { Math.random=()=>0; Game.fightAction('attack'); } finally { Math.random=roll; }`);
    await until("!!document.querySelector('.story-screen [data-story-choice]')");
    await check('击败噩梦之源后先显示战后剧情，奖励已写入', `Game.S().ending==='N' && !${video} &&
      Game.metaState().runs===2 && JSON.parse(localStorage.getItem('guyuyizhang_save')).flags.settledEnding==='N'`);
    await tap('[data-story-choice="0"]');
    await playing('N');
    await check('观影期间没有战斗或剧情遮挡，配乐可用', `!${video}.muted && !document.querySelector('.story-screen,.battle-board')`);
    await caption('N',null,'我停下了','first');
    await caption('N',27,'');
    await caption('N',48.1,'早啊。','story');
    await key('Escape',27);
    await check('Esc 离开影片，继续旅程按钮保留', `!${video} && !!document.querySelector('#end-stay')`);
    await tap('#end-stay');
    await b.ev('Game.save()');
    await reload();
    await b.ev('Locale.set("en")');
    await tap('[data-nav=equip]');
    await tap('[data-equiptab=attr]');
    await check('已结算的旧旅程在属性页可重温', `!${video} && document.querySelector('[data-ending-replay=N]')?.textContent==='Replay ending'`);
    await b.ev('window.__wallet=Game.metaState().soul');
    await tap('[data-ending-replay=N]');
    await playing('N');
    await check('英文观影入口及跳过按钮', "document.querySelector('.film-skip').textContent.includes('Skip')");
    await caption('N',null,'I stopped','first');
    await caption('N',27,'');
    await caption('N',48.1,'Morning.','story');
    await b.ev(`${video}.dispatchEvent(new Event('error'))`);
    await check('媒体错误后属性页可操作，未重发奖励', `!${video} && Game.timeFrozen() &&
      document.querySelector('[data-ending-replay=N]').textContent.includes('Retry') &&
      !Game.S().ending && Game.metaState().soul===__wallet && Game.metaState().runs===2`);
    await tap('[data-ending-replay=N]');
    await caption('N',null,'I stopped');
    await touchSkip();
    await check('重试后触摸跳过，焦点回到原按钮', `!${video} && document.activeElement.dataset.endingReplay==='N' &&
      document.activeElement.textContent==='Replay ending' && UI.handleBack() && !Game.timeFrozen()`);
    await replayCaptions();
    assert.deepEqual(b.errors,[]);
    console.log(`通过 ${passed} 项，失败 0 项\nRESULT:PASS`);
  } catch (error) {
    console.error(error.stack);
    await b?.shot('endfilm-failure.png');
    console.log('RESULT:FAIL');
    process.exitCode=1;
  } finally { await b?.close(); }
})();
