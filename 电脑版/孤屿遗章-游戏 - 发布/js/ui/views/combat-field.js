/* The tactical board shares the combat state with the illustrated stage. */
const CombatFieldView = (() => {
  const moves={forward:'前进',back:'后退',left:'左移',right:'右移'};
  // 图形用同一套笔画绘制，避免设备缺少符号字体。
  const symbols={
    move:'M10 17V3M3 10l7-7 7 7',
    approach:'M5 4l5 5 5-5M5 10l5 5 5-5',yield:'M2 10h16M6 6l-4 4 4 4M14 6l4 4-4 4',
    shot:'M3 17L16 4M9 4h7v7M3 12v5h5',strike:'M4 14L14 4M8 16l8-8M4 9l5-5',
    charge:'M12 2L4 11h5l-1 7 8-10h-5z',cover:'M10 2L3 5v4q0 5 7 9 7-4 7-9V5z',
    heavy:'M10 3v8M10 16v.2',split:'M10 17v-6L4 5M10 11l6-6M4 10V5h5M11 5h5v5',
    wave:'M2 7q4-4 8 0t8 0M2 13q4-4 8 0t8 0',weak:'M10 2l8 8-8 8-8-8zM10 8v4'
  };
  const intents={
    approach:['approach','逼近'],yield:['yield','让位'],shot:['shot','射击'],strike:['strike','攻击'],
    charge:['charge','蓄力'],cover:['cover','掩护'],heavy:['heavy','重击'],
    split:['split','分裂'],tear:['strike','撕裂'],fear:['charge','恐吓'],stun:['heavy','晕眩']
  };
  function glyph(key){
    return '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="'+symbols[key]+'"/></svg>';
  }
  const retreatLevel=p=>p<.15?1:p<.35?2:p<.65?3:p<.85?4:5;

  function intent(combat,enemy) {
    if (enemy.id === 'westgateCrab') {
      if (enemy.crabIntent) return enemy.crabIntent.surge ? ['wave','闸浪'] : ['heavy','合钳'];
      return enemy.crabWeakUntil >= combat.round ? ['weak','甲缝暴露'] : ['strike','探钳'];
    }
    if (enemy.id==='refugeBoss') return enemy.refugeIntent?.kind==='draw' ? ['charge','吸能'] : enemy.refugeIntent?.kind==='wave' ? ['wave',enemy.refugeIntent.fork!=null?'双潮':'黑水涌动'] : ['weak','观察回流'];
    const sign=NightStrike.current(combat);
    if(sign&&enemy.id===combat.enemy.id)return ['wave',NightStrike.names[sign.t]];
    if(combat.nightOpening===combat.round&&enemy.id===combat.enemy.id)return ['weak','破绽'];
    const range=CombatField.enemyRange(Game.enemyRangeOf(enemy));
    if(!CombatField.partyInReach(combat,enemy,range))return intents.approach;
    if(enemy.id==='nightmareBoss'&&combat.round%4===0&&combat.enemies.length>=3)return ['weak','喘息'];
    if(enemy.id==='nightmareBoss')return intents[['split','tear','fear','stun'][combat.round%4]];
    const shared=CombatField.open(combat).shared;
    if(!shared&&range===1&&!enemy.intent&&combat.round%3===0&&CombatField.yieldSpot(combat,enemy,combat.round))return intents.yield;
    return intents[enemy.intent]||(enemy.charged?intents.heavy:range>1?intents.shot:intents.strike);
  }
  function mount(host) {
    host.innerHTML='<div class="board-arena" aria-label="三列战场"><div class="board-exit" aria-label="撤离区"><span class="board-exit-label">'+Locale.text('撤离区')+'</span><div class="board-odds">'+
      '<i></i>'.repeat(5)+'</div><button type="button" data-fact="flee" hidden>'+Locale.text('逃跑')+'</button></div><div class="board-threat" hidden aria-hidden="true"></div><div class="board-fork" hidden aria-hidden="true"></div><div class="board-night" aria-hidden="true"></div><div class="board-reach" aria-hidden="true"></div><div class="board-pieces"></div><div class="board-valves"></div><div class="board-moves"></div>'+
      '<div class="board-effects" aria-hidden="true"></div></div>';
    const arena=host.querySelector('.board-arena'),pieces=host.querySelector('.board-pieces');
    const controls=host.querySelector('.board-moves'),exit=host.querySelector('.board-exit');
    // 只收起空后排。需要时一次展开，避免追击途中棋盘反复缩放。
    let rows=4;
    const xy=point=>'left:'+((point.lane+.5)/CombatField.LANES*100)+'%;top:'+
      ((rows-.5-point.depth)/rows*100)+'%';
    let moveOpen=false,renderMoves=null,markup='',shownEnemy=0;
    function showReach(combat,act,range){
      const overlay=arena.querySelector('.board-reach');
      if(!act){overlay.innerHTML='';return;}
      const field=CombatField.open(combat), {player}=field;
      const marks=[];
      for(let depth=0;depth<rows;depth++)for(let lane=0;lane<CombatField.LANES;lane++){
        if((player.lane!==lane||player.depth!==depth)&&CombatField.inReach(player,{lane,depth},act,range,CombatField.diagonalMelee(field)))
          marks.push('<i style="'+xy({lane,depth})+'"></i>');
      }
      overlay.innerHTML=marks.join('');
    }
    arena.addEventListener('click',event=>{
      if(event.target.closest('.board-player.self')){
        moveOpen=!moveOpen;
        renderMoves?.();
      }else if(moveOpen){
        const moving=event.target.closest('[data-move]');
        if(moving?.disabled)return;
        moveOpen=false;
        // Keep the current control attached until the parent handles the click.
        if(moving)queueMicrotask(()=>renderMoves?.()); else renderMoves?.();
      }
    });
    arena.addEventListener('keydown',event=>{
      if(!moveOpen||!event.target.closest('.board-player.self'))return;
      const dir={ArrowUp:'forward',ArrowDown:'back',ArrowLeft:'left',ArrowRight:'right'}[event.key];
      if(dir){
        event.preventDefault();
        if(!event.repeat)controls.querySelector('[data-move="'+dir+'"]')?.click();
      }
    });
    function draw(combat,selected,idOf,esc,cutout,locked,portraitPath) {
      const field=CombatField.open(combat);
      const units=[field.player,field.pet,...(field.allies||[]),...field.enemies.values()];
      if(combat.enemy.boss || combat.enemies.some(e=>e.isBoss) || units.some(p=>p?.depth>=4)) rows=CombatField.ROWS;
      else if(field.player.depth>=3 || combat.enemies.length>1 || field.shared) rows=Math.max(rows,5);
      host.parentElement.style.setProperty('--board-rows',rows);
      arena.dataset.rows=rows;
      const night=arena.querySelector('.board-night'),sign=NightStrike.current(combat);
      const stamp=sign?rows+':'+sign.round+':'+sign.cells.join():'';
      if(night.dataset.stamp!==stamp){
        night.dataset.stamp=stamp;
        night.innerHTML=sign?sign.cells.filter(n=>n<rows*3).map(n=>
          '<i style="'+xy({lane:n%3,depth:Math.floor(n/3)})+'"></i>').join(''):'';
      }
      const boss = combat.enemies.find(e=>e.id==='refugeBoss'&&e.ehp>0);
      const wellPlan=boss?.refugeIntent;
      const plan = wellPlan?.kind==='wave' ? {lane:wellPlan.lane,surge:false}
        : combat.enemies.find(e => e.id === 'westgateCrab' && e.ehp > 0)?.crabIntent;
      const valves=arena.querySelector('.board-valves');
      valves.innerHTML=boss ? Object.entries(BossEncounters.valves).map(([key,point])=>{
        const closed=!!combat.refugeValves?.[key];
        const occupied=units.some(p=>p?.lane===point.lane && p.depth===point.depth);
        const label=key==='left'?'左阀':'右阀';
        const status=closed?'已关闭':wellPlan?.kind==='draw'?'回流':'开启';
        return '<button type="button" class="board-valve'+(closed?' closed':occupied?' occupied':'')+(!closed&&wellPlan?.kind==='draw'?' drawing':'')+'" data-fact="valve" data-valve="'+key+'" style="'+xy(point)+'" aria-label="'+esc(Locale.text(label)+' · '+Locale.text(status))+'" title="'+esc(Locale.text(label)+' · '+Locale.text(status))+(closed?'':' · '+esc(Locale.text('走到相邻格关阀')))+'"'+
          (!locked&&!closed&&BossEncounters.valveAvailable(combat,key)?'':' disabled')+'><span aria-hidden="true">'+(closed?'✓':'⊗')+'</span></button>';
      }).join('') : '';
      const threat = arena.querySelector('.board-threat');
      const fork=arena.querySelector('.board-fork');
      fork.hidden=wellPlan?.fork==null;
      if(!fork.hidden) fork.style.setProperty('--threat-lane',wellPlan.fork);
      threat.classList.toggle('split',!fork.hidden);
      threat.hidden = !plan;
      threat.classList.toggle('well-wave',wellPlan?.kind==='wave');
      if (plan) {
        threat.style.setProperty('--threat-lane', plan.lane);
        threat.classList.toggle('surge', plan.surge);
      }
      const peerStatus=CoopSession.status(),peer=peerStatus?.peer;
      const remoteSeat=peerStatus?3-peerStatus.seat:0;
      const remote=combat.roomEncounter&&peer?.encounter===combat.roomEncounter.id&&peer.battle;
      const peerPoint=field.shared?.actors[remoteSeat];
      const threatened=field.shared?.target;
      const all=CoopSession.colors,me=CoopSession.battleColor();
      const collision=remote?.color===me;
      const alternate=Object.keys(all).find(key=>key!==me);
      const myAim=all[collision&&peerStatus?.seat===2?alternate:me];
      const peerAim=all[collision&&peerStatus?.seat!==2?alternate:remote?.color];
      field.aim=selected||null;
      const avatar=id=>{
        const identity=Object.hasOwn(IDENTITIES,id)?id:Object.keys(IDENTITIES)[0];
        return '<img src="'+esc(identity==='linghui'?'assets/img/identities/linghui-avatar.png':portraitPath(identity))+'" alt="" draggable="false">';
      };
      const pet=CompanionCare.fighter(Game.S()),peerPet=field.shared?.pets?.[remoteSeat];
      if (pet && !field.pet && !field.shared) CompanionBattle.place(Game.S());
      const buddy=(id,point,owner,guard,seat)=>{
        if (!point || !Object.hasOwn(CompanionRules.animals,id)) return '';
        const label=esc(Locale.text(CompanionRules.animals[id].name)+' · '+Locale.text(guard?'偏防守':'偏进攻'));
        const tag=owner==='self'?'button type="button"':'span';
        const hot=field.shared?.targetPet && threatened===seat;
        return '<'+tag+' class="board-buddy '+owner+(hot?' threatened':'')+'" style="'+xy(point)+'" title="'+label+'" aria-label="'+label+'">'+
          '<img alt="" draggable="false" src="'+CompanionView.art(id)+'"><i aria-hidden="true">'+(guard?'◇':'↗')+'</i></'+tag.split(' ')[0]+'>';
      };
      const piecesHtml=combat.enemies.filter(e=>e.ehp>0&&field.enemies.has(e)).map(e=>{
        const id=idOf(e),asset=CombatStage.artFor(e);
        const [symbol,pending]=intent(combat,e);
        const label=Locale.text(pending);
        const status=combat.enemies.length===1 && host.parentElement.querySelector('#fight-targets .enemy-intent');
        if(status && !status.textContent.trim())
          status.innerHTML='<span class="intent-preview '+symbol+'">'+glyph(symbol)+esc(label)+'</span>';
        const img=asset?.img?'<img src="'+esc(cutout(asset.img))+'" alt="" draggable="false">':'';
        const markers=(id===selected?'<i class="board-aim" style="--aim:'+myAim+'"></i>':'')+
          (remote?.aim===id&&peerAim?'<i class="board-aim" style="--aim:'+peerAim+'"></i>':'');
        const size=e.isBoss?'boss':asset?.elite||asset?.miniboss?'elite':'small';
        return '<button type="button" class="board-enemy '+size+'" data-eid="'+id+'" data-board-enemy="'+id+'" style="'+xy(field.enemies.get(e))+'"'+
          ' aria-pressed="'+(id===selected)+'" aria-label="'+esc(e.name+' · '+label)+'" title="'+esc(e.name+' · '+label)+'">'+
          '<span class="board-aims">'+markers+'</span><span class="board-enemy-icon">'+img+'</span>'+
          '<span class="board-intent '+symbol+'" aria-hidden="true">'+glyph(symbol)+'</span></button>';
      }).join('')+(peerPoint?'<span class="board-player peer'+(field.shared.down?.includes(remoteSeat)?' fallen':'')+(threatened===remoteSeat&&!field.shared?.targetPet?' threatened':'')+
        '" style="'+xy(peerPoint)+'" title="'+esc(peer?.name||'队友')+'">'+avatar(remote?.identity)+'</span>'+buddy(peerPet?.id,peerPet,'peer',peerPet?.guard,remoteSeat):'')+
        '<button type="button" class="board-player self'+(combat.roomDown?' fallen':'')+(threatened&&threatened===peerStatus?.seat&&!field.shared?.targetPet?' threatened':'')+
        '" '+(combat.roomDown?'disabled':'')+' style="'+xy(field.player)+'" aria-label="我的站位，点击打开移动方向" aria-controls="board-moves">'+avatar(Game.S().identity)+'</button>'+buddy(pet?.id,field.pet,'self',pet&&CompanionBattle.guard(Game.S(),pet),peerStatus?.seat);
      if(piecesHtml!==markup){
        const focus=pieces.contains(document.activeElement)&&document.activeElement.matches('.board-player.self');
        const location=node=>({x:node.offsetLeft,y:node.offsetTop});
        const identity=node=>node.dataset.boardEnemy?'enemy-'+node.dataset.boardEnemy:(node.classList.contains('board-buddy')?'pet-':'')+(node.classList.contains('self')?'self':'peer');
        const previous=new Map([...pieces.children].map(node=>[identity(node),location(node)]));
        pieces.innerHTML=piecesHtml;
        if(!matchMedia('(prefers-reduced-motion: reduce)').matches)for(const node of pieces.children){
          const old=previous.get(identity(node));
          if(!old)continue;
          const now=location(node),x=old.x-now.x,y=old.y-now.y;
          if(x||y)node.animate([{translate:x+'px '+y+'px'},{translate:'0 0'}],{duration:170,easing:'ease-out'});
        }
        if(focus)pieces.querySelector('.board-player.self')?.focus({preventScroll:true});
        markup=piecesHtml;
      }
      renderMoves=()=>{
        pieces.querySelector('.board-player.self').setAttribute('aria-expanded',String(moveOpen));
        controls.id='board-moves';
        controls.innerHTML=moveOpen?Object.entries(moves).map(([dir,name])=>{
          const [x,y]=CombatField.directions[dir];
          const to={lane:field.player.lane+x,depth:field.player.depth+y};
          const atEdge=to.lane<0||to.lane>=CombatField.LANES||to.depth<0||to.depth>=CombatField.ROWS;
          if(atEdge)return '';
          const disabled=locked||!CombatField.availableStep(combat,dir);
          return '<button type="button" data-move="'+dir+'" data-fact="move" style="'+xy(to)+'"'+
            ' aria-label="'+name+'" '+(disabled?'disabled':'')+'>'+glyph('move')+'</button>';
        }).join(''):'';
      };
      renderMoves();
      const occupants=[field.player,field.pet,...(field.allies||[]),...field.enemies.values()].filter(p=>p?.depth===0);
      const free=[1,0,2].find(lane=>!occupants.some(p=>p.lane===lane));
      exit.classList.toggle('crowded',free===undefined);
      exit.classList.toggle('occupied',occupants.length>0);
      exit.style.setProperty('--exit-lane',free??1);
      const foe=combat.enemy?.spd||8;
      const odds=retreatLevel(CombatField.retreatChance(combat,Game.combatSpeed(),foe));
      exit.setAttribute('aria-label','撤离区，成功率'+['极低','较低','一般','较高','极高'][odds-1]);
      exit.querySelectorAll('.board-odds i').forEach((dot,i)=>dot.classList.toggle('lit',i<odds));
    }
    // 由战斗时间线逐次触发，避免后手反击、伙伴追击抢在本次命中前播放。
    function play(event,idOf,projectile,speed) {
      const incoming=!!event.attacker;
      if(incoming){
        if(!['taken','guard','dodge'].includes(event.type))return;
      }else if(!event.target||event.side!=='player'||!['hit','critical','miss'].includes(event.type))return;
      const enemy=arena.querySelector('[data-board-enemy="'+idOf(event.attacker||event.target)+'"]');
      const self=arena.querySelector(event.pet?'.board-buddy.self':'.board-player.self');
      const weapon=incoming?enemyProjectile(event.attacker):event.pet?(event.pet==='cuttle'?'water':null):projectile;
      const [source,target]=incoming?[enemy,self]:[self,enemy];
      if(source&&target)animate(source,target,event.guarded?'guard':event.type,weapon,speed);
    }
    function enemyProjectile(enemy){
      return Game.enemyRangeOf(enemy)>0?(enemy.traits?.includes('gun')?'bolt':'crystal'):null;
    }
    function playRoomStrikes(events,battleId,selfSeat,enemies,skipOwn=false){
      if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
      events.filter(event=>event.seq>shownEnemy).forEach(event=>{
        shownEnemy=event.seq;
        const me=event.target===selfSeat;
        if(me&&skipOwn)return;
      const enemy=event.unit==null?enemies[0]:enemies.find(e=>e.roomIndex===event.unit);
      if(!enemy)return;
      const id=battleId(enemy);
        const source=arena.querySelector('[data-board-enemy="'+id+'"]');
        const target=arena.querySelector((event.pet?'.board-buddy':'.board-player')+(me?'.self':'.peer'));
        if(source&&target)animate(source,target,event.guard?'guard':'taken',enemyProjectile(enemy));
      });
    }
    function animate(source,target,type,id,speed=1){
      const effects=arena.querySelector('.board-effects');
      const rect=effects.getBoundingClientRect();
      const centre=node=>{
        const r=node.getBoundingClientRect();
        return {x:r.x+r.width/2-rect.x,y:r.y+r.height/2-rect.y};
      };
      const from=centre(source),to=centre(target),dx=to.x-from.x,dy=to.y-from.y;
      const duration=(id?280:145)/speed;
      if(id){
        const trail=document.createElement('span');
        trail.className='board-shot-trail';
        const length=Math.hypot(dx,dy),angle=Math.atan2(dy,dx);
        trail.style.cssText='left:'+from.x+'px;top:'+from.y+'px;width:'+length+'px;transform:rotate('+angle+'rad)';
        effects.append(trail);
        trail.animate([{opacity:0},{opacity:.85,offset:.5},{opacity:0}],{duration:410/speed}).finished.catch(()=>{}).finally(()=>trail.remove());
        const shot=document.createElement('i');
        shot.className='board-shot '+id;
        shot.style.cssText='left:'+from.x+'px;top:'+from.y+'px';
        effects.append(shot);
        shot.animate([{transform:'translate(-50%,-50%) rotate('+angle+'rad)'},
          {transform:'translate(calc(-50% + '+dx+'px),calc(-50% + '+dy+'px)) rotate('+angle+'rad)'}],
          {duration,easing:'cubic-bezier(.25,.4,.5,1)'}).finished.catch(()=>{}).finally(()=>shot.remove());
      }else{
        source.animate([{transform:'translate(-50%,-50%)'},{transform:'translate(calc(-50% + '+dx*.34+'px),calc(-50% + '+dy*.34+'px))'},
          {transform:'translate(-50%,-50%)'}],{duration:330/speed,easing:'ease-out'});
      }
      if(type==='miss'||type==='dodge')return;
      CombatStage.burst(effects,target,type,Math.atan2(dy,dx),duration);
    }
    return {draw,play,playRoomStrikes,showReach};
  }
  return Object.freeze({mount});
})();

