"""Drives the app through adb and the accessibility tree. Texts are the English ones."""
import json, uuid, os, re, subprocess, sys, threading, time, traceback, urllib.parse, urllib.request, http.client, http.cookiejar
import xml.etree.ElementTree as ET
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

APP = 'http://localhost:8080'; PKG = 'com.manawg.app'
B, OUT = sys.argv[1], sys.argv[2]; os.makedirs(OUT, exist_ok=True)
results = []

def sh(*a, check=False, raw=False):
    r = subprocess.run(['adb', 'shell', *a] if not raw else ['adb', *a], capture_output=True, timeout=120)
    if check and r.returncode: raise RuntimeError(f'{a}: {r.stderr.decode()}{r.stdout.decode()}')
    return r.stdout.decode(errors='replace')

# ---- a proxy between phone and server, to slow single answers down
slow = {}   # regex on 'METHOD path' -> seconds
fail = {}   # regex -> status, answered without asking the server
seen = []
class Proxy(BaseHTTPRequestHandler):
    protocol_version = 'HTTP/1.1'
    def log_message(self, *a): pass
    def go(self):
        body = self.rfile.read(int(self.headers.get('content-length') or 0))
        call = f'{self.command} {self.path}'
        wait_s = next((s for p, s in list(slow.items()) if re.search(p, call)), 0)
        bad = next((s for p, s in list(fail.items()) if re.search(p, call)), 0)
        if bad:
            time.sleep(wait_s); seen.append((time.time(), self.command, self.path, bad))
            self.send_response(bad); self.send_header('content-type', 'application/json'); self.send_header('content-length', '19'); self.end_headers()
            try: self.wfile.write(b'{"error":"broken"}  '[:19])
            except OSError: pass
            return
        c = http.client.HTTPConnection('localhost', 8080, timeout=60)
        c.request(self.command, self.path, body, {k: v for k, v in self.headers.items()})
        r = c.getresponse(); data = r.read()
        seen.append((time.time(), self.command, self.path, r.status))
        time.sleep(wait_s)
        try:
            self.send_response(r.status)
            for k, v in r.getheaders():
                if k.lower() not in ('transfer-encoding', 'connection', 'content-length'): self.send_header(k, v)
            self.send_header('content-length', str(len(data))); self.end_headers()
            if self.command != 'HEAD': self.wfile.write(data)
        except OSError: pass
    do_GET = do_POST = do_PATCH = do_PUT = do_DELETE = do_HEAD = go
threading.Thread(target=ThreadingHTTPServer(('127.0.0.1', 9090), Proxy).serve_forever, daemon=True).start()
def online(): sh('reverse', 'tcp:8080', 'tcp:9090', raw=True)
def offline(): sh('reverse', '--remove-all', raw=True)

# ---- the screen
def nodes():
    for _ in range(8):
        sh('rm', '-f', '/sdcard/u.xml'); sh('uiautomator', 'dump', '/sdcard/u.xml')
        x = sh('cat', '/sdcard/u.xml')
        if '<hierarchy' in x:
            out = []
            for n in ET.fromstring(x[x.index('<'):]).iter('node'):
                b = list(map(int, re.findall(r'-?\d+', n.get('bounds'))))
                out.append(dict(t=n.get('text') or '', d=n.get('content-desc') or '', h=n.get('hint') or '', c=n.get('class').split('.')[-1],
                    b=b, click=n.get('clickable') == 'true', on=n.get('enabled') == 'true', sel=n.get('selected') == 'true',
                    chk=n.get('checked') == 'true', foc=n.get('focused') == 'true', pkg=n.get('package')))
            return out
        time.sleep(1)
    raise RuntimeError('no accessibility tree')
def say(n): return ' | '.join(x for x in (n['t'], n['d'], n['h']) if x)
def screen(ns=None): return '\n'.join(f"{n['c']:<14}{'*' if n['click'] else ' '}{'S' if n['sel'] else ' '}{'C' if n['chk'] else ' '}{'' if n['on'] else 'off '}{n['b']} {say(n)}" for n in (ns or nodes()) if say(n) or n['click'])
shots = 0
def shot(name):
    global shots; shots += 1
    p = f'{OUT}/{shots:02d}-{name}'
    with open(p + '.png', 'wb') as f: f.write(subprocess.run(['adb', 'exec-out', 'screencap', '-p'], capture_output=True).stdout)
    try: open(p + '.txt', 'w').write(screen())
    except Exception as e: open(p + '.txt', 'w').write(str(e))
