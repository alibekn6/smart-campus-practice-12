"""Safe manual DAST probe of our own code-based page (no third-party targets).
usage: python3.14 -I scripts/dast_code.py <page-url-with-?view=contract>
Types markup/script payloads into both inputs and into ?now=, then checks: no dialog fired,
no injected element in the DOM, the reply is the contract's validation message."""
import sys
from playwright.sync_api import sync_playwright
url = sys.argv[1]
payloads = ['<img src=x onerror=alert(1)>', '"><script>alert(1)</script>', "10:30' OR '1'='1", '{{7*7}}']
with sync_playwright() as p:
    b = p.chromium.launch()
    page = b.new_page(viewport={'width': 1280, 'height': 900})
    dialogs = []
    page.on('dialog', lambda d: (dialogs.append(d.message), d.dismiss()))
    page.goto(url + '&now=08:00', wait_until='networkidle')
    for field, other in (('Start time (HH:MM)', ('Duration (minutes)', '60')), ('Duration (minutes)', ('Start time (HH:MM)', '10:30'))):
        for pl in payloads:
            page.get_by_label(other[0]).fill(other[1])
            page.get_by_label(field).fill(pl)
            page.get_by_role('button', name='Check availability').click()
            page.wait_for_timeout(200)
            injected = page.locator('main img, main script').count()
            print(f'{field:20} | {pl:32} | reason={page.get_by_test_id("reason").inner_text():16} | msg="{page.get_by_test_id("message").inner_text()}" | injected_elements={injected}')
    # the URL clock parameter is the only other input
    page.goto(url + '&now=%3Cimg%20src%3Dx%20onerror%3Dalert(1)%3E', wait_until='networkidle')
    print(f'?now=<img ...>  -> header clock shows "{page.get_by_test_id("now").inner_text()}" (falls back to the device clock), injected_elements={page.locator("img").count()}')
    print(f'dialogs fired: {len(dialogs)} {dialogs}')
    b.close()
