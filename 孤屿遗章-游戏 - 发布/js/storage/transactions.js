/* 主档与账号的写入事务。持久化键/恢复日志格式保持不变，不拥有玩法状态。 */
const SaveTransactions = (() => {
  const JOURNAL='guyuyizhang_write_journal';
  const KEYS=['guyuyizhang_save','guyuyizhang_save_bak','guyuyizhang_savedAt','guyuyizhang_rev','guyuyizhang_meta','guyuyizhang_meta_bak'];
  const RESCUE='guyuyizhang_rescue';
  function create({storage,getPair,setPair,migrateMeta,normalize,reconcile,saveRun,saveMeta,mirror,push,onFailure,warn=console.warn}) {
    let active=false;
    function restore(values) {
      // 先撤销增长的键，留出回滚旧进度所需的空间。
      const keys=[...KEYS,RESCUE].filter(k=>Object.hasOwn(values,k) && storage.getItem(k)!==values[k]);
      const delta=k=>(values[k]?.length||0)-(storage.getItem(k)?.length||0);
      keys.sort((a,b)=>delta(a)-delta(b));
      for (const key of keys) {
        if (values[key] === null) storage.removeItem(key);
        else if (typeof values[key] === 'string') storage.setItem(key,values[key]);
        if (storage.getItem(key)!==values[key]) throw Error('存档回滚校验失败');
      }
    }
    function pending(){return !!storage.getItem(JOURNAL);}
    function recover(){
      try{const raw=storage.getItem(JOURNAL);if(!raw)return;const journal=JSON.parse(raw);if(journal&&journal.version===1&&journal.before)restore(journal.before);storage.removeItem(JOURNAL);}
      catch(error){warn('未完成的存档写入尚未恢复',error);}
    }
    function commit(nextS,nextM,normalizeRequested,newJourney){
      const previous=getPair(),before={};let started=false;
      try{
        if(pending())throw Error('上次存储恢复尚未完成');
        // 只改账号时，不在临时日志里重复保存主档和滚动备份。
        for(const key of nextS ? KEYS : KEYS.slice(4))before[key]=storage.getItem(key);
        if (newJourney && before.guyuyizhang_save !== newJourney.primary) throw Error('当前存档已经变化，请重新打开后再试');
        if (newJourney?.rescue) {
          before[RESCUE] = storage.getItem(RESCUE);
          if (before[RESCUE] !== newJourney.rescue.before) throw Error('救援档已经变化，请重试');
        }
        const journal=JSON.stringify({version:1,before});
        storage.setItem(JOURNAL,journal);
        if(storage.getItem(JOURNAL)!==journal)throw Error('存档事务校验失败');
        started=true;
        if (newJourney?.rescue) {
          storage.setItem(RESCUE,newJourney.rescue.next);
          if (storage.getItem(RESCUE) !== newJourney.rescue.next) throw Error('救援档写入校验失败');
        }
        // 显式导入/读旧槽是一次新操作，沿用当前账号修订号，不携带旧码的写入序号。
        if(nextM)nextM._accountRev=Math.max(nextM._accountRev||0,previous.meta?._accountRev||0);
        active=true;setPair(nextS,nextM);migrateMeta();
        if(normalizeRequested&&nextS)normalize(parseInt(before.guyuyizhang_rev||'0',10)||0);
        if(!normalizeRequested&&nextS)reconcile();
        const run=nextS?saveRun():{ok:true};if(!run.ok)throw Error(run.reason);
        const account=saveMeta();
        if(!account.ok)throw Error(account.reason||'账号数据写入失败');
        storage.removeItem(JOURNAL);
        if (pending()) throw Error('存档事务未提交');
        active=false;
        try { mirror(); } catch (error) { warn('存档镜像未更新',error); }
        try { push(); } catch (error) { warn('存档同步未排队',error); }
        return {ok:true};
      }catch(error){
        setPair(previous.save,previous.meta);active=false;
        if(started){try{restore(before);storage.removeItem(JOURNAL);}catch(restoreError){warn('保留恢复日志供下次启动恢复',restoreError);}}
        onFailure(error,newJourney);
        const quota=error.name==='QuotaExceededError'||/quota/i.test(error.message);
        if(newJourney)return {ok:false,reason:quota
          ? '存储空间不足，未能开始旅程。请腾出设备空间后重试，别清除游戏数据。'
          : '未能保存新旅程。请检查本机存储权限后重试。'};
        return {ok:false,reason:'存储写入失败，未完成操作；请先导出备份，再重试。'};
      }
    }
    return Object.freeze({commit,recover,pending,active:()=>active});
  }
  return Object.freeze({create});
})();
