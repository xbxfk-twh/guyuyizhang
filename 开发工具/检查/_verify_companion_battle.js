const assert=require('node:assert/strict');
const {openBrowser,pressElement}=require('../../回归测试/helpers/browser');
async function check(width,height) {
  const b=await openBrowser({width,height,init:"localStorage.setItem('guyuyizhang_language','zh')"});
  const {ev,send,sleep}=b;
  const tap=selector=>pressElement(send,ev,selector);
  try {
    await send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:1});
    await ev(`Game.newGame('hunter','normal');
      Object.assign(Game.S(),{tut:null,scene:'forest',weather:'storm',companions:{active:'dog',dog:{joined:true,helped:true,built:1}}});
      Math.random=()=>.96; UI.begin()`);
    await tap('[data-buff-info="all"]');
    const conditions=await ev('document.querySelector(".overlay-text")?.textContent');
    assert.ok(['海域','50%','采石场','山顶'].every(k=>conditions?.includes(k)),conditions);
    await b.shot('weather-status-'+width+'.png');
    await ev('UI.handleBack()');
    await tap('[data-buff-info="0"]');
    assert.ok((await ev('document.querySelector(".overlay-text")?.textContent'))?.includes('简易药膏'));
    await ev(`UI.handleBack();Game.S().weather="sun";
      Game.startFight([{...ENEMIES.boar,spd:8,atk:13,hp:220,traits:[]}],true);
      const c=Game.S().combat;
      CombatField.open(c).player.depth=2;
      UI.render()`);
    await sleep(500);
    await ev('document.querySelector(".board-buddy.self img").decode()');
    await ev('document.querySelector(".buddy-portrait").decode()');
    const fits=()=>ev(`(()=>{
      const rect=s=>document.querySelector(s).getBoundingClientRect();
      const a=rect('.board-buddy.self'),p=rect('.board-player.self'),h=rect('.buddy-health'),j=rect('.battle-journal'),b=rect('.combat-field-panel');
      const art=document.querySelector('.buddy-portrait'),opacity=Number(getComputedStyle(art).opacity);
      return art.naturalWidth>0 && opacity>0 && opacity<1 && art.closest('.buddy-health') &&
        Math.abs(a.width-a.height)<1 && a.width>14 && (a.right<=p.left || a.left>=p.right || a.top>=p.bottom || a.bottom<=p.top) && a.left>b.left && a.right<b.right &&
        Math.abs(p.width-p.height)<1 && h.left>=j.left && h.right<=j.right && h.bottom<=j.bottom &&
        document.elementFromPoint(p.x+p.width/2,p.y+p.height/2).closest('.board-player.self')!==null;
    })()`);
    assert.ok(await fits());
    const layout=await ev(`(()=>{
      const hp=document.querySelector(".buddy-health"),log=document.querySelector("#fight-log");
      return {height:log.clientHeight,lines:log.clientHeight/parseFloat(getComputedStyle(log).lineHeight),
        overlaps:log.getBoundingClientRect().bottom>hp.getBoundingClientRect().top+1,
        overflow:hp.scrollWidth-hp.clientWidth,buttons:document.querySelectorAll(".battle-journal button").length};
    })()`);
    console.log(width,layout);
    assert.ok(layout.lines>=6 && !layout.overlaps && layout.overflow<=1 && layout.buttons===1);
    await tap('[data-fact=attack]');
    for(let i=0;i<60&&!(await ev('c.round===2 && !document.querySelector("[data-fact=attack]")?.disabled'));i++)await sleep(100);
    assert.equal(await ev('c.petTurn?.hits'),1);
    assert.ok(await ev('c.log.at(-1).includes("扑咬")'));
    assert.ok(await fits());
    await sleep(400);
    await b.shot('buddy-fight-'+width+'.png');
    await tap('.board-buddy.self');
    assert.ok(await ev('Game.S().companions.dog.stance==="guard" && c.round===2'));
    await tap('.board-player.self');
    assert.ok(await ev('!!document.querySelector("[data-move=back]")'));
    await tap('[data-move=back]');
    await sleep(1300);
    assert.equal(await ev('c.petTurn.hits'),1);
    assert.equal(await ev('CombatField.open(c).player.depth'),1);
    assert.ok(await fits());
    assert.ok(await ev('CombatField.open(c).pet.depth<=1 && document.querySelector(".buddy-health").textContent.includes("偏防守")'));
    await b.shot('buddy-guard-'+width+'.png');
    await tap('.buddy-health');
    assert.ok(await ev('Game.S().companions.dog.stance==="attack" && c.round===3'));
    assert.deepEqual(b.errors,[]);
    console.log('OK '+width+'×'+height+' 天气与健康说明，伙伴上场、攻击反馈、走位和冷却');
  } catch (e) {
    await b.shot('buddy-failure-'+width+'.png');
    console.error(b.errors,await ev('document.querySelector("#modal")?.innerText?.slice(0,210)'));
    throw e;
  } finally {await b.close();}
}
(async()=>{await check(844,390);await check(568,320);console.log('RESULT:PASS');})().catch(e=>{console.error(e);process.exitCode=1;});
