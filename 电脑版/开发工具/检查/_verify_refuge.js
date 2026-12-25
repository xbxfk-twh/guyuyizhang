const assert=require('node:assert/strict');
const {openBrowser,pressElement}=require('../../回归测试/helpers/browser');
let passed=0;

async function play(width,height,leave) {
  const browser=await openBrowser({width,height,init:"localStorage.setItem('guyuyizhang_language','zh')"});
  const {ev,send,sleep}=browser;
  const tap=sel=>pressElement(send,ev,sel);
  const wait=async(exp,timeout=10000)=>{
    const limit=Date.now()+timeout;
    do {if(await ev(exp))return;await sleep(90);} while(Date.now()<limit);
    throw Error('等待超时 '+width+' '+exp);
  };
  const check=async(title,exp)=>{
    assert.ok(await ev(exp),title+' '+width);
    console.log('OK '+width+' '+title);
    passed++;
  };
  const hotspot=id=>'[data-hotspot="'+id+'"]';
  const storyChoice=(index=0)=>'[data-story-choice="'+index+'"]';
  const choose=()=>tap('#modal [data-choice="0"]');
  const map='[data-nav="map"]';
  const area=id=>'[data-refuge-area="'+id+'"]';
  const shot=async name=>browser.shot('refuge-'+name+'-'+width+'.png');
  const read=async pages=>{
    for(let i=1;i<pages;i++){
      const pos={x:width*.20,y:height*.53};
      assert.ok(await ev('document.elementFromPoint('+pos.x+','+pos.y+').matches(".story-hit")'));
      await send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[pos]});
      await send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
      await wait('document.querySelector(".story-count")?.value.startsWith("'+(i+1)+' /")');
      await sleep(400);
    }
  };
  const loaded=sel=>'document.querySelector('+JSON.stringify(sel)+')?.decode().then(()=>true)';
  const reach=async id=>{
    await tap(map);
    await tap(area(id));
    await choose();
    await wait('Game.S().zone==='+JSON.stringify(id)+'&&!!document.querySelector("#scene-img")');
  };
  try {
    await send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:1});
    await ev(`Game.newGame('hunter','normal');const s=Game.S();s.tut=null;s.scene='atlantis';s.zone='shipwreck';
      Math.random=()=>.99;
      for(const [id,n] of Object.entries({lightWeak:1,glowCrystal:2,ironpart:1,cloth:3,refugeMoss:3,refugeGasket:4,refugeValve:2}))Game.addItem(id,n,true);
      UI.begin();`);
    await tap(hotspot('atl_fishman'));
    await tap('[data-refuge-supply="pumpSupplies"]');
    await tap('[data-refuge-supply="lanternSupplies"]');
    await check('两份补给的材料扣除，交付后按钮禁用',
      "Game.invCount('glowCrystal')===0&&Game.invCount('ironpart')===0&&document.querySelectorAll('[data-refuge-supply]:disabled').length===2");
    await tap('#modal-close');
    await ev("Game.setZone('habitat');UI.render()");
    await tap(hotspot('refugeOuterDoor'));
    await read(2);
    await check('石门处确认前仍在礁石栖息地', "Game.S().zone==='habitat'&&!Game.storyKnown('refugeOpen')&&"+loaded('.story-plate:last-child img'));
    await shot('stone-door');
    if (leave) {
      await tap(storyChoice(1));
    } else {
      await tap(storyChoice());
      await ev("Game.S().zone='sanctum';Game.S().killCount.sunkenKing=1;UI.render()");
      await tap('#scene-actions .ending:nth-of-type(1)');
      await choose();
      await tap(storyChoice());
    }
    await read(6);
    await tap(storyChoice());
    await ev("Game.S().combat.enemies.forEach(e=>{e.ehp=0});Game.fightAction('attack')");
    await wait("!!document.querySelector('.story-screen [data-story-choice]')");
    await tap(storyChoice());
    await wait("Game.S().zone==='ch3Camp'&&!!document.querySelector('#scene-img')");
    await wait(loaded('#scene-img'));
    await shot('camp');
    if (leave) {
      await tap(hotspot('refugePrincess'));
      await check('王前在长桌听汐讲旧徽章', "document.querySelector('#modal.open').textContent.includes('旧徽章')");
      await shot('royal-badge');
      await choose();
      await check('收下徽章，尚未击败沉没之王', "Game.storyKnown('royalBadge')&&!Game.storyKnown('king')");
    }
    await check('救回巡灯人后出现长桌、修械台和路标', "Game.storyKnown('refugeOpen')&&!!document.querySelector('[data-hotspot=refugeWorkshop]')");
    await check('首次进入长桌装备巡灯大背包，容量为50格', "Game.S().backpack==='refugePatrolPack'&&Game.capacity()===50&&Game.invCount('refugePatrolPack')===1");
    await tap('[data-nav=equip]');
    await wait(loaded('[data-eqpick=pack] img[src*="refugePatrolPack.webp"]'));
    await shot('patrol-pack');
    await ev('UI.handleBack()');
    await tap(hotspot('refugePorridge'));
    await check('热粥单价2贝壳币，开门显示剩余三碗', `document.querySelector('#modal.open').textContent.includes('一碗热粥 2 贝壳币')&&
      document.querySelector('#modal.open').textContent.includes('今日剩余 3/3')`);
    await shot('porridge');
    await ev("Game.addItem('beibi',8,true)");
    for (let bought=0;bought<3;bought++) {
      if (bought>0) await tap(hotspot('refugePorridge'));
      await choose();
    }
    await tap(hotspot('refugePorridge'));
    await check('同日买完三碗后只显示售罄和关闭按钮', `Game.invCount('refugePorridge')===3&&
      document.querySelector('#modal.open').textContent.includes('今天的热粥卖完了')&&
      document.querySelector('#modal [data-choice]').textContent==='知道了'`);
    await ev('UI.handleBack()');
    await tap(map);
    await wait(loaded('#map-img'));
    await check('洞窟实景图上的八处地标均在视口内，总井开局锁住', `(()=>{
      const marks=[...document.querySelectorAll('.refuge-pin')];
      return marks.length===8&&document.querySelector('#map-img').src.endsWith('/district-map.webp')
        &&document.querySelector('[data-refuge-area=ch3Well].locked')
        &&marks.every(e=>{const r=e.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight&&r.height>=38});
    })()`);
    await shot('map');
    await tap(area('ch3Well'));
    await check('点击未开放的总井只提示门槛',"Game.S().zone==='ch3Camp'&&!document.querySelector('#modal.open')");
    await tap(area('ch3Lantern'));
    await choose();
    await wait("Game.S().zone==='ch3Lantern'");
    await reach('ch3Pumps');
    await tap(hotspot('refugeFindZhou'));
    await read(3);
    await tap(storyChoice());
    await check('找到周砚后图纸进入制造', "Game.storyKnown('refugePlans')");
    await reach('ch3Lantern');
    await reach('ch3Camp');
    await tap(hotspot('refugeWorkshop'));
    await check('从场景打开原有制造面板，套件与防护可选', "!!document.querySelector('[data-recipe=r_refugeKit]:not(:disabled)')&&!!document.querySelector('[data-recipe=r_refugeFilter]:not(:disabled)')");
    await shot('workshop');
    await tap('[data-recipe="r_refugeKit"]');
    await wait("Game.invCount('refugeKit')===1");
    await ev("UI.handleBack();Game.addItem('refugeFilter',1,true);Game.equip('refugeFilter');Game.addItem('refugeKit',1,true)");
    await reach('ch3Lantern');
    await ev('Game.S().chapter3.lanternCleared=true;Game.S().chapter3.pumpCleared=true;UI.render()');
    await tap(hotspot('lanternGate'));
    await choose();
    await wait("Game.S().chapter3.lanternGate&&document.querySelector('#scene-img')?.src.endsWith('/lantern-dry.webp')");
    await wait(loaded('#scene-img'));
    await shot('lantern-dry');
    await reach('ch3Pumps');
    await tap(hotspot('pumpGate'));
    await choose();
    await wait("Game.storyKnown('refugeBoth')&&!!document.querySelector('.story-screen')");
    await read(2);
    await tap(storyChoice());
    await tap(hotspot('refugeWellOpen'));
    await tap(area('ch3Well'));
    await choose();
    await wait("Game.S().zone==='ch3Well'");
    await tap(hotspot('refugeConfront'));
    await read(4);
    await check('伏流第四格插画完整并可迎战', loaded('.story-plate:last-child img')+"&&!Game.S().combat");
    await shot('boss-comic');
    await tap(storyChoice());
    await wait("!!document.querySelector('.battle-board [data-valve=left]')");
    await wait(loaded('.enemy-img'));
    await check('两处阀门与战斗顶栏可见', "document.querySelectorAll('.battle-board [data-valve]').length===2&&document.querySelector('.enemy-img').naturalWidth>0&&!!document.querySelector('#topbar')");
    await shot('fight');
    await tap('.board-player.self');
    await tap('[data-move="forward"]');
    await wait("!document.querySelector('[data-valve=left]').disabled");
    await tap('[data-valve="left"]');
    const closed="document.querySelector('[data-valve=left]')?.disabled&&/已关闭/.test(document.querySelector('[data-valve=left]').getAttribute('aria-label'))";
    await wait(closed);
    await check('可信触摸关阀后显示关闭标志', "Game.S().combat.refugeValves?.left&&"+closed);
    await ev("const well=Game.S().combat;well.refugeValves.right=true;const waveBoss=well.enemies[0];waveBoss.ehp=Math.floor(waveBoss.emax*.44);waveBoss.refugeIntent=null;well.accE=1;Game.fightAction('move','right')");
    await wait("!!document.querySelector('.board-threat.split:not([hidden])') && !!document.querySelector('.board-fork:not([hidden])')");
    await check('半血双潮预警与实战两列一致', `(()=>{
      const a=document.querySelector('.board-threat'),b=document.querySelector('.board-fork'),p=waveBoss.refugeIntent;
      return a.offsetHeight>0 && a.offsetHeight===b.offsetHeight && Math.abs(a.offsetLeft-b.offsetLeft)>=a.offsetWidth-1 &&
        +a.style.getPropertyValue('--threat-lane')===p.lane && +b.style.getPropertyValue('--threat-lane')===p.fork;
    })()`);
    await sleep(450);
    await check('关阀后主角中心仍可触摸', `(()=>{
      const me=document.querySelector('.board-player.self'), r=me.getBoundingClientRect();
      return document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)?.closest('.board-player.self')===me;
    })()`);
    await shot('split-wave');
    await tap('.board-player.self');
    await wait("!!document.querySelector('.board-moves [data-move=left]:enabled')");
    await tap('.board-player.self');
    // 关另一只阀和首领实战由核心测试覆盖，此处缩短截图场景。
    await ev("const c=Game.S().combat;c.refugeValves.right=true;c.enemies.forEach(e=>e.ehp=0);Game.fightAction('attack')");
    await wait("!!document.querySelector('.story-screen [data-story-choice]')");
    await tap(storyChoice());
    await tap(hotspot('refugeWellReturn'));
    await tap(area('ch3Pumps'));
    await choose();
    await wait("Game.S().zone==='ch3Pumps'");
    await reach('ch3Lantern');
    await reach('ch3Camp');
    await tap(hotspot('refugeDecide'));
    await check('窄横屏两条结局选择同时可触摸', `[...document.querySelectorAll('[data-story-choice]')].length===2
      &&[...document.querySelectorAll('[data-story-choice]')].every(e=>{const r=e.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&r.bottom<=innerHeight&&e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));})`);
    await check('选择前可见留守路线和盐镇去向', `(()=>{const buttons=[...document.querySelectorAll('[data-story-choice]')];
      return buttons[0].textContent.includes('泵房')&&buttons[1].textContent.includes('盐镇')&&
        buttons.every(button=>button.scrollWidth<=button.clientWidth);})()`);
    await shot('decision');
    await tap(storyChoice(leave?1:0));
    if(leave){
      await ev("Game.S().zone='ch3Lift';Game.S().chapter3.liftCleared=true;UI.render()");
      await tap(hotspot('refugeLift'));
      await choose();
      await read(2);
      await wait(loaded('.story-plate:last-child img'));
      await shot('salt-town');
      await tap(storyChoice());
      await check('盐镇尾声完成，居民的场景互动出现', "Game.S().scene==='shore'&&Game.S().chapter3.arrived&&!!document.querySelector('[data-hotspot=refugePrincess]')");
    } else {
      await tap(hotspot('refugeEpilogue'));
      await wait(loaded('.story-plate:last-child img'));
      await shot('stay');
      await tap(storyChoice());
      await check('守住洞窟后长桌背景改变并保留设施', "Game.S().chapter3.epilogue&&document.querySelector('#scene-img').src.endsWith('/camp-dry.webp')&&!!document.querySelector('[data-hotspot=refugeWorkshop]')");
    }
    assert.deepEqual(browser.errors,[]);
  } catch(error){
    await shot('failure');
    console.error(await ev(`({zone:Game.S()?.zone,caption:document.querySelector('#story-caption')?.textContent,
      modal:document.querySelector('#modal.open')?.innerText?.slice(0,250),errors:document.body.className})`));
    console.error(browser.errors.slice(-4));
    throw error;
  } finally {await browser.close();}
}

