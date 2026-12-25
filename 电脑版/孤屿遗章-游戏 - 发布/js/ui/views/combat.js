/* combat：只读游戏查询并发送操作，拥有本功能的视图实现。 */
const CombatView = (() => {
  const AUTO_DELAY_MS = 350;
  const AUTO_HEALTH_FLOOR = 25;

  function create(deps) {
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && deps.battleView?.auto) setAutoCombat(deps.battleView, false);
    });
    window.addEventListener('guyu-room-update',()=>{
      const view=deps.battleView;
      if(view && view.C===deps.S()?.combat && view.phase==='idle'){
        updateCombat(view.C);
        const field=CombatField.open(view.C);
        const enemy=view.C.enemies[0];
        if(enemy)view.field?.playRoomStrikes(field.enemyActions||[],battleId,CoopSession.status()?.seat,view.C.enemies);
      }
    });
    const itemIcon=(...args)=>deps.itemIcon(...args);
    const $=(...args)=>deps.$(...args);
    const S=(...args)=>deps.S(...args);
    const esc=(...args)=>deps.esc(...args);
    // 站位小像与战场共用彩绘开关，主菜单和装备页仍按单独的卡面设置。
    const portraitPath=id=>skinOn('seasons')?'assets/img/identities-card/'+id+'.webp':deps.portraitPath(id);
    const skinOn=(...args)=>deps.skinOn(...args);
    const render=(...args)=>deps.render(...args);
    const showBuffInfo=(...args)=>deps.showBuffInfo(...args);
    const showModal=(...args)=>deps.showModal(...args);
    const showNextPendingPanel=(...args)=>deps.showNextPendingPanel(...args);
    const showEnding=(...args)=>deps.showEnding(...args);
function restoreCombatView() {
    const st=S();
    if(!st?.combat || st.death || st.ending)return false;
    if(!deps.battleView || deps.battleView.C!==st.combat || !$('.battle-board'))renderCombat('start',st.combat);
    return true;
  }

function renderCombat(kind, C) {
    const m = $('#modal');
    if (kind === 'start') {
      if (deps.battleView) setAutoCombat(deps.battleView, false);
      deps.fightSeq++;
      deps.modal=null;
      deps.modalOpenedAt=Date.now();
      Game.setTimeFreeze(false);
      deps.battleView = { C, ids:new WeakMap(), next:0, selected:null, phase:'idle', panel:null,visual:null,pendingEnd:null,
        renderTopbar:deps.renderTopbar, speed:1, auto:false, autoTimer:null, autoStopReason:null };
      const en=C.enemy;
      if (en && en.boss) try{ AudioFX.setBoss(true); }catch(e){}
      else try{AudioFX.setCombat(true);}catch(e){}
      const art=$('#scene-img') || $('#map-img');
      const backdrop = en.backdrop || (art && (art.currentSrc || art.src));
      m.classList.add('open'); document.body.classList.add('modal-open');
      deps.dom.dispose(m);m.innerHTML=`<section class="modal-content combat-modal battle-board ${en.nightmare?'nightmare-fight':''}" style="--night-depth:${en.nightmare||0}" role="dialog" aria-modal="true" aria-label="战斗">
        <header class="battle-header"><b>${esc(en.name)}${en.boss?' · 首领':''}</b><span id="battle-round"></span><span id="battle-buffs"></span><button type="button" class="battle-assist" hidden></button><div class="auto-controls"><button type="button" class="battle-auto" aria-pressed="false" aria-label="自动战斗"><span>自动</span><i aria-hidden="true"></i></button><button type="button" class="battle-speed" aria-label="2×" aria-pressed="false">1×</button></div><span id="fight-status"></span><span id="battle-summary" role="status"></span></header>
        <div class="battle-field">${backdrop?`<img class="battle-backdrop" src="${esc(backdrop)}" alt="">`:''}<aside class="battle-journal"><header><b>战斗日志</b></header><div id="fight-log" class="fight-log" role="log"></div><button type="button" class="buddy-health" hidden></button></aside><div id="fight-btns"><div id="fight-targets"></div><nav class="battle-command-tools">
          <button type="button" data-fact="skills" aria-label="战技" title="战技" aria-controls="battle-panel" aria-expanded="false">${commandIcon('skills')}</button>
          <button type="button" data-fact="item" aria-label="道具" title="道具" aria-controls="battle-panel" aria-expanded="false">${commandIcon('item')}<small></small></button>
        </nav></div><aside id="battle-panel" hidden></aside><aside class="combat-field-panel"></aside><div id="battle-hit-effects" aria-hidden="true"></div><div id="battle-floats" aria-live="polite"></div><div id="battle-impact" class="battle-impact" aria-hidden="true"></div></div>
      </section>`;
      deps.battleView.field=CombatFieldView.mount(m.querySelector('.combat-field-panel'));
      CombatField.open(C,S().equipment);
      m.querySelector('.battle-board').addEventListener('click',battleClick);
      m.querySelector('.battle-board').addEventListener('keydown',e=>{if(e.key==='Escape'&&deps.battleView?.panel){e.stopPropagation();battlePanel(null);}if(e.repeat && (e.key==='Enter'||e.key===' '))e.preventDefault();});
      m.querySelector('.battle-board').tabIndex=-1;
      m.querySelector('.battle-board').focus({preventScroll:true});
      updateCombat(C); return;
    }
    if(kind==='update'){updateCombat(C);return;}
    if (kind === 'end') {
      if(!deps.battleView)return;
      if(['resolving','presenting'].includes(deps.battleView.phase)){deps.battleView.pendingEnd=C;return;}
      try{ AudioFX.setBoss(false); }catch(e){}
      try{AudioFX.setCombat(false);}catch(e){}
      const finishedView=deps.battleView;
      deps.battleView.phase='ended';
      setAutoCombat(finishedView, false);
      if(C && C.enemies)paintTargetRows(C.enemies);
      paintField(deps.battleView);
      deps.renderTopbar();
      finishedView.autoStopReason=null;
      paintBattleSummary(finishedView,C.win?'击败敌人':S().stats.hp<=0?'你倒下了':finishedView.C.fled&&!finishedView.C.enemyFled?'成功撤离':'战斗结束');
      $('#fight-btns').classList.add('over');
      $('.battle-board').querySelectorAll('button').forEach(b=>b.disabled=true);
      const seq=deps.fightSeq;
      setTimeout(()=>{if(seq!==deps.fightSeq)return;try{AudioFX.play(C.win?'good':'danger');}catch(e){}
        document.querySelector('#battle-buff-info')?.remove();deps.battleView=null;m.classList.remove('open');document.body.classList.remove('modal-open');deps.dom.dispose(m);m.innerHTML='';render();
        if(finishedView.ending){
          const {id,reason}=finishedView.ending;
          const echo=id==='N'&&deps.pendingPanels.find(p=>p.cinematic===StoryScenes.bossAfter.nightmareBoss);
          deps.pendingPanels=[];
          if (echo) showModal('overlay',{...echo,choices:[{label:'继续旅程',ok:()=>showEnding(id,reason)}]});
          else showEnding(id,reason);
        }
        else showNextPendingPanel();
      },1000);
    }
  }

