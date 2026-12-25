/* 复用 Game 的引导进度，提示按键与本局真正携带的工具相符。 */
const TutorialView=(()=>{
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
      document.body.append(banner);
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
  function create(deps){
  function renderTut(st) {
       if(st.settings?.shoreHints && st.tut==null)return shore(st,deps);
       const prior=document.getElementById('tut');
       if(prior?.dataset?.note)prior.remove();
    let banner=document.getElementById('tut');
    if(![0,1,2].includes(st.tut)){
      banner?.remove();
      return;
    }
    const en=Locale.current()==='en';
    const tool=Object.keys(st.inv||{}).find(id=>st.inv[id]>0&&ITEMS[id]?.tool);
    const step=st.tut===2&&!tool?1:st.tut;
    const item=tool?Locale.text(ITEMS[tool].name):'';
    const [nav,key,hint]=[
      ['inv','B',en?'Open your bag to see your supplies':'打开背包，查看随身物资'],
      ['craft','C',en?'Craft a stone pickaxe by hand':'打开制造，在手工栏制作石镐'],
      ['equip','E',en?'Select a tool slot and equip '+item:'打开装备，选择工具槽放入'+item]
    ][step];
    if(!banner){
      banner=document.createElement('div');
      banner.id='tut';
      banner.className='tut-banner';
      banner.dataset.noTranslate='';
      banner.innerHTML='<button type="button" data-pc-open><kbd></kbd><span class="tut-text"></span></button><button type="button" class="mini-btn" data-tutskip="1"></button>';
      banner.querySelector('[data-pc-open]').onclick=()=>{
        if(document.querySelector('#modal.open,#busy.open')||!document.getElementById('main'))return;
        document.querySelector('#nav [data-nav="'+banner.dataset.navTarget+'"]')?.click();
      };
      banner.querySelector('[data-tutskip]').onclick=()=>Game.skipTutorial();
      document.body.append(banner);
    }
    if(banner.dataset.navTarget!==nav||banner.querySelector('.tut-text').textContent!==hint){
      banner.dataset.navTarget=nav;
      banner.querySelector('kbd').textContent=key;
      banner.querySelector('.tut-text').textContent=hint;
      banner.querySelector('[data-tutskip]').textContent=en?'Skip':'跳过';
    }
  }
  function tutAfterBag(){Game.tutorialBagViewed();}
    return Object.freeze({renderTut,tutAfterBag});
   }
   return Object.freeze({create,mark});
 })();
