const assert = require('node:assert/strict');
const {createEngine} = require('./helpers/engine');

function fresh() {
  const engine = createEngine();
  const overlays = [];
  engine.G.bind({onOverlay: cfg => overlays.push(cfg)});
  engine.G.newGame('fisher', 'normal');
  engine.G.S().tut = null;
  return {...engine, overlays};
}

const {G, ENEMIES, overlays, data} = fresh();
for (const boss of Object.values(ENEMIES).filter(enemy => enemy.boss)) {
  G.startFight(boss);
  const opening = overlays.at(-1);
  const panels = opening.cinematic.frames;
  assert.equal(panels.length, 4, boss.id);
  assert.equal(new Set(panels.map(panel => panel.art)).size, 4);
  for (const lang of ['zh', 'en']) {
    assert.ok(panels.every(panel => panel.caption[lang]?.trim()));
    assert.equal(new Set(panels.map(panel => panel.caption[lang])).size, 4);
  }
  if (boss.id === 'westgateCrab') assert.match(panels[1].inspect.note.zh, /梁远，留在闸口举灯/);
  opening.choices[1].ok();
  assert.equal(G.S().combat, null);
  const trial = fresh();
  trial.G.startFight(trial.ENEMIES[boss.id]);
  trial.overlays.at(-1).choices[0].ok();
  assert.equal(trial.G.S().combat.enemy.id, boss.id);
}
console.log('OK 所有首领均有四幅独立原画和双语分镜，撤退不进入战斗');

const run = G.S();
run.scene = 'atlantis';
run.zone = 'shipwreck';
const gate = G.pointsOf().find(point => point.id === 'atl_westgate');
assert.ok(gate);
const stamina = run.stats.stamina;
const overlayCount = overlays.length;
G.doPoint(gate);
assert.equal(overlays.length, overlayCount);
G.addItem('lightWeak', 1, true);
G.doPoint(gate);
overlays.at(-1).choices[1].ok();
assert.equal(run.stats.stamina, stamina);
assert.equal(run.combat, null);
G.doPoint(gate);
const engage = overlays.at(-1).choices[0].ok;
engage();
engage();
assert.equal(run.combat.enemy.id, 'westgateCrab');
assert.equal(run.stats.stamina, stamina - G.pointEnergy(gate));
console.log('OK 西闸照明门槛、撤退和迎战扣费');

const C = run.combat;
const crab = C.enemies[0];
C.accE = 1;
G.fightAction('move', 'back');
assert.equal(crab.crabIntent.lane, 1);
assert.equal(crab.crabIntent.surge, false);
assert.ok(G.save().ok);

const loaded = createEngine({initial:Object.fromEntries(data)});
assert.ok(loaded.G.load());
const battle = loaded.G.S().combat;
const savedCrab = battle.enemies[0];
assert.equal(savedCrab.crabIntent.lane, 1);
const hp = loaded.G.S().stats.hp;
loaded.G.fightAction('move', 'left');
assert.equal(loaded.G.S().stats.hp, hp);
assert.equal(savedCrab.def, 4);
assert.equal(savedCrab.crabIntent, undefined);
assert.ok(savedCrab.crabWeakUntil >= battle.round);
console.log('OK 预告可读档恢复并可换列躲避，随后露出破绽');

crab.ehp = Math.floor(crab.emax * .45);
G.fightAction('move', 'left');
C.accE = 1;
G.fightAction('move', 'forward');
assert.equal(crab.crabIntent.surge, false);
G.fightAction('move', 'forward');
C.accE = 1;
G.fightAction('move', 'back');
assert.equal(crab.crabIntent.surge, true);
const depth = C.battleGrid.player.depth;
G.fightAction('attack');
assert.equal(C.battleGrid.player.depth, depth - 1);
console.log('OK 半血后轮换合钳与闸浪，命中时推后一格');

G.endFight(true);
assert.equal(overlays.at(-1).cinematic.frames.length, 1);
assert.equal(G.storyKnown('westGate'), true);
assert.ok(G.storyDiary().tide.some(([title]) => title === '西闸撤离名单'));
assert.equal(G.invCount('anctDevice'), 1);
assert.equal(G.invCount('deepCoral'), 2);
assert.equal(G.pointAvailable(gate), false);
assert.ok(G.save().ok);
console.log('OK 首胜奖励和日记随存档保留，旧西闸不能重复刷');
console.log('通过 5 项，失败 0 项\nRESULT:PASS');
