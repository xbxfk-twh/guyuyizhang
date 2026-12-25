/* ============================================================
   孤屿遗章 · 数据层
   全部游戏内容数据的唯一来源：物品 / 场景 / 配方 / 建筑 / 敌人 / 事件
   ============================================================ */

// ---------- 物品 ----------
// cat: mat原料 food食物 drink饮品 tool工具 weapon武器 armor防具 cloth衣物 med药品
//      special特殊 seed种子 bp图纸 currency货币
const ITEMS = {
  divinePack:{name:'神之包',cat:'special',glyph:'包',stack:1,packCapacity:15,remoteWarehouse:1,price:0,desc:'装备后背包+15格，外出可存入所在区域的仓库。'},
  divineSuperPack:{name:'神之超级大包',cat:'special',glyph:'包',stack:1,packCapacity:100,remoteWarehouse:1,price:0,desc:'装备后背包+100格，外出可存入所在区域的仓库。仅兑换码获取。'},
  reedPack:{name:'苇编背包',cat:'special',glyph:'包',stack:1,packCapacity:8,desc:'可装备背包，额外8格。'},
  leatherPack:{name:'皮革背包',cat:'special',glyph:'包',stack:1,packCapacity:16,desc:'可装备背包，额外16格。'},
  expeditionPack:{name:'远行背包',cat:'special',glyph:'包',stack:1,packCapacity:28,desc:'可装备背包，额外28格。'},
  nightmareSoul2:{name:'二阶噩梦魂魄',cat:'mat',glyph:'魂',stack:99,desc:'二阶魂魄。攒够 30 份就能在汲取仪上强化一次，也可以用解魂器分解。'},
  nightmareSoul3:{name:'三阶噩梦魂魄',cat:'mat',glyph:'魂',stack:99,desc:'三阶魂魄。攒够 30 份就能在汲取仪上强化一次，也可以用解魂器分解。'},
  nightmareSoul:{name:'噩梦魂魄',cat:'mat',glyph:'魂',stack:99,desc:'一阶魂魄。攒够 30 份就能在汲取仪上强化一次，也可以用解魂器分解。'},
  // ---- 货币 ----
  beibi:  { name:'贝壳币', cat:'currency', glyph:'贝', desc:'海边捡来的贝壳，岛上的通用零钱。', stack:9999 },
  coin:   { name:'金币',   cat:'currency', glyph:'币', desc:'沉船与遗迹里的古金币；老潮那儿 50 贝壳换 1 枚，1 枚也能换回 30 贝壳。', stack:9999 },
  // ---- T1 原料 ----
  wood:    { name:'木材', cat:'mat', glyph:'木', desc:'在树林里能捡枯木。带上斧子砍树，木材来得更快。', stack:20, price:2 },
  branch:  { name:'树枝', cat:'mat', glyph:'枝', desc:'细小的干枝，火把与燃料。', stack:20, price:1 },
  stone:   { name:'石头', cat:'mat', glyph:'石', desc:'坚硬的石块，工具与建材。', stack:20, price:2 },
  flint:   { name:'燧石', cat:'mat', glyph:'燧', desc:'可以打火的石头，制作石器。', stack:20, price:3 },
  thatch:  { name:'茅草', cat:'mat', glyph:'草', desc:'干茅草，屋顶与草床的材料。', stack:30, price:1 },
  bamboo:  { name:'竹子', cat:'mat', glyph:'竹', desc:'坚韧的空心竹，用途极广。', stack:20, price:3 },
  fiber:   { name:'竹纤维', cat:'mat', glyph:'纤', desc:'剖竹而得的纤维，可纺成布。', stack:30, price:2 },
  vine:    { name:'藤蔓', cat:'mat', glyph:'藤', desc:'柔韧的藤条，编织与捆绑。', stack:20, price:2 },
  clay:    { name:'黏土', cat:'mat', glyph:'泥', desc:'河畔的黏土，烧陶砌砖。', stack:20, price:3 },
  // 作者 2026-09-25：冬天水不够喝 → 河畔新增「积雪」采集点，积雪在篝火上「烧雪水」就是淡水。
  // 冬天河流取水会同时吃"季节 0.6 × 雪天 0.6"两重折扣（一次只剩 1 份），所以冬天必须有第二条水源。
  snow:    { name:'积雪', cat:'mat', glyph:'雪', desc:'冬天每天能去河畔采三次雪。下雪也不减产。两份积雪加一份木材，就能在篝火上烧出一份淡水。', stack:20, price:1 },
  herb:    { name:'草药', cat:'mat', glyph:'药', desc:'常见的草药，制药原料。', stack:20, price:4 },
  // ---- T2 原料 ----
  ironore:   { name:'铁矿石', cat:'mat', glyph:'铁', desc:'含铁的矿石，炼铁原料。', stack:20, price:15 },
  hide:      { name:'兽皮', cat:'mat', glyph:'皮', desc:'野兽的皮毛，制革缝衣。冬天行情好（卖价 +50%）。', stack:20, price:15, winter:1.5 },
  meat:      { name:'兽肉', cat:'food', glyph:'肉', food:12, water:2, spoil:24, desc:'新鲜的兽肉，最好尽快处理。', stack:20, price:8 },
  sinew:     { name:'兽筋', cat:'mat', glyph:'筋', desc:'剥取的兽筋，做弓弦。', stack:20, price:6 },
  wool:      { name:'羊毛', cat:'mat', glyph:'毛', desc:'羊群身上剪下的羊毛。', stack:20, price:10 },
  resin:     { name:'树脂', cat:'mat', glyph:'脂', desc:'松树的树脂，防水与引火。', stack:20, price:8 },
  honey:     { name:'蜂蜜', cat:'food', glyph:'蜜', food:15, water:1, sta:7, spoil:240, desc:'蜂巢里的野蜂蜜，甜而珍贵。', stack:20, price:35 },
  mushroom:  { name:'蘑菇', cat:'food', glyph:'菇', food:6, water:3, spoil:48, negChance:0.2, negPoison:1, poisonHours:6, desc:'雨天能在树林里找到。生吃有 20% 的可能中毒 6 小时，煮成汤就放心了。', stack:20, price:5 },
  bambooShoot:{ id:'bambooShoot', name:'竹笋', cat:'food', glyph:'笋', food:8, water:2, spoil:72, desc:'鲜嫩的竹笋，春日限定。', stack:20, price:10 },
  niter:     { name:'硝石', cat:'mat', glyph:'硝', desc:'洞窟里的硝石，火药原料。', stack:20, price:10 },
  sulfur:    { name:'硫磺', cat:'mat', glyph:'硫', desc:'荒漠的硫磺，火药原料。', stack:20, price:10 },
  snakegall: { name:'蛇胆', cat:'mat', glyph:'胆', desc:'毒蛇的胆，解毒剂的药引，不能生服。', stack:20, price:20 },
  tusk:      { name:'野猪獠牙', cat:'special', glyph:'牙', desc:'弯曲的獠牙，商队喜欢收。', stack:20, price:25 },
  horn:      { name:'牛角', cat:'special', glyph:'角', desc:'野牛的大角。', stack:20, price:30 },
  venom:     { name:'蝎毒', cat:'special', glyph:'毒', desc:'沙蝎尾针里的毒液，是配制淬毒剂的原料。', stack:20, price:40 },
  poisonCoat:{ name:'淬毒剂', cat:'special', glyph:'淬', coatPoison:1, desc:'在战斗中抹到武器上，接下来三次打中敌人，都能让它中毒。', stack:10, price:60 },
  silk:      { name:'蛛丝', cat:'mat', glyph:'丝', desc:'坚韧的蛛丝，可纺可卖。', stack:20, price:15 },
  // ---- T3 原料 ----
  goldore:   { name:'金矿石', cat:'mat', glyph:'金', desc:'闪着微光的金矿石；可在熔炉炼成金锭。', stack:20, price:55 },
  goldIngot: { name:'金锭', cat:'mat', glyph:'金', desc:'用 8 份金矿石炼成。沉船墓地的人鱼愿意用图纸或神物来换。', stack:20, price:440 },
  crystal:   { name:'水晶', cat:'mat', glyph:'晶', desc:'洞窟深处的水晶。', stack:20, price:120 },
  blackiron: { name:'玄铁矿', cat:'mat', glyph:'玄', desc:'山顶的黑色矿石，沉重而稀有。', stack:20, price:200 },
  mithril:   { name:'秘银矿', cat:'mat', glyph:'秘', desc:'雪线之下的银色矿石，极为稀有。', stack:20, price:250 },
  snowlotus: { name:'雪莲', cat:'mat', glyph:'莲', desc:'山顶雪线上的雪莲。', stack:20, price:250 },
  eaglefeather:{ id:'eaglefeather', name:'鹰羽', cat:'mat', glyph:'羽', desc:'鹰巢里的长羽。', stack:20, price:60 },
  pearl:     { name:'珍珠', cat:'special', glyph:'珠', desc:'蚌壳里的珍珠，商人抢着要。', stack:20, price:200 },
  fossil:    { name:'化石', cat:'mat', glyph:'化', desc:'荒漠里的骨化石，可能藏着龙骨。', stack:20, price:50 },
  shipwood:  { name:'船木', cat:'mat', glyph:'船', desc:'沉船上拆下的好木头。', stack:20, price:25 },
  sharkfin:  { name:'鲨鱼翅', cat:'special', glyph:'翅', desc:'鲨鱼的背鳍，远洋商人高价收。', stack:20, price:180 },
  wolfkingpelt:{ id:'wolfkingpelt', name:'狼王皮', cat:'special', glyph:'王', desc:'狼王的皮毛，整座岛最凶的凭证。', stack:5, price:300 },
  queenSilk: { name:'女王丝', cat:'special', glyph:'皇', desc:'蜘蛛女王的丝，顶级材料。', stack:5, price:400 },
  // ---- 加工件 ----
  plank:  { name:'木板', cat:'mat', glyph:'板', desc:'削平的木板。', stack:20, price:8 },
  pole:   { name:'木杆', cat:'mat', glyph:'杆', desc:'修长的木杆。', stack:20, price:4 },
  stonebrick:{ id:'stonebrick', name:'石砖', cat:'mat', glyph:'砖', desc:'烧制的石砖。', stack:20, price:10 },
  tile:   { name:'瓦片', cat:'mat', glyph:'瓦', desc:'烧制的瓦片。', stack:20, price:8 },
  charcoal:{ id:'charcoal', name:'木炭', cat:'mat', glyph:'炭', desc:'烧制的木炭，冶炼燃料。', stack:20, price:10 },
  ironingot:{ id:'ironingot', name:'铁锭', cat:'mat', glyph:'锭', desc:'炼成的铁锭。', stack:20, price:60 },
  steelingot:{ id:'steelingot', name:'钢锭', cat:'mat', glyph:'钢', desc:'炼成的钢锭。', stack:20, price:150 },
  blackingot:{ id:'blackingot', name:'玄铁锭', cat:'mat', glyph:'玄', desc:'玄铁炼成的锭，顶级材料。', stack:20, price:400 },
  mithrilingot:{ id:'mithrilingot', name:'秘银锭', cat:'mat', glyph:'秘', desc:'秘银炼成的锭。', stack:20, price:500 },
  nail:   { name:'铁钉', cat:'mat', glyph:'钉', desc:'锻造的铁钉。', stack:50, price:15 },
  ironpart:{ id:'ironpart', name:'铁件', cat:'mat', glyph:'件', desc:'加工的铁制零件。', stack:20, price:70 },
  rope:   { name:'绳索', cat:'mat', glyph:'绳', desc:'搓成的绳索。', stack:20, price:8 },
  cloth:  { name:'布', cat:'mat', glyph:'布', desc:'织成的布匹。', stack:20, price:15 },
  felt:   { name:'毛毡', cat:'mat', glyph:'毡', desc:'羊毛压成的毡。', stack:20, price:20 },
  canvas: { name:'帆布', cat:'mat', glyph:'帆', desc:'涂了树脂的防水帆布。', stack:20, price:50 },
  claypot:{ id:'claypot', name:'陶锅', cat:'tool', glyph:'锅', desc:'烧制的陶锅，煮汤熬药。', stack:5, price:20 },
  leather:{ id:'leather', name:'皮革', cat:'mat', glyph:'革', desc:'鞣制好的皮革。', stack:20, price:30 },
  basket: { name:'竹篓', cat:'tool', glyph:'篓', cap:10, packCapacity:10, desc:'装备到背包槽后容量+10格。', stack:1, price:25 },
  salt:   { name:'盐', cat:'special', glyph:'盐', desc:'晒制的海盐，可用于烹饪、腌肉和盐镇委托，杂货商也会收购。', stack:20, price:20 },
  gunpowder:{ id:'gunpowder', name:'火药', cat:'special', glyph:'火', desc:'自制的火药，防御与爆破。', stack:20, price:80 },
  // ---- 食物 ----
  berry:  { name:'浆果', cat:'food', glyph:'莓', food:8, water:2, spoil:48, desc:'酸甜的野果。', stack:20, price:2 },
  wildveg:{ id:'wildveg', name:'野菜', cat:'food', glyph:'菜', food:6, water:1, spoil:36, desc:'河畔常见的野菜。', stack:20, price:2 },
  cactusfruit:{ id:'cactusfruit', name:'仙人掌果', cat:'food', glyph:'果', food:5, water:8, spoil:72, desc:'荒漠里的多汁果子。', stack:20, price:5 },
  water:  { name:'淡水', cat:'drink', glyph:'水', water:25, desc:'清澈的淡水。', stack:20, price:3 },
  fish:   { name:'鱼', cat:'food', glyph:'鱼', food:14, water:3, spoil:24, desc:'刚捞上来的鱼。生吃可能反胃，最好先烤熟。', stack:20, price:5 },
  roastFish:{ id:'roastFish', name:'烤鱼', cat:'food', glyph:'烤', food:25, water:2, sta:8, spoil:24, desc:'篝火上烤好的鱼，香气扑鼻。', stack:20, price:8 },
  roastMeat:{ id:'roastMeat', name:'烤肉', cat:'food', glyph:'炙', food:35, water:1, sta:8, spoil:24, desc:'大块的烤肉。', stack:20, price:15 },
  vegSoup:{ id:'vegSoup', name:'野菜汤', cat:'food', glyph:'汤', food:15, water:10, heal:8, spirit:2, sta:4, spoil:24, desc:'热乎乎的野菜汤。', stack:20, price:10 },
  vegFry:{ id:'vegFry', name:'爆炒野菜', cat:'food', glyph:'炒', food:20, water:2, heal:6, spirit:2, sta:5, spoil:24, desc:'大火快炒的野菜，油盐逼出香味，比汤更顶饱。', stack:20, price:18 },
  meatSoup:{ id:'meatSoup', name:'肉汤', cat:'food', glyph:'羹', food:40, water:12, heal:15, sta:8, spoil:24, desc:'浓香的肉汤，冬日最佳。', stack:20, price:20 },
  meatStew:{ id:'meatStew', name:'炖肉', cat:'food', glyph:'炖', food:45, water:6, heal:18, sta:10, spoil:24, desc:'小火慢炖的肉块，炖到脱骨，最解馋。', stack:20, price:32 },
  // ---- 作者 2026-09-23 点名要的三道菜（萝卜炖肉 / 面包 / 蛋糕）----
  // 都是"让种田有奔头"的料理：萝卜和小麦本来只能生啃/卖钱，现在有正经去处。
  carrotStew:{ id:'carrotStew', name:'萝卜炖肉', cat:'food', glyph:'煲', food:52, water:10, heal:20, sta:10, spoil:24, desc:'萝卜吸饱了肉汁，比纯炖肉更养人。', stack:20, price:40 },
  mantou:    { id:'mantou', name:'馒头', cat:'food', glyph:'馍', food:27, water:4, spoil:72, desc:'掀开锅盖，热气扑了满脸。刚出锅的馒头最好吃。', stack:20, price:12 },
  bread:     { id:'bread',     name:'面包',     cat:'food', glyph:'包', food:34, water:2, heal:6, sta:6, spoil:240, desc:'用面粉烤的面包，放上几天也不坏。出远门时带几个吧。', stack:20, price:26 },
  cake:      { id:'cake',      name:'蛋糕',     cat:'food', glyph:'糕', food:62, water:10, heal:15, spirit:12, sta:10, spoil:168, desc:'鸡蛋、蜂蜜和面粉烤成的蛋糕。吃一块能恢复 12 点精神。', stack:20, price:75 },
  // 作者 2026-09-25："改成小麦做成面粉，面粉再做其他东西吧"
  //   → 小麦不再是"直接扔进锅"，先磨成面粉（灶台），面包/蛋糕都用面粉。
  //     换算：面粉×2 = 小麦×3（所以面包的小麦成本一分没变）。
  flour:     { id:'flour',     name:'面粉',     cat:'mat', glyph:'粉', stack:20, price:6, desc:'小麦磨成的粉。可以蒸馒头、烤面包或做蛋糕。' },
  honeyWater:{ id:'honeyWater', name:'蜂蜜水', cat:'drink', glyph:'蜜', food:10, water:15, heal:10, spirit:7, sta:7, spoil:24, desc:'甜润的蜂蜜水。', stack:20, price:20 },
  smokedFish:{ id:'smokedFish', name:'熏鱼', cat:'food', glyph:'熏', food:25, water:2, heal:5, spoil:84, desc:'烟熏过的鱼，能存七天。', stack:20, price:15 },
  // ---- 牧场与蛋料理 ----
  hay:      { id:'hay', name:'干草', cat:'mat', glyph:'草', desc:'晒干的茅草，羊的口粮（每只羊每天 1 份）。', stack:50, price:3 },
  egg:      { id:'egg', name:'鸡蛋', cat:'food', glyph:'蛋', food:8, water:2, spoil:84, desc:'母鸡下的蛋，能存一周；也能做成各种蛋料理。', stack:30, price:12 },
  friedEgg: { id:'friedEgg', name:'煎蛋', cat:'food', glyph:'煎', food:15, spoil:36, desc:'蛋边煎得焦脆，蛋黄还是软的。能放三天。', stack:20, price:15 },
  bigOmelette:{ id:'bigOmelette', name:'大煎蛋', cat:'food', glyph:'卷', food:60, water:60, heal:10, spoil:120, desc:'连磕五个鸡蛋，摊出来刚好铺满整口锅。能放十天。', stack:20, price:60 },
  superEgg: { id:'superEgg', name:'超级大蛋', cat:'food', glyph:'宴', food:100, water:100, sta:100, heal:30, spoil:1188, desc:'整整十二个鸡蛋做成的大餐。饱食、水分和体力各恢复 100 点，生命恢复 30 点。能放 99 天。', stack:10, price:200 },
  chick:    { id:'chick', name:'小鸡', cat:'special', glyph:'雏', desc:'外岛买来的小鸡。放进鸡舍，连喂 5 天小麦就长成母鸡。', stack:6, price:80 },
  smokedMeat:{ id:'smokedMeat', name:'熏肉', cat:'food', glyph:'腊', food:30, water:1, heal:8, spoil:168, desc:'挂在烟熏炉里慢慢熏透的肉，能放两周。', stack:20, price:30 },
  saltedMeat:{ id:'saltedMeat', name:'腌肉', cat:'food', glyph:'腌', food:30, water:1, spoil:168, desc:'盐腌的肉，不易腐坏。', stack:20, price:25 },
  jerky:  { name:'肉干', cat:'food', glyph:'干', food:30, water:1, sta:6, spoil:720, desc:'彻底风干的肉，航海口粮。', stack:20, price:40 },
  mushroomSoup:{ id:'mushroomSoup', name:'蘑菇汤', cat:'food', glyph:'菇', food:20, water:10, heal:20, spoil:24, desc:'鲜美的蘑菇汤。', stack:20, price:12 },
  // ---- 工具（tool:{kind,tier}）----
  axeStone:{ id:'axeStone', name:'石斧', cat:'tool', glyph:'斧', tool:{kind:'axe',tier:1}, desc:'燧石斧，砍树的基本工具。', stack:1 },
  axeIron: { name:'铁斧', cat:'tool', glyph:'斧', tool:{kind:'axe',tier:2}, desc:'砍树比石斧多得些木材，还能砍更硬的树。', stack:1 },
  axeSteel:{ id:'axeSteel', name:'钢斧', cat:'tool', glyph:'斧', tool:{kind:'axe',tier:3}, desc:'钢斧，削木如泥。', stack:1 },
  pickStone:{ id:'pickStone', name:'石镐', cat:'tool', glyph:'镐', tool:{kind:'pick',tier:1}, desc:'石镐，能采浅层铁矿。', stack:1 },
  pickIron:{ id:'pickIron', name:'铁镐', cat:'tool', glyph:'镐', tool:{kind:'pick',tier:2}, desc:'铁镐，开采深层矿脉。', stack:1 },
  pickSteel:{ id:'pickSteel', name:'钢镐', cat:'tool', glyph:'镐', tool:{kind:'pick',tier:3}, desc:'钢镐，能凿开玄铁。', stack:1 },
  pickBlack:{ id:'pickBlack', name:'玄铁镐', cat:'tool', glyph:'镐', tool:{kind:'pick',tier:4}, desc:'玄铁镐，唯一能采秘银的工具。', stack:1 },
  knifeStone:{ id:'knifeStone', name:'石质匕首', cat:'weapon', glyph:'匕', atk:5, spd:13, dual:1, tool:{kind:'knife',tier:1}, desc:'磨利的石匕首，剥皮剖竹、也能近身划拉。', stack:1 },
  ironDagger:{ id:'ironDagger', name:'铁匕首', cat:'weapon', glyph:'匕', atk:7, spd:13, dual:1, tool:{kind:'knife',tier:2}, desc:'轻快的铁匕首，出手又快又狠。', stack:1 },
  steelDagger:{ id:'steelDagger', name:'钢匕首', cat:'weapon', glyph:'匕', atk:9, spd:13, dual:1, tool:{kind:'knife',tier:3}, desc:'钢制短刃，适合双持；与另一把匕首搭配可触发嗜血狂刀。', stack:1 },
  blackDagger:{ id:'blackDagger', name:'玄铁匕首', cat:'weapon', glyph:'匕', atk:11, spd:13, dual:1, tool:{kind:'knife',tier:4}, desc:'玄铁短刃，双匕首流派的进阶武器；可触发嗜血狂刀。', stack:1 },
  hoe:    { name:'锄头', cat:'tool', glyph:'带到耕地里开垦新田。给种下的作物松一次土，就能提前一天收。', tool:{kind:'hoe',tier:1}, desc:'翻土的锄头（占工具栏）：在耕地可以「开垦新田」和给作物「松土」提前成熟。', stack:1 },
  rod:    { name:'鱼竿', cat:'tool', glyph:'竿', tool:{kind:'rod',tier:1}, desc:'竹制鱼竿。', stack:1 },
  net:    { name:'渔网', cat:'tool', glyph:'网', tool:{kind:'net',tier:1}, desc:'藤编渔网：河畔、近海、海底鱼群都能撒。河畔撒网后次日网点休整，鱼竿仍可垂钓。', stack:1 },
  trap:   { name:'陷阱', cat:'tool', glyph:'阱', desc:'在草地布好，次日起看每日晨报。每个陷阱每天有一半机会捉到羊羔，每天最多带回一只。没捉到的留在原地。', stack:5 },
  lantern:{ name:'提灯', cat:'tool', glyph:'灯', desc:'装备在工具栏时，陆地移动与采集遇袭概率减半；每累计1小时消耗1耐久，海上和海底不生效。', stack:1, tool:{kind:'lantern',tier:1} },
  torch:  { name:'火把', cat:'tool', glyph:'炬', desc:'树脂火把，驱散黑暗。', stack:5 },
  tinder: { name:'火绒', cat:'tool', glyph:'绒', desc:'燧石与茅草做的火绒。', stack:5 },
  spyglass:{ id:'spyglass', name:'望远镜', cat:'tool', glyph:'镜', desc:'水晶镜片，瞭望台三级的关键。', stack:1 },
  // ---- 武器 ----
  club:   { name:'木棒', cat:'weapon', glyph:'棒', atk:5, spd:11, desc:'随手捡的木棒。', stack:1 },
  spear:  { name:'石矛', cat:'weapon', glyph:'矛', atk:6, spd:12, throw:1, desc:'燧石矛，可投掷一次。', stack:1 },
  ironSword:{ id:'ironSword', name:'铁剑', cat:'weapon', glyph:'剑', atk:11, spd:10, desc:'锻打的铁剑。', stack:1 },
  steelSword:{ id:'steelSword', name:'钢剑', cat:'weapon', glyph:'剑', atk:15, spd:10, desc:'百炼的钢剑。', stack:1 },
  blackSword:{ id:'blackSword', name:'玄铁剑', cat:'weapon', glyph:'剑', atk:18, spd:10, desc:'玄铁与秘银铸成的剑。', stack:1 },
  blackGreatSword:{ id:'blackGreatSword', name:'玄铁大剑', cat:'weapon', glyph:'剑', atk:40, spd:5, twoHand:1, desc:'双手重器：攻击40、攻速5。占用双手，不能搭配盾或副手武器；以极重一击击碎高甲。', stack:1 },
  ironGreatSword:{ id:'ironGreatSword', name:'铁大剑', cat:'weapon', glyph:'剑', atk:25, spd:6, twoHand:1, desc:'双手巨剑，沉重缓慢，一击势大力沉。', stack:1 },
  bow:    { name:'猎弓', cat:'weapon', glyph:'弓', atk:10, spd:8, ranged:1, desc:'竹木猎弓，远程先手。', stack:1 },
  // ---------- 神弓：限时制作已结束，可重复持有、存邮箱跨局 ----------
  // 数值与猎弓完全一致（攻10/攻速8），不靠数值膨胀；特权是"每场战斗第一次命中必定会心一击"
  divineBow: { name:'神弓', cat:'weapon', glyph:'弓', atk:10, spd:8, ranged:1, divineCrit:1, stack:1, price:0, alwaysFit:1, keepBroken:1,
    // keepBroken：耐久归零不消失，但不能修复或再次装备，只作为收藏保留。
    desc:'传说中的古弓，威力与猎弓相同；每场战斗第一次命中必定会心。基础耐久 120，不可修复；耐久耗尽后自动卸下，仍留在背包中作收藏。可持有多把并逐件存入邮箱跨局；商城售价 15 星之点，遗海交换机有极低概率出现。' },
  arrow:  { name:'箭矢', cat:'weapon', glyph:'矢', ammo:1, desc:'燧石箭头的箭。', stack:50 },
  eagleArrow:{ id:'eagleArrow', name:'鹰羽箭', cat:'weapon', glyph:'鹰', ammo:1, atkBonus:8, desc:'鹰羽尾羽的箭，精准有力。', stack:50 },
  // ---- 防具 / 衣物 ----
  grassArmor:{ id:'grassArmor', name:'草甲', cat:'armor', glyph:'甲', def:2, desc:'茅草编的护甲。', stack:1 },
  leatherArmor:{ id:'leatherArmor', name:'皮甲', cat:'armor', glyph:'甲', def:4, desc:'皮革护甲。', stack:1 },
  ironArmor:{ id:'ironArmor', name:'铁甲', cat:'armor', glyph:'甲', def:6, desc:'铁片甲。', stack:1 },
  divineArmor:{ id:'divineArmor', name:'神之甲', cat:'armor', glyph:'甲', def:6, hitHeal:2, stack:1, alwaysFit:1, price:0, desc:'铁甲档护甲，防御 +6；受到敌人的实际攻击伤害且存活时回复 2 生命。闪避、格挡和环境伤害不触发。基础耐久 110，商城售价 15 星之点，也可通过官方兑换码获得。' },
  blackArmor:{ id:'blackArmor', name:'玄铁甲', cat:'armor', glyph:'甲', def:8, desc:'玄铁重甲。', stack:1 },
  grassCloth:{ id:'grassCloth', name:'草衣', cat:'cloth', glyph:'衣', warm:1, desc:'茅草编的衣服。', stack:1 },
  hempCloth:{ id:'hempCloth', name:'麻衣', cat:'cloth', glyph:'衣', warm:2, desc:'纤维织的麻衣。', stack:1 },
  leatherCloth:{ id:'leatherCloth', name:'皮衣', cat:'cloth', glyph:'衣', warm:3, desc:'皮革衣服。', stack:1 },
  furCoat:{ id:'furCoat', name:'毛皮大衣', cat:'cloth', glyph:'裘', warm:6, desc:'厚实的毛皮大衣，严寒时很有用；炎热地区应及时脱下。', stack:1 },
  shellAmulet:{ id:'shellAmulet', name:'贝壳护符', cat:'accessory', glyph:'贝', def:1, desc:'海贝串成的护符，替你挡一下擦伤。', stack:1, price:40 },
  beastFang:{ id:'beastFang', name:'兽牙吊坠', cat:'accessory', glyph:'牙', atk:1, desc:'磨尖后挂在脖子上的獠牙，动起手来更有底气。', stack:1, price:50 },
  pearlNeck:{ id:'pearlNeck', name:'珍珠项链', cat:'accessory', glyph:'珠', hp:10, desc:'佩戴后生命上限 +10；摘下即失去这项加成。', stack:1, price:120 },
  hornAmulet:{ id:'hornAmulet', name:'牛角护符', cat:'accessory', glyph:'角', crit:0.10, desc:'锋利的牛角提醒你抓住破绽；暴击率 +10%。', stack:1, price:80 },
  woodShield:{ id:'woodShield', name:'木盾', cat:'shield', glyph:'盾', def:2, block:0.15, desc:'木板拼的盾，能挡一下。', stack:1, price:20 },
  ironShield:{ id:'ironShield', name:'铁盾', cat:'shield', glyph:'盾', def:4, block:0.25, desc:'铸铁盾，可靠。', stack:1, price:60 },
  steelShield:{ id:'steelShield', name:'钢盾', cat:'shield', glyph:'盾', def:6, block:0.30, desc:'钢制塔盾，几乎无懈可击。', stack:1, price:140 },
  // ---- 药品 ----
  herbPaste:{ id:'herbPaste', name:'草药膏', cat:'med', healthRestore:5, cureInfection:1, glyph:'膏', heal:5, desc:'生命+5、健康+5，治疗感染。兼顾伤势与体质。', stack:20, price:15 },
  bandage:{ id:'bandage', name:'止血绷带', cat:'med', glyph:'绷', heal:15, stopBleed:1, desc:'生命+15并止血。不恢复健康，适合紧急包扎。', stack:20, price:12 },
  antidote:{ id:'antidote', name:'解毒剂', cat:'med', healthRestore:10, glyph:'解', curePoison:1, desc:'解除中毒、健康+10。不回血、不治疗感染。', stack:20, price:25 },
  tea:    { name:'提神茶', cat:'med', glyph:'茶', spirit:14, desc:'草药熬好，放凉一点再加蜜。喝下恢复 14 点精神。', stack:20, price:18 },
  lotusPill:{ id:'lotusPill', name:'不死丹', cat:'med', glyph:'丹', heal:60, revive:1, reviveHp:30, desc:'吃下回复 60 生命；若你倒下，它替你留住 30 点生命。每局最多炼制 3 颗。', stack:3 },
  tideVitalPill:{ name:'潮生丹', cat:'med', glyph:'丹', desc:'服用后本局生命上限永久 +2；每局最多制作 5 颗，服用不限次数。', stack:5 },
  abyssBreathPill:{ name:'渊息丹', cat:'med', glyph:'丹', desc:'服用后本局体力上限永久 +3；每局最多制作 5 颗，服用不限次数。', stack:5 },
  salve:{ id:'salve', name:'简易药膏', cat:'med', healthRestore:20, glyph:'膏', desc:'健康+20。不回血、不止血，适合便宜地调理体质。', stack:20, price:8 },
  blueBull:{ id:'blueBull', name:'蓝牛', cat:'med', glyph:'牛', sta:70, water:30, spirit:-10, desc:'腥甜的蓝色体力药水：体力+70、水分+30，代价是精神-10——药劲是透支来的。', stack:10 },
  zhangLaoJi:{ id:'zhangLaoJi', name:'张老吉', cat:'med', glyph:'吉', sta:30, spirit:-10, desc:'这茶喝着苦，倒挺提神。体力 +30，精神 −10。', stack:20 },
  smokeBomb:{ id:'smokeBomb', name:'简易烟雾弹', cat:'special', glyph:'烟', stack:5, price:20, desc:'掷出浓烟，本场战斗中逃跑必定成功（只能战斗中使用）。' },
  // ---- 种子 ----
  seedCarrot:{ id:'seedCarrot', name:'萝卜种子', cat:'seed', glyph:'种', desc:'种在任意空田。收获的萝卜可以直接吃，也能炖肉。', stack:20, price:15 },
  seedWheat:{ id:'seedWheat', name:'小麦种子', cat:'seed', glyph:'种', desc:'种在任意空田。收获的小麦可以在灶台磨成面粉。', stack:20, price:20 },
  seedHerb:{ id:'seedHerb', name:'药草种子', cat:'seed', glyph:'种', desc:'种在任意空田。收获的药草可以制药。', stack:20, price:30 },
  carrot:{ id:'carrot', name:'萝卜', cat:'food', glyph:'卜', food:10, water:3, spoil:120, desc:'收获的萝卜。', stack:20, price:5 },
  wheat:{ id:'wheat', name:'小麦', cat:'food', glyph:'麦', food:8, spoil:240, desc:'收获的小麦。', stack:30, price:4 },
  // ---- 图纸 / 剧情 ----
  bpGunpowder:{ id:'bpGunpowder', name:'火药配方', cat:'bp', glyph:'图', desc:'记载火药配方的旧纸。', stack:1 },
  bpFurnace:  { retired:true, name:'高炉图纸', cat:'bp', glyph:'图', desc:'高炉结构的收藏图纸；建造高炉不需要图纸。', stack:1 },
  bpShip:     { name:'远洋船图纸', cat:'bp', glyph:'图', desc:'远洋大船的建造图纸。', stack:1 },
  bpBlack:    { name:'玄铁武器图纸', cat:'bp', glyph:'图', desc:'玄铁装备的锻造图纸。', stack:1 },
  bpLotus:    { name:'不死丹方', cat:'bp', glyph:'图', desc:'不死丹的古方。', stack:1 },
  slate:  { name:'石板', cat:'special', glyph:'碑', desc:'刻着古文字的石板。（集齐三块可解谜；没人肯收，别无他用）', stack:3, price:0, alwaysFit:1 },
  relic:  { name:'遗物', cat:'special', glyph:'遗', desc:'山顶祭坛的祭品，不能装进神物栏。带上它、三块石板和一根龙骨，举行「秘辛」仪式，就能找到通往海底城的路。', stack:1, price:500, alwaysFit:1 },
  rot: { name:'腐烂物', cat:'mat', glyph:'烂', desc:'食物烂了也有用。攒两份去给一块田施肥，收成能多五成。', stack:20, price:1 },
  namecard:{ name:'命名牌', cat:'special', glyph:'铭', desc:'刻着名字的木牌，可让武器永久+1伤害。', stack:1, price:0 },
  dragonbone:{ id:'dragonbone', name:'龙骨', cat:'special', glyph:'骨', desc:'巨大的龙骨，既是船材也是祭品。', stack:1, price:600, alwaysFit:1 },
  seachart:{ id:'seachart', name:'海图', cat:'special', glyph:'图', desc:'通向故乡的航海图。', stack:1 },
  supplybox:{ id:'supplybox', name:'补给箱', cat:'special', glyph:'箱', desc:'远航用的补给箱。', stack:3 },
  driftbottle:{ id:'driftbottle', name:'漂流瓶', cat:'special', glyph:'瓶', desc:'瓶里有封信，落款是老潮。', stack:1 },
  // ---- 亚特兰蒂斯（第二章）物资 ----
  diveSuit:{ id:'diveSuit', name:'潜水服', cat:'cloth', glyph:'潜', warm:2, dive:1, stack:1, price:0, desc:'孤岛工作台可做的基础潜水服（占衣物），耐受水压、保暖 2；普通海底区域额外隔温，极深处效果下降。耐久 50。' },
  diveSuit2:{ id:'diveSuit2', name:'高级潜水服', cat:'cloth', glyph:'潜', warm:2, dive:2, stack:1, price:0, desc:'珠光工作台打造的高级潜水服，耐压更高、保暖 2；包括深海区域在内都有稳定隔温。耐久 200。' },
  diveMask:{ id:'diveMask', name:'氧气罩', cat:'tool', glyph:'氧', tool:{kind:'o2',tier:1}, stack:1, price:0, diveO2:1, desc:'放在背包或工具栏里就能供氧。耐久 100。下水前记得穿潜水服。' },
  goggles:{ id:'goggles', name:'潜水护目镜', cat:'tool', glyph:'镜', stack:1, price:0, light:1, desc:'照明道具（拥有即生效）：可探索沉没之城与珊瑚带。' },
  lightWeak:{ id:'lightWeak', name:'弱光防水手电', cat:'tool', glyph:'灯', stack:1, price:0, light:2, desc:'照明道具：照亮海沟，可探索中层黑暗区域。' },
  lightStrong:{ id:'lightStrong', name:'防水强光潜水手电', cat:'tool', glyph:'灯', stack:1, price:0, light:3, desc:'照明道具：照亮深水圣殿，可探索深海区域。' },
  sourceOre:{ id:'sourceOre', name:'源矿', cat:'mat', glyph:'源', stack:20, price:40, desc:'亚克兰蒂斯人从封印周围开采的能量矿石，可精炼成源质锭。' },
  taintedSourceOre:{ id:'taintedSourceOre', name:'轻微污染的源矿', cat:'mat', glyph:'染', stack:20, price:0, desc:'裂谷矿脉表面沾着黑色沉积。可在源质熔炉用淡水洗矿，2 份污染矿换 1 份源矿。' },
  sourceBar:{ id:'sourceBar', name:'源质锭', cat:'mat', glyph:'质', stack:20, price:260, desc:'源矿经源质熔炉精炼而成。' },
  tideSteel:{ id:'tideSteel', name:'潮鸣钢', cat:'mat', glyph:'潮', stack:20, price:80, desc:'深海高压把源矿反复挤压成的层纹钢。' },
  shipPlate:{ id:'shipPlate', name:'古船甲片', cat:'mat', glyph:'甲', stack:20, price:65, desc:'从沉船残骸上撬下的源质装甲片。' },
  deepCoral:{ id:'deepCoral', name:'深珊瑚', cat:'mat', glyph:'珊', stack:20, price:15, desc:'深海发光的珊瑚，可建可炼。' },
  anctDevice:{ id:'anctDevice', name:'远古装置', cat:'special', glyph:'装', stack:5, price:120, desc:'从古代机械中拆下的能量调节装置，用于精炼源质锭和制造源能器材。' },
  pearlGranule:{ id:'pearlGranule', name:'珍珠粒', cat:'mat', glyph:'珠', stack:20, price:10, desc:'深海底的细碎珍珠。' },
  coralArmor:{ id:'coralArmor', name:'珊瑚甲', cat:'armor', glyph:'甲', def:6, dodge:0.15, stack:1, price:0, desc:'略低于玄铁，却提高 15% 闪避率。' },
  sourceArmor:{ id:'sourceArmor', name:'源质重甲', cat:'armor', glyph:'甲', def:10, stack:1, price:0, desc:'源质锻造的重甲，深海的守护。' },
  coralBlade:{ id:'coralBlade', name:'珊瑚刺刃', cat:'weapon', glyph:'刃', atk:11, spd:11, acc:0.1, stack:1, price:0, desc:'珊瑚磨成的利刃，提高命中率。' },
  sourceSpear:{ id:'sourceSpear', name:'源质长枪', cat:'weapon', glyph:'枪', atk:20, spd:9, stack:1, price:0, desc:'源质铸成的长枪。' },
  bpDive:{ id:'bpDive', name:'深海装备图纸', cat:'bp', glyph:'图', stack:1, desc:'潜水服与氧气罩的制造图纸。' },
  atlantisCore:{ id:'atlantisCore', name:'海底矿晶', cat:'special', glyph:'晶', stack:5, price:0, desc:'海底岩层里的致密矿晶；源质长枪、重甲及两种丹药需要它。与源能晶石不同。' },
  thruster:{ id:'thruster', name:'推进器', cat:'accessory', glyph:'推', stack:1, price:0, desc:'戴在饰品栏。在亚克兰蒂斯赶路，时间和体力都只用一半。' },
  energyCrystal:{ id:'energyCrystal', name:'源能晶石', cat:'special', glyph:'能', stack:10, price:0, desc:'亚克兰蒂斯深层的能量晶石，比源矿更精纯，是源能武器与高阶装备的核心材料。' },
  // 新能源材料（作者 2026-09-22）：玩家反馈"矿一堆、发光装置太缺"。
  // 根因是死锁：强光手电要「源能晶石」，而晶石只产于**需要照明 3** 的深渊/源晶簇——
  // 没有强光就刷不到做强光的材料。荧光晶簇产自**不需要照明**的浅层点位，用来顶掉一部分矿物需求。
  glowCrystal:{ id:'glowCrystal', name:'荧光晶簇', cat:'mat', glyph:'荧', stack:20, price:0, desc:'海葵与发光丛里结出的自发光晶体，亮度不如源能晶石，但浅水就能采到；做灯具与潜水装备够用。' },
  pistol:{ id:'pistol', name:'源能手枪', cat:'weapon', glyph:'枪', atk:50, spd:5, ranged:1, ammoItem:'bullet', stack:1, price:0, desc:'远古源能手枪：伤害极高但射速慢，每次射击消耗 1 颗源能子弹。' },
  bullet:{ id:'bullet', name:'源能子弹', cat:'weapon', glyph:'弹', ammo:1, stack:50, price:0, desc:'源能手枪的弹药。' },
  brokenPistol:{ id:'brokenPistol', name:'破损的源能手枪', cat:'special', glyph:'枪', stack:1, price:0, desc:'从海盗头目处夺来的破损手枪，可在礁石栖息地的修补台修复。' },
  rareFishA:{ id:'rareFishA', name:'深海鲷', cat:'food', glyph:'鱼', food:12, buffStat:'atk', buffVal:3, buffH:24, stack:5, desc:'稀有深海鱼，只能直接吃：24 小时内攻击 +3。' },
  rareFishB:{ id:'rareFishB', name:'幽光鳗', cat:'food', glyph:'鱼', food:12, buffStat:'spd', buffVal:2, buffH:24, stack:5, desc:'稀有深海鱼，只能直接吃：24 小时内攻速 +2。' },
  rareFishC:{ id:'rareFishC', name:'冰纹鳕', cat:'food', glyph:'鱼', food:12, buffStat:'def', buffVal:2, buffH:24, stack:5, desc:'稀有深海鱼，只能直接吃：24 小时内防御 +2。' },
  rareFishD:{ id:'rareFishD', name:'血红鲈', cat:'food', glyph:'鱼', food:12, buffStat:'spirit', buffVal:10, buffH:24, negChance:0.25, negHp:10, stack:5, desc:'稀有深海鱼，食用立即恢复精神 +10；但有 25% 概率反胃（-10 生命）。' },
  rareFishE:{ id:'rareFishE', name:'幻彩鱼', cat:'food', glyph:'鱼', food:12, buffStat:'hp', buffVal:20, buffH:24, negChance:0.25, negPoison:1, stack:5, desc:'稀有深海鱼，24 小时生命上限 +20；但有 25% 概率中毒。' },
  bpPistol:{ id:'bpPistol', name:'手枪图纸', cat:'bp', glyph:'图', stack:1, desc:'一张画着远古手枪结构的图纸。' },
  bpBullet:{ id:'bpBullet', name:'子弹图纸', cat:'bp', glyph:'图', stack:1, desc:'一张画着弹丸与火药装填的图纸。' },
  bpCoralBlade:{ id:'bpCoralBlade', name:'珊瑚刺刃图纸', cat:'bp', glyph:'图', stack:1, desc:'珊瑚刺刃的铸造图纸。' },
  bpCoralArmor:{ id:'bpCoralArmor', name:'珊瑚甲图纸', cat:'bp', glyph:'图', stack:1, desc:'以深海珊瑚编织护甲的图纸。' },
  bpThruster:{ id:'bpThruster', name:'推进器图纸', cat:'bp', glyph:'图', stack:1, desc:'水下推进器的构造图纸。' },
  bpSourceSpear:{ id:'bpSourceSpear', name:'源质长枪图纸', cat:'bp', glyph:'图', stack:1, desc:'源质长枪的锻造图纸。' },
  bpSourceArmor:{ id:'bpSourceArmor', name:'源质重甲图纸', cat:'bp', glyph:'图', stack:1, desc:'源质重甲的锻造图纸。' },
  // 作者 2026-09-24：三道进阶料理改由对岸「美食家」卖图纸（声望 3 解锁）。
  // 拿到图纸前**不显示**这三道菜（UI 里 needBp 未拥有直接隐藏），不再摆着一堆做不了的灰按钮。
  bpStew:    { id:'bpStew', name:'萝卜炖肉食谱', cat:'bp', glyph:'谱', stack:1, desc:'对岸美食家写的食谱：萝卜炖肉。' },
  bpOmelette:{ id:'bpOmelette', name:'超级大蛋食谱', cat:'bp', glyph:'谱', stack:1, desc:'对岸美食家写的食谱：超级大蛋。' },
  bpCake:    { id:'bpCake', name:'蛋糕食谱', cat:'bp', glyph:'谱', stack:1, desc:'对岸美食家写的食谱：蛋糕。' },
  deepCore:{ id:'deepCore', name:'深殿核心', cat:'special', glyph:'核', stack:4, price:0, desc:'深水圣殿之门的四块核心之一；集齐四块才能推开守护者祭坛。' },
};

