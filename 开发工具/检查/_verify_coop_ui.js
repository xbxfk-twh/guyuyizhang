require('../../回归测试/helpers/test-temp').enterProbe();
/* Two isolated clients use the actual game panels and an expendable room database. */
const assert = require('node:assert/strict');
const {spawn} = require('node:child_process');
const {once} = require('node:events');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {openBrowser,pressElement} = require('../../回归测试/helpers/browser');

const root=path.resolve(__dirname,'../..'), temp=fs.mkdtempSync(path.join(os.tmpdir(),'guyu-room-v2-'));
const server=spawn(process.env.PYTHON||'python',['-X','utf8',path.join(root,'开发工具/联机房间/server.py'),
  '--port','0','--db',path.join(temp,'room.sqlite')],{windowsHide:true});
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
let startup='',errors='',a,b,passed=0;
server.stdout.on('data',data=>{startup+=data;});
server.stderr.on('data',data=>{errors+=data;});
async function wait(browser,expression,timeout=15000) {
  const deadline=Date.now()+timeout;
  while(Date.now()<deadline) {
    if(await browser.ev(expression))return;
    await sleep(100);
  }
  throw Error('等待超时 '+expression);
}
function check(text,result) {assert.ok(result,text);console.log('OK '+text);passed++;}
const press=(b,selector)=>pressElement(b.send,b.ev,selector);
const has=selector=>`!!document.querySelector(${JSON.stringify(selector)})`;
const openModeGuide='[data-open="roomRules"]';
const modeGuide='#modal [data-panel="roomRules"]';

async function hasPaper(browser, name) {
  return browser.ev(`(async()=>{
    const panel=document.querySelector('#modal.open .modal-content');
    const url=getComputedStyle(panel).backgroundImage.match(/url\\("([^"]+)"\\)/)?.[1];
    if(!url?.endsWith(${JSON.stringify('/dialog-'+name+'.webp')}))return false;
    const paper=new Image();paper.src=url;
    await paper.decode();
    return paper.naturalWidth>0;
  })()`);
}