function tgNameHtml(e) {
    const it = e.intent;
    const tag = it === 'charge' ? '<i class="intent-tag charge">蓄力</i>'
              : it === 'cover' ? '<i class="intent-tag cover">掩护</i>'
              : it === 'heavy' ? '<i class="intent-tag heavy">猛击</i>' : '';
    const charged = e.charged ? '<i class="intent-tag charge">下一击双倍</i>' : '';
    const coverOn = (e.cover && it !== 'cover') ? '<i class="intent-tag cover-on">被掩护</i>' : '';
    const effects = `${e.heavy ? ' · 破绽（防御0）' : ''}${e.bleed ? ' · 流血'+e.bleed : ''}${e.poison ? ' · 中毒'+e.poison : ''}`;
    return `${esc(e.name)}${e.isBoss ? ' <b class="badge danger">BOSS</b>' : ''}${tag}${charged}${coverOn}${effects}`;
  }

function tgPct(e) { const maxH = e.emax || 20; return Math.max(0, Math.min(100, e.ehp / maxH * 100)); }

function tgHpText(e) { const maxH = e.emax || 20; return `${Math.max(0, Math.round(e.ehp))}/${Math.round(maxH)}`; }

function battleId(e) {
    if(Number.isInteger(e.roomIndex))return e.roomIndex+1;
    const v=deps.battleView;if(!v.ids.has(e))v.ids.set(e,++v.next);return v.ids.get(e);
  }

function battleName(e) {return e.name+' '+battleId(e);}

function battleTarget() {
    const v=deps.battleView;if(!v)return null;
    return (v.C.enemies||[]).find(e=>e.ehp>0 && battleId(e)===v.selected)||null;
  }

// 前后排只改变显示位置。保留原数组与战斗编号，避免选中、命中与联机目标错位。
function placeRanks(box,es,view) {
    const field=CombatField.open(view.C);
    const units=es.map(e=>field.enemies.get(e));
    const columns=new Map();
    if(es.length>1 && es.length<=6 && units.every(Boolean)){
      const sorted=units.slice().sort((a,b)=>a.depth-b.depth||a.lane-b.lane);
      if(sorted[0].depth!==sorted.at(-1).depth){
        // 超过两条纵深时，尽量按最大的间隔分组，任一排都不超过三人。
        let split=0,gap=-1;
        for(let i=Math.max(1,sorted.length-3);i<=Math.min(3,sorted.length-1);i++){
          const step=sorted[i].depth-sorted[i-1].depth;
          if(step>=gap){gap=step;split=i;}
        }
        [sorted.slice(split),sorted.slice(0,split)].forEach((rank,index)=>{
          rank.sort((a,b)=>a.lane-b.lane).forEach((p,i)=>columns.set(p,(index+1)+' / '+(4-rank.length+i*2)+' / auto / span 2'));
        });
      }
    }
    box.classList.toggle('ranked',columns.size>0);
    return units.map(p=>columns.get(p)||'');
  }

