/* 房间设置使用正式弹窗；进入游戏后复用已有 HUD、地图和动作。 */
const RoomView = (() => {
  // A roof frame needs the whole stack of timber. Thatch can arrive first.
  function shelterStage(s) {
    if (s.complete) return 'roof';
    if (s.left.wood===0) return 'frame';
    return 'site';
  }
  function shelterSite(s) {
    const stage=shelterStage(s), en=Locale.current()==='en';
    return {id:'sharedShelter',x:63,y:80,stage,
      label:s.complete?(en?'Camp shelter':'营火雨棚'):(en?'Build shelter':'合建雨棚'),
      sprite:'assets/img/build/shelter-'+stage+'.webp'};
  }
  function create({showModal,closeModal,enter,exit,render,renderHotspots,previewRoute,toast,esc,itemIcon}) {
    let busy = false, amount=1;
    function waiting(){const s=CoopSession.status();return !!s?.connected && !!s.night?.mine;}
    function blocked() { return busy || !!CoopSession.status()?.pending || waiting(); }
    function lobby() {
      const rooms = CoopSession.seats();
      return `<div class="modal-title">双人联机</div>
        <form id="room-join" class="batch-row">
          <input name="code" aria-label="房间码" placeholder="8 位房间码" maxlength="8" autocomplete="off" autocapitalize="characters" required>
          <button type="submit">加入房间</button>
        </form>
        <p id="room-lobby-status" class="batch-hint" role="status"></p>
        <div class="modal-actions"><button data-room-open="create">创建房间</button><button data-open="roomRules">模式说明</button></div>
        ${rooms.length?`<div class="modal-title">联机存档</div><div class="modal-actions">${rooms.map(r=>
          `<button data-room-open="resume" data-room-code="${esc(r.code)}">继续房间 ${esc(r.code)}</button>`).join('')}</div>`:''}`;
    }
    function bindLobby(modal) {
      const form = modal.querySelector('#room-join'), status = modal.querySelector('#room-lobby-status');
      let opening = false;
      async function open(action,code) {
        if (opening) return;
        if (action==='join' && !/^[A-F0-9]{8}$/.test(code)) {
          status.textContent=Locale.text('请输入 8 位房间码。');
          return;
        }
        opening = true;
        status.textContent=Locale.text('正在连接房间…');
        try {
          await CoopSession.open(action,code,()=>({scene:Game.S()?.scene,zone:Game.S()?.zone}));
          if (!status.isConnected) {CoopSession.stop();return;}
          closeModal();
          enter();
        } catch (error) {
          if (CoopSession.active()) {CoopSession.stop();Game.switchJourney();}
          status.textContent=error.message;
          if (!status.isConnected) {exit();toast(error.message);}
        } finally { opening=false; }
      }
      form.onsubmit=event=>{event.preventDefault();void open('join',form.elements.code.value.trim().toUpperCase());};
      for (const button of modal.querySelectorAll('[data-room-open]'))
        button.onclick=()=>open(button.dataset.roomOpen,button.dataset.roomCode||'');
    }
    function summary() {
      const info = CoopSession.status();
      if (info?.reason) return info.reason;
      if (!info?.connected) return '与房间失去连接，进度保留在本机。';
      if (!info.peer?.scene) return '等待队友进入旅程';
      const {scene,zone,work} = info.peer;
      const place = Game.sceneOf(scene);
      const location = scene==='atlantis' ? place?.zones?.[zone]?.name || place?.name : place?.name;
      const activity=work?workLabel(work):jobLabel(info.peer.errand);
      return (location?tr('队友在','Friend at ')+Locale.text(location):tr('队友在线','Friend online'))+
        (activity?' · '+activity:'');
    }
    const jobs={wood:{scene:'forest',point:'forest_tree'},thatch:{scene:'river',point:'river_reeds'}};
    function jobLabel(id) {
      return id==='wood'?tr('去树林砍树','Getting wood'):id==='thatch'?tr('去河畔割芦苇','Cutting reeds'):'';
    }
    function workLabel(work) {
      const messages={craft:['制作中','Crafting'],travel:['赶路中','Traveling'],combat:['战斗中','In combat'],
        gather:['采集中','Gathering'],build:['建造中','Building'],rest:['休息中','Resting'],sleep:['睡觉中','Sleeping']};
      return Object.hasOwn(messages,work)?tr(...messages[work]):'';
    }
    // A distant fight is a destination. Only the regular travel preview can start a journey.
    function assistance() {
      const s=Game.S(), peer=CoopSession.status()?.peer;
      if (!s || s.death || s.ending || s.combat || s._roadAmbush || blocked() ||
          !peer?.encounter || peer.work!=='combat' || peer.scene===s.scene ||
          !Object.hasOwn(MAP_ARROWS,s.scene) || !Object.hasOwn(MAP_ARROWS,peer.scene) ||
          [peer.scene,s.scene].includes('atlantis') || !Game.sceneUnlocked(peer.scene))return null;
      const label=Locale.text(Game.sceneOf(peer.scene).name)+tr('求援',' · Help');
      const route=Game.canTravel(peer.scene);
      if(!route.ok)return {text:label+' · '+Locale.text(route.reason)};
      const {time,energy}=Game.travelCost(peer.scene);
      return {scene:peer.scene,text:label+' · '+time+tr(' 分钟 · ',' min · ')+energy+tr(' 体力',' stamina')};
    }
    function canUseBox() {
      const run=Game.S();
      return CoopSession.active() && run?.scene==='camp' && !run.death && !run.ending && !run.combat;
    }
    function peerText(peer) {
      if (!peer?.scene) return Locale.text(summary());
      return (peer.name||Locale.text('队友'))+' · '+(workLabel(peer.work)||jobLabel(peer.errand)||
        Locale.text(Game.sceneOf(peer.scene)?.name||'队友在线'));
    }
    function refreshBadge() {
      const stage=document.querySelector('#main');
      let badge=document.querySelector('#room-scene-status');
      if (!stage || !CoopSession.active()) {badge?.remove();return;}
      if (!badge) {
        badge=document.createElement('div');
        badge.id='room-scene-status';
        badge.innerHTML='<button type="button" class="peer-badge"><span role="status"></span></button><button type="button" class="mini-btn" hidden>参战</button><button type="button" class="room-route" hidden></button>';
        badge.querySelector('.room-route').onclick=()=>{
          const target=assistance()?.scene;
          if(target)previewRoute(target);
        };
        badge.querySelector('.peer-badge').onclick=()=>{if(!Game.S()?.combat && !document.querySelector('#modal.open'))showModal('roomSession');};
        badge.querySelector('.mini-btn').onclick=()=>CoopSession.joinBattle().catch(error=>toast(error.message));
        stage.appendChild(badge);
      }
      const status=CoopSession.status();
      const aid=assistance(),route=badge.querySelector('.room-route');
      route.textContent=tr('看路线','Route');
      route.hidden=!aid?.scene;
      const beam=CoopSession.wreckAssist();
      const invite=status.connected && !status.reason && status.code && !status.peer?.scene && !Game.S()?.combat;
      const message=invite?tr('查看房间码','Show room code'):beam?.holding?tr('你在撑梁','Holding the beam'):beam?.braced?tr('队友在撑梁','Beam supported'):
        beam?.canBrace?tr('可以替队友撑梁','Help at the hold'):status.night?.peer?tr('队友准备过夜','Ready to rest'):(aid?.text||peerText(status.peer));
      const label=badge.querySelector('span');
      label.parentElement.toggleAttribute('data-invite',!!invite);
      if (label.textContent!==message) label.textContent=message;
      const join=badge.querySelector('.mini-btn');
      join.textContent=Locale.text('参战');
      join.hidden=!CoopSession.canJoinBattle();
    }
    const workNote='<span class="camp-update" role="status" data-no-translate hidden></span>';
    function partnerUpdate(work){
      if(!work||!CoopSession.materials.includes(work.item))return '';
      const material=Locale.text(ITEMS[work.item].name)+' ×'+work.qty;
      const day=tr('第 '+work.day+' 天 · 队友','Day '+work.day+' · Your partner ');
      switch(work.kind){
        case 'store':return day+tr('存入共享箱　'+material,'stored '+material+' in the chest');
        case 'take':return day+tr('从共享箱取走　'+material,'took '+material+' from the chest');
        case 'build':return day+tr('为雨棚交了　'+material,'gave '+material+' for the roof');
        case 'finish':return day+tr('用'+material+' 补好了雨棚','finished the roof with '+material);
        default:return '';
      }
    }
    function supplies() {
      if (!canUseBox()) return '<p>仅可在营地存取。</p>';
      const cards=delta=>CoopSession.materials.map(item=>
        `<button class="inv-item" data-room-supply="${item}" data-room-delta="${delta}"
          aria-label="${delta>0?tr('取出','Take '):tr('存入','Store ')}${esc(Locale.text(ITEMS[item].name))}">${itemIcon(item)}
          <span class="inv-name">${esc(ITEMS[item].name)}</span><span class="inv-qty"></span></button>`).join('');
      const tools='<div class="room-quantities">'+workNote+[1,5,200].map(n=>'<button class="mini-btn" data-room-qty="'+n+'" aria-pressed="'+(amount===n)+'">'+(n===200?tr('全部','All'):'×'+n)+'</button>').join('')+'<button class="mini-btn" data-room-retry hidden>核对上次存取</button></div>';
      return `<div class="modal-title">${tr('营地共享箱','Camp chest')}</div>
        ${tools}<div class="camp-crates">${[[-1,tr('从背包放入','Store from pack')],[1,tr('从箱子取出','Take from chest')]].map(([dir,label])=>`<section><h3>${label}</h3><div>${cards(dir)}</div></section>`).join('')}</div>`;
    }
    const isEn=()=>Locale.current()==='en';
    const tr=(zh,en)=>isEn()?en:zh;
    function campPanel(){
      const s=CoopSession.status()?.shelter;
      if(!canUseBox()||!s)return '';
      return `<section class="shared-camp">
        <article class="camp-art" ${s.unlocked?'':'hidden'}>
          <h3>${tr('营火雨棚','Camp shelter')}</h3>
          <p></p>
          <div class="camp-cost">${Object.keys(s.cost).map(item=>`<button type="button" data-roof="${item}">${itemIcon(item)}
            <span>${esc(Locale.text(ITEMS[item].name))}<b></b></span><small></small></button>
            <button type="button" data-errand="${item}" aria-pressed="false"></button>`).join('')}</div>
        </article>
        <article>
          <h3>${tr('一起过夜','Spend the night')}</h3>
          <p>${tr('两人都同意后，时间前进 8 小时。守夜的人恢复 50 体力，消耗 15 精神，队友睡觉多恢复 5 体力。','Both agree to rest for 8 hours. Take watch for +50 stamina and −15 spirit. A sleeping partner gets +5 stamina.')}</p>
          <p class="night-state" data-night-label role="status"></p>
          <div class="night-choices"><button data-night="sleep">${tr('睡觉','Sleep')}</button>
          <button data-night="watch">${tr('守夜','Watch')}</button>
          <button data-night="cancel" hidden>${tr('取消等待','Cancel')}</button></div>
        </article>
      </section>`;
    }
    function refreshCamp(info){
      const s=info?.shelter, panel=document.querySelector('.shared-camp');
      if(!s)return;
      const note=document.querySelector('#modal .camp-update');
      if(note){
        const text=partnerUpdate(s.peerWork);
        note.hidden=!text;
        if(note.textContent!==text)note.textContent=text;
      }
      const site=document.querySelector('#hotspots [data-hotspot="sharedShelter"]');
      if(canUseBox() && (s.unlocked ? site?.dataset.stage!==shelterStage(s) : site))renderHotspots();
      if(!panel)return;
      panel.querySelector('.camp-art').hidden=!s.unlocked;
      panel.querySelector('.camp-art p').textContent=s.complete?
        tr('雨棚已搭好。一起过夜时，睡觉的人额外恢复 10 体力。','Shelter ready. Sleep together for +10 stamina per sleeper.'):
        tr('修好后，一起过夜时睡觉的人额外恢复 10 体力。','Finish the roof for +10 stamina when sleeping together.');
      panel.classList.toggle('sheltered',s.complete);
      for(const b of panel.querySelectorAll('[data-roof]')){
        const id=b.dataset.roof, need=s.left[id], mine=s.mine[id], count=s.cost[id], n=Math.min(need,Game.invCount(id));
        b.querySelector('b').textContent=(count-need)+' / '+count;
        b.querySelector('small').textContent=tr('我 '+mine+' · 队友 '+(count-need-mine),'Me '+mine+' · Friend '+(count-need-mine))+
          (n?tr('　交 '+n,'　Give '+n):need?tr('　还缺 '+need,'　Need '+need):' ✓');
        b.disabled=!s.unlocked||blocked()||!info.connected||!n||!canUseBox();
        const job=b.nextElementSibling,claimed=info.errand===id;
        job.hidden=!need;
        job.setAttribute('aria-pressed',String(claimed));
        job.disabled=!s.unlocked||blocked()||!info.connected||!canUseBox();
        job.textContent=claimed?tr('取消分工','Cancel'):info.peer?.errand===id?tr('一起去','Join in'):
          id==='wood'?tr('我去砍树','Get wood'):tr('我割芦苇','Cut reeds');
        job.title=jobLabel(id)+(id==='wood'?tr('，需要斧头',' · Axe needed'):'');
      }
      const night=info.night||{},friend=info.peer?.scene==='camp'&&!info.peer?.work;
      const forecast=Game.sleepForecast('normal');
      const text=night.mine?tr('已就绪，等待队友。30 秒内可取消。','Ready. Waiting for your friend for up to 30 seconds.'):
        night.peer?tr(night.peer==='watch'?'队友愿意守夜。':'队友想睡觉。',night.peer==='watch'?'Your friend will take watch.':'Your friend is ready to sleep.'):
        !friend?tr('等队友回到营地。','Wait for your friend to return.'):tr('两人都在营地。','Both here.');
      panel.querySelector('[data-night-label]').textContent=text+(forecast&&!night.mine?tr(' 醒来约 ',' Wake at ')+forecast.endClock+tr(' · 饱食 ',' · Food ')+forecast.hungerAfter+tr(' · 水分 ',' · Water ')+forecast.thirstAfter+tr(' · 生命 ',' · HP ')+Math.round(forecast.hpAfter):'');
      for (const b of panel.querySelectorAll('[data-night]')) {
        const cancel=b.dataset.night==='cancel';
        b.hidden=cancel!==!!night.mine;
        b.disabled=busy||(!cancel&&(!info.connected||!friend||!canUseBox()||!!info.pending));
      }
    }
    function roomPanel() {
      return `<div class="modal-title">双人联机</div>
        <div class="room-summary"><p class="room-invite" data-no-translate>${tr('房间码','Room code')} <output id="room-code">${esc(CoopSession.status()?.code||'')}</output>
          <button type="button" class="mini-btn" data-room-copy aria-label="${tr('复制房间码','Copy room code')}">${tr('复制','Copy')}</button></p>
          ${workNote}<button class="mini-btn" data-open="roomRules">模式说明</button></div>
        ${campPanel()}
        <div class="camp-footer"><p id="room-peer-status" role="status">${esc(summary())}</p><div class="room-voice"><button class="mini-btn" data-room-mic>开麦</button>
          <button class="mini-btn" data-room-listen hidden>加入语音</button>
          <button class="mini-btn" data-room-play hidden>播放语音</button>
          <button class="mini-btn" data-room-voice-exit hidden>退出语音</button>
          <span data-room-voice-status role="status"></span></div>
        </div>
        <div class="modal-actions">${canUseBox()?'<button data-room-box>营地共享箱</button>':''}<button data-room-retry hidden>核对上次存取</button>
        <button data-room-exit>保存并回到主菜单</button></div>`;
    }
    function modeRules() {
      const materials = CoopSession.materials.map(item => esc(ITEMS[item].name));
      return `<div id="room-rules-title" class="modal-title">双人模式说明</div>
        <dl class="room-rules">
          <div><dt>${tr('支援','Assist')}</dt><dd>${tr('同一场景、同一区域点「参战」，可支援普通战、群战和海盗头目战。发起者获得掉落并推进剧情，支援者得战斗经验，普通战 1 点，头目战 5 点。','Join a teammate in the same location for a hunt, a pack or the pirate captain. The initiator takes loot and story progress. Assistance earns 1 combat XP, or 5 for the captain.')}</dd></div>
        <div><dt>${tr('救援与掩护','Cover')}</dt><dd>${tr('队友倒下时按 R 扶起，消耗一次行动，恢复四分之一生命。每人每场最多获救一次。头目瞄准时，离队友两格以内举盾能替他挡枪。','Press R to spend an action reviving your teammate at 25% HP, once per person per fight. When the captain takes aim, raise a shield within two tiles to intercept.')}</dd></div>
          <div><dt>${tr('分工','Gathering')}</dt><dd>${tr('谁先在野外遇到小动物，点开看看，回营后就能一起搭雨棚。选好要找的材料，地图会标出采集点。队友也能看见你的分工。遇敌时，队友可查看路程，到场后再参战。','Once either of you examines a wild companion, you can build a shelter together at camp. Choose a material to mark its source and let your friend know. Cancel any time. During a fight your friend can check the route and join on arrival.')}</dd></div>
          <div><dt>时间与动作</dt><dd>共用时钟。空闲或战斗时每秒 0.2 分钟，有人赶路、制作等忙碌时每秒 3 分钟。</dd></div>
          <div><dt>资源共享</dt><dd>背包和仓库各自保管。岛上营地共享箱的材料数量实时同步。
            <ul class="room-materials">${materials.map(material=>`<li>${material}</li>`).join('')}</ul></dd></div>
          <div><dt>房间进度</dt><dd>每个座位独立保存。从「继续房间」接续进度。单人旅程另存。</dd></div>
        </dl>`;
    }
    function refresh() {
      const info=CoopSession.status(), peer=info?.peer;
      refreshBadge();
      refreshCamp(info);
      const voice=CoopSession.voiceState(), mic=document.querySelector('[data-room-mic]');
      if (mic) {
        mic.textContent=Locale.text(voice?.mic?'关麦':'开麦');
        mic.disabled=voice?.state==='permission';
        document.querySelector('[data-room-listen]').hidden=!!voice||!peer?.voice;
        document.querySelector('[data-room-play]').hidden=voice?.state!=='play';
        document.querySelector('[data-room-voice-exit]').hidden=!voice;
        const label={waiting:'等待队友开启语音',connected:'语音已连接',connecting:'正在连接语音…',
          failed:'语音连接失败',disconnected:'语音暂时断开',play:'点击播放语音以开始收听',permission:'等待麦克风授权'};
        document.querySelector('[data-room-voice-status]').textContent=Locale.text(label[voice?.state]||'');
      }
      const status=document.querySelector('#room-peer-status');
      if (status) status.textContent=Locale.text(info?.pending?'上次存取尚未确认，请重试核对。':summary());
      const retry=document.querySelector('[data-room-retry]');
      if (retry) {retry.hidden=!info?.pending;retry.disabled=busy;}
      const leave=document.querySelector('[data-room-exit]');
      if (leave) leave.disabled=busy||waiting();
      for (const button of document.querySelectorAll('[data-room-qty]'))button.setAttribute('aria-pressed',String(amount===Number(button.dataset.roomQty)));
      for (const button of document.querySelectorAll('[data-room-supply]')) {
        const delta=Number(button.dataset.roomDelta), item=button.dataset.roomSupply, n=info?.stock[item]||0;
        const quantity=delta>0?n:Game.invCount(item);
        button.disabled=!canUseBox()||blocked()||!info?.connected||quantity<1||(delta<0&&n>=200);
        const count=button.querySelector('.inv-qty');
        if (count.textContent!==String(quantity)) count.textContent=String(quantity);
      }
      const task=jobs[info?.errand];
      for(const node of document.querySelectorAll('#hotspots .hotspot.point'))
        node.classList.toggle('camp-errand',node.dataset.hotspot===task?.point && !!task);
      markArrows(document.querySelector('#map-arrows'));
    }
    // The background image may finish loading after the first frame or a room update.
    function markArrows(layer) {
      if (!layer) return;
      const info=CoopSession.status(),peer=info?.peer,task=jobs[info?.errand];
      const onSea=Game.S()?.scene==='atlantis';
      for (const arrow of layer.querySelectorAll('.map-arrow')) {
        const marker=onSea?peer?.scene==='atlantis'&&peer.zone===arrow.dataset.zone:
          peer?.scene==='atlantis'?arrow.dataset.scene==='atlantis':peer?.scene&&peer.scene===arrow.dataset.scene;
        arrow.classList.toggle('room-peer',!!marker);
        arrow.classList.toggle('camp-errand',!!task && task.scene===arrow.dataset.scene);
        arrow.classList.toggle('friend-in-fight',!!marker && !!peer.encounter);
      }
    }
    function bindRoom(modal) {
      async function store(item,delta,retry=false,purpose='box') {
        if (busy) return;
        busy = true;
        refresh();
        try {
          if (!retry && !Game.save().ok) throw new Error('保存失败，未存取材料。');
          const result=await CoopSession.supply(item,delta,Game.roomSupplyDraft,purpose);
          Game.initializeStorage();
          if (!Game.load()) throw new Error('房间进度已保存，请回主菜单后重新加入。');
          render();
          toast((result.purpose==='roof'?tr('修缮 · ','Repair · '):result.delta>0?tr('取出','Took '):tr('存入','Stored '))+Locale.text(ITEMS[result.item].name)+' ×'+Math.abs(result.delta));
        } catch (error) { toast(error.message); }
        finally {busy=false;refresh();}
      }
      const retry=modal.querySelector('[data-room-retry]');
      if (retry) retry.onclick=()=>store(null,null,true);
      const mic=modal.querySelector('[data-room-mic]');
      if (mic) {
        mic.onclick=()=>CoopSession.toggleMic().catch(error=>toast(error.message));
        modal.querySelector('[data-room-listen]').onclick=()=>{
          try {CoopSession.listenVoice();} catch (error) {toast(error.message);}
        };
        modal.querySelector('[data-room-play]').onclick=()=>CoopSession.playVoice();
        modal.querySelector('[data-room-voice-exit]').onclick=()=>CoopSession.closeVoice();
      }
      const box=modal.querySelector('[data-room-box]');
      if (box) box.onclick=()=>showModal('roomBox');
      const exitButton=modal.querySelector('[data-room-exit]');
      if (exitButton) exitButton.onclick=async()=>{
        if (busy) return;
        busy = true;
        refresh();
        try {
          if (!CoopSession.status().pending && !(await Game.saveAndFlush()).ok)
            throw new Error('本机保存失败，请重试。');
          closeModal();
          exit();
        } catch (error) {toast(error.message);}
        finally {busy=false;refresh();}
      };
      for(const button of modal.querySelectorAll('[data-room-qty]'))button.onclick=()=>{amount=Number(button.dataset.roomQty);refresh();};
      for (const button of modal.querySelectorAll('[data-room-supply]'))button.onclick=()=>{
        const item=button.dataset.roomSupply, stock=CoopSession.status()?.stock[item]||0;
        const n=Number(button.dataset.roomDelta)>0?Math.min(amount,stock):-Math.min(amount,Game.invCount(item),200-stock);
        if(n)void store(item,n);
      };
      for(const button of modal.querySelectorAll('[data-errand]'))
        button.onclick=()=>CoopSession.chooseErrand(button.dataset.errand);
      for (const button of modal.querySelectorAll('[data-roof]'))button.onclick=()=>{
        const id=button.dataset.roof, n=Math.min(CoopSession.status().shelter.left[id],Game.invCount(id));
        if(n)void store(id,-n,false,'roof');
      };
      for (const button of modal.querySelectorAll('[data-night]'))button.onclick=async()=>{
        if(busy)return;
        busy=true;refresh();
        try {await CoopSession.voteNight(button.dataset.night);}
        catch(e){toast(e.message);}
        finally {busy=false;refresh();}
      };
      refresh();
    }
    let lastSupport='';
    window.addEventListener('guyu-room-update',()=>{
      const helper=CoopSession.wreckAssist();
      const support=helper?[+helper.canBrace,+helper.braced,+helper.holding].join(''):'';
      const changed=lastSupport!==support;
      lastSupport=support;
      refresh();
      if(changed && Game.S()?.zone==='shipwreck' && !Game.S().combat){
        render();
        if(document.querySelector('#modal.open [data-find-key="wreck"]'))
          showModal('fieldwork',{key:'wreck'});
      }
    });
    document.addEventListener('click',event=>{
      if (!blocked() || event.target.closest?.('[data-room-retry],[data-room-exit],[data-night="cancel"],.peer-badge')) return;
      event.preventDefault();
      event.stopImmediatePropagation();
    },true);
    return {lobby:{render:lobby,bind:bindLobby,freeze:true,dismiss:true},
      panel:{render:roomPanel,bind:bindRoom,freeze:true,dismiss:true},
      box:{render:supplies,bind:bindRoom,freeze:true,dismiss:true},
      rules:{render:modeRules,freeze:true,dismiss:true},blocked,refresh,markArrows};
  }
  return Object.freeze({create,shelterSite});
})();
