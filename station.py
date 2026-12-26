"""Short Line. One machine keeps time for every station on a trusted LAN."""
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlsplit
from pathlib import Path
import argparse
import json
import secrets
import threading
import time

NAMES = ("Juniper", "Copper Hill", "Snowcap", "Fern Lake", "High Pass", "Willow")
CODE = "23456789ABCDEFGHJKMNPQRSTUVWXYZ"
LEASE, TRANSIT = 12000, 3900   # milliseconds
MAX_LINES = 24
STATIC = {"index.html":"text/html", "art.js":"text/javascript",
          "app.js":"text/javascript", "style.css":"text/css"}


def now():
    return time.monotonic_ns() // 1_000_000


def require(valid, reason):
    if not valid:
        raise ValueError(reason)


class Line:
    def __init__(self):
        self.members = {}
        self.trip = None
        self.serial = 0
        self.receipt = None

    def join(self, tick):
        slots = [s['id'] for s in self.members.values()]
        require(len(slots) < len(NAMES), 'Six stations already joined')
        sid = next(i for i in range(len(NAMES)) if i not in slots)
        key = secrets.token_urlsafe(18)
        self.members[key] = dict(id=sid, last=tick)
        return key, sid

    def sweep(self, tick):
        self.members = {k:v for k,v in self.members.items() if tick-v['last'] < LEASE}
        if self.trip:
            t = self.trip
            if t['toKey'] not in self.members:
                self.finish('Missed')
            elif tick >= t['end']:
                self.finish('Unclaimed')

    def finish(self, outcome):
        self.receipt = dict(number=self.serial, status=outcome, dest=self.trip['dest'])
        self.trip = None

    def command(self, action, req, tick):
        key = req.get('key')
        require(isinstance(key,str) and key in self.members, 'Station expired')
        me = self.members[key]
        me['last'] = tick
        sid = me['id']
        stops = sorted(s['id'] for s in self.members.values())
        if action == 'send':
            require(not self.trip, 'Track occupied')
            dest = req.get('dest')
            require(type(dest) is int and dest in stops and dest != sid, 'Pick another station')
            note = req.get('note')
            require(isinstance(note,str) and note.isprintable() and 0 < len(note.strip()) <= 64,
                    'Use 1 to 64 printable characters')
            route = [i for i in stops if min(dest,sid) <= i <= max(dest,sid)]
            if dest < sid:
                route.reverse()
            self.serial += 1
            start = tick + 900
            arrival = start + TRANSIT * (len(route)-1)
            self.trip = dict(number=self.serial, origin=sid, dest=dest, route=route, start=start,
                             arrival=arrival, step=TRANSIT, end=arrival+45000,
                             note=note.strip(), toKey=next(k for k,s in self.members.items() if s['id']==dest))
            self.receipt = None
        if action == 'read':
            t = self.trip
            require(t and t['number'] == req.get('number') and key == t['toKey']
                    and tick >= t['arrival'], 'Letter unavailable')
            self.finish('Collected')
            return {'note':t['note']}
        trip = None
        if self.trip:
            trip = {k:v for k,v in self.trip.items() if k not in ('toKey','fromKey','note')}
        return {'tick':tick, 'id':sid, 'stops':stops, 'trip':trip, 'receipt':self.receipt}


class Depot:
    def __init__(self):
        self.lines = {}
        self.lock = threading.Lock()

    def sweep(self, tick):
        for line in self.lines.values():
            line.sweep(tick)
        self.lines = {k:v for k,v in self.lines.items() if v.members}

    def handle(self, action, req):
        with self.lock:
            tick = now()
            self.sweep(tick)
            room = req.get('room','')
            require(isinstance(room,str), 'Unknown line')
            if action == 'join' and not room:
                require(len(self.lines)<MAX_LINES, 'All lines occupied')
                while not room or room in self.lines:
                    room = ''.join(secrets.choice(CODE) for _ in range(5))
                self.lines[room] = Line()
            require(room in self.lines, 'Unknown line')
            line = self.lines[room]
            if action == 'join':
                key, sid = line.join(tick)
                return dict(room=room, key=key, id=sid, names=NAMES)
            require(action in ('state','send','read'), 'Unknown action')
            return line.command(action,req,tick)

depot = Depot()


class HTTP(BaseHTTPRequestHandler):
    def setup(self):
        super().setup()
        self.connection.settimeout(5)

    def log_message(self,*args):
        pass  # no notes, addresses or station codes in logs

    def reply(self, status, data, content='application/json'):
        if not isinstance(data,bytes):
            data = json.dumps(data).encode()
        self.send_response(status)
        self.send_header('Content-Type',content+'; charset=utf-8')
        self.send_header('X-Content-Type-Options','nosniff')
        self.send_header('Content-Security-Policy',"default-src 'self'; img-src 'self' data:; object-src 'none'; base-uri 'none'; frame-ancestors 'self'; form-action 'self'")
        self.send_header('Referrer-Policy','no-referrer')
        self.send_header('Cache-Control','no-store')
        self.send_header('Content-Length',str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def do_GET(self):
        name = urlsplit(self.path).path.removeprefix('/') or 'index.html'
        if name == 'health':
            self.reply(200,{'ready':True})
        elif name in STATIC:
            self.reply(200,Path(__file__).with_name(name).read_bytes(),STATIC[name])
        else:
            self.reply(404,{})

    def do_POST(self):
        try:
            size = int(self.headers.get('Content-Length','0'))
            require(self.headers.get_content_type()=='application/json' and 0<size<=2048,'Bad request')
            require(self.headers.get('Sec-Fetch-Site','same-origin') in ('same-origin','none'), 'Wrong origin')
            data = json.loads(self.rfile.read(size))
            require(isinstance(data,dict),'Bad request')
            self.reply(200,depot.handle(self.path.removeprefix('/'),data))
        except (UnicodeError,json.JSONDecodeError, RecursionError):
            self.reply(400, {'error':'Check request format'})
        except ValueError as e:
            self.reply(400,{'error':str(e) if len(str(e)) < 50 else 'Bad request'})


class Server(ThreadingHTTPServer):
    def service_actions(self):
        with depot.lock:
            depot.sweep(now())


if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('--host',default='127.0.0.1')
    p.add_argument('--port',type=int,default=8462)
    args=p.parse_args()
    with Server((args.host,args.port),HTTP) as server:
        print(f'Short Line · Listening on {args.host}:{args.port}',flush=True)
        server.serve_forever()
