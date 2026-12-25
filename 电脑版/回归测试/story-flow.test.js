const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {createEngine} = require('./helpers/engine');

const root = path.resolve(__dirname, '../孤屿遗章-游戏 - 发布');
const view = (file, name, ...params) => new Function('Game', 'TOWN', 'ITEMS', 'document', 'window',
  fs.readFileSync(path.join(root, 'js/ui/views', file + '.js'), 'utf8') + ';return ' + name)(...params);

let passed = 0;
function check(name, fn) {
  fn();
  passed++;
  console.log('OK ' + name);
}

function fresh(initial) {
  const engine = createEngine({initial});
  const overlays = [];
  engine.G.bind({onOverlay: cfg => overlays.push(cfg)});
  if (!initial) engine.G.newGame('fisher', 'normal');
  return {...engine, overlays};
}

check('开场可回读，首次翻漂流物获得一次线索，重复点位无重复瓶', () => {
  const {G} = fresh();
  const state = G.S();
  assert.ok(G.storyKnown('wreck'));
  assert.equal(G.storyKnown('bottle'), false);
  state.scene = 'river';
  const point = G.pointsOf().find(p => p.id === 'river_drift');
  G.doPoint(point);
  assert.equal(G.invCount('driftbottle'), 1);
  assert.equal(G.storyKnown('bottle'), true);
  G.doPoint(point);
  assert.equal(G.invCount('driftbottle'), 1);
});

check('对岸默认分区可在零声望免费询问，货架仍用实际定价和声望', () => {
  const {G, ITEMS, overlays} = fresh();
  const state = G.S();
  const TOWN = new Function(fs.readFileSync(path.join(root, 'js/data.js'), 'utf8') + ';return TOWN;')();
  const trading = view('trading', 'TradingView', G, TOWN, ITEMS).create({
    S: G.S, itemIcon: id => `<img data-item="${id}">`
  });
  assert.equal(G.storyInteract('informant'), false);
  state.scene = 'shore';
  state.zone = null;
  state.fame = 0;
  const before = {stamina: state.stats.stamina, coin: G.invCount('coin'), tick: state.tick};
  assert.match(trading.infoModal(), /data-story="informant"/);
  assert.doesNotMatch(trading.infoModal(), /data-tbuy/);
  const tavern = G.pointsOf().find(p => p.id === 'town_info');
  G.doPoint(tavern);
  assert.equal(overlays.at(-1).kind, 'info');
  assert.equal(G.storyInteract('informant'), true);
  assert.equal(overlays.at(-1).title, '两张海图');
  assert.match(G.storyDiary().next, /瞭望台升到三级.*对岸的遗迹/);
  assert.deepEqual({stamina: state.stats.stamina, coin: G.invCount('coin'), tick: state.tick}, before);
  assert.equal(G.storyInteract('informant'), false);
  state.fame = 2;
  assert.match(trading.infoModal(), new RegExp(G.priceOf(150, false, 'seachart') + ' 金币'));
  assert.match(trading.infoModal(), /data-tbuy="informant:seachart"/);
  assert.match(trading.infoModal(), /data-item="seachart"/);
  assert.match(trading.infoModal(), /贝壳币含仓库余额/);
  assert.ok(trading.infoModal().includes('贝壳币 <b>'+G.tradeFunds()+'</b>'));
});

check('盐镇按已经读过的石板和值守册接话，交过领用单就不再指回旧地点', () => {
  for (const first of ['town', 'ruins', 'watch']) {
    const {G, overlays} = fresh();
    const s = G.S();
    const visit = () => { s.scene = 'shore'; s.zone = 'saltTown'; };
    const readWatch = () => {
      s.scene = 'atlantis'; s.zone = 'sanctum'; s.flags.boss_sunkenKing = 1;
      assert.equal(G.storyInteract('watch'), true);
    };
    if (first === 'watch') readWatch();
    if (first === 'ruins') s.flags.pt_ruins_slate = 1;
    visit();
    if (first === 'watch') assert.match(G.informantStory().speech, /许遥.*我姐/);
    assert.ok(G.storyInteract('informant'));
    if (first === 'town') assert.match(overlays.at(-1).text, /对岸.*石板/);
    else assert.doesNotMatch(overlays.at(-1).text, /去对岸|看看遗迹/);
    if (first === 'ruins') {
      assert.match(overlays.at(-1).text, /许遥/);
      assert.match(G.informantStory().speech, /回船/);
    }
    if (first !== 'watch') readWatch();
    visit();
    assert.match(G.informantStory().speech, /沉没之城.*交易机/);
    assert.doesNotMatch(G.informantStory().speech, /那是我姐/);
    s.scene = 'atlantis'; s.zone = 'city';
    assert.ok(G.storyInteract('receipt'));
    visit();
    assert.ok(G.storyInteract('informant'));
    assert.match(G.informantStory().speech, /留着门/);
    assert.equal(G.informantStory().hint, '');
    assert.equal(G.storyInteract('informant'), false);
  }
});

