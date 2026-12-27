#!/usr/bin/env python3
import os, re, json, base64, hashlib, shutil, subprocess
from pathlib import Path

SRC = Path('/workspace/glencraft-2-src')
DST = Path('/workspace/glencraft-2')
PUB = DST / 'public'

DROP_IDS = {
    'glx-skplayer',
    'glx-chunkSlice1470',
    'glx-world-motion-ani-336',
    'glx-theme-v5',
    'glx-theme-v10',
    'glx-theme-v12',
    'glx-wildlife-ani-335',
    'glx-living-world-ani-335',
    'glx-env-motion-338',
}
DROP_HEAD = 'GLX-GRASS1435'

def folder_for(sid, head):
    t = (sid + ' ' + head).lower()
    rules = [
        ('perf', ['perf', 'lag', 'zerolag', 'governor', 'horizon-lod', 'mem-context', 'chunk', 'boot220', 'fps']),
        ('audio', ['audio', 'ost', 'sfx', 'foley', 'music', 'theme', 'bird', 'amb']),
        ('mobs', ['mob', 'wildlife', 'beast', 'npc', 'clansman', 'creature', 'boss', 'ufo', 'drone', 'singer', 'xmas', 'dalek', 'saucer']),
        ('castles', ['castle', 'village', 'settlement', 'landmark', 'structure', 'harbour', 'crannog', 'shrine', 'citadel', 'broch', 'cairn', 'bridge']),
        ('world', ['firmament', 'disc', 'biome', 'cave', 'terrain', 'world', 'coast', 'river', 'loch', 'road', 'cliff', 'continent', 'realm', 'spawn', 'sky', 'weather', 'rain', 'cloud', 'erupt', 'volcano']),
        ('ui', ['ui', 'menu', 'hud', 'map', 'logo', 'compass', 'patch', 'setting', 'lobby']),
        ('player', ['player', 'hand', 'arm', 'fp', 'ani', 'viewmodel', 'pilot']),
    ]
    for folder, keys in rules:
        if any(k in t for k in keys):
            return folder
    return 'core'

def extract_blocks(s):
    blocks = []
    pos = 0
    i = 0
    op = re.compile(r'<script\b([^>]*)>', re.I)
    cl = re.compile(r'</script\s*>', re.I)
    while True:
        m = op.search(s, pos)
        if not m:
            break
        e = cl.search(s, m.end())
        end = e.start() if e else len(s)
        body = s[m.end():end]
        if not e:
            k = body.rfind('<\\/script>')
            if k != -1:
                body = body[:k]
        i += 1
        idm = re.search(r'''id=["']([^"']+)''', m.group(1))
        blocks.append({
            'n': i,
            'start': m.start(),
            'end': e.end() if e else len(s),
            'id': idm.group(1) if idm else '',
            'attrs': m.group(1),
            'body': body,
            'head': ' '.join(body.strip()[:160].split()),
        })
        pos = e.end() if e else len(s)
    return blocks

def ext_for(mime):
    return {
        'image/jpeg': 'jpg',
        'image/png': 'png',
        'image/gif': 'gif',
        'image/webp': 'webp',
        'font/woff2': 'woff2',
    }[mime]

def externalize(text, texdir, manifest):
    def repl(m):
        mime = m.group(1)
        b64 = m.group(2)
        raw = base64.b64decode(b64)
        h = hashlib.sha256(raw).hexdigest()[:16]
        name = f'{h}.{ext_for(mime)}'
        path = texdir / name
        if not path.exists():
            path.write_bytes(raw)
        manifest[name] = {'mime': mime, 'bytes': len(raw), 'sha256': hashlib.sha256(raw).hexdigest()}
        return 'assets/textures/' + name
    return re.sub(r'data:(image/(?:jpeg|png|gif|webp)|font/woff2);base64,([A-Za-z0-9+/=]+)', repl, text)

def strip_album(body):
    start = body.find('/* GLX-V126X-ALBUM:')
    end = body.find('/* GLX-V1251-START */')
    if start == -1 or end == -1 or end <= start:
        return body, 0
    removed = end - start
    replacement = "/* GLX-V126X-ALBUM removed in Glencraft 2: album pack is gone and the player returned immediately. */\nwindow.__v126x = window.__v126x || { err: null, ctx: '', track: null, gap: 0, mode: 'album', off: 1, stop: function () {}, tick: function () {} };\n"
    return body[:start] + replacement + body[end:], removed

def patch_theme_v13(body):
    body = body.replace('var active = !off && U.themeV12 === 1;', 'var active = !off && U.themeV4 === 1; /* Glencraft 2: v5/v10/v12 wrappers removed; v4 is the last remaining gate */')
    body = body.replace('String(M.a.src || "").indexOf("01_glencraft_theme_v12.ogg") !== -1', 'String(M.a.src || "").indexOf("01_glencraft_theme_v13.ogg") === -1')
    return body

def patch_data_checks(body):
    body = body.replace("ICONS[id].startsWith('data:image')", "(ICONS[id].startsWith('data:image') || ICONS[id].indexOf('assets/textures/') !== -1)")
    body = body.replace("url.indexOf('data:') === 0", "(url.indexOf('data:') === 0 || url.indexOf('assets/textures/') !== -1)")
    return body


