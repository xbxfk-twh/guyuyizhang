/* 存储装配边界：同一端口连接事务、仓库及 cookie 镜像；不拥有或改名持久化字段。 */
const SaveService = (() => {
  function port({storage,bridge}) { return bridge ? bridge.storage : storage; }
  function create({storage,cookies,state,getBridge,LOG_KEEP,validSave,normalizeState,migrateSaltMeta,migrateRedeemReceipts,migrateNotices,reconcile,onFailure,onConflict,push}) {
    const keys=SaveRepository.keys;
    // 主档与账号可能分别失败。一次连续故障只报一次，读档错误始终单独交给界面。
    const failed = new Set();
    let transactionFailed = false;
    function writeFailed(error, key, manual) {
      if (!key) return onFailure(error);
      const first = failed.size === 0;
      failed.add(key);
      if (first && !manual) onFailure(error);
    }
    function persistPair(...args) {
      const result=transactions.commit(...args);
      if (result.ok) {
        transactionFailed=false;
        failed.delete('meta');
        if (args[0]) failed.delete('run');
      }
      return result;
    }
    const transactions=SaveTransactions.create({
      storage,getPair:()=>state.pair(),setPair:(save,meta)=>state.replace(save,meta),
      migrateMeta:()=>migrateSaltMeta(state.profile),normalize:revision=>{normalizeState();state.run._rev=revision;},reconcile,
      saveRun:()=>repository.save(),saveMeta:()=>repository.metaSave(),
      mirror:()=>{if(state.run)repository.mirror(keys.save,keys.saveAt,storage.getItem('guyuyizhang_save'));repository.mirror(keys.meta,keys.metaAt,storage.getItem('guyuyizhang_meta'));},
      push,onFailure(error, newJourney) {
        if (newJourney) return;
        if (!transactionFailed && !failed.size) onFailure(error);
        transactionFailed=true;
      }
    });
    function normalizeForLoad() {
      const before = JSON.stringify(state.profile);
      const profile = JSON.parse(before);
      state.preview(state.run, profile, normalizeState);
      if (JSON.stringify(profile) === before) return;
      return () => {
        state.profile = profile;
        repository.metaSave();
      };
    }
    const repository=SaveRepository.create({
      storage,cookies,getState:()=>state.run,setState:value=>{state.run=value;},getMeta:()=>state.profile,setMeta:value=>{state.profile=value;},isStaging:()=>state.staging,
      transactions,LOG_KEEP,validSave,normalizeState:normalizeForLoad,migrateSaltMeta,migrateRedeemReceipts,migrateNotices,onConflict,onFailure:writeFailed,onSaved:key=>failed.delete(key),push
    });
    async function saveAndFlush({manual=false}={}) {
      const result=repository.save(manual);
      if (!result.ok) return result;
      if (failed.has('meta')) {
        const account=repository.metaSave(manual);
        if (!account.ok) return account;
      }
      const bridge=getBridge();
      return bridge ? bridge.flush() : result;
    }
    function initializeStorage(){
      transactions.recover();
      const profile=repository.metaReload();
      failed.clear();
      transactionFailed=false;
      return profile;
    }
    // 保持原时机：Game 装配结束后调用；宿主桥接存在时必须等异步核对后再初始化。
    function initializeLegacy(){if(!getBridge()){transactions.recover();repository.metaLoad();}}
    function numberAt(key){try{return parseInt(storage.getItem(key)||'0',10)||0;}catch(e){return 0;}}
    const saveRev=()=>numberAt('guyuyizhang_rev'),savedAt=()=>numberAt('guyuyizhang_savedAt');
    function forceSave(){if(state.run)state.run._rev=saveRev();return repository.save();}
    return Object.freeze({storage,keys,...repository,persistPair,hasSaveFailure:()=>failed.size>0,recoverPendingWrite:transactions.recover,saveAndFlush,initializeStorage,initializeLegacy,saveRev,savedAt,forceSave});
  }
  return Object.freeze({port,create,get keys(){return SaveRepository.keys;}});
})();
