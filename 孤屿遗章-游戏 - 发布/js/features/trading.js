/* trading：业务规则的唯一实现；Game 保留调用接口与装配。 */
const TradingRules = (() => {
  function create(deps) {
    const gameState=deps.gameState;
    const log=(...args)=>deps.log(...args);
    const change=(...args)=>deps.change(...args);
    const invCount=(...args)=>deps.invCount(...args);
    const hasItem=(...args)=>deps.hasItem(...args);
    const notifyBagFull=(...args)=>deps.notifyBagFull(...args);
    const addItem=(...args)=>deps.addItem(...args);
    const removeItem=(...args)=>deps.removeItem(...args);
    const gainItem=(...args)=>deps.gainItem(...args);
    const seasonInfo=(...args)=>deps.seasonInfo(...args);
    const isNight=(...args)=>deps.isNight(...args);
    const diaryAdd=(...args)=>deps.diaryAdd(...args);
    const supplyCount=(...args)=>deps.supplyCount(...args);
    const takeSupply=(...args)=>deps.takeSupply(...args);
    const merchantSupplySites=(...args)=>deps.merchantSupplySites(...args);
    const merchantSellCount=(...args)=>deps.merchantSellCount(...args);
    const materialSupplySites=(...args)=>deps.materialSupplySites(...args);
    const matsOk=(...args)=>deps.matsOk(...args);
    const takeMats=(...args)=>deps.takeMats(...args);
    const fitsInBag=(...args)=>deps.fitsInBag(...args);
function seasonPriceMul() { const s = seasonInfo(); return s.name === '冬' ? 1.2 : (s.name === '秋' ? 1.0 : 0.9); }

function fameDisc() { return gameState.run.fame >= 2 ? 0.9 : (gameState.run.fame >= 1 ? 0.95 : 1); }

const SELL_SUP = 0.7;

function priceOf(base, isBuyFromPlayer, id, currency) {
    let p = base;
    if (!isBuyFromPlayer) p = Math.round(base * seasonPriceMul() * fameDisc());
    else {
      p = Math.round(base * seasonPriceMul() * SELL_SUP);
      // 冬季溢价：兽皮之类冬天行情好（数据里给物品标 winter 倍率，例：兽皮 ×1.5）
      if (ITEMS[id] && ITEMS[id].winter && seasonInfo().name === '冬') p = Math.round(p * ITEMS[id].winter);
    }
    return Math.round(p * priceJitter(id) / 100);
  }

function priceJitter(id) {
    let h = 0;
    const s = String(id || '') + '#' + (gameState.run.day || 1);
    for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 1000003;
    return 90 + (h % 21);   // 90 ~ 110
  }

function sellToMerchant(id, qty, list, isBlack, isTown) {
    // 剧情遗物可在旧档中补领；禁止出售，避免回祭坛反复领取刷贝壳币。
    if (id === 'relic') { log('山顶祭坛的仪式还要用这件遗物，不能卖。', 'warn'); return; }
    const entry = list.find(e => e.id === id);
    if (!entry) return;
    if (merchantSellCount(id,list)<qty) { log('货物不够。', 'warn'); return; }
    const price = priceOf(entry.base, true, id);
    // ⚠️ 背包满了就别卖：否则货扣了、贝壳币却塞不进去 → 货凭空消失
    const gain = price * qty;
    if (!fitsInBag({ beibi: gain })) { log('背包装不下卖货的钱，先腾一格吧。', 'warn'); notifyBagFull(); return; }
    if(!takeSupply(id,qty,merchantSupplySites(list)))return;
    gameState.run.sold[id] = (gameState.run.sold[id] || 0) + qty;   // 仅留存销量统计，当前不参与定价
    addItem('beibi', gain);
    log(`卖出 ${ITEMS[id].name}×${qty}，获得贝壳币×${gain}。`, 'good');
    if (id === 'anctDevice') {
      gameState.run.atlantis = gameState.run.atlantis || {}; gameState.run.atlantis.whispers = (gameState.run.atlantis.whispers || 0) + qty;
      const W = ['「看见这道槽了吗？把装置嵌进管道，就能控制源能往哪儿流。」','「认得这个印记吗？是灯塔的。那时候哨站的人夜里接船，全靠这盏灯认路。点灯用的也是源能。」','「你看，通往王廷的那一格都快磨平了。给护罩供能的这一格，倒跟新的一样。」','「你下次潜下去，看看还有哪根管子在供能。沿着它找，就知道源能都送去哪儿了。」'];
      log('情报贩子把装置翻了个面，指给你看上面的刻痕。' + W[Math.min(gameState.run.atlantis.whispers - 1, W.length - 1)], 'blue');
    }
    change();
  }

function buyFromMerchant(id, qty, list, isBlack) {
    const entry = list.find(e => e.id === id);
    if (!entry) return;
    // 图纸是"学会"而不是囤货：每种图纸全局只卖一次，且不允许一次买多份
    const isBp = entry.kind === 'bp' || (ITEMS[id] && ITEMS[id].cat === 'bp');
    if (isBp && hasItem(id)) { log(`${ITEMS[id].name}已经买过了，不用再买。`, 'warn'); return; }
    if (isBp) qty = 1;
    const currency = entry.currency || 'beibi';
    const price = priceOf(entry.base, false, id);
    const curName = currency === 'coin' ? '金币' : '贝壳币';
    let n = qty, cost = price * n;
    if (deps.tradeFunds(currency) < cost) {
      // 兜底：买不起这么多就自动降到买得起的最大数量，避免"点了没反应"
      n = Math.floor(deps.tradeFunds(currency) / Math.max(1, price));
      if (n <= 0) { log(`${curName}不够（每个 ${price}，需要 ${price * qty}）。`, 'warn'); return; }
      cost = price * n;
      log(`${curName}只够买 ${n} 个，已按 ${n} 个结算。`, 'warn');
    }
    // ⚠️ 背包满了就别扣钱：**在扣钱之前**先确认货装得下（把即将扣掉的货币一起算进去），
    //    免得钱花了、东西却没到手。（不要"先扣再退"——removeItem 会触发待收补发，数字会漂）
    if (!fitsInBag({ [id]: n }, { [currency]: cost })) {
      log(`背包塞不下 ${ITEMS[id].name}——先腾出空位再买。`, 'warn'); notifyBagFull(); return;
    }
    if (!deps.payTrade(currency,cost)) return;
    gainItem(id, n);
    log(`购入 ${ITEMS[id].name}×${n}，花费${curName}×${cost}。`, 'good');
    if(id==='seachart')log('有了海图，还得有能跑这条航线的船。先去船坞看一眼，再到地图上选航线。','sys');
    change();
  }

const FISHMAN_DEALS = [
    { id:'spear', item:'bpSourceSpear', name:'源质长枪图纸', need:{ goldIngot:2, tideSteel:4 } },
    { id:'armor', item:'bpSourceArmor', name:'源质重甲图纸', need:{ goldIngot:2, shipPlate:4, anctDevice:1 } },
    // relic:1 表示换的是**神物**（发到 S.relics，不是背包物品）—— 亚特兰蒂斯之种的游戏内交换来源（商城也可购买）
    { id:'seed',  relic:'atlantisSeed', name:'神物 · 亚特兰蒂斯之种', need:{ goldIngot:4, anctDevice:3, deepCoral:8 } },
    { id:'storage', capacity:20, name:'海底储物箱扩容 · +20格', need:{ shipPlate:5, deepCoral:8, tideSteel:2 } },
  ];

function fishmanTraded() { return (gameState.run.atlantis && gameState.run.atlantis.fishmanTraded) || {}; }

function fishmanDeals() {
    // ⚠️ 作者 2026-09-24 反馈："为什么人鱼我根本没交易却显示已经换过了" ——
    //    以前把"我在这台鱼人这儿换过"和"我手上已经有这件东西"混成了一个 traded 字段：
    //      traded: !!fishmanTraded()[d.id] || (d.relic ? S.relics.includes(...) : hasItem(d.item))
    //    于是**从交易机买过图纸**、或**兑换码拿过之种**的档，都会显示成"已经换过了"（其实压根没换）。
    //    现在拆成两个：
    //      traded = 真的在鱼人这儿换过（S.atlantis.fishmanTraded）
    //      owned  = 从别的途径已经有了（图纸看背包，神物看 S.relics）
    //    两者都**不再提供交换入口**（免得换重复、白扣材料），但界面文案必须各说各的。
    return FISHMAN_DEALS.map(d => ({
      ...d,
      traded: !!fishmanTraded()[d.id],
      owned: d.capacity ? !!(gameState.run.atlantis && gameState.run.atlantis.fishmanStorage) : d.relic ? (gameState.run.relics || []).includes(d.relic) : hasItem(d.item),
      need: { ...d.need },
    }));
  }

function fishmanBarter(dealId) {
    const deal = FISHMAN_DEALS.find(d => d.id === dealId);
    if (!deal) return { ok:false, reason:'人鱼这里没有这件东西。' };
    if (fishmanTraded()[deal.id]) return { ok:false, reason:'这件东西你已经跟她换过一次了。' };
    // 神物：已获得就不给重复
    if (deal.capacity) { if (gameState.run.atlantis && gameState.run.atlantis.fishmanStorage) return {ok:false,reason:'海底储物箱已经扩过一次了。'}; }
    else if (deal.relic) { if ((gameState.run.relics || []).includes(deal.relic)) return { ok:false, reason:'你已经有这件神物了。' }; }
    else if (hasItem(deal.item)) return { ok:false, reason:'你已经有这张图纸了。' };
    for (const id in deal.need) {
      if (!hasItem(id, deal.need[id])) return { ok:false, reason:`材料不足：${ITEMS[id].name}×${deal.need[id]}（你只有 ${invCount(id)}）。` };
    }
    for (const id in deal.need) removeItem(id, deal.need[id]);
    if (deal.capacity) {
      gameState.run.atlantis = gameState.run.atlantis || {};
      gameState.run.atlantis.fishmanStorage = deal.capacity;
      log('海底储物箱的容量增加了 20 格。还没建的话，建好后就能用上。', 'good');
    } else if (deal.relic) {
      gameState.run.relics = gameState.run.relics || [];
      gameState.run.relics.push(deal.relic);
      log(`你获得了神物【${RELICS[deal.relic].name}】——${RELICS[deal.relic].desc}`, 'good');
    } else {
      gainItem(deal.item, 1);
    }
    gameState.run.atlantis = gameState.run.atlantis || {}; gameState.run.atlantis.fishmanTraded = gameState.run.atlantis.fishmanTraded || {};
    gameState.run.atlantis.fishmanTraded[deal.id] = 1;
    if(!deal.capacity && !deal.relic)log(`你用材料换到了【${deal.name}】。`, 'good');
    change();
    return { ok:true };
  }

function vendorDevice() {
    const run = gameState.run;
    const price = 360;
    return { price, sold: run.atlantis?.deviceSoldDay === run.day };
  }

function buyVendorDevice() {
    const run = gameState.run;
    const id = 'anctDevice';
    const item = ITEMS[id].name;
    if (run.scene !== 'atlantis' || run.zone !== 'city' || run.combat || run.death || run.ending) {
      return {ok:false, reason:'请到沉没之城的交易机购买。'};
    }
    const {price, sold} = vendorDevice();
    if (sold) return {ok:false, reason:'今日的远古装置已经售出。'};
    if (deps.tradeFunds() < price) return {ok:false, reason:`需要 ${price} 贝壳币。`};
    if (!fitsInBag({[id]:1})) return {ok:false, reason:'背包装不下，请先腾出一格。'};
    const next = JSON.parse(JSON.stringify(run));
    const meta = JSON.parse(JSON.stringify(deps.metaState()));
    next.atlantis = next.atlantis || {};
    next.atlantis.deviceSoldDay = next.day;
    if (!gameState.preview(next,meta,()=>deps.payTrade('beibi',price))) return {ok:false,reason:`需要 ${price} 贝壳币。`};
    next.inv[id] = (next.inv[id] || 0) + 1;
    next.seen[id] = 1;
    meta.seenItems[id] = 1;
    const result = deps.persistPair(next, meta, false);
    if (result.ok) {
      log(`购入 ${item}×1，花费 ${price} 贝壳币。`, 'good');
      change();
    }
    return result;
  }

function laochaoAvailable() { return gameState.run.scene === 'camp' && gameState.run.laochao.arrived && !isNight(); }

function signalFlag() {
    if (gameState.run.laochao.arrived) { log('船已经靠岸了，不用再烧木头。', 'sys'); return; }
    if (gameState.run.flags.flagSignal) { log('信号已经发过了，等船靠岸吧。', 'sys'); return; }
    if (!gameState.run.furniture.flag) { log('先在营地建一面信号旗。', 'warn'); return; }
    if (!matsOk({ wood:5 })) { log('还需要 5 份木材才能点起狼烟。', 'warn'); return; }
    takeMats({wood:5});
    gameState.run.laochao.nextVisit = gameState.run.day + 1;
    gameState.run.flags.flagSignal = 1;
    log('烟升起来了。明天天气好的话，商船就能靠岸。', 'good');
    change();
  }

function doFirstTrade() {
    if (gameState.run.flags.firstTrade) { log('这笔生意已经做过了。', 'warn'); return; }
    if (supplyCount('smokedFish',gameState.run.scene==='camp'?materialSupplySites():[])<10) { log('需要 10 条熏鱼。', 'warn'); return; }
    takeSupply('smokedFish',10,gameState.run.scene==='camp'?materialSupplySites():[]);
    gainItem('salt', 1); gainItem('ironingot', 4); gainItem('seedCarrot', 1);
    gameState.run.flags.firstTrade = 1;
    log('老潮掂了掂那捆熏鱼，咧嘴笑了。「这么快就凑齐十条了？来，看看我给你带了啥！」', 'good');
    log('获得：盐×1、铁锭×4、萝卜种子×1。', 'good');
    log('老潮指着铁锭说「拿它打把铁斧吧。四块木头能多削一块板呢。等船修好了，记得去盐镇逛逛。」','sys');
    diaryAdd('我用十条熏鱼跟老潮换了盐、铁锭和萝卜种子。');
    change();
  }

function acceptCommission(c) {
    if (!c || !commissions().some(x => commissionKey(x) === commissionKey(c))) return { ok:false, reason:'这份委托上个季节就到期了。' };
    gameState.run.laochao.accepted = gameState.run.laochao.accepted || {};
    const key = commissionKey(c);
    if (gameState.run.laochao.done[key]) return { ok:false, reason:'委托已完成' };
    const a = gameState.run.laochao.accepted[key];
    if (c.target === 'pirateBoss') {
      if (gameState.run.flags.boss_pirateBoss) return {ok:false,reason:'头目已经被击败，去领赏吧。'};
      const {due,trackFrom}=deps.pirateSchedule();
      if (gameState.run.day<trackFrom) return {ok:false,reason:'现在追踪，等不到头目出海。去告示板看看日期吧。'};
      // Older saves may have started a trail that ends before the next sailing. Allow a fresh trail.
      if (a!==undefined && a<=gameState.run.day && a+2>=due) return {ok:false,reason:'已经在追踪头目了。'};
    } else if (a !== undefined && gameState.run.day <= a + 2) return { ok:false, reason:`委托进行中（第${a}~${a+2}天）` };
    gameState.run.laochao.accepted[key] = gameState.run.day;
    log(c.target==='pirateBoss' ? '开始追踪海盗头目。' : `接下了「${c.name}」。${c.text}`, 'good');
    change();
    return { ok:true, day: gameState.run.day };
  }

function commissions() {
    const season = seasonInfo().name;
    const pool = SEASONAL_COMMISSIONS[season] || [];
    const quarter = Math.floor((gameState.run.day - 1) / 15);
    const seed = String(gameState.run._runId || '') + ':' + quarter;
    let hash = 2166136261;
    for (const ch of seed) hash = Math.imul(hash ^ ch.charCodeAt(0), 16777619);
    const seasonal = pool.length ? [{ ...pool[(hash >>> 0) % pool.length], seasonal:true, quarter }] : [];
    return LAOCHAO.commissions.concat(seasonal);
  }

function commissionKey(c) { return c.seasonal ? `${c.id}@${c.quarter}` : c.id; }

function commissionDone(c) { return !!(gameState.run.laochao.done || {})[commissionKey(c)]; }

function commissionAccepted(c) { return (gameState.run.laochao.accepted || {})[commissionKey(c)]; }

function deliverySites() {return gameState.run.scene==='camp'?materialSupplySites():[];}
function commissionStock(id) {return supplyCount(id,deliverySites());}

function completeCommission(c) {
    if (!c || !commissions().some(x => commissionKey(x) === commissionKey(c))) { log('这份委托上个季节就到期了。', 'warn'); return; }
    const key = commissionKey(c);
    if (gameState.run.laochao.done[key]) return;
    if (c.type === 'kill') {
      if (gameState.run.flags['boss_'+c.target]) {
        gameState.run.laochao.done[key] = 1;
        grantReward(c);
      } else log('还没打败委托里提到的敌人。', 'warn');
      return;
    }
    const sites=deliverySites();
    for (const k in c.need) if (supplyCount(k,sites)<c.need[k]) { log(`还差 ${ITEMS[k].name}。`, 'warn'); return; }
    for (const k in c.need) takeSupply(k,c.need[k],sites);
    gameState.run.laochao.done[key] = 1;
    grantReward(c);
  }

function grantReward(c) {
    for (const k in c.reward) {
      if (k === 'fame') { gameState.run.fame = Math.min(5, Math.round((gameState.run.fame + c.reward[k]) * 100) / 100); log(`盐镇声望提升！`, 'good'); }
      else gainItem(k, c.reward[k]);
    }
    const names = Object.entries(c.reward).map(([k,v]) => k==='fame' ? `声望+${v}` : `${ITEMS[k].name}×${v}`).join('、');
    log(`委托完成！获得：${names}。`, 'good');
    change();
  }

function exchangeShells(n) {
    const amount = Math.max(1, Math.min(n || 1, Math.floor(deps.tradeFunds() / deps.SHELL_PER_COIN)));
    if (amount < 1 || deps.tradeFunds() < deps.SHELL_PER_COIN) return { ok:false, reason:`贝壳不足：${deps.SHELL_PER_COIN} 贝壳才能换 1 金币。` };
    if (!deps.payTrade('beibi',amount*deps.SHELL_PER_COIN)) return {ok:false,reason:'贝壳不足。'};
    addItem('coin', amount, true);
    log(`你用 ${amount * deps.SHELL_PER_COIN} 贝壳向老潮兑换了 ${amount} 枚金币。`, 'good');
    change();
    return { ok:true, amount };
  }

function exchangeGold(n) {
    const amount = Math.max(1, Math.min(n || 1, invCount('coin')));
    if (amount < 1 || invCount('coin') < 1) return { ok:false, reason:'金币不足：至少要 1 枚金币才能换贝壳。' };
    removeItem('coin', amount);
    addItem('beibi', amount * deps.SHELL_FOR_COIN, true);
    log(`你用 ${amount} 枚金币向老潮换了 ${amount * deps.SHELL_FOR_COIN} 枚贝壳。`, 'good');
    change();
    return { ok:true, amount };
  }
    return Object.freeze({seasonPriceMul,fameDisc,priceOf,priceJitter,sellToMerchant,buyFromMerchant,vendorDevice,buyVendorDevice,fishmanTraded,fishmanDeals,fishmanBarter,laochaoAvailable,signalFlag,doFirstTrade,acceptCommission,commissions,commissionKey,commissionDone,commissionAccepted,commissionStock,completeCommission,grantReward,exchangeShells,exchangeGold});
  }
  return Object.freeze({create});
})();
