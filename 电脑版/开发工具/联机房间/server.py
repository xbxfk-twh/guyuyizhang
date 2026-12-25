"""Room transport for the full game. The browser runs all survival rules."""
import argparse
from contextlib import closing
from functools import partial
import hashlib
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
import os
from pathlib import Path
import re
import secrets
import sqlite3
from threading import Lock
import time

import battle_field
import battle_store
import camp

API = '/coop/v2'
ICE_SERVERS = json.loads(os.environ.get('GUYU_ROOM_ICE_SERVERS', '[]'))
VERSION = 2
PRESENCE_TTL = 8
ROOM_LIMIT = 10000
BODY_LIMIT = 4 * 1024 * 1024
WEB = Path(__file__).resolve().parents[2] / '孤屿遗章-游戏 - 发布'
ORIGINS = {'https://guyuyizhang.top:8443', 'https://guyuyizhang.top',
           'https://appassets.androidplatform.net'}
MATERIALS = {'wood', 'branch', 'stone', 'bamboo', 'thatch'}


class Invalid(ValueError):
    def __init__(self, message, status=400):
        super().__init__(message)
        self.status = status


def require(condition, message, status=400):
    if not condition:
        raise Invalid(message, status)


def token_hash(token):
    require(isinstance(token, str) and re.fullmatch('[a-f0-9]{64}', token), '座位凭据无效。')
    return hashlib.sha256(token.encode()).hexdigest()


def selector(value):
    return isinstance(value, str) and re.fullmatch('[a-zA-Z][a-zA-Z0-9_-]{0,30}', value)


def snapshot(value):
    require(isinstance(value, dict) and set(value) == {'save', 'meta'}, '存档不完整。')
    parts = []
    for key in ('save', 'meta'):
        raw = value[key]
        require(raw is None or isinstance(raw, str), '存档格式无效。')
        data = json.loads(raw) if raw else None
        require(raw is None or isinstance(data, dict), '存档格式无效。')
        parts.append(data)
    run, meta = parts
    require(run is None or (isinstance(run.get('inv'), dict) and isinstance(run.get('stats'), dict)
                            and selector(run.get('scene')) and isinstance(run.get('day'), int)),
            '旅程进度无效。')
    require(meta is None or isinstance(meta.get('nodes'), dict), '遗章记录无效。')
    return run, meta


