/* 公告自检：把公告里的每一条，逐项对照代码/数据验证是否真的生效。
   注意：下面的条目主要对应 v1.05 那一版公告 + 后续追加项；新版本公告请同步往 _verify_all.js 里补条目。
   用法：node _audit_announcement.js */
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..', '..', '孤屿遗章-游戏 - 发布');
const DATA = fs.readFileSync(path.join(ROOT, 'js', 'data.js'), 'utf8');
const GAME = require('../../回归测试/helpers/runtime.js').engineSource(path.join(ROOT, 'js', 'game.js'));
const UI = require("../../回归测试/helpers/runtime.js").uiSource(path.join(ROOT, 'js', 'ui.js'));
const CSS = fs.readFileSync(path.join(ROOT, 'css', 'style.css'), 'utf8');
const AUDIO = fs.readFileSync(path.join(ROOT, 'js', 'audio.js'), 'utf8');
const HTML = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');

const store = {};
const fakeLS = { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } };
let ok = 0, bad = [];
const box = {};
new Function('localStorage', 'window', 'document', 'fs', 'ROOT', 'DATA', 'GAME', 'console', 'box',
  DATA + '\n' + GAME + '\n' +
  'Object.assign(box, this && {});' +
  'box.ITEMS=ITEMS; box.RECIPES=RECIPES; box.SCENES=SCENES; box.ENEMIES=ENEMIES; box.DIFFICULTIES=DIFFICULTIES;' +
  'box.FURNITURE=FURNITURE; box.DURA=DURA; box.RELICS=RELICS; box.PATCH_NOTES=PATCH_NOTES; box.REDEEM_CODES=REDEEM_CODES; box.Game=Game;'
)(fakeLS, {}, {}, fs, ROOT, DATA, GAME, console, box);
const { ITEMS, RECIPES, SCENES, ENEMIES, DIFFICULTIES, FURNITURE, DURA, RELICS, PATCH_NOTES, REDEEM_CODES, Game } = box;

const ck = (label, cond, extra) => { if (cond) { ok++; console.log('  ✓ ' + label + (extra ? '  —— ' + extra : '')); } else { bad.push(label); console.log('  ✗ ' + label + (extra ? '  —— ' + extra : '')); } };
const has = (hay, needle) => hay.indexOf(needle) >= 0;

console.log('=== 公告条目核对（v1.05）===');

console.log('\n【界面手感】');
ck('浮动导航按钮共用一层背景，点击区适合手机，保留安全区',
   /#nav button \{[^}]*min-width:44px;min-height:48px;/.test(CSS) &&
   !/#nav button \{[^}]*box-shadow:/.test(CSS) &&
   CSS.includes('env(safe-area-inset-right,0px)') && CSS.includes('--navh: env(safe-area-inset-bottom, 0px)'));
