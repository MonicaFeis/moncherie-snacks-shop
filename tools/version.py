"""Give every CSS and JS file a version number in index.html, so browsers load the new files
after each update (instead of an old copy they saved before).

Run it before each commit:   python3 tools/version.py

The version is made from the file contents, so it only changes when the code changes.
"""
import hashlib, os, re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
INDEX = os.path.join(ROOT, 'index.html')

# all the files that browsers might keep an old copy of
files = ['assets/css/style.css', 'favicon.ico']
for folder, _, names in os.walk(os.path.join(ROOT, 'assets/js')):
    for n in sorted(names):
        if n.endswith('.js'):
            files.append(os.path.relpath(os.path.join(folder, n), ROOT).replace(os.sep, '/'))
files.sort()

h = hashlib.sha1()
for f in files:
    h.update(open(os.path.join(ROOT, f), 'rb').read())
v = h.hexdigest()[:8]

html = open(INDEX, encoding='utf-8').read()
html = re.sub(r'href="assets/css/style\.css(\?v=\w+)?"', f'href="assets/css/style.css?v={v}"', html)
html = re.sub(r'src="assets/js/main\.js(\?v=\w+)?"', f'src="assets/js/main.js?v={v}"', html)

# The tab icons get the version too: Safari keeps old tab icons for a long time.
for icon in ['assets/images/favicon-32.png', 'favicon.ico', 'assets/images/apple-touch-icon.png']:
    html = re.sub(r'href="' + re.escape(icon) + r'(\?v=\w+)?"', f'href="{icon}?v={v}"', html)

# An import map: when one JS file imports another, the browser asks for the file with the version on it.
js = [f for f in files if f.endswith('.js')]
lines = ',\n'.join(f'      "./{f}": "./{f}?v={v}"' for f in js)
block = ('<!-- version start: made by tools/version.py, do not edit by hand -->\n'
         '  <script type="importmap">\n  {\n    "imports": {\n' + lines + '\n    }\n  }\n  </script>\n'
         '  <!-- version end -->')
if '<!-- version start' in html:
    html = re.sub(r'<!-- version start.*?<!-- version end -->', block, html, flags=re.S)
else:
    # the import map must come before the first module script
    html = html.replace('<script type="module"', block + '\n  <script type="module"', 1)

open(INDEX, 'w', encoding='utf-8').write(html)
print('version', v, 'for', len(files), 'files')
