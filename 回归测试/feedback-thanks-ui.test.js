/* 只用隔离配置。检查反馈带来的操作改进，不发问卷、不兑换真实礼码。 */
const assert=require('node:assert/strict');
const {openBrowser,pressElement}=require('./helpers/browser');
const mobile=true;
const capsule=require('./helpers/tap-overlay').behindCapsule;
const store='adshop', buy='adbuy';
const page=(side,dir)=>`[data-stock-pages="${side}"] [data-stock-step="${dir}"]`;
const tops=`[...document.querySelectorAll('.inventory-pane .work-scroll')].map(e=>e.scrollTop)`;

function inspectStock(covered) {
  const result=[];
  for(const side of ['bag','warehouse']){
    const group=document.querySelector('[data-stock-pages="'+side+'"]');
    const pane=document.querySelector('#stock-'+side+' .work-scroll');
    const paneBox=pane.getBoundingClientRect();
    const items=[...pane.querySelectorAll('.inv-item')], seen=new Set();
    const [up,down]=group.querySelectorAll('button');
    const accessible=el=>{
      const r=el.getBoundingClientRect();
      return r.height>=32 && r.width>=32 && !covered(r) && el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
    };
    if(!items.length||group.hidden||![up,down].every(accessible))throw Error(side+' 翻页键被挡住或太小');
    let turns=0;
    for(;;){
      for(const item of items){
        const r=item.getBoundingClientRect();
        if(r.top<paneBox.top-1||r.bottom>paneBox.bottom+1)continue;
        seen.add(item);
        const img=item.querySelector('.item-icon,.inv-glyph'), name=item.querySelector('.inv-name');
        if(img && name.getBoundingClientRect().top<img.getBoundingClientRect().bottom-1)throw Error('图文重叠 '+name.textContent);
      }
      if(down.disabled)break;
      const top=pane.scrollTop;down.click();
      if(pane.scrollTop<=top||++turns>items.length)throw Error('翻不动了 '+side);
    }
    if(Math.abs(pane.scrollTop-pane.scrollHeight+pane.clientHeight)>1||seen.size!==items.length)
      throw Error(side+' 漏行 '+seen.size+'/'+items.length);
    for(let i=0;i<turns;i++)up.click();
    if(!up.disabled||pane.scrollTop>1||down.disabled)throw Error('不能翻回第一行');
    result.push(seen.size);
  }
  return result;
}

