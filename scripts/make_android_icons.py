# يولّد أيقونات أندرويد من public/icon-1024.png ويكتبها فوق الافتراضية
import os, sys
from PIL import Image
res = sys.argv[1] if len(sys.argv) > 1 else 'android/app/src/main/res'
src = Image.open('public/icon-1024.png').convert('RGB')
for d, s in {'mdpi': 48, 'hdpi': 72, 'xhdpi': 96, 'xxhdpi': 144, 'xxxhdpi': 192}.items():
    p = os.path.join(res, 'mipmap-' + d); os.makedirs(p, exist_ok=True)
    im = src.resize((s, s), Image.LANCZOS)
    for n in ('ic_launcher.png', 'ic_launcher_round.png', 'ic_launcher_foreground.png'):
        im.save(os.path.join(p, n))
import shutil
shutil.rmtree(os.path.join(res, 'mipmap-anydpi-v26'), ignore_errors=True)  # حتى لا تغطي الأيقونة الافتراضية
print('icons written to', res)