def main():
    if PUB.exists():
        shutil.rmtree(PUB)
    PUB.mkdir(parents=True)
    texdir = PUB / 'assets' / 'textures'
    texdir.mkdir(parents=True)

    s = (SRC / 'game.html').read_text(encoding='utf-8')
    blocks = extract_blocks(s)
    print('source scripts', len(blocks))

    manifest = {}
    kept = []
    dropped = []
    album_removed = 0
    for b in blocks:
        drop = b['id'] in DROP_IDS or DROP_HEAD in b['head']
        if drop:
            dropped.append({'n': b['n'], 'id': b['id'], 'bytes': len(b['body'].encode()), 'head': b['head'][:100]})
            continue
        body = b['body']
        if 'GLX-V126X-ALBUM:' in body:
            body, album_removed = strip_album(body)
        if b['id'] == 'glx-theme-v13':
            body = patch_theme_v13(body)
        body = patch_data_checks(body)
        body = externalize(body, texdir, manifest)
        folder = folder_for(b['id'], b['head'])
        slug = b['id'] or ('script-%03d' % b['n'])
        slug = re.sub(r'[^A-Za-z0-9._-]+', '-', slug).strip('-')
        rel = 'modules/%s/%03d-%s.js' % (folder, b['n'], slug)
        out = PUB / rel
        out.parent.mkdir(parents=True, exist_ok=True)
        out.write_text(body, encoding='utf-8')
        kept.append({'n': b['n'], 'id': b['id'], 'file': rel, 'folder': folder, 'bytes': len(body.encode())})

    pieces = []
    cursor = 0
    kept_by_n = {k['n']: k for k in kept}
    for b in blocks:
        chunk = s[cursor:b['start']]
        chunk = externalize(chunk, texdir, manifest)
        chunk = patch_data_checks(chunk)
        pieces.append(chunk)
        if b['n'] in kept_by_n:
            pieces.append('<script src="./%s"></script>' % kept_by_n[b['n']]['file'])
        cursor = b['end']
    tail = externalize(s[cursor:], texdir, manifest)
    pieces.append(tail)
    html = ''.join(pieces)
    if '</body>' in html:
        html = html.replace('</body>', '<script type="module" src="./src/main.ts"></script>\n</body>', 1)
    else:
        html += '\n<script type="module" src="./src/main.ts"></script>\n'
    (DST / 'game.html').write_text(html, encoding='utf-8')

    lobby = (SRC / 'index.html').read_text(encoding='utf-8')
    lobby = externalize(lobby, texdir, manifest)
    (DST / 'index.html').write_text(lobby, encoding='utf-8')

    for name in ['sw.js', 'version.json', 'site.webmanifest', '.nojekyll', 'LICENSE', 'CREDITS.md']:
        p = SRC / name
        if p.exists():
            shutil.copy2(p, PUB / name)

    files = subprocess.check_output(['git', 'ls-files'], cwd=SRC).decode().split()
    runtime_text = html + '\n' + lobby
    for k in kept:
        runtime_text += '\n' + (PUB / k['file']).read_text(encoding='utf-8', errors='replace')
    for extra in ['sw.js', 'site.webmanifest']:
        p = SRC / extra
        if p.exists():
            runtime_text += '\n' + p.read_text(encoding='utf-8', errors='replace')

    deny_prefix = ('music/album/', 'music/main/', 'tools/', 'tests/', 'qa/', 'artifacts/', 'docs/')
    dynamic_dirs = (
        'assets/models/npcs-v1/',
        'assets/models/beasts-v1/',
        'assets/models/sculpt4k/',
        'assets/menu/',
        'assets/guns/',
        'assets/tex/',
        'assets/audio/',
        'music/main-warm/',
        'assets/ui/',
        'assets/sfx/',
        'assets/sky/',
        'bg/',
        'world/',
    )
    copied = []
    skipped = []
    for f in files:
        if f in ('game.html', 'index.html'):
            continue
        if f.startswith(deny_prefix) or f.startswith('.github/'):
            skipped.append(f)
            continue
        if f.startswith('assets/models/sculpt4k/') and f.endswith('.webp'):
            skipped.append(f)
            continue
        if f.startswith('music/mood_') and f.endswith('.mp3'):
            skipped.append(f)
            continue
        if 'scottish-buff-sk-' in f:
            skipped.append(f)
            continue
        base = os.path.basename(f)
        hit = f in runtime_text or (len(base) > 6 and base in runtime_text)
        if not hit:
            for d in dynamic_dirs:
                if f.startswith(d):
                    hit = True
                    break
        if f in ('sw.js', 'version.json', 'site.webmanifest', '.nojekyll', 'LICENSE', 'CREDITS.md'):
            hit = True
        if hit:
            dest = PUB / f
            dest.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(SRC / f, dest)
            copied.append(f)
        else:
            skipped.append(f)

    report = {
        'sourceScripts': len(blocks),
        'keptScripts': len(kept),
        'dropped': dropped,
        'albumRemovedBytes': album_removed,
        'textures': len(manifest),
        'textureBytes': sum(v['bytes'] for v in manifest.values()),
        'copiedAssets': len(copied),
        'skippedAssets': len(skipped),
        'skippedBytes': sum((SRC / f).stat().st_size for f in skipped if (SRC / f).is_file()),
        'copiedBytes': sum((SRC / f).stat().st_size for f in copied if (SRC / f).is_file()),
    }
    (DST / 'audit').mkdir(exist_ok=True)
    json.dump(report, open(DST / 'audit' / 'build-report.json', 'w'), indent=1)
    json.dump(kept, open(DST / 'audit' / 'modules.json', 'w'), indent=1)
    json.dump(manifest, open(DST / 'audit' / 'textures.json', 'w'), indent=1)
    json.dump(skipped, open(DST / 'audit' / 'skipped-files.json', 'w'), indent=1)
    print(json.dumps({k: report[k] for k in report if k != 'dropped'}, indent=1))
    print('dropped', [(d['n'], d['id'] or d['head'][:30]) for d in dropped])
    print('game.html', (DST / 'game.html').stat().st_size)
    print('index.html', (DST / 'index.html').stat().st_size)

if __name__ == '__main__':
    main()
