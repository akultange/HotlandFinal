# The drawn film's stills and a preview of it, from the shader itself, through the built site (?ptydebug).
#   python3 frames.py stills  [base]        -> still-NAME.png (each chapter's first frame drawn, 1280x720)
#   python3 frames.py preview [base] [fps] [seconds] [w] [h]   -> preview/%04d.jpg (the loop, from chapter 1)
# `base`: where the built site is served (default http://localhost:8102/HotlandFinal). For the preview the clips'
# frames must be served beside it as pictures, at <server>/pv/NAME/%04d.jpg (ffmpeg -i pty-film-NAME.mp4 -q:v 2
# pv/NAME/%04d.jpg): a headless browser never shows a seek's frame. Needs playwright and a Chrome.
import sys, os, base64, json
from playwright.sync_api import sync_playwright

what = sys.argv[1] if len(sys.argv) > 1 else 'stills'
BASE = sys.argv[2] if len(sys.argv) > 2 else 'http://localhost:8102/HotlandFinal'
SERVER = BASE.split('/', 3)[:3]
SERVER = '/'.join(SERVER)
NAMES = ['birthday', 'bachelor', 'corporate', 'club']   # the chapters, in content.ts's order
RATE, CROSS = 0.85, 1.25                                  # as in src/scripts/inkfilm.ts
INIT = "try { sessionStorage.setItem('age_ok', String(Date.now())); localStorage.setItem('hl-door-seen','1'); localStorage.setItem('hl-consent','{\"v\":1,\"analytics\":false}'); } catch (e) {}"
ARGS = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--hide-scrollbars']


def open_stage(pg, w, h):
    pg.goto(f'{BASE}/ru/?ptydebug&door=still', wait_until='load')
    pg.wait_for_timeout(800)
    pg.evaluate("document.querySelector('#events').scrollIntoView({block: 'center'})")
    pg.wait_for_timeout(800)
    if not pg.evaluate('!!window.__ptyFilm'): sys.exit('no film on the page (no WebGL?)')
    pg.evaluate(f"(() => {{ const s = document.querySelector('.pty-stage'); s.style.cssText += ';width:{w}px;height:{h}px;min-height:0;max-width:none;flex:none;-webkit-mask:none;mask:none'; }})()")
    pg.wait_for_timeout(400)


def grab(pg, path):
    kind = 'image/png' if path.endswith('.png') else 'image/jpeg'
    d = pg.evaluate(f"document.querySelector('.pty-film').toDataURL('{kind}', 0.9)")
    open(path, 'wb').write(base64.b64decode(d.split(',')[1]))


with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=ARGS)
    pg = b.new_context(viewport={'width': 1536, 'height': 730}).new_page()
    pg.context.add_init_script(INIT)
    if what == 'stills':
        open_stage(pg, 1280, 720)
        for k, name in enumerate(NAMES):
            pg.evaluate(f'window.__ptyFilm.at({k}, -1)')
            pg.wait_for_timeout(300)
            grab(pg, f'still-{name}.png')
    else:
        fps = float(sys.argv[3]) if len(sys.argv) > 3 else 24
        secs = float(sys.argv[4]) if len(sys.argv) > 4 else 28
        w, h = (int(sys.argv[5]), int(sys.argv[6])) if len(sys.argv) > 6 else (1280, 720)
        count = {n: len([f for f in os.listdir(f'pv/{n}') if f.endswith('.jpg')]) for n in NAMES} if os.path.isdir('pv') else None
        if not count: sys.exit('the clips\' frames: pv/NAME/%04d.jpg, served at <server>/pv/')
        L = [count[n] / 24 / RATE - CROSS for n in NAMES]
        src = lambda n, t: f'{SERVER}/pv/{n}/{max(1, min(count[n], int(round(t * RATE * 24)) + 1)):04d}.jpg'
        open_stage(pg, w, h)
        os.makedirs('preview', exist_ok=True)
        for g in range(int(secs * fps)):
            t, k = g / fps, 0
            while t >= L[k % 4]: t -= L[k % 4]; k += 1
            k %= 4
            before = None
            if t < CROSS + 0.1:
                pk = (k - 1) % 4
                before = {'k': pk, 'mode': 0, 'src': src(NAMES[pk], L[pk] + t)}
            pg.evaluate(f'window.__ptyFilm.frame({k}, {t:.4f}, {json.dumps(src(NAMES[k], t))}, {json.dumps(before)})')
            grab(pg, f'preview/{g:04d}.jpg')
    b.close()