// ---------- 天赋 ----------
const IDENTITIES = {
  fisher:  { name:'渔夫', desc:'带着鱼竿，每次能多钓些鱼。', fishBonus:0.5, items:{ rod:1 } },
  hunter:  { name:'猎人', desc:'带着一支石矛。打猎时看得准，也知道往哪儿下手。', items:{ spear:1 } },
  trainer: { name:'健身教练', desc:'带了些肉和水。安顿好以后，能做哑铃和跑步机，在家练力气。', items:{ meat:2, water:2 } },
  woodcutter:{ id:'woodcutter', name:'樵夫', desc:'石斧没丢。同一棵树，你总能多砍些好木头。', woodBonus:0.5, items:{ axeStone:1 } },
  herbalist:{ id:'herbalist', name:'药师', desc:'包里有草药和药膏。你认得林下的药草，也更懂怎么用药。', herbBonus:1, medBonus:1, items:{ herb:3, herbPaste:1 } },
  beekeeper:{ id:'beekeeper', name:'养蜂人', desc:'知道怎么取蜜不挨蜇。带上几把茅草，回营地还能自己养蜂。', honeyBonus:1, items:{ honey:2, thatch:4 } },
  smith:   { name:'铁匠学徒', desc:'带了些木材和燧石。在铁匠铺干过几年，做起东西来手快。', craftTime:0.8, items:{ wood:4, flint:3 } },
  linghui: { id:'linghui', name:'灵灰', desc:'灵灰把旧书护在怀里，书页居然没湿。她每天都会来找你，有时还带点小东西。', items:{} },
};

const DIFFICULTIES = {
  easy:   { name:'求生者', resMul:1.5, enemyMul:0.6, drainMul:0.7, raidWolf:2, defEff:1.0, death:'day', stamina:0, start:{ food:12, spear:1 }, recommend:1,
            desc:'有石矛防身，吃的也带得足。饿得慢，可以四处逛逛。' },
  normal: { name:'冒险家', resMul:1.15, enemyMul:0.85, drainMul:0.85, raidWolf:2, defEff:0.9, death:'day', stamina:0, start:{ food:6 },
            desc:'带了几顿吃的。白天尽管走远些，记得留点力气回家。' },
  hard:   { name:'幸存者', resMul:1.0, enemyMul:1.3, defEff:0.8, death:'day', stamina:0, start:{}, desc:'野兽咬一口就够你受的了。带好药，打不过就跑。' },
  legend: { name:'传奇', resMul:1.0, enemyMul:1.6, defEff:0.7, death:'perm', stamina:0, start:{}, desc:'只带随身的家当，帐篷得自己搭。没有传承，死了就得从头来。' },
  nightmare: { name:'噩梦', resMul:1, enemyMul:1.3, defEff:0.8, death:'day', stamina:0, start:{}, desc:'每天出门前，先看看守夜手记。追着你的东西天天换花样。想醒来，只有一条路，去深海打败噩梦之源。' },
  dev:    { name:'开发者', resMul:1, enemyMul:1, defEff:1, death:'day', stamina:500, start:{}, desc:'用来试做东西和看地图，物资都备好了。' },
};

