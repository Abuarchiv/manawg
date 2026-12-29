import os, sys; sys.path.insert(0, os.path.dirname(__file__))
from lib import *

sh('settings', 'put', 'global', 'auto_time_zone', '0'); sh('cmd', 'alarm', 'set-timezone', 'Europe/Berlin')
sh('settings', 'put', 'secure', 'show_ime_with_hard_keyboard', '1')
online()
anna = Mate('Anna')

@check('1.2.0 starts and creates an account')
def _():
    sh('install', f'{B}/apk-old/old.apk', raw=True, check=True); launch()
    wait('Create account|Sign in', 90); shot('start')
    tap('Create account', last=True); shot('register')
    fill(0, 'Anna'); hide(); fill(1, anna.mail); hide(); shot('filled')
    tap('Continue|Send|Create account', cls='Button') if has('Continue|Create account', cls='Button') else tap('Continue')
    wait('digit code'); typ(code(anna.mail)); wait('Create a new flat', 40); shot('no-flat')

@check('update to 1.3.0 keeps the account')
def _():
    print(sh('install', '-r', f'{B}/apk-new/new.apk', raw=True, check=True)); launch()
    wait('Create a new flat', 60); shot('after-update')
    return re.search(r'versionName=\S+', sh('dumpsys', 'package', PKG))[0]

@check('new flat: English phone in Berlin suggests euro')
def _():
    tap('Create a new flat'); wait('Flat name'); time.sleep(1); shot('create-berlin')
    assert has('Euro|EUR'), 'no euro on the page'
    back()

@check('new flat: time zone Tokyo suggests yen')
def _():
    stop(); sh('cmd', 'alarm', 'set-timezone', 'Asia/Tokyo'); launch(); tap('Create a new flat'); wait('Flat name'); time.sleep(1); shot('create-tokyo')
    assert has('[Yy]en|JPY'), 'no yen on the page'

@check('create a flat')
def _():
    stop(); sh('cmd', 'alarm', 'set-timezone', 'Europe/Berlin'); launch(); tap('Create a new flat'); wait('Flat name')
    fill(0, 'North'); hide(); tap('^Create flat$', last=True); wait('^Home$', 40); time.sleep(2); shot('home-empty')

for tab in ('Plan|Rota|Cleaning', 'Shopping', 'Finance|Expenses|Money'):
    @check(f'tab {tab}')
    def _(tab=tab): tap(tab, last=True); time.sleep(2); shot('tab')
for page in ('new-expense', 'new-chore', 'account'):
    @check(f'page {page}')
    def _(page=page): link(page); time.sleep(2); shot(page); hide(); back(); shot(page + '-back')
finish()
