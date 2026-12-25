/* 开局视图的键盘与预览。只负责浏览，选择和存档仍由 TitleView 提交。 */
const PCJourney=(()=>{
  const text=(zh,en)=>Locale.current()==='en'?en:zh;
  const steps={
    slots:['选择旅程','Choose a journey'],
    identity:['选择身份','Choose a survivor'],
    difficulty:['选择难度','Choose difficulty']
  };
  function decorate(step,identity,portraitPath,startFresh=null){
    const screen=document.getElementById('select-screen');
    const list=screen.querySelector('.identity-list');
    const header=screen.querySelector('.select-title');
    const back=screen.querySelector('#sel-back');
    const cards=Array.from(list.querySelectorAll('.identity'));
    const art=document.createElement('aside');
    screen.dataset.chapter=step;
    screen.classList.add('pc-select');
    art.className='pc-scene-print';
    art.innerHTML='<img alt=""><div><small data-no-translate></small><h2></h2><p></p></div>';
    const image=art.querySelector('img');
    const chapter=art.querySelector('small');
    const name=art.querySelector('h2');
    const desc=art.querySelector('p');
    const numeral=({slots:'I',identity:'I',difficulty:'II'})[step];
    const heading=header.querySelector('small,span');
    const label=document.createElement('span');
    label.dataset.noTranslate='';
    label.textContent=text(...steps[step]);
    header.replaceChildren(label);
    if(heading) header.append(heading);
    const body=document.createElement('section');
    body.className='pc-decisions';
    body.append(header,list);
    const foot=document.createElement('footer');
    const hint=document.createElement('span');
    hint.dataset.noTranslate='';
    hint.textContent=text('方向键选择　↵ 确认　Esc 返回','Arrows to browse · Enter to choose · Esc to go back');
    foot.append(back,hint);
    body.append(foot);
    screen.querySelector(':scope > .hint')?.remove();
    screen.prepend(art,body);
    const intro=text('孤屿遗章','Isle of Lost Chapters');
    chapter.textContent=step==='slots'?intro:intro+'    /    '+numeral;
    if(step==='slots'){
      image.src='assets/img/shore.webp';
      name.dataset.noTranslate='';
      desc.dataset.noTranslate='';
      name.textContent=text('潮汐初至','First tide');
      if(startFresh){
        const fresh=document.createElement('button');
        fresh.dataset.noTranslate='';
        fresh.dataset.pcNew='';
        fresh.textContent=text('开始新旅程','New journey');
        fresh.onclick=startFresh;
        foot.append(fresh);
        desc.textContent=text('手动备份槽已满。仍可开始新旅程，保留所有手动备份。','All backup slots are full. Start a new journey without deleting any manual backups.');
      }else desc.textContent=text('选空白槽开始新旅程。自动保存只保留当前旅程，想留下不同进度，请在菜单里手动创建备份。','Pick an empty slot for a new run. Autosave keeps one current journey. Use Backups in the menu to keep a separate copy.');
      for(const card of cards){
        const tag=document.createElement('i');
        tag.dataset.noTranslate='';
        tag.textContent=String(Number(card.dataset.slot)+1).padStart(2,'0');
        card.prepend(tag);
      }
    }
    function showPerson(id){
      const role=IDENTITIES[id];
      if(!role)return;
      const path=portraitPath(id);
      if(image.getAttribute('src')!==path)image.src=path;
      image.onerror=()=>{image.onerror=null;image.src='assets/img/identities/'+id+'.png';};
      name.textContent=role.name;
      desc.textContent=role.desc;
    }
    if(step==='difficulty')showPerson(identity);
    if(step==='identity'){
      let active;
      const preview=card=>{
        if(active===card)return;
        active?.classList.remove('pc-active');
        active=card;
        card.classList.add('pc-active');
        showPerson(card.dataset.id);
      };
      for(const card of cards){
        card.addEventListener('pointerenter',()=>preview(card));
        card.addEventListener('focus',()=>preview(card));
      }
      preview(cards.find(card=>card.dataset.id===identity)||cards[0]);
    }
  }

  function navigate(e){
    const screen=document.querySelector('#select-screen.pc-select');
    const title=document.getElementById('title-screen');
    if(!screen&&!title)return false;
    if(e.key==='Escape'&&screen){
      e.preventDefault();screen.querySelector('#sel-back')?.click();return true;
    }
    const keys=['ArrowDown','ArrowUp','ArrowRight','ArrowLeft','Home','End'];
    if(!keys.includes(e.key))return false;
    const controls=screen?screen.querySelectorAll('.identity:enabled,[data-pc-new]'):title.querySelectorAll('#title-btns button:enabled,.title-utility button:enabled');
    const buttons=Array.from(controls).filter(b=>b.offsetWidth>0);
    if(!buttons.length)return false;
    const start=buttons.indexOf(document.activeElement);
    const grid=screen?.querySelector('.identity-list');
    const columns=grid&&getComputedStyle(grid).display==='grid'?getComputedStyle(grid).gridTemplateColumns.split(' ').length:1;
    const step={ArrowDown:columns,ArrowUp:-columns,ArrowRight:1,ArrowLeft:-1}[e.key];
    let target=0;
    if(e.key==='End')target=buttons.length-1;
    else if(e.key!=='Home'&&start>=0)target=Math.max(0,Math.min(buttons.length-1,start+step));
    e.preventDefault();
    buttons[target].focus({preventScroll:true});
    buttons[target].scrollIntoView({block:'nearest',inline:'nearest'});
    return true;
  }
  return {decorate,navigate};
})();
