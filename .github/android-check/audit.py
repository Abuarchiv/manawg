"""Every screen in some languages on a narrow phone: pictures, and the accessibility tree as JSON."""
import os, sys; sys.path.insert(0, os.path.dirname(__file__))
from lib import *
LANGS = os.environ['LANGS'].split(); W, H = 720, 1560
sh('settings', 'put', 'global', 'auto_time_zone', '0'); sh('cmd', 'alarm', 'set-timezone', 'Europe/Berlin')
sh('settings', 'put', 'global', 'hide_error_dialogs', '1'); time.sleep(20)
if has('Wait'): tap('^Wait$')
online(); sh('wm', 'size', f'{W}x{H}'); sh('wm', 'density', '320')
anna, ben, max_ = Mate('Anna'), Mate('Ben'), Mate('Maximilian-Alexander'); ids = {}

def tree():
    for _ in range(8):
        sh('rm', '-f', '/sdcard/u.xml'); sh('uiautomator', 'dump', '/sdcard/u.xml'); x = sh('cat', '/sdcard/u.xml')
        if '<hierarchy' in x: return x[x.index('<'):]
        time.sleep(1)
def keep(name):
    global n; n += 1
    p = f'{OUT}/{name}'
    with open(p + '.png', 'wb') as f: f.write(subprocess.run(['adb', 'exec-out', 'screencap', '-p'], capture_output=True).stdout)
    open(p + '.xml', 'w').write(tree() or '')
n = 0
def due(days): return time.strftime('%Y-%m-%dT10:00:00.000Z', time.gmtime(time.time() + days * 86400))
def look(lang, night, font):
    sh('cmd', 'locale', 'set-app-locales', PKG, '--locales', lang); sh('cmd', 'uimode', 'night', night); sh('settings', 'put', 'system', 'font_scale', font)
    stop(); launch(); time.sleep(7)
def down():
    for _ in range(6): sh('input', 'swipe', '360', '1200', '360', '300', '150')
    time.sleep(1.2)

@check('test data')
def _():
    for m in (anna, ben, max_): m.sign_up()
    f = anna.api('/api/wg', {'name': 'Nordstraße 12', 'creatorName': 'Anna', 'currency': 'EUR'}); f = anna.api('/api/wg/mine')['wgs'][0]
    ids.update(code=f['code'], anna=f['memberId']); c = f"/api/wg/{f['code']}"
    token = anna.api(c + '/invites', {})['url'].rstrip('/').split('/')[-1]; ids['token'] = token
    for k, m in (('ben', ben), ('max', max_)):
        m.api(c + '/members', {'name': m.name, 'inviteToken': token}); ids[k] = m.api('/api/wg/mine')['wgs'][0]['memberId']
    three = lambda cents: [{'debtorMemberId': ids[k], 'amountCents': cents // 3 + (i < cents % 3)} for i, k in enumerate(('anna', 'ben', 'max'))]
    for i, (who, cents, words, cat) in enumerate([(ben, 123456, 'Waschmaschine und Lieferung bis in den vierten Stock', 'other'), (anna, 4290, 'Pizza', 'groceries'), (max_, 1999, 'Internet', 'other')] + [(ben if i % 2 else max_, 500 + i, f'Einkauf {i}', 'groceries') for i in range(90)]):
        k = {ben: 'ben', anna: 'anna', max_: 'max'}[who]
        who.api(c + '/expenses', {'amountCents': cents, 'description': words, 'category': cat, 'paidByMemberId': ids[k], 'splits': three(cents), 'occurredAt': due(-1 - i // 4)})
        if i % 45 == 44: time.sleep(61)
    for title, k, days in (('Bad putzen und Handtücher waschen', 'anna', 0), ('Müll', 'ben', 0), ('Küche', None, 1), ('Flur', 'max', 3), ('Fenster putzen', 'anna', 9)):
        anna.api(c + '/chores', {'title': title, 'intervalDays': 7, 'assignedMemberId': k and ids[k], 'nextDueAt': due(days)})
    for name, q in (('Hafermilch', '2'), ('Spülmaschinentabs ohne Phosphat', '1 Packung'), ('Brot', ''), ('Klopapier', '3')):
        ben.api(c + '/shopping', {'name': name, **({'quantity': q} if q else {})})
    ids['expense'] = ben.api(c + '/expenses')['expenses'][0]['id']
    cs = ben.api(c + '/chores')['chores']; ids['chore'] = next(x for x in cs if x['title'].startswith('Bad'))['id']
    s = ben.api(c + '/shopping'); ids['item'] = next(v for v in s.values() if isinstance(v, list))[0]['id']

@check('signed out')
def _():
    sh('install', f'{B}/apk-new/new.apk', raw=True, check=True); sh('pm', 'grant', PKG, 'android.permission.POST_NOTIFICATIONS')
    for lang in LANGS:
        look(lang, 'no', '1.0'); keep(f'{lang}-1-start')
        link(f"invite/{ids['token']}"); time.sleep(3); keep(f'{lang}-1-invite')
    look('en-US', 'no', '1.0'); tap('Sign in|Log in|already', last=True); wait('Send code by email', 40); fill(0, anna.mail); hide(); tap('Send code by email'); wait('digit code'); time.sleep(4); typ(code(anna.mail)); wait('^Plan$', 60)

for k, (night, font) in (('1', ('no', '1.0')), ('2', ('yes', '1.3'))):
    for lang in LANGS:
        @check(f'{lang} {k}')
        def _(k=k, lang=lang, night=night, font=font):
            look(lang, night, font); keep(f'{lang}-{k}-home'); down(); keep(f'{lang}-{k}-home-end')
            bar = [x for x in nodes() if x['c'] == 'FrameLayout' and x['d'] and x['b'][1] > H * .8]
            for name, x in zip(('plan', 'shop', 'money'), bar[1:]):
                tap(x); time.sleep(1.5); keep(f'{lang}-{k}-{name}'); down(); keep(f'{lang}-{k}-{name}-end')
            for p in ('new-expense', 'new-chore', 'account', 'flats', f"member/{ids['ben']}", f"settle/{ids['ben']}", f"chore/{ids['chore']}", f"expense/{ids['expense']}", f"item/{ids['item']}", f"report?kind=member&id={ids['ben']}", 'delete-account'):
                link(p); time.sleep(1.2); hide(); name = re.split(r'[/?]', p)[0]; keep(f'{lang}-{k}-{name}')
                if name in ('new-expense', 'new-chore', 'account', 'member'): down(); keep(f'{lang}-{k}-{name}-end')
                back(); time.sleep(.4)
finish()
