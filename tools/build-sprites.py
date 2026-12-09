# Baut die PixelLab-Grafiken in app-fertige Sprite-Sheets um.
#   python tools/build-sprites.py <anni.zip> [<buddy.zip>]
# Liest die von PixelLab exportierten Figuren (ZIP), schneidet jede Animation auf den
# gemeinsamen Rahmen zu, legt die Frames nebeneinander (Blick nach rechts) und schreibt
# assets/studio/<figur>-<name>.png + assets/studio/sprites.json.
# Raum, Sofa und Matten werden aus assets/raw/ übernommen (siehe SCENE unten).
import json, re, sys, zipfile, io
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'assets' / 'studio'
RAW = ROOT / 'assets' / 'raw'

# Animation -> Bildrate und Abspielart. "flip": Quelle schaut nach links.
ANIMS = {
    'idle': {'fps': 4},
    'walk': {'fps': 12},
    'flex': {'fps': 6, 'mode': 'pingpong'},
    'cheer': {'fps': 10},
    'crunch': {'fps': 7, 'mode': 'pingpong'},
    'plank': {'fps': 4, 'mode': 'pingpong'},
    'glutebridge': {'fps': 6, 'mode': 'pingpong'},
    'hipthrust': {'fps': 6, 'mode': 'pingpong'},
    'dips': {'fps': 6, 'mode': 'pingpong'},
    'splitsquat': {'fps': 6, 'mode': 'pingpong'},
    'inclinepushup': {'fps': 7, 'mode': 'pingpong'},
    'boxjump': {'fps': 7, 'mode': 'pingpong', 'scale': 0.72, 'take': 7, 'boxfix': True},
    'stepup': {'fps': 6, 'mode': 'pingpong', 'scale': 0.72, 'boxfix': True},
    'gobletsquat': {'fps': 6, 'mode': 'pingpong', 'scale': 0.72},
    'shoulderpress': {'fps': 6, 'mode': 'pingpong', 'scale': 0.72},
    'kbswing': {'fps': 8, 'mode': 'pingpong', 'scale': 0.72},
    'rdl': {'fps': 6, 'mode': 'pingpong', 'scale': 0.72},
    'gorillarow': {'fps': 6, 'mode': 'pingpong', 'scale': 0.72},
    'blockpushup': {'fps': 7, 'mode': 'pingpong', 'scale': 0.8},
    'deadbug': {'fps': 5, 'mode': 'pingpong', 'scale': 0.8},
    'reverselunge': {'fps': 6, 'mode': 'pingpong', 'scale': 0.72},
    # Aufwärmen
    # (aus der normalen 48-px-Figur animiert: keine Verkleinerung nötig)
    'wu_march': {'fps': 8, 'mode': 'pingpong'},
    'wu_arms': {'fps': 7},
    'wu_hips': {'fps': 6},
    'wu_squat': {'fps': 6, 'mode': 'pingpong'},
    'wu_catcow': {'fps': 4, 'mode': 'pingpong', 'scale': 0.68, 'src': 'wu_catcowB'},
    # Cooldown mit Faszienrolle (die Rolle ist im Sprite enthalten)
    'cd_roll': {'fps': 4, 'mode': 'pingpong', 'scale': 0.8},
    'cd_quads': {'fps': 4, 'mode': 'pingpong', 'scale': 0.8},
    'cd_glutes': {'fps': 4, 'mode': 'pingpong', 'scale': 0.8},
    'cd_calves': {'fps': 4, 'mode': 'pingpong', 'scale': 0.8},
    'cd_back': {'fps': 4, 'mode': 'pingpong', 'scale': 0.8},
}
# Zweite Figur (Trainingspartner). "scale": Pose wurde größer gezeichnet als die Stehfigur.
BUDDY_ANIMS = {
    'idle': {'fps': 4},
    'walk': {'fps': 12},
    'cheer': {'fps': 10},
    'sit': {'fps': 5, 'mode': 'pingpong'},  # frontal
    'sitcheer': {'fps': 9, 'mode': 'pingpong'},  # frontal, jubelt im Sitzen
    'boxclap': {'fps': 8, 'mode': 'pingpong', 'skip': 1},  # frontal auf der Box: klatschen, Fäuste nach vorn
    'crunch': {'fps': 7, 'mode': 'pingpong'},
    'plank': {'fps': 4, 'mode': 'pingpong', 'islands': 0.4},
    'glutebridge': {'fps': 6, 'mode': 'pingpong'},
    'hipthrust': {'fps': 6, 'mode': 'pingpong', 'scale': 0.8},
    'dips': {'fps': 6, 'mode': 'pingpong', 'scale': 0.72},
    'splitsquat': {'fps': 6, 'mode': 'pingpong'},
    'inclinepushup': {'fps': 7, 'mode': 'pingpong', 'scale': 0.8},
    'boxjump': {'fps': 7, 'mode': 'pingpong', 'scale': 0.72, 'take': 5, 'boxfix': True},
    'stepup': {'fps': 6, 'mode': 'pingpong', 'scale': 0.72, 'boxfix': True},
    'gobletsquat': {'fps': 6, 'mode': 'pingpong', 'scale': 0.72},
    'shoulderpress': {'fps': 6, 'mode': 'pingpong', 'scale': 0.72},
    'kbswing': {'fps': 8, 'mode': 'pingpong', 'scale': 0.72},
    'rdl': {'fps': 6, 'mode': 'pingpong', 'scale': 0.72},
    'gorillarow': {'fps': 6, 'mode': 'pingpong', 'scale': 0.72},
    'blockpushup': {'fps': 7, 'mode': 'pingpong', 'scale': 0.8},
    'deadbug': {'fps': 5, 'mode': 'pingpong', 'scale': 0.8},
}
# Quelle schaut nach links und wird gespiegelt
BUDDY_FLIP = set()
SCENE = {'room': 'room.png', 'sofa': 'sofa2.png', 'mat': 'mat1.png', 'mat2': 'mat2_teal.png',
         'box': 'box.png', 'kb': 'kb.png', 'blocks': 'blocks.png'}
