# 配布用 zip を作る: python build.py [出力フォルダ(既定 dist)]
#   x-customize-utility-chrome.zip  … Chrome / Edge などの Chromium 系。中身は x-customize-utility フォルダに入れる
#     (展開したフォルダ名に -chrome が付かないように。同じフォルダに上書きすれば設定がそのまま使える)
#   x-customize-utility-firefox.zip … Firefox 128 以降(manifest を Firefox 向けに書き換えて同梱)
import json, os, sys, zipfile

ROOT = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'dist'))
FILES = ['manifest.json', 'background.js', 'injected.js', 'newui.js', 'i18n.js', 'tips.js', 'c1_core.js', 'c2_ui.js', 'c3_extra.js',
         'content.css', 'popup.html', 'popup.js', 'popup.css', 'rules.json', 'README.md',
         'docstore.js', 'docsync.js', 'offscreen.html', 'offscreen.js', 'data.html', 'data.js']
GECKO_ID = 'x-customize-utility@hiruneru4'


def files():
    out = list(FILES)
    for name in sorted(os.listdir(os.path.join(ROOT, 'icons'))):
        if name.endswith('.png'):
            out.append('icons/' + name)
    for f in out:
        if not os.path.isfile(os.path.join(ROOT, f)):
            sys.exit('見つからないファイル: ' + f)
    return out


def firefox_manifest(m):
    m = json.loads(json.dumps(m))
    m['background'] = {'scripts': [m['background']['service_worker']]}
    m['permissions'] = [p for p in m['permissions'] if p not in ('sidePanel', 'offscreen')]
    panel = m.pop('side_panel', {}).get('default_path', 'popup.html?dock=1')
    m['sidebar_action'] = {'default_panel': panel, 'default_title': m['name'], 'default_icon': m['icons'], 'open_at_install': False}
    m['browser_specific_settings'] = {'gecko': {'id': GECKO_ID, 'strict_min_version': '128.0'}}
    return m


def build(name, manifest, folder=''):
    os.makedirs(OUT, exist_ok=True)
    path = os.path.join(OUT, name)
    if os.path.exists(path):
        os.remove(path)
    with zipfile.ZipFile(path, 'w', zipfile.ZIP_DEFLATED) as z:
        for f in files():
            if f == 'manifest.json':
                z.writestr(folder + f, json.dumps(manifest, ensure_ascii=False, indent=2) + '\n')
            else:
                z.write(os.path.join(ROOT, f), folder + f)
    print(path, os.path.getsize(path), 'bytes')


with open(os.path.join(ROOT, 'manifest.json'), encoding='utf-8') as fp:
    base = json.load(fp)
build('x-customize-utility-chrome.zip', base, 'x-customize-utility/')
# Firefox は zip のまま読み込むので、manifest.json を zip の一番上に置く
build('x-customize-utility-firefox.zip', firefox_manifest(base))
