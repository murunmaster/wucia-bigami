# out/ → 저장소 art/ : 쓰는 그림만 옮기고, zonemap.js에 그림 크기표와 고르는 규칙을 넣는다
import json, os, re, shutil
from PIL import Image
A = os.path.dirname(os.path.abspath(__file__)) + '/'; R = os.environ.get('SITE') or os.path.abspath(A + '../..') + '/'; D = R + 'art/'; os.makedirs(D, exist_ok=True)
M = json.load(open(A + 'out/_meta.json')); keep = {}
for f in os.listdir(D): os.remove(D + f)
for k, v in sorted(M.items()):
    if k.startswith('t-') or k.startswith('m-t-'):
        im = Image.open(A + f'out/{k}.webp'); s = .5; im = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS); im.save(D + k + '.webp', quality=82, method=6); keep[k] = [im.width, im.height, round(v[2] * s), round(v[3] * s)]
    else: shutil.copy(A + f'out/{k}.webp', D); keep[k] = v
for f in os.listdir(A + 'out'):
    if re.match(r'(g0|g1-.*|b-.*)\.webp$', f): shutil.copy(A + 'out/' + f, D)
t = open(R + 'zonemap.js', encoding='utf8').read(); p = open(A + 'pick.js', encoding='utf8').read()
art = '  var ART = ' + json.dumps(keep, separators=(',', ':')) + ';\n'
blk = '/*ART*/\n' + art + p + '/*ART끝*/\n'
t = re.sub(r'/\*ART\*/\n(.*?/\*ART끝\*/\n)?', lambda m: blk, t, count=1, flags=re.S)
open(R + 'zonemap.js', 'w', encoding='utf8').write(t)
fs = os.listdir(D); print(len(fs), '장', sum(os.path.getsize(D + f) for f in fs) // 1024, 'KB', 'zonemap', os.path.getsize(R + 'zonemap.js') // 1024, 'KB')
