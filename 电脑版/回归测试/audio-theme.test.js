/* 音频主题回归：首领战主题（BOSS_BARS / setBoss）**仍在游戏里**，但设置里的「试听首领曲」入口已删除。
   ⚠️ 契约变更（2026-09-25）：这个文件原来还测 previewBoss 的试听开关（11 项）。作者先说
      "boss旋律不要让玩家听"，我误删了整首曲子；作者随即澄清 **"boss 配乐不要移除啊，只是移除试听啊"**。
      所以现在守两条：
        ① 曲子必须在、战斗开始能起、结束能停、切场景能收（和原来一样）；
        ② previewBoss 与设置里的试听入口必须**不存在**（这才是作者要删的那一半）。
      另外这首曲子另有一份离线渲染版：开发工具/音乐/_render_boss_theme.py → 孤屿遗章_首领战主题曲.wav。
   无真实音频设备，全部用假的 AudioContext / 计时器跑。 */
const fs = require('fs'), path = require('path'), assert = require('node:assert/strict');
const ROOT = path.resolve(__dirname, '../孤屿遗章-游戏 - 发布');
const src = fs.readFileSync(path.join(ROOT, 'js/audio.js'), 'utf8');
const ui = require("./helpers/runtime.js").uiSource(path.join(ROOT, 'js/ui.js'));
// ⚠️ 先剥注释再看：两个文件里都留了"这半边删了、那半边留着"的说明注释，
//    直接 grep 原文会被自己的注释骗过去（这个坑在本项目里反复出现）。
const NO_COMMENT = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '');
const code = NO_COMMENT(src), uiCode = NO_COMMENT(ui);
const notes = [], noiseNodes=[], timers = new Map(),intervals=new Map(); let serial = 0;
const param = () => ({value:0,setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){},cancelScheduledValues(){}});
const node = () => ({gain:param(),frequency:param(),Q:param(),delayTime:param(),connect(){},disconnect(){},start(){},stop(){}});
class AudioContextMock {
  constructor(){this.currentTime=0;this.sampleRate=8000;this.destination=node();this.state='running';}
  createGain(){return node();}
  createBiquadFilter(){return node();}
  createDelay(){return node();}
  createOscillator(){const x=node();notes.push(x);return x;}
  createBufferSource(){const x=node();noiseNodes.push(x);return x;}
  createBuffer(channels,frames){return {getChannelData(){return new Float32Array(frames);}};}
}
const win={AudioContext:AudioContextMock};
const audio=new Function('window','setInterval','clearInterval','setTimeout','clearTimeout','console',src+'\nreturn AudioFX;')(
  win,(fn,ms)=>{const id=++serial;timers.set(id,fn);intervals.set(id,ms);return id;},id=>timers.delete(id),()=>++serial,()=>{},console);

// ① 场景配乐照旧：一个时钟
audio.init();
assert.equal(timers.size,1,'场景配乐只有一个时钟');
assert.equal(typeof audio.play, 'function', '音效接口仍在');
const clickBefore=noiseNodes.length;audio.play('click');assert.ok(noiseNodes.length>clickBefore,'点击立即生成音频节点');
audio.play('pickup');
assert.ok(notes.length > 0, '音效仍然出声');

// ② 首领主题：起一个时钟、不叠加、能停、能把场景配乐还回来
audio.setBoss(true);
assert.equal(timers.size,2,'首领主题增加一个时钟');
audio.setBoss(true);
assert.equal(timers.size,2,'重复开始不能叠加时钟');
const bossBeat=[...timers.values()][1];
for(let i=0;i<18;i++)bossBeat();
const freqs=notes.map(n=>n.frequency.value);
assert.ok(freqs.includes(440) && freqs.includes(523.3) && freqs.includes(659.3),'主题应有可辨识的旋律音');
assert.ok(freqs.includes(110) && freqs.includes(87.3),'和声应走过至少两个根音');
audio.toggle();                       // 关掉音乐
audio.setBoss(false);
assert.equal(timers.size,1,'关闭音乐时结束战斗也必须清理首领时钟');
audio.toggle();                       // 打开音乐
audio.setBoss(true);
assert.equal(timers.size,2,'重新开战再次起时钟');
audio.setBoss(false);
assert.equal(timers.size,1,'结束后回到"只有场景配乐一个时钟"');

