/* Steam 开发线。快捷键只触发当前界面已有动作，不另写一套物品或战斗规则。 */
const SteamControls = (() => {
  const keys = {m:'map',c:'craft',e:'equip',b:'inv',i:'inv',escape:'save'};
  const labels = {map:'M',craft:'C',equip:'E',inv:'B',save:'Esc',quick:'Ctrl S'};
  const t=(zh,en)=>Locale.current()==='zh'?zh:en;
  const sizeKey='steam_pc_text_size';
  function setSize(scale){
    if(![100,115,130].includes(scale))return;
    document.documentElement.style.setProperty('--pc-text',String(scale/100));
    document.querySelectorAll('[data-pc-scale]').forEach(btn=>{
      btn.classList.toggle('active',Number(btn.dataset.pcScale)===scale);
      btn.setAttribute('aria-pressed',String(Number(btn.dataset.pcScale)===scale));
    });
    try{localStorage.setItem(sizeKey,scale);}catch{}
  }
  function displayOptions(){
    const factor=Number(document.documentElement.style.getPropertyValue('--pc-text'))||1;
    return '<div class="help-item pc-display" data-no-translate><b>'+t('电脑显示','PC display')+'</b><span>'+
      t('面板字号与快捷栏','Panel and shortcut text')+'</span><div class="set-inline">'+
      [100,115,130].map(n=>'<button class="mini-btn '+(Math.round(factor*100)===n?'active':'')+'" data-pc-scale="'+n+'" aria-pressed="'+(Math.round(factor*100)===n)+'">'+n+'%</button>').join('')+
      '<button class="mini-btn" data-pc-full>'+t('切换全屏','Full screen')+' · Alt + Enter</button>'+
      '<button class="mini-btn" data-pc-help>'+t('键鼠操作','Controls')+' · F1</button></div></div>';
  }
  async function fullscreen(){
    try{
      if(document.fullscreenElement)await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    }catch{showGuide(true);}
  }
  function showGuide(error=false){
    if(document.querySelector('.pc-keyboard'))return;
    const guide=document.createElement('dialog');
    guide.className='pc-keyboard';
    guide.innerHTML=(error?'<p>'+t('无法切换全屏，请尝试 F11。','Full screen unavailable. Try F11.')+'</p>':'')+help()+
      '<button type="button" autofocus>'+t('返回','Back')+' · Esc</button>';
    document.body.append(guide);
    guide.querySelector('button').onclick=()=>guide.close();
    guide.onclose=()=>guide.remove();
    guide.showModal();
  }
  function help(){
    const rows = [
      ['↑ ↓ ← →',t('选择场景热点或地图地点，回车操作','Explore hotspots or destinations, Enter to interact')],
      ['M',t('地图 / 返回','Map / Back')],['B · I',t('背包','Bag')],['C',t('制造','Crafting')],
      ['E',t('装备','Equipment')],['Esc',t('返回上层 / 菜单','Back / Menu')],
      ['Ctrl + S',t('探索时快捷保存','Quick save while exploring')],
      ['Q · F',t('战斗中打开战技 / 道具','Combat skills / items')],
      ['1 – 5',t('按编号选敌','Select enemy by number')],
      ['W A S D',t('战斗走位','Move in combat')],
      ['J · K',t('近战 / 远程，距离不够时靠近','Melee / ranged, approach if needed')],
      ['R',t('双人战斗中扶起队友','Revive your teammate')],
      [t('右键','RMB'),t('背包选丢弃数量，采集点看详情','Inventory discard amount or gathering details')],
      ['Shift + ↵',t('制造、仓库和商店选数量，也可右键','Craft, store or trade in bulk. Right-click also works.')],
      ['Alt + Enter',t('全屏 / 窗口','Toggle full screen')],
      ['Tab',t('切换焦点，回车确认','Move focus, Enter to select')]
    ];
    return '<section data-no-translate class="pc-guide"><h3>'+t('键鼠操作','Controls')+'</h3>'+
      rows.map(([key,text])=>'<div><kbd>'+key+'</kbd>'+text+'</div>').join('')+
      '<p>'+t('进度保存在本机。要换电脑，可以在「备份·读档」里导出。','Progress is stored locally. Export a backup before changing devices.')+'</p></section>';
  }

  // 始终从背包按钮派生预览，避免悬停时消耗物品、触发长按或修改存档。
  const inspections=new WeakMap();
  function inspectBag(panel){
    inspections.get(panel)?.abort();
    const controller=new AbortController();
    inspections.set(panel,controller);
    const options={signal:controller.signal};
    const target=panel.querySelector('.pc-inspector');
    const tiles=panel.querySelectorAll('.inv-grid [data-item]');
    const tip=document.createElement('small');
    tip.setAttribute('data-no-translate','');
    for(const [key,action] of [
      [t('方向键','Arrows'),t('浏览物品','Browse')],
      [t('回车','Enter'),t('查看详情','Details')],
      [t('右键','RMB'),t('选择丢弃数量','Discard amount')]
    ]){
      const cap=document.createElement('kbd');
      cap.textContent=key;
      tip.append(cap,action);
    }
    let current;
    function preview(tile){
      if(!tile||current===tile)return;
      const id=tile.dataset.item, item=ITEMS[id];
      if(!item)return;
      current?.classList.remove('pc-preview');
      current=tile;
      tile.classList.add('pc-preview');
      const name=document.createElement('h3'),desc=document.createElement('p');
      name.textContent=tile.querySelector('.inv-name')?.textContent||item.name;
      desc.textContent=item.desc||'';
      const quantity=document.createElement('strong');
      quantity.textContent=t('持有 ','Owned  ')+Game.invCount(id);
      const icon=tile.querySelector('.item-icon,.inv-glyph')?.cloneNode(true);
      target.replaceChildren(...(icon?[icon]:[]),name,quantity,desc,tip);
      target.scrollTop=0;
    }
    for(const tile of tiles){
      tile.addEventListener('pointerenter',()=>{
        if(tile.matches(':hover')&&panel.contains(document.activeElement)&&document.activeElement.matches('.inv-item'))tile.focus({preventScroll:true});
        preview(tile);
      },options);
      tile.addEventListener('focus',()=>preview(tile),options);
      tile.addEventListener('keydown',e=>{
        if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;
        const cols=getComputedStyle(tile.parentElement).gridTemplateColumns.split(' ').length;
        const n=Array.prototype.indexOf.call(tiles,tile);
        const step={ArrowLeft:-1,ArrowRight:1,ArrowUp:-cols,ArrowDown:cols}[e.key];
        e.preventDefault();
        tiles[n+step]?.focus();
      },options);
    }
    preview(tiles[0]);
  }

  function create(deps,back){
    const $=s=>document.querySelector(s);
    const docked=()=>matchMedia('(min-width: 900px) and (min-height: 510px)').matches;
    let saving=false, installed=false;
    function resize(){
      if(!$('#nav-tools'))return;
      const wide=docked();
      const quick=$('#nav [data-nav=quick]')||$('#nav-tools > [data-nav=quick]');
      if(quick && Boolean(quick.closest('#nav'))!==wide){
        if(wide)$('#nav').insertBefore(quick,$('#nav [data-nav=save]'));
        else $('#nav-tools').appendChild(quick);
        quick.hidden=!wide;
      }
      if($('#nav-tools').classList.contains('pc-dock')===wide)return;
      $('#nav-tools').classList.toggle('pc-dock',wide);
      $('#nav').hidden=!wide;
      $('#nav-shade').hidden=true;
      $('#nav-toggle').setAttribute('aria-expanded','false');
    }
    function attach(){
      const quick=document.createElement('button');
      quick.type='button';
      quick.dataset.nav='quick';
      quick.innerHTML='<svg class="nav-icon" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-width="1.6" aria-hidden="true"><path d="M3 2h11l3 3v13H3zM6 2v6h7V2M6 18v-6h8v6"/></svg>快捷保存';
      $('#nav').insertBefore(quick,$('#nav [data-nav=save]'));
      for(const btn of document.querySelectorAll('#nav [data-nav]')){
        const label=labels[btn.dataset.nav];
        btn.dataset.key=label;
        btn.setAttribute('aria-keyshortcuts',label==='Esc'?'Escape':label==='Ctrl S'?'Control+s':label);
      }
      quick.addEventListener('click',quickSave);
      resize();
    }
    const busy=()=>deps.uiBusy||deps.traveling||deps.roomBlocked()||$('#busy.open')||$('.story-screen');
    async function quickSave(){
      const run=Game.S(),btn=$('[data-nav=quick]');
      if(!btn||saving||!run||run.combat||run.ending||run.death||busy()||deps.modal||deps.battleView)return;
      saving=btn.disabled=true;
      try{
        let r;
        try{r=await Game.saveAndFlush({manual:true});}catch{r={ok:false};}
        if(run!==Game.S()||!btn.isConnected)return;
        if(r.ok){
          $('#floating-notice.save-error')?.remove();
          deps.centerToast(t('进度已保存','Game saved'));
          deps.addLog(t('已保存到本机。','Saved on this PC.'),'sys');
        }else{
          const msg=r.reason==='other-tab'?t('另一窗口有更新进度，未覆盖。','A newer save exists in another window.'):t('保存失败，请保留窗口并导出备份。','Save failed. Keep this window open and export a backup.');
          deps.floatingNotice(msg,'danger save-error');
        }
      }finally{saving=btn.disabled=false;}
    }
    function keydown(e){
      if(e.defaultPrevented||e.isComposing||$('.pc-keyboard'))return;
      const root=$('#modal.open');
      if(root?.querySelector('.story-screen'))return;
      if(e.key==='Tab'&&root&&!deps.battleView){
        const focusable=[...root.querySelectorAll('button:enabled,input:enabled,select:enabled,textarea:enabled,a[href],[tabindex="0"]')]
          .filter(el=>el.tabIndex>=0&&el.offsetHeight&&getComputedStyle(el).visibility==='visible');
        if(focusable.length){
          const n=focusable.indexOf(document.activeElement);
          if(n<0||(e.shiftKey?n===0:n===focusable.length-1)){
            e.preventDefault();
            focusable[e.shiftKey?focusable.length-1:0].focus();
          }
        }
        return;
      }
      if(e.shiftKey)return;
      if(e.altKey){
        if(e.key==='Enter'&&!e.repeat&&!e.ctrlKey&&!e.metaKey){e.preventDefault();fullscreen();}
        return;
      }
      if(e.target?.closest?.('input:not([type="range"]),textarea,select,[contenteditable]'))return;
      if(e.target?.matches?.('input[type="range"]') && e.key!=='Escape')return;
      if(e.key==='F1'&&!e.ctrlKey&&!e.metaKey){
        e.preventDefault();
        if(!e.repeat&&!busy()&&!deps.battleView)showGuide();
        return;
      }
      const k=e.key.toLowerCase();
      if(e.ctrlKey||e.metaKey){
        if(k==='s'&&$('#nav')){
          e.preventDefault();
          if(!e.repeat)quickSave();
        }
        return;
      }
      if(e.repeat||busy())return;
      if(!root && PCJourney.navigate(e))return;
      if(deps.battleView||Game.S()?.combat){
        const v=deps.battleView;
        if(!v||v.phase!=='idle'||$('#battle-buff-info')||v.C.roomDown||v.helping||v.C.roomOutbound)return;
        const press=selector=>{
          const btn=$('.battle-board '+selector+':enabled');
          if(btn?.offsetHeight){e.preventDefault();btn.click();}
        };
        if(k==='q'||k==='f')press('[data-fact="'+(k==='q'?'skills':'item')+'"]');
        else if(!v.panel){
          const dir={w:'forward',a:'left',s:'back',d:'right'}[k];
          if(dir) {
            const self=$('.board-player.self');
            if(self?.getAttribute('aria-expanded')!=='true')self?.click();
            press('[data-move="'+dir+'"]');
          } else if(/^[1-5]$/.test(k))press('[data-board-enemy="'+k+'"]');
          else if(k==='j'||k==='k')press('#fight-targets [data-eid="'+v.selected+'"] .target-action[data-fact="'+(k==='j'?'attack':'ranged')+'"]');
          else if(k==='r')press('.battle-assist:not([hidden])');
        }
        return;
      }
      if(deps.modal||$('#modal.open')){
        const kind=deps.modal?.kind;
        if(!kind||deps.modal.cfg?.requiredChoice)return;
        if(k==='escape'&&['batchn','batch','warehouse','equipPick','cellar','buffInfo','transferHelp'].includes(kind)){
          const cancel=$('#modal .modal-x');
          if(cancel){e.preventDefault();cancel.click();}
          return;
        }
        if(k==='escape'&&kind==='overlay'&&deps.modal.cfg?.choices?.length===2){
          const cancel=$('#modal [data-choice="1"]');
          // 提示文案与按钮文字分开，Esc 只执行明确的取消选项。
          const label=String(deps.modal.cfg.choices[1]?.label||'').replace(/\s/g,'');
          if(cancel&&/^(取消|cancel)$/i.test(label)){e.preventDefault();cancel.click();}
          return;
        }
        if(!deps.panels.get(kind).dismiss)return;
        if(k==='escape'||(keys[k]&&kind===keys[k])){
          e.preventDefault();deps.backModal();
        }else if(['inv','craft','equip'].includes(kind)&&['inv','craft','equip'].includes(keys[k])){
          const tab=$('#modal [data-player-panel="'+keys[k]+'"]');
          if(tab){e.preventDefault();tab.click();}
        }
        return;
      }
      if(!$('#nav')||!Game.S()||Game.S().ending)return;
      if(PCNavigation.navigate(e))return;
      if(k==='escape'&&(!docked()&&!$('#nav').hidden||deps.view==='map'||deps.roomView)){
        e.preventDefault();back();return;
      }
      if(!Object.hasOwn(keys,k))return;
      e.preventDefault();
      $('#nav [data-nav="'+keys[k]+'"]')?.click();
    }
    function install(){
      if(installed)return;
      installed=true;
      try{setSize(Number(localStorage.getItem(sizeKey))||100);}catch{}
      document.addEventListener('click',e=>{
        const btn=e.target.closest?.('button');
        if(!btn)return;
        if(btn.dataset.pcScale)setSize(Number(btn.dataset.pcScale));
        else if(btn.hasAttribute('data-pc-full'))fullscreen();
        else if(btn.hasAttribute('data-pc-help'))showGuide();
      });
      window.addEventListener('resize',resize);
      document.addEventListener('keydown',keydown);
    }
    return {install,attach,docked};
  }
  return {create,help,inspectBag,displayOptions};
})();