check('绕过盐镇仍可调查海底证据，回访只提交一次', () => {
  const {G, overlays} = fresh();
  const state = G.S();
  state.scene = 'atlantis';
  state.zone = 'city';
  assert.equal(G.storyInteract('decree'), false);
  assert.equal(G.storyInteract('ledger'), true);
  assert.equal(G.storyInteract('receipt'), true);
  assert.equal(G.storyKnown('map'), false);
  assert.equal(G.storyDiary().tide.filter(([title]) => title === '取货口的名牌').length, 1);
  state.zone = 'pearlCave';
  const decree = G.pointsOf().find(p => p.story === 'decree');
  assert.equal(G.pointEnergy(decree), 0);
  assert.equal(G.pointMinutes(decree), 0);
  G.doPoint(decree);
  assert.equal(overlays.at(-1).title, '封门令');
  state.scene = 'shore';
  state.zone = 'saltTown';
  G.storyInteract('informant');
  assert.equal(overlays.at(-1).title, '盐镇那一夜');
  assert.equal(G.storyKnown('returned'), true);
  assert.equal(G.storyInteract('informant'), false);
});

check('实战胜利依次留下卫兵与国王的证据，战斗中不打开叙事面板', () => {
  const {G, ENEMIES, overlays} = fresh();
  const state = G.S();
  state.scene = 'atlantis';
  state.zone = 'sanctum';
  const before = overlays.length;
  G.startFight(ENEMIES.deepGuard, true);
  assert.equal(G.storyInteract('escort'), false);
  G.endFight(true);
  assert.equal(G.storyKnown('guard'), true);
  assert.equal(G.storyKnown('king'), false);
  G.startFight(ENEMIES.sunkenKing, true);
  G.endFight(true);
  assert.equal(G.storyKnown('king'), true);
  assert.match(G.currentObjective(), /深水圣殿.*重启灯塔.*封存灯塔/);
  assert.equal(overlays.length, before+1);
  assert.match(overlays.at(-1).cinematic.frames[0].caption.zh, /王冠/);
});

check('旧档胜利和石板独立回读，未玩支线也能赴宴，重载后继续', () => {
  const {G, data, overlays} = fresh();
  const state = G.S();
  state.scene = 'atlantis';
  state.zone = 'sanctum';
  assert.ok(!G.pointsOf().some(p => p.story === 'escort'));
  assert.equal(G.storyInteract('escort'), false);
  state.killCount.sunkenKing = 1;
  state.flags.pt_cave_slate = 1;
  state.flags.settledEnding = 'A';
  state.flags.ended_S = 1;
  assert.equal(G.storyKnown('cave'), true);
  assert.equal(G.storyKnown('map'), false);
  const guard = G.pointsOf().find(p => p.story === 'escort');
  G.doPoint(guard);
  const invitation = overlays.at(-1);
  assert.equal(invitation.cinematic.title.zh, '公主的侍卫');
  assert.match(invitation.cinematic.frames[0].caption.zh, /公主救下来的人.*源能快用完了/);
  invitation.choices[1].ok();
  assert.equal(G.storyKnown('escort'), true);
  assert.equal(G.storyKnown('refuge'), false);
  state.zone = 'shipwreck';
  assert.equal(G.storyInteract('escort'), true);
  assert.match(overlays.at(-1).cinematic.frames[0].caption.zh, /正吃晚饭/);
  overlays.at(-1).choices[0].ok();
  assert.equal(overlays.at(-1).title, '第三章 · 地下聚落');
  assert.equal(G.storyKnown('refuge'), false);
  assert.equal(overlays.at(-1).cinematic.frames.length, 6);
  const choices = overlays.at(-1).choices;
  choices[0].ok();
  assert.equal(G.storyKnown('refuge'), true);
  assert.equal(state.combat.enemy.id, 'lampEel');
  assert.equal(state.combat.enemies.length, 1);
  assert.equal(state.flags.ch3IntroRoute, 'channel');
  G.endFight(false);
  assert.equal(G.storyKnown('patrol'), false);
  G.storyInteract('escort');
  overlays.at(-1).choices[0].ok();
  assert.match(overlays.at(-1).cinematic.frames[0].caption.zh, /又给你添了半碗粥/);
  overlays.at(-1).choices[1].ok();
  assert.equal(state.combat.enemies.length, 2);
  assert.ok(G.save().ok);
  const midFight = fresh(Object.fromEntries(data));
  assert.ok(midFight.G.load());
  assert.equal(midFight.G.S().combat.enemies.length, 2);
  midFight.G.endFight(true);
  assert.equal(midFight.G.storyKnown('patrol'), true);
  assert.equal(midFight.G.storyKnown('westChannel'), true);
  assert.match(midFight.overlays.at(-1).cinematic.frames[0].caption.zh, /两盏巡灯/);
  assert.ok(midFight.G.save().ok);
  assert.equal(G.storyKnown('westGate'), false);
  const restored = fresh(Object.fromEntries(midFight.data)).G;
  assert.ok(restored.load());
  assert.equal(restored.storyKnown('refuge'), true);
  assert.equal(restored.storyKnown('patrol'), true);
  assert.equal(restored.storyKnown('westChannel'), true);
  const routeNote = restored.storyDiary().main.find(([title]) => title === '旧西渠的石阶');
  assert.match(routeNote?.[1] || '', /第七根灯柱.*石阶.*岩壁/);
  assert.equal(restored.S().combat, null);
  assert.equal(restored.S().flags.settledEnding, 'A');
  assert.equal(restored.S().zone, 'shipwreck');
});