// ---------- 场景 ----------
// unlockWatch: 需要瞭望台等级；needBoat/needWarm: 额外条件；distMin: 赶路分钟
const SCENES = [
  { id:'camp', name:'营地', img:'assets/img/build/camp-ground-bw-v2.webp', distMin:0, danger:1, unlockWatch:0,
    desc:{
      intro:'林子边留着一小片空地。把背包往地上一搁，肩膀就轻松多了。',
      night:'火堆里啪地响了一声。过了一会儿，林子里也响了一声。',
      rain:'雨点打在帐篷上，营地一片泥泞，火光忽明忽暗。',
    },
    points:[], events:[], travelFrom:'你沿着熟悉的小路回到营地。', travelTo:'' },
  { id:'farm', name:'耕地', img:'assets/img/map-pack/island/farm.jpg', distMin:5, danger:1, unlockWatch:0,
    desc:{
      intro:'溪水从田边绕过，草叶上还挂着水珠。',
      night:'苗床在月光下静悄悄的，像睡着了一样。',
      rain:'雨水顺着田垄流进小渠，苗床喝饱了水。',
    },
    points:[
      { id:'farm_veg', name:'野菜丛', type:'gather', time:20, energy:10, need:{}, yields:[{ id:'wildveg', min:1, max:2 }], daily:3, text:'你弯腰摘下一把野菜，根上还带着泥。' },
      { id:'farm_plant', name:'苗床', type:'farm', time:15, energy:10, text:'' },
    ], events:[], travelFrom:'你穿过营地前的空地，来到耕地。', travelTo:'' },
  { id:'river', name:'河畔', img:'assets/img/river.webp', distMin:10, danger:2, unlockWatch:0,
    desc:{
      intro:'河水从山里流来，向海而去。浅滩上散着鹅卵石，芦苇丛沙沙作响。',
      night:'夜色下的河面泛着冷光，水声比白天更响。',
      rain:'河水涨了，浑黄的水裹着上游的枯枝向下游冲去。',
    },
    points:[
      { id:'river_mushroom', name:'岸边蘑菇', type:'gather', time:20, energy:8, need:{}, yields:[{id:'mushroom',min:1,max:2}], daily:2, cond:{rain:true}, hideWhenDry:true, text:'雨水浸透了地面，成簇的新蘑菇冒了出来。' },
      { id:'river_water', name:'取水点', type:'gather', time:20, energy:8, need:{}, yields:[{ id:'water', min:2, max:3 }], daily:3, cond:{ season:['春','夏','秋'] }, text:'你俯身捧起河水，冰凉清冽。' },
      // 冬季专属（作者 2026-09-25）：冬天取水要同时吃"季节 0.6 × 雪天 0.6"两重折扣，一天只剩 3 份淡水。
      // 采雪保留冬季产量折扣，但不再因正在降雪而额外减产；回篝火烧雪取水：
      // 一天 3 次 → 约 3~6 份积雪 →「烧雪水」2 积雪 + 1 木材 = **1** 淡水 → 每天多出 1~3 份淡水。
      { id:'river_snow', name:'采雪', type:'gather', time:15, energy:6, need:{}, yields:[{ id:'snow', min:3, max:5 }], daily:3, cond:{ season:['冬'] }, text:'你拨开表层，把底下干净的积雪压实装进袋子。' },
      { id:'river_fish', name:'垂钓点', type:'fish', time:40, energy:15, need:{ item:'rod' }, yields:[{ id:'fish', min:1, max:2 }], daily:3, text:'浮漂一沉，你赶紧收线。' },
  { id:'river_net', name:'撒网点', type:'gather', time:55, energy:18, need:{ item:'net' }, yields:[{ id:'fish', min:3, max:5 }], daily:1, text:'你一扬手，渔网在水面铺开，兜起了不少鱼。' },
      { id:'river_clay', name:'黏土滩', type:'gather', time:25, energy:12, need:{}, yields:[{ id:'clay', min:2, max:3 }], daily:2, text:'你挖起一团细腻的河泥。' },
      { id:'river_reeds', name:'芦苇丛', type:'gather', time:20, energy:8, need:{}, yields:[{ id:'thatch', min:2, max:3 }], daily:3, text:'你割下一捆芦苇。' },
      { id:'river_drift', name:'漂流物', type:'drift', time:20, energy:5, need:{}, once:true, text:'你在河边仔细翻找上游漂来的东西。' },
      { id:'river_stones', name:'寻找可用石头', type:'gather', time:60, energy:0, need:{}, yields:[{ id:'flint', min:1, max:1 }, { id:'stone', min:1, max:2, chance:0.5 }], daily:2, firstDays:10, text:'你在河畔的浅滩上慢慢翻找能用的石头。' },
    ], events:[], travelFrom:'你顺着下坡小路来到河边。', travelTo:'' },
  { id:'forest', name:'树林', img:'assets/img/forest.webp', distMin:15, danger:2, unlockWatch:0,
    desc:{
      intro:'林子里很静，松脂的气味混着露水。鸟在头顶的枝桠间跳来跳去。',
      night:'林子黑得伸手不见五指，只有风声在树梢游荡。',
      rain:'雨水从叶尖滴落，整片树林都在滴水。',
    },
    points:[
      { id:'forest_deadwood', name:'捡枯木', type:'gather', time:45, energy:13, need:{}, yields:[{id:'wood',min:2,fixed:true},{id:'branch',min:2,fixed:true}], daily:2, text:'你把倒木上朽掉的部分掰开，挑出两段结实的木头，顺手捆了几根树枝。' },
      { id:'forest_tree', name:'老松树', type:'gather', time:25, energy:15, need:{ tool:'axe' }, yields:[{ id:'wood', min:2, max:4 }, { id:'branch', min:1, max:2, chance:0.5 }], daily:4, text:'你抡起斧子，木屑飞溅，树干轰然倒下。' },
      { id:'forest_berry', name:'灌木丛', type:'gather', time:20, energy:8, need:{}, yields:[{ id:'berry', min:1, max:2 }], daily:2, text:'你摘下一捧紫黑的浆果。' },
      { id:'forest_vine', name:'藤蔓坡', type:'gather', time:20, energy:8, need:{}, yields:[{ id:'vine', min:4, max:6 }], daily:2, text:'你割下一段柔韧的藤蔓。' },
      { id:'forest_mushroom', name:'蘑菇圈', type:'gather', time:20, energy:8, need:{}, yields:[{ id:'mushroom', min:1, max:2 }], daily:2, cond:{ rain:true }, hideWhenDry:true, text:'雨中新出的蘑菇，沾着水珠。' },
      { id:'forest_herb', name:'草药丛', type:'gather', time:20, energy:8, need:{}, yields:[{ id:'herb', min:1, max:2 }, { id:'wood', min:1, max:1, chance:0.3 }], daily:2, text:'你认出几株草药的叶子。' },
      { id:'forest_resin', name:'老松树(割脂)', type:'gather', time:20, energy:8, need:{ tool:'knife', tier:1 }, yields:[{ id:'resin', min:1, max:2 }], daily:1, text:'你在树皮上划了个口子，树脂顺着刀尖滴下来。' },
      { id:'forest_hive', name:'蜂巢', type:'adventure', time:30, energy:15, need:{}, daily:1, text:'树杈上挂着一个蜂巢，蜂蜜诱人，蜂群凶悍。' },
      { id:'forest_hunt', name:'兽径', type:'hunt', time:30, energy:20, need:{}, daily:2, enemies:['boar'], text:'你顺着野兽的脚印摸过去。' },
    ], events:[], travelFrom:'你走进树林，光线暗了下来。', travelTo:'' },
  { id:'bamboo', name:'竹林', img:'assets/img/bamboo.webp', distMin:15, danger:2, unlockWatch:0,
    desc:{
      intro:'竹林密不透风，竹影在地上织成网。风一过，满林沙沙。',
      night:'夜里的竹林一片漆黑，竹影晃动，像有活物穿行。',
      rain:'雨打竹叶，声音清脆，像谁在轻轻击节。',
    },
    points:[
      { id:'bamboo_mushroom', name:'竹根蘑菇', type:'gather', time:20, energy:8, need:{}, yields:[{id:'mushroom',min:1,max:2}], daily:2, cond:{rain:true}, hideWhenDry:true, text:'雨水浸透了地面，成簇的新蘑菇冒了出来。' },
      { id:'bamboo_cut', name:'竹丛', type:'gather', time:25, energy:15, need:{ tool:'axe' }, yields:[{ id:'bamboo', min:6, max:8 }], daily:3, text:'你砍倒几根粗竹，竹节脆响。' },
      { id:'bamboo_fiber', name:'剖竹', type:'gather', time:25, energy:10, need:{ tool:'knife' }, yields:[{ id:'fiber', min:2, max:3 }], daily:2, text:'你顺着竹子的纹路，一刀刀剖出细丝。' },
      { id:'bamboo_shoot', name:'竹笋', type:'gather', time:20, energy:8, need:{}, yields:[{ id:'bambooShoot', min:1, max:2 }], daily:2, cond:{ season:['春','夏'] }, text:'你刨出一根带着晨露的竹笋。' },
      { id:'bamboo_deep', name:'竹林深处', type:'hunt', time:30, energy:20, need:{}, daily:1, enemies:['snake'], text:'你拨开竹枝，向深处走去。' },
    ], events:[], travelFrom:'你沿着坡地走入竹海。', travelTo:'' },
  { id:'quarry', name:'采石场', img:'assets/img/quarry.webp', distMin:20, danger:3, unlockWatch:0,
    desc:{
      intro:'山脚的石料堆得像小山，崖壁上矿脉的纹理清晰可见。',
      night:'夜里的采石场阴森森的，碎石在脚下哗哗作响。',
      rain:'崖壁被雨水冲得发亮，远处有碎石滚落的闷响。',
    },
    points:[
      { id:'quarry_stone', name:'石堆', type:'gather', time:25, energy:15, need:{ tool:'pick' }, yields:[{ id:'stone', min:2, max:4 }], daily:3, text:'你从石堆里挑出合适的石块。' },
      { id:'quarry_flint', name:'燧石层', type:'gather', time:25, energy:12, need:{ tool:'pick' }, yields:[{ id:'flint', min:1, max:2 }], daily:2, text:'你敲下一块锋利的燧石。' },
      { id:'quarry_clay', name:'黏土堆', type:'gather', time:25, energy:12, need:{}, yields:[{ id:'clay', min:2, max:3 }], daily:2, text:'你挖走一捧黏土。' },
      { id:'quarry_ironShallow', name:'铁矿石露头', type:'gather', time:40, energy:20, need:{ tool:'pick', tier:1 }, yields:[{ id:'ironore', min:1, max:2 }], daily:2, text:'敲开表面的碎石，底下露出了红褐色的铁矿。' },
      { id:'quarry_deep', name:'深层矿脉', type:'gather', time:40, energy:20, need:{ tool:'pick', tier:2 }, yields:[{ id:'ironore', min:2, max:4 }], daily:3, text:'铁镐凿进矿层，铁矿石应声而落。' },
      { id:'quarry_pit', name:'废弃矿坑', type:'adventure', time:40, energy:25, need:{ tool:'pick', tier:2 }, daily:1, text:'矿坑深处黑黢黢的，有蛛网在晃动。' },
    ], events:[], travelFrom:'你绕过山脚，来到采石场。', travelTo:'' },
  { id:'grassland', name:'草地', img:'assets/img/grassland.webp', distMin:40, danger:3, unlockWatch:1,
    desc:{
      intro:'草浪一直铺到天边，野牛群在远处缓缓移动，风声很大。',
      night:'夜里的草原没有遮蔽，狼嚎从四面八方传来。',
      rain:'雨水把草叶压弯，草原变成一片湿漉漉的墨色。',
    },
    points:[
      { id:'grass_mushroom', name:'雨生蘑菇', type:'gather', time:20, energy:8, need:{}, yields:[{id:'mushroom',min:1,max:2}], daily:2, cond:{rain:true}, hideWhenDry:true, text:'雨水浸透了地面，成簇的新蘑菇冒了出来。' },
      { id:'grass_wool', name:'羊群(剪毛)', type:'gather', time:30, energy:12, need:{ tool:'knife' }, yields:[{ id:'wool', min:1, max:2 }], daily:2, text:'你悄悄靠近羊群，割下一团羊毛。' },
      { id:'grass_hay', name:'干草丛', type:'gather', time:20, energy:8, need:{ tool:'knife' }, yields:[{ id:'hay', min:1, max:2 }], daily:2, text:'野草晒得透干，割下来正好拿回去喂羊。' },
      { id:'grass_herb', name:'草药丛', type:'gather', time:20, energy:8, need:{}, yields:[{ id:'herb', min:1, max:2 }], daily:2, text:'草原上的草药长得更壮。' },
      { id:'grass_hunt', name:'狩猎', type:'hunt', time:35, energy:25, need:{}, daily:3, enemies:['wolf','ox'], text:'你压低身子，循着兽迹前进。' },
      { id:'grass_trap', name:'布设陷阱', type:'trap', time:25, energy:10, need:{ item:'trap' }, daily:2, text:'你在兽径上布下陷阱。' },
      { id:'grass_horse', name:'草坡上的野马', type:'adventure', time:70, energy:20, daily:1, need:{}, text:'风一吹，草坡上露出一匹马。你往前走了两步，它就竖起了耳朵。' },
      { id:'grass_wolfden', name:'狼穴', type:'hunt', time:40, energy:25, need:{}, enemies:['wolfKing'], text:'草里一阵窸窣。一头比同伴高出半个头的狼走上山坡，整个狼群都安静了。' },
    ], events:[], travelFrom:'你翻过丘陵，草原在眼前展开。', travelTo:'' },
  { id:'desert', name:'荒漠', img:'assets/img/desert.webp', distMin:45, danger:4, unlockWatch:1,
    desc:{
      intro:'沙丘连绵，一棵枯树立在天地之间，白骨半埋沙中。',
      night:'月光下的白骨泛着惨白，沙地里像有东西在爬。',
      rain:'荒漠难得下雨，沙地吸水的样子像在呼吸。',
    },
    points:[
      { id:'desert_niter', name:'硝石矿点', type:'gather', time:30, energy:15, need:{ tool:'pick' }, yields:[{ id:'niter', min:1, max:2 }], daily:2, text:'你刮下一层灰白的硝石。' },
      { id:'desert_sulfur', name:'硫磺矿点', type:'gather', time:30, energy:15, need:{ tool:'pick' }, yields:[{ id:'sulfur', min:1, max:2 }], daily:2, text:'黄色的硫磺在沙层下结块。' },
      { id:'desert_cactus', name:'仙人掌丛', type:'gather', time:20, energy:8, need:{}, yields:[{ id:'cactusfruit', min:1, max:2 }], daily:2, text:'你避开尖刺，摘下鲜红的果子。' },
      { id:'desert_fossil', name:'化石层', type:'gather', time:40, energy:20, need:{ tool:'pick', tier:2 }, yields:[{ id:'fossil', min:1, max:1, chance:0.6 }], daily:1, text:'你小心地刨开沙层，寻找远古的骨头。' },
      { id:'desert_remains', name:'前人遗骸', type:'adventure', time:30, energy:15, need:{}, once:true, text:'沙丘旁半埋着一具骸骨，旁边有个破旧的包裹。' },
      { id:'desert_guard', name:'白骨守卫出没处', type:'hunt', time:30, energy:20, need:{}, daily:1, nightOnly:true, enemies:['boneguard','scorpion'], text:'沙地里插着一把锈刀，风从白骨间穿过。' },
    ], events:[], travelFrom:'你走进荒漠，风沙扑面。', travelTo:'' },
  { id:'cave', name:'山洞', img:'assets/img/cave.webp', distMin:35, danger:4, unlockWatch:1,
    desc:{
      intro:'拱形的洞口像一张嘴，向外吐着凉气。洞里有微光闪烁。',
      night:'黑夜让洞口更加深不可测，蝙蝠振翅声此起彼伏。',
      rain:'雨水在洞口挂成一道帘，洞里倒显得干爽。',
    },
    points:[
      { id:'cave_iron', name:'洞壁铁矿', type:'gather', time:40, energy:20, need:{ tool:'pick', tier:1 }, yields:[{ id:'ironore', min:2, max:4 }], daily:3, text:'洞壁上的铁矿闪着暗红的光。' },
      { id:'cave_bats', name:'蝙蝠粪堆', type:'gather', time:25, energy:10, need:{}, yields:[{ id:'niter', min:1, max:2 }], daily:2, text:'你捂着鼻子铲起一堆蝙蝠粪。' },
      { id:'cave_moss', name:'发光苔藓', type:'gather', time:25, energy:10, need:{}, yields:[{ id:'herb', min:1, max:2 }, { id:'crystal', min:1, max:1, chance:0.25 }], daily:2, text:'苔藓在暗处发出幽蓝的微光。' },
      { id:'cave_deep', name:'深处矿脉', type:'gather', time:45, energy:26, need:{ item:'torch', tool:'pick', tier:3 }, yields:[{ id:'goldore', min:1, max:2 }, { id:'ironore', min:2, max:3, chance:0.6 }], daily:1, text:'火把照亮深处的矿脉，金矿石在石缝里闪光。' },
      { id:'cave_slate', name:'洞中遗迹', type:'adventure', time:40, energy:20, need:{ item:'torch', tool:'pick', tier:2 }, once:true, text:'洞深处有一面刻满古文字的岩壁。' },
      { id:'cave_queen', name:'蛛巢', type:'hunt', time:40, energy:30, need:{ item:'torch' }, daily:1, enemies:['spider','spiderQueen'], text:'深处的通道挂满蛛网，有什么东西在网中央。' },
      { id:'cave_guard', name:'黑暗中的兽吼', type:'hunt', time:35, energy:25, need:{ item:'torch' }, daily:1, enemies:['bats','cavebear'], text:'火把惊动了黑暗中的居民。' },
    ], events:[], travelFrom:'你沿着山道攀到洞口，凉气扑面而来。', travelTo:'' },
  { id:'peak', name:'山顶', img:'assets/img/peak.webp', distMin:60, danger:5, unlockWatch:2, needWarm:4,
    desc:{
      intro:'云海在脚下翻涌，风像刀子一样割脸。一座石阵祭坛矗立在雪线上。',
      night:'星子近得像能摘下来，但风比白天更狠。',
      rain:'山雨夹着雪粒打下来，天地一片灰白。',
    },
    points:[
      { id:'peak_blackiron', name:'玄铁矿脉', type:'gather', time:40, energy:22, need:{ tool:'pick', tier:3 }, guard:'eagle', yields:[{ id:'blackiron', min:1, max:2 }], daily:2, text:'钢镐凿进玄铁矿脉，火星四溅。' },
      { id:'peak_mithril', name:'秘银矿脉', type:'gather', time:40, energy:22, need:{ tool:'pick', tier:4 }, guardChoice:{ enemy:'slateGuard2', chance:0.5 }, yields:[{ id:'mithril', min:1, max:2 }], daily:2, text:'玄铁镐撬开雪线，露出银亮的秘银。' },
      { id:'peak_lotus', name:'雪莲花', type:'gather', time:30, energy:15, need:{}, guardChoice:{ enemy:'slateGuard2', chance:0.5 }, yields:[{ id:'snowlotus', min:1, max:1 }], daily:1, text:'你小心翼翼摘下那朵开在雪里的莲。' },
      { id:'peak_eagle', name:'鹰巢', type:'adventure', time:30, energy:15, need:{}, daily:1, text:'崖壁上的鹰巢里，几根长羽露出巢沿。' },
      { id:'peak_altar', name:'远古祭坛', type:'adventure', time:40, energy:10, need:{}, once:true, text:'祭坛的石柱刻满与洞中相同的古文字，中央有一个凹槽。' },
      { id:'peak_hunt', name:'雪线兽迹', type:'hunt', time:35, energy:25, need:{}, daily:1, enemies:['leopard'], text:'雪地上的爪印还很新鲜。' },
      { id:'peak_slate', name:'石碑残迹', type:'hunt', time:40, energy:20, need:{}, enemies:['slateGuard'], text:'山顶立着一块残碑，碑前跪着一尊石像守卫，似在沉睡。' },
    ], events:[], travelFrom:'你贴着山脊向上攀登，空气越来越冷。', travelTo:'' },
  { id:'sea', name:'海域', img:'assets/img/sea.webp', distMin:90, danger:4, unlockWatch:2, needBoat:'raft',
    zones:{
      sea:  { name:'近海', hotspots:[
        { x:52, y:57, point:'sea_fish', label:'撒网' },
        { x:27, y:72, point:'sea_shell', label:'拾贝' },
        { x:83, y:40, point:'sea_salt', label:'晒盐' },
        { x:69, y:53, point:'sea_deep', label:'深水' },
        { x:21, y:42, point:'sea_rescue', label:'求救信号' },
        { x:37, y:34, point:'sea_pirate', label:'海盗' },
        { x:79, y:70, point:'sea_oyster', label:'退潮礁石' },
      ], points:[
        { id:'sea_fish', name:'撒网捕鱼', type:'gather', time:70, energy:20, need:{ item:'net' }, rareFishChance:0.3, yields:[{ id:'fish', min:4, max:6 }], daily:2, text:'你撒下渔网，拉上来一网银亮的鱼。' },
        { id:'sea_shell', name:'拾贝壳', type:'gather', time:30, energy:10, need:{}, yields:[{ id:'beibi', min:3, max:8 }], daily:2, text:'你弯腰捡起几枚好看的贝壳。' },
        { id:'sea_oyster', name:'撬牡蛎', type:'gather', time:35, energy:15, need:{ tool:'knife', tier:1 }, daily:2, yields:[{ id:'pearl', min:1, max:1, chance:0.32 },{ id:'beibi', min:1, max:3 }], text:'潮水退了，礁石上密密麻麻全是牡蛎。你用刀尖撬开了壳。' },
      { id:'sea_salt', name:'晒盐', type:'gather', time:40, energy:12, need:{}, yields:[{ id:'salt', min:1, max:2 },{ id:'salt', min:1, max:1, chance:0.35 }], daily:2, cond:{ season:['夏','秋'] }, text:'海水在盐田里晒成雪白的盐，你把结晶收拢起来。' },
        { id:'sea_deep', name:'深水区(捕大鱼)', type:'gather', time:55, energy:25, need:{ item:'net' }, yields:[{ id:'fish', min:2, max:4 }, { id:'sharkfin', min:1, max:1, chance:0.25 }], daily:1, cond:{ boat:'boat' }, risk:'shark', text:'你划到深水区，海面下暗流涌动。' },
        { id:'sea_rescue', name:'求救信号', type:'adventure', time:30, energy:10, need:{}, once:true, cond:{ day:12 }, text:'礁石上绑着一面破布条，像有人来过这里。' },
        // ⚠️ 两套文案：头目日走 text，小喽啰日走 textMinion。
    //    以前只有 text（写着"是海盗头目！"），非头目日却刷两只小喽啰 —— 日志在骗人
    //    （作者 2026-09-23 反馈"普通海盗的文案和海盗头目的文案一样"）。
    { id:'sea_pirate', name:'海盗出没', type:'hunt', time:40, energy:20, need:{}, daily:1, cond:{ day:20, dayMod:5 }, enemies:['pirateBoss','pirate','pirate'],
      text:'骷髅旗底下站着个磨刀的男人。有人喊了声「船长」，他一抬头，你认出来了。是海盗头目！',
      textMinion:'两个海盗拎着弯刀翻过船舷。他们的头目不在船上。' },
      ]},
      cove: { name:'沉船湾', hotspots:[
        { x:38, y:62, point:'cove_wood', label:'拆船木' },
    { x:22, y:56, point:'cove_chest', label:'宝箱' },   // 右移：别被左侧日志栏压住
        { x:28, y:38, point:'cove_black', label:'独眼(夜)' },
        { x:58, y:72, point:'cove_atlantis', label:'远方的海沟' },
      ], points:[
        { id:'cove_wood', name:'拆船木', type:'gather', time:40, energy:20, need:{}, yields:[{ id:'shipwood', min:1, max:2 }, { id:'plank', min:1, max:2, chance:0.5 }], daily:2, text:'你从残破的船体上拆下好木头。' },
        { id:'cove_chest', name:'船长宝箱', type:'adventure', time:30, energy:15, need:{}, daily:1, text:'半埋在沙里的铁箱，锁已经锈死了。' },
    { id:'cove_black', name:'夜访独眼', type:'trade', time:30, energy:5, need:{}, nightOnly:true, text:'有人把油灯晃了两下。是独眼，他在沉船边招呼你过去。' },
        { id:'cove_atlantis', name:'远方的海沟', type:'atlantisGate', time:90, energy:20, need:{}, text:'沉船湾的尽头，海床裂开一道幽深的沟壑，深处透出一点微光。' },
      ]},
    },
    desc:{
      intro:'海风咸湿，浪一下下拍着船身。这里是岛的另一半世界。',
      night:'海上静了，能听见浪花拍打船舷的声音。',
      rain:'雨点砸在海面上，天海之间灰茫茫一片。',
    },
    events:[], travelFrom:'你离开岸边，回头还能看见营地上空的一缕炊烟。', travelTo:'' },
  { id:'shore', name:'对岸', img:'assets/img/shore.webp', distMin:120, danger:5, unlockWatch:2, needBoat:'boat',
    zones:{
      saltTown:{ name:'盐镇', hotspots:[
        { x:79, y:60, point:'town_market', label:'集市' },
        { x:52, y:55, point:'town_mission', label:'告示板' },
        { x:25, y:56, point:'town_info', label:'酒馆' },
      ], points:[
    // 面板类点位（集市/告示板/酒馆/黑市）不再限制"每天几次"——看一眼或交易一次不该被次数卡住。
    // 真正的限制交给各自面板内部（委托只能接一次、商品由库存/金币决定）。
    { id:'town_market', name:'集市', type:'townTrade', time:30, energy:5, need:{}, text:'码头的集市热闹得很，几个摊子前围着人。' },
    { id:'town_mission', name:'镇口告示板', type:'townMission', time:15, energy:5, need:{}, text:'告示板上贴着镇民们的委托。' },
    { id:'town_info', name:'酒馆情报', type:'townInfo', time:20, energy:5, need:{}, text:'酒馆里烟雾缭绕，一个戴兜帽的人向你招手。' },
      ]},
      ruins:{ name:'遗迹', hotspots:[
        { x:24, y:56, point:'ruins_slate', label:'遗迹石板' },
        { x:52, y:51, point:'ruins_explore', label:'深入废墟' },
        { x:79, y:53, point:'ruins_guard', label:'石门守卫' },
      ], points:[
        { id:'ruins_slate', name:'遗迹石板', type:'adventure', time:40, energy:20, need:{}, once:true, text:'断柱之间立着一块完好的石板，字迹清晰。' },
        { id:'ruins_explore', name:'深入废墟', type:'adventure', time:40, energy:25, need:{}, daily:2, text:'废墟深处传来机关转动的声响。' },
        { id:'ruins_guard', name:'石门守卫', type:'hunt', time:40, energy:30, need:{}, daily:1, enemies:['guard'], text:'一尊石像动了起来，挡在石门前。' },
      ]},
    },
    desc:{
      intro:'船靠上对岸的码头。一个小镇依海而建，远处是荒废的遗迹。',
      night:'对岸的夜里灯火点点，遗迹方向却一片死寂。',
      rain:'雨中的码头人影匆匆，帆都收了。',
    },
    events:[], travelFrom:'你扬帆渡海，对岸的轮廓越来越近。', travelTo:'' },
  { id:'atlantis', name:'亚克兰蒂斯', img:'assets/img/atlantis_map.webp', distMin:150, danger:5, unlockWatch:0, atlantis:1,
    desc:{
      intro:'沉在海底的失落之城，珊瑚在幽微的光里缓缓摇曳。',
      night:'海渊沉沉，残破的远古装置透出幽蓝的光。',
      rain:'海面上落着雨。从水下往上看，密密麻麻的雨点全挤在头顶。',
    },
    zones:{
      habitat:{ name:'礁石栖息地', img:'assets/img/atlantis/habitat.webp', hotspots:[ { x:40, y:62, label:'礁石驻地' } ], points:[ { id:'atl_rest', name:'礁石驻地', type:'camp', time:0, energy:0, text:'' } ] },
      city:{ name:'沉没之城', img:'assets/img/atlantis/city.webp', hotspots:[ { x:62, y:70, label:'遗迹石台', point:'atl_altar' }, { x:79, y:70, label:'遗失的交易机', point:'atl_vendor', sprite:'assets/img/atlantis/vendor-sprite.webp' } , { x:74, y:30, label:'城防器材箱', point:'atl_pistol' }, { x:26, y:37, label:'废弃泵房', point:'atl_pumphouse' }], points:[
        { id:'atl_pumphouse', name:'废弃泵房', type:'gather', time:30, energy:12, need:{}, once:true, yields:[{ id:'anctDevice', min:2, max:2, fixed:true },{ id:'sourceOre', min:4, max:4, fixed:true }], text:'泵房配电柜里还留着维修用的远古装置与燃料。' },
        { id:'atl_altar', name:'遗迹石台', type:'hunt', time:30, energy:20, need:{}, daily:2, enemies:['deepGuard'], text:'石台后的阴影里，深海卫兵睁开了眼。' },
        { id:'atl_vendor', name:'遗失的交易机', type:'atlTrade', time:20, energy:5, need:{}, text:'街角立着一台还在微光闪烁的远古交易机。' }, { id:'atl_pistol', name:'城防器材箱', type:'gather', time:45, energy:22, need:{}, once:true, yields:[{ id:'bpPistol', min:1, max:1 }], text:'你撬开一只锈死的箱子，里面是一张手枪图纸。' } ] },
      coral:{ name:'珊瑚生长带', img:'assets/img/atlantis/coral.webp', hotspots:[ { x:36, y:60, label:'珊瑚丛', point:'atl_coral' }, { x:62, y:44, label:'旧淡化罐', point:'atl_pearl' }, { x:46, y:76, label:'海葵丛', point:'atl_anemone' } , { x:58, y:84, label:'深殿核心', point:'atl_dcore_coral' }, { x:70, y:70, label:'深海鱼群', point:'atl_fishschool' }], points:[
        { id:'atl_coral', name:'珊瑚丛', type:'gather', time:25, energy:12, need:{}, yields:[{ id:'deepCoral', min:1, max:2 }], daily:3, text:'你采下一丛发光的珊瑚。' },
        { id:'atl_pearl', name:'旧淡化罐', type:'gather', time:30, energy:15, need:{}, yields:[{ id:'water', min:2, max:3, chance:0.7 }], daily:3, dailyFirstYield:{ id:'water', qty:2 }, text:'检查浅水区古老的密封淡化罐，寻找仍可饮用的淡水。' },
        { id:'atl_anemone', name:'海葵丛', type:'gather', time:30, energy:15, need:{}, guard:['tentacle'], guardChance:0.6, yields:[{ id:'pearlGranule', min:1, max:2 },{ id:'glowCrystal', min:1, max:1, chance:0.5 }], daily:2, text:'海葵丛里结着发光的硬粒，但触手也会缠上来。' }, { id:'atl_dcore_coral', name:'深殿核心·珊瑚', type:'gather', time:45, energy:22, need:{}, once:true, guard:['deepGuard','tentacle','mechGuard'], guardChance:1, yields:[{ id:'deepCore', min:1, max:1, fixed:true }], text:'珊瑚深处嵌着一块温热的核心。' }, { id:'atl_fishschool', name:'深海鱼群', type:'gather', time:40, energy:18, need:{ item:'net' }, daily:2, yields:[{ id:'fish', min:1, max:3 },{ id:'rareFishA', min:1, max:1, chance:0.18 },{ id:'rareFishB', min:1, max:1, chance:0.12 }], text:'鱼群里有几条从没见过的鱼。' } ] },
      trench:{ name:'海沟', img:'assets/img/atlantis/trench.webp', needLight:2, hotspots:[ { x:60, y:62, label:'沟壁矿脉', point:'atl_source' }, { x:40, y:50, label:'深渊怪影', point:'atl_deep' }, { x:78, y:34, label:'无光深渊', point:'atl_dark' } , { x:25, y:68, label:'深殿核心', point:'atl_dcore_trench' }, { x:82, y:62, label:'暗流鱼群', point:'atl_deepfish' }], points:[
        { id:'atl_source', name:'沟壁矿脉', type:'gather', time:40, energy:22, need:{ tool:'pick', tier:3 }, needLight:2, guard:['tentacle','mechGuard'], guardChance:0.5, yields:[{ id:'sourceOre', min:1, max:2, chance:0.8 },{ id:'taintedSourceOre', min:1, max:2, chance:0.6 }], daily:2, text:'你凿下几块发光的源矿。' },
        { id:'atl_deep', name:'深渊怪影', type:'hunt', time:35, energy:25, need:{}, needLight:2, daily:1, enemies:['tentacle','mechGuard'], huntDrops:{mechGuard:[{ id:'energyCrystal', qty:1, ch:0.25 }]}, text:'一条触手从身边滑过。远处又响起了齿轮转动的声音。' },
        { id:'atl_dark', name:'无光深渊', type:'gather', time:45, energy:25, need:{ tool:'pick', tier:3 }, needLight:3, guard:['mechGuard'], guardChance:0.8, yields:[{ id:'tideSteel', min:1, max:2 },{ id:'taintedSourceOre', min:1, max:2 },{ id:'energyCrystal', min:1, max:1, chance:0.5 }], daily:1, text:'沟底有块发亮的矿晶。你刚靠近，旁边那具机械守卫就转过了头。' }, { id:'atl_dcore_trench', name:'深殿核心·海沟', type:'gather', time:45, energy:22, need:{}, once:true, guard:['deepGuard','tentacle','mechGuard'], guardChance:1, yields:[{ id:'deepCore', min:1, max:1, fixed:true }], text:'沟底的石匣里封着一块核心。' }, { id:'atl_deepfish', name:'暗流鱼群', type:'gather', time:45, energy:20, need:{ item:'net' }, needLight:2, daily:2, guard:['tentacle'], guardChance:0.3, yields:[{ id:'fish', min:1, max:3 },{ id:'rareFishC', min:1, max:1, chance:0.15 },{ id:'rareFishD', min:1, max:1, chance:0.1 },{ id:'rareFishE', min:1, max:1, chance:0.08 }], text:'暗流里藏着发光的鱼影。' } ] },
      sanctum:{ name:'深水圣殿', img:'assets/img/atlantis/sanctum.webp', needLight:3, hotspots:[ { x:62, y:72, label:'守护者祭坛', point:'atl_boss' }, { x:29, y:42, label:'符文密室', point:'atl_runelab' },
        { x:79, y:62, label:'石门旁的人鱼', point:'atl_escort' }, { x:63, y:35, label:'灯塔值守席', point:'atl_watch' } ], points:[
        { id:'atl_escort', name:'石门旁的人鱼', type:'story', story:'escort', afterStory:'villageInvitation', time:0, energy:0, need:{} },
        { id:'atl_watch', name:'灯塔值守席', type:'story', story:'watch', afterStory:'king', time:0, energy:0, need:{} },
        { id:'atl_boss', name:'守护者祭坛', type:'hunt', time:45, energy:30, need:{}, needLight:3, needCore:4, daily:1, enemies:['sunkenKing'], text:'王座上的人睁开眼。「传令，封门。一个人也不准出去。」' },
        { id:'atl_runelab', name:'符文密室', type:'gather', time:45, energy:25, need:{}, needLight:3, guard:['tentacle','mechGuard'], guardChance:1, yields:[{ id:'anctDevice', min:1, max:2 },{ id:'atlantisCore', min:1, max:1, chance:0.35 },{ id:'energyCrystal', min:1, max:1, chance:0.6 }], daily:1, text:'密室的控制台还嵌着待换的远古装置与晶石。' } ] },
      shipwreck:{ name:'沉船墓地', img:'assets/img/atlantis/shipwreck.webp', hotspots:[ { x:38, y:62, label:'沉船残骸', point:'atl_wreck' }, { x:25, y:38, label:'船长室', point:'atl_cabin' } , { x:78, y:52, label:'深殿核心', point:'atl_dcore_wreck' }, { x:70, y:84, label:'神秘人鱼', point:'atl_fishman' }, { x:54, y:77, label:'旧西闸', point:'atl_westgate' }], points:[
        { id:'atl_westgate', name:'旧西闸', type:'hunt', time:0, energy:18, need:{}, needLight:2, onceBoss:'westgateCrab', enemies:['westgateCrab'], text:'半截锚链忽然绷直。铜闸下面，一只巨钳缓缓张开。' },
        { id:'atl_wreck', name:'沉船残骸', type:'gather', time:30, energy:15, need:{}, yields:[{ id:'shipwood', min:1, max:2 },{ id:'ironpart', min:1, max:1, chance:0.4 },{ id:'shipPlate', min:1, max:1, fixed:true }], daily:3, text:'你从沉船里拆下可用的船木与铁件。' },
        { id:'atl_cabin', name:'船长室', type:'gather', time:35, energy:18, need:{}, needLight:2, guard:'deepGuard', guardChance:0.7, firstYield:{ id:'anctDevice', qty:1 }, yields:[{ id:'coin', min:2, max:4 },{ id:'anctDevice', min:1, max:1, chance:0.25 }], daily:1, text:'船长室的门卡住了。你试着推了一把，门里传来金属擦过地板的声音。' }, { id:'atl_dcore_wreck', name:'深殿核心·沉船', type:'gather', time:45, energy:22, need:{}, once:true, guard:['deepGuard','tentacle','mechGuard'], guardChance:1, yields:[{ id:'deepCore', min:1, max:1, fixed:true }], text:'船骸的龙骨下压着一块核心。' }, { id:'atl_fishman', name:'神秘人鱼', type:'trade', time:0, energy:0, need:{}, text:'一位蒙着面纱的人鱼坐在沉船的龙骨旁。她不收贝壳币，只拿东西跟你换。' } ] },
      coralForest:{ name:'珊瑚森林', img:'assets/img/atlantis/coralForest.webp', hotspots:[ { x:40, y:62, label:'珊瑚林', point:'atl_cforest' }, { x:66, y:56, label:'发光丛', point:'atl_glow' } ], points:[
        { id:'atl_cforest', name:'珊瑚林', type:'gather', time:25, energy:12, need:{}, yields:[{ id:'deepCoral', min:2, max:4 }], daily:3, text:'珊瑚林里资源丰饶。' },
        { id:'atl_glow', name:'发光丛', type:'gather', time:30, energy:15, need:{}, yields:[{ id:'glowCrystal', min:1, max:2 },{ id:'pearlGranule', min:1, max:3 }], daily:2, text:'你在发光丛里翻找。' } ] },
      pearlCave:{ name:'珍珠洞窟', img:'assets/img/atlantis/pearlCave.webp', needLight:1, hotspots:[ { x:42, y:64, label:'珍珠壁', point:'atl_pearlcave' }, { x:64, y:52, label:'晶簇', point:'atl_crystal' }, { x:34, y:44, label:'旧军械工坊', point:'atl_bullet' }, { x:24, y:60, label:'工匠的铜板', point:'atl_decree' }], points:[
        { id:'atl_decree', name:'工匠的铜板', type:'story', story:'decree', time:0, energy:0, need:{} },
        { id:'atl_pearlcave', name:'珍珠壁', type:'gather', time:30, energy:15, need:{}, needLight:1, yields:[{ id:'pearlGranule', min:3, max:5 }], daily:2, text:'洞壁上嵌满珍珠。' },
        { id:'atl_crystal', name:'晶簇', type:'gather', time:35, energy:18, need:{ tool:'pick', tier:2 }, needLight:1, yields:[{ id:'crystal', min:1, max:2 },{ id:'sourceOre', min:1, max:1, fixed:true }], daily:2, text:'你凿下发光晶簇。' },
        { id:'atl_bullet', name:'旧军械工坊', type:'gather', time:45, energy:22, need:{}, once:true, firstYield:{ id:'anctDevice', qty:1 }, yields:[{ id:'bpBullet', min:1, max:1 }], text:'工坊的台面上压着一张画满弹丸的图纸。' } ] },
      abyss:{ name:'深渊裂谷', img:'assets/img/atlantis/abyss.webp', needLight:3, hotspots:[ { x:44, y:64, label:'裂谷深处', point:'atl_abyssore' }, { x:56, y:78, label:'源晶簇', point:'atl_sourcecore' } , { x:32, y:34, label:'深殿核心', point:'atl_dcore_abyss' }], points:[
        { id:'atl_abyssore', name:'裂谷深处', type:'gather', time:40, energy:22, need:{ tool:'pick', tier:3 }, needLight:3, yields:[{ id:'sourceOre', min:1, max:2 },{ id:'taintedSourceOre', min:1, max:2, chance:0.6 }], daily:2, text:'裂谷深处，源矿遍布。' },
        { id:'atl_sourcecore', name:'源晶簇', type:'gather', time:50, energy:28, need:{ tool:'pick', tier:3 }, needLight:3, guard:['mechGuard'], guardChance:1, yields:[{ id:'taintedSourceOre', min:1, max:2 },{ id:'atlantisCore', min:1, max:1 },{ id:'energyCrystal', min:1, max:1 }], daily:1, text:'裂谷最底的源晶簇，机械守卫寸步不离。' }, { id:'atl_dcore_abyss', name:'深殿核心·深渊', type:'gather', time:45, energy:22, need:{}, once:true, guard:['deepGuard','tentacle','mechGuard'], guardChance:1, yields:[{ id:'deepCore', min:1, max:1, fixed:true }], text:'裂谷最暗处，核心静静发光。' } ] },
    },
    events:[], travelFrom:'你顺着旧航路下潜。水底露出亚克兰蒂斯的第一排石柱。', travelTo:'你浮出水面，回到了孤岛。' },
];

