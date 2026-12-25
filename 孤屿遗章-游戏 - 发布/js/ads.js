/* 两个广告宿主都只结算当前请求，奖励先写入存档，再通知界面。 */
function createRewardedVideoRequest() {
  let pending = null, rewardCallback = null;

  function finish(result) {
    const request = pending;
    if (!request) return;
    pending = null;
    clearTimeout(request.timer);
    if (result.ok && request.reward) {
      try { request.reward(); }
      catch (e) { result = {ok:false, reason:'奖励处理失败，请保留当前存档并联系作者。'}; }
    }
    request.done(result);
  }

  function start(done, onTimeout, id) {
    const request = {id, done, reward:rewardCallback, timer:null};
    rewardCallback = null;
    pending = request;
    request.timer = setTimeout(() => {
      if (pending === request) onTimeout();
    }, 180000);
    return request;
  }

  function onReward(callback) { rewardCallback = typeof callback === 'function' ? callback : null; }

  return {start, finish, onReward, current:() => pending, busy:() => !!pending};
}

/* TapTap H5 激励视频：配置来自当前应用 check_ads_status（2026-10-19）。 */
const TapAds = (() => {
  const SPACE_ID = '1054323';
  const video = createRewardedVideoRequest();
  let ad = null, awaitingLateClose = false;
  function enabled() { return !(window.GUYU_CHANNEL && window.GUYU_CHANNEL !== 'taptap') && !(typeof location !== 'undefined' && location.hostname === 'appassets.androidplatform.net'); }
  function supported() { return enabled() && !!(typeof window !== 'undefined' && window.tap && typeof window.tap.createRewardedVideoAd === 'function'); }
  function init() {
    if (ad) return true;
    if (!supported()) return false;
    try {
      ad = window.tap.createRewardedVideoAd({adUnitId:SPACE_ID});
      ad.onLoad(() => {});
      // onError 是素材拉取失败，也可能来自下一条广告的预加载。
      // 不能据此否定当前观看；发奖只认 onClose，展示失败由 show/load 恢复链收尾。
      ad.onError(() => {});
      ad.onClose(res => {
        if (awaitingLateClose) { awaitingLateClose = false; return; }
        video.finish(res && res.isEnded === true
          ? {ok:true} : {ok:false, reason:'未完整观看视频，本次没有领取奖励。'});
      });
      Promise.resolve(ad.load()).catch(() => {});
      return true;
    } catch (e) { ad = null; return false; }
  }
  function showRewardedVideo(done) {
    if (video.busy()) return false;
    if (awaitingLateClose) { done({ok:false, reason:'上次广告尚未返回，请关闭广告或重新打开游戏。'}); return false; }
    if (!init()) { done({ok:false, reason:'广告暂不可用，请在 TapTap 内打开游戏后重试。'}); return false; }
    // TapTap 的关闭回调没有请求编号，超时后先等迟到的关闭回调。
    const request = video.start(done, () => {
      awaitingLateClose = true;
      video.finish({ok:false, reason:'广告响应超时，未领取奖励，请关闭广告或重新打开游戏。'});
    });
    const fail = () => {
      if (video.current() === request) video.finish({ok:false, reason:'暂无可播放的广告，请稍后再试。'});
    };
    try {
      Promise.resolve(ad.show()).catch(() => {
        if (video.current() !== request) return;
        return Promise.resolve(ad.load()).then(() => {
          if (video.current() === request) return ad.show();
        }).catch(fail);
      }).catch(fail);
    } catch (e) { fail(); }
    return true;
  }
  init();
  return {enabled, init, supported, onReward:video.onReward, showRewardedVideo, busy:video.busy};
})();

/* 独立安卓激励视频：宿主只向本地游戏页注入固定命令，不接受网页提供的奖励数额。 */
const NativeAds = (() => {
  const video = createRewardedVideoRequest();
  function supported() {
    return typeof location!=='undefined' && location.hostname==='appassets.androidplatform.net'
      && !!window.GuyuNativeAds && typeof window.GuyuNativeAds.show==='function';
  }
  if (typeof window.addEventListener==='function') window.addEventListener('guyu-native-ad-result',event=>{
    const detail=event.detail;
    const request = video.current();
    if (!request || !detail || detail.id !== request.id) return;
    video.finish(detail.verified===true ? {ok:true} : {ok:false,reason:detail.reason || '未完整观看视频，本次没有领取奖励。'});
  });
  function showRewardedVideo(done) {
    if (video.busy()) return false;
    if (!supported()) { done({ok:false,reason:'广告暂不可用，请稍后再试。'}); return false; }
    const bytes=new Uint8Array(16);
    window.crypto.getRandomValues(bytes);
    const id = Array.from(bytes,n=>n.toString(16).padStart(2,'0')).join('');
    video.start(done, () => video.finish({ok:false,reason:'广告响应超时，未领取奖励，请稍后再试。'}), id);
    try {
      if (window.GuyuNativeAds.show(id)!=='pending') video.finish({ok:false,reason:'广告暂不可用，请稍后再试。'});
    } catch (e) { video.finish({ok:false,reason:'广告暂不可用，请稍后再试。'}); }
    return true;
  }
  return {supported, enabled:supported, busy:video.busy, onReward:video.onReward, showRewardedVideo};
})();
