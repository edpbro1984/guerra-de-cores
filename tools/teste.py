# Teste automático sem celular: abre o jogo no Chromium headless, liga o modo teste,
# digita uma cor nova (amarelo) e confere se o time abriu. Uso:
#   python3 tools/teste.py [saida.png] [segundos]
import sys, time, subprocess, os, json
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
out = sys.argv[1] if len(sys.argv) > 1 else '/tmp/gdc_shot.png'
secs = float(sys.argv[2]) if len(sys.argv) > 2 else 14
srv = subprocess.Popen(['python3', '-m', 'http.server', '8766', '-d', ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(.8)
errs = []
try:
    with sync_playwright() as p:
        b = p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-proxy-server', '--disable-accelerated-2d-canvas'])
        pg = b.new_page(viewport={'width': 540, 'height': 960})
        pg.route('**/*', lambda r: r.continue_() if 'localhost' in r.request.url else r.abort())
        pg.on('console', lambda m: m.type == 'error' and errs.append('console: ' + m.text))
        pg.on('pageerror', lambda e: errs.append('PAGEERROR: ' + str(e)))
        pg.goto('http://localhost:8766/index.html')
        time.sleep(1)
        pg.click('#demo')
        time.sleep(2)
        before = pg.evaluate("GDC.G.teams.filter(t=>t.alive).map(t=>t.k)")
        pg.evaluate("GDC.sendFake({type:'chat',data:{user:{userId:'999',uniqueId:'amarelo_fan',nickname:'Fã do Amarelo'},comment:'amarelo'}})")
        time.sleep(2.5)
        after = pg.evaluate("GDC.G.teams.filter(t=>t.alive).map(t=>t.k+':'+t.tiles)")
        # presentes de teste
        for k in ['2', '4', '5', '3']:
            pg.keyboard.press(k); time.sleep(.6)
        pg.keyboard.press('7')
        time.sleep(max(1, secs - 6))
        st = pg.evaluate("JSON.stringify({fps:Math.round(QUAL.fps),q:Q.n,players:GDC.G.list.length,humans:GDC.G.list.filter(p=>!p.bot).length,champs:GDC.G.list.filter(p=>p.stage>=5).length,tiles:GDC.TILES.length,phase:GDC.G.phase,round:GDC.G.round})")
        print('estado:',st,flush=True)
        pg.click('#tstB')
        pg.evaluate("CAM.ev=null;CAM.mode='over';CAM.next=99;CAM.x=540;CAM.y=MAPH/2;CAM.z=1")
        time.sleep(1)
        pg.screenshot(path=out,timeout=90000)
        b.close()
finally:
    srv.terminate()
print('antes:', before)
print('depois:', after)
print('estado:', st)
print('amarelo abriu:', any(a.startswith('amarelo:') for a in after))
print('ERROS:' if errs else 'sem erros de JS', *errs[:20], sep='\n')
