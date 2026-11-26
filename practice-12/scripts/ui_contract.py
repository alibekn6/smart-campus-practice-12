"""Runs the shared test cases T1-T8 (smart-campus/docs/contract-tests.json) against the code-based page.
usage: python3.14 -I scripts/ui_contract.py <page-url-with-?view=contract> <out-prefix> <width>
Writes <out-prefix>-T*.png screenshots and prints one JSON line per case with expected vs observed."""
import json, os, sys
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
spec = json.load(open(os.path.join(ROOT, 'smart-campus/docs/contract-tests.json')))
url, prefix, width = sys.argv[1], sys.argv[2], int(sys.argv[3])
url += ('&' if '?' in url else '?') + 'now=' + spec['now']
with sync_playwright() as p:
    b = p.chromium.launch()
    page = b.new_page(viewport={'width': width, 'height': 900}, device_scale_factor=2)
    page.goto(url, wait_until='networkidle')
    rows = lambda: [r.inner_text().replace('\t', ' ').replace('–', '-') for r in page.locator('[data-testid=bookings] tr').all()]
    before = rows()
    passed = 0
    for c in spec['cases']:
        page.get_by_label('Start time (HH:MM)').fill(c['start'])
        page.get_by_label('Duration (minutes)').fill(c['duration'])
        sw = page.get_by_role('switch', name='Room blocked (maintenance)')
        if sw.is_checked() != c['blocked']: sw.click()
        page.get_by_role('button', name='Check availability').click()
        page.wait_for_timeout(250)
        obs = {'available': page.get_by_test_id('available').inner_text() == 'true',
               'reasonCode': page.get_by_test_id('reason').inner_text(),
               'message': page.get_by_test_id('message').inner_text(),
               'decision': page.get_by_test_id('decision').inner_text(),
               'field_error': page.get_by_test_id('field-error').all_inner_texts()}
        ok = obs['available'] == c['available'] and obs['reasonCode'] == c['reasonCode'] and obs['message'] == c['message']
        passed += ok
        page.screenshot(path=f'{prefix}-{c["id"]}.png', full_page=True)
        print(json.dumps({'test': c['id'], 'width': width, 'input': f"{c['start']} +{c['duration']} blocked={c['blocked']}",
                          'expected': f"{c['available']}/{c['reasonCode']}", 'observed': obs, 'result': 'PASS' if ok else 'FAIL'}))
    after = rows()
    ok8 = before == after and before == spec['bookings']
    passed += ok8
    print(json.dumps({'test': 'T8', 'width': width, 'expected': spec['bookings'], 'before': before, 'after': after, 'result': 'PASS' if ok8 else 'FAIL'}))
    over = page.evaluate('document.documentElement.scrollWidth > document.documentElement.clientWidth')
    page.screenshot(path=f'{prefix}-T8.png', full_page=True)
    print(json.dumps({'summary': f'{passed}/8 passed', 'width': width, 'horizontal_overflow': over}))
    b.close()
