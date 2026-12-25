/* 首领的战场机关、攻击预告与命中结算。 */
const BossEncounters = (() => {
  function crabStrike(combat, enemy, positioned, inRange, lines) {
    const plan = enemy.crabIntent;
    const player = positioned ? CombatField.open(combat).player : null;
    if (!plan) {
      const low = enemy.ehp * 2 <= enemy.emax;
      const surge = low && !!enemy.crabClamped;
      enemy.crabIntent = { lane: player?.lane ?? 1, surge };
      enemy.crabClamped = low && !surge;
      lines.push(surge ? '【闸浪】水正往你脚下涌，快往旁边躲！'
        : '【合钳】它举起了大钳，往旁边挪一格！');
      return inRange ? { damage: .8 } : null;
    }
    delete enemy.crabIntent;
    const hit = !player || (plan.lane === player.lane && player.depth <= 2 &&
      (plan.surge || player.depth >= 1));
    if (!hit) {
      lines.push(plan.surge ? '闸浪从旁边涌了过去。' : '它夹了个空，露出了甲壳间的缝隙。');
      if (!plan.surge) {
        enemy.def = 4;
        enemy.crabWeakUntil = combat.round + 2;
      }
      return null;
    }
    lines.push(plan.surge ? '【闸浪】一股水迎面压来。' : '【合钳】大钳拍了下来。');
    return { damage: plan.surge ? .7 : 1.25, push: plan.surge && !!player };
  }

  const valves = Object.freeze({left:{lane:0,depth:3}, right:{lane:2,depth:3}});
  function openValves(combat) {
    return Object.keys(valves).filter(key=>!combat.refugeValves?.[key]);
  }

  function valveAvailable(combat,key) {
    if (combat?.enemy?.id!=='refugeBoss' || !Object.hasOwn(valves,key) || combat.refugeValves?.[key]) return false;
    const {player}=CombatField.open(combat);
    return Math.abs(player.lane-valves[key].lane)+Math.abs(player.depth-valves[key].depth)<=1;
  }

  function closeValve(combat,key,lines) {
    if (!valveAvailable(combat,key)) return false;
    (combat.refugeValves ||= {})[key]=true;
    lines.push(key==='left'?'左阀关闭。':'右阀关闭。');
    if (!openValves(combat).length) {
      const boss=combat.enemies.find(enemy=>enemy.id==='refugeBoss');
      if (boss) boss.def=Math.min(boss.def,3);
      lines.push('两边的阀门都关上了。伏流的甲壳裂开了，趁现在！');
    }
    return true;
  }

  function damage(combat,enemy,amount,attacker=null,lines=null) {
    const floor=enemy.id==='refugeBoss' && openValves(combat).length ? 1 : 0;
    const actual=Math.min(Math.max(0,enemy.ehp-floor),amount);
    if (floor && actual < amount && lines) {
      const tip='阀门还开着，伏流会保住最后 1 点生命。先关掉两侧的阀门。';
      if (!lines.includes(tip)) lines.push(tip);
    }
    if (actual>0 && attacker) enemy.lastAttacker=attacker;
    enemy.ehp-=floor ? actual : amount;
    return actual;
  }

  function wellStrike(combat, enemy, lines) {
    const {player}=CombatField.open(combat);
    const plan=enemy.refugeIntent;
    if (!plan) {
      const cycle=(enemy.refugeCycle||0)+1;
      enemy.refugeCycle=cycle;
      if (cycle%2===0 && openValves(combat).length) {
        enemy.refugeIntent={kind:'draw'};
        lines.push('伏流身上的晶脉亮了。快关阀门，否则它下回合就能回血。');
      } else {
        const wave=enemy.refugeIntent={kind:'wave',lane:player.lane,surge:enemy.ehp*2<=enemy.emax};
        // 下半场分流。只封第二列，给当前站位保留一步能到的出口。
        if (wave.surge) {
          const exits=['left','right'].map(dir=>CombatField.availableStep(combat,dir)).filter(Boolean);
          if(exits.length) {
            const safe=exits[Math.floor(cycle/2)%exits.length].lane;
            wave.fork=3-player.lane-safe;
          }
        }
        lines.push(wave.fork!=null?'两列水面同时翻涌，快躲到水面平静的那一列！':'脚下的水冒起了泡，趁浪还没打来，赶快换一列！');
      }
      return null;
    }
    delete enemy.refugeIntent;
    if (plan.kind==='draw') {
      const amount=Math.min(enemy.emax-enemy.ehp,Math.round(enemy.emax*.08*openValves(combat).length));
      enemy.ehp+=amount;
      lines.push(amount?'阀门还开着，伏流恢复了 '+amount+' 生命。':'伏流没能恢复生命。');
      return null;
    }
    if (plan.lane!==player.lane && plan.fork!==player.lane) {
      lines.push('你避开了黑水。');
      return null;
    }
    lines.push('黑水迎面拍了过来。');
    return {damage:plan.fork!=null ? 1.7 : plan.surge ? 1.2 : 1, push:plan.fork!=null};
  }

  // 首领先让玩家行动，再执行已经预告的攻击。
  const patterns = new Map([
    ['westgateCrab', {intent:'crabIntent', strike:crabStrike}],
    ['refugeBoss', {intent:'refugeIntent', strike:(combat, enemy, positioned, inRange, lines)=>wellStrike(combat,enemy,lines)}],
  ]);
  const patternFor = id => patterns.get(id);

  return Object.freeze({patternFor,valves,openValves,valveAvailable,closeValve,damage});
})();
