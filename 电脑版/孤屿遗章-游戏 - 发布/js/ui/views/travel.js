/* travel：只读游戏查询并发送操作，拥有本功能的视图实现。 */
const TravelView = (() => {
  function create(deps) {
    const $=(...args)=>deps.$(...args);
    const el=(...args)=>deps.el(...args);
    const S=(...args)=>deps.S(...args);
    const centerToast=(...args)=>deps.centerToast(...args);
    const addLog=(...args)=>deps.addLog(...args);
    const skinOn=(...args)=>deps.skinOn(...args);
    const atlantisVisualArrows=(...args)=>deps.atlantisVisualArrows(...args);
    const render=(...args)=>deps.render(...args);
    const showModal=(...args)=>deps.showModal(...args);
function diveGateThen(go, minutes) {
    const ck = Game.canTravel('atlantis');
    if (ck && ck.ok === false) { addLog(ck.reason, 'warn'); centerToast(ck.reason); return; }
    deps.warmDestination('atlantis', 'habitat');
    atlantisTravelAnim(go, minutes, minutes>0?'正在潜入深海…':undefined);
  }

function atlantisTravelAnim(cb, minutes, label='你穿过传送石，坠入深海的微光……') {
    if (deps.traveling) return;
    deps.traveling = true;
    const l = el('div', 'atl-portal', `<img src="assets/img/${skinOn('seasons')?'anim-colored':'anim-clean'}/atlantis_gate.png" onerror="this.onerror=null;this.src='assets/img/anim/atlantis_gate.png'"><div class="atl-portal-text">${Locale.text(label)}</div>`);
    document.body.appendChild(l);
    requestAnimationFrame(() => l.classList.add('show'));
    const finish=arrived=>{
      if (arrived) {try {AudioFX.motif('unlock');} catch (_) {}}
      l.classList.remove('show');
      setTimeout(()=>{l.remove();deps.traveling=false;if(arrived)cb?.();},450);
    };
    const action=minutes>0?CoopSession.scheduleAnimation('travel',3000,minutes):null;
    if (!action) {setTimeout(()=>finish(true),3000);return;}
    const step=now=>{
      const progress=action.progress(now);
      if (progress>=0 && progress<1) {requestAnimationFrame(step);return;}
      action.finish();
      finish(progress>=1);
    };
    requestAnimationFrame(step);
  }

function zoneTravelAnim(zid,minutes=0) {
    if (deps.traveling) return;
    const wrap = $('#scene-wrap'); if (!wrap) { Game.setZone(zid); return; }
    deps.traveling = true;
    deps.warmDestination(S().scene, zid);
    const layer = el('div', 'travel-layer', '<div class="travel-dot" style="left:50%;top:50%"></div>');
    layer.style.opacity = '0'; wrap.appendChild(layer);
    const animation=minutes>0 ? CoopSession.scheduleAnimation('travel',500,minutes) : null;
    let p = 0;
    const step = now => {
      p=animation ? animation.progress(now) : Math.min(1,p+.08);
      if (p>=0 && p<1) {
        layer.style.opacity=String(p);
        requestAnimationFrame(step);
      } else {
        animation?.finish();
        deps.traveling=false;
        layer.remove();
        if(p>=1) Game.setZone(zid);
      }
    };
    requestAnimationFrame(step);
  }

function startAtlantisTravel(zid) {
    if (deps.traveling) return;
    const st = S();
    const arrows = atlantisVisualArrows();
    const A = arrows[st.zone] || arrows.habitat;
    const B = arrows[zid];
    if (!B) { Game.setZone(zid); return; }
    if (st.zone === zid) { deps.view = 'scene'; render(); return; }
    // ⚠️ 这里必须读 Game.zoneSwimCost（和 setZone 结算用的是同一份公式）：
    //    以前界面自己抄了一遍、漏掉了推进器的减半 —— 玩家反馈"装上推进器显示不变、实际是变的"。
    const c = Game.zoneSwimCost(st.zone, zid);
    const t = c.time, ec = c.energy;
    if (st.stats.stamina < ec) { addLog('你太累了，游不动了。', 'warn'); deps.view = 'map'; render(); return; }
    const trail=CompanionView.trailHint(st,zid);
    showModal('overlay', { title:'前往 ' + (B.label || zid), text:`耗时 ${t} 分钟 · 消耗体力 ${ec}${c.thruster ? '（推进器已减半）' : ''}。`+(trail?'\n'+trail:''), choices:[
      { label:'前往', ok:() => {  animAtlantis(A, B, zid); } },
      { label:'取 消', ok:() => { deps.view = 'map'; render(); } },
    ]});
  }

function beginTravelFx() { document.body.classList.add('traveling'); }

function endTravelFx() { document.body.classList.remove('traveling'); }

function tipAnchor(inner, box, key, attr) {
    const sel = attr === 'zone' ? `[data-zone="${key}"]` : `[data-scene="${key}"]`;
    const el = inner.querySelector('.map-arrow' + sel);
    if (!el) return null;
    const g = el.querySelector('.arrow-glyph');
    if (!g) return null;
    const gr = g.getBoundingClientRect();
    const up = (g.textContent || '').indexOf('▲') >= 0;
    return { x: gr.left - box.left + gr.width / 2, y: (up ? gr.top : gr.bottom) - box.top };
  }

function animAtlantis(from, to, zid) {
    const origin = S().zone;
    animateMapRoute(origin || 'habitat', zid, from, to, 'zone',
      Game.zoneSwimCost(origin, zid).time, () => Game.setZone(zid));
  }

function animateMapRoute(fromKey, toKey, from, to, attr, minutes, arrive) {
    if (attr === 'zone') deps.warmDestination(S().scene, toKey);
    else deps.warmDestination(toKey);
    deps.traveling = true;
    deps.view = 'map';
    render();
    const inner = $('#map-arrows') || $('#map-wrap');
    if (!inner || !from || !to || ![from.x, from.y, to.x, to.y].every(Number.isFinite)) {
      deps.traveling = false;
      deps.view = 'scene';
      arrive();
      return;
    }
    const W = Math.max(10, inner.clientWidth), H = Math.max(10, inner.clientHeight);
    const box = inner.getBoundingClientRect();
    const {x:fx, y:fy} = tipAnchor(inner, box, fromKey, attr) || {x:from.x / 100 * W, y:from.y / 100 * H};
    const {x:tx, y:ty} = tipAnchor(inner, box, toKey, attr) || {x:to.x / 100 * W, y:to.y / 100 * H};
    const dist = Math.hypot(tx - fx, ty - fy);
    const durMs = Math.round(Math.min(3000, Math.max(500, dist / W * 3000)));
    beginTravelFx();
    const layer = makeTravelLayer(inner, W, H, fx, fy, tx, ty, fromKey, toKey, attr);
    // 陆路有脚步。海路与潜水由当地环境声接手。
    if (attr === 'scene' && ![fromKey,toKey].some(id => ['sea','shore','atlantis'].includes(id))) {
      try { AudioFX.play('travel'); } catch (_) {}
    }
    const dot = layer.querySelector('.travel-dot');
    const t0 = performance.now();
    const animation = CoopSession.scheduleAnimation('travel', durMs, minutes);
    const step = now => {
      const p = animation ? animation.progress(now) : Math.max(0, Math.min(1, (now - t0) / durMs));
      if (p>=0) {
        dot.style.left = (fx + (tx - fx) * p) + 'px';
        dot.style.top = (fy + (ty - fy) * p) + 'px';
      }
      if (p>=0 && p<1) { requestAnimationFrame(step); return; }
      animation?.finish();
      deps.traveling = false;
      layer.remove();
      endTravelFx();
      deps.view = 'scene';
      if (p>=1) arrive();
    };
    requestAnimationFrame(step);
  }

function makeTravelLayer(inner, W, H, fx, fy, tx, ty, fromKey, toKey, attr) {
    const layer = el('div', 'travel-layer', '');
    layer.innerHTML = `<svg style="position:absolute;left:0;top:0;width:${W}px;height:${H}px;overflow:visible;pointer-events:none"><line x1="${fx}" y1="${fy}" x2="${tx}" y2="${ty}" stroke="rgba(240,240,234,0.8)" stroke-width="2.5" stroke-dasharray="10 8"/></svg><div class="travel-dot" style="left:${fx}px;top:${fy}px"></div>`;
    inner.appendChild(layer);
    // ⚠️ 闭环校正（这条线以前整体偏 136px、竖向还额外差 30px）：
    //    layer appendChild 到 inner 之后，定位基准是 inner 的**内边距盒**，而 inner 自己可能
    //    已经被平移/缩放 —— 按屏幕矩形直接放会重复计入一次偏移。
    //    所以不猜基准：先按 inner 的屏幕矩形放，再**实测**"线端点 vs 箭头尖"的差，整体补掉。
    const ib = inner.getBoundingClientRect();
    const lb = layer.getBoundingClientRect();
    layer.style.left = (parseFloat(layer.style.left || '0') + (ib.left - lb.left)) + 'px';
    layer.style.top = (parseFloat(layer.style.top || '0') + (ib.top - lb.top)) + 'px';
    const bounds = layer.getBoundingClientRect();
    const pF = tipAnchor(inner, bounds, fromKey, attr), pT = tipAnchor(inner, bounds, toKey, attr);
    if (pF && pT) {
      const ddx = ((pF.x - fx) + (pT.x - tx)) / 2, ddy = ((pF.y - fy) + (pT.y - ty)) / 2;
      if (Math.abs(ddx) > 0.5 || Math.abs(ddy) > 0.5) {
        layer.style.left = (parseFloat(layer.style.left) + ddx) + 'px';
        layer.style.top = (parseFloat(layer.style.top) + ddy) + 'px';
      }
    }
    return layer;
  }

function startTravel(target) {
    const st2 = S();
    if (deps.traveling) return;
    const chk = Game.canTravel(target);
    if (!chk.ok) { addLog(chk.reason, 'warn'); centerToast(chk.reason); return; }
    const cost = Game.travelCost(target);
    if (st2.stats.stamina < cost.energy) { addLog('这段路太远了。先歇一会儿，等体力恢复再走吧。', 'warn'); centerToast('体力不够，走不动这么远。'); return; }
    if (target === st2.scene) { deps.view = 'scene'; render(); return; }
    // 亚特兰蒂斯（海底）的旅行动画走专门那套：它的区域坐标在 ATLANTIS_MAP_ARROWS 里，
    // 用第一章地图的 MAP_ARROWS 会取到 undefined → 行进线从画面左上角窜出来。
    if (st2.scene === 'atlantis' || target === 'atlantis') {
      if (CoopSession.active() && st2.scene==='atlantis' && target==='camp') {
        deps.warmDestination(target);
        atlantisTravelAnim(()=>{deps.view='scene';Game.travel(target);},cost.time,'正在返回海面…');
        return;
      }
      if (target === 'atlantis') { Game.travel('atlantis'); return; }
      startAtlantisTravel(target); return;
    }
    animateMapRoute(st2.scene, target, MAP_ARROWS[st2.scene], MAP_ARROWS[target], 'scene',
      cost.time, () => Game.travel(target));
  }
    return Object.freeze({diveGateThen,atlantisTravelAnim,zoneTravelAnim,startAtlantisTravel,animAtlantis,startTravel});
  }
  return Object.freeze({create});
})();
