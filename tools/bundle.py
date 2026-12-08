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
for f in sorted(os.listdir(os.path.join(ROOT, 'assets/images'))):
    mime = 'image/webp' if f.endswith('.webp') else 'image/jpeg'
    b = base64.b64encode(open(os.path.join(ROOT, 'assets/images', f), 'rb').read()).decode()
    images[f] = f'data:{mime};base64,{b}'

html = open(os.path.join(ROOT, 'index.html'), encoding='utf-8').read()
css = open(os.path.join(ROOT, 'assets/css/style.css'), encoding='utf-8').read()
html = html.replace('<link rel="stylesheet" href="assets/css/style.css">', f'<style>\n{css}\n</style>')
html = html.replace('src="assets/images/shop.webp"', 'src="data:image/gif;base64,R0lGODlhAQABAAAAACw="')
# small pictures written straight in the HTML (like the logo) are put in place now
for f, uri in images.items():
    if f != 'shop.webp':
        html = html.replace(f'src="assets/images/{f}"', f'src="{uri}"')
script = (f'<script>window.GAME_DATA = {json.dumps(data, ensure_ascii=False)};\n'
          f'window.IMAGES = {json.dumps(images)};</script>\n'
          '<script>\n{\n' + '\n\n'.join(parts) + '\n}\n</script>')
html = html.replace('<script type="module" src="assets/js/main.js"></script>', script)
open(OUT, 'w', encoding='utf-8').write(html)
print(OUT, round(len(html) / 1024), 'KB')
