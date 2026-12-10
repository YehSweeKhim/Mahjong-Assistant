"""Turn the tile renders in images/tiles into the small, consistent WebP tiles the app uses.

    python3 -I scripts/process-tiles.py images/tiles src/assets

Reads the suit, honour, flower and animal folders, and the discard.png and self-draw.png pictures
for the win toggle. It writes src/assets/tiles/{suits,honours,bonus}/<name>.webp and
src/assets/win-method/{discard,self-draw}.webp. The source renders are not kept in the repo: put
them in images/tiles (git-ignored) when tiles need regenerating.

Each render is cropped tight to the tile, its green back band is set to the same thickness
(rows are added or removed in the middle of the band, so the rounded top edge and the seam stay
as rendered), and it is scaled to one size, 138 x 200, so every tile lines up in the picker.
Needs ffmpeg, ffprobe, cwebp and dwebp on the PATH.
"""
import os
import subprocess
import sys

HEIGHT = 200
WIDTH = 138  # width : height 0.69, the circle tiles' own proportion
BAND = 4  # green back band, in pixels of the final tile
ANALYSIS = 256  # size the tile is located at, to keep the crop search fast

# source folder in images/tiles -> (output group under src/assets/tiles, output names in the order of the renders)
NAMES = {
    'char': ('suits', [f'char-{i}' for i in range(1, 10)]),
    'circle': ('suits', [f'circle-{i}' for i in range(1, 10)]),
    'bamboo': ('suits', [f'bamboo-{i}' for i in range(1, 10)]),
    'wind': ('honours', ['wind-east', 'wind-south', 'wind-west', 'wind-north', 'dragon-red', 'dragon-green', 'dragon-white']),
    'flower': ('bonus', ['flower-red-1', 'flower-red-2', 'flower-red-3', 'flower-red-4', 'flower-blue-1', 'flower-blue-2', 'flower-blue-3', 'flower-blue-4']),
    'animal': ('bonus', ['animal-cat', 'animal-rat', 'animal-rooster', 'animal-centipede']),
}


def run(*args, **kw):
    return subprocess.run(list(args), check=True, **kw)


def size(path):
    out = run('ffprobe', '-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', path, capture_output=True, text=True).stdout
    w, h = map(int, out.strip().split(','))
    return w, h


def rgba(path, scale=None):
    vf = ['-vf', f'scale={scale}:{scale}'] if scale else []
    return run('ffmpeg', '-v', 'error', '-i', path, *vf, '-f', 'rawvideo', '-pix_fmt', 'rgba', '-', capture_output=True).stdout


def tile_box(path):
    """The tile's bounding box in the full-size render: rows and columns that are mostly opaque."""
    w, h = size(path)
    raw = rgba(path, ANALYSIS)
    n = ANALYSIS
    rows = [0] * n
    cols = [0] * n
    for y in range(n):
        for x in range(n):
            if raw[(y * n + x) * 4 + 3] > 160:
                rows[y] += 1
                cols[x] += 1
    need = n * 0.12
    ys = [y for y in range(n) if rows[y] > need]
    xs = [x for x in range(n) if cols[x] > need]
    sx, sy = w / n, h / n
    x0, y0 = int(min(xs) * sx), int(min(ys) * sy)
    return x0, y0, int((max(xs) + 1) * sx) - x0, int((max(ys) + 1) * sy) - y0