check('祭坛与海路不受灯塔分流影响，重启后获得侍卫邀请', () => {
  const {G, data, overlays} = fresh();
  G.addItem('slate', 3);
  G.addItem('dragonbone', 1);
  G.addItem('relic', 1);
  assert.equal(G.doEnding('endC').ok, true);
  assert.equal(G.storyKnown('outpost'), true);
  assert.ok(G.storyDiary().main.some(([title, text]) => title === '孤岛哨站' && /陆上哨站/.test(text)));
  const state = G.S();
  state.atlantis.stoneActive = 0;
  state.atlantis.visited = 1;
  state.scene = 'atlantis';
  state.zone = 'sanctum';
  state.killCount.sunkenKing = 1;
  assert.ok(G.storyDiary().main.some(([title, text]) => title === '石座下的残碑' && /法师.*源能封住.*陆地沉入海底.*护罩/.test(text)));
  assert.match(G.currentObjective(), /深水圣殿.*重启灯塔.*封存灯塔/);
  assert.deepEqual(Array.from(G.checkEndingActions(), a=>a.id), ['endS', 'endS2']);
  assert.equal(G.storyInteract('escort'), false);
  state.zone = 'shipwreck';
  assert.equal(G.doEnding('endS').ok, false);
  assert.equal(G.storyInteract('escort'), false);
  state.zone = 'sanctum';
  assert.equal(G.doEnding('endS').ok, true);
  assert.equal(state.atlantis.stoneActive, 0);
  assert.match(overlays.at(-1).cinematic.frames[0].caption.zh, /看见灯亮了.*源能快用完了/);
  assert.ok(G.pointsOf().some(p => p.story === 'escort'));
  assert.equal(G.doEnding('endS2').ok, false);
  assert.equal(G.doEnding('endS').ok, false);
  assert.equal(state.flags.ended_S2, undefined);
  overlays.at(-1).choices[1].ok();
  assert.ok(G.save().ok);
  const restored = fresh(Object.fromEntries(data)).G;
  assert.ok(restored.load());
  assert.equal(restored.storyKnown('escort'), true);
  assert.equal(restored.storyKnown('villageInvitation'), true);
  assert.deepEqual(Array.from(restored.checkEndingActions(), a=>a.id), ['settle_endS']);
});