audio.setCombat(true);
assert.equal(timers.size,2,'普通战配乐也只增加一个时钟');
const regularInterval=intervals.get([...timers.keys()][1]);
assert.equal(regularInterval,60000/112/2,'普通战112BPM');
audio.setBoss(true);
assert.equal(timers.size,2,'普通战切首领不叠加主题时钟');
assert.equal(intervals.get([...timers.keys()][1]),60000/144/2,'首领144BPM更快');
audio.setBoss(false);audio.setCombat(false);
assert.equal(timers.size,1,'结束两类战斗只保留场景时钟');
for(const name of ['combatstrike','combatcritical','combatbite','combatclaw','combatslash','combatshot','combatrift','cardBreak']){const n=notes.length+noiseNodes.length;audio.play(name);assert.ok(notes.length+noiseNodes.length>n,'新音效真实创建节点 '+name);}

// ③ 战斗会真的切曲目（ui.js 的两个调用点都在）
assert.ok(/if \(en && en\.boss\) try\{ AudioFX\.setBoss\(true\); \}catch\(e\)\{\}/.test(uiCode), 'ui.js 战斗开始要切首领主题');
assert.ok(/if \(kind === 'end'\) \{[^}]*[\s\S]*?AudioFX\.setBoss\(false\)/.test(uiCode), 'ui.js 最后一击表现结束后要关首领主题');

