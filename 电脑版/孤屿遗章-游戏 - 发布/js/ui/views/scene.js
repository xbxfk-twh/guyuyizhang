/* scene：只读游戏查询并发送操作，拥有本功能的视图实现。 */
const SceneView = (() => {
  function create(deps) {
    const $=(...args)=>deps.$(...args);
    const el=(...args)=>deps.el(...args);
    const S=(...args)=>deps.S(...args);
    const esc=(...args)=>deps.esc(...args);
    const bindPress=(...args)=>deps.bindPress(...args);
    const centerToast=(...args)=>deps.centerToast(...args);
    const addLog=(...args)=>deps.addLog(...args);
    const skinOn=(...args)=>deps.skinOn(...args);
    const sceneImagePath=(...args)=>deps.sceneImagePath(...args);
    const render=(...args)=>deps.render(...args);
    const withAnimation=(...args)=>deps.withAnimation(...args);
    const applyScenePan=(...args)=>deps.applyScenePan(...args);
    const fitSceneLayers=(...args)=>deps.fitSceneLayers(...args);
    const bindPan=(...args)=>deps.bindPan(...args);
    const renderCampBuildings=(...args)=>deps.renderCampBuildings(...args);
    const fitStage=(...args)=>deps.fitStage(...args);
    const diveGateThen=(...args)=>deps.diveGateThen(...args);
    const zoneTravelAnim=(...args)=>deps.zoneTravelAnim(...args);
    const startRunePuzzle=(...args)=>deps.startRunePuzzle(...args);
    const matsOk=(...args)=>deps.matsOk(...args);
    const renderRoomScene=(...args)=>deps.renderRoomScene(...args);
    const showModal=(...args)=>deps.showModal(...args);
const POINT_ICON = {
    forest_deadwood:'gather', river_stones:'gather', // 徒手捡拾
    river_clay:'gather', forest_resin:'gather',
    river_net:'fish', sea_fish:'fish', sea_deep:'fish',   // 撒网/深水捕大鱼：是捕鱼，不是通用采集
    quarry_deep:'pick', cave_deep:'pick', peak_mithril:'pick',   // 深层矿脉/秘银矿脉：是矿，该用镐
  };

const prefetched = new Set();
let destinationImage;

// 两处一次性线索由事件标记控制。旧存档可能只记了小满加入营地。
function distressSignal(st,point) {
    return !!point && st.day >= (point.cond?.day || 1) && !st.flags.xiaoman && !st.flags.pt_sea_rescue;
  }

function coastArt(scene, zone) {
    if (scene.id === 'shore') {
      if (zone === 'saltTown') return 'assets/img/seasons/salt-town.webp';
      if (zone === 'ruins') return S().flags.pt_ruins_slate
        ? 'assets/img/seasons/salt-vault.webp' : 'assets/img/seasons/salt-ruins.webp';
    }
    if (scene.id === 'sea' && zone === 'sea') {
      const signal = scene.zones.sea.points.find(p=>p.id==='sea_rescue');
      return distressSignal(S(),signal) ? 'assets/img/seasons/tide-flat.webp' : 'assets/img/seasons/tide-bare.webp';
    }
    return '';
  }

function artwork(scene, zone) {
    const zoneKey = zone || (scene.zones ? Object.keys(scene.zones)[0] : '');
    const chapterArt = scene.id === 'atlantis' ? Game.refugeSceneArt(zoneKey) : '';
    const base = chapterArt || scene.zones?.[zoneKey]?.img || scene.img;
    const normal=sceneImagePath(scene.id,zoneKey,base);
    const special=coastArt(scene,zoneKey)||Fieldwork.seasonArt(scene.id,Game.seasonInfo().name);
    return {zoneKey,chapterArt,base:special?normal:base,url:special||normal};
  }

function warmDestination(sceneId, zone) {
    const scene = Game.sceneOf(sceneId);
    if (!scene) return;
    const {url} = artwork(scene, zone);
    if (!url) return;
    const src = new URL(url, document.baseURI).href;
    if (destinationImage?.src === src) return;
    const img = new Image();
    img.decoding = 'async';
    img.src = src;
    destinationImage = img;
    img.decode?.().catch(() => { if (destinationImage === img) destinationImage = null; });
  }

function prefetchScenes(curId) {
    try {
      if (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) return;
      if (navigator.connection && (navigator.connection.saveData || /2g/.test(navigator.connection.effectiveType || ''))) return;
      const idx = SCENES.findIndex(s => s.id === curId);
      const list = SCENES.map((s, i) => ({ img: s?.img && artwork(s).url, far: Math.abs(i - idx) })).filter(x => x.img && x.far > 0);
      list.sort((a, b) => a.far - b.far);
      list.slice(0, 3).forEach((it, i) => {
        if (prefetched.has(it.img)) return;
        prefetched.add(it.img);
        setTimeout(() => { try { const im = new Image(); im.decoding = 'async'; im.src = it.img; } catch (e) {} }, 500 + i * 300);
      });
    } catch (e) {}
  }

function renderScene() {
    const st = S();
    if (deps.roomView && st.scene === 'camp') { renderRoomScene(st); return; }
    const sc = Game.sceneOf(st.scene);
    const {zoneKey, chapterArt, base: baseSceneImage, url: initialSceneImage} = artwork(sc, st.zone);
    const key = sc.id + '|' + zoneKey + (chapterArt?'|'+chapterArt:'');
    const m = $('#main');
    if (key !== deps.lastSceneKey || !$('#scene-img')) {
      let zoneHtml = '';
      if (sc.zones && sc.id !== 'atlantis') {
        zoneHtml = `<div id="zones">` + Object.entries(sc.zones).map(([zid, z]) => {
          const active = (st.zone || Object.keys(sc.zones)[0]) === zid;
          const lock = (zid === 'ruins' && st.buildings.watch < 3);
          return `<button class="zone-btn ${active ? 'active' : ''} ${lock ? 'locked' : ''}" data-zone="${zid}">${z.name}${lock ? ' 🔒' : ''}</button>`;
        }).join('') + `</div>`;
      }
      deps.dom.dispose(m);m.innerHTML = `
        <div id="scene-wrap" class="stage">
          <div id="stage-inner">
            <img id="scene-img" src="${initialSceneImage}" data-art="${initialSceneImage}" data-base-art="${baseSceneImage}" alt="${sc.name}" draggable="false" loading="eager" fetchpriority="high">
            <div id="scene-load"><i>◈</i><span class="load-bar"><i></i></span><div class="load-tip">欢迎分享真实的游戏体验与建议</div></div>
            <div id="hotspots"></div>
            <div id="camp-buildings"></div>
            ${IslandLight.shell}
          </div>
          <div id="weather-overlay"></div>
          <div id="scene-vignette"></div>
          <div id="scene-name"></div>
          ${zoneHtml}
        </div>`;
      fitStage();
      fitSceneLayers(true);   // 换场景：画面铺满 + 平移归零
      bindPan('#scene-wrap', () => deps.scenePanY, (v) => { deps.scenePanY = v; applyScenePan(); }, () => {});
      const img = $('#scene-img');
      if (img) {
        img.onerror = () => {
          // 只退回一次。保留请求的图稿名，避免计时刷新时反复请求坏图。
          if (img.dataset.baseArt && img.getAttribute('src') !== img.dataset.baseArt) { img.src = img.dataset.baseArt; return; }
          img.onerror = null;
          img.src = deps.PAPER_FALLBACK;
          addLog(`场景图片加载失败：${sc.name}。可返回地图再进入重试。`, 'warn');
        };
        img.onload = () => { const hs = $('#hotspots'); if (hs) hs.classList.add('ready'); const sl = $('#scene-load'); if (sl) sl.classList.remove('show'); fitStage(); fitSceneLayers(false); const s2 = S(); if (s2 && s2.scene === 'camp') renderCampBuildings(s2); if (s2 && s2.scene === 'atlantis' && s2.zone === 'habitat') renderAtlantisBuildings(s2); };
      }
      if (sc.id === 'farm') {
        $('#camp-buildings').onclick = event => {
          const bed = event.target.closest('.farm-bed');
          if (!bed) return;
          const i = bed.dataset.cropIndex;
          $('#hotspots [data-hotspot="farm_plant"]')?.click();
          const target = i === '' ? '.plant-row' : '.crop-row[data-crop-index="'+i+'"]';
          $('#modal '+target)?.scrollIntoView({block:'nearest'});
        };
      }
      const sl0 = $('#scene-load');
      if (sl0) { sl0.classList.add('show'); if (img && img.complete) sl0.classList.remove('show'); }
      const hs0 = $('#hotspots');
      if (hs0) { hs0.classList.remove('ready'); if (img && img.complete) hs0.classList.add('ready'); }
      const zoneEl = $('#zones');
      if (zoneEl) zoneEl.addEventListener('click', (e) => {
        const b = e.target.closest('.zone-btn');
        if (!b) return;
        if (b.classList.contains('locked')) { addLog('遗迹被海雾锁住，需要三级瞭望台。', 'warn'); return; }
        if (sc.id === 'atlantis') zoneTravelAnim(b.dataset.zone); else Game.setZone(b.dataset.zone);
      });
      if (RefugeRules.isZone(zoneKey)) StoryScreen.prefetch(StoryScenes.ch3[({ch3Pumps:'leak',ch3Well:'wellAfter',ch3Camp:'stay'})[zoneKey]]);
      deps.lastSceneKey = key;
      prefetchScenes(sc.id);   // 空闲时预热相邻场景的底图（手机端切场景更快）
    }
    // 动态部分：名称（含昼夜符号与危险点）/ 昼夜滤镜 / 天气覆盖 / 营地热点
    const nameEl = $('#scene-name');
    const refugeLevel=st.scene==='atlantis' ? Game.refugeWater(zoneKey) : '';
    if (nameEl) {
      const phase = Game.isNight() ? '☾' : Game.isDusk() ? '◐' : '☀';
      const sym = IslandLight.weather(st) ? WEATHER[st.weather].glyph : phase;
      const danger = refugeLevel ? {干爽:0,浅水:1,黑雾:3}[refugeLevel]
        : Math.min(5, sc.danger + (Game.isNight() && sc.id !== 'camp' ? 1 : 0));
      const name=refugeLevel ? '地下聚落' : sym+' '+sc.name;
      const area=sc.zones?.[zoneKey]?.name;
      deps.dom.html(nameEl,`${esc(name)}${area?' · '+esc(area):''}${danger?' <span class="name-danger">'+'●'.repeat(danger)+'</span>':''}`);
    }
    const img = $('#scene-img');
    if (img) {
      const want = initialSceneImage;
      if (img.dataset.art !== want) { img.dataset.art = want; img.dataset.baseArt = baseSceneImage; img.src = want; }
      const homes=refugeLevel&&['ch3Lane','ch3Liang','ch3Keeper'].includes(zoneKey);
      const lit=homes&&RefugeRules.powered(st.chapter3,'homes');
      const light=lit?zoneKey:'', layer=$('#hotspots');
      if(layer && layer.dataset.houseLight!==light)layer.dataset.houseLight=light;
      IslandLight.paint(st,img,skinOn('seasons'),{homes,powered:lit});
    }
    const wo = $('#weather-overlay');
    if (wo) wo.className = IslandLight.weather(st);
    renderHotspots();
    if (sc.id === 'camp') renderCampBuildings(st);
    if (sc.id === 'farm') {
      const layer = $('#camp-buildings');
      layer.dataset.season=Game.seasonInfo().name;
      layer.style.filter = img.style.filter;
      deps.dom.html(layer, deps.farmBeds(st,skinOn('seasons')));
    }
    if (sc.id === 'atlantis' && (st.zone === 'habitat')) renderAtlantisBuildings(st);
  }

function renderAtlantisBuildings(st) {
    const wrap = $('#camp-buildings'); if (!wrap) return;
    const stage = $('#scene-wrap'); const stageW = Math.max(600, wrap.clientWidth || (stage ? stage.offsetWidth : 900));
    const sz = Math.round(stageW * 0.11);
    const camp = (st.atlantis && st.atlantis.camp && st.atlantis.camp.furniture) || {};
    const target=wrap, fragment=document.createDocumentFragment();
    for (const fid in ATLANTIS_BUILD_POS) {
      if (!camp[fid] || (fid==='seaStorage1' && camp.seaStorage2)) continue;
      const p = ATLANTIS_BUILD_POS[fid];
      const d = el('div', 'build-plate', '');d.dataset.building=fid;
      d.style.left = p.x + '%'; d.style.top = p.y + '%';
      const art = { seaStorage1:0, seaStorage2:1, pearlWork:12, sourceForge:13, repairBench:14 }[fid];
      d.innerHTML = `<img class="build-sprite${skinOn('seasons') ? '' : ' muted'}" src="assets/img/map-pack/buildings/facility-${art}.webp" style="width:${sz}px" onerror="this.style.display='none'">`;
      fragment.appendChild(d);
    }
    deps.dom.reconcile(target,fragment);
  }

function pointWorkSummary(p) {
    const tool=p.need?.tool ? Game.selectedTool(p.need.tool) : null;
    const pending = p.firstYield && !S().flags['harvestFirst_'+p.id] ? p.firstYield : null;
    const daily = p.dailyFirstYield && !(S().pointUses[p.id] > 0) ? p.dailyFirstYield : null;
    const bonus = pending || daily;
    const yields = (p.once && S().flags['pt_'+p.id] ? [] : (p.yields || [])).filter(y => y.id !== bonus?.id);
    if (bonus) yields.push({id:bonus.id, min:bonus.qty, max:bonus.qty});
    const output=yields.map(y=>`${ITEMS[y.id].name}×${y.min??1}${y.max!==undefined&&y.max!==y.min?'–'+y.max:''}${y.chance?'（'+Math.round(y.chance*100)+'%）':''}`).join('、');
    const tide=Game.tideInfo();
    const extra=tide&&!tide.spent&&p.id===tide.point?`首次采集额外获得 ${ITEMS[tide.item].name} ×${tide.qty}`:'';
    return [extra,NightBook.note('gather',{id:p.id}),`使用工具：${tool?ITEMS[tool.id].name+(tool.source==='bag'?'':'（仓库）'):'徒手'}`,
      `预计耗时：${Game.pointMinutes(p)} 分钟 · 消耗体力：${Game.pointEnergy(p)}`,
      output?`基础产出：${output}`:'',p.daily?`今日剩余：${Math.max(0,p.daily-(S().pointUses?.[p.id]||0))} 次`:'',
      '实际产量受季节、天气、难度和工具影响。',Game.pointStatus(p)==='ok'?'':Game.pointStatus(p)].filter(Boolean).join('\n');
  }

// 先排场景标签，再给角色找落脚点。热点仍跟着场景一起平移，拖动时不追着屏幕跑。
    let placementObserver;
    function commitLandmarks(layer,fragment) {
      placementObserver?.disconnect();
      // 同一地点刷新时保留已避让的位置，避免等到下一帧测量时伙伴又短暂盖住篝火。
      const previous=new Map([...layer.children].map(n=>[n.dataset.hotspot,n.style]));
      let changed=previous.size!==fragment.childElementCount;
      for(const n of fragment.children){
        const last=previous.get(n.dataset.hotspot);
        if(!last || last.left!==n.style.left || last.top!==n.style.top){changed=true;continue;}
        n.style.marginLeft=last.marginLeft;
        n.style.marginTop=last.marginTop;
        if(n.classList.contains('season-find'))n.style.visibility=last.visibility;
      }
      deps.dom.reconcile(layer,fragment);
      if (!layer.isConnected || !layer.firstChild) return;
      if (typeof ResizeObserver==='undefined') return placeLandmarks(layer);
      if (changed) placeLandmarks(layer);
      placementObserver=new ResizeObserver(()=>placeLandmarks(layer));
      placementObserver.observe(layer);
      const hint=document.querySelector('#tut.shore-line');
      if(hint)placementObserver.observe(hint);
      for(const node of layer.querySelectorAll('.hotspot,.hot-label,.season-find')) placementObserver.observe(node);
    }
    function placeLandmarks(layer) {
      if(!layer.isConnected)return;
      const box=layer.getBoundingClientRect();
      if(!box.width || !box.height)return;
      const view=layer.closest('#scene-wrap')?.getBoundingClientRect()||box;
      const horizontal={minX:Math.max(view.left,box.left),maxX:Math.min(view.right,box.right)};
      // 用初始镜头的可见范围排版。拖到树冠后重绘，脚下的地面仍在原处。
      const pan=deps.scenePanY||0;
      const visible={...horizontal,minY:Math.max(view.top+pan,box.top),maxY:Math.min(view.bottom+pan,box.bottom)};
      const full={...horizontal,minY:box.top,maxY:box.bottom};
      const tiles=[...layer.querySelectorAll('.hotspot')].map(node=>{
        const l=node.querySelector('.hot-label').getBoundingClientRect(), r=node.getBoundingClientRect();
        const x=Math.min(l.left,r.left),y=Math.min(l.top,r.top);
        return {node,pet:node.classList.contains('companion-place'),field:node.dataset.hotspot==='field-role',
          x:x-(parseFloat(node.style.marginLeft)||0),y:y-(parseFloat(node.style.marginTop)||0),
          w:Math.max(l.right,r.right)-x,h:Math.max(l.bottom,r.bottom)-y};
      });
      const fixed=[];
      for (const ui of document.querySelectorAll('#hud-bottomright,#scene-map,#nav-toggle,#zones,#scene-name,#room-scene-status,#tut.shore-line')) {
        const r=ui.getBoundingClientRect();
        if (r.width>0 && r.height>0) fixed.push({x:r.x,y:r.y+pan,w:r.width,h:r.height});
      }
      // 场景物件先在地上落脚，普通文字热点再从附近找空位。伙伴沿用原来的避让范围。
      for (const t of tiles.sort((a,b)=>(Number(b.field)-Number(a.field))||(Number(a.pet)-Number(b.pet)))) {
        const bounds=t.pet || t.y+t.h>visible.minY && t.y<visible.maxY ? visible:full;
        const gap=t.pet?5:2;
        // 被浮动提示或导航挤开时，优先沿地面移动套索和木料。
        const floor=t.field && {...bounds,minY:Math.max(bounds.minY,bounds.maxY-(bounds.maxY-bounds.minY)*.24-t.h*.68)};
        const found=(floor && StableDOM.freeSlot(t,floor,fixed,gap))
          ||StableDOM.freeSlot(t,bounds,fixed,gap)||StableDOM.freeSlot(t,full,fixed,1)||t;
        t.node.style.marginLeft=Math.round(found.x-t.x)+'px';
        t.node.style.marginTop=Math.round(found.y-t.y)+'px';
        fixed.push(found);
      }
      IslandLight.place(layer,visible,fixed);
    }

// 船影落在营地水面。远处的船只供看，靠岸后复用原有的交易入口。
function coastSail(st,fragment){
    const trading=Game.laochaoAvailable();
    const near=st.laochao?.arrived && st.minute<22*60;
    const far=!near && st.day===4 && st.flags.offshoreLight && !st.flags.story_e_laochao;
    if(!near && !far)return;
    const ship=el(trading?'button':'span','coast-sail'+(far?' offshore':'')+
      (Game.isNight()||Game.isDusk()?' lamplit':''),'');
    ship.dataset.hotspot='tide-boat';
    if(trading){
      ship.type='button';
      ship.title=Locale.current()==='en'?'Trade with Old Tide':'与老潮交易';
      ship.setAttribute('aria-label',ship.title);
      ship.onclick=()=>{if(Game.laochaoAvailable())document.querySelector('.action-btn.trade')?.click();};
    }else ship.setAttribute('aria-hidden','true');
    ship.innerHTML=`<svg viewBox="0 0 212 132" aria-hidden="true" fill="none" stroke-linejoin="round" stroke-linecap="round">
      <g class="waterlines">
        <path d="M14 104l56 1m-39 4 111-1m-78 5 106-2m-51-6 83-1m-76 13 36-1m-93 2h18" stroke="#201f1b" stroke-width="3" opacity=".65"/>
        <path d="M1 101l44-1 11 2 65-1 10 2 71-3M30 106l31 1 51-1m17 5 21-2 39 1m-99 4-44 1m35 8 47-2" stroke="#faf7e9" stroke-width="2"/>
      </g>
      <g class="dory">
        <image href="assets/img/seasons/tide-dory.webp" x="11" y="-14" width="190" height="119"/>
        <circle class="sea-lantern" cx="41" cy="74" r="4" fill="#fff2c7" stroke="none"/>
      </g>
      <path class="sea-glint" d="M30 106h25m-21 5h17m-10 4h16m-28 3h21m-12 6h10m-5 4h3" stroke="#fff6dc" stroke-width="3"/>
    </svg>`;
    fragment.appendChild(ship);
  }

function renderHotspots() {
    const wrap = $('#hotspots');
    if (!wrap) return;
    const st = S();
    const sc = Game.sceneOf(st.scene);
    const zk = st.zone || (sc.zones ? Object.keys(sc.zones)[0] : '');
    let list = sc.id === 'camp' ? CAMP_HOTSPOTS
      : (sc.id === 'atlantis' && zk === 'habitat') ? ATLANTIS_HOTSPOTS
      : (sc.zones && zk && sc.zones[zk] && sc.zones[zk].hotspots && sc.zones[zk].hotspots.length ? sc.zones[zk].hotspots : (SCENE_HOTSPOTS[sc.id] || []));
    list = list.slice();
    // 秋林的蘑菇在树桩旁，野莓在路右边。雨天才多出蘑菇，野莓不要跟着天气跳位置。
    if(sc.id==='forest' && Game.seasonInfo().name==='秋'){
      list=list.map(h=>h.point==='forest_mushroom'?{...h,x:40,y:84}:h.point==='forest_berry'?{...h,x:74,y:76}:h);
    }
    if (sc.id==='atlantis' && zk==='habitat') {
      list.push(...sc.zones.habitat.hotspots.filter(h=>h.point?.startsWith('refuge')));
    }
    if (sc.id === 'atlantis') {
      const machine = Game.lotteryState();
      const positions={city:[18,26],coral:[80,24],shipwreck:[82,25],coralForest:[78,25],pearlCave:[82,76],trench:[12,22]};
      if (machine.active && machine.zone === zk) {
        const [x,y]=positions[zk] || [73,72];
        list.push({id:'lottery',x,y,glyph:'◇',label:'遗海交换机'});
      }
    }
    if(sc.id==='atlantis' && zk==='sanctum' && Game.nightmareInfo().active && Game.nightmareInfo().bossReady) list.push({id:'nightmareBoss',x:78,y:37,glyph:'◉',label:'噩梦之源'});
    if (sc.id === 'peak' && st.flags.ended_C) { const act = st.atlantis && st.atlantis.stoneActive; list.push({ id: act ? 'portal_go' : 'portal_make', x:88, y:26, glyph:'◈', label: act ? '传送石 · 前往亚克兰蒂斯' : '传送石 · 需解密' }); }
    const target=wrap, fragment=document.createDocumentFragment();
    const shelter=sc.id==='camp' && CoopSession.active() && CoopSession.status()?.shelter;
    if(shelter?.unlocked)list.push(RoomView.shelterSite(shelter));
    list.push(...CompanionView.hotspots(st));
    const find=Game.fieldFind();
    if(find)list.push({id:'field-'+find.key,find,x:find.x,y:find.y,sprite:find.sprite,label:find.label||find.title,glyph:'◇'});
    const scent=CompanionRules.scent(st);
    const goal=Game.craftGoal();
    const pts = Game.pointsOf();
    const tide = st.scene==='atlantis' ? Game.tideInfo() : null;
    for (const h of list) {
      if (sc.id === 'camp' && st.buildings.house >= 0 && ['sleep','craft','furn','smoke'].includes(h.id)) continue;
      // 建造后才显现的交互建筑
      if (h.needBuild && st.buildings[h.needBuild] < (h.lvl ?? 1)) continue;
      if (h.needFurn && !h.needFurn.some(f => st.furniture[f])) continue;
      if (h.needFlag && !st.flags[h.needFlag]) continue;
      if (sc.id === 'river' && ((h.point === 'river_water' && Game.seasonInfo().name === '冬') || (h.point === 'river_snow' && Game.seasonInfo().name !== '冬'))) continue;
      if (h.id==='till' && !Game.tillInfo().mats) continue;
      const d = el('div', 'hotspot ' + (h.point ? 'point' : ''), '');d.dataset.hotspot=h.id || h.point;
      // 房屋图的门随等级改变位置：草屋门偏左，帐篷、木屋和砖瓦房门偏右。
      const hx = sc.id === 'camp' && h.id === 'room' ? (CAMP_BUILD_POS.house[0]+(st.buildings.house===1?-3:1)) : h.x;
      const hy = h.y;
      d.style.left = hx + '%'; d.style.top = hy + '%';
      if(hx>70)d.style.setProperty('--anchor-x', (hx-50)/100);
      let onceTag = '';
      // ⚠️ 这两个必须声明在 if 外面：下面的 innerHTML 在块外拼装，写进块里会 ReferenceError → 整个场景渲染中断
      let ritualReady = false;      // 材料齐了：标签写"举行仪式"
      let rewardMissing = false;    // 老存档：标记打了但奖励没拿 → 标签写"取回遗物"
      if (h.point) {
        const p = pts.find(q => q.id === h.point);
        if (!p) continue;
        if(p.id==='sea_rescue' && !distressSignal(st,p)) continue;
        if(p.hideWhenDry&&!['rain','storm'].includes(st.weather))continue;
        // 结局 C 完成前，凑齐遗物、3 块石板和龙骨会重新显示山顶祭坛入口。
        const altarRdy = (p.id === 'peak_altar' && !st.flags.ended_C && Game.hasItem('relic') && Game.invCount('slate') >= 3 && Game.hasItem('dragonbone'));
        rewardMissing = Game.onceRewardMissing ? Game.onceRewardMissing(p) : false;
        ritualReady = altarRdy;
        const visible = altarRdy || rewardMissing;    // 两种例外都让点位重新显示
        if (((p.once && st.flags['pt_'+p.id]) && !visible) || (p.firstDays && st.day > p.firstDays) || (p.id === 'grass_horse' && st.flags.horse) || (p.id === 'peak_slate' && st.flags.slateGuardDone) || (p.id === 'grass_wolfden' && st.flags.wolfKingDone)) continue;   // 一次性/已过期/已驯服/已击败 → 整体消失不显示
        if (visible) d.classList.add('altar-ready');
        if (p) {
          const status = Game.pointStatus(p);
          if (status !== 'ok') { d.classList.add('locked'); d.title = status; }
          if (goal && status==='ok' && p.yields?.some(y=>goal.missing[y.id])) d.classList.add('recipe-source');
          if (scent && status==='ok' && p.yields?.some(y=>y.id===scent)) d.classList.add('scent-trail');
          if(tide&&!tide.spent&&tide.point===p.id&&status==='ok'){
            onceTag=' <i class="once-tag tide-tag">'+esc(tide.label)+'</i>';
          }
          if(p.id==='sea_pirate'&&status==='ok'&&st.day%p.cond.dayMod===0)onceTag=' <i class="once-tag">头目</i>';
          if (p.once) onceTag = ' <i class="once-tag">一次性</i>';
        }
      }
      const spotLabel = h.point==='grass_trap'&&st.traps?.placed ? (Locale.current()==='en'?'Set trap':'布陷阱')+' · '+st.traps.placed :
        h.point==='refugeGuestBed'&&Game.refugeBed()?.heated ? (Locale.current()==='en'?'Stay · Warm':'借宿 · 已供暖') : h.point === 'farm_plant' ? BUILDING_CHAINS.farm[st.buildings.farm].name : h.id === 'honey' ? `蜂箱 ${Math.max(0, Number(st.hiveHoney) || 0)}/12 · 收蜜` : h.label;
      const artwork = h.point==='cove_black' && Game.isNight()
        ? IslandLight.mastLamp : h.sprite
        ? `<img class="hot-prop-art" src="${esc(h.sprite)}" alt="" draggable="false" decoding="async">`
        : `<span class="hot-glyph">${h.glyph || '●'}</span>`;
      d.innerHTML = `${artwork}<span class="hot-label">${ritualReady ? '祭坛 · 举行仪式' : (rewardMissing ? '祭坛 · 取回遗物' : spotLabel)}${(ritualReady || rewardMissing) ? '' : onceTag}</span>`;
      d.onclick = () => {
        if (h.find) showModal('fieldwork',{key:h.find.key});
        else if (h.companion) CompanionView.open(h.companion,showModal,centerToast);
        else if (h.id === 'room') { deps.roomView = true; deps.view = 'scene'; render(); }
        else if (h.id === 'honey') { const r = Game.collectHiveHoney(); if (!r.ok) centerToast(r.reason); }
        else if (h.id === 'nightmareBoss') {Game.challengeNightmareBoss();}
        else if (h.id === 'lottery') { showModal('lottery'); }
        else if (h.id === 'sharedShelter') showModal('roomSession');
        else if (h.id === 'warehouse') {showModal('warehouse');}
        else if (h.id === 'cellar') {showModal('cellar');}
        else if (h.id === 'inv') { showModal('inv'); }
        else if (h.id === 'map') {  deps.view = 'map'; render(); }
        else if (h.id === 'fire') { AudioFX.play('fire'); deps.craftTab = 'fire'; showModal('craft'); }
        else if (h.id === 'craft') { deps.craftTab = 'work1'; showModal('craft'); }
        else if (h.id === 'furn') { deps.craftTab = 'furn1'; showModal('craft'); }
        else if (h.id === 'smoke') { deps.craftTab = 'fire'; deps.craftGroup = 'smoked'; showModal('craft'); }
        else if (h.id === 'farm') {  Game.travel('farm'); }
        else if (h.id === 'camp') { showModal('camp'); }
        else if (h.id === 'sleep') { showModal('sleeppick'); }
        else if (h.id === 'ranch' || h.id === 'till') { showModal('farm',{section:h.id}); }
        else if (h.id === 'repair') { showModal('repair'); }
        else if (h.id === 'stone') { Game.atlantisTeleport('from'); }
        else if (h.id === 'atlantis') { diveGateThen(() => Game.atlantisTeleport('to')); }
        else if (h.id === 'portal_make') { if (Game.invCount('slate') >= 3) startRunePuzzle(); else addLog('需要三块石板才能拼出传送石的符文（石板来自：山顶·石碑残迹的石板守卫、海岸遗迹、洞中遗迹）。', 'warn'); }
        else if (h.id === 'portal_go') { diveGateThen(() => Game.atlantisTeleport('to')); }
        else if (h.point === 'refugeWellOpen' || h.point === 'refugeWellReturn') {deps.view='map';render();}
        else if (h.point === 'refugeGuestBed' && Game.refugeBed()) showModal('sleeppick');
        else if (h.point === 'refugeBorrowBench' && Game.refugeBorrowWorkshop('work3')) {
          deps.craftTab='work1';deps.craftGroup='all';showModal('craft');
        }
        else if (h.point === 'refugeWorkshop') {
          if (Game.refugeWorkstation()) {deps.craftTab='refugeWork';showModal('craft');}
        }
        else if (h.point) {
          const p = pts.find(q => q.id === h.point);
          if (!p) { addLog('这里现在做不了。', 'warn'); return; }
          const status = Game.pointStatus(p);
          if (status !== 'ok') { addLog(status, 'warn'); centerToast(status); return; }
          const pre = Game.pointReason(p);   // 失败先提示、不播动画
          if (pre) { addLog(pre, 'warn'); centerToast(pre); return; }
          let aT = 'gather', imgHint = 'gather';
          if (p.type === 'hunt') { aT = 'fight'; imgHint = 'sword'; }
          else if (p.type === 'fish') { imgHint = 'fish'; }
          else if (st.scene === 'atlantis') { imgHint = 'dive'; }
          else if (POINT_ICON[p.id]) { imgHint = POINT_ICON[p.id]; }                  // 点名表（撒网/深水/深层矿脉）
          else if (/(tree|bamboo_cut|wood)/.test(p.id)) { imgHint = 'axe_icon'; }
          else if (/(berry|bush)/.test(p.id)) { imgHint = 'berry_pick'; }              // 手摘浆果（先于石类判定，避免误配）
          else if (/water/.test(p.id)) { imgHint = 'water_ladle'; }                   // 取水/舀水
          else if (/(stone|_ore|quarry|crystal|pit|iron|niter|sulfur|fossil|clay|copper)/.test(p.id)) { imgHint = 'pick'; }   // 采石/采矿用石镐，不再误用锤子
          if(p.to && CoopSession.active()) {
            const {time}=Game.zoneSwimCost(st.zone,p.to);
            if(time>0){zoneTravelAnim(p.to,time);return;}
          }
          const anim = ['gather','fish','hunt','drift','trap'].includes(p.type) ? { t: aT, l: p.name } : null;
          if (anim) withAnimation(anim.t, anim.l, () => Game.doPoint(p), imgHint, p.time ? Game.pointMinutes(p) : undefined, p.id); else Game.doPoint(p);
        }
      };
      if (h.find) {
        d.classList.add('field-site');
        if(h.find.ready)d.classList.add('field-ready');
      }
      if (h.companion) {
        d.classList.add('companion-place');
        if (h.companion==='lamp' && !st.companions?.lamp) d.classList.add('unlit');
      }
      if (h.sprite) {
        if(h.stage)d.dataset.stage=h.stage;
        d.classList.add('hotspot-prop');
        d.classList.toggle('art-colored', skinOn('seasons'));
      }
      d.setAttribute('role','button');
      d.tabIndex=0;
      d.onkeydown=function(event){
        if(event.key!=='Enter'&&event.key!==' ')return;
        event.preventDefault();
        if(!event.repeat)this.click();
      };
      if(h.point){const p=pts.find(q=>q.id===h.point);if(p?.type==='gather'){
        d.dataset.pointId=p.id;
        d.setAttribute('aria-label',p.name+(typeof Locale!=='undefined'&&Locale.current()==='en'?' · Right-click for details':' · 右键查看采集详情'));
        if(!d.classList.contains('locked'))d.title=pointWorkSummary(p);
        const collect=d.onclick;d.onclick=null;
        const preview=()=>showModal('buffInfo',{title:p.name,text:pointWorkSummary(p)});
        bindPress(d,collect,preview);
        d.oncontextmenu=e=>{e.preventDefault();if(e.button===2)preview();};
        d.onkeydown=e=>{
          if(e.key!=='Enter'&&e.key!==' ')return;
          e.preventDefault();
          if(e.repeat)return;
          if(e.shiftKey)preview();else collect();
        };
      }}
      fragment.appendChild(d);
    }
    if(sc.id==='camp')coastSail(st,fragment);
    const moment=Game.seasonMoment();
    if(moment)fragment.appendChild(IslandLight.button(moment,centerToast));
    commitLandmarks(target,fragment);
  }

function settleActions() {
    return Game.checkEndingActions().filter(a => a.id.indexOf('settle_') === 0);
  }

function renderExtras() {
    const st = S();
    const box = $('#scene-actions');
    if (!box) return;
    const fragment=document.createDocumentFragment();
    const acts = [];
    if(st.scene==='atlantis'&&st.zone==='habitat'){
      const tide=Game.tideInfo();
      if(!tide.spent)acts.push({label:'今日潮汐',fn:()=>showModal('overlay',{
        title:tide.label,text:`${tide.place} · ${tide.spot}\n首次采集额外获得 ${ITEMS[tide.item].name} ×${tide.qty}`,
        choices:[{label:'查看地图',ok:()=>{deps.view='map';render();}},{label:'关闭'}]
      })});
    }
    const water=st.scene==='atlantis' && Game.refugeWater(st.zone);
    $('#scene-wrap')?.setAttribute('data-refuge-water',water||'');
    const shallowLabel=st.equipment.accessory==='refugeBoots'?'浅水 · 涉水靴已装备':'浅水 · 赶路较慢';
    if (water && water!=='干爽') acts.push({label:water==='浅水'?shallowLabel:Game.refugeProtection()?'黑雾 · 已防护':'黑雾 · 需要防护',cls:'refuge-status',
      fn:()=>centerToast(water==='浅水'?'装备防滑涉水靴可恢复步速。':'滤雾面罩或净水苔药剂可以抵御黑雾。')});
    if (st.scene === 'camp' && !deps.roomView) {
      if (Game.laochaoAvailable()) acts.push({ label:'与老潮交易', cls:'trade', fn:() => {Game.visitedTrader();showModal('laochao');} });
      if (st.furniture.flag && !Game.laochaoAvailable() && !st.laochao.arrived && !st.flags.flagSignal) acts.push({ label:'升起信号旗', fn:() => Game.signalFlag() });
      if (st.buildings.watch === 0 && (st.day>5 || !st.settings?.shoreHints || matsOk(BUILDING_CHAINS.watch[1].mats))) acts.push({ label:'建一级瞭望台', cls:'build', anim:{ t:'build', l:'建造一级瞭望台' }, fn:() => Game.buildChain('watch'), disabled: !matsOk(BUILDING_CHAINS.watch[1].mats), reason:'材料不足' });
      if (st.equipment.weapon) { /* 磨刀/修补/命名：已在「制造→磨刀石」 */ }
    }
    // 山顶祭坛仪式：章节目标，不是结局。单独挂一个按钮（以前混在结局按钮里，现在把它摘出来）。
    if (st.scene === 'peak' && !st.flags.ended_C && Game.hasItem('relic') && Game.invCount('slate') >= 3 && Game.hasItem('dragonbone')) {
      acts.push({ label:'祭坛仪式（章节目标 · +50 魂点）', cls:'objective', fn:() => { const r = Game.doPeakRitual(); if (r && r.ok === false && r.reason) { addLog(r.reason, 'warn'); centerToast(r.reason); } } });
    }
    // 结局「达成」按钮：留在右下角（跟当前场景相关，只在满足条件时出现，不算常年遮挡）。
    // 结局：达成（doEnding）与结算（settleEnding）分开走 —— id 带 settle_ 前缀的是"看结算画面"。
    // ⛔ 「结算 · 结局」按钮**不再挂在这里**：它们不跟场景绑定（连大地图都会挂出来），常年压住右下角，
    //    作者 2026-09-23 定"放这里有点遮挡，收进属性栏人物图片下方"。
    //    现在统一渲染在「装备 → 属性」的人物立绘下方（见下面的 settleActions() 与属性标签页）。
    //    这里保留 settle_ 分支只是为了防御：万一以后有人把过滤去掉，也不会变成静默失败。
    acts.push(...Game.checkEndingActions().filter(a => a.id.indexOf('settle_') < 0).map(a => ({ label:a.name, cls:'ending', fn:() => {
      const choose = () => {
        const result = Game.doEnding(a.id);
        if (result?.ok === false && result.reason) centerToast(result.reason);
      };
      if (!a.confirm) return choose();
      showModal('overlay', {title:a.name, text:a.desc, choices:[
        {label:a.name, ok:choose},
        {label:'再想想'},
      ]});
    } })));
    for (const a of acts) {
      const b = el('button', 'action-btn float ' + (a.cls || ''), '');
      b.innerHTML = `<span class="act-name">${esc(a.label)}</span>`;
      if (a.disabled) b.classList.add('disabled');
      b.onclick = () => { if (a.disabled) { centerToast(a.reason || '条件不足'); return; } if (a.anim) withAnimation(a.anim.t, a.anim.l || a.label, a.fn); else a.fn(); };
      b.dataset.viewKey=a.label;fragment.appendChild(b);
    }
    box.style.display = acts.length ? '' : 'none';
    deps.dom.reconcile(box,fragment);
  }

function sceneActions() {
    const st = S();
    const sc = Game.sceneOf(st.scene);
    const out = [];
    if (sc.id === 'peak' && Game.invCount('slate') >= 3 && Game.hasItem('relic') && Game.hasItem('dragonbone')) {
      // 祭坛仪式在 ending actions 已处理
    }
    for (const p of Game.pointsOf()) {
      const status = Game.pointStatus(p);
      const it = ITEMS;
      let label = p.name;
      if (p.need && p.need.item) label += `（需${it[p.need.item].name}）`;
      if (p.need && p.need.tool) label += `（需${p.need.tier > 1 ? ['','铁','钢','玄铁'][p.need.tier] : ''}${p.need.tool === 'axe' ? '斧' : p.need.tool === 'pick' ? '镐' : '刀'}）`;
      const a = {
        label, fn: () => Game.doPoint(p),
        disabled: status !== 'ok', reason: status,
      };
      const t = p.time ? `耗时${Game.pointMinutes(p)}分钟` : '';
      const tool=p.need?.tool ? Game.selectedTool(p.need.tool) : null;
      const daily = p.daily ? `今日余${Math.max(0, p.daily - ((st.pointUses || {})[p.id] || 0))}次` : '';
      a.desc = [p.type === 'story' ? '' : `体力-${Game.pointEnergy(p)}`, t, daily,tool ? ITEMS[tool.id].name+(tool.source==='bag'?'':'（仓库）') : ''].filter(Boolean).join(' · ');
      if (p.type === 'hunt') { a.cls = 'danger'; if (Game.playerAtk() <= 5) { label += '（赤手空拳，危险！）'; a.label = label; } }
      if (p.type === 'adventure') a.cls = 'adv';
      if (p.type === 'trade') a.cls = 'trade';
      if (['gather','fish','hunt','drift','trap'].includes(p.type)) a.anim = { t: p.type === 'hunt' ? 'fight' : 'gather', l: p.name };
      out.push(a);
    }
    out.push({ label:'休息 ' + deps.restHours + ' 小时', fn:() => Game.rest(deps.restHours), disabled: st.stats.stamina >= Game.maxStam(), reason:'体力充沛' });
    return out;
  }
    return Object.freeze({warmDestination,renderScene,renderAtlantisBuildings,pointWorkSummary,renderHotspots,settleActions,renderExtras,sceneActions});
  }
  return Object.freeze({create});
})();