function paintTargetRows(es) {
    const box=$('#fight-targets');if(!box||!deps.battleView)return;
    const ids=new Set(es.map(battleId));
    const ranks=placeRanks(box,es,deps.battleView);
    box.querySelectorAll('.target').forEach(n=>{if(!ids.has(+n.dataset.eid))n.remove();});
    box.style.setProperty('--enemy-count',Math.max(1,es.length));box.classList.toggle('compact',es.length>5);
    es.forEach((e,i)=>{
      const id=battleId(e);let row=box.querySelector(`[data-eid="${id}"]`);
      if(!row){row=document.createElement('div');row.className='hp-line target';row.dataset.eid=id;
        const en=CombatStage.artFor(e);
        row.innerHTML=`<button type="button" class="enemy-picture missing-art">${en?.img?`<img class="enemy-img" fetchpriority="high" src="${esc(CombatStage.cutout(en.img,skinOn('seasons')))}" alt="${esc(e.name)}" onload="this.parentNode.classList.remove('missing-art')" onerror="this.hidden=true">`:''}<span class="enemy-fallback">${esc(e.name[0])}</span></button><span class="battle-command-primary"><span class="target-controls"></span></span><span class="tg-info"><span class="tg-name"></span><span class="tg-hp"></span></span><span class="hp-bar"><span class="hp-fill"></span></span><span class="enemy-intent"></span><span class="target-marker">▼ 目标</span>`;
        box.appendChild(row);
      }
      row.style.gridArea=ranks[i];
      row.classList.toggle('rear',ranks[i].startsWith('1 /'));
      row.dataset.ti=i;row.disabled=e.ehp<=0;row.classList.toggle('selected',id===deps.battleView.selected);row.classList.toggle('boss-line',!!e.isBoss);
      const selector=row.querySelector('.enemy-picture');
      selector.disabled=row.disabled;
      selector.setAttribute('aria-pressed',String(id===deps.battleView.selected));
      selector.setAttribute('aria-label',battleName(e));
      row.querySelector('.tg-name').textContent=battleName(e)+(e.isBoss?' · 首领':'');
      row.querySelector('.hp-fill').style.width=tgPct(e)+'%';row.querySelector('.tg-hp').textContent=tgHpText(e);
      row.querySelector('.enemy-intent').innerHTML=tgNameHtml(e).replace(esc(e.name),'').replace(/<b class="badge danger">BOSS<\/b>/,'');
      row.style.setProperty('--distance-scale',CombatStage.scale(deps.battleView.visual?.dist??deps.battleView.C.dist));
    });
  }

let soundCombat=null, soundCombatLength=0, soundCombatRound=0, soundCombatLast='';

function paintField(view) {
    view.field?.draw(view.C,view.selected,battleId,esc,path=>CombatStage.cutout(path,skinOn('seasons')),view.phase!=='idle'||!!view.C.roomDown||!!view.C.roomOutbound,portraitPath);
  }

function paintBuddy() {
    const hp=$('.buddy-health'), r=S(), p=CompanionCare.fighter(r);
    hp.hidden=!p;
    if (p) {
      const name=Locale.text(CompanionRules.animals[p.id].name);
      const guard=CompanionBattle.guard(r,p);
      const stance=Locale.text(guard?'偏防守':'偏进攻');
      hp.title=Locale.text('切换攻守');
      hp.setAttribute('aria-label',name+' '+p.hp+'/'+p.maxHp+' · '+stance+' · '+hp.title);
      hp.innerHTML='<img class="buddy-portrait" alt="" src="'+CompanionView.art(p.id)+'" draggable="false"><span>'+esc(name)+'</span><em>'+stance+'⇄</em><b>'+p.hp+'/'+p.maxHp+'</b><i style="--life:'+Math.round(100*p.hp/p.maxHp)+'%"></i>';
    }
  }

