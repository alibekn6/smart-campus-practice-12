"""Runs the shared test cases T1-T8 (smart-campus/docs/contract-tests.json) against the deployed public Appsmith app,
in a fresh private browser (no Appsmith login).
usage: python3.14 -I scripts/ui_lowcode.py <public app url> <out-prefix> <width>"""
import json, os, re, sys
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
spec = json.load(open(os.path.join(ROOT, 'smart-campus/docs/contract-tests.json')))
url, prefix, width = sys.argv[1], sys.argv[2], int(sys.argv[3])
url += ('&' if '?' in url else '?') + 'now=' + spec['now']
VALIDATION = {'INVALID_START', 'INVALID_DURATION', 'START_IN_PAST', 'ENDS_AFTER_MIDNIGHT'}
with sync_playwright() as p:
    b = p.chromium.launch()
    page = b.new_page(viewport={'width': width, 'height': 900}, device_scale_factor=2)
    page.goto(url, wait_until='domcontentloaded', timeout=60000)
    page.locator('.t--widget-btncheck button').wait_for(timeout=60000)
    page.wait_for_timeout(1500)
    w = lambda c: page.locator('.t--widget-' + c)
    rows = lambda: re.findall(r'(\d\d:\d\d-\d\d:\d\d)\s+([^\n\t]+)', w('tblbookings').inner_text())
    before = [f'{t} {l.strip()}' for t, l in rows()]
    print(json.dumps({'page': url, 'logged_in': False, 'clock_text': w('txtnow').inner_text()}))
    passed = 0
    for c in spec['cases']:
        w('instart').locator('input').fill(c['start'])
        w('induration').locator('input').fill(c['duration'])
        sw = w('swblocked').locator('input[type=checkbox]')
        if sw.is_checked() != c['blocked']: sw.click(force=True)
        page.wait_for_timeout(300)
        w('btncheck').locator('button').click(force=True)
        page.wait_for_timeout(1200)
        code_line = w('txtcode').inner_text()
        m = re.search(r'available: (true|false) · reasonCode: ([A-Z_]+)', code_line)
        obs = {'available': m and m.group(1) == 'true', 'reasonCode': m.group(2) if m else None,
               'message': w('txtmessage').inner_text().strip(), 'decision': w('txtdecision').inner_text().strip()}
        ok = bool(m) and obs['available'] == c['available'] and obs['reasonCode'] == c['reasonCode'] and obs['message'] == c['message']
        passed += ok
        page.screenshot(path=f'{prefix}-{c["id"]}.png', full_page=True)
        print(json.dumps({'test': c['id'], 'width': width, 'input': f"{c['start']} +{c['duration']} blocked={c['blocked']}",
                          'expected': f"{c['available']}/{c['reasonCode']}", 'observed': obs, 'result': 'PASS' if ok else 'FAIL'}))
    after = [f'{t} {l.strip()}' for t, l in rows()]
    ok8 = before == after and before == spec['bookings']
    passed += ok8
    print(json.dumps({'test': 'T8', 'width': width, 'expected': spec['bookings'], 'before': before, 'after': after, 'result': 'PASS' if ok8 else 'FAIL'}))
    over = page.evaluate('document.documentElement.scrollWidth > document.documentElement.clientWidth')
    page.screenshot(path=f'{prefix}-T8.png', full_page=True)
    print(json.dumps({'summary': f'{passed}/8 passed', 'width': width, 'horizontal_overflow': over}))
    b.close()
