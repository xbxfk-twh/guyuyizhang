/* 顶栏只显示眼下的危险。手记自己翻，赶路和采集继续用原有确认页。 */
const NightBook=(()=>{
  const en=()=>Locale.current()==='en', L=(zh,eng)=>en()?eng:zh;
  const t=s=>Locale.text(s);
  const names=['窃影','枯行','缠骸','空面','百目','裂渊'];
  const words=['Shadow','Strider','Bones','Hollow','Gazer','Rift'];
  const omens=[
    ['尾随','Footsteps','徒步赶路时，身后总多一双脚步。骑马或带上提灯走一趟。','Something follows you on foot. Ride or travel with a lantern.'],
    ['回音','Echo','同一个地方采得越久，它听得越清楚。换个地方采。','It hears you working in one spot. Gather at a different site.'],
    ['敲门声','Knocking','一动锤子，门外也跟着响。先去篝火或灶台做点吃的。','Someone outside knocks along with your hammer. Cook something first.'],
    ['空肚子','Hunger','饿了、渴了，它就能闻到你。吃饱喝足再采集，两项都要到 40。','It can smell hunger and thirst. Gather with at least 40 food and water.'],
    ['黑雾','Black fog','天黑、山洞或坏天气里别摸黑走。带上提灯，潜水要带水下灯。','Use a lantern at night, in caves or bad weather. Take a dive light underwater.'],
    ['耳语','Whispers','精神低于 55，就会听见它喊你。养到 75 再去采集。','Below 55 spirit it calls your name. Recover to 75 before gathering.']
  ];
  const choices=[
    ['bell','系响片','Rattle','接下来两次赶路或采集，梦魇都追不上。','Avoid encounters on your next two trips or gathers.'],
    ['fire','添柴','Bank fire','在营地睡整觉，惊惧减 54。醒来能安心出趟门。','Sleep at camp to shed 54 dread and protect one outing.'],
    ['ward','画护符','Ward','踩中红纹时替你挡一次。躲开或举盾都能省下来。','Negate one marked strike. Moving or guarding saves the ward.']
  ];
  const dodge=[
    ['盯着你的影子。挪一步就好。','Step off your shadow. Any direction works.'],
    ['顺着这一列吸走水分。往左右走。','It drains water in a column. Move sideways.'],
    ['绊住一整排的脚。往前或往后。','It trips a whole row. Step forward or back.'],
    ['声音沿斜线传，听久了会走神。','Its voice drains spirit along both diagonals.'],
    ['它只看得见相隔一格的地方。','Its gaze lands on every other tile.'],
    ['岩缝裂得很快。找没有红纹的格子。','The floor splits open. Look for a clear tile.']
  ];
  const pair=(a,i=0)=>en()?a[i+1]:a[i];
  function anchor(n){
    const b=document.getElementById('top-watch');
    if(!b)return;
    b.hidden=!n.active;
    if(!n.active)return;
    const left=n.quiet+n.grace,value=left?'×'+left:n.heat;
    b.classList.toggle('covered',!!left);
    b.classList.toggle('close',n.heat>=70&&!left);
    b.style.setProperty('--dread',n.heat+'%');
    b.querySelector('b').textContent=value;
    b.title=L('守夜手记 · 惊惧 ','Night journal · Dread ')+n.heat+'/100 · '+pair(omens[n.omen])+
      (left?L(' · 还能避开 ',' · Safe actions ')+left+L(' 次',''):'');
    b.setAttribute('aria-label',b.title);
  }
  function note(kind,route){
    const f=Game.nightmareForecast(kind,route);
    if(!f.active)return '';
    if(f.protectedSite)return L('这里不招梦魇。','No nightmares here.');
    if(f.shield)return L('这一次能避开梦魇。','This action is protected.');
    if(f.chance===1)return L('梦魇就在等你。','A nightmare is waiting.');
    const risk=f.chance>=.24?L('很容易遇上梦魇','High risk'):f.chance>=.12?L('梦魇在附近','Nightmare nearby'):L('动静很小','Low risk');
    return risk+' · '+L('预计惊惧 ','Dread ')+(f.delta>=0?'+':'−')+Math.abs(f.delta);
  }
  function lead(n){
    if(n.well)return L('井边的灯还亮着。回深水圣殿吧，它能替你挡一次红纹。','The well light can block a mark at the throne. Return to the Deep Temple.');
    if(n.bossReady)return L('深水圣殿里还有东西。可以现在去找它，也可以先去帮巡灯人。','Face the source in the Deep Temple now, or help the lamp patrol first.');
    if(n.atDepth)return L('往深处走，找到沉没之王。手记里记下三种梦魇，最后一战能多躲一次。','Find the Sunken King. Learn three nightmares to evade a mark in the final fight.');
    return L('赶路、采集和干重活都会惊动它。睡个整觉，或去守夜。','Travel, gathering and noisy work build dread. Sleep or stand watch.');
  }
  function danger(n){
    const safe=n.quiet+n.grace;
    if(safe)return L('还能安心赶路或采集 '+safe+' 次。',safe+' safe actions left.');
    if(n.heat>=100)return L('下一次野外赶路或采集必遇梦魇。可以先回营地。','Your next field action starts a fight. You can still go home.');
    if(n.hearth)return L('营地的火生好了。睡个整觉再出门吧。','The fire is banked. Get a full night of sleep at camp.');
    if(n.heat>=60)return L('夜里容易惊醒。在营地添柴，或留下来守夜。','You may sleep poorly. Bank the fire or stand watch at camp.');
    return L('惊惧越高越容易遇敌。满 100 后，下次外出必定遇上。','Higher dread draws nightmares. At 100 the next outing brings a fight.');
  }
  function camp(n,itemIcon){
    const used=n.planDay===n.day;
    const heading=used?L('今天已经准备过了。','Prepared for today.'):L('每天挑一样准备','Prepare one a day');
    return `<div class="nw-today"><b>${heading}</b><small>${lead(n)}</small></div>
      <div class="nw-choices">${choices.map(a=>{
        const key=a[0],check=Game.nightOption(key),picked=used&&n.plan===key;
        const reason=key==='fire'&&!n.canStoke?(Game.S().scene==='camp'?L('先造篝火','Build a fire'):L('回营地添柴','At camp')):
          (key==='bell'&&n.quiet||key==='ward'&&n.ward||key==='fire'&&n.hearth)?L('已备好','Ready'):'';
        const materials=Object.entries(NightWatch.plans[key]).map(([id,q])=>{
          const available=Game.materialCount(id);
          return `<span class="${available<q?'short':''}" title="${t(ITEMS[id].name)}">${itemIcon(id)}${available}/${q}</span>`;
        }).join('');
        return `<button type="button" data-watch="${key}" ${check.ok?'':'disabled'} class="${picked?'made':''}">
          <span><strong>${pair(a,1)}${picked?' ✓':reason?' · '+reason:''}</strong><small>${pair(a,3)}</small></span>
          <span class="nw-mats">${materials}</span></button>`;
      }).join('')}</div>`;
  }
  function tracks(n,tier,color){
    const i=tier-1,check=Game.nightOption('bait',tier);
    const label=check.ok?(check.mats.fish?L('放一条鱼，引它出来','Lure with 1 fish'):L('放一块兽肉，引它出来','Lure with 1 meat')):t(check.reason);
    const title=L('梦魇足迹','Tracks')+' · '+n.found+'/6';
    const next=n.nextDay?L('第 '+n.nextDay+' 天或更早会有新足迹。','New tracks by day '+n.nextDay+'.'):L('六种梦魇都能引来了。','All six can be lured.');
    return `<div class="nw-today"><b>${title}</b><small>${next} ${L('认出三种招式，决战时能多躲一次。','Learn three to dodge a mark in the final battle.')}</small></div>
      <div class="nw-portraits">${names.map((s,j)=>{
        const locked=j>=n.maxTier;
        return `<button type="button" data-track-night="${j+1}" ${locked?'disabled':''} aria-pressed="${i===j}">
          ${!locked?`<img alt="" src="${CombatStage.cutout(ENEMIES['nightmare'+(j+1)].img,color)}">`:'<i>?</i>'}
          <span>${locked?'···':(en()?words[j]:s)+(n.stories[j]?' ✓':'')}</span>
        </button>`;
      }).join('')}</div>
      <div class="nw-memory"><b>${pair(dodge[i])}</b>${n.stories[i]?`<q>${pair(NightWatch.stories[i])}</q>`:''}</div>
      <div class="nw-bait"><small>${L('每天一次，放下诱饵就开战。','Once a day. Luring starts combat.')}</small>
        <button type="button" data-watch="bait" data-tier="${tier}" ${check.ok?'':'disabled'}>${label}</button></div>`;
  }
  function show(cfg={},itemIcon,color){
    const n=Game.nightmareInfo();
    if(!n.active)return '';
    cfg=cfg||{};
    const tab=cfg.tab==='tracks',tier=Math.max(1,Math.min(n.maxTier,Math.trunc(Number(cfg.tier))||1));
    const name=pair(omens[n.omen]),hint=pair(omens[n.omen],2),tomorrow=pair(omens[n.tomorrow]);
    return `<article class="night-book" data-no-translate>
      <header><h2>${L('守夜手记','Night journal')}</h2>
        <button type="button" data-night-tab="camp" aria-pressed="${!tab}">${L('准备','Prepare')}</button>
        <button type="button" data-night-tab="tracks" aria-pressed="${tab}">${L('足迹','Tracks')} ${n.found}/6</button>
      </header>
      <div class="nw-columns">
        <aside>
          <div class="nw-heading"><img alt="" src="assets/img/ui/watch.webp"><div>
            <small>${L('今日征兆','Today')}</small><strong>${name}</strong>
            <span>${L('明天 · ','Next · ')}${tomorrow}</span></div></div>
          <div class="nw-scale"><b>${L('惊惧','Dread')}</b><meter value="${n.heat}" max="100"></meter><strong>${n.heat}/100</strong></div>
          <p>${danger(n)}</p><p>${hint}</p>
          <span class="nw-status">${n.done?L('今天已经甩开过它了。','Already countered today.'):L('今天第一次这样做，惊惧 −22。','First time today · −22 dread.')}</span>
          ${(n.ward||n.hearth)?`<b class="nw-ready">${[n.ward&&L('护符','Ward'),n.hearth&&L('余火','Embers')].filter(Boolean).join(' · ')} ✓</b>`:''}
        </aside>
        <section class="nw-actions">${tab?tracks(n,tier,color):camp(n,itemIcon)}</section>
      </div></article>`;
  }
  function bind(m,{showModal,closeModal,centerToast}){
    m.querySelectorAll('[data-night-tab]').forEach(b=>b.onclick=()=>showModal('nightBook',{tab:b.dataset.nightTab}));
    m.querySelectorAll('[data-track-night]').forEach(b=>b.onclick=()=>showModal('nightBook',{tab:'tracks',tier:Number(b.dataset.trackNight)}));
    m.querySelectorAll('[data-watch]').forEach(b=>b.onclick=()=>{
      const action=b.dataset.watch,tier=Number(b.dataset.tier);
      if(!Game.nightOption(action,tier).ok)return;
      b.disabled=true;
      if(action==='bait')closeModal();
      const r=Game.nightPrepare(action,tier);
      if(!r.ok){centerToast(t(r.reason||'材料还不够。'));if(b.isConnected)b.disabled=false;return;}
      if(action!=='bait')showModal('nightBook');
    });
  }
  return Object.freeze({show,bind,note,anchor});
})();
