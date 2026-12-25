"""Resume and replay tests using fresh SQLite games only."""
from contextlib import closing
import json
import unittest

import server
import test_server


class ResumeTest(unittest.TestCase):
    setUp = test_server.RoomTest.setUp
    act = test_server.RoomTest.act

    def fight(self):
        self.act('join', self.b)
        self.place = {'scene':'forest'}
        self.enc = {'id':'e'*32,'enemy':'wolf','initial':70,'max':70,'owner':True,
                    'field':{'range':1,'speed':5,'depth':3,'formation':True}}
        self.act('state', **self.actor(self.a))
        self.act('battle_join', self.b, location=self.place, battleId=self.enc['id'])
        self.step = dict(battleId=self.enc['id'],operation='f'*24,moveAction='defend',speed=5,reach=1,shield=True)
        self.board=self.act('battle_step',self.b,**self.actor(self.b),**self.step)['battle']['field']
        self.hit=dict(battleId=self.enc['id'],damage=35,seq=1)
        self.act('battle_hit',self.b,**self.actor(self.b),**self.hit)

    def actor(self,who):
        return dict(location=self.place, encounter={**self.enc,'owner':who==self.a},
                    battleStatus={'lane':1,'depth':2,'color':'navy','aim':1,'reach':1,'pet':'dog','stance':'guard'})

    def check_resume(self,first,reset=False):
        self.fight()
        for who in (self.a,self.b):
            self.act('leave',who)
        self.now+=121
        if reset:
            self.now=0
            self.rooms=server.Rooms(self.path,clock=lambda:self.now)
        for who in (first,self.b if first==self.a else self.a):
            result=self.act('state',who,**self.actor(who))['battle']
            self.assertIsNotNone(result)
            self.assertEqual((result['hp'],result['joined']),(35,2))
            self.assertEqual(result['ack'],int(who==self.b))
            for key in ('turn','events','actors','pets','enemy','target'):
                self.assertEqual(result['field'][key],self.board[key])
        retry=self.act('battle_step',self.b,**self.actor(self.b),**self.step)['battle']['field']
        self.assertEqual(retry['turn'],1)
        self.assertTrue(retry['receipt']['accepted'])
        self.assertEqual(self.act('battle_hit',self.b,**self.actor(self.b),**self.hit)['battle']['hp'],35)
        self.assertEqual(self.act('battle_hit',self.a,**self.actor(self.a),**self.hit)['battle']['hp'],0)
        self.rooms=server.Rooms(self.path,clock=lambda:self.now)
        self.assertEqual(self.act('state',first,**self.actor(first))['battle']['hp'],0)

    def test_timeout_owner(self):
        self.check_resume(self.a)

    def test_timeout_support(self):
        self.check_resume(self.b)

    def test_rebuilt_support(self):
        self.check_resume(self.b,True)

    def test_rebuilt_owner(self):
        self.check_resume(self.a,True)

    def test_saved_battle_not_discarded_by_other_seat(self):
        self.fight()
        body=test_server.record(scene='forest')
        body['save']=json.dumps({**json.loads(body['save']),'combat':{'roomEncounter':self.actor(self.b)['encounter']}})
        self.act('write',self.b,base=0,body=body,**self.actor(self.b))
        self.act('leave',self.b)
        for i in range(40):
            self.act('state',location=self.place,encounter={**self.enc,'id':format(i,'032x')})
        self.rooms=server.Rooms(self.path,clock=lambda:self.now)
        self.assertEqual(self.act('state',self.b,**self.actor(self.b))['battle']['hp'],35)
        with closing(self.rooms.connect()) as db:
            self.assertLessEqual(db.execute('SELECT count(*) FROM battle_v2').fetchone()[0],32)

    def test_room_isolation(self):
        self.fight()
        other='d'*64
        code=self.act('create',other)['code']
        r=self.rooms.request(dict(code=code,token=other,action='state',**self.actor(self.a)))
        self.assertEqual((r['battle']['joined'],r['battle']['hp']),(1,70))
