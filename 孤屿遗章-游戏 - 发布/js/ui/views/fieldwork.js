const FieldworkView = (() => {
  function panel({closeModal,centerToast,itemIcon,esc,portraitPath,checkSupport}){
    const t=(zh,en)=>Locale.current()==='en'?en:zh;
    function supplies(items,need=false){
      return Object.entries(items).map(([id,n])=>{
        const count=Game.invCount(id);
        return '<span class="field-item'+(need&&count<n?' missing':'')+'">'+itemIcon(id)+esc(Locale.text(ITEMS[id].name))+' '+(need?count+'/':'×')+n+'</span>';
      }).join('');
    }
    function render({key}){
      const info=Game.fieldFind(),s=Game.S();
      if(!info||info.key!==key)return '<div class="modal-title">'+t('这里已查过','Already searched')+'</div>';
      const role=key==='role', day=t('第 '+s.day+' 天','Day '+s.day);
      const image=role?'assets/img/story/find-'+s.identity+'.webp':key==='shore'
        ?(s.fieldwork.shore.phase==='rigged'?'assets/img/story/tide-boom.webp':'assets/img/story/tide-plank.webp')
        :key==='wreck'?'assets/img/atlantis/shipwreck.webp':
        RefugeData.art(key==='feed'?'residential-lane':'lantern');
      const forecast=info.due&&!info.ready?'<div class="field-forecast"><b>'+t('第 '+info.due+' 天可取','Ready on day '+info.due)+'</b><span class="field-award">'+supplies(info.expected)+'</span></div>':'';
      const actions=info.choices.map(c=>{
        const need=supplies(c.need,true), gain=supplies(c.gain);
        const missing=Object.entries(c.need).find(([id,n])=>Game.invCount(id)<n);
        const disabled=info.reason||!!missing;
        const source=role && missing && c.id==='tend' ? ({
          vine:t('去树林割些藤蔓','Cut vines in the forest'),
          wood:t('去树林捡些枯木','Collect deadwood in the forest'),
          thatch:t('去河畔割些芦苇','Cut reeds at the river'),
          water:t('去河畔打些水','Fetch water from the river')
        })[missing[0]] : '';
        return '<button type="button" data-find-act="'+c.id+'" data-need="'+encodeURIComponent(JSON.stringify(c.need))+'" '+(disabled?'disabled':'')+'><b>'+esc(c.label)+'</b>'+
          (need?'<span class="field-cost">'+t('消耗','Use')+' '+need+'</span>':'')+
          (c.hint?'<span class="field-hint">'+esc(c.hint)+'</span>':'')+
          (gain?'<span class="field-award">'+gain+'</span>':'')+'</button>'+
          (source?'<span class="field-source">'+esc(source)+'</span>':'');
      }).join('');
      return '<div class="field-plate"><img src="'+esc(image)+'" alt=""><span>'+esc(day)+(role?' · '+esc(Locale.text(IDENTITIES[s.identity].name)):'')+'</span></div>'+
        '<section class="field-story" data-find-key="'+key+'"><h2>'+esc(info.title)+'</h2><p>'+esc(info.text)+'</p>'+
        (info.reason?'<p class="field-reason">'+esc(info.reason)+'</p>':'')+
        forecast+'<div class="field-options">'+actions+'</div></section>';
    }
    function bind(m,{key}){
      let busy=false;
      const plate=m.querySelector('.field-plate img');
      if(key==='role' && plate){
        const fallback=()=>{plate.onerror=null;plate.src=portraitPath(Game.S().identity);};
        if(plate.complete&&!plate.naturalWidth)fallback();else plate.onerror=fallback;
      }
      for(const b of m.querySelectorAll('[data-find-act]'))b.onclick=async()=>{
        if(busy)return;
        const id=b.dataset.findAct, quote=decodeURIComponent(b.dataset.need);
        if(key==='wreck' && checkSupport && id!=='brace' && quote==='{}'){
          busy=true;
          try { await checkSupport(); }
          catch(e) { centerToast(e.message);return; }
          finally {busy=false;}
          if(!b.isConnected||!b.closest('#modal.open'))return;
        }
        const result=Game.fieldAction(key,id,quote);
        if(!result.ok){centerToast(result.reason);return;}
        // 只有结算成功才发声。查看、缺料、过期操作和写档失败都不算收获。
        const identity = Game.S().identity;
        const sound = key==='shore' ? ({split:'woodwork',rig:'weave',haul:'haul'})[id]
          : key==='role' ? ({fisher:'creel',hunter:'weave',trainer:'weave',woodcutter:'woodwork',
            herbalist:'forage',beekeeper:'forage',smith:'stonework',linghui:'weave'})[identity]
          : key==='feed' ? 'latch' : key==='cache' ? 'pickup' : null;
        if (sound && typeof AudioFX !== 'undefined') AudioFX.play(sound);
        closeModal();
        if(result.message)centerToast(result.message);
      };
    }
    return {className:'field-dialog',render,bind,freeze:true,dismiss:true};
  }
  return Object.freeze({panel});
})();