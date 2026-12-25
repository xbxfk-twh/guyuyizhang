"""Battle position, roster, replay and companion rescue."""
import json
import tempfile
from pathlib import Path
import unittest
from unittest.mock import patch

from server import Invalid, Rooms


class JointTests(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.db = Path(tmp.name) / "world.sqlite"
        self.now = 0
        self.restart()
        self.members = ['a' * 64, 'b' * 64]
        self.code = self.server.request({'action':'create','token':self.members[0]})['code']
        self.server.request({'action':'join','token':self.members[1], 'code':self.code})
        self.fight = {'id':'e' * 32, 'enemy':'wolf','initial':40,'max':40,
                      'field':{'range':1,'speed':10,'depth':3,'formation':True},'count':3}

    def restart(self):
        self.server = Rooms(self.db, clock=lambda: self.now)

    def req(self, seat=1, action='state', down=False, **data):
        args = {'action':action,'token':self.members[seat-1], 'code':self.code,
                'location':{'scene':'forest'},'battleId':self.fight['id']}
        if action != 'battle_join':
            args.update(encounter={**self.fight, 'owner': seat==1},
                        battleStatus={'lane':1, 'depth':2, 'color':'gold','reach':1,'down':down})
        return self.server.request({**args,**data})['battle']

    def team(self):
        self.req()
        return self.req(2,'battle_join')

    def step(self, seat, seq, move='attack', **data):
        return self.req(seat,'battle_step',operation=f'{seq:024x}',moveAction=move,
                        speed=12,reach=1,**data)['field']

    def test_targeted_hits_and_reload(self):
        b = self.team()
        self.assertEqual(b['count'], 3)
        self.assertEqual(b['max'], 120)
        self.req(2)
        self.step(1, 1, targetIndex=2)
        for _ in range(2):
            b = self.req(1,'battle_hit',damage=47,seq=1,parts=[0,7,40])
            self.assertEqual(b['hp'], 73)
            self.restart()
        fields=self.req(2)['field']
        self.assertEqual([u['hp'] for u in fields['units']], [40,33,0])
        with self.assertRaises(Invalid):
            self.req(2,'battle_hit',damage=37,seq=1,parts=[10,10,0])
        with self.assertRaises(Invalid):
            self.req(2,'battle_hit',damage=37,seq=1,parts=[37,0])
        self.assertFalse(self.step(2,3,targetIndex=2)['receipt']['accepted'])
        self.assertEqual(self.req(2,'battle_hit',damage=73,seq=1,parts=[40,33,0])['hp'],0)

    def test_five_foes_keep_separate_cells(self):
        self.fight['count']=5
        self.team()
        for i in range(12):
            self.now += 1
            result = self.step(1+i%2,i,targetIndex=i%5)
            cells=[(p['lane'],p['depth']) for p in list(result['actors'].values()) + result['units']]
            self.assertEqual(len(set(cells)),7)
        self.assertGreater(len({e['unit'] for e in result['events']}),1)

    def test_rescue_costs_one_action_and_cannot_repeat(self):
        self.team()
        self.req(2,down=True)
        self.assertEqual(self.req()['field']['down'],[2])
        self.assertFalse(self.step(2,1,down=True)['receipt']['accepted'])
        for _ in range(2):
            result=self.step(1,2,'rescue')
            self.assertEqual(result['rescued'],[2])
            self.assertEqual(result['turn'],1)
        self.now+=2
        self.assertFalse(self.step(1,3,'rescue')['receipt']['accepted'])
        self.assertEqual(self.req(2,down=True)['field']['down'],[])

    def test_rescuer_covers_one_enemy_beat_only(self):
        # Both seats are in reach. Force the roll that targets seat one whenever eligible.
        self.team()
        self.req(1,down=True)
        with patch('battle_field.randbelow', return_value=0):
            saved=self.step(2,1,'rescue')
            self.assertTrue(saved['receipt']['accepted'])
            self.assertEqual(saved['rescued'],[1])
            self.assertEqual([ev['target'] for ev in saved['events']],[2])
            replay=self.step(2,1,'rescue')
            self.assertEqual(replay['turn'],1)
            self.assertEqual(replay['events'],saved['events'])
            self.now+=2
            again=self.step(1,2,targetIndex=1)
            self.assertEqual(again['turn'],2)
            self.assertEqual([ev['target'] for ev in again['events']],[2,1])

    def test_captain_signals_and_ally_can_guard(self):
        self.fight.update(count=1,enemy='pirateBoss',field={'range':5,'depth':5,'formation':True,'speed':10})
        self.team()
        self.req(2)
        self.step(1,1,'defend',shield=True)
        self.now+=1
        telegraph=self.step(2,2,'defend',shield=True)
        aimed=telegraph['aimedSeat']
        self.assertIn(aimed,(1,2))
        self.assertEqual(len(telegraph['events']),1)
        self.now+=2
        shot=self.step(3-aimed,3,'defend',shield=True)['events'][-1]
        self.assertTrue(shot['volley'])
        self.assertTrue(shot['guard'])
        self.assertEqual(shot['target'],3-aimed)

    def test_intercept_from_just_outside_range(self):
        self.fight.update(count=1,enemy='pirateBoss',field={'range':3,'depth':5,'formation':True,'speed':14})
        self.team()
        self.req(2)
        self.step(1,1,'defend',shield=True)
        self.now+=1
        signal=self.step(1,2,'defend',shield=True)
        self.assertEqual(signal['aimedSeat'],1)
        self.now+=2
        shot=self.step(2,3,'defend',shield=True)['events'][-1]
        self.assertTrue(shot['volley'] and shot['guard'])
        self.assertEqual(shot['target'],2)
