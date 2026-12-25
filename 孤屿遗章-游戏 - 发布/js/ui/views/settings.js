/* settings：只读游戏查询并发送操作，拥有本功能的视图实现。 */
const SettingsView = (() => {
  const QQ_GROUP='1014679931';
  const APK_DOWNLOAD_URL='https://guyuyizhang.top:8443/download.html';
  function create(deps) {
    const itemIcon=(...args)=>deps.itemIcon(...args);
    const S=(...args)=>deps.S(...args);
    const esc=(...args)=>deps.esc(...args);
    const inlineHelp=(...args)=>deps.inlineHelp(...args);
    const centerToast=(...args)=>deps.centerToast(...args);
    const skinOn=(...args)=>deps.skinOn(...args);
    const skinName=(...args)=>deps.skinName(...args);
    let guideRead = false;
    try { guideRead = localStorage.getItem('guyuyizhang_guide_read') === '1'; } catch (e) {}

    function guideBadge() {
      return guideRead ? '' : '<span class="guide-unread-dot" role="img" aria-label="未读攻略"></span>';
    }

    function markGuideRead() {
      guideRead = true;
      try { localStorage.setItem('guyuyizhang_guide_read', '1'); } catch (e) {}
      document.querySelectorAll('.guide-unread-dot').forEach(dot => dot.remove());
    }
function roadAmbushOn() {
    const st = S();
    return !st || !st.settings || st.settings.roadAmbush !== false;
  }

function backupSummary(info) {
    if(!info.ok)return info.reason;
    return [info.currentGame ? `第 ${info.day} 天 · ${DIFFICULTIES[info.difficulty]?.name || info.difficulty}` : '旧版账号备份（不覆盖当前局）',
      info.version,info.checked?'完整性校验通过':'旧码无校验信息'].filter(Boolean).join(' · ');
  }

function downloadBackup(text, {original = false} = {}) {
    if (!text) { centerToast('导出失败，请重试'); return; }
    const host = window.GuyuFileBackup;
    const exportFile = original ? host?.saveOriginal : host?.save;
    if (exportFile) { exportFile(text); return; }
    const url = URL.createObjectURL(new Blob([text], {type:'text/plain;charset=utf-8'}));
    const link = document.createElement('a');
    const fileType = original ? 'original-save-' : 'save-';
    link.href = url;
    link.download = 'Isle-of-Lost-Chapters-' + fileType + new Date().toISOString().replace(/[:.]/g,'-') + '.txt';
    document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
  }

function settingsModal() {
    const btn = (v, label, on) => `<button class="mini-btn ${on ? 'active' : ''}" data-set="${v}">${label}</button>`;
    const tgl = (v, label, on) => `<button class="mini-btn ${on ? 'active' : ''}" aria-pressed="${!!on}" data-set="${v}">${label} ${on ? '开' : '关'}</button>`;
    return `<div class="modal-title">设 置</div>
      <div class="help-list">
        ${CoopSession.active() ? '<div class="help-item"><b>双人联机</b><div class="set-inline"><button class="mini-btn" data-open="roomRules">模式说明</button></div></div>' : ''}
        <div class="help-item settings-language"><b>语言 / Language</b>${window.Locale?Locale.control():''}</div>
        <div class="help-item"><b>声音</b><span>关掉音乐，也能听见海浪和篝火声。</span>
          <div class="set-inline">${tgl('audio:music', '音乐', AudioFX.enabledState())}${tgl('audio:sfx', '音效', AudioFX.sfxState())}${tgl('audio:voice', '角色语音', AudioFX.voiceState())}${tgl('audio:amb', '环境音', AudioFX.ambientState())}</div></div>
        ${S()?.day<=7 && S().difficulty!=='dev' ? `<div class="help-item"><b>上岸提示</b><span>上岛的前七天，偶尔给你指个路。关掉也能照常探索。</span><div class="set-inline">${tgl('shoreHints','上岸提示',!!S().settings?.shoreHints)}</div></div>` : ''}
         ${S() ? `<div class="help-item"><b>自动取用工具</b><span>自动挑把等级最高的工具，照常消耗耐久，工具栏不变。在营地能用仓库里的，出门只用随身带的。</span><div class="set-inline">${tgl('autoTools','自动取用工具',Game.autoToolsEnabled())}</div></div>` : ''}
        <div class="help-item"><b>操作方式</b><div class="set-inline">${btn('nav:compass','悬浮导航',!deps.bottomNav)}${btn('nav:bottom','底栏操作',deps.bottomNav)}</div></div>
        <div class="help-item"><b>动画倍速</b><div class="set-inline">${[1,2,3].map(n=>btn('anim:'+n,n+'×',deps.animSpeed===n)).join('')}</div></div>
        <div class="help-item"><b>日志栏</b>
          <div class="set-inline log-options">
            <span><span class="set-lbl">显示</span>${btn('log:always', '常驻', deps.logMode === 'always')}${btn('log:fade', '3 秒淡出', deps.logMode === 'fade')}${btn('log:hidden', '隐藏', deps.logMode === 'hidden')}</span>
            <span><span class="set-lbl">宽度</span>${btn('logw:tiny', '窄', deps.logSize === 'tiny')}${btn('logw:narrow', '中', deps.logSize === 'narrow')}${btn('logw:mid', '宽', deps.logSize === 'mid')}</span>
            <span><span class="set-lbl">字号</span>${btn('logfont:small', '小', document.body.classList.contains('log-font-small'))}${btn('logfont:medium', '中', !document.body.classList.contains('log-font-small'))}</span>
          </div></div>
        <div class="help-item"><b>场景上下滑动</b><span>关闭后小场景保持比例裁取画面，热点保留原位；大地图、日志和列表仍可滚动。</span><div class="set-inline">${tgl('sceneScroll','上下滑动',deps.sceneScroll)}</div></div>
        <div class="help-item"><b>当前目标</b><span>在营地显示下一步</span>
          <select class="mini-btn" data-track aria-label="当前目标">${Object.entries({auto:'跟随进度',pirate:'海盗头目',dive:'下潜准备',furnace:'高炉'}).map(([id,name])=>`<option value="${id}" ${deps.objectiveTrack===id?'selected':''}>${name}</option>`).join('')}</select>
          <div class="set-inline"><button class="mini-btn ${deps.showObjective ? 'active' : ''}" data-set="obj:on">显示</button><button class="mini-btn ${!deps.showObjective ? 'active' : ''}" data-set="obj:off">关闭</button></div></div>
        <div class="help-item"><b>皮肤包</b><span>当前：<b>${skinName()}</b></span>
          <div class="set-inline">${deps.SKINS.filter(s => s.id !== 'ink' && (s.id!=='armory' || Game.skinOwned('armory'))).map(s => Game.skinOwned(s.id)
            ? btn('skin:' + s.id, s.id === 'seasons' ? s.name + ' · 免费' : s.name, skinOn(s.id))
            : `<button class="mini-btn" data-askin="${s.id}">🔒 ${s.name} · ${Game.skinCost()} 魂点</button>`).join('')}${btn('skinoff:1', '墨白原味（全部关闭）', deps.skinSet.size === 0)}</div></div>
        <div class="help-item"><b>本地存档</b><span>进度保存在当前设备。换设备前请先导出备份。</span><div class="set-inline"><button class="mini-btn" data-codex="export">导出备份</button><button class="mini-btn" data-codex="import">导入存档</button></div><span class="help-sub">版本 ${(typeof window !== 'undefined' && window.BUILD_VER) || '（未知版本）'}</span></div>
        <div class="help-item"><b>图鉴</b><div class="set-inline"><button class="mini-btn" data-open="collection">打开图鉴${NoticeBadges.dot('collection')}</button></div></div>
      </div>`;
  }

function guideContent() {
    const pages = GUIDE;
    deps.guidePage = Math.max(0, Math.min(pages.length - 1, deps.guidePage));
    const page = pages[deps.guidePage];
    return `<div class="guide-nav"><button data-guide-step="-1" ${deps.guidePage===0?'disabled':''}>上一页</button><select data-guide-page aria-label="攻略章节">${pages.map((p,i)=>`<option value="${i}" ${i===deps.guidePage?'selected':''}>${esc(p.title)}</option>`).join('')}</select><button data-guide-step="1" ${deps.guidePage===pages.length-1?'disabled':''}>下一页</button><span>${deps.guidePage+1}/${pages.length}</span></div><section class="guide-page"><h3>${esc(page.title)}</h3>${page.steps.map((text,i)=>`<p><b>${i+1}. </b>${esc(text)}</p>`).join('')}</section>`;
  }

function guideModal() {
    const end=GUIDE.findIndex(page=>page.title==='通关与结局');
    const shortcut=end>=0&&deps.guidePage!==end?`<button data-guide-endings="${end}">结局条件</button>`:'';
    return `<div class="modal-title">全流程攻略${shortcut}</div>${guideContent()}<div class="modal-actions"><button id="modal-close">关闭</button></div>`;
  }

function adProvider() { return typeof NativeAds!=='undefined' && NativeAds.supported() ? NativeAds : typeof TapAds!=='undefined' ? TapAds : null; }
function adAvailable() { const provider=adProvider(); return !!provider && provider.supported() && !provider.busy(); }

function watchAd(action, done) {
    if (!adAvailable()) { done({ok:false,reason:'广告暂不可用，请稍后再试。'}); return; }
    const provider=adProvider();
    const frozen=Game.timeFrozen(), panels=[document.querySelector('#modal .modal-content')].filter(Boolean);
    panels.forEach(p=>p.inert=true); Game.setTimeFreeze(true);
    let applied;
    provider.onReward(()=>{applied=action();});
    provider.showRewardedVideo(result=>{
      panels.forEach(p=>p.inert=false); Game.setTimeFreeze(frozen);
      done(result.ok && applied ? applied : {ok:false,reason:result.reason || '奖励未能领取，请稍后再试。'});
    });
  }

// 柜里每件东西都能先看用途。价格与结算仍读同一个商品表。
function goodsUse(id,item) {
    switch (id) {
      case 'divineBow': return `每场战斗第一次射中必定暴击。耐久 ${DURA[id]}，用坏了不能修。`;
      case 'divineArmor': return `防御 +${item.def}。挨打掉血后，回 ${item.hitHeal} 点血。致命一击救不回来。`;
      case 'divinePack': return `背包多 ${item.packCapacity} 格。人在外面，也能把东西存回当地仓库。`;
      case 'namecard': return '花半小时给武器取个名，伤害永久加 1。每把只能取一次。';
      case 'satchel': return '装进神物栏后，每小时检查一次。饱食或水分低于 50，就帮你从背包或当地储藏处找吃的、喝的。';
      case 'atlantisSeed': return '装进神物栏就能在水下呼吸。还得穿潜水服，氧气罩可以留在岸上。';
      case 'shadowLamp': return '摆在营地，灯里会映出伙伴的影子。每个存档都能摆。';
      default: return item.desc || '';
    }
  }

function bindShop(m) {
    const showModal=deps.showModal;
    const watch=m.querySelector('#watch-reward-ad');
    if(watch)watch.onclick=()=>{
      const info=Game.adRewardState(),run=S()?._runId;
      if(!info.canClaim){centerToast(info.reason);return;}
      watchAd(()=>Game.claimAdReward(run,info.today),r=>{showModal('adshop');centerToast(r.ok?`获得 ${r.amount} ${Game.adCurrencyName()}。`:r.reason);});
    };
    m.querySelectorAll('[data-adbuy]').forEach(b=>b.onclick=()=>{
      const id=b.dataset.adbuy,shop=Game.adShopState(),goods=shop.goods.find(g=>g.id===id);
      if (!goods || goods.owned) return;
      const item=goods.cosmetic?goods:ITEMS[id] || RELICS[id], currency=Game.adCurrencyName();
      const missing=goods.cost-shop.coins;
      const back=()=>showModal('adshop');
      const delivery=goods.cosmetic?'':S()?.difficulty==='legend'?'买好会寄到邮箱，换个难度才能领。':'买好后去邮箱领。';
      showModal('overlay',{
        title:missing>0?'物品介绍':'确认购买', compact:true,
        product:{id,name:item.name,price:`${goods.cost} ${currency}`},
        text:[goodsUse(id,item),missing>0?`再攒 ${missing} ${currency}就够了。`:delivery].filter(Boolean).join('\n'),
        choices:missing>0?[{label:'返回',ok:back}]:[
          {label:'确认购买',ok:()=>{const r=Game.buyAdShop(id);back();centerToast(r.msg||r.reason);}},
          {label:'取消',ok:back}
        ]
      });
    });
    const gift=m.querySelector('[data-shop-gift]');if(gift)gift.onclick=()=>{if(gift.disabled)return;gift.disabled=true;const r=Game.claimDailyGift();showModal('adshop');centerToast(r.msg||r.reason);};
    m.querySelectorAll('[data-shop-exchange]').forEach(b=>b.onclick=()=>showModal('shopExchange'));
    m.querySelectorAll('[data-adexchange]').forEach(b=>b.onclick=()=>{const r=Game.exchangeAdCoins(Number(m.querySelector('#star-exchange-qty').value));centerToast(r.msg || r.reason);showModal('adshop');});
    m.querySelectorAll('[data-soulexchange]').forEach(b=>b.onclick=()=>{const r=Game.exchangeSoulForStars(Number(m.querySelector('#star-exchange-qty').value));centerToast(r.msg || r.reason);showModal('adshop');});
  }

function adShopModal() {
    const shop=Game.adShopState(), soul=Game.metaState().soul || 0,currency=Game.adCurrencyName();
    const reward=Game.adRewardState(), provider=adProvider(), tapShop=!!provider && provider.enabled();
    const gift=Game.dailyGiftState();
    const videoHelp=tapShop ? `看完广告得 3～6 ${currency}。今天已领 ${reward.uses}/${reward.limit} 次。${reward.reason || (!adAvailable()?'广告暂不可用':'')} ` : '';
    const videoLabel=`看广告领星之点 · ${reward.reason || (!adAvailable()?'广告暂不可用':`3～6 ${currency} · ${reward.uses}/${reward.limit}`)}`;
    const video=tapShop ? `<button id="watch-reward-ad" class="shop-video-button" title="${esc(videoLabel)}" aria-label="${esc(videoLabel)}" ${!reward.canClaim || !adAvailable()?'disabled':''}><span class="shop-video-seal" aria-hidden="true">▶</span></button>` : '';
    return `<div class="modal-title shop-title${tapShop?' shop-title-video':''}"><b>售物柜</b><div class="shop-tools"><span>◇ ${shop.coins} · 魂点 ${soul}</span><button data-shop-exchange>兑换</button>${video}${inlineHelp(`${videoHelp}15 魂点兑换 1 ${currency}，1 ${currency}兑换 15 魂点。点商品看用途。点数跨局保留，摆件各档都能用。物资寄到邮箱，传奇档不能领。`)}</div></div>
      <div class="shop-cabinet">${shop.goods.map(g=>{const item=g.cosmetic?g:ITEMS[g.id] || RELICS[g.id];return `<button class="cabinet-cell cabinet-product" data-adbuy="${g.id}" aria-label="查看${esc(item.name)}，${g.cost}${currency}，${g.owned?"已收藏":g.cosmetic?"跨档共用":"发到邮箱"}" ${g.owned?'disabled':''}><span class="cabinet-item">${itemIcon(g.id)}<b>${esc(item.name)}</b></span><small class="cabinet-price">${g.owned?"已收藏":"◇ "+g.cost}</small></button>`;}).join('')}
      ${Array.from({length:Math.max(0,11-shop.goods.length)},()=>'<div class="cabinet-cell cabinet-empty" aria-hidden="true"></div>').join('')}<button class="cabinet-cell cabinet-gift" data-shop-gift ${gift.canClaim?'':'disabled'}><span class="shop-gift-seal" aria-hidden="true">◇</span><b>每日赠礼</b><small>${gift.canClaim?'免费领取':'今日已领取'}</small>${NoticeBadges.dot('adshop')}</button></div>`;
  }

function shopExchangeModal() {
    const coins=Game.adShopState().coins,soul=Game.metaState().soul||0,currency=Game.adCurrencyName();
    return `<div class="modal-title">魂点兑换</div><div class="overlay-text">◇ ${coins} · 魂点 ${soul}<br>15 魂点 ⇄ 1 ${currency}</div><div class="cabinet-controls"><label for="star-exchange-qty">兑换数量</label><input id="star-exchange-qty" aria-label="兑换数量" type="number" min="1" max="${Math.max(coins,Math.floor(soul/15),1)}" value="1"></div><div class="modal-actions"><button data-soulexchange ${soul<15?'disabled':''}>换${currency}</button><button data-adexchange ${coins<1?'disabled':''}>换魂点</button><button id="modal-close">返回</button></div>`;
  }

function mailboxModal() {
    const tabs = [['mail','邮箱'],['code','兑换码'],['event','活动']];
    // 新兑换的奖励排在前面，领取仍用原邮件下标。
    const mbox = Game.mailboxList().sort((a,b)=>(b.fromCode?b.i+1:0)-(a.fromCode?a.i+1:0));
    const st = S() || {};
    const isLegend = st.difficulty === 'legend';
    let inner = '';
    if (deps.mailTab === 'mail') {
      // 传奇难度不能领物资邮件（物品/神物/魂点）——按钮直接置灰并写明原因，别让玩家点了才发现
      const supplyMail = (x) => !!(x && !x.notice && (x.item || x.relic || x.soul || x.adCoins));
      inner = mbox.length ? mbox.map(x => {
        const blocked = isLegend && supplyMail(x);
        const btn = blocked
          ? `<button class="mini-btn lockedb" disabled title="传奇模式下不能领取物资邮件">传奇档不可领</button>`
          : `<button class="mini-btn" data-claimmail="${x.i}">${x.notice ? '知道了' : '领取'}</button>`;
        const why = blocked ? `<div class="mail-body" style="color:#a8382a">传奇难度下不能领取物资邮件。先替你留着，换个难度再来领。</div>` : '';
        return x.notice
        // ⚠️ 兼容老存档：以前发出去的公告邮件里 body 可能是数组（没归一化），
        //    直接 String(数组) 会变成逗号拼成一整行 —— 这里统一按行拆。
        ? `<div class="help-item"><b>📣 ${esc(x.title)}${x.date ? ` <small>（${esc(x.date)}）</small>` : ''}</b><div class="mail-body">${(Array.isArray(x.body) ? x.body.join('\n') : String(x.body || '')).split('\n').map(t => `<div>${esc(t)}</div>`).join('')}</div>${btn}</div>`
        : `<div class="help-item mail-reward"><b>${x.item === 'divineBow' ? '◈ 限定 · ' : ''}${x.relic ? `◈ 神物 · ${esc(RELICS[x.relic].name)}` : (x.item ? `${ITEMS[x.item].glyph} ${esc(ITEMS[x.item].name)}×${x.qty}` : [x.soul && `魂点 ×${x.soul}`,x.adCoins && `${esc(Game.adCurrencyName())} ×${x.adCoins}`].filter(Boolean).join(' + '))}</b><span>${x.item === 'divineBow' ? esc(ITEMS.divineBow.desc) + (x.dur !== undefined ? `（剩余耐久 ${x.dur}）` : '') : (x.relic ? esc(RELICS[x.relic].desc) : x.fromCode ? '兑换码奖励' : x.title ? esc(x.title) : '来自官方邮件')}</span>${why}${btn}</div>`;
      }).join('') : '<div class="hint">还没有新邮件。</div>';

    } else if (deps.mailTab === 'code') {
      inner = isLegend
        ? `<div class="overlay-text">兑换后去邮箱领。通用码每人一次，专属码只能用一次。</div><div class="mail-body" style="color:#a8382a"><b>传奇难度下不能兑换物资</b>。兑换码不会被消耗，换个难度再用。</div><div class="batch-row"><span>兑换码</span><input id="redeem-code" autocomplete="off" spellcheck="false" autocorrect="off" inputmode="text" aria-label="兑换码" style="flex:1" maxlength="64" placeholder="传奇档不可兑换" disabled></div><div class="modal-actions"><button id="redeem-do" disabled>不可兑换</button></div>`
        : `<div class="overlay-text">兑换后去邮箱领。通用码每人一次，专属码只能用一次。</div><div class="batch-row"><span>兑换码</span><input id="redeem-code" autocomplete="off" spellcheck="false" autocorrect="off" inputmode="text" aria-label="兑换码" style="flex:1" maxlength="64" placeholder="输入兑换码"></div><div class="modal-actions"><button id="redeem-do">兑 换</button></div>`;
    } else {
      // 核心补偿那段文案已撤下（CORE4 这个码本身还在，可以私下发给受影响的玩家）
      // 建议表只收意见。群礼的实际兑换码由作者发在群公告里。
      inner = IslandLetter.entry()+`<section class="overlay-text event-group">
        <div class="group-address"><b>进群领 30 星之点</b>
          <div class="group-number"><label for="group-number">QQ群</label>
          <input id="group-number" readonly data-no-translate inputmode="none" spellcheck="false" value="${QQ_GROUP}">
          <button type="button" class="mini-btn" data-copy-group>复制群号</button></div>
        </div>
        <p>群公告里有兑换码，兑完去邮箱领。每个游戏账号限领一次。</p>
      </section>
      <div class="overlay-text"><b>通用兑换码</b><br><code>QQ${QQ_GROUP}</code>　命名牌 ×1<br><code>GUYU2026</code>　魂点 ×50</div>
      <section class="overlay-text event-review"><b>想聊聊游戏？</b><p>喜欢哪儿，玩腻了哪儿，都欢迎在论坛说。</p></section>`
        + `<div class="overlay-text event-ad"><b>【小广告】</b><br>中式心理咨询可加 QQ <code>1840585640</code>。</div>`;
      inner+=`<details class="overlay-text event-download">
        <summary>安卓独立测试版 · 历史下载</summary>
        <p>这是安卓 1.14 旧版。想接着玩这局，留在当前版本就好。</p>
        <p>换设备前，去「菜单 → 备份·读档」导出备份。新设备装好相同或更新版本，再点「导入存档」。</p>
        <div class="download-address"><input data-apk-url data-no-translate type="text" readonly inputmode="none" spellcheck="false" aria-label="APK下载网址" value="${APK_DOWNLOAD_URL}"><button type="button" data-copy-apk-url>复制下载网址</button></div>
        <p data-apk-copy-status role="status" aria-live="polite">复制网址，用浏览器打开。</p>
      </details>`;
    }
    return `<div class="modal-title">邮箱 · 兑换 · 活动</div><div class="tabs">${tabs.map(([k,l]) => `<button class="tab ${deps.mailTab===k?'active':''}" data-mailtab="${k}">${l}${NoticeBadges.dot(k)}</button>`).join('')}</div><div>${inner}</div><div class="modal-actions"><button id="modal-close">关 闭</button></div>`;
  }
    function bindMailbox(root) {
      IslandLetter.bindCopy(root.querySelector('[data-copy-group]'),root.querySelector('#group-number'),QQ_GROUP,ok=>{
        centerToast(ok?'群号已复制，去 QQ 搜群就能找到。':'长按群号就能复制。');
      });
      IslandLetter.bindCopy(root.querySelector('[data-copy-apk-url]'),root.querySelector('[data-apk-url]'),APK_DOWNLOAD_URL,ok=>{
        const message=ok?'网址已复制，请到系统浏览器粘贴打开下载。':'自动复制失败，请长按网址复制，再到系统浏览器打开。';
        const status=root.querySelector('[data-apk-copy-status]');
        if(status)Locale.syncText(status,message);
        centerToast(message);
      });
    }
    function bindSettings(m) {
      const track=m.querySelector('[data-track]');
      if(track)track.onchange=()=>{
        deps.objectiveTrack=track.value;
        try{localStorage.setItem('guyuyizhang_track',track.value);}catch{}
        deps.setShowObjective(true);
        m.querySelectorAll('[data-set^="obj:"]').forEach(b=>b.classList.toggle('active',b.dataset.set==='obj:on'));
      };
      m.querySelectorAll('[data-set]').forEach(b => b.onclick = () => {
        const v = b.dataset.set;
        const settingsScroll=m.querySelector('.help-list')?.scrollTop||0;
        AudioFX.init();
        if (v === 'audio:music') AudioFX.toggle();
        else if (v === 'audio:sfx') AudioFX.toggleSfx();
        else if (v === 'audio:voice') AudioFX.toggleVoice();
        else if (v === 'audio:amb') AudioFX.toggleAmbient();
        else if (v === 'music:on' && !AudioFX.enabledState()) AudioFX.toggle();
        else if (v === 'music:off' && AudioFX.enabledState()) AudioFX.toggle();
        else if (v === 'sfx:on' && !AudioFX.sfxState()) AudioFX.toggleSfx();
        else if (v === 'sfx:off' && AudioFX.sfxState()) AudioFX.toggleSfx();
        else if (v === 'amb:on' && !AudioFX.ambientState()) AudioFX.toggleAmbient();
        else if (v === 'amb:off' && AudioFX.ambientState()) AudioFX.toggleAmbient();
        else if (v==='shoreHints') Game.setShoreHints(!S().settings?.shoreHints);
        else if (v==='autoTools') {const r=Game.setAutoTools(!Game.autoToolsEnabled());if(!r.ok)centerToast(r.reason);}
        else if (v.startsWith('anim:')) {
          deps.animSpeed=Number(v.slice(5));
          try { localStorage.setItem('guyuyizhang_anim',String(deps.animSpeed)); } catch (_) {}
        }
        else if (v==='nav:compass'||v==='nav:bottom') {
          deps.setBottomNav(v==='nav:bottom');
          if(S()){deps.fitStage();deps.render();}
        }
        else if (v==='sceneScroll') { deps.sceneScroll=!deps.sceneScroll;try{localStorage.setItem('guyuyizhang_scene_scroll',deps.sceneScroll?'1':'0');}catch(e){} deps.scenePanY=0;deps.mapPanY=0;deps.fitStage();deps.render(); }
        else if (v === 'obj:on') deps.setShowObjective(true);
        else if (v === 'obj:off') deps.setShowObjective(false);
        else if (v.startsWith('log:')) deps.setLogMode(v.slice(4));
        else if (v.startsWith('logw:')) deps.setLogSize(v.slice(5));
        else if (v.startsWith('logfont:')) {
          try { localStorage.setItem('guyuyizhang_logfont',v.slice(8)); } catch (_) {}
          document.body.classList.toggle('log-font-small',v.endsWith(':small'));
        }
        else if (v.startsWith('skin:')) {
          const id = v.slice(5);
          const wasOn = skinOn(id);
          deps.enableSkin(id, !wasOn);
          const nm = (deps.SKINS.find(s => s.id === id) || {}).name || id;
          deps.addLog(wasOn ? `已关闭皮肤包「${nm}」——当前：${skinName()}。` : `已开启皮肤包「${nm}」——当前：${skinName()}。`, 'sys');
        }
        else if (v === 'skinoff:1') {
          deps.clearSkins();
          deps.addLog('已切回墨白原味（皮肤包全部关闭）。', 'sys');
        }
        deps.showModal('settings');
        if(m.querySelector('.help-list'))m.querySelector('.help-list').scrollTop=settingsScroll;
      });
      m.querySelectorAll('[data-askin]').forEach(b => b.onclick = () => {
        const id = b.dataset.askin;
        const r = Game.unlockSkin(id);
        if (r.ok) {
          deps.enableSkin(id, true);
          const nm = (deps.SKINS.find(s => s.id === id) || {}).name || id;
          deps.addLog(`已解锁皮肤包「${nm}」（消耗 ${r.cost} 魂点，现有 ${Game.metaState().soul}）。`, 'good');
          try { centerToast(`解锁成功：${nm}`); } catch (e) {}
          try { AudioFX.play('good'); } catch (e) {}
        } else {
          deps.addLog(r.reason, 'warn');
          try { centerToast(r.reason); } catch (e) {}
        }
        deps.showModal('settings');
      });
    }
    return Object.freeze({bindSettings,guideBadge,markGuideRead,roadAmbushOn,backupSummary,downloadBackup,settingsModal,guideContent,guideModal,adAvailable,watchAd,bindShop,adShopModal,shopExchangeModal,mailboxModal,bindMailbox});
  }
  return Object.freeze({create});
})();
