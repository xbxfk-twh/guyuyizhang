'use strict';
const assert=require('node:assert/strict');
const pc=true;
const {openBrowser}=require('./helpers/browser');
function inspect(){
 const many=q=>Array.from(document.querySelectorAll(q));
 const box=n=>n.getBoundingClientRect();
 function bounds(n){const r=document.createRange();r.selectNodeContents(n);return r.getBoundingClientRect();}
 const crop=([l,t,r,b])=>[l,t,r,b].map(n=>Math.round(n*10)/10);
 const issues=[], side=new Set(),names=many('.inventory-modal .inv-item.item-art-tile>.inv-name'),cats=many('[data-invcat]');
 const overlaps=(r,b)=>Math.min(r.bottom,b.bottom)-Math.max(r.top,b.top)>1&&Math.min(r.right,b.right)-Math.max(r.left,b.left)>1;
 function status(type,n,s,b){
  issues.push({type,key:n.dataset.item||n.dataset.warehouseItem||n.dataset.invcat,txt:s,box:crop([b.width,b.height,n.scrollWidth,n.scrollHeight])});
 }
 for(const cat of cats){
  const r=bounds(cat),b=box(cat);
  if(r.width>b.width+1||r.height>parseFloat(getComputedStyle(cat).fontSize)*1.55)status('category',cat,cat.textContent,b);
  side.add(Math.round(b.width));
 }
 for(const label of names){
   const b=label.closest('.inv-item'),q=t=>b.querySelector(t),n=b.childElementCount, r=box(b),a=q('.item-icon,.inv-glyph'), ink=bounds(label);
   const text=label.innerText.trim();
   if(document.documentElement.lang==='en'&&label.firstChild?.nodeType===3){
     for(const hit of label.firstChild.nodeValue.matchAll(/[A-Za-z]{3,}/g)){
       const rr=document.createRange();rr.setStart(label.firstChild,hit.index);rr.setEnd(label.firstChild,hit.index+hit[0].length);
       if(rr.getClientRects().length>1){status('splitword',b,text,r);break;}
     }
   }
   if(ink.left<r.left-1||ink.right>r.right+1||ink.top<r.top-1||ink.bottom>r.bottom+1||label.scrollWidth>label.clientWidth+1||label.scrollHeight>label.clientHeight+1)status('cut',b,text,r);
   // 中文名称叠在插画下沿，英文则为长名称保留独立区域。
   if(document.documentElement.lang==='en' && a && overlaps(ink,box(a)))status('name-art',b,text,r);
   if(q('.inv-qty') && overlaps(ink,bounds(q('.inv-qty'))))status('count',b,text,r);
   if(q('.inv-dur') && overlaps(ink,box(q('.inv-dur'))))status('dur',b,text,r);
   if(!n||!text||!label.offsetHeight||r.width<34)status('small',b,text,r);
 }
 return {names:names.length,categories:cats.length,side:[...side],issues};
}
(async()=>{
 const b=await openBrowser({width:1280,height:720,init:pc?'':"window.GUYU_CHANNEL='taptap';",strictFiles:true}),{ev,send,sleep,shot}=b;
 let cells=0;
 try {
 await send('Emulation.setFocusEmulationEnabled',{enabled:true});
 assert.ok(await ev('document.hasFocus()'),'Keyboard needs an active document');
 for(const lang of ['zh','en']){
  if(lang==='en')await ev("Locale.set('en')");
  for(const [width,height,scale]of pc?[[1024,600,1.3],[1280,720,1],[1440,900,1.3],[1920,1080,1]]:[[568,320,1],[667,375,1],[844,390,1],[915,412,1]]){
   await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:!pc});
   await ev(`Game.newGame('hunter','normal');Game.markBatchTipSeen();
    (()=>{
    const s=Game.S(),inv=Object.fromEntries(Object.keys(ITEMS).map(id=>[id,2]));
    Object.assign(s,{day:70,tut:null,inv,capacity:2000,warehouse:{items:Object.keys(ITEMS).map(id=>({id,qty:2}))}});
    s.buildings.storage=0;UI.begin();document.querySelector('#modal .modal-x')?.click();
    document.documentElement.style.setProperty('--pc-text','${scale}');
    })();true`);
   for(const [panel,sel]of [['inv','#nav [data-nav=inv]'],['warehouse','[data-hotspot=warehouse]']]){
    await ev(`document.querySelector('${sel}').click();true`);
    await sleep(560);
    const tag=[pc?'pc':'tap','grid',panel,lang,width].join('-'),row=await ev('('+inspect.toString()+')()');
    cells+=row.names;
    assert.deepEqual(row.issues.slice(0,6),[],tag+' '+row.issues.length+' label issues');
    if((width===568||width===1024)&&lang==='en')await shot(tag+'.png');
    const panes=panel==='warehouse'?2:1;
    assert.ok(row.names>=panes*await ev("Object.keys(ITEMS).length")&&row.categories>=panes*8,tag+' missing controls');
    if(panel==='warehouse'&&lang==='en'){
      // 自动预览第一格和用键盘换栏都必须读到翻译后的名称。
      for(const side of ['initial','right','left']){
        const info=await ev(`(()=>{
          const first=document.querySelector('.inventory-pane:${side==='right'?'last':'first'}-child .inv-item');
          if('${side}'!=='initial')first.focus({preventScroll:true});
          const status=document.querySelector('.pc-transfer strong');
          return {item:first.querySelector('.inv-name').innerText.trim().replace(/\\s+/g,' '),value:status.innerText.trim(),clipped:status.scrollWidth>status.clientWidth+1};
        })()`);
        assert.ok(info.item&&info.value.startsWith(info.item),tag+' '+JSON.stringify(info));
        assert.match(info.value,side==='right'?/Take up to 2$/:/Cannot store$/);
        assert.equal(info.clipped,false);
      }
    }
    await ev("document.querySelector('#modal.open .modal-x').click();true");
    await sleep(160);
   }
  }
 }
 assert.deepEqual(b.errors,[]);
 console.log('物品名称与数量',cells,'格，8 种语言与尺寸组合，背包及双向仓库均已检查。\nRESULT:PASS');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