// ④ 试听入口（这才是作者要删的）：函数、按钮、分支都不许在
assert.equal(code.includes('previewBoss'), false, 'audio.js 里不该再有 previewBoss');
assert.equal(audio.previewBoss, undefined, '导出接口里不该再有 previewBoss');
assert.equal(uiCode.includes('audio:boss-preview'), false, '设置里不该再有「试听首领曲」按钮');
assert.equal(/试听[^`'"<]*首领/.test(uiCode), false, 'ui.js 不该再出现"试听首领…"文案');
// 「音乐 / 音效 / 环境音」三个开关必须还在
assert.ok(/tgl\('audio:music'/.test(uiCode) && /tgl\('audio:sfx'/.test(uiCode) && /tgl\('audio:amb'/.test(uiCode), '三个声音开关仍在');

// ⑤ 真正的本地资源、短音池、场景和语音。缺媒体能力时仍保留柔和的回退音色。
const fallbackNotes=notes.length;
audio.play('good');
assert.deepEqual(notes.slice(fallbackNotes).map(n=>[n.frequency.value,n.type]),[[294,'sine'],[588,'sine']]);
const media=[],pending=new Map(),preferences={};
class AudioMock {
 constructor(src=''){this.src=src;this.paused=true;this.ended=false;this.count=0;media.push(this);}
 play(){this.paused=false;this.count++;return Promise.resolve();}
 pause(){this.paused=true;}
 removeAttribute(){this.src='';}
}
const newMixer=()=>new Function('window','setInterval','clearInterval','setTimeout','clearTimeout','console',src+'\nreturn AudioFX;')(
 {AudioContext:AudioContextMock,Audio:AudioMock,localStorage:{getItem:k=>preferences[k],setItem:(k,v)=>preferences[k]=v}},
 ()=>1,()=>{},(fn,ms)=>{const k=++serial;pending.set(k,{fn,ms});return k;},k=>pending.delete(k),console);
function flush(maxMs) {
 for(const [k,t] of [...pending])if(t.ms<=maxMs&&pending.delete(k))t.fn();
}
const crypto=require('node:crypto');
const files=[];
for (const folder of ['ambient','sfx']) {
 const dir=path.join(ROOT,'assets/audio',folder);
 const rows=JSON.parse(fs.readFileSync(path.join(dir,'sources.json'),'utf8'));
 assert.deepEqual(rows.map(r=>r.file).sort(),fs.readdirSync(dir).filter(s=>s.endsWith('.mp3')).sort());
 for (const entry of rows) {
   const data=fs.readFileSync(path.join(dir,entry.file));
   assert.ok(entry.seconds>0 && data.length>1000,entry.file);
   assert.equal(crypto.createHash('sha256').update(data).digest('hex'),entry.sha256,entry.file);
   files.push(entry);
 }
}
const rev='snd-'+crypto.createHash('sha256').update(files.sort((a,b)=>a.file<b.file?-1:1).map(r=>r.file+r.sha256).join('')).digest('hex').slice(0,16);
const sampled=newMixer();
const loops=()=>media.filter(a=>a.loop&&!a.paused);
const layer=id=>loops().find(a=>a.src.endsWith('/'+id+'.mp3?v='+rev));
const effects=()=>media.filter(a=>a.src.includes('/sfx/'));
const soundCount=()=>media.reduce((n,a)=>n+a.count,0);
sampled.init();
const beforeGoodNotes=notes.length;
sampled.play('good');
assert.equal(notes.length,beforeGoodNotes,'已播放木扣，不再另加提示音');
assert.ok(effects().some(a=>a.volume<=.20&&a.src.endsWith('/good.mp3?v='+rev)),'改用低音量木扣');
for(let i=0;i<30;i++) sampled.play('hit');
assert.equal(effects().length,6,'密集短音效最多六个实例');
assert.ok(effects().every(a=>a.src.endsWith('/hit.mp3?v='+rev)),'命中使用对应版本的本地素材');
const systemCount=soundCount();
for(let i=0;i<64;i++) sampled.notify('sys');
assert.equal(soundCount(),systemCount,'普通日志保持安静');
assert.equal(notes.length,beforeGoodNotes,'普通日志也不会另起合成音');
for(let i=0;i<24;i++)sampled.notify('good');
flush(0);
assert.equal(soundCount(),systemCount+1,'一批收获合并为一次反馈');
const mediaStart=media.length,control=newMixer();
control.init();
let starts=soundCount();
control.play('click');control.notify('good');control.play('creel');flush(0);
assert.equal(soundCount(),starts+1,'点击、成功日志和实际动作只响一次');
assert.ok(effects().some(a=>a.src.endsWith('/creel.mp3?v='+rev)),'保留入水声');
control.play('click');flush(0);
assert.equal(soundCount(),starts+2,'普通按钮仍有点击反馈');
control.play('click');control.toggleSfx();control.toggleSfx();flush(0);
assert.equal(soundCount(),starts+2,'重新开声音也不补放过期点击');
control.setHostSuspended(true);
media.length=mediaStart; // 丢弃独立混音器的记录。
for(let i=0;i<6;i++) sampled.play('woodwork');
assert.deepEqual(new Set(effects().map(a=>a.src.split('?')[0].split('/').pop())),new Set(['woodwork.mp3','woodwork-2.mp3','woodwork-3.mp3']));
sampled.setEnv(false,'rain');
sampled.setScene('sea');
const rain=layer('rain'),surf=layer('surf');
assert.ok(rain&&surf&&layer('hull'),'海面有海浪、船板和雨声');
sampled.setEnv(false,'rain');sampled.setScene('sea');
assert.ok(rain===layer('rain')&&rain.count===1&&surf.count===1,'重复渲染不重播');
const wetVolume=rain.volume;
sampled.playVoice('fishman',0);const spoken=media.at(-1);
assert.equal(spoken.src,'assets/audio/voices/fishman-0.mp3?v='+JSON.parse(fs.readFileSync(path.join(ROOT,'assets/audio/voices/manifest.json'),'utf8')).revision);
assert.ok(!spoken.paused&&rain.volume<wetVolume*.5,'对白开始环境音主动退后');
const stale=spoken.onended;
sampled.playVoice('linghui',6);const next=media.at(-1);
stale();
assert.ok(spoken.paused&&!next.paused&&rain.volume<wetVolume*.5,'旧音轨的迟到回调不会中断新对白');
next.onended();
assert.ok(next.paused&&rain.volume===wetVolume,'说完恢复环境音');
sampled.playVoice('smith',0);const failed=media.at(-1);failed.onerror();
assert.ok(failed.paused&&rain.volume===wetVolume,'播放失败不压住其他声道');
sampled.playVoice('fishman',0);const current=media.at(-1);
sampled.toggleSfx();
assert.ok(effects().every(a=>a.paused)&&!current.paused&&!rain.paused,'关音效不关语音和环境');
const quiet=soundCount();
sampled.play('trade');assert.equal(soundCount(),quiet,'静音禁止新的动作音');
sampled.toggleVoice();assert.ok(current.paused&&preferences.guyu_voice==='off','关语音立即停止');
const count=media.length;sampled.playVoice('fishman',1);assert.equal(media.length,count);
sampled.toggle();assert.equal(sampled.enabledState(),false);
assert.ok(!rain.paused&&!surf.paused,'关配乐后保留环境音');
sampled.toggleAmbient();assert.equal(loops().length,0,'关闭环境音立即停播');
const cold=newMixer();
assert.deepEqual([cold.enabledState(),cold.sfxState(),cold.voiceState(),cold.ambientState()],[false,false,false,false]);
sampled.toggleAmbient();sampled.toggleSfx();sampled.toggleVoice();sampled.toggle();
sampled.setScene('atlantis',true);assert.ok(layer('deep')&&loops().length===1,'潜水即停地表声音');
sampled.setScene('atlantis',false,{zone:'ch3Camp'});flush(500);
assert.ok(layer('village')&&layer('cave')&&!layer('rain'));
sampled.setScene('atlantis',false,{zone:'ch3Pumps',pumps:false});flush(500);
assert.ok(!layer('pumps')&&layer('deep'),'未通电听不见泵');
sampled.setScene('atlantis',false,{zone:'ch3Pumps',pumps:true});flush(500);
assert.ok(layer('pumps')&&layer('river')&&!layer('deep'));
sampled.setFire(true);sampled.setScene('camp',false,{inside:true});
assert.ok(layer('cabin')&&!layer('rain')&&!layer('fire'),'屋内雨点隔着屋顶');
sampled.setScene('camp',false,{inside:false});flush(500);
assert.ok(layer('fire')&&layer('rain')&&!layer('cabin'));
sampled.setEnv(true,'sun');flush(500);
assert.ok(layer('night')&&!layer('rain'));
sampled.setEnv(false,'storm');flush(500);
assert.ok(layer('storm')&&!layer('night'));
flush(12000);const roll=effects().find(a=>a.src.includes('thunder.mp3'));assert.ok(roll&&!roll.paused);
sampled.setScene('cave');flush(500);
assert.ok(roll.paused&&layer('cave')&&loops().length===1,'进洞不残留雷雨');
for(const s of ['sea','camp','river','bamboo','camp','forest','shore','river']) {
 sampled.setScene(s);assert.ok(loops().length<=6,'快速切景可回收旧层');
}
sampled.setEnv(false,'sun');flush(500);assert.ok(layer('river')&&loops().length===1);
sampled.setCombat(true);sampled.setEnv(false,'storm');assert.equal(loops().length,0,'战斗时变天不会唤回环境声');
sampled.setCombat(false);assert.ok(layer('storm'));
sampled.playVoice('linghui',2);sampled.play('hit');sampled.setFilmPlaying(true);sampled.setHostSuspended(true);
sampled.setHostSuspended(false);flush(60000);assert.ok(media.every(a=>a.paused),'切前台时影片仍有优先权');
sampled.setFilmPlaying(false);assert.ok(layer('river')&&layer('storm'));
assert.ok(media.filter(a=>a.src.includes('/voices/')).every(a=>a.paused),'恢复时不重复上一句');
sampled.toggleAmbient();flush(60000);
assert.ok(media.every(a=>a.paused)&&pending.size===0,'没有遗留雨声、回收任务或雷声计时器');
for(const f of ['assets/audio/voices/fishman-0.mp3','assets/audio/voices/linghui-0.mp3','assets/audio/sfx/hit.mp3','assets/audio/ambient/rain.mp3'])assert.ok(fs.statSync(path.join(ROOT,f)).size>1000,'本地打包 '+f);

for(const cue of ['petalboat','meadowglow','pinenibble','snowflight']){
  const channel=newMixer();channel.init();
  const count=soundCount();
  channel.play('click');channel.notify('good');channel.play(cue);flush(0);
  assert.equal(soundCount(),count+1,'季节彩蛋不会叠加点击声或普通收获声');
  assert.ok(effects().some(a=>a.src.endsWith('/'+cue+'.mp3?v='+rev)&&a.volume<=.32&&!a.paused),cue);
}

// 血线、海区和篝火可以在天气和地图不变时独立影响环境音。
{
 const viewSource=fs.readFileSync(path.join(ROOT,'js/ui/views/render.js'),'utf8');
 const state={difficulty:'normal',flags:{},day:1,scene:'camp',weather:'clear',buildings:{fire:-1},stats:{hp:80}};
 const document={body:{classList:{toggle(){}},style:{setProperty(){}}}};
 const calls=[];
 const fx={setFire:fire=>calls.push(['fire',fire]),setEnv(){},
   setScene:(scene,deep)=>calls.push(['scene',scene,deep]),setTension:tension=>calls.push(['tension',tension])};
 const View=new Function('document','Game','AudioFX',viewSource+'\nreturn GameRenderView;')(document,{isNight:()=>false,hpMax:()=>100},fx);
 const noop=()=>{};
 const render=View.create({$:sel=>sel==='#top-day'?{}:null,S:()=>state,skinOn:noop,
   renderTut:noop,renderTopbar:noop,renderObjective:noop,renderScene:noop,renderExtras:noop,
   bindLogGrip:noop,bindLogCollapseBtn:noop,fitStage:noop}).renderInner;
 render();
 calls.length=0;
 state.stats.hp=20;
 render();
 render();
 state.stats.hp=80;
 state.buildings.fire=0;
 render();
 state.scene='atlantis';
 state.zone='habitat';
 render();
 state.zone='trench';
 render();
 state.zone='abyss';
 render();
 assert.deepEqual(calls,[['tension',1],['fire',true],['scene','camp',false],['tension',0],
   ['scene','atlantis',false],['scene','atlantis',true]]);
}

console.log('声音主题、资源和混音行为检查通过，失败 0 项\nRESULT:PASS');