class Rooms:
    def __init__(self, db, clock=time.monotonic, limit=ROOM_LIMIT):
        self.db, self.clock, self.limit = db, clock, limit
        self.epoch = secrets.token_hex(8)
        self.presence, self.worlds, self.lock = {}, {}, Lock()
        self.votes = {}
        with closing(self.connect()) as db:
            version = db.execute('PRAGMA user_version').fetchone()[0]
            tables = db.execute("SELECT name FROM sqlite_master WHERE type='table'").fetchall()
            if version != VERSION and (version or tables):
                raise RuntimeError('需要独立的第二版房间数据库，原数据库未迁移。')
            db.executescript('''
                PRAGMA journal_mode=WAL;
                CREATE TABLE IF NOT EXISTS room_v2(code TEXT PRIMARY KEY, stock TEXT NOT NULL DEFAULT '{}');
                CREATE TABLE IF NOT EXISTS seat_v2(
                    code TEXT NOT NULL REFERENCES room_v2(code), seat INTEGER NOT NULL, token TEXT UNIQUE NOT NULL,
                    revision INTEGER NOT NULL DEFAULT 0, save TEXT, meta TEXT, operation TEXT,
                    PRIMARY KEY(code, seat));
                PRAGMA user_version=2;
            ''')
            battle_store.install(db)
            fields = {row['name'] for row in db.execute('PRAGMA table_info(room_v2)')}
            if 'camp' not in fields:
                db.execute("ALTER TABLE room_v2 ADD COLUMN camp TEXT NOT NULL DEFAULT '{}'")
            if 'stock_revision' not in fields:
                db.execute('ALTER TABLE room_v2 ADD COLUMN stock_revision INTEGER NOT NULL DEFAULT 0')
            if 'world_minute' not in fields:
                db.execute('ALTER TABLE room_v2 ADD COLUMN world_minute REAL')

    def connect(self):
        db = sqlite3.connect(self.db, timeout=4)
        db.row_factory = sqlite3.Row
        db.execute('PRAGMA foreign_keys=ON')
        return db

    def public(self, db, seat, saved_clock, project, location, work, name, voice, encounter, action, data):
        code, number = seat['code'], seat['seat']
        with self.lock:
            at = self.clock()
            world = self.worlds.get(code)
            if world is None:
                minute = max(480, saved_clock or 0)
                for row in db.execute('SELECT save FROM seat_v2 WHERE code=?', (code,)):
                    if row['save']:
                        saved = json.loads(row['save'])
                        saved_minute = saved.get('minute', 480)
                        if type(saved_minute) is int:
                            minute = max(minute, (saved['day'] - 1) * 1440 + saved_minute)
                world = self.worlds[code] = [minute, at]
            first, last = (self.presence.get((code, n)) for n in (1, 2))
            cursor = world[1]
            while cursor < at:
                active = [entry for entry in (first, last)
                          if entry and entry[1]['scene'] and cursor < entry[0] + PRESENCE_TTL]
                if not active:
                    break
                until = min(at, *(entry[0] + PRESENCE_TTL for entry in active))
                rate = 3 if any(entry[1]['work'] in ('travel', 'craft', 'gather', 'build', 'rest', 'sleep') for entry in active) else .2
                world[0] += rate * (until - cursor)
                cursor = until
            world[1] = at
            if action == 'leave':
                self.presence.pop((code, number), None)
            else:
                self.presence[(code, number)] = (at, {'scene': location.get('scene'), 'zone': location.get('zone'), 'work': work, 'name': name, 'voice': voice,
                                                     'encounter': encounter and encounter['id']} | ({'battle': data['battleStatus']} if data.get('battleStatus') else {}))
                # These two voluntary jobs are presence only. No arbitrary chat or inventory effects.
                if (data.get('errand') in ('wood', 'thatch') and camp.shelter_unlocked(project)
                        and camp.progress(project)[data['errand']] > 0):
                    self.presence[(code, number)][1]['errand'] = data['errand']
                if location.get('scene') == 'atlantis' and location.get('zone') == 'shipwreck' and not work and not encounter:
                    signal = self.presence[(code, number)][1]
                    signal['wantsHelp'] = data.get('wantsHelp') is True
                    remaining = data.get('braceMs')
                    if type(remaining) is int and 0 < remaining <= 30000:
                        signal['hold_until'] = at + min(2, remaining/1000)
            peer = self.presence.get((code, 3 - number))
            active = [entry[1] for n in (1, 2) if (entry := self.presence.get((code, n)))
                      and entry[1]['scene'] and at - entry[0] < PRESENCE_TTL]
            rate = 3 if any(entry['work'] not in (None, 'combat') for entry in active) else .2 if active else 0
            peer = dict(peer[1]) if peer and at - peer[0] < PRESENCE_TTL else None
            if peer and 'hold_until' in peer:
                held = peer.pop('hold_until') > at
                if held and location.get('scene') == 'atlantis' and location.get('zone') == 'shipwreck' and not work and not encounter:
                    peer['brace'] = True
            fight, invitation = self.battle(db, code, number, location, encounter, action, data, peer, at)
            rest = camp.night(db, project, seat, action, data, self.presence, self.votes, at, PRESENCE_TTL, world, require)
            return peer, {'minute': world[0], 'rate': rate, 'stamp': at, 'epoch': self.epoch}, fight, invitation, rest

    def battle(self, db, code, seat, location, encounter, action, data, peer, now):
        place = (location.get('scene'), location.get('zone'))
        active = battle_store.load(db, code, encounter and encounter['id'], self.epoch, now)
        if encounter and not active and encounter['owner'] and place[0]:
            active = {
                'id': encounter['id'], 'enemy': encounter['enemy'], 'hp': encounter['initial'],
                'max': encounter['max'], 'members': {seat}, 'hits': {}, 'place': place,
                'field': battle_field.create(encounter['field'], seat, now) if encounter.get('field') else None,
            }
            count = encounter.get('count', 1)
            if active['field'] and count > 1:
                battle_field.squad(active['field'], count, active['hp'], active['max'])
                active['hp'] *= count
                active['max'] *= count
            if active['field'] and active['enemy'] == 'pirateBoss':
                active['field']['captain'] = True
        invite_id = peer and peer.get('encounter')
        invitation = (active if active and active['id']==invite_id else
                      battle_store.load(db, code, invite_id, self.epoch, now))
        if invitation and (invitation['place'] != place or not invitation['hp']):
            invitation = None
        if action == 'battle_join':
            require(invitation and data.get('battleId') == invitation['id'], '队友已离开战场或战斗已结束。', 409)
            invitation['members'].add(seat)
            active = invitation
            invitation = None
        elif invitation and seat in invitation['members']:
            invitation = None
        if active and (seat not in active['members'] or active['place'] != place):
            active = None
        if action == 'battle_hit':
            require(active and data.get('battleId') == active['id'], '合战已经结束。', 409)
            seq, damage = data.get('seq'), data.get('damage')
            require(type(seq) is int and 0 < seq < 1000000 and type(damage) is int
                    and 0 <= damage <= active['max'], '伤害结算无效。')
            if seq > active['hits'].get(seat, 0):
                units = (active['field'] or {}).get('units')
                if units:
                    hits = data.get('parts')
                    require(isinstance(hits, list) and len(hits) == len(units)
                            and all(type(n) is int and 0 <= n <= u['max'] for n, u in zip(hits, units))
                            and sum(hits) == damage, '多个目标的伤害未核对。')
                    for unit, amount in zip(units, hits):
                        unit['hp'] = max(0, unit['hp'] - amount)
                    active['hp'] = sum(u['hp'] for u in units)
                else:
                    active['hp'] = max(0, active['hp'] - damage)
                active['hits'][seat] = seq
                if damage and active['field']:
                    hit_pet = data.get('petHit') is True and seat in active['field']['pets']
                    active['field']['lastHit'] = (seat, hit_pet)
        if active:
            field = active['field']
            if field:
                battle_field.join(field, seat, data.get('battleStatus'), now, data.get('formationDepth'))
                if action == 'battle_step':
                    require(active['hp'] and data['battleId'] == active['id'], '合战已经结束。', 409)
                    present = [number for number in active['members']
                               if (entry := self.presence.get((code, number)))
                               and now - entry[0] < PRESENCE_TTL and entry[1]['encounter'] == active['id']]
                    battle_field.step(field, seat, data, present, now)
        elif action == 'battle_step':
            raise Invalid('合战已经结束。', 409)

        if active:
            battle_store.store(db, code, active, self.epoch)

        def summary(fight):
            if not fight:
                return None
            result = ({key: fight[key] for key in ('id', 'enemy', 'hp', 'max')}
                      | {'joined': len(fight['members']), 'ack': fight['hits'].get(seat, 0)})
            if fight['field'] and fight['field'].get('units'):
                result['count'] = len(fight['field']['units'])
            if fight['field'] and fight is active:
                result['field'] = battle_field.public(fight['field'], seat, now)
            return result
        return summary(active), summary(invitation)

    def request(self, data):
        require(isinstance(data, dict), '请求无效。')
        action = data.get('action')
        require(action in ('create', 'join', 'resume', 'state', 'write', 'supply', 'leave', 'battle_join', 'battle_hit', 'battle_step', 'night'), '操作无效。')
        digest = token_hash(data.get('token'))
        code = data.get('code')
        require(action == 'create' or isinstance(code, str) and re.fullmatch('[A-F0-9]{8}', code), '房间码无效。')
        location = data.get('location', {})
        work = data.get('work')
        require(isinstance(location, dict) and all(location.get(k) is None or selector(location[k])
                                                  for k in ('scene', 'zone')), '位置无效。')
        require(work in (None, 'travel', 'craft', 'gather', 'build', 'rest', 'sleep', 'combat'), '行动无效。')
        name = data.get('name', '')
        require(isinstance(name, str) and len(name) <= 16, '名字无效。')
        if action in ('write', 'supply'):
            body = data.get('body')
            run, _ = snapshot(body)
            base = data.get('base')
            require(type(base) is int and base >= 0, '修订号无效。')
            if action == 'write' and 'operation' in data:
                require(isinstance(data['operation'], str) and re.fullmatch('[a-f0-9]{32}', data['operation']),
                        '存档操作编号无效。')
        encounter = data.get('encounter')
        if encounter is not None:
            require(isinstance(encounter, dict) and isinstance(encounter.get('id'), str)
                    and re.fullmatch('[a-f0-9]{32}', encounter['id']) and selector(encounter.get('enemy'))
                    and type(encounter.get('owner')) is bool and type(encounter.get('max')) is int
                    and type(encounter.get('initial')) is int and 0 < encounter['initial'] <= encounter['max'] <= 100000,
                    '战场数据无效。')
            field = encounter.get('field')
            count = encounter.get('count', 1)
            require(type(count) is int and 1 <= count <= 5 and (count == 1 or bool(field)), '敌人数量无效。')
            if field is not None:
                require(isinstance(field, dict) and all(type(field.get(key)) is int for key in ('range', 'speed', 'depth'))
                        and type(field.get('formation', False)) is bool
                        and 1 <= field['range'] <= 5 and 1 <= field['speed'] <= 60 and 2 <= field['depth'] < battle_field.ROWS,
                        '战场距离无效。')
        if action == 'battle_step':
            act = data.get('moveAction')
            require(isinstance(act, str) and act in battle_field.ACTIONS
                    and isinstance(data.get('operation'), str) and re.fullmatch('[a-f0-9]{24}', data['operation'])
                    and type(data.get('speed')) in (int, float) and 1 <= data['speed'] <= 60
                    and type(data.get('reach')) is int and 0 <= data['reach'] <= 5
                    and ('targetIndex' not in data or type(data['targetIndex']) is int and 0 <= data['targetIndex'] < 5)
                    and ('smoke' not in data or type(data['smoke']) is bool)
                    and ('shield' not in data or type(data['shield']) is bool)
                    and ('aid' not in data or data['aid'] in ('block', 'push', 'ink', 'guard'))
                    and isinstance(data.get('battleId'), str)
                    and (act != 'move' or isinstance(data.get('direction'), str) and data['direction'] in battle_field.DIRECTIONS),
                    '战斗行动无效。')
        formation_depth = data.get('formationDepth')
        require(formation_depth is None or type(formation_depth) is int and formation_depth in (0, 2), '起始站位无效。')
        battle_status = data.get('battleStatus')
        if battle_status is not None:
            require(encounter and isinstance(battle_status, dict)
                    and type(battle_status.get('lane')) is int and 0 <= battle_status['lane'] < battle_field.LANES
                    and type(battle_status.get('depth')) is int and 0 <= battle_status['depth'] < battle_field.ROWS
                    and battle_status.get('color') in ('violet', 'mint', 'rose', 'navy', 'gold', 'berry')
                    and (battle_status.get('aim') is None or type(battle_status['aim']) is int and 1 <= battle_status['aim'] <= 5)
                    and type(battle_status.get('reach')) is int and 1 <= battle_status['reach'] <= 3
                    and battle_status.get('stance') in (None, 'attack', 'guard')
                    and battle_status.get('pet') in (None, 'dog', 'crab', 'cuttle', 'shrew')
                    and (battle_status.get('identity') is None or selector(battle_status['identity'])), '站位数据无效。')
            require(type(battle_status.get('down', False)) is bool, '救援状态无效。')
            data['battleStatus'] = {key: battle_status.get(key) for key in ('lane', 'depth', 'color', 'aim', 'reach', 'identity', 'pet', 'stance', 'down')}
        voice = data.get('voice')
        if voice is not None:
            require(isinstance(voice, dict) and isinstance(voice.get('id'), str)
                    and re.fullmatch('[a-f0-9]{16}', voice['id']), '语音状态无效。')
            signal = voice.get('signal')
            if signal is not None:
                require(isinstance(signal, dict) and signal.get('type') in ('offer', 'answer')
                        and isinstance(signal.get('to'), str) and re.fullmatch('[a-f0-9]{16}', signal['to'])
                        and isinstance(signal.get('sdp'), str) and 0 < len(signal['sdp']) <= 32768, '语音会话无效。')
            voice = {'id': voice['id'], 'signal': signal}
        with closing(self.connect()) as db, db:
            if encounter or action in ('create', 'join', 'write', 'supply', 'leave', 'battle_join', 'battle_hit', 'battle_step', 'night'):
                db.execute('BEGIN IMMEDIATE')
            columns = 'code,seat,revision,operation' if action in ('state', 'leave') else '*'
            seat = db.execute(f'SELECT {columns} FROM seat_v2 WHERE token=?', (digest,)).fetchone()
            if not seat and action in ('create', 'join'):
                if action == 'create':
                    count = db.execute('SELECT COUNT(*) FROM room_v2').fetchone()[0]
                    require(count < self.limit, '房间已达上限。', 503)
                    while True:
                        code = secrets.token_hex(4).upper()
                        if db.execute('INSERT OR IGNORE INTO room_v2(code) VALUES (?)', (code,)).rowcount:
                            break
                else:
                    require(db.execute('SELECT 1 FROM room_v2 WHERE code=?', (code,)).fetchone(), '找不到房间。', 404)
                    require(not db.execute('SELECT 1 FROM seat_v2 WHERE code=? AND seat=2', (code,)).fetchone(),
                            '房间已有两位玩家。', 409)
                number = 1 if action == 'create' else 2
                db.execute('INSERT INTO seat_v2(code,seat,token) VALUES(?,?,?)', (code, number, digest))
                seat = db.execute('SELECT * FROM seat_v2 WHERE token=?', (digest,)).fetchone()
            require(seat and (action == 'create' or seat['code'] == code), '无法凭此座位进入房间。', 403)
            code = seat['code']
            room = db.execute('SELECT stock,stock_revision,world_minute,camp FROM room_v2 WHERE code=?', (code,)).fetchone()
            project = json.loads(room['camp'])
            stock = json.loads(room['stock'])
            stock_revision = room['stock_revision']
            if action in ('write', 'supply'):
                same = (seat['save'], seat['meta']) == (body['save'], body['meta'])
                operation = data.get('operation')
                replay = same and seat['revision'] == base + 1 and seat['operation'] == operation
                if not replay:
                    require(base == seat['revision'], '房间存档已在另一处更新。本机记录仍保留。', 409)
                    if action == 'supply':
                        self.change_stock(seat, stock, run, data, project)
                        stock_revision += 1
                    if action == 'supply' or not same:
                        db.execute('UPDATE seat_v2 SET revision=revision+1,save=?,meta=?,operation=? WHERE token=?',
                                   (body['save'], body['meta'], operation, digest))
                        seat = db.execute('SELECT * FROM seat_v2 WHERE token=?', (digest,)).fetchone()
            # Only a committed seat save can reveal the site to both players.
            if action in ('write', 'resume', 'supply') and not camp.shelter_unlocked(project):
                saved = (json.loads(seat['save']) if seat['save'] else None) if action == 'resume' else run
                if camp.met_companion(saved):
                    project['metCompanion'] = True
                    db.execute('UPDATE room_v2 SET camp=? WHERE code=?', (json.dumps(project), code))
            peer, clock, battle, invitation, rest = self.public(db, seat, room['world_minute'], project, location, work, name, voice, encounter, action, data)
            if action == 'supply' and not replay:
                camp.remember_work(project, seat['seat'], data, clock['minute'])
                db.execute('UPDATE room_v2 SET camp=?,stock=?,stock_revision=? WHERE code=?',
                           (json.dumps(project), json.dumps(stock), stock_revision, code))
            if action in ('write', 'supply', 'leave', 'night'):
                db.execute('UPDATE room_v2 SET world_minute=max(coalesce(world_minute,0),?) WHERE code=?',
                           (clock['minute'], code))
        response = {'code': code, 'seat': seat['seat'], 'revision': seat['revision'], 'stock': stock,
                        'writeOp': seat['operation'],
                    'peer': peer, 'clock': clock, 'battle': battle, 'invitation': invitation,
                    'stockRevision': stock_revision, 'shelter': camp.portrait(project, seat['seat']), 'night': rest}
        if action in ('create', 'join', 'resume'):
            response['body'] = {key: seat[key] for key in ('save', 'meta')}
            response['iceServers'] = ICE_SERVERS
        return response

    @staticmethod
    def change_stock(seat, stock, run, data, project):
        item, delta, operation = data.get('item'), data.get('delta'), data.get('operation')
        require(isinstance(operation, str) and re.fullmatch('[a-f0-9]{32}', operation), '操作编号无效。')
        require(isinstance(item, str) and item in MATERIALS and type(delta) is int and 1 <= abs(delta) <= 200,
                '每次可存取 1 至 200 份基础材料。')
        require(data.get('purpose') in (None, 'box', 'roof'), '请确认材料用途。')
        previous = json.loads(seat['save']) if seat['save'] else {}
        require(run and previous.get('_runId') and previous['_runId'] == run.get('_runId')
                and previous.get('scene') == run.get('scene') == 'camp'
                and not any(state.get(flag) for state in (previous, run) for flag in ('death', 'ending', 'combat')), '仅可在营地存取。')
        before = previous['inv'].get(item, 0)
        after = run['inv'].get(item, 0)
        require(type(before) is int and type(after) is int and after >= 0 and after - before == delta,
                '背包物品数未匹配，未存取。')
        if data.get('purpose') == 'roof':
            camp.contribute(project, seat['seat'], item, delta, require)
            return
        remaining = stock.get(item, 0) - delta
        require(0 <= remaining <= 200, '共享箱库存不足或已满。')
        if remaining:
            stock[item] = remaining
        else:
            stock.pop(item, None)


