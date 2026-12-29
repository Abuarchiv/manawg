import os, sys; sys.path.insert(0, os.path.dirname(__file__))
from lib import *
TZ = 'Europe/Berlin'; TAB = {'home': '^Home$', 'plan': '^Plan$', 'shop': '^Shopping$', 'money': '^Money$'}
sh('settings', 'put', 'global', 'auto_time_zone', '0'); sh('cmd', 'alarm', 'set-timezone', TZ)
sh('settings', 'put', 'global', 'hide_error_dialogs', '1'); time.sleep(20)
if has('Wait'): tap('^Wait$')
sh('settings', 'put', 'secure', 'show_ime_with_hard_keyboard', '1'); online()
anna, ben = Mate('Anna'), Mate('Ben'); flat = {}
def tab(n): tap(TAB[n], last=True); time.sleep(1)
def selected(n): return any(x['sel'] and re.search(TAB[n], x['d'] or x['t']) for x in nodes())
def expenses(): return ben.api(f"/api/wg/{flat['code']}/expenses")['expenses']
def chores(): return ben.api(f"/api/wg/{flat['code']}/chores")['chores']
def new_expense(amount, words):
    link('new-expense'); wait('^Amount$'); typ(amount); fill(1, words); hide()

@check('sign up in 1.2.0, update to the new version, still signed in')
def _():
    sh('install', f'{B}/apk-old/old.apk', raw=True, check=True); launch(); wait('Create account', 90)
    tap('Create account', last=True); fill(0, 'Anna'); hide(); fill(1, anna.mail); hide(); tap('^Continue$', last=True)
    wait('digit code'); typ(code(anna.mail)); wait('Create a new flat', 40)
    sh('install', '-r', f'{B}/apk-new/new.apk', raw=True, check=True); launch(); wait('Create a new flat', 60)

@check('a new flat opens although the app was left while it was being created')
def _():
    tap('Create a new flat'); wait('Flat name'); fill(0, 'North'); hide(); assert has('EUR')
    slow['GET /api/wg/mine'] = 7; tap('^Create flat$', last=True); time.sleep(2); home(); time.sleep(2); launch()
    wait('^Plan$', 60); slow.clear(); shot('new-flat'); assert has('^North$')

@check('a flatmate joins')
def _():
    ben.sign_up()
    o = urllib.request.build_opener  # Anna's own requests go through a second session
    anna.api('/api/auth/code-request', {'email': anna.mail}); time.sleep(3)
    ms = lambda: json.load(urllib.request.urlopen(f'http://localhost:18025/api/v1/search?query=to:{urllib.parse.quote(anna.mail)}'))['messages']
    for _ in range(40):
        if len(ms()) > 1: break
        time.sleep(1)
    anna.api('/api/auth/code-verify', {'email': anna.mail, 'token': code(anna.mail)})
    f = anna.api('/api/wg/mine')['wgs'][0]; flat.update(f)
    url = anna.api(f"/api/wg/{f['code']}/invites", {})['url']; token = url.rstrip('/').split('/')[-1]; flat['token'] = token
    ben.api(f"/api/wg/{f['code']}/members", {'name': 'Ben', 'inviteToken': token})
    flat['ben'] = ben.api('/api/wg/mine')['wgs'][0]['memberId']

@check('save an expense')
def _():
    stop(); launch(); wait('^Money$', 60); tab('money'); new_expense('12.51', 'Pizza'); shot('expense-filled')
    tap('^Save expense$', last=True); wait('Expense saved|saved', 20); shot('expense-saved')
    e = expenses()[0]; assert e['amountCents'] == 1251 and sorted(s['amountCents'] for s in e['splits']) == [625, 626], e
    assert selected('money')

@check('closing the form while it saves stays on the page and tells the result')
def _():
    new_expense('20', 'Slow'); slow['POST .*/expenses'] = 7
    tap('^Save expense$', last=True); time.sleep(1); back(); time.sleep(1); shot('closed-while-saving')
    assert not has('^Save expense$'), 'the form did not close'
    wait('saved', 20); shot('closed-saved'); slow.clear(); assert selected('money'), 'left the page'
    assert [e for e in expenses() if e['description'] == 'Slow' and e['amountCents'] == 2000]

@check('closing the form while saving fails says so')
def _():
    new_expense('30', 'Broken'); slow['POST .*/expenses'] = 5; fail['POST .*/expenses'] = 500
    tap('^Save expense$', last=True); time.sleep(1); back(); n = wait('could not be saved|could not|failed', 20); shot('closed-failed')
    slow.clear(); fail.clear(); assert selected('money'), 'left the page'; return say(n)

