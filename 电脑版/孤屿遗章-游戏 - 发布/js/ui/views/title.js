/* title：只读游戏查询并发送操作，拥有本功能的视图实现。 */
const TitleView = (() => {
  function create(deps) {
    const $=(...args)=>deps.$(...args);
    const S=(...args)=>deps.S(...args);
    const centerToast=(...args)=>deps.centerToast(...args);
    const addLog=(...args)=>deps.addLog(...args);
    const portraitPath=(...args)=>deps.portraitPath(...args);
    const render=(...args)=>deps.render(...args);
    const askConfirm=(...args)=>deps.askConfirm(...args);
    const showModal=(...args)=>deps.showModal(...args);
    const begin=(...args)=>deps.begin(...args);
function rememberIdentity() {
    try {
      const st = S();
      if (st && st.identity) deps.lastIdentity = st.identity;
      if (st && st.difficulty) deps.lastDifficulty = st.difficulty;
      localStorage.setItem('guyuyizhang_identity', deps.lastIdentity);
      localStorage.setItem('guyuyizhang_difficulty', deps.lastDifficulty);
    } catch (e) {}
  }

function enterCoop() {
    Game.switchJourney();
    if (Game.hasSave()) {
      if (!Game.load()) throw Error('房间进度暂时无法读取，原记录已保留。');
      begin();
    } else showIdentity();
    deps.roomSession.start();
  }

let directStart=false;
  function firstVisit(){
    try {
      const bridge=window.GuyuSaveBridge;
      if(bridge){
        if(!bridge.ready?.())return false;
        const status=bridge.status();
        if(!status || status.pending || status.uuid || status.diag==='local-only-selected')return false;
      }
      return Game.emptyJourney();
    }catch{return false;}
  }
  function showTitle() {
    directStart=false;
    if (deps.roomSession?.active()) {deps.roomSession.stop();Game.switchJourney();}
    const app = $('#app');
    const has = Game.hasSave();
    document.getElementById('tut')?.remove();
    // ⚠️ 日志栏收起按钮（#log-grip）是挂在 body 上的，不属于 #app，
    //    所以回到标题页时它不会被 app.innerHTML 清掉 —— 会孤零零留在左上角（玩家截图反馈过）。
    //    标题页/选择身份页都把它藏起来，只有真正进游戏后才显示。
    const grip = document.getElementById('log-grip');
    if (grip) grip.style.display = 'none';
    deps.dom.dispose(app);app.innerHTML = `
      <div id="title-screen">
        <button type="button" class="steam-stamp" data-pc-help data-no-translate>PC &nbsp; / &nbsp; ${window.Locale?.current()==='en'?'Playtest':'试玩版'} &nbsp; ${(window.BUILD_VER||'').split('-')[0]} &nbsp; · &nbsp; F1</button>
        <div class="title-language">${window.Locale?Locale.control():''}</div>
        <img src="assets/img/tide-gate-title.webp" width="1536" height="1024" alt="" fetchpriority="high">
        <div class="title-panel">
          <h1 id="title-name"><span class="tt" data-ch="孤">孤</span><span class="tt" data-ch="屿">屿</span><span class="tt" data-ch="遗">遗</span><span class="tt" data-ch="章">章</span></h1>
          <nav id="title-btns" aria-label="旅程">
            ${has ? '<button id="btn-load" class="title-primary"><span>继续旅程</span></button>' : ''}
            <button id="btn-new"${has ? '' : ' class="title-primary"'}><span>新的旅程</span></button>
          </nav>
          <nav class="title-utility" aria-label="其他选项">
            <button id="btn-meta">历代遗章</button>
            <button id="btn-bak">备份·读档</button>
            <button id="btn-set">菜单${NoticeBadges.dot('menu')}</button>
            ${deps.roomSession.available() ? '<button id="btn-coop">双人联机</button>' : ''}
          </nav>
        </div>
        <div id="modal"></div>
      </div>`;
    NoticeBadges.refresh(app);
    // 事件委托：标题按钮（防首次渲染/重渲染丢绑定）
    app.onclick = (e) => {
      const btn = e.target && e.target.closest ? e.target.closest('button') : null;
      if (!btn) return;
      if (btn.id === 'btn-new') {
        AudioFX.init();
        directStart=firstVisit();
        if(directStart)showIdentity();else showJourneySelect();
      }
      else if (btn.id === 'btn-load') {
        AudioFX.init();
        if (Game.load()) {
          // 上一局已经死了（生命归零 / 带着死亡记录）：别直接放进营地，
          // 先把结局画面弹出来——复活要花 50 魂点，吃口药复活是不算数的（作者 2026-09-19）
          const s0 = Game.S();
          begin();
        } else showModal('overlay', {
          title:'无法继续旅程',
          text:'当前进度未能读取。可以查看本机备份，或导入之前保存的备份。',
          choices:[
            {label:'查看本机备份',ok:()=>showModal('rescue')},
            {label:'导入存档',ok:()=>showModal('codex',{mode:'import'})},
            {label:'关闭'}
          ]
        });
      }
      else if (btn.id === 'btn-coop') { AudioFX.init(); showModal('roomLobby'); }
      else if (btn.id === 'btn-meta') { AudioFX.init(); showModal('heirloom'); }
      else if (btn.id === 'btn-bak') { AudioFX.init(); showModal('backup'); }
      else if (btn.id === 'btn-set') { AudioFX.init(); showModal('savemenu'); }
    };
/* PC_DEV_ONLY_START */
    // 隐藏开发者模式：连点"章"×4 → 输密码
    let devClicks = 0;
    app.querySelectorAll('.tt').forEach(sp => sp.onclick = () => {
      if (sp.dataset.ch !== '章') return;
      devClicks++;
      if (devClicks >= 4) { devClicks = 0; showModal('devpw'); }
    });
/* PC_DEV_ONLY_END */
    // 现实 10 秒 = 游戏 1 分钟（紧迫感）；待机超过 10 分钟则暂停时间流逝（防挂机挂死）
    if (!window.__guyuLifecycleBound) {
    window.__guyuLifecycleBound = true;
    let lastActive = Date.now();
    const markActive = (e) => { if (e && e.isTrusted === false) return; lastActive = Date.now(); };
    ['pointerdown','touchstart','keydown','scroll'].forEach(ev => document.addEventListener(ev, markActive, { passive: true }));
    setInterval(()=>{
      if (document.getElementById('top-day') && !document.hidden && deps.roomSession.active()) Game.advanceRoomClock();
    },250);
    setInterval(() => {
      if (deps.roomSession.active()) return;
      const stg = Game.S();
      if (!stg || document.querySelector('.pc-keyboard[open]') || !document.getElementById('top-day') || document.hidden || deps.uiBusy || deps.traveling || stg.ending || stg.death) return;
      if (Date.now() - lastActive > 10 * 60 * 1000) return;   // 待机超 10 分钟 → 时间暂停
      Game.timePass(1);
    }, 10000);
    // 离开/切后台/刷新时自动存盘（防止 iPad/移动端刷新丢档）
    const autoSave = () => { try { const s = Game.S(); if (s && !s.ending && !s.death) {const saved=Game.save();if(saved.ok&&!deps.roomSession?.active())window.GuyuSaveBridge?.flush();} } catch(e){} };
    window.addEventListener('pagehide', autoSave);
    window.addEventListener('beforeunload', autoSave);
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') autoSave(); });
    // ---- 存档加固（玩家反馈"退后台回来存档没了"）----
    // ① 每 20 秒兜底自动存一次：手机上被系统直接杀掉页面时，pagehide 不一定来得及跑
    if (!window.__guyuAutoSaveTimer) {
      window.__guyuAutoSaveTimer = setInterval(() => {
        const s = Game.S();
        if (!s || s.ending || s.death) return;
        if (!s._dirty && !Game.hasSaveFailure()) {if(Game.cloudStatus().pendingLocal)window.GuyuSaveBridge?.flush();return;}
        Game.saveAndFlush();
      }, 20000);
    }
    // ② 从后台/bfcache 回来时，如果别的标签页写过更新的存档，就用那份重新同步，避免拿旧进度覆盖
    window.addEventListener('pageshow', (e) => {
      const s = Game.S();
      if (!s || (!e.persisted && !s._dirty)) return;
      if (Game.saveRev() > (s._rev || 0)) {
        if (s._dirty) { Game.save(); return; } // 触发冲突提示，保留本页尚未保存的改动
        try { if (Game.load()) { render(); addLog('检测到另一处有更新的进度，已为你同步。', 'sys'); } } catch (err) {}
      }
    });
    } // 生命周期监听和计时器整页只注册一次
    AudioFX.setScene('title');
  }

function journeyBlocked(reason) {
    showModal('overlay',{title:'无法开始旅程',text:reason,choices:[{label:'返回'}]});
  }

function protectProgress(label,action){
    // 备份槽和自动存档独立。读取备份也会替换当前旅程。
    if(!Game.hasSave()){action();return;}
    const en=Locale.current()==='en';
    let day;
    try{day=Game.scanLocalSaves().find(s=>s.src==='main')?.day;}catch{ /* 仍需确认 */ }
    const msg=en?`Replace your current autosave${day?' (Day '+day+')':''}? Manual backups will be kept.`:
      `这会覆盖${day?'第 '+day+' 天':'当前旅程'}的自动存档。手动备份会保留。要继续吗？`;
    askConfirm(msg,action,label);
  }

function showJourneySelect() {
    directStart=false;
    const app = $('#app');
    const slots = Game.slotList();
    const startFresh = () => protectProgress(Locale.current()==='en'?'New journey':'开始新旅程',showIdentity);
    const allFull = slots.slice(0,Game.extraSlotUnlocked()?4:3).every(Boolean);
    const bp = Game.backupPoints();
    let html = `<div id="select-screen"><div class="select-title">开始新的旅程 <span style="font-weight:400;font-size:13px;letter-spacing:0.02em">｜ 备份点：${bp} <button class="mini-btn" data-titlebuybp="1">＋</button></span></div>
      <div class="identity-list">`;
    for (let i = 0; i < 4; i++) {
      const s = slots[i];
      if (i === 3 && !Game.extraSlotUnlocked()) {
        html += '<button class="identity" data-slot="3"><b>备份槽 4 · 未解锁</b><span>100 魂点永久解锁</span></button>';
        continue;
      }
      html += `<button class="identity" data-slot="${i}"><b>备份槽 ${i + 1}${s ? ` · 第${s.day}天` : ' · 空白'}</b><span>${s ? `第 ${s.day} 天${s.settled ? '（已结算）' : ''} · 点击从此处继续` : '空白 · 点击开始新游戏'}</span></button>`;
    }
    html += `</div><button id="sel-back">返回</button><div id="modal"></div></div>`;
    deps.dom.dispose(app);app.innerHTML = html;
    app.querySelectorAll('.identity').forEach(b => b.onclick = () => {
      const i = +b.dataset.slot;
      if (i === 3 && !Game.extraSlotUnlocked()) { showModal('buyslot'); return; }
      const s = Game.slotList()[i];
      if(s){
        protectProgress(Locale.current()==='en'?'Load backup':'载入备份',()=>{
          const r=Game.loadSlot(i);
          if(r.ok)begin();else journeyBlocked(r.reason);
        });
      }else startFresh();
    });
    app.querySelectorAll('[data-titlebuybp]').forEach(b => b.onclick = () => showModal('buybp'));
    $('#sel-back').onclick = showTitle;
    PCJourney.decorate('slots',deps.lastIdentity,portraitPath,allFull?startFresh:null);
  }

function showIdentity() {
    const app = $('#app');
    const grip0 = document.getElementById('log-grip');   // 同上：选择身份页也不该出现它
    if (grip0) grip0.style.display = 'none';
    let html = `<div id="select-screen" class="profile-select"><div class="select-title">选择身份${directStart&&!Game.metaState().soul?'':` <small>魂点 ${Game.metaState().soul || 0}</small>`}</div><div class="identity-list identity-profiles">`;
    for (const [id, idn] of Object.entries(IDENTITIES).sort(([a],[b])=>Number(['trainer','beekeeper'].includes(a))-Number(['trainer','beekeeper'].includes(b)))) {
      // 立绘卡面：受皮肤包控制（"彩绘卡面"皮肤会整套换掉），缺图自动回退到默认立绘
      const locked=!Game.identityUnlocked(id);
      html += `<button class="identity identity-profile" data-id="${id}">
        <span class="id-card"><img src="${portraitPath(id)}" alt="" onerror="__portraitFail(this,'${id}')"><b class="art-caption">${idn.name}</b></span>
        <span class="id-body"><span class="id-desc">${idn.desc}</span>${locked?'<span class="id-lock">100 魂点永久解锁</span>':''}</span>
      </button>`;
    }
    html += `</div><button id="sel-back">返回</button><div id="modal"></div></div>`;
    deps.dom.dispose(app);app.innerHTML = html;
    app.querySelectorAll('.identity').forEach(b => b.onclick = () => {
      const id=b.dataset.id;
      if (!Game.identityUnlocked(id)) {
        askConfirm(`花费 100 魂点永久解锁${IDENTITIES[id].name}？当前魂点 ${Game.metaState().soul || 0}。`,()=>{
          const r=Game.unlockIdentity(id);centerToast(r.ok?'角色已永久解锁':r.reason);showIdentity();
        },'解锁角色');return;
      }
      deps.lastIdentity = id; try { localStorage.setItem('guyuyizhang_identity', deps.lastIdentity); } catch (e) {} showDifficulty();
    });
    $('#sel-back').onclick = directStart ? showTitle : showJourneySelect;
    PCJourney.decorate('identity',deps.lastIdentity,portraitPath);
  }

function showDifficulty() {
    const app = $('#app');
    const recommend=Locale.current()==='en'?'Recommended':'新手推荐';
    let html = `<div id="select-screen" class="difficulty-select">
      <div class="select-title">选择难度</div><div class="identity-list">`;
    for (const [id, d] of Object.entries(DIFFICULTIES)) {
      if (id === 'dev' && !Game.devEnabled()) continue;
      const unlocked=Game.difficultyUnlocked(id);
      const tag=!unlocked?'用幸存者通关后解锁':d.recommend?recommend:'';
      html += `<button class="identity difficulty-${id}" data-id="${id}" ${unlocked?'':'disabled'}><span class="id-body">
        <b>${d.name}${tag?'<i class="mode-tag"'+(unlocked?' data-no-translate':'')+'>'+tag+'</i>':''}</b>
        <span class="mode-copy">${d.desc}</span></span></button>`;
    }
    html += `</div><button id="sel-back">返回</button><div id="modal"></div></div>`;
    deps.dom.dispose(app);app.innerHTML = html;
    // 开场分镜只在"真人点了难度"时播：程序化 click（探针/自动化，isTrusted === false）自动跳过，
    // 免得每次截图/回归都要先手动关掉分镜。探针想看分镜就设 window.__guyuForceComic = 1。
    app.querySelectorAll('.identity').forEach(b => b.onclick = (e) => {
      deps.lastDifficulty = b.dataset.id;
      try { localStorage.setItem('guyuyizhang_difficulty', deps.lastDifficulty); } catch (err) {}
      // 选择身份期间另一标签页可能刚写下进度。
      if(directStart&&!firstVisit()){showJourneySelect();return;}
      const result=Game.newGame(deps.lastIdentity,deps.lastDifficulty);
      if(result && result.ok===false) return journeyBlocked(result.reason);
      deps.freshRun = (e && e.isTrusted === false) ? !!window.__guyuForceComic : true;
      begin();
    });
    $('#sel-back').onclick = showIdentity;
    PCJourney.decorate('difficulty',deps.lastIdentity,portraitPath);
  }

    return Object.freeze({rememberIdentity,showTitle,showJourneySelect,showIdentity,showDifficulty,enterCoop});
  }
  return Object.freeze({create});
})();
