"""Two independent players with a disposable world and no player data."""
import concurrent.futures
import json
from pathlib import Path
import tempfile
import unittest

from server import Invalid, Rooms


class RoomCase(unittest.TestCase):
    legacy = False

    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.db = Path(tmp.name) / 'test.sqlite'
        self.now = 0
        self.restart()
        self.a, self.b = 'a'*64, 'b'*64
        self.code = self.rooms.request({'action': 'create', 'token': self.a})['code']
        self.call(self.b, 'join')
        self.raw = {}
        for token in [self.a, self.b]:
            self.raw[token] = {'scene': 'camp', '_runId': token[0]+'-run',
                               'day': 1, 'minute': 480, 'stats': {'hp': 78},
                               'inv': {'wood': 16, 'thatch': 6}}
            if self.legacy and token == self.a:
                self.raw[token]['companions'] = {'crab': {'helped': True}}
            self.call(token, 'write', base=0, body=self.pack(token))

    def restart(self):
        self.rooms = Rooms(self.db, clock=lambda: self.now)

    def pack(self, token):
        return {'save': json.dumps(self.raw[token]), 'meta': None}

    def call(self, token, action='state', scene='camp', **extra):
        return self.rooms.request({'token': token, 'action': action, 'code': self.code,
                                   'location': {'scene': scene}, **extra})

class UnlockTest(RoomCase):
    def test_site_follows_first_examination_and_survives_resume(self):
        self.assertFalse(self.call(self.a)['shelter']['unlocked'])
        self.call(self.a, errand='wood')
        self.assertNotIn('errand', self.call(self.b)['peer'])
        run = self.raw[self.a]
        run['inv']['wood'] -= 1
        with self.assertRaisesRegex(Invalid, '小动物'):
            self.call(self.a, 'supply', base=1, body=self.pack(self.a), item='wood',
                      purpose='roof', delta=-1, operation='c'*32)
        self.assertEqual(self.call(self.a)['revision'], 1)
        run['inv']['wood'] += 1
        run.update(day=3, flags={'cupTracks': True}, companions={'lamp': True, 'dog': {}})
        self.call(self.a, 'write', base=1, body=self.pack(self.a))
        self.assertFalse(self.call(self.b)['shelter']['unlocked'])
        run['flags']['metWildCompanion'] = True
        with self.assertRaises(Invalid):
            self.call(self.a, 'write', base=1, body=self.pack(self.a))
        self.assertFalse(self.call(self.b)['shelter']['unlocked'])
        self.call(self.a, 'write', base=2, body=self.pack(self.a))
        self.restart()
        panel = self.call(self.b, 'resume')['shelter']
        self.assertTrue(panel['unlocked'])
        self.assertEqual(panel['left'], panel['cost'])

    def test_existing_partial_roof(self):
        import camp
        info = camp.portrait({'roof': {'wood': [2, 0]}}, 1)
        self.assertTrue(info['unlocked'])
        self.assertEqual(info['left']['wood'], 6)