def green_band(raw, w, h):
    """Where the green back band starts and how many rows it is, down the centre column."""
    top, rows = None, 0
    for y in range(h // 3):
        r, g, b, a = raw[(y * w + w // 2) * 4:(y * w + w // 2) * 4 + 4]
        if a > 128 and g > r + 15:
            top = y if top is None else top
            rows += 1
        elif top is not None:
            break
    return top, rows


def process(src, dest):
    x, y, w, h = tile_box(src)
    full = dest + '.crop.png'
    png = dest + '.png'
    try:
        run('ffmpeg', '-v', 'error', '-y', '-i', src, '-vf', f'crop={w}:{h}:{x}:{y}', full)
        top, band = green_band(rgba(full), w, h)
        if top is None:
            raise SystemExit(f'No green band found in {src}')
        # Band rows in the crop that come out at BAND pixels once the tile is HEIGHT tall; scaling rounds,
        # so check the finished tile and nudge until its band is exactly BAND pixels
        want = round(BAND * (h - band) / (HEIGHT - BAND))
        for _ in range(12):
            render(full, png, w, h, top, band, want)
            run('cwebp', '-quiet', '-q', '82', '-alpha_q', '90', png, '-o', dest)
            # Measure what ships: WebP compression can soften the band's lower edge by a pixel
            run('dwebp', '-quiet', dest, '-o', png)
            _, got = green_band(rgba(png), WIDTH, HEIGHT)
            if got == BAND:
                break
            want += (BAND - got) * max(1, round(h / HEIGHT / 3))
        else:
            raise SystemExit(f'{src}: could not get a {BAND}px band (got {got}px)')
        return band, want
    finally:
        # A failure partway through must not leave its temporary files next to the tiles
        for temp in (png, full):
            if os.path.exists(temp):
                os.remove(temp)


def render(full, png, w, h, top, band, want):
    """Write the tile at its final size with `want` rows of green band."""
    mid = top + band // 2
    if want < band:
        cut = band - want
        start = top + (band - cut) // 2
        graph = f'[0]split[a][b];[a]crop={w}:{start}:0:0[t];[b]crop={w}:{h - start - cut}:0:{start + cut}[u];[t][u]vstack'
    elif want > band:
        extra = want - band
        graph = (f'[0]split=3[a][b][c];[a]crop={w}:{mid}:0:0[t];[b]crop={w}:1:0:{mid},scale={w}:{extra}[m];'
                 f'[c]crop={w}:{h - mid}:0:{mid}[u];[t][m][u]vstack=3')
    else:
        graph = '[0]null'
    run('ffmpeg', '-v', 'error', '-y', '-i', full, '-filter_complex', f'{graph},scale={WIDTH}:{HEIGHT}:flags=lanczos', png)


WIN_ART = {'discard.png': 'discard', 'self-draw.png': 'self-draw'}
WIN_ART_SIZE = 160  # square; shown at about 44px, sharp on 3x screens


def main(src_dir, out_dir):
    win_dir = os.path.join(out_dir, 'win-method')
    os.makedirs(win_dir, exist_ok=True)
    for f, name in WIN_ART.items():
        src = os.path.join(src_dir, f)
        if not os.path.exists(src):
            continue
        png = os.path.join(win_dir, name + '.png')
        run('ffmpeg', '-v', 'error', '-y', '-i', src, '-vf', f'scale={WIN_ART_SIZE}:{WIN_ART_SIZE}:flags=lanczos', png)
        run('cwebp', '-quiet', '-q', '85', '-alpha_q', '90', png, '-o', os.path.join(win_dir, name + '.webp'))
        os.remove(png)
        print(f'win-method/{name:12} {WIN_ART_SIZE}px')
    for folder, (group, names) in NAMES.items():
        group_dir = os.path.join(out_dir, 'tiles', group)
        os.makedirs(group_dir, exist_ok=True)
        files = sorted((f for f in os.listdir(os.path.join(src_dir, folder)) if not f.startswith('.')), key=lambda f: int(f.split('.')[0]))
        if len(files) != len(names):
            raise SystemExit(f'{folder}: expected {len(names)} renders, found {len(files)}')
        for f, name in zip(files, names):
            band, want = process(os.path.join(src_dir, folder, f), os.path.join(group_dir, f'{name}.webp'))
            print(f'tiles/{group}/{name:18} band {band} -> {want} rows')


if __name__ == '__main__':
    if len(sys.argv) != 3:
        raise SystemExit(__doc__)
    main(sys.argv[1], sys.argv[2])
