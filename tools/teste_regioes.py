import time, subprocess, json, sys
from playwright.sync_api import sync_playwright
import os; ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
srv=subprocess.Popen(['python3','-m','http.server','8768','-d',ROOT],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(.8)
errs=[];bad=[];outside=[]
def run(pg,k): pg.evaluate(f"TESTS.find(x=>x[1]==='{k}')[2]()")
def center(pg): pg.evaluate("CAM.ev=null;CAM.mode='over';CAM.next=999;CAM.x=540;CAM.y=MAPH/2;CAM.z=1;CAM.tx=540;CAM.ty=MAPH/2;CAM.tz=1")
def snap(pg,path):
    pg.evaluate("GDC.G.pause=true"); time.sleep(.3)
    pg.screenshot(path=path,timeout=90000); pg.evaluate("GDC.G.pause=false")
CHK="""(()=>{const b=GDC.connCheck();let out=0,n=0;for(const p of GDC.G.list){if(!p.team||p.home)continue;n++;const t=tileAt(p.x,p.y);if(t&&t.owner!==p.team.i)out++;}
 return {bad:b,out,n,teams:aliveTeams().map(t=>t.k+':'+t.tiles).join(' '),np:NP,fps:Math.round(QUAL.fps),q:Q.n,res:RES.size,oq:GDC.G.openQ.length}})()"""
def check(pg,tag):
    r=pg.evaluate(CHK)
    if r['bad']: bad.append((tag,r['bad']))
    if r['out']: outside.append((tag,r['out']))
    return r
try:
  with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-proxy-server','--disable-accelerated-2d-canvas'])
    pg=b.new_page(viewport={'width':540,'height':960})
    pg.route('**/*',lambda r: r.continue_() if 'localhost' in r.request.url else r.abort())
    pg.on('pageerror',lambda e: errs.append('PAGEERROR: '+str(e)));pg.on('console',lambda m: m.type=='error' and errs.append(m.text))
    pg.goto('http://localhost:8768/index.html');time.sleep(1);pg.click('#demo');time.sleep(1)
    pg.evaluate("document.getElementById('tbar').hidden=true;SET.cam=false;SET.q='0';QUAL.idx=0;applyQuality();SET.time=600")
    print('start',check(pg,'start'))
    for i in range(3): run(pg,'p'); time.sleep(.2)
    time.sleep(4); print('players',check(pg,'players'))
    # cor nova
    run(pg,'n'); time.sleep(3); print('newteam',check(pg,'newteam'))
    # presentes, verificando a cada 0.25 s
    seq=['1','2','3','4','5','6','7','l','c','3','4','n','6','7','4','2']
    for k in seq:
        run(pg,k)
        for j in range(8): time.sleep(.25); check(pg,'gift'+k)
    print('after gifts',check(pg,'gifts'))
    # rodada simulada (auto) por 25 s
    pg.evaluate("GDC.G.auto=true")
    for j in range(50): time.sleep(.5); r=check(pg,'auto')
    print('auto',r)
    pg.evaluate("GDC.G.auto=false")
    time.sleep(6)
    # print da prévia: tudo calmo, um jogador de um time manda um ataque grande; prévia na borda dele
    pg.evaluate("GDC.G.auto=false;GDC.G.phase='play';GDC.newRound(false)"); time.sleep(5)
    pg.evaluate("GDC.G.banner=null;GDC.G.gb=null"); center(pg); time.sleep(.5)
    info=pg.evaluate("""(()=>{const H=GDC.G.list.filter(p=>p.team&&['vermelho','verde','azul'].includes(p.team.k)&&GDC.frontierOf(p.team).length);H.sort((a,b)=>Math.hypot(a.x-540,a.y-MAPH/2)-Math.hypot(b.x-540,b.y-MAPH/2));const p=H[0];
      const plan=GDC.pushFront(p.team,34,{x:p.x,y:p.y,pre:3,step:.09,gold:1});
      CAM.ev=null;CAM.mode='over';CAM.next=999;CAM.x=CAM.tx=plan.x;CAM.y=CAM.ty=plan.y;CAM.z=CAM.tz=1.2;return {n:plan.length,team:p.team.k}})()""")
    time.sleep(1.2)
    pg.evaluate("CAM.x=CAM.tx;CAM.y=CAM.ty;CAM.z=CAM.tz=1.2")
    snap(pg,'/tmp/gdc_v3_push.png')
    print('preview',info)
    time.sleep(5); check(pg,'after push')
    pg.evaluate("GDC.G.banner=null;GDC.G.gb=null"); center(pg); time.sleep(1.5)
    snap(pg,'/tmp/gdc_v3_overview.png')
    print('final',check(pg,'final'))
    b.close()
finally: srv.terminate()
print('CONN BAD',bad[:10],len(bad))
print('OUTSIDE',outside[:10],len(outside))
print('ERRS',errs[:10])