function updateCombat(C) {
    if(!deps.battleView||deps.battleView.C!==C||!$('#fight-btns'))return;
    if(['resolving','presenting'].includes(deps.battleView.phase))return;
    if (soundCombat!==C) { soundCombat=C; soundCombatLength=C.log.length; soundCombatRound=C.round; soundCombatLast=C.log[C.log.length-1]; }
    const newLines=C.log.slice(soundCombatLength);
    if(!newLines.length&&(C.round!==soundCombatRound||C.log[C.log.length-1]!==soundCombatLast))newLines.push(C.log[C.log.length-1]||'');
    soundCombatLength=C.log.length;soundCombatRound=C.round;soundCombatLast=C.log[C.log.length-1];
    const actionSound=newLines.some(l=>/暴击|会心|要害/.test(l))?'critical':newLines.some(l=>/格挡|挡住/.test(l))?'guard':newLines.some(l=>/落空|闪避|躲开|未命中/.test(l))?'dodge':newLines.some(l=>/造成|伤害|击中/.test(l))?'hit':null;
    if(actionSound && !deps.battleView.silentUpdate)AudioFX.play(actionSound);
    const previous=deps.battleView.selected;
    if(!battleTarget() && deps.battleView.phase==='idle')deps.battleView.selected=C.enemies.find(e=>e.ehp>0)?battleId(C.enemies.find(e=>e.ehp>0)):null;
    paintTargetRows(deps.battleView.phase==='resolving'||deps.battleView.phase==='presenting' ? (C.finalEnemies||C.enemies) : C.enemies);
    const enemy=battleTarget() || (C.finalEnemies||[]).find(e=>battleId(e)===deps.battleView.selected);
    paintBuddy();
    if(enemy)C.dist=CombatField.range(C,enemy);
    paintField(deps.battleView);
    deps.renderTopbar();
    const shared=CombatField.open(C).shared;
    $('#battle-round').textContent=shared?(Locale.text('合战行动')+' '+(shared.turn||0)):'回合 '+C.round+(C.nightPhase?' · '+['','Ⅰ','Ⅱ','Ⅲ'][C.nightPhase]:'');
    const buffs=$('#battle-buffs');
    buffs.innerHTML=C.nightStun?'<button class="battle-buff-name" data-combat-buff="stun">晕眩</button>':'';
    const stun=buffs.querySelector('button');
    if(stun)stun.onclick=()=>showBuffInfo('晕眩','下一次行动会被晕眩打断。防御可抵挡梦魇施加晕眩。');
    const targetName=enemy?battleName(enemy):'无目标',steps=C.dist||0;
    $('#fight-status').textContent=Locale.current()==='en'
      ? Locale.text(targetName)+' · '+steps+(steps===1?' tile':' tiles')
      : `${targetName} · 距离 ${steps} 格`;
    const targetMessage = previous && previous !== deps.battleView.selected && enemy ? '目标已切换：'+battleName(enemy) : '';
    paintBattleSummary(deps.battleView, targetMessage);
    const journal=$('.battle-journal #fight-log');if(journal){journal.innerHTML=CombatStage.logHtml(C.log);journal.scrollTop=journal.scrollHeight;}
    paintCommands(C);
    if(deps.battleView.panel)battlePanel(deps.battleView.panel);
  }

  const commandPaths={
    skills:'M3 3l4 1 12 12-3 3L4 7z M13 19l6-6 M17 17l4 4 M3 21l7-7 M5 13l6 6 M13.8 7.5L17 4l4-1-1 4-3.5 3.5',
    item:'M9 3h6v3H9z M10 6v2.5a7 7 0 1 0 4 0V6 M6 14q3-2 6 0t6 0 M12 15v4 M10 17h4',
    approach:'M5 13C1 6 6 3 8 6c1 1 1 5 1 7z M6 16h3v2a1.5 1.5 0 0 1-3 0z M15 10c-2-7 3-9 4-6q1 3-1 6z M15 13h3v2a1.5 1.5 0 0 1-3 0z',
    defend:'M12 2l8 3v6q0 7-8 11-8-4-8-11V5z M12 3v17',
    heavy:'M4 19L16 7 M10 4l3-2 9 9-3 3z M3 15l6 6',
    sweep:'M3 13Q10 21 21 6Q18 21 3 13z M5 9l4-5 M7 11l5-5',
    sure:'M12 5a7 7 0 1 0 .01 0 M12 2v6 M2 12h6 M16 12h6',
    throw:'M3 21L20 4 M14 6l7-3-3 7z M3 15l4-4 M10 20l4-4'
  };
  const mainIcons={
    attack:'<path d="M18 24 33 7l12-4-4 12-17 15zM9 19l7 3 10 10 3 7-6-3-4-4-8 8v3l-4 2-4-4 2-4h3l8-8-4-4z"/><path class="glint" d="M20 26 42 6 26 24 23 28z"/>',
    ranged:'<path d="M5 7Q14 5 22 10L19 13Q13 10 5 10zM35 29 38 26Q43 34 41 43l-3-1Q38 35 35 29zM20 12l5-3 14 14-3 6-4-4-9-9z"/><path d="M6 8 40 42" fill="none" stroke-width="2"/><path d="m5 34 7-2L33 11l-2-3 14-5-5 14-3-3-21 21-2 7-4 2v-6H4z"/><path class="glint" d="m16 33 23-24-24 22z"/>'
  };
  function commandIcon(id) {
    if(mainIcons[id])return '<svg aria-hidden="true" class="action-art" viewBox="0 0 48 48">'+mainIcons[id]+'</svg>';
    return '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+commandPaths[id]+'"/></svg>';
  }
  function paintCommands(combat) {
    const gear=S().equipment;
    const rangedId=[gear.weapon,gear.weapon2].find(id=>ITEMS[id]?.ranged);
    const ammo=rangedId && (ITEMS[rangedId].ammoItem||(Game.invCount('eagleArrow')?'eagleArrow':'arrow'));
    const left=Math.max(0,2-(combat.usedItems||0));
    const view=deps.battleView;
    const locked=view.phase!=='idle'||CoopSession.hitPending()||!!combat.roomDown||!!combat.roomOutbound;
    const rescue=$('.battle-assist');
    const helping=roomCondition(combat).helping;
    rescue.hidden=!combat.roomDown&&!helping;
    rescue.disabled=view.phase!=='idle'||!!view.helping;
    rescue.textContent=combat.roomDown?(view.confirmDown?trRoom('确认放弃','Confirm'):trRoom('放弃求救','Give up')):trRoom('扶起队友','Revive');
    $('.battle-auto').disabled=!!combat.roomDown||!!helping;
    if((combat.roomDown||helping)&&view.auto)setAutoCombat(view,false);
    if(combat.roomDown && view.panel)battlePanel(null);
    if(!combat.roomDown)view.confirmDown=false;
    const tools=$('.battle-command-tools');
    tools.querySelector('[data-fact=skills]').disabled=locked;
    tools.querySelector('[data-fact=item]').disabled=locked||!left;
    tools.querySelector('small').textContent=left;
    const flee=$('.board-exit [data-fact="flee"]');
    flee.hidden=!Game.combatActionInfo('flee').available;
    flee.disabled=locked||flee.hidden;
    flee.title=Locale.text(flee.hidden?'退到绿格':combat.smoke?'烟雾掩护':'尝试撤离');
    combat.enemies.forEach(enemy=>{
      const row=$('#fight-targets [data-eid="'+battleId(enemy)+'"]');
      if(!row)return;
      const attack=Game.combatActionInfo('attack',enemy);
      const action=(act,info)=>{
        const shot=act==='ranged', move=info.approaching&&info.available;
        const label=Locale.text(move?'靠近':shot?'射击':'攻击');
        const detail=shot?(info.available?Locale.text(ITEMS[ammo].name)+' ×'+Game.invCount(ammo):Locale.text('缺'+ITEMS[ammo].name)):
          move?Locale.text(ITEMS[info.meleeId]?.name||'近战'):Locale.text('命中')+' '+Math.round(info.accuracy*100)+'%';
        const hint=esc(battleName(enemy)+' · '+label+' · '+detail);
        const state=!info.available?'empty':move?'approach':'ready';
        return '<button type="button" class="target-action '+state+'" data-fact="'+act+'" title="'+hint+'" aria-label="'+hint+'" '+(locked||!info.available||enemy.ehp<=0?'disabled':'')+'>'+
          commandIcon(move?'approach':act)+(shot?'<small>×'+Game.invCount(ammo)+'</small>':'')+'</button>';
      };
      const commands=(attack.ranged?'':action('attack',attack))+(rangedId?action('ranged',Game.combatActionInfo('ranged',enemy)):'');
      const slot=row.querySelector('.target-controls');
      if(slot.innerHTML!==commands)slot.innerHTML=commands;
    });
  }