ck('咔哒音效：清脆 clickTick + 独立音效总线', /function clickTick\(\)/.test(AUDIO) && /function toggleSfx\(\)/.test(AUDIO) && /if \(!ctx \|\| !sfxOn\) return;/.test(AUDIO));
// 作者 2026-09-19：三个声音开关并成同一行（单按钮翻转）；皮肤包要花魂点解锁，所以是"切换/解锁"两种按钮
ck('设置面板：音乐/音效/环境音三开关 + 日志三档 + 皮肤包（真按钮，不是占位符）',
   /function settingsModal\(\)/.test(UI) && /tgl\('audio:music'/.test(UI) && /tgl\('audio:sfx'/.test(UI) && /tgl\('audio:amb'/.test(UI) &&
   /btn\('log:always'/.test(UI) && /btn\('log:fade'/.test(UI) && /btn\('log:hidden'/.test(UI) &&
   /btn\('skin:' \+ s\.id/.test(UI) && /data-askin=/.test(UI) && !/敬请期待/.test(UI));
ck('图鉴可达，签到已并入菜单下的商城每日赠礼',
   /id="btn-set"/.test(UI) && !/id="btn-codex"/.test(UI) && !/id="btn-sign"/.test(UI) &&
   /data-open="collection"/.test(UI) && /data-shop-gift/.test(UI) && /data-savemenu="starshop"/.test(UI) && /querySelectorAll\('\[data-open\]'\)/.test(UI));
ck('图鉴账号级、没存档也能看', /const st = S\(\) \|\| \{ seen: \{\}, killCount: \{\}, flags: \{\} \};/.test(UI) && /const seen = \(gameState\.run && gameState\.run\.seen\) \|\| \{\};/.test(GAME));

console.log('\n【大地图】');
ck('舞台铺满（不再锁 16:9）', /stage\.style\.width = w \+ 'px';/.test(UI) && !/Math\.round\(w \* 9 \/ 16\)/.test(UI));
// 作者 2026-09-15 定调：大地图【宽度=屏幕宽度】、只有上下能拖（横向锁死），热点跟着地图一起走
ck('地图宽度贴合屏幕 + 可上下拖（横向锁死）+ 热点跟着一起走',
   /function mapBox\(iw, ih, bw, bh\)/.test(UI) && /function bindPan\(sel, getPan, setPan, settle\)/.test(UI) &&
   /applyBox\('#map-arrows', box, deps\.mapPanY, 0\)/.test(UI) && /mapPanX = 0;/.test(UI));
// 曾试过"贴边浮动标签"和"滑出画面整条隐藏"，都不对。作者最终要求：
// 热点像印在地图上 —— 随图滑动、被屏幕裁掉就自然滑出去，不突然消失、不独立位移。
ck('地图热点完全锁定在地图上（不显隐、不独立位移、不贴边浮动）',
   /a\.classList\.remove\('offscreen'\)/.test(UI) && !/classList\.add\('offscreen'\)/.test(UI) &&
   /a\.style\.marginLeft = ''/.test(UI) && !/classList\.add\('pinned'/.test(UI) && !/\.map-arrow\.pinned \{/.test(CSS));
// 作者 2026-09-15 定调：回地图**要**自动对准当前所在地，但绝不越界（不出现黑边）；
// 热点本身仍然钉死在地图坐标上，不许有任何独立位移或动画（山顶、珍珠洞窟也一样）。
ck('★ 回地图自动对准当前所在地 + 不越界（热点仍只钉在地图坐标上）',
   /function centerMapOnHere/.test(UI) && /mapPendingCenter/.test(UI) &&
   /const limY = Math\.max\(0, \(box\.h - wrap\.clientHeight\) \/ 2\);/.test(UI) &&
   !/classList\.add\('arrow-below'/.test(UI) && !/classList\.toggle\('arrow-below'/.test(UI) && !/arrow-below/.test(CSS));
ck('第一章大地图显示天气', /mwo\.className = st\.scene === 'atlantis' \? '' : \(st\.weather === 'rain'/.test(UI));

console.log('\n【战斗与难度】');
ck('出手 = 时间追赶（比例攒出手 + 存活才进入最后一击同时结算）', /C\.accE = Math\.max\(0, Math\.min\(3, \(C\.accE \|\| 0\) \+ _spdE \/ _spdP\)\)/.test(GAME) && /if \(twin\) \{ if \(!C\.fled && gameState\.run\.stats\.hp > 0 && aliveNow\(\)\.length\) \{ doEnemyTurn\(\); doPlayerTurn\(\); \}/.test(GAME));
ck('防御效率 100/90/80/70', DIFFICULTIES.easy.defEff === 1 && DIFFICULTIES.normal.defEff === 0.9 && DIFFICULTIES.hard.defEff === 0.8 && DIFFICULTIES.legend.defEff === 0.7 && /defPart = myDef \* defEff/.test(GAME));
ck('群袭 50% 两只 + 触手必两只', /packAlways/.test(DATA) && /enemy\.packAlways \? 2 : \(chance\(0\.5\) \? 2 : 1\)/.test(GAME) && ENEMIES.tentacle.packAlways === 1);
ck('沉没之王「穿透」实装', /includes\('pierce'\)/.test(GAME) && (ENEMIES.sunkenKing.traits || []).includes('pierce'));

console.log('\n【生存与平衡】');
ck('冷热统一为体感温度，过冷 / 过热每小时扣血', /function temperatureInfo\(/.test(GAME) && /temp\.state === 'cold' \? 5 : 3/.test(GAME));
ck('潜水服保暖 +2', ITEMS.diveSuit.warm === 2 && ITEMS.diveSuit2.warm === 2);
ck('工具每高一级快 20%', /\(1 - \(tt - 1\) \* 0\.2\)/.test(GAME));
// 作者 2026-09-19：造价略微提高（6藤蔓+3木 → 8藤蔓+4木；耐久仍 10）
ck('渔网造价 藤蔓9+木材4、耐久 10（受 2026-09-22 配方配比调整影响：藤蔓≥5 份 ×1.1）', RECIPES.find(r => r.id === 'r_net').in.vine === 9 && RECIPES.find(r => r.id === 'r_net').in.wood === 4 && DURA.net === 10);
{
  Game.newGame('fisher','normal');
  const r=Game.S();r.tut=null;r.scene='camp';r.minute=0;r.day=Game.raidDay();
  r.flags.wolfRaidPending=0;r.flags.firstRaidDone=0;
  const protectedNight=Game.sleepForecast('normal').raid===null;
  r.flags.firstRaidDone=1;
  const unlocked=Game.sleepForecast('normal').raid?.raid>0;
  r.flags.firstRaidDone=0;r.day++;
  const legacy=Game.sleepForecast('normal').raid?.raid>0;
  const progression=[1,12,13,24,25,37,38,49,50,99].map(d=>{r.day=d;return Game.raidWolves();});
  ck('夜袭：首次之后才有随机，保留旧档兜底，50 天到顶 5 匹',protectedNight && unlocked && legacy && progression.join(',')==='1,1,2,2,3,3,4,4,5,5');
}
ck('草药膏生命健康各5 / 绷带生命15+止血 / 大煎蛋10', ITEMS.herbPaste.heal === 5 && ITEMS.herbPaste.healthRestore === 5 && ITEMS.bandage.heal === 15 && !ITEMS.bandage.healthRestore && !!ITEMS.bandage.stopBleed && ITEMS.bigOmelette.heal === 10);
ck('熏鱼/熏肉 需要 2 树枝', RECIPES.find(r => r.id === 'r_smokedfish').in.branch === 2 && RECIPES.find(r => r.id === 'r_smokedmeat').in.branch === 2);
ck('精神恢复下调（床 6/7/9/10、提神茶 14）', ['bed1','bed2','bed3','bed4'].map(b => FURNITURE.find(f => f.id === b).spirit).join(',') === '6,7,9,10' && ITEMS.tea.spirit === 14);
ck('河畔撒网后隔一天恢复，鱼竿照常可用', /riverNetBan = gameState\.run\.day \+ 1;/.test(GAME) && /后天再来撒网.*还可以用鱼竿钓/.test(GAME) && /riverNetBan\)\+1.*天能再撒网.*仍可用鱼竿钓/.test(GAME));

console.log('\n【邮箱】');
ck('旧公告保持撤下，本轮公告已起草并待批准', PATCH_NOTES.some(n=>n.version==='v1.13-interface'&&n.body.length>=3)&&PATCH_NOTES.every(n=>!n.approved));
{
  Game.newGame('fisher','normal');const m=Game.metaState();
  m.mailbox=[{notice:'v1.05'},{item:'namecard',qty:1},{notice:'v1.10'}];
  const list=Game.mailboxList();
  ck('旧公告移除但物资邮件保留',list.length===2 && list.some(x=>x.item==='namecard') && list.some(x=>x.notice==='v1.10'));
}
console.log('\n【重要修复】');
ck('死亡后继续游戏会清掉结算状态（结局按钮不再消失）', /function continueRun\(\)/.test(GAME) && /if \(gameState\.run\.ending\) gameState\.run\.ending = undefined;/.test(GAME) && /Game\.continueRun\(\)/.test(UI));
ck('山顶祭坛热点会重新亮起 + 可直接举行仪式', /function altarReady\(p\)/.test(GAME) && /ritualReady/.test(UI) && /祭坛 · 举行仪式/.test(UI));
ck('山顶祭坛：领奖才标记已搜刮（不会一点开就永久作废）',
   /if \(p\.once && p\.type !== 'adventure' && p\.type !== 'gather'\) gameState\.run\.flags\['pt_'\+p\.id\] = 1;/.test(GAME) && /function onceRewardMissing\(p\)/.test(GAME) && /祭坛 · 取回遗物/.test(UI));
ck('存档日志截到 200 条（存档瘦身）', /const LOG_KEEP = 200;/.test(GAME) && /copy\.log\.length = LOG_KEEP/.test(GAME));
ck('随机事件条件改成"全部满足"（雾天漏雨 bug 已修）',
   /function randomEventPool\(sceneId\)/.test(GAME) && /if \(c\.rain && !\(gameState\.run\.weather === 'rain' \|\| gameState\.run\.weather === 'storm'\)\) return false;/.test(GAME) && /if \(c\.houseBelow && !\(gameState\.run\.buildings\.house < c\.houseBelow\)\) return false;/.test(GAME));

console.log('\n【送礼码（不在公告/活动页）】');
{
  const codes = { HAPPY9: 'vampire', HAPPY8: 'dodge', HAPPY7: 'satchel', HAPPY6: 'bloodvest', HAPPY5: 'atlantisSeed' };
  const fine = Object.entries(codes).every(([c, rid]) => REDEEM_CODES[c] && REDEEM_CODES[c].relic === rid);
  ck('happy5~9 = 五个神物', fine && Object.keys(RELICS).length === 5, Object.keys(RELICS).join('、'));
  ck('resource1 = 10 金币', REDEEM_CODES.RESOURCE1 && REDEEM_CODES.RESOURCE1.item === 'coin' && REDEEM_CODES.RESOURCE1.qty === 10);
  ck('这些码没写进活动页/公告', !/HAPPY[5-9]|RESOURCE1/.test(UI) && !/HAPPY[5-9]|RESOURCE1/.test(JSON.stringify(PATCH_NOTES)));
}

console.log('\n【打包相关】');
ck('index.html 版本号已更新到本版', /BUILD_VER = 'v1\.\d+/.test(HTML) && /window\.BUILD_VER = '([^']+)'/.test(HTML) && (() => {
  const bv = (HTML.match(/window\.BUILD_VER = '([^']+)'/) || [])[1] || '';
  const qs = [...HTML.matchAll(/\?v=([^"]+)/g)].map(m => m[1]);
  return bv && qs.length >= 5 && qs.every(q => q === bv);   // 版本号必须和所有资源缓存参数一致，否则玩家浏览器会拿旧 js/css
})(), (HTML.match(/window\.BUILD_VER = '([^']+)'/) || [])[1]);

console.log('\n================ 汇总 ================');
console.log('通过 ' + ok + ' 项，失败 ' + bad.length + ' 项');
if (bad.length) { console.log('失败项：'); bad.forEach(b => console.log(' - ' + b)); }
console.log(bad.length ? 'RESULT:FAIL' : 'RESULT:PASS');

process.exitCode = bad.length ? 1 : 0;
