/* 双人房间负责连接、每席存档和动画节奏，正式 Game 继续负责游戏规则。 */
const CoopSession = (() => {
  const LIST = 'guyu_room_v2_seats';
  const OPEN = 'guyu_room_v2_opening';
  const MAIN = 'guyuyizhang_save';
  const META = 'guyuyizhang_meta';
  const JOURNAL = 'guyuyizhang_write_journal';
  const EMPTY = {save:null,meta:null};
  const MATERIALS = Object.freeze(['wood','branch','stone','bamboo']);
  const ACTIVITIES = ['travel','craft','gather','build','rest','sleep'];
  const NAME_KEY='guyuyizhang_player_name';
  const COLOR_KEY='guyuyizhang_battle_color';
  const colors=Object.freeze({violet:'#703eaa',mint:'#117152',rose:'#aa3154',navy:'#294eab',gold:'#83620d',berry:'#8b356d'});
  let customName='', color='';
  try {
    customName=localStorage.getItem(NAME_KEY)||'';
    color=localStorage.getItem(COLOR_KEY)||'';
  } catch (_) {}
  if(!Object.hasOwn(colors,color)){
    const palette=Object.keys(colors);
    color=palette[crypto.getRandomValues(new Uint8Array(1))[0]%palette.length];
    try {localStorage.setItem(COLOR_KEY,color);} catch (_) {}
  }
  function battleColor(){return color;}
  const names=['拾潮人','听风客','数星人','捡贝客','追雾人','守灯人','看云人','写浪客'];
  function playerName() {
    const id=current?.credential;
    return customName || (id ? names[(parseInt(id.code,16)+id.seat)%names.length] : names[0]);
  }
  function rename(value, nextColor) {
    customName=Array.from(value.trim().replace(/[\p{C}]/gu,'')).slice(0,16).join('');
    if(Object.hasOwn(colors,nextColor))color=nextColor;
    try {localStorage.setItem(NAME_KEY,customName);localStorage.setItem(COLOR_KEY,color);} catch (_) {}
    start();
  }
  let current = null;

  function read(key, fallback) {
    const value = localStorage.getItem(key);
    return value === null ? fallback : JSON.parse(value);
  }
  function write(key, value) { localStorage.setItem(key, JSON.stringify(value)); }
  function seats() { return Object.values(read(LIST, {})); }
  function randomHex(size) {
    return Array.from(crypto.getRandomValues(new Uint8Array(size)), b => b.toString(16).padStart(2,'0')).join('');
  }
  function endpoint() {
    if(window.GUYU_OFFICIAL_WEB)return location.origin+'/coop/v3';
    return location.protocol==='http:' ?
      location.origin+'/coop/v2' : 'https://guyuyizhang.top:8443/coop/v2';
  }
  async function request(action, credential, payload={}) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 6500);
    try {
      const response = await fetch(endpoint(), {method:'POST', credentials:'omit', cache:'no-store',
        headers:{'Content-Type':'application/json'}, body:JSON.stringify({action,...credential,...payload}), signal:controller.signal});
      if (![200,400,403,404,409,413,503].includes(response.status)) throw new Error();
      const result = await response.json();
      if (!response.ok) {
        const error = new Error(result.error || '房间暂不可用，请重试。');
        error.status = response.status;
        throw error;
      }
      if (!/^[A-F0-9]{8}$/.test(result.code) || ![1,2].includes(result.seat) ||
          !Number.isSafeInteger(result.revision) || result.revision < 0) throw new Error();
      return result;
    } catch (error) {
      if (error.status) throw error;
      throw new Error('暂时连接不上双人房间，请重试。');
    } finally { clearTimeout(timer); }
  }
  function pair(record) { return {save:record.keys[MAIN] || null,meta:record.keys[META] || null}; }
  function same(a,b) { return a?.save===b?.save && a?.meta===b?.meta; }
  function stamp(body) {
    return [JSON.parse(body.save || 'null')?._rev || 0,JSON.parse(body.meta || 'null')?._accountRev || 0].join('/');
  }
  function point(room) {
    const c=Game.S()?.combat;
    const field=c?.roomEncounter && CombatField.open(c);
    const fighter=field&&CompanionCare.fighter(Game.S());
    const status=field?{lane:field.player.lane,depth:field.player.depth,color,aim:field.aim,reach:CombatField.weaponRange(Game.myAttackRange()),identity:Game.S().identity,pet:fighter?.id,
      stance:fighter?(CompanionBattle.guard(Game.S(),fighter)?'guard':'attack'):undefined}:null;
    return {location:room.position(),work:c?'combat':room.work,name:playerName(),encounter:c?.roomEncounter,
      battleStatus:status,...(field?{formationDepth:CombatField.playerStartDepth(Game.S().equipment)}:{}),
      voice:room.voice && {id:room.voice.id,signal:room.voice.signal}};
  }
  function worldMinute(now=performance.now()) {
    if (!current?.clock) return null;
    const {minute,rate,at}=current.clock;
    const estimate=minute+(current.connected?rate:0)*Math.min(1800,Math.max(0,now-at))/1000;
    current.displayMinute=Math.max(current.displayMinute||0,estimate);
    return current.displayMinute;
  }
  function announce() { window.dispatchEvent(new Event('guyu-room-update')); }
  function present(room,result) {
    if (room !== current) return;
    const before = room.connected && JSON.stringify([room.peer,room.stock,room.invitation]);
    const nextClock=result.clock;
    if (Number.isFinite(nextClock?.minute) && [0,.2,3].includes(nextClock.rate)
        && (!room.clock || nextClock.epoch!==room.clock.epoch || nextClock.stamp>=room.clock.stamp)) {
      room.clock={...nextClock,at:performance.now()};
      room.peer=result.peer;
      room.invitation=result.invitation||null;
      if (result.battle) syncBattle(room,result.battle);
      if (room.voice) void updateVoice(room);
    } else if (room.hit && room.hit.battleId===result.battle?.id && result.battle.ack>=room.hit.seq) {
      room.hit=null;
    }
    if (result.stockRevision >= (room.stockRevision ?? -1)) {
      room.stock=result.stock;
      room.stockRevision=result.stockRevision;
    }
    room.connected = true;
    if (room.refreshBattle||before!==JSON.stringify([room.peer,room.stock,room.invitation])){
      room.refreshBattle=false;
      announce();
    }
  }
  function roomKey({code,seat}) { return 'guyu_room_v2_'+code+'_'+seat; }
  function update(room, updateRecord) {
    const record = read(room.key,null);
    if (!record) throw new Error('本机房间记录无法读取。');
    updateRecord(record);
    write(room.key,record);
    room.pending = !!record.pending;
  }
  function install(record, body, revision) {
    const old = pair(record);
    const run = body.save && JSON.parse(body.save);
    if (old.save && old.save !== body.save) record.keys.guyuyizhang_save_bak = old.save;
    if (old.meta && old.meta !== body.meta) record.keys.guyuyizhang_meta_bak = old.meta;
    if (body.save) record.keys[MAIN] = body.save;
    if (body.meta) record.keys[META] = body.meta;
    if (run) record.keys.guyuyizhang_rev = String(run._rev || 0);
    if (body.save) record.keys.guyuyizhang_savedAt = String(Date.now());
    record.revision = revision;
    record.stamp = stamp(body);
  }
  function validateBody(body) {
    if (!body || (body.save !== null && !Game.validSave(JSON.parse(body.save))) ||
        (body.meta !== null && !SaveCodec.validMeta(JSON.parse(body.meta)))) throw new Error('房间存档无法读取。');
  }
  function configure(credential,result,position) {
    const key = roomKey(credential);
    const record = read(key,{keys:{},revision:0,stamp:'0/0',pending:null});
    validateBody(result.body);
    // 失去确认响应时，依靠座位修订号与档案内容判断已完成的写入。
    const local = pair(record);
    if (record.pending) {
      if (result.revision === record.revision+1 && same(record.pending.body,result.body)) {
        install(record,result.body,result.revision);
        record.pending = null;
      } else if (result.revision !== record.revision) {
        throw new Error('共享箱操作尚未核对，本机记录已保留。');
      }
    } else if (result.revision !== record.revision) {
      if (!same(local,result.body) && (record.keys[JOURNAL] || stamp(local)!==record.stamp)) {
        throw new Error('房间存档和本机进度都更新过，本机记录已保留。');
      }
      if ((local.save && !result.body.save) || (local.meta && !result.body.meta)) {
        throw new Error('服务器缺少原记录，本机存档已保留。');
      }
      install(record,result.body,result.revision);
    }
    write(key,record);
    const storage = {
      getItem:k => read(key,null)?.keys[k] ?? null,
      setItem:(k,v) => update(room,r => {r.keys[k]=String(v);}),
      removeItem:k => update(room,r => {delete r.keys[k];})
    };
    const room = {credential,key,storage,position,work:null,peer:null,stock:{},connected:false,
      polling:false,saving:null,timer:null,failed:null,pending:!!record.pending,iceServers:result.iceServers||[]};
    current = room;
    present(room,result);
    return room;
  }
  async function open(action, code, position) {
    if (action==='join' && read(LIST,{})[code]) action='resume';
    let credential;
    if (action==='resume') {
      credential = read(LIST,{})[code];
      if (!credential) throw new Error('此设备没有这个房间的座位。');
    } else {
      const pending = read(OPEN,null);
      credential = pending?.action===action && pending.code===code ? pending.credential : {code,token:randomHex(32)};
      write(OPEN,{action,code,credential});
    }
    let result;
    try { result = await request(action,{code:credential.code,token:credential.token}); }
    catch (error) {
      if (error.status && action!=='resume') localStorage.removeItem(OPEN);
      throw error;
    }
    credential = {...credential,code:result.code,seat:result.seat};
    write(LIST,{...read(LIST,{}),[result.code]:credential});
    if (action!=='resume') localStorage.removeItem(OPEN);
    const room = configure(credential,result,position);
    try {
      const pending = read(room.key,null).pending;
      if (pending) await completeSupply(room,pending);
    } catch (error) {
      stop();
      throw error;
    }
    if (!room.clock) {
      stop();
      throw new Error('房间服务器需要更新后才能同步世界时间。');
    }
    return result.code;
  }
  function reschedule(room,delay) {
    if (room!==current) return;
    clearTimeout(room.timer);
    room.timer = setTimeout(() => beat(room),delay);
  }
  async function beat(room) {
    if (room!==current || room.polling) return;
    room.polling = true;
    try {
      if (document.hidden) {
        if (room.connected) await request('leave',room.credential);
        room.connected = false;
        return;
      }
      present(room,await request('state',room.credential,point(room)));
      if (room.hit) await sendHit(room);
      await flush(room);
    } catch (error) {
      if (room.connected) {room.connected=false;room.peer=null;announce();}
    } finally {
      room.polling = false;
      reschedule(room,document.hidden ? 4000 : 650);
    }
  }
  function start() { if (current) reschedule(current,0); }
  function stop() {
    const room = current;
    if (!room) return;
    closeVoice(room);
    current = null;
    clearTimeout(room.timer);
    const leave = () => request('leave',room.credential).catch(()=>{});
    if (room.saving) void room.saving.finally(leave);
    else void leave();
    announce();
  }
  function flush(room=current) {
    if (!room) return Promise.resolve({ok:true});
    if (room.saving) return room.saving.then(result=>result.ok?flush(room):result);
    const record = read(room.key,null);
    if (record.pending || record.keys[JOURNAL]) return Promise.resolve({ok:false,reason:'上次房间写入尚未核对。'});
    const body = pair(record), stagedStamp = stamp(body);
    if (record.stamp===stagedStamp) return Promise.resolve({ok:true});
    room.saving = (async()=>{
      try {
        const result = await request('write',room.credential,{...point(room),base:record.revision,body});
        update(room,r=>{r.revision=result.revision;r.stamp=stagedStamp;});
        const hadError=!!room.failed;
        room.failed=null;
        present(room,result);
        if (hadError && room===current) announce();
        return {ok:true};
      } catch (error) {
        room.failed=error.message;
        announce();
        return {ok:false,reason:room.failed};
      }
    })().finally(()=>{room.saving=null;});
    return room.saving;
  }
  async function completeSupply(room,pending) {
    const {base,body,item,delta,operation} = pending;
    try {
      const result = await request('supply',room.credential,{...point(room),base,body,item,delta,operation});
      update(room,record=>{
        install(record,body,result.revision);
        record.pending=null;
      });
      present(room,result);
    } catch (error) {
      // 网络无响应时保留原请求，禁止同一个座位带着不确定的背包结算继续操作。
      if ([400,403,413].includes(error.status)) {
        update(room,record=>{record.pending=null;});
      }
      throw error;
    }
  }
  async function supply(item,delta,draft) {
    const room = current;
    if (!room) throw new Error('共享箱操作无效。');
    const pending = read(room.key,null).pending;
    if (pending) {await completeSupply(room,pending);return pending;}
    if (!MATERIALS.includes(item) || ![-1,1].includes(delta)) throw new Error('共享箱操作无效。');
    const result = await flush(room);
    if (!result.ok) throw new Error(result.reason);
    const record = read(room.key,null), body = draft(item,delta,pair(record));
    const next = {base:record.revision,body,item,delta,operation:randomHex(16)};
    update(room,r=>{r.pending=next;});
    await completeSupply(room,next);
    return next;
  }
  function scheduleAnimation(kind,base,minutes) {
    const room = current;
    if (!room || !ACTIVITIES.includes(kind)) return null;
    const cost=minutes>0?minutes:base*.003;
    room.work=kind;
    start();
    const started=performance.now(), initial=worldMinute(started);
    return {
      progress(now) {
        const run=Game.S();
        if (room!==current || !run || run.death || run.ending || run.combat) return -1;
        const visual=Math.max(0,(now-started)/base);
        const elapsed=initial===null?visual:Math.max(0,(worldMinute(now)-initial)/cost);
        return Math.min(1,visual,elapsed);
      },
      finish() { if (room===current) {room.work=null;start();} }
    };
  }
  function offerBattle(combat) {
    if (!current || current.joining || combat.roomEncounter || !ENEMIES[combat.enemy.id]
        || combat.enemy.boss || combat.enemy.storyOnly || combat.enemies.length!==1) return;
    const enemy=combat.enemies[0],board=CombatField.open(combat,Game.S().equipment);
    combat.roomEncounter={id:randomHex(16),enemy:combat.enemy.id,owner:true,
      initial:Math.ceil(enemy.ehp),max:Math.ceil(enemy.emax),
      field:{formation:true,range:CombatField.enemyRange(Game.enemyRangeOf(enemy)),speed:Math.max(1,Math.min(60,Math.round(enemy.spd))),depth:board.enemies.get(enemy).depth}};
    CombatField.open(combat).eventCursor=0;
    combat.roomHitSeq=0;
    start();
  }
  function canJoinBattle() {
    const room=current, run=Game.S();
    return !!(room?.connected && room.invitation && ENEMIES[room.invitation.enemy] &&
      run && !run.death && !run.ending && !run.combat && !run._roadAmbush && !room.work && !room.joining &&
      room.peer?.scene===run.scene && (room.peer.zone||null)===(run.zone||null));
  }
  async function joinBattle() {
    if(!canJoinBattle())return;
    const room=current, target=room.invitation, run=Game.S();
    room.joining=true;
    announce();
    try {
      const result=await request('battle_join',room.credential,{...point(room),battleId:target.id,
        formationDepth:CombatField.playerStartDepth(run.equipment)});
      if (room!==current || Game.S()!==run || run.combat || run.death || run.ending || !result.battle) return;
      Game.startFight([ENEMIES[target.enemy]],true);
      const combat=Game.S().combat;
      combat.roomEncounter={id:target.id,enemy:target.enemy,owner:false,initial:target.max,max:target.max};
      combat.roomHitSeq=result.battle.ack;
      present(room,result);
    } finally {room.joining=false;announce();start();}
  }
  function syncBattle(room,battle) {
    const combat=Game.S()?.combat;
    if (!combat || combat.roomEncounter?.id!==battle.id) return;
    if (room.hit?.battleId===battle.id && battle.ack>=room.hit.seq) room.hit=null;
    if (room.hit?.battleId===battle.id) return;
    const player=room.credential.seat;
    const board=CombatField.open(combat);
    const shared=battle.field;
    if(shared?.grid&&shared.actors[player]){
      const previous=board.shared;
      board.shared={...shared,until:performance.now()+shared.wait};
      board.allies=Object.entries(shared.actors).filter(([seat])=>Number(seat)!==player).map(([,position])=>position);
      if(shared.pets){
        board.pet=shared.pets[player]?{lane:shared.pets[player].lane,depth:shared.pets[player].depth}:null;
        for(const [seat,pet] of Object.entries(shared.pets))if(Number(seat)!==player)board.allies.push(pet);
      }
      Object.assign(board.player,shared.actors[player]);
      if(board.enemies.size)Object.assign(board.enemies.values().next().value,shared.enemy);
      CombatField.checkpoint(combat);
      if(board.eventCursor===undefined)board.eventCursor=shared.events.at(-1)?.seq||0;
      const recent=shared.events.filter(event=>event.seq>board.eventCursor);
      for(const event of recent)board.eventCursor=event.seq;
      if(recent.length)board.enemyActions=recent;
      if(previous?.target!==shared.target||previous?.turn!==shared.turn||recent.length||
          JSON.stringify(previous?.pets)!==JSON.stringify(shared.pets)||
          JSON.stringify(previous?.actors)!==JSON.stringify(shared.actors)||
          JSON.stringify(previous?.enemy)!==JSON.stringify(shared.enemy)) room.refreshBattle=true;
    }
    const hits=board.enemyActions?.filter(event=>event.target===player && event.seq>(board.appliedEnemy||0))||[];
    const enemy=combat.enemies[0] || combat.finalEnemies?.[0];
    if (!enemy) return;
    const changed=combat.ehp!==battle.hp || enemy.emax!==battle.max;
    enemy.ehp=combat.ehp=battle.hp;
    enemy.emax=battle.max;
    if (!battle.hp) {combat.finalEnemies=[enemy];Game.finishRoomBattle();}
    else {
      for(const hit of hits){
        if(Game.S()?.combat!==combat)break;
        board.appliedEnemy=hit.seq;
        Game.takeRoomStrike(hit);
      }
      if(changed||hits.length)Game.change();
    }
  }
  async function beginCombatAction(combat,act,direction,enemy) {
    const room=current,field=CombatField.open(combat);
    if(!room||!combat.roomEncounter)return {accepted:true};
    if(!field.shared&&!field.legacyRoom){
      const state=await request('state',room.credential,point(room));
      present(room,state);
      if(room!==current||Game.S()?.combat!==combat||state.battle?.id!==combat.roomEncounter.id)
        return {accepted:false};
      if(!state.battle.field?.grid)field.legacyRoom=true;
    }
    if(!field.shared)return {accepted:true};
    const action=Game.combatActionInfo(act,enemy);
    if(!action.available)return {accepted:false};
    const speed=Math.min(60,Math.max(1,Game.combatSpeed(action.ranged)));
    const operation=randomHex(12);
    const aid=CompanionAid.automatic(Game.S(),enemy);
    const payload={...point(room),battleId:combat.roomEncounter.id,operation,moveAction:act,reach:action.range,speed,direction,
      ...(aid?{aid}:{}),
      shield:act==='defend',smoke:!!combat.smoke};
    let result;
    try{result=await request('battle_step',room.credential,payload);}
    catch(error){
      if(error.status)throw error;
      result=await request('battle_step',room.credential,payload);
    }
    present(room,result);
    if(room!==current||Game.S()?.combat!==combat)return {accepted:false};
    const receipt=result.battle?.field?.receipt;
    if (receipt?.operation!==operation) return {accepted:false};
    if (receipt.accepted && receipt.aided && receipt.aided===aid)
      combat.log.push(CompanionAid.credit(Game.S(),receipt.aided));
    return receipt;
  }
  async function sendHit(room) {
    const hit=room.hit;
    if (!hit || room.sendingHit) return;
    room.sendingHit=true;
    try {
      const result=await request('battle_hit',room.credential,{...point(room),...hit});
      present(room,result);
    } catch (error) {
      if (error.status===409 && room.hit===hit) {
        room.hit=null;
        Game.releaseRoomBattle(hit.battleId);
      }
    } finally {room.sendingHit=false;}
  }
  function reportHit(combat,before) {
    if (!current || Game.S()?.combat!==combat || !combat.roomEncounter) return;
    const damage=Math.max(0,Math.round(before-combat.ehp));
    if (!damage) return;
    combat.roomHitSeq=(combat.roomHitSeq||0)+1;
    const last=(combat.enemies[0]||combat.finalEnemies?.[0])?.lastAttacker;
    current.hit={battleId:combat.roomEncounter.id,seq:combat.roomHitSeq,damage,petHit:!!last&&last!=='player'};
    void sendHit(current);
  }
  function closeVoice(room=current) {
    const voice=room?.voice;
    if (!voice) return;
    room.voice=null;
    voice.pc?.close();
    voice.stream?.getTracks().forEach(track=>track.stop());
    voice.audio?.remove();
    if (room===current) {start();announce();}
  }
  function listenVoice() {
    const room=current;
    if (!room || room.voice) return;
    if (typeof RTCPeerConnection!=='function') throw new Error('当前环境不可用，请通过 HTTPS 或独立版使用语音。');
    room.voice={id:randomHex(8),mic:false,signal:null,negotiating:false,state:'waiting'};
    start();
    announce();
  }
  async function toggleMic() {
    const room=current;
    if (!room || room.voice?.requestingMic) return;
    if (room.voice?.stream) {
      const voice=room.voice;
      voice.mic=!voice.mic;
      voice.stream.getAudioTracks().forEach(track=>{track.enabled=voice.mic;});
      await playVoice(voice);
      announce();
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia) throw new Error('当前环境不可用，请通过 HTTPS 或独立版使用语音。');
    const wasListening=!!room.voice;
    listenVoice();
    const voice=room.voice;
    voice.requestingMic=true;
    announce();
    try {
      const stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true},video:false});
      if (room!==current || room.voice!==voice) {
        stream.getTracks().forEach(track=>track.stop());
        return;
      }
      voice.mic=true;
      voice.stream=stream;
      if (voice.pc) {
        voice.pc.close();
        voice.pc=null;
        voice.id=randomHex(8);
        voice.signal=null;
        voice.state='waiting';
      }
    } catch (_) {
      if (!wasListening && room.voice===voice) closeVoice(room);
      throw new Error('未能开启麦克风，请检查设备和麦克风权限。');
    } finally {
      voice.requestingMic=false;
      start();
      announce();
    }
  }
  async function playVoice(voice=current?.voice) {
    if (!voice?.audio?.srcObject) return;
    try { await voice.audio.play(); voice.blockedPlayback=false; }
    catch (_) { voice.blockedPlayback=true; }
    announce();
  }
  function iceComplete(pc) {
    if (pc.iceGatheringState==='complete') return Promise.resolve();
    return new Promise(resolve=>{
      const finish=()=>{clearTimeout(timeout);pc.removeEventListener('icegatheringstatechange',changed);resolve();};
      const changed=()=>{if(pc.iceGatheringState==='complete')finish();};
      const timeout=setTimeout(finish,5500);
      pc.addEventListener('icegatheringstatechange',changed);
    });
  }
  async function updateVoice(room) {
    const voice=room.voice, peer=room.peer?.voice;
    if (voice.negotiating || (voice.requestingMic && !voice.pc)) return;
    if (voice.peer!==peer?.id) {
      voice.pc?.close();
      voice.pc=null;
      voice.signal=null;
      voice.blockedPlayback=false;
      voice.peer=peer?.id;
      voice.state='waiting';
    }
    if (!peer) return;
    const host=room.credential.seat===1;
    const remote=peer.signal?.to===voice.id ? peer.signal : null;
    if (!host && (!remote || remote.type!=='offer')) return;
    voice.negotiating=true;
    try {
      if (!voice.pc) {
        const pc=new RTCPeerConnection({iceServers:room.iceServers});
        voice.pc=pc;
        voice.audio ||= document.createElement('audio');
        voice.audio.autoplay=true;
        voice.audio.hidden=true;
        if (!voice.audio.isConnected) document.body.appendChild(voice.audio);
        if (voice.stream) pc.addTrack(voice.stream.getAudioTracks()[0],voice.stream);
        else if (host) pc.addTransceiver('audio',{direction:'recvonly'});
        pc.ontrack=event=>{
          voice.audio.srcObject=event.streams[0] || new MediaStream([event.track]);
          void playVoice(voice);
        };
        pc.onconnectionstatechange=()=>{
          if (voice.pc!==pc || room.voice!==voice) return;
          voice.state=pc.connectionState;
          if (voice.state==='connected' && voice.signal) {voice.signal=null;start();}
          announce();
        };
        if (!host) await pc.setRemoteDescription({type:remote.type,sdp:remote.sdp});
        await pc.setLocalDescription(await (host ? pc.createOffer() : pc.createAnswer()));
        await iceComplete(pc);
        if (room!==current || room.voice!==voice || voice.pc!==pc || room.peer?.voice?.id!==peer.id) return;
        voice.signal={type:pc.localDescription.type,sdp:pc.localDescription.sdp,to:peer.id};
        start();
      } else if (host && remote?.type==='answer' && !voice.pc.currentRemoteDescription) {
        await voice.pc.setRemoteDescription({type:remote.type,sdp:remote.sdp});
      }
    } catch (_) {voice.state='failed';announce();}
    finally {voice.negotiating=false;}
  }
  function voiceState() {
    const voice=current?.voice;
    return voice ? {mic:voice.mic,state:voice.requestingMic?'permission':voice.blockedPlayback?'play':voice.state} : null;
  }
  function status() {
    if (!current) return null;
    return {code:current.credential.code,seat:current.credential.seat,peer:current.peer,stock:current.stock,connected:current.connected,
      reason:current.failed,pending:current.pending,invitation:current.invitation};
  }
  return Object.freeze({open,seats,start,stop,flush,supply,scheduleAnimation,status,worldMinute,playerName,rename,battleColor,colors,listenVoice,toggleMic,playVoice,closeVoice,voiceState,offerBattle,canJoinBattle,joinBattle,reportHit,beginCombatAction,
    hitPending:()=>!!current?.hit,materials:MATERIALS,
    active:()=>!!current, storage:()=>current?.storage});
})();
