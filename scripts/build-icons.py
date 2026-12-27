# 화면 아이콘 글꼴(site/icons.woff2)을 만든다. 아이콘을 바꿀 때만 실행한다.
#   npm pack lucide-static && tar xzf lucide-static-*.tgz && pip install fonttools brotli
#   python scripts/build-icons.py package/font
# 아이콘: Lucide (https://lucide.dev, ISC License). 순서는 site/theme.js의 THEMED / FIXED / MARKS와 같아야 한다.
import json, os, sys
from fontTools import subset
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.ttLib import TTFont

# U+E000부터 한 줄에 5개: 기본, 다크, 숲, 노을, 바다
THEMED = '''
headphones headset bird music fish
book-open laptop leaf image shell
pen-line keyboard feather paintbrush anchor
mic audio-lines mic-vocal megaphone radio
bookmark gem clover heart star
sparkles zap sprout flame diamond
'''.split()
# U+E100부터: 모든 테마 공통
FIXED = ('house calendar-days key-round lightbulb chart-column library clapperboard file-text volume-2 '
         'shuffle trash-2 gallery-horizontal-end eye pin lock-keyhole globe refresh-cw').split()
# U+E120부터: 버튼·제목 안의 기호
MARKS = ('pause skip-forward menu cloud rotate-cw rotate-ccw arrow-left arrow-right arrow-up-right check x chevron-up chevron-down chevron-down '
         'play volume-2 pause square skip-back skip-forward list-checks bookmark-check bookmark-plus user-round').split()
# U+E160부터: 테마 선택 버튼, U+E168: 안내 문구 앞
THEMES = 'graduation-cap moon tree-pine sunset waves'.split()
SOLID = {'play', 'pause', 'square'}          # 속을 채워 그릴 아이콘

src = sys.argv[1]
codes = json.load(open(os.path.join(src, 'codepoints.json')))
font = TTFont(os.path.join(src, 'lucide.ttf'))
cmap = font.getBestCmap()
for tag in ('GSUB', 'GPOS', 'GDEF'):        # 합자 표는 쓰지 않는다
    if tag in font:
        del font[tag]
want = {}
for start, names in ((0xE000, THEMED), (0xE100, FIXED), (0xE120, MARKS), (0xE160, THEMES), (0xE168, ['info'])):
    for i, n in enumerate(names):
        want[start + i] = n

S, DX, DY = 1.18, 60, -230                   # 글자보다 조금 크게, 글자 높이의 가운데에 맞춘다
glyphs = font.getGlyphSet()
made = {}
for n in sorted(set(want.values())):
    g = cmap[codes[n]]
    rec = DecomposingRecordingPen(glyphs)
    glyphs[g].draw(rec)
    parts, part = [], []
    for op in rec.value:
        part.append(op)
        if op[0] in ('closePath', 'endPath'):
            parts.append(part); part = []
    if n in SOLID:                           # 안쪽 윤곽을 빼면 속이 찬 모양이 된다
        def box(p):
            pts = [q for _, a in p for q in a if q]
            return min(q[0] for q in pts), min(q[1] for q in pts), max(q[0] for q in pts), max(q[1] for q in pts)
        b = [box(p) for p in parts]
        inside = lambda i: any(j != i and b[j][0] < b[i][0] and b[j][1] < b[i][1] and b[j][2] > b[i][2] and b[j][3] > b[i][3] for j in range(len(b)))
        parts = [p for i, p in enumerate(parts) if not inside(i)]
    pen = TTGlyphPen(None)
    t = TransformPen(pen, (S, 0, 0, S, DX, DY))
    for p in parts:
        for op, args in p:
            getattr(t, op)(*args)
    made[g] = pen.glyph()
for g, glyph in made.items():
    font['glyf'][g] = glyph
    font['hmtx'][g] = (round(1000 * S) + 2 * DX, 0)
for t in font['cmap'].tables:
    t.cmap = {}
names = {cp: cmap[codes[n]] for cp, n in want.items()}
for t in font['cmap'].tables:
    if t.isUnicode():
        t.cmap = dict(names)
font['hhea'].ascent = font['OS/2'].sTypoAscender = font['OS/2'].usWinAscent = 950
font['hhea'].descent = font['OS/2'].sTypoDescender = -250
font['OS/2'].usWinDescent = 250
font['hhea'].lineGap = font['OS/2'].sTypoLineGap = 0
opt = subset.Options(); opt.flavor = 'woff2'; opt.name_IDs = ['*']; opt.layout_features = []
sub = subset.Subsetter(opt); sub.populate(unicodes=list(names)); sub.subset(font)
for g in made:
    font['glyf'][g].recalcBounds(font['glyf'])
    font['hmtx'][g] = (font['hmtx'][g][0], font['glyf'][g].xMin)
out = os.path.join(os.path.dirname(__file__), '..', 'site', 'icons.woff2')
font.flavor = 'woff2'; font.save(out)
print(len(want), 'icons,', os.path.getsize(out), 'bytes')