@check('back asks before entries are lost')
def _():
    new_expense('5', 'Keep'); back(); wait('Discard changes'); shot('discard'); tap('(?i)keep editing'); wait('^Save expense$'); back(); tap('(?i)^discard$'); wait('^Money$'); assert not has('^Save expense$')

@check('save a chore and tick it off, then undo')
def _():
    link('new-chore'); wait('^Task$'); typ('Bins'); hide(); shot('chore'); tap('^Save task$', last=True); wait('on the rota'); tab('home'); wait('Your turn today'); shot('home-chore')
    before = chores()[0]; tap('^Done$'); n = wait('^Undo$'); x, y = at(n); sh('input', 'tap', str(x), str(y)); wait('open again', 15); time.sleep(1); assert chores()[0]['nextDueAt'] == before['nextDueAt']; shot('home-undone')

@check('a chore a flatmate did first is not shown as done by me')
def _():
    tab('plan'); tab('home'); wait('Your turn today'); c = chores()[0]
    ben.api(f"/api/wg/{flat['code']}/chores/{c['id']}/complete", {'expectedNextDueAt': c['nextDueAt'], 'expectedAssignedMemberId': c['assignedMemberId'], 'completedAt': time.strftime('%Y-%m-%dT%H:%M:%S.000Z', time.gmtime())})
    tap('^Done$'); n = wait('already done|has changed|could not be ticked', 15); time.sleep(3); shot('done-by-other')
    assert not match(nodes(), '^Done$'), 'shows the green panel'; return say(n)

@check('shopping: add, tick, undo a removal, turn into an expense')
def _():
    tab('shop'); tap('^Item name$|^Add item$', cls='EditText'); typ('Oat milk'); sh('input', 'keyevent', '66'); time.sleep(1); hide(); wait('Oat milk'); shot('shopping')
    ben.api(f"/api/wg/{flat['code']}/shopping", {'name': 'Bread', 'quantity': '2'}); tab('home'); tab('shop')
    tap('^Oat milk', cls='CheckBox') if has('^Oat milk', cls='CheckBox') else tap('^Oat milk')
    wait('^Add expense', 20); shot('receipt'); tap('^Add expense'); wait('^Amount$'); hide(); assert has('Shopping: Oat milk'); shot('receipt-form'); back(); time.sleep(1)
    if has('(?i)^discard$'): tap('(?i)^discard$')

@check('a report with text asks before it closes')
def _():
    link(f"report?kind=member&id={flat['ben']}"); wait('What is wrong'); fill(0, 'Test'); hide(); back(); wait('Discard changes'); shot('report'); tap('(?i)^discard$')

@check('settle up')
def _():
    tab('money'); shot('money'); link(f"settle/{flat['ben']}"); time.sleep(2); shot('settle'); tap('Mark as (received|paid)'); n = wait('^Undo$'); x, y = at(n); sh('input', 'tap', str(x), str(y)); wait('open again|taken back', 15)

def push(title, body, url, id_):
    q = lambda v: "'" + v.replace("'", "") + "'"
    return sh(' '.join(['am', 'broadcast', '-a', 'com.google.android.c2dm.intent.RECEIVE', '-n', f'{PKG}/com.google.firebase.iid.FirebaseInstanceIdReceiver', '--es', 'google.message_id', id_, '--es', 'from', '1',
        '--es', 'title', q(title), '--es', 'message', q(body), '--es', 'body', q(json.dumps({'url': url})), '--es', 'channelId', 'default', '--es', 'tag', id_]))
def shade(): sh('cmd', 'statusbar', 'expand-notifications'); time.sleep(2)
def unshade(): sh('cmd', 'statusbar', 'collapse'); time.sleep(1)

@check('a notification shows while the app is closed and while it is open, and leads to the expense')
def _():
    sh('root', raw=True); time.sleep(4); sh('wait-for-device', raw=True); online(); sh('pm', 'grant', PKG, 'android.permission.POST_NOTIFICATIONS')
    e = next(x for x in expenses() if x['description'] == 'Pizza'); url = f"/wg/{flat['code']}/expenses?highlight={e['id']}"
    launch(); wait('^Home$', 40); home(); out = push('Closed app', 'While in the background', url, 'm1'); time.sleep(4); shade(); shot('push-background')
    n = has('^Closed app$'); assert n, 'baseline: not even in the background: ' + out[-200:]
    def opens(n, name):
        tap(n); time.sleep(5); shot(name); assert has('^Expense$') and has('^Pizza'), name + ': did not open the expense'
        back(); time.sleep(1); assert has('^Money$'), name + ': no page below'
    opens(n, 'push-tapped-background')  # one at a time: Android bundles two, and a bundle only opens the app
    tab('home'); push('Open app', 'While in view', url, 'm2'); time.sleep(3); shot('push-banner'); shade(); shot('push-open')
    n = has('^Open app$'); assert n, 'lost while the app is open'
    opens(n, 'push-tapped')

