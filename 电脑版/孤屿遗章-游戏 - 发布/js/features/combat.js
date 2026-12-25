/* combat：业务规则的唯一实现；Game 保留调用接口与装配。 */
const CombatRules = (() => {
  function create(deps) {
    const gameState=deps.gameState;
    const rnd=(...args)=>deps.rnd(...args);
    const chance=(...args)=>deps.chance(...args);
    const log=(...args)=>deps.log(...args);
    const change=(...args)=>deps.change(...args);
    const qtyParse=(...args)=>deps.qtyParse(...args);
    const invCount=(...args)=>deps.invCount(...args);
    const hasItem=(...args)=>deps.hasItem(...args);
    const removeItem=(...args)=>deps.removeItem(...args);
    const weaponTurnSlot=(...args)=>deps.weaponTurnSlot(...args);
    const drainWeapon=(...args)=>deps.drainWeapon(...args);
    const drainEquipSlot=(...args)=>deps.drainEquipSlot(...args);
    const applyHarm=(...args)=>deps.applyHarm(...args);
    const gainItem=(...args)=>deps.gainItem(...args);
    const isNight=(...args)=>deps.isNight(...args);
    const raidWolves=(...args)=>deps.raidWolves(...args);
    const save=(...args)=>deps.save(...args);
    const die=(...args)=>deps.die(...args);
    const sceneOf=(...args)=>deps.sceneOf(...args);
    const arriveAt=(...args)=>deps.arriveAt(...args);
    const showOverlay=(...args)=>deps.showOverlay(...args);
    const meleeWeapons=(...args)=>deps.meleeWeapons(...args);
    const buffV=(...args)=>deps.buffV(...args);
    const playerAtk=(...args)=>deps.playerAtk(...args);
    const rangedAtk=(...args)=>deps.rangedAtk(...args);
    const maxStam=(...args)=>deps.maxStam(...args);
    const playerDef=(...args)=>deps.playerDef(...args);
    const shieldBlock=(...args)=>deps.shieldBlock(...args);
    const enemyRange=(...args)=>deps.enemyRange(...args);
    const myAttackRange=(...args)=>deps.myAttackRange(...args);
    const myMoveSpeed=(...args)=>deps.myMoveSpeed(...args);
    const sweepInfo=(...args)=>deps.sweepInfo(...args);
    const hasHeavy=(...args)=>deps.hasHeavy(...args);
    const hasSure=(...args)=>deps.hasSure(...args);
    const heavyInfo=(...args)=>deps.heavyInfo(...args);
    const sureInfo=(...args)=>deps.sureInfo(...args);
    const coverReduceOf=(...args)=>deps.coverReduceOf(...args);
    const rollEnemyIntents=(...args)=>deps.rollEnemyIntents(...args);
    const combatSpeed=(...args)=>deps.combatSpeed(...args);
    const wNameOf=(...args)=>deps.wNameOf(...args);
    const temperatureInfo=(...args)=>deps.temperatureInfo(...args);
    const rangedWeapon=(...args)=>deps.rangedWeapon(...args);
    const hasRanged=(...args)=>deps.hasRanged(...args);
    const rangedKind=(...args)=>deps.rangedKind(...args);
    const rangedAcc=(...args)=>deps.rangedAcc(...args);
    const ammoConsume=(...args)=>deps.ammoConsume(...args);
    const cxCrit=(...args)=>deps.cxCrit(...args);
    const critMul=(...args)=>deps.critMul(...args);
    const sweepCdTotal=(...args)=>deps.sweepCdTotal(...args);
    const sweepMul=(...args)=>deps.sweepMul(...args);
    const vampRate=(...args)=>deps.vampRate(...args);
    const execThreshold=(...args)=>deps.execThreshold(...args);
    const revengeBonus=(...args)=>deps.revengeBonus(...args);
    const hasDualDagger=(...args)=>deps.hasDualDagger(...args);
    const wallBlockBonus=(...args)=>deps.wallBlockBonus(...args);
    const wallDurMul=(...args)=>deps.wallDurMul(...args);
    const rageAtkMul=(...args)=>deps.rageAtkMul(...args);
    const rageTakenMul=(...args)=>deps.rageTakenMul(...args);
    const ironTakenMul=(...args)=>deps.ironTakenMul(...args);
    const ironAtkMul=(...args)=>deps.ironAtkMul(...args);
    const awardExperience=(...args)=>deps.awardExperience(...args);
    const diaryAdd=(...args)=>deps.diaryAdd(...args);
    const nightmareInfusionBonus=(...args)=>deps.nightmareInfusionBonus(...args);
    const metaSave=(...args)=>deps.metaSave(...args);
    const metaState=(...args)=>deps.metaState(...args);
    const noteMissStreak=(...args)=>deps.noteMissStreak(...args);
    const metaBonus=(...args)=>deps.metaBonus(...args);
    const metaSettle=(...args)=>deps.metaSettle(...args);
    const hasRelic=(...args)=>deps.hasRelic(...args);
    const hpMax=(...args)=>deps.hpMax(...args);
const ATTACK_ACTS = ['attack', 'heavy', 'sure', 'sweep', 'ranged', 'throw'];

const ENEMY_HEAVY_MUL = 1.3;

function startFight(enemy, confirmed, prepare, continuation={}) {
    // 允许传数组："固定来两只"这种需要精确控制数量，不能靠 pack 的 50% 概率
    // （作者 2026-09-22：海盗出没的非头目日固定两只小喽啰）
    let group = null;
    if (Array.isArray(enemy)) { group = enemy.filter(Boolean); enemy = group[0]; }
    if (!enemy) return;
    if (!group && enemy.boss && !confirmed) {
      const run = gameState.run;
      showOverlay({ title:'危险 · ' + enemy.name, text:enemy.desc,
        cinematic:StoryScenes.bossOpening(enemy.id,deps.story.known('royalBadge')), canLeave:true, leaveChoice:1,
        leaveLabel:StoryScenes.line('撤退', 'Back away'), skipLabel:StoryScenes.line('跳过并迎战', 'Skip to battle'),
        choices:[
        { label:'迎战', ok:() => {
          if (gameState.run !== run || run.combat || run.death || run.ending) return;
          if (!prepare || prepare()) startFight(enemy, true, null, continuation);
        } },
        { label:'撤退', ok:() => log('你退远了些，等准备好了再来。', 'sys') },
      ]});
      return;
    }
    const diff = DIFFICULTIES[gameState.run.difficulty].enemyMul;
    const ehp = Math.round(enemy.hp * diff);
    const atk = Math.round(enemy.atk * diff);
    // 群袭（pack）：出现时 50% 概率同时来两只；标了 packAlways 的（触手哨兵）必来两只
    // 首次夜袭触发前，普通狼遭遇只来一匹；按实际夜袭标记判断，熬过预定日期也仍受保护。
    // 夜袭使用独立的 startRaidFight，不受此保护影响。
    const singleWolf = !continuation.coopAssist && enemy.id === 'wolf' && !gameState.run.flags.firstRaidDone;
    // 显式传数组时按数组来（数量精确，不走概率），普通狼仍遵守新手保护。
    const packN = singleWolf ? 1 : group ? group.length
      : ((enemy.traits || []).includes('pack') ? (enemy.packAlways ? 2 : (chance(0.5) ? 2 : 1)) : 1);
    const mkEnemy = () => ({ name:enemy.name, id:enemy.id, ehp, emax:ehp, atk, def:enemy.def, baseDef:enemy.def, spd:enemy.spd, range:enemy.range, traits:enemy.traits, isBoss: enemy.boss ? 1 : 0, desc:enemy.desc, cover:0, charged:0, heavy:0, intent:null });
    const enemies = []; for (let i = 0; i < packN; i++) enemies.push(mkEnemy());
    const C = {
      enemy: enemy, ehp, atk, def: enemy.def, spd: enemy.spd,
      enemies,
      round: 1, defending: false, usedItems: 0, summonTick: 0,
      accE: 0,   // 出手时间表：敌人攒了多少次出手没结算（速度 6 打 7 用它做出"第七轮连打两下"）
      log: [packN > 1 ? `遭遇了${enemy.name}×${packN}！` : `遭遇了${enemy.name}！`, enemy.desc],
      ranged: null,
      sweepCd: 0,        // 横扫冷却（时间单位/秒：每次出手推进 100/攻速）
      revenge: 0,        // 技能树「复仇」攒的反击层数
      multi: packN > 1,  // 开场是否多目标 —— 决定敌人会不会用蓄力/掩护/猛击
    };
    // ⚠️ 作者 2026-09-19：**取消了"进战斗自动射箭"**。
    //    以前装备弓/枪时一进战斗就自动先射 2~3 发（本来是"先手"的意思），玩家反馈"这不算先手，
    //    这是入场自动战斗"，而且那几发还可能抢掉神弓"第一次命中必会心"的特权。
    //    现在改成：带弓/枪（且有弹药）时 **第一轮你先出手**（先手 = 抢在敌人前面，而不是替你打），
    //    要不要射、要不要跑、要不要防御，全都由你点。
    const rn = hasRanged();
    if(enemy.id==='nightmareBoss') C.log.push('它扑过来了！当心接下来的恐吓和晕眩，离远些或举盾。');
    C.bowShots = 0;
    if (rn !== null) {
      const rw0 = rangedWeapon();
      const isGun = !!(rw0 && rw0.ammoItem);
      const ammoOk = rw0 ? (rw0.ammoItem ? invCount(rw0.ammoItem) > 0 : (invCount('eagleArrow') > 0 || invCount('arrow') > 0)) : false;
      if (ammoOk) {
        C.bowFirst = 1;   // 第一轮你先出手（enemyFirst 会被它压掉）
        C.log.push(isGun ? '你举枪瞄准，这一轮你先出手。' : '你搭箭拉弓，这一轮你先出手。');
      }
    }
    // 未建立战场网格时，非界面调用仍使用旧距离字段。
    const myRange = myAttackRange();                                     // 已含"有没有弹药"的判断
    const foeRange = C.enemies.reduce((m, e) => Math.max(m, enemyRange(e)), deps.RANGE_MELEE);
    C.dist = Math.max(myRange, foeRange);
    if (continuation.coopAssist) C.coopAssist=true;
    if (continuation.roadDestination) C.roadDestination = continuation.roadDestination;
    if (continuation.harvest) C.harvest = continuation.harvest;
    if (enemy.nightBuff && isNight()) {
      C.atk = Math.round(C.atk * 1.3);
      for (const e of C.enemies) e.atk = Math.round(e.atk * 1.3);
      C.log.push('周围太暗，敌人占了上风。');
    }
    C.spdP = combatSpeed(); C.spdE = enemy.spd; C.spdBank = 0;
    gameState.run.combat = C;
    CompanionBattle.place(gameState.run);
    if (enemy.id==='refugeBoss') CombatField.open(C,gameState.run.equipment);
    if(enemy.nightmare)NightStrike.setup(gameState.run,C);
    // 诱饵战先随背包一起落盘。预演时不弹战场，也不改正在游玩的旧局。
    if(gameState.staging)return;
    if (deps.callbacks.onFight) deps.callbacks.onFight('start', C);
    change();
  }

function divineCritRoll(C, weapon, dealt) {
    if (!weapon || !weapon.divineCrit || C.divineCritUsed) return null;
    C.divineCritUsed = 1;
    // 神弓属于弓：同样吃「弓术」的暴击倍率加成（1.5 / 1.8 / 2.1）
    return Math.round(dealt * critMul('bow'));
  }

function usesRangedAttack(act) {
    return act==='ranged' || (act==='attack' && !meleeWeapons().length && hasRanged()!==null);
  }

function meleeAttackWeaponId() {
    const id=gameState.run.equipment[weaponTurnSlot()], weapon=ITEMS[id];
    return weapon?.cat==='weapon' && !weapon.ranged ? id : null;
  }

function combatAccuracy(act, target, ranged=usesRangedAttack(act)) {
    if (act === 'sure') return 1;        // 必中：面板显示 100%，实际也跳过掷骰（见 fightAction）
    const temp = temperatureInfo();
    const thermalPenalty = temp.grace > 0 || temp.state === 'normal' ? 0 : 0.10;
    // 命中保底（作者 2026-09-22）：连续未命中时，未命中率每层 ×0.7。
    //   写成「命中率 = 1 − 未命中率 × 0.7^连空次数」，1 次没打中下次未命中率就降到 70%，
    //   2 次降到 49%……打多了总能打中，不至于出现"十打九空"的观感。命中即清零（missStreak 已有）。
    // ⚠️ 只在一场战斗进行中生效：missStreak 是"本场连续落空"，战斗外残留的旧计数不该影响命中面板
    const streak = gameState.run.combat ? (gameState.run.missStreak || 0) : 0;
    const pity = (r) => r + (1 - r) * (1 - Math.pow(0.7, streak));
    if (ranged) return Math.max(0.2, Math.min(1, pity(rangedAcc(rangedKind(rangedWeapon())) + (gameState.run.identity === 'hunter' ? 0.1 : 0) + buffV('accuracy') - thermalPenalty)));
    let rate = (gameState.run.statuses.fear ? 0.7 : 0.9) + (gameState.run.identity === 'hunter' ? 0.1 : 0) + buffV('accuracy') - thermalPenalty;
    // 武器自带命中加成（数值平衡 P2-2）：珊瑚刺刃 data 里写着 acc:0.1、描述也写"提高命中率"，
    // 但以前**从来没人读这个字段** —— 死数据。这里接上，顺便让"二章武器有卖点"成立。
    rate += ITEMS[meleeAttackWeaponId()]?.acc || 0;
    if (act === 'heavy') rate -= 0.2;
    if (act === 'sweep') rate -= 0.15;
    if (act === 'throw') rate -= 0.1;
    if (target && (target.traits || []).includes('evade')) rate -= 0.2;
    return Math.max(0.2, Math.min(1, pity(rate)));
  }

const equippedShield=()=>ITEMS[gameState.run.equipment.weapon2]?.cat==='shield';

function combatActionInfo(act, target) {
    const ranged=usesRangedAttack(act);
    const combat=gameState.run.combat;
    if (combat?.battleGrid && !CombatField.active(combat)) CombatField.open(combat,gameState.run.equipment);
    const grid=CombatField.active(combat);
    const steps=ranged?myAttackRange():deps.RANGE_MELEE;
    const range=grid?(act==='throw'?3:CombatField.weaponRange(steps)):steps;
    // 重击 / 必中：都是近战动作，且要先在技能树里学过（老存档由 migCombat2 补上重击）
    const available = act==='valve' ? BossEncounters.valveAvailable(combat,target)
                    : act==='defend' ? equippedShield()
                    : act==='ranged' ? hasRanged()!==null
                    : act==='flee' ? !!combat&&(!grid||CombatField.open(combat).player.depth===0)
                    : (act === 'heavy') ? (hasHeavy() && (meleeWeapons().length > 0 || !rangedWeapon()))
                    : (act === 'sure')  ? (hasSure() && (meleeWeapons().length > 0 || !rangedWeapon()))
                    : true;
    const approaching=ATTACK_ACTS.includes(act)&&(grid&&target
      ? (act==='sweep'? !combat.enemies.some(e=>e.ehp>0&&CombatField.reaches(combat,e,act,range))
        : !CombatField.reaches(combat,target,act,range))
      : !!(combat&&CombatField.range(combat,target)>range));
    // 指令图标、自动战斗的消耗预判和实际追击共用「走一步就能命中」的判定。
    let pursuit=false;
    if(approaching&&act==='attack'&&grid&&target&&combat.enemy?.nightmare&&
       combat.nightOpening===combat.round&&!combat.roomEncounter&&NightWatch.active(gameState.run)){
      const field=CombatField.open(combat),to=field.enemies.get(target);
      pursuit=!!to&&!field.shared&&Object.keys(CombatField.directions).some(dir=>{
        const p=CombatField.availableStep(combat,dir);
        return p&&CombatField.inReach(p,to,act,range,CombatField.diagonalMelee(field));
      });
    }
    return {available,accuracy:combatAccuracy(act,target,ranged),range,approaching:approaching&&!pursuit,pursuit,ranged,
      meleeId:!ranged&&ATTACK_ACTS.includes(act) ? meleeAttackWeaponId() : null};
  }

const combatEvents = new WeakMap();

function takeCombatEvents(C) {const events=combatEvents.get(C)||[];combatEvents.delete(C);return events;}

function fightAction(act, ti, enemyStep=null, roomRetreat=null) {
    const C = gameState.run.combat;
    if (!C || C.roomDown || gameState.run.death || gameState.run.ending) return;
    if(act==='flee'&&roomRetreat===true&&CombatField.active(C)&&CombatField.open(C).shared&&combatActionInfo('flee').available){
      C.fled=true;
      log(C.smoke?'浓烟掩护下，你全身而退！':'你从撤离区脱身了。');
      endFight(false);
      return;
    }
    if(act==='move'&&ti!=='server'){
      CombatField.open(C,gameState.run.equipment);
      if(!CombatField.availableStep(C,ti))return;
    }
    if (!enemyStep && !['attack','heavy','sure','ranged','sweep','throw','defend','item','flee','move','valve'].includes(act)) return;
    if (act==='move' && ti!=='server' && !Object.hasOwn(CombatField.directions,ti)) return;
    if (act === 'sweep' && !sweepInfo().usable) return;
    if (act === 'heavy' && !heavyInfo().usable) return;
    if (act === 'sure' && !sureInfo().usable) return;
    if (!combatActionInfo(act,act==='valve'?ti:undefined).available) return;
    if (act === 'throw' && (C.thrown || !(ITEMS[gameState.run.equipment.weapon] || {}).throw)) return;
    const events=[];combatEvents.set(C,events);
    const fx=(target,type,value=0,extra={})=>events.push({target,type,value,side:target?'player':'enemy',hpAfter:target?Math.max(0,target.ehp):Math.max(0,gameState.run.stats.hp),...extra});
    const aliveNow = () => C.enemies.filter(e => e.ehp > 0);
    const aliveList = aliveNow();
    if (!aliveList.length) { endFight(true); return; }
    const target = (C.enemies[ti] && C.enemies[ti].ehp > 0) ? C.enemies[ti] : aliveList[0];
    const en = C.enemy;
    const crabFight = en.id === 'westgateCrab';

    const bossPattern = BossEncounters.patternFor(en.id);
    const positioned = (act === 'move' || bossPattern || CompanionCare.fighter(gameState.run)) ? !!CombatField.open(C, gameState.run.equipment) : CombatField.active(C);
    if (crabFight && target.crabWeakUntil && C.round > target.crabWeakUntil) target.def = target.baseDef;
    const coordinated=positioned && !!CombatField.open(C).shared;
    const nocturnal=en.nightmare&&!coordinated&&!enemyStep&&NightWatch.active(gameState.run);
    const sign=nocturnal&&NightStrike.current(C);
    const opening=nocturnal&&C.nightOpening===C.round;
    if (positioned) {
      CompanionBattle.place(gameState.run);
      CombatField.open(C).petSwapped=false;
    }
    if(positioned)C.dist=CombatField.range(C,target);
    // 出手速度 = 这一下**实际用的那把武器**（混装远近时按用哪把算，不吃双持倍率；
    // 见 combatSpeed 里那条说明）。行动是射击就按远程算，其余按近战算。
    const anyRanged=usesRangedAttack(act);
    const myAtk = playerAtk(), myDef = playerDef(), mySpd = combatSpeed(anyRanged);
    const enSpd = (en && en.spd) || (C.enemies[0] && C.enemies[0].spd) || 10;   // 兜底：多敌/特殊战斗里 C.enemy 可能不全
    let first = en.traits.includes('first') || enSpd > mySpd;
    const defEff = (DIFFICULTIES[gameState.run.difficulty] && DIFFICULTIES[gameState.run.difficulty].defEff !== undefined) ? DIFFICULTIES[gameState.run.difficulty].defEff : 1;   // 防御效率：简单100%→传奇70%
    const roundLines = [];
    const support=positioned && !coordinated && !enemyStep ? CompanionAid.prepare(gameState.run,roundLines) : null;
    C.defending = (act==='defend'||enemyStep?.guard===true)&&equippedShield();   // 防御在敌人先手前生效，保护本次行动的全部来袭。

    // 敌人身上的持续伤害（磨刀石的血槽=流血；蝎毒淬刃=中毒）
    let valveClosed=false;
    let dotDown = 0;
    for (const e of enemyStep?[]:aliveNow()) {
      if (e.bleed > 0 || e.poison > 0) {
        const tick = (effect, damage, label) => {
          if (!(e[effect] > 0) || e.ehp <= 0) return;
          e[effect]--;
          const dealt = BossEncounters.damage(C,e,damage,null,roundLines);
          if (!dealt) return;
          fx(e,effect,dealt);
          roundLines.push(`${e.name}${label}（-${dealt}）。`);
        };
        tick('bleed',5,'还在流血');
        tick('poison',4,'毒发了');
      }
      if (e.ehp <= 0) { e.ehp = 0; dotDown++; roundLines.push(`${e.name}倒下了！`); }
    }
    if(dotDown&&nocturnal)dissolveEchoes();
    if (dotDown && !aliveNow().length) {
      C.finalEnemies = C.enemies.slice(); // Keep the real zero-HP targets for the final feedback frame.
      C.enemies = C.enemies.filter(e => e.ehp > 0); C.ehp = 0;
      C.log.push(roundLines.join(' ')); if (C.log.length > 20) C.log.shift();
      endFight(true); return;
    }

    function dissolveEchoes(){
      if(!nocturnal||en.id!=='nightmareBoss'||aliveNow().some(e=>e.id===en.id))return;
      const echoes=aliveNow().filter(e=>e.id==='nightmareEcho');
      for(const e of echoes){const before=e.ehp;e.ehp=0;fx(e,'hit',before);}
      if(echoes.length)roundLines.push('王座空了。那些残像也一起散了。');
    }
    const doPlayerTurn = () => {
      if (C.nightStun>0 && C.nightStunRound!==C.round) {C.nightStun--;roundLines.push('你还在发晕，没能出手。');return;}
      playerAction();
      if (positioned && act!=='flee' && act!=='item') CompanionBattle.act(gameState.run,target,roundLines,fx);
      if(nocturnal)dissolveEchoes();
    };
    const playerAction = () => {
      if (act==='valve') {valveClosed=BossEncounters.closeValve(C,ti,roundLines);return;}
      if(act==='move'){
        const d0=C.dist;
        const motion=ti==='server'?null:CombatField.step(C,ti);
        if(ti==='server')roundLines.push('你调整了站位。');
        if(motion){
          C.dist=CombatField.range(C,target);
          fx(null,'approach',0,{side:'player',from:d0,to:C.dist,fieldMotion:motion});
          roundLines.push('你调整了站位。');
        }else if(ti!=='server')roundLines.push('那一格已被占据。');
        return;
      }
      const accBase = (gameState.run.statuses.fear ? 0.7 : 0.9) + (gameState.run.identity === 'hunter' ? 0.1 : 0);
      const isAttack = (act === 'attack' || act === 'heavy' || act === 'ranged');
      // 距离不够 → 这一回合用来逼近（近战要贴身、远程要进射程）；不是白点，日志写清还差多少。
      // 需要多远才算够：明确点「射击」用远程距离；点「攻击」时——手里没近战武器就用远程距离
      // （和下面"没有近战就继续用弓/枪"的攻击逻辑一致），有近战就得贴身。
      const {range:need,approaching,pursuit}=combatActionInfo(act,target);
      if (ATTACK_ACTS.includes(act) && (approaching||pursuit)) {
        if(coordinated){roundLines.push('目标移出了攻击距离。');return;}
        const mv = myMoveSpeed(), d0 = C.dist;
        const motion=positioned?CombatField.closeIn(C,target,true,act,need):null;
        C.dist = positioned?CombatField.range(C,target):Math.max(0,C.dist-mv);
        fx(null,'approach',0,{side:'player',from:d0,to:C.dist,fieldMotion:motion});
        const far=positioned?!CombatField.reaches(C,target,act,need):combatActionInfo(act,target).approaching;
        if(!opening||!pursuit||far||!motion){
          roundLines.push(`你向它逼近（距离 ${d0} → ${C.dist}${far ? '，还要再靠近些' : '，已经够得着了'}）。`);
          return;
        }
        roundLines.push('你趁机上前一步。');
      }
      // 双手重武器横扫覆盖四周八格，命中略低。
      if (act === 'sweep') {
        if (C.sweepCd > 0) { roundLines.push(`横扫还不能用（再等 ${Math.ceil(C.sweepCd)} 秒）。`); return; }
        C.sweepCd = sweepCdTotal();
        let n = 0;
        for (const e of aliveNow()) {
          if (positioned && !CombatField.reaches(C,e,'sweep',1)) continue;
          if (!chance(combatAccuracy('sweep', e))) { fx(e,'miss');roundLines.push(`${e.name}及时伏低，横扫从它头顶掠过。`); continue; }
          let dealt = Math.max(1, Math.round(myAtk * sweepMul() * rageAtkMul() * ironAtkMul()) - e.def);   // 「阔刃横扫」0.8→1.4 倍；狂战/铁壁也吃
          if (e.traits.includes('stoneGuard')) { dealt = Math.max(1, Math.round(dealt * 0.75)); const rc = Math.max(1, Math.round(dealt * 0.25)); applyHarm(rc); roundLines.push(`石甲弹回了一部分伤害（生命 −${rc}）。`); if (gameState.run.stats.hp <= 0) gameState.run.stats.hp = 0; }
          const actualDamage=BossEncounters.damage(C,e,dealt,'player',roundLines);
          fx(e,'hit',actualDamage); n++;
          roundLines.push(`${e.name}挨了一记横扫，受到 ${actualDamage} 点伤害。`);
          if (gameState.run.stats.hp>0 && actualDamage>0 && vampRate()>0 && hasDualDagger()) {const heal=Math.min(hpMax()-gameState.run.stats.hp,Math.max(1,Math.round(actualDamage*vampRate())));if(heal>0){gameState.run.stats.hp+=heal;roundLines.push(`【嗜血狂刀】双刀饮血，回复 ${heal} 点生命。`);}}
          if (e.ehp <= 0) { e.ehp = 0; roundLines.push(`${e.name}被击倒了！`); }
        }
        roundLines.unshift(n ? `你抡起武器横扫一圈，扫中 ${n} 个目标！` : '你横扫一圈，却谁也没扫中。');
        drainWeapon();
        return;
      }
      // 出手权由上面那张"时间表"分配：你点一次就出手一次，多打的那几次会以"敌人不还手"的形式体现
      const strikes = 1;
      for (let si = 0; si < strikes; si++) {
        if (C.fled) return;
        const tg = (target && target.ehp > 0) ? target : aliveNow()[0];
        if (!tg) return;
      if (act === 'throw') {
        C.thrown = true;
        if (chance(combatAccuracy('throw', tg))) { gameState.run.missStreak = 0; const dmg = Math.max(1, Math.round(myAtk * 1.6) - tg.def); const applied=BossEncounters.damage(C,tg,dmg,'player',roundLines); fx(tg,'hit',applied);roundLines.push(`你奋力掷出长矛，命中${tg.name}，造成 ${applied} 点伤害！`); }
        else { fx(tg,'miss');noteMissStreak(); roundLines.push('长矛擦着它飞过，落空了。'); }
      } else if (act === 'attack' || act === 'heavy' || act === 'sure' || act === 'ranged') {
        const firedWeapon = anyRanged ? rangedWeapon() : null;
        // 技能树：狂战和铁壁影响近战与远程伤害。
        let dmg = Math.round((firedWeapon ? rangedAtk(firedWeapon) : myAtk) * rageAtkMul() * ironAtkMul());
        if (act === 'heavy') dmg = Math.round(dmg * 1.5);
        if (act === 'sure') dmg = Math.round(dmg * 1.0);   // 必中：不加倍，只保证命中
        // 两个技能各自的冷却（20 单位时间，与横扫同一套口径）：用了就进冷却
        if (act === 'heavy') C.heavyCd = deps.ACT_CD_BASE;
        if (act === 'sure') C.sureCd = deps.ACT_CD_BASE;
        const acc = combatAccuracy(act, tg, anyRanged);
        // ⛔ 「铁甲/免疫铁器」(ironImmune) 这条减免已按作者 2026-09-23 要求**移除**：
        //    金属武器数值本身就高，再给它们豁免减免等于双重优势，没必要。
        //    现在这条特性对所有武器一视同仁（不再有 7 折）。
        //    ⚠️ 别把它加回来（data.js 里 boneguard/guard/mechGuard 仍写着 ironImmune 这个 name，
        //       但代码里已不读它；如果将来要用，请重新设计而不是恢复旧阈值写法）。
        // 必中 = 跳过命中判定（1.0 倍伤害的代价就是不额外加成）；其余按命中率掷骰
        if (act === 'sure' || chance(acc)) {
          gameState.run.missStreak = 0;
          if (act === 'sure') roundLines.push('【必中】你抓住了它露出的破绽。');
          const pried = !anyRanged && gameState.run.equipment[weaponTurnSlot()]==='refugePry' &&
            (tg.id==='refugeShell'||tg.id==='refugePumpGuard');
          let critical=false;let dealt = Math.max(1, dmg - (pried?Math.floor(tg.def/2):tg.def));
          if (pried) roundLines.push('你顺着裂缝撬开了甲壳。');
          // 神弓（限定）：每场战斗的第一次**命中**必定会心一击。没打中不算，留到下一次命中。
          const divineDealt = divineCritRoll(C, firedWeapon, dealt);
          if (divineDealt !== null) { critical=true;dealt = divineDealt; roundLines.push('神弓射中了要害！'); }
          else if (chance(cxCrit())) { critical=true;const cm = critMul(firedWeapon); dealt = Math.round(dealt * cm); roundLines.push(cm > 1.5 ? `会心一击！（弓术加持 ×${cm}）` : `会心一击！`); }
          // 技能树「处决」：残血目标吃 +50%（触发写日志）
          if (execThreshold() > 0 && tg.emax > 0 && tg.ehp / tg.emax < execThreshold()) {
            dealt = Math.round(dealt * 1.5);
            roundLines.push(`【处决】${tg.name}已经受了重伤，这一击更狠。`);
          }
          // 技能树「复仇」：每挨一次打攒一层（最多 3 层），下一次攻击按**层数**加成、用完清零。
          // ⚠️ 以前层数只是"跨回合保留"，加成恒为 revengeBonus() 一层 —— 攒 3 层和攒 1 层伤害一样，
          //    和"攒 3 层反击"的说法不符（DPS 核查发现的 #5）。现在按层数乘上去，并把层数写进日志。
          if (C.revenge > 0 && revengeBonus() > 0) {
            const stacks = Math.max(1, Math.min(3, C.revenge));
            const mul = 1 + revengeBonus() * stacks;
            dealt = Math.round(dealt * mul);
            roundLines.push(`【复仇】你趁势反击（${stacks} 层 · +${Math.round((mul - 1) * 100)}% 伤害）。`);
            C.revenge = 0;
          }
          if (tg.traits.includes('stoneGuard')) { dealt = Math.max(1, Math.round(dealt * 0.75)); const rc = Math.max(1, Math.round(dealt * 0.25)); applyHarm(rc); roundLines.push(`石甲弹回了一部分伤害（生命 −${rc}）。`); if (gameState.run.stats.hp <= 0) gameState.run.stats.hp = 0; }
          // 敌人掩护：在场有敌人处于"掩护"状态时，受到的伤害 -30%（不叠加）
          const cr = coverReduceOf(C, tg);
          if (cr > 0) { dealt = Math.max(1, Math.round(dealt * (1 - cr))); roundLines.push(`敌人互相掩护（伤害 −${Math.round(cr*100)}%）。`); }
          const actualDamage=BossEncounters.damage(C,tg,dealt,'player',roundLines);
          const daggerVamp=!anyRanged && act!=='throw' && hasDualDagger() ? vampRate() : 0;
          fx(tg,critical?'critical':'hit',actualDamage);

          // 双持时在日志里标出"这一刀用的是哪把"（伤害与耐久都跟着这把走）
          // ⚠️ 这里以前传的是 meleeWeaponNow() 返回的**物品对象**，又去取它的 .id ——
          //    可绝大多数物品条目（石矛/石匕/铁剑…）根本没有 id 字段，于是 id=undefined →
          //    wNameOf(undefined) 抛异常。而这一行在"伤害已经结算(tg.ehp 已经扣了)、界面还没刷新"的中间，
          //    双持两把近战武器时每次命中都会炸，于是出现三个看起来无关的怪现象：
          //      ① 怪掉血了但血条/日志都不动（updateCombat 根本没被调到）
          //      ② 武器耐久永远不掉（drainWeapon 在抛异常那行之后，压根没执行）
          //      ③ 战斗卡住（endFight 也走不到，敌人血量为负也不会结束）
          //    现在直接取"这一挥用的是哪个装备槽"的 id（drainWeapon 之后才换手，所以这里仍是当前这把）。
          const usedW = (!anyRanged && !C.thrown && meleeWeapons().length > 1) ? gameState.run.equipment[weaponTurnSlot()] : null;
          const wTag = usedW ? `〔${wNameOf(usedW)}〕` : '';
          roundLines.push(`你${anyRanged ? (firedWeapon && firedWeapon.ammoItem ? '开枪射击，命中' : '拉弓射箭，命中') : act === 'heavy' ? '奋力重击' : act === 'sure' ? '稳稳命中' : '攻击'}${tg.name}${wTag}，造成 ${actualDamage} 点伤害。`);
          if (!anyRanged && act !== 'throw') drainWeapon();
          // 只按实际削掉的生命吸血，溢出伤害不回血；反伤致死也不能靠吸血复活。
          const healFromHit=(rate,label)=>{
            if(!(rate>0) || actualDamage<=0 || gameState.run.stats.hp<=0)return;
            const heal=Math.min(hpMax()-gameState.run.stats.hp,Math.max(1,Math.round(actualDamage*rate)));
            if(heal>0){gameState.run.stats.hp+=heal;roundLines.push(`${label}${heal} 点生命。`);}
          };
          healFromHit(daggerVamp,'【嗜血狂刀】双刀饮血，回复 ');
          if(hasRelic('vampire'))healFromHit(0.1,'吸血宝石吸回 ');
          if (gameState.run.weaponSharpen && gameState.run.weaponSharpen.bleed && chance(gameState.run.weaponSharpen.bleed)) { tg.bleed = (tg.bleed || 0) + 3; roundLines.push('刀刃划开了伤口，敌人开始流血。'); }
          if (C.coat > 0) { C.coat--; tg.poison = Math.max(tg.poison || 0, 3); roundLines.push(`${tg.name}中了蝎毒。`); }

          if (tg.ehp <= 0) { tg.ehp = 0; roundLines.push(`${tg.name}被击倒了！`); }
        } else { fx(tg,'miss');noteMissStreak(); roundLines.push(anyRanged ? '弹药擦着它飞过。' : '你的攻击落空了。'); }
        if (anyRanged) ammoConsume(firedWeapon);
        if (en.traits.includes('flee') && C.round >= 2 && tg.ehp > 0 && tg.ehp / tg.emax <= 0.4 && chance(0.5)) { roundLines.push(`${en.name}受了惊，转身逃走了！`); C.fled = true; C.enemyFled = true; }
      // ⛔ 防御**不回体力**（作者 2026-09-22 修复）：以前这里是「体力 +10」且没有上限，
      //    于是找个怪硬拖 15 回合就能刷满一管 150 体力 —— 体力系统形同失效，
      //    「回营地休息」这个决策也被删掉了。防御的收益只应该是"少挨打"（1.6 倍防御）。
      } else if (act === 'defend') { C.defending = true; roundLines.push('你摆出防御姿态。'); }
      else if (act === 'item') { C.usedItems++; roundLines.push('你使用了物品。'); }
      else if(act==='flee'){
        if(coordinated||!chance(CombatField.retreatChance(C,mySpd,enSpd)))roundLines.push('逃跑失败，你仍在战场上。');
        else {
          roundLines.push(C.smoke?'浓烟掩护下，你全身而退！':'你成功逃走了！');
          C.fled=true;
          C.smoke=false;
        }
      }
        if (isAttack && !aliveNow().length) return;   // 已经打死了，就不再补刀
      }
    };

    const doEnemyTurn = () => {
      if (C.fled) return;
      for (const e of aliveNow()) {
        if (gameState.run.stats.hp<=0) break;
        if(e.ehp<=0)continue;
        if (enemyStep?.unit!=null && e.roomIndex!==enemyStep.unit) continue;
        if(C.defending&&!equippedShield())C.defending=false;
        if(sign&&e.id===en.id){
          NightStrike.answer(gameState.run,C,e,sign,roundLines,fx,applyHarm);
          continue;
        }
        if(e.isBoss){e.intent=null;e.charged=0;}
        e.cover = 0;
        if (e.heavy) { e.def = (e.baseDef !== undefined) ? e.baseDef : ((ENEMIES[e.id] && ENEMIES[e.id].def) || 0); e.heavy = 0; }
        // 距离制：还没进它的攻击距离 → 这轮它先靠近（远程怪到 20 步就能开火）
        const er = positioned?CombatField.enemyRange(enemyRange(e)):enemyRange(e);
        if(positioned)C.dist=CombatField.range(C,e);
        if(positioned&&!coordinated&&!e.isBoss&&er===1&&!e.intent&&C.round%3===0){
          const motion=CombatField.yieldLane(C,e,C.round);
          if(motion){
            fx(e,'move',0,{side:'enemy',from:0,to:CombatField.range(C,e),attacker:e,fieldMotion:motion});
            roundLines.push(e.name+'让开了，后排的敌人跟了上来。');
            continue;
          }
        }
        // 已预告的机关按原来的落点结算。普通攻击在出手时重新判断距离。
        const targetingPet=enemyStep ? !!enemyStep.pet :
          positioned && (!bossPattern || (crabFight && !e.crabIntent)) &&
          CompanionBattle.targetPet(gameState.run,e,er,chance);
        const inRange=targetingPet || (positioned?CombatField.reaches(C,e,'attack',er):C.dist<=er);
        const pattern = bossPattern?.strike(C,e,positioned,inRange,roundLines);
        if (bossPattern && !pattern) continue;
        if (!inRange && !enemyStep && !pattern) {
          const mv = Math.max(1, Math.round(e.spd || 1)), d0 = C.dist;
          if (support?.('block',e)) { fx(e,'guard'); continue; }
          const board=positioned&&CombatField.open(C), origin=board&&board.enemies.get(e);
          const closer=origin&&board.pet&&!bossPattern&&CombatField.distance(origin,board.pet)<CombatField.distance(origin,board.player);
          const motion=positioned?CombatField.closeIn(C,e,false,'attack',er,closer?board.pet:null):null;
          C.dist=positioned?CombatField.range(C,e):Math.max(0,C.dist-mv);
          if(d0!==C.dist||motion){
            fx(e,'move',0,{side:'enemy',from:d0,to:C.dist,attacker:e,fieldMotion:motion});
            roundLines.push(`${e.name}正在逼近（距离 ${d0} → ${C.dist}）。`);
          }
          if (positioned || C.dist > er) continue;      // 网格内移动消耗这次行动。
        }
        if(e.id==='nightmareBoss' && e._nightSkillRound===C.round)continue;
        if(e.id==='nightmareBoss') {
          e._nightSkillRound=C.round;
          const skill=C.round%4;
          if(skill===0 && C.enemies.length<3) {
            const hp=Math.round(e.emax*0.09);
            C.enemies.push({id:'nightmareEcho',name:'裂梦残像',ehp:hp,emax:hp,atk:Math.round(e.atk*.35),def:3,baseDef:3,spd:10,traits:[],cover:0,charged:0,heavy:0,intent:null});
            C.multi=true;roundLines.push('【分裂】王座裂开，一具残像爬了出来！');
            if(!C.echoHint){C.echoHint=true;roundLines.push('让残像留在红纹里，自己躲开。砸碎王座，残像也会消失。');}
            continue;
          }
          if(skill===0){roundLines.push('王座上的裂缝合上了。它没能分出新的残像。');continue;}
          if(skill===2) {
            if(C.defending) roundLines.push('你稳住呼吸，抵住了【恐吓】。');
            else {gameState.run.statuses.fear=Math.max(gameState.run.statuses.fear || 0,2);gameState.run.stats.spirit=Math.max(0,gameState.run.stats.spirit-8);roundLines.push('【恐吓】精神-8，命中降低。');}
            continue;
          }
          if(skill===3) {
            if(C.defending) roundLines.push('你护住头部，抵住了【晕眩】。');
            else {C.nightStun=1;C.nightStunRound=C.round;roundLines.push('【晕眩】下一次行动将被打断！');}
            continue;
          }
        } else if(!e.isBoss && e.traits.includes('dread') && C.round%4===0 && !C.defending && e.dreadRound!==C.round) {
          e.dreadRound=C.round;
          gameState.run.stats.spirit=Math.max(0,gameState.run.stats.spirit-3);roundLines.push('你听见有人在耳边说话。精神 −3。');
        }
        if(!e.isBoss && e.traits.includes('nightStun') && C.round%6===0 && !C.defending && C.nightStunRound!==C.round) {C.nightStun=1;C.nightStunRound=C.round;roundLines.push('尖叫声震得你眼前一黑。下次没法行动。');}
        // 蓄力：本回合不出手，下一击伤害翻倍
        if (e.intent === 'charge') { e.charged = 1; roundLines.push(`${e.name}正在蓄力，下一击伤害翻倍。`); continue; }
        // 掩护：本回合不出手，为全体友方（含自己）提供 30% 减伤，不叠加
        if (e.intent === 'cover') { e.cover = 1; roundLines.push(`${e.name}挡在前面，所有敌人受到的伤害减少 30%。`); continue; }
        if (support?.('ink',e)) { fx(null,'dodge',0,{attacker:e}); continue; }
        let eDmg = pattern ? Math.round(e.atk * pattern.damage) : e.atk;
        if (e.traits.includes('charge') && (enemyStep?enemyStep.seq:C.round) === 1) { eDmg = Math.round(eDmg * 2); roundLines.push(`${e.name}猛地冲了过来！`); }
        if (e.traits.includes('enrage') && e.ehp / e.emax < 0.3 && !opening) { eDmg = Math.round(eDmg * 1.5); roundLines.push(`${e.name}发狂了！`); }
        if (e.traits.includes('gun') && (enemyStep?enemyStep.seq:C.round) === 1) { eDmg += 10; roundLines.push('一声枪响，子弹朝这边飞来！'); }
        if (e.intent === 'heavy') { eDmg = Math.round(eDmg * ENEMY_HEAVY_MUL); e.def = 0; e.heavy = 1; roundLines.push(`${e.name}用力砸下，露出了破绽。它的防御暂时降到了 0。`); }
        if (e.charged) { eDmg *= 2; e.charged = 0; roundLines.push(`${e.name}蓄力完成，狠狠砸了下来！`); }
        // ⚠️ 数值平衡 P1-1：**乘算封顶**。上面这几条（charge ×2 × enrage ×1.5 × heavy ×1.5 × charged ×2）
        //    全乘算且无上限，理论最高 ×7.8 —— 轻装玩家会被一击秒杀，而且看不出是哪条叠出来的。
        //    封顶 ×4：仍然"很痛"（洞穴熊极限一击从 200+ 收到 ≤80），但不再秒杀。
        //    放在枪的 +10 之后统一生效，所以 gun 那条的固定加成不会把封顶顶穿太多。
        eDmg = Math.min(eDmg, Math.round(e.atk * 4));
        if (!targetingPet && e.traits.includes('water') && C.defending) { roundLines.push('水流冲散了你的防御。'); C.defending = false; }
        delete e.petTarget;
        if (targetingPet) {
          if (!enemyStep || enemyStep.pet===CompanionCare.fighter(gameState.run)?.id)
            CompanionBattle.hurt(gameState.run,e,eDmg,roundLines,fx);
          continue;
        }
        const armor = ITEMS[gameState.run.equipment.armor];
        const blk = shieldBlock();
        if (blk > 0 && chance(blk)) {
          fx(null,'guard',0,{attacker:e});
          roundLines.push(wallBlockBonus() > 0 ? `【盾墙】你举盾挡住了${e.name}的攻击。` : '你用盾牌挡下了这一击。');
          continue;
        }
        if (armor && armor.dodge && chance(armor.dodge)) { fx(null,'dodge',0,{attacker:e});roundLines.push('你侧身一闪，攻击擦着护甲掠过。'); continue; }
        if (hasRelic('dodge') && chance(0.10)) { fx(null,'dodge',0,{attacker:e});roundLines.push('护符一亮，你避开了这一击。'); continue; }
        if (nightmareInfusionBonus().dodge > 0 && chance(nightmareInfusionBonus().dodge)) { fx(null,'dodge',0,{attacker:e});roundLines.push('你闪进裂隙，躲过了攻击。'); continue; }
        // 防御效率按难度打折（简单 100% → 传奇 70%）；沉没之王的"穿透"再砍一半
        let defPart = myDef * defEff * (C.defending ? 1.6 : 1);
        if (e.traits.includes('pierce')) { defPart *= 0.5; roundLines.push(`${e.name}这一击能穿透一半防御。`); }
        let taken = Math.max(1, eDmg - Math.round(defPart));
        taken = Math.max(1, Math.round(taken * (1 - metaBonus().armor) * rageTakenMul() * ironTakenMul()));
        if (enemyStep?.volley) {
          if (C.defending) roundLines.push('你及时防住了齐射的额外伤害。');
          else { taken=Math.ceil(taken*1.5); roundLines.push('海盗头目下令齐射，伤害增加 50%！'); }
        }
        if (enemyStep?.aidGuard || support?.('guard',e)) taken=Math.ceil(taken/2);
        applyHarm(taken);fx(null,'taken',taken,{attacker:e,guarded:C.defending});
        roundLines.push(`${e.name}的攻击造成 ${taken} 点伤害。`);
        if (pattern?.push && !C.defending && gameState.run.stats.hp > 0) {
          const motion = CombatField.step(C, 'back');
          if (motion) {
            fx(null, 'approach', 0, { side:'player', fieldMotion:motion });
            roundLines.push('水把你往后推了一格。');
          }
        }
        if(armor && armor.hitHeal && gameState.run.stats.hp>0) { const heal=Math.min(armor.hitHeal,hpMax()-gameState.run.stats.hp); gameState.run.stats.hp+=heal; roundLines.push(`【神之甲】回复 ${heal} 点生命。`); }
        if (revengeBonus() > 0) { C.revenge = Math.min(3, (C.revenge || 0) + 1); roundLines.push('【复仇】你挨了一击，下次出手会更重。'); }
        drainEquipSlot('armor');
        drainEquipSlot('accessory');
        // 格挡成功不磨损。未挡住时沿用原先的概率，按装备栏里选中的那一件扣耐久。
        if (equippedShield() && DURA[gameState.run.equipment.weapon2] !== undefined && !chance(1 - wallDurMul())) {
          drainEquipSlot('weapon2','hit');
        }
        if (e.traits.includes('poison') && chance(0.35)) { gameState.run.statuses.poison = Math.max(gameState.run.statuses.poison, 3); roundLines.push('你中毒了！'); }
        if (['wolf','cavebear','leopard','shark'].includes(e.id) && chance(0.25)) { gameState.run.statuses.bleed = Math.max(gameState.run.statuses.bleed, 2); roundLines.push('伤口开始流血！'); }
      }
      for (const sb of aliveNow().filter(e => e.isBoss && e.traits.includes('summon'))) {
        // 按"回合"结算召唤：原来按 enemy 的出手次数，攻速高的敌人会疯狂刷小怪
        if (C.round % 3 !== 0 || C._summonedRound === C.round) continue;
        C._summonedRound = C.round;
        const mn = sb.id === 'wolfKing'
          ? { name:'狼王之爪', id:'wolfMinion', ehp:34, emax:34, atk:11, def:3, baseDef:3, spd:14, traits:[], isBoss:0, cover:0, charged:0, heavy:0, intent:null }
          : { name:'蛛网幼体', id:'spiderMinion', ehp:26, emax:26, atk:8, def:2, baseDef:2, spd:13, traits:[], isBoss:0, cover:0, charged:0, heavy:0, intent:null };
        C.enemies.push(mn); roundLines.push(`${sb.name}发出嘶吼，召来了${mn.name}！`);
      }
      if (gameState.run.stats.hp <= 0) gameState.run.stats.hp = 0;
    };

    if(enemyStep){
      doEnemyTurn();
      C.defending=false;
      C.log.push(roundLines.join(' '));if(C.log.length>20)C.log.shift();
      if(gameState.run.stats.hp<=0 && C.roomEncounter && !C.roomRescued &&
          CoopSession.status()?.peer?.encounter===C.roomEncounter.id && !CombatField.open(C).shared?.down?.length) {
        C.roomDown=true;
        gameState.run.stats.hp=1;
        C.log.push('你倒下了，队友可以用一次行动扶起你。');
        save();
        CoopSession.start();
      }
      if(gameState.run.stats.hp<=0){endFight(false);if(gameState.run.stats.hp<=0&&!gameState.run.death)die('你在战斗中倒下了。');}
      else if(deps.callbacks.onFight)deps.callbacks.onFight('update',C);
      return;
    }

    if (support) {
      for (const enemy of aliveNow()) {
        if (!support('push',enemy)) continue;
        const motion=CombatField.push(C,enemy);
        C.dist=CombatField.range(C,target);
        fx(enemy,'move',0,{side:'enemy',attacker:enemy,fieldMotion:motion});
        break;
      }
    }
    // 先手箭已经取消（作者 2026-09-19）：这里只做兜底清零，
    // 绝不能再 return —— 否则玩家点的这一次操作会被吃掉。
    C.bowShots = 0;
    // 带弓/枪且有弹药 → 第一轮你先出手（先手 = 抢在敌人前面，不替你打）
    const bowFirstNow = (C.bowFirst && C.round === 1);
    if (act === 'ranged' && first) first = false;
    // ---------- 出手时间表（时间追赶）：速度 = 每单位时间的出手次数 ----------
    // 你点一次 = 你出手一次；这期间敌人按 敌速/我速 的比例积累出手次数。
    // 例：你 6、敌人 7 → 每轮它积累 7/6：前 6 轮各出手 1 次（都比你先出手），
    //     第 6 轮积累到 2 次 → 它先打你一下，第 2 下与你这一击"同时结算"（你死了它也照样挨这一下）。
    const _spdP = Math.max(1, mySpd), _spdE = Math.max(1, enSpd);
    C.accE = Math.max(0, Math.min(3, (C.accE || 0) + _spdE / _spdP));
    let nE = Math.floor(C.accE + 1e-9);
    if(coordinated)nE=0;
    if (nE > 3) nE = 3;
    C.accE = Math.max(0, Math.min(2, C.accE - nE));
    // 刚遭遇、或闪身后抢回先手，不让慢武器在能还击前连挨几下。
    if(opening||nocturnal&&C.round===1)nE=Math.min(1,nE);
    const enemyFirst = !opening && !bowFirstNow && ((en.traits || []).includes('first') || _spdE > _spdP);   // 谁快谁先手（同速你先手；「先手」特性一定先；带弓第一轮你先）
    const twin = (nE >= 2);                    // 敌人这轮出手 ≥2 次 → 最后一次与你同时结算
    const before = enemyFirst ? (twin ? nE - 1 : nE) : 0;
    const openingSweep=act==='sweep'&&C.round===1&&!combatActionInfo(act,target).approaching&&aliveNow().every(e=>!e.isBoss);
    if(sign||nocturnal&&en.id==='nightmareBoss'){
      // 预告过的落点和源头的招式都等玩家做完决定。残像同一轮各行动一次。
      doPlayerTurn();
      if(!C.fled&&aliveNow().length&&gameState.run.stats.hp>0)doEnemyTurn();
    } else if (bossPattern) {
      doPlayerTurn();
      if (!C.fled && aliveNow().length && gameState.run.stats.hp > 0 && (nE > 0 || target[bossPattern.intent])) doEnemyTurn();
    } else if(openingSweep){
      doPlayerTurn();
      for(let i=0;i<nE;i++){if(C.fled||gameState.run.stats.hp<=0||!aliveNow().length)break;doEnemyTurn();}
    } else {
    for (let i = 0; i < before; i++) { if (C.fled || gameState.run.stats.hp <= 0) break; if (!aliveNow().length) break; doEnemyTurn(); }
    if (twin) { if (!C.fled && gameState.run.stats.hp > 0 && aliveNow().length) { doEnemyTurn(); doPlayerTurn(); } } // 仅最后一击同时结算；此前已死亡不能靠吸血复起。
    else if (enemyFirst) { if (!C.fled && gameState.run.stats.hp > 0 && aliveNow().length) doPlayerTurn(); }
    else {
      doPlayerTurn();
      for (let i = 0; i < nE; i++) { if (C.fled) break; if (!aliveNow().length) break; doEnemyTurn(); }
    }
    }

    C.defending = false;
    if(positioned)C.dist=CombatField.range(C,aliveNow().includes(target)?target:aliveNow()[0]);
    // 击杀后的"最终名单"：**先留一份**（含刚被打倒、ehp 已经是 0 的那只），再滤掉死的。
    // 作者 2026-09-25："最后一击之后……改成结算伤害后再停啊（对面血量应该显示 0）" ——
    //   UI 现在拿这份名单在停的那一秒里把血条画成 0；以前先滤掉再 endFight，
    //   界面上只能停着"扣血前"的画面。
    C.finalEnemies = C.enemies.slice();
    C.enemies = C.enemies.filter(e => e.ehp > 0);
    C.ehp = C.enemies.length ? C.enemies[0].ehp : 0;
    // 横扫冷却改成【时间制】（作者 2026-09-18）：每次出手推进 100/攻速 个时间单位。
    // 例：攻速 10 → 一次出手 10 秒 → CD 20 秒 = 两次出手后又能扫。
    if (act !== 'sweep' && C.sweepCd > 0) {
      C.sweepCd = Math.max(0, C.sweepCd - 100 / Math.max(1, combatSpeed(false)));
    }
    // 重击 / 必中 的冷却（与横扫同一套时间单位，基础 20）：这一下不是它、且还在转，就往前推一格
    if (act !== 'heavy' && (C.heavyCd || 0) > 0) C.heavyCd = Math.max(0, C.heavyCd - 100 / Math.max(1, combatSpeed(false)));
    if (act !== 'sure' && (C.sureCd || 0) > 0) C.sureCd = Math.max(0, C.sureCd - 100 / Math.max(1, combatSpeed(false)));

    if(!coordinated)rollEnemyIntents(C); // 合战的齐射与目标由共享战场预告。
    C.log.push(roundLines.join(' ')); if (C.log.length > 20) C.log.shift(); C.round++;
    if(nocturnal&&!C.fled&&C.enemies.length&&gameState.run.stats.hp>0){
      NightStrike.setup(gameState.run,C);
      if(C.nightOpening===C.round&&!C.nightSign)C.log.push('它还没站稳。你先出手，普通攻击可以追上一步。');
      const source=en.id==='nightmareBoss'&&!C.nightSign&&aliveNow().find(e=>e.id===en.id);
      if(source&&CombatField.partyInReach(C,source,CombatField.enemyRange(enemyRange(source)))){
        const tell=['分裂','撕裂','恐吓','晕眩'][C.round%4];
        C.log.push(C.round%4===0&&C.enemies.length>=3?'裂缝已经合上。趁现在！':'当心它的'+tell+'！');
      }
      if(C.log.length>20)C.log.splice(0,C.log.length-20);
    }
    if (valveClosed) save();

    if (C.fled) { endFight(false); return; }
    if (!C.enemies.length) { endFight(true); return; }
    if (gameState.run.stats.hp <= 0) { endFight(false); if(gameState.run.stats.hp<=0&&!gameState.run.death)die('你在战斗中倒下了。'); return; }
    if(positioned)CombatField.checkpoint(C);
    if (deps.callbacks.onFight) deps.callbacks.onFight('update', C);
    change();
  }

function endFight(win,roomSettled=false) {
    const C = gameState.run.combat;
    if (!C) return;
    if (win && C?.enemy?.id==='refugeBoss' && BossEncounters.openValves(C).length) return;
    if (win && !roomSettled && C?.roomEncounter && typeof CoopSession!=='undefined' && CoopSession.active()) return;
    if (C.fled && !C.enemyFled && CompanionCare.fighter(gameState.run)?.id==='dog')
      gameState.run.companions.dog.escaped=true;
    // 交给 UI 的收尾状态：win + **最终名单**（含刚被打倒的 0 血目标），
    // 让战斗结束停的那一秒里血条显示的是"这一击结算之后"的样子（作者 2026-09-25）。
    const broken=(C?.brokenItems || []).slice();
    const fin = { win: !!win, enemies: ((C && C.finalEnemies) || (C && C.enemies) || []).slice() };
    if (C.raid) {
      const {power, defense, guarded} = C.raidContext || {};
      gameState.run._raid = null;
      gameState.run.combat = null;
      if (win) {
        log('夜袭！你击退了狼群，守住了营地。' + raidComparison(power, defense), 'good');
        diaryAdd('夜里出没的恶狼被我打退了。');
      } else {
        raidLose(power, defense, guarded);
      }
      change();
      if (!gameState.run.death) save();
      if (deps.callbacks.onFight) deps.callbacks.onFight('end', fin);
      if(broken.length && gameState.run.stats.hp>0)showOverlay({title:'装备损坏',text:broken.map(id=>'你的'+ITEMS[id].name+'已损坏').join('\n'),choices:[{label:'知道了',ok:()=>{}}]});
      return;
    }
    const en = C.enemy;
    // 支援者获得自己的训练经验。剧情、路程、采集和掉落只结算给发起者。
    if(C.coopAssist || C.roomEncounter?.owner===false) {
      gameState.run.combat=null;
      if(win){
        const xp=en.boss?5:1;
        awardExperience('combat',xp);
        log('支援成功，战斗经验 +'+xp+'。','good');
      }else if(C.fled)log('你退出了支援。');
      change();
      if(gameState.run.stats.hp>0)save();
      if (deps.callbacks.onFight) deps.callbacks.onFight('end',fin);
      if (broken.length && gameState.run.stats.hp>0) showOverlay({title:'装备损坏',text:broken.map(id=>'你的'+ITEMS[id].name+'已损坏').join('\n'),choices:[{label:'知道了',ok:()=>{}}]});
      return;
    }
    const firstWin = win && !gameState.run.killCount[en.id];
    if (win) {
      if (gameState.run.weaponSharpen) { gameState.run.weaponSharpen.fights = (gameState.run.weaponSharpen.fights || 1) - 1; if (gameState.run.weaponSharpen.fights <= 0) { gameState.run.weaponSharpen = null; log('刀口钝了，该再磨一磨了。', 'warn'); } }
      gameState.run.killCount[en.id] = (gameState.run.killCount[en.id] || 0) + 1;
      if (!gameState.run.seen['mon_'+en.id]) { gameState.run.seen['mon_'+en.id] = 1; const mm = metaState(); mm.seenMon[en.id] = 1; metaSave(); log(`「图鉴」击败了：${en.name}`, 'sys'); }
      let got = [];
      for (const d of en.drops) {
        if (chance(Math.min(1, d.ch * (1 + metaBonus().luck)))) { const q = qtyParse(d.qty); if (gainItem(d.id, q)) got.push(`${ITEMS[d.id].name}×${q}`); }
      }
      log(`你击败了${en.name}！`, 'good');
      if (got.length) log(`战利品：${got.join('、')}。`, 'good');
      else log(`（${en.name}身上没留下什么可用的东西。）`, 'sys');
      // 战斗经验按怪强度分档：小怪+1 普通+2 精英+3 Boss+10
      // 经验：怪可以自带 exp（例：海底远程精英 +5），否则按强度分档；首领 15
      const xg = (en.exp !== undefined) ? en.exp : (en.boss ? 15 : (en.hp >= 100 ? 3 : en.hp >= 30 ? 2 : 1));
      awardExperience('combat',xg);
      log(`战斗经验 +${xg}。`, 'sys');
      if (en.boss) { gameState.run.flags['boss_'+en.id] = 1; diaryAdd(`我击败了${en.name}。`); }
      if (en.id === 'slateGuard') gameState.run.flags.slateGuardDone = 1;
      if (firstWin && en.id === 'slateGuard') deps.story.found('peak');
      if (firstWin && en.id === 'deepGuard') deps.story.found('guard');
      if (firstWin && en.id === 'sunkenKing') deps.story.found('king');
      if (firstWin && en.id === 'westgateCrab') deps.story.found('westGate');
      if (en.id === 'wolfKing') gameState.run.flags.wolfKingDone = 1;
      if (en.id === 'pirateBoss' && !gameState.run.laochao?.done?.c4) log('海盗头目倒下了。去盐镇告示板或找老潮领赏。', 'good');
      if (gameState.run.stats.hp < 20) diaryAdd('险胜一场，差点回不来。');
    } else if (C.enemyFled) {
      // 是"它"跑了，不是"你"跑了——以前两种情况共用一句话，容易误会成打死却没掉落
      log(`${en.name}受了伤，一溜烟跑掉了——什么都没留下。`, 'warn');
    } else {
      log(`你从${en.name}面前逃开了。`, 'warn');
    }
    gameState.run.combat = null;
    // 早期梦魇战仅在角色上记录采集点。新战斗的后续动作只属于本场。
    const legacy=en.nightmare&&!en.boss&&gameState.run.nightmareHarvest;
    const harvest=C.harvest || (legacy && !C.roadDestination && {...legacy,stage:'nightmare'});
    if(gameState.run.nightmareHarvest || harvest?.stage==='nightmare')gameState.run.nightmareHarvest=null;
    gameState.run._onFightWin=null;
    const roadDestination = C.roadDestination;
    if (gameState.run._roadAmbush) gameState.run._roadAmbush = null;
    const alive = gameState.run.stats.hp>0 && !gameState.run.death && !gameState.run.ending;
    const continued = win && alive;
    if(alive&&en.nightmare)NightWatch.result(gameState.run,en,win,log,diaryAdd);
    // 野兔逃跑时玩家仍在原地。只收尾已经扣过时间和次数的采集，不发击杀奖励、不放行守卫。
    const finishPaid = alive && !win && C.enemyFled && !roadDestination && C.harvest?.stage==='paid';
    if (deps.callbacks.onFight) deps.callbacks.onFight('end', fin);
      if(broken.length && gameState.run.stats.hp>0)showOverlay({title:'装备损坏',text:broken.map(id=>'你的'+ITEMS[id].name+'已损坏').join('\n'),choices:[{label:'知道了',ok:()=>{}}]});
    if (finishPaid || (continued && harvest)) deps.resumeHarvest(harvest);
    else if (continued && roadDestination && sceneOf(roadDestination)) {
      if (gameState.run.scene !== roadDestination) {
        log(`${en.name}倒下了，路通了。`, 'good');
        arriveAt(roadDestination);
      }
    }
    const savedByStory = continued && deps.story.afterVictory(en.id, firstWin);
    change();
    if (continued && en.id==='nightmareBoss' && gameState.run.difficulty==='nightmare') {
      gameState.run.flags.ended_N=1;gameState.run.flags.settled_N=1;gameState.run.flags.settledEnding='N';gameState.run.ending='N';
      metaSettle();save();if(deps.callbacks.onEnding)deps.callbacks.onEnding('N','');
    } else if ((win || finishPaid || alive&&en.nightmare) && !savedByStory) save();
  }

function combatItemReason(id) {
    const r=gameState.run, c=r?.combat, it=ITEMS[id];
    if (!c || c.roomDown || r.stats.hp<=0 || c.usedItems>=2 || !it || !hasItem(id)) return '无法使用';
    if (id==='smokeBomb') return c.smoke?'效果仍在':'';
    if (id==='poisonCoat') return c.coat>=3?'效果仍在':'';
    if (it.cat!=='med' || ![it.heal,it.healthRestore,it.cureInfection,it.curePoison,it.stopBleed,it.sta,it.water,it.spirit].some(Boolean)) return '战斗外使用';
    const {stats:s,statuses:f}=r;
    const useful=it.heal>0 && s.hp<hpMax() || it.healthRestore>0 && deps.healthValue()<100 ||
      it.cureInfection && f.infection || it.curePoison && f.poison || it.stopBleed && f.bleed ||
      it.sta>0 && s.stamina<maxStam() || it.water>0 && s.thirst<100 || it.spirit>0 && s.spirit<100;
    return useful?'':'无需使用';
  }

function useItemInFight(id) {
    if (combatItemReason(id) || !removeItem(id,1)) return false;
    const C=gameState.run.combat, it=ITEMS[id];
    C.usedItems = (C.usedItems || 0) + 1;   // 每场战斗最多 2 次道具：以前只检查不计数，等于可以无限用
    const leftTip = () => `（本场道具 ${C.usedItems}/2）`;
    if (id === 'smokeBomb') { C.smoke = true; C.log.push(`烟雾散开了，下一次逃跑一定能成功。${leftTip()}`); if (deps.callbacks.onFight) deps.callbacks.onFight('update', C); return true; }
    if (id === 'poisonCoat') { C.coat = 3; C.log.push(`武器上涂好了蝎毒。接下来命中三次，都会让敌人中毒。${leftTip()}`); if (deps.callbacks.onFight) deps.callbacks.onFight('update', C); return true; }
    const changes=deps.recover(it);
    C.log.push('你使用了'+it.name+'，'+changes.join('，')+'。'+leftTip());
    if (deps.callbacks.onFight) deps.callbacks.onFight('update', C);
    return true;
  }

function raidComparison(power, defense) {
    return Number.isFinite(power) && Number.isFinite(defense) ? `（防御 ${defense} vs 来袭 ${power}）` : '';
}

function raidLose(power, defense, guarded=false) {
    const r=gameState.run, lost=[];
    for (const id of Object.keys(r.inv)) {
      const item=ITEMS[id];
      if (!item || item.cat==='currency' || !chance(0.15)) continue;
      const q=Math.ceil(invCount(id)*0.2);
      if (q>0 && removeItem(id,q)) lost.push(item.name+' ×'+q);
      if (lost.length >= (guarded?1:2)) break;
    }
    const wall=r.buildings.wall, hp=r.stats.hp, health=deps.healthValue();
    r.buildings.wall=Math.max(0,wall-1);
    applyHarm(20);
    const details=[lost.length?'背包损失：'+lost.join('、'):'背包物资无损'];
    if (wall>0) details.push(BUILDING_CHAINS.wall[wall].name+' → '+BUILDING_CHAINS.wall[wall-1].name);
    details.push('生命 −'+(hp-r.stats.hp));
    if (health>deps.healthValue()) details.push('健康 −'+(health-deps.healthValue()));
    const report=(guarded?'豁耳犬守住了背包，这次最多丢一种物资。':'')+details.join(' · ')+'。';
    log('夜袭！营地失守了。'+report+raidComparison(power, defense),'danger');
    diaryAdd('昨晚没守住营地。'+report);
    if (gameState.run.stats.hp <= 0) die('你死在了夜袭里。');
  }

function startRaidFight(power, defense, guarded) {
    const diff = DIFFICULTIES[gameState.run.difficulty].enemyMul;
    const base = ENEMIES.wolf;
    const mk = () => ({ name:base.name, id:base.id, ehp:Math.round(base.hp*diff), emax:Math.round(base.hp*diff), atk:Math.round(base.atk*diff), def:base.def, spd:base.spd, traits:base.traits, isBoss:0, desc:base.desc });
    const wolfCount = raidWolves();   // 夜袭强度随时间变强：第 50 天到顶（5 匹），难度差别体现在狼本身的属性上
    const enemies = []; for (let i = 0; i < wolfCount; i++) enemies.push(mk());
    const CN = ['', '一', '两', '三', '四', '五'];
    const C = {
      enemy: base, ehp: enemies[0].ehp, atk: enemies[0].atk, def: base.def, spd: base.spd,
      enemies, round:1, defending:false, usedItems:0, summonTick:0,
      accE: 0,
      log:['狼群趁夜来袭！', `${CN[wolfCount] || wolfCount}匹${base.name}的绿眼睛在夜色里盯着你。`], ranged:null, raid:true, raidContext:{power, defense, guarded},
      dist: 0,   // 狼群扑上来就是贴身（远程先手那条在上面按需处理）
    };
    const rn = hasRanged();
    // 夜袭同样不再"入场自动射"：带弓/枪且有弹药 → 第一轮你先出手（作者 2026-09-19）
    if (rn !== null) {
      const rw2 = rangedWeapon();
      const isGun2 = !!(rw2 && rw2.ammoItem);
      const ammoOk2 = rw2 ? (rw2.ammoItem ? invCount(rw2.ammoItem) > 0 : (invCount('eagleArrow') > 0 || invCount('arrow') > 0)) : false;
      if (ammoOk2) { C.bowFirst = 1; C.log.push(isGun2 ? '你对准了最前面的狼。这一轮你先开枪。' : '你拉满了弓。这一轮你先放箭。'); }
    }
    C.spdP = combatSpeed(); C.spdE = base.spd; C.spdBank = 0;
    deps.inventory.resetSwingTurn();   // 双持换手从主手重新开始（DPS 核查 #6：这计数器以前跨战斗留着，新战斗第一刀用哪把要看上一场）
    gameState.run.combat = C;
    CompanionBattle.place(gameState.run);
    if (deps.callbacks.onFight) deps.callbacks.onFight('start', C);
    change();
  }

function nightRaid(w) {
    if (!w.story && !chance(w.raid)) return;
    gameState.run.flags.firstRaidDone = 1;      // 打过第一次夜袭之后，才允许"随机夜袭"
    const n = raidWolves();
    if (gameState.run.flags.xiaoman) log('小满推醒了你。「快起来，我听见外头有狼！」', 'warn');
    const power = n * rnd(8, 15);   // 来袭强度跟着狼数走：1 匹约 8~15，5 匹约 40~75
    let defense = w.def + playerAtk() * 2 + playerDef();
    if (invCount('gunpowder') > 0) {
      // ⚠️ 数值平衡 P1-3：**火药囤积漏洞**。原来写的是 `defense += invCount('gunpowder') * 10;`
      //    但只 `removeItem('gunpowder', 1)` —— 囤 10 桶能白拿 +100 防却只烧 1 桶，
      //    与文案"点燃一桶火药"完全不符，而且越囤越离谱。
      //    改成每场最多烧 3 桶（+30 封顶），扣减与实际消耗一致。
      const use = Math.min(invCount('gunpowder'), 3);
      defense += use * 10;
      removeItem('gunpowder', use);
      log(`你点燃 ${use} 桶火药。狼群往后退了几步。（防御 +${use * 10}）`, 'good');
    }
    showOverlay({
      title:'夜 袭',
      requiredChoice:true,
      text:`篝火边有动静。${n} 匹狼围住了营地。（营地防御 ${defense}）`,
      choices:[
        { label:'迎战狼群', hint:`对付 ${n} 匹狼，赢了就能保住物资。`, ok:()=>{
          startRaidFight(power, defense, w.guarded);
          save();
        } },
        { label:'守在营地', hint:'靠营地防御。失守会受伤，围墙和物资也可能受损。', ok:()=>{
          if (defense >= power) { log(`你守住了营地，狼群退了。（防御 ${defense} vs 来袭 ${power}）`, 'good'); diaryAdd('狼群在营地外转了几圈，天亮前走了。'); }
          else raidLose(power, defense, w.guarded);
          change();
          if (!gameState.run.death) save();
        } },
      ],
    });
  }
    return Object.freeze({startFight,divineCritRoll,combatAccuracy,combatActionInfo,takeCombatEvents,fightAction,endFight,useItemInFight,combatItemReason,raidLose,nightRaid});
  }
  return Object.freeze({create});
})();