function battlePanel(kind) {
    const v=deps.battleView,box=$('#battle-panel');if(!v||!box)return;v.panel=kind;box.hidden=!kind;
    $('.battle-command-tools').querySelectorAll('button').forEach(btn=>btn.setAttribute('aria-expanded',String(btn.dataset.fact===kind)));
    box.dataset.kind=kind||'';v.field?.showReach(v.C,null);if(!kind)return;
    if (v.auto) setAutoCombat(v, false);
    const C=v.C,enemy=battleTarget();
    let content='';
    if(kind==='log')content=`<div class="fight-log expanded-log">${CombatStage.logHtml(C.log)}</div>`;
    if(kind==='detail')content=`<p>${esc(enemy?(ENEMIES[enemy.id]?.desc||enemy.name):'没有目标')}</p><p>${enemy?tgNameHtml(enemy):''}</p>`;
    if(kind==='item'){
      const meds=Object.keys(ITEMS).filter(id=>(ITEMS[id].cat==='med'||id==='smokeBomb'||id==='poisonCoat')&&Game.invCount(id)>0);
      const cards=meds.map(id=>{
        const reason=Game.combatItemReason(id);
        const note=reason?'<span class="battle-item-reason">'+esc(Locale.text(reason))+'</span>':'';
        return `<button class="battle-item-card item-art-tile" data-med-id="${id}" ${reason?'disabled':''}>${itemIcon(id)}${note}<b>${esc(ITEMS[id].name)}</b><span class="inv-qty">×${Game.invCount(id)}</span></button>`;
      }).join('');
      content=`<div class="battle-choices battle-item-cards">${cards||'没有可用的战斗道具'}</div>`;
    }
    if(kind==='skills'){
      const acts=[];if(Game.hasHeavy())acts.push(['heavy','重击',Game.heavyInfo()]);if(Game.hasSure())acts.push(['sure','必中',Game.sureInfo()]);
      const sw=Game.sweepInfo();if(sw.alive>1||sw.usable)acts.push(['sweep','横扫',sw]);
      if(ITEMS[S().equipment.weapon]?.throw)acts.push(['throw','投掷',{usable:!C.thrown,reason:C.thrown?'本场已使用':'每场一次'}]);
      acts.push(['defend','防御',{usable:true}]);
      content='<div class="battle-choices">'+acts.map(([a,n,info])=>{const q=Game.combatActionInfo(a,enemy),ok=info.usable&&q.available;return `<button data-fact="${a}" ${ok?'':'disabled'}><b>${commandIcon(a)}${n}</b><small>${esc(!q.available?(a==='defend'?'需要装备盾牌':'需要近战武器'):a==='defend'?'防护本次全部来袭':!info.usable?info.reason:q.approaching?'本次先靠近':a==='sweep'?'周围八格':a==='throw'?'三格 · 每场一次':'一格 · 命中 '+Math.round(q.accuracy*100)+'%')}</small></button>`;}).join('')+'</div>';
    }
    box.innerHTML=`<button type="button" data-bpanel="close" aria-label="返回战场">×</button><div class="battle-panel-body">${content}</div>`;
    if(kind==='skills'){
      const first=box.querySelector('[data-fact="sweep"]')||box.querySelector('[data-fact]:not([data-fact="defend"])');
      const preview=button=>{
        const act=button?.dataset.fact;
        v.field?.showReach(C,act&&act!=='defend'?act:null,act?Game.combatActionInfo(act,enemy).range:0);
      };
      preview(first);
      box.querySelectorAll('[data-fact]').forEach(btn=>{
        btn.addEventListener('pointerenter',()=>preview(btn));
        btn.addEventListener('focus',()=>preview(btn));
      });
    }
    const log=box.querySelector('#fight-log');if(log)log.scrollTop=log.scrollHeight;
  }