FLIP = {'mat', 'mat2'}  # Rolle der Matte nach links, damit rechts Platz zum Üben ist


def bbox_union(frames):
    box = None
    for f in frames:
        b = f.getchannel('A').point(lambda a: 255 if a > 0 else 0).getbbox()
        if not b:
            continue
        box = b if box is None else (min(box[0], b[0]), min(box[1], b[1]), max(box[2], b[2]), max(box[3], b[3]))
    return box


def shrink(im, k):
    """Verkleinert Pixel-Art weich (Box) und setzt die Transparenz wieder hart."""
    g = im.resize((round(im.width * k), round(im.height * k)), Image.BOX)
    a = g.getchannel('A').point(lambda v: 255 if v > 110 else 0)
    g = g.convert('RGB').convert('RGBA')
    g.putalpha(a)
    return g


def drop_islands(im, keep=0.15):
    """Entfernt abgelöste Pixelinseln (Reste aus doppelten Startbildern), behält den Körper."""
    a = im.getchannel('A').load()
    w, h = im.size
    seen, comps = set(), []
    for y in range(h):
        for x in range(w):
            if a[x, y] and (x, y) not in seen:
                stack, comp = [(x, y)], []
                seen.add((x, y))
                while stack:
                    cx, cy = stack.pop()
                    comp.append((cx, cy))
                    for nx, ny in ((cx + 1, cy), (cx - 1, cy), (cx, cy + 1), (cx, cy - 1)):
                        if 0 <= nx < w and 0 <= ny < h and a[nx, ny] and (nx, ny) not in seen:
                            seen.add((nx, ny))
                            stack.append((nx, ny))
                comps.append(comp)
    if len(comps) < 2:
        return im
    big = max(len(c) for c in comps)
    out = im.copy()
    px = out.load()
    for c in comps:
        if len(c) < big * keep:
            for x, y in c:
                px[x, y] = (0, 0, 0, 0)
    return out


def fix_box(frames):
    """Hält die Sprungbox fest: PixelLab verschiebt sie beim Springen ein paar Pixel mit.
    Die Box steht rechts unten; jeder Frame wird so verschoben, dass ihre Unterkante und
    rechte Kante wie im ersten Frame liegen."""
    def box_corner(f, xr):
        a = f.getchannel('A').load()
        w, h = f.size
        bottom = max((y for y in range(h) for x in range(*xr) if a[x, y]), default=None)
        if bottom is None:
            return None
        right = max((x for y in range(bottom - 3, bottom + 1) for x in range(w) if a[x, y]), default=None)
        return right, bottom

    b = frames[0].getchannel('A').getbbox()
    xr = (round(b[2] - (b[2] - b[0]) * 0.3), b[2])
    ref = box_corner(frames[0], xr)
    out = [frames[0]]
    for f in frames[1:]:
        c = box_corner(f, (max(0, xr[0] - 6), min(f.width, xr[1] + 6)))
        if not c:
            out.append(f)
            continue
        g = Image.new('RGBA', f.size)
        g.paste(f, (ref[0] - c[0], ref[1] - c[1]))
        out.append(g)
    return out


