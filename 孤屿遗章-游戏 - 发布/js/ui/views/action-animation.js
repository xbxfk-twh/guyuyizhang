/* action-animation：只读游戏查询并发送操作，拥有本功能的视图实现。 */
const ActionAnimationView = (() => {
  function create(deps) {
    const $=(...args)=>deps.$(...args);
    const esc=(...args)=>deps.esc(...args);
    const skinOn=(...args)=>deps.skinOn(...args);
const ANIM_MS = { gather: 3000, build: 3000, craft: 3000, fight: 1000, sleep: 2600, rest: 2000 };


function actionSound(type, im, material) {
    if (type === 'build') return 'construction';
    if (type === 'craft') {
      if (im === 'pot') return 'cooking';
      const station = material?.station, input = material?.in || {};
      if (['tailor','tannery','spin','loom','rack'].includes(station)) return 'weave';
      if (['grind','mortar'].includes(station)) return 'stonework';
      if (['furn1','furn2','furn3','sourceForge','repair','pearlWork'].includes(station)
          || input.ironingot || input.steelingot || input.blackiron) return 'metalwork';
      if (input.flint || input.stone) return 'stonework';
      if (input.leather || input.cloth || input.bamboo || input.thatch || input.vine) return 'weave';
      if (material?.out?.plank || material?.out?.pole) return 'woodwork';
      return 'work';
    }
    if (type !== 'gather') return null;
    if (material === 'river_stones') return 'stonework';
    if (material === 'forest_deadwood' || material === 'bamboo_fiber') return 'sticks';
    if (material === 'quarry_clay') return 'forage';
    if (material === 'sea_shell' || material === 'sea_oyster') return 'waterwork';
    return ({axe_icon:'woodwork',pick:'stonework',berry_pick:'forage',gather:'forage',
      water_ladle:'waterwork',fish:'fishing',dive:'fishing'})[im] || null;
  }

// 两张九格分开载入。按实际点位分配插画与细节，保留原来的作业时长。
const fieldArt=Object.freeze({
  forest_deadwood:0,river_stones:1,river_clay:2,quarry_clay:2,grass_wool:3,forest_resin:4,
  grass_hay:5,river_reeds:5,grass_mushroom:6,forest_mushroom:6,bamboo_mushroom:6,river_mushroom:6,
  river_net:7,sea_fish:7,sea_deep:7
});
const coastArt=Object.freeze({
  sea_shell:0,sea_oyster:1,sea_salt:2,river_snow:3,desert_cactus:4,peak_lotus:5,bamboo_shoot:6,bamboo_fiber:7,cave_bats:8
});
function workPicture(im,material,sound){
  const color=skinOn('seasons'), kind=typeof material==='string'?material:'';
  const coast=Number.isInteger(coastArt[kind]);
  const box=coast?coastArt[kind]:sound==='weave'?8:fieldArt[kind];
  if(Number.isInteger(box)){
    const motion=coast?[0,1,2,3,5].includes(box)?'glint':'hands':box===7?'net':box===4?'resin':'hands';
    return [motion,`<span class="busy-img hands${coast?' coast':''}" style="background-position:${box%3*50}% ${Math.floor(box/3)*50}%"></span>`];
  }
  if(kind==='grass_trap')return ['hands','<img class="busy-img hands" src="assets/img/seasons/snare.webp" alt="">'];
  if(kind==='river_drift')return ['float',`<span class="busy-img hands">${deps.itemIcon('branch')}</span>`];
  const mode=['axe_icon','pick','hammer_icon'].includes(im)?'strike':im;
  const image=`<img class="busy-img ${im} ${color?'art-colored':''}" src="assets/img/${color?'anim-colored':'anim-clean'}/${im}.png" alt="" onerror="this.onerror=null;this.src='assets/img/anim/${im}.png'">`;
  if(mode!=='strike')return [mode,image];
  const target=im==='pick'?'stone':im==='axe_icon'?(kind==='bamboo_cut'?'bamboo':'wood'):
    sound==='metalwork'?'ironingot':sound==='stonework'?'stone':'plank';
  return [mode,`<b class="workpiece">${deps.itemIcon(target)}</b>${image}`];
}

function showBusy(type, label, imgHint, material) {
    const b = $('#busy');
    if (!b) return;
    const im = imgHint || (type === 'fight' ? 'sword' : type === 'build' ? 'hammer_icon' : type === 'craft' ? 'pot' : type === 'sleep' ? 'sleep_night' : 'axe_icon');
    const workSound=actionSound(type,im,material);
    const [mode,picture]=workPicture(im,material,workSound);
    const rate=Math.max(1,deps.animSpeed||1);
    b.innerHTML = `<div class="busy-box" style="--beat:${820/rate}ms;--job:${(ANIM_MS[type]||2500)/rate}ms">
      <div class="busy-scene ${type}" data-work="${mode}" aria-hidden="true">
        ${picture}<span class="work-trace"><i></i><i></i><i></i><i></i><i></i></span>
      </div>
      <div class="busy-label">${esc(label)}</div>
      <div class="work-time"></div>
    </div>`;
    b.classList.add('open');
    clearInterval(b.__chop);
    if(workSound)AudioFX.play(workSound);
    // 倍速下保留第一声，避免极短的三次敲击叠在一起。
    if(mode==='strike'&&workSound&&rate===1){
      b.__chop=setInterval(()=>AudioFX.play(workSound),820);
    }
  }

function hideBusy() {
    const b=$('#busy');
    if(b){clearInterval(b.__chop);b.classList.remove('open');b.replaceChildren();}
  }

function withAnimation(type, label, fn, imgHint, gameMinutes, material) {
    if (deps.uiBusy) return;
    deps.uiBusy = true;
    const dur = Math.round((ANIM_MS[type] || 2500) / deps.animSpeed);
    showBusy(type, label || '动作中…', imgHint, material);
    const finish = runAction => { hideBusy(); deps.uiBusy=false; if(runAction)fn(); };
    const animation=CoopSession.scheduleAnimation(type,dur,gameMinutes);
    if (!animation) {setTimeout(()=>finish(true),dur);return;}
    const step=now=>{
      const progress=animation.progress(now);
      if (progress>=0 && progress<1) {requestAnimationFrame(step);return;}
      animation.finish();
      finish(progress>=1);
    };
    requestAnimationFrame(step);
  }
const gains=new Map();
let gainFrame=0;
// A modal replaces the old scene. Keep the new rewards queued by this action in the same frame.
function dismissFlights() {
    const rail=$('#item-gains');
    if(!rail)return;
    for(const flight of rail.getAnimations({subtree:true}))flight.cancel();
    rail.remove();
}
function showGain(id,quantity,icon) {
    if (document.hidden || !(quantity>0)) return;
    gains.set(id,(gains.get(id)||0)+quantity);
    if (gainFrame) return;
    gainFrame=requestAnimationFrame(()=>{
      gainFrame=0;
      const items=[...gains];
      gains.clear();
      if (document.hidden) return;
      const target=['#modal.open [data-player-panel="inv"]','#nav [data-nav="inv"]','#nav-toggle']
        .map(sel=>$(sel)).find(el=>el?.getClientRects().length && getComputedStyle(el).visibility==='visible');
      const targetBox=target?.getBoundingClientRect();
      const quiet=matchMedia('(prefers-reduced-motion: reduce)').matches;
      let rail=$('#item-gains');
      if(!rail){
        rail=document.createElement('div');
        rail.id='item-gains';
        rail.setAttribute('aria-hidden','true');
        document.body.appendChild(rail);
      }
      const batch=document.createElement('div');
      for(const [item,n] of items){
        const chip=document.createElement('div');
        chip.className='item-gain-flight';
        const name=document.createElement('span'), amount=document.createElement('b');
        name.textContent=ITEMS[item]?.name||'';
        amount.textContent='×'+n;
        chip.innerHTML=icon(item);
        chip.append(name,amount);
        batch.appendChild(chip);
      }
      rail.appendChild(batch);
      // 先让图和数量停稳。实际宽度交给换行布局，批量采集不共用同一个起点。
      const duration=parseInt(getComputedStyle(rail).getPropertyValue('--gain-ms'),10)||930;
      const chips=[...batch.children];
      const boxes=chips.map(chip=>chip.getBoundingClientRect());
      const flights=chips.map((chip,i)=>{
        const rect=boxes[i];
        const dx=targetBox?targetBox.x+targetBox.width/2-rect.x-rect.width/2:0;
        const dy=targetBox?targetBox.y+targetBox.height/2-rect.y-rect.height/2:0;
        const rest={opacity:1,transform:'none'};
        const frames=quiet||!targetBox ? [{opacity:1},{opacity:1,offset:.84},{opacity:0}] : [
          {opacity:0,transform:'translateY(8px) scale(.91)'},
          {...rest,offset:.12},{...rest,offset:.67,easing:'cubic-bezier(.52,.04,.8,.58)'},
          {opacity:0,transform:'translate('+dx+'px,'+dy+'px) scale(.16)'}
        ];
        return chip.animate(frames,{duration,delay:quiet?0:Math.min(i,4)*42,fill:'both'}).finished;
      });
      Promise.allSettled(flights).then(()=>{
        batch.remove();
        if (!rail.childElementCount) rail.remove();
      });
    });
}
    return Object.freeze({showBusy,hideBusy,withAnimation,showGain,dismissFlights});
  }
  return Object.freeze({create});
})();
