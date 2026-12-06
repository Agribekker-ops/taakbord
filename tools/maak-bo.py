# Maak winkel/bo/index.html (die Back office-ikoon) uit winkel/index.html.
# Draai dit elke keer nadat winkel/index.html verander het:  python3 tools/maak-bo.py
import pathlib
r = pathlib.Path(__file__).resolve().parent.parent / 'winkel'
h = (r / 'index.html').read_text(encoding='utf-8')
bo = h.replace('<head>', '<head>\n<!-- OUTOMATIES GEMAAK uit ../index.html vir die back office-ikoon. Moenie hier wysig nie. -->\n<base href="../">', 1)
bo = bo.replace('<link rel="manifest" href="manifest.json">', '<link rel="manifest" href="bo/manifest.json">').replace('<link rel="icon" href="icon-192.png">', '<link rel="icon" href="bo/icon-192.png">')
bo = bo.replace('<script src="config.js"></script>', '<script>window.BO_MODE=true</script>\n<script src="config.js"></script>').replace('<title>Agri Bekker Winkel</title>', '<title>Winkel Back office</title>').replace('<meta name="theme-color" content="#2f6b3a">', '<meta name="theme-color" content="#5d6656">')
(r / 'bo' / 'index.html').write_text(bo, encoding='utf-8')
print('winkel/bo/index.html bygewerk')
