/* Three columns, six rows. Row zero is the retreat line. */
const CombatField = (() => {
  const fields = new WeakMap();
  const LANES = 3, ROWS = 6;
  const directions = Object.freeze({
    forward:[0,1], back:[0,-1], left:[-1,0], right:[1,0]
  });
  const distance = (a,b) => Math.abs(a.lane-b.lane)+Math.abs(a.depth-b.depth);
  const same = (a,b) => a.lane===b.lane&&a.depth===b.depth;
  const onBoard = p => p.lane>=0&&p.lane<LANES&&p.depth>=0&&p.depth<ROWS;
  const validPoint=p=>p&&Number.isInteger(p.lane)&&Number.isInteger(p.depth)&&onBoard(p);
  const offset = (p,d) => ({lane:p.lane+d[0],depth:p.depth+d[1]});
  const alive = combat => combat.enemies.filter(enemy=>enemy.ehp>0);
  const weaponRange = steps => steps>0?3:1;
  const enemyRange = steps => steps>=40?5:steps>=30?4:weaponRange(steps);
  const playerStartDepth = equipment => ITEMS[equipment?.weapon || equipment?.weapon2]?.ranged ? 0 : 2;
  const enemyStartDepth = enemy =>
    (typeof enemy.range==='number'?enemy.range>0:enemy.traits?.includes('gun')) ? 5 : 3;
  const diagonalMelee = field => !field.shared || field.shared.formation===true;
  const inReach = (a,b,act,reach,diagonal=true) => act==='sweep'||reach===1&&diagonal
    ? Math.max(Math.abs(a.lane-b.lane),Math.abs(a.depth-b.depth))===1
    : distance(a,b)<=reach;

  function valveAt(combat,point) {
    return combat.enemy?.id==='refugeBoss' && Object.values(BossEncounters.valves).some(p=>same(p,point));
  }
  function occupied(field, combat, point, moving) {
    return (moving && moving===field.pet && valveAt(combat,point)) ||
      field.player!==moving&&same(field.player,point) ||
      field.pet && field.pet!==moving && moving!==field.player && same(field.pet,point) ||
      field.allies?.some(p=>same(p,point)) ||
      alive(combat).some(enemy=>{
        const p=field.enemies.get(enemy);
        return p&&p!==moving&&same(p,point);
      });
  }
  function arrange(field, combat) {
    const order=[1,0,2];
    const unplaced=alive(combat).filter(enemy=>!field.enemies.has(enemy));
    unplaced.sort((a,b)=>enemyStartDepth(b)-enemyStartDepth(a));
    for(const enemy of unplaced){
      const ranged=enemyStartDepth(enemy)===5;
      const rows=ranged?[5,4,2,1,0,3]:[3,4,5,2,1,0];
      const available=rows.flatMap(depth=>order.map(lane=>({lane,depth})))
        .find(p=>!occupied(field,combat,p));
      if(available)field.enemies.set(enemy,available);
    }
  }
  function checkpoint(combat) {
    const field=fields.get(combat);
    if(!field)return;
    combat.battleGrid={player:{...field.player},
      ...(field.pet?{pet:{...field.pet}}:{}),
      enemies:combat.enemies.map(enemy=>{
        const point=field.enemies.get(enemy);
        return point?{...point}:null;
      })};
  }
  function open(combat,equipment) {
    let field=fields.get(combat);
    if(!field){
      field={player:{lane:1,depth:playerStartDepth(equipment)},enemies:new Map()};
      fields.set(combat,field);
      const saved=combat.battleGrid;
      if(validPoint(saved?.player))field.player={lane:saved.player.lane,depth:saved.player.depth};
      if(Array.isArray(saved?.enemies))combat.enemies.forEach((enemy,i)=>{
        const p=saved.enemies[i];
        if(validPoint(p)&&!occupied(field,combat,p))field.enemies.set(enemy,{lane:p.lane,depth:p.depth});
      });
      arrange(field,combat);
      if(validPoint(saved?.pet)&&!valveAt(combat,saved.pet)&&!occupied(field,combat,saved.pet))field.pet={lane:saved.pet.lane,depth:saved.pet.depth};
      checkpoint(combat);
    }
    arrange(field,combat);
    return field;
  }
  function range(combat,enemy) {
    const field=fields.get(combat), point=field?.enemies.get(enemy);
    return point?distance(field.player,point):combat.dist||0;
  }
  function reaches(combat,enemy,act,reach) {
    const field=open(combat), point=field.enemies.get(enemy);
    return !!point&&inReach(field.player,point,act,reach,diagonalMelee(field));
  }
  function partyInReach(combat,enemy,reach) {
    const field=open(combat), origin=field.enemies.get(enemy);
    return !!origin && [field.player,field.pet,...(field.allies||[])].some(
      p=>p&&inReach(origin,p,'attack',reach,diagonalMelee(field)));
  }
  function availableStep(combat,direction) {
    const field=open(combat), v=directions[direction];
    if(!v)return null;
    const to=offset(field.player,v);
    return onBoard(to)&&!occupied(field,combat,to,field.player)?to:null;
  }
  function move(from,to) {
    const previous={...from};
    Object.assign(from,to);
    return {from:previous,to};
  }
  function advance(field,mover,to) {
    // 主人可与自己的伙伴换位，撤退不会被伙伴堵死。
    if(mover===field.player&&field.pet&&same(field.pet,to)){
      Object.assign(field.pet,mover);
      field.petSwapped=true;
    }
    return move(mover,to);
  }
  function step(combat,direction) {
    const to=availableStep(combat,direction),field=open(combat);
    return to?advance(field,field.player,to):null;
  }
  function closeIn(combat,enemy,playersTurn,act='attack',reach=1,prey=null) {
    const field=open(combat), foe=field.enemies.get(enemy);
    if(!foe)return null;
    const mover=playersTurn?field.player:foe, target=playersTurn?foe:(prey||field.player);
    return pathStep(combat,field,mover,p=>inReach(p,target,act,reach,diagonalMelee(field)));
  }
  function pathStep(combat,field,mover,goal) {
    const legal=p=>onBoard(p)&&!occupied(field,combat,p,mover);
    const neighbors=p=>Object.values(directions).map(d=>offset(p,d)).filter(legal);
    const visited=new Set([mover.lane+':'+mover.depth]);
    const queue=neighbors(mover).map(point=>({point,first:point}));
    for(const {point,first} of queue){
      const key=point.lane+':'+point.depth;
      if(visited.has(key))continue;
      visited.add(key);
      if(goal(point))return advance(field,mover,first);
      for(const next of neighbors(point))if(!visited.has(next.lane+':'+next.depth))queue.push({point:next,first});
    }
    return null;
  }
  function petCell(combat,active) {
    const field=open(combat);
    if(!active) {delete field.pet;return null;}
    if(field.shared?.pets)return field.pet;
    const {player,pet}=field;
    if(pet&&!occupied(field,combat,pet,pet))return pet;
    const cells=[];
    for(let depth=0;depth<ROWS;depth++)for(let lane=0;lane<LANES;lane++)cells.push({lane,depth});
    const score=p=>distance(player,p)*4+Math.abs(p.depth-player.depth)+(p.depth>player.depth?2:0);
    field.pet=cells.sort((a,b)=>score(a)-score(b)).find(p=>!valveAt(combat,p)&&!occupied(field,combat,p,pet));
    return field.pet;
  }
  function follow(combat,foe,reach,guard) {
    const field=open(combat),{player,pet}=field;
    if(!pet || field.shared)return null;
    const clear=p=>onBoard(p)&&!occupied(field,combat,p,pet);
    if(guard){
      const behind=[0,-1,1].map(d=>({lane:player.lane+d,depth:player.depth-1})).filter(clear);
      const posts=behind.length?behind:[-1,1].map(d=>({lane:player.lane+d,depth:player.depth})).filter(clear);
      const safe=p=>posts.some(q=>same(p,q));
      if(!posts.length||safe(pet))return null;
      return pathStep(combat,field,pet,safe);
    }
    const target=field.enemies.get(foe);
    const ready=p=>inReach(p,target,'attack',reach);
    if(!target||ready(pet))return null;
    return pathStep(combat,field,pet,ready);
  }
  function pushSpot(combat,enemy) {
    const field=open(combat), p=field.enemies.get(enemy);
    if (!p || p.lane!==field.player.lane || distance(field.player,p)>2) return null;
    const to=offset(p,p.depth>field.player.depth?directions.forward:directions.back);
    return onBoard(to)&&!occupied(field,combat,to,p)?to:null;
  }
  function push(combat,enemy) {
    const to=pushSpot(combat,enemy);
    return to?move(open(combat).enemies.get(enemy),to):null;
  }
  function yieldSpot(combat,enemy,round) {
    const field=open(combat), front=field.enemies.get(enemy);
    if(!front||field.yieldedRound===round||!inReach(front,field.player,'attack',1,diagonalMelee(field)))return null;
    const rear=alive(combat).find(unit=>{
      const p=field.enemies.get(unit);
      return unit!==enemy&&enemyStartDepth(unit)===3&&p&&p.lane===front.lane&&p.depth>front.depth&&p.depth-front.depth<=2;
    });
    if(!rear)return null;
    return [directions.left,directions.right].map(d=>offset(front,d))
      .find(p=>onBoard(p)&&!occupied(field,combat,p,front))||null;
  }
  function yieldLane(combat,enemy,round) {
    const vacant=yieldSpot(combat,enemy,round);
    if(!vacant)return null;
    const field=open(combat);
    field.yieldedRound=round;
    return move(field.enemies.get(enemy),vacant);
  }
  function retreatChance(combat, playerSpeed, enemySpeed) {
    return combat.smoke?1:Math.min(.9,Math.max(0,.5+(playerSpeed-enemySpeed)*.05));
  }
  return Object.freeze({LANES,ROWS,open,range,active:combat=>fields.has(combat),reaches,partyInReach,
    checkpoint,petCell,follow,step,availableStep,closeIn,pushSpot,push,yieldLane,yieldSpot,retreatChance,distance,inReach,diagonalMelee,playerStartDepth,directions,enemyRange,weaponRange});
})();