// ---------- 配方 ----------
// station: none/work1/work2/work3/furn1/furn2/furn3/smoke1/smoke2/fire/stove/spin/loom/mortar/pot/medPot/tannery
// 解锁: needCraft(制造经验等级) / needBp(图纸id)
const RECIPES = [
  // ----- 亚特兰蒂斯（第二章）配方：源质熔炉精炼 / 珠光工作台制造 -----
  { id:'r_filter_source', name:'清洗污染源矿', out:{ sourceOre:1 }, in:{ taintedSourceOre:2, water:1 }, station:'sourceForge', time:20, fixedMats:true },
  { id:'r_sourcebar', name:'源质锭', out:{ sourceBar:1 }, in:{ sourceOre:2, anctDevice:1 }, station:'sourceForge', time:30 },
  { id:'r_divesuit', name:'潜水服', out:{ diveSuit:1 }, in:{ leather:4, resin:4, canvas:2, ironpart:2 }, station:'work2', time:240, needBp:'bpDive' },
  { id:'r_divesuit2', name:'高级潜水服', out:{ diveSuit2:1 }, in:{ deepCoral:6, sourceBar:2, tideSteel:2, canvas:2, glowCrystal:3 }, station:'pearlWork', time:300, needBp:'bpDive' },
  { id:'r_diveMask', name:'氧气罩', out:{ diveMask:1 }, in:{ leather:2, cloth:3, ironpart:2, flint:2 }, station:'work2', time:180, needBp:'bpDive' },
  { id:'r_goggles', name:'潜水护目镜', out:{ goggles:1 }, in:{ deepCoral:4, pearlGranule:4 }, station:'pearlWork', time:90 },
  { id:'r_lightweak', name:'弱光防水手电', out:{ lightWeak:1 }, in:{ sourceBar:1, glowCrystal:2, crystal:1 }, station:'pearlWork', time:120 },
  // 强光手电：源能晶石 1→**0**（改由荧光晶簇承担），并下调远古装置 2→1。
  // 这样"没强光就刷不到做强光的材料"的死锁被打断：浅层点位就能凑齐。
  { id:'r_lightstrong', name:'防水强光潜水手电', out:{ lightStrong:1 }, in:{ sourceBar:3, glowCrystal:4, anctDevice:1, pearlGranule:6 }, station:'pearlWork', time:180 },
  { id:'r_coralarmor', name:'珊瑚甲', out:{ coralArmor:1 }, in:{ deepCoral:12, pearlGranule:6, cloth:2 }, station:'pearlWork', time:180, needBp:'bpCoralArmor' },
  { id:'r_coralblade', name:'珊瑚刺刃', out:{ coralBlade:1 }, in:{ deepCoral:8, sourceBar:1 }, station:'pearlWork', time:150, needBp:'bpCoralBlade' },
  { id:'r_sourcearmor', name:'源质重甲', out:{ sourceArmor:1 }, in:{ sourceBar:6, shipPlate:4, deepCoral:6, energyCrystal:2, atlantisCore:2 }, station:'pearlWork', time:300, needBp:'bpSourceArmor' },
  { id:'r_sourcespear', name:'源质长枪', out:{ sourceSpear:1 }, in:{ sourceBar:4, tideSteel:4, anctDevice:2, energyCrystal:2, atlantisCore:1 }, station:'pearlWork', time:240, needBp:'bpSourceSpear' },
  { id:'r_thruster', name:'推进器', out:{ thruster:1 }, in:{ sourceBar:2, anctDevice:1, deepCoral:6, shipPlate:2 }, station:'pearlWork', time:180, needBp:'bpThruster' },
  { id:'r_pistol', name:'源能手枪', out:{ pistol:1 }, in:{ sourceBar:6, energyCrystal:3, anctDevice:3, ironpart:4 }, station:'pearlWork', time:300, needBp:'bpPistol' },
  { id:'r_bullet', name:'源能子弹×3', out:{ bullet:3 }, in:{ sourceOre:1, gunpowder:1, ironingot:1 }, station:'pearlWork', time:30, needBp:'bpBullet' },
  // 加工
  { id:'r_plank', name:'削木板', out:{ plank:2 }, in:{ wood:4 }, station:'none', time:30, text:'你用斧子把原木削成木板。' },
  { id:'r_pole', name:'削木杆', out:{ pole:1 }, in:{ branch:2 }, station:'none', time:15 },
  { id:'r_rope', name:'搓绳索', out:{ rope:1 }, in:{ vine:3 }, station:'none', time:15 },
  { id:'r_plank_iron', name:'精细削板', legacyPlank:true, out:{plank:3}, in:{wood:4}, station:'none', needTool:'axe', needToolTier:2, time:20 },
  { id:'r_plank_steel', name:'高效削板', legacyPlank:true, out:{plank:3}, in:{wood:4}, station:'none', needTool:'axe', needToolTier:3, time:20 },
  { id:'r_brick_bulk', name:'成批烧砖', out:{stonebrick:5}, in:{stone:4,clay:2}, station:'furn2', time:45 },
  { id:'r_brick', name:'烧石砖', out:{ stonebrick:2 }, in:{ stone:2, clay:1 }, station:'furn1', time:30 },
  { id:'r_tile', name:'烧瓦片', out:{ tile:2 }, in:{ clay:2 }, station:'furn1', time:30 },
  { id:'r_charcoal', name:'烧木炭', out:{ charcoal:1 }, in:{ wood:2 }, station:'furn1', time:30 },
  { id:'r_ironingot', name:'炼铁锭', out:{ ironingot:1 }, in:{ ironore:2, charcoal:1 }, station:'furn1', time:45 },
  { id:'r_steelingot', name:'炼钢锭', out:{ steelingot:1 }, in:{ ironingot:1, charcoal:1 }, station:'furn2', time:60 },
  { id:'r_blackingot', name:'炼玄铁锭', out:{ blackingot:1 }, in:{ blackiron:2, charcoal:1 }, station:'furn3', time:90 },
  { id:'r_mithrilingot', name:'炼秘银锭', out:{ mithrilingot:1 }, in:{ mithril:2, charcoal:1 }, station:'furn3', time:90 },
  { id:'r_goldingot', name:'熔炼金锭', out:{ goldIngot:1 }, in:{ goldore:8, charcoal:4 }, station:'furn2', time:120, fixedMats:true },
  { id:'r_nail', name:'打铁钉', out:{ nail:4 }, in:{ ironingot:1 }, station:'furn1', time:30 },
  { id:'r_ironpart', name:'打铁件', out:{ ironpart:1 }, in:{ ironingot:1 }, station:'work1', time:45 },
  { id:'r_claypot', name:'烧陶锅', out:{ claypot:1 }, in:{ clay:2 }, station:'furn1', time:30 },
  // 盐的用途规划（作者 2026-09-19）：鞣革要盐、熏肉要盐、肉汤要盐 —— 盐不再只服务腌肉/肉干
  { id:'r_leather', name:'鞣皮革', out:{ leather:1 }, in:{ hide:1 }, station:'tannery', time:30 },
  { id:'r_cloth', name:'纺布', out:{ cloth:1 }, in:{ fiber:4 }, station:'spin', time:45 },
  { id:'r_felt', name:'压毛毡', out:{ felt:1 }, in:{ wool:2 }, station:'spin', time:45 },
  { id:'r_canvas', name:'织帆布', out:{ canvas:1 }, in:{ cloth:2, resin:1 }, station:'loom', time:60 },
  { id:'r_silkcloth', name:'纺蛛丝', out:{ cloth:1 }, in:{ silk:2 }, station:'spin', time:40 },
  { id:'r_basket', name:'编竹篓', out:{ basket:1 }, in:{ bamboo:6, vine:2 }, station:'work1', time:45 },
  // 工具
  {id:'r_reedpack',name:'苇编背包',out:{reedPack:1},in:{thatch:12,vine:4},station:'none',time:30},
  {id:'r_leatherpack',name:'皮革背包',out:{leatherPack:1},in:{leather:6,rope:3},station:'work1',time:60},
  {id:'r_expeditionpack',name:'远行背包',out:{expeditionPack:1},in:{canvas:6,leather:4,ironpart:2},station:'work2',time:90},
  { id:'r_axestone', name:'石斧', out:{ axeStone:1 }, in:{ wood:2, flint:2 }, station:'none', time:20 },
  { id:'r_axestone_vine', name:'石斧·枝藤配方', out:{axeStone:1}, in:{branch:2,vine:1,flint:2}, station:'none', time:20 },
  { id:'r_axeiron', name:'铁斧', out:{ axeIron:1 }, in:{ ironingot:2, wood:2 }, station:'work1', time:40 },
  { id:'r_axesteel', name:'钢斧', out:{ axeSteel:1 }, in:{ steelingot:2, wood:2 }, station:'work2', time:50 },
  { id:'r_pickstone', name:'石镐', out:{ pickStone:1 }, in:{ wood:2, flint:2 }, station:'none', time:20 },
  { id:'r_pickiron', name:'铁镐', out:{ pickIron:1 }, in:{ ironingot:2, wood:2 }, station:'work1', time:40 },
  { id:'r_picksteel', name:'钢镐', out:{ pickSteel:1 }, in:{ steelingot:2, wood:2 }, station:'work2', time:50 },
  { id:'r_pickblack', name:'玄铁镐', out:{ pickBlack:1 }, in:{ blackingot:2, wood:2 }, station:'work3', time:60, needBp:'bpBlack' },
  { id:'r_knife', name:'石质匕首', out:{ knifeStone:1 }, in:{ wood:1, flint:1 }, station:'none', time:15 },
  { id:'r_irondagger', name:'铁匕首', out:{ ironDagger:1 }, in:{ ironingot:1, wood:1 }, station:'work1', time:40 },
  { id:'r_blackgreatsword', name:'玄铁大剑', out:{blackGreatSword:1}, in:{blackingot:8,steelingot:4,plank:3}, station:'work2', time:180, needBp:'bpBlack' },
  { id:'r_irongreatsword', name:'铁大剑', out:{ ironGreatSword:1 }, in:{ ironingot:5, wood:2 }, station:'work2', time:120 },
  { id:'r_hoe', name:'锄头', out:{ hoe:1 }, in:{ wood:2, stone:2 }, station:'none', time:20 },
  { id:'r_rod', name:'鱼竿', out:{ rod:1 }, in:{ bamboo:3, vine:2 }, station:'work1', time:15 },
    // 渔网（作者 2026-09-19：造价略微提高 6藤蔓+3木 → 8藤蔓+4木）
    { id:'r_net', name:'渔网', out:{ net:1 }, in:{ vine:8, wood:4 }, station:'work1', time:30 },
  { id:'r_trap', name:'陷阱', out:{ trap:1 }, in:{ wood:3, vine:3 }, station:'work1', time:20 },
  { id:'r_split', name:'劈柴', out:{ branch:4 }, in:{ wood:2 }, station:'none', time:10 },
  { id:'r_lantern', name:'提灯', out:{lantern:1}, in:{ironpart:2,wood:2,resin:2,cloth:1}, station:'work2', time:60, sortPriority:-20 },
  { id:'r_torch', name:'火把', out:{ torch:1 }, in:{ branch:2, resin:1 }, station:'none', time:10 },
  { id:'r_tinder', name:'火绒', out:{ tinder:1 }, in:{ flint:1, thatch:2 }, station:'none', time:10 },
  { id:'r_spyglass', name:'望远镜', out:{ spyglass:1 }, in:{ crystal:1, eaglefeather:1, wood:2 }, station:'work2', time:60 },
  // 武器
  { id:'r_club', name:'木棒', out:{ club:1 }, in:{ wood:2 }, station:'none', time:10 },
  { id:'r_spear', name:'石矛', out:{ spear:1 }, in:{ wood:1, flint:1 }, station:'none', time:20 },
  { id:'r_ironsword', name:'铁剑', out:{ ironSword:1 }, in:{ ironingot:2, wood:1 }, station:'work1', time:60 },
  { id:'r_steeldagger', name:'钢匕首', out:{ steelDagger:1 }, in:{ steelingot:2, leather:1 }, station:'work2', time:70 },
  { id:'r_blackdagger', name:'玄铁匕首', out:{ blackDagger:1 }, in:{ blackingot:2, mithrilingot:1, dragonbone:1 }, station:'work3', time:100, needBp:'bpBlack' },
  { id:'r_steelsword', name:'钢剑', out:{ steelSword:1 }, in:{ steelingot:2, wood:1 }, station:'work2', time:90 },
  { id:'r_blacksword', name:'玄铁剑', out:{ blackSword:1 }, in:{ blackingot:2, mithrilingot:1, dragonbone:1 }, station:'work3', time:120, needBp:'bpBlack' },
  { id:'r_bow', name:'猎弓', out:{ bow:1 }, in:{ bamboo:4, vine:2, sinew:1 }, station:'work1', time:60 },
  { id:'r_arrow', name:'箭矢×3', out:{ arrow:3 }, in:{ wood:1, flint:1 }, station:'none', time:15 },
  { id:'r_eaglearrow', name:'鹰羽箭', out:{ eagleArrow:1 }, in:{ arrow:1, eaglefeather:1 }, station:'work2', time:20 },
  // 防具衣物
  { id:'r_grassarmor', name:'草甲', out:{ grassArmor:1 }, in:{ thatch:6, vine:2 }, station:'none', time:30 },
  { id:'r_leatherarmor', name:'皮甲', out:{ leatherArmor:1 }, in:{ leather:3, vine:2 }, station:'work1', time:60 },
  { id:'r_ironarmor', name:'铁甲', out:{ ironArmor:1 }, in:{ ironingot:4 }, station:'work2', time:90 },
  { id:'r_blackarmor', name:'玄铁甲', out:{ blackArmor:1 }, in:{ blackingot:4, mithrilingot:1, dragonbone:1 }, station:'work3', time:120, needBp:'bpBlack' },
  { id:'r_grasscloth', name:'草衣', out:{ grassCloth:1 }, in:{ thatch:4 }, station:'tailor', time:20 },
  { id:'r_hempcloth', name:'麻衣', out:{ hempCloth:1 }, in:{ fiber:4 }, station:'tailor', time:20 },
  { id:'r_leathercloth', name:'皮衣', out:{ leatherCloth:1 }, in:{ leather:3 }, station:'tailor', time:40 },
  { id:'r_furcoat', name:'毛皮大衣', out:{ furCoat:1 }, in:{ hide:4, wool:4 }, station:'tailor', time:90 },
  // 食物
  // 烧雪水（作者 2026-09-25）：冬季专属水源。**2 积雪 + 1 木材 = 1 淡水**（15 分钟，不要陶罐）。
  // ⚠️ 作者 2026-09-25 二次调整："削弱一下雪，变成两个雪只能烧一份淡水"（原来 2 积雪 → 2 淡水）。
  //    现在比「取水」贵：取水 20 分钟 2~3 份，烧雪水 15 分钟 1 份 + 还要 1 木材。
  //    冬天取水被双重折扣压到每次 1 份，所以这条线仍然值得跑，只是不再比取水更划算。
  { id:'r_meltwater', name:'烧雪水', out:{ water:1 }, in:{ snow:2, wood:1 }, station:'fire', time:15 },
  { id:'r_roastfish', name:'烤鱼', out:{ roastFish:1 }, in:{ fish:1, wood:1 }, station:'fire', time:20 },
  { id:'r_roastmeat', name:'烤肉', out:{ roastMeat:1 }, in:{ meat:1, wood:1 }, station:'fire', time:20 },
  { id:'r_vegsoup', name:'野菜汤', out:{ vegSoup:1 }, in:{ wildveg:1, water:1 }, station:'fire', time:20, needItem:'claypot' },
  { id:'r_meatsoup', name:'肉汤', out:{ meatSoup:1 }, in:{ meat:1, water:1, wood:1, salt:1 }, station:'fire', time:25, needItem:'claypot' },
  // 蜂蜜水：五维全给，原料却只要蜂箱白给的蜂蜜 —— 加一份草药把它变成"药膳"（作者 2026-09-22 定案）
  { id:'r_honeywater', name:'蜂蜜水', out:{ honeyWater:1 }, in:{ honey:2, water:1, herb:1 }, station:'fire', time:15, needItem:'claypot' },
    { id:'r_smokedfish', name:'熏鱼', out:{ smokedFish:1 }, in:{ fish:1, branch:2 }, station:'smoke1', time:40 },
    { id:'r_smokedmeat', name:'熏肉', out:{ smokedMeat:1 }, in:{ meat:1, branch:2 }, station:'smoke1', time:40 },
  { id:'r_saltedmeat', name:'腌肉', out:{ saltedMeat:1 }, in:{ meat:1, salt:1 }, station:'fire', time:20 },
  { id:'r_jerky', name:'肉干', out:{ jerky:1 }, in:{ meat:1, salt:1, wood:1 }, station:'smoke2', time:60 },
  // 晾肉架：一次挂两份肉（作者 2026-09-18：一批只晾 1 份、效率太低 → 改成一次晾两个）；
  // 挂上去只花 30 分钟，然后要晾满 20 小时才能取（晾晒期间这副架子不能晾别的）。
  // ⚠️ 出肉率（作者 2026-09-19 校准）：**1 份肉只晾出 2 条肉干**，所以一批（肉×2）= 肉干×4。
  //    原来是 1 份肉出 3 条 = 90 饱食/肉，是烟熏炉「肉×1+盐+柴 → 肉干×1（30 饱食）」的整整 3 倍，
  //    而且不要盐不要柴；改成 2 条后是 60 饱食/肉（烟熏炉的 2 倍），20 小时的等待才对得上收益。
  // 晾肉干：不加盐的肉干撑不到 30 天。要盐之后，肉干才从"白嫖口粮"变成"拿到盐才解锁的远行干粮"
  { id:'r_rackmeat', name:'晾肉干', out:{ jerky:4 }, in:{ meat:2, salt:2 }, station:'rack', time:30, hang:1200 },
  { id:'r_shellamulet', name:'贝壳护符', out:{ shellAmulet:1 }, in:{ rope:1, flint:1 }, station:'work1', time:15 },
  { id:'r_beastfang', name:'兽牙吊坠', out:{ beastFang:1 }, in:{ tusk:1, rope:1 }, station:'work1', time:15 },
  { id:'r_pearlneck', name:'珍珠项链', out:{ pearlNeck:1 }, in:{ pearl:1, rope:1 }, station:'work1', time:20 },
  { id:'r_hornamulet', name:'牛角护符', out:{ hornAmulet:1 }, in:{ horn:2, rope:1, hide:1 }, station:'work1', time:25 },
  { id:'r_woodshield', name:'木盾', out:{ woodShield:1 }, in:{ plank:3, rope:2 }, station:'work2', time:45 },
  { id:'r_ironshield', name:'铁盾', out:{ ironShield:1 }, in:{ ironingot:2, woodShield:1 }, station:'work2', time:90 },
  { id:'r_steelshield', name:'钢盾', out:{ steelShield:1 }, in:{ steelingot:2, ironShield:1 }, station:'work2', time:180 },
  { id:'r_dragonbone', name:'提炼龙骨', out:{ dragonbone:1 }, in:{ fossil:2 }, station:'furn1', time:60 },
  { id:'r_vegfry', name:'爆炒野菜', out:{ vegFry:1 }, in:{ wildveg:2, salt:1 }, station:'stove', time:15 },
  { id:'r_meatstew', name:'炖肉', out:{ meatStew:1 }, in:{ meat:2, salt:1, wood:1 }, station:'stove', time:25 },
  // 作者 2026-09-23 点名加的三道菜：萝卜炖肉 / 面包 / 蛋糕
  // 造价刻意压在"种田有回报"上：萝卜 2 根就能把一份炖肉升级；面包/蛋糕吃小麦。
  { id:'r_carrotstew', name:'萝卜炖肉', out:{ carrotStew:1 }, in:{ meat:2, carrot:2, water:1, salt:1 }, station:'stove', time:30, needItem:'claypot', needBp:'bpStew' },
  // 作者 2026-09-25：小麦 → 面粉 → 面包/蛋糕（面粉是中间产物）。
  //   · 磨面粉放在**灶台**，和面包/蛋糕同一个工位 —— 玩家在同一格里就能看见整条链，
  //     不用为了磨粉再去做一件家具（研钵虽然更像"研磨"，但它的配方都归在「药品」页，放吃的不合适）。
  //   · 换算：小麦×3 → 面粉×2；面包 面粉×2（≡小麦×3，成本没变）；蛋糕 面粉×3（≈小麦 4.5，原来 4，略贵一点点）。
  { id:'r_flour', name:'面粉', out:{ flour:2 }, in:{ wheat:3 }, station:'stove', time:20 },
  { id:'r_mantou', name:'馒头', out:{ mantou:1 }, in:{ flour:1, water:1 }, station:'stove', needItem:'claypot', time:15 },
  { id:'r_bread', name:'面包', out:{ bread:2 }, in:{ flour:2, water:1, wood:1 }, station:'stove', time:30 },
  { id:'r_cake', name:'蛋糕', out:{ cake:1 }, in:{ flour:3, egg:3, honey:2 }, station:'stove', time:45, needItem:'claypot', needBp:'bpCake' },
  { id:'r_mushroomsoup', name:'蘑菇汤', out:{ mushroomSoup:1 }, in:{ mushroom:1, water:1, wood:1 }, station:'fire', time:20, needItem:'claypot' },
  // 药品
    { id:'r_herbpaste', name:'草药膏', out:{ herbPaste:1 }, in:{ herb:2, water:2 }, station:'mortar', time:30 },
  { id:'r_salve', name:'简易药膏', out:{ salve:1 }, in:{ herb:2 }, station:'none', time:10 },
    { id:'r_bandage', name:'止血绷带', out:{ bandage:1 }, in:{ cloth:2, herb:1 }, station:'work1', time:15 },
  { id:'r_antidote', name:'解毒剂', out:{ antidote:1 }, in:{ herb:2, snakegall:1 }, station:'mortar', time:30 },
  { id:'r_poisoncoat', name:'淬毒剂', out:{ poisonCoat:1 }, in:{ venom:1, resin:1 }, station:'mortar', time:20 },
  { id:'r_tea', name:'提神茶', out:{ tea:1 }, in:{ herb:1, honey:1, water:1 }, station:'pot', time:20, needItem:'claypot' },
  { id:'r_hay', name:'晒干草', out:{ hay:2 }, in:{ thatch:4 }, station:'none', time:15 },
  { id:'r_friedegg', name:'煎蛋', out:{ friedEgg:1 }, in:{ egg:1 }, station:'fire', time:15 },
  // 大煎蛋：往锅里倒了两份淡水，那 水+60 就该被看见 —— 加野菜和盐，让它成为"菜蛋饼"而不是纯蛋
  { id:'r_bigomelette', name:'大煎蛋', out:{ bigOmelette:1 }, in:{ egg:5, wildveg:2, salt:1, water:2, wood:1 }, station:'fire', time:25, needItem:'claypot' },
  // 超级大蛋：不该是一份早餐，该是一场宴席。加兽肉与野菜、要盐调味，天然变成中期料理（数值不动）
  { id:'r_superegg', name:'超级大蛋', out:{ superEgg:1 }, in:{ egg:12, wildveg:4, salt:2, water:3, wood:3 }, station:'stove', time:40, needItem:'claypot', needBp:'bpOmelette' },
  // 蓝牛：运动饮料要有电解质 —— 蜂蜜从 1 提到 2，不能靠蜂箱白嫖
  // （2026-09-22 二次修订已去掉盐，注释同步修正，别让后来人以为配方里还有盐）
  { id:'r_bluebull', name:'蓝牛', out:{ blueBull:1 }, in:{ water:2, herb:3, honey:2 }, station:'medPot', time:45 },
  { id:'r_zhanglaoji', name:'张老吉', out:{ zhangLaoJi:1 }, in:{ water:2, herb:2 }, station:'pot', time:20, needItem:'claypot' },
  { id:'r_lotuspill', name:'不死丹', out:{ lotusPill:1 }, in:{ snowlotus:3 }, station:'medPot', time:60, needBp:'bpLotus' },
  { id:'r_tidevital', name:'潮生丹', out:{ tideVitalPill:1 }, in:{ queenSilk:1, rareFishE:1, atlantisCore:1, water:2 }, station:'medPot', time:120, permLimit:5 },
  { id:'r_abyssbreath', name:'渊息丹', out:{ abyssBreathPill:1 }, in:{ sharkfin:1, rareFishC:1, atlantisCore:1, water:2 }, station:'medPot', time:120, permLimit:5 },
  // 特殊
  { id:'r_gunpowder', name:'火药', out:{ gunpowder:1 }, in:{ niter:2, sulfur:1, charcoal:1 }, station:'mortar', time:30, needBp:'bpGunpowder' },
  { id:'r_smoke', name:'简易烟雾弹', out:{ smokeBomb:1 }, in:{ sulfur:1, niter:1, branch:2 }, station:'work1', time:20 },
  { id:'r_supplybox', name:'打包补给箱', out:{ supplybox:1 }, in:{ smokedMeat:20, water:20 }, station:'work2', time:60 },
  // 神弓限时制造已结束；物品与存档保留，旧玩家仍可使用。
];

