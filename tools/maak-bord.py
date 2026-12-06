#!/usr/bin/env python3
"""Bou die winkel-bord (repo Agribekker-ops/bord) uit die taakbord se index.html.

Gebruik:  python3 tools/maak-bord.py ../bord
Die bord is dieselfde app, maar met sy eie adres, ikoon en aanmelding
(eie localStorage-sleutels 'bd-…' en eie cache 'bord-vN'), sodat dit langs die
taakbord op een toestel kan sit sonder om die admin-aanmelding oor te neem.
Wysig altyd die taakbord se index.html en draai dan hierdie skrip; moet nie die
bord se index.html met die hand verander nie.
"""
import re, sys, pathlib, shutil
src = pathlib.Path(__file__).resolve().parent.parent
dst = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else src.parent / 'bord').resolve()
html = (src / 'index.html').read_text(encoding='utf-8')
html = re.sub(r"ls\.(get|set)\('tb-", r"ls.\1('bd-", html)
html = html.replace('<title>Agri Bekker Taakbord</title>', '<title>Agri Bekker Bord</title>')
html = html.replace("status('Die QR-kode werk nie meer nie. Vra Jaco vir \\'n nuwe een.')", "status('Die bord se skakel werk nie meer nie. Vra Jaco vir \\'n nuwe een.')")
assert "'tb-" not in html, 'ou sleutel oor'
html = html.replace('<script src="config.js"></script>', '<script>window.IS_BORD=true</script><script src="config.js"></script>', 1)
assert 'window.IS_BORD=true' in html
(dst / 'index.html').write_text('<!-- GEBOU deur taakbord/tools/maak-bord.py: moenie hierdie lêer met die hand verander nie -->\n' + html, encoding='utf-8')
shutil.copy(src / 'config.js', dst / 'config.js')
shutil.copy(src / 'jsqr.min.js', dst / 'jsqr.min.js')
v = re.search(r"taakbord-v(\d+)", (src / 'sw.js').read_text()).group(1)
sw = (src / 'sw.js').read_text(encoding='utf-8').replace('taakbord-v' + v, 'bord-v' + v).replace("startsWith('taakbord-')", "startsWith('bord-')")
(dst / 'sw.js').write_text(sw, encoding='utf-8')
print('Bord gebou in', dst, '(cache bord-v' + v + ')')