function setAutoCombat(view, enabled) {
    view.auto = enabled;
    clearTimeout(view.autoTimer);
    view.autoTimer = null;
    const button = $('.battle-auto');
    if (button) button.setAttribute('aria-pressed', String(enabled));
    if (enabled) {
      view.autoStopReason = null;
      paintBattleSummary(view);
      scheduleAutoCombat(view);
    }
  }

const trRoom=(zh,en)=>Locale.current()==='en'?en:zh;
  function roomCondition(combat) {
    if(!combat.roomEncounter || combat!==S()?.combat)return {};
    const seat=CoopSession.status()?.seat, field=CombatField.open(combat).shared;
    if(combat.roomDown)return {text:trRoom('你已倒下，等待队友救援','Down · waiting for help')};
    if(field?.down?.includes(3-seat))return {helping:true,text:trRoom('救援消耗一次行动','Reviving costs one action')};
    if(field?.aimedSeat)return {text:field.aimedSeat===seat
      ?trRoom('头目瞄准了你，举盾防御','In the sights · raise your shield')
      :trRoom('队友被瞄准，两格内可举盾掩护','Guard within two tiles to intercept')};
    return {};
  }
  function paintBattleSummary(view, message = '') {
    const summary = $('#battle-summary');
    summary.classList.toggle('auto-stop', Boolean(view.autoStopReason));
    const signal=roomCondition(view.C).text;
    const text = signal || (view.autoStopReason ? Locale.text(view.autoStopReason) : message);
    summary.classList.toggle('crew-alert',!!signal);
    if (summary.textContent !== text) summary.textContent = text;
  }

function stopAutoCombat(view, reason) {
    setAutoCombat(view, false);
    if (reason) {
      view.autoStopReason = reason;
      paintBattleSummary(view);
    }
  }

function autoHealthWarning(combat) {
    if (S().stats.hp < AUTO_HEALTH_FLOOR) return '生命过低';
    if (combat.nightStun > 0 && combat.nightStunRound !== combat.round) return '晕眩会打断行动';
    return '';
  }

function autoResourceWarning(action, target) {
    const info = Game.combatActionInfo(action, target);
    if (info.approaching) return '';
    const {equipment, equipIdx} = S();
    const slots = ['weapon', 'weapon2'];
    const rangedSlot = slots.find(slot => ITEMS[equipment[slot]]?.ranged);
    if (info.ranged && rangedSlot) {
      const weapon = ITEMS[equipment[rangedSlot]];
      const ammo = weapon.ammoItem || (Game.invCount('eagleArrow')?'eagleArrow':'arrow');
      if (Game.invCount(ammo) <= 1) return '只剩最后一发弹药';
    }
    const usedSlots = info.ranged ? [rangedSlot] : slots.filter(slot => {
      const item = ITEMS[equipment[slot]];
      return item?.cat === 'weapon' && !item.ranged;
    });
    if (usedSlots.some(slot => slot && Game.durOf(equipment[slot],equipIdx?.[slot]) === 1))
      return '武器快损坏了';
    return '';
  }

