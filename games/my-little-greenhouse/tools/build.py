"""Packs the game into one self-contained HTML file: python tools/build.py -> dist/MyLittleGreenhouse.html"""
import base64
import pathlib
import re

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / 'dist' / 'MyLittleGreenhouse.html'


def read(rel):
    return (ROOT / rel).read_text(encoding='utf-8')


def css(match):
    text = read(match.group(1))
    font = base64.b64encode((ROOT / 'fonts' / 'MLG.ttf').read_bytes()).decode()
    text, n = re.subn(r"url\('\.\./fonts/MLG\.ttf'\)", lambda _: f"url('data:font/ttf;base64,{font}')", text)
    assert n == 1, 'font link not found in the stylesheet'
    return f'<style>\n{text}\n</style>'


def js(match):
    text = read(match.group(1))
    assert '</script' not in text.lower(), match.group(1)
    return f'<script>\n{text}\n</script>'


html = read('index.html')
html, n_css = re.subn(r'<link rel="stylesheet" href="([^"]+)">', css, html)
html, n_js = re.subn(r'<script src="([^"]+)"></script>', js, html)
assert n_css == 1 and n_js == 10, (n_css, n_js)
OUT.parent.mkdir(exist_ok=True)
OUT.write_text(html, encoding='utf-8', newline='\n')
print(OUT, f'{OUT.stat().st_size / 1024:.0f} KB')
