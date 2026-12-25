const fs=require('fs'),path=require('path'),assert=require('node:assert/strict');
const read=name=>fs.readFileSync(path.join(__dirname,'../孤屿遗章-游戏 - 发布/js',name),'utf8');
const src=read('locale.js')+'\n'+read('i18n.js');
function make(channel,stored,hostname='localhost'){const store={};if(stored)store.guyuyizhang_language=stored;const window={GUYU_CHANNEL:channel};const document={readyState:'loading',addEventListener(){},documentElement:{dataset:{}},body:null,querySelectorAll(){return []}};return new Function('window','document','location','localStorage',src+';return Locale;')(window,document,{hostname,search:''},{getItem:k=>store[k]??null,setItem:(k,v)=>store[k]=v});}
assert.equal(make('web').current(),'en');assert.equal(make('taptap').current(),'zh');assert.equal(make('taptap','en').current(),'en');assert.equal(make('web','zh').current(),'zh');assert.equal(make('web','bad').current(),'en');
const en=make('web');assert.equal(en.text('星之点'),'Star Points');assert.equal(en.text('魂点'),'Soul Points');assert.equal(en.text('背包'),'Backpack');assert.equal(en.text('第1天'),'Day 1');assert.equal(make('taptap').text('星之点'),'星之点');assert.equal(en.text('HAPPY1 / https://example.com / 300 + 30'),'HAPPY1 / https://example.com / 300 + 30');
assert.equal(make(undefined).current(),'zh');assert.equal(make('standalone').current(),'en');assert.equal(make('taptap','bad').current(),'zh');assert.equal(make('taptap','zh').current(),'zh');
assert.equal(en.text('恢复本机备份'),'Restore a local backup');
assert.equal(en.text('本次未能保存，请保留本页并到菜单备份进度。'),'Saving failed. Keep this page open and back up your progress from the menu.');
assert.equal(en.text('点击「保存备份文件」，或复制下方完整的备份文字。'),'Save a file or copy the full backup text below.');
assert.equal(en.text('选中文字后按 Ctrl+C 复制'),'Select the text and press Ctrl+C to copy it');
const androidHost='appassets.androidplatform.net';
assert.equal(make('standalone',null,androidHost).current(),'zh');
assert.equal(make(undefined,null,androidHost).current(),'zh');
assert.equal(make('standalone','en',androidHost).current(),'en');
assert.equal(make('standalone','bad',androidHost).current(),'zh');
// 对玩家实际看到的资料逐项验收，避免新增中文词条在英文端被拆成半句。
const tables=new Function(read('data.js')+ ';return {ITEMS,IDENTITIES,DIFFICULTIES,SCENES,RECIPES,CROPS,BUILDING_CHAINS,FURNITURE,ATLANTIS_FURNITURE,ATLANTIS_HOTSPOTS,ATLANTIS_MAP_ARROWS,ATLANTIS_SWIM_ENCOUNTERS,ENEMIES,WEATHER,MAP_ARROWS,CAMP_HOTSPOTS,SCENE_HOTSPOTS,STORY_EVENTS,RANDOM_EVENTS,SKILL_TREES,META_NODES,RELICS,ENDINGS,ACHIEVEMENTS,MERCHANTS,SEASONAL_COMMISSIONS,TOWN,BLACKMARKET,LAOCHAO,SEASONS}')();
const labels=new Set(),fields=new Set(['label','name','title','desc','hint','intro','text','text2']);
function inspect(data){
 for(const [key,value] of Object.entries(data)){
  if(value&&typeof value==='object') inspect(value);
  else if(fields.has(key)&&typeof value==='string'&&/[\u3400-\u9fff]/.test(value))labels.add(value);
 }
}
inspect(tables);
const untranslated=[...labels].filter(k=>!en.text(k).trim()||/[\u3400-\u9fff]/.test(en.text(k)));
assert.deepEqual(untranslated,[],'untranslated data.js entries');
const itemNames=Object.values(tables.ITEMS).map(v=>en.text(v.name).trim().toLowerCase());
assert.equal(new Set(itemNames).size,itemNames.length,'distinct item names in English');
assert.equal(en.text('船木'),'Ship Timber');
assert.equal(en.text('收网快撤'),'Haul in the net and flee');
assert.equal(en.text('珊瑚甲'),'Coral Armor');
assert.equal(en.text('耐久上限：35。'),'Max Durability: 35.');
for(const seed of Object.keys(tables.CROPS))assert.match(en.text(tables.ITEMS[seed].desc),/any empty plot/);
console.log('英文数据核对',labels.size,'条，各物品名称可区分。');
// 既检查整句，也检查有数值变化的短文。避免把 +10 拆成 +1 0。
assert.deepEqual([...labels].filter(k=>/[^.]\.\.(?!\.)/.test(en.text(k))),[],'duplicate punctuation in English');
for (const id of ['divinePack','divineSuperPack']){
 const pack=tables.ITEMS[id];
 const desc=en.text(pack.desc);
 assert.ok(desc.includes(pack.packCapacity+' slots')&&desc.includes('storage from the field'),desc);
}
assert.equal(en.text(tables.ITEMS.relic.name),'Altar Relic');
assert.match(en.text(tables.ITEMS.relic.desc),/3 Slates and 1 Dragon Bone/);
assert.equal(en.text(tables.ITEMS.dragonbone.name),'Dragon Bone');
assert.equal(en.text('遗海交换机'),'Lost Sea Exchange');
assert.equal(en.text('田垄'),'Raised Beds');
assert.equal(en.text('攻击 +10'),'Attack +10');
assert.equal(en.text('防御 +0.55'),'Defense +0.55');
console.log('通过 39 项，失败 0 项\nRESULT:PASS');