function scheduleAutoCombat(view) {
    view.autoTimer = setTimeout(async () => {
      view.autoTimer = null;
      if (deps.battleView !== view || S()?.combat !== view.C || !$('.battle-board')) return;
      if (document.hidden || view.panel || $('#battle-buff-info')) {
        stopAutoCombat(view);
        return;
      }
      if (view.phase === 'idle' && !CoopSession.hitPending()) {
        const actions = [...$('#fight-targets .target.selected').querySelectorAll('[data-fact="attack"]:enabled, [data-fact="ranged"]:enabled')];
        const target = battleTarget();
        const command = target && (actions.find(button => !Game.combatActionInfo(button.dataset.fact, target).approaching)
          || actions.find(button => button.dataset.fact === 'ranged') || actions[0]);
        const bossWarning = view.C.enemies.some(enemy => {
          if (enemy.ehp <= 0 || !enemy.isBoss) return false;
          const pattern = BossEncounters.patternFor(enemy.id);
          return enemy.charged || enemy.intent === 'charge' || enemy.intent === 'heavy' || (pattern && enemy[pattern.intent]);
        });
        const sign=NightStrike.current(view.C);
        const atRisk=sign&&NightStrike.inside(sign,CombatField.open(view.C).player)&&!NightWatch.read(S()).ward;
        const warning = autoHealthWarning(view.C) || (atRisk?'脚下有红纹':bossWarning ? '首领即将出招'
          : command ? autoResourceWarning(command.dataset.fact, target) : '没有可用攻击');
        if (warning) {
          stopAutoCombat(view, warning);
          return;
        }
        await performBattleAction(view, command);
      }
      if (view.auto && deps.battleView === view && !view.autoTimer) scheduleAutoCombat(view);
    }, AUTO_DELAY_MS/view.speed);
  }

async function battleClick(event) {
    const v=deps.battleView;
    if (!v || v.phase === 'ended') return;
    if (event.target.closest('.battle-assist')) {
      if(v.phase!=='idle'||v.helping||v.C!==S()?.combat)return;
      if(v.C.roomDown){
        if(v.confirmDown){ Game.concedeRoomFight(v.C); return; }
        v.confirmDown=true;
        paintCommands(v.C);
        $('#battle-summary').textContent=trRoom('放弃将按战败结算，再点一次确认','Give up and lose the fight? Tap again.');
        setTimeout(()=>{if(v===deps.battleView&&v.C===S()?.combat){v.confirmDown=false;updateCombat(v.C);}},4000);
        return;
      }
      v.helping=true;
      paintCommands(v.C);
      try { await CoopSession.rescue(); }
      catch(error){if(v===deps.battleView)$('#battle-summary').textContent=error.message;}
      finally {v.helping=false;if(v===deps.battleView&&v.C===S()?.combat)paintCommands(v.C);}
      return;
    }
    if(v.C.roomDown||v.helping)return;
    const speed=event.target.closest('.battle-speed');
    if(speed){
      v.speed=v.speed===1?2:1;
      speed.textContent=v.speed+'×';
      speed.setAttribute('aria-pressed',String(v.speed===2));
      if(v.autoTimer){clearTimeout(v.autoTimer);scheduleAutoCombat(v);}
      return;
    }
    if (event.target.closest('.battle-auto')) {
      if (!v.auto && (v.panel || $('#battle-buff-info'))) return;
      setAutoCombat(v, !v.auto);
      return;
    }
    if (v.phase !== 'idle') return;
    if (event.target.closest('.buddy-health,.board-buddy.self')) {
      const pet=CompanionCare.fighter(S());
      if (!pet) return;
      CompanionBattle.toggle(S());
      updateCombat(v.C);
      $('#battle-summary').textContent=Locale.text(CompanionBattle.guard(S(),pet)?'守在身后，迎击近敌':'主动接敌，容易被反击');
      if(v.C.roomEncounter)CoopSession.start();
      return;
    }
    const target=event.target.closest('[data-eid]');
    const action=event.target.closest('.target-action');
    if(action && !action.disabled && target && !target.disabled){
      if(v.panel){battlePanel(null);return;}
      if(v.auto)setAutoCombat(v,false);
      v.selected=+target.dataset.eid;
      updateCombat(v.C);
      await performBattleAction(v,action);
      return;
    }
    if(target&&!target.disabled){v.selected=+target.dataset.eid;updateCombat(v.C);if(v.C.roomEncounter)CoopSession.start();return;}
    const panel=event.target.closest('[data-bpanel]');if(panel){battlePanel(panel.dataset.bpanel==='close'?null:panel.dataset.bpanel);return;}
    const b=event.target.closest('[data-fact],[data-med-id]');if(!b||b.disabled){if(v.panel&&!event.target.closest('#battle-panel'))battlePanel(null);return;}
    if (b.dataset.fact === 'skills' || b.dataset.fact === 'item') {
      battlePanel(v.panel===b.dataset.fact?null:b.dataset.fact);
      return;
    }
    if (v.auto) setAutoCombat(v, false);
    await performBattleAction(v, b);
  }

