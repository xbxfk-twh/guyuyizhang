/* 地图箭头与场景热点使用屏幕坐标选择。只读取行程成本，出发仍走原来的确认框。 */
const PCNavigation=(()=>{
  const selector='#map-arrows .map-arrow,#hotspots .hotspot,#hotspots .room-sprite';
  const directions={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};
  function point(node){
    const box=(node.querySelector('.arrow-label,.hot-label')||node).getBoundingClientRect();
    return {x:box.left+box.width/2,y:box.top+box.height/2};
  }
  function navigate(e){
    const vector=directions[e.key];
    if(!vector)return false;
    const nodes=[...document.querySelectorAll(selector)].filter(n=>!n.disabled&&n.offsetHeight&&n.offsetWidth);
    if(!nodes.length)return false;
    e.preventDefault();
    const active=document.activeElement;
    let next;
    if(!nodes.includes(active)){
      const bounds=document.getElementById('main').getBoundingClientRect();
      next=nodes.find(n=>n.classList.contains('here'))||nodes.find(n=>{
        const {y}=point(n);return y>bounds.top&&y<bounds.bottom;
      })||nodes[0];
    }else{
      const ref=point(active);
      let best=Infinity;
      for(const node of nodes){
        if(node===active)continue;
        const p=point(node),dx=p.x-ref.x,dy=p.y-ref.y;
        const ahead=dx*vector[0]+dy*vector[1];
        if(ahead<2)continue;
        const across=Math.abs(dx*vector[1]-dy*vector[0]);
        const score=Math.hypot(dx,dy)+across*1.5;
        if(score<best){best=score;next=node;}
      }
    }
    next?.focus({preventScroll:true});
    return true;
  }
  function details(pin){
    const run=Game.S(),id=pin.dataset.scene;
    const t=(zh,en)=>Locale.current()==='en'?en:zh;
    if(!run||!id)return '';
    if(run.scene===id)return t('当前位置 · 回车返回场景','Here · Enter to return');
    const check=Game.canTravel(id);
    if(!check.ok)return Locale.text(check.reason||t('尚未解锁','Locked'));
    const cost=Game.travelCost(id);
    const low=run.stats.stamina<cost.energy;
    return t(cost.time+' 分钟　·　体力 '+cost.energy+(low?'　·　体力不足':''),
             cost.time+' min  ·  '+cost.energy+' stamina'+(low?'  ·  Not enough stamina':''));
  }
  function bindMap(wrap){
    const tooltip=document.createElement('output');
    tooltip.className='pc-route-cost';
    tooltip.dataset.noTranslate='';
    tooltip.hidden=true;
    wrap.append(tooltip);
    let current=null;
    function hide(){tooltip.hidden=true;current=null;}
    function show(e){
      if(e.type==='pointerover'&&(e.pointerType==='touch'||e.buttons))return;
      const pin=e.target.closest('.map-arrow[data-scene]');
      if(!pin){hide();return;}
      if(e.type==='pointerover'&&current===pin)return;
      const text=details(pin);
      if(!text){hide();return;}
      current=pin;
      tooltip.textContent=text+(pin.dataset.trailHint?'\n'+pin.dataset.trailHint:'');
      tooltip.hidden=false;
      const r=pin.getBoundingClientRect(),stage=wrap.getBoundingClientRect();
      const x=r.left-stage.left+(r.width-tooltip.offsetWidth)/2;
      let y=r.top-stage.top-tooltip.offsetHeight-6;
      if(y<8)y=r.bottom-stage.top+5;
      tooltip.style.left=Math.max(8,Math.min(stage.width-tooltip.offsetWidth-8,x))+'px';
      tooltip.style.top=Math.max(8,Math.min(stage.height-tooltip.offsetHeight-8,y))+'px';
    }
    wrap.addEventListener('focusin',show);
    wrap.addEventListener('pointerover',show);
    wrap.addEventListener('pointerout',e=>{if(!current?.contains(e.relatedTarget))hide();});
    for(const type of ['focusout','pointerdown','wheel'])wrap.addEventListener(type,hide,{passive:true});
    // 航行或天气变化会重绘地图。过期的体力和路程信息不得留在图上。
    wrap.addEventListener('pc-map-refresh',hide);
  }
  function bindStage(wrap,getPan,setPan,settle){
    const isMap=wrap.id==='map-wrap';
    wrap.addEventListener('focusin',e=>{
      if(!e.target.matches(selector)||!e.target.matches(':focus-visible'))return;
      const frame=wrap.getBoundingClientRect(),r=e.target.getBoundingClientRect();
      const shift=r.top<frame.top+6?frame.top+6-r.top:r.bottom>frame.bottom-6?frame.bottom-6-r.bottom:0;
      if(shift){setPan(getPan()+shift);settle();}
    });
    if(isMap)bindMap(wrap);
  }
  return Object.freeze({navigate,bindStage});
})();
