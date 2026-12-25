/* 本地读写、滚动备份与cookie恢复。迁移/业务通过显式适配器提供。 */
const SaveRepository = (() => {
  const CK = { save: 'guyu_save', saveAt: 'guyu_saveAt', meta: 'guyu_meta', metaAt: 'guyu_metaAt' };
  function create({storage,cookies,getState,setState,getMeta,setMeta,isStaging,transactions,LOG_KEEP,validSave,normalizeState,migrateSaltMeta,migrateRedeemReceipts,migrateNotices=()=>{},onConflict,onFailure,onSaved,push}) {
    let blockedRun = null;
    function ckSet(k, v, days) {
      try {
        const cookie = k + '=' + encodeURIComponent(v) + '; expires=' +
          new Date(Date.now() + days * 864e5).toUTCString() + '; path=/; SameSite=Lax';
        if (cookie.length > 4096) return false;
        cookies.text = cookie;
        return ckGet(k) === v;
      } catch { return false; }
    }
    function ckGet(k) {
      try { const m = cookies.text.match(new RegExp('(?:^|;\\s*)' + k + '=([^;]*)')); return m ? decodeURIComponent(m[1]) : null; } catch (e) { return null; }
    }
    function ckMirror(k, atKey, json) {
      if (!json || !ckSet(k, json, 180)) return false;
      return ckSet(atKey, String(Date.now()), 180);
    }
    function save(manual=false) {
      const S=getState();
      if (S && S === blockedRun && !transactions.active()) return {ok:false,reason:"load-failed"};
      try {
        if (!validSave(S)) throw new Error('当前没有完整进度，未覆盖已有存档');
        if (!transactions.active() && transactions.pending()) throw new Error('上次存储恢复尚未完成');
        const copy = JSON.parse(JSON.stringify(S));
        copy._snap = undefined;   // 不保存临时快照；持久化日出点在 dawnCheckpoint
        if (copy._roadAmbush) copy._roadAmbush = null;
        copy._dirty = undefined; copy._savedAt = undefined;   // 这两个只是运行时状态，不写进存档
        if (copy.log && copy.log.length > LOG_KEEP) copy.log.length = LOG_KEEP;   // 老存档也会在下次保存时瘦下来
        // ---- 存档加固 ①：多标签页/被后台恢复的旧页面不许用旧进度覆盖更新的存档 ----
        {
          const revNow = parseInt(storage.getItem('guyuyizhang_rev') || '0', 10) || 0;
          if (revNow > (S._rev || 0)) {
            if (typeof onConflict === 'function') onConflict(revNow);
            return { ok:false, reason:'other-tab' };
          }
        }
        const prev = storage.getItem('guyuyizhang_save');
        if (prev) {
          if (parseRun(prev)) storage.setItem('guyuyizhang_save_bak',prev);
          else archivePrimary(prev);
        }
        copy._rev = (S._rev || 0) + 1;
        const json = JSON.stringify(copy);
        storage.setItem('guyuyizhang_save', json);
        // ---- 存档加固 ②：写完读回来验一遍，确认真的落盘了（配额满/被系统限制时会写不进去） ----
        const back = storage.getItem('guyuyizhang_save');
        if (back !== json) throw new Error('verify failed');
        S._rev = copy._rev;
        try { storage.setItem('guyuyizhang_rev', String(S._rev)); } catch (e) {}
        // 面板用已写入的时间显示最近一次保存。
        try { storage.setItem('guyuyizhang_savedAt', String(Date.now())); } catch (e) {}
        S._savedAt = Date.now(); S._dirty = false;
        if (!transactions.active()) { ckMirror(CK.save, CK.saveAt, json); onSaved?.('run'); }
        try { if (!transactions.active()) push(); } catch (e) {}
        return { ok:true, size: json.length };
      } catch (e) {
        if (!transactions.active()) onFailure?.(e, 'run', manual);
        return { ok:false, reason:(e && e.name) || 'error' };
      }
    }
    function parseRun(raw) {
      if (!raw) return null;
      let run;
      try { run = JSON.parse(raw); } catch { return null; }
      return validSave(run) ? run : null;
    }

    function archivePrimary(raw) {
      const key = 'guyuyizhang_save_corrupt';
      if (raw === storage.getItem(key)) return;
      storage.setItem(key,raw);
      if (storage.getItem(key) !== raw) throw Error('原始存档留底失败');
    }

    function load(loadRetried = false) {
      const previous = getState();
      try {
        const primary = storage.getItem('guyuyizhang_save');
        let raw = primary;
        let run = parseRun(raw);
        if (!run) {
          raw = storage.getItem('guyuyizhang_save_bak');
          run = parseRun(raw);
        }
        if (!run && !loadRetried) {
          raw = ckGet(CK.save);
          run = parseRun(raw);
        }
        if (!run) {
          blockedRun = previous;
          return false;
        }

        setState(run);
        let finishMigration;
        try {
          finishMigration = normalizeState();
        } catch (cause) {
          throw Object.assign(new Error('存档迁移未完成，原存档已保留。请重试或手动选择备份。', {cause}),{code:'SAVE_MIGRATION'});
        }
        let revision = 0;
        try { revision = parseInt(storage.getItem('guyuyizhang_rev') || '0', 10) || 0; } catch {}
        run._rev = Math.max(run._rev || 0, revision);

        if (raw !== primary) {
          try {
            if (primary) archivePrimary(primary);
            storage.setItem('guyuyizhang_save', raw);
            if (storage.getItem('guyuyizhang_save') !== raw) throw Error('恢复存档写入校验失败');
          } catch (cause) {
            throw new Error('备份可以读取，但未能安全恢复。请先导出备份并检查存储空间。', {cause});
          }
        }
        finishMigration?.();
        blockedRun = null;
        return true;
      } catch (error) {
        blockedRun = previous;
        setState(previous);
        if (typeof onFailure === 'function') {
          onFailure(error?.code==='SAVE_MIGRATION' ? error :
            Object.assign(new Error('存档读取或恢复未完成。', {cause:error}),{code:'SAVE_LOAD'}));
        }
        return false;
      }
    }
    // 主档不在时也要看 cookie 里那份（平台清 localStorage 后靠它救回来）
    function hasSave() {
      for(const key of ['guyuyizhang_save','guyuyizhang_save_bak']){
        try{const raw=storage.getItem(key);if(raw&&validSave(JSON.parse(raw)))return true;}catch(e){}
      }
      try{const raw=ckGet(CK.save);return !!(raw&&validSave(JSON.parse(raw)));}catch(e){return false;}
    }

    function parseMeta(raw) {
      try {const value=JSON.parse(raw);return SaveCodec.validMeta(value)?value:null;} catch {return null;}
    }
    function metaLoad() {
      let M;
      let readError,hadRecord=false;
      const read = (k) => { try { const raw = storage.getItem(k);if(raw!==null&&raw!==undefined)hadRecord=true;return raw ? parseMeta(raw) : null; } catch (e) { readError=e;return null; } };
      let rawPrimary = null;
      try { rawPrimary = storage.getItem('guyuyizhang_meta'); } catch (e) {throw new Error('账号存储暂时无法读取，请重新尝试；原存档未重置。');}
      hadRecord=rawPrimary!==null&&rawPrimary!==undefined;
      M = rawPrimary ? parseMeta(rawPrimary) : null;
      if (!M && rawPrimary) {
        try { storage.setItem('guyuyizhang_meta_corrupt', rawPrimary); } catch (_) {}
      }
      // 本地滚动备份比可能滞后的 cookie 更可靠，主档损坏时优先使用。
      if (!M) M = read('guyuyizhang_meta_bak');
      if(!M&&readError)throw new Error('账号存储暂时无法读取，请重新尝试；原存档未重置。');
      // cookie 兜底：平台清掉 localStorage 后，账号数据（魂点 / 历代遗章 / 图鉴）靠这一份救回来
      if (!M) {
        const ckMeta = ckGet(CK.meta);
        if(ckMeta!==null)hadRecord=true;
        if (ckMeta) {
          M = parseMeta(ckMeta);
          if (M) { try { storage.setItem('guyuyizhang_meta', ckMeta); } catch (e) {} }
        }
      }
      if (!M) {
        if(readError)throw new Error('账号存储暂时无法读取，请重新尝试；原存档未重置。');
        if(hadRecord)throw new Error('账号记录损坏，未重置魂点或天赋；请重试或从备份恢复。');
        M = {};
      }
      if (M.soul === undefined) M.soul = 0;
      if (!M.nodes) M.nodes = {};
      if (M.runs === undefined) M.runs = 0;
      if (M.totalSoul === undefined) M.totalSoul = 0;
      if (!(M.backupPoints >= 0)) M.backupPoints = 3;
      if (!Array.isArray(M.slots)) M.slots = [null, null, null];
      while (M.slots.length < 3) M.slots.push(null);
      if (M.slots.length >= 4) M.extraSlotUnlocked = 1;
      if (M.extraSlotUnlocked && M.slots.length < 4) M.slots.push(null);
      if (!M.seenMon) M.seenMon = {};
      if (!M.seenItems) M.seenItems = {};
      if (!M.mailbox) M.mailbox = [];
      if (!M.redeemed) M.redeemed = {};
      if (!M.ach) M.ach = {};
      if (!M.settledRuns || typeof M.settledRuns !== 'object') M.settledRuns = {};
      migrateNotices(M);
      setMeta(M);
      migrateSaltMeta(M);
      migrateRedeemReceipts(M);
      return M;
    }
    function metaSave(manual=false) {
      const M=getMeta();
      if (isStaging()) return {ok:true};
      try {
        if(!SaveCodec.validMeta(M))throw new Error('账号数据不完整，未覆盖已有记录');
        if (!transactions.active() && transactions.pending()) throw new Error('上次存储恢复尚未完成');
        const prev = storage.getItem('guyuyizhang_meta');
        const previousMeta=parseMeta(prev)||parseMeta(storage.getItem('guyuyizhang_meta_bak'));
        if((previousMeta?._accountRev||0)>(M._accountRev||0))throw new Error('另一处已更新账号记录，请重新打开游戏同步后再试。');
        if (prev && parseMeta(prev)) storage.setItem('guyuyizhang_meta_bak', prev);   // 坏主档不能冲掉最后的有效备份
        const revision=(M._accountRev||0)+1;
        const json = JSON.stringify({...M,_accountRev:revision});
        storage.setItem('guyuyizhang_meta', json);
        if (storage.getItem('guyuyizhang_meta') !== json) throw new Error('账号数据写入校验失败');
        M._accountRev=revision;
        if (!transactions.active()) { ckMirror(CK.meta, CK.metaAt, json); onSaved?.('meta'); }
        try { if (!transactions.active()) push(); } catch (e) {}
        return {ok:true};
      } catch (e) {
        if (!transactions.active()) onFailure?.(e, 'meta', manual);
        return {ok:false, reason:(e && e.name) || 'error'};
      }
    }
    function metaReload() { setMeta(null); return metaLoad(); }   // 强制重新读盘（导入存档码 / 自检用）
    return Object.freeze({save,load,hasSave,metaLoad,metaSave,metaReload,cookieGet:ckGet,mirror:ckMirror});
  }
  return Object.freeze({create,keys:Object.freeze(CK)});
})();