async function missingFrame() {
  const browser=await openBrowser({width:844,height:390,init:
    "localStorage.setItem('guyuyizhang_language','en');localStorage.setItem('guyuyizhang_skin','[\"seasons\"]')"});
  const {ev,send,sleep}=browser;
  const tap=sel=>pressElement(send,ev,sel);
  try {
    await send('Network.enable');
    await send('Network.setCacheDisabled',{cacheDisabled:true});
    await send('Network.setBlockedURLs',{urls:['*chapter3/boss-1.webp*']});
    await send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:1});
    await ev(`Game.newGame('hunter','normal');
      const s=Game.S();s.tut=null;s.scene='atlantis';s.zone='ch3Well';s.flags.storyClue_patrol=true;
      s.chapter3={plans:true,lanternGate:true,pumpGate:true};Game.addItem('refugeFilter',1,true);Game.equip('refugeFilter');UI.begin();`);
    await sleep(2800);
    await ev('document.querySelector("#scene-img").decode()');
    await tap('[data-nav=map]');
    assert.ok(await ev("document.querySelector('[data-refuge-area=ch3Well]').textContent.includes('Main Well')"));
    await tap('[data-refuge-area=ch3Well]');
    await tap('[data-hotspot=refugeConfront]');
    assert.ok(await ev(`(async()=>{
      const screen=document.querySelector('.story-screen');
      const bg=getComputedStyle(screen.querySelector('.story-art'),'::before');
      const pending=screen.querySelector('.story-art-pending');
      const art=new Image();
      art.src=bg.backgroundImage.slice(5,-2);
      await art.decode();
      return screen.classList.contains('story-colored')&&pending?.naturalWidth===0&&art.naturalWidth>0
        &&art.src.includes('well.webp')&&/step onto the ladder/.test(screen.querySelector('#story-caption').textContent);
    })()`));
    await browser.shot('refuge-english-fallback-844.png');
    await ev('UI.handleBack()');
    assert.ok(await ev("!Game.S().combat&&!document.querySelector('.story-screen')"));
    await send('Network.setBlockedURLs',{urls:[]});
    await tap('[data-hotspot=refugeConfront]');
    assert.ok(await ev("document.querySelector('.story-plate img').decode().then(()=>true)"));
    await browser.shot('refuge-english-color-844.png');
    assert.deepEqual(browser.errors,[]);
    console.log('OK 844 英文全彩、首格图片不可用时仍能读字幕、返回后重开恢复插画');
    passed++;
  } finally {await browser.close();}
}

(async()=>{
  await missingFrame();
  await play(568,320,false);
  await play(844,390,true);
  console.log('通过 '+passed+' 项，失败 0 项\nRESULT:PASS');
})().catch(error=>{console.error(error);console.log('RESULT:FAIL');process.exitCode=1;});

