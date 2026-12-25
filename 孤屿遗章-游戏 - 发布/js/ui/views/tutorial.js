/* 引导只负责指路，点击沿用当前导航和面板的真实操作。 */
const TutorialView = (() => {
  // 同一条线索只有一个去处。点文字能打开地图或现有面板，绝不代替玩家出发、采集或花材料。
  function mark(lead){
    let target;
    if(document.body.classList.contains('on-map'))return;
    if(lead){
      if(document.body.classList.contains('in-room')){
        if(lead.spot==='room')target=document.querySelector(lead.key==='rainwater'?'[data-roomact="water"]':'[data-roomact="sleep"]');
      }else if(lead.spot==='trade')target=document.querySelector('.action-btn.trade');
      else if(lead.spot)target=document.querySelector('#hotspots [data-hotspot="'+lead.spot+'"]');
      else if(lead.key==='rest')target=document.getElementById('btn-rest');
    }
    for(const el of document.querySelectorAll('.shore-mark'))if(el!==target)el.classList.remove('shore-mark');
    if(target && !target.classList.contains('locked'))target.classList.add('shore-mark');
  }
  function shore(st,deps){
    let banner=document.getElementById('tut');
    const en=Locale.current()==='en';
    const lead=(st.recipeGoal && Game.craftGoal()) || deps.objectiveVisible ? null : Game.shoreLead(en);
    if(!lead || document.body.classList.contains('in-room')){
      banner?.remove();
      return lead;
    }
    const clickable=!!lead.nav||/^(field-|companion-|room$|sleep$|camp$|warehouse$|trade$)/.test(lead.spot||'');
    if(!banner?.classList.contains('shore-line')){
      banner?.remove();
      banner=document.createElement('div');
      banner.id='tut';
      banner.className='tut-banner shore-line';
      banner.dataset.noTranslate='';
      document.getElementById('main').before(banner);
    }
    const key=[lead.key,lead.scene,lead.nav,lead.spot,lead.text].join('|');
    if(banner.dataset.note===key)return lead;
    banner.dataset.note=key;
    const line=document.createElement(clickable?'button':'span');
    line.className='shore-text';
    line.textContent=lead.text;
    if(clickable){
      line.type='button';
      line.dataset.weekOpen=lead.nav||lead.spot;
      line.onclick=()=>{
        if(document.querySelector('#modal.open,#busy.open,.travel-layer') || !line.isConnected || !Game.S()?.settings?.shoreHints)return;
        if(lead.recipe)deps.openRecipe(lead.recipe);
        else if(lead.nav)document.querySelector('#nav [data-nav="'+lead.nav+'"]')?.click();
        else document.querySelector('#hotspots .shore-mark,.action-btn.shore-mark')?.click();
      };
    }
    const skip=document.createElement('button');
    skip.type='button';
    skip.dataset.tutskip='1';
    skip.title=en?'Hide island hints':'关闭上岸提示';
    skip.setAttribute('aria-label',skip.title);
    skip.textContent='×';
    skip.onclick=()=>Game.skipTutorial();
    banner.replaceChildren(line,skip);
    return lead;
  }
  function create(deps) {
    function renderTut(st) {
       if(st.settings?.shoreHints && st.tut==null)return shore(st,deps);
       const prior=document.getElementById('tut');
       if(prior?.dataset?.note)prior.remove();
      const step = st.tut;
      let t = document.getElementById('tut');
      if (!step && step !== 0) { if (t) t.remove(); return; }
      const tool=step===2&&Object.keys(st.inv||{}).find(id=>st.inv[id]>0&&ITEMS[id]?.tool);
      const nav=step===0?'inv':tool?'equip':'craft';
      const en=typeof Locale!=='undefined'&&Locale.current()==='en';
      let hint;
      if(nav==='inv')hint=deps.bottomNav ? '新手引导：点底栏【背包】看看随身物品' : '新手引导：点右上角罗盘，打开【背包】看看随身物品';
      else if(nav==='craft')hint=deps.bottomNav ? '新手引导：点底栏【制造】→【手工】，制作石镐' : '新手引导：点罗盘 →【制造】→【手工】，制作石镐';
      else hint=en?'Open Equipment, tap a tool slot and equip the '+Locale.text(ITEMS[tool].name)+'.':'打开【装备】，点工具槽装上'+ITEMS[tool].name+'。';
      if(en&&!tool)hint=Locale.text(hint);
      if(!t){
        t=document.createElement('div');
        t.id='tut';t.className='tut-banner';t.dataset.noTranslate='';
        document.getElementById('main').before(t);
        t.onclick=e=>{
          if(document.querySelector('#modal.open,#busy.open,.travel-layer'))return;
          const next=e.target.closest('[data-tut-open]')?.dataset.tutOpen;
          if(next)document.querySelector('#nav [data-nav="'+next+'"]')?.click();
          else if(e.target.closest('[data-tutskip]'))Game.skipTutorial();
        };
      }
      const current=t.querySelector('[data-tut-open]');
      if(current?.dataset.tutOpen===nav&&current.textContent===hint)return;
      t.innerHTML='<button type="button" class="tut-text" data-tut-open="'+nav+'">'+hint+'</button>'+
        '<button type="button" data-tutskip="1">'+(en?'Skip':'跳过')+'</button>';
    }

    function tutAfterBag() {
      Game.tutorialBagViewed();
    }
    return Object.freeze({renderTut,tutAfterBag});
  }
  return Object.freeze({create,mark});
})();
