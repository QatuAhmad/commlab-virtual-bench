"""Build index.html (the whole site in one file) from source/src.

    python source/build.py

Edit the files in source/src, run this, open index.html in a browser.
"""
import pathlib, re
root = pathlib.Path(__file__).resolve().parent
src = root / 'src'
cfg = dict(line.split('=', 1) for line in (root / 'site.conf').read_text().split('\n') if '=' in line and not line.startswith('#'))
js = '(() => {\n' + ''.join((src / f).read_text() + '\n' for f in ['dsp.js', 'modules.js', 'exps.js', 'verify.js', 'sheet.js', 'ui.js']) + '})();'
js = js.replace("return 'https://github.com/ahmadqatu/commlab-virtual-bench'; })();", f"return '{cfg['REPO'].strip()}'; }})();")
html = (src / 'shell.html').read_text().replace('/*SCRIPT*/', js).replace('__SITE_URL__', cfg['SITE_URL'].strip()).replace('__FB_KEY__', cfg.get('FB_KEY', '').strip())
(root.parent / 'index.html').write_text(html)
print(f"index.html: {len(html) // 1024} KB")