async function performBattleAction(v, b) {
    if (CoopSession.hitPending()) {
      $('#battle-summary').textContent=Locale.text('正在同步这次攻击…');
      return;
    }
    const act=b.dataset.fact;
    const C=v.C,seq=deps.fightSeq,round=C.round;
    const ti=C.enemies.indexOf(battleTarget());if(ti<0 && !['defend','move','flee'].includes(act)&&!b.dataset.medId)return;
    if (v.autoStopReason) {
      v.autoStopReason = null;
      paintBattleSummary(v);
    }
    const valid=()=>seq===deps.fightSeq&&deps.battleView===v;
    const weapon=[S().equipment.weapon,S().equipment.weapon2].map(id=>ITEMS[id]).find(item=>item?.ranged);
    const projectile=weapon&&Game.combatActionInfo(act,battleTarget()).ranged
      ? (weapon.ammoItem?'bolt':'arrow') : null;
    Game.takeCombatEvents(C);v.visual=CombatStage.snapshot(C);v.phase='resolving';
    $('.battle-field').querySelectorAll('button[data-fact]').forEach(button=>button.disabled=true);
    if(b.dataset.medId){
      const flying=CombatStage.itemFlight(b,itemIcon(b.dataset.medId),ITEMS[b.dataset.medId].name,valid);
      battlePanel(null);
      if(!await flying || !valid())return;
      if(S().combat!==C){v.phase='idle';v.visual=null;return;}
    } else battlePanel(null);
    let used=true, incoming=[];
    try{
      if(b.dataset.medId)used=Game.useItemInFight(b.dataset.medId);
      else{
        const field=CombatField.open(C);
        const focus=battleTarget();
        const receipt=C.roomEncounter?await CoopSession.beginCombatAction(C,act,b.dataset.move,focus):{accepted:true};
        if(!valid())return;
        if(v.pendingEnd){
          const finished=v.pendingEnd;v.pendingEnd=null;v.phase='idle';v.visual=null;
          renderCombat('end',finished);return;
        }
        if(!receipt.accepted||C.roomDown||(focus&&!C.enemies.includes(focus)&&!['move','defend','flee'].includes(act))) {
          v.phase='idle';v.visual=null;updateCombat(C);$('#battle-summary').textContent='等待下次行动';return;
        }
        if(field.shared)incoming=Game.takeCombatEvents(C);
        Game.fightAction(receipt.advance?'move':act,receipt.advance?'server':act==='move'?b.dataset.move:act==='valve'?b.dataset.valve:focus?C.enemies.indexOf(focus):ti,null,receipt.retreat??null);
      }
    }
    catch(e){
      v.phase='idle';v.visual=null;
      if(valid()){setAutoCombat(v, false);updateCombat(C);$('#battle-summary').textContent=e?.message||'行动未完成，请重试';}
      return;
    }
    if(seq!==deps.fightSeq)return;
    if(used===false || (!b.dataset.medId && S().combat===C && C.round===round)){
      v.phase='idle';v.visual=null;setAutoCombat(v, false);updateCombat(C);$('#battle-summary').textContent='当前行动不可用，请检查弹药、冷却或道具';return;
    }
    const events=[...incoming,...Game.takeCombatEvents(C)];
    v.phase='presenting';
    const board=CombatField.open(C), foe=C.enemies[0]||C.finalEnemies?.[0];
    if(foe && board.shared)v.field?.playRoomStrikes(board.enemyActions||[],battleId,CoopSession.status()?.seat,C.finalEnemies||C.enemies,true);
    for(const enemy of C.finalEnemies||C.enemies)if(!v.visual.enemies.has(enemy))v.visual.enemies.set(enemy,enemy.emax);
    paintTargetRows(C.finalEnemies||C.enemies);CombatStage.frame(v,battleId);
    try{await CombatStage.present(events,v,battleId,valid,projectile);}
    catch(error){console.error(error);}
    if(!valid())return;
    v.visual=null;v.phase='idle';v.silentUpdate=true;
    $('#battle-floats').innerHTML='';
    if(v.pendingEnd){
      const fin=v.pendingEnd;v.pendingEnd=null;renderCombat('end',fin);
    }else{updateCombat(C);v.silentUpdate=false;}
  }

function showMedPicker(){if(deps.battleView)battlePanel('item');}

function askConfirm(text, onOk, okLabel) {
    showModal('overlay', {
      title: '确认',
      text: text,
      choices: [
        { label: okLabel || '确定', ok: () => { if (typeof onOk === 'function') onOk(); } },
        { label: '取消', hint: '什么都不做', ok: () => {} },
      ],
    });
  }
    return Object.freeze({restoreCombatView,renderCombat,tgNameHtml,tgPct,tgHpText,battleId,battleName,battleTarget,paintTargetRows,updateCombat,battlePanel,battleClick,showMedPicker,askConfirm});
  }
  return Object.freeze({create});
})();