def make_server(host, port, db, api_only=False):
    rooms = Rooms(db)

    class Handler(SimpleHTTPRequestHandler):
        protocol_version = 'HTTP/1.0'

        def setup(self):
            super().setup()
            self.connection.settimeout(12)

        def origin_allowed(self):
            origin = self.headers.get('Origin')
            if api_only:
                return origin is None or origin in ORIGINS
            bound, port = self.server.server_address[:2]
            authority = self.headers.get('Host') or ''
            allowed = {f'{bound}:{port}'}
            if bound == '127.0.0.1':
                allowed.add(f'localhost:{port}')
            return authority in allowed and (origin is None or origin == 'http://' + authority)

        def response(self, status, obj=None):
            self.send_response(status)
            origin = self.headers.get('Origin')
            if origin and self.origin_allowed():
                self.send_header('Access-Control-Allow-Origin', origin)
                self.send_header('Vary', 'Origin')
            self.send_header('Access-Control-Allow-Methods', 'POST, OPTIONS')
            self.send_header('Access-Control-Allow-Headers', 'Content-Type')
            self.send_header('Cache-Control', 'no-store')
            body = json.dumps(obj, ensure_ascii=False).encode() if obj is not None else b''
            self.send_header('Content-Type', 'application/json; charset=utf-8')
            self.send_header('Content-Length', str(len(body)))
            self.end_headers()
            if body:
                self.wfile.write(body)

        def do_GET(self):
            if api_only or self.path == API:
                self.response(404)
            else:
                super().do_GET()

        def do_HEAD(self):
            if api_only or self.path == API:
                self.response(404)
            else:
                super().do_HEAD()

        def do_OPTIONS(self):
            self.response(204 if self.path == API and self.origin_allowed() else 404)

        def do_POST(self):
            if self.path != API or not self.origin_allowed():
                self.response(404)
                return
            try:
                size = int(self.headers.get('Content-Length', '0'))
                require(0 < size <= BODY_LIMIT, '存档已超过联机大小限制。', 413)
                result = rooms.request(json.loads(self.rfile.read(size)))
            except Invalid as error:
                self.response(error.status, {'error': str(error)})
            except (ValueError, RecursionError):
                self.response(400, {'error': '请求格式错误。'})
            except sqlite3.Error:
                self.response(503, {'error': '房间暂不可用，请重试。'})
            else:
                self.response(200, result)

    class RoomHTTP(ThreadingHTTPServer):
        request_queue_size = 128

    return RoomHTTP((host, port), partial(Handler, directory=WEB))


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description='《孤屿遗章》完整游戏的双人房间')
    parser.add_argument('--host', default='127.0.0.1')
    parser.add_argument('--port', type=int, default=8088)
    parser.add_argument('--db', type=Path, default=Path(__file__).with_name('rooms-v2.sqlite3'))
    parser.add_argument('--api-only', action='store_true')
    args = parser.parse_args()
    with make_server(args.host, args.port, args.db, args.api_only) as server:
        suffix = API if args.api_only else '/?coop=1'
        print(f'双人房间 http://{args.host}:{server.server_port}{suffix}', flush=True)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass
