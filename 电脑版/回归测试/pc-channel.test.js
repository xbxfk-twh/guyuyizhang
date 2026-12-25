/* 桌面游戏发布边界及原账户迁移，Tap 套件在移动工程内单独运行。 */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {createEngine}=require('./helpers/engine');
const dir=path.resolve(__dirname,'../孤屿遗章-游戏 - 发布');
let count=0;
function check(name,fn){fn();count++;console.log('OK',name);}
check('发布目录不包含激励代码、视频奖励文案或适配文件',()=>{
 const files=fs.readdirSync(dir,{recursive:true}).filter(x=>/\.(js|html|json|css)$/.test(x));
 assert.ok(files.length>80);
 for(const file of files){
  assert.ok(!/(^|[\\/])ads\.js$/.test(file),file);
  const source=fs.readFileSync(path.join(dir,file),'utf8');
  if (source.includes('adRewardDays')){
   assert.equal(file.split(path.sep).join('/'),'js/features/lottery.js');
   assert.equal((source.match(/adRewardDays/g)||[]).length,1);
   assert.ok(source.includes("const legacyKey='adRewardDays'"));
  }
  assert.doesNotMatch(source,/广告|TapAds|NativeAds|createRewarded|RewardedVideo|adRewardState|claimAdReward|watch-reward-ad|shop-video|guyu-native-ad|adProvider|adbuy|adshop/,file);
 }
 const index=fs.readFileSync(path.join(dir,'index.html'),'utf8');
 assert.match(index,/window\.GUYU_CHANNEL = 'steam';/);
 for(const name of ['server','platform','transfer']){
  const rel='js/storage/'+name+'.js';
  assert.ok(!index.includes(rel)&&!fs.existsSync(path.join(dir,rel)),rel);
}
assert.doesNotMatch(fs.readFileSync(path.join(dir,'js/ui/views/dialogs.js'),'utf8'),/TemporarySaveTransfer|codex-generate|取件码|GuyuFileBackup/);
assert.match(index,/steam-controls\.js/);assert.match(index,/steam\.css/);
});
check('旧版钱包和同日赠礼不变，下一天的两倍奖励重复读取不叠加',()=>{
 const {G}=createEngine();
 G.newGame('hunter','normal');G.S().tut=null;
 const day=G.dailyGiftState().today, m=G.metaState();
 m.lastSign=day; m.soul=55;m.backupPoints=3;
 m.adWallet={['shop-daily:'+day]:{coins:1},['sign-daily:'+day]:{coins:0,soul:10,backups:1},'legacy':{coins:7}};
 assert.equal(G.claimDailyGift().ok,false);
 assert.equal(G.dailySign().ok,false);assert.equal(G.starBalance(),8);
 assert.equal(m.soul,55);assert.equal(m.backupPoints,3);
});
check('每日签到的两个备份点经老备份导入仍然完整且只发一次',()=>{
 const {G}=createEngine();G.newGame('hunter','normal');G.S().tut=null;
 const old=G.exportCode(), start=G.backupPoints(),soul=G.metaState().soul||0, stars=G.starBalance();
 const r=G.claimDailyGift();assert.ok(r.ok);assert.ok([2,10].includes(r.amount));
 for(let i=0;i<2;i++){
   assert.ok(G.importCode(old).ok);
   assert.equal(G.backupPoints(),start+2);assert.equal(G.metaState().soul,soul+20);
   assert.equal(G.starBalance(),stars+r.amount);assert.equal(G.claimDailyGift().ok,false);
 }
});
check('签到后再领赠礼不重复到账，兼容只签到的旧进度',()=>{
 const {G}=createEngine();G.newGame('fisher','normal');G.S().tut=null;
 const s=G.dailySign();assert.ok(s.ok);assert.equal(s.soul,20);assert.equal(s.backup,2);
 const r=G.claimDailyGift();assert.ok(r.ok);assert.ok([2,10].includes(r.amount));
 assert.equal(G.metaState().soul,s.total);assert.equal(G.backupPoints(),s.bp);
 assert.equal(G.dailySign().ok,false);assert.equal(G.claimDailyGift().ok,false);
});
check('四个伙伴在建窝和接回前都写清地点、入口和所需食物',()=>{
 const {G,ITEMS,CompanionRules:R}=createEngine();G.newGame('hunter','normal');
 const s=G.S();s.tut=null;
 for (const [id,a] of Object.entries(R.animals)){
  s.companions={[id]:{helped:true}};s.scene='forest';
  const note=G.companions.info(id).note;
  for(const word of ['伙伴窝',a.nest,a.site,R.nests[R.home(s,id)],...Object.keys(a.meal).map(k=>ITEMS[k].name)])assert.ok(note.includes(word),note);
  s.companions[id].built=s.day;
  assert.ok(G.companions.info(id).note.includes('第'+(s.day+1)+'天'));
 }
});
console.log('通过 '+count+' 项，失败 0 项\nRESULT:PASS');
