"""Checks Bolt's review claim R10 (end = 24:00 boundary) on both live apps, and R11 (Download visible without login) on Appsmith."""
from playwright.sync_api import sync_playwright
LOW = 'https://app.appsmith.com/app/smart-campus-low-code-checker/page1-6b07fbf2a11da8c85e01aa0b?now=08:00'
CODE = 'https://smart-campus-room-av-03pt.bolt.host/?view=contract&now=08:00'
cases = [('23:00', '60'), ('23:01', '60')]
with sync_playwright() as p:
    b = p.chromium.launch(); page = b.new_page(viewport={'width': 1280, 'height': 900})
    page.goto(LOW, wait_until='domcontentloaded', timeout=60000); page.locator('.t--widget-btncheck button').wait_for(timeout=60000); page.wait_for_timeout(1500)
    w = lambda c: page.locator('.t--widget-' + c)
    for s, d in cases:
        w('instart').locator('input').fill(s); w('induration').locator('input').fill(d); page.wait_for_timeout(500)
        w('btncheck').locator('button').click(force=True); page.wait_for_timeout(1000)
        print(f'low-code {s}+{d}: {w("txtcode").inner_text()} | {w("txtmessage").inner_text()}')
    print('low-code anonymous view: Download button visible =', page.get_by_text('Download').first.is_visible(), '| Sign in button visible =', page.get_by_text('Sign in').first.is_visible())
    page.goto(CODE, wait_until='networkidle')
    for s, d in cases:
        page.get_by_label('Start time (HH:MM)').fill(s); page.get_by_label('Duration (minutes)').fill(d)
        page.get_by_role('button', name='Check availability').click(); page.wait_for_timeout(200)
        print(f'code-based {s}+{d}: available: {page.get_by_test_id("available").inner_text()} · reasonCode: {page.get_by_test_id("reason").inner_text()} | {page.get_by_test_id("message").inner_text()}')
    b.close()
