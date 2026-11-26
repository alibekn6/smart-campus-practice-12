"""Safe manual DAST probe of our own public Appsmith app (only typed inputs on our app; no scanning of Appsmith itself).
usage: python3.14 -I scripts/dast_lowcode.py <public app url>"""
import sys
from playwright.sync_api import sync_playwright
url = sys.argv[1]
payloads = ['<img src=x onerror=alert(1)>', '"><script>alert(1)</script>', "10:30' OR '1'='1", '{{7*7}}', '{{appsmith.user.email}}']
with sync_playwright() as p:
    b = p.chromium.launch()
    page = b.new_page(viewport={'width': 1280, 'height': 900})
    dialogs = []
    page.on('dialog', lambda d: (dialogs.append(d.message), d.dismiss()))
    page.goto(url + '?now=08:00', wait_until='domcontentloaded', timeout=60000)
    page.locator('.t--widget-btncheck button').wait_for(timeout=60000); page.wait_for_timeout(1500)
    w = lambda c: page.locator('.t--widget-' + c)
    for field, other, val in (('instart', 'induration', '60'), ('induration', 'instart', '10:30')):
        for pl in payloads:
            w(other).locator('input').fill(val)
            w(field).locator('input').fill(pl); page.wait_for_timeout(500)
            w('btncheck').locator('button').click(force=True)
            page.wait_for_timeout(900)
            injected = page.locator('.t--widget-txtmessage img, .t--widget-txtmessage script, .t--widget-txtdecision img').count()
            print(f'{field:10} | {pl:28} | {w("txtcode").inner_text():52} | msg="{w("txtmessage").inner_text()}" | injected={injected}')
    page.goto(url + '?now=%3Cimg%20src%3Dx%20onerror%3Dalert(1)%3E', wait_until='domcontentloaded', timeout=60000)
    page.locator('.t--widget-btncheck button').wait_for(timeout=60000); page.wait_for_timeout(1500)
    print(f'?now=<img ...> -> "{w("txtnow").inner_text()}", img in page text widgets: {page.locator(".t--widget-txtnow img").count()}')
    print(f'dialogs fired: {len(dialogs)} {dialogs}')
    b.close()