// ---------- 建筑 ----------
// ---------- 作物（生长天数 / 基础产量；具体收获见 harvest） ----------
const CROPS = {
  seedCarrot: { name:'萝卜', out:'carrot', days:3, min:2, max:3 },
  seedWheat:  { name:'小麦', out:'wheat',  days:3, min:3, max:4 },
  seedHerb:   { name:'药草', out:'herb',   days:3, min:2, max:3 },
};

// 建筑链：house/fire/storage/wall/watch/dock/farm；家具：furniture 列表
const BUILDING_CHAINS = {
  cellar: [
    { tier:0, name:'地窖', mats:{ stonebrick:30, plank:20, ironpart:8, clay:20 }, time:240, cap:20, desc:'能放 20 格吃的和喝的，腐坏速度只有平时的三分之一。存取不会让食物变新鲜。带上食之包，出门也能取。' },
  ],
  house: [
    { tier:0, name:'帐篷', mats:{ wood:4, branch:4, thatch:6 }, time:60, storage:30, rest:0.6, warm:0, slots:1, desc:'第一晚有个挡风的地方就好。传奇难度得自己搭。' },
    { tier:1, name:'草房', mats:{ plank:10, thatch:20, vine:6 }, time:240, storage:60, rest:0.8, warm:1, slots:2, desc:'铺着茅草顶的小屋，风雨不侵。' },
    { tier:2, name:'木屋', mats:{ plank:30, nail:15 }, time:480, storage:100, rest:1.0, warm:2, slots:4, desc:'结实的木屋，像个真正的家。' },
    { tier:3, name:'砖瓦房', mats:{ stonebrick:30, tile:20, nail:20 }, time:960, storage:150, rest:1.2, warm:3, slots:7, desc:'砖瓦房，全岛最体面的房子。' },
  ],
  fire: [
    { tier:0, name:'篝火', mats:{ wood:2, stone:3, flint:1 }, time:30, cook:1, warm:0, desc:'能烤肉、烤鱼，还能烧雪水。传奇难度得自己生火。' },
    // 火塘起要一份火绒（tinder）——把「火绒」这个原本没处用的物品接进生火链路。
    // 火绒是手工制作（燧石×1+茅草×2，station none），不卡工作台；旧档已建过火的不追缴。
    { tier:1, name:'火塘', mats:{ stonebrick:8, clay:4, tinder:1 }, time:120, cook:2, warm:1, desc:'天冷时，围着火塘能暖和些。' },
    { tier:2, name:'壁炉', mats:{ stonebrick:12, ironpart:2 }, time:240, cook:3, warm:2, desc:'比火塘更暖和。天热时不用担心屋里太烫。' },
  ],
  storage: [
    { tier:0, name:'储物箱', mats:{ wood:4, branch:4 }, time:45, cap:15, desc:'能放 15 格东西。传奇难度得自己做。' },
    { tier:1, name:'大木箱', mats:{ plank:6, nail:2 }, time:120, cap:40, desc:'有 40 格，木头和石料终于有地方放了。' },
    { tier:2, name:'储物棚', mats:{ plank:12, nail:6 }, time:240, cap:80, desc:'棚里能放 80 格东西，下雨也淋不着。' },
    { tier:3, name:'仓库', mats:{ plank:16, nail:8 }, time:360, cap:120, desc:'足足 120 格，留点地方放过冬的粮食吧。' },
  ],
  wall: [
    { tier:0, name:'无围墙', mats:{}, time:0, def:0, raid:0.15, desc:'营地毫无遮拦。' },
    { tier:1, name:'栅栏', mats:{ wood:20 }, time:60, def:10, raid:0.12, desc:'先围上一圈木栅栏，夜里野兽就没那么常来了。' },
    { tier:2, name:'木墙', mats:{ plank:30 }, time:180, def:30, raid:0.09, desc:'木墙比栅栏结实，夜里能睡得踏实些。' },
    { tier:3, name:'石墙', mats:{ stonebrick:40 }, time:480, def:80, raid:0.06, desc:'石墙，海盗来了也要掂量。' },
  ],
  watch: [
    { tier:0, name:'未建造', mats:{}, time:0, desc:'营地旁的小丘空着。' },
    { tier:1, name:'一级瞭望台', mats:{ pole:8, plank:8, vine:4 }, time:120, unlock:['grassland','desert','cave'], desc:'能望见草原、荒漠与山洞口。' },
    { tier:2, name:'二级瞭望台', mats:{ plank:16, nail:8, rope:2 }, time:240, unlock:['peak','sea','shore'], weather12:1, desc:'能望见山顶、海域与对岸岛影。' },
    { tier:3, name:'三级瞭望台', mats:{ stonebrick:16, ironpart:8, canvas:2, spyglass:1 }, time:480, unlock:['ruins'], weather24:1, info:1, desc:'能看清对岸的遗迹、全岛的动静和未来一天的天气。去对岸还得造好船。' },
  ],
  dock: [
    { tier:0, name:'未建造船坞', mats:{}, time:0, boat:'none', desc:'河边还没有码头。' },
    { tier:1, name:'船坞', mats:{ wood:10 }, time:60, boat:'none', desc:'河边的小码头。' },
    { tier:2, name:'木筏', mats:{ bamboo:20, vine:10, wood:10 }, time:120, boat:'raft', desc:'能划到近海的木筏。' },
    { tier:3, name:'小船', mats:{ plank:20, resin:4, canvas:2 }, time:240, boat:'boat', desc:'能渡海去对岸的小船。' },
    { tier:4, name:'大船', mats:{ plank:40, nail:20, canvas:4, shipwood:3 }, time:480, boat:'ship', desc:'载货量大的船。' },
    { tier:5, name:'远洋船', mats:{ plank:40, ironpart:10, canvas:4, dragonbone:1, shipwood:5 }, time:720, boat:'ocean', needBp:'bpShip', desc:'能跨越大海的远洋船。' },
  ],
  farm: [
    { tier:0, name:'苗床', mats:{}, time:0, plotLimit:3, desc:'可逐块开垦至三块田，畜牧位一个。' },
    { tier:1, name:'田垄', mats:{ wood:8, clay:4 }, time:120, plotLimit:4, desc:'修好田埂，可开第四块田，畜牧位增至两个。' },
    { tier:2, name:'水田', mats:{ clay:8, stone:8 }, time:240, plotLimit:5, desc:'引水入渠，可开第五块田，畜牧位增至三个。' },
  ],
};

// 家具（独立建造，占家具位）
const FURNITURE = [
  {id:'nightmareExtractor',name:'噩梦汲取仪',onlyDifficulty:'nightmare',station:'nightmareInfusion',mats:{plank:16,steelingot:12,mithrilingot:6,energyCrystal:4,anctDevice:4},time:360,desc:'集齐 30 份同阶魂魄，就能选一次强化。每阶能选两次，选定后不能改。'},
  {id:'soulSeparator',name:'解魂器',onlyDifficulty:'nightmare',station:'soul',mats:{wood:8,stone:6,ironpart:2},time:120,desc:'分解噩梦魂魄，获得物资；每份独立有20%概率获得1魂点、3%概率获得1星之点。'},
  // ⚠️ 作者 2026-09-21：原来的「工作台」拆成两条线——
  //   · 工具台（wb1/wb2/wb3，station 仍是 work1/2/3）：沿用旧 ID 语义，负责工具/武器原配方
  //   · 裁缝台（tailor，station='tailor'）：负责麻衣与适合的衣物配方；纺车/织布机职责保留
  { id:'wb1', name:'简易工具台', station:'work1', mats:{ plank:4, stone:4 }, time:60, desc:'敲敲打打的地方，做工具与武器。' },
  { id:'wb2', name:'精工工具台', station:'work2', mats:{ plank:8, ironpart:2 }, time:180, needPrev:'wb1', needCraft:2, desc:'能加工精细铁件。' },
  { id:'wb3', name:'高级工具坊', station:'work3', mats:{ ironpart:6, stonebrick:10 }, time:360, needPrev:'wb2', desc:'锻造顶级装备的工坊。' },
  // 裁缝台：成本刻意避开自身产物（不用 fiber/cloth），wood6+branch4+vine1（绳=藤蔓）即可，避免卡死
  { id:'tailor', name:'裁缝台', station:'tailor', mats:{ wood:6, branch:4, vine:1 }, time:90, desc:'缝制麻衣与各类衣物的地方。' },
  { id:'fr1', name:'简易熔炉', station:'furn1', mats:{ clay:6, stone:6 }, time:120, desc:'烧陶炼铁的小炉子。' },
  { id:'fr2', name:'砖熔炉', station:'furn2', mats:{ stonebrick:8, clay:4 }, time:180, needPrev:'fr1', desc:'温度更高，能炼钢。' },
  { id:'fr3', name:'高炉', station:'furn3', mats:{ stonebrick:12, ironpart:4 }, time:360, needPrev:'fr2', desc:'熔炼玄铁秘银的高炉。' },
  { id:'sm1', name:'烟熏炉', station:'smoke1', mats:{ stone:6, wood:4 }, time:60, desc:'熏鱼保鲜七日，熏肉保鲜十四日。' },
  { id:'sm2', name:'熏制房', station:'smoke2', mats:{ stonebrick:8, ironpart:2 }, time:180, needPrev:'sm1', desc:'批量熏制，能做肉干。' },
  // ⚠️ sleepH 统一 8 小时（作者 2026-09-15）：床的好坏体现在"体力恢复比例 rest"和"精神恢复 spirit"上，
  //    不再让好床睡得更短（以前 8/7/6/5，玩家会觉得"买了好床反而睡得更少"）。
  // ⚠️ 作者 2026-09-21：初期草床/木床/软床的体力恢复下调约 20~22%（原 0.7/0.9/1.0），
  //    保持"无床 < 草床 < 木床 < 软床 < 大床"的清晰递增；最高的「大床」属后期，维持 1.2 不削弱。
  // 作者 2026-09-23 反馈："希望有方法增加体力上限，比如做高级床，每级+5体力上限"
  // → stamCap 就是该床提供的**体力上限加成**（取当前拥有里最高的那张，不叠加）
  { id:'bed1', name:'草床', rest:0.58, sleepH:8, spirit:6, stamCap:5,  mats:{ thatch:10, wood:4 }, time:30, desc:'草铺的床。体力上限 +5。' },
  { id:'bed2', name:'木床', rest:0.9, sleepH:8, spirit:7, stamCap:10, mats:{ plank:4, cloth:2 }, time:60, needPrev:'bed1', desc:'木床睡得踏实。体力上限 +10。' },
  { id:'bed3', name:'软床', rest:1.0, sleepH:8, spirit:9, stamCap:15, mats:{ wool:4, felt:2, plank:4 }, time:120, needPrev:'bed2', desc:'铺着毛毡的软床。体力上限 +15。' },
  { id:'bed4', name:'大床', rest:1.2, sleepH:8, spirit:10, stamCap:20, mats:{ wool:6, felt:3, plank:6 }, time:180, needPrev:'bed3', desc:'宽敞的大床。体力上限 +20。' },
  { id:'stove', name:'灶台', station:'stove', mats:{ stone:8, clay:4 }, time:60, desc:'能同时煮两锅。' },
  { id:'rack', name:'晾肉架', station:'rack', mats:{ wood:6, vine:2 }, time:30, desc:'风干肉条。' },
  { id:'tannery', name:'制革架', station:'tannery', mats:{ wood:4, stone:4 }, time:30, desc:'把兽皮鞣成皮革。' },
  { id:'spin', name:'纺车', station:'spin', mats:{ wood:6, bamboo:4 }, time:60, desc:'纺线织布。' },
  { id:'loom', name:'织布机', station:'loom', mats:{ wood:8, ironpart:2 }, time:120, needPrev:'spin', desc:'织出结实的布匹。' },
  { id:'mortar', name:'研钵', station:'mortar', mats:{ stone:2 }, time:15, desc:'研磨药材。' },
  { id:'medPot', name:'药炉', station:'medPot', mats:{ clay:4, stone:4 }, time:60, needPrev:'mortar', desc:'炼制丹药。' },
  // 水壶系（储水）——家具，但**不占家具位**（在既有家具上加装的次级工位）
  { id:'tank', name:'水壶', mats:{ clay:6 }, time:60, desc:'有了水壶，口渴值消耗减少 20%。不占家具位。' },
  { id:'rainfilter', name:'滤雨器', mats:{ clay:8, stonebrick:4, charcoal:2 }, time:120, needPrev:'tank', desc:'给水壶装上滤网，口渴值仍少消耗 20%。下雨能接 2～4 份淡水，最多存 20 份。回营地取水，不占家具位。' },
  { id:'shelf', name:'书架', mats:{ plank:30, leather:10, ironpart:6 }, time:240, desc:'从制造、采集、战斗里选一项。每次获得这项经验时，有一半机会翻倍。随时能换。' },
  { id:'flag', name:'信号旗', mats:{ wood:4, cloth:2 }, time:30, desc:'升旗后烧 5 份木材发信号，老潮明天靠岸。赶上风雨，船期会推迟两天。' },
  { id:'signpost', name:'路标', travelBonus:0.1, mats:{ wood:4 }, time:30, desc:'赶路时间-10%。' },
  { id:'grindstone', name:'磨刀石', station:'grind', mats:{ stone:4, flint:1 }, time:40, desc:'在这儿磨刀，也能修补武器。', grind:1 },
  { id:'coop', name:'鸡舍', mats:{ wood:10, vine:4 }, time:60, farmOnly:1, desc:'占 1 个农田畜牧位。能养 3 只鸡，扩建两次能养 5 只。小鸡喂满 5 天就长大。母鸡每天吃 1 份小麦，下 1 个蛋。产蛋 20～30 天后寿终，留下 1 份兽肉。' },
  { id:'pen', name:'羊圈', mats:{ wood:12, vine:6 }, time:90, farmOnly:1, desc:'占 1 个农田畜牧位，能养 3 只羊。每只每天吃 1 份干草，产 1 份羊毛。喂养 40～60 天后寿终，留下 3 份兽肉。' },
  // 养蜂人专属：每天清晨自动产 1 份蜂蜜（走 newDay 的 dailyItems 通用机制）；占 1 个家具位
  { id:'beehive', name:'蜂箱', mats:{ wood:8, thatch:6 }, time:90, onlyIdentity:'beekeeper', desc:'养蜂人每天清早能收 1 份蜂蜜。蜂箱能攒 12 份，占 1 个家具位。' },
  { id:'treadmill', name:'跑步机', mats:{ ironingot:10, ironpart:8, plank:10, leather:4 }, time:360, onlyIdentity:'trainer', desc:'健身教练专属。每天可选一种器材锻炼 6 小时；跑步最多 16 次，前 6 次生命上限各 +5，之后各 +2。占 1 个家具位。' },
  { id:'dumbbell', name:'哑铃架', mats:{ ironingot:8, ironpart:6, stonebrick:8, leather:3 }, time:300, onlyIdentity:'trainer', desc:'健身教练专属。每天可选一种器材锻炼 6 小时；举重最多 16 次，前 6 次攻击各 +0.5，之后各 +0.2。占 1 个家具位。' },
];

// 亚特兰蒂斯 · 礁石栖息地专属家具（独立家具位，与第一章互不干扰）
const ATLANTIS_FURNITURE = [
  {id:'seaStorage1',name:'海底储物箱',station:'seaStorage',mats:{deepCoral:4,stonebrick:2},time:45,capacity:20,desc:'能放 20 格东西，只能在礁石栖息地存取。'},
  {id:'seaStorage2',name:'加固海底储物箱',station:'seaStorage',mats:{deepCoral:6,sourceBar:2,pearlGranule:4},time:90,capacity:40,upgradeFrom:'seaStorage1',desc:'海底储物箱从 20 格扩到 40 格。箱里的东西都在，不多占家具位。'},
  { id:'pearlWork', name:'珠光工作台', station:'pearlWork', mats:{ deepCoral:8, pearlGranule:10 }, time:120, desc:'制造潜水与源质装备。' },
  { id:'sourceForge', name:'源质熔炉', station:'sourceForge', mats:{ sourceOre:10, stonebrick:8 }, time:180, desc:'把源矿精炼成源质锭。' },
  { id:'repairBench', name:'修补台', station:'repair', mats:{ deepCoral:4, stonebrick:2 }, time:60, desc:'潜水服或氧气罩磨损了，带上海底的材料来修。', repairDive:1 },
];

// 礁石栖息地可点击热点
const ATLANTIS_HOTSPOTS = [
  { id:'camp',   x:34, y:50, glyph:'➤', label:'礁石营地 · 建造' },
  { id:'warehouse', x:77, y:51, glyph:'➤', label:'海底储物箱' },
  { id:'repair', x:53, y:80, glyph:'✚', label:'修补台' },
  { id:'stone',  x:50, y:48, glyph:'◈', label:'传送石 · 回孤岛', needFlag:'ended_C' },
];
// 礁石栖息地家具对位（建造后在该坐标显示贴图）
const ATLANTIS_BUILD_POS = {
  seaStorage1: { x:77, y:54 },
  seaStorage2: { x:77, y:54 },
  pearlWork:   { x:28, y:69 },
  sourceForge: { x:52, y:60 },
  repairBench: { x:53, y:83 },
};
// 亚特兰蒂斯大地图上的区域箭头（点箭头消耗时间移动）
const ATLANTIS_MAP_ARROWS = {
  habitat:     { x:78, y:22, label:'礁石栖息地' },
  city:        { x:50, y:35, label:'沉没之城' },
  coral:       { x:30, y:56, label:'珊瑚生长带' },
  shipwreck:   { x:15, y:45, label:'沉船墓地' },
  coralForest: { x:68, y:52, label:'珊瑚森林' },
  pearlCave:   { x:38, y:20, label:'珍珠洞窟' },
  trench:      { x:87, y:52, label:'海沟' },
  abyss:       { x:90, y:80, label:'深渊裂谷' },
  sanctum:     { x:50, y:80, label:'深水圣殿' },
  home:        { x:8,  y:20, label:'↑ 返回孤岛' },
};
// 全彩地图重新绘制了地标，只调整画面热点；航行耗时继续使用上方原坐标。
const ATLANTIS_MAP_ARROWS_COLOR = {
  habitat:     { x:92, y:30, label:'礁石栖息地' },
  city:        { x:50, y:43, label:'沉没之城' },
  coral:       { x:36, y:23, label:'珊瑚生长带' },
  shipwreck:   { x:14, y:33, label:'沉船墓地' },
  coralForest: { x:17, y:76, label:'珊瑚森林' },
  pearlCave:   { x:55, y:18, label:'珍珠洞窟' },
  trench:      { x:81, y:52, label:'海沟' },
  abyss:       { x:91, y:78, label:'深渊裂谷' },
  sanctum:     { x:51, y:83, label:'深水圣殿' },
  home:        { x:8,  y:12, label:'↑ 返回孤岛' },
};

// 深海区（要摸黑/开灯才敢走的海底区域）：在这些区域附近游动，40% 会被海底怪物拦截
// 注意：不包含 礁石栖息地（安全营地）、沉没之城、珊瑚生长带（较浅）
const ATLANTIS_SWIM_ENCOUNTERS = {
  coralForest:{ chance:0.25, enemies:[['deepGuard',0.5],['tentacle',0.5]] },
  pearlCave:{ chance:0.25, enemies:[['deepGuard',0.5],['tentacle',0.5]] },
  shipwreck:{ chance:0.25, enemies:[['deepGuard',0.5],['tentacle',0.5]] },
  trench:{ chance:0.35, enemies:[['deepGuard',0.25],['tentacle',0.45],['mechGuard',0.3]] },
  abyss:{ chance:0.45, enemies:[['tentacle',0.4],['mechGuard',0.6]] },
  sanctum:{ chance:0.45, enemies:[['tentacle',0.4],['mechGuard',0.6]] },
};

