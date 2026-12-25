/* startup：只读游戏查询并发送操作，拥有本功能的视图实现。 */
const StartupView = (() => {
  function create(deps) {
    const $=(...args)=>deps.$(...args);
    let bottomNav=true;
    try { bottomNav=localStorage.getItem('guyuyizhang_bottom_nav')!=='0'; } catch {}
    function applyNav(){
      if(!$('#nav-tools'))return;
      $('#nav-tools').classList.toggle('bottom-nav',bottomNav);
      setNavOpen(false);
    }
    function setBottomNav(value){
      bottomNav=value;
      try{localStorage.setItem('guyuyizhang_bottom_nav',value?'1':'0');}
      catch{centerToast('本次生效，设备未能记住设置。');}
      applyNav();
    }
    const centerToast=(...args)=>deps.centerToast(...args);
    const addLog=(...args)=>deps.addLog(...args);
    const replayLog=(...args)=>deps.replayLog(...args);
    const applySkin=(...args)=>deps.applySkin(...args);
    const applyLogMode=(...args)=>deps.applyLogMode(...args);
    const render=(...args)=>deps.render(...args);
    const withAnimation=(...args)=>deps.withAnimation(...args);
    const restoreCombatView=(...args)=>deps.restoreCombatView(...args);
    const showModal=(...args)=>deps.showModal(...args);
    const closeModal=(...args)=>deps.closeModal(...args);
    const tutAfterBag=(...args)=>deps.tutAfterBag(...args);
    const showEnding=(...args)=>deps.showEnding(...args);
    const rememberIdentity=(...args)=>deps.rememberIdentity(...args);
    const showTitle=(...args)=>deps.showTitle(...args);
function begin() {
    document.body.classList.remove('modal-open');
    const app = $('#app');
    deps.roomView = false;
    rememberIdentity();   // 记下本局的身份/难度，重开时沿用
    deps.dom.dispose(app);app.innerHTML = `
      <div id="topbar">
        <!-- ⚠️ 邮箱按钮必须是顶栏最后一个、且不被裁掉：以前它排在状态条后面，窄屏下状态条把它挤到
             右边又被顶栏的 overflow:hidden 裁掉，看起来像"跑到格子栏右边"。
             现在拆成两层：状态区是 flex:1 且自身可横向滚动，邮箱 flex:none 永远钉在最右。 -->
        <div id="topstats">
        <span id="top-day">第 1 天</span>
        <button type="button" id="top-watch" hidden aria-label="守夜手记" aria-haspopup="dialog"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M1.5 12Q12 0 22.5 12Q12 24 1.5 12Z"/><circle cx="12" cy="12" r="3"/><path d="M12 4V1M6 6 4 3M18 6l2-3"/></svg><b></b></button>
        <span id="top-time">08:00</span>
        <span id="top-season">春季</span>
        <span id="top-weather"><span id="top-weather-icon" aria-hidden="true">☀</span> <span id="top-weather-name">晴</span></span>
        <span id="top-temperature" class="top-temp" title="当前天气气温；所在地点的环境温度见装备·属性">20℃</span>
        <button type="button" class="stat" data-stat-info="hp" aria-label="生命"><span class="stat-name" aria-hidden="true"><svg viewBox="0 0 16 16"><path fill="currentColor" d="M8 14.2 2.1 8.5A3.8 3.8 0 0 1 8 3.8a3.8 3.8 0 0 1 5.9 4.7Z"/></svg></span><span class="stat-bar"><span id="bar-hp" class="stat-fill hp"></span></span><span class="stat-num" id="num-hp"></span></button>
        <button type="button" class="stat" data-stat-info="stamina" aria-label="体力"><span class="stat-name" aria-hidden="true"><svg viewBox="0 0 16 16"><path fill="currentColor" d="M9.5 1 2.8 9H7l-.8 6 7-8.3H9Z"/></svg></span><span class="stat-bar"><span id="bar-stamina" class="stat-fill st"></span></span><span class="stat-num" id="num-stamina">100</span></button>
        <button type="button" class="stat" data-stat-info="hunger" aria-label="饱食"><span class="stat-name" aria-hidden="true"><svg viewBox="0 0 16 16"><path fill="currentColor" d="M1 7h14a6.5 6.5 0 0 1-5 6.1V15H6v-1.9A6.5 6.5 0 0 1 1 7Z"/><path d="M4 5c1.8-1.5-.7-2 1-3.5M8 5c1.8-1.5-.7-2 1-3.5M12 5c1.8-1.5-.7-2 1-3.5" fill="none" stroke="currentColor" stroke-linecap="round"/></svg></span><span class="stat-bar"><span id="bar-hunger" class="stat-fill hu"></span></span><span class="stat-num" id="num-hunger">100</span></button>
        <button type="button" class="stat" data-stat-info="thirst" aria-label="水分"><span class="stat-name" aria-hidden="true"><svg viewBox="0 0 16 16"><path fill="currentColor" d="M8 1C6.5 4 2.5 7.3 2.5 10.3a5.5 5.5 0 0 0 11 0C13.5 7.3 9.5 4 8 1Z"/></svg></span><span class="stat-bar"><span id="bar-thirst" class="stat-fill th"></span></span><span class="stat-num" id="num-thirst">100</span></button>
        <button type="button" class="stat" data-stat-info="spirit" aria-label="精神"><span class="stat-name" aria-hidden="true"><svg viewBox="0 0 16 16"><path fill="currentColor" d="M8 1.2 9.7 5.8 14.4 8 9.7 10.2 8 14.8l-1.7-4.6L1.6 8l4.7-2.2Z"/><path stroke="currentColor" stroke-linecap="round" d="m2.5 2.5 1 1m9 9 1 1m-1-10 1-1m-10 10-1 1"/></svg></span><span class="stat-bar"><span id="bar-spirit" class="stat-fill sp"></span></span><span class="stat-num" id="num-spirit">100</span></button>
        <button type="button" class="stat" data-stat-info="health" aria-label="健康"><span class="stat-name" aria-hidden="true"><svg viewBox="0 0 16 16"><path fill="currentColor" d="M6 1.5h4V6h4.5v4H10v4.5H6V10H1.5V6H6Z"/></svg></span><span class="stat-bar"><span id="bar-health" class="stat-fill st"></span></span><span class="stat-num" id="num-health">100</span></button>
        <span id="cap"><span id="cap-value">0/23</span> <span id="cap-unit">格</span><span id="cap-warning"></span></span>
        </div>
        <div id="status-badges" aria-live="polite"></div>
      </div>
      <div id="main"></div>
      <div id="log"><div id="logbody"></div></div>
      <div id="objective"></div>
      <div id="hud-bottomright">
        <div id="scene-actions"></div>
        <div id="rest-bar">
          <div id="map-caption"></div>
          <button id="btn-rest">休息 1 小时</button>
          <button id="btn-rest-h" aria-label="切换休息时长" title="切换休息时长"><svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5"><path d="m4 6 4 4 4-4"/></svg></button>
        </div>
      </div>
      <div id="nav-tools">
        <div id="nav-shade" hidden></div>
        <button id="nav-toggle" type="button" aria-controls="nav" aria-expanded="false" aria-label="快捷导航" title="快捷导航">
          <svg viewBox="0 0 40 40" aria-hidden="true" fill="none" stroke="currentColor" stroke-linejoin="round">
            <circle cx="20" cy="20" r="16" opacity=".7"/><circle cx="20" cy="20" r="12.6" opacity=".5" stroke-dasharray="1 3.95"/>
            <path d="M20 1v6M20 33v6M1 20h6m26 0h6M7 7l4 4m18 18 4 4M7 33l4-4M29 11l4-4"/>
            <g class="needle"><path d="m20 3 4 13 10 4-10 4-4 13-4-13-10-4 10-4Z" fill="#26271f"/><path d="m20 3 4 13-4 4V3Zm0 17-4 4 4 13Zm0 0 4 4 10-4Zm0 0-4-4-10 4Z" fill="currentColor" stroke="none"/><circle cx="20" cy="20" r="2.2" fill="#eac881"/></g>
          </svg>${NoticeBadges.dot('menu')}
        </button>
        <div id="nav" hidden>
        <button data-nav="map"><svg class="nav-icon" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path class="nav-map-glyph" d="m1.5 4 4-2 5 2 4-2v10l-4 2-5-2-4 2zM5.5 2v10m5-8v10"/><path class="nav-back-glyph" d="m6 4-4 4 4 4M2 8h12"/></svg><span class="nav-label">地图</span></button>
        <button data-nav="craft"><svg class="nav-icon" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round" aria-hidden="true"><path d="m2 3 4-1 3 2 3-.5 2 2-3 3-2-2-5 7-2-2 5-7-3 .5z"/></svg>制造</button>
        <button data-nav="equip"><svg class="nav-icon" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="m13.5 2.5-1 4L6 12l-2-2 5.5-6.5zM3 9l4 4m-4 0 2-2m-3 3 1-1"/></svg>装备</button>
        <button data-nav="inv"><svg class="nav-icon" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round" aria-hidden="true"><path d="M6 4V2h4v2m-7 4a4 4 0 0 1 4-4h2a4 4 0 0 1 4 4v5.5H3zM5.5 11h5m-5-3h5"/></svg>背包</button>
        <button data-nav="save"><svg class="nav-icon" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" aria-hidden="true"><path d="M2.5 4h11m-11 4h11m-11 4h11"/></svg>菜单${NoticeBadges.dot('menu')}</button>
        </div>
      </div>
      <button id="scene-map" type="button" title="大地图" aria-label="大地图">
        <svg viewBox="0 0 28 28" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round">
          <path class="fold" d="m3 8 6-3 4 2M3 8v16l6-3 9 3 7-3v-9M9 5v16m9-4v7M23 8c0 3-4.5 7-4.5 7S14 11 14 8a4.5 4.5 0 0 1 9 0Z"/><circle class="fold" cx="18.5" cy="8" r="1" fill="currentColor"/>
          <path class="back" d="m10 6-7 7 7 7M4 13h12q8 0 8 9"/>
        </svg>
      </button>
      <div id="modal"></div>
      <div id="busy"></div>`;
    replayLog();      // 界面搭好就把存档里的日志历史补回来（开新局的第 1 条、读档前的记录都在这）
    deps.view = 'scene';
    const toggle=$('#nav-toggle'), nav=$('#nav');
    applyNav();
    toggle.onclick=()=>setNavOpen(nav.hidden);
    $('#nav-shade').onclick=()=>setNavOpen(false);
    $('#nav-tools').onkeydown=e=>{
      if(e.key==='Escape'&&!bottomNav&&!nav.hidden){e.preventDefault();setNavOpen(false);toggle.focus({preventScroll:true});}
    };
    $('#scene-map').onclick=()=>{
      if(restoreCombatView() || deps.uiBusy || deps.traveling) return;
      deps.roomView=false;
      deps.view=deps.view==='map'?'scene':'map';
      render();
    };
    const br = $('#btn-rest');
    const brh = $('#btn-rest-h');
    if (br) {
      br.textContent = '休息 ' + deps.restHours + ' 小时';
      br.onclick = () => { if (Game.S().stats.stamina >= Game.maxStam()) { addLog('体力充沛，不需要休息。', 'warn'); return; } withAnimation('rest', '休息 ' + deps.restHours + ' 小时', () => Game.rest(deps.restHours), 'rest',60*deps.restHours); };
    }
    if (brh) {
      brh.onclick = () => {   // 1 → 2 → 3 → 1 循环
        deps.restHours = (deps.restHours % 3) + 1;
        if (br) br.textContent = '休息 ' + deps.restHours + ' 小时';
        try { localStorage.setItem('guyuyizhang_rest', String(deps.restHours)); } catch (e) {}
        AudioFX.play('pickup');
      };
    }
    $('#top-watch').onclick=()=>{
      if(!Game.S()?.combat&&!deps.traveling&&!deps.uiBusy&&Game.nightmareInfo().active){setNavOpen(false);showModal('nightBook');}
    };
    const bm = $('#btn-mail'); if (bm) bm.onclick = () => { deps.mailTab = 'mail'; showModal('mailbox'); };
    // 主页右上角「攻略」（作者 2026-09-23）：打开全流程攻略弹窗
    const bg2 = $('#btn-guide'); if (bg2) bg2.onclick = () => showModal('guide');
    document.querySelectorAll('#nav [data-nav]').forEach(b => b.onclick = () => {
      if(restoreCombatView())return;
      setNavOpen(false);
      const n = b.dataset.nav;
      if (n === 'map') {
        closeModal();
        if (deps.roomView) deps.roomView = false;
        else deps.view = deps.view === 'map' ? 'scene' : 'map';
        render();
      }
      else if (n === 'inv') { tutAfterBag(); showModal('inv'); }
      else if (n === 'equip') { deps.equipTab = 'p1'; showModal('equip'); }
      else if (n === 'craft') showModal('craft');
      else if (n === 'save') showModal('savemenu');
    });
    // 点弹窗空白处 = 关闭（常规面板类；战斗/剧情选择除外）
    const modalEl = $('#modal');
    let backdropPressed = false;
    modalEl.addEventListener('pointerdown', e => { backdropPressed = e.target === modalEl; });
    modalEl.addEventListener('click', (e) => {
      if (e.target !== modalEl || (e.isTrusted && !backdropPressed)) return;
      backdropPressed = false;
      const k = deps.modal && deps.modal.kind;
      // 面板类都支持"点外面关闭"（战斗、剧情选择、结局、命名输入、掷骰子这种不能误关的除外）
      if (deps.panels.get(k).dismiss) deps.backModal();
    });
    // 移动端：不预加载全部大图，改为按需加载（切换场景时才读取对应图），降低内存与首屏压力
    render();
    const s0 = Game.S();
    if (s0 && s0.ending === 'D') { deps.freshRun=false;showEnding('D',s0.death || '你在上一局倒下了。',{restored:true, noRevive: !Game.reviveInfo().ok});return; }
    if (deps.freshRun) {
      deps.freshRun = false;
      const {opening, line} = StoryScenes;
      requestAnimationFrame(() => {
        if (Game.S() !== s0 || $('#modal') !== modalEl) return;
        showModal('overlay', {
          cinematic:opening,
          tint:s0.identity === 'linghui' ? 'linghui' : undefined,
          canLeave:true,
          leaveChoice:1,
          leaveLabel:line('直接上岸', 'Go ashore'),
          choices:[
            {label:line('上岸', 'Go ashore')},
            {label:line('直接上岸', 'Go ashore')},
          ],
        });
      });
    }
  }

function init() {
    applyLogMode();   // 开局先把上次选的日志显示方式套上
    // 标题页能画出来 = 启动成功（这一步以前漏了，导致"只开标题页"被算成崩溃）
    // 先恢复账号，再核对付费皮肤所有权；读取中不能把“尚未读到”当成未拥有。
    const finish = () => { Game.initializeStorage();applySkin();showTitle(); if (window.__guyuBoot) window.__guyuBoot.ready(); };
    const go = async () => {
      if (window.GUYU_CHANNEL==='taptap' || window.tap || /TapTap|tapfile/i.test((window.navigator?.userAgent || '')+' '+(window.location?.protocol || ''))) {
        document.documentElement.dataset.tapHost = '';
      }
      try{
        const bridge=window.GuyuSaveBridge;
        const [result] = await Promise.all([
          bridge ? bridge.initialize(Game.validSave) : {ok:true},
          Locale.ready()
        ]);
        if(result.conflict){
          if(!$('#modal')){const modal=document.createElement('div');modal.id='modal';$('#app').appendChild(modal);}
          if(window.__guyuBoot)window.__guyuBoot.ready();
          const c=result.conflict;
          const en=Locale.current?.()==='en';
          const source=c.kind==='device'?(en?'Device backup':'设备备份'):(en?'Cloud':'云端');
          const choose=which=>{try{bridge.choose(which);}catch(e){prompt(e.message);return;}finish();};
          const option=(key,name)=>{
            const day=c[key+'Day'],minute=c[key+'Minute'],hp=c[key+'Hp'];
            const soul=c[key+'Soul'],slots=c[key+'Slots'];
            let label=name;
            if(day){
              label+=en?' · Day '+day:' · 第'+day+'天';
              if(Number.isInteger(minute)&&minute>=0&&minute<1440){
                label+=' '+[Math.floor(minute/60),minute%60].map(n=>String(n).padStart(2,'0')).join(':');
              }
            }else label+=en?' · Account':' · 账号记录';
            const stats=day&&Number.isFinite(hp)?'HP '+Math.round(hp)+' · ':'';
            const hint=stats+(en?`${soul} souls · ${slots} backups`:`${soul} 魂点 · ${slots} 个备份`);
            return {label,hint,ok:()=>choose(key)};
          };
          const prompt=(error='')=>showModal('overlay',{
            title:en?'Choose your progress':'选择要继续的进度',
            text:(error?error+'\n\n':'')+(en?'Two saves differ. The other will stay in recovery.':'有两份不同的进度。另一份会留在恢复记录里。'),
            requiredChoice:true,choices:[
            option('local',en?'Local':'本机'),option('cloud',source),
            ...(error?[{label:en?'Diagnostics and export':'查看诊断与导出原始备份',ok:()=>window.__guyuBoot?.fail(error)}]:[])
          ]});prompt();return;
        }
        finish();
      }catch(e){
        const bridge=window.GuyuSaveBridge;
        // 仅在本地可读、没有待恢复的事务或冲突时进入正常标题页。
        // 本次会话关闭上传，下一次启动再核对；不会在标题页新建存档。
        if(e.offline&&bridge?.canContinueLocally?.()){
          try{await Locale.ready();bridge.continueLocally();finish();return;}
          catch(localError){e=localError;}
        }
        window.__guyuBoot?.fail(e.message||'启动未完成');
      }
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go);
    else go();
  }

function setHostSuspended(on) {
    Game.setHostSuspended(on);
    AudioFX.setHostSuspended(on);
    if (on && Game.S()) {const saved=Game.save();if(saved.ok&&!CoopSession.active())window.GuyuSaveBridge?.flush();return saved.ok;}
    return true;
  }

function setNavOpen(open) {
    open=open&&!bottomNav;
    $('#nav').hidden=!bottomNav&&!open;
    $('#nav-shade').hidden=!open;
    $('#nav-toggle').setAttribute('aria-expanded', String(open));
  }

function handleBack() {
    if (deps.uiBusy || deps.traveling || deps.roomBlocked()) return true;
    if (deps.modal || deps.battleView) { deps.backModal(); return true; }
    if (!bottomNav && $('#nav')?.hidden===false) { setNavOpen(false); return true; }
    if (deps.roomView) { deps.roomView = false; render(); return true; }
    if (deps.view === 'map' && Game.S()) { deps.view = 'scene'; render(); return true; }
    return false; // 由原生壳弹出保存并退出确认。
  }
    return Object.freeze({begin,init,setHostSuspended,handleBack,setBottomNav,get bottomNav(){return bottomNav;}});
  }
  return Object.freeze({create});
})();