(async()=>{
 const sizes=[[568,320],[606,274],[844,390]],[width,height]=sizes[0];
 const init="window.GUYU_CHANNEL='taptap';localStorage.guyuyizhang_language='zh';localStorage.guyuyizhang_logmode='always';";
 const b=await openBrowser({width,height,touch:mobile,init,chromeFlags:['--mute-audio']});
 const {ev,send,sleep}=b;
 const click=selector=>ev(`document.querySelector(${JSON.stringify(selector)}).click()`);
 const closeAll=()=>ev("for(let i=0;i<10&&document.querySelector('#modal.open');i++)UI.handleBack();true");
 const menu=async kind=>{await closeAll();await click('[data-nav="save"]');await click('[data-savemenu="'+kind+'"]');};
 const hit=selector=>pressElement(send,ev,selector,{touch:mobile});
 try{
   await ev(`Game.newGame('fisher','normal');const s=Game.S();s.tut=null;s.capacity=200;s.inv={};s.storeExt=6;
     s.buildings.storage=2;s.warehouse={items:[]};Game.markBatchTipSeen();
     const ids=Object.keys(ITEMS).filter(i=>['mat','food','drink'].includes(ITEMS[i].cat)).slice(0,39);
     ids.forEach((id,i)=>{s.inv[id]=i+1;s.warehouse.items.push({id,qty:i+2,expiry:99999})});UI.begin();true`);
   await sleep(850);
   for(const [w,h] of sizes){
     await send('Emulation.setDeviceMetricsOverride',{width:w,height:h,deviceScaleFactor:1,mobile});
     await closeAll();await ev(`UI.render();[...document.querySelectorAll('#hotspots .hotspot')].find(e=>e.textContent.includes('仓库')).click()`);
     await sleep(460);
     assert.deepEqual(await ev(`(${inspectStock})(${capsule})`),[39,39]);
     await hit(page('warehouse',1));
     const [left,right]=await ev(tops);
     assert.ok(!left&&right>0,'翻右边不影响左边');
     await click(page('bag',1));
     assert.ok((await ev(tops))[0]>0);
     await click('#stock-bag [data-invcat="bp"]');await sleep(100);
     assert.deepEqual(await ev(tops),[0,right],'左边换分类不影响右边');
     assert.ok(await ev(`document.querySelector('[data-stock-pages="bag"]').hidden`));
     await click('#stock-bag [data-invcat="all"]');await sleep(120);
     assert.deepEqual(await ev(tops),[0,right]);
     await click(page('warehouse',-1));
     await menu('guide');await sleep(180);
     assert.ok(await ev(`document.querySelector('[data-guide-endings]').getBoundingClientRect().bottom<innerHeight`));
     await hit('[data-guide-endings]');
     assert.ok(await ev(`['扬帆远航','召集岛民','山顶祭坛','伏流','结算'].every(x=>document.querySelector('.guide-page').textContent.includes(x))`));
     await click('[data-guide-step="-1"]');
     console.log('OK',w,h,'双栏不漏行、图文分开、切分类不跳页、攻略直达结局');
   }
   // 横屏安全区变化后，不能让状态栏截走关闭按钮的触摸。
   await closeAll();
   const checkLog=async top=>{
     await sleep(150);
     const spans=await ev(`(()=>{
       const rect=sel=>document.querySelector(sel).getBoundingClientRect();
       const log=rect('#log.overlap'),body=rect('#logbody'),nav=rect('#nav-tools.bottom-nav'),bar=rect('#topbar');
       return [bar.height,log.top-bar.bottom,body.top,nav.top-log.bottom,log.bottom-body.bottom];
     })()`);
     assert.deepEqual(spans,[top+27,3,top+92,0,8],'展开日志要避开顶栏和底栏，末行下留 8px');
   };
   await checkLog(0);
   await send('Emulation.setSafeAreaInsetsOverride',{insets:{top:58,bottom:12}});
   await checkLog(58);
   for(const panel of ['inv','warehouse','equip','craft']){
     if(panel==='warehouse')await ev(`[...document.querySelectorAll('#hotspots .hotspot')].find(e=>e.textContent.includes('仓库')).click()`);
     else await click(`[data-nav="${panel}"]`);
     await sleep(420);
     const clear=await ev(`(()=>{
       const rect=id=>document.querySelector(id).getBoundingClientRect();
       const bar=rect('#topbar'),stats=rect('#topstats'),button=document.querySelector('#modal.open .modal-x');
       const r=button.getBoundingClientRect(),hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
       return stats.top>=58 && stats.bottom<=bar.bottom && r.top>=bar.bottom && button.contains(hit);
     })()`);
     assert.ok(clear,panel+' 的顶栏挡住了内容或关闭键');
     await hit('#modal.open .modal-x');
     assert.equal(await ev("!!document.querySelector('#modal.open')"),false,panel+' 点叉号后仍未关掉');
   }
   await send('Emulation.setSafeAreaInsetsOverride',{insets:{top:0,bottom:0}});
   await checkLog(0);
   await sleep(100);
   assert.equal(await ev("document.querySelector('#topbar').offsetHeight"),27,'安全区复原时不能留下黑边');
   console.log('OK 大安全区下可触摸关闭背包、仓库、装备和制作，恢复横屏后不多占空间');
   for(const lang of ['zh','en']){
     await ev(`Locale.set('${lang}')`);await menu(store);await sleep(140);
     const goods=await ev(`[...document.querySelectorAll('[data-${buy}]')].map(button=>button.dataset.${buy})`);
     assert.equal(goods.length,7);
     const before=await ev("JSON.stringify([Game.metaState().adWallet,Game.mailboxCount()])");
     for(const id of goods){
       await click(`[data-${buy}="${id}"]`);await sleep(70);
       const lines=await ev("document.querySelector('.cabinet-detail + .overlay-text').innerText");
       if(lang==='zh')assert.match(lines,/再攒 [0-9]+ 星之点就够了/);
       else {assert.doesNotMatch(lines,/[\u3400-\u9fff]/);assert.match(lines,/more Star Points/);}
       assert.equal(await ev("document.querySelectorAll('#modal .modal-actions button').length"),1);
       await click('#modal .modal-actions button');await sleep(50);
     }
     assert.equal(await ev("JSON.stringify([Game.metaState().adWallet,Game.mailboxCount()])"),before);
     console.log('OK',lang,'零余额可查看七件商品，不能购买，不扣点，不发货');
   }
   // 用同一角色切换副手。升级按钮用真实触摸/鼠标点击，确认重绘后卡片仍在视野里。
   await closeAll();
   await ev(`(()=>{const s=Game.S();s.exp.combat=5000;s.skill.combat=4;s.skillPicks.combat=['atk','atk','atk','atk'];
     Game.addItem('steelShield',1,true);Game.addItem('ironDagger',2,true);
     Game.skillNodeLearn('combat','f_shield');Game.skillNodeLearn('combat','f_shield');
     Game.skillNodeLearn('combat','f_vamp');Game.equipToSlot('ironDagger','weapon',0);})()`);
   for(const [lang,hand,idx,block] of [['zh','ironDagger',1,0],['en','steelShield',0,50]]){
     await closeAll();
     assert.ok(await ev(`Locale.set('${lang}');Game.equipToSlot('${hand}','weapon2',${idx}).ok`));
     await ev('UI.render()');await sleep(160);
     await click('[data-nav="equip"]');await click('[data-equiptab="skill"]');
     await click('[data-skilltree="combat"]');await sleep(160);
     assert.equal(await ev('Game.charStats().block'),block);
     const snap=await ev(`(()=>{
       const rect=q=>document.querySelector(q).getBoundingClientRect();
       const vamp=document.querySelector('[data-skill-node="f_vamp"]');
       return [document.querySelector('[data-skill-node="f_shield"] .st-req').innerText,
          vamp.querySelector('.st-req').innerText, vamp.innerText,
          rect('#modal.open .modal-x').bottom <= rect('#modal.open .st-scroll').top+1];
     })()`);
     assert.equal(snap[0],block?'Shield equipped':'没拿盾，暂不生效');
     assert.equal(snap[1],block?'Inactive without two daggers':'已装备两把匕首');
     assert.ok(snap[3],'技能树的关闭键不能压住滚动内容');
     assert.ok(snap[2].includes('35%'));
     if(!block){
       assert.ok(snap[2].includes('25%') && snap[2].includes('70'));
       await hit('[data-nodelearn="combat:f_vamp"]');await sleep(200);
     }
     const atMax=await ev(`(()=>{
       const el=document.querySelector('[data-skill-node="f_vamp"]'),r=el.getBoundingClientRect();
       const v=document.querySelector('.st-scroll').getBoundingClientRect();
       return [Game.vampRate(),el.innerText,r.bottom>v.top && r.top<v.bottom];
     })()`);
     assert.equal(atMax[0],.35);
     assert.ok(atMax[1].includes('35%') && !atMax[1].includes('25%'));
     if(!block)assert.ok(atMax[2],'升级后卡片不应跳出屏幕');
   }
   console.log('OK 盾墙与双匕首显示实际生效状态，升级后保留技能位置');
   assert.deepEqual(b.errors,[]);
   console.log('RESULT:PASS');
 } catch(e){await b.shot('feedback-thanks-failure.png');throw e;}
 finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