// ---------- 敌人 ----------
// traits: charge首回合×2 / poison / flee高逃跑 / pack成群 / enrage狂暴 / evade高闪避 /
//         first先手 / water水中不可防御 / summon召唤 / gun火枪
//         金属武器走通用伤害公式。旧 ironImmune 会额外放大高攻击武器的优势，已移除。
const ENEMIES = {
  nightmare1:{id:'nightmare1',name:'梦魇·窃影',img:'assets/img/enemies/nightmare1.webp',nightmare:1,hp:28,atk:7,def:1,spd:9,traits:['dread'],drops:[{id:'nightmareSoul',qty:'1-4',ch:1}],desc:'它伏在你的影子里，却比影子多出一张脸。'},
  nightmare2:{id:'nightmare2',name:'梦魇·枯行',img:'assets/img/enemies/nightmare2.webp',nightmare:2,hp:48,atk:10,def:2,spd:10,traits:['dread'],drops:[{id:'nightmareSoul',qty:'1-4',ch:1}],desc:'细长的脚踩过落叶，声音却从你的耳后响起。'},
  nightmare3:{id:'nightmare3',name:'梦魇·缠骸',img:'assets/img/enemies/nightmare3.webp',nightmare:3,hp:75,atk:13,def:4,spd:11,traits:['dread','enrage'],drops:[{id:'nightmareSoul2',qty:'1-4',ch:1}],desc:'骨架间的空洞里，另一副骨架正在缓慢爬动。'},
  nightmare4:{id:'nightmare4',name:'梦魇·空面',img:'assets/img/enemies/nightmare4.webp',nightmare:4,hp:110,atk:16,def:5,spd:12,traits:['dread','nightStun'],drops:[{id:'nightmareSoul2',qty:'1-4',ch:1}],desc:'你看不见它的脸，却知道它一直在看你。'},
  nightmare5:{id:'nightmare5',name:'梦魇·百目',img:'assets/img/enemies/nightmare5.webp',nightmare:5,hp:160,atk:20,def:7,spd:13,traits:['dread','enrage'],drops:[{id:'nightmareSoul3',qty:'1-4',ch:1}],desc:'每只眼睛里，都映着一个尚未发生的死亡。'},
  nightmare6:{id:'nightmare6',name:'梦魇·裂渊',img:'assets/img/enemies/nightmare6.webp',nightmare:6,hp:225,atk:24,def:9,spd:14,traits:['dread','nightStun'],drops:[{id:'nightmareSoul3',qty:'1-4',ch:1}],desc:'裂口深处没有尽头。连风吹过它时，也会停下来。'},
  nightmareBoss:{id:'nightmareBoss',name:'噩梦之源',img:'assets/img/enemies/nightmare7.webp',nightmare:7,boss:1,hp:580,atk:29,def:12,spd:13,traits:['nightSplit','dread','nightStun'],drops:[{id:'nightmareSoul',qty:'1-4',ch:1}],desc:'王座上的东西睁开了眼睛。离远些，或用盾挡住恐吓和晕眩。脚下有红纹时，赶紧躲开。'},

  boar: { id:'boar',  name:'野猪', img:'assets/img/enemies/boar.png', hp:30, atk:8, def:2, spd:8, traits:['charge'], drops:[{ id:'meat', qty:'1-2', ch:0.7 },{ id:'hide', qty:1, ch:0.5 },{ id:'tusk', qty:1, ch:0.4 },{ id:'sinew', qty:1, ch:0.3 }], desc:'一头鬃毛竖起的野猪，獠牙对着你。' },
  goat: { id:'goat',  name:'岩羊', img:'assets/img/enemies/goat.png', hp:26, atk:8, def:2, spd:12, traits:['charge'], drops:[{ id:'meat', qty:'1-2', ch:0.7 },{ id:'hide', qty:1, ch:0.5 },{ id:'horn', qty:1, ch:0.35 }], desc:'长着一对厚重弯角的岩羊，站在峭壁上打量你。' },
  eagle: { id:'eagle', name:'雪羽鹰', img:'assets/img/enemies/eagle.png', elite:1, hp:50, atk:16, def:5, spd:14, traits:['first','evade'], drops:[{ id:'eaglefeather', qty:'1-2', ch:0.7 },{ id:'meat', qty:1, ch:0.4 }], desc:'一只翼展惊人的雪羽鹰，尖啸着守着这片矿脉。' },
  snake: { id:'snake',  name:'毒蛇', img:'assets/img/enemies/snake.png', hp:18, atk:6, def:1, spd:12, traits:['poison'], drops:[{ id:'snakegall', qty:1, ch:0.6 }], desc:'一条盘起的毒蛇，吐着信子。' },
  rabbit: { id:'rabbit',  name:'野兔', img:'assets/img/enemies/rabbit.png', hp:10, atk:2, def:0, spd:16, traits:['flee'], drops:[{ id:'meat', qty:1, ch:0.8 },{ id:'hide', qty:1, ch:0.3 }], desc:'一只受惊的野兔。' },
  wolf: { id:'wolf',  name:'狼', img:'assets/img/enemies/wolf.png', hp:45, atk:12, def:3, spd:14, traits:['pack'], drops:[{ id:'hide', qty:'1-2', ch:0.7 },{ id:'meat', qty:1, ch:0.6 },{ id:'sinew', qty:1, ch:0.5 }], desc:'灰狼伏低身子，喉咙里滚着低吼。' },
  ox: { id:'ox',  name:'野牛', img:'assets/img/enemies/ox.png', hp:70, atk:16, def:5, spd:10, traits:['enrage'], drops:[{ id:'meat', qty:'2-3', ch:0.9 },{ id:'hide', qty:2, ch:0.8 },{ id:'horn', qty:1, ch:0.4 }], desc:'一头野牛刨着蹄子，随时要冲过来。' },
  scorpion:{ id:'scorpion', name:'沙蝎', img:'assets/img/enemies/scorpion.png', hp:25, atk:10, def:2, spd:12, traits:['poison'], drops:[{ id:'venom', qty:1, ch:0.5 }], desc:'一只尾针高举的沙蝎。' },
  boneguard:{ id:'boneguard', name:'白骨守卫', img:'assets/img/enemies/boneguard.png', hp:60, atk:14, def:5, spd:8, traits:[], nightBuff:1, drops:[{ id:'fossil', qty:1, ch:0.5 },{ id:'dragonbone', qty:1, ch:0.15 },{ id:'coin', qty:1, ch:0.05 }], desc:'一具持刀的白骨缓缓转身，眼窝里两点幽火。' },
  bats: { id:'bats',  name:'蝙蝠群', img:'assets/img/enemies/bats.png', hp:15, atk:6, def:1, spd:16, traits:['evade'], drops:[{ id:'niter', qty:'1-2', ch:0.7 }], desc:'黑压压的蝙蝠群向你扑来。' },
  spider: { id:'spider',  name:'巨型蜘蛛', img:'assets/img/enemies/spider.png', hp:55, atk:13, def:3, spd:10, traits:['poison'], drops:[{ id:'silk', qty:'1-2', ch:0.7 },{ id:'venom', qty:1, ch:0.3 }], desc:'一只磨盘大的蜘蛛从洞顶落下。' },
  // minDay：前 30 天不会出现（玩家反馈"洞穴熊有点强"）——路上拦路、洞里狩猎都按这个门槛过滤
  cavebear:{ id:'cavebear', name:'洞穴熊', img:'assets/img/enemies/cavebear.png', hp:120, atk:20, def:7, spd:8, traits:['enrage'], minDay:30, drops:[{ id:'hide', qty:2, ch:0.9 },{ id:'meat', qty:3, ch:0.9 }], desc:'冬眠被惊醒的巨熊，站起时几乎顶到洞顶。' },
  leopard:{ id:'leopard', name:'雪豹', img:'assets/img/enemies/leopard.png', hp:90, atk:18, def:6, spd:18, traits:['first'], drops:[{ id:'hide', qty:2, ch:0.8 },{ id:'meat', qty:2, ch:0.7 }], desc:'雪豹在岩石间移动，像一道白色的影子。' },
  shark: { id:'shark',  name:'鲨鱼', img:'assets/img/enemies/shark.png', hp:100, atk:18, def:5, spd:14, traits:['water'], drops:[{ id:'sharkfin', qty:1, ch:0.6 },{ id:'meat', qty:2, ch:0.8 },{ id:'pearl', qty:1, ch:0.24 }], desc:'背鳍划开水面，绕着你打转。' },
  pirate: { id:'pirate',  name:'海盗', img:'assets/img/enemies/pirate.png', hp:60, atk:14, def:4, spd:12, traits:['pack'], drops:[{ id:'coin', qty:'1-3', ch:0.5 },{ id:'rope', qty:1, ch:0.5 },{ id:'gunpowder', qty:1, ch:0.3 }], desc:'几个持刀的海盗狞笑着围上来。' },
  guard: { id:'guard',  name:'遗迹守卫', img:'assets/img/enemies/guard.png', hp:120, atk:20, def:8, spd:6, traits:[], drops:[{ id:'coin', qty:'2-5', ch:0.7 },{ id:'crystal', qty:1, ch:0.5 }], desc:'石像发出沉闷的轰鸣，挡住了去路。' },
  wolfKing:{ id:'wolfKing', name:'狼王', img:'assets/img/boss_wolf.png', boss:1, hp:130, atk:22, def:8, spd:16, traits:['summon'], drops:[{ id:'wolfkingpelt', qty:1, ch:1 },{ id:'hide', qty:3, ch:1 }], desc:'狼王站在山丘上，目光比月亮还冷。' },
  spiderQueen:{ id:'spiderQueen', name:'蜘蛛女王', img:'assets/img/boss_spider.png', boss:1, hp:160, atk:22, def:7, spd:10, traits:['summon','poison'], drops:[{ id:'queenSilk', qty:1, ch:1 },{ id:'silk', qty:3, ch:1 }], desc:'蛛网中央，蜘蛛女王缓缓睁开八只眼睛。' },
  // 海盗头目：作者 2026-09-22 —— 金币 20→**12**、图纸概率 0.12→**0.08**（这个点位每天可刷，原数值刷烂了经济）
  pirateBoss:{ id:'pirateBoss', name:'海盗头目', img:'assets/img/boss_pirate.png', boss:1, hp:180, atk:26, def:9, spd:14, traits:['gun'], drops:[{ id:'coin', qty:12, ch:1 },{ id:'bpGunpowder', qty:1, ch:0.5 },{ id:'bpDive', qty:1, ch:0.08 },{ id:'bpShip', qty:1, ch:0.08 },{ id:'bpBlack', qty:1, ch:0.08 },{ id:'brokenPistol', qty:1, ch:0.35 }], desc:'独眼海盗头目举起火枪，狞笑着瞄准你。' },
  slateGuard:{ id:'slateGuard', name:'石板守卫', img:'assets/img/enemies/slateguard.png', boss:1, hp:170, atk:24, def:9, spd:7, traits:['stoneGuard'], drops:[{ id:'slate', qty:1, ch:1 },{ id:'coin', qty:12, ch:1 }], desc:'一尊通灵的石碑守卫镇守着石板：石甲把一部分伤害弹回给你，石躯符文闪烁。' },
  slateGuard2:{ id:'slateGuard2', name:'石板守卫', img:'assets/img/enemies/slateguard.png', elite:1, noDex:1, hp:150, atk:22, def:9, spd:7, traits:['stoneGuard'], drops:[{ id:'coin', qty:'4-8', ch:1 },{ id:'crystal', qty:1, ch:0.5 }], desc:'又一尊从碑前站起的石像守卫，守着山上的雪线。它不持石板，但石甲的符文照样反弹伤害。' },
  // 海底远程精英（作者 2026-09-19）：攻击距离 20，玩家近战要贴到它身边才打得着；它只在中层黑暗（照明 ≥2）出没。
  // 经验固定 +5（比普通怪高、比首领低）。
  atlSentry:{ id:'atlSentry', name:'深海哨兵', img:'assets/img/enemies/mechGuard.png', elite:1, exp:5, range:20,
    hp:110, atk:21, def:8, spd:9, traits:['pierce'], drops:[{ id:'anctDevice', qty:1, ch:0.30 },{ id:'energyCrystal', qty:1, ch:0.35 }],
    desc:'悬在暗水里的机械哨兵，枪口始终对着你——它会在你靠近之前先开火。' },
  deepGuard:{ id:'deepGuard', name:'深海卫兵', img:'assets/img/enemies/deepGuard.png', hp:70, atk:16, def:6, spd:9, traits:[], drops:[{ id:'sourceOre', qty:1, ch:0.6 },{ id:'deepCoral', qty:1, ch:0.4 }], desc:'手持远古长矛的深海卫兵，眼灯幽蓝。' },
  tentacle:{ id:'tentacle', name:'触手哨兵', img:'assets/img/enemies/tentacle.png', hp:55, atk:14, def:4, spd:12, traits:['pack'], packAlways:1, drops:[{ id:'pearlGranule', qty:'1-2', ch:0.7 }], desc:'从深暗中伸出的触手哨兵，一下一下地收缩——而且从来不单独出现。' },
  mechGuard:{ id:'mechGuard', name:'机械守卫', img:'assets/img/enemies/mechGuard.png', hp:120, atk:20, def:8, spd:7, traits:[], drops:[{ id:'anctDevice', qty:1, ch:0.5 },{ id:'sourceBar', qty:1, ch:0.3 }], desc:'远古机械守卫，在尘埃中缓缓苏醒。' },
  lampEel:{ id:'lampEel', name:'斑鳃鳗', img:'assets/img/enemies/lamp-eel.webp', backdrop:'assets/img/story/refuge-after.webp', storyOnly:true, hp:58, atk:15, def:4, spd:8, traits:[], drops:[], desc:'白纹贴着鳃一明一灭。它循着灯柱下的白光追上了石桥。' },
  westgateCrab:{ id:'westgateCrab', name:'背闸巨蟹', img:'assets/img/enemies/westgate-crab.webp', boss:1, hp:150, atk:20, def:9, spd:8, traits:[], drops:[{ id:'anctDevice', qty:1, ch:1 },{ id:'deepCoral', qty:2, ch:1 }], desc:'铆在背上的旧闸环随它呼吸起伏。大钳要合拢时，先离开它盯住的那一列。' },
  sunkenKing:{ id:'sunkenKing', name:'沉没之王', img:'assets/img/boss_sunken.png', boss:1, hp:220, atk:28, def:10, spd:11, traits:['summon','pierce'], drops:[{ id:'sourceArmor', qty:1, ch:1 },{ id:'anctDevice', qty:3, ch:1 }], desc:'下令抽取护罩源能的国王。他召来旧日卫兵，出手能穿透防护。' },
};

// 采集遇袭怪表（按场景当地怪；低危用野兔缓和，采石场为岩羊）
const AMBUSH_MONSTERS = { forest:['boar'], bamboo:['snake'], river:['rabbit'], farm:['rabbit'], quarry:['goat'], cave:['bats','spider'], desert:['scorpion'], grassland:['ox'], peak:['leopard'] };

// ---------- 老潮商船 ----------
const LAOCHAO = {
  sell: [ // 他卖
    { id:'wood', base:8, from:1 },
    { id:'hay', base:8, from:3 },
    { id:'salt', base:20, from:1 }, { id:'ironingot', base:60, from:1 },
    { id:'seedCarrot', base:15, from:1 }, { id:'seedWheat', base:20, from:5 }, { id:'seedHerb', base:30, from:5 },
    { id:'cloth', base:35, from:7 }, { id:'canvas', base:90, from:12 }, { id:'felt', base:30, from:7 },
    { id:'nail', base:15, from:5 }, { id:'ironpart', base:70, from:7 },
    { id:'steelingot', base:150, from:15 }, { id:'gunpowder', base:80, from:10 },
    { id:'blackingot', base:400, from:20 },
    { id:'bpLotus', base:200, from:20, kind:'bp' },
  ],
  buy: [ // 他收
    { id:'smokedFish', base:15 }, { id:'smokedMeat', base:30 }, { id:'roastFish', base:8 },
    { id:'hide', base:15, winter:1.5 }, { id:'jerky', base:40 }, { id:'wool', base:10 },
    { id:'pearl', base:200 }, { id:'sharkfin', base:180 }, { id:'honey', base:35 },
    { id:'tusk', base:25 }, { id:'horn', base:30 },
  ],
  commissions: [
    { id:'c1', name:'熏鱼订单', need:{ smokedFish:20 }, reward:{ ironingot:5, beibi:50 }, from:5, text:'老潮要 20 条熏鱼，运去对岸卖。' },
    { id:'c2', name:'兽皮订单', need:{ hide:10 }, reward:{ steelingot:2, beibi:80, fame:0.5 }, from:8, text:'对岸的裁缝要 10 张兽皮。' },
    { id:'c3', name:'珍珠委托', need:{ pearl:3 }, reward:{ coin:10, beibi:50, fame:0.5 }, from:14, text:'盐镇有人出高价收 3 颗珍珠。' },
    { id:'c4', name:'剿灭海盗', type:'kill', target:'pirateBoss', reward:{ coin:30, steelingot:3, fame:0.5 }, from:20, text:'头目每五天出一次海。那天可以直接上船找他。要是提前开始追踪，在近海赶路时也有机会撞见他。' },
    { id:'c5', name:'古生物收藏', need:{ fossil:3 }, reward:{ coin:20, blackingot:2, fame:0.5 }, from:22, text:'对岸的学者想收 3 块骨化石做研究。别拿成了哨站石板。' },
  ],
};

// 季度委托：每季从候选里稳定随机出一份，同一轮四季结束后才可再做。
const SEASONAL_COMMISSIONS = {
  '春': [
    { id:'s_spring_wood', name:'春修木料', need:{ wood:15, branch:15 }, reward:{ coin:8, fame:0.5 }, text:'盐镇修船，急需一批新伐木料。' },
    { id:'s_spring_food', name:'春季野味', need:{ berry:12, fish:8 }, reward:{ beibi:50, fame:0.5 }, text:'春市要摆一桌岛上的新鲜野味。' },
  ],
  '夏': [
    { id:'s_summer_hide', name:'夏日皮革', need:{ hide:6, bamboo:12 }, reward:{ coin:12, fame:0.5 }, text:'裁缝要做一批遮阳棚和皮具。' },
    { id:'s_summer_fish', name:'盛夏鱼获', need:{ fish:16, salt:4 }, reward:{ beibi:80, fame:0.5 }, text:'炎热天气里，鱼商想收鱼和盐作为腌鱼原料。' },
  ],
  '秋': [
    { id:'s_autumn_grain', name:'秋收粮食', need:{ wheat:18, mushroom:8 }, reward:{ coin:15, fame:0.5 }, text:'镇上的粮仓要补足入冬的口粮。' },
    { id:'s_autumn_cake', name:'秋市甜点', need:{ cake:3 }, reward:{ beibi:270, fame:0.5 }, text:'秋市需要新烤的蛋糕，赏钱比日常回收丰厚。' },
    { id:'s_autumn_honey', name:'秋日甜酿', need:{ honey:6, carrot:12 }, reward:{ beibi:90, fame:0.5 }, text:'酒馆收些蜂蜜和秋菜。' },
  ],
  '冬': [
    { id:'s_winter_smoke', name:'寒冬熏鱼', need:{ smokedFish:12, wool:6 }, reward:{ coin:20, fame:0.5 }, text:'冬季船队需要耐放的粮食和保暖羊毛。' },
    { id:'s_winter_cloth', name:'冬衣备料', need:{ felt:8, smokedMeat:8 }, reward:{ beibi:100, fame:0.5 }, text:'镇上裁缝与守夜人要备过冬物资。' },
  ],
};

// 盐镇集市
const TOWN = {
  grocer: { name:'杂货商', needFame:0, sell:[
      { id:'salt', base:20 }, { id:'seedCarrot', base:15 }, { id:'seedWheat', base:20 }, { id:'seedHerb', base:30 },
      { id:'cloth', base:35 }, { id:'felt', base:30 }, { id:'nail', base:15 }, { id:'rope', base:8 },
      { id:'hay', base:6, from:5 }, { id:'chick', base:80, from:10 },
      { id:'wheat', base:8, from:3 },
      { id:'arrow', base:24, from:3 }, { id:'eagleArrow', base:95, from:20 },
    ], buy:[ { id:'fish', base:5 }, { id:'carrot', base:5 }, { id:'wheat', base:4 }, { id:'honey', base:35 }, { id:'snakegall', base:18 }, { id:'salt', base:15 }, { id:'silk', base:18 } ] },
  smith: { name:'铁匠', needFame:1, sell:[
      { id:'steelingot', base:150 }, { id:'blackingot', base:400 }, { id:'ironSword', base:200 },
      { id:'steelSword', base:400 }, { id:'ironArmor', base:350 },
    ], buy:[ { id:'ironore', base:15 }, { id:'charcoal', base:10 }, { id:'goldore', base:55 }, { id:'goldIngot', base:650 } ] },
  informant:{ id:'informant', name:'情报贩子', needFame:2, sell:[
      { id:'seachart', base:150, currency:'coin' }, { id:'bpShip', base:500, currency:'beibi', kind:'bp' },
      { id:'bpDive', base:400, currency:'beibi', kind:'bp' },
    ], buy:[ { id:'pearl', base:220 }, { id:'anctDevice', base:120 }, { id:'sourceOre', base:40 }, { id:'sourceBar', base:260 }, { id:'tideSteel', base:180 } ] },
  // 作者 2026-09-24：对岸新增「美食家」，卖三道进阶料理的食谱（声望 3 解锁）。
  // 拿到食谱前这三道菜在制造栏里**完全不显示**（见 renderCraft 的 needBp 过滤）。
  gourmet: { name:'美食家', needFame:3, sell:[
      { id:'honey', base:120 },
      { id:'bpStew', base:260, kind:'bp' }, { id:'bpOmelette', base:320, kind:'bp' }, { id:'bpCake', base:360, kind:'bp' },
    ], buy:[ { id:'carrotStew', base:28 }, { id:'cake', base:50 }, { id:'superEgg', base:130 }, { id:'roastFish', base:8 }, { id:'meatStew', base:22 } ] },
};

// 黑市（沉船湾 · 独眼）
const BLACKMARKET = {
  sell: [ { id:'gunpowder', base:120 }, { id:'antidote', base:40 }, { id:'niter', base:35 }, { id:'sulfur', base:35 }, { id:'bpBlack', base:400, kind:'bp' } ],
  buy: [ { id:'venom', base:60 }, { id:'silk', base:20 }, { id:'queenSilk', base:500 } ],
};

// ---------- 事件 ----------
const STORY_EVENTS = [
  { day:5, id:'e_laochao', text:'一条小船靠了岸。船上的老头朝你招手。「叫我老潮就行！早上六点开摊，晚上十点我就走。」', scene:'camp', once:1 },
  { day:7, id:'e_wolfraid', text:'营地边有一串新鲜的狼爪印，一直延伸到火堆旁。', scene:'camp', once:1 },
  { day:10, id:'e_caveTip', text:'想起船上老水手说过的话。「山洞里有铁矿。要挖就赶早，天黑前一定得出来。」', scene:'camp', once:1 },
  { day:15, id:'e_storm', text:'一场风暴横扫海岸。风停之后，沉船湾的方向露出更多残骸。', scene:'camp', once:1 },
  { day:20, id:'e_pirate', text:'盐镇贴了悬赏。海盗头目今天在近海，下回露面得再等五天。', scene:'camp', once:1 },
  { day:45, id:'e_winter', text:'明天就入冬了。趁河面还没结冰，再去打一趟水吧。', scene:'camp', once:1 },
  { day:60, id:'e_newyear', text:'又到新年了。我翻到日记第一页，上面还沾着刚上岸那天的沙。', scene:'camp', once:0 },
];

// 随机事件：scene 触发，带选择
const RANDOM_EVENTS = [
  { id:'re_hive', scene:'forest', w:10, text:'树洞里嗡声大作，一群野蜂迎面扑来！', choices:[
      { label:'抢蜂蜜', items:{ honey:1 }, dmg:8, status:'poison' },
      { label:'抱头逃跑', time:10 },
  ]},
  { id:'re_rockfall', scene:'quarry', w:12, text:'头顶传来碎石的响动，崖壁似乎要塌！', choices:[
      { label:'躲开', time:10 },
      { label:'赌一把冲过去', dmg:12, items:{ ironore:1 }, chance:0.5 },
  ]},
  { id:'re_flood', scene:'river', w:10, cond:{ rain:1 }, text:'上游涨水，漂流物比平时多。', choices:[
      { label:'翻找漂流物', items:{ wood:2 }, chance:0.7, time:10 },
      { label:'远离河岸', noop:1 },
  ]},
  { id:'re_migration', scene:'grassland', w:10, text:'草原那头扬起一大片尘土，成群的野兽正往这边跑。', choices:[
      { label:'趁机捡漏', items:{ hide:2, meat:2 }, chance:0.6, dmg:15 },
      { label:'远远观望', spirit:-3 },
  ]},
  { id:'re_sandstorm', scene:'desert', w:12, text:'天际黄沙翻涌，沙暴来了！', choices:[
      { label:'找沙丘避风', time:20 },
      { label:'顶着沙暴前进', dmg:10, items:{ fossil:1 }, chance:0.4, time:30 },
  ]},
  { id:'re_remains', scene:'desert', w:8, once:1, text:'你发现一具白骨，旁边有个破包裹。', choices:[
      { label:'搜刮包裹', items:{ coin:3 }, chance:0.5, dmg:8 },
      { label:'合十离开', spirit:2 },
  ]},
  { id:'re_remains2', scene:'cave', w:8, once:1, text:'洞深处靠墙坐着一具矿工的骸骨。', choices:[
      { label:'翻找遗物', items:{ coin:2 }, chance:0.5, dmg:8 },
      { label:'不打扰他', spirit:2 },
  ]},
  { id:'re_leak', scene:'camp', w:8, cond:{ rain:1, houseBelow:2 }, text:'雨下大了，屋顶开始漏雨。', choices:[
      { label:'补一补', items:{}, time:20, need:{ thatch:2 }, text2:'你用茅草堵住漏处。' },
      { label:'熬过去', spirit:-5 },
  ]},
  { id:'re_wind', scene:'peak', w:12, text:'山顶的风突然转猛，站都站不稳。', choices:[
      { label:'贴着岩壁走', time:15 },
      { label:'顶风前进', dmg:8, items:{ blackiron:1 }, chance:0.3, time:25 },
  ]},
  { id:'re_shark', scene:'sea', w:10, cond:{ zone:'sea' }, text:'水面下掠过一道巨大的黑影。', choices:[
      { label:'收网快撤', time:10 },
      { label:'跟它搏一搏', fight:'shark' },
  ]},
  { id:'re_pirates', scene:'sea', w:8, cond:{ zone:'sea', day:20 }, text:'一艘黑帆船横在了前头。甲板上那个人，你在盐镇的悬赏画像上见过。是海盗头目！', choices:[
      { label:'调头逃跑', time:30 },
      { label:'迎战', fight:'pirateBoss' },
  ]},
  // ⚠️ 送神物的奇遇：作者 2026-09-19 要求"获得概率减半" → 出现权重砍半（4→2、5→2.5）
  // 石龛的三件神物由 triggerShrine 动态生成，亚特兰蒂斯之种不在石龛奖池。
  { id:'re_shrine', scene:'cave', w:2, once:1, text:'你拨开洞壁上的藤蔓，发现一座发着微光的石龛，里面供着三件神物。', choices:[] },
];

// ---------- 天气 / 季节 ----------
const WEATHER = {
  sun:  { name:'晴', glyph:'☀', eff:1.0 },
  cloud:{ id:'cloud', name:'阴', glyph:'☁', eff:0.9 },
  rain: { name:'雨', glyph:'☂', eff:0.7 },
  fog:  { name:'雾', glyph:'≋', eff:1.0, travelMul:1.5 },
  storm:{ id:'storm', name:'雷暴', glyph:'⚡', eff:0.5, block:['quarry','peak','sea'] },
  snow: { name:'雪', glyph:'❄', eff:0.6 },
};
const SEASONS = [
  { name:'春', days:[1,15], gatherMul:1.1, desc:'万物复苏，采集+10%。' },
    { name:'夏', days:[16,30], thirstMul:1.3, heat:1, desc:'酷热，口渴加剧、海产丰富；穿太厚的衣服会中暑。' },
  { name:'秋', days:[31,45], desc:'天高气爽，远征的最佳季节。' },
  { name:'冬', days:[46,60], gatherMul:0.6, cold:1, desc:'严寒，野外需保暖，兽皮行情上涨。' },
];

// ---------- 限时活动：神弓（26.9.15 - 26.9.30） ----------
// 活动结束后按 DIVINE_BOW_EVENT.removeAfter 的清单把"制作相关"摘掉即可；
// 已经做出来的神弓、以及存在邮箱里的那把【不受影响】，会保留（含剩余耐久）。
const DIVINE_BOW_EVENT = { from: '26.9.15', to: '26.9.30', label: '限时制作 26.9.15-26.9.30' };

// ---------- 地图箭头（全景图百分比坐标，按最新成图构图校准） ----------
const MAP_ARROWS = {
  peak:     { x:25, y:14, label:'山顶' },   // 对准山峰上部；下移到 14% 是为了矮屏（手机横屏可视高度只有 378px）也能完整看到标签，不被顶边切
  cave:     { x:26, y:32, label:'山洞' },
  forest:   { x:42, y:44, label:'树林' },
  bamboo:   { x:19, y:66, label:'竹林' },   // 原来 x=7 太贴左边缘；右移到竹丛主体，并上抬一点和「采石场」错开
                                            // ⚠️ 别小于 19：热点标签左边也要放得下（x=15 时最左也滑不到、标签被裁）
  quarry:   { x:30, y:84, label:'采石场' },
  desert:   { x:60, y:44, label:'荒漠' },
  grassland:{ x:78, y:44, label:'草地' },
  river:    { x:34, y:60, label:'河畔' },
  camp:     { x:48, y:88, label:'营地' },
  farm:     { x:62, y:88, label:'耕地' },
  sea:      { x:82, y:64, label:'海域' },   // 原来 x=90 太贴右边缘：热点标签左右各占约 110px，x=90 时在最右也滑不到、
                                            // 标签必被裁掉（实测 2340 宽屏下差 85px）。挪到 82 让它完整可见。
  shore:    { x:76, y:30, label:'对岸' },
};

// ---------- 营地场景可点击热点（建造后才会显现；needBuild/needFurn 控制显隐；与建筑中心对齐） ----------
const CAMP_HOTSPOTS = [
  { id:'camp', x:43, y:28, glyph:'➤', label:'营地建造' },
  { id:'room', x:28, y:61, glyph:'◈', label:'进屋', needBuild:'house', lvl:0 },
  { id:'sleep', x:28, y:61, glyph:'☾', label:'睡觉' },
  { id:'honey', x:46, y:46, glyph:'⬡', label:'蜂箱 · 收蜜', needFurn:['beehive'] },
  { id:'warehouse',  x:66, y:55, glyph:'➤', label:'仓库', needBuild:'storage', lvl:0 },
  { id:'cellar', x:79, y:68, glyph:'▣', label:'地窖', needBuild:'cellar', lvl:0 },
  { id:'fire', x:49, y:74, glyph:'➤', label:'篝火 · 烹饪', needBuild:'fire', lvl:0 },   // 烹饪区位于营地内部，入口通道留空
  { id:'atlantis', x:80, y:28, glyph:'◈', label:'传送石 · 亚克兰蒂斯', needFlag:'ended_C' },
];

// 营地场景铺地上的建筑精灵位置（% 坐标，均为中心；宽度按背景宽度百分比）
const CAMP_BUILD_POS = {
  // ⚠️ y 越大表示越靠画面下方（越近），渲染时会按 y 排叠放次序 —— 见 ui.js renderCampBuildings
  // 住处与蜂箱在左侧，仓库在右后方，烹饪区向内移，前方入口留空。
  house:[28,52], hive:[46,42], fire:[49,64], store:[66,47], cellar:[79,72], wall:[50,74], dock:[87,26], farm:[68,80],
};

// ---------- 各场景可点击热点（point = 对应交互点 id，直接点击图片触发） ----------
const SCENE_HOTSPOTS = {
  forest: [
    { x:16, y:72, point:'forest_deadwood', label:'捡枯木' },
    { x:21, y:44, point:'forest_tree',   label:'砍伐' },   // 右移：别被左侧日志栏压住
    { x:30, y:38, point:'forest_hive',   label:'蜂巢' },
    { x:62, y:52, point:'forest_vine',   label:'藤蔓' },
    { x:74, y:76, point:'forest_mushroom', label:'蘑菇' },
    { x:50, y:82, point:'forest_herb',   label:'草药' },
    // 作者 2026-09-19：兽径挪到「草药」和「蘑菇」中间，三个采集点看着成一条线
    { x:62, y:79, point:'forest_hunt',   label:'兽径' },
    { x:28, y:64, point:'forest_resin',  label:'割脂' },
    { x:40, y:74, point:'forest_berry',  label:'野莓' },
  ],
  bamboo: [
    {x:80,y:72,point:'bamboo_mushroom',label:'蘑菇'},
    // 作者 2026-09-19：砍竹/剖竹再右移一点，彻底躲开左侧日志栏
    { x:26, y:50, point:'bamboo_cut',    label:'砍竹' },
    { x:34, y:38, point:'bamboo_fiber',  label:'剖竹' },
    { x:36, y:74, point:'bamboo_shoot',  label:'竹笋' },
    // 竹影深处：挪进底图那大片最暗的竹林里（按底图亮度算出来的最暗区中心 ≈ x66 / y50）
    { x:66, y:50, point:'bamboo_deep',   label:'竹影深处' },
  ],
  quarry: [
    { x:50, y:62, point:'quarry_stone',  label:'石堆' },
    { x:72, y:54, point:'quarry_flint',  label:'燧石层' },
    { x:80, y:62, point:'quarry_ironShallow', label:'铁矿露头' },
    { x:64, y:38, point:'quarry_deep',   label:'深层矿脉' },
    { x:22, y:72, point:'quarry_clay',   label:'黏土堆' },   // 右移：别被左侧日志栏压住
    { x:82, y:32, point:'quarry_pit',    label:'废矿坑' },
  ],
  desert: [
    { x:32, y:70, point:'desert_niter',  label:'硝石' },
    { x:56, y:66, point:'desert_sulfur', label:'硫磺' },
    { x:78, y:55, point:'desert_cactus', label:'仙人掌' },
    { x:46, y:82, point:'desert_fossil', label:'化石层' },
    { x:23, y:76, point:'desert_remains', label:'遗骸' },   // 右移：别被左侧日志栏压住
    { x:66, y:42, point:'desert_guard',  label:'白骨守卫' },
  ],
  river: [
    {x:80, y:75, point:'river_mushroom',label:'蘑菇'},
    { x:46, y:49, point:'river_water', label:'取水' },
    { x:32, y:60, point:'river_snow',  label:'采雪' },   // 冬日河岸上覆雪的踏石，避开流水和渔网
    { x:59, y:52, point:'river_fish',  label:'垂钓' },
    { x:83, y:39, point:'river_net',   label:'撒网' },
    { x:16, y:42, point:'river_reeds', label:'芦苇丛' },
    { x:19, y:59, point:'river_clay',  label:'黏土滩' },   // 右移：别被左侧日志栏压住
    { x:22, y:77, point:'river_drift', label:'漂流物' },   // 右移：别被左侧日志栏压住
    { x:72, y:63, point:'river_stones', label:'找石头' },
  ],
  farm: [
    { x:64, y:44, point:'farm_veg', label:'野菜' },
    { x:43, y:51, point:'farm_plant', label:'苗床' },
    { id:'till', x:20, y:39, label:'开垦新田' },
    { id:'ranch', x:86, y:27, label:'农场管理' },
  ],
  grassland: [
    {x:79, y:74, point:'grass_mushroom',label:'蘑菇'},
    { x:80, y:53, point:'grass_wool',  label:'剪羊毛' },
    { x:47, y:46, point:'grass_hunt',  label:'狩猎' },
    { x:16, y:75, point:'grass_herb',  label:'草药' },
    { x:77, y:28, point:'grass_horse', label:'野马' },
    { x:33, y:62, point:'grass_trap',  label:'布陷阱' },
    { x:60, y:69, point:'grass_hay',   label:'干草' },
    { x:16, y:53, point:'grass_wolfden', label:'狼穴' },   // 右移：别被左侧日志栏压住
  ],
  cave: [
    { x:16, y:43, point:'cave_iron',   label:'洞壁铁矿' },
    { x:49, y:25, point:'cave_bats',   label:'蝙蝠粪' },
    { x:71, y:41, point:'cave_moss',   label:'发光苔藓' },
    { x:24, y:67, point:'cave_deep',   label:'深处矿脉' },
    { x:84, y:62, point:'cave_queen',  label:'蛛巢' },
    { x:53, y:56, point:'cave_guard',  label:'黑暗兽吼' },
    { x:33, y:44, point:'cave_slate',  label:'遗迹石板' },
  ],
  peak: [
    { x:56, y:66, point:'peak_blackiron', label:'玄铁矿' },
    { x:66, y:74, point:'peak_mithril',   label:'秘银矿' },
    { x:30, y:56, point:'peak_lotus',     label:'雪莲' },
    { x:62, y:42, point:'peak_eagle',     label:'鹰巢' },
    { x:45, y:28, point:'peak_altar',     label:'祭坛' },
    { x:23, y:62, point:'peak_hunt',      label:'雪线兽迹' },   // 右移：别被左侧日志栏压住
    { x:19, y:40, point:'peak_slate',     label:'石碑残迹' },   // 右移：别被左侧日志栏压住
  ],
};

// ---------- 结局 ----------
// online 码由服务器全服单次核验；其他通用码沿用本地账号去重。
// 奖励定义同时供历史待领邮件迁移使用，不作为 online 码的发奖依据。
const REDEEM_CODES = {
  'LAOBANDAQI': { online:true, soul:10000, adCoins:1000 },
  'GANXIEPINGJIA': { retired:true, soul:300, adCoins:30 },
  'XIEXIELAOBAN': { online:true, item:'divineSuperPack', qty:1 },
  'SHIYAN': { online:true, adCoins:100 },
  'SHENJIA2026': { retired:true, item:'divineArmor', qty:1 },
  'SHENGONG2026': { retired:true, item:'divineBow', qty:1 },  // 神弓：每个账号一次，先投递到邮箱
  // 已下架，仅保留旧邮件回执迁移所需的奖励定义。
  'GUOQING2026': { retired:true, mails:[{ soul:200 }, { item:'namecard', qty:1 }] },
  'GUYU2026': { soul: 50 },
  // 群礼与 Tap 1.19 线上邮件共用一个公开回执，离线领过后互导存档也只计一次。
  'DEMO30': { adCoins: 30, receipt: 'remote:00000000000000000000000000000000' },
  'QQ1014679931': { item: 'namecard', qty: 1 },
  'NEICEWANJIA': { retired:true, soul: 300 },   // 内部秘密码：300魂点（不展示在活动页）
  'HAPPY1': { item: 'namecard', qty: 1 },
  'HAPPY2': { soul: 80 },
  'CORE4': { retired:true, item: 'deepCore', qty: 4 },   // 神殿核心补偿：受"守卫怪顶掉一次性点位"影响的玩家，可领 4 块深殿核心
  // 送礼用的码（只在代码里，不写进活动页/公告，玩家不会自己看到）
  'HAPPY9': { retired:true, relic: 'vampire' },        // 吸血宝石
  'HAPPY8': { retired:true, relic: 'dodge' },          // 闪避护符
  'HAPPY7': { retired:true, relic: 'satchel' },        // 食之包
  'HAPPY6': { retired:true, relic: 'bloodvest' },      // 血色背心
  'HAPPY5': { retired:true, relic: 'atlantisSeed' },   // 亚特兰蒂斯之种
  'RESOURCE1': { retired:true, item: 'coin', qty: 10 },   // 10 枚古金币
  'SHIBAN': { retired:true, item: 'slate', qty: 1 },      // 石板补给：石板×1（救济码，不写公告）
};

// ---------- 内置更新公告（会以邮件形式发到游戏里）----------
// ---------- 全流程攻略（主页右上角「攻略」按钮）----------
// ⚠️ 作者要求写明"版本每天变化，仅供参考" —— 数值/配方/门槛每个版本都可能动，
//    所以顶部那句免责声明必须保留，改攻略时也要顺手核对里面的数字。
const GUIDE_NOTE = '找不到下一步？从上面的目录选一章。配方看制作页，物品和怪物看图鉴。';
const GUIDE = [
  {
    "title": "基础知识",
    "enTitle": "Basic Knowledge",
    "steps": [
      "先翻翻背包。点开一样东西就能看它有什么用，吃东西、上药也在这里。",
      "去河畔取水，沿路找点吃的。生鱼、生肉吃了容易反胃，带回篝火烤熟再吃。",
      "准备石斧、石镐，出门砍木头、采石头。回营地先搭个工具台，再添张床，晚上就能歇得好些。",
      "点帐篷进去休息。东西背不动就放进仓库。夜里总有野兽闯进来，就给营地围一道墙。",
      "拿地窖里的东西，点开物品，选「取出」。想丢弃就长按物品，选好数量后还要再确认一次。",
      "背包里也能长按丢弃。想看一件东西有什么用，去「菜单 → 图鉴」查一查。",
      "想一次多做几份？长按「制作」选数量。买东西、卖东西时也能这样选。",
      "装备食之包后，长按它的卡面，选好先吃什么、先喝什么。舍不得吃的，放进禁食清单。",
      "遇到野兽，看它身上的图标。点剑出手，点绿色箭头靠近。想学新招，去「装备 → 技能」。",
      "进度会自动保存。想换设备，去「菜单 → 备份·读档」导出一份备份。"
    ],
    "enSteps": [
      "Start with your pack. Open an item to see what it does. You can eat or use medicine there, too.",
      "Collect water at the river and look for food along the way. Raw fish and meat can make you sick. Cook them over the campfire.",
      "Make a stone axe and pickaxe, then gather wood and stone. Build a workbench back at camp. A bed will help you get more rest at night.",
      "Rest in your shelter. Leave heavy supplies in storage. If animals keep getting in at night, put a wall around the camp.",
      "To take an item from the cellar, tap it and choose Withdraw. Hold it to discard. Pick a quantity, then confirm once more.",
      "You can also hold an item in your pack to discard it. Look up items in Menu → Codex.",
      "Hold Craft to choose how many to make. The same works for Buy and Sell.",
      "Equip the Food Satchel, then hold its card to choose preferred food and drinks. Put anything you want to save on the exclusion list.",
      "Use the icons over the animal. The sword attacks and the green arrow moves you closer. Learn new moves under Equipment → Skills.",
      "Progress saves automatically. To switch devices, export a copy under Menu → Backup & load."
    ]
  },
  {
    "title": "背包、装备与仓库",
    "enTitle": "Inventory and Storage",
    "steps": [
      "背包、装备、制作可以从上面的页签来回切换。想找药，点背包左边的「药品」。",
      "轻点物品看详情，长按选丢弃数量。换装备时，点要换的位置，再选新装备。",
      "左边是背包，右边是仓库。上下滑动或点箭头翻页。轻点搬一份，长按后左右拖动选数量，松开再确认。",
      "在「自动存入」里勾选物品，回营地就会自动入库。想现在就存，选「保存并立即存入」。仓库装不下的还在背包里。",
      "在营地做东西，仓库里的材料也能用。出了门就只能用随身的。背得太重，赶路会多耗体力。"
    ],
    "enSteps": [
      "Use the tabs to switch between your pack, equipment and crafting. Need a remedy? Choose Medicine on the left of the pack.",
      "Tap an item for details. Hold it to choose how many to discard. To change gear, tap a slot and pick a replacement.",
      "Your pack is on the left and storage is on the right. Swipe up or down or tap an arrow to turn the page. Tap to move one. Hold and drag sideways for more, then release and confirm.",
      "Choose items under Auto-store to put them away whenever you return. Pick Save and store now to do it right away. Anything that doesn’t fit stays in your pack.",
      "At camp you can craft and build with supplies in local storage. Away from camp you only have what you brought. Traveling overloaded costs extra stamina."
    ]
  },
  {
    "title": "制作与批量操作",
    "enTitle": "Crafting and quantities",
    "steps": [
      "先选工位和分类，再看配方旁边还缺什么。想造船，去营地的船坞。4 份木材能削 2 块木板，要 30 分钟。换上铁斧或钢斧，20 分钟能削 3 块。",
      "高炉图纸可以收藏，造高炉用不着。先建砖熔炉，备好 12 块石砖和 4 个铁件。别忘了看制造等级，给高炉留个家具位。",
      "轻点「制作」做一份，长按选次数。晾肉架一次只能挂一批，先收下肉干，再挂下一批。",
      "买卖和兑换时，轻点交易一份，长按选数量。能买多少，还得看商人剩多少货。",
      "长按食之包。优先食物、优先饮料、禁食清单各能选 3 种，再点一下就能取消。优先的吃完了，会换别的吃。禁食的东西不会碰。",
      "潮生丹和渊息丹能做的数量有限，吃几次都行。用药前看清楚，补生命、养健康和提高上限是三回事。",
      "平时用的是你装备的工具。打开设置里的「自动取用工具」，就会优先用等级最高的那件，不占工具栏。只有在营地才能借仓库里的工具。",
      "装备食之包后，每过一小时，饱食或水分低于 50 就会各补一份。它能从背包、当地仓库和岛上的地窖取用食物。岛上和海底的仓库各用各的。"
    ],
    "enSteps": [
      "Choose a station and category to see what’s missing. Build boats at the camp dock. Four wood make 2 planks in 30 minutes. Equip an iron or steel axe to make 3 in 20 minutes.",
      "The blast furnace plan is a collectible. You can build without it. Start with a brick furnace, 12 stone bricks and 4 iron fittings. Check your crafting level and leave a furniture slot free.",
      "Tap Craft to make one batch. Hold to choose a quantity. Collect your jerky before hanging a new batch on the rack.",
      "Tap to buy, sell or exchange one. Hold to choose a quantity. The merchant can only sell what’s in stock.",
      "Hold the Food Satchel. Choose up to 3 favorites each for food and drinks, and up to 3 exclusions. Tap again to remove one. When favorites run out, the satchel chooses alternatives but never uses excluded items.",
      "You can only craft so many Vitality Pills and Deep Breath Pills, but there’s no limit on doses. Restoring HP, improving health and raising a maximum are different effects.",
      "Normally you use equipped tools. Turn on automatic tool selection in Settings to use the highest tier available without filling a slot. Only at camp can you borrow tools from storage.",
      "Once an hour the equipped Food Satchel uses one portion for each meter below 50, hunger or thirst. It draws from your pack, local storage and the island cellar. Island and underwater storage are separate."
    ]
  },
  {
    "title": "战斗、走位与撤离",
    "enTitle": "Fighting, movement and retreat",
    "steps": [
      "想打哪只，就点它身上的剑或射击图标。绿色箭头表示还够不着，点一下会花这回合靠近。",
      "看右边的棋盘，选亮起的格子移动。近战得贴近打，用弓要带箭，用枪要带子弹。",
      "看清敌人下一招要打哪儿，提前躲开。装了盾牌，可以在「战技」里选「防御」。要逃跑，先退到棋盘底下的绿色撤离区，再试着撤离。",
      "横扫要用双手重武器。第一回合就能打到敌人时，横扫可以抢先出手，首领战除外。重击和必中要先学会才能用。",
      "每场战斗最多用两次道具。顶栏可以开关自动战斗、切换速度。生命低于 25 时自动战斗会停，接下来由你决定。"
    ],
    "enSteps": [
      "Use the sword or shot icon on the enemy you want to hit. A green arrow means you’re out of reach. It spends the turn closing in.",
      "Move to a highlighted tile on the board. Get close for a melee hit. Bring arrows for a bow and bullets for a gun.",
      "Watch where the next blow will land and step clear. With a shield equipped, choose Defend under Skills. To flee, reach the green strip at the bottom of the board and try to withdraw.",
      "Sweep needs a heavy two-handed weapon. Against regular enemies it strikes first if you’re in reach on turn one. Learn Heavy Strike and Sure Hit before using them.",
      "You can use items twice per battle. Switch auto combat and speed in the top bar. Auto combat stops below 25 HP so you can take over."
    ]
  },
  {
    "title": "技能升级与成长",
    "enTitle": "Skills and Progression",
    "steps": [
      "打开「装备 → 技能」。想学哪一门，就先做哪一门的事。采集、制造、战斗的经验各算各的。",
      "主干每升一级，选一项加强。比如升级战斗，可以从攻击、防御、会心率里挑一项。",
      "点开想学的招式，看看要先学什么。两招只能选一招时，先看清各自适合什么武器。",
      "「刀刀暴击」也会有普通一击。一级多 20 个百分点会心率，升到二级一共多 30 个百分点。",
      "想换个练法，可以从技能树末端往回遗忘，拿回一部分经验。如果还有别的招式要用到它，先遗忘后学的那招。"
    ],
    "enSteps": [
      "Open Equipment → Skills. Gathering, crafting and combat each earn their own experience. Practice what you want to improve.",
      "Choose one bonus per core level. In combat, for example, pick attack, defense or critical chance.",
      "Open a skill to check its prerequisites. If two are mutually exclusive, check which weapon suits each one before choosing.",
      "Critical Strikes still allows ordinary hits. It adds 20 percentage points to critical chance at level 1 and 30 in total at level 2.",
      "To change your build, work backward from the tips of the tree. Forgetting a skill returns some experience. Remove any skills that depend on it first."
    ]
  },
  {
    "title": "探索与照明等级",
    "enTitle": "Exploration and Light",
    "steps": [
      "打开地图，选好要去的地方。到了以后，点一下就能采集。拿不准要带什么？长按采集点，先看工具、耗时、体力和今天还能采几次。看一眼不花体力。",
      "看不到想去的地方，就回营地把瞭望台再升一级。洞里和山顶有守卫，带上趁手的武器。",
      "遇到灰色的地点，点一下看原因。可能是今天已经采完了，也可能要换把更好的工具。",
      "火把只能照亮近处。越往深处走，需要的灯越亮。去深水圣殿前，先备好防水强光潜水手电。",
      "在精工工具台做盏提灯，装进工具栏。陆地上赶路、采集时，遇袭几率减半，每用满一小时耗 1 点耐久。海上和海底用不了，守在原地的敌人也躲不过。",
      "出门前先吃饱喝足，修好工具，给背包腾点地方。去山顶记得带厚衣服。"
    ],
    "enSteps": [
      "Pick a destination on the map. Tap a resource to gather it. Hold for a free preview of the tool, time, stamina, base yield and uses left today.",
      "Upgrade the watchtower at camp to see farther. Bring a weapon before heading into the cave or up the mountain.",
      "Select a dimmed spot to see why it’s unavailable. You may have taken all you can today or need a better tool.",
      "A torch only lights the way so far. Check the light requirement and bring a high-power dive light to the Deep Temple.",
      "Make a lantern at the advanced workbench and equip it in a tool slot. It halves ambush chances when traveling or gathering on land. Each hour of use costs 1 durability. It does not work at sea, underwater or against fixed guards.",
      "Eat, drink and repair your tools before leaving. Make room in your pack. Take warm clothes for the summit."
    ]
  },
  {
    "title": "海底探索流程",
    "enTitle": "Underwater Exploration",
    "steps": [
      "到了礁石栖息地，先看看今天的潮汐。每天有一处地方，头一回采集能多拿一些。",
      "想下海，有两条路。去盐镇酒馆买海图，或是在山顶祭坛完成仪式，开启传送石。走哪条路都得先穿好潜水服。",
      "坐船去「海域 → 沉船湾」，找「远方的海沟」。氧气罩放背包或工具栏都行。用「亚特兰蒂斯之种」代替的话，记得把它装进神物栏。",
      "把常用的材料留在礁石栖息地。海底有自己的仓库、工坊和修补台，在这里拿不到岛上仓库里的东西。",
      "淡水快喝完了？去珊瑚生长带找「旧淡化罐」，每天能翻找 3 次。",
      "珊瑚生长带、海沟、沉船墓地和深渊裂谷各有一块深殿核心。每块都有守卫，出发前先把灯和武器备好。",
      "集齐四块深殿核心，带上防水强光潜水手电，去深水圣殿找守护者祭坛。沉没之王就在里面。"
    ],
    "enSteps": [
      "At the reef habitat, check today’s tide. Each day one gathering spot yields a bonus on your first visit.",
      "There are two ways down. Buy a chart at the Salt Town tavern or finish the summit ritual and activate the teleport stone. Both require a diving suit.",
      "Sail to Open Sea → Shipwreck Bay and choose the distant trench. Carry an oxygen mask in your pack or tools. To use the Seed of Atlantis instead, equip it in a relic slot.",
      "Keep supplies at the reef habitat. Build storage, a workshop and a repair bench here. Your island stocks are out of reach underwater.",
      "Low on water? Search the old desalination tank in the coral beds up to 3 times a day.",
      "There’s a Temple Core in each of the coral beds, trench, Shipwreck Cemetery and abyssal rift. Bring a light and a weapon to get past the guards.",
      "Bring all four Temple Cores and a high-power dive light to the guardian altar in the Deep Temple. The Sunken King awaits."
    ]
  },
  {
    "title": "通关与结局",
    "enTitle": "Endings",
    "steps": [
      "想回家，就在船坞造好远洋船，去盐镇酒馆买海图。把海图和 3 个补给箱带回营地，选「扬帆远航」。",
      "想当岛主，先打败海盗头目，把盐镇声望升到 4，再把营地的围墙升级成石墙。回到营地，选「召集岛民」。",
      "第 20 天起，每隔 5 天去「海域 → 近海」找「海盗」，头目就在船上。错过了，去盐镇告示板或老潮的委托页查下一次日期。",
      "带上遗物、3 块石板和龙骨，去山顶祭坛举行仪式。仪式能打开通往海底城的路，还可以接着玩。",
      "打败沉没之王后，选「重启灯塔」就能请侍卫带路。选「封存灯塔」就再也点不亮它了。噩梦里跳过这一步，直接找侍卫。",
      "伏流剩 1 点生命还打不死？走到左边或右边的阀门旁，点一下把它关上。两边都关上，伏流才会破甲、停止回血。趁这时出手。",
      "普通结局可以晚点再看。打开「装备 → 属性」，选「结算」。每个存档只能结算一次，看完选「留在岛上」还能继续玩。"
    ],
    "enSteps": [
      "To go home, build an ocean ship at the dock and buy a chart at the Salt Town tavern. Take the chart and 3 supply crates to camp and choose Set Sail.",
      "To lead the island, defeat the Pirate Captain, reach 4 reputation in Salt Town and build a stone wall. Choose Gather the Islanders at camp.",
      "Starting on day 20, the captain sails every 5 days. Choose Open Sea → Offshore → Pirate. Missed him? Check the next date on the Salt Town board or under Old Tide’s commissions.",
      "Take the relic, 3 tablets and a dragon bone to the summit altar. The ritual opens a path to the sunken city and your journey continues.",
      "After the Sunken King, relight the lighthouse to follow the guard. If you seal it, you can never light it again. In Nightmare, go straight to the guard.",
      "Undercurrent stuck at 1 HP? Move beside a valve on the left or right and select it. Shut both to break the armor and stop the healing. Then strike.",
      "You can return to a regular ending under Equipment → Attributes → Settle. Each save settles once. Choose Stay on the Island afterward to keep playing."
    ]
  },
  {
    "title": "噩梦里的守夜人",
    "enTitle": "Surviving the Nightmare",
    "steps": [
      "用「幸存者」难度通关一次，就能选噩梦。点天数旁边的眼睛，翻开守夜手记。今天做什么容易招来梦魇，明天要防什么，都记在里面。",
      "惊惧满了，下一次没受保护的野外赶路或采集就会遇上梦魇。往营地走是安全的。打赢后惊惧清零，还能安心走或采两次。逃掉也能喘口气，下一次安全。",
      "每天挑一样准备。赶路系响片，睡觉前给营地添柴，打算迎战就画护符。想找某一种梦魇，出门翻到「足迹」，放一条生鱼或一块兽肉。放诱饵另算，每天一次。",
      "脚底冒红纹，赶紧走到没标记的格子。装了盾牌也能选「防御」。普通梦魇扑空后，下一回合你先动。差一步就够得着时，普通攻击能追上去打。",
      "噩梦只有一个通关结局。打败沉没之王后，去深水圣殿挑战噩梦之源。把残像留在红纹里，让它们替你挨打。手记里认出三种梦魇、打败总井里的伏流，各能帮你多躲一次。"
    ],
    "enSteps": [
      "Finish a run on Survivor to unlock Nightmare. Select the eye by the day counter to open the night journal. It shows what will draw a nightmare today and what to expect tomorrow.",
      "When fear fills up, your next unprotected trip or gathering action in the wild attracts a nightmare. Heading home is safe. Win to clear fear and get two safe actions. Escape for one safe action.",
      "Choose one preparation each day. Tie on a rattle for travel, stoke the fire for sleep or draw a ward for battle. To lure a particular nightmare, open Tracks in the wild and offer raw fish or meat. You get one lure a day in addition to your preparation.",
      "Step off red marks or defend with an equipped shield. If a regular nightmare misses, you act first next turn. A normal attack can close a one-tile gap and hit.",
      "Nightmare has one victory ending. After the Sunken King, face the Source of Nightmares at the Deep Temple. Leave echoes on the red marks to take the hit. Identifying three nightmares and beating Undercurrent in the main well each grant one extra dodge."
    ]
  },
  {
    "title": "图鉴、说明与保存",
    "enTitle": "Codex and Saving",
    "steps": [
      "打开「菜单 → 图鉴」，就能查到见过的物品。点开看武器有多耐用，或是吃下去能补多少。",
      "打不过的怪物，下回出发前先翻翻图鉴。它的招数、能掉什么东西，都能在里面查到。",
      "挨打掉的是生命，伤口感染还要看健康。简易药膏补 20 健康。草药膏治感染，还能补 5 生命和 5 健康。解毒剂只解毒、补 10 健康，治不了感染。",
      typeof window!=='undefined' && window.GUYU_PUBLIC_ENTRY_POINTS===false
        ? "换设备时，在「菜单 → 备份·读档」导出备份，保存文件或复制整段文字。到新设备选「导入存档」，看过预览再确认。"
        : "菜单可保存进度、使用备份与读档。换设备可生成8位取件码，10分钟有效，每账号每小时最多生成3次；在新设备输入后先预览再确认，取消不覆盖进度。电脑还可保存和导入备份文件。迁移完成前不要卸载或清除数据。",
      "卡住时，先点问号或灰色按钮看看。想查某个结局怎么走，点攻略上方的「结局条件」。"
    ],
    "enSteps": [
      "Open Menu → Codex to look up items you’ve seen. Check a weapon’s durability or see what a meal restores.",
      "Trouble with a creature? Check its entry for traits, stats and drops before you face it again.",
      "Taking a hit costs HP. Poor health raises the risk of infection. Simple salve restores 20 health. Herbal salve cures infection and restores 5 HP and 5 health. Antidote clears poison and restores 10 health but won’t cure infection.",
      typeof window!=='undefined' && window.GUYU_PUBLIC_ENTRY_POINTS===false
        ? "Changing devices? Go to Menu → Backup & load and export a file or copy the full text. Choose Import Save on the new device. Check the preview before confirming."
        : "The menu saves progress and manages backup slots. Generate an 8-character code to move devices: valid for 10 minutes, up to 3 per account per hour. Preview before confirming; cancel keeps your current progress. Computers also support backup files. Finish the transfer before uninstalling or clearing data.",
      "Try the question mark or a dimmed button for details. To see how to reach an ending, choose Ending requirements at the top of the guide."
    ]
  }
];


