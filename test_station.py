"""Deterministic, network-free checks of the railway's state machine."""
import unittest
from concurrent.futures import ThreadPoolExecutor
from station import Line, Depot, TRANSIT, LEASE, NAMES

class Tests(unittest.TestCase):
    def setUp(self):
        self.line=Line()
        self.keys=[self.line.join(1000)[0] for _ in range(3)]
        self.route=self.cmd(0,'send',1001,dest=2,note='A bowl for you!')['trip']

    def cmd(self,member,action,tick,**args):
        return self.line.command(action,dict(key=self.keys[member],**args),tick)

    def test_times(self):
        self.assertEqual(self.route['route'],[0,1,2])
        self.assertEqual(self.route['arrival']-self.route['start'],2*TRANSIT)

    def test_no_note_on_wire(self):
        for i in range(3):
            self.assertNotIn('A bowl for you!',str(self.cmd(i,'state',1002)))

    def test_only_recipient_once(self):
        arrival=self.route['arrival']
        with self.assertRaises(ValueError):
            self.cmd(2,'read',arrival-1,number=1)
        for i in (0,1):
            with self.assertRaises(ValueError):
                self.cmd(i,'read',arrival,number=1)
        self.assertEqual(self.cmd(2,'read',arrival,number=1),{'note':'A bowl for you!'})
        with self.assertRaises(ValueError):
            self.cmd(2,'read',arrival,number=1)
        self.assertIsNone(self.line.trip)
        self.assertEqual(self.line.receipt['status'],'Collected')

    def test_away(self):
        self.cmd(0,'state',5000)
        self.cmd(1,'state',5000)
        self.line.sweep(1000+LEASE)
        self.assertEqual(self.line.receipt['status'],'Missed')
        self.assertIsNone(self.line.trip)
        self.assertEqual(self.line.join(1000+LEASE)[1],2)

    def test_reroute(self):
        self.cmd(2,'read',self.route['arrival'],number=1)
        self.cmd(0,'state',11000)
        self.line.sweep(1000+LEASE)
        new=self.cmd(2,'send',14000,dest=0,note='Thanks')['trip']
        self.assertEqual(new['route'],[2,0])
        self.assertEqual(new['arrival']-new['start'],TRANSIT)

    def test_blocked(self):
        with self.assertRaisesRegex(ValueError,'occupied'):
            self.cmd(1,'send',1500,dest=0,note='Wait')

    def test_six(self):
        for i in range(3,len(NAMES)):self.line.join(2000)
        with self.assertRaises(ValueError):self.line.join(2001)

    def test_expiry(self):
        t=self.route['end']
        self.cmd(2,'state',t-1)
        self.line.sweep(t)
        self.assertIsNone(self.line.trip)
        self.assertEqual(self.line.receipt['status'],'Unclaimed')

    def test_bad_data(self):
        self.line.finish('Collected')
        for note in ['a'*65,'','a\nb',None,True,'   ']:
            with self.assertRaises(ValueError):
                self.cmd(0,'send',1500,dest=2,note=note)
        for dest in [None,7,'1',0,True]:
            with self.assertRaises(ValueError):
                self.cmd(0,'send',1500,dest=dest,note='Hello')

    def test_join_race(self):
        d=Depot();first=d.handle('join',{})
        second=d.handle('join',dict(room=first['room']))
        def attempt(key):
            try:
                d.handle('send',dict(room=first['room'],key=key,dest=1,note='Train'))
                return True
            except ValueError:
                return False
        with ThreadPoolExecutor(4) as pool:
            self.assertEqual(sum(pool.map(attempt,[first['key']]*4)),1)
        self.assertNotEqual(first['key'],second['key'])


class Routes(unittest.TestCase):
    def test_every_route(self):
        """All 30 ordered pairs, with every subset of the four other stations."""
        from itertools import permutations, product
        stops = set(range(len(NAMES)))
        for start, end in permutations(stops, 2):
            others = sorted(stops - {start, end})
            for flags in product([False, True], repeat=len(others)):
                keep = {start, end} | {i for i, flag in zip(others, flags) if flag}
                line = Line()
                keys = [line.join(0)[0] for _ in NAMES]
                for i in keep:
                    line.command('state', dict(key=keys[i]), LEASE - 1)
                line.sweep(LEASE)
                state = line.command('send', dict(key=keys[start], dest=end, note='Hi'), LEASE)
                trip = state['trip']
                direction = 1 if end > start else -1
                path = [i for i in range(start, end + direction, direction) if i in keep]
                self.assertEqual(path, trip['route'])
                self.assertEqual(trip['arrival']-trip['start'], TRANSIT*(len(path)-1))
                for tick in range(LEASE+500, trip['arrival'], 500):
                    for i in keep:
                        line.command('state', dict(key=keys[i]), tick)
                    line.sweep(tick)
                line.sweep(trip['arrival'])
                self.assertEqual({'note':'Hi'}, line.command(
                    'read', dict(key=keys[end], number=1), trip['arrival']))
if __name__=='__main__':unittest.main()
