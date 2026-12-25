/* hud：只读游戏查询并发送操作，拥有本功能的视图实现。 */
const HudView = (() => {
  function create(deps) {
    const $=(...args)=>deps.$(...args);
    const el=(...args)=>deps.el(...args);
    const S=(...args)=>deps.S(...args);
    const esc=(...args)=>deps.esc(...args);
    const bindPress=(...args)=>deps.bindPress(...args);
    const fitStage=(...args)=>deps.fitStage(...args);
    const showBuffInfo=(...args)=>deps.showBuffInfo(...args);
    const wideBar=globalThis.matchMedia?.('(min-width: 900px)');
    wideBar?.addEventListener?.('change',()=>{
      if (S() && $('#topbar')) renderTopbar();
    });
function applyLogMode() {
    const l = $('#log');
    document.body.classList.toggle('log-hidden', deps.logMode === 'hidden');
    document.body.classList.toggle('log-fade', deps.logMode === 'fade');
    try { document.body.classList.toggle('log-font-small',localStorage.getItem('guyuyizhang_logfont')==='small'); } catch (_) {}
    if (!l) return;
    l.style.display = (deps.logMode === 'hidden') ? 'none' : '';
    clearTimeout(deps.logFadeTimer);
    l.classList.remove('dim');
    if (deps.logMode === 'fade') deps.logFadeTimer = setTimeout(() => l.classList.add('dim'), 3000);
    alignLogGrip();
  }

function setLogMode(m) {
    deps.logMode = ['always', 'fade', 'hidden'].includes(m) ? m : 'always';
    try { localStorage.setItem('guyuyizhang_logmode', deps.logMode); } catch (e) {}
    applyLogMode();
  }

function setShowObjective(on) {
    deps.showObjective = !!on;
    try { localStorage.setItem('guyuyizhang_obj', deps.showObjective ? '1' : '0'); } catch (e) {}
    renderObjective();
  }

function logWidthFor(w) {
    const mobile=w<900;
    const base=(deps.LOG_WIDTHS[deps.logSize] || 250)*(mobile?.62:1);
    return Math.round(Math.min(w*(mobile?.32:.5),Math.max(mobile?64:(deps.logSize==='tiny'?88:150),Math.min(380,base))));
  }

function setLogSize(s) {
    deps.logSize = deps.LOG_WIDTHS[s] ? s : 'mid';
    document.body.classList.toggle('log-tiny',deps.logSize==='tiny');
    try { localStorage.setItem('guyuyizhang_logw', deps.logSize); } catch (e) {}
    fitStage();
  }

function applyLogCollapse() {
    document.body.classList.toggle('log-collapsed', deps.logCollapsed);
    const g = document.getElementById('log-grip');
    if (g) { g.textContent = deps.logCollapsed ? '▶' : '◀'; g.title = deps.logCollapsed ? '展开日志栏' : '收起日志栏'; }
  }

function bindLogCollapseBtn() {
    if (document.getElementById('log-grip')) return;
    const b = el('button', '', '◀');
    b.id = 'log-grip';
    b.onclick = () => {
      deps.logCollapsed = !deps.logCollapsed;
      try { localStorage.setItem('guyuyizhang_logcollapse', deps.logCollapsed ? '1' : '0'); } catch (e) {}
      applyLogCollapse(); applyLogMode();
    };
    document.body.appendChild(b);
    applyLogCollapse();
  }

function alignLogGrip(rect = $('#main')?.getBoundingClientRect()) {
    const grip = $('#log-grip');
    if (!grip) return;
    grip.style.display = rect && deps.logMode !== 'hidden' ? 'flex' : 'none';
    if (rect) {
      grip.style.left = Math.round(rect.left + 4) + 'px';
      grip.style.top = Math.round(rect.top + 5) + 'px';
    }
  }

function renderObjective() {
    const o = $('#objective');
    if (!o) return;
    const st = S();
    // 主动钉住的配方随旅程显示，取消或制作完成后恢复营地目标偏好。
    const goal=st && Game.craftGoal();
    o.classList.toggle('recipe-goal',!!goal);
    if(goal){
      const missing=Object.entries(goal.missing), count=missing.length;
      const parts=missing.map(([id,n])=>ITEMS[id].name+'×'+n);
      const detail=count?'还缺 '+parts.join(' · '):Object.keys(goal.stored).length?'材料在仓库':goal.ready?'可以制作':'材料已齐';
      const short=count>2?'还缺 '+parts.slice(0,2).join(' · ')+' +'+(count-2):detail;
      deps.dom.html(o,'<button type="button" data-open-goal title="'+esc(detail)+'"><b>⚑ '+esc(goal.name)+'</b><span>'+esc(short)+'</span></button><button type="button" data-clear-goal aria-label="取消追踪">×</button>',fragment=>{
        fragment.querySelector('[data-open-goal]').onclick=()=>deps.openRecipe(Game.craftGoal());
        fragment.querySelector('[data-clear-goal]').onclick=()=>Game.trackRecipe(null);
      });
      return;
    }
    // 只在营地显示当前目标；设置里可以整个关掉（作者 2026-09-19）
    if (!st || st.scene !== 'camp' || !deps.showObjective) { deps.dom.html(o,''); return; }
    const obj = Game.currentObjective(deps.objectiveTrack);
    deps.dom.html(o,obj ? `<span class="obj-mark">◈</span> 当前目标：${esc(obj)}` : '');
  }

function healthInfo(st) {
    const status=st.statuses.infection?'伤口已感染，草药膏可以治疗。':'健康低于 40 持续 6 小时后，有感染风险。';
    return [Game.healthValue()+'/100',status,'简易药膏恢复 20 健康，草药膏恢复 5 健康和 5 生命。','绷带能止血，但不会恢复健康。'].join('\n');
  }
  function conditions(st,weather) {
    const text=[];
    if (st.flags?.xiaoman) text.push('小满帮忙 · 日常采集的材料、食物和饮水多 10%，夜袭时会叫醒你。');
    if(st.scene==='atlantis') return text;
    const season=Game.seasonInfo();
    if (season.gatherMul && season.gatherMul!==1) text.push(season.name+'季 · 采集产量 ×'+Math.round(season.gatherMul*100)+'%');
    if (st.scene==='camp' && st.companions?.dog?.joined) {
      text.push(CompanionCare.keepsWatch(st)?'豁耳犬守营 · 夜袭率降低 2 个百分点，失守最多损失一类物资。':'豁耳犬需要休养 · 处理伤口，保持饱食、健康和活力至少 20。');
    }
    if(weather.block?.length) text.push(weather.name+' · 暂时无法前往'+weather.block.map(id=>Game.sceneOf(id)?.name).filter(Boolean).join('、'));
    if(weather.travelMul>1) text.push(weather.name+' · 赶路耗时增加 '+Math.round((weather.travelMul-1)*100)+'%');
    if(st.weather==='fog') text.push('路上花的时间越长，体力消耗可能越高。');
    if(weather.eff<1) text.push('部分采集点产量降至 '+Math.round(weather.eff*100)+'%');
    if(['rain','storm'].includes(st.weather)) text.push('今天的雨让作物多长了一天。');
    return text;
  }

function renderTopbar() {
    const st = S();
    const w = WEATHER[st.weather].name;
    const se = Game.seasonInfo();
    NightBook.anchor(st.difficulty==='nightmare'?Game.nightmareInfo():{active:false});
    deps.dom.text($('#top-day'),`第 ${st.day} 天`);
    // 冻结期间在时间前标个 ⏸：让玩家知道"不是卡住了，是看面板时时间停住了"
    deps.dom.text($('#top-time'),(!CoopSession.active() && Game.timeFrozen && Game.timeFrozen() ? '⏸ ' : '') + Game.fmtTime());
    deps.dom.text($('#top-season'),`${se.name}季`);
    deps.dom.text($('#top-weather-icon'), WEATHER[st.weather].glyph || '');
    deps.dom.text($('#top-weather-name'), w);
    $('#top-weather').title = w;
    deps.dom.text($('#top-temperature'),`${Game.weatherTemperature()}℃`);
    const bars = { health: Game.healthValue(), hp: deps.battleFrameHp ?? st.stats.hp, stamina: st.stats.stamina, hunger: st.stats.hunger, thirst: st.stats.thirst, spirit: st.stats.spirit };
    const mSt = Game.maxStam();
    for (const k in bars) {
      const fill = $(`#bar-${k}`);
      if (fill) fill.style.width = (k === 'stamina' ? (bars[k] / mSt) : k === 'hp' ? (bars[k] / Game.hpMax()) : bars[k] / 100) * 100 + '%';
      const control = $(`[data-stat-info="${k}"]`);
      if (control) control.onclick = () => {
        const details = {
          hp: ['生命', '生命耗尽时会倒下。'],
          stamina: ['体力', '移动、采集和制造会消耗体力，休息可以恢复。'],
          hunger: ['饱食', '进食可以恢复饱食。长期饥饿会损害生命。'],
          thirst: ['水分', '饮水可以补充水分。缺水会损害生命。'],
          spirit: ['精神', '精神低落会降低体力上限，严重时还会拖慢采集。'],
          health: ['健康']
        };
        const [name, description] = details[k];
        const max = k === 'hp' ? Game.hpMax() : k === 'stamina' ? mSt : 100;
        showBuffInfo(name, k==='health'?healthInfo(st):`${Math.round(bars[k])}/${max}。 ${description}`);
      };
      const num = $(`#num-${k}`);
      if (num) deps.dom.text(num,k === 'hp' ? `${Math.round(bars[k])}/${Game.hpMax()}` : Math.round(bars[k]));
      // 饱食 / 水分 / 生命 严格 <30 → 变红（数值与进度条都变红）；恢复 ≥30 自动复原。两套皮肤都可读。
      const low = (k === 'hunger' || k === 'thirst' || k === 'hp') && bars[k] < 30 || k==='health' && bars[k]<40;
      if (fill) { fill.classList.toggle('bar-low', low); if (fill.parentElement) fill.parentElement.classList.toggle('low-border', low); }
      if (num) num.classList.toggle('num-low', low);
    }
    const capEl = $('#cap');
    if (capEl) {
      const over = Game.capUsed() > Game.capacity();
      deps.dom.text($('#cap-value'), `${Game.capUsed()}/${Game.capacity()}`);
      deps.dom.text($('#cap-warning'), over ? ' ⚠' : '');
      capEl.classList.toggle('num-low', over);
      capEl.title = over ? `带了过多的物品，移动体力消耗增加${Game.loadPenalty().percent}%。物品仍保留，可存入仓库或丢弃以减轻负重。` : '';
    }
    const mcnt = $('#mail-count'); if (mcnt) deps.dom.text(mcnt,(Game.mailboxCount() > 0 ? Game.mailboxCount() : ''));
    // 状态徽标
    const sts = [];
    if (st.statuses.bleed) sts.push('流血');
    if (st.statuses.poison) sts.push('中毒');
    sts.push(`健康：${Game.healthValue()}/100`);
    if(st.statuses.infection)sts.push(st.statuses.infection>=2?'感染恶化：每小时-4生命':'感染：每小时-2生命');
    const temp = Game.temperatureInfo();
    sts.push(`温度：${temp.state === 'cold' ? '寒冷' : temp.state === 'heat' ? '炎热' : '适宜'}${temp.state !== 'normal' && temp.grace ? `（缓冲 ${temp.grace} 分）` : ''}`);
    if (st.statuses.fear) sts.push('恐惧');
    // 水下：不穿潜水服（水压 -6/小时）/ 没有氧气来源（缺氧 -3/小时）。
    // 这两条每小时真掉血，但以前**根本不在徽标列表里**，加上窄屏整条被 CSS 隐藏，
    // 玩家在海底就是"看着血往下掉、不知道为什么"（作者 2026-09-23 反馈）。现算，换装立刻消失。
    const dw = Game.diveWarn ? Game.diveWarn() : null;
    if (dw && dw.pressure) sts.push('水压：没穿潜水服，每小时-6生命');
    if (dw && dw.o2) sts.push('缺氧：每小时-3生命');
    // 精神低落会压低体力上限（蓝牛的代价就体现在这里）
    if (st.stats.spirit < 20) sts.push('精神恍惚：体力上限-20%、采集耗时+10%');
    else if (st.stats.spirit < 50) sts.push('精神低落：体力上限-10%');
    if((st.statuses.nauseaUntil || 0)>(st.tick||0)) sts.push(`反胃：体耗+50%（${Math.ceil((st.statuses.nauseaUntil-st.tick)/60)}小时）`);
    for(const b of Game.activeBuffs()) sts.push(`${b.name}+${b.stat==='accuracy'?Math.round(b.value*100)+'%':b.value}（${b.minutes}分）`);
    const tempHint = temp.state === 'normal' ? '体温舒适' : temp.grace ? `还有 ${temp.grace} 分钟换衣缓冲` : `命中 -10 个百分点，每小时 -${temp.state === 'cold' ? 5 : 3} 生命`;
    const brief={流血:'每小时失去5生命，并降低健康。止血绷带可以止血。',中毒:'每小时失去3生命，并降低健康。解毒剂可以解毒。',恐惧:'降低命中。持续恐惧会降低健康，防御可抵挡梦魇恐吓。'};
    const badges=sts.map(full=>{let name=full.split('：')[0].split('+')[0],text=full;if(full.startsWith('温度：')){name=temp.state==='cold'?'寒冷':temp.state==='heat'?'炎热':'适宜';text=tempHint;}if(brief[name])text=brief[name];return {name,text,danger:/流血|中毒|寒冷|炎热|恐惧|水压|缺氧|精神|反胃|感染/.test(name)};});
    const visible=badges.slice().sort((a,b)=>Number(b.danger)-Number(a.danger)).slice(0,(wideBar?.matches ?? window.innerWidth>=900)?2:1);
    deps.dom.html($('#status-badges'),visible.map((b,i)=>`<button type="button" class="badge ${b.danger?'danger':''}" data-buff-info="${i}">${esc(b.name)}</button>`).join('')+'<button type="button" class="badge" data-buff-info="all">状态</button>');
    $('#status-badges').querySelectorAll('[data-buff-info]').forEach(b=>bindPress(b,()=>{
      deps.modalOpenedAt=Date.now();
      if (visible[b.dataset.buffInfo]?.name==='健康') return showBuffInfo('健康',healthInfo(st));
      const details=badges.filter(v=>v.name!=='健康')
        .map(v=>v.name==='适宜'||v.text.startsWith(v.name)?v.text:v.name+'：'+v.text);
      if (Game.healthValue()<40 || st.statuses.infection) details.push('健康 · '+healthInfo(st));
      showBuffInfo('当前状态',details.concat(conditions(st,WEATHER[st.weather])).join('\n'));
    }));

  }
    return Object.freeze({applyLogMode,setLogMode,setShowObjective,logWidthFor,setLogSize,applyLogCollapse,bindLogCollapseBtn,alignLogGrip,renderObjective,renderTopbar});
  }
  return Object.freeze({create});
})();
