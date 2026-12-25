require('../../回归测试/helpers/test-temp').enterProbe();
/* Real independent Chrome checks: challenge selection, soul workshop and boss. */
const {spawn}=require('child_process'),fs=require('fs'),path=require('path'),http=require('http'),os=require('os'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../..'),out=path.join(root,'回归测试/_out'),profile=fs.mkdtempSync(path.join(os.tmpdir(),'guyu-battle-'));
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const json=url=>new Promise((res,rej)=>http.get(url,r=>{let s='';r.on('data',x=>s+=x);r.on('end',()=>{try{res(JSON.parse(s));}catch(e){rej(e);}});}).on('error',rej));
let passed=0,fail=0,ws,ch;const errors=[];
(async()=>{try{
 ch=spawn(process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless=new','--disable-gpu','--no-first-run','--allow-file-access-from-files','--remote-debugging-port=0','--user-data-dir='+profile,'about:blank'],{stdio:'ignore',windowsHide:true});
 let tab;
 for(let i=0;i<80&&!tab;i++){
   await sleep(200);
   try {
     const port=Number(fs.readFileSync(path.join(profile,'DevToolsActivePort'),'utf8').split('\n')[0]);
     if(port)tab=(await json('http://127.0.0.1:'+port+'/json/list')).find(t=>t.type==='page');
   }catch{}
 }
 assert.ok(tab);ws=new WebSocket(tab.webSocketDebuggerUrl);await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j;});
 let seq=0;const pending=new Map();ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id&&pending.has(m.id)){pending.get(m.id)(m);pending.delete(m.id);}if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text);};
 const send=(method,params={})=>new Promise((r,j)=>{const id=++seq;pending.set(id,m=>m.error?j(Error(JSON.stringify(m.error))):r(m.result));ws.send(JSON.stringify({id,method,params}));});
 const ev=async expression=>{const r=await send('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result?.value;};
 const check=async(name,expr)=>{const ok=await ev(expr);if(!ok){await shot('battle-ui-failure.png');if(name.includes('立绘'))console.log(JSON.stringify(await ev('window.hitCoordinates')));}assert.ok(ok,name);passed++;console.log('OK '+name);};
 const shot=async(name)=>{const r=await send('Page.captureScreenshot',{format:'png'});fs.writeFileSync(path.join(out,name),Buffer.from(r.data,'base64'));};
 const until=async(expr)=>{for(let i=0;i<100;i++){if(await ev(expr))return;await sleep(100);}throw Error('timeout: '+expr);};
 const idle=()=>until(`!!document.querySelector('#fight-btns [data-fact="attack"]:not(:disabled), #fight-btns [data-fact="ranged"]:not(:disabled)')`);
 const effectFrame=async selector=>{
   const query=JSON.stringify(selector);
   await until(`!!document.querySelector(${query})`);
   assert.equal(await ev(`(()=>{
     const mark=document.querySelector(${query});
     if(!mark)return false;
     for(const animation of mark.getAnimations({subtree:true})){
       animation.pause();
       animation.currentTime=animation.effect.getTiming().delay+82;
     }
     return Number(getComputedStyle(mark.querySelector('.burst-stroke')).opacity)>.55;
   })()`),true,'攻击特效应在峰值可见');
 };

 const controls='.auto-controls button,.battle-command-tools button,.target-action,.board-exit button:not([hidden])';
 const guard=`(()=>{
   if(document.querySelector('#battle-panel').hidden)document.querySelector('[data-fact="skills"]').click();
   return document.querySelector('#battle-panel [data-fact="defend"]');
 })()`;
 await send('Runtime.enable');await send('Page.enable');
 for(const [w,h]of (process.env.BATTLE_PREVIEW_ONLY?[[667,375]]:[[568,320],[667,375],[844,390],[1920,900],[390,844]])){
  await send('Emulation.setDeviceMetricsOverride',{width:w,height:h,deviceScaleFactor:1,mobile:w<1000});
  await send('Page.navigate',{url:require('url').pathToFileURL(path.join(root,'孤屿遗章-游戏 - 发布/index.html')).href});await sleep(1500);
  await ev(`Game.newGame('fisher','normal');Game.S().tut=null;Game.S().capacity=999;UI.begin();`);
  await ev(`new Promise((resolve,reject)=>{let n=0;const poll=()=>{if(!document.querySelector('#loading'))resolve(true);else if(++n>100)reject(Error('loading timeout'));else setTimeout(poll,100);};poll();})`);
  await ev(`document.querySelector('#modal .modal-x')?.click();Game.S().stats.hp=100;Game.startFight(ENEMIES.wolf,true);Game.S().combat.dist=0;`);await sleep(150);
  await check('常驻动作一屏可点击 '+w,`[...document.querySelectorAll('${controls}')].every(e=>{const r=e.getBoundingClientRect();return r.width>=44&&r.height>=44&&r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight&&e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));})&&document.documentElement.scrollWidth<=innerWidth`);
  await check('无重复底部日志与装饰边框 '+w,`!document.querySelector('.battle-info')&&getComputedStyle(document.querySelector('.battle-field'),'::before').content==='none'&&getComputedStyle(document.querySelector('.battle-journal')).borderLeftWidth==='0px'&&document.querySelector('#battle-summary').closest('.battle-header')`);
  if(h<=420)await check('手机横屏保持 44 像素触点和可读副标 '+w,`(()=>{const field=document.querySelector('.battle-field').getBoundingClientRect();
    const buttons=[...document.querySelectorAll('${controls}')];
    return field.height>=200&&buttons.every(button=>button.getBoundingClientRect().height>=44)&&
      [...document.querySelectorAll('#fight-btns small')].every(label=>parseFloat(getComputedStyle(label).fontSize)>=12);
  })()`);
  await shot('review-battle-'+w+'x'+h+'.png');
  if(w===568){
    await check('战斗标题栏随琥珀皮肤换色，日志与按钮文字对比度合格',`(()=>{
      const root=document.body,header=document.querySelector('.battle-header');
      const before=getComputedStyle(header).backgroundImage;
      root.classList.add('skin-accent');
      const rgb=value=>value.match(/\\d+(?:\\.\\d+)?/g).slice(0,3).map(Number);
      const luminance=value=>rgb(value).map(n=>n/255).map(n=>n<=.04045?n/12.92:((n+.055)/1.055)**2.4)
        .reduce((sum,n,i)=>sum+n*[.2126,.7152,.0722][i],0);
      const contrast=(text,bg)=>{const a=luminance(text),b=luminance(bg);return (Math.max(a,b)+.05)/(Math.min(a,b)+.05);};
      const journal=getComputedStyle(document.querySelector('.battle-journal'));
      const skills=getComputedStyle(document.querySelector('[data-fact=skills]'));
      return getComputedStyle(header).backgroundImage!==before&&contrast(journal.color,journal.backgroundColor)>=4.5&&
        contrast(skills.color,skills.backgroundColor)>=4.5;
    })()`);
    await shot('review-battle-amber-568x320.png');
    await ev("document.body.classList.remove('skin-accent')");
  }
  await check('原状态栏在战场上方且可点，日志左侧，敌人无卡片 '+w,`(()=>{
    const top=document.querySelector('#topbar'),hp=top.querySelector('[data-stat-info=hp]');
    const h=hp.getBoundingClientRect(),board=document.querySelector('.battle-board').getBoundingClientRect();
    const log=document.querySelector('.battle-journal').getBoundingClientRect();
    const enemy=document.querySelector('#fight-targets .target'),r=enemy.getBoundingClientRect(),c=getComputedStyle(enemy);
    return board.top===top.getBoundingClientRect().bottom&&hp.contains(document.elementFromPoint(h.x+h.width/2,h.y+h.height/2))&&
      !!top.querySelector('#top-time')&&top.querySelectorAll('[data-stat-info]').length===6&&
      !document.querySelector('.battle-header .player-health')&&log.left<r.left&&
      c.backgroundColor==='rgba(0, 0, 0, 0)'&&c.borderTopWidth==='0px'&&getComputedStyle(enemy.querySelector('.enemy-img')).borderTopWidth==='0px';
  })()`);
  await check('近战图标透明悬浮，保留完整触点 '+w,`(()=>{
    const button=document.querySelector('.target-action.ready'),icon=button?.querySelector('svg.action-art');
    if(!icon)return false;
    const style=getComputedStyle(button), art=getComputedStyle(icon);
    return button.offsetWidth>=44&&button.offsetHeight>=44&&style.borderTopWidth==='0px'&&style.backgroundColor==='rgba(0, 0, 0, 0)'&&
      getComputedStyle(button,'::before').content==='none'&&Number(art.opacity)<1&&Number(art.opacity)>.5&&art.animationName==='attack-beat';
  })()`);
  await shot('battle-single-'+w+'.png');
  await check('三列战况、头像与渐变撤离区，默认收起移动 '+w,`(()=>{
    const panel=document.querySelector('.combat-field-panel'),exit=panel.querySelector('.board-exit');
    const r=panel.getBoundingClientRect(),background=getComputedStyle(exit).backgroundImage;
    const player=panel.querySelector('.board-player.self img');
    const portrait=player.getBoundingClientRect(),frame=player.parentElement.getBoundingClientRect();
    return Math.abs(portrait.width-portrait.height)<1&&Math.abs(frame.width-frame.height)<1&&portrait.bottom<=frame.bottom&&
      r.right<=innerWidth&&CombatField.LANES===3&&CombatField.ROWS===6&&
      panel.querySelector('.board-arena').dataset.rows==='4'&&
      Math.abs(panel.querySelector('.board-arena').offsetWidth/3-exit.offsetHeight)<1&&
      player.naturalWidth>0&&panel.querySelector('.board-intent svg')&&background.includes('0.5)')&&
      exit.querySelectorAll('.board-odds i').length===5&&!panel.querySelector('[data-move]')&&
      !!document.querySelector('[data-fact="flee"]:disabled[hidden]')&&document.querySelector('[data-fact="flee"]').title.includes('退到绿格');
  })()`);
  await ev(`document.querySelector('.board-player.self').click()`);
  await check('点击头像展开四向移动，占用方向禁用 '+w,`document.querySelectorAll('[data-move]').length===4&&
    document.querySelector('[data-move="forward"]').disabled&&!document.querySelector('[data-move="back"]').disabled`);
  if(w===667)await shot('battle-grid-movement-667.png');
  await ev(`document.querySelector('.board-player.self').click()`);
  await check('防御只在战技显示，背包里的盾不能直接防御 '+w,`(()=>{
    const C=Game.S().combat,round=C.round;
    Game.addItem('woodShield',1,true);
    const button=${guard};
    Game.fightAction('defend');
    return C.round===round&&button.disabled&&button.textContent.includes('需要装备盾牌')&&
      !document.querySelector('#fight-btns [data-fact="defend"]');
  })()`);
  await ev(`document.querySelector('[data-bpanel="close"]').click();Game.S().equipment.weapon2='woodShield';`);
  await check('装备盾牌后可点防御，玩家圈比小怪大 '+w,`(()=>{
    const button=${guard};
    return !button.disabled&&document.querySelector('.board-player.self').offsetWidth >
      document.querySelector('.board-enemy.small').offsetWidth&&
      getComputedStyle(document.querySelector('.board-enemy-icon')).borderTopColor.includes('115, 52, 59');
  })()`);
  await ev(`document.querySelector('[data-bpanel="close"]').click()`);
  if(w===667){
    await until(`!document.querySelector('.item-gain-flight')`);
    await ev(`(()=>{const run=Game.S();run.stats.hp=Game.hpMax();
      Game.startFight({...ENEMIES.boar,spd:Game.combatSpeed()},true);
      const old=Math.random;Math.random=()=>.11;
      try{document.querySelector('#fight-btns [data-fact="attack"]').click();}finally{Math.random=old;}
    })()`);
    await effectFrame('#battle-hit-effects .combat-burst');
    await check('击中敌人立绘时绘制光刃、冲击圈与飞火',`(()=>{
      const burst=document.querySelector('#battle-hit-effects .combat-burst');
      const r=document.querySelector('.enemy-img').getBoundingClientRect(),mark=burst.getBoundingClientRect();
      window.hitCoordinates={r:r.toJSON(),mark:mark.toJSON(),outer:burst.outerHTML,
        layer:burst.parentElement.getBoundingClientRect().toJSON(),transform:getComputedStyle(burst).translate};
      return !!burst.querySelector('.burst-ring')&&!!burst.querySelector('.burst-sparks')&&
        Number(getComputedStyle(burst.parentElement).zIndex)>Number(getComputedStyle(document.querySelector('#fight-targets')).zIndex)&&
        Math.abs(r.x+r.width/2-mark.x-mark.width/2)<6&&Math.abs(r.y+r.height/2-mark.y-mark.height/2)<8;
    })()`);
    await check('刀光峰值两端完整，伤害数字与刀光中心分离',`(()=>{
      const layer=document.querySelector('#battle-hit-effects'),arc=layer.querySelector('svg.burst-stroke');
      const r=arc.getBoundingClientRect(),limit=layer.getBoundingClientRect();
      const number=document.querySelector('#battle-floats .hit-number').getBoundingClientRect();
      return r.left>=limit.left&&r.right<=limit.right&&r.top>=limit.top&&r.bottom<=limit.bottom&&
        r.width>90&&number.bottom<r.y+r.height/2;
    })()`);
    await shot('battle-polished-hit-667.png');
    await idle();
    await ev(`(()=>{const C=Game.S().combat;C.accE=1;const old=Math.random;Math.random=()=>0;
      try{${guard}.click();}finally{Math.random=old;}
    })()`);
    await effectFrame('.board-effects .combat-burst.guard');
    await shot('battle-polished-guard-667.png');
    await idle();
    await ev("Game.S().stats.hp=100;Game.startFight({...ENEMIES.atlSentry,spd:Game.combatSpeed()},true);");
    await check('远程怪物射程内显示射击意图',`document.querySelector('.board-enemy').getAttribute('aria-label').endsWith('射击')`);
    await ev(`${guard}.click()`);
    await until(`!!document.querySelector('.board-shot.crystal')`);
    await check('远程怪物的透明弹道素材实际解码',`(async()=>{
      const shot=document.querySelector('.board-shot.crystal');
      const url=getComputedStyle(shot).backgroundImage.match(/url\\("([^"]+)"\\)/)?.[1];
      const image=new Image();image.src=url;await image.decode();
      return image.naturalWidth>0&&!!document.querySelector('.board-shot-trail');
    })()`);
    await shot('battle-field-projectile.png');
    await idle();
    await ev("Game.startFight(ENEMIES.wolf,true);");
  }

  if(w===667){
   await ev(`(()=>{const C=Game.S().combat;Game.S().stats.hp=10000;CombatField.open(C).enemies.get(C.enemies[0]).depth=5;C.enemy.spd=C.enemies[0].spd=Game.combatSpeed();Game.fightAction('defend');})()`);await sleep(400);
   await ev(`(()=>{window.scaleBefore=new DOMMatrixReadOnly(getComputedStyle(document.querySelector('.enemy-img')).transform).a;${guard}.click();})()`);await sleep(120);
   await check('敌人逼近过程连续放大',`(()=>{const a=new DOMMatrixReadOnly(getComputedStyle(document.querySelector('.enemy-img')).transform).a,end=CombatStage.scale(Game.S().combat.dist);return a>scaleBefore&&a<end;})()`);
   await shot('battle-approach-667.png');await idle();
   await check('逼近动画后距离提示与真实格数一致',`document.querySelector('#fight-status').textContent.includes('距离 '+Game.S().combat.dist+' 格')`);
   await ev(`(()=>{const C=Game.S().combat;CombatField.open(C).enemies.get(C.enemies[0]).depth=3;C.accE=0;C.enemy.spd=C.enemies[0].spd=Game.combatSpeed();C.enemies[0].ehp=10000;window.effects=[];window.playBefore=AudioFX.play;AudioFX.play=(name)=>effects.push({name,at:performance.now()});window.oldRandom=Math.random;Math.random=()=>.5;document.querySelector('[data-fact="attack"]').click();Math.random=oldRandom;})()`);await sleep(550);
   await check('受击生命变化显示在原状态栏',`document.querySelector('#num-hp').textContent===
     Math.round(Game.S().stats.hp)+'/'+Game.hpMax()`);
   await check('受击使用半透明红色咬合特效',`!!document.querySelector('#battle-impact.bite.active .bite-upper')&&getComputedStyle(document.querySelector('.bite-upper')).backgroundImage.includes('rgba(')`);await shot('battle-impact-667.png');await idle();
   console.log('伤害音效序列 '+JSON.stringify(await ev('effects')));
   await check('双方伤害反馈实测间隔半秒',`effects.length===3&&effects[0].name==='click'&&['combatstrike','combatcritical'].includes(effects[1].name)&&effects[2].name==='combatbite'&&effects[2].at-effects[1].at>=450&&effects[2].at-effects[1].at<850`);
   await ev(`AudioFX.play=playBefore;Game.startFight(ENEMIES.wolf,true);Game.S().combat.dist=0;Game.S().stats.hp=10000;`);
  }

  await ev(`(()=>{const C=Game.S().combat;C.enemies=Array.from({length:5},()=>({...C.enemies[0],ehp:100,emax:100}));Game.fightAction('defend');})()`);await sleep(50);
  await check('五敌画像真实可选 '+w,`document.querySelectorAll('#fight-targets .target').length===5&&[...document.querySelectorAll('#fight-targets .target')].every(e=>{const r=e.getBoundingClientRect();return e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));})`);
  await check('五敌血条各在自己的目标内且互不重叠 '+w,`(()=>{
    const bars=[...document.querySelectorAll('#fight-targets .target .hp-bar')];
    return bars.length===5&&bars.every((e,i)=>{
      const r=e.getBoundingClientRect(),p=e.closest('.target').getBoundingClientRect();
      return r.width>0&&r.height>0&&r.left>=p.left&&r.right<=p.right&&r.top>=p.top&&r.bottom<=p.bottom&&r.width<=96&&
        bars.slice(i+1).every(other=>{const b=other.getBoundingClientRect();return r.right<b.left||b.right<r.left||r.bottom<b.top||b.bottom<r.top;});
    });
  })()`);
  await ev(`window.roundBefore=Game.S().combat.round;document.querySelectorAll('#fight-targets .target')[1].click();`);
  await check('选择目标不推进结算 '+w,`Game.S().combat.round===roundBefore&&document.querySelectorAll('#fight-targets .target')[1].querySelector('.enemy-picture').getAttribute('aria-pressed')==='true'`);
  await until(`!document.querySelector('.item-gain-flight')`);
  await check('五个目标的行动图标不被遮挡 '+w,`[...document.querySelectorAll('.target-action')].length===5&&[...document.querySelectorAll('.target-action')].every(b=>{
    const r=b.getBoundingClientRect();return r.width>=44&&r.height>=44&&r.left>=0&&r.right<=innerWidth&&b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
  })`);
  await check('五狼三前两后，棋盘与立绘左右顺序一致 '+w,`(()=>{
    const group=[...document.querySelectorAll('#fight-targets.ranked .target')];
    const field=CombatField.open(Game.S().combat);
    const units=group.map(n=>({...field.enemies.get(Game.S().combat.enemies[n.dataset.ti]),rear:n.classList.contains('rear'),r:n.getBoundingClientRect()}));
    const front=units.filter(p=>!p.rear),back=units.filter(p=>p.rear);
    return front.length===3&&back.length===2&&back.every(p=>front.every(q=>p.r.bottom<q.r.top&&p.depth>=q.depth))&&
      units.every(p=>units.every(q=>p.depth!==q.depth||p.lane>=q.lane||p.r.right<q.r.left));
  })()`);
  await shot('battle-five-'+w+'.png');
  await check('五敌每格唯一，每排最多三位 '+w,`(()=>{
    const C=Game.S().combat,f=CombatField.open(C),points=C.enemies.map(e=>f.enemies.get(e));
    return new Set(points.map(p=>p.lane+':'+p.depth)).size===5&&points.every(p=>p.lane>=0&&p.lane<3)&&
      Array.from({length:6},(_,i)=>points.filter(p=>p.depth===i).length).every(n=>n<=3);
  })()`);
  await check('道具按钮显示开场可用次数 '+w,`document.querySelector('[data-fact="item"] small').textContent==='2'`);
  await ev(`Game.S().stats.health=94;Game.addItem('salve',4,true);Game.addItem('tideVitalPill',1,true);document.querySelector('[data-fact="item"]').click();`);
  await check('战斗外使用的丹药保留且说明原因 '+w,`(()=>{const p=document.querySelector('[data-med-id="tideVitalPill"]');p.click();return p.disabled&&p.textContent.includes('战斗外使用')&&Game.invCount('tideVitalPill')===1&&!Game.S().combat.usedItems})()`);
  await check('道具子面板保留战场与目标 '+w,`document.querySelector('[data-med-id="salve"]')&&document.querySelector('#fight-targets .target.selected').dataset.eid==='3'&&Game.S().combat.round===roundBefore`);
  await check('道具名称叠到图下沿，格内显示真实剩余数量 '+w,`(()=>{
    const card=document.querySelector('[data-med-id="salve"]');
    const label=card.querySelector('b'), art=card.querySelector('.item-icon');
    return label.getBoundingClientRect().top<art.getBoundingClientRect().bottom&&
      label.scrollWidth<=label.clientWidth&&card.querySelector('.inv-qty').textContent==='×4';
  })()`);
  if(w===667){await until(`!document.querySelector('.item-gain-flight')`);await sleep(1300);await shot('battle-item-limit-667.png');}
  await check('卡片飞行时尚未生效 '+w,`(()=>{
    document.querySelector('[data-med-id="salve"]').click();
    document.querySelector('[data-med-id="salve"]')?.click();
    window.breakBeforeUse=null;
    const card=document.querySelector('.battle-flying-card');
    const observer=new MutationObserver(()=>{
      if(card.classList.contains('shattering')){
        breakBeforeUse=Game.S().combat.usedItems===0&&Game.invCount('salve')===4;
        observer.disconnect();
      }
    });
    observer.observe(card,{attributes:true,attributeFilter:['class']});
    return card.getAnimations().some(animation=>animation.animationName==='card-flight')&&
      Game.S().combat.usedItems===0&&Game.invCount('salve')===4;
  })()`);
  if(w===667)await shot('battle-card-flight-667.png');
  await idle();
  await check('碎裂开始时仍未提前扣道具 '+w,`breakBeforeUse===true`);
  await check('药膏只记实际补足的六点健康 '+w,`Game.healthValue()===100 && Game.S().combat.log.some(l=>l.includes('健康+6')) && !Game.useItemInFight('salve')`);
  await check('道具单次点击消耗一次，按钮显示剩余次数 '+w,`Game.S().combat.usedItems===1&&Game.invCount('salve')===3&&
    document.querySelector('[data-fact="item"] small').textContent==='1'`);
  await ev(`Game.S().stats.hp=10000;window.roundBefore=Game.S().combat.round;const button=${guard};button.click();button.click();`);await idle();
  await check('双击只结算一次 '+w,`Game.S().combat.round===roundBefore+1`);
  await ev(`(()=>{const combat=Game.S().combat,field=CombatField.open(combat);combat.enemy={...combat.enemy,spd:1};combat.accE=0;combat.enemies[1].ehp=1;{Object.assign(field.player,{lane:1,depth:1});combat.enemies.forEach((e,i)=>Object.assign(field.enemies.get(e),[{lane:0,depth:3},{lane:1,depth:2},{lane:1,depth:3},{lane:2,depth:3},{lane:0,depth:4}][i]));}window.survivor=document.querySelectorAll('#fight-targets .target')[2].dataset.eid;window.oldRandom=Math.random;Math.random=()=>0;document.querySelectorAll('.target [data-fact="attack"]')[1].click();Math.random=oldRandom;})()`);await idle();
  await check('第二目标击杀后稳定编号与自动切换 '+w,`Game.S().combat.enemies.length===4&&!!document.querySelector('[data-eid="'+survivor+'"]')&&document.querySelector('.target.selected').dataset.eid==='2'`);
  await ev(`Game.addItem('bow',1,true);Game.S().equipment.weapon='bow';Game.S().tree.combat={f_sure:1};Game.fightAction('defend');document.querySelector('[data-fact="skills"]').click();`);
  await check('缺弹药仍显示原因，已学技能在子面板 '+w,`document.querySelector('[data-fact="ranged"]').disabled&&document.querySelector('[data-fact="ranged"]').title.includes('缺箭矢')&&document.querySelector('#battle-panel [data-fact="sure"]')&&!document.querySelector('#battle-panel [data-fact="heavy"]')`);
  await shot('battle-skills-'+w+'.png');
  await ev(`document.querySelector('[data-bpanel="close"]').click();Game.S().equipment.weapon=null;Game.startFight(ENEMIES.shark,true);`);await sleep(300);
  await check('海底敌人图片匹配 '+w,`document.querySelector('.enemy-img').getAttribute('src')===CombatStage.cutout(ENEMIES.shark.img)&&document.querySelector('.enemy-img').naturalWidth>0`);
  await shot('battle-sea-'+w+'.png');
  await ev(`Game.startFight({id:'missing',name:'失图试炼',hp:40,atk:1,def:0,spd:1,traits:[],drops:[],desc:'无图'},true)`);await sleep(300);
  await check('缺图文字兜底可操作 '+w,`document.querySelector('.enemy-fallback').textContent==='失'&&document.querySelector('[data-fact="attack"]')`);
  await ev(`Game.startFight(ENEMIES.boar,true);Game.S().combat.dist=0;Game.S().combat.enemies[0].ehp=1;Game.S().stats.hp=100;window.oldRandom=Math.random;Math.random=()=>0;document.querySelector('[data-fact="attack"]').click();Math.random=oldRandom;`);
  await until(`!!document.querySelector('#fight-btns.over')`);
  await check('最后一击先归零且锁动作 '+w,`!Game.S().combat&&document.querySelector('.tg-hp').textContent.startsWith('0/')&&document.querySelector('#fight-btns.over')`);
  await ev(`Game.startFight(ENEMIES.nightmareBoss,true)`);await sleep(1100);
  await check('旧结束回调不关闭下一场 '+w,`Game.S().combat&&document.querySelector('.battle-board')`);
  await shot('battle-boss-'+w+'.png');

  if(w===667){
    await ev("Game.S().equipment.weapon='spear';Game.startFight(Array(5).fill(ENEMIES.boar),true)");
    await check('近战玩家第四排，三个近战敌人第三排，溢出在第二排',
      "CombatField.open(Game.S().combat).player.depth===2&&[...CombatField.open(Game.S().combat).enemies.values()].map(p=>p.depth).join(',')==='3,3,3,4,4'");
    await shot('battle-formation-melee-667.png');
    await check('远程敌人在第一排，远程玩家在第六排，开场不自动逃离', `(()=>{
      const run=Game.S();run.equipment.weapon='bow';run.equipment.weapon2='spear';
      Game.startFight({...ENEMIES.boar,range:30},true);
      const C=run.combat,f=CombatField.open(C);
      const arena=document.querySelector('.board-arena');
      return arena.dataset.rows==='6' && Math.abs(arena.offsetWidth/3-arena.offsetHeight/6)<1 &&
        f.player.depth===0&&f.enemies.get(C.enemies[0]).depth===5&&
        !!document.querySelector('[data-fact="flee"]:not(:disabled)');
    })()`);
    await shot('battle-formation-ranged-667.png');
    await check('普通近战斜格交锋，双方都能命中且无需移动',`(()=>{
      const run=Game.S();run.equipment.weapon='spear';run.equipment.weapon2=null;
      Game.startFight(ENEMIES.boar,true);
      const C=run.combat,enemy=C.enemies[0],f=CombatField.open(C),p=f.enemies.get(enemy);
      p.lane=0;enemy.ehp=enemy.emax=1000;enemy.atk=25;
      C.enemy={...C.enemy,spd:Game.combatSpeed()};enemy.spd=C.enemy.spd;
      const hp=run.stats.hp,saved=Math.random;Math.random=()=>.1;
      try{
        if(Game.combatActionInfo('attack',enemy).approaching)return false;
        Game.fightAction('attack');
        return enemy.ehp<1000&&run.stats.hp<hp&&p.lane===0&&p.depth===3&&f.player.lane===1;
      }finally{Math.random=saved;}
    })()`);
    await ev(`(()=>{
      const run=Game.S();run.combat=null;run.stats.hp=100;
      Game.addItem('bow',1,true);Game.addItem('ironSword',1,true);Game.addItem('arrow',4,true);
      if(!Game.equipToSlot('bow','weapon').ok||!Game.equipToSlot('ironSword','weapon2').ok)throw Error('无法混装');
      Game.startFight({...ENEMIES.boar,hp:500,spd:1},true);
      window.hybrid={arrows:Game.invCount('arrow'),bow:Game.durOf('bow',0),sword:Game.durOf('ironSword',0)};
      window.savedCombatRandom=Math.random;
      Math.random=()=>.11;
    })()`);
    await check('弓剑的靠近和射击并列在目标上，战技道具位于右上',`(()=>{
      const melee=document.querySelector('.battle-command-primary [data-fact=attack]');
      const shot=document.querySelector('.battle-command-primary [data-fact=ranged]');
      const tools=document.querySelector('.battle-command-tools').getBoundingClientRect();
      return melee.title.includes('靠近')&&shot.title.includes('射击')&&shot.classList.contains('ready')&&melee.classList.contains('approach')&&
        shot.title.includes('箭矢 ×'+hybrid.arrows)&&!shot.disabled&&tools.left>shot.getBoundingClientRect().right&&
        shot.getBoundingClientRect().right<=innerWidth&&melee.getBoundingClientRect().height>=44;
    })()`);
    await check('木刻按钮底纹可以实际解码',`(async()=>{
      const background=getComputedStyle(document.querySelector('[data-fact=skills]'),'::before').backgroundImage;
      const image=new Image();image.src=background.slice(5,-2);await image.decode();
      return image.naturalWidth===600;
    })()`);
    {await until(`!document.querySelector('.item-gain-flight')`);await sleep(200);await shot('battle-bow-sword-667.png');}
    await ev("document.querySelector('[data-fact=ranged]').click()");
    await idle();
    await check('点射击只消耗箭和弓的耐久',`Game.invCount('arrow')===hybrid.arrows-1&&Game.durOf('bow',0)===hybrid.bow-1&&
      Game.durOf('ironSword',0)===hybrid.sword&&Game.S().combat.ehp<Game.S().combat.enemies[0].emax`);
    await ev(`window.hybridFoe=Game.S().combat.ehp;document.querySelector('[data-fact=attack]').click()`);
    await idle();
    await check('剑够不到时点靠近只移动一格',`CombatField.open(Game.S().combat).player.depth===1&&
      Game.S().combat.ehp===hybridFoe&&Game.invCount('arrow')===hybrid.arrows-1&&Game.durOf('ironSword',0)===hybrid.sword`);
    await ev("document.querySelector('[data-fact=attack]').click()");
    await idle();
    await check('进入近战距离后用剑攻击，箭和弓不消耗',`(()=> {
      if(!document.querySelector('[data-fact=attack].ready')?.title.includes('攻击'))return false;
      document.querySelector('[data-fact=attack]').click();
      return Game.S().combat.ehp<hybridFoe&&Game.durOf('ironSword',0)===hybrid.sword-1&&
        Game.invCount('arrow')===hybrid.arrows-1&&Game.durOf('bow',0)===hybrid.bow-1;
    })()`);
    await idle();
    await ev(`(()=>{
      Math.random=savedCombatRandom;
      const run=Game.S();run.combat=null;
      Game.unequip('ironSword');Game.unequip('bow');
      Game.equipToSlot('ironSword','weapon');Game.equipToSlot('bow','weapon2');
      Game.startFight({...ENEMIES.boar,hp:500,spd:1},true);
    })()`);
    await check('剑在主手、弓在副手时仍同时提供攻击和射击',
      `document.querySelector('[data-fact=attack].ready')?.title.includes('攻击')&&
      !!document.querySelector('[data-fact=ranged]:not(:disabled)')&&Game.combatActionInfo('attack').meleeId==='ironSword'`);

    await ev("Game.S().equipment.weapon2='pistol';Game.addItem('pistol',1,true);Game.startFight({...ENEMIES.boar,hp:500,spd:1},true)");
    await check('只有箭矢时，手枪射击禁用而剑攻击可用',
      `Game.invCount('arrow')>0&&document.querySelector('[data-fact=ranged]').disabled&&
      document.querySelector('[data-fact=ranged]').title.includes('缺源能子弹')&&document.querySelector('[data-fact=ranged] small').textContent==='×0'&&
      !document.querySelector('[data-fact=attack]').disabled`);
    await ev("Game.addItem('bullet',3,true);Game.startFight({...ENEMIES.boar,hp:500,spd:1},true)");
    await check('手枪装有对应弹药时显示子弹数量并可射击',
      `!document.querySelector('[data-fact=ranged]').disabled&&
      document.querySelector('[data-fact=ranged]').title.includes('源能子弹 ×3')&&document.querySelector('[data-fact=ranged] small').textContent==='×3'`);

    await check('弓和枪实战都能打三格，四格先靠近',`(()=>{
      const run=Game.S();
      const verify=(id,ammo)=>{
        Game.addItem(id,1,true);Game.addItem(ammo,20,true);
        run.equipment.weapon=id;run.equipment.weapon2=null;
        Game.startFight({...ENEMIES.boar,spd:1},true);
        const C=run.combat,enemy=C.enemies[0],p=CombatField.open(C).enemies.get(enemy);
        enemy.ehp=enemy.emax=1000;
        const saved=Math.random;Math.random=()=>.11;
        try {
          const inRange=CombatField.range(C,enemy)===3&&Game.combatActionInfo('ranged',enemy).range===3;
          p.depth=4;const distant=Game.combatActionInfo('ranged',enemy).approaching;
          Game.fightAction('ranged');const closed=CombatField.range(C,enemy)===3&&enemy.ehp===1000;
          Game.fightAction('ranged');return inRange&&distant&&closed&&enemy.ehp<1000;
        }finally{Math.random=saved;}
      };
      return verify('bow','arrow')&&verify('pistol','bullet');
    })()`);
    await ev(`Game.addItem('ironGreatSword',1,true);Game.S().equipment.weapon='ironGreatSword';
      Game.startFight({...ENEMIES.boar,spd:1},true);
      document.querySelector('[data-fact="skills"]').click();`);
    await check('大剑战技打开时标出周围八格',`document.querySelectorAll('.board-reach i').length===8&&
      document.querySelector('[data-fact="sweep"]').textContent.includes('周围八格')&&
      document.querySelector('#battle-panel').getBoundingClientRect().right <
        document.querySelector('.board-arena').getBoundingClientRect().left`);
    {await until(`!document.querySelector('.item-gain-flight')`);await sleep(200);await shot('battle-grid-sweep-667.png');}
    await check('大剑命中正格和斜格，远怪不受伤',`(()=>{
      const run=Game.S();Game.addItem('ironGreatSword',1,true);run.equipment.weapon='ironGreatSword';
      Game.startFight({...ENEMIES.boar,spd:1},true);
      const C=run.combat,target=C.enemies[0];C.enemies.push({...target},{...target});
      for(const e of C.enemies)e.ehp=e.emax=1000;
      const f=CombatField.open(C),[near,diagonal,far]=C.enemies;
      Object.assign(f.enemies.get(near),{lane:1,depth:3});Object.assign(f.enemies.get(diagonal),{lane:2,depth:3});
      Object.assign(f.enemies.get(far),{lane:1,depth:4});
      const saved=Math.random;Math.random=()=>.11;
      try{Game.fightAction('sweep',2);return near.ehp<1000&&diagonal.ehp<1000&&far.ehp===1000;}
      finally{Math.random=saved;}
    })()`);

    await check('在绿区可手动逃跑，移动和防御都不掷逃跑',`(()=>{
      Game.startFight({...ENEMIES.boar,spd:1},true);
      const run=Game.S();run.equipment.weapon=null;run.equipment.weapon2='woodShield';
      const C=run.combat;C.smoke=true;
      Game.fightAction('flee');
      if(run.combat!==C||!document.querySelector('.board-exit [data-fact="flee"]:disabled'))return false;
      Game.fightAction('move','back');
      if(run.combat!==C||CombatField.open(C).player.depth!==1)return false;
      Game.fightAction('move','back');
      if(run.combat!==C||CombatField.open(C).player.depth!==0)return false;
      Game.fightAction('defend');
      return run.combat===C&&!!document.querySelector('.board-exit [data-fact="flee"]:not(:disabled)')&&C.smoke;
    })()`);
    await until(`!document.querySelector('.item-gain-flight')`);
    await shot('battle-escape-button-667.png');
    await ev(`document.querySelector('.board-exit [data-fact="flee"]').click()`);
    await until('!Game.S().combat');
    await ev(`Game.startFight(ENEMIES.nightmareBoss,true);`);
  }

  await check('战况内部滚动且保留操作 '+w,`document.querySelector('.battle-journal #fight-log')&&document.querySelectorAll('.battle-journal header button').length===0&&document.querySelector('#fight-btns')`);
  await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
  await ev(`Game.S().stats.hp=10000;Game.S().equipment.weapon2='woodShield';window.roundBefore=Game.S().combat.round;${guard}.click();`);await sleep(180);
  await check('减少动效恢复可操作 '+w,`Game.S().combat.round===roundBefore+1&&!!document.querySelector('#fight-btns [data-fact="attack"]:not(:disabled)')`);
  await check('键盘重复输入被阻止 '+w,`(()=>{const e=new KeyboardEvent('keydown',{key:'Enter',repeat:true,bubbles:true,cancelable:true});document.querySelector('#fight-btns [data-fact="attack"]').dispatchEvent(e);return e.defaultPrevented;})()`);
  await check('Tab可访问状态栏和战场，焦点不会跑到背景 '+w,`(()=>{
    const order=new Set();
    for(let i=0;i<30;i++){
      document.dispatchEvent(new KeyboardEvent('keydown',{key:'Tab',bubbles:true,cancelable:true}));
      order.add(document.activeElement.closest('.battle-board,#topbar')?.id||document.activeElement.closest('.battle-board')?.classList.contains('battle-board'));
    }
    return order.size===2&&order.has('topbar')&&order.has(true);
  })()`);
  await send('Emulation.setEmulatedMedia',{features:[]});
  if(w===844){
    await ev("Game.S().equipment.weapon='bow';Game.S().equipment.weapon2=null;Game.addItem('arrow',12,true)");
    const rangedSize=async enemy=>{
      await ev('Game.startFight(ENEMIES.'+enemy+',true)');
      await until("document.querySelector('#fight-targets .enemy-img')?.naturalWidth>0&&!!document.querySelector('.target-action.ready .action-art')");
      await sleep(420);
      const sizes=await ev(`(()=>{const row=document.querySelector('#fight-targets .target'),img=row.querySelector('.enemy-img');
        const button=row.querySelector('.target-action.ready'),box=button.getBoundingClientRect();
        return {dist:Game.S().combat.dist,scale:img.getBoundingClientRect().height/img.offsetHeight,
          icon:parseFloat(getComputedStyle(button.querySelector('.action-art')).width),hit:Math.min(box.width,box.height)};
      })()`);
      await shot('battle-'+enemy+'-bow-'+w+'.png');
      return sizes;
    };
    const normal=await rangedSize('boar'),boss=await rangedSize('nightmareBoss');
    assert.ok(normal.dist===3&&boss.dist===normal.dist&&boss.scale>=.939&&normal.scale<boss.scale,
      '相同三格距离下首领保留至少 94% 的立绘高度');
    assert.ok(normal.icon<boss.icon&&normal.hit>=44&&boss.hit>=44,'攻击图标随立绘缩放，热区不低于 44 像素');
    passed+=2;
    // 三列窄格的容器高于实际绘制的狼，命中中心要扣除 object-fit 留白。
    await ev("Game.S().flags.firstRaidDone=1;Game.S().day=52;Game.addItem('ironSword',1,true);Game.S().equipment.weapon='ironSword';Game.startFight(Array.from({length:3},()=>({...ENEMIES.wolf,hp:100,spd:1})),true)");
    await until(`document.querySelector('[data-ti="1"] .enemy-img')?.naturalWidth>0&&!!document.querySelector('[data-ti="1"] .target-action.ready')`);
    await sleep(450);
    await ev(`(()=>{const old=Math.random;Math.random=()=>.11;
      try{document.querySelector('[data-ti="1"] .target-action.ready').click();}finally{Math.random=old;}
    })()`);
    await effectFrame('#battle-hit-effects .combat-burst');
    await check('三狼并排时刀光落在第二只狼的画心，伤害数字位于上方',`(()=>{
      const img=document.querySelector('[data-ti="1"] .enemy-img'),r=img.getBoundingClientRect();
      const h=Math.min(r.height,r.width*img.naturalHeight/img.naturalWidth);
      const mark=document.querySelector('#battle-hit-effects .combat-burst').getBoundingClientRect();
      const number=document.querySelector('#battle-floats .hit-number').getBoundingClientRect();
      return r.height-h>50&&Math.abs(r.bottom-h/2-mark.y-mark.height/2)<8&&
        Math.abs(r.x+r.width/2-mark.x-mark.width/2)<6&&number.bottom<mark.y+mark.height/2;
    })()`);
    await idle();
    await check('动作结束清空上一轮刀光',`!document.querySelector('#battle-hit-effects .combat-burst')`);
  }

  if(w===568){
    await ev("Game.S().flags.firstRaidDone=1;Game.S().day=52;Game.addItem('ironSword',1,true);Game.S().equipment.weapon='ironSword';Game.S().equipment.weapon2='bow';Game.addItem('arrow',12,true);Game.startFight(Array(5).fill(ENEMIES.wolf),true)");
    await until("!document.querySelector('.item-gain-flight')");
    await check('小横屏双持五狼的十个动作均能命中',`(()=>{
      const buttons=[...document.querySelectorAll('#fight-targets .target-action')];
      return buttons.length===10&&buttons.every(b=>{
        const r=b.getBoundingClientRect();
        return !b.disabled&&r.width>=44&&r.height>=44&&b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
      });
    })()`);
  }
  if(w===390){
    await ev(`Game.S().equipment.weapon='bow';Game.S().equipment.weapon2='ironSword';Game.addItem('arrow',12,true);
      Game.startFight({...ENEMIES.boar,spd:1},true);`);
    await check('窄竖屏的七个动作都完整可点',`[...document.querySelectorAll('${controls}')].length===7&&
      [...document.querySelectorAll('${controls}')].every(b=>{
        const r=b.getBoundingClientRect();return r.width>=44&&r.right<=innerWidth&&r.bottom<=innerHeight&&
          b.scrollWidth<=b.clientWidth+1&&b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
      })`);
    await shot('battle-bow-sword-390.png');
  }
 }

 await send('Emulation.setDeviceMetricsOverride',{width:568,height:320,deviceScaleFactor:1,mobile:true});
 await ev(`(async()=>{
   await Locale.set('en');
   Game.addItem('bow',1,true);Game.addItem('ironSword',1,true);Game.S().inv.arrow=1;delete Game.S().inv.eagleArrow;
   Game.S().stats.hp=Game.hpMax();Game.S().equipment.weapon='bow';Game.S().equipment.weapon2='ironSword';
   Game.startFight(ENEMIES.boar,true);
 })()`);
 await check('英文双武器指令在小横屏可读可点',`document.querySelector('.battle-field').getBoundingClientRect().height>=200&&
   [...document.querySelectorAll('${controls}')].length===7&&
   [...document.querySelectorAll('${controls}')].every(button=>{
     const r=button.getBoundingClientRect();
     return r.width>=44&&r.height>=44&&r.right<=innerWidth&&r.bottom<=innerHeight&&
       button.scrollWidth<=button.clientWidth+2&&button.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
   })`);
 await shot('review-battle-english-568x320.png');
 await ev(`(async()=>{await Locale.set('zh');document.querySelector('.battle-auto').click();window.ammoBefore=Game.invCount('arrow');})()`);
 await until("document.querySelector('#battle-summary').textContent==='只剩最后一发弹药'");
 await check('自动战斗保留最后一发弹药',`Game.invCount('arrow')===ammoBefore&&
   document.querySelector('.battle-auto').getAttribute('aria-pressed')==='false'`);
 await ev(`Game.S().stats.hp=10000;Game.S().equipment.weapon=null;Game.S().equipment.weapon2=null;
   Game.startFight({...ENEMIES.boar,spd:1},true);
   window.autoFixture=Game.S().combat;for(const enemy of autoFixture.enemies)enemy.ehp=enemy.emax=1000;
   window.autoStart=autoFixture.round;`);
 await check('自动战斗默认关闭且按钮可点',`(()=>{const button=document.querySelector('.battle-auto');
   const r=button.getBoundingClientRect();
   return button.getAttribute('aria-pressed')==='false'&&button.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
 })()`);
 await check('顶栏可切到双速，切速本身不结算回合',`(()=>{
   const speed=document.querySelector('.battle-header .battle-speed');
   if(speed.textContent!=='1×')return false;
   speed.click();
   return autoFixture.round===autoStart&&speed.textContent==='2×'&&speed.getAttribute('aria-pressed')==='true';
 })()`);
 await ev(`document.querySelector('.battle-auto').click()`);
 await until('autoFixture.round>=autoStart+2');
 await ev(`document.querySelector('.battle-auto').click();window.autoStopped=autoFixture.round;`);
 await sleep(1000);
 await ev(`document.querySelector('.battle-speed').click()`);
 await check('自动战斗推进后可以停止，后续回合没有排队',`autoFixture.round===autoStopped&&
   document.querySelector('.battle-auto').getAttribute('aria-pressed')==='false'`);
 await ev(`Game.S().stats.hp=24;document.querySelector('.battle-auto').click();`);
 await until("document.querySelector('#battle-summary').textContent==='生命过低'");
 await check('剩 24 点生命时停手且不多打一回合',`autoFixture.round===autoStopped&&
   document.querySelector('.battle-auto').getAttribute('aria-pressed')==='false'`);
 await ev(`window.dispatchEvent(new Event('guyu-room-update'));`);
 await check('房间刷新后仍可读到自动停手原因', `document.querySelector('#battle-summary').textContent==='生命过低'`);
 await shot('gemini-auto-stop-568x320.png');
 await ev(`Game.S().stats.hp=25;document.querySelector('.battle-auto').click();`);
 await check('重新开启后清除上一次停手原因', `!document.querySelector('#battle-summary').textContent`);
 await until('autoFixture.round>autoStopped');
 await check('正好 25 点生命时自动战斗仍能出手', `autoFixture.round>autoStopped`);
 await ev(`if(document.querySelector('.battle-auto').getAttribute('aria-pressed')==='true')document.querySelector('.battle-auto').click();`);
 await sleep(850);
 for (const [bleed,poison,condition] of [[2,0,'流血'],[0,2,'中毒'],[2,2,'流血与中毒']]) {
   await ev(`Game.S().stats.hp=26;Object.assign(Game.S().statuses,{bleed:${bleed},poison:${poison}});
     Game.startFight({...ENEMIES.boar,atk:0,spd:1},true);
     window.autoFixture=Game.S().combat;window.autoStart=autoFixture.round;
     for(const enemy of autoFixture.enemies)enemy.ehp=enemy.emax=1000;
     document.querySelector('.battle-auto').click();`);
   await until('autoFixture.round>autoStart');
   await check('26 点生命时可自动出手 · '+condition, `autoFixture.round>autoStart`);
   await ev(`if(document.querySelector('.battle-auto').getAttribute('aria-pressed')==='true')document.querySelector('.battle-auto').click();`);
   await sleep(850);
 }
 await ev(`Game.S().stats.hp=Game.hpMax();Object.assign(Game.S().statuses,{bleed:0,poison:0});`);
 await ev(`autoFixture.nightStun=1;autoFixture.nightStunRound=autoFixture.round-1;window.stunRound=autoFixture.round;
   document.querySelector('.battle-auto').click();`);
 await until("document.querySelector('#battle-summary').textContent==='晕眩会打断行动'");
 await check('晕眩停手，玩家可手动处理', `autoFixture.round===stunRound&&
   document.querySelector('.battle-auto').getAttribute('aria-pressed')==='false'`);
 await ev(`autoFixture.nightStun=0;document.querySelector('[data-fact=attack]').click();`);
 await until("autoFixture.round>stunRound&&!document.querySelector('#battle-summary').textContent&&document.querySelector('[data-fact=skills]:enabled')");
 await ev(`Game.S().stats.hp=10000;document.querySelector('.battle-auto').click();document.querySelector('[data-fact=skills]').click();`);
 await check('打开战技会关闭自动战斗',`!document.querySelector('#battle-panel').hidden&&
   document.querySelector('.battle-auto').getAttribute('aria-pressed')==='false'`);

 await ev(`Game.startFight(ENEMIES.refugeBoss,true);window.bossAuto=Game.S().combat;
   bossAuto.enemies[0].refugeIntent={kind:'wave',lane:1};
   window.bossRound=bossAuto.round;document.querySelector('.battle-auto').click();`);
 await until("document.querySelector('#battle-summary').textContent==='首领即将出招'");
 await check('伏流的棋盘预警会让自动战斗停手',`bossAuto.round===bossRound&&
   document.querySelector('.battle-auto').getAttribute('aria-pressed')==='false'`);
 await ev(`Game.startFight(ENEMIES.boar,true);document.querySelector('.battle-auto').click();
   Game.startFight(ENEMIES.boar,true);window.nextRound=Game.S().combat.round;`);
 await sleep(550);
 await check('下一场不继承上场的自动战斗',`Game.S().combat.round===nextRound&&
   document.querySelector('.battle-auto').getAttribute('aria-pressed')==='false'`);
 assert.deepEqual(errors,[]);passed++;console.log('OK 无脚本异常');
}catch(e){fail++;console.error(e.stack);}finally{try{ws?.close();ch?.kill();}catch{}console.log('通过 '+passed+' 项，失败 '+fail+' 项');console.log('RESULT:'+(fail?'FAIL':'PASS'));process.exitCode=fail?1:0;}})();

