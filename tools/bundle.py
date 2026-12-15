"""Build one self-contained HTML file from the project (data, pictures and code inside)."""
import base64, json, os, re, sys

ROOT = sys.argv[1]
OUT = sys.argv[2]
# Find every module and put each one after the modules it imports.
def module_order():
    mods = sorted(os.path.relpath(f, os.path.join(ROOT, 'assets/js'))[:-3].replace(os.sep, '/')
                  for f in __import__('glob').glob(os.path.join(ROOT, 'assets/js/**/*.js'), recursive=True))
    deps = {}
    for m in mods:
        src = open(os.path.join(ROOT, 'assets/js', m + '.js'), encoding='utf-8').read()
        deps[m] = [resolve(m, r) for r in re.findall(r"^import\s+.+?\s+from\s+'([^']+)';", src, flags=re.M)]
    done, order = set(), []
    def visit(m):
        if m in done: return
        done.add(m)
        for d in deps[m]: visit(d)
        order.append(m)
    for m in mods: visit(m)
    return order


def var(path):
    return 'M_' + re.sub(r'\W', '_', path)

def resolve(cur, rel):
    base = os.path.dirname(cur)
    return os.path.normpath(os.path.join(base, rel)).replace('\\', '/')[:-3]

parts = []
for mod in module_order():
    src = open(os.path.join(ROOT, 'assets/js', mod + '.js'), encoding='utf-8').read()
    exports = []
    def imp(m):
        names, rel = m.group(1).strip(), m.group(2)
        target = var(resolve(mod, rel))
        if names.startswith('{'):
            inner = names.strip('{} ').replace(' as ', ': ')
            return f'const {{ {inner} }} = {target};'
        return f'const {names} = {target}.default;'
    src = re.sub(r"^import\s+(.+?)\s+from\s+'([^']+)';", imp, src, flags=re.M)
    def exp(m):
        exports.append(m.group(2))
        return m.group(1)
    src = re.sub(r'^export\s+((?:async\s+)?function\s+([\w$]+))', exp, src, flags=re.M)
    src = re.sub(r'^export\s+(const\s+([\w$]+))', exp, src, flags=re.M)
    has_default = 'export default' in src
    src = src.replace('export default', 'const __default =')
    ret = ', '.join(exports + (['default: __default'] if has_default else []))
    parts.append(f'// ----- {mod}.js -----\nconst {var(mod)} = (() => {{\n{src}\nreturn {{ {ret} }};\n}})();')

data = {k: json.load(open(os.path.join(ROOT, 'assets/data', k + '.json'), encoding='utf-8')) for k in ['products', 'orders', 'shop']}
images = {}
# The pictures are made smaller for the one file, so phones can open it.
# A very big file (15 MB) did not start on iPhone. The project pictures are not changed.
from PIL import Image
import io
BIG = ('shop', 'intro')   # the shop scenes and the intro card keep more detail
for f in sorted(os.listdir(os.path.join(ROOT, 'assets/images'))):
    im = Image.open(os.path.join(ROOT, 'assets/images', f))
    im = im.convert('RGBA') if im.mode in ('RGBA', 'LA', 'P') else im.convert('RGB')
    most = 1200 if f.startswith(BIG) else 720
    if max(im.size) > most:
        im.thumbnail((most, most), Image.LANCZOS)
    buf = io.BytesIO()
    im.save(buf, 'WEBP', quality=70, method=6)
    b = base64.b64encode(buf.getvalue()).decode()
    images[f] = f'data:image/webp;base64,{b}'

html = open(os.path.join(ROOT, 'index.html'), encoding='utf-8').read()
css = open(os.path.join(ROOT, 'assets/css/style.css'), encoding='utf-8').read()
# the tab icon: put the small picture right inside the file
fav = base64.b64encode(open(os.path.join(ROOT, 'assets/images/favicon-32.png'), 'rb').read()).decode()
html = re.sub(r'\s*<link rel="shortcut icon"[^>]*>', '', html)
html = re.sub(r'href="assets/images/favicon-32\.png(\?v=\w+)?"', lambda m: f'href="data:image/png;base64,{fav}"', html)
html = re.sub(r'\s*<link rel="apple-touch-icon"[^>]*>', '', html)
# the version numbers and the import map (from tools/version.py) are not needed in the one-file game
html = re.sub(r'\s*<!-- version start.*?<!-- version end -->', '', html, flags=re.S)
html = re.sub(r'<link rel="stylesheet" href="assets/css/style\.css(\?v=\w+)?">', lambda m: f'<style>\n{css}\n</style>', html)
html = html.replace('src="assets/images/shop.webp"', 'src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7"')
# small pictures written straight in the HTML (like the logo) are put in place now
for f, uri in images.items():
    if f != 'shop.webp':
        html = html.replace(f'src="assets/images/{f}"', f'src="{uri}"')
script = (f'<script>window.GAME_DATA = {json.dumps(data, ensure_ascii=False)};\n'
          f'window.IMAGES = {json.dumps(images)};</script>\n'
          '<script>\n{\n' + '\n\n'.join(parts) + '\n}\n</script>')
html = re.sub(r'<script type="module" src="assets/js/main\.js(\?v=\w+)?"></script>', lambda m: script, html)
open(OUT, 'w', encoding='utf-8').write(html)
print(OUT, round(len(html) / 1024), 'KB')
