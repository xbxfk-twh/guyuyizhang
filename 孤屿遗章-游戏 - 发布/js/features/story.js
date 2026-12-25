/* 剧情笔记使用存档里的事实。旧档从已发生的行动直接回读。 */
const StoryRules = (() => {
  const main = {
    outpost: ['孤岛哨站', '三块石板拼在一起，刻的竟是张海图。原来这座岛是亚克兰蒂斯的陆上哨站。山顶有条路，能一直通到海底城。'],
    founding: ['石座下的残碑', '碑上说，当年有位法师用源能封住了地下的噩梦。人们在封印上方建起了城。后来陆地沉入海底，封印撑起的护罩却把海水挡在城外。'],
    ledger: ['街灯的账', '交易机吐出半张旧账单。我这才知道街灯为什么不亮了。原本供给护罩的源能，一笔笔全划给了王廷。末尾那个数，格子都快装不下了。'],
    decree: ['封门令', '工匠在铜板上刻了一封急信。「护罩破了！海水已经淹到西街，请开西闸放大家出去！」背面只有一句回令，盖着王印。「继续抽取源能。西闸不许开。」'],
    guard: ['盔甲内侧', '我在护甲里找到了守卫的名字和巡防编号。护膝已经裂了，黑晶从膝弯里长出来，一直扎进脚下的石缝。'],
    king: ['国王最后的命令', '我捡起王座旁的手稿。「那个声音答应给我力量，许我长生。照数抽取。」最后一页夹着张疏散名单。每个名字上都划了一道线。'],
    escort: ['公主的侍卫', '护罩破了，公主和侍卫带着幸存者躲进了海底的洞窟。如今洞里的源能快用完了。侍卫一趟趟出来巡逻，盼着能遇上愿意帮忙的人。'],
    refuge: ['门后的第一顿饭', '桥下流着水，有人在长桌那头收碗。我还站在门口，就听见椅子在石地上拖了一声。有人给我挪了个座。'],
    patrol: ['七号灯', '桥上那两个人都平安回来了。七号灯明明没装灯芯，底下的管子却在发光。周砚连饭都没吃完，抓起扳手就走了。'],
    westChannel: ['旧西渠的石阶', '老巡灯人说，第七根灯柱下面有一道石阶。贴着岩壁走，就能下到旧西渠。'],
    refugePlans: ['周砚的图纸', '等两道稳压闸都修好，水就能退下去。周砚给了我图纸，每道闸要用一套修补件。他在图上把那根黑管圈了好几遍，生怕我接回去。'],
    refugeBoth: ['两道闸都稳了', '巡灯道和能源泵房都能走了。总井的铁梯露了出来。'],
    refugeGarden: ['暗泉复流', '菜园旁的水终于能喝了。从菜地边上抄近路，还能走到旧西渠。'],
    refugeStay: ['长桌上的灯', '汐把剩下的源能都用来守住洞窟。回到长桌边，梁婶敲了敲锅沿，叫大家再来盛一碗。'],
    refugeLeft: ['盐镇的早晨', '升降台把大伙儿送到了盐镇码头。汐和梁婶也在这儿安顿下来了。'],
  };
  const tide = {
    westGate: ['西闸撤离名单', '旧西闸的铜片上，最后一个名字是梁远。「留在闸口举灯。让走得慢的人先过。灯举高点，水里看不清。」翻过来，背面刻着「奉命封闸」。'],
    wreck: ['半截缆绳', '醒来时我还攥着半截缆绳。旧海图冲丢了，只记得图上标着南岸的一处避风湾。'],
    bottle: ['老潮的来信', '老潮在信上画了个圈。「南岸这个避风湾，我常去。哪天看见我的船靠岸了，白天到营地来找我。头一笔生意，你拿十条熏鱼，我拿盐和铁锭，成不成？」'],
    map: ['两张海图', '原来哨站就在南岸的避风湾接船，接了谁，都记在对岸遗迹的石板上。酒馆那人说，他姐姐叫许遥，带着接应图出海后就没再回过盐镇。'],
    cave: ['洞里的值守记录', '岩壁上刻着「亚克兰蒂斯陆上哨站」。下面有人留了话。「先打水。伤了脚的留在洞里休息。下一条船快到了，记得把火生起来。」'],
    ruins: ['三个人上了岸', '「今晚接到三人，两人已送往盐镇，另一人自愿回船帮忙接人。」石板下方还刻了张小图，标着避风湾和山顶哨站。'],
    peak: ['接应点', '这位守卫比海底城还古老。封印落成那天，他就在这儿了。后来哨站的人走这条山路去接船。山碑上的规矩很简单。「先接人上岸。点齐了，记下名字再换班。」'],
    receipt: ['取货口的名牌', '我从取货口取出一块名牌，还有张许遥签过字的领用单。氧气罩一个，应急灯一盏。归还日期那一栏，空着。'],
    returned: ['盐镇那一夜', '他用铜钱压平卷起的纸角。「我姐写的。你瞧，她写『遥』字，最后一笔总拖得老长。那晚那么大的浪……原来她上岸了。」他在我日记里画了张图，在圣殿后头画了个小圈，写上「灯塔值守席」。'],
    watch: ['最后一班', '许遥在值守册上签了名，旁边挤着一行小字。「下一班还没到，给他们留着门。」往下翻，再也没有人签过字。'],
  };

  function has(run, id) {
    const f = run.flags;
    const k = run.killCount;
    return !!(f['storyClue_' + id] || {
      wreck: true,
      outpost: f.ended_C,
      founding: k.sunkenKing || f.boss_sunkenKing,
      bottle: f.story_e_driftbottle || run.inv.driftbottle,
      cave: f.pt_cave_slate,
      ruins: f.pt_ruins_slate,
      peak: f.slateGuardDone || k.slateGuard,
      decree: f.pt_atl_bullet && (run.inv.bpBullet || run.learnedBlueprints?.bpBullet),
      guard: k.deepGuard,
      westGate: k.westgateCrab,
      king: k.sunkenKing || f.boss_sunkenKing,
    }[id]);
  }

  function create({gameState, log, change, showOverlay, gainItem, invCount, knowsBlueprint, lightLevel, startFight, save, refuge=()=>null}) {
    const current = () => gameState.run;
    function lighthouseRoute() {
      // 噩梦不结算 S/S2。王座战后，侍卫可以带路，不需要先选一次普通结局。
      if(current().difficulty==='nightmare'&&has(current(),'king'))return 'village';
      const {flags} = current();
      if (!current().chapter3?.earlyInvite && (flags.storyClue_escort || flags.storyClue_refuge || flags.storyClue_patrol || flags.ch3IntroRoute)) return 'village';
      if (flags.settledEnding === 'S2' || flags.settled_S2 && !flags.settledEnding) return 'sealed';
      if (flags.settledEnding === 'S' || flags.ended_S) return 'village';
      return flags.ended_S2 ? 'sealed' : '';
    }

    const known = id => id === 'villageInvitation' ? lighthouseRoute() === 'village' : refuge()?.known(id) ?? has(current(), id);
    function canChooseLighthouse() {
      const run = current();
      return run.scene === 'atlantis' && run.zone === 'sanctum' &&
        !run.death && !run.ending && !run.combat && known('king') && !lighthouseRoute();
    }
    function record(id) {
      const run = current();
      const key = 'storyClue_' + id;
      if (run.flags[key]) return;
      const alreadyKnown = known(id);
      run.flags[key] = 1;
      if (!alreadyKnown) log('日记记录了新线索。', 'sys');
      change();
    }

    function findBottle() {
      if (known('bottle')) return false;
      current().flags.storyClue_bottle = 1;
      gainItem('driftbottle', 1);
      found('bottle');
      return true;
    }

    function routeHint() {
      const run = current();
      const f = run.flags;
      if (canChooseLighthouse()) return '去深水圣殿，选「重启灯塔」或「封存灯塔」。';
      if (known('patrol')) return refuge()?.hint() || '';
      if (known('refugeEarlyDoor')) return '澜在礁石栖息地附近的石门等你。';
      if (known('refuge')) return '回深水圣殿找「石门旁的人鱼」，跟她去接应巡灯人。';
      if (known('escort')) return '在深水圣殿找「石门旁的人鱼」，或去沉船墓地找「神秘人鱼」，请侍卫带路。';
      if (known('villageInvitation')) return '去深水圣殿找「石门旁的人鱼」。也可以去沉船墓地，向「神秘人鱼」打听村子的事。';
      if (known('king')) return lighthouseRoute() === 'sealed' ? '' : '去深水圣殿，选「重启灯塔」或「封存灯塔」。';
      if (f.ended_C && !run.atlantis?.stoneActive && !run.atlantis?.visited && run.scene !== 'atlantis' && !known('ledger') && !known('guard')) return '回山顶解开传送石的符文。';
      if (run.scene === 'atlantis' || run.atlantis?.unlocked || known('guard') || known('ledger')) {
        if (run.zone === 'city' && !run.flags.pt_atl_pumphouse) return '去废弃泵房，找维修用的远古装置和源矿。';
        if (run.zone === 'city' && !known('ledger')) return '去交易机查一查城市的旧账。';
        if (run.zone === 'pearlCave' && !known('decree')) return '看看旧军械工坊旁的铜板。';
        if (lightLevel() < 3) return '探索深水圣殿前，备好防水强光潜水手电。';
        if (invCount('deepCore') < 4) return '找齐四块深殿核心。珊瑚生长带、沉船墓地、海沟和深渊裂谷各有一块。';
        return '带四块深殿核心去深水圣殿的守护者祭坛。';
      }
      if (invCount('slate') >= 3 && invCount('relic') && invCount('dragonbone')) return '带三块石板、遗物和龙骨回山顶祭坛。';
      if (known('ruins') && known('cave') && known('peak')) return '山顶祭坛有遗物。夜里去荒漠找白骨守卫，有机会找到龙骨。';
      if (known('ruins') || known('cave') || known('peak')) return '山洞遗迹、对岸断柱和山顶守卫那里各有一块哨站石板。';
      return '';
    }

    function sideHint() {
      if (known('returned')) return known('watch') ? '' : known('king') ? '去深水圣殿找灯塔值守席。' : '击败国王后，去深水圣殿找灯塔值守席。';
      if (known('receipt')) return '把许遥的领用单带回盐镇酒馆，给她弟弟看看。';
      if (known('watch')) return '沉没之城的交易机或许还存着许遥的领用记录。';
      const run = current();
      if (known('map') && (run.scene === 'atlantis' || known('guard') || known('ledger'))) return '到沉没之城查看交易机的取货口。';
      if (known('map')) {
        if (!known('ruins')) return run.buildings.watch < 3
          ? '把瞭望台升到三级，就能看见对岸的遗迹。' : '从对岸进遗迹，找断柱间的石板。';
        if (!known('cave')) return '带上火把和二阶镐，进山洞找遗迹。';
        if (!known('peak')) return '二级瞭望台能望见山顶。石碑前有守卫。';
      }
      return known('bottle') && !known('map') ? '能坐船去对岸以后，去盐镇酒馆问问老潮信里的避风湾。' : '';
    }

    function diary() {
      const entries = group => Object.entries(group).filter(([id]) => known(id)).map(([, entry]) => entry);
      const side = sideHint();
      return {next:routeHint() || side, main:entries(main), tide:entries(tide), side};
    }

    function informant() {
      const run = current();
      let label = '';
      let speech;
      if (known('returned')) speech = known('watch')
        ? '「『给他们留着门』……我姐这人，最怕落下谁。谢谢你回来告诉我。」'
        : '「谢谢你把领用单带回来。灯塔值守席就在圣殿后头，我在你日记里画了个圈。」';
      else if (known('receipt')) {
        speech = '「等等，你手里那块名牌……能让我看一眼吗？」';
        label = '把许遥的领用单交给他';
      } else if (known('watch')) {
        speech = known('map')
          ? '「我姐真在值守册上签了名？你再去沉没之城，帮我查查交易机，看她那晚领了什么，行吗？」'
          : '「值守册上真有许遥的名字？那是我姐。你再去沉没之城，能帮我查查交易机吗？看她那晚领过什么。」';
        if (!known('map')) label = '问问许遥从哪儿出海的';
      } else if (known('map')) {
        speech = known('ruins')
          ? '「有个人上了岸，又回船上去接人了？你说……会不会是我姐？」'
          : '「我就想知道，那晚我姐上岸了没有。你要是见着许遥这名字，回来跟我说一声，行吗？」';
      } else {
        speech = '他从柜台底下摸出一张旧拓印，铺在海图旁。两张图上圈的都是南岸那处避风湾。';
        label = '问他为什么圈出这个海湾';
      }
      let sailing = '';
      if (!run.atlantis?.unlocked && run.fame >= TOWN.informant.needFame) {
        if (!knowsBlueprint('bpDive')) sailing = '想潜水的话，先做件潜水服。这里能买到图纸。';
        else sailing = '穿好潜水服，带上海图和氧气罩，去沉船湾的远方海沟下潜。';
      }
      return {speech, label, hint:sideHint(), sailing};
    }

    function escort() {
      if (!known('villageInvitation')) return;
      const {line, villageInvitation} = StoryScenes;
      const returning = known('escort') || known('refuge');
      showOverlay({
        cinematic:villageInvitation(ENDINGS.S.img, returning),
        canLeave:true,
        leaveChoice:1,
        choices:[
          {label:line('跟她穿过石门', 'Follow her through the gate'), ok:() => {
            if (current().combat || current().death || current().ending) return;
            record('escort');
            openRefuge();
          }},
          {label:line('晚些再来', 'Come back later'), ok:()=>record('escort')},
        ],
      });
    }

    function openRefuge() {
      if (known('patrol')) { refuge()?.enter(); return; }
      const run = current();
      if (run.flags.ch3IntroRoute && run.killCount?.lampEel) {
        finishPatrol();
        return;
      }
      const {scene, zone} = run;
      const {refuge:sequence, line} = StoryScenes;
      const returning = known('refuge');
      const frames = returning ? [
        {...sequence.frames[0], caption:line('梁婶把那张旧凳子拉到你身边，又给你添了半碗粥。「先吃两口，热乎着呢。」',
          'Auntie Liang pulls the old stool over and gives you another half bowl of porridge. “Have a bite while it\'s hot.”')},
        ...sequence.frames.slice(1),
      ] : sequence.frames;
      const approach = route => {
        if (current() !== run || run.scene !== scene || run.zone !== zone || run.combat || run.death || run.ending || known('patrol')) return;
        run.flags.ch3IntroRoute = route;
        record('refuge');
        const eel = ENEMIES.lampEel;
        startFight(route === 'bridge' ? [eel, eel] : eel, true);
      };
      showOverlay({
        title:'第三章 · 地下聚落',
        cinematic:{...sequence, frames},
        canLeave:true,
        choices:[
          {label:line('关上闸门，绕道侧渠', 'Shut the gate and circle round'), hint:line('守住入口，对付一条鳗', 'Defend the entrance against one eel'), ok:() => approach('channel')},
          {label:line('守桥，接应巡灯人', 'Hold the bridge'), hint:line('对付两条鳗，问清去旧西渠的路', 'Fight two eels and learn the way to the Old West Channel'), ok:() => approach('bridge')},
        ],
      });
    }

    function showAfter(cinematic, next) {
      showOverlay({cinematic, choices:[{label:StoryScenes.line('继续旅程', 'Continue'), ok:next}]});
    }

    function finishPatrol() {
      if (!refuge()?.claimPatrolPack(false, run => {
        run.flags.storyClue_patrol = 1;
        if (run.flags.ch3IntroRoute === 'bridge') run.flags.storyClue_westChannel = 1;
      })) return false;
      const run = current();
      showAfter(StoryScenes.refugeAfter, () => {
        if (run === current() && !refuge()?.enter()) log('没能进长桌洞窟。打开地图，再选一次长桌洞窟吧。','warn');
      });
      return true;
    }

    function afterVictory(id, firstWin) {
      if (id === 'lampEel' && current().flags.ch3IntroRoute && !known('patrol')) return finishPatrol();
      if (firstWin && StoryScenes.bossAfter[id]) {
        const saved = save?.()?.ok;
        showAfter(StoryScenes.bossAfter[id]);
        return saved;
      }
      return refuge()?.afterVictory(id);
    }

    function read(id, group, dialogue) {
      const [title, note] = group[id];
      record(id);
      showOverlay({title, text:dialogue || note, choices:[{label:'记在日记里', ok:()=>{}}]});
    }

    function interact(id) {
      const run = current();
      if (!run || run.combat || run.death || run.ending) return false;
      const zone = run.zone || (run.scene === 'shore' ? 'saltTown' : null);
      const at = (scene, area) => run.scene === scene && zone === area;
      if (id === 'informant' && at('shore', 'saltTown') && !known('returned')) {
        if (known('receipt')) {
          read('returned', tide);
        } else if (!known('map')) {
          // 先读过石板或值守册的人只问来处，不再让他们去找已经看过的线索。
          let story = '他点了点拓印上的小圈。\n\n「以前，哨站的人都在这儿接船。我姐叫许遥。那晚她也带着图出海接人，后来就没回过盐镇。你要是去了对岸，替我看看遗迹那块石板上有没有她的名字，行吗？」';
          if (known('watch')) story = '他点了点拓印上的小圈。\n\n「就从这儿，南岸的避风湾。以前哨站的人都在这儿接船。那晚我姐带着图出海接人，就没再回过盐镇。」';
          else if (known('ruins')) story = '他点了点拓印上的小圈。\n\n「你在石板上读到的那几个人，就是从这儿上岸的。我姐叫许遥。那晚她带着图出海接人，后来就没再回过盐镇。」';
          read('map', tide, story);
        } else return false;
      } else if (at('atlantis', 'city') && id === 'ledger') read(id, main);
      else if (at('atlantis', 'city') && id === 'receipt') read(id, tide);
      else if (at('atlantis', 'pearlCave') && id === 'decree') read(id, main);
      else if (at('atlantis', 'sanctum') && id === 'watch' && known('king')) read(id, tide);
      else if ((at('atlantis', 'sanctum') || at('atlantis', 'shipwreck')) && id === 'escort' && known('villageInvitation')) escort();
      else return refuge()?.interact(id) || false;
      return true;
    }

    function found(id) {
      const [title] = main[id] || tide[id];
      log(title + ' · 已记入日记', 'sys');
    }

    return {known, openRefuge, diary, informant, interact, findBottle, found, routeHint, canChooseLighthouse, afterVictory};
  }

  return {create};
})();
