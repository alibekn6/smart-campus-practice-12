"""Builds report.md and the PDF for submission from report.src.md.

Placeholders in report.src.md:
  {{FILE:path}}   -> contents of a text file (used inside code fences)
  {{QUOTE:path}}  -> an AI answer as a block quote (its <!-- run info --> line becomes an italic line)
  {{BOLT_*}}      -> values from bolt.json; a visible TODO note while the Bolt part is not done
Run: /opt/homebrew/opt/python@3.14/bin/python3.14 -I scripts/build_report.py
"""
import json, os, re, subprocess
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PDF = os.path.join(ROOT, 'Practice12_Anuarbek_Alibek_24B031648.pdf')
BOLT_JSON = os.path.join(ROOT, 'bolt.json')

CSS = """
body { font-family: Arial, sans-serif; font-size: 10pt; line-height: 1.4; color: #000; background: #fff; max-width: none; margin: 0; }
h1 { font-size: 16pt; color: #000; margin: 0 0 8pt; }
h2 { font-size: 12.5pt; color: #000; margin-top: 16pt; }
h3 { font-size: 11pt; color: #000; }
a { color: #000; }
table { border-collapse: collapse; width: 100%; margin: 6pt 0; }
th, td { border: 1px solid #000; padding: 3pt 5pt; text-align: left; vertical-align: top; font-size: 9pt; background: #fff; color: #000; }
th { font-weight: bold; }
h1 + table thead { display: none; }
h1 + table col:first-child { width: 22% !important; } h1 + table col:last-child { width: 78% !important; }
pre { font-family: "Courier New", monospace; font-size: 7.3pt; white-space: pre-wrap; background: #fff; color: #000; border: 1px solid #000; padding: 5pt; }
pre code, pre span { color: #000 !important; background: none !important; font-weight: normal !important; font-style: normal !important; }
code { font-family: "Courier New", monospace; font-size: 8.5pt; color: #000; }
img { max-width: 100%; height: auto; border: 1px solid #000; filter: grayscale(100%); }
.grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8pt; align-items: start; }
.grid img { max-height: 105mm; width: auto; max-width: 100%; }
figure { margin: 6pt 0; page-break-inside: avoid; } figcaption { font-size: 8.5pt; color: #000; }
blockquote { margin: 6pt 0; padding: 0 0 0 8pt; border-left: 2px solid #000; font-size: 9pt; color: #000; }
td, th { overflow-wrap: break-word; word-break: normal; }
td code { white-space: normal; overflow-wrap: anywhere; }
"""


def read(path):
    return open(os.path.join(ROOT, path), encoding='utf-8').read().rstrip('\n')


def quote(m):
    text = read(m.group(1).strip())
    info = re.match(r'<!--\s*(.*?)\s*-->\n*', text, re.S)
    body = text[info.end():] if info else text
    body = body.replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;')  # AI text is data, never HTML
    lines = ([f'*Run: {info.group(1)}*', ''] if info else []) + body.split('\n')
    # two trailing spaces = hard line break, so each line of the AI answer stays on its own line
    return '\n'.join('> ' + l + '  ' if l else '>' for l in lines)


bolt = json.load(open(BOLT_JSON)) if os.path.exists(BOLT_JSON) else {}
todo = '<mark>[TODO: Bolt part not done yet]</mark>'

src = read('report.src.md')
src = re.sub(r'\{\{FILE:([^}]+)\}\}', lambda m: read(m.group(1).strip()), src)
src = re.sub(r'\{\{QUOTE:([^}]+)\}\}', quote, src)
src = re.sub(r'\{\{(BOLT_[A-Z_]+)\}\}', lambda m: bolt.get(m.group(1), todo if m.group(1) != 'BOLT_TESTS_NOTE' else ''), src)
assert not re.search(r'\{\{(FILE|QUOTE|BOLT_)', src), 'unresolved placeholder'
open(os.path.join(ROOT, 'report.md'), 'w', encoding='utf-8').write(src + '\n')

html = subprocess.run(['pandoc', '-f', 'markdown-tex_math_dollars-raw_tex', '-t', 'html5', '--standalone', '--embed-resources',
                       '--metadata', 'title=Practice #12', '--resource-path', ROOT],
                      input=src, capture_output=True, text=True, check=True, cwd=ROOT).stdout
html = html.replace('</head>', f'<style>{CSS}</style></head>', 1)
html = re.sub(r'<header id="title-block-header">.*?</header>', '', html, flags=re.S)

with sync_playwright() as p:
    b = p.chromium.launch()
    page = b.new_page()
    page.set_content(html, wait_until='load')
    page.pdf(path=PDF, format='A4', margin={'top': '14mm', 'bottom': '14mm', 'left': '14mm', 'right': '14mm'},
             print_background=True)
    b.close()
print('report.md and', PDF, 'written;', 'Bolt part:', 'done' if bolt else 'TODO')