check('封存后直接播放尾声，两处侍卫入口关闭，读档和结算保留选择', () => {
  const {G, data, overlays} = fresh();
  const state = G.S();
  state.scene = 'atlantis';
  state.zone = 'sanctum';
  state.killCount.sunkenKing = 1;
  state.atlantis = {unlocked:1, visited:1, stoneActive:1, camp:{furniture:{}, buildings:{}}, quest:0};
  assert.equal(G.doEnding('endS2').ok, true);
  assert.equal(state.atlantis.stoneActive, 1);
  const epilogue = overlays.at(-1);
  assert.equal(epilogue.cinematic.title.zh, '深海长眠');
  assert.match(epilogue.cinematic.frames[0].caption.zh, /引流阀.*灯一盏接一盏熄了/);
  assert.equal(G.storyInteract('escort'), false);
  assert.ok(!G.pointsOf().some(p=>p.story === 'escort'));
  assert.ok(G.pointsOf().some(p=>p.story === 'watch'));
  assert.equal(G.doEnding('endS').ok, false);
  assert.equal(G.doEnding('endS2').ok, false);
  assert.equal(state.flags.ended_S, undefined);
  assert.deepEqual(Array.from(G.checkEndingActions(), a=>a.id), ['settle_endS2']);
  epilogue.choices[0].ok();
  assert.match(overlays.at(-1).title, /结算前确认/);
  overlays.at(-1).choices[0].ok();
  assert.equal(state.ending, 'S2');
  assert.equal(state.flags.settledEnding, 'S2');
  G.S().flags.ended_A = 1;
  const refused = G.settleEnding('endA');
  assert.equal(refused.ok, false);
  assert.match(refused.reason, /结算过了。每个存档只能结算一次/);
  const restored = fresh(Object.fromEntries(data)).G;
  assert.ok(restored.load());
  restored.S().zone = 'shipwreck';
  assert.equal(restored.storyKnown('villageInvitation'), false);
  assert.equal(restored.storyInteract('escort'), false);
  assert.equal(restored.S().flags.settledEnding, 'S2');
});

check('封存旧档已经进村时仍可回访已记录的第三章', () => {
  const {G, data} = fresh();
  const state = G.S();
  state.scene = 'atlantis';
  state.zone = 'sanctum';
  state.killCount.sunkenKing = 1;
  state.flags.ended_S2 = 1;
  state.flags.settledEnding = 'S2';
  state.flags.storyClue_escort = 1;
  state.flags.storyClue_refuge = 1;
  state.flags.ch3IntroRoute = 'bridge';
  assert.ok(G.save().ok);
  const restored = fresh(Object.fromEntries(data));
  assert.ok(restored.G.load());
  assert.equal(restored.G.storyKnown('villageInvitation'), true);
  assert.equal(restored.G.storyInteract('escort'), true);
  restored.overlays.at(-1).choices[0].ok();
  assert.match(restored.overlays.at(-1).cinematic.frames[0].caption.zh, /又给你添了半碗粥/);
  assert.equal(restored.G.S().flags.settledEnding, 'S2');
  assert.deepEqual(Array.from(restored.G.checkEndingActions(), a=>a.id), []);
});

check('标题实图随资源发布，有存档先显示继续，空档优先开始', () => {
  let hasSave = true;
  const Game = {hasSave: () => hasSave};
  const app = {querySelectorAll: () => []};
  const document = {getElementById: () => null};
  const window = {__guyuLifecycleBound: true};
  const source = fs.readFileSync(path.join(root, 'js/ui/views/title.js'), 'utf8');
  const TitleView = new Function('Game', 'document', 'window', 'AudioFX', 'NoticeBadges', source + ';return TitleView')(
    Game, document, window, {setScene() {}}, {dot: () => '', refresh() {}});
  let hasRoom = false;
  const title = TitleView.create({$: () => app, dom: {dispose() {}}, roomSession: {available:()=>hasRoom,active:()=>false}});
  title.showTitle();
  assert.doesNotMatch(app.innerHTML,/id="btn-coop"/);
  hasRoom=true;
  title.showTitle();
  assert.match(app.innerHTML,/id="btn-coop"/);
  assert.match(app.innerHTML, /id="btn-load" class="title-primary"[\s\S]+id="btn-new"/);
  const asset = app.innerHTML.match(/<img src="([^"]+)"/)[1];
  assert.ok(fs.statSync(path.join(root, asset)).size > 0);
  hasSave = false;
  title.showTitle();
  assert.match(app.innerHTML, /id="btn-new" class="title-primary"/);
  assert.doesNotMatch(app.innerHTML, /id="btn-load"/);
  assert.match(app.innerHTML, /class="title-utility"[\s\S]+id="btn-bak"/);
});

console.log(`通过 ${passed} 项，失败 0 项\nRESULT:PASS`);
