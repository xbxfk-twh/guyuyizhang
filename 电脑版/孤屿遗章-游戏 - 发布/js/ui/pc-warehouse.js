/* Steam 仓库。存取与容量判断沿用原有动作，鼠标右键不会调用背包的丢弃操作。 */
const PCWarehouse = (() => {
  const card='.inv-item[data-item],.inv-item[data-warehouse-item]';
  const sessions=new WeakMap();
  const label=(zh,en)=>Locale.current()==='en'?en:zh;
  const items=pane=>[...pane.querySelectorAll(card)];
  const idOf=el=>el.dataset.item||el.dataset.warehouseItem;
  const toStore=el=>el.hasAttribute('data-item');

  function bind(modal,showModal){
    const panel=modal.querySelector('[data-panel="warehouse"]');
    if(!panel)return;
    const panes=[...panel.querySelectorAll('.inventory-pane')];
    if(panes.length!==2)return;
    const old=sessions.get(modal);
    old?.abort();
    const controller=new AbortController();
    sessions.set(modal,controller);
    const on=(type,fn)=>panel.addEventListener(type,fn,{capture:true,signal:controller.signal});
    const footer=document.createElement('footer');
    footer.className='pc-transfer';
    footer.dataset.noTranslate='';
    const preview=document.createElement('strong');
    preview.setAttribute('role','status');
    const help=document.createElement('span');
    help.textContent=label('单击或回车存取 1 份　·　右键或 Shift + 回车选数量','Click or Enter: one  ·  Right-click or Shift + Enter: quantity');
    footer.append(preview,help);
    panel.querySelector('.pc-transfer')?.remove();
    panel.append(footer);
    let current;
    function inspect(tile){
      if(!tile||tile===current)return;
      current=tile;
      const id=idOf(tile),deposit=toStore(tile),max=Game.warehouseTransferMax(id,deposit);
      // 仓库首次打开时格子可能还没翻译，预览栏自身不经过 DOM 译文扫描。
      const name=Locale.text(tile.querySelector('.inv-name')?.textContent||ITEMS[id].name);
      const verb=deposit?label('可存入','Store up to'):label('可取出','Take up to');
      const blocked=deposit?label('暂不可存入','Cannot store'):label('暂不可取出','Cannot take');
      preview.textContent=name+'  ·  '+(max>0?verb+' '+max:blocked);
      preview.classList.toggle('pc-full',max===0);
    }
    function batch(tile){
      const item=idOf(tile),dir=toStore(tile)?'in':'out',max=Game.warehouseTransferMax(item,dir==='in');
      // 原有单件动作会提示未建仓、已装备或容量不足等原因。
      if(max===0){
        tile.focus({preventScroll:true});
        tile.click();
        return;
      }
      const scroll=panes.map(p=>p.querySelector('.work-scroll').scrollTop);
      showModal('batchn',{kind:'warehouse',item,dir,returnKind:'warehouse'});
      const input=modal.querySelector('#batchn-n');
      if(!input)return;
      input.max=String(max);
      input.focus({preventScroll:true});
      input.addEventListener('keydown',e=>{
        if(e.key!=='Enter'||e.isComposing)return;
        e.preventDefault();
        if(!e.repeat)modal.querySelector('#batchn-do')?.click();
      });
      // 原菜单的返回和确认都会重建仓库，保留两栏各自的浏览位置。
      modal.querySelector('[data-panel=batchn]')?.addEventListener('click',()=>{
        const next=modal.querySelectorAll('[data-panel=warehouse] .inventory-pane');
        next.forEach((pane,index)=>pane.querySelector('.work-scroll').scrollTop=scroll[index]);
        const source=next[dir==='in'?0:1];
        if(source)items(source).find(button=>idOf(button)===item)?.focus({preventScroll:true});
      });
    }
    on('pointerover',e=>inspect(e.target.closest(card)));
    on('focusin',e=>inspect(e.target.closest(card)));
    on('contextmenu',e=>{
      const tile=e.target.closest(card);
      if(!tile||e.pointerType==='touch')return;
      e.preventDefault();e.stopPropagation();batch(tile);
    });
    // 不让鼠标按住取物时再打开触摸拖动条。触摸仍保留原手势。
    on('pointerdown',e=>{
      if(e.pointerType==='mouse'&&e.target.closest(card))e.stopPropagation();
    });
    on('keydown',e=>{
      const tile=e.target.closest(card);
      if(!tile||e.defaultPrevented||e.isComposing||e.ctrlKey||e.metaKey||e.altKey)return;
      if(e.key==='Enter'||e.key===' '){
        e.preventDefault();
        if(e.repeat)return;
        if(e.shiftKey&&e.key==='Enter')batch(tile);
        else if(!e.shiftKey)tile.click();
        return;
      }
      if(!['ArrowRight','ArrowLeft','ArrowUp','ArrowDown'].includes(e.key))return;
      e.preventDefault();
      const pane=tile.closest('.inventory-pane'),list=items(pane),n=list.indexOf(tile);
      const cols=getComputedStyle(tile.closest('.inv-grid')).gridTemplateColumns.split(' ').length;
      const row=Math.floor(n/cols),delta={ArrowRight:1,ArrowLeft:-1,ArrowDown:cols,ArrowUp:-cols}[e.key];
      let next=list[n+delta];
      const horizontal=e.key==='ArrowLeft'||e.key==='ArrowRight';
      if(horizontal&&(!next||Math.floor((n+delta)/cols)!==row)){
        const other=delta===1?panes[1]:panes[0];
        if(pane===other)return;
        const opposite=items(other),grid=other.querySelector('.inv-grid');
        const width=getComputedStyle(grid).gridTemplateColumns.split(' ').length;
        next=opposite[Math.min(opposite.length-1,row*width+(delta===1?0:width-1))];
      }
      next?.focus();
    });
    inspect(panel.querySelector('.inv-item:focus')||panel.querySelector(card));
  }
  return Object.freeze({bind});
})();
