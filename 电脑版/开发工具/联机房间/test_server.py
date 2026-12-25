import concurrent.futures
from contextlib import closing
import json
from pathlib import Path
import sqlite3
import tempfile
import unittest
import unittest.mock

import battle_field as board
from server import Invalid, Rooms


def record(wood=2, revision=1, scene='camp'):
    return {'save': json.dumps({'inv': {'wood': wood}, 'day': 1, 'stats': {'hp': 90},
                                'scene': scene, '_runId': 'test-journey', '_rev': revision}),
            'meta': json.dumps({'nodes': {}, 'soul': 0})}


class RoomTest(unittest.TestCase):
    def setUp(self):
        self.data = tempfile.TemporaryDirectory()
        self.addCleanup(self.data.cleanup)
        self.path = Path(self.data.name) / 'room.sqlite'
        self.now = 0
        self.rooms = Rooms(self.path, clock=lambda: self.now)
        self.a, self.b = 'a'*64, 'b'*64
        self.code = self.rooms.request({'action': 'create', 'token': self.a})['code']

    def act(self, action, token=None, **fields):
        return self.rooms.request({'action': action, 'code': self.code,
                                   'token': token or self.a, **fields})

    def test_two_seats_and_retries(self):
        self.assertEqual(self.act('create')['code'], self.code)
        self.assertEqual(self.act('join', self.b)['seat'], 2)
        self.assertEqual(self.act('join', self.b)['seat'], 2)
        with self.assertRaisesRegex(Invalid, '两位'):
            self.act('join', 'c'*64)
        with self.assertRaisesRegex(Invalid, '无法凭'):
            self.act('resume', 'f'*64)

    def test_presence_exposes_only_public_state_and_expires(self):
        self.act('join', self.b)
        self.act('state', location={'scene': 'atlantis', 'zone': 'habitat'}, work='travel')
        peer = self.act('state', self.b)['peer']
        self.assertEqual(peer, {'scene': 'atlantis', 'zone': 'habitat', 'work': 'travel', 'name': '', 'voice': None, 'encounter': None})
        self.now += 10
        self.assertIsNone(self.act('state', self.b)['peer'])
        self.act('state')
        self.act('leave')
        self.assertIsNone(self.act('state', self.b)['peer'])

    def test_shared_clock_rates_and_disconnected_expiry(self):
        self.act('join', self.b)
        camp = {'scene': 'camp'}
        self.act('state', location=camp, work='combat')
        self.act('state', self.b, location=camp)
        self.now = 5
        same = self.act('state', location=camp, work='travel')['clock']
        self.assertAlmostEqual(same['minute'], 481)
        self.assertEqual(same['rate'], 3)
        self.now = 10
        same = self.act('state', self.b, location=camp, work='craft')['clock']
        self.assertAlmostEqual(same['minute'], 496)
        self.now = 40
        paused = self.act('state', self.b, location=camp)['clock']
        self.assertAlmostEqual(paused['minute'], 520)
        self.assertEqual(paused['rate'], .2)

    def test_shared_clock_restores_last_checkpoint_without_advancing_offline(self):
        camp = {'scene': 'camp'}
        self.act('state', location=camp, work='craft')
        self.now += 5
        stopped = self.act('leave')['clock']
        self.now += 86400
        self.rooms = Rooms(self.path, clock=lambda: self.now)
        resumed = self.act('resume')['clock']
        self.assertAlmostEqual(resumed['minute'], stopped['minute'])
        self.assertEqual(resumed['rate'], 0)
        self.assertNotEqual(resumed['epoch'], stopped['epoch'])

    def test_shared_encounter_is_local_and_hit_is_idempotent(self):
        self.act('join', self.b)
        encounter = {'id': 'e'*32, 'enemy': 'rabbit', 'owner': True, 'initial': 20, 'max': 20}
        self.act('state', location={'scene': 'forest'}, work='combat', encounter=encounter)
        self.assertIsNone(self.act('state', self.b, location={'scene': 'camp'})['invitation'])
        forest = {'scene': 'forest'}
        self.assertEqual(self.act('state', self.b, location=forest)['invitation']['id'], encounter['id'])
        joined = self.act('battle_join', self.b, location=forest, battleId=encounter['id'])
        self.assertEqual(joined['battle']['joined'], 2)
        retry = self.act('battle_join', self.b, location=forest, battleId=encounter['id'])
        self.assertEqual(retry['battle']['joined'], 2)
        hit = dict(location=forest, encounter={**encounter, 'owner': False}, battleId=encounter['id'], seq=1, damage=7)
        self.assertEqual(self.act('battle_hit', self.b, **hit)['battle']['hp'], 13)
        self.assertEqual(self.act('battle_hit', self.b, **hit)['battle']['hp'], 13)
        self.assertEqual(self.act('state', location=forest, encounter=encounter)['battle']['hp'], 13)

    def test_ink_and_guard_follow_shared_positions(self):
        place = {'scene': 'atlantis', 'zone': 'trench'}
        encounter = {'id': 'd'*32, 'enemy': 'atlSentry', 'owner': True, 'initial': 50, 'max': 50,
                     'field': {'formation': True, 'range': 3, 'speed': 8, 'depth': 5}}
        owner = dict(location=place, work='combat', encounter=encounter, formationDepth=2)
        self.act('state', **owner)

        def step(op, aid, action='defend'):
            self.now += 1
            return self.act('battle_step', **owner, battleId=encounter['id'], operation=op*24,
                            moveAction=action, direction='back', speed=10, reach=1,
                            shield=True, aid=aid)['battle']['field']

        ink = step('1', 'ink')
        self.assertEqual(ink['receipt']['aided'], 'ink')
        self.assertEqual(ink['events'], [])
        self.assertEqual(ink['aid']['used'], 1)
        step('2', 'ink', 'move')
        step('3', 'ink', 'move')
        guard = step('4', 'guard')
        self.assertEqual(guard['actors'][1]['depth'], 0)
        self.assertTrue(guard['events'][-1]['aidGuard'])
        self.assertEqual(guard['aid']['used'], 2)

    def test_shared_aid_budget_cooldown_and_retry(self):
        self.act('join', self.b)
        place = {'scene': 'forest', 'zone': 'clearing'}
        encounter = {'id': 'e'*32, 'enemy': 'boar', 'owner': True, 'initial': 26, 'max': 26,
                     'field': {'formation': True, 'range': 1, 'speed': 8, 'depth': 3}}
        owner = dict(location=place, work='combat', encounter=encounter, formationDepth=2)
        self.act('state', **owner)
        self.act('state', self.b, location=place)
        self.act('battle_join', self.b, location=place, battleId=encounter['id'], formationDepth=0)

        def step(token, op, aid, act='defend'):
            actor = {**owner, 'encounter': {**encounter, 'owner': token == self.a}}
            return self.act('battle_step', token, **actor, battleId=encounter['id'],
                            operation=op*24, moveAction=act, direction='back', shield=True,
                            speed=10, reach=1, aid=aid)['battle']['field']

        blocked = step(self.a, '1', 'block', 'move')
        self.assertEqual(blocked['receipt']['aided'], 'block')
        self.assertEqual(blocked['enemy']['depth'], 3)
        self.assertEqual(blocked['aid'], {'used': 1, 'ready': 4})
        self.assertEqual(step(self.a, '1', 'block', 'move')['aid'], blocked['aid'])
        self.now += 1
        other = step(self.b, '2', 'ink')
        self.assertNotIn('aided', other['receipt'])
        self.assertEqual(other['aid'], blocked['aid'])
        self.now += 1
        self.assertNotIn('aided', step(self.a, '3', 'push')['receipt'])
        self.now += 1
        pushed = step(self.a, '4', 'push')
        self.assertEqual(pushed['receipt']['aided'], 'push')
        self.assertEqual(pushed['aid']['used'], 2)
        for op in '567':
            self.now += 1
            exhausted = step(self.a, op, 'push')
            self.assertEqual(exhausted['aid']['used'], 2)
            self.assertNotIn('aided', exhausted['receipt'])
        with self.assertRaises(Invalid):
            step(self.b, '8', 'unknown')

    def test_new_formation_is_shared_and_diagonal_melee_hits(self):
        self.act('join', self.b)
        forest = {'scene': 'forest', 'zone': 'clearing'}
        encounter = {'id': 'f'*32, 'enemy': 'boar', 'owner': True, 'initial': 26, 'max': 26,
                     'field': {'formation': True, 'range': 1, 'speed': 8, 'depth': 3}}
        owner = dict(location=forest, work='combat', encounter=encounter, formationDepth=2)
        self.act('state', **owner)
        other_zone = self.act('state', self.b, location={**forest, 'zone': 'path'})
        self.assertIsNone(other_zone['invitation'])
        invited = self.act('state', self.b, location=forest)
        self.assertEqual(invited['invitation']['id'], encounter['id'])
        self.assertNotIn(2, self.act('state', **owner)['battle']['field']['actors'])

        field = self.act('battle_join', self.b, location=forest, battleId=encounter['id'],
                         formationDepth=2)['battle']['field']
        self.assertTrue(field['formation'])
        self.assertEqual(field['enemy'], {'lane': 1, 'depth': 3})
        self.assertEqual(field['actors'], {1: {'lane': 1, 'depth': 2}, 2: {'lane': 0, 'depth': 2}})

        guest = {**owner, 'encounter': {**encounter, 'owner': False}}
        result = self.act('battle_step', self.b, **guest, battleId=encounter['id'],
                          operation='a'*24, moveAction='attack', speed=60, reach=1)['battle']['field']
        self.assertFalse(result['receipt']['advance'])
        self.assertEqual(result['actors'], field['actors'])

        self.now += 2
        moved = self.act('battle_step', **owner, battleId=encounter['id'], operation='b'*24,
                         moveAction='move', direction='back', speed=6, reach=1)['battle']['field']
        self.assertEqual(moved['enemy'], field['enemy'])
        self.assertEqual(moved['events'][-1]['target'], 2)

        ranged = {**encounter, 'id': 'c'*32, 'enemy': 'atlSentry',
                  'field': {'formation': True, 'range': 3, 'speed': 8, 'depth': 5}}
        self.act('state', **{**owner, 'encounter': ranged})
        distant = self.act('battle_join', self.b, location=forest, battleId=ranged['id'],
                           formationDepth=0)['battle']['field']
        self.assertEqual(distant['enemy']['depth'], 5)
        self.assertEqual([distant['actors'][i]['depth'] for i in (1, 2)], [2, 0])

    def test_companions_have_separate_cells_and_replay_safe_turns(self):
        field = board.create({'formation': True, 'range': 1, 'speed': 8, 'depth': 3}, 1, 0)
        board.join(field, 1, {'pet': 'dog', 'stance': 'attack'}, 0, 2)
        board.join(field, 2, {'pet': 'crab', 'stance': 'guard'}, 0, 0)
        units = [*field['actors'].values(), *field['pets'].values(), field['enemy']]
        self.assertEqual(len(set(map(board.cell, units))), 5)
        field['lastHit'] = (1, True)
        action = {'operation': 'a', 'moveAction': 'attack', 'speed': 8, 'reach': 1}
        with unittest.mock.patch('battle_field.randbelow', return_value=60) as pick:
            board.step(field, 1, action, [2], 0)
            board.step(field, 1, action, [2], 2)
            pick.assert_called_once_with(240)
        self.assertEqual(field['events'], [{'seq': 1, 'target': 1, 'pet': 'dog', 'guard': False}])
        self.assertEqual(field['turn'], 1)
        board.join(field, 1, {'pet': 'dog', 'stance': 'guard'}, 2, 2)
        board.step(field, 1, {**action, 'operation':'b'}, [2], 2)
        self.assertEqual(board.cell(field['pets'][1]), (0, 1))
        self.assertTrue(field['actors'][1]['receipt']['petMoved'])
        self.assertNotIn('pet', field['events'][-1])
        self.assertEqual(len(set(map(board.cell, units))), 5)
        board.join(field, 1, {'pet': None}, 3, 2)
        self.assertNotIn(1, field['pets'])

    def test_retaliation_weights_are_per_target_and_respect_range(self):
        field = board.create({'formation': True, 'range': 1, 'speed': 8, 'depth': 3}, 1, 0)
        for n in (1, 2):
            board.join(field, n, {'pet':'dog', 'stance':'attack'}, 0, 2)
        field['lastHit'] = (1, True)
        origin = board.cell(field['enemy'])
        for roll, target in [(0,(1,False)), (59,(1,False)), (60,(2,False)), (119,(2,False)),
                             (120,(1,True)), (299,(1,True))]:
            with unittest.mock.patch('battle_field.randbelow', return_value=roll) as pick:
                self.assertEqual(board.choose_target(field, [1,2], origin, 1, True)[:2], target)
                pick.assert_called_once_with(300)
        field['pets'][1]['depth'] = 0
        with unittest.mock.patch('battle_field.randbelow', return_value=119) as pick:
            self.assertEqual(board.choose_target(field, [1,2], origin, 1, True)[:2], (2, False))
            pick.assert_called_once_with(120)

    def test_tactical_positions_and_enemy_turn_are_shared(self):
        self.act('join', self.b)
        forest = {'scene': 'forest'}
        encounter = {'id': 'd'*32, 'enemy': 'boar', 'owner': True, 'initial': 26, 'max': 26,
                     'field': {'range': 1, 'speed': 8, 'depth': 2}}
        owner = dict(location=forest, work='combat', encounter=encounter)
        guest = {**owner, 'encounter': {**encounter, 'owner': False}}
        self.act('state', **owner)
        self.act('battle_join', self.b, location=forest, battleId=encounter['id'])
        self.act('state', self.b, **guest)

        command = dict(battleId=encounter['id'], operation='a'*24, moveAction='defend', speed=6, reach=1, shield=True)
        for unavailable in ({'shield':False},{'moveAction':'flee'}):
            rejected = self.act('battle_step', self.b, **guest, **{**command, **unavailable})['battle']['field']
            self.assertFalse(rejected['receipt']['accepted'])
            self.assertEqual(rejected['turn'], 0)
        defending = self.act('battle_step', self.b, **guest, **command)['battle']['field']
        self.assertTrue(defending['receipt']['accepted'])
        self.assertEqual(defending['wait'], 1333)
        self.assertEqual(defending['events'], [{'seq': 1, 'target': 1, 'guard': False}])
        replay = self.act('battle_step', self.b, **guest, **command)['battle']['field']
        self.assertEqual(replay['events'], defending['events'])
        cooldown = self.act('battle_step', self.b, **guest,
                            **{**command, 'operation': 'b'*24, 'moveAction': 'move', 'direction': 'right'})['battle']['field']
        self.assertFalse(cooldown['receipt']['accepted'])
        self.assertEqual(cooldown['actors'], defending['actors'])

        self.now += 2
        blocked = self.act('battle_step', self.b, **guest, **{
            **command, 'operation': 'e'*24, 'moveAction': 'move', 'direction': 'right'})['battle']['field']
        self.assertFalse(blocked['receipt']['accepted'])
        self.assertEqual(blocked['turn'], defending['turn'])
        move = {**command, 'operation': 'c'*24, 'moveAction': 'move', 'direction': 'forward'}
        with unittest.mock.patch('battle_field.randbelow', return_value=0) as pick:
            moved = self.act('battle_step', self.b, **guest, **move)['battle']['field']
            pick.assert_called_once_with(120)
        host = self.act('state', **owner)['battle']['field']
        self.assertEqual(moved['actors'], host['actors'])
        self.assertEqual(moved['actors'][2], {'lane': 0, 'depth': 2})
        self.assertEqual(moved['enemy'], host['enemy'])
        self.assertEqual(host['events'][-1]['target'], 1)

        self.now += 2
        back = {**command, 'operation': 'f'*24, 'moveAction': 'move', 'direction': 'back', 'smoke': True}
        self.act('battle_step', self.b, **guest, **back)
        self.now += 2
        entered = self.act('battle_step', self.b, **guest, **{**back, 'operation': '1'*24})['battle']['field']
        self.assertEqual(entered['actors'][2]['depth'], 0)
        self.assertNotIn('retreat', entered['receipt'])
        self.now += 2
        guarded = self.act('battle_step', self.b, **guest, **{
            **command, 'operation': '3'*24, 'smoke': True})['battle']['field']
        self.assertNotIn('retreat', guarded['receipt'])
        self.assertIn(2, self.act('state', **owner)['battle']['field']['actors'])
        self.now += 2
        with unittest.mock.patch('battle_field.randbelow', return_value=9999):
            stay = self.act('battle_step', self.b, **guest, **{
                **command, 'operation': '0'*24, 'speed': 16,'moveAction':'flee'})['battle']['field']
        self.assertFalse(stay['receipt']['retreat'])
        self.assertEqual(stay['wait'], 500)
        self.assertEqual(stay['actors'][2]['depth'], 0)
        self.now += 1
        retreat = {**command, 'operation': '2'*24, 'smoke': True,'moveAction':'flee'}
        result = self.act('battle_step', self.b, **guest, **retreat)['battle']['field']
        self.assertTrue(result['receipt']['retreat'])
        self.assertEqual(self.act('battle_step', self.b, **guest, **retreat)['battle']['field']['receipt'],
                         result['receipt'])
        self.assertNotIn(2, self.act('state', **owner)['battle']['field']['actors'])

    def test_voice_signaling_is_only_visible_to_the_other_seat(self):
        self.act('join', self.b)
        voice = {'id': 'a'*16, 'signal': {'type': 'offer', 'sdp': 'test', 'to': 'b'*16}}
        self.assertIsNone(self.act('state', voice=voice)['peer']['voice'])
        self.assertEqual(self.act('state', self.b)['peer']['voice'], voice)
        other = self.act('create', 'c'*64)
        self.assertIsNone(other['peer'])

    def test_private_progress_and_restart(self):
        self.act('join', self.b)
        body = record()
        self.assertEqual(self.act('write', base=0, body=body)['revision'], 1)
        self.assertEqual(self.act('write', base=0, body=body)['revision'], 1)
        self.assertNotIn('body', self.act('state', self.b))
        self.assertIsNone(self.act('resume', self.b)['body']['save'])
        self.rooms = Rooms(self.path)
        resumed = self.act('resume')
        self.assertEqual(resumed['body'], body)
        self.assertIsNone(resumed['peer'])

    def test_conflicting_writes_keep_latest(self):
        self.act('write', base=0, body=record())
        with self.assertRaisesRegex(Invalid, '另一处'):
            self.act('write', base=0, body=record(wood=15))
        self.assertEqual(self.act('resume')['body'], record())
        self.assertEqual(self.act('write', base=1, body=record())['revision'], 1)

    def test_supply_is_atomic_and_idempotent(self):
        self.act('join', self.b)
        self.act('write', base=0, body=record())
        transfer = dict(item='wood', delta=-1, operation='1'*32, base=1, body=record(wood=1, revision=2))
        with concurrent.futures.ThreadPoolExecutor(2) as pool:
            results = list(pool.map(lambda _: self.act('supply', **transfer), range(2)))
        self.assertEqual([r['stock'] for r in results], [{'wood': 1}, {'wood': 1}])
        self.assertEqual(self.act('resume')['body'], transfer['body'])
        self.act('write', self.b, base=0, body=record(wood=0))
        received = self.act('supply', self.b, base=1, body=record(wood=1, revision=2),
                            item='wood', delta=1, operation='2'*32)
        self.assertEqual(received['stock'], {})
        with self.assertRaisesRegex(Invalid, '库存'):
            self.act('supply', self.b, base=2, body=record(wood=2, revision=3),
                     item='wood', delta=1, operation='3'*32)
        self.assertEqual(self.act('resume', self.b)['revision'], 2)

    def test_invalid_transfer_changes_neither_seat_nor_stock(self):
        self.act('write', base=0, body=record())
        with self.assertRaisesRegex(Invalid, '物品数'):
            self.act('supply', base=1, body=record(wood=2, revision=2),
                     item='wood', delta=-1, operation='4'*32)
        self.assertEqual(self.act('resume')['body'], record())
        self.assertEqual(self.act('state')['stock'], {})

    def test_two_players_cannot_withdraw_the_same_item(self):
        self.act('join', self.b)
        self.act('write', base=0, body=record(wood=1))
        self.act('write', self.b, base=0, body=record(wood=0))
        self.act('supply', base=1, body=record(wood=0, revision=2),
                 item='wood', delta=-1, operation='1'*32)
        def withdraw(candidate):
            token, base, operation = candidate
            try:
                return self.act('supply', token, base=base, body=record(wood=1, revision=base+1),
                                item='wood', delta=1, operation=operation)
            except Invalid as error:
                return str(error)
        with concurrent.futures.ThreadPoolExecutor(2) as pool:
            first, second = pool.map(withdraw, [(self.a, 2, '2'*32), (self.b, 1, '3'*32)])
        self.assertEqual(sum(isinstance(result, dict) for result in (first, second)), 1)
        self.assertEqual(self.act('state')['stock'], {})
        bags = [json.loads(self.act('resume', token)['body']['save'])['inv']['wood'] for token in (self.a,self.b)]
        self.assertEqual(sum(bags), 1)

    def test_rejects_old_database_without_touching_it(self):
        path = Path(self.data.name) / 'first.sqlite'
        with closing(sqlite3.connect(path)) as connection, connection:
            connection.execute('CREATE TABLE rooms(code, state)')
        before = path.read_bytes()
        with self.assertRaisesRegex(RuntimeError, '独立'):
            Rooms(path)
        self.assertEqual(path.read_bytes(), before)


if __name__ == '__main__':
    unittest.main()