// approved 必须由作者点头改成 true 才会发；false 时代码里留着但玩家看不到。
// 对外版本号以 index.html 的 BUILD_VER 为准；此列表只控制游戏内公告邮件。
const PATCH_NOTES = [
  {
    version: 'v1.13-interface',
    approved: false,
    title: '更新公告｜战斗与制造界面',
    body: [
      '双人联机和临时取件码入口暂时收起。可以在「备份·读档」导出或导入备份。若继续旅程时读档失败，可直接查看本机备份。',
      '修正战棋头像拉长的问题。战斗栏显示「逃跑」，退到棋盘底部的绿色撤离区后即可尝试撤离。',
      '制造、背包和装备面板与上下栏之间留出间距。TapTap 上的关闭和返回按钮避开宿主控件区域。'
    ]
  },
  {
    // 公告由作者审阅后决定启用；草稿仍随版本包保存。
    version: 'v1.10',
    date: '2026-10-01',
    approved: false,
    title: 'v1.10 更新公告（体感温度、新身份与制造分类）',
    body: [
      "【体感温度与两种新身份】",
      "· 季节、地点、衣物、营地住所与火源、移动后的活动状态现在共同决定「温度」。太冷或太热会按游戏小时损失生命；进入新的冷热区域有 30 游戏分钟换衣缓冲。山顶不再硬性要求先穿厚衣，但贸然久留仍危险。",
      "· 猎人重新开放：近战和远程基础命中各提高 10 个百分点，暴击率提高 5 个百分点，开局带石矛。",
      "· 健身教练可建专属跑步机和哑铃架。每次锻炼耗 6 小时与 30 体力，同一天只能练一次；两种器材各限 16 次。跑步最多提高 50 点生命上限，哑铃最多提高 5 点攻击。",
      "",
      "【制造、食物与冬季】",
      "· 制造页新增第二列配方分类，原料、工具、武器、防具、饮食等可以直接筛选。纺布与衣物归到一起，篝火、灶台、烟熏炉的食物归到一起；原有图纸和工位要求不变。",
      "· 冬季河畔可以采雪，带回篝火烧成淡水；入冬时会提示水源与保暖风险。小麦先加工成面粉，再制作面包和蛋糕；鸡舍、羊圈改在农田管理，不再占住房家具位。",
      "· 对岸美食家摊位现可正常购买萝卜炖肉、超级大蛋和蛋糕的食谱。制作需要相应图纸。",
      "",
      "【战斗、道具与海底】",
      "· 战斗 2 级可在「重击」和「必中」间选择：重击伤害更高但更难命中，必中稳定命中；二者共用冷却。修正混装射速、弓术暴击、盾墙与复仇层数等问题。",
      "· 牛角护符改为暴击率 +10 个百分点。潮生丹和渊息丹每局各最多制作 5 颗，服用不限次数。海底材料「遗城晶核」更名为「海底矿晶」，已有存档和配方保持可用。",
      "· 山顶祭坛遗物不能再卖给商人反复领取刷贝壳币。旧档若已经失去遗物，仍可回祭坛补领以继续结局。",
      "",
      "【体验与存档】",
      "· 冬季取水、石龛选神物、战斗最后一击血条、推进器体力显示等反馈已修正；中毒和流血在睡眠中仍会按时间生效。",
      "· 制造、物品及身份补充了黑白图像，修复部分场景悬浮小方块和手机界面拥挤问题。",
      "· Tap 云存档上传增加排队与防并发保护；本机即时进度、备份槽和存档码继续保留。更新后建议先确认原有存档能正常继续，再进行云端同步。",
      "",
      "感谢大家的反馈，更多问题欢迎继续告诉我。QQ群：1014679931。",
    ],
  },

];

const ENDINGS = {
  N:{name:'长夜终醒',cond:'在噩梦模式下击败噩梦之源',text:'天亮了。海滩上，只有你一个人的脚印。',img:'assets/img/enemies/nightmare7.webp',lines:['走到海边，你忽然停下脚步，听了听。','这一次，身后没再多响那一步。','太阳晒得脸上暖洋洋的。你眯起眼，轻轻说了声「早啊。」']},
  A: { name:'归乡', cond:'在营地备好远洋船、海图和 3 个补给箱', text:'日出时分，你升起帆。孤岛在身后缩成一个小小的黑点。', img:'assets/img/endings/ending_a.png', lines:[    '漂到岛上那天，你攥着半截断缆。今天，你亲手解开了系船的绳子。',
    '风把帆撑得鼓鼓的。回家的航线早就记熟了，你却一个劲儿地往后看。',
    '营地的炊烟细得像一根线。再一眨眼，连那根线也看不见了。',
    '你回家了。',
  ] },
  B: { name:'岛主', cond:'击败海盗头目，盐镇声望达到 4，在营地建起石墙', text:'有人从船上探出头来。「岛主，咱们第一间屋盖在哪儿？」', img:'assets/img/endings/ending_b.png', lines:[
    '赶走海盗以后，第一条从盐镇来的船靠了岸。船上有木料、几只鸡，还有一家四口。',
    '「岛主，搭把手！」有人在船头喊。你愣了一下，才知道是在叫你。',
    '天黑了，你照旧蹲下来生火。刚擦亮火石，墙那头就飘来了饭香。',
    '今晚，岛上有邻居了。',
  ] },
  C: { name:'秘辛', cond:'遗物 + 石板×3 + 龙骨，于山顶祭坛', text:'三块石板拼在一起，这才读得全那行字。「亚克兰蒂斯陆上哨站」', img:'assets/img/endings/ending_c.png', lines:[
    '你把龙骨放回凹槽，三块石板上的刻痕一道接一道地亮了。',
    '刻痕连成了一张海图。顺着这条旧航路，就能从哨站去往海底城。',
    '你从日记本里撕下一张白纸，伏在石板上，把航线拓了下来。',
    '这回，海图上有了另一条路。',
  ] },
  D: { name:'归途之外', cond:'死亡', text:'海还在那里，日记写到了最后一页。', img:'assets/img/endings/ending_d.png', lines:[
    '海浪一遍遍拍着岸，像什么都没发生过。',
    '日记摊在沙地上，风把它翻回了第一页。',
    '那天，你只写了「得先找点水喝。」',
    '后来，你竟写了这么多页。',
  ] },
  S: { name:'重燃文明', cond:'击败「沉没之王」，点亮亚克兰蒂斯的引航灯', text:'灯塔重新亮起，给海上的人留了一条归路。', img:'assets/img/endings/ending_s.png', lines:[
    '沉没之王倒下了。你把灯塔剩下的源能送进灯室。',
    '一道光掠过海面，照亮了那条久无人走的航路。',
    '远处有盏巡灯晃了两下。公主的侍卫从石门那边游了过来。',
    '有人看见了你的灯。',
  ] },
  S2: { name:'深海长眠', cond:'击败「沉没之王」后，选择封存灯塔', text:'灯塔熄了。石门那边，还有人守着一盏小灯。', img:'assets/img/endings/ending_s2.png', lines:[
    '你关上灯塔的引流阀，把灯室的门轻轻掩上。',
    '石阶两旁的灯一盏盏暗下去。四周只剩下潮声。',
    '你走到石门前。门缝底下透出一线光。',
    '门里有人把灯往你这边挪了挪。',
  ] },
};

// ---------- 局外成长：历代遗章（传承魂点永久加成） ----------
// ---------- 技能树（作者 2026-09-17 二次定稿；分批实现，B1 = 框架 + 主干 + 采集/制造分支） ----------
// 主干：等级 0→SKILL_TRUNK_MAX，每升一级从 trunk 里**选一个**选项（可重复叠加，记在 S.skillPicks）。
// 分支节点：need=主干等级门槛、needNode=前置节点、mutex=互斥节点、max=最高等级、cost[级]。
// ⚠️ 效果文案写在 desc 里给玩家看，真正的数值钩子在 game.js 的 skillFx* 系列函数里按 id 查。
const SKILL_TRUNK_MAX = 7;
const SKILL_TRUNK_COST = [12, 28, 50, 80, 120, 170, 240];   // 0→1、1→2 … 6→7
const SKILL_TREES = {
  gather: {
    name: '采集', glyph: '⛏', expName: '采集经验',
    trunk: [
      { id:'yield', name:'熟手', icon:'g_yield', desc:'采集 / 捕捞产出 +7%' },
      { id:'speed', name:'迅捷', icon:'g_speed', desc:'采集 / 钓鱼 / 砍伐耗时 -7%' },
      { id:'stam',  name:'耐劳', icon:'g_stam',  desc:'采集体力消耗 -7%' },
    ],
    nodes: [
      // ⚠️ 作者 2026-09-19：所有专项最大等级 -1（一级/二级的数值照旧），所以这里 max 都降了一档
      { id:'g_wood',   name:'伐木专精', icon:'g_wood', need:2, side:'r', max:1, cost:[30], mutex:'g_nature',
        desc:['砍树额外 +0.5 木材（攒够 1 份就给）'] },
      { id:'g_nature', name:'自然感知', icon:'g_nature', need:2, side:'l', max:1, cost:[30], mutex:'g_wood',
        desc:['遇到美人松的概率 +7%'] },
      { id:'g_fine',   name:'精细采集', icon:'g_fine', need:4, side:'r', max:2, cost:[60,90], mutex:'g_rough',
        desc:['单点产出 +20%，但体力消耗 +15%', '单点产出提升至 +30%，体力消耗仍 +15%'] },
      { id:'g_rough',  name:'粗放采集', icon:'g_rough', need:4, side:'l', max:2, cost:[30,60], mutex:'g_fine',
        desc:['体力消耗 -20%，产出 -10%', '体力消耗提升至 -30%，产出仍 -10%'] },
    ],
  },
  craft: {
    name: '制造', glyph: '🔨', expName: '制造经验',
    trunk: [
      { id:'speed',  name:'熟手', icon:'c_speed',  desc:'制造耗时 -7%' },
      { id:'refund', name:'精算', icon:'c_refund', desc:'每次制作 7% 概率返还材料' },
      { id:'extra',  name:'巧手', icon:'c_extra',  desc:'每次制作 7% 概率多产 1 件' },
    ],
    nodes: [
      { id:'c_patch',  name:'修补匠', icon:'c_patch', need:3, side:'r', max:2, cost:[30,70],
        desc:['修补 25% 概率不消耗材料','50% 概率不消耗材料'] },
      { id:'c_line',   name:'流水线', icon:'c_line', need:4, side:'r', max:1, cost:[60], mutex:'c_finework',
        desc:['有耐久的成品耗材料 -40%、耐久上限 -20%（食物/药剂这类不受影响）'] },
      { id:'c_finework', name:'精工细作', icon:'c_finework', need:4, side:'l', max:1, cost:[60], mutex:'c_line',
        desc:['成品耐久上限 +30%，耗材料 +30%（只对武器/工具/防具这类有耐久的东西生效）'] },
    ],
  },
  combat: {
    name: '战斗', glyph: '⚔', expName: '战斗经验',
    trunk: [
      { id:'atk',  name:'攻',   icon:'k_atk',  desc:'攻击 +1' },
      { id:'def',  name:'防',   icon:'k_def',  desc:'防御 +0.5' },
      { id:'crit', name:'暴击', icon:'k_crit', desc:'暴击率（会心一击率）+5%' },
    ],
    // B2 第一批：横扫（时间制）/ 处决、嗜血狂刀 / 复仇 —— 两两成对互斥
    // 攻速口径：每 100 时间单位出手「攻速」次；横扫 CD 按同一套时间单位算（基础 20 秒）
    nodes: [
      // 作者 2026-09-25：战斗 2 级给一对**互斥**选择 —— 重击 / 必中。
      //   重击以前是"主干 2 级白送"（代码里写死 combatLv()>=2 就给按钮），现在必须在这里点出来：
      //   **不学重击就没有重击技能**。两个都带 20 单位时间冷却（和横扫同一套时间单位）。
      //   老存档（这一版之前开的局、战斗已到 2 级）读档时会自动补上重击，不会凭空少一个技能。
      { id:'f_heavy', name:'重击', icon:'k_heavy', need:2, side:'l', max:1, cost:[30], mutex:'f_sure',
        desc:['伤害 ×1.5，命中率降低 20%，冷却 20 秒'] },
      { id:'f_sure',  name:'必中', icon:'k_sure',  need:2, side:'r', max:1, cost:[30], mutex:'f_heavy',
        desc:['一定命中，造成普通攻击的伤害。冷却 20 秒'] },
      { id:'f_sweep', name:'阔刃横扫', icon:'k_sweep', need:3, side:'r', max:2, cost:[30,70], mutex:'f_vamp',
        req:'双手重武器',
        desc:['横扫造成 1 倍伤害，冷却 18 秒。首回合近战先出手，首领战除外','横扫造成 1.2 倍伤害，冷却 16 秒。首回合近战先出手，首领战除外'] },
      { id:'f_exec', name:'处决', icon:'k_exec', need:4, needNode:'f_sweep', side:'r', max:2, cost:[30,70],
        desc:['敌人生命低于 20% 时，多打 50% 伤害','敌人生命低于 25% 时，多打 50% 伤害'] },
      { id:'f_vamp', name:'嗜血狂刀', icon:'k_vamp', need:3, side:'l', max:2, cost:[30,70], mutex:'f_sweep',
        req:'双持两把匕首',
        desc:['按实际伤害的 25% 回血','按实际伤害的 35% 回血'] },
      { id:'f_revenge', name:'复仇', icon:'k_revenge', need:4, needNode:'f_vamp', side:'l', max:2, cost:[30,70],
        desc:['每挨一击攒一层，下次命中时每层多打 20% 伤害','每挨一击攒一层，下次命中时每层多打 30% 伤害'] },
      { id:'f_shield', name:'盾墙', icon:'k_shield', need:3, side:'l', max:2, cost:[30,70], mutex:'f_swift',
        req:'装备盾牌',
        desc:['格挡率 +15%，盾牌有 20% 几率不掉耐久','格挡率 +20%，盾牌有 35% 几率不掉耐久'] },
      { id:'f_swift', name:'刀刀暴击', icon:'k_swift', need:3, side:'r', max:2, cost:[30,70], mutex:'f_shield',
        desc:['暴击率提高 20 个百分点','暴击率提高 30 个百分点'] },
      { id:'f_rage', name:'狂战', icon:'k_rage', need:6, side:'l', max:2, cost:[40,90], mutex:'f_iron',
        desc:['攻击提高 15%，挨打也多受 10% 伤害','攻击提高 22%，挨打也多受 10% 伤害'] },
      { id:'f_iron', name:'铁壁', icon:'k_iron', need:6, side:'r', max:2, cost:[40,90], mutex:'f_rage',
        desc:['受到的伤害减少 12%，攻击降低 5%','受到的伤害减少 18%，攻击降低 5%'] },
      { id:'f_bow', name:'弓术', icon:'k_bow', need:3, side:'l', max:2, cost:[30,70],
        req:'弓',
        desc:['弓箭暴击造成 1.8 倍伤害','弓箭暴击造成 2.1 倍伤害'] },
      { id:'f_gun', name:'枪械精通', icon:'k_gun', need:3, side:'r', max:2, cost:[30,70],
        req:'手枪',
        desc:['手枪命中率 +10%，有 20% 几率省下子弹','手枪命中率 +10%，有 30% 几率省下子弹'] },
    ],
  },
};

const META_NODES = [
  { id:'vital', name:'强健体魄', desc:'体力上限 +5 / +10 / +15', max:3, cost:[20,60,140] },
  { id:'feast', name:'铁胃', desc:'饱食/水分消耗 -5% / -8% / -12%', max:3, cost:[20,60,140] },
  { id:'hands', name:'老练之手', desc:'制作/建造耗时 -5% / -10% / -15%', max:3, cost:[20,60,140] },
  { id:'stride', name:'神行', desc:'赶路耗时 -5% / -10% / -15%', max:3, cost:[20,60,140] },
  { id:'luck', name:'幸运', desc:'稀有物品掉落 +5% / +10% / +15%', max:3, cost:[30,80,180] },
  { id:'pack', name:'坚实背包', desc:'背包容量 +5 / +10 / +15 格', max:3, cost:[20,60,140] },
  { id:'whet', name:'磨刀石', desc:'攻击 +3% / +6% / +10%', max:3, cost:[30,80,180] },
  { id:'tough', name:'坚韧', desc:'受到的伤害 -5% / -10% / -15%', max:3, cost:[30,80,180] },
  { id:'kit', name:'家传补给', desc:'开局携带 火把/草药膏 ×1 / ×2 / ×3', max:3, cost:[40,100,220] },
  // 作者 2026-09-17：技能经验不跨局，但《历代遗章》可以给"各技能模块初始经验"
  { id:'startG', name:'采集心得', desc:'每局开局获得 采集经验 +30 / +60 / +100', max:3, cost:[30,80,180] },
  { id:'startC', name:'制造心得', desc:'每局开局获得 制造经验 +30 / +60 / +100', max:3, cost:[30,80,180] },
  { id:'startF', name:'战斗心得', desc:'每局开局获得 战斗经验 +30 / +60 / +100', max:3, cost:[30,80,180] },
];

// ---------- 神物（作战被动；低概率奇遇或商人交易获取） ----------
// 亚特兰蒂斯之种来自商城或沉船墓地神秘鱼人，旧 re_peddler 奇遇已移除。
const RELICS = {
  vampire:   { name:'吸血宝石', glyph:'血', desc:'攻击时回复所造成伤害 10% 的生命。' },
  dodge:     { name:'闪避护符', glyph:'闪', desc:'有 10% 概率完全闪避敌人的攻击。' },
  satchel:   { name:'食之包',   glyph:'囊', desc:'装进神物栏后，每小时检查一次。饱食或水分低于 50，就自动吃喝。能从背包、当地仓库和岛上的地窖取食。' },
  bloodvest: { name:'血色背心', glyph:'胄', desc:'生命上限 +20。' },
  atlantisSeed: { name:'亚特兰蒂斯之种', glyph:'种', desc:'装进神物栏后，水下就能一直呼吸，不用再带氧气罩。' },
};

// ---------- 工具/武器耐久上限（用到 0 会损坏） ----------
const DURA = {
  lantern:50,
  axeStone:25, axeIron:50, axeSteel:90,
  pickStone:25, pickIron:50, pickSteel:90, pickBlack:120,
  knifeStone:18, hoe:40, rod:40, net:10,
  club:8, spear:12, bow:70, divineBow:120, ironSword:70, steelSword:110, blackSword:160, ironDagger:40, steelDagger:80, blackDagger:120, ironGreatSword:140, blackGreatSword:240,
  coralBlade:90, sourceSpear:130, woodShield:40, ironShield:70, steelShield:110,
  shellAmulet:50, beastFang:50, pearlNeck:60, hornAmulet:70,
  diveSuit:50, diveSuit2:200, diveMask:100, pistol:50,
  grassArmor:40, leatherArmor:60, ironArmor:90, divineArmor:110, blackArmor:130, coralArmor:110, sourceArmor:150,
};

// 图鉴统计口径
const COLLECTION = { resources: Object.keys(ITEMS).filter(k=>ITEMS[k].cat==='mat'||ITEMS[k].cat==='special').length, monsters: Object.keys(ENEMIES).filter(k=>!ENEMIES[k].noDex).length, recipes: RECIPES.length };

// ---------- 成就（图鉴 · 品阶 紫/金/红，领取魂点） ----------
const ACHIEVEMENTS = {
  initCraft:  { name:'初次锻造',   glyph:'匠', tier:'紫', reward:20, desc:'累计制作 10 件物品。' },
  initGather: { name:'初次采集',   glyph:'采', tier:'紫', reward:20, desc:'累计采集/捕捞 30 次。' },
  initKill:   { name:'初次狩猎',   glyph:'狩', tier:'紫', reward:20, desc:'累计击杀 8 只野兽。' },
  firstNight: { name:'初夜',       glyph:'夜', tier:'紫', reward:20, desc:'在孤岛度过第 5 个夜晚。' },
  humanDraw:  { name:'人体描边大师',glyph:'描', tier:'紫', reward:20, desc:'连续 3 次攻击落空。' },
  bigPine:    { name:'好大一颗美人松啊', glyph:'松', tier:'紫', reward:20, desc:'连续两次砍树都遇上超大美人松。' },
  drawDragon: { name:'左边画个龙龙', glyph:'龙', tier:'金', reward:50, desc:'连续 4 次攻击落空。' },
  neverHurt:  { name:'我永远不会伤害你', glyph:'柔', tier:'红', reward:200, desc:'连续 6 次攻击落空。' },
  craftLv3:   { name:'熟能生巧',   glyph:'巧', tier:'金', reward:50, desc:'制造技能达到 3 级。' },
  gather50:   { name:'采集达人',   glyph:'勤', tier:'金', reward:50, desc:'累计采集/捕捞 50 次。' },
  bossFirst:  { name:'初战告捷',   glyph:'胜', tier:'金', reward:50, desc:'击败一个首领。' },
  stoneWall:  { name:'铜墙铁壁',   glyph:'垒', tier:'金', reward:50, desc:'营地围墙升到石墙。' },
  raftBuilt:  { name:'渡海之舟',   glyph:'舟', tier:'金', reward:50, desc:'造出木筏出海。' },
  allBoss:    { name:'万兽之王',   glyph:'王', tier:'红', reward:200, desc:'击败所有首领。' },
  endA:       { name:'归乡',       glyph:'归', tier:'金', reward:50, desc:'达成结局「归乡」。' },
  survive100: { name:'百战余生',   glyph:'生', tier:'金', reward:50, desc:'孤岛生存满 100 天。' },
  relicAll:   { name:'传世遗物',   glyph:'遗', tier:'红', reward:200, desc:'集齐所有神物。' },
  lighthouse:{ name:'重燃灯塔',   glyph:'灯', tier:'红', reward:200, desc:'打败沉没之王，重启亚克兰蒂斯的灯塔。' },
  abyssal:    { name:'深潜者',     glyph:'潜', tier:'红', reward:200, desc:'打败沉没之王后，选择「封存灯塔」。' },
  refugeWell: { name:'井底无声', glyph:'井', tier:'金', reward:50, desc:'在地下聚落的总井击败伏流。' },
  refugeStay: { name:'长桌上的灯', glyph:'灯', tier:'红', reward:200, desc:'守住洞窟，读完留守路线的尾声。' },
  refugeLeave:{ name:'盐镇的早晨', glyph:'岸', tier:'红', reward:200, desc:'护送居民抵达盐镇，读完撤离路线的尾声。' },
};

// ---------- 灵灰台词（身份为「灵灰」时，每天必说一句） ----------
const LINGHUI_LINES = [
  '灵灰甩了甩尾巴：今天也要加油哦～',
  '灵灰：海风把我头发都吹乱啦。',
  '灵灰望着水面，小声说「这里的海，好安静呀。」',
  '灵灰朝海边一指。「要不要去海边捡贝壳？」',
  '灵灰打了个哈欠。「好困……你困不困呀？」',
  '灵灰望着星空：那颗星星好亮，像你的眼睛。',
  '灵灰：今天的鱼汤好香！我闻到啦！',
  '灵灰歪着头：你在做什么呀？让我看看～',
];

// 角色演出数据：语音离线随包，默认版画，彩绘皮肤保留原色。
const MERCHANTS = {
  "laochao": {"name":"老潮","lines":["年轻人，来看看这趟的新货。","得嘞！下回靠岸，我还来找你。","还缺点啥？我去船舱里翻翻。"]},
  "grocer": {"name":"杂货商","lines":["买点什么呀？盐在这边，种子在那边。","对了，我这儿也收鱼，有多的就带来吧。","要出远门啊？再看看有没有落下什么。"]},
  "smith": {"name":"铁匠","lines":["想试试这把剑？当心啊，刚开过刃。","下回来，捎点木炭吧。我这炉子可费炭了。","哎，先别碰那块铁，还烫着呢。"]},
  "informant": {"name":"情报贩子","lines":["想打听消息呀？我这儿可是要收费的哦。","再送你个消息。海上起了雾，得多备点干粮。","还想问什么？趁这会儿没人，问吧。"]},
  "gourmet": {"name":"美食家","lines":["这几张食谱都是我写的。想学哪道菜？","下回烤鱼，记得给我留一条啊。","蜂蜜可别全吃了，留点儿做蛋糕。"]},
  "black": {"name":"独眼","lines":["靠近点儿。你总不想让我喊价吧？","行了，咱俩的账清了。","有人问起来，就说没见过我。"]},
  "fishman": {"name":"神秘人鱼","lines":["你从沉船里找到了什么？给我看看好吗？","谢谢你。我找这东西找了好久。","你还剩多少氧气？记得留够回去的。"]},
  "atlTrade": {"name":"远古交易机","lines":["请选择要交换的物品。","交换完成，请查收。","交换完成。还要继续吗？"]}
};
const LINGHUI_SPEECH = ["今天也要加油哦。","海风把我头发都吹乱啦。","这里的海，好安静呀。","要不要去海边捡贝壳？","好困，你困不困呀。","那颗星星好亮，像你的眼睛。","今天的鱼汤好香！我闻到啦！","你在做什么呀？让我看看。","我好像，见过这里。"];
