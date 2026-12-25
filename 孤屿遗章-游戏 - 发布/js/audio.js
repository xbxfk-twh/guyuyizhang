/* 孤屿遗章 · 配乐、动作、对白与场景。只读取随游戏分发的音频。 */
const AudioFX = (() => {
  const VOICE_ASSET_REV = 'vox-cffa9502317a6b35';
  const SOUND_ASSET_REV = 'snd-6686c8f27a0863a6';
  let ctx = null, master = null, musicBus = null, sfxBus = null;
  let hostSuspended = false, hostPaused = false, filmPlaying = false, pageAway = false;
  let musicTimer = null, soundGeneration = 0;
  let currentScene = 'title', currentNight = false, currentWeather = 'sun';
  let currentDeep = false, currentZone = '', indoors = false, pumpsOn = false, campfireOn = false, currentTension = 0;

  function preference(key) {
    try { return window.localStorage.getItem('guyu_' + key) !== 'off'; } catch (_) { return true; }
  }
  function remember(key, on) {
    try { window.localStorage.setItem('guyu_' + key, on ? 'on' : 'off'); } catch (_) {}
    return on;
  }
  let enabled = preference('music'), sfxOn = preference('sfx');
  let voiceOn = preference('voice'), ambientOn = preference('ambient');

  // 同源页面用增益节点调音量，兼容忽略 media.volume 的移动浏览器。
  // 本机直接打开文件时，避免媒体节点受 file:// 来源限制而静音。
  function channel(src = '') {
    const audio = src ? new window.Audio(src) : new window.Audio();
    const slot = {audio, level:0, stamp:0};
    if (ctx.createMediaElementSource && /^https?:$/.test(window.location?.protocol)) {
      try {
        slot.gain = ctx.createGain();
        slot.gain.gain.value = 0;
        slot.gain.connect(master);
        slot.input = ctx.createMediaElementSource(audio);
        slot.input.connect(slot.gain);
      } catch (_) {
        slot.gain?.disconnect();
        slot.gain = null;
      }
    }
    return slot;
  }
  function volume(slot, level, ms = 0) {
    const gain = slot.gain?.gain;
    slot.level = level;
    if (gain) {
      const now = ctx.currentTime;
      if (gain.cancelAndHoldAtTime) gain.cancelAndHoldAtTime(now);
      else gain.cancelScheduledValues(now);
      if (ms) gain.linearRampToValueAtTime(level, now + ms / 1000);
      else gain.setValueAtTime(level, now);
      return;
    }
    clearInterval(slot.fade);
    const from = slot.audio.volume;
    if (!ms || typeof from !== 'number' || typeof document === 'undefined') {
      slot.audio.volume = level;
      return;
    }
    const start = Date.now();
    slot.fade = setInterval(() => {
      const t = Math.min(1, Math.max(0, (Date.now() - start) / ms));
      slot.audio.volume = from + (level - from) * t;
      if (t >= 1) clearInterval(slot.fade);
    }, 32);
  }
  function retire(slot, unload = true) {
    clearTimeout(slot.release);
    clearInterval(slot.fade);
    const a = slot.audio;
    a.onended = a.onerror = a.onpause = a.onplaying = null;
    a.pause();
    slot.input?.disconnect();
    slot.gain?.disconnect();
    if (unload) { a.removeAttribute('src'); a.load?.(); }
  }
  function startClip(slot, stopped) {
    try {
      const p = slot.audio.play();
      if (p && p.catch) p.catch(stopped);
    } catch (_) { stopped(); }
  }

  const samples = [];
  const sampleNames = new Set(['bow', 'build', 'clash', 'click', 'combatcritical', 'combatslash', 'combatstrike', 'construction', 'cooking', 'creel', 'critical', 'dodge', 'fire', 'fishing', 'forage', 'good', 'guard', 'haul', 'hit', 'latch', 'lotteryEmpty', 'lotteryStart', 'lotteryTick', 'lotteryWin', 'metalwork', 'pickup', 'sticks', 'stonework', 'swing', 'trade', 'travel', 'waterwork', 'weave', 'woodwork', 'work',
    'petalboat', 'meadowglow', 'pinenibble', 'snowflight']);
  const takes = {combatslash:2, combatstrike:3, construction:2, cooking:2, fishing:3, forage:3, metalwork:3, sticks:2, stonework:3, travel:2, waterwork:3, weave:2, woodwork:3};
  const stroke = Object.create(null);
  let serial = 0;
  const sampleLevels = {
    petalboat:.27, meadowglow:.31, pinenibble:.30, snowflight:.29,
    click:.18, good:.19, lotteryTick:.20, lotteryStart:.25, lotteryWin:.25,
    pickup:.24, trade:.32, fire:.29, travel:.31, cooking:.33,
    woodwork:.32, stonework:.30, metalwork:.27, construction:.31, forage:.34,
    waterwork:.34, fishing:.34, guard:.39, combatcritical:.43, combatstrike:.40,
    hit:.38, critical:.42, combatslash:.37
  };
  function sample(name) {
    if (!window.Audio || !sampleNames.has(name)) return false;
    try {
      // 每种动作独立轮换。没有为音效调用随机数，不影响战利品和战斗。
      const n = takes[name] || 1;
      const i = stroke[name] || 0;
      stroke[name] = (i + 1) % n;
      const key = i ? name + '-' + (i + 1) : name;
      const idle = s => s.audio.paused || s.audio.ended;
      let slot = samples.find(s => idle(s) && s.key === key) || samples.find(idle);
      if (!slot && samples.length < 6) { slot = channel(); samples.push(slot); }
      if (!slot) slot = samples.reduce((a,b) => a.stamp < b.stamp ? a : b);
      const a = slot.audio;
      a.pause();
      if (slot.key === key && !a.error) a.currentTime = 0;
      else a.src = 'assets/audio/sfx/' + key + '.mp3?v=' + SOUND_ASSET_REV;
      slot.key = key;
      slot.stamp = ++serial;
      volume(slot, (sampleLevels[name] || .33) * (voice ? .60 : 1));
      startClip(slot, () => {});
      return true;
    } catch (_) { return false; }
  }

  let voice = null;
  function background(ms) {
    if (musicBus) {
      const g = musicBus.gain, level = enabled ? (voice ? .40 : 1) : 0;
      if (g.setTargetAtTime) g.setTargetAtTime(level, ctx.currentTime, ms / 3500);
      else g.value = level;
    }
    for (const slot of layers.values()) if (slot.target) {
      volume(slot, slot.target * (voice ? .38 : 1), ms);
    }
    if (thunder) volume(thunder, voice ? .07 : .18, ms);
  }
  function stopVoice() {
    if (voice) {
      const old = voice;
      voice = null;
      retire(old, false);
      background(420);
    }
  }
  function playVoice(who, index) {
    if (hostSuspended || !ctx || !voiceOn || !window.Audio || !/^(laochao|grocer|smith|informant|gourmet|black|fishman|atlTrade|linghui)$/.test(who)
        || !Number.isInteger(index) || index < 0 || index >= (who === 'linghui' ? 9 : 3)) return;
    stopVoice();
    try {
      const slot = channel(`assets/audio/voices/${who}-${index}.mp3?v=${VOICE_ASSET_REV}`);
      const finish = () => { if (voice === slot) stopVoice(); };
      ++hintSerial;
      voice = slot;
      slot.audio.onended = slot.audio.onerror = slot.audio.onpause = finish;
      volume(slot, .73);
      background(95);
      slot.release = setTimeout(finish, 8000);
      startClip(slot, finish);
    } catch (_) { stopVoice(); }
  }
  function voiceState() { return voiceOn; }
  function toggleVoice() { voiceOn = !voiceOn; if (!voiceOn) stopVoice(); return remember('voice', voiceOn); }

  // ---------- 基础 ----------
  function init() {
    if (hostSuspended || window.document?.hidden) return;
    if (ctx) { if (ctx.state === 'suspended') ctx.resume().catch(() => {}); return; }
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)({latencyHint:'interactive'});
      master = ctx.createGain();
      master.gain.value = 0.9;
      // 两路各自过一道"温暖"低通：把方波/高频尖角磨掉，听感不刺耳但依然清楚
      musicBus = ctx.createGain(); musicBus.gain.value = enabled ? 1 : 0;
      const musicWarm = ctx.createBiquadFilter(); musicWarm.type = 'lowpass'; musicWarm.frequency.value = 2000; musicWarm.Q.value = 0.5;
      musicBus.connect(musicWarm); musicWarm.connect(master);
      sfxBus = ctx.createGain(); sfxBus.gain.value = sfxOn ? 1 : 0;
      const sfxWarm = ctx.createBiquadFilter(); sfxWarm.type = 'lowpass'; sfxWarm.frequency.value = 7000; sfxWarm.Q.value = 0.4;
      sfxBus.connect(sfxWarm); sfxWarm.connect(master);
      // 主混响（反馈延迟做空间感）
      // 反馈延迟当混响用：以前 0.42s/35% 反馈太"金属"，听感发闷发塑（玩家反馈像"湿塑料蹭地"）。
      // 改短、减弱反馈，只留一层淡淡的尾音。
      const delay = ctx.createDelay(1.5);
      delay.delayTime.value = 0.30;
      const fb = ctx.createGain(); fb.gain.value = 0.22;
      const wet = ctx.createGain(); wet.gain.value = 0.18;
      delay.connect(fb); fb.connect(delay);
      delay.connect(wet); wet.connect(musicBus);
      master.connect(ctx.destination);
      window._dshReverb = delay;
      startMusic();
      syncLayers();
    } catch(e) { console.warn('audio init failed', e); }
  }

  // 宿主、切后台、过场影片各自持有一个暂停条件。
  function setHostSuspended(on) { hostPaused = !!on; syncSuspended(); }
  function setFilmPlaying(on) { filmPlaying = !!on; syncSuspended(); }
  function syncSuspended() {
    const on = hostPaused || filmPlaying || pageAway || !!window.document?.hidden;
    if (hostSuspended === on) return;
    hostSuspended = on;
    if (on) {
      ++soundGeneration;
      stopLayers();
      samples.forEach(s => s.audio.pause());
      stopVoice();
      if (ctx?.state === 'running') ctx.suspend?.()?.catch(() => {});
    } else if (ctx) {
      ctx.resume?.()?.catch(() => {});
      syncLayers();
    }
  }
  window.document?.addEventListener?.('visibilitychange', syncSuspended);
  window.addEventListener?.('pagehide', () => { pageAway = true; syncSuspended(); });
  window.addEventListener?.('pageshow', () => { pageAway = false; syncSuspended(); });

  function toggle() {
    enabled = !enabled;
    background(100);
    return remember('music', enabled);
  }
  function toggleSfx() {
    sfxOn = !sfxOn;
    if (!sfxOn) {
      ++soundGeneration;
      samples.forEach(s => s.audio.pause());
    }
    if (sfxBus) sfxBus.gain.value = sfxOn ? 1 : 0;
    return remember('sfx', sfxOn);
  }
  function toggleAmbient() {
    ambientOn = !ambientOn;
    if (ambientOn) syncLayers(); else stopLayers();
    return remember('ambient', ambientOn);
  }
  function sfxState() { return sfxOn; }
  function ambientState() { return ambientOn; }
  function enabledState() { return enabled; }
  function out() { return master; }
  function later(ms, fn) {
    const ticket = soundGeneration;
    setTimeout(() => { if (ticket === soundGeneration && ctx && sfxOn && !hostSuspended) fn(); }, ms);
  }

  // 环境声按地点组合。保持共同的声层连续，平时最多三条，换景短暂交叠。
  const layers = new Map();
  let thunder = null, thunderTimer = null;
  function stopThunder() {
    clearTimeout(thunderTimer);
    thunderTimer = null;
    if (thunder) { retire(thunder); thunder = null; }
  }
  function scheduleThunder(first) {
    if (thunderTimer !== null || thunder) return;
    thunderTimer = setTimeout(() => {
      thunderTimer = null;
      if (!layers.get('storm')?.target || hostSuspended || !ambientOn) return;
      try {
        const slot = channel('assets/audio/sfx/thunder.mp3?v=' + SOUND_ASSET_REV);
        thunder = slot;
        const finish = () => {
          if (thunder !== slot) return;
          retire(slot);
          thunder = null;
          if (layers.get('storm')?.target) scheduleThunder(false);
        };
        slot.audio.onended = slot.audio.onerror = finish;
        volume(slot, voice ? .07 : .18);
        startClip(slot, finish);
      } catch (_) { stopThunder(); }
    }, first ? rnd(5000, 11000) : rnd(25000, 56000));
  }
  function dropLayer(id, slot) {
    if (layers.get(id) !== slot) return;
    layers.delete(id);
    retire(slot);
    if (id === 'storm') stopThunder();
  }
  function stopLayers() {
    stopThunder();
    for (const [id, slot] of layers) dropLayer(id, slot);
  }
  function addLayer(id, target) {
    let slot = layers.get(id);
    if (slot) {
      if (slot.target === target) return;
      clearTimeout(slot.release);
      slot.release = null;
      slot.target = target;
      volume(slot, target * (voice ? .38 : 1), 330);
      return;
    }
    try {
      slot = channel('assets/audio/ambient/' + id + '.mp3?v=' + SOUND_ASSET_REV);
      slot.target = target;
      slot.audio.loop = true;
      volume(slot, 0);
      layers.set(id, slot);
      const failed = () => dropLayer(id, slot);
      slot.audio.onerror = failed;
      volume(slot, target * (voice ? .38 : 1), 460);
      startClip(slot, failed);
    } catch (_) { if (slot) dropLayer(id, slot); }
  }

  function soundscape() {
    const s = currentScene, z = currentZone;
    if (s === 'title') return {surf:.17};
    if (s === 'cave') return {cave:.19};
    if (s === 'atlantis') {
      switch (z) {
        case 'ch3Camp': return {village:.13, cave:.09};
        case 'ch3Lane': return {village:.075, wind:.075};
        case 'ch3Pumps': return pumpsOn ? {pumps:.17, river:.08} : {deep:.17, cave:.13};
        case 'ch3Lift': return pumpsOn ? {pumps:.065, cave:.15} : {cave:.17};
        case 'ch3West': return {river:.14, cave:.11};
        case 'ch3Garden': return {cave:.17, river:.085};
        case 'ch3Well': return {deep:.13, cave:.13};
        case 'ch3Lantern': return {cave:.16, wind:.09};
        case 'shipwreck': return {deep:.17, hull:.065};
        case 'pearlCave': return {deep:.12, cave:.115};
        case 'habitat': return {deep:.12, shelter:.10};
        default: return {deep:currentDeep ? .21 : .165};
      }
    }
    const wet = currentWeather === 'rain' || currentWeather === 'storm';
    const storm = currentWeather === 'storm';
    if (s === 'camp' && indoors) {
      return wet ? {cabin:storm ? .22 : .17} : {shelter:.112, surf:.047};
    }
    const bed = {};
    const woods = ['forest','bamboo','grassland','farm'].includes(s);
    if (s === 'sea') {
      bed.hull = z === 'cove' ? .095 : .15;
      bed.surf = z === 'cove' ? .17 : .12;
    } else if (s === 'shore') {
      if (z === 'ruins') { bed.wind = .13; bed.surf = .055; }
      else { bed.village = .13; bed.surf = .10; }
    }
    else if (s === 'river') bed.river = .16;
    else if (s === 'camp') {
      bed.surf = .116;
      if (campfireOn) bed.fire = currentNight ? .145 : .093;
    } else if (woods) {
      if (!currentNight && !wet) bed.forest = s === 'grassland' ? .096 : .145;
      else bed.wind = .08;
    } else bed.wind = s === 'peak' ? .196 : .137;
    if (wet) {
      for (const key of Object.keys(bed)) bed[key] *= .66;
      if (storm) bed.storm = .21; else bed.rain = .17;
    } else if (currentNight && (woods || s === 'camp' || s === 'river')) bed.night = .10;
    return bed;
  }

  function syncLayers(hard = false) {
    if (!ctx || !window.Audio || hostSuspended || !ambientOn || BOSS_NODES.active) return;
    const wanted = soundscape();
    if (!wanted.storm) stopThunder();
    for (const [id, slot] of layers) {
      if (wanted[id]) continue;
      if (hard) dropLayer(id, slot);
      else if (slot.target) {
        slot.target = 0;
        volume(slot, 0, 290);
        slot.release = setTimeout(() => dropLayer(id, slot), 330);
      }
    }
    for (const id of Object.keys(wanted)) addLayer(id, wanted[id]);
    // 快速切图也仅保留一组正在消退的旧声层。
    for (const [id, slot] of layers) {
      if (layers.size <= 6) break;
      if (!slot.target) dropLayer(id, slot);
    }
    if (wanted.storm && layers.get('storm')?.target) scheduleThunder(true);
  }
  function setScene(sceneId, deep, place) {
    if (deep === undefined) deep = sceneId === currentScene && currentDeep;
    const changed = currentScene !== sceneId;
    const submerge = (sceneId === 'atlantis') !== (currentScene === 'atlantis');
    if (changed || currentDeep !== !!deep) { musicStep = 0; restEndAt = 0; }
    if (changed || place) {
      currentZone = place?.zone || '';
      indoors = !!place?.inside;
      pumpsOn = !!place?.pumps;
    }
    currentScene = sceneId;
    currentDeep = !!deep;
    syncLayers(submerge || sceneId === 'title');
  }
  function sceneState() { return currentScene; }
  function setFire(on) { campfireOn = !!on; }
  function setEnv(night, weather, defer = false) {
    currentNight = !!night;
    currentWeather = weather;
    if (!defer) syncLayers();
  }
  function setWeather(w) { setEnv(currentNight, w); }

  // ---------- 噪声 ----------
  let noiseBuf = null;
  function noise() {
    if (noiseBuf) return noiseBuf;
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return noiseBuf;
  }

  function setTension(v) { currentTension = Math.max(0, Math.min(1, v || 0)); }
  // 第4层：结局专属音乐
  function playEnding(id) {
    if (!ctx || !enabled || hostSuspended) return;
    const seqs = {
      S:  [261.6, 329.6, 392.0, 523.3, 392.0, 523.3],
      S2: [196.0, 174.6, 146.8, 174.6, 130.8, 98.0],
      A:  [261.6, 293.7, 392.0, 440.0, 392.0, 523.3],
      B:  [220.0, 261.6, 329.6, 392.0, 329.6, 440.0],
      C:  [174.6, 196.0, 233.1, 174.6, 261.6, 233.1],
      D:  [110.0, 98.0, 87.3, 73.4, 87.3, 55.0],
    };
    const seq = seqs[id] || seqs.D;
    const dark = id === 'D' || id === 'S2';
    seq.forEach((f, i) => setTimeout(() => {
      if (!ctx || !enabled || hostSuspended) return;
      tone(f, i === seq.length - 1 ? 4.5 : 1.8, dark ? 'sine' : 'triangle', dark ? 0.018 : 0.022, true, 0, null, 0.06);
      if (i === 0 || i === 3) tone(seq[0] / 2, 5.6, 'sine', 0.009, true, 0, null, 0.8);
    }, 300 + i * 790));
  }
  // 第5层：里程碑动机旋律
  function motif(kind) {
    if (!ctx || !enabled || hostSuspended) return;
    const m = { unlock: [392.0, 523.3], clue: [329.6, 392.0, 440.0], danger: [146.8, 138.6], relic: [523.3, 659.3, 784.0], boss: [110.0, 103.8, 98.0] }[kind] || [392.0, 440.0];
    m.forEach((f, i) => setTimeout(() => { if (hostSuspended || !enabled) return; try { tone(f, 1.1, 'triangle', 0.04); } catch (e) {} }, i * 210));
  }

  // ---------- 单发音色 ----------
  function rnd(a, b) { return Math.floor(Math.random() * (b - a + 1)) + a; }
  function tone(freq, dur, type, gain, delayTime, slide, bus, attack) {
    if (!ctx || hostSuspended) return;
    const o = ctx.createOscillator(); o.type = type || 'sine'; o.frequency.value = freq;
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), ctx.currentTime + dur);
    const g = ctx.createGain();
    const atk = Math.max(0.008, attack || 0.01);   // 起音时间：音效要"脆"（0.01s），配乐要"柔"（给 0.4s 以上）
    g.gain.setValueAtTime(0.0001, ctx.currentTime);
    g.gain.linearRampToValueAtTime(gain, ctx.currentTime + atk);
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
    o.connect(g); g.connect(bus || musicBus);
    if (delayTime) g.connect(window._dshReverb);
    o.start(); o.stop(ctx.currentTime + dur + 0.05);
  }
  function noiseHit(dur, gain, freq, type, bus) {
    if (!ctx || hostSuspended) return;
    const src = ctx.createBufferSource(); src.buffer = noise();
    const f = ctx.createBiquadFilter(); f.type = type || 'lowpass'; f.frequency.value = freq || 800;
    const g = ctx.createGain();
    g.gain.setValueAtTime(gain, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
    src.connect(f); f.connect(g); g.connect(bus || musicBus);
    src.start(); src.stop(ctx.currentTime + dur);
  }
  function crackle() {
    if (Math.random() < 0.6) return;
    noiseHit(rnd(2, 8) / 100, 0.012 + Math.random() * 0.018, rnd(900, 2600), 'bandpass', sfxBus);
  }
  // 清脆的"咔哒"：极短的高频瞬态 + 两颗干净的高音，起音/收尾都很快（不是闷响）
  function clickTick() {
    if (!ctx || hostSuspended) return;
    const t0 = ctx.currentTime;
    const src = ctx.createBufferSource(); src.buffer = noise();
    const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 2400;
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.0001, t0);
    ng.gain.linearRampToValueAtTime(0.06, t0 + 0.002);
    ng.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.028);
    src.connect(hp); hp.connect(ng); ng.connect(sfxBus || master);
    src.start(t0); src.stop(t0 + 0.04);
    const tick = (freq, at, dur, vol) => {
      const o = ctx.createOscillator(); o.type = 'triangle';   // 方波太"塑料"，换三角波，还是有棱有角但是温和的
      o.frequency.setValueAtTime(freq, t0 + at);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t0 + at);
      g.gain.linearRampToValueAtTime(vol, t0 + at + 0.0015);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + at + dur);
      o.connect(g); g.connect(sfxBus || master);
      o.start(t0 + at); o.stop(t0 + at + dur + 0.02);
    };
    tick(2600, 0, 0.022, 0.026);      // 主"嗒"
    tick(1700, 0.009, 0.017, 0.016);  // 一点点木质回响，让声音干净但不单薄
  }

  // ---------- 生成式配乐（五声音阶） ----------
  const SCALES = {
    title:  [220, 261.6, 293.7, 329.6, 392],        // 苍凉 a 小调
    camp:   [261.6, 293.7, 329.6, 392, 440],        // 温暖 C 大调五声
    explore:[220, 246.9, 293.7, 329.6, 370],        // 空灵
    cave:   [110, 116.5, 146.8, 155.6, 174.6],      // 低暗
    danger: [98, 103.8, 116.5, 146.8],              // 压迫
    sea:    [196, 220, 261.6, 293.7, 329.6],        // 辽阔
    atl:    [174.6, 196, 220, 261.6, 329.6],     // 亚克兰蒂斯 · 宁静深海
    atlDeep:[146.8, 155.6, 174.6, 196, 233.1],   // 深海底层 · 隐隐危险
  };
  function scaleFor() {
    if (currentScene === 'camp' || currentScene === 'farm' || currentScene === 'shore') return SCALES.camp;
    if (currentScene === 'cave' || currentScene === 'peak') return SCALES.cave;
    if (currentScene === 'atlantis') return currentDeep ? SCALES.atlDeep : SCALES.atl;
    if (currentScene === 'sea' || currentScene === 'title') return currentScene === 'title' ? SCALES.title : SCALES.sea;
    if (['desert','grassland','forest','bamboo','river','quarry'].includes(currentScene)) return SCALES.explore;
    return SCALES.explore;
  }
  // 原创短句：每格 1.5 秒，0..4 是场景五声音阶，-1 是留白。
  // 固定旋律和呼吸点让音乐有主题；场景换调，夜间收音量，环境音独立继续播放。
  const MELODIES = {
    home: [2,-1,3,4, 3,-1,2,-1, 1,2,3,-1, 2,-1,0,-1,
           2,-1,3,4, 4,-1,3,-1, 2,1,0,-1, 1,-1,0,-1],
    wild: [2,-1,1,0, 2,-1,3,-1, 4,3,2,-1, 1,-1,0,-1,
           0,-1,2,3, 2,-1,1,-1, 3,4,3,-1, 2,-1,0,-1],
    deep: [0,-1,-1,2, -1,1,-1,-1, 3,-1,2,-1, 1,-1,-1,-1,
           0,-1,-1,1, -1,2,-1,-1, 3,-1,1,-1, 0,-1,-1,-1],
  };
  let musicStep = 0;
  // 48 秒主题后留约 18 秒给海浪、风和篝火；此静默段仍尊重音乐开关。
  let restEndAt = 0;
  function startMusic() {
    if (musicTimer) return;
    const tick = () => {
      if (!ctx || !enabled || hostSuspended || (typeof document !== 'undefined' && document.hidden) || BOSS_NODES.active) return;   // 首领战期间让位给首领主题
      const nowMs = Date.now();
      if (nowMs < restEndAt) return;
      if (restEndAt && nowMs >= restEndAt) { restEndAt = 0; musicStep = 0; }
      const scale = scaleFor();
      const kind = currentScene === 'cave' || currentScene === 'peak' || currentDeep ? 'deep'
        : ['camp','farm','shore','title'].includes(currentScene) ? 'home' : 'wild';
      const melody = MELODIES[kind];
      const i = musicStep++;
      const quiet = currentNight || currentWeather === 'rain' || currentWeather === 'storm';
      const note = melody[i];
      if (note >= 0) {
        // 木质拨弦作主旋律，极轻的正弦同音补足尾韵；避免纯长音连续嗡鸣。
        tone(scale[note], note === 0 ? 1.9 : 1.35, 'triangle', quiet ? 0.009 : 0.015, true, 0, null, 0.035);
        tone(scale[note], 2.1, 'sine', quiet ? 0.003 : 0.004, true, 0, null, 0.10);
      }
      if (i % 8 === 0) {
        const root = scale[(i / 8) % 2 === 0 ? 0 : 1] / 2;
        tone(root, 7.5, 'sine', quiet ? 0.004 : 0.006, true, 0, null, 1.1);
        tone(scale[3] / 2, 6.5, 'sine', quiet ? 0.0015 : 0.002, true, 0, null, 1.8);
      }
      if (currentTension > 0 && i % 4 === 0) tone(scale[0] / 4, 2.4, 'sine', 0.01 * currentTension, false, 0, null, 0.3);
      if (musicStep >= melody.length) restEndAt = nowMs + 18000;
    };
    tick();
    musicTimer = setInterval(tick, 1500);
  }


  // ---------- 音效 ----------
  let workStroke=0;
  function workSound(name) {
    if(!['woodwork','stonework','metalwork','construction','forage','waterwork','fishing','cooking'].includes(name))return false;
    const bus=sfxBus, v=[.98,1.03,1,.96][workStroke++%4];
    if(name==='woodwork') {
      noiseHit(.07,.035,850*v,'lowpass',bus);tone(115*v,.09,'sine',.022,false,-40,bus,.002);
      later(70,()=>noiseHit(.12,.018,2400*v,'bandpass',bus));
    } else if(name==='stonework') {
      noiseHit(.055,.031,2100*v,'highpass',bus);tone(610*v,.13,'sine',.012,false,-45,bus,.002);
      later(60,()=>noiseHit(.10,.018,1100*v,'bandpass',bus));
    } else if(name==='metalwork'||name==='construction') {
      noiseHit(.035,.027,1400*v,'bandpass',bus);
      [730,1193,1880].forEach((f,i)=>tone(f*v,.16-i*.03,'sine',.009/(i+1),false,-18,bus,.002));
      if(name==='construction')later(140,()=>noiseHit(.07,.023,520*v,'lowpass',bus));
    } else if(name==='forage') {
      noiseHit(.23,.014,2300*v,'bandpass',bus);later(140,()=>noiseHit(.15,.009,3200*v,'highpass',bus));
    } else if(name==='waterwork'||name==='fishing') {
      noiseHit(.27,.018,850*v,'lowpass',bus);later(100,()=>noiseHit(.17,.012,1900*v,'bandpass',bus));
      if(name==='waterwork')later(190,()=>tone(430*v,.06,'sine',.006,false,-150,bus,.003));
    } else if(name==='cooking') {
      noiseHit(.36,.012,1700*v,'bandpass',bus);later(90,()=>noiseHit(.075,.009,550*v,'lowpass',bus));
      later(210,()=>noiseHit(.08,.007,760*v,'lowpass',bus));
    } else return false;
    return true;
  }
  // 点击在捕获阶段先到。等同一次操作处理完，再决定是否需要通用木扣声。
  // 例如补鱼篓会依次收到 click、成功日志和 creel，最后只留篓口入水。
  let hintSerial = 0;
  function quietHint(key) {
    const token = ++hintSerial;
    later(0, () => { if (token === hintSerial) playClip(key); });
  }
  function play(sfx) {
    if (hostSuspended) return;
    if (sfx === 'click') init();
    if (!ctx || !sfxOn) return;   // 音效跟着“音效”开关走，和音乐开关互不影响。
    if (sfx === 'click' && window.Audio) { quietHint(sfx); return; }
    ++hintSerial;
    playClip(sfx);
  }
  function playClip(sfx) {
    if (sample(sfx) || workSound(sfx)) return;
    const B = sfxBus;
    switch (sfx) {
      // 拾取/获得：以前是 660→880 两颗高音（每捡一次"叮"一下，日志多了就一直叮）。
      // 现在改成往下走的小三度（540→405），音量也收了一半——像"东西放进包里"，不像铃铛。
      case 'pickup': tone(540, 0.10, 'sine', 0.032, false, 0, B, 0.02); later(110, () => tone(405, 0.13, 'sine', 0.022, false, 0, B, 0.03)); break;
      // 睡醒/传送等完成提示：一记轻柔木琴音，短而低声，不使用上扬庆祝音。
      case 'good':   tone(294, 0.22, 'sine', 0.012, false, 0, B, 0.008); tone(588, 0.12, 'sine', 0.0025, false, 0, B, 0.004); break;
      case 'danger': tone(196, 0.5, 'sine', 0.09, false, -40, B); break;
      case 'trade':  tone(784, 0.08, 'triangle', 0.024, false, 0, B, 0.015); later(70, () => tone(1046, 0.10, 'triangle', 0.018, false, 0, B, 0.02)); break;
      case 'build':  tone(392, 0.14, 'triangle', 0.05, false, 0, B); later(120, () => tone(523, 0.14, 'triangle', 0.05, false, 0, B)); later(240, () => tone(659, 0.22, 'triangle', 0.05, false, 0, B)); break;
      case 'hit':    noiseHit(0.12, 0.07, 700, 'lowpass', B); break;
      case 'combatstrike': noiseHit(.10,.045,4000,'highpass',B);later(70,()=>noiseHit(.035,.027,2200,'bandpass',B));break;
      case 'combatcritical': noiseHit(.12,.054,4300,'highpass',B);later(65,()=>noiseHit(.050,.035,2700,'bandpass',B));break;
      case 'combatbite': noiseHit(.075,.052,1900,'bandpass',B);later(42,()=>noiseHit(.045,.025,3600,'highpass',B));break;
      case 'combatclaw': noiseHit(.085,.044,3100,'bandpass',B);later(35,()=>noiseHit(.055,.020,4800,'highpass',B));break;
      case 'combatslash': noiseHit(.11,.040,4200,'highpass',B);later(65,()=>noiseHit(.045,.025,2400,'bandpass',B));break;
      case 'combatshot': noiseHit(.10,.07,2800,'highpass',B);tone(85,.24,'sine',.045,false,-45,B,.003);break;
      case 'combatrift': noiseHit(.23,.035,320,'lowpass',B);tone(65,.35,'triangle',.03,false,-25,B,.05);break;
      case 'cardBreak': noiseHit(.14,.045,1700,'bandpass',B);tone(440,.10,'sine',.012,false,-160,B,.004);break;
      case 'work':   tone(280, 0.08, 'triangle', 0.05, false, 0, B); later(130, () => tone(340, 0.1, 'triangle', 0.04, false, 0, B)); break;
      case 'clash':  noiseHit(0.14, 0.07, 900, 'bandpass', B); tone(392, 0.12, 'triangle', 0.024, false, 0, B, 0.01); break;
      case 'travel': noiseHit(0.3, 0.04, 500, 'lowpass', B); break;
      case 'click':  clickTick(); break;   // 界面咔哒声（清脆、短促）
      case 'linghuiCue': if(voiceOn) { tone(659,0.15,'sine',0.025,false,0,B,0.025); later(90,()=>{if(voiceOn)tone(784,0.2,'sine',0.018,false,0,B,0.03);}); } break;
      case 'fire':   for (let i = 0; i < 3; i++) later(i * 120, crackle); break;
      case 'death':  tone(220, 1.4, 'triangle', 0.035, false, -120, B, 0.06); noiseHit(1.1, 0.05, 180, 'lowpass', B); break;
      default: break;
    }
  }

  // 普通日志安静。短时间内的连串收获只响一次；危险不会被收获吞掉。
  let lastNoticeAt = -Infinity, lastDangerAt = -Infinity;
  function notify(cls) {
    if (hostSuspended || !ctx || !sfxOn) return;
    const now = Date.now();
    if (cls === 'danger' && now - lastDangerAt >= 900) {
      lastDangerAt = lastNoticeAt = now;
      play('danger');
    } else if (cls === 'good' && now - lastNoticeAt >= 1050 && !voice) {
      lastNoticeAt = now;
      if (window.Audio) quietHint('good'); else play('good');
    }
  }


  // 战斗主题：A 小调四小节，普通战112BPM、首领144BPM，八分音符推进。
  // 四小节走 Am → F → C → G，鼓点、低音与琶音叠合，首领增加旋律八度。
  // ⚠️ 2026-09-25 作者澄清："boss 配乐不要移除啊，只是移除试听啊" ——
  //    曲子**留在游戏里**（首领战照旧切这段主题），删掉的只有设置里那个「试听／停止首领曲」入口
  //    （连同 previewBoss）。所以这里没有 preview 分支，只留战斗开始/结束用的 setBoss(on)。
  const BOSS_BARS = [
    { bass:110, chord:[220,261.6,329.6], lead:[440,0,523.3,0,659.3,0,523.3,0,440,0,392,0,523.3,0,0,0] },
    { bass:87.3, chord:[174.6,220,261.6], lead:[440,0,523.3,0,698.5,0,523.3,0,440,0,349.2,0,523.3,0,0,0] },
    { bass:130.8, chord:[261.6,329.6,392], lead:[523.3,0,659.3,0,784,0,659.3,0,523.3,0,392,0,659.3,0,0,0] },
    { bass:98, chord:[196,246.9,293.7], lead:[493.9,0,587.3,0,784,0,587.3,0,493.9,0,392,0,587.3,0,0,0] },
  ];
  const BOSS_NODES = { active:false, timer:null, step:0, boss:false };
  function setBoss(on) { if(on || BOSS_NODES.boss)setBattle(on,true); }
  function setCombat(on) { if(on || !BOSS_NODES.boss)setBattle(on,false); }
  function setBattle(on,boss) {
    if(!ctx)return;
    if(on && BOSS_NODES.active && BOSS_NODES.boss===boss)return;
    if(BOSS_NODES.active){
      BOSS_NODES.active=false;clearInterval(BOSS_NODES.timer);BOSS_NODES.timer=null;
      const previous=BOSS_NODES.bus;BOSS_NODES.bus=null;
      if(previous){previous.gain.setValueAtTime(previous.gain.value,ctx.currentTime);previous.gain.linearRampToValueAtTime(0,ctx.currentTime+.2);setTimeout(()=>{try{previous.disconnect();}catch(e){}},250);}
    }
    if(!on){syncLayers();return;}
    stopVoice();stopLayers();BOSS_NODES.active=true;BOSS_NODES.boss=boss;BOSS_NODES.step=0;
    const bus=ctx.createGain();bus.gain.value=1;bus.connect(musicBus);BOSS_NODES.bus=bus;
    // 112 / 144 BPM, eighth-note ostinato and layered drums. Boss keeps the
    // existing melodic identity but adds urgency and a lower octave answer.
    const interval=60000/(boss?144:112)/2;
    const beat=()=>{
      if(!BOSS_NODES.active || !enabled || hostSuspended)return;
      const i=BOSS_NODES.step++,pos=i%16,bar=BOSS_BARS[Math.floor(i/16)%BOSS_BARS.length];
      if(pos===0)bar.chord.forEach((f,n)=>tone(f,interval*7/1000,'triangle',n===0?.012:.006,true,0,bus,.08));
      const chord=bar.chord[(pos%4)%3];
      tone(chord*(pos%4===3?2:1),interval*.8/1000,'triangle',boss?.028:.018,true,0,bus,.015);
      if(pos%4===0 || (boss && pos%4===3)){
        tone(bar.bass/2,.20,'sine',boss?.085:.060,false,-30,bus,.006);
        tone(bar.bass,.20,'triangle',.012,false,-12,bus,.012);
      }
      if(pos%4===2){noiseHit(.11,boss?.032:.022,1300,'bandpass',bus);tone(145,.06,'triangle',.016,false,-35,bus,.004);}
      if(pos%2===1)noiseHit(.035,boss?.009:.006,4300,'highpass',bus);
      const lead=bar.lead[pos];
      if(lead){tone(lead,interval*1.2/1000,'triangle',boss?.040:.023,true,0,bus,.025);if(boss)tone(lead/2,.35,'triangle',.015,true,0,bus,.025);}
    };
    beat();BOSS_NODES.timer=setInterval(beat,interval);
  }

  return { setHostSuspended, setFilmPlaying, playVoice, stopVoice, toggleVoice, voiceState, init, toggle, toggleSfx, sfxState, sceneState, setScene, setFire, setEnv, setWeather, setBoss, setCombat, setTension, playEnding, motif, play, notify, out, toggleAmbient, ambientState, enabledState };
})();
