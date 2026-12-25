/* Combat presentation only. No random rolls, inventory writes or save fields. */
const CombatStage = (() => {
  const $ = s => document.querySelector(s);
  const escape = s => String(s ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const sleep = ms => new Promise(resolve=>setTimeout(resolve,ms));
  // 同一个敌人在大立绘与棋盘上共用原画，召唤物不额外占图鉴栏。
  const echo={img:'assets/img/enemies/nightmare-echo.webp'};
  function artFor(enemy){
    return ENEMIES[enemy.id]||(enemy.id==='nightmareEcho'?echo:
      enemy.id==='wolfMinion'?ENEMIES.wolf:enemy.id==='spiderMinion'?ENEMIES.spider:null);
  }
  const chapterColors=new Map([
    ['assets/img/enemies/lamp-eel.webp','lamp-eel'],
    ['assets/img/enemies/westgate-crab.webp','westgate-crab'],
    ['assets/img/story/chapter3/shell.webp','shell'],
    ['assets/img/story/chapter3/boss.webp','well-boss']
  ]);
  function cutout(src, colored=false) {
    if(colored&&chapterColors.has(src))return 'assets/img/battle-colored/'+chapterColors.get(src)+'.webp';
    if (!src) return src;
    if (/nightmare\d\.(?:png|webp)$/.test(src)) {
      return colored ? src.replace('/enemies/', '/battle-colored/').replace(/\.webp$/, '.png') : src;
    }
    if (/^assets\/img\/(?:enemies|story\/chapter3)\/[^/]+\.webp$/.test(src)) return src;
    const file = src.split('/').pop();
    if (colored) return 'assets/img/battle-colored/' + (file === 'boar.png' ? 'boar-v2.webp' : file);
    return 'assets/img/battle-cutouts/' + file.replace(/\.png$/, '.webp');
  }
  function scale(dist) { return .46 + .54 / (1 + Math.max(0,dist || 0)/3); }
  function snapshot(C) {
    return {hp:Game.S().stats.hp,dist:C.dist || 0,enemies:new Map(C.enemies.map(e=>[e,e.ehp])),log:C.log.slice()};
  }
  function displayLine(line){
    if(typeof Locale==='undefined'||Locale.current?.()!=='en')return line;
    const verbs={攻击:'hit',开枪射击:'shoot',拉弓射箭:'shoot',奋力重击:'slam',稳稳命中:'strike'};
    return Locale.text(String(line)
      .replace(/你(攻击|开枪射击|拉弓射箭|奋力重击|稳稳命中)([^，。！\s]+)，造成 (\d+) 点伤害。/g,
        (_,v,t,n)=>'You '+verbs[v]+' '+Locale.text(t)+' for '+n+' damage.')
      .replace(/([^。？！\s，]+)的攻击造成 (\d+) 点伤害。/g,(_,v,n)=>Locale.text(v)+' hits you for '+n+' damage.')
      .replace(/你闪开了。它扑了个空，反伤 (\d+) 点。/g,'You dodge. It takes $1 damage.')
      .replace(/【([^】]+)】你没能及时避开。生命 −(\d+)，(\S+) −(\d+)。/g,
        (_,v,h,k,n)=>Locale.text(v)+' hits you. HP −'+h+', '+Locale.text(k)+' −'+n+'.')
      .replace(/你向它逼近（距离 (\d+) → (\d+)，(还要再靠近些|已经够得着了)）。/g,
        (_,a,b,k)=>'You close in ('+a+' → '+b+'). '+(k.startsWith('还')?'Still out of reach.':'In reach.')));
  }
  function logHtml(lines) {
    return lines.map(line=>{
      // 先翻译整句，再加伤害高亮。否则强调标签会打断词典的完整句子。
      const safe=escape(displayLine(line));
      const marked=safe.replace(/【[^】]+】|暴击|会心|恐吓|晕眩|分裂|掩护|蓄力|流血|中毒|倒下了|击败|生命[+＋]\d+|\d+\s*点伤害|\b(?:critical hit|critical|terror|stun|split|bleeding|poisoned|\d+ damage)\b/gi,word=>{
        const cls=/掩护|生命|击败/.test(word)?'log-good':/暴击|会心|critical/i.test(word)?'log-critical':'log-danger';
        return '<strong class="'+cls+'">'+word+'</strong>';
      });
      return '<div class="fline">'+marked+'</div>';
    }).join('');
  }
  function weaponEffect(enemy) {
    const id=enemy?.id || '',traits=enemy?.traits || [];
    return traits.includes('gun')?'shot':/pirate|bone|Guard|guard|King/.test(id)?'slash':/tentacle|nightmare/.test(id)?'rift':/spider|scorpion|eagle|bat|Crab/.test(id)?'claw':'bite';
  }
  function strike(kind) {
    const stage=$('#battle-impact');if(!stage)return;
    stage.className='battle-impact '+kind;
    stage.innerHTML=kind==='bite'?'<i class="bite-upper"></i><i class="bite-lower"></i>':kind==='shot'?'<i class="shot-ring"></i><i class="shot-line"></i>':'<i class="cut cut-a"></i><i class="cut cut-b"></i><i class="cut cut-c"></i>';
    void stage.offsetWidth;stage.classList.add('active');
  }
  // 刀光和两道余痕共用一张透明矢量图，尖端保留空隙，缩放时不会被盒子截掉。
  const arc='<svg class="burst-stroke" viewBox="0 0 180 98" aria-hidden="true">'+
    '<path fill="var(--ink)" d="M4 81Q92 66 175 12Q114 69 4 81M37 86Q98 77 132 55Q108 76 37 86"/>'+
    '<path fill="var(--spark)" d="M11 68Q92 56 141 26Q87 63 11 68M82 74Q140 51 161 29Q138 57 82 74"/>'+
    '<path fill="var(--light)" d="M7 80Q108 55 174 12Q98 72 7 80M43 69Q73 56 100 39Q85 53 43 69"/>'+
    '<path fill="var(--light)" d="M92 29l1 20 22-2-20 8 4 17-10-14-22 5 19-11z"/></svg>';
  // object-fit: contain + object-position: 50% 100%。宽图在窄格里顶部留白，
  // 取实际绘制矩形。getBoundingClientRect 已经包含距离缩放和前后排变换。
  function targetRect(row) {
    const img=row.querySelector('.enemy-img');
    if(!img?.naturalWidth||!img.naturalHeight||img.hidden)return (row.querySelector('.enemy-picture')||row).getBoundingClientRect();
    const box=img.getBoundingClientRect(),fit=Math.min(box.width/img.naturalWidth,box.height/img.naturalHeight);
    const width=img.naturalWidth*fit,height=img.naturalHeight*fit;
    return {x:box.x+(box.width-width)/2,y:box.bottom-height,width,height};
  }
  function burst(layer, target, type, angle=0, delay=0, art=null) {
    if(!layer||!target||reduced())return;
    const bounds=layer.getBoundingClientRect(),r=art||target.getBoundingClientRect();
    const mark=document.createElement('span');
    mark.className='combat-burst '+type;
    mark.style.left=r.x+r.width/2-bounds.x+'px';
    mark.style.top=r.y+r.height/2-bounds.y+'px';
    mark.style.setProperty('--direction',angle+'rad');
    mark.style.setProperty('--lead',delay+'ms');
    const slash=layer.id==='battle-hit-effects'&&type!=='guard';
    if(slash){
      const x=r.x+r.width/2-bounds.x,y=r.y+r.height/2-bounds.y;
      const room=Math.min(x,bounds.width-x,y,bounds.height-y);
      const span=Math.min(r.width,r.height);
      mark.style.setProperty('--size',Math.max(1,Math.min(room*.91,span*.61,204))+'px');
    }
    mark.innerHTML='<i class="burst-ring"></i>'+(slash?arc:'<i class="burst-stroke"></i>')+'<i class="burst-sparks"></i>';
    layer.appendChild(mark);
    setTimeout(()=>mark.remove(),delay+540);
  }
  function frame(v, idOf) {
    const state=v.visual;if(!state)return;
    v.renderTopbar?.();
    const status=$('#fight-status');if(status)status.textContent=status.textContent.replace(/距离 \d+ 格/,'距离 '+state.dist+' 格');
    $('#fight-targets')?.querySelectorAll('[data-eid]').forEach(row=>{
      const e=[...state.enemies.keys()].find(e=>idOf(e)===Number(row.dataset.eid));
      if(!e)return;
      const health=state.enemies.get(e);
      row.querySelector('.hp-fill').style.width=Math.max(0,health/e.emax*100)+'%';
      row.querySelector('.tg-hp').textContent=Math.max(0,Math.round(health))+'/'+e.emax;
      row.classList.toggle('fallen',health<=0);
      row.style.setProperty('--distance-scale',scale(state.dist));
    });
  }
  // Side changes are separated by half a second. Movement takes place before
  // the same enemy's strike and uses the engine's recorded distance endpoints.
  function timeline(events, reduce=false) {
    let time=0,side=null;
    return events.map((event,i)=>{
      if(i)time+=reduce?0:event.side!==side?500:230;
      const at=time;side=event.side;
      if(event.type==='move'||event.type==='approach')time+=reduce?0:360;
      return {event,at};
    });
  }
  async function present(events,v,idOf,valid,projectile) {
    const reduce=reduced(),plan=timeline(events,reduce),start=performance.now(),speed=v.speed||1;
    for(const {event:f,at} of plan) {
      const remaining=at/speed-(performance.now()-start);if(remaining>0)await sleep(remaining);
      if(!valid())return;
      const row=f.target?$('#fight-targets [data-eid="'+idOf(f.target)+'"]'):null;
      let art;
      if(!reduce)v.field?.play(f,idOf,projectile,speed);
      if(f.type==='move'||f.type==='approach'){
        v.visual.dist=f.to;
        frame(v,idOf);
        const mover=f.attacker?$('#fight-targets [data-eid="'+idOf(f.attacker)+'"]'):null;
        if(mover){mover.classList.remove('advancing');void mover.offsetWidth;mover.classList.add('advancing');}
      } else {
        if(f.target)v.visual.enemies.set(f.target,f.hpAfter);
        else if(f.hpAfter!==undefined&&!f.pet)v.visual.hp=f.hpAfter;
        frame(v,idOf);
        if(row && ['hit','critical','bleed','poison'].includes(f.type)){
          row.classList.remove('struck');void row.offsetWidth;row.classList.add('struck');
          if(f.type==='hit'||f.type==='critical'){
            art=targetRect(row);
            burst($('#battle-hit-effects'),row,f.type,-.42,0,art);
          }
        }
        if(f.type==='taken'&&!f.guarded&&!f.pet)strike(weaponEffect(f.attacker));
      }
      const labels={hit:'命中',critical:'暴击',miss:'未命中',dodge:'闪避',guard:'格挡',taken:'受伤',bleed:'流血',poison:'中毒',approach:'你正在靠近',move:'敌人正在逼近'};
      const journal=$('.battle-journal #fight-log');
      if(journal){
        const name=f.target?.name || '敌人',attacker=f.attacker?.name || '敌人';
        const text=f.message|| (f.type==='taken'?attacker+'对你造成'+f.value+'点伤害。'
          :f.type==='hit'||f.type==='critical'?'你'+(f.type==='critical'?'暴击':'击中')+'了'+name+'，造成'+f.value+'点伤害。'
          :f.type==='miss'?'你对'+name+'的攻击未命中。'
          :f.type==='guard'||f.type==='dodge'?'你'+(f.type==='guard'?'格挡':'闪避')+'了'+attacker+'的攻击。'
          :f.type==='bleed'||f.type==='poison'?name+'受到'+labels[f.type]+'，损失'+f.value+'点生命。'
          :f.type==='move'?attacker+'正在逼近（距离 '+f.from+' → '+f.to+'）。'
          :f.type==='approach'?'你正在靠近目标（距离 '+f.from+' → '+f.to+'）。':labels[f.type]||f.type);
        v.visual.log.push(text);journal.innerHTML=logHtml(v.visual.log);journal.scrollTop=journal.scrollHeight;
      }
      const floats=$('#battle-floats');
      if(floats && art && f.value){
        const area=floats.getBoundingClientRect();
        const x=art.x+art.width/2-area.left,y=art.y+art.height*.10-area.top;
        floats.innerHTML='<b class="hit-number '+f.type+'">−'+escape(f.value)+'</b>';
        const number=floats.firstElementChild;
        number.style.left=Math.max(22,Math.min(x,area.width-22))+'px';
        number.style.top=Math.max(10,y-8)+'px';
      }else if(floats)floats.innerHTML='<span class="battle-float '+escape(f.type)+'">'+escape(f.message || (f.target?f.target.name+' · ':'')+(labels[f.type]||f.type)+(f.value?' −'+f.value:''))+'</span>';
      const sound=f.type==='critical'?'combatcritical':['guard','dodge','miss'].includes(f.type)?(f.type==='miss'?'dodge':f.type):f.type==='taken'?'combat'+weaponEffect(f.attacker):f.type==='hit'?'combatstrike':null;
      if(sound)try{AudioFX.play(sound);}catch(e){}
    }
    await sleep((reduce?80:420)/speed);
    if(valid()){
      $('#battle-impact')?.classList.remove('active');
      $('#battle-hit-effects')?.replaceChildren();
    }
  }
  async function itemFlight(source,icon,name,valid) {
    if(reduced())return valid();
    const board=$('.battle-board');if(!board)return false;
    const origin=source.getBoundingClientRect(),bounds=board.getBoundingClientRect();
    const card=document.createElement('div');card.className='battle-flying-card';
    card.innerHTML=icon+'<b>'+escape(name)+'</b>';
    card.style.setProperty('--from-x',(origin.x+origin.width/2-bounds.x-bounds.width/2)+'px');
    card.style.setProperty('--from-y',(origin.y+origin.height/2-bounds.y-bounds.height/2)+'px');
    board.appendChild(card);
    await sleep(520);
    if(!valid()){card.remove();return false;}
    card.classList.add('shattering');
    for(let i=0;i<8;i++){const shard=document.createElement('i');shard.className='card-shard';shard.style.setProperty('--angle',i*45+'deg');card.appendChild(shard);}
    try{AudioFX.play('cardBreak');}catch(e){}
    await sleep(200);card.remove();return valid();
  }
  return {artFor,cutout,scale,snapshot,logHtml,timeline,frame,present,itemFlight,burst};
})();
