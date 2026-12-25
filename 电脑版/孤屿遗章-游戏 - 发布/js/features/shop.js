/* shop：业务规则的唯一实现；Game 保留调用接口与装配。 */
const ShopRules = (() => {
  function create(deps) {
    const gameState=deps.gameState;
    const persistPair=(...args)=>deps.persistPair(...args);
    const rnd=(...args)=>deps.rnd(...args);
    const log=(...args)=>deps.log(...args);
    const change=(...args)=>deps.change(...args);
    const metaSave=(...args)=>deps.metaSave(...args);
    const metaState=(...args)=>deps.metaState(...args);
// 两个桌面渠道共用同一套每日奖励。账本字段沿用历史档，避免旧购买记录失效。
const SIGN_SOUL = 20, SIGN_BACKUP = 2, GIFT_STARS = 2, LUCKY_STARS = 10;

function todayKey() {
    const d = new Date(), p = (n) => String(n).padStart(2, '0');
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
  }

function hasSigned(meta,day) {
    return meta.lastSign===day || !!meta.adWallet?.['sign-daily:'+day];
  }

function creditSign(meta,day) {
    meta.lastSign=day;
    meta.adWallet={...meta.adWallet,['sign-daily:'+day]:{coins:0,soul:SIGN_SOUL,backups:SIGN_BACKUP}};
    meta.soul=(meta.soul||0)+SIGN_SOUL;
    meta.backupPoints=(meta.backupPoints??3)+SIGN_BACKUP;
  }

function dailySignState() {
    const m = metaState();
    const today = todayKey();
    return { canSign: !hasSigned(m,today), lastSign: m.lastSign || '', today, soul: SIGN_SOUL, backup: SIGN_BACKUP, total: m.soul || 0, bp: backupPoints() };
  }

function walletEntry(meta, id, coins, soul = 0) {
    meta.adWallet = meta.adWallet || {};
    if (!meta.adWallet[id]) meta.adWallet[id] = {coins, soul};
  }

function starBalance() {
    return Math.max(0, Object.values(metaState().adWallet || {}).reduce((sum,x)=>sum+(Number(x.coins) || 0),0));
  }

let walletSerial = 0;

function walletId() { return 'wallet:' + Date.now().toString(36) + ':' + (++walletSerial).toString(36) + ':' + Math.random().toString(36).slice(2); }

const STAR_SHOP = [
    {id:'divineBow',item:'divineBow',cost:15}, {id:'divineArmor',item:'divineArmor',cost:15},
    {id:'divinePack',item:'divinePack',cost:15},
    {id:'namecard',item:'namecard',cost:3},
    {id:'satchel',relic:'satchel',cost:7}, {id:'atlantisSeed',relic:'atlantisSeed',cost:7},
    {id:'shadowLamp',cost:9,name:'走马影灯',cosmetic:true}
  ];

function starCurrencyName() { return '星之点'; }

function dailyGiftState() {
    const today=todayKey(), receipt='shop-daily:'+today;
    return {today,canClaim:!metaState().adWallet?.[receipt] || !hasSigned(metaState(),today),
      soul:SIGN_SOUL,backup:SIGN_BACKUP,stars:GIFT_STARS,luckyStars:LUCKY_STARS};
  }
const giftRolls=new Map();
function claimDailyGift() {
    const info=dailyGiftState();
    if (!info.canClaim) return {ok:false,reason:'今天的赠礼已经领取。'};
    const meta=JSON.parse(JSON.stringify(metaState()));
    const receipt='shop-daily:'+info.today;
    const coinsDue=!meta.adWallet?.[receipt], signDue=!hasSigned(meta,info.today);
    if (coinsDue && !giftRolls.has(info.today)) {
      giftRolls.clear();
      giftRolls.set(info.today,rnd(1,10)<=3?LUCKY_STARS:GIFT_STARS);
    }
    const amount=coinsDue?giftRolls.get(info.today):0;
    if (coinsDue) walletEntry(meta,receipt,amount);
    if (signDue) creditSign(meta,info.today);
    const result=persistPair(gameState.run?JSON.parse(JSON.stringify(gameState.run)):null,meta,false);
    if (!result.ok) return result;
    giftRolls.delete(info.today);
    if (gameState.run) change();
    const unit=starCurrencyName();
    const rewards=[];
    if (coinsDue) rewards.push((amount===LUCKY_STARS?'运气不错！':'')+unit+' +'+amount);
    if (signDue) rewards.push('魂点 +'+SIGN_SOUL+' · 备份点 +'+SIGN_BACKUP);
    return {ok:true,amount,msg:rewards.join(' · ')};
  }

function starShopState() { return {coins:starBalance(), goods:STAR_SHOP.map(x=>x.cosmetic?{...x,owned:skinOwned(x.id)}:{...x})}; }

function buyStarItem(id) {
    const goods=STAR_SHOP.find(x=>x.id===id);
    if (!goods) return {ok:false,reason:'该商品不存在。'};
    if (goods.cosmetic && skinOwned(id)) return {ok:false,reason:'已经收藏了这件摆设。'};
    if (starBalance()<goods.cost) return {ok:false,reason:`${starCurrencyName()}不足（需 ${goods.cost}）。`};
    const meta=JSON.parse(JSON.stringify(metaState())), receipt=walletId();
    walletEntry(meta,goods.cosmetic?'cosmetic:'+id:receipt,-goods.cost);
    if (goods.cosmetic) (meta.skins ||= {})[id]=1;
    else meta.mailbox.push({item:goods.item || null,relic:goods.relic || null,qty:1,shopReceipt:receipt,title:'商城购买',date:todayKey()});
    const result=persistPair(gameState.run ? JSON.parse(JSON.stringify(gameState.run)) : null,meta,false);
    if (!result.ok) return result;
    if (gameState.run) change();
    return {ok:true,msg:goods.cosmetic?'已收藏走马影灯，回营地就能点亮。':`${(ITEMS[id] || RELICS[id]).name}已存入邮箱。`};
  }

function exchangeStars(qty) {
    if (!Number.isSafeInteger(qty) || qty<1 || qty>starBalance() || !Number.isSafeInteger(qty*15) || !Number.isSafeInteger((metaState().soul || 0)+qty*15)) return {ok:false,reason:`请选择有效的${starCurrencyName()}数量。`};
    const meta=JSON.parse(JSON.stringify(metaState()));
    walletEntry(meta,walletId(),-qty,qty*15); meta.soul=(meta.soul || 0)+qty*15;
    const result=persistPair(gameState.run ? JSON.parse(JSON.stringify(gameState.run)) : null,meta,false);
    if (!result.ok) return result;
    if (gameState.run) change();
    return {ok:true,msg:`${qty} ${starCurrencyName()}已兑换 ${qty*15} 魂点。`};
  }

function exchangeSoulForStars(qty) {
    if (!Number.isSafeInteger(qty) || qty < 1 || !Number.isSafeInteger(qty * 15)) return {ok:false,reason:'请选择有效的兑换数量。'};
    const cost = qty * 15, current = metaState();
    if (!Number.isSafeInteger(current.soul) || current.soul < cost) return {ok:false,reason:`魂点不足（需 ${cost} 魂点）。`};
    const meta = JSON.parse(JSON.stringify(current));
    // Soul debit is part of the existing wallet journal: old exports cannot undo payment.
    walletEntry(meta,walletId(),qty,-cost); meta.soul -= cost;
    const result = persistPair(gameState.run ? JSON.parse(JSON.stringify(gameState.run)) : null,meta,false);
    if (!result.ok) return result;
    if (gameState.run) change();
    return {ok:true,msg:`${cost} 魂点已兑换 ${qty} ${starCurrencyName()}。`};
  }

function dailySign() {
    const m=metaState(), today=todayKey();
    if (hasSigned(m,today)) return {ok:false,reason:'今天已经签到过了，明天再来～'};
    const previous={...m};
    creditSign(m,today);
    const saved=metaSave();
    if (saved?.ok===false) {
      for (const k of ['lastSign','adWallet','soul','backupPoints']) {
        if (Object.hasOwn(previous,k)) m[k]=previous[k];
        else delete m[k];
      }
      return saved;
    }
    return {ok:true,soul:SIGN_SOUL,backup:SIGN_BACKUP,total:m.soul,bp:m.backupPoints};
  }

function backupPoints() { const m = metaState(); return m.backupPoints === undefined ? 3 : m.backupPoints; }

const SKIN_COST = 50;

function skinCost() { return SKIN_COST; }

function skinOwned(id) {
    if (id === 'ink') return true;                 // 墨白原味永远免费
    const m = metaState();
    if (id === 'seasons') {
      // 全彩地图包永久免费；旧版已解锁的玩家照常保留，无需改动账号或魂点存档。
      return true;
    }
    return !!(m.skins && m.skins[id]);
  }

function unlockSkin(id) {
    if (!id || id === 'ink' || skinOwned(id)) return { ok:true, already:true, cost:0 };
    if (id==='shadowLamp') return {ok:false,reason:'请在售物柜选购。'};
    const m = JSON.parse(JSON.stringify(metaState()));
    if ((m.soul || 0) < SKIN_COST) return { ok:false, reason:`魂点不足（需要 ${SKIN_COST}，现有 ${m.soul || 0}）` };
    m.soul -= SKIN_COST;
    m.skins = m.skins || {};
    m.skins[id] = 1;
    walletEntry(m,'skin:'+id,0,-SKIN_COST);
    const result=persistPair(gameState.run ? JSON.parse(JSON.stringify(gameState.run)) : null,m,false);
    if (!result.ok) return result;
    return { ok:true, cost:SKIN_COST, soul:m.soul };
  }
    return Object.freeze({todayKey,dailySignState,dailyGiftState,claimDailyGift,walletEntry,starBalance,walletId,starCurrencyName,starShopState,buyStarItem,exchangeStars,exchangeSoulForStars,dailySign,backupPoints,skinCost,skinOwned,unlockSkin});
  }
  return Object.freeze({create});
})();