@check('a quick double tap opens one sheet')
def _():
    unshade(); tab('money'); n = wait('^Pizza'); x, y = at(n); sh(f'input tap {x} {y} & input tap {x} {y} & wait'); time.sleep(2.5); shot('double-tap'); assert has('Paid by|12.51')
    back(); time.sleep(1); shot('double-tap-back'); assert has('^Latest expenses'), 'a second sheet is below'

@check('a name that is on the list already marks the name')
def _():
    for i in ('Milk', 'Butter'): ben.api(f"/api/wg/{flat['code']}/shopping", {'name': i})
    s = ben.api(f"/api/wg/{flat['code']}/shopping"); it = next(x for v in s.values() if isinstance(v, list) for x in v if x['name'] == 'Butter')
    link(f"item/{it['id']}"); fill(0, 'Milk'); hide(); tap('^Save', last=True); n = wait('already', 15); shot('item-duplicate')
    a, b = field(0)['b'], field(1)['b']; assert a[3] <= n['b'][1] < b[1], ('not below the name', a, n['b'], b); back()
    if has('(?i)^discard$'): tap('(?i)^discard$')

@check('only the page in view asks for news')
def _():
    stop(); launch(); wait('^Plan$', 60); time.sleep(8); since = time.time(); time.sleep(75)
    got = [p for t, m, p, _ in list(seen) if t > since and m == 'GET']; n = {k: sum(p.endswith(k) for p in got) for k in ('/dashboard', '/chores', '/expenses', '/shopping')}
    assert n['/dashboard'] >= 2 and not n['/expenses'] and not n['/shopping'], n
    since = time.time(); tab('money'); time.sleep(3); assert any(t > since and p.endswith('/expenses') for t, m, p, _ in seen), 'old money page'; return str(n)

@check('no connection: last state stays, a cold start offers to try again')
def _():
    offline(); tab('home'); tab('shop'); home(); launch(); time.sleep(4); shot('offline-warm')
    stop(); launch(); n = wait('Try again|connection', 60); shot('offline-cold'); online()
    if has('Try again'): tap('Try again')
    wait('^Plan$', 60); shot('online-again'); return say(n)

@check('switch flats while the list is loading')
def _():
    anna.api('/api/wg', {'name': 'South', 'creatorName': 'Anna', 'currency': 'JPY'}); stop(); launch(); wait('^Plan$|North', 60)
    link('account'); tap('Switch flat'); wait('^South'); wait('^North')
    slow['GET /api/wg/mine'] = 8; home(); launch(); time.sleep(1); tap('^South'); wait('^Plan$', 30); time.sleep(11); slow.clear(); shot('south')
    assert has('^South$') and not has('^North$'), 'went back to the other flat'
    link('new-expense'); wait('^Amount$'); assert has('¥'), 'not in yen'; shot('south-yen'); hide(); back()

@check('sign out and in again with a code')
def _():
    link('account'); tap('^Sign out$'); wait('Send code by email', 30); fill(0, ben.mail); hide(); tap('Send code by email'); wait('digit code')
    time.sleep(4); typ(code(ben.mail)); wait('^Plan$', 40); assert has('^North$'); shot('ben')

@check('invitation link of a flat I am in opens it')
def _(): link(f"invite/{flat['token']}"); time.sleep(4); shot('invite')

LOOKS = [('de-dark', 'de-DE', 'yes', '1.0', None), ('tr-small-large', 'tr-TR', 'no', '2.0', '720x1280/360'), ('pl-small', 'pl-PL', 'yes', '1.3', '720x1280/360')]
for name, lang, night, font, size in LOOKS:
    @check(f'pictures {name}')
    def _(name=name, lang=lang, night=night, font=font, size=size):
        sh('cmd', 'locale', 'set-app-locales', PKG, '--locales', lang); sh('cmd', 'uimode', 'night', night); sh('settings', 'put', 'system', 'font_scale', font)
        if size: s, d = size.split('/'); sh('wm', 'size', s); sh('wm', 'density', d)
        stop(); launch(); time.sleep(9); shot(name + '-home')
        w = [n for n in nodes() if n['c'] == 'FrameLayout' and n['d'] and n['b'][1] > 900]
        for n in w[1:]: tap(n); time.sleep(1.5); shot(name + '-tab')
        for p in ('new-expense', 'new-chore', 'account', f"member/{flat['ben']}", f"settle/{flat['id']}", f"chore/{chores()[0]['id']}", f"expense/{expenses()[0]['id']}"):
            link(p); time.sleep(1.5); hide(); shot(name + '-' + p.split('/')[0]); back(); time.sleep(.5)
finish()
