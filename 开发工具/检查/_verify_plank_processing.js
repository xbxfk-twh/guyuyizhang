/* Verify actual touch input for single and batch plank recipes in isolated profiles. */
const assert = require('node:assert/strict');
const {openBrowser,pressElement}=require('../../回归测试/helpers/browser');
let passed=0;
(async()=>{
 for(const [w,h] of [[667,375],[926,428]]){
  const browser=await openBrowser({width:w,height:h,touch:true,init:"localStorage.setItem('guyuyizhang_logw','tiny');localStorage.setItem('guyuyizhang_language','zh');"});
  const {ev,send,errors,shot,sleep}=browser;
  const tap=(selector,long=false)=>pressElement(send,ev,selector,{touch:true,long});
  const check=async(name,expr)=>{
   if(!await ev(expr)){
    await shot('plank-failure-'+w+'.png');
    assert.fail(name+' '+await ev("document.querySelector('#modal')?.innerText.slice(0,360)"));
   }
   passed++;console.log('OK '+name);
  };
  const batch=async()=>{
   await tap('[data-recipe="r_plank"]',true);
   await tap('[data-cset="max"]');
  };
  try{
   await ev("Game.newGame('fisher','normal');Game.S().tut=null;Game.S().capacity=999;Game.S().inv={wood:40};Game.S().toolkit=[null,null,null];Game.markBatchTipSeen();UI.begin();");
   await sleep(700);
   await ev("for(let i=0;i<6&&document.querySelector('#modal.open');i++)UI.handleBack()");
   await tap('[data-nav="craft"]');
   await check('只显示一张木板配方 '+w,`document.querySelectorAll('[data-recipe="r_plank"]').length===1&&!document.querySelector('[data-recipe="r_plank_iron"], [data-recipe="r_plank_steel"]')`);
   await check('基础产量与耗时 '+w,`(()=>{const e=document.querySelector('[data-recipe="r_plank"]').closest('.recipe');return e.textContent.includes('木板×2')&&e.textContent.includes('30分')&&e.textContent.includes('40/4');})()`);
   await batch();
   await check('基础批量显示实际材料和总产量 '+w,`document.querySelector('#batch-n').max==='10'&&document.querySelector('#batch-output').textContent.includes('木板×20')&&document.querySelector('#batch-output').textContent.includes('木材×40')`);
   await tap('[data-cset="1"]');
   await check('调整数量同步总产量 '+w,`document.querySelector('#batch-output').textContent.includes('木板×2')&&document.querySelector('#batch-output').textContent.includes('木材×4')`);
   await shot('plank-basic-'+w+'.png');
   await ev("for(let i=0;i<6&&document.querySelector('#modal.open');i++)UI.handleBack();Game.addItem('axeIron',1,true);Game.equipTool('axeIron');");
   await tap('[data-nav="craft"]');
   await check('铁斧产量时间自动更新 '+w,`(()=>{const e=document.querySelector('[data-recipe="r_plank"]').closest('.recipe');return e.textContent.includes('木板×3')&&e.textContent.includes('20分')&&e.textContent.includes('铁斧');})()`);
   await ev(`document.querySelector('[data-recipe="r_plank"]').scrollIntoView({block:'center'});`);await sleep(150);
   await shot('plank-iron-'+w+'.png');
   await batch();
   await check('铁斧十批显示三十木板 '+w,`document.querySelector('#batch-output').textContent.includes('木板×30')&&document.querySelector('#batch-output').textContent.includes('木材×40')`);
   await shot('plank-batch-'+w+'.png');
   await ev(`Locale.set('en');`);await sleep(200);
   await check('英文批量窗口不遗留中文 '+w,`!/[\u4e00-\u9fff]/.test(document.querySelector('#modal').textContent)`);
   await shot('plank-batch-en-'+w+'.png');
   assert.deepEqual(errors,[]);passed++;console.log('OK 无脚本异常 '+w);
  }finally{await browser.close();}
 }
 console.log('通过 '+passed+' 项，失败 0 项\nRESULT:PASS');
})().catch(e=>{console.error(e);console.log('RESULT:FAIL');process.exitCode=1;});
