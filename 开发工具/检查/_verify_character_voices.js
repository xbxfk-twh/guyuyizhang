/* 隔离 Chrome 验证真实 MP3 解码/播放与单路开关，不触碰玩家存储。 */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {openBrowser,pressElement}=require('../../回归测试/helpers/browser');
async function verifyMerchantDialogue(browser, manifest) {
  const tap = selector => pressElement(browser.send, browser.ev, selector);
  const activeVoice = "window.__voiceMedia.filter(a=>a.src.includes('/voices/')&&!a.paused&&!a.ended)";
  const clip = (role, index) => manifest.clips.find(line => line.character === role && line.index === index);
  const subtitle = () => browser.ev("document.querySelector('#merchant-line')?.textContent");
  const activeClips = () => browser.ev(activeVoice + ".map(a=>({src:a.src,time:a.currentTime,error:!!a.error}))");

  async function expectLine(lines) {
    const urls = lines.map(line => '/'+line.file+'?v='+manifest.revision);
    for (let waited = 0; waited < 2000; waited += 100) {
      const playing = await activeClips();
      if (playing.length === 1 && playing[0].time > 0 && !playing[0].error) {
        const index = urls.findIndex(url => playing[0].src.endsWith(url));
        assert.ok(index >= 0, JSON.stringify(playing));
        assert.equal(await subtitle(), lines[index].text);
        return;
      }
      await browser.sleep(100);
    }
    assert.fail('商人语音未开始播放：' + urls.join(', '));
  }

  async function closeTrade() {
    await tap('#modal .modal-x');
    assert.equal((await activeClips()).length, 0, '离开交易面板后应停止对白');
  }

  async function completeThreeTrades(role, buttons) {
    for (const button of buttons) await tap(button);
    await expectLine([clip(role, 1), clip(role, 2)]);
    const count = await browser.ev("window.__voiceMedia.filter(a=>a.src.includes('/voices/')).length");
    await tap('#modal [data-voice="'+role+'"]');
    await expectLine([clip(role, 1), clip(role, 2)]);
    assert.equal(await browser.ev("window.__voiceMedia.filter(a=>a.src.includes('/voices/')).length"), count + 1);
    await closeTrade();
  }

  await browser.ev("Locale.set('zh');Game.newGame('fisher','normal');const s=Game.S();s.tut=null;s.day=10;s.tick=480;s.fame=3;s.laochao.arrived=true;s.capacity=999;s.inv.beibi=12000;s.inv.coin=1000;UI.begin();");
  await tap('#scene-actions .trade');
  await expectLine([clip('laochao', 0)]);
  await completeThreeTrades('laochao', ['[data-buy="wood"]','[data-buy="wood"]','[data-buy="wood"]']);

  await browser.ev("Game.S().scene='shore';Game.S().zone='saltTown';UI.render();");
  await tap('[data-hotspot="town_market"]');
  await tap('[data-shop="smith"]');
  await expectLine([clip('smith', 0)]);
  await completeThreeTrades('smith', [
    '[data-tbuy="smith:steelingot"]','[data-tbuy="smith:steelingot"]','[data-tbuy="smith:steelingot"]'
  ]);

  await tap('[data-hotspot="town_info"]');
  await expectLine([clip('informant', 0)]);
  await completeThreeTrades('informant', [
    '[data-tbuy="informant:seachart"]','[data-tbuy="informant:bpShip"]','[data-tbuy="informant:bpDive"]'
  ]);

  await browser.ev("Game.S().flags.storyClue_map=1;UI.render();true");
  await tap('[data-hotspot="town_info"]');
  assert.equal(await subtitle(), '许遥的弟弟');
  assert.equal((await activeClips()).length, 0, '谈起家事时不要播收费的开场白');
  await tap('#modal [data-voice="informant"]');
  await expectLine([clip('informant', 2)]);
  await closeTrade();
}


(async()=>{let b;try{
 b=await openBrowser({width:900,height:650,init:`window.__voiceMedia=[];const NativeAudio=window.Audio;window.Audio=function(...args){const a=new NativeAudio(...args);window.__voiceMedia.push(a);return a;};window.Audio.prototype=NativeAudio.prototype;`});
 const manifest=JSON.parse(fs.readFileSync(path.join(b.root,'孤屿遗章-游戏 - 发布/assets/audio/voices/manifest.json'),'utf8'));
 const decoded=await b.ev(`(async()=>{const ctx=new AudioContext(),rows=[];try{for(const clip of ${JSON.stringify(manifest.clips)}){const data=await fetch('assets/audio/voices/'+clip.file+'?v='+${JSON.stringify(manifest.revision)}).then(r=>r.arrayBuffer());const audio=await ctx.decodeAudioData(data);rows.push({id:clip.id,duration:audio.duration,channels:audio.numberOfChannels});}return rows;}finally{await ctx.close();}})()`);
 assert.equal(decoded.length,33);for(const c of decoded){assert.equal(c.channels,1);assert.ok(Math.abs(c.duration-manifest.clips.find(x=>x.id===c.id).duration)<.1);}
 console.log('OK 33 个 MP3 在真实 Chrome 解码，声道与时长对应');
 await b.ev("document.addEventListener('pointerdown',()=>AudioFX.init(),{once:true})");
 await b.send('Input.dispatchMouseEvent',{type:'mousePressed',x:5,y:5,button:'left',clickCount:1});await b.send('Input.dispatchMouseEvent',{type:'mouseReleased',x:5,y:5,button:'left',clickCount:1});
 await b.ev("AudioFX.playVoice('linghui',0)");
 const playingLinghui="__voiceMedia.some(a=>a.src.includes('linghui-0.mp3')&&!a.paused&&a.currentTime>0&&!a.error)";
 for(let i=0;i<30;i++){
   if (await b.ev(playingLinghui)) break;
   await b.sleep(100);
 }
 assert.ok(await b.ev(playingLinghui),await b.ev("JSON.stringify(__voiceMedia.filter(a=>a.src.includes('/voices/')).map(a=>[a.readyState,a.paused,a.currentTime,a.error?.code]))"));
 await b.ev("AudioFX.playVoice('laochao',0)");await b.sleep(300);
 assert.ok(await b.ev("__voiceMedia.filter(a=>a.src.includes('/voices/')&&!a.paused).length===1&&__voiceMedia.find(a=>a.src.includes('linghui-0.mp3')).paused"));
 await b.ev("AudioFX.toggleVoice()");assert.ok(await b.ev("__voiceMedia.filter(a=>a.src.includes('/voices/')).every(a=>a.paused)&&localStorage.getItem('guyu_voice')==='off'"));
 await b.ev("AudioFX.toggleVoice();AudioFX.playVoice('laochao',1);AudioFX.setHostSuspended(true)");assert.ok(await b.ev("__voiceMedia.filter(a=>a.src.includes('/voices/')).every(a=>a.paused)&&AudioFX.voiceState()"));
 await b.ev("AudioFX.setHostSuspended(false)");assert.equal(await b.ev("__voiceMedia.filter(a=>a.src.includes('/voices/')&&!a.paused).length"),0);
 assert.deepEqual(b.errors,[]);console.log('OK 灵灰/老潮实际播放、切换不叠声、关闭与宿主暂停保留偏好');
 await verifyMerchantDialogue(b, manifest);
 assert.deepEqual(b.errors,[]);
 console.log('OK 老潮、铁匠、情报贩子的开场、成交、字幕、点击重播和关窗停播');
 console.log('通过 3 项，失败 0 项\nRESULT:PASS');
 }finally{await b?.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
