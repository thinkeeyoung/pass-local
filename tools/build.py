"""Run from repository root. No third-party build dependencies."""
import base64, hashlib, json, re
from pathlib import Path

def b64(b):
    return base64.b64encode(b).decode()

def digest(b):
    return b64(hashlib.sha256(b).digest())

def read(path):
    return Path(path).read_text(encoding='utf8')

paths = 'index.html style.css app.js pwa.js worker.js crypto.js manifest.webmanifest assets/180.png assets/192.png assets/512.png vendor/argon2.js'.split()
files = {p: digest(Path(p).read_bytes()) for p in paths}
body = 'const files = ' + json.dumps(files,indent=2) + ';\n' + read('tools/sw.template')
build = digest(body.encode())[:16]
Path('sw.js').write_bytes((f"const build = '{build}';\n"+body).encode())

html = re.sub(r'<link [^>]+>\n','',read('index.html'))
css = read('style.css')
worker = read('worker.js').replace("importScripts('crypto.js');",read('crypto.js')).replace(
    "if (version === 'V2') importScripts('vendor/argon2.js');","")
worker = read('vendor/argon2.js') + '\n' + worker
js = read('app.js').replace("job = new Worker('worker.js');",
    "const url = URL.createObjectURL(new Blob([atob('" + b64(worker.encode()) +
    "')],{type:'text/javascript'}));\n    job = new Worker(url);\n    URL.revokeObjectURL(url);")
html = html.replace("script-src 'self'", "script-src 'sha256-"+digest(js.encode())+"'")
html = html.replace("style-src 'self'", "style-src 'sha256-"+digest(css.encode())+"'")
html = html.replace("worker-src 'self'", "worker-src blob:").replace("img-src 'self'; manifest-src 'self'", "img-src data:")
html = html.replace('assets/192.png','data:image/png;base64,'+b64(Path('assets/192.png').read_bytes()))
html = html.replace('<title>', '<style>'+css+'</style><title>').replace('正在准备离线资源','独立单文件')
html = html.replace('<script src="app.js"></script>', '<script>'+js+'</script>').replace('<script src="pwa.js"></script>','')
html = re.sub('Safari 分享.*?。</p>', '请保留可信副本。若本地文件无法自检，请改用回环地址提供静态文件。</p>',html)
html = html.replace('</html>', '<!--\n'+read('vendor/LICENSE')+'-->\n</html>')
Path('pass-local.html').write_bytes(html.encode())