def build_anims(zip_path, prefix, anims, flip_src=()):
    z = zipfile.ZipFile(zip_path)
    names = z.namelist()
    found = {}
    for n in names:
        m = re.search(r'animations/([^/]+)/([^/]+)/frame_(\d+)\.png$', n)
        if m:
            found.setdefault((m.group(1), m.group(2)), []).append(n)
    out = {}
    for name, cfg in anims.items():
        src = cfg.get('src', name).lower()  # 'src': Name der PixelLab-Animation, falls abweichend
        keys = [k for k in found if k[0].lower() == src] or [k for k in found if k[0].lower().startswith(src)]
        if not keys:
            print('fehlt:', name)
            continue
        key = sorted(keys, key=lambda k: (k[1] != 'east', k))[0]
        files = sorted(found[key])
        frames = [Image.open(io.BytesIO(z.read(f))).convert('RGBA') for f in files]
        if (key[1] == 'west') != (name in flip_src):
            frames = [f.transpose(Image.FLIP_LEFT_RIGHT) for f in frames]
        if cfg.get('take'):
            frames = frames[:cfg['take']]
        if cfg.get('skip'):
            frames = frames[cfg['skip']:]  # Startbild weglassen (z. B. andere Armhaltung)
        frames = [drop_islands(f, cfg.get('islands', 0.15)) for f in frames]
        if cfg.get('boxfix'):
            frames = fix_box(frames)
        if cfg.get('scale'):
            frames = [shrink(f, cfg['scale']) for f in frames]
        # Erster Frame der v3-Animationen ist die Referenz; bei Übungen behalten (Startpose)
        x0, y0, x1, y1 = bbox_union(frames)
        w, h = x1 - x0, y1 - y0
        sheet = Image.new('RGBA', (w * len(frames), h))
        for i, f in enumerate(frames):
            sheet.paste(f.crop((x0, y0, x1, y1)), (i * w, 0))
        sheet.save(OUT / f'{prefix}-{name}.png')
        # Anker: Mitte unten des ersten Frames (Fußpunkt)
        fb = frames[0].getchannel('A').getbbox()
        ax = round((fb[0] + fb[2]) / 2) - x0
        # Kopf ungefähr: Haar-/Hautpixel ganz oben bzw. (liegend) ganz links
        a0 = frames[0].getchannel('A').crop((x0, y0, x1, y1))
        px = a0.load()
        top = next(y for y in range(h) if any(px[x, y] for x in range(w)))
        xs = [x for x in range(w) if px[x, top]]
        hx, hy = round(sum(xs) / len(xs)), top + 3
        if w > h * 1.3:  # liegende Übung: Kopf links
            col = next(x for x in range(w) if any(px[x, y] for y in range(h)))
            ys = [y for y in range(h) if px[col, y]]
            hx, hy = col + 4, round(sum(ys) / len(ys)) - 3
        out[name] = {
            'file': f'{prefix}-{name}.png', 'w': w, 'h': h, 'frames': len(frames),
            'fps': cfg['fps'], 'mode': cfg.get('mode', 'loop'), 'ax': ax, 'ay': h, 'hx': hx, 'hy': hy,
        }
        print(f'{prefix}/{name:14s} {len(frames)} Frames  {w}x{h}  ({key[0]}/{key[1]})')
    return out


def main(zip_path, buddy_zip=None, only=None, buddy_only=None):
    OUT.mkdir(parents=True, exist_ok=True)
    if buddy_only:
        # Nur diese Partner-Animationen neu bauen (zip_path ist dann das Partner-ZIP)
        names = buddy_only.split(',')
        manifest = json.loads((OUT / 'sprites.json').read_text())
        manifest['buddy']['anims'].update(build_anims(zip_path, 'buddy', {n: BUDDY_ANIMS[n] for n in names}, BUDDY_FLIP))
        (OUT / 'sprites.json').write_text(json.dumps(manifest, indent=1))
        print('ergänzt (Partner):', ', '.join(names))
        return
    if only:
        # Nur diese Anni-Animationen neu bauen, alles andere in sprites.json bleibt unverändert
        names = only.split(',')
        manifest = json.loads((OUT / 'sprites.json').read_text())
        manifest['anims'].update(build_anims(zip_path, 'anni', {n: ANIMS[n] for n in names}))
        (OUT / 'sprites.json').write_text(json.dumps(manifest, indent=1))
        print('ergänzt:', ', '.join(names))
        return
    manifest = {'anims': build_anims(zip_path, 'anni', ANIMS)}
    if buddy_zip:
        manifest['buddy'] = {'anims': build_anims(buddy_zip, 'buddy', BUDDY_ANIMS, BUDDY_FLIP)}
    for k, f in SCENE.items():
        src = RAW / f
        if src.exists():
            im = Image.open(src).convert('RGBA')
            if k in FLIP:
                im = im.transpose(Image.FLIP_LEFT_RIGHT)
            manifest[k] = {'file': f'{k}.png', 'w': im.width, 'h': im.height, 'box': im.getbbox()}
            im.save(OUT / f'{k}.png')
    (OUT / 'sprites.json').write_text(json.dumps(manifest, indent=1))
    print('geschrieben:', OUT / 'sprites.json')


if __name__ == '__main__':
    # python tools/build-sprites.py <anni.zip> --only name1,name2   (nur ergänzen)
    if '--buddy-only' in sys.argv:
        i = sys.argv.index('--buddy-only')
        main(sys.argv[1], buddy_only=sys.argv[i + 1])
    elif '--only' in sys.argv:
        i = sys.argv.index('--only')
        main(sys.argv[1], only=sys.argv[i + 1])
    else:
        main(*sys.argv[1:3])
