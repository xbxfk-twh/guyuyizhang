/* endings-share：只读游戏查询并发送操作，拥有本功能的视图实现。 */
const EndingShareView = (() => {
  const filmLines = {
    "D": [],
    "A": [
      [5.42,9.52,"回家的航线，我画了上百遍。","I drew the way home a hundred times."],
      [15.86,20.15,"真开了船，倒一直在回头。","Once I set sail, I kept looking back."]
    ],
    "B": [
      [1.25,5.31,"头些天，火只敢生这么一点。","At first, this was all the fire I dared risk."],
      [13.82,17.71,"后来，天一黑就有人给我留灯。","Later, someone always left a light on for me."],
      [21.06,24.8,"「回来吃饭啦！」","“Come in! Supper’s ready!”"]
    ],
    "S2": [
      [1.39,5.87,"从前，这里每扇窗都亮着。","Once, there was a light in every window."],
      [21.84,24.81,"「姐姐，外头黑吗？」","“Is it dark out there?”"],
      [26.85,29.21,"「那你拿我的。」","“Here. Take mine.”"]
    ],
    "S": [
      [0.84,4.22,"船翻那晚，我一直在找岸上的灯。","The night I went overboard, I searched for a light on shore."],
      [4.55,6.77,"一盏也没找着。","I never saw one."],
      [30.19,33.87,"「那晚出海的船，全回来了。」","“Every boat came home that night.”"],
      [37.23,39.64,"「梁婶，多盛一碗！」","“Auntie Liang! One more bowl!”"]
    ],
    "N": [
      [2.32,5.96,"我停下了。身后又响了一步。","I stopped. One more footstep sounded behind me."],
      [12.5,15.55,"「别往下照。」","“Don’t shine that down here.”"],
      [17.87,20.79,"……是我自己的声音。","It was my own voice."],
      [47.2,49.38,"早啊。","Morning."]
    ]
  };
  const films = new Set(Object.keys(filmLines));
  function create(deps) {
    const $=(...args)=>deps.$(...args);
    const S=(...args)=>deps.S(...args);
    const esc=(...args)=>deps.esc(...args);
    const centerToast=(...args)=>deps.centerToast(...args);
    const addLog=(...args)=>deps.addLog(...args);
    const showModal=(...args)=>deps.showModal(...args);
    const showIdentity=(...args)=>deps.showIdentity(...args);
let shareImgUrl = null;
let film = null;

function replayButton(id) {
    if (!films.has(id)) return '';
    return `<button type="button" class="mini-btn" data-ending-replay="${id}">重温结局</button>`;
  }

function bindReplay(root) {
    const button = root.querySelector('[data-ending-replay]');
    if (button) button.onclick = () => playFilm(button.dataset.endingReplay, button);
  }

function skipFilm() {
    if (!film) return false;
    film.finish();
    return true;
  }

function syncFilm() { film?.sync(); }

// 结算、回溯和存档都独立于影片。重温只重播媒体，不重新调用任何结算逻辑。
function playFilm(id, replay) {
    if (!films.has(id) || film) return;
    const en = Locale.current() === 'en';
    const dialog = document.createElement('dialog');
    dialog.id = 'ending-film';
    dialog.className = 'quiet';
    dialog.setAttribute('aria-label', en ? 'Ending' : '结局动画');
    dialog.innerHTML = `<div class="film-frame"><video playsinline webkit-playsinline preload="none" disablepictureinpicture></video>
      <div class="film-caption"></div></div>
      <button type="button" class="film-skip">${en ? 'Skip' : '跳过'}<span aria-hidden="true"> ›</span></button>`;
    const video = dialog.querySelector('video');
    const caption = dialog.querySelector('.film-caption');
    const skip = dialog.querySelector('button');
    const lines = filmLines[id] || [];
    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    let timeout, fade, frame, stopped = false, attempt = 0;
    function finish(failed = false) {
      if (stopped) return;
      stopped = true;
      film = null;
      clearTimeout(timeout);
      clearTimeout(fade);
      document.removeEventListener('visibilitychange', sync);
      window.removeEventListener('pagehide', skipFilm);
      if (frame != null) video.cancelVideoFrameCallback?.(frame);
      video.pause();
      video.removeAttribute('src');
      video.load();
      dialog.close?.();
      dialog.remove();
      AudioFX.setFilmPlaying(false);
      replay?.focus({preventScroll:true});
      if (replay) replay.textContent = failed ? '播放失败 · 重试' : '重温结局';
      else if (failed) AudioFX.playEnding(id);
    }
    function cue(time) {
      const line = lines.find(([start,end]) => time >= start && time < end);
      const text = line ? line[en ? 3 : 2] : '';
      if (caption.textContent !== text) caption.textContent = text;
      // 淡入淡出都在原有字幕区间内完成，暂停和跳转时与画面同步。
      if (line && !reducedMotion) {
        const opacity = Math.min(1, (time - line[0]) / .22, (line[1] - time) / .26);
        if (opacity < 1 || caption.style.opacity !== '1') caption.style.opacity = opacity;
      }
    }
    function onFrame(_, data) {
      if (stopped) return;
      cue(data.mediaTime);
      frame = video.requestVideoFrameCallback(onFrame);
    }
    function waiting() {
      clearTimeout(timeout);
      if (!stopped && !document.hidden && !Game.hostSuspended()) timeout = setTimeout(() => finish(true), 8000);
    }
    async function sync() {
      if (stopped) return;
      if (document.hidden || Game.hostSuspended()) {
        attempt++;
        clearTimeout(timeout);
        video.pause();
        return;
      }
      if (!video.paused) return;
      const token = ++attempt;
      waiting();
      try { await video.play(); }
      catch (error) {
        if (stopped || token !== attempt) return;
        if (error.name !== 'NotAllowedError' || video.muted) return finish(true);
        video.muted = true;
        try { await video.play(); } catch { if (token === attempt) finish(true); }
      }
    }
    function wake() {
      clearTimeout(fade);
      dialog.classList.remove('quiet');
      fade = setTimeout(() => dialog.classList.add('quiet'), 1900);
    }
    film = {finish, sync};
    skip.onclick = event => { event.stopPropagation(); skipFilm(); };
    dialog.oncancel = event => { event.preventDefault(); skipFilm(); };
    dialog.onkeydown = event => {
      event.stopPropagation();
      if (event.key === 'Escape') { event.preventDefault(); skipFilm(); return; }
      if (event.key === 'Tab' || (['Enter',' '].includes(event.key) && (event.repeat || dialog.classList.contains('quiet')))) {
        event.preventDefault(); wake(); skip.focus({preventScroll:true});
      }
    };
    // 首次轻触只唤起按钮，避免在按钮刚显示时把同一次触摸算成跳过。
    dialog.onclick = wake;
    dialog.onpointermove = event => { if (event.movementX || event.movementY) wake(); };
    skip.onpointerdown = wake;
    video.onended = () => finish();
    video.onerror = () => finish(true);
    video.onwaiting = waiting;
    video.onplaying = () => clearTimeout(timeout);
    video.muted = !AudioFX.enabledState();
    video.src = `assets/endfilms/${id}.mp4`;
    document.body.appendChild(dialog);
    try { dialog.showModal(); }
    catch { dialog.setAttribute('open', ''); skip.focus(); }
    if (video.requestVideoFrameCallback) frame = video.requestVideoFrameCallback(onFrame);
    else video.ontimeupdate = () => cue(video.currentTime);
    document.addEventListener('visibilitychange', sync);
    window.addEventListener('pagehide', skipFilm);
    AudioFX.setFilmPlaying(true);
    sync();
  }

function _wrapLines(ctx, text, maxW) {
    const out = [];
    for (const para of String(text == null ? '' : text).split('\n')) {
      let line = '';
      // Keep words intact in English. Long unbroken names can still wrap by character.
      for (let word of para.match(/[「《“（]?(?:[a-zA-Z0-9]+(?:[’'-][a-zA-Z0-9]+)*|.)[，。、？！：；”」》）…,.?!]*/gu) || []) {
        if (line && ctx.measureText(line + word).width > maxW) {
          out.push(line.trimEnd()); line = ''; word = word.trimStart();
        }
        if (ctx.measureText(word).width <= maxW) { line += word; continue; }
        for (const ch of word) {
          if (line && ctx.measureText(line + ch).width > maxW) { out.push(line); line = ''; }
          line += ch;
        }
      }
      out.push(line);
    }
    return out;
  }

function buildingLevels(st) {
    // Unbuilt structures use -1 in the save. Only count upgrades.
    return Object.values(st.buildings || {}).reduce((sum, level) => sum + Math.max(0, Number(level) || 0), 0);
  }

  function buildShareCard(id) {
    return new Promise((resolve) => {
      const st = S() || {};
      const end = ENDINGS[id] || ENDINGS.D;
      const en = Locale.current() === 'en';
      const W = 1080, H = 1620;
      const cv = document.createElement('canvas');
      cv.width = W; cv.height = H;
      const ctx = cv.getContext('2d');
      let INK = '#16150f', PAPER = '#ece7d9', SUB = '#5a564a', ACC = '#8a7346';
      const F = (w, s) => `${w} ${s}px "Noto Serif SC","Songti SC","SimSun",serif`;

      // 底纹：assets/img/share/poster.webp —— 风暴晨光、孤岛和沉没文明的电影感海报。
      // 中央为深色留白，文字由画布叠加；图片不含文字。
      // 拿不到底纹就退回"全部用画布生成"的纸底 + 墨框，保证任何情况下都能出图。
      // SAFE_TOP/SAFE_BOT：中央文字安全区边界。上方场景约到 y≈330，底部海面从 y≈1140 起。
      const SAFE_TOP = 300, SAFE_BOT = 1264;
      const paint = (poster) => {
        ctx.clearRect(0, 0, W, H);
        // 深底用暖白与浅金；底纹失效时恢复纸底墨字，仍能读清。
        INK = poster ? '#f5efe2' : '#16150f';
        PAPER = poster ? '#fff8e8' : '#ece7d9';
        SUB = poster ? '#d2d8d6' : '#5a564a';
        ACC = poster ? '#dcb879' : '#8a7346';
        if (poster && poster.naturalWidth) {
          ctx.drawImage(poster, 0, 0, W, H);
        } else {
          // —— 退路：纸底 + 中心提亮 + 四周暗角 + 木刻颗粒 + 双层墨框（全部画布生成）——
          ctx.fillStyle = PAPER; ctx.fillRect(0, 0, W, H);
          const g = ctx.createRadialGradient(W / 2, H * 0.42, H * 0.10, W / 2, H * 0.52, H * 0.80);
          g.addColorStop(0, 'rgba(255,255,255,0.52)');
          g.addColorStop(1, 'rgba(120,112,92,0.20)');
          ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
          ctx.save(); ctx.globalAlpha = 0.05; ctx.fillStyle = INK;
          for (let i = 0; i < 2400; i++) ctx.fillRect(Math.random() * W, Math.random() * H, 2, 2);
          ctx.restore();
          ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.strokeRect(46, 46, W - 92, H - 92);
          ctx.strokeStyle = 'rgba(22,21,15,0.32)'; ctx.lineWidth = 2; ctx.strokeRect(66, 66, W - 132, H - 132);
        }

        ctx.textAlign = 'center';
        let y = SAFE_TOP + 48;

        // 页眉
        ctx.fillStyle = SUB; ctx.font = F('500', 30);
        ctx.fillText(en?'ISLE OF LOST CHAPTERS':'孤 屿 遗 章', W / 2, y); y += 34;
        ctx.strokeStyle = poster ? 'rgba(220,184,121,0.7)' : 'rgba(22,21,15,0.45)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(W / 2 - 78, y); ctx.lineTo(W / 2 + 78, y); ctx.stroke();
        y += 100;

        // 结局名
        ctx.fillStyle = INK; ctx.font = F('bold', 80);
        ctx.fillText(en ? Locale.text(end.name) : `结局「${end.name}」`, W / 2, y, W - 190); y += 62;

        // 一行元信息
        const diff = (DIFFICULTIES[st.difficulty] || {}).name || '';
        const idn = (IDENTITIES[st.identity] || {}).name || '';
        ctx.fillStyle = SUB; ctx.font = F('400', 30);
        const day = en ? `Day ${st.day}` : `第 ${st.day} 天`;
        const season = Game.seasonInfo().name;
        const detail = [day, en ? Locale.text(season) : season+'季', Locale.text(diff), Locale.text(idn)].filter(Boolean);
        ctx.fillText(detail.join(' · '), W / 2, y, W - 220);
        y += 74;

        // 结局正文
        ctx.fillStyle = INK; ctx.font = F('400', 33);
        const body = Locale.text(end.text || '');
        const span = W - 220, full = ctx.measureText(body).width;
        const limit = !en && full > span && full * .55 < span ? Math.ceil(full * .55) : span;
        for (const ln of _wrapLines(ctx, body, limit)) { ctx.fillText(ln, W / 2, y); y += 47; }
        y += 42;

        // 战绩
        const kills = Object.values(st.killCount || {}).reduce((a, b) => a + b, 0);
        const kinds = Object.keys(st.killCount || {}).length;
        const builds = buildingLevels(st);
        ctx.strokeStyle = poster ? 'rgba(220,184,121,0.38)' : 'rgba(22,21,15,0.3)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(150, y - 50); ctx.lineTo(W - 150, y - 50); ctx.stroke();
        ctx.fillStyle = SUB; ctx.font = F('400', 30);
        ctx.fillText(en?`Foes defeated: ${kills}  ·  Types: ${kinds}  ·  Building levels: ${builds}`:`击败敌人 ${kills} 个 · 共 ${kinds} 种 · 建筑总等级 ${builds}`, W / 2, y, W - 190); y += 46;
        y += 20;

        // 日记摘录（最近几行）
        // Reserve the stamp and reward first. Keep the most recent complete entries that fit.
        const ms2 = Game.metaLast(), stampTop = SAFE_BOT - 186;
        const available = Math.max(0, Math.floor((stampTop - y - 44 - 18 - (ms2?.gain ? 30 : 0)) / 38));
        const journal = [];
        ctx.font = F('400', 26);
        for (const d of (st.diary || []).slice(-4).reverse()) {
          if (!d?.line) continue;
          const head = en ? `Day ${d.day}   ` : `第${d.day}天　`;
          const sentence = head + Locale.text(d.line);
          const size = ctx.measureText(sentence).width;
          const width = W - 300, lines = Math.ceil(size / width);
          const entry = _wrapLines(ctx, sentence, !en && lines > 1 ? Math.min(width, Math.ceil(size / lines) + 36) : width);
          if (entry.length + journal.length > available) {
            if (!journal.length && available) {
              const excerpt = entry.slice(0,available);
              let last = excerpt.pop().trimEnd();
              while (last && ctx.measureText(last+'…').width>W-300) last = last.slice(0,-1);
              journal.push(...excerpt,last+'…');
            }
            break;
          }
          journal.unshift(...entry);
        }
        if (journal.length) {
          ctx.fillStyle = ACC; ctx.font = F('500', 26);
          ctx.fillText(en?'· JOURNAL ·':'· 日 记 ·', W / 2, y); y += 44;
          ctx.fillStyle = SUB; ctx.font = F('400', 26);
          for (const ln of journal) { ctx.fillText(ln, W / 2, y); y += 38; }
          y += 18;
        }
        if (ms2 && ms2.gain) {
          ctx.fillStyle = INK; ctx.font = F('500', 30);
          ctx.fillText(en?`${ms2.gain} Soul Points earned this journey`:`本局获得 ${ms2.gain} 魂点，已记入《历代遗章》`, W / 2, y, W - 190); y += 52;
        }

        // 朱印：收尾，同时把内容压在安全区内（底纹下方还有枯枝/水纹装饰，别压上去）
        {
          const s = 100;
          const sy = Math.min(stampTop, y + 50);   // 下界保证朱印落在页脚之上
          const x0 = W / 2 - s / 2, r = 10;
          ctx.save();
          ctx.fillStyle = '#a8382a';
          ctx.beginPath();
          ctx.moveTo(x0 + r, sy); ctx.lineTo(x0 + s - r, sy); ctx.quadraticCurveTo(x0 + s, sy, x0 + s, sy + r);
          ctx.lineTo(x0 + s, sy + s - r); ctx.quadraticCurveTo(x0 + s, sy + s, x0 + s - r, sy + s);
          ctx.lineTo(x0 + r, sy + s); ctx.quadraticCurveTo(x0, sy + s, x0, sy + s - r);
          ctx.lineTo(x0, sy + r); ctx.quadraticCurveTo(x0, sy, x0 + r, sy);
          ctx.closePath(); ctx.fill();
          ctx.fillStyle = PAPER; ctx.font = F('bold', 35);
          ctx.textBaseline = 'middle';
          ctx.fillText('孤屿', W / 2, sy + s / 2 - 18);
          ctx.fillText('遗章', W / 2, sy + s / 2 + 18);
          ctx.restore();
          ctx.textBaseline = 'alphabetic';
        }

        // 联系方式与版本信息放在右下角，离开结局正文的阅读动线。
        const ver = (typeof window !== 'undefined' && window.BUILD_VER) || '';
        ctx.save();
        ctx.textAlign = 'right';
        ctx.fillStyle = poster ? 'rgba(240,232,217,0.88)' : 'rgba(90,86,74,0.85)';
        ctx.shadowColor = poster ? 'rgba(0,0,0,0.95)' : 'transparent';
        ctx.shadowBlur = poster ? 6 : 0;
        ctx.font = F('400', 21);
        ctx.fillText(en?'QQ Group 1014679931':'QQ 群 1014679931', W - 78, H - 136);
        if (ver) { ctx.font = F('400', 18); ctx.fillText(ver, W - 78, H - 108); }
        ctx.restore();
        // 给回归探针留个读数：正文最低点 vs 安全区下界
        try { window.__shareContentBottom = y; window.__shareSafeBottom = SAFE_BOT; } catch (e) {}
      };

      const finish = () => {
        try {
          if (cv.toBlob) { cv.toBlob(b => b ? resolve(URL.createObjectURL(b)) : resolve(cv.toDataURL('image/png')), 'image/png'); return; }
          resolve(cv.toDataURL('image/png'));
        } catch (e) { resolve(null); }
      };
      const plain = () => { try { paint(null); } catch (e) {} finish(); };

      const img = new Image();
      img.onload = () => {
        try { paint(img); finish(); }
        catch (e) { plain(); }   // 画不上底纹（多半是 canvas 被污染）→ 退回纯代码版
      };
      img.onerror = plain;
      // 底纹是版画海报框（不含任何文字），文字全部由这里叠上去
      img.src = `assets/img/share/poster.webp?v=${window.BUILD_VER || 'v1.09'}`;
    });
  }

function shareModal() {
    if (!shareImgUrl) {
      return `<div class="modal-title">通关分享图</div><div class="hint">图片还没生成好，关掉重试一次。</div><div class="modal-actions"><button id="modal-close">关 闭</button></div>`;
    }
    const st = S() || {};
    const nm = (ENDINGS[st.ending] || {}).name || '通关';
    return `<div class="modal-title">通关分享图</div>
      <div class="overlay-text">点「保存图片」就能下载。也可以长按图片选「存储图像」。</div>
      <img class="share-img" src="${shareImgUrl}" alt="通关分享图">
      <div class="modal-actions">
        <button id="share-native" type="button">系统分享</button>
        <a class="mini-btn share-dl" download="孤屿遗章_结局_${esc(nm)}.png" href="${shareImgUrl}">⬇ 保存图片</a>
        <button id="modal-close">关 闭</button>
      </div>`;
  }

function showEnding(id, reason, opts) {
    const revive = Game.reviveInfo();
    const noRevive = opts?.noRevive ?? !revive.ok;
    const st = S();
    const end = ENDINGS[id] || ENDINGS.D;
    skipFilm();
    let es = document.getElementById('ending-screen');
    if (!es) { es = document.createElement('div'); es.id = 'ending-screen'; document.body.appendChild(es); }
    const kills = Object.values(st.killCount || {}).reduce((a, b) => a + b, 0);
    const builds = buildingLevels(st);
    const en = Locale.current() === 'en';
    const types = Object.keys(st.killCount || {}).length;
    const rep = st.fame || 0;
    const stats = en ? `Foes defeated: ${kills} · Types: ${types} · Building levels: ${builds} · Reputation: ${rep}/5`
      : `击败敌人 ${kills} 个 · 共 ${types} 种 · 建筑总等级 ${builds} · 声望 ${rep}/5`;
    const diary = st.diary.slice(-12).map(d => `<div class="diary-line"><span class="diary-day">第${d.day}天</span> ${esc(d.line)}</div>`).join('');
    const ms = Game.metaLast();
    const metaSoul = Game.metaState().soul;
    es.innerHTML = `<div class="ending-wrap">
      <div class="ending-title">${id === 'D' ? '归途之外' : end.name}</div>
      <div class="ending-sub">${id === 'D' ? '第 ' + st.day + ' 天' : '第 ' + st.day + ' 天 · ' + Game.seasonInfo().name + '季'}</div>
      <div class="ending-art">
        <img class="ending-img" src="${end.img || ''}" onerror="this.style.display='none'" alt="${end.name}">
        ${replayButton(id)}
      </div>
      <div class="ending-text">${esc(id === 'D' ? (reason || '你死在了岛上。') : end.text)}</div>
      <div id="ending-lines" class="ending-lines">${(end.lines || []).map((line, i) =>
        `<div class="ending-line" style="animation-delay:${900 + i * 1500}ms">${esc(line)}</div>`
      ).join('')}</div>
      ${ms ? `<div class="ending-sub soul-line">${en?'Added ':'本局获得 '}<b>${ms.gain}</b>${en?' Soul Points to Legacy Chapters.':' 魂点，已记入《历代遗章》。'}</div>` : ''}
      ${id === 'D' ? '' : `<div class="ending-sub">达成条件：${end.cond}</div>`}
      <div class="ending-sub">${esc(stats)}</div>
      <div class="ending-diary">${diary}</div>
      ${id === 'D' && noRevive ? `<div class="ending-sub">无法回溯：${esc(revive.reason || '没有日出记录')}</div>` : ''}
      <div class="ending-actions">
        ${id === 'D' ? (
          (noRevive ? `<button disabled>回到今天日出（不可用）</button>`
            : (st.difficulty !== 'legend' ? (metaSoul >= 50 ? `<button id="end-revive">回到今天日出（-50 魂点）</button>` : `<button id="end-revive" data-lack="1">回到今天日出（需 50 魂点）</button>`) : '')) +
          `<button id="end-retry">重新开始</button>`
        ) : `<button id="end-stay">留在岛上（自由模式）</button>`}
        <button id="end-share">📤 分享通关图</button>
        <button id="end-title">回到标题</button>
      </div>
    </div>`;
    es.classList.add('open'); es.scrollTop = 0; document.body.classList.add('no-scroll');
    bindReplay(es);
    const hide = () => { skipFilm(); es.classList.remove('open'); es.innerHTML = ''; document.body.classList.remove('no-scroll'); };
    $('#end-stay') && ($('#end-stay').onclick = () => { hide(); Game.continueRun(); addLog('你收好日记，决定再留一阵子。', 'sys'); });
    $('#end-revive') && ($('#end-revive').onclick = (e) => {
      const result = Game.reviveToday();
      if (!result.ok) { centerToast(result.reason); return; }
      hide();
    });
    $('#end-title').onclick = async () => {
      const ending = st.ending;
      es.inert = true;
      try {
        if (id !== 'D') Game.continueRun();
        const saved = await Game.saveAndFlush({manual:true});
        if (!saved.ok) {
          st.ending = ending;
          $('#end-title').textContent=Locale.text('重试保存');
          return;
        }
        hide();
        location.reload();
      } finally {
        es.inert = false;
      }
    };
    $('#end-retry') && ($('#end-retry').onclick = () => {
      if (!Game.identityUnlocked(deps.lastIdentity)) { hide();showIdentity();centerToast('重新开始前，请先解锁角色或选择其他角色。');return; }
      hide();const r=Game.newGame(deps.lastIdentity,deps.lastDifficulty);if(r && !r.ok){centerToast(r.reason);showIdentity();}
    });
    // 分享通关图：现画一张 1080×1620 的竖版图，再弹出来让玩家保存/长按
    $('#end-share') && ($('#end-share').onclick = async () => {
      const btn = $('#end-share');
      if (btn) { btn.disabled = true; btn.textContent = '正在生成…'; }
      try { centerToast('正在生成分享图…'); } catch (e) {}
      try { shareImgUrl = await buildShareCard(id); } catch (e) { shareImgUrl = null; }
      if (btn) { btn.disabled = false; btn.textContent = '📤 分享通关图'; }
      showModal('share');
      const nativeBtn = $('#share-native');
      if (nativeBtn) {
        if (typeof navigator.share !== 'function') nativeBtn.style.display = 'none';
        else nativeBtn.onclick = async () => {
          try {
            const blob = await (await fetch(shareImgUrl)).blob();
            const file = new File([blob], `孤屿遗章_结局_${(ENDINGS[id] || {}).name || '通关'}.png`, { type:'image/png' });
            if (navigator.canShare && !navigator.canShare({ files:[file] })) { centerToast('点「保存图片」，也可以长按图片存到相册。'); return; }
            await navigator.share({ files:[file], title:'孤屿遗章 · 通关分享图' });
          } catch (e) {
            if (e && e.name !== 'AbortError') centerToast('这里不能直接分享，先保存图片吧。');
          }
        };
      }
    });
    if (films.has(id) && !opts?.restored) playFilm(id);
    else AudioFX.playEnding(id);
  }
    return Object.freeze({_wrapLines,buildShareCard,shareModal,showEnding,replayButton,bindReplay,skipFilm,syncFilm});
  }
  return Object.freeze({create});
})();