def match(ns, pat, last=False, cls=None):
    r = [n for n in ns if (not cls or n['c'] == cls) and any(re.search(pat, x) for x in (n['t'], n['d'], n['h']) if x) and n['b'][2] > n['b'][0] and n['b'][3] > n['b'][1]]
    return (r[-1] if last else r[0]) if r else None
def wait(pat, s=25, gone=False, **k):
    end = time.time() + s
    while True:
        n = match(nodes(), pat, **k)
        if bool(n) != gone: return n
        if time.time() > end: raise AssertionError(f"{'still there' if gone else 'not found'}: {pat}")
        time.sleep(.1)
def has(pat, **k): return match(nodes(), pat, **k)
def at(n): b = n['b']; return (b[0] + b[2]) // 2, (b[1] + b[3]) // 2
def tap(pat, s=25, **k):
    n = wait(pat, s, **k) if isinstance(pat, str) else pat
    time.sleep(.3); n = (match(nodes(), pat, **k) or n) if isinstance(pat, str) else n
    x, y = at(n); sh('input', 'tap', str(x), str(y)); time.sleep(.8); return n
def field(i): return [n for n in nodes() if n['c'] == 'EditText'][i]
def typ(text): sh('input', 'text', "'" + text.replace(' ', '%s') + "'"); time.sleep(.6)
def fill(i, text):
    tap(field(i)); sh('input', 'keycombination', '113', '29'); sh('input', 'keyevent', '67'); typ(text)
def back(): sh('input', 'keyevent', '4'); time.sleep(1)
def hide():
    if 'mInputShown=true' in sh('dumpsys', 'input_method'): back()
def home(): sh('input', 'keyevent', '3'); time.sleep(1.5)
def launch(): sh('monkey', '-p', PKG, '-c', 'android.intent.category.LAUNCHER', '1'); time.sleep(2)
def stop(): sh('am', 'force-stop', PKG)
def link(path): sh('am', 'start', '-a', 'android.intent.action.VIEW', '-d', f'manawg://{path}', PKG); time.sleep(2)

# ---- a flatmate without a phone
class Mate:
    def __init__(self, name):
        self.name, self.mail = name, f'{name.lower()}-{int(time.time())}@example.test'
        self.jar = http.cookiejar.CookieJar(); self.o = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(self.jar))
    def api(self, path, body=None, method=None, **h):
        r = urllib.request.Request(APP + path, None if body is None else json.dumps(body).encode(), {'origin': APP, 'content-type': 'application/json', **h}, method=method or ('GET' if body is None else 'POST'))
        if body is not None: r.add_header('idempotency-key', str(uuid.uuid4()))
        try: return json.loads(self.o.open(r, timeout=30).read() or b'null')
        except urllib.error.HTTPError as e: raise RuntimeError(f'{method} {path} {e.code} {e.read().decode()[:300]}')
    def sign_up(self):
        self.api('/api/auth/code-request', {'email': self.mail, 'name': self.name})
        self.api('/api/auth/code-verify', {'email': self.mail, 'token': code(self.mail), 'name': self.name}); return self
def code(mail, s=40):
    for _ in range(s):
        m = json.load(urllib.request.urlopen(f'http://localhost:18025/api/v1/search?query=to:{urllib.parse.quote(mail)}'))['messages']
        c = m and re.search(r'\b\d{8}\b', m[0]['Subject'])
        if c: return c[0]
        time.sleep(1)
    raise AssertionError('no code for ' + mail)

def check(name):
    def run(f):
        print(f'\n=== {name}', flush=True); t = time.time()
        try: note = f(); results.append((True, name, note or '')); print('OK', note or '', f'{time.time()-t:.0f}s', flush=True)
        except Exception as e:
            results.append((False, name, repr(e)[:400])); print('FAIL', traceback.format_exc()[-900:], flush=True)
            shot('FAIL-' + re.sub(r'\W+', '-', name)[:50])
            try: print(screen(), flush=True)
            except Exception: pass
            slow.clear(); fail.clear(); online(); stop(); launch(); time.sleep(6)
        return f
    return run
def finish():
    open(f'{OUT}/crash.txt', 'w').write(sh('logcat', '-d', '-b', 'crash'))
    open(f'{OUT}/logcat.txt', 'w').write('\n'.join(l for l in sh('logcat', '-d').splitlines() if 'ReactNative' in l or 'AndroidRuntime' in l))
    open(f'{OUT}/requests.txt', 'w').write('\n'.join(map(str, seen)))
    print('\n\n##### RESULT'); [print('ok  ' if a else 'FAIL', n, '—', x) for a, n, x in results]
    sys.exit(0 if all(r[0] for r in results) else 1)
