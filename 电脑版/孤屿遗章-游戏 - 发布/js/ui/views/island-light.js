/* 只照场景，不改战斗、掉落或时间。所有百分比随底图平移，按钮留在光层上方。 */
const IslandLight=(()=>{
  const shell='<div id="island-air" aria-hidden="true"><div class="air-shade"></div><div class="air-lights"></div><div class="air-drift"></div></div>';
  const mastLamp=`<svg class="mast-lamp" aria-hidden="true" viewBox="0 0 34 42" fill="none" stroke="#221c17" stroke-width="1.6" stroke-linejoin="round">
    <path d="M11 13C3 -1 31 -1 23 13" stroke="#ffe2a3" stroke-width="3"/><path d="M11 13C3 -1 31 -1 23 13"/>
    <path d="M5 15L12 10H22L29 15L26 18H8ZM9 32H25L29 37L25 39H9L5 37Z" fill="#c18a44"/>
    <path d="M8 18H26L24 33H10Z" fill="#ffaf3f"/><path d="M15 31C10 27 18 26 17 20C21 25 23 31 18 31" fill="#fffbed" stroke="#ffefa3"/>
    <path d="M12 18L13 33M22 18L21 33M8 15H26M9 36H25" stroke-width="1"/>
  </svg>`;
  const clamp=n=>Math.max(0,Math.min(1,n));
  // 清晨从五点半开始透光，傍晚从十八点起渐暗。游戏原有的昼夜判定不变。
  function darkness(minute){
    const n=clamp(Math.max((minute-1080)/240,(430-minute)/100));
    return n*n*(3-2*n);
  }
  function filter(color,light,contrast=1.05){
    return (color?'':'grayscale(1) ')+'brightness('+Number(light.toFixed(3))+') contrast('+Number(contrast.toFixed(3))+')';
  }
  function map(st,img,color){
    const night=st.scene==='atlantis'?0:darkness(st.minute);
    img.style.filter=st.scene==='atlantis'?filter(color,.97,1.04):filter(color,.92-.42*night,1.05+.05*night);
    const buildings=document.getElementById('map-buildings');
    if(buildings)buildings.style.setProperty('--map-dim',String(1-.46*night));
  }
  // 屋外的光按住所插图的 768×512 画布落在窗格、门缝或帐篷内侧。
  // 和屋子放进同一个建筑节点，缩放、拖动、换房时不会留下悬在空中的旧窗。
  const panes={
    'build/tent':'M458 349L495 347 564 370 566 414 468 437Z',
    'build/house':'M344 445L424 444 424 450 344 452Z M365 332L368 381 367 390 365 437 364 392Z M405 329L407 384 405 422 403 386Z',
    'build/woodhouse':'M238 254L255 260V277L238 272ZM263 262L279 267V285L263 280ZM238 279L255 284V304L238 298ZM263 286L279 292V313L263 307ZM461 408L522 396V401L461 414Z',
    'build/brickhouse':'M216 263L250 276V333L216 320ZM571 275L599 267V320L571 328ZM463 422L516 408V412L463 427Z'
  };
  function windows(img){
    const pane=panes[img];
    if(!pane)return '';
    const bars=img==='build/brickhouse'?'<path d="M218 268l31 59m-29-38 18 35m-4-55 15 28m-32 16 29-33m-30 12 16-18m0 52 17-20m326-31 22 34m-23-14 16 25m-17-3 24-34m-23 11 16-22m-4 51 11-14" fill="none" stroke="#604320" stroke-width="3"/>':'';
    return '<svg class="home-lit" viewBox="0 0 768 512" aria-hidden="true"><path d="'+pane+'"/>'+bars+'</svg>';
  }
  const shelter=id=>id==='atlantis'||id==='cave';
  const openSky=new Set(['grassland','river','shore','farm','peak','quarry','desert']);
  function weather(st){
    return !shelter(st.scene)&&['rain','storm','snow','fog'].includes(st.weather)?st.weather:'';
  }
  // 屋内的炉子能挪动，用家具自己的百分比位置。灯笼只在确实随身携带时生效。
  function sources(st,room,lantern){
    const spots=[];
    if(room){
      const hearth=room.querySelector('[data-furniture="stove"]')||room.querySelector('[data-furniture^="fr"]');
      if(hearth){
        // 家具活动区比画面略窄，为右侧导航预留宽度。
        const x='calc(var(--furniture-width) * '+(parseFloat(hearth.style.left)/100)+')';
        spots.push([x,hearth.style.top,29,62,.85,'stove']);
      }
      if(st.buildings.fire>=0)spots.push(['50%','101%',24,47,st.buildings.fire===2?0.83:0.54,'door']);
      if(lantern)spots.push(['50%','56%',36,72,.68,'lantern']);
    }else if(st.scene==='camp'){
      const b=st.buildings;
      if(b.fire>=0){
        const [x,y]=CAMP_BUILD_POS.fire;
        spots.push([x+'%',(y+(b.fire===2?4:0))+'%',19+b.fire*2,31+b.fire*3,1,b.fire===2?'hearth':'fire']);
      }
      if(b.house>=0 && (b.fire>=0||lantern||st.furniture?.stove)){
        const [x,y]=CAMP_BUILD_POS.house;
        spots.push([x+'%',(y+3)+'%',12,22,b.house>0?0.72:0.5,'home']);
      }
    }else if(st.scene==='shore'&&(!st.zone||st.zone==='saltTown')){
      // 酒馆的窗、炉火、门灯和鱼摊各有一小片暖光。
      spots.push(['10%','50%',9,14,.75,'pane'],['25%','54%',12,20,.95,'pane'],
        ['27%','31%',7,13,.8,'pane'],['34%','49%',6,10,.97,'pane'],['79%','57%',15,18,.63,'stall']);
    }
    return spots;
  }
  function pools(air,spots){
    const shade=air.querySelector('.air-shade'), lights=air.querySelector('.air-lights');
    const key=JSON.stringify(spots);
    if(lights.dataset.sources===key)return;
    lights.dataset.sources=key;
    const cutouts=spots.map(([x,y,w,h,a])=>
      `radial-gradient(ellipse ${w}% ${h}% at ${x} ${y},rgba(0,0,0,${1-a}) 7%,rgba(0,0,0,${1-a*.76}) 34%,#000 100%)`);
    const mask=cutouts.join(',')||'none';
    shade.style.webkitMaskImage=mask;
    shade.style.maskImage=mask;
    shade.style.webkitMaskComposite='source-in';
    shade.style.maskComposite='intersect';
    // 暖光和火星只占火源周围的一小块，不动画整张蒙版。
    lights.replaceChildren();
    for(const [x,y,w,h,a,kind] of spots){
      const glow=document.createElement('i');
      glow.className='air-glow '+kind;
      Object.assign(glow.style,{left:x,top:y,width:(w*2)+'%',height:(h*2)+'%',opacity:String(a)});
      if(kind==='fire')glow.innerHTML='<b></b><b></b><b></b><b></b>';
      lights.appendChild(glow);
    }
  }
  const insects={river:17,grassland:26,forest:20,bamboo:18,farm:13,camp:6};
  function drift(air,st,season,night){
    const dry=!['rain','storm','snow'].includes(st.weather);
    const count=Fieldwork.fireflyEvening(st,season)?insects[st.scene]||0:0;
    const kind=count?'glint':dry&&season==='春'&&['camp','river','farm'].includes(st.scene)?'petal':
      dry&&season==='秋'&&['forest','camp'].includes(st.scene)?'maple':'';
    const layer=air.querySelector('.air-drift');
    layer.style.opacity=String(kind==='glint'?0.6+night*.4:1-night*.56);
    if(layer.dataset.kind===kind)return;
    layer.dataset.kind=kind;
    layer.replaceChildren();
    if(!kind)return;
    // 固定分布，不借用游戏的随机数。每颗萤火虫的路线、忽明忽暗的节奏各自独立。
    const total=count||5;
    for(let i=0;i<total;i++){
      const mote=document.createElement('i'), u=(i*37+13)%97, v=(i*i*11+i*7+44)%89;
      const bright=i%4===0;
      let x=4+.93*u, y=count?42+.48*v:9+.58*v;
      if(count && st.scene==='grassland'){y=49+.40*v;}
      if(!count && st.scene==='camp'){x=4+u*.10;y=15+v*.18;}
      if(count && st.scene==='camp'){x=i%2?84+u*.12:4+u*.11;y=54+.38*v;}
      mote.className='air-'+kind;
      mote.style.cssText=`left:${x}%;top:${y}%;--period:${(count?7:11)+(i*19%13)*.53}s;--phase:-${i*.895+1}s;--pulse:${2.1+(u%16)*.23}s;--sway:${(i%2?-1:1)*(1+v%4)}vw;--spark:${bright?3:1.6+(v%3)*.3}px`;
      layer.appendChild(mote);
    }
  }
  // 草地上的活物和布置随本局进度变化，跟背景共用同一套平移、缩放和夜色。
  function pasture(air,st,tone){
    const meadow=st.scene==='grassland';
    const wild=meadow&&!st.flags?.horse, traps=meadow?Math.min(2,Math.max(0,st.traps?.placed|0)):0;
    const key=wild||traps?String(+wild)+traps:'';
    let layer=air.querySelector('.meadow-life');
    if(!key){layer?.remove();return;}
    if(!layer){
      layer=document.createElement('div');
      layer.className='meadow-life';
      air.prepend(layer);
    }
    layer.style.filter=tone;
    if(layer.dataset.stock===key)return;
    layer.dataset.stock=key;
    layer.replaceChildren();
    for(const name of [...(wild?['horse']:[]),...Array(traps).fill('snare')]){
      const art=document.createElement('img');
      art.className='meadow-'+name;
      art.alt='';art.draggable=false;
      art.src='assets/img/seasons/'+name+'.webp';
      layer.appendChild(art);
    }
  }
  function paint(st,img,color,{room=null,homes=false,powered=false}={}){
    const air=document.getElementById('island-air');
    const ocean=st.scene==='sea'||st.scene==='atlantis';
    const night=ocean?0:darkness(st.minute);
    const season=Game.seasonInfo().name;
    const lantern=!ocean&&Game.lanternActive();
    const camp=st.scene==='camp';
    const town=st.scene==='shore'&&(!st.zone||st.zone==='saltTown');
    const spots=(camp||town)&&night?sources(st,room,lantern):[];
    const cave=st.scene==='cave';
    const overcast=room||ocean||cave?0:({storm:.13,rain:.07,fog:.04})[st.weather]||0;
    const base=powered?1:homes?0.76:cave?(lantern?0.96:0.78):room?1:0.92-overcast*(1-night*.75);
    // 海域和海底不跟着岛上天色变暗，聚落单独看供电。营地夜色盖在建筑和地面上。
    const dim=camp?0.035:town?0.23:cave?0.14:lantern?0.26:0.39;
    const frost=season==='冬'&&!room&&!cave&&!ocean&&!Fieldwork.seasonArt(st.scene,season);
    const saturation=color&&!ocean?Math.max(.44,1-(frost ? .28:0)-.44*night-overcast):1;
    img.style.filter=filter(color,base-dim*night,1.05+(camp?0.01:0.045)*night)
      +(saturation<1?' saturate('+saturation.toFixed(2)+')':'');
    if(!air)return;
    air.parentElement.style.setProperty('--wild-light',img.style.filter);
    pasture(air,st,img.style.filter);
    if(camp&&!room){
      const stage=air.parentElement;
      stage.style.setProperty('--embers',(night*.72).toFixed(3));
      stage.style.setProperty('--house-lamp',spots.some(s=>s[5]==='home')?night.toFixed(3):'0');
    }
    const shade=town?0.39:camp?(room?(lantern?0.29:0.48):(lantern?0.39:0.56)):0.11;
    const rim=!ocean&&!cave&&!room && !['storm','rain','snow'].includes(st.weather);
    const twilight=rim?4*night*(1-night):0;
    air.style.setProperty('--twilight',(twilight*(color ? 0.46 : 0.16)).toFixed(3));
    air.dataset.season=season;
    air.dataset.sky=openSky.has(st.scene)?'open':frost?'frost':'';
    air.dataset.tone=color?'color':'ink';
    air.style.setProperty('--night',night.toFixed(3));
    air.style.setProperty('--rime',frost?(0.24*(1-night*.62)).toFixed(3):'0');
    air.style.setProperty('--shade',(shade*night).toFixed(3));
    if(room)room.style.setProperty('--furniture-dim',String(1-night*(lantern?0.18:0.36)));
    pools(air,spots);
    if(!room)drift(air,st,season,night);
  }

  // 透明小物件本身就是按钮。光点只是装饰，命中框固定，不随动画漂移。
  function motif(id){
    const i=['spring','summer','autumn','winter'].indexOf(id);
    return `<svg viewBox="${128*(i%2)} ${128*(i>>1)} 128 128" overflow="hidden" aria-hidden="true"><image width="256" height="256" href="assets/img/seasons/signs.webp"/></svg>`;
  }
  const cues={spring:'petalboat',summer:'meadowglow',autumn:'pinenibble',winter:'snowflight'};
  function button(item,failed){
    const btn=document.createElement('button');
    btn.type='button';
    btn.className='season-find';
    btn.dataset.hotspot='season-'+item.id;
    btn.dataset.season=item.id;
    btn.style.left=item.x+'%';
    btn.style.top=item.y+'%';
    btn.title=item.title;
    btn.setAttribute('aria-label',item.title);
    btn.innerHTML=motif(item.id);
    btn.onclick=e=>{
      e.stopPropagation();
      const target=e.currentTarget, layer=target.parentNode;
      const x=target.offsetLeft, y=target.offsetTop;
      const result=Game.discoverSeason(item.id);
      if(!result.ok){if(result.reason)failed(result.reason);return;}
      remember(result.memory,x,y,layer);
      // 成功入档才放这段声音，覆盖普通日志的木扣声。
      AudioFX.play(cues[item.id]);
    };
    return btn;
  }
  function place(layer,visible,fixed){
    const stage=layer.closest('#scene-wrap');
    const note=stage?.querySelector('.season-caption');
    if(note)settleCaption(stage,note);
    const btn=layer.querySelector('.season-find');
    if(!btn)return;
    const r=btn.getBoundingClientRect();
    const t={x:r.x-(parseFloat(btn.style.marginLeft)||0),y:r.y-(parseFloat(btn.style.marginTop)||0),w:r.width,h:r.height};
    const ship=layer.querySelector('.coast-sail');
    if(ship){
      const b=ship.getBoundingClientRect();
      fixed.push({x:b.x,y:b.y,w:b.width,h:b.height});
    }
    // 彩蛋最后落位，现有操作不让路。没有安全空隙时等下一次尺度变化。
    const slot=StableDOM.freeSlot(t,visible,fixed,5)||StableDOM.freeSlot(t,visible,fixed,2);
    btn.style.visibility=slot?'visible':'hidden';
    if(slot){
      btn.style.marginLeft=Math.round(slot.x-t.x)+'px';
      btn.style.marginTop=Math.round(slot.y-t.y)+'px';
    }
  }
  // 文字也避开现场操作，尤其是超宽横屏时靠近底边的篝火。
  function settleCaption(stage,note){
    const box=stage.getBoundingClientRect();
    if(!box.width||!box.height)return;
    const bounds={minX:box.x,maxX:box.right,minY:box.y,maxY:box.bottom};
    const fixed=[];
    for(const node of document.querySelectorAll('.hotspot,.hot-label,.coast-sail,#scene-name,#scene-map,#nav-toggle,#hud-bottomright,#status-badges,#zones,#log-grip,#objective.recipe-goal,#tut.shore-line')){
      const r=node.getBoundingClientRect();
      if(r.width && r.height)fixed.push({x:r.x,y:r.y,w:r.width,h:r.height});
    }
    if(document.documentElement.hasAttribute('data-tap-host')){
      const css=getComputedStyle(stage),w=parseFloat(css.scrollPaddingRight),h=parseFloat(css.scrollPaddingTop);
      if(w>0 && h>0)fixed.push({x:innerWidth-w,y:0,w,h});
    }
    // 先放完整的一段。场景太挤就留一句，日记和日志不省略。尺寸变化时从原点重排。
    note.style.marginLeft=note.style.marginBottom='';
    for (const text of [note.dataset.full,note.dataset.brief]){
      if(note.textContent!==text)note.textContent=text;
      for(const width of [72,55,42,32]){
        note.style.maxWidth='min('+width+'%,38em)';
        const r=note.getBoundingClientRect();
        const t={x:r.x,y:r.y,w:r.width,h:r.height};
        const slot=StableDOM.freeSlot(t,bounds,fixed,4)||StableDOM.freeSlot(t,bounds,fixed,1);
        if(!slot)continue;
        note.style.marginLeft=Math.round(slot.x-t.x)+'px';
        note.style.marginBottom=Math.round(t.y-slot.y)+'px';
        return;
      }
    }
    // 实在挤不下就沿用日志和日记，不用文字盖住按钮。
    note.remove();
  }
  // 外层单独管落点和跳跃，内层切换真实姿态。图集两行依次为松鼠、麻雀。
  const sparrow='<span class="snow-bird"><b></b></span>';
  const squirrel='<span class="nut-thief"><b></b></span>';
  function remember(item,x,y,layer){
    const air=document.getElementById('island-air');
    const stage=layer.closest('#scene-wrap');
    if(!air||!stage)return;
    const fx=document.createElement('div');
    fx.className='season-trace trace-'+item.id;
    fx.style.left=x+'px';fx.style.top=y+'px';
    if(item.id==='spring')fx.innerHTML=motif(item.id)+'<i></i><i></i>';
    if(item.id==='summer')for(let i=0;i<15;i++){
      const dot=document.createElement('i');
      dot.style.cssText=`--dx:${Math.sin(i*2.4)*(3+i*.8)}vw;--dy:-${8+(i*13)%36}vh;--delay:${i*.065}s`;
      fx.appendChild(dot);
    }
    if(item.id==='autumn')fx.innerHTML=squirrel+'<i></i><i></i><i></i>';
    if(item.id==='winter')fx.innerHTML=sparrow+'<i></i><i></i><i></i>';
    air.appendChild(fx);
    const note=document.createElement('p');
    note.className='season-caption';
    note.setAttribute('role','status');
    note.dataset.full=item.text;
    note.dataset.brief=item.brief;
    stage.appendChild(note);
    settleCaption(stage,note);
    // 减弱动效下不依赖 animationend。离开场景时整层随舞台销毁。
    setTimeout(()=>{fx.remove();note.remove();},6400);
  }
  function diary(entries,color){
    if(!entries.length)return '';
    const en=Locale.current()==='en';
    const sound=AudioFX.sfxState();
    const cards=entries.map(o=>{
      const label=(en?'Listen again to ':'再听一次')+o.title;
      const replay=sound?`<button type="button" data-memento="${o.id}" aria-label="${label}" title="${label}">
        <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
        <path d="M3 9h4l5-4v14l-5-4H3ZM15.5 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/></svg></button>`:'';
      return `<figure><div class="season-picture ${o.id}"><img loading="lazy" src="${o.art}" alt="">
        <span aria-hidden="true">${motif(o.id)}</span>${replay}</div><figcaption><strong>${o.title}</strong>
        <small>${en?'Day '+o.day:'第 '+o.day+' 天'}</small><p>${o.text}</p></figcaption></figure>`;
    }).join('');
    const end=entries.length===4?(en?'I wonder where that little leaf boat is now.':'不知道那艘梨花船，漂到哪儿了。'):'';
    return `<details class="diary-section"><summary>${en?'Island keepsakes':'四季拾遗'} · ${entries.length}</summary>
      <div class="season-album${color?'':' ink'}">${cards}</div>${end?'<p class="album-end">'+end+'</p>':''}</details>`;
  }
  // 回听走原来的音效开关，不重复触发发现、日志或存档。
  function bindDiary(modal){
    for(const btn of modal.querySelectorAll('[data-memento]')){
      btn.onclick=()=>AudioFX.play(cues[btn.dataset.memento]);
    }
  }
  return Object.freeze({shell,mastLamp,windows,weather,map,paint,button,place,diary,bindDiary});
})();