async function start(b,url) {
  await b.navigate(url);
  await b.send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:1});
  await wait(b,has('#btn-coop'));
  await b.ev("localStorage.setItem('guyuyizhang_logmode','hidden')");
}
async function character(b,id) {
  await wait(b,has('[data-id="'+id+'"]'));
  await press(b,'[data-id="'+id+'"]');
  await press(b,'[data-id="normal"]');
  await wait(b,has('[data-story-leave]'));
  await press(b,'[data-story-leave]');
  await wait(b,'!document.querySelector(".story-screen")');
  await wait(b,has('#scene-wrap'));
  await wait(b,'!document.querySelector("#loading")');
  await wait(b,has('[data-tutskip]'));
  await press(b,'[data-tutskip]');
  await wait(b,'!document.querySelector("[data-tutskip]")');
}
async function menu(b) {
  await press(b,'#nav [data-nav="save"]');
  await press(b,'[data-savemenu="room"]');
  await wait(b,has('#room-code'));
}
async function close(b) {
  await press(b,'#modal .modal-x');
}
async function main(){
  for(let i=0;i<120&&!/127\.0\.0\.1:\d+/.test(startup);i++)await sleep(100);
  const match=startup.match(/127\.0\.0\.1:\d+/);
  assert.ok(match,errors);
  const url='http://'+match[0]+'/index.html';
  const chromeFlags=['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream'];
  const init='window.GUYU_PUBLIC_ENTRY_POINTS=true;';
  [a,b]=await Promise.all([openBrowser({width:844,height:390,chromeFlags,init}),openBrowser({width:390,height:844,chromeFlags,init:init+"localStorage.setItem('guyuyizhang_bottom_nav','0');"})]);
  await Promise.all([start(a,url),start(b,url)]);
  await a.ev("Game.newGame('fisher','normal');Game.S().day=7;Game.save();");
  // 标题的“继续旅程”以存档状态为准。
  await start(a,url);
  const solo=await a.ev(`({save:localStorage.getItem('guyuyizhang_save'),meta:localStorage.getItem('guyuyizhang_meta'),cookies:document.cookie})`);
  await press(a,'#btn-coop');
  await press(a,openModeGuide);
  await wait(a,has(modeGuide));
  check('建房前可读模式说明，包含四项规则及共享箱实际材料',await a.ev(`(()=>{
    const panel=document.querySelector(${JSON.stringify(modeGuide)});
    const materials=[...panel.querySelectorAll('.room-materials li')].map(e=>e.textContent);
    return panel.getAttribute('aria-labelledby')==='room-rules-title' &&
      panel.querySelectorAll('dt').length===4 &&
      panel.textContent.includes('同一场景和区域')&&panel.textContent.includes('参战') &&
      JSON.stringify(materials)===JSON.stringify(CoopSession.materials.map(id=>ITEMS[id].name));
  })()`));
  assert.ok(await hasPaper(a,'chart'),'联机说明应读取海图背景');
  await a.shot('dialog-coop-guide-landscape.png');
  await close(a);
  await wait(a,has('#room-join'));
  await press(a,'[data-room-open="create"]');
  await wait(a,'!!CoopSession.status()?.code');
  const code=await a.ev('CoopSession.status().code');
  assert.match(code,/^[0-9A-F]{8}$/);
  await press(b,'#btn-coop');
  await b.ev(`document.querySelector('#room-join input').value=${JSON.stringify(code)}`);
  await press(b,'#room-join button');
  await wait(b,has('[data-id="fisher"]'));
  check('竖屏沿用正式游戏横屏提示，而非放行另一套窄屏界面',
    await b.ev('getComputedStyle(document.documentElement,"::after").content.includes("横")'));
  await b.send('Emulation.setDeviceMetricsOverride',{width:568,height:320,deviceScaleFactor:1,mobile:true});
  await Promise.all([character(a,'fisher'),character(b,'fisher')]);
  const signature=await Promise.all([a,b].map(d=>d.ev(`({
    nav:[...document.querySelectorAll('#nav button')].map(b=>b.dataset.nav),
    scene:Game.S().scene, day:Game.S().day,normal:!!document.querySelector('#topbar #num-hp'),
    iframe:!!document.querySelector('iframe'),width:document.documentElement.scrollWidth,view:innerWidth
  })`)));
  for(const v of signature) {
    assert.deepEqual(v.nav,['map','craft','equip','inv','save']);
    assert.equal(v.scene,'camp');assert.equal(v.day,1);assert.equal(v.normal,true);
    assert.equal(v.iframe,false);assert.equal(v.width,v.view);
  }
  check('两台手机尺寸进入同一正式营地，五个原生导航、生命栏和场景均在当前页',true);
  await a.shot('coop-native-landscape.png');
  await b.shot('coop-native-small-landscape.png');

  await press(b,'#nav [data-nav="save"]');
  await press(b,'[data-savemenu="rename"]');
  await wait(b,has('.player-name-form'));
  assert.ok(await b.ev("Object.hasOwn(CoopSession.colors,CoopSession.battleColor())"));
  await press(b,'.aim-color:has(input[value="mint"])');
  await press(b,'.player-name-form button');
  check('重命名界面可修改目标颜色并写入本机偏好',await b.ev(
    "CoopSession.battleColor()==='mint'&&localStorage.getItem('guyuyizhang_battle_color')==='mint'"
  ));
  await close(b);

  await press(b,'#nav [data-nav="save"]');
  for (const lang of ['zh','en']) {
    await b.ev("Locale.set(" + JSON.stringify(lang) + ")");
    check('568×320 联机大菜单各组及关闭按钮无需滚动即可触达 '+lang, await b.ev(`(async()=>{
      const panel=document.querySelector('#modal.open [data-panel="savemenu"]');
      const art=panel.querySelector('.game-menu-art img');
      await art.decode();
      const groups=[...panel.querySelectorAll('.game-menu-group')];
      return art.naturalWidth>0 && art.src.endsWith('/dialog-menu.webp') &&
        groups.map(group=>group.querySelectorAll('button').length).join('/')==='4/2/5' &&
        !!groups[2].querySelector('[data-savemenu="room"]') &&
        panel.scrollHeight<=panel.clientHeight+1 && panel.scrollWidth===panel.clientWidth &&
        [...panel.querySelectorAll('button')].every(button=>{
          const rect=button.getBoundingClientRect();
          return rect.top>=0 && rect.bottom<=innerHeight &&
            button.contains(document.elementFromPoint(rect.x+rect.width/2,rect.y+rect.height/2));
        });
    })()`));
    await b.shot('game-menu-568-coop-'+lang+'.png');
  }
  await b.ev("Locale.set('zh')");
  await press(b,'[data-savemenu="diary"]');
  assert.ok(await hasPaper(b,'archive'),'日记应读取图鉴背景');
  await b.shot('dialog-archive-diary.png');
  await close(b);
  await press(b,'[data-savemenu="settings"]');
  await b.ev("Locale.set('en')");
  await press(b,openModeGuide);
  await wait(b,has(modeGuide));
  check('联机设置可用英文阅读模式说明，关闭后回到原设置',await b.ev(`(()=>{
    const panel=document.querySelector(${JSON.stringify(modeGuide)});
    return panel.querySelector('.modal-title').textContent.trim()==='Co-op mode guide' &&
      !/[\\u3400-\\u9fff]/.test(panel.textContent) &&
      panel.scrollWidth===panel.clientWidth && panel.scrollHeight<=panel.clientHeight+1;
  })()`));
  await b.shot('dialog-coop-guide-compact-en.png');
  await b.ev("Locale.set('zh')");
  assert.ok(await b.ev(`(()=>{
    const panel=document.querySelector(${JSON.stringify(modeGuide)});
    return panel.scrollHeight<=panel.clientHeight+1;
  })()`),'小屏横向的中文说明应完整显示');
  await b.shot('dialog-coop-guide-compact.png');
  await close(b);
  await wait(b,has('#modal [data-panel="settings"] '+openModeGuide));
  await close(b);
  await close(b);

  await Promise.all([menu(a),menu(b)]);
  await press(a,'[data-room-mic]');
  await wait(b,has('[data-room-listen]:not([hidden])'));
  await press(b,'[data-room-listen]');
  const audioReady='CoopSession.voiceState()?.state==="connected"&&[...document.querySelectorAll("audio")].some(audio=>audio.srcObject?.getAudioTracks().some(track=>track.readyState==="live"))';
  await wait(b,audioReady,20000);
  assert.equal(await b.ev('CoopSession.voiceState().mic'),false,'只收听时无需开启麦克风');
  await press(b,'[data-room-mic]');
  await wait(b,'CoopSession.voiceState()?.mic');
  await wait(a,audioReady,20000);
  await press(a,'[data-room-mic]');
  check('双端收到音轨，关麦后仍可听队友',await a.ev('!CoopSession.voiceState().mic&&('+audioReady+')'));
  await Promise.all([press(a,'[data-room-voice-exit]'),press(b,'[data-room-voice-exit]')]);
  await Promise.all([close(a),close(b)]);
  await Promise.all([close(a),close(b)]);
  await Promise.all([press(a,'[data-nav="inv"]'),press(b,'[data-nav="equip"]')]);
  check('背包和装备由原生游戏面板渲染',
    await a.ev('!!document.querySelector(".inv-grid")') && await b.ev('!!document.querySelector("#modal.open")'));
  await Promise.all([close(a),close(b)]);
  await Promise.all([press(a,'[data-nav="map"]'),press(b,'[data-nav="map"]')]);
  await wait(b,has('#map-arrows .room-peer[data-scene="camp"]'));
  check('沿用正式岛图及全量地点，队友标记叠在同一组箭头上',
    await a.ev('document.querySelectorAll("#map-arrows [data-scene]").length===Object.keys(MAP_ARROWS).length'));
  await a.shot('coop-native-map.png');
  await Promise.all([a.ev('Math.random=()=>0.99'),b.ev('Math.random=()=>0.99')]);

  await press(a,'[data-scene="forest"]');
  await wait(a,has('#modal [data-choice="0"]'));
  assert.match(await a.ev("document.querySelector('#modal .modal-title').textContent"),/前往|Travel/);
  await press(a,'#modal [data-choice="0"]');
  await wait(a,has('.travel-dot'));
  const moveBefore=await a.ev(`({minute:Game.S().minute,cost:Game.travelCost('forest').time, at:performance.now()})`);
  check('正式移动的行进线仍对齐出发点和目的地的箭头',
    await a.ev(`(()=>{
      const line=document.querySelector('.travel-layer line'), matrix=line.getScreenCTM();
      return ['camp','forest'].every((id,i)=>{
        const glyph=document.querySelector('[data-scene="'+id+'"] .arrow-glyph').getBoundingClientRect();
        const point=new DOMPoint(line['x'+(i+1)].baseVal.value,line['y'+(i+1)].baseVal.value).matrixTransform(matrix);
        return Math.hypot(point.x-glyph.left-glyph.width/2,point.y-glyph.bottom)<6;
      });
    })()`));
  await wait(b,'CoopSession.status().peer?.work==="travel"');
  check('延长原有移动动画，队友可见行动，结算前仍在起点',await a.ev('Game.S().scene==="camp"'));
  await wait(a,'!!document.querySelector(".travel-dot")&&Game.S().minute>'+moveBefore.minute);
  await wait(a,'Game.S().scene==="forest"');
  assert.ok(Math.abs(await a.ev('Game.S().minute')-await b.ev('Game.S().minute'))<=3,'两端时钟应同步');
  assert.ok(await a.ev(`performance.now()-${moveBefore.at}>3000`),'队友空闲时应保留超过单人上限的赶路等待');
  await wait(b,has('#map-arrows [data-scene="forest"].room-peer'));

  // 给对照双方相同数量的测试木材，正式配方仍由真实点击结算。
  await b.ev('Game.addItem("wood",4,true); Game.S()._dirty=true;');
  await press(b,'[data-nav="craft"]');
  const before=await b.ev(`({wood:Game.invCount('wood'), branch:Game.invCount('branch'),
    cost:Game.craftMinutes(RECIPES.find(r=>r.id==='r_split'))})`);
  assert.ok(before.wood>=4);
  await press(b,'[data-recipe="r_split"]');
  await wait(b,has('#busy.open .busy-scene.craft'));
  const craftMinute=await b.ev('Game.S().minute');
  await wait(a,'CoopSession.status().peer?.work==="craft"');
  assert.equal(await b.ev('Game.invCount("wood")'),before.wood);
  await wait(b,'!!document.querySelector("#busy.open")&&Game.S().minute>' + craftMinute);
  await wait(b,`Game.invCount('branch')===${before.branch+4}`);
  check('实际制作动画结束才扣同一配方的材料，产量与游戏耗时一致',
    await b.ev(`Game.invCount('wood')===${before.wood-2}&&Game.S().minute>${craftMinute}`));
  await close(b);
  await press(b,'[data-scene="forest"]');
  await press(b,'#modal [data-choice="0"]');
  await wait(b,'Game.S().scene==="forest"');
  assert.equal(await b.ev('Game.addItem("steelSword",1,true)&&Game.equipToSlot("steelSword","weapon").ok'),true);
  await a.ev('Game.startFight({...ENEMIES.rabbit,hp:40},true);');
  check('战斗保留正式敌人和战斗弹窗',await a.ev('!!Game.S().combat && !!document.querySelector("#modal.open")'));
  await a.shot('coop-native-combat.png');
  const initialHp=await a.ev('Game.S().combat.ehp');

  await wait(b,has('#room-scene-status button:not([hidden])'));
  check('队友参战按钮和罗盘均可见且不重叠',await b.ev(`(()=>{
    const join=document.querySelector('#room-scene-status button').getBoundingClientRect();
    const dial=document.querySelector('#nav-toggle').getBoundingClientRect();
    return join.left>=0&&join.width>=48&&join.height>=40&&dial.width>=44&&join.right<=dial.left-6;
  })()`));
  await b.shot('coop-join-compass.png');
  await press(b,'#room-scene-status button');
  await wait(b,'Game.S().combat?.ehp==='+initialHp);
  await Promise.all([wait(a,has('.board-player.peer')),wait(b,has('.board-player.peer'))]);
  check('队友主动参战，近战在第四排落位',
    await b.ev('CombatField.open(Game.S().combat).shared.actors[2].depth===2'));
  const aimMarks = `(()=>{const markers=[...document.querySelectorAll('.board-enemy .board-aim')];
    return markers.length===2&&markers[0].style.getPropertyValue('--aim')!==markers[1].style.getPropertyValue('--aim');})()`;
  await Promise.all([wait(a,aimMarks),wait(b,aimMarks)]);
  check('同一目标显示两人的不同颜色三角标记',true);
  const hostHp=await a.ev('Game.S().stats.hp');
  const guestHp=await b.ev('Game.S().stats.hp');
  await press(b,'.board-player.self');
  await wait(b,has('[data-move="forward"]:not([disabled])'));
  await press(b,'[data-move="forward"]');
  await wait(b,'CombatField.open(Game.S().combat).player.depth===3');
  await wait(a,'CombatField.open(Game.S().combat).shared.actors[2].depth===3');
  const struck=await a.ev('CombatField.open(Game.S().combat).shared.events.at(-1)?.target');
  assert.ok([1,2].includes(struck));
  await wait(struck===1?a:b,'Game.S().stats.hp<'+(struck===1?hostHp:guestHp));
  check('同一击双方看到同一受击者，仅范围内选中的一人掉血',
    await b.ev('CombatField.open(Game.S().combat).shared.events.at(-1)?.target')===struck &&
    await (struck===1?b:a).ev('Game.S().stats.hp')===(struck===1?guestHp:hostHp));
  await Promise.all([a.shot('coop-field-host.png'),b.shot('coop-field-guest.png')]);
  await wait(b,'performance.now()>=CombatField.open(Game.S().combat).shared.until&&!document.querySelector("[data-fact=attack]").disabled');
  await b.ev('Math.random=()=>0.1');
  await press(b,'[data-fact="attack"]');
  await wait(a,'Game.S().combat?.ehp<'+initialHp);
  check('同在树林可加入同一场战斗，队友攻击会同步敌人生命',
    await a.ev('Game.S().combat.ehp')===await b.ev('Game.S().combat.ehp'));
  for (let turn=0;turn<6&&await b.ev('!!Game.S().combat');turn++) {
    await wait(b,'!CoopSession.hitPending()&&(!Game.S().combat||performance.now()>=CombatField.open(Game.S().combat).shared.until)');
    if (await b.ev('Game.S().combat?.ehp>0')) await press(b,'[data-fact="attack"]');
  }
  await Promise.all([wait(a,'!Game.S().combat&&!document.querySelector(".battle-board")'),
    wait(b,'!Game.S().combat&&!document.querySelector(".battle-board")')]);
  check('击败同一敌人后，双方都完成正式结算',await a.ev('!Game.S().death')&&await b.ev('!Game.S().death'));
  assert.equal(await b.ev(`Game.addItem('bow',1,true)&&Game.addItem('arrow',3,true)&&
    Game.equipToSlot('bow','weapon').ok&&Game.equipToSlot('steelSword','weapon2').ok`),true);
  await a.ev("Game.S().companions={active:'dog',dog:{joined:true}}");
  await b.ev("Game.S().companions={active:'crab',crab:{joined:true}}");
  await a.ev('Game.startFight({...ENEMIES.rabbit,hp:40},true);');
  await wait(b,has('#room-scene-status button:not([hidden])'));
  await press(b,'#room-scene-status button');
  await wait(b,'!!Game.S().combat&&!!CombatField.open(Game.S().combat).shared');
  await b.ev('Game.S().combat.smoke=true');
  const sharedFormation='(()=>{const f=CombatField.open(Game.S().combat).shared;return f?.formation&&f.actors[1]?.depth===2&&f.actors[2]?.depth===0&&f.enemy.depth===3;})()';
  await Promise.all([wait(a,sharedFormation),wait(b,sharedFormation)]);
  check('近战和远程队友分别在第四排和第六排，双方看到敌人仍在第三排',true);
  const fullParty='(()=>{const f=CombatField.open(Game.S().combat).shared;return f.pets?.[1]?.id==="dog"&&f.pets?.[2]?.id==="crab"&&new Set([...Object.values(f.pets),...Object.values(f.actors),f.enemy].map(p=>p.depth*3+p.lane)).size===5&&document.querySelectorAll(".board-buddy").length===2&&!document.querySelector(".companion-aid")&&document.querySelectorAll(".battle-journal button").length===1})()';
  await Promise.all([wait(a,fullParty),wait(b,fullParty)]);
  await press(a,'.buddy-health');
  await wait(b,'CombatField.open(Game.S().combat).shared.pets[1]?.guard===true');
  check('双方各带一只伙伴，四名友军各占一格，切换防守同步给队友',true);
  await Promise.all([a.shot('coop-formation-melee.png'),b.shot('coop-formation-ranged.png')]);
  await wait(b,has('[data-fact="ranged"]:not(:disabled)'));
  const beforeShot = await b.ev(`({ammo:Game.invCount('arrow'), hp:Game.S().combat.ehp})`);
  await press(b,'[data-fact="ranged"]');
  await wait(a,'Game.S().combat.ehp<'+beforeShot.hp);
  await wait(b,"Game.invCount('arrow')==="+(beforeShot.ammo-1));
  check('队友从第六排射击时同步伤害，剑的靠近动作仍可使用',
    await b.ev("document.querySelector('[data-fact=attack].approach')?.title.includes('靠近')"));
  await wait(b,'performance.now()>=CombatField.open(Game.S().combat).shared.until&&!!document.querySelector("[data-fact=flee]:not(:disabled)")');
  await press(b,'[data-fact="flee"]');
  await wait(b,'!Game.S().combat&&!document.querySelector(".battle-board")');
  await wait(a,'!!Game.S().combat&&!CombatField.open(Game.S().combat).shared.actors[2]');
  check('队友撤离后随行伙伴一起退场，房主战斗继续',await a.ev('!CombatField.open(Game.S().combat).shared.pets[2]'));
  await a.ev('Game.S().combat.smoke=true');
  for(let depth=1;depth>=0;depth--){
    await wait(a,'performance.now()>=CombatField.open(Game.S().combat).shared.until&&!!document.querySelector("[data-fact=attack]:not(:disabled)")');
    await press(a,'.board-player.self');
    await press(a,'[data-move="back"]');
    await wait(a,'Game.S().combat&&CombatField.open(Game.S().combat).player.depth==='+depth);
  }
  await wait(a,'performance.now()>=CombatField.open(Game.S().combat).shared.until&&!!document.querySelector("[data-fact=flee]:not(:disabled)")');
  await press(a,'[data-fact="flee"]');
  await wait(a,'!Game.S().combat&&!document.querySelector(".battle-board")');
  await Promise.all([a.ev("delete Game.S().companions.active"),b.ev("delete Game.S().companions.active")]);
  await b.ev("Game.addItem('arrow',12,true);Math.random=()=>0.1;");
  await a.ev("Game.S().stats.hp=Game.hpMax();Game.S().flags.firstRaidDone=0;Math.random=()=>0.8;Game.rollTravelAmbush('quarry',true)");
  await wait(a,has('#modal [data-choice="0"]'));
  await press(a,'#modal [data-choice="0"]');
  await wait(b,has('#room-scene-status button:not([hidden])'));
  check('赶路遇伏，在同场景的队友可点击「参战」',
    await b.ev("document.querySelector('#room-scene-status button').textContent==='参战'&&Game.S().scene==='forest'&&!Game.S().combat"));
  await b.shot('coop-road-join-button.png');
  await press(b,'#room-scene-status button');
  await wait(b,'Game.S().combat&&CombatField.open(Game.S().combat).shared?.actors[2]?.depth===0');
  const roadHp=await a.ev('Game.S().combat.ehp');
  await b.shot('coop-road-ranged-entry.png');
  for(let i=0;i<8&&await b.ev('!!Game.S().combat');i++){
    await wait(b,'!Game.S().combat||!!document.querySelector("[data-fact=ranged]:not(:disabled)")&&!CoopSession.hitPending()&&performance.now()>=CombatField.open(Game.S().combat).shared.until');
    if(await b.ev('Game.S().combat?.ehp>0'))await press(b,'[data-fact="ranged"]');
  }
  await Promise.all([wait(a,'!Game.S().combat&&!document.querySelector(".battle-board")'),
    wait(b,'!Game.S().combat&&!document.querySelector(".battle-board")')]);
  check('赶路合战结算只续接原旅程，远程援手留在原场景',
    roadHp>0&&await a.ev("Game.S().scene==='quarry'&&!Game.S()._roadAmbush")&&
    await b.ev("Game.S().scene==='forest'&&!Game.S()._roadAmbush"));
  await a.ev('Math.random=()=>0.99');
  await b.ev('Math.random=()=>0.99');
  await press(b,'[data-nav="map"]');
  await press(b,'[data-scene="camp"]');
  await press(b,'#modal [data-choice="0"]');
  await wait(b,'Game.S().scene==="camp"');
  await menu(b);
  await press(b,openModeGuide);
  await wait(b,has(modeGuide));
  await close(b);
  check('从房间面板打开的说明返回同一房间和共享箱',
    await b.ev(`document.querySelector('#room-code')?.textContent===${JSON.stringify(code)} &&
      !!document.querySelector('[data-room-box]')`));
  await press(b,'[data-room-box]');
  await b.shot('coop-native-chest.png');
  await b.ev(`window.originalRoomFetch=window.fetch;
    window.fetch=async(input,options)=>{
      const response=await originalRoomFetch(input,options);
      if(String(input).endsWith('/coop/v2')&&JSON.parse(options.body).action==='supply'&&response.ok){
        window.fetch=originalRoomFetch;throw Error('simulated lost supply response');
      }
      return response;
    };`);
  await press(b,'button[data-room-supply="wood"][data-room-delta="-1"]');
  await wait(b,'CoopSession.status().pending&&!document.querySelector("[data-room-retry]").disabled');
  await press(b,'[data-room-retry]');
  await wait(b,'!CoopSession.status().pending&&!document.querySelector("[data-room-supply=wood]").disabled');
  check('共享箱提交响应丢失后可重试，只扣一件并只存入一件',
    await b.ev(`CoopSession.status().stock.wood===1&&Game.invCount('wood')===${before.wood-3}`));
  await wait(a,'CoopSession.status().stock.wood===1');
  await press(b,'button[data-room-supply="wood"][data-room-delta="1"]');
  await wait(b,'!CoopSession.status().stock.wood');
  await wait(a,'!CoopSession.status().stock.wood');
  check('取回最后一份木材后，两端同时清空箱内库存',
    await b.ev(`Game.invCount('wood')===${before.wood-2}`));
  await close(b);
  await press(b,'[data-room-exit]');
  await wait(b,has('#btn-coop'));
  // 仅清掉本次隔离测试座位的本机副本，验证从服务端原座位恢复。
  await b.ev(`localStorage.removeItem('guyu_room_v2_'+${JSON.stringify(code)}+'_2')`);
  await start(b,url);
  await press(b,'#btn-coop');
  await press(b,'[data-room-open="resume"]');
  await wait(b,'Game.S()?.scene==="camp"');
  check('仅凭原座位凭据恢复服务端完整背包',
    await b.ev(`Game.invCount('wood')===${before.wood-2}`));
  await b.ev(`Math.random=()=>0.99;
    Game.addItem('seachart',1,true,true);Game.addItem('diveMask',1,true,true);
    Game.addItem('diveSuit',1,true,true);Game.equipToSlot('diveSuit','cloth');
    Game.S().scene='sea';Game.S().zone='cove';Game.change();`);
  await wait(b,has('[data-hotspot="cove_atlantis"]'));
  await press(b,'[data-hotspot="cove_atlantis"]');
  await wait(b,has('.atl-portal'));
  const seaStart=await b.ev('Game.S().minute');
  await wait(a,'CoopSession.status().peer?.work==="travel"');
  await wait(b,'!!document.querySelector(".atl-portal")&&Game.S().minute>'+seaStart);
  await wait(b,'Game.S().scene==="atlantis"&&Game.S().zone==="habitat"',45000);
  check('从地表潜入海底也在途中走同一房间时钟',
    Math.abs(await a.ev('Game.S().minute')-await b.ev('Game.S().minute'))<=3);
  await a.ev(`Game.S().scene='atlantis';Game.S().zone='ch3Camp';
    Game.S().flags.storyClue_patrol=true;Game.S().chapter3={plans:true,lanternGate:true};Game.change();`);
  await press(a,'[data-nav="map"]');
  await press(a,'[data-refuge-area="ch3Lantern"]');
  const beforeCavern=await b.ev('Game.S().day*1440+Game.S().minute');
  await press(a,'#modal [data-choice="0"]');
  await wait(b,'CoopSession.status().peer?.work==="travel"');
  await wait(b,`Game.S().day*1440+Game.S().minute>${beforeCavern}`);
  await wait(a,'Game.S().zone==="ch3Lantern"');
  check('洞窟赶路使用共享时钟，两端持续走时',Math.abs(
    await a.ev('Game.S().day*1440+Game.S().minute')-await b.ev('Game.S().day*1440+Game.S().minute'))<=3);
  check('门闸和图纸按座位存档，队友没有提前通关',
    await a.ev('Game.storyKnown("refugePlans")&&Game.storyKnown("refugeLantern")&&Game.saveAndFlush().then(r=>r.ok&&r.remote.ok)') &&
    await b.ev('!Game.storyKnown("refugePlans")&&!Game.storyKnown("refugeLantern")&&Game.S().zone==="habitat"'));
  await a.ev("Game.setZone('ch3Camp')");
  await wait(a,has('[data-hotspot="refugeHousing"]'));
  const beforeLane=await a.ev('CoopSession.worldMinute()');
  await press(a,'[data-hotspot="refugeHousing"]');
  await wait(a,'Game.S().zone==="ch3Lane"');
  check('从场景走进居民巷，房间时钟计入步行时间',
    await a.ev('CoopSession.worldMinute()>='+String(beforeLane+3))&&
    await b.ev('Game.S().zone==="habitat"'));
  await a.ev("Game.S().zone='ch3Well';Game.S().chapter3.pumpGate=true;Game.startFight(ENEMIES.refugeBoss,true)");
  await wait(a,has('.board-valves button'));
  check('总井机关与首领留在本人战场，不同步为房间遭遇',
    await a.ev('!Game.S().combat.roomEncounter')&&
    await b.ev('!Game.S().combat&&!document.querySelector("#room-scene-status button:not([hidden])")'));
  check('单人档、遗章及 cookie 保持逐字一致',
    await a.ev(`localStorage.getItem('guyuyizhang_save')===${JSON.stringify(solo.save)} &&
      localStorage.getItem('guyuyizhang_meta')===${JSON.stringify(solo.meta)} &&
      document.cookie===${JSON.stringify(solo.cookies)}`));
  assert.deepEqual([...a.errors,...b.errors],[]);
  console.log(`通过 ${passed} 项，失败 0 项\nRESULT:PASS`);
}
main().catch(async error=>{
  console.error(error);
  for(const [name,browser] of [['a',a],['b',b]])if(browser)try {
    await browser.shot('coop-failure-'+name+'.png');
    console.error(await browser.ev('({text:document.querySelector("#modal.open")?.innerText?.slice(0,280),room:CoopSession.status(),scene:Game.S()?.scene})'));
    console.error(await browser.ev('JSON.stringify(Game.S()?.combat && {grid:CombatField.open(Game.S().combat).shared,icons:document.querySelectorAll(".board-buddy").length})'));
    console.error(browser.errors.slice(-8));
  } catch {}
  console.error(errors.split('\n').filter(line=>/coop\/v2|Traceback|Exception/.test(line)).slice(-16).join('\n'));
  console.log('RESULT:FAIL');
  process.exitCode=1;
}).finally(async()=>{
  await Promise.allSettled([a?.close(),b?.close()]);
  if(server.exitCode===null&&server.pid){const closed=once(server,'close');server.kill();await closed;}
  for(const file of fs.readdirSync(temp))fs.unlinkSync(path.join(temp,file));
  fs.rmdirSync(temp);
});
