/* 全屏漫画的分镜、调查点及双语文案。 */
const StoryScenes = (() => {
  const asset = name => 'assets/img/story/' + name + '.webp';
  const line = (zh, en) => ({zh, en});
  const frame = (art, caption, inspect, focus, companion) => ({art:asset(art), caption, inspect, focus, companion:companion && asset(companion)});
  const inspect = (label, title, note, x, y) => ({label, title, note, x, y});

  const sealedLighthouse = art => ({
    title:line('深海长眠', 'Sleep of the Deep'),
    frames:[{
      art,
      caption:line('你关上引流阀。石阶上的灯一盏接一盏熄了。你等了一会儿，只听见海水拍着门。', 'You close the sluice. The lamps along the steps go dark, one by one. You wait a little. All you hear is the sea against the door.'),
    }],
  });

  function villageInvitation(lighthouse, returning) {
    const portrait = 'assets/img/merchants/fishman-portrait.webp';
    const caption = returning
      ? line('「先把剑收起来吧，里头正吃晚饭呢。别吓着孩子。」', '“Put your sword away before we go in, will you? The children are having supper.”')
      : line('「我在沉船那边看见灯亮了，就赶紧游过来了。公主救下来的人都住在海底的洞窟里。我们那儿的源能快用完了，你肯跟我去看看吗？」', '“I saw a light by the wreck and came straight over. The people the princess saved are living in caves under the sea. We’re nearly out of power down there. Will you come and see?”');
    return {
      title:line('公主的侍卫', 'The Princess’s Guard'),
      frames:[returning ? {art:portrait, caption, focus:'36%'} : {art:lighthouse, companion:portrait, caption}],
    };
  }

  const opening = {
    title:line('出海', 'Out to Sea'),
    frames:[
      ['1_legend', 'laochao.png', line('老水手把海图转向我。「听过亚克兰蒂斯吗？那座城就沉在这儿。」他的手指沿着海岸挪了挪。「真要去，记住这个湾。起风了，往这儿躲。」', 'The old sailor turned the chart my way. “Heard of Atlantis? It went down right here.” His finger traced the coast. “If you’re set on going, remember this cove. Make for it if the wind picks up.”')],
      ['2_setsail', 'endings/ending_a.png', line('我买了条小船，在海图上圈出那个湾。第二天一早，趁港口还没几个人，我解开了缆绳。', 'I bought a little boat and circled the cove on my chart. Early the next morning, while the harbor was still quiet, I cast off.')],
      ['3_storm', 'sea.webp', line('第三天夜里，浪头盖过了桅杆。船身一歪，海图贴着甲板滑了出去。', 'On the third night a wave broke over the mast. The boat lurched. My chart skidded across the deck and overboard.')],
      ['4_sink', 'anim/dive.png', line('脚底下咔嚓一声，船板裂了。我一把攥住缆绳。浪头过去，手里只剩了半截。', 'The planks split under my feet. I grabbed a mooring line. When the wave passed, I was clutching a frayed end.')],
      ['5_wake', 'shore.webp', line('一睁眼，嘴里全是沙。我沿着岸边找了好久，没找到船，倒是捡回了自己的包。', 'I woke with a mouthful of sand. I walked the shore for ages looking for my boat. All I found was my pack.')],
    ].map(([art, fallback, caption]) => ({
      art:'assets/img/comic/' + art + '.webp', fallback:'assets/img/' + fallback, caption,
    })),
  };

  const westGate = {
    title:line('旧西闸', 'The Old West Gate'),
    chapter:line('第二章 · 沉船墓地', 'II · The Ship Graveyard'),
    frames:[
      frame('westgate-chain', line('锚链上还系着一串麻绳圈。当年水流太急，人站不稳，就抓着绳圈一步步挪到闸口。', 'There are still rope loops tied along the anchor chain. When the current swept them off their feet, people pulled themselves to the gate hand over hand.')),
      frame('westgate-plaque', line('一只铜闸环深深嵌进蟹壳。底下压着块铜片，刻字的地方全是泥。', 'A bronze gate ring is buried deep in the crab’s shell. A plate is pinned beneath it, the lettering packed with silt.'),
        inspect(line('擦去铜片上的泥', 'Wipe the silt away'), line('西闸撤离名册', 'West Gate evacuation roll'),
          line('梁远，留在闸口举灯。\n\n让走得慢的人先过。灯举高点，水里看不清。', 'Liang Yuan, stay at the gate with the lamp.\n\nLet the slow walkers through first. Hold the lamp up. It\'s hard to see in the water.'), 53, 50)),
      frame('westgate-claw', line('巨蟹用钳尖钩住锚链，绷紧了身子。灯光照过去，右边一整列的水面都在抖。', 'The crab hooks the chain with one claw and braces itself. In your lamplight the water shivers down the whole column on the right.')),
      frame('westgate-crab', line('快躲开它盯上的那一列！等它一钳子砸空，朝甲壳的缝里打！', 'Get out of the column it’s aiming at! When its claw misses, strike the gap in the shell!')),
    ],
  };
  const westGateAfter = {
    ...westGate,
    frames:[frame('westgate-after', line('铜环滚下石阶。你把铜片翻过来。背面只刻了四个字。奉命封闸。', 'The ring rolls down the steps. You turn the plate over. A single order is cut into the back. Seal the gate.'))],
  };
  const refugeFrames = [
    frame('refuge-table', line('汐把碗往你跟前推了推。「我叫汐，澜跟我提过你。来，先喝口热的。等巡灯的人回来，咱们就开饭。」', 'Xi nudges a bowl your way. “I\'m Xi. Lan told me about you. Here, warm yourself up. We\'ll eat when the patrol gets back.”'), undefined, '48%', 'chapter3/princess'),
    frame('refuge-book', line('凳脚撞到木盒，一本湿了角的巡灯簿滑出来。', 'A stool leg hits a wooden box. A patrol book with damp corners slips onto the floor.'),
      inspect(line('翻开巡灯簿', 'Open the patrol book'), line('西渠水尺', 'West channel gauge'),
        line('旧西渠。入夜，水刚到第二道刻痕。换班时，已过红线。\n\n西渠又灭了一盏灯。七号灯的灯芯是我拔的，省点油，留给桥头。', 'Old West Channel. At dusk the water barely touched the second mark. By the change of watch it was past the red line.\n\nAnother lamp’s gone out. Number Seven was me. I took the wick out to save oil for the bridge.'), 48, 47)),
    frame('refuge-door', line('梁禾一把推开门。「七号灯又亮了！灯芯还在我兜里呢。我趴下去一看，是灯底下那根管子在发光！」', 'Liang He bursts in. “Seven’s lit up again! I’ve still got the wick in my pocket. I got down for a look. It’s the pipe under the lamp that’s glowing!”')),
    frame('refuge-cup', line('热茶泼到了周砚手背上，他顾不上擦。「哪根管子？快，指给我看！」', 'Hot tea spills over Zhou Yan’s hand. He doesn’t stop to wipe it off. “Which pipe? Show me!”')),
    frame('refuge-bridge', line('空灯下，一条斑鳃鳗从黑水里翻上石桥。桥那头的两盏巡灯一齐晃了起来。', 'A stripegill eel rolls out of the black water onto the bridge. At the other end, two patrol lanterns sway.'), undefined, '68%'),
    frame('refuge-bridge', line('澜横刀守在门口。「屋里有十七个人，桥上还有两个没回来！」', 'Lan bars the door with her blade. “Seventeen in here. Two more still out on the bridge!”'), undefined, '57%', 'refuge-guard'),
  ];
  const refuge = {
    title:line('热粥与不该亮的灯', 'Porridge and an Unlit Lamp'),
    chapter:line('第三章 · 地下聚落', 'III · The Underground Refuge'),
    frames:refugeFrames,
  };
  const refugeAfter = {
    ...refuge,
    frames:[frame('refuge-after', line('门边又挂上了两盏巡灯。梁婶忙着给浑身湿透的巡灯人盛粥。你转头一看，周砚早走了，墙上的扳手也不见了。', 'Both lamps are back on their hooks. Auntie Liang ladles out porridge for the dripping patrol. When you turn round, Zhou Yan is gone. So is the wrench on the wall.'))],
  };
  const chapterFrame = (name,zh,en) => frame('chapter3/'+name,line(zh,en));
  const scene = (zh,en,frames) => ({title:line(zh,en),frames});
  const ch3 = {
    outer:scene('石门外','Outside the Gate',[
      chapterFrame('door','澜把两包补给系在门钉上。门开了一掌宽，有人伸手接过去。','Lan ties the supplies to an iron peg. The door opens a hand’s width. Someone reaches through.'),
      chapterFrame('camp','「粥还够吗？」门里有人问。澜应了声「够」，回身替你拉开门。「走吧，公主一直想当面谢谢你送来的补给。」','“Enough porridge?” someone calls. “Plenty,” Lan replies, holding the door for you. “Come in. The princess wants to thank you for the supplies.”'),
    ]),
    leak:scene('泵房的漏口','The Leak in the Pump Room',[
      chapterFrame('west','七号灯下，黑色碎屑粘了满台阶。水里还漂着一串，一直漂到泵房门口。','Black flakes cling to the steps below Number Seven. A trail of them floats all the way to the pump room door.'),
      chapterFrame('leak','周砚拿肩膀顶着胶垫，黑水顺着袖口往下淌。「搭把手！源能快用光了，海水直往里灌。瞧这两道闸，胶垫全冲裂了！」','Zhou Yan braces the seal with his shoulder. Black water runs down his sleeve. “Give me a hand! We’re low on power and the sea’s pouring in. Both gate seals have split!”'),
      chapterFrame('pumps','他腾出一只手，把图纸塞给你。「照着做两套修补件，一道闸一套。先修哪边都成。看见那根黑管没？千万别接回去！」','He gets a hand free and presses a drawing into yours. “Make two repair kits, one for each gate. Either one first. See that black pipe? Whatever you do, leave it disconnected!”'),
    ]),
    drained:scene('露出来的铁梯','The Iron Ladder',[
      chapterFrame('drain','水位一下降了半截。有人蹚进齐膝的水里，捞起一只铜碗。','The water drops halfway down the wall. Someone wades in knee-deep and fishes out a copper bowl.'),
      chapterFrame('well','总井里传来一声闷响。汐一把扶住铁梯。「下面还有东西。你先歇歇，准备好了咱们再下去。」','A thud echoes up the well. Xi steadies the ladder. “Something\'s still down there. Get some rest. We\'ll go down when you\'re ready.”'),
    ]),
    wellAfter:scene('水声轻了','The Water Quiets',[
      chapterFrame('well-after','最后一块黑晶沉进井底。你等了好一会儿，耳边只剩水滴落在铁梯上的声音。','The last black crystal sinks to the bottom of the well. You wait. All you hear is water dripping on the iron ladder.'),
    ]),
    decision:scene('留还是走','Stay or Leave',[
      chapterFrame('choice','周砚把最后一截源晶搁在长桌上。汐看了看围坐在桌边的人。「用它修好屏障，咱们就能留下。要是拿去开升降台，刚够送大伙儿上岸。咱们是留，还是走？」','Zhou Yan lays the last piece of crystal on the table. Xi looks around. “We can mend the barrier and stay. If we want to go ashore, there’s just enough power for one trip in the lift. What do we want to do?”'),
    ]),
    stay:scene('灯还亮着','The Lamps Stay Lit',[
      chapterFrame('stay','长桌上方的灯一盏盏亮了。梁婶往锅里瞧了一眼，笑着说「去，把他们都叫来！今天的粥够每人再添一碗。」','One by one the lamps above the table come on. Auntie Liang peers into the pot and grins. “Go on, call everyone in! There\'s enough for seconds today.”'),
    ]),
    leave:scene('盐镇的早晨','Morning at Salt Town',[
      chapterFrame('docks','升降台停了。澜先下去，回身扶住摇晃的踏板。','The lift stops. Lan steps off first and turns to steady the loose board.'),
      chapterFrame('leave','码头上的人伸手接过包袱。汐踏上岸，湿漉漉的头发一下子被吹乱了。她愣了一会儿，笑了。「原来这就是风啊。」','Hands reach from the wharf to take the bundles. Xi steps ashore. A gust catches her wet hair. She stands still, then smiles. “So this is what wind feels like.”'),
    ]),
    bowl:frame('refuge-table',line('梁婶摸着「梁远」两个字。过了一会儿，她把那只空碗扣在桌上。「下回少摆一只。」','Auntie Liang traces the name. After a moment she turns the empty bowl over. “One fewer next time.”')),
    signature:frame('refuge-book',line('你翻开值守册。许遥签名旁边的交班栏空了这么久，今天总算替她填上了。','You open the watch book. After all this time, you can finally fill in the empty handover line beside Xu Yao’s name.')),
  };
  const bossOpenings = {
    refugeBoss:scene('井下的伏流','Undercurrent',[
      chapterFrame('boss-1','你踩上铁梯。两只阀轮都在抖，底下有什么东西正拽着管子。','You step onto the ladder. Both valve wheels shudder. Something below is pulling on the pipes.'),
      chapterFrame('boss-2','水里的晶脉一节节亮起来。每亮一节，石柱便暗一分。','Veins light up in the water, one at a time. Each time, the column grows darker.'),
      chapterFrame('boss-3','水流猛地一冲，整根管子都跳了起来。你赶紧缩回手，等这股水过去再拧阀门。','A surge of water jerks the pipe out of place. You pull your hand back. Best let it pass before you turn the valve.'),
      chapterFrame('boss-4','黑水翻上石沿。伏流从柱后抬起头，尾巴还紧紧缠着两根管。','Dark water spills over the lip. Undercurrent raises its head from behind the column, still wrapped around both pipes.'),
    ]),
    westgateCrab:westGate,
    wolfKing: {
      title:line("狼穴", "Wolf Den"), chapter:line("狼王", "Wolf King"),
      frames:[
        frame('wolfKing-1', line("草地上留了两串脚印。小的每走几步，就要踩进大的脚窝里。", "Two sets of tracks cross the grass. Every few steps the little paws land inside the big prints."),
          inspect(line("看看脚印","Examine the tracks"),line("石缝里的冷气","Cold air in the mud"),line("泥缝里露出一截生锈的铜管口。旁边那两串脚印一直绕到山坡背面。","The rusted end of a copper pipe pokes out of the mud. Both sets of tracks lead round the hill."),56,43)),
        frame('wolfKing-2', line("坡边那团草动了。一只狼崽探出头，前脚一滑，滚了半圈。", "The grass stirs. A pup pokes its head over the bank, loses its footing and tumbles.")),
        frame('wolfKing-3', line("母狼衔起它，退回草窝。小家伙四条腿还在半空里刨。", "Its mother lifts it by the scruff. All four paws are still paddling on the way back to the den.")),
        frame('wolfKing-4', line("你刚迈出半步，坡顶的灰狼就站了起来。你把脚收回去，它也停了。", "Your boot moves half a step. The grey wolf on the ridge rises. You draw your foot back. It stops too.")),
      ],
    },
    spiderQueen: {
      title:line("蛛巢", "The Silk Nest"), chapter:line("蜘蛛女王", "Spider Queen"),
      frames:[
        frame('spiderQueen-1', line("洞口横着一根丝。你想把它拨到一边，指尖刚碰上就粘住了。", "A thread bars the cave mouth. You try to brush it aside. It sticks to your fingertip."),
          inspect(line("看看蛛丝","Inspect the silk"),line("结盐的丝","Salt on the web"),line("蛛丝上结了一层白盐。洞底吹上来一阵暖风，带着淡淡的海腥味。","A crust of salt coats the silk. Warm air rises from below, carrying a faint smell of the sea."),56,43)),
        frame('spiderQueen-2', line("丝上的水珠颤了一下。一颗接一颗，直传到灯照不到的地方。", "A bead of water trembles. Then the next, and the next, all the way beyond your light.")),
        frame('spiderQueen-3', line("网底有个卵囊裂开了。几条细腿伸出来，试了试旁边那根丝。", "An egg sac splits beneath the web. A few spindly legs reach out to test the next thread.")),
        frame('spiderQueen-4', line("蛛丝猛地绷直。你仰起头，一只幼蛛正顺着毛茸茸的长腿往上爬。它们的母亲来了。", "The silk snaps taut. You look up. A spiderling is climbing a long, hairy leg. Their mother is here.")),
      ],
    },
    pirateBoss: {
      title:line("黑帆靠舷", "Alongside"), chapter:line("海盗头目", "Pirate Captain"),
      frames:[
        frame('pirateBoss-1', line("老渔夫急忙摘下船灯。「快把灯灭了！昨晚他们就是顺着这点亮光摸过来的。」", "The old fisherman snatches down the lantern. “Put that light out! That's how they found us last night.”"),
          inspect(line("翻看灯罩","Inspect the lantern"),line("旧船号","The old boat number"),line("灯罩边刻着盐镇旧码头的船号。老渔夫用指甲刮了一下那道刻痕。","The rim bears a Salt Town boat number. The fisherman scrapes the mark with a fingernail."),56,43)),
        frame('pirateBoss-2', line("铁钩磕在舷上。等你听见第二声，两条船已经贴在一起。", "A hook strikes the rail. By the second clang the two hulls are rubbing together.")),
        frame('pirateBoss-3', line("独眼船长朝货舱一指。「把舱盖掀开！其余的人，都给我到船头坐好。」", "The one-eyed captain points at the hold. “Open that hatch! The rest of you, sit up front.”")),
        frame('pirateBoss-4', line("「还得让我们船长说第二遍？」身后有人笑了一声。船长扳起枪机，甲板上顿时鸦雀无声。", "“Need the captain to say it twice?” Somebody laughs behind you. The captain cocks his pistol. The deck falls silent."), undefined, '22%'),
      ],
    },
    slateGuard: {
      title:line("山上的名单", "Names on the Mountain"), chapter:line("石板守卫", "Slate Guardian"),
      frames:[
        frame('slateGuard-1', line("碑脚那一排浅坑，凑近了才看出是人名。最末一笔只刻了一半。", "The shallow cuts at the foot of the stone turn out to be names. The last stroke stops halfway."),
          inspect(line("拂去浮雪","Brush away the snow"),line("旧圆环","The old ring"),line("碑上的人名都浅，只有那个圆环刻得很深，正好能嵌进祭坛的凹槽。海底城的人还没来，守卫就已经守在这里了。","The names are shallow. Only the ring is cut deep, a perfect match for the groove in the altar. The guardian stood here long before the people from the sunken city arrived."),56,43)),
        frame('slateGuard-2', line("当年大伙儿都往山下撤，刻碑的人还坐在风口。有人回头喊他快走。刻到一半的那一笔，他再没回来补。", "Everyone was headed down the mountain. The stonecutter was still out in the wind. Someone turned and yelled for him to run. He never came back to finish that last stroke.")),
        frame('slateGuard-3', line("你扶住石碑。身旁落下一把砂，从那尊石像握矛的指缝里漏出来。", "You steady yourself on the slab. A handful of grit falls beside you, spilling from the statue’s grip on its spear.")),
        frame('slateGuard-4', line("石矛横过山道。碑背那句吩咐还在：等最后一个人下去，封路。", "The stone spear swings across the path. The order on the back still stands: once the last person is down, close the pass."), undefined, '12%'),
      ],
    },
    sunkenKing: {
      title:line("封门的人", "The Order to Seal"), chapter:line("沉没之王", "Sunken King"),
      frames:[
        frame('sunkenKing-1', line("工匠蹲在闸边，水已经漫过了手背。「护罩都破了，这道闸能挡得住多少海水？快开闸放人走啊！」", "The craftsman crouches by the gate, water rising over his hands. “The shield's gone! How long can this gate hold back the sea? Open it and let them through!”")),
        frame('sunkenKing-2', line("侍卫抱着湿透的名册冲上台阶。「陛下，西闸那边还有人没撤出来！」", "A guard runs up the steps with a sodden roll. “Your Majesty, there are still people trapped at the west gate!”"),
          inspect(line("看王印下的纸","Read the sealed report"),line("被划掉的急报","The crossed-out warning"),line("急报上写着「护罩的裂缝又长了一尺」。你翻到背面，国王只批了四个字，「照数抽取」。","“The crack in the shield has grown another foot.” You turn the dispatch over. The king’s reply fits on a single line. “Draw the full quota.”"),56,43)),
        frame('sunkenKing-3', line("国王一抬手，闸门就开始合拢。侍卫刚要再求情，门锁已经咔哒一声扣上了。", "The king raises a hand. The gate swings shut. Before the guard can plead again, the lock clicks home.")),
        frame('sunkenKing-4', line("转眼间，大殿里只剩你和国王。他坐在王座上，一个劲儿地往你身后看。「我派去传令的人呢？怎么还没回来？」", "In a blink the hall empties. From his throne the king keeps looking past your shoulder. “Where’s the messenger I sent? Why hasn’t he come back?”"), undefined, '12%'),
      ],
    },
    nightmareBoss: {
      title:line("座下的声音", "A Voice Beneath the Throne"), chapter:line("噩梦之源", "Source of Nightmares"),
      frames:[
        frame('nightmareBoss-1', line("矿房的账本只记到停供那天。值夜的人回来收过灯，墙上的挂钩一个都没空着。", "The mine ledger ends on the day the supply ran out. The night watch came back to put the lamps away. Every hook on the wall is full.")),
        frame('nightmareBoss-2', line("你一路没见着火。可王座下头有条细缝，偏偏从里头透出亮来。", "You haven’t passed a single flame. Yet light seeps from a narrow crack beneath the throne."),
          inspect(line("照向石缝","Shine into the crack"),line("水里的手","Hands in the water"),line("你只抬了一只手，水里却有两只手向你伸来。","You raise only one hand. Two hands reach up from the water."),56,43)),
        frame('nightmareBoss-3', line("背后有人喊你，名字念错了一个字。你没应。隔了一会儿，它又喊了一遍。这次对了。", "Someone behind you gets your name wrong. You stay quiet. A moment later it tries again. This time it gets it right.")),
        frame('nightmareBoss-4', line("你放低提灯。水里那张脸先你一步张了嘴。用的是你的声音：「别往下照。」", "You lower the lantern. The face in the water opens its mouth before you do. In your voice it says, “Don’t shine that down here.”"), undefined, '90%'),
      ],
    },
  };
  const echoes = {
    wolfKing:['wolfKing-1','草窝空了。坡下的新脚印一大一小，都往林子里去了。','The den is empty. Fresh tracks lead into the woods, one set large, one small.'],
    spiderQueen:['spiderQueen-2','最细的一根丝还在抖。你站着听了会儿，洞底有海水拍石头。','The thinnest strand still trembles. After a while you hear the sea against the rocks below.'],
    pirateBoss:['pirateBoss-1','黑帆垂了下来。老渔夫等那截断缆漂远了，才把船灯重新挂好。','The black sail falls slack. The old fisherman waits for the broken line to drift away before he hangs the lantern back up.'],
    slateGuard:['slateGuard-1','石矛落地。碑上最早的刻痕绕着祭坛一圈，后来的人名刻在外面。','The spear falls. The oldest lines circle the altar. The names were cut around them much later.'],
    sunkenKing:['sunkenKing-1','王冠滚下台阶。王座边散着几页手稿。你捡起最后一页，末尾又是那四个字，「照数抽取」。','The crown rolls down the steps. Pages lie scattered by the throne. You pick up the last one. There’s that order again. “Draw the full quota.”'],
    nightmareBoss:['nightmareBoss-2','提灯滚到脚边。你把它扶正，影子跟上来了。','The lamp rolls to your feet. You set it upright. Your shadow catches up.'],
  };
  const bossAfter={westgateCrab:westGateAfter};
  for(const [id,[image,zh,en]] of Object.entries(echoes)){
    bossAfter[id]={title:bossOpenings[id].title,frames:[frame(image,line(zh,en))]};
  }
  function bossOpening(id, carriesBadge) {
    const opening=bossOpenings[id];
    if (id!=='sunkenKing' || !carriesBadge) return opening;
    const frames=opening.frames.slice();
    frames[frames.length-1]={...frames.at(-1),caption:line('王的目光落在你手里的徽章上。「……汐？」握枪的手松了一下。「她把人带出去了？」','The king sees the badge in your hand. “Xi?” His grip on the spear loosens. “She got them out?”')};
    return {...opening,frames};
  }

  return {opening, bossOpening, bossOpenings, bossAfter, westGate, westGateAfter, refuge, refugeAfter, sealedLighthouse, villageInvitation, ch3, line, frame};
})();

