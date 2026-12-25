/* 野外痕迹和家中的栖位共用一张图册。 */
const CompanionView = (() => {
  const art = id => 'assets/img/companions/'+id+
    (typeof document!=='undefined'&&document.body?.classList?.contains('skin-seasons')?'-color':'')+'.webp';
  const places = {
    camp:[39,79], habitat:[44,73], ch3Camp:[74,72], saltTown:[60,73],
    river:[36,66], forest:[75,91], coral:[44,51], ch3Garden:[48,73],
    bamboo:[47,80], ch3West:[36,76], ch3Lantern:[23,74], ch3Pumps:[32,73]
  };
  const roster = r => Object.keys(CompanionRules.animals).filter(id=>r.companions?.[id]?.helped);
  const signs={
    crab:['河滩上有只杯子在动，带一块燧石去看看。','A cup is moving on the bank. Bring a piece of flint.'],
    dog:['兽径旁有狗在呜咽。带一条绷带去看看。','A dog is whimpering beside the trail. Bring a bandage.'],
    cuttle:['礁石间散开一团墨汁。带一条鱼去看看。','Ink clouds the rocks. Bring a fish.'],
    shrew:['菜园的瓦片下有动静。带一块木板去看看。','Something stirs under a tile. Bring a plank.']
  };
  function trailHint(r,place) {
    const track=CompanionRules.trail(r,place);
    if(!track)return '';
    const {id,step}=track,a=CompanionRules.animals[id], en=Locale.current()==='en';
    if(step==='help')return signs[id][en?1:0];
    if(step==='build')return en?'Build a '+Locale.text(a.nest)+' at the pet shelter.':'在「伙伴窝」搭好'+a.nest+'。';
    const meal=Object.entries(a.meal).map(([key,n])=>Locale.text(ITEMS[key].name)+' ×'+n).join('、');
    return en?'Bring '+meal+' to take '+Locale.text(a.name)+' home.':'带上'+meal+'，接'+a.name+'回家。';
  }
  function markTrail(pin,r,place) {
    const hint=trailHint(r,place);
    if(!hint)return;
    pin.dataset.trailHint=hint;
    const label=pin.querySelector('.arrow-label');
    const title=pin.getAttribute('aria-label')||Locale.text(label.textContent);
    pin.setAttribute('aria-label',title+' · '+hint);
  }
  function hotspots(r) {
    const key=CompanionRules.location(r), result=[];
    const add=(id,label,image,xy=places[key])=>{
      if (xy) result.push({id:'companion-'+id,companion:id,x:xy[0],y:xy[1],sprite:art(image),label});
    };
    if (CompanionRules.base(r)) {
      const residents=roster(r);
      if (residents.length) add('nest','伙伴窝','nest');
      if (Game.skinOwned('shadowLamp')) add('lamp',r.companions?.lamp?'走马影灯':'挂灯钩','lamp',
        residents.length?({camp:[56,39],habitat:[69,70],ch3Camp:[54,68],saltTown:[25,44]})[key]:places[key]);
    }
    for (const [id,animal] of Object.entries(CompanionRules.animals)) {
      if (CompanionRules.encounter(r,id)) add(id,r.companions?.[id]?.helped?animal.name:animal.clue,id);
    }
    const spot=Game.companions.find();
    if (spot) add('search',spot.text?'旧痕':spot.id==='crab'?'探缝':'接水',spot.id);
    return result;
  }
  function open(id,showModal,centerToast) {
    if (id==='search') {
      const spot=Game.companions.find();
      if (!spot) return;
      if (spot.text) return showModal('buffInfo',{title:'旧痕',text:spot.text});
      const result=Game.companions.transact('search',spot.id,spot.key);
      return centerToast(result.message||result.reason);
    }
    const r=Game.S();
    if (id==='nest') {
      const choices=roster(r);
      id=choices.find(key=>Game.companions.info(key).action==='build')||r.companions.active||choices[0];
    } else if (CoopSession.active() && !r.flags.metWildCompanion && CompanionRules.encounter(r,id)) {
      // 点开野外伙伴才算见过。即使没有救助材料，也能回营合建雨棚。
      r.flags.metWildCompanion=true;
      Game.save();
    }
    if (id) showModal('companions',{id});
  }
  function panel({showModal,closeModal,centerToast,itemIcon}) {
    function cover(id,name,sub,shadows='',tabs='') {
      return `<figure data-portrait="${id}"><div class="companion-art"><img class="companion-portrait" src="${art(id)}" alt="">${shadows}</div>
        ${tabs}<figcaption><small>${sub}</small><strong>${name}</strong></figcaption></figure>`;
    }
    function lamp(r) {
      const lit=r.companions?.lamp, known=roster(r).filter(id=>r.companions[id].joined);
      const shades=lit ? `<div class="companion-shadows">${(known.length?known:['nest']).map(id=>`<img src="${art(id)}" alt="">`).join('')}</div>` : '';
      return cover('lamp','走马影灯',lit?'灯火正暖':'营地摆件',shades)+
        `<section><h3>营地收藏</h3><p>${known.includes('crab')&&known.includes('dog')?'小狗盯着那只杯子。杯沿伸出一把钳子，它吓得往后一跳。':known.length?'灯轴一转，熟悉的影子便一只只跑过来。':'纸上有一间小小的窝。带伙伴回家，灯上便会多一道影子。'}</p>
        <button class="companion-primary" data-pet-action="lamp">${lit?'收起影灯':'点亮影灯'}</button></section>`;
    }
    function supplies(care,action) {
      const feed=action==='feed';
      const options=feed?care.food:care.medicine;
      return `<div class="pet-supplies">
        <button data-pet-page="care" class="pet-return">‹ ${feed?'选择食物':'选择药品'}</button>
        ${options.map(({item,have,amount})=>
          `<button data-pet-use="${item}" ${have?'':'disabled'}>${itemIcon(item)}<span>${ITEMS[item].name} ×${have}</span><b>${feed?'饱食':'生命'} +${amount}</b></button>`
        ).join('')}
        ${feed?'':'<small>清理伤口，健康恢复 35 点。</small>'}
      </div>`;
    }
    function careBody(c) {
      const bars=[['生命',c.hp,c.maxHp],['饱食',c.hunger,100],['健康',c.health,100],['活力',c.vigor,100]];
      const warning=!c.hp?c.reason:c.wounded?'伤口还没处理，拖久了会掉活力。':
        c.hunger<20?'它饿了，拖久了会掉活力。':c.reason||'吃饱、养好伤，活力会慢慢恢复。';
      return `<div class="pet-vitals">${bars.map(([label,n,max])=>
        `<div class="pet-vital${n<max*.25?' low':''}"><span>${label}</span><b>${n}/${max}</b>
        <i><span style="width:${n/max*100}%"></span></i></div>`).join('')}</div>
        <small class="${c.wounded||c.reason||c.hunger<20?'pet-alert':''}">${warning}</small>
        <div class="pet-care-buttons">
          <button data-pet-picker="feed" ${c.hunger>=100?'disabled':''}>喂食</button>
          <button data-pet-picker="treat" ${!c.wounded&&c.health>=100&&c.hp>=c.maxHp?'disabled':''}>治疗</button>
        </div>`;
    }
    function combatBody(c) {
      return `<div class="pet-attributes">
          <span>攻击<b>${c.attack}</b></span>
          <span>射程（格）<b>${c.range}</b></span>
          <span>攻击间隔<b>${c.period} 次行动</b></span>
        </div>
        <b>${c.skill}</b><p>${c.detail}</p>
        ${c.reason?`<small class="pet-alert">${c.reason}</small>`:''}`;
    }
    function skillBody(id,info,base) {
      const {animal:a,pet,note,known}=info;
      const tracking=id==='shrew' && base && !pet.alt;
      const heading=tracking?'寻物 · '+ITEMS[pet.scent||'herb'].name:a.skills[pet.alt?1:0];
      const modes=base && known
        ? `<div class="companion-choices">${a.skills.map((skill,i)=>`<button data-mode="${i}" aria-pressed="${!!pet.alt===!!i}">${skill}</button>`).join('')}</div>`
        : !known?`<small>${a.bond}，它就能学会「${a.skills[1]}」。</small>`:'';
      const scent=tracking ? `<div class="companion-choices companion-scents">${CompanionRules.scents.map(item=>
        `<button data-scent="${item}" aria-label="${ITEMS[item].name}" title="${ITEMS[item].name}" aria-pressed="${item===(pet.scent||'herb')}">${itemIcon(item)}</button>`).join('')}</div>` : '';
      return `<p><b>${heading}</b>　${note}</p>${scent}${modes}`;
    }
    function joined(id,info,base,page,picker) {
      const {care:c,action,label,canTravel}=info;
      const body=page==='skill'?skillBody(id,info,base):page==='battle'?combatBody(c):picker?supplies(c,picker):careBody(c);
      return `<section class="pet-panel">
        <div class="pet-pages">${[['care','照料'],['skill','本领'],['battle','战斗']].map(([key,title])=>
          `<button data-pet-page="${key}" aria-pressed="${key===page}">${title}</button>`).join('')}</div>
        <div class="pet-body" data-view-key="${id}-${page}-${picker||''}">
          ${!canTravel?'<small>这段路它走不了，回到适合的地方会再跟上。</small>':''}${body}
        </div>
        <div class="pet-footer">
          <button role="switch" aria-checked="${c.deploy}" data-pet-action="deploy"><i></i>跟随出战</button>
          ${action?`<button class="companion-primary" data-pet-action="${action}">${label}</button>`:''}
        </div>
      </section>`;
    }
    function rescueCopy(info) {
      const {animal:a,pet,site,wild,atHome,note,label,action}=info;
      if (Locale.current()!=='en') return {note,label};
      const t=Locale.text, place=t(a.site);
      if (!pet.helped) return {note:wild?note:'Look for tracks at '+place+'.',label};
      const meal=Object.entries(a.meal).map(([id,n])=>t(ITEMS[id].name)+' ×'+n).join(', ');
      const directions='Bring '+meal+' to '+place+' to take your companion home.';
      if (pet.built) {
        if (Game.S().day<=pet.built) return {note:'The shelter is ready. From day '+(pet.built+1)+', bring '+meal+' to '+place+'.',label};
        return {note:wild?note:directions,label};
      }
      const build=atHome?'Use the materials below to build a shelter.':'At '+t(CompanionRules.nests[site])+', open Companions and build the '+t(a.nest)+'.';
      return {note:build+' The next day, bring '+meal+' to '+place+'.',label:action==='build'?'Build '+t(a.nest):label};
    }
    function render({id=Game.S().companions.active,page,picker}={}) {
      const r=Game.S(), base=CompanionRules.base(r);
      if (id==='lamp') return lamp(r);
      const info=Game.companions.info(id);
      const {animal:a,pet,active,action,costs,ready,canTravel}=info;
      const occupants=base?roster(r):[];
      const tabs=occupants.length>1 ? `<nav aria-label="伙伴窝">${occupants.map(key=>
        `<button data-resident="${key}" aria-label="${CompanionRules.animals[key].name}" aria-pressed="${key===id}"><img src="${art(key)}" alt=""></button>`).join('')}</nav>` : '';
      const status=pet.joined?(active?(canTravel?'随行中':'等你回来'):'在窝里'):a.site;
      const portrait=cover(id,a.name,status,'',tabs);
      if (pet.joined) return portrait+joined(id,info,base,page||(id==='shrew'&&base&&!pet.alt?'skill':'care'),picker);
      const {note,label}=rescueCopy(info);
      const heading=pet.built?(Game.S().day<=pet.built?'明天去接它':'接它回家'):pet.helped?a.nest:a.clue;
      const materialLabel=pet.built?'接它需要的食物':pet.helped?'建窝材料':a.tools?'需要携带':'救助材料';
      const materials=costs.map(c=>`<span class="${c.have<c.n?'missing':''}">${itemIcon(c.item)}${ITEMS[c.item].name} ${c.have}/${c.n}</span>`).join('');
      return portrait+`<section><h3>${heading}</h3><p role="status">${note}</p>
        ${materials?`<div class="companion-cost"><b>${materialLabel}</b>${materials}</div>`:''}
        ${action?`<button class="companion-primary" data-pet-action="${action}" ${ready?'':'disabled'}>${label}</button>`:''}</section>`;
    }
    function bind(m,{id=Game.S().companions.active,picker}={}) {
      const select=(key,page,picker)=>showModal('companions',{id:key,page,picker});
      function apply(action,value) {
        const result=Game.companions.transact(action,id,value);
        if (!result.ok) {centerToast(result.reason); return;}
        if (['rest','follow','join'].includes(action)) closeModal();
        else select(id,m.querySelector('[data-pet-page][aria-pressed=true]')?.dataset.petPage);
        // 这三项直接更新开关或下一步指引，日志照常保留。
        if (!['deploy','help','build'].includes(action)) centerToast(result.message);
      }
      m.querySelectorAll('[data-resident]').forEach(b=>b.onclick=()=>select(b.dataset.resident));
      m.querySelectorAll('[data-pet-page]').forEach(b=>b.onclick=()=>select(id,b.dataset.petPage));
      m.querySelectorAll('[data-pet-picker]').forEach(b=>b.onclick=()=>select(id,'care',b.dataset.petPicker));
      m.querySelectorAll('[data-pet-use]').forEach(b=>b.onclick=()=>apply(picker,b.dataset.petUse));
      m.querySelectorAll('[data-scent]').forEach(b=>b.onclick=()=>apply('scent',b.dataset.scent));
      m.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>apply('mode',b.dataset.mode==='1'));
      m.querySelectorAll('[data-pet-action]').forEach(b=>b.onclick=()=>{
        const action=b.dataset.petAction;
        const value=action==='lamp'?!Game.S().companions?.lamp:action==='deploy'?b.getAttribute('aria-checked')!=='true':undefined;
        apply(action,value);
      });
    }
    return {className:'companion-dialog',render,bind,freeze:true,dismiss:true};
  }
  return Object.freeze({hotspots,open,panel,art,trailHint,markTrail});
})();