class ShelterTest(RoomCase):
    legacy = True

    def test_errands_are_voluntary_presence_only(self):
        self.call(self.a, 'state', errand='wood')
        self.assertEqual(self.call(self.b, 'state')['peer']['errand'], 'wood')
        self.call(self.a, 'state', errand='other')
        self.assertNotIn('errand', self.call(self.b, 'state')['peer'])
        self.call(self.a, 'state', errand='thatch')
        self.call(self.a, 'leave', errand='wood')
        self.assertIsNone(self.call(self.b, 'state')['peer'])
        self.call(self.a, 'state', errand='wood')
        self.now += 9
        self.assertIsNone(self.call(self.b, 'state')['peer'])
        self.restart()
        self.assertIsNone(self.call(self.b, 'state')['peer'])

    def test_beam_expires_on_travel_work_disconnect_and_quiet_peers(self):
        wreck = {'scene':'atlantis', 'zone':'shipwreck'}
        observe = lambda: self.call(self.a, location=wreck, wantsHelp=True)['peer'] or {}
        self.call(self.b, location=wreck, braceMs=30000)
        self.assertTrue(observe().get('brace'))
        self.assertNotIn('hold_until', observe())
        self.now += 2
        self.assertNotIn('brace', observe())
        for props in ({'location': {'scene':'atlantis','zone':'coral'}}, {'work':'gather'},
                      {'braceMs':30001}, {'braceMs':True}, {'braceMs':None}):
            self.call(self.b, **({'location':wreck,'braceMs':30000} | props))
            self.assertNotIn('brace', observe())
        self.call(self.b, location=wreck, braceMs=200)
        self.now += .25
        self.assertNotIn('brace', observe())
        self.call(self.b, location=wreck, braceMs=350)
        self.assertNotIn('brace', self.call(self.a)['peer'])
        self.call(self.b,'leave')
        self.assertNotIn('brace', observe())

    def pay(self, token, item, qty, base=1, purpose='roof'):
        self.raw[token]['inv'][item] -= qty
        return dict(item=item, purpose=purpose, delta=-qty, operation=token[0]*31+str(base),
                    body=self.pack(token), base=base)

    def vote(self, token, choice='sleep', after=0, **extra):
        return self.call(token, 'night', choice=choice, after=after, **extra)

    def test_peer_work_is_last_committed_action_per_seat(self):
        def seen(who):
            return self.call(who)['shelter'].get('peerWork')
        self.assertIsNone(seen(self.a))
        self.assertIsNone(seen(self.b))
        self.call(self.b, 'leave')
        stored = self.pay(self.a, 'wood', 5, purpose='box')
        self.call(self.a, 'supply', **stored)
        placed = dict(day=1, kind='store', item='wood', qty=5)
        self.assertEqual(self.call(self.b, 'resume')['shelter'].get('peerWork'), placed)
        self.assertIsNone(seen(self.a))
        # The other seat cannot change my report by failing a withdrawal.
        with self.assertRaises(Invalid):
            self.call(self.b, 'supply', **self.pay(self.b, 'wood', -6, purpose='box'))
        self.assertIsNone(seen(self.a))
        self.raw[self.b]['inv']['wood'] -= 6
        take = self.pay(self.b, 'wood', -3, purpose='box')
        self.call(self.b, 'supply', **take)
        self.call(self.a, 'supply', **stored)
        self.restart()
        self.assertEqual(seen(self.a), dict(day=1, kind='take', item='wood', qty=3))
        self.assertEqual(seen(self.b), placed)
        self.assertEqual(self.call(self.b)['stock'], {'wood': 2})
        self.call(self.a, 'supply', **self.pay(self.a, 'wood', 8, 2))
        self.assertEqual(seen(self.b), dict(day=1, kind='build', item='wood', qty=8))
        self.call(self.b, 'supply', **self.pay(self.b, 'thatch', 6, 2))
        self.assertEqual(seen(self.a), dict(day=1, kind='finish', item='thatch', qty=6))

    def test_batch_and_roof_do_not_mix(self):
        one = self.pay(self.a, 'wood', 5, purpose='box')
        self.assertEqual(self.call(self.a, 'supply', **one)['stock'], {'wood': 5})
        two = self.pay(self.a, 'wood', 8, 2)
        self.call(self.a, 'supply', **two)
        self.assertEqual(self.call(self.a, 'supply', **two)['revision'], 3)
        self.assertEqual(self.call(self.b)['shelter']['left'], {'wood': 0, 'thatch': 6})
        self.call(self.b, 'supply', **self.pay(self.b, 'thatch', 6))
        self.restart()
        for token, item, count in [(self.a,'wood',8), (self.b,'thatch',6)]:
            state = self.call(token)
            self.assertTrue(state['shelter']['complete'])
            self.assertEqual(state['shelter']['mine'][item], count)
            self.assertEqual(state['stock'], {'wood': 5})

    def test_one_last_beam_two_committers(self):
        self.call(self.a, 'supply', **self.pay(self.a, 'wood', 7))
        def compete(args):
            who, base = args
            try:
                self.call(who, 'supply', **self.pay(who, 'wood', 1, base))
            except Invalid:
                return 0
            return 1
        with concurrent.futures.ThreadPoolExecutor(2) as pool:
            self.assertEqual(sum(pool.map(compete, [(self.a, 2), (self.b, 1)])), 1)
        total = sum(json.loads(self.call(t,'resume')['body']['save'])['inv']['wood'] for t in [self.a, self.b])
        self.assertEqual(total, 24)
        self.assertEqual(self.call(self.b)['shelter']['left']['wood'], 0)

    def test_two_yes_advance_once_and_restore_both_receipts(self):
        first = self.vote(self.a, 'watch')
        self.assertEqual(first['clock']['minute'], 480)
        self.assertEqual(self.call(self.b)['night']['peer'], 'watch')
        second = self.vote(self.b)
        self.assertEqual(second['clock']['minute'], 960)
        self.assertTrue(second['night']['receipt']['covered'])
        self.assertEqual(second['night']['receipt']['run'], 'b-run')
        self.assertNotIn('a-run', json.dumps(second['night']))
        self.assertEqual(self.vote(self.b)['clock']['minute'], 960)
        self.restart()
        self.assertEqual(self.call(self.a)['night']['receipt']['choice'], 'watch')
        self.assertEqual(self.vote(self.a)['clock']['minute'], 960)
        with self.assertRaises(Invalid):
            self.vote(self.b, after=1)
        for t in (self.a,self.b):
            self.raw[t]['roomNight'] = 1
            self.call(t, 'write', body=self.pack(t), base=1)
            self.vote(t, after=1)
        self.assertEqual(self.call(self.a)['clock']['minute'], 1440)

    def test_cancel_timeout_leave_and_departure(self):
        for action in ['cancel','expire','leave','travel','restart','renewed']:
            self.vote(self.a)
            if action == 'cancel':
                self.vote(self.a, 'cancel')
            elif action == 'leave':
                self.call(self.a, 'leave')
            elif action == 'travel':
                self.call(self.a, scene='river')
            elif action == 'restart':
                self.restart()
            elif action == 'renewed':
                for _ in range(7):
                    self.now += 5
                    self.call(self.a)
            else:
                self.now += 9
            self.assertEqual(self.vote(self.b)['night']['seq'], 0, action)
            self.vote(self.b,'cancel')

    def test_no_vote_outside_camp_or_while_busy(self):
        self.vote(self.b)
        for extra in [{'scene':'forest'}, {'work':'travel'}, {'work':'combat'}, {'work':'craft'}]:
            with self.assertRaises(Invalid):
                self.vote(self.a, **extra)
        self.assertEqual(self.call(self.a)['night']['seq'], 0)
