"""Check that the supplied recording logs agree with this source. Offline."""
import json
import hashlib
from pathlib import Path
import sys

folder = Path(__file__).resolve().parent
root = folder.parent
sys.path.insert(0, str(root))
from station import Line

def check(value, reason):
    if not value:
        raise ValueError(reason)

def replay(filename):
    capture = json.loads((folder / filename).read_text())
    events = capture['events']
    if filename == 'pass.json':
        check(not capture['browserErrors'], 'Browser errors')
        order = [e['event'] for e in events]
        check(order == 'join join join three send read close two send read verified'.split(),
              'Unexpected event order')
        check(0 < capture['firstHealth'] < events[0]['at'], 'Health check timing')
        print(f"First healthy response at {capture['firstHealth']:.3f} s")
        print(f"Two stations visible {events[7]['at'] - events[6]['at']:.2f} s after close")
        check([e['station'] for e in events if 'station' in e] == [0,1,2,0,2,1,2,0],
              'Unexpected station sequence')
        events = [e for e in events if e['event'] in ['send','read']]
    check(len(events) == 4, 'Expected two dispatches and two deliveries')
    line = Line()
    keys = [line.join(0)[0] for _ in range(3)]
    # Reconstruct a compatible heartbeat schedule. Poll times were not logged.
    last = 0
    for leg, (sender, recipient) in enumerate([(0,2), (2,0)]):
        send, read = events[2*leg:2*leg+2]
        t = send['trip']
        note = read.get('note') or read['text']
        tick = t['start'] - 900
        for p in range(last+500, tick, 500):
            for sid in ([0,2] if leg else [0,1,2]):
                line.command('state', dict(key=keys[sid]), p)
            line.sweep(p)
        line.sweep(tick)
        output = line.command('send',dict(key=keys[sender],dest=recipient,note=note),tick)
        check(output['trip'] == t, 'Route or timetable disagrees with implementation')
        stamp = 'time' if 'time' in read else 'at'
        elapsed = read[stamp] - send[stamp]
        # Sanity check only. Host timestamps and guest ticks use separate clocks.
        check(elapsed >= (t['arrival'] - tick) / 1000, 'Read appears early')
        last = t['arrival']
        line.sweep(last)
        value = line.command('read',dict(key=keys[recipient],number=leg+1),last)
        check(value == dict(note=note), 'Delivery mismatch')
        print(filename, t['route'], t['arrival'] - t['start'], 'ms in transit')

if __name__ == '__main__':
    for path in ('INPUTS.sha256','http-proof.txt'):
        for row in (folder / path).read_text().splitlines():
            if len(row.split()[0]) == 64:
                expected, file = row.split()
                check(hashlib.sha256((root / file).read_bytes()).hexdigest() == expected, file)
    for name in ('pass.json', 'tour.json'):
        replay(name)
