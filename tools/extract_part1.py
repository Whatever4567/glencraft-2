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
