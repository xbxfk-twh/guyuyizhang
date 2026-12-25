/* 房间设置使用正式弹窗；进入游戏后复用已有 HUD、地图和动作。 */
const RoomView = (() => {
  function create({showModal,closeModal,enter,exit,render,toast,esc,itemIcon,layoutWorkModal}) {
    let busy = false;
    function blocked() { return busy || !!CoopSession.status()?.pending; }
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
      return (location ? '队友在'+location : '队友在线') +
        (work ? (work==='craft'?' · 正在制作':' · 正在移动') : '');
    }
    function canUseBox() {
      const run=Game.S();
      return CoopSession.active() && run?.scene==='camp' && !run.death && !run.ending && !run.combat;
    }
    function peerText() {
      const peer=CoopSession.status()?.peer;
      if (!peer?.scene) return Locale.text(summary());
      const states={craft:'正在制作',travel:'正在赶路',combat:'正在战斗',gather:'正在采集',
        build:'正在建造',rest:'正在休息中',sleep:'正在睡觉'};
      return (peer.name||Locale.text('队友'))+' '+Locale.text(states[peer.work]||'正在休息中');
    }
    function refreshBadge() {
      const stage=document.querySelector('#main');
      let badge=document.querySelector('#room-scene-status');
      if (!stage || !CoopSession.active()) {badge?.remove();return;}
      if (!badge) {
        badge=document.createElement('div');
        badge.id='room-scene-status';
        badge.innerHTML='<span role="status"></span><button type="button" class="mini-btn" hidden>参战</button>';
        badge.querySelector('button').onclick=()=>CoopSession.joinBattle().catch(error=>toast(error.message));
        stage.appendChild(badge);
      }
      const message=peerText();
      const label=badge.querySelector('span');
      if (label.textContent!==message) label.textContent=message;
      const join=badge.querySelector('button');
      join.textContent=Locale.text('参战');
      join.hidden=!CoopSession.canJoinBattle();
    }
    function supplies() {
      if (!canUseBox()) return '<p>仅可在营地存取。</p>';
      const cards=delta=>CoopSession.materials.map(item=>
        `<button class="inv-item" data-room-supply="${item}" data-room-delta="${delta}"
          aria-label="${delta>0?'取出':'存入'}${esc(ITEMS[item].name)}">${itemIcon(item)}
          <span class="inv-name">${esc(ITEMS[item].name)}</span><span class="inv-qty"></span></button>`).join('');
      const header='<div class="inventory-dual-head"><div class="warehouse-heading"><b>背包</b></div><div class="warehouse-heading"><b>营地共享箱</b></div></div>';
      const pane=(label,delta)=>`<section class="inventory-pane" aria-label="${label}">
        <div class="inventory-pane-body"><div class="work-content"><div class="work-scroll"><div class="inv-grid">${cards(delta)}</div></div></div></div></section>`;
      const retry='<button class="mini-btn" data-room-retry hidden>核对上次存取</button>';
      return layoutWorkModal(header,`<div class="inventory-dual">${pane('背包',-1)}${pane('营地共享箱',1)}</div>`,retry);
    }
    function roomPanel() {
      return `<div class="modal-title">双人联机</div>
        <div class="room-summary"><p>房间码 <output id="room-code">${esc(CoopSession.status()?.code||'')}</output></p>
          <button class="mini-btn" data-open="roomRules">模式说明</button></div>
        <div class="room-voice"><button class="mini-btn" data-room-mic>开麦</button>
          <button class="mini-btn" data-room-listen hidden>加入语音</button>
          <button class="mini-btn" data-room-play hidden>播放语音</button>
          <button class="mini-btn" data-room-voice-exit hidden>退出语音</button>
          <span data-room-voice-status role="status"></span></div>
        <p id="room-peer-status" role="status">${esc(summary())}</p>${canUseBox()?'<div class="modal-actions"><button data-room-box>营地共享箱</button></div>':''}
        <div class="modal-actions"><button data-room-retry hidden>核对上次存取</button>
        <button data-room-exit>保存并回到主菜单</button></div>`;
    }
    function modeRules() {
      const materials = CoopSession.materials.map(item => esc(ITEMS[item].name));
      return `<div id="room-rules-title" class="modal-title">双人模式说明</div>
        <dl class="room-rules">
          <div><dt>战斗结算</dt><dd>队友在同一场景和区域遭遇单只普通敌人时，点右上角「参战」。赶路遇伏也能参战，移动和攻击共用行动间隔。</dd></div>
          <div><dt>时间与动作</dt><dd>共用时钟。空闲或战斗时每秒 0.2 分钟，有人赶路、制作等忙碌时每秒 3 分钟。</dd></div>
          <div><dt>资源共享</dt><dd>背包和仓库各自保管。岛上营地共享箱的材料数量实时同步。
            <ul class="room-materials">${materials.map(material=>`<li>${material}</li>`).join('')}</ul></dd></div>
          <div><dt>房间进度</dt><dd>每个座位独立保存。从「继续房间」接续进度。单人旅程另存。</dd></div>
        </dl>`;
    }
    function refresh() {
      const info=CoopSession.status(), peer=info?.peer;
      refreshBadge();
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
      if (leave) leave.disabled=busy;
      for (const button of document.querySelectorAll('[data-room-supply]')) {
        const delta=Number(button.dataset.roomDelta), item=button.dataset.roomSupply, n=info?.stock[item]||0;
        const quantity=delta>0?n:Game.invCount(item);
        button.disabled=!canUseBox()||blocked()||!info?.connected||quantity<1||(delta<0&&n>=200);
        const count=button.querySelector('.inv-qty');
        if (count.textContent!==String(quantity)) count.textContent=String(quantity);
      }
      const onSea=Game.S()?.scene==='atlantis';
      for (const arrow of document.querySelectorAll('#map-arrows .map-arrow')) {
        const marker=onSea?peer?.scene==='atlantis'&&peer.zone===arrow.dataset.zone:
          peer?.scene==='atlantis'?arrow.dataset.scene==='atlantis':peer?.scene&&peer.scene===arrow.dataset.scene;
        arrow.classList.toggle('room-peer',!!marker);
      }
    }
    function bindRoom(modal) {
      async function store(item,delta,retry=false) {
        if (busy) return;
        busy = true;
        refresh();
        try {
          if (!retry && !Game.save().ok) throw new Error('保存失败，未存取材料。');
          const result=await CoopSession.supply(item,delta,Game.roomSupplyDraft);
          Game.initializeStorage();
          if (!Game.load()) throw new Error('房间进度已保存，请回主菜单后重新加入。');
          render();
          toast((result.delta>0?'取出':'存入')+ITEMS[result.item].name+'×1');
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
      for (const button of modal.querySelectorAll('[data-room-supply]'))
        button.onclick=()=>store(button.dataset.roomSupply,Number(button.dataset.roomDelta));
      refresh();
    }
    window.addEventListener('guyu-room-update',refresh);
    document.addEventListener('click',event=>{
      if (!blocked() || event.target.closest?.('[data-room-retry],[data-room-exit]')) return;
      event.preventDefault();
      event.stopImmediatePropagation();
    },true);
    return {lobby:{render:lobby,bind:bindLobby,freeze:true,dismiss:true},
      panel:{render:roomPanel,bind:bindRoom,freeze:true,dismiss:true},
      box:{render:supplies,bind:bindRoom,work:true,freeze:true,dismiss:true},
      rules:{render:modeRules,freeze:true,dismiss:true},blocked,refresh};
  }
  return Object.freeze({create});
})();
