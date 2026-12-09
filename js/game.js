/* =====================================================================
   GUERRA DE CORES — jogo de live do TikTok (Canvas 2D, sem bibliotecas)
   Mapa de pentágonos (ladrilho do Cairo), times por cor, bolinhas com foto
   que evoluem com curtidas e presentes.
   Partes:  CONFIG · UTIL · QUALIDADE · MAPA · TIMES · JOGADORES · EFEITOS ·
            PRESENTES · RODADAS · CÂMERA · DESENHO · HUD · INTERFACE · TESTE · LAÇO
   ===================================================================== */
'use strict';
/* ============================ CONFIG ============================ */
const GAME_NAME='GUERRA DE CORES';          // troque aqui para renomear o jogo
const PFX='gdc';                             // prefixo do localStorage / cache
const SET=Object.assign({som:true,musica:true,vol:.8,q:'auto',cam:true,bots:true,win:60,time:240,max:8},
  (()=>{try{return JSON.parse(localStorage.getItem(PFX+'-set')||'{}');}catch(_){return{};}})());
function saveSet(){try{localStorage.setItem(PFX+'-set',JSON.stringify(SET));}catch(_){}}
// cores aceitas no chat. words = palavras (sem acento), num = número que também escolhe a cor
const COLORS=[
  {k:'vermelho',n:'VERMELHO',c:'#ff2b4e',hi:'#ff94a6',dk:'#7d0a1f',num:'1',words:['vermelho','vermelha','vermelhos','red','🔴']},
  {k:'verde',n:'VERDE',c:'#1fe07a',hi:'#9dffc8',dk:'#06602f',num:'2',words:['verde','verdes','green','🟢','💚']},
  {k:'azul',n:'AZUL',c:'#2f7dff',hi:'#9cc4ff',dk:'#0b2d7a',num:'3',words:['azul','azuis','blue','🔵','💙']},
  {k:'amarelo',n:'AMARELO',c:'#ffd21f',hi:'#fff1a6',dk:'#7a5c00',num:'4',words:['amarelo','amarela','yellow','🟡','💛']},
  {k:'roxo',n:'ROXO',c:'#a24dff',hi:'#d9b3ff',dk:'#40107a',num:'5',words:['roxo','roxa','lilas','violeta','purple','🟣','💜']},
  {k:'laranja',n:'LARANJA',c:'#ff7a1a',hi:'#ffc79c',dk:'#7a3000',num:'6',words:['laranja','orange','🟠','🧡']},
  {k:'rosa',n:'ROSA',c:'#ff4fbf',hi:'#ffb3e6',dk:'#7a0a55',num:'7',words:['rosa','pink','rosinha','🩷']},
  {k:'ciano',n:'CIANO',c:'#14e1ee',hi:'#a6fbff',dk:'#00666e',num:'8',words:['ciano','turquesa','azulclaro','cyan','🩵']},
  {k:'branco',n:'BRANCO',c:'#e8eeff',hi:'#ffffff',dk:'#77809c',num:'9',words:['branco','branca','white','⚪','🤍']},
  {k:'preto',n:'PRETO',c:'#3b4256',hi:'#a8b0c8',dk:'#0c0e16',num:'10',words:['preto','preta','black','⚫','🖤']},
  {k:'marrom',n:'MARROM',c:'#b06a32',hi:'#e7b58c',dk:'#4a250a',num:'11',words:['marrom','brown','🟤','🤎']},
  {k:'dourado',n:'DOURADO',c:'#e9b416',hi:'#ffe48a',dk:'#6a4a00',num:'12',words:['dourado','dourada','ouro','gold']},
];
const BASE=['vermelho','verde','azul'];
// evolução por curtidas (acumuladas por jogador). Presentes aceleram; 5 rosas = campeão.
const STAGES=[
  {n:'Bolinha',likes:0},{n:'Pezinhos',likes:20},{n:'Criaturinha',likes:60},
  {n:'Guerreiro',likes:150},{n:'Cavaleiro Alado',likes:300},{n:'CAMPEÃO',likes:600}];
// presentes: valor em moedas de UMA unidade do presente decide o efeito
const GIFTS=[
  {min:1,max:4,k:'rosa',e:'🌹',t:'Rosa (1)',d:'cresce e evolui · 5 = CAMPEÃO 👑'},
  {min:5,max:19,k:'raio',e:'⚡',t:'5+ moedas',d:'vira guerreiro e dispara raios'},
  {min:20,max:99,k:'meteoro',e:'☄️',t:'20+ moedas',d:'CHUVA DE METEOROS no inimigo'},
  {min:100,max:299,k:'gelo',e:'❄️',t:'100+ moedas',d:'ERA DO GELO: congela o líder'},
  {min:300,max:999,k:'tempestade',e:'🌪️',t:'300+ moedas',d:'TEMPESTADE de raios'},
  {min:1000,max:1e9,k:'terremoto',e:'👑',t:'1000+ moedas',d:'TERREMOTO DA COROA'},
];
const LEGEND=[{e:'💬',t:'Digite uma COR',d:'vermelho, verde, azul, amarelo, roxo…'},{e:'🎨',t:'Cor nova?',d:'abre um time novo no mapa!'},{e:'❤️',t:'Curtidas',d:'correm mais e evoluem'},...GIFTS];
/* ============================ UTIL ============================ */
const $=id=>document.getElementById(id);
const rnd=(a,b)=>a+Math.random()*(b-a),ri=(a,b)=>Math.floor(rnd(a,b+1)),pick=a=>a[Math.floor(Math.random()*a.length)];
const cl=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t,ease=t=>t<.5?2*t*t:1-Math.pow(-2*t+2,2)/2;
function esc(s){return String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));}
function norm(s){return String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');}
function toast(h,ms){const t=document.createElement('div');t.className='toast';t.innerHTML=h;const T=$('toasts');T.appendChild(t);while(T.children.length>3)T.firstChild.remove();
  setTimeout(()=>{t.style.opacity=0;setTimeout(()=>t.remove(),400);},ms||3000);}
function hexA(h,a){const n=parseInt(h.slice(1),16);return `rgba(${n>>16},${n>>8&255},${n&255},${a})`;}
function mk(w,h){const c=document.createElement('canvas');c.width=Math.max(1,w|0);c.height=Math.max(1,h|0);return c;}
function rr(x,c,y,w,h,r){x.beginPath();x.moveTo(c+r,y);x.arcTo(c+w,y,c+w,y+h,r);x.arcTo(c+w,y+h,c,y+h,r);x.arcTo(c,y+h,c,y,r);x.arcTo(c,y,c+w,y,r);x.closePath();}
function fmtT(s){s=Math.max(0,Math.ceil(s));return (s/60|0)+':'+String(s%60).padStart(2,'0');}
/* ============================ ESTADO ============================ */
const G={time:0,test:false,live:false,players:{},list:[],teams:[],round:1,roundT:0,phase:'play',winT:0,winner:null,shake:0,
  feed:[],banner:null,hi:'',hiT:0,ab:{},frozen:null,storm:null,openQ:[],legendI:0,legendT:0,auto:false,autoT:0};
const W=1080;let H=1920,MH=1420;                     // tela lógica (largura fixa 1080) e altura do mapa
/* ============================ QUALIDADE ============================ */
// começa no máximo; desce um degrau se ficar <45 fps por 6 s, sobe com 58+ fps por 20 s (mesma regra dos outros jogos)
const QLEV=[{n:'Ultra',s:1,tile:1.25,parts:420,sheen:1,glow:1},{n:'Alta',s:.85,tile:1,parts:300,sheen:1,glow:1},
  {n:'Média',s:.7,tile:.85,parts:200,sheen:0,glow:1},{n:'Leve',s:.55,tile:.7,parts:110,sheen:0,glow:0}];
const QUAL={idx:SET.q==='auto'?0:+SET.q,fps:60};let Q=QLEV[QUAL.idx];
const PERF={acc:0,n:0,low:0,high:0,lock:0};
function perf(rdt){PERF.acc+=rdt;PERF.n++;if(PERF.acc<2)return;const fps=PERF.n/PERF.acc;QUAL.fps=fps;PERF.acc=0;PERF.n=0;PERF.lock=Math.max(0,PERF.lock-2);
  if(!$('cfg').hidden)$('sFps').textContent=`${fps.toFixed(0)} fps · qualidade: ${Q.n}${SET.q==='auto'?' (automática)':''}`;
  if(SET.q!=='auto'||document.hidden)return;
  if(fps<45){PERF.low++;PERF.high=0;}else if(fps>=58){PERF.high++;PERF.low=0;}else{PERF.low=0;PERF.high=0;}
  if(PERF.low>=3&&QUAL.idx<QLEV.length-1){QUAL.idx++;PERF.low=0;PERF.lock=40;applyQuality();}
  else if(PERF.high>=10&&QUAL.idx>0&&PERF.lock<=0){QUAL.idx--;PERF.high=0;PERF.lock=20;applyQuality();}}
function applyQuality(){Q=QLEV[QUAL.idx];resize();buildTileLayer();}
/* ============================ CANVAS ============================ */
const cv=$('c'),ctx=cv.getContext('2d');let SC=1;   // SC = pixels reais por unidade lógica
function resize(){const vw=innerWidth,vh=innerHeight;H=Math.max(1600,Math.round(W*vh/vw));
  const dpr=Math.min(devicePixelRatio||1,3);SC=Math.min(vw*dpr/W,1.6)*Q.s;cv.width=Math.round(W*SC);cv.height=Math.round(H*SC);
  const nMH=Math.round(H-hudH());if(nMH!==MH&&TILES.length){MH=nMH;}else MH=nMH;}
function hudH(){return 400;}
/* ============================ MAPA (Cairo) ============================ */
// ladrilho pentagonal do Cairo: grade de quadrados, cada quadrado com um segmento central (horizontal/vertical alternado).
// Cada aresta da grade vira um pentágono. s=0,5486 deixa todos os lados iguais.
const TILES=[];let CS=70,GW=0,GH=0;const HE={},VE={};let MAPH=1400;
function buildMap(){TILES.length=0;for(const k in HE)delete HE[k];for(const k in VE)delete VE[k];
  MAPH=MH;GW=Math.ceil(W/CS)+1;GH=Math.ceil(MAPH/CS)+1;const s=.5486*CS/2;
  const ori=(i,j)=>((i+j)&1)===0?'H':'V';
  const ends=(i,j)=>{const cx=(i+.5)*CS,cy=(j+.5)*CS;return ori(i,j)==='H'?[[cx-s,cy],[cx+s,cy]]:[[cx,cy-s],[cx,cy+s]];};
  const near=(e,x,y)=>Math.hypot(e[0][0]-x,e[0][1]-y)<Math.hypot(e[1][0]-x,e[1][1]-y)?e[0]:e[1];
  const add=(pts,key,map)=>{let mx=0,my=0;for(const p of pts){mx+=p[0];my+=p[1];}mx/=5;my/=5;
    if(mx<-CS*.2||mx>W+CS*.2||my<-CS*.2||my>MAPH+CS*.2)return;
    pts.sort((a,b)=>Math.atan2(a[1]-my,a[0]-mx)-Math.atan2(b[1]-my,b[0]-mx));
    const t={id:TILES.length,pts,cx:mx,cy:my,owner:-1,prog:0,pt:-1,nb:[],flash:0,ice:0};t.sig=tileSig(t);TILES.push(t);map[key]=t;};
  for(let j=0;j<=GH;j++)for(let i=0;i<GW;i++){        // arestas horizontais (entre (i,j-1) e (i,j))
    const P=[i*CS,j*CS],Qp=[(i+1)*CS,j*CS],A=[i,j-1],B=[i,j];const par=ori(...A)==='H'?A:B,oth=par===A?B:A;
    add([P,Qp,...ends(...par),near(ends(...oth),(i+.5)*CS,j*CS)],i+','+j,HE);}
  for(let j=0;j<GH;j++)for(let i=0;i<=GW;i++){        // arestas verticais (entre (i-1,j) e (i,j))
    const P=[i*CS,j*CS],Qp=[i*CS,(j+1)*CS],A=[i-1,j],B=[i,j];const par=ori(...A)==='V'?A:B,oth=par===A?B:A;
    add([P,Qp,...ends(...par),near(ends(...oth),i*CS,(j+.5)*CS)],i+','+j,VE);}
  const E={};const kk=p=>Math.round(p[0]*10)+'_'+Math.round(p[1]*10);
  for(const t of TILES)for(let a=0;a<5;a++){const p=t.pts[a],q=t.pts[(a+1)%5];const k1=kk(p),k2=kk(q),k=k1<k2?k1+'|'+k2:k2+'|'+k1;(E[k]=E[k]||[]).push([t,a]);}
  for(const k in E){const L=E[k];if(L.length===2){L[0][0].nb.push(L[1][0]);L[1][0].nb.push(L[0][0]);L[0][0]['e'+L[0][1]]=L[1][0];L[1][0]['e'+L[1][1]]=L[0][0];}}}
function inPoly(t,x,y){let s=0;for(let a=0;a<5;a++){const p=t.pts[a],q=t.pts[(a+1)%5];const c=(q[0]-p[0])*(y-p[1])-(q[1]-p[1])*(x-p[0]);if(c!==0){if(s===0)s=Math.sign(c);else if(Math.sign(c)!==s)return false;}}return true;}
function tileAt(x,y){const i=Math.floor(x/CS),j=Math.floor(y/CS);for(const t of [HE[i+','+j],HE[i+','+(j+1)],VE[i+','+j],VE[(i+1)+','+j]])if(t&&inPoly(t,x,y))return t;return null;}
function tilesIn(x,y,r){const out=[];for(const t of TILES)if((t.cx-x)**2+(t.cy-y)**2<r*r)out.push(t);return out;}
/* ============================ TIMES ============================ */
function colorOf(k){return COLORS.find(c=>c.k===k);}
function teamByKey(k){return G.teams.find(t=>t.alive&&t.k===k);}
function aliveTeams(){return G.teams.filter(t=>t.alive);}
function newTeam(k){const c=colorOf(k);let t=G.teams.find(x=>x.k===k);
  if(!t){t={k,i:G.teams.length,n:c.n,c:c.c,hi:c.hi,dk:c.dk,alive:false,tiles:0,wins:0,spr:null};G.teams.push(t);buildTeamSprites(t);}
  t.alive=true;t.tiles=0;t.bornT=G.time;return t;}
function teamPct(t){return TILES.length?t.tiles/TILES.length*100:0;}
function teamPlayers(t){return G.list.filter(p=>p.team===t&&!p.bot);}
function partition(teams){   // divide o mapa em fatias (Voronoi com sementes em volta do centro)
  const n=teams.length,cx=W/2,cy=MAPH/2,off=rnd(0,Math.PI*2);
  const seeds=teams.map((t,i)=>{const a=off+i/n*Math.PI*2;return{t,x:cx+Math.cos(a)*W*.42,y:cy+Math.sin(a)*MAPH*.42};});
  for(const tile of TILES){let b=null,bd=1e18;for(const s of seeds){const d=(tile.cx-s.x)**2+(tile.cy-s.y)**2*.8;if(d<bd){bd=d;b=s;}}tile.owner=b.t.i;tile.prog=0;tile.flash=0;tile.ice=0;}
  recount();}
function recount(){for(const t of G.teams)t.tiles=0;for(const tile of TILES)if(tile.owner>=0)G.teams[tile.owner].tiles++;}
function setOwner(tile,ti,quiet){if(tile.owner===ti)return;const old=tile.owner;if(old>=0)G.teams[old].tiles--;tile.owner=ti;tile.prog=0;tile.pt=-1;if(ti>=0)G.teams[ti].tiles++;
  if(tile.flash<=0)FLASH.push(tile);tile.flash=1;drawTile(tile);for(const n of tile.nb)drawTile(n);if(!quiet)sfx('cap');
  if(old>=0&&G.teams[old].tiles<=0&&G.teams[old].alive)eliminate(G.teams[old]);}
function eliminate(t){t.alive=false;banner(`💀 TIME ${t.n} ELIMINADO`,t.c,2.6);sfx('elim');
  for(const p of G.list)if(p.team===t){if(p.bot)p.dead=true;else{p.team=null;}}
  G.list=G.list.filter(p=>!p.dead);toast(`Time ${t.n} saiu do mapa · digite uma cor para voltar ao jogo`);}
function openTeam(k,by){const max=+SET.max;if(aliveTeams().length>=max){if(by)toast(`Já temos ${max} times · escolha uma cor que já está no mapa`);return null;}
  const t=newTeam(k);
  // procura área livre; senão corta um pedaço do maior time
  let seed=TILES.find(x=>x.owner<0);let fromT=null;
  if(!seed){fromT=aliveTeams().filter(x=>x!==t).sort((a,b)=>b.tiles-a.tiles)[0];if(!fromT){t.alive=false;return null;}
    const own=TILES.filter(x=>x.owner===fromT.i);// prefere uma peça bem dentro do território (longe da fronteira)
    let best=null,bs=-1;for(let n=0;n<40;n++){const c=pick(own);let sc=0;for(const m of c.nb)if(m.owner===fromT.i){sc++;for(const o of m.nb)if(o.owner===fromT.i)sc+=.2;}if(sc>bs){bs=sc;best=c;}}seed=best;}
  const want=Math.max(16,Math.round(TILES.length*.055)),got=[seed],seen=new Set([seed.id]);
  for(let q=0;q<got.length&&got.length<want;q++)for(const m of got[q].nb)if(!seen.has(m.id)&&(m.owner<0||m.owner===(fromT?fromT.i:-1))&&got.length<want){seen.add(m.id);got.push(m);}
  got.forEach((x,n)=>G.openQ.push({tile:x,ti:t.i,at:G.time+.35+n*.05}));
  t.tiles=0;t.seed={x:seed.cx,y:seed.cy};t.pending=got.length;
  fx({k:'open',x:seed.cx,y:seed.cy,c:t.c,life:2.2,r:0});burst(seed.cx,seed.cy,t.hi,40,420);
  banner(`🎨 NOVO TIME: ${t.n}!`,t.c,2.8);sfx('open');camFocus(seed.cx,seed.cy,1.45,4);balanceBots();return t;}
/* ============================ JOGADORES ============================ */
const FACES=['😀','😎','🤠','🥳','😺','🐶','🦊','🐼','🐸','🦁','🐯','🐵','🤖','👽','🐻','🐨','🐰','🦄','🐲','🐧'];
function avatarSprite(p){const S=128,c=mk(S,S),x=c.getContext('2d');x.save();x.beginPath();x.arc(S/2,S/2,S/2-1,0,7);x.clip();
  if(p.img&&p.img.complete&&p.img.naturalWidth){x.drawImage(p.img,0,0,S,S);}
  else{const h=(p.hash%360),g=x.createLinearGradient(0,0,S,S);g.addColorStop(0,`hsl(${h},70%,62%)`);g.addColorStop(1,`hsl(${(h+50)%360},70%,32%)`);x.fillStyle=g;x.fillRect(0,0,S,S);
    x.font='72px system-ui,"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji"';x.textAlign='center';x.textBaseline='middle';x.fillText(FACES[p.hash%FACES.length],S/2,S/2+5);}
  const g=x.createRadialGradient(S*.35,S*.28,2,S/2,S/2,S/2);g.addColorStop(0,'rgba(255,255,255,.28)');g.addColorStop(.45,'rgba(255,255,255,0)');g.addColorStop(1,'rgba(0,0,0,.35)');x.fillStyle=g;x.fillRect(0,0,S,S);x.restore();return c;}
function hashStr(s){let h=0;for(const ch of String(s))h=(h*31+ch.charCodeAt(0))>>>0;return h;}
function getPlayer(u){let p=G.players[u.id];
  if(!p){p={id:u.id,name:clean(u.name),photo:u.photo,hash:hashStr(u.id),team:null,x:W/2,y:MAPH/2,vx:0,vy:0,tx:0,ty:0,retT:0,likes:0,roses:0,coins:0,stage:0,
    r:22,rT:22,boost:0,beamT:rnd(2,4),walk:Math.random()*9,bot:false,img:null,spr:null,pop:0,sendT:-99,evo:0,rd:0};
    p.spr=avatarSprite(p);G.players[u.id]=p;}
  if(u.photo&&!p.img){p.photo=u.photo;const im=new Image();im.referrerPolicy='no-referrer';im.decoding='async';im.onload=()=>{p.img=im;p.spr=avatarSprite(p);};im.src=u.photo;p.img=im;}
  if(u.name&&clean(u.name)!=='anon')p.name=clean(u.name);return p;}
function joinTeam(p,t){if(p.team===t)return;const first=!p.team;p.team=t;if(!G.list.includes(p))G.list.push(p);
  const sp=spawnPoint(t);p.x=sp.x;p.y=sp.y;p.pop=1;p.retT=0;burst(p.x,p.y,t.hi,14,220);sfx('join');
  balanceBots();}
function spawnPoint(t){const own=TILES.filter(x=>x.owner===t.i);if(t.seed&&(!own.length||G.time-t.bornT<3))return{x:t.seed.x+rnd(-20,20),y:t.seed.y+rnd(-20,20)};
  if(!own.length)return{x:rnd(100,W-100),y:rnd(100,MAPH-100)};const c=pick(own);return{x:c.cx,y:c.cy};}
function stageOf(p){let s=0;for(let i=0;i<STAGES.length;i++)if(p.likes>=STAGES[i].likes)s=i;s=Math.max(s,Math.min(5,p.roses),p.evo);return Math.min(5,s);}
function updStage(p,why){const s=stageOf(p);if(s>p.stage){p.stage=s;p.pop=1;
    if(s===5){banner(`👑 ${p.name} virou CAMPEÃO do ${p.team?p.team.n:''}!`,'#ffd34d',2.6);sfx('champ');ring(p.x,p.y,'#ffd34d',260,1);captureCircle(p.x,p.y,110,p.team,.6);burst(p.x,p.y,'#ffe68a',50,520);if(!p.bot)camFocus(p.x,p.y,1.5,3.2);}
    else{sfx('evolve');ring(p.x,p.y,p.team?p.team.hi:'#fff',120,.6);burst(p.x,p.y,p.team?p.team.hi:'#fff',22,300);
      if(!p.bot&&s>=3)feedSys(p,`evoluiu: ${STAGES[s].n}`,p.team);}}
  p.rT=22+p.stage*5+Math.min(18,p.roses*1.6)+Math.min(10,Math.sqrt(p.coins));}
function balanceBots(){const alive=aliveTeams();for(const t of alive){const humans=teamPlayers(t).length,want=SET.bots?Math.max(0,3-humans):0;
    let bots=G.list.filter(p=>p.bot&&p.team===t);
    while(bots.length<want){const id='bot'+Math.random().toString(36).slice(2,7);const p={id,name:'',hash:hashStr(id),team:t,x:0,y:0,vx:0,vy:0,tx:0,ty:0,retT:0,likes:0,roses:0,coins:0,stage:0,r:18,rT:18,boost:0,beamT:9,walk:Math.random()*9,bot:true,pop:1,evo:0};
      const sp=spawnPoint(t);p.x=sp.x;p.y=sp.y;G.list.push(p);bots.push(p);}
    while(bots.length>want){const b=bots.pop();b.dead=true;}}
  G.list=G.list.filter(p=>!p.dead&&p.team&&p.team.alive||(!p.bot&&p.team&&p.team.alive));}
function pickTarget(p){const t=p.team;let best=null,bd=1e18;
  for(let n=0;n<26;n++){const c=TILES[(Math.random()*TILES.length)|0];if(c.owner!==t.i)continue;
    for(const m of c.nb)if(m.owner!==t.i){const d=(m.cx-p.x)**2+(m.cy-p.y)**2*(1+Math.random()*.6);if(d<bd){bd=d;best=m;}}}
  if(!best){const c=TILES[(Math.random()*TILES.length)|0];best=c;}
  p.tx=best.cx+rnd(-12,12);p.ty=best.cy+rnd(-12,12);p.retT=rnd(1.6,3.4);}
function updPlayers(dt){const frozen=G.frozen;
  for(const p of G.list){if(!p.team)continue;p.r+=(p.rT-p.r)*Math.min(1,dt*4);p.pop=Math.max(0,p.pop-dt*1.6);p.walk+=dt*(6+p.stage);
    if(frozen&&frozen.t===p.team){p.vx*=.9;p.vy*=.9;continue;}
    p.boost=Math.max(0,p.boost-dt);p.retT-=dt;
    if(p.retT<=0||Math.hypot(p.tx-p.x,p.ty-p.y)<14)pickTarget(p);
    const sp=(p.bot?62:74)+p.stage*9+(p.boost>0?70:0),dx=p.tx-p.x,dy=p.ty-p.y,d=Math.hypot(dx,dy)||1;
    p.vx+=(dx/d*sp-p.vx)*Math.min(1,dt*3);p.vy+=(dy/d*sp-p.vy)*Math.min(1,dt*3);
    p.x=cl(p.x+p.vx*dt,10,W-10);p.y=cl(p.y+p.vy*dt,10,MAPH-10);
    // captura: peça embaixo da bolinha (e vizinhas, a partir do Guerreiro)
    const tile=tileAt(p.x,p.y);if(tile&&tile.owner!==p.team.i){let rate=(p.bot?1.3:1.8)+p.stage*.45+(p.boost>0?.8:0);if(frozen&&tile.owner===frozen.t.i)rate*=2.2;
      if(tile.pt!==p.team.i){tile.pt=p.team.i;tile.prog=0;}tile.prog+=dt*rate;if(tile.prog>=1)setOwner(tile,p.team.i);}
    if(tile&&p.stage>=3){for(const m of tile.nb)if(m.owner!==p.team.i&&Math.random()<dt*(.4+p.stage*.25)){if(m.pt!==p.team.i){m.pt=p.team.i;m.prog=0;}m.prog+=.5;if(m.prog>=1)setOwner(m,p.team.i);}}
    // campeão dispara raios
    if(p.stage>=5||p.beamBoost>0){p.beamT-=dt;if(p.beamT<=0){p.beamT=p.stage>=5?rnd(2.6,4):rnd(.5,.8);if(p.beamBoost>0)p.beamBoost--;fireBeam(p);}}}
  // empurrão entre bolinhas (maior empurra menor)
  const L=G.list,n=L.length;if(n<160)for(let a=0;a<n;a++){const A=L[a];for(let b=a+1;b<n;b++){const B=L[b];const dx=B.x-A.x,dy=B.y-A.y,rr2=(A.r+B.r)*.85;
    if(dx*dx+dy*dy<rr2*rr2){const d=Math.sqrt(dx*dx+dy*dy)||1,o=(rr2-d)/2,wa=B.r/(A.r+B.r),wb=1-wa;A.x-=dx/d*o*wa*2;A.y-=dy/d*o*wa*2;B.x+=dx/d*o*wb*2;B.y+=dy/d*o*wb*2;}}}}
function enemyTileNear(p,range){let best=null,bd=1e18;for(let n=0;n<60;n++){const c=TILES[(Math.random()*TILES.length)|0];if(c.owner===p.team.i)continue;const d=(c.cx-p.x)**2+(c.cy-p.y)**2;if(d<range*range&&d<bd*1.4){bd=d;best=c;}}return best;}
function fireBeam(p){const tg=enemyTileNear(p,460);if(!tg)return;fx({k:'beam',x:p.x,y:p.y-p.r*.2,x2:tg.cx,y2:tg.cy,c:p.team.c,hi:p.team.hi,life:.5,max:.5});
  sfx('beam');setTimeout(()=>{if(!p.team)return;captureCircle(tg.cx,tg.cy,58+p.stage*4,p.team,.15);burst(tg.cx,tg.cy,p.team.hi,16,260);ring(tg.cx,tg.cy,p.team.hi,70,.4);},120);}
/* ============================ EFEITOS ============================ */
const FX=[],PT=[];let FLASH=[];
function fx(o){o.t=0;o.max=o.max||o.life;FX.push(o);}
function ring(x,y,c,r,life){fx({k:'ring',x,y,c,r,life:life||.6});}
function burst(x,y,c,n,sp){n=Math.round(n*(Q.parts/420));for(let i=0;i<n&&PT.length<Q.parts;i++){const a=Math.random()*7,v=rnd(.25,1)*(sp||250);PT.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,life:rnd(.4,1),t:0,c,s:rnd(2,6)});}}
function petals(x,y,n){n=Math.round(n*(Q.parts/420));for(let i=0;i<n&&PT.length<Q.parts;i++){PT.push({x:x+rnd(-160,160),y:y-rnd(80,260),vx:rnd(-30,30),vy:rnd(60,140),life:rnd(1,1.8),t:0,c:pick(['#ff2b4e','#ff6b8a','#ff9eb3']),s:rnd(5,9),petal:1,rot:Math.random()*6});}}
function captureCircle(x,y,r,team,dur,anim){if(!team||!team.alive)return 0;let n=0;for(const t of tilesIn(x,y,r))if(t.owner!==team.i){n++;
    if(anim)G.openQ.push({tile:t,ti:team.i,at:G.time+Math.hypot(t.cx-x,t.cy-y)/r*anim});else setOwner(t,team.i,n>3);}return n;}
function banner(txt,c,life){G.banner={txt,c,t0:G.time,t:0,life:life||2.4};}
function feedSys(p,txt,t){G.feed.unshift({p,txt,t:0,c:t?t.c:'#fff',sys:1});if(G.feed.length>4)G.feed.length=4;}
function shake(a){G.shake=Math.max(G.shake,a);}
function updFx(dt){for(let i=FX.length-1;i>=0;i--){const f=FX[i];f.t+=dt;if(f.upd)f.upd(f,dt);if(f.t>=f.life)FX.splice(i,1);}
  for(let i=PT.length-1;i>=0;i--){const p=PT[i];p.t+=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;if(p.petal){p.rot+=dt*3;p.vx+=Math.sin(p.t*4)*20*dt;}else{p.vx*=.96;p.vy*=.96;}if(p.t>=p.life)PT.splice(i,1);}
  for(let i=G.openQ.length-1;i>=0;i--){const q=G.openQ[i];if(G.time>=q.at){G.openQ.splice(i,1);const t=G.teams[q.ti];if(t&&t.alive){setOwner(q.tile,q.ti,Math.random()<.7);if(Math.random()<.3)burst(q.tile.cx,q.tile.cy,t.hi,3,120);}}}
  for(const t of FLASH)t.flash=Math.max(0,t.flash-dt*1.6);FLASH=FLASH.filter(t=>t.flash>0);
  G.shake=Math.max(0,G.shake-dt*2.2);
  if(G.frozen&&G.time>G.frozen.until){const ft=G.frozen.t;G.frozen=null;for(const t of TILES)if(t.ice){t.ice=0;drawTile(t);}toast(`🧊 O gelo derreteu · ${ft.n} voltou a andar`);}
  if(G.storm){const s=G.storm;s.next-=dt;if(s.next<=0&&s.team.alive){s.next=rnd(.22,.4);const tg=pickEnemyTile(s.team);if(tg){lightning(tg.cx,tg.cy,s.team);}}if(G.time>s.until)G.storm=null;}
  for(const k in G.ab)if(G.ab[k]<G.time)delete G.ab[k];}
function pickEnemyTile(team,pref){let best=null,bd=-1;for(let n=0;n<30;n++){const c=TILES[(Math.random()*TILES.length)|0];if(c.owner===team.i)continue;
    let s=0;for(const m of c.nb)if(m.owner===team.i)s++;s+=Math.random()*1.5;if(pref&&c.owner===pref.i)s+=2;if(s>bd){bd=s;best=c;}}return best;}
function lightning(x,y,team){const pts=[];let px=x+rnd(-60,60),py=-20;const n=9;for(let i=0;i<=n;i++){pts.push([lerp(px,x,i/n)+(i&&i<n?rnd(-34,34):0),lerp(py,y,i/n)]);}
  fx({k:'bolt',pts,c:team.hi,life:.35});sfx('bolt');shake(.25);captureCircle(x,y,62,team,.1);burst(x,y,'#e6f2ff',14,300);ring(x,y,team.hi,80,.4);fx({k:'flash',life:.12,a:.18});}
/* ============================ PRESENTES ============================ */
function giftOf(dia){return GIFTS.find(g=>dia>=g.min&&dia<=g.max)||GIFTS[0];}
function ensureTeam(p){if(p.team&&p.team.alive)return p.team;const alive=aliveTeams();if(!alive.length)return null;
  const t=alive.slice().sort((a,b)=>teamPlayers(a).length-teamPlayers(b).length)[0];joinTeam(p,t);return t;}
function onGift(u,dia,count,name,rc){const p=getPlayer(u);const t=ensureTeam(p);if(!t)return;const g=giftOf(dia);const coins=dia*count;
  p.coins+=coins;p.sendT=G.time;
  G.feed.unshift({p,txt:`enviou ${giftLabel(name,g)}`,n:rc||count,e:g.e,t:0,c:t.c});if(G.feed.length>4)G.feed.length=4;
  if(g.k==='rosa'){const before=p.roses;p.roses+=count;sfx('rose');petals(p.x,p.y,6+count*3);burst(p.x,p.y,'#ff6b8a',10+count*2,260);ring(p.x,p.y,'#ff6b8a',60+count*6,.5);
    captureCircle(p.x,p.y,50+Math.min(160,count*14),t,.12,count>=5?.6:0);
    if(count>=10){banner(`🌹 CHUVA DE ROSAS · ${p.name} x${count}`,'#ff5c8a',2);shake(.3);}
    updStage(p);hiText(p,`🌹 ROSA x${rc||count}`);}
  else if(g.k==='raio'){p.evo=Math.max(p.evo,3);updStage(p);p.beamBoost=(p.beamBoost||0)+Math.min(12,3*count);p.beamT=.1;p.boost=Math.max(p.boost,8);
    ring(p.x,p.y,t.hi,140,.7);burst(p.x,p.y,t.hi,30,380);hiText(p,`⚡ RAJADA x${rc||count}`);}
  else if(g.k==='meteoro'){meteorShower(p,t,Math.min(30,7+count*4));hiText(p,`☄️ METEOROS x${rc||count}`);}
  else if(g.k==='gelo'){iceAge(p,t,8+Math.min(10,count*2));hiText(p,`❄️ ERA DO GELO x${rc||count}`);}
  else if(g.k==='tempestade'){storm(p,t,8+Math.min(12,count*3));hiText(p,`🌪️ TEMPESTADE x${rc||count}`);}
  else{crownQuake(p,t,count);hiText(p,`👑 TERREMOTO DA COROA x${rc||count}`);}
  if(g.k!=='rosa'){p.evo=Math.max(p.evo,g.k==='raio'?3:5);updStage(p);}
  p.rT=22+p.stage*5+Math.min(18,p.roses*1.6)+Math.min(10,Math.sqrt(p.coins));}
function giftLabel(name,g){const n=String(name||'').trim();if(/^rose$/i.test(n)||(!n&&g.k==='rosa'))return 'Rosa';return n||g.t;}
function hiText(p,txt){G.hi=`${p.name} ${txt}`;G.hiT=G.time;}
function meteorShower(p,t,n){G.ab.meteoro=G.time+5;banner(`☄️ CHUVA DE METEOROS · ${t.n}`,'#ffb347',2.2);
  for(let i=0;i<n;i++)setTimeout(()=>{if(!t.alive)return;const tg=pickEnemyTile(t);if(!tg)return;const sx=tg.cx+rnd(180,320)*(Math.random()<.5?-1:1),sy=tg.cy-rnd(500,700);
    fx({k:'meteor',x:sx,y:sy,x2:tg.cx,y2:tg.cy,c:t.hi,life:.7,upd:null,team:t,done:0});sfx('meteor');},i*180+rnd(0,120));}
function meteorHit(f){const t=f.team;captureCircle(f.x2,f.y2,80,t,.2);burst(f.x2,f.y2,'#ffcf6b',26,420);burst(f.x2,f.y2,t.hi,12,260);ring(f.x2,f.y2,'#ffb347',110,.55);shake(.35);fx({k:'scorch',x:f.x2,y:f.y2,life:2.5});}
function iceAge(p,t,dur){const target=aliveTeams().filter(x=>x!==t).sort((a,b)=>b.tiles-a.tiles)[0];if(!target)return;G.ab.gelo=G.time+dur;
  G.frozen={t:target,until:G.time+dur,by:t};for(const tl of TILES)if(tl.owner===target.i){tl.ice=1;drawTile(tl);}
  banner(`❄️ ERA DO GELO! ${target.n} CONGELADO`,'#bfeaff',2.6);sfx('ice');fx({k:'flash',life:.5,a:.35,c:'#cdefff'});
  const pts=TILES.filter(x=>x.owner===target.i);for(let i=0;i<40;i++){const c=pick(pts);if(c&&PT.length<Q.parts)PT.push({x:c.cx,y:c.cy,vx:rnd(-20,20),vy:rnd(-40,-10),life:rnd(1,2),t:0,c:'#e6f7ff',s:rnd(3,7),ice:1});}
  // o time de quem mandou já ganha uma faixa da fronteira
  let n=0;for(const tl of pts){if(n>22)break;if(tl.nb.some(m=>m.owner===t.i)){G.openQ.push({tile:tl,ti:t.i,at:G.time+.4+n*.06});n++;}}}
function storm(p,t,dur){G.ab.tempestade=G.time+dur;G.storm={team:t,until:G.time+dur,next:.4};banner(`🌪️ TEMPESTADE DO ${t.n}!`,'#9fd0ff',2.4);sfx('storm');fx({k:'flash',life:.3,a:.3});}
function crownQuake(p,t,count){const r=Math.min(560,300+count*60);G.ab.terremoto=G.time+4;banner(`👑 TERREMOTO DA COROA!`,'#ffd34d',3);sfx('quake');shake(1.2);
  fx({k:'quake',x:p.x,y:p.y,r,life:1.6,c:t.hi});fx({k:'flash',life:.25,a:.4,c:'#ffe48a'});captureCircle(p.x,p.y,r,t,0,1.4);burst(p.x,p.y,'#ffd34d',80,700);burst(p.x,p.y,t.hi,40,500);camFocus(p.x,p.y,1.3,3);}
/* ============================ CHAT / CURTIDAS ============================ */
function colorFromText(txt){const s=norm(txt).replace(/[!?.,;:]/g,' ');const raw=String(txt||'');
  if(raw.length<=24)for(const c of COLORS)for(const w of c.words)if(!/^[a-z]/.test(w)&&raw.includes(w))return c.k;
  const toks=s.split(/\s+/).filter(Boolean);if(toks.length>3)return null;
  for(const tk of toks){for(const c of COLORS){if(c.words.includes(tk)||c.num===tk)return c.k;}if(tk==='azul'+'claro')return 'ciano';}
  if(/\bazul claro\b/.test(s))return 'ciano';return null;}
function onChat(u,txt){const k=colorFromText(txt);const p=getPlayer(u);
  if(k){let t=teamByKey(k);if(!t)t=openTeam(k,p);if(t)joinTeam(p,t);return;}
  if(/^\s*(entrar|entra|join|jogar|eu)\s*$/i.test(norm(txt))){ensureTeam(p);}}
function onLike(u,n){const p=getPlayer(u);if(!ensureTeam(p))return;p.likes+=n;p.boost=Math.min(10,p.boost+1.5+n*.05);sfx('like');
  if(PT.length<Q.parts)burst(p.x,p.y,'#ff5c8a',Math.min(8,2+n/10|0),160);updStage(p);}
/* ============================ RODADAS ============================ */
function newRound(first){G.phase='play';G.roundT=+SET.time;G.winner=null;G.frozen=null;G.storm=null;G.openQ.length=0;FX.length=0;
  if(!first)G.round++;
  for(const t of G.teams)if(t.alive&&!teamPlayers(t).length&&!BASE.includes(t.k))t.alive=false;   // times vazios somem na rodada nova
  for(const k of BASE)if(!teamByKey(k))newTeam(k);
  const alive=aliveTeams();for(const t of G.teams)t.seed=null;partition(alive);buildTileLayer();
  for(const p of G.list){if(p.team&&!p.team.alive)p.team=null;if(p.team){const s=spawnPoint(p.team);p.x=s.x;p.y=s.y;p.retT=0;}}
  balanceBots();banner(`⚔️ RODADA ${G.round}`,'#fff',2.2);sfx('open');}
function updRound(dt){if(G.phase==='play'){G.roundT-=dt;const al=aliveTeams();const top=al.slice().sort((a,b)=>b.tiles-a.tiles)[0];
    if(top&&(teamPct(top)>=+SET.win||G.roundT<=0||al.length===1))endRound(top);
    if(G.roundT<=10&&G.roundT>0&&Math.ceil(G.roundT)!==Math.ceil(G.roundT+dt))sfx('tick');}
  else if(G.phase==='win'){G.winT-=dt;if(PT.length<Q.parts&&Math.random()<.6)PT.push({x:rnd(0,W),y:-10,vx:rnd(-40,40),vy:rnd(160,320),life:4,t:0,c:pick(['#ffd34d','#fff',G.winner.c,G.winner.hi]),s:rnd(5,10),petal:1,rot:0});
    if(G.winT<=0)newRound(false);}}
function endRound(t){if(!t)return;G.phase='win';G.winT=7;G.winner=t;t.wins++;sfx('win');
  G.winTop=G.list.filter(p=>p.team===t&&!p.bot).sort((a,b)=>(b.coins*10+b.likes)-(a.coins*10+a.likes)).slice(0,3);camOverview();}
/* ============================ CÂMERA ============================ */
// padrão: mapa inteiro. De tempos em tempos passeia suave até um time, fica alguns segundos e volta.
const CAM={x:W/2,y:0,z:1,tx:W/2,ty:0,tz:1,mode:'over',t:0,next:14,cyc:0,ev:null};
function camOverview(){CAM.mode='over';CAM.t=0;CAM.ev=null;}
function camFocus(x,y,z,hold){if(G.phase!=='play')return;CAM.ev={x,y,z,until:G.time+(hold||3)};}
function updCam(dt){const over={x:W/2,y:MAPH/2,z:1};let tg=over;
  if(CAM.ev){if(G.time>CAM.ev.until){CAM.ev=null;CAM.next=Math.max(CAM.next,10);}else tg=CAM.ev;}
  else if(SET.cam&&G.phase==='play'){CAM.next-=dt;
    if(CAM.mode==='over'&&CAM.next<=0){const al=aliveTeams();if(al.length){const t=al[CAM.cyc++%al.length];let sx=0,sy=0,n=0;for(const c of TILES)if(c.owner===t.i){sx+=c.cx;sy+=c.cy;n++;}
        if(n){CAM.mode='team';CAM.t=0;CAM.team={x:sx/n,y:sy/n,z:1.45};}}CAM.next=20;}
    if(CAM.mode==='team'){CAM.t+=dt;tg=CAM.team;if(CAM.t>6.5){CAM.mode='over';CAM.next=18;}}}
  const z=tg.z,hx=W/2/z,hy=MAPH/2/z;const tx=cl(tg.x,hx,W-hx),ty=cl(tg.y,hy,MAPH-hy);
  const k=1-Math.exp(-dt*1.25);CAM.x+=(tx-CAM.x)*k;CAM.y+=(ty-CAM.y)*k;CAM.z+=(z-CAM.z)*k;}
/* ============================ SPRITES ============================ */
let BG=null,TL=null,TLx=null,GLOW={},CROWN=null,GRING=null,STAR=null;
function buildBg(){BG=mk(W*Q.s,H*Q.s);const x=BG.getContext('2d');x.scale(Q.s,Q.s);const g=x.createRadialGradient(W/2,MAPH*.45,50,W/2,MAPH*.5,H);g.addColorStop(0,'#141d44');g.addColorStop(.6,'#0a0f26');g.addColorStop(1,'#04060f');x.fillStyle=g;x.fillRect(0,0,W,H);}
function glowSpr(c){if(GLOW[c])return GLOW[c];const S=128,s=mk(S,S),x=s.getContext('2d'),g=x.createRadialGradient(S/2,S/2,0,S/2,S/2,S/2);g.addColorStop(0,hexA(c,.9));g.addColorStop(.25,hexA(c,.45));g.addColorStop(1,hexA(c,0));x.fillStyle=g;x.fillRect(0,0,S,S);return GLOW[c]=s;}
function buildCommonSprites(){// coroa dourada com joias
  CROWN=mk(160,120);let x=CROWN.getContext('2d');const g=x.createLinearGradient(0,10,0,110);g.addColorStop(0,'#fff6b0');g.addColorStop(.35,'#ffd34d');g.addColorStop(.7,'#d48a0a');g.addColorStop(1,'#8a4f00');
  x.beginPath();x.moveTo(14,100);x.lineTo(8,34);x.lineTo(46,64);x.lineTo(80,10);x.lineTo(114,64);x.lineTo(152,34);x.lineTo(146,100);x.closePath();x.fillStyle=g;x.fill();x.lineWidth=5;x.strokeStyle='#6b3d00';x.stroke();
  x.fillStyle='#fff8';x.beginPath();x.moveTo(22,90);x.lineTo(18,48);x.lineTo(40,68);x.closePath();x.fill();
  rr(x,10,92,140,20,8);x.fillStyle=g;x.fill();x.stroke();for(const [cx,c] of [[40,'#ff2b4e'],[80,'#2f7dff'],[120,'#1fe07a']]){x.beginPath();x.arc(cx,102,7,0,7);x.fillStyle=c;x.fill();x.fillStyle='#fff9';x.beginPath();x.arc(cx-2,100,2.5,0,7);x.fill();}
  for(const [cx,cy] of [[8,34],[80,10],[152,34]]){x.beginPath();x.arc(cx,cy,8,0,7);x.fillStyle='#fff3a0';x.fill();x.stroke();}
  // anel dourado do campeão
  GRING=mk(200,200);x=GRING.getContext('2d');const rg=x.createLinearGradient(0,0,200,200);rg.addColorStop(0,'#fff6b0');rg.addColorStop(.3,'#ffcf3a');rg.addColorStop(.6,'#b8760a');rg.addColorStop(1,'#ffe27a');
  x.lineWidth=16;x.strokeStyle=rg;x.beginPath();x.arc(100,100,84,0,7);x.stroke();x.lineWidth=3;x.strokeStyle='#6b3d00';x.beginPath();x.arc(100,100,92,0,7);x.stroke();x.beginPath();x.arc(100,100,76,0,7);x.stroke();
  for(let i=0;i<12;i++){const a=i/12*Math.PI*2;x.beginPath();x.arc(100+Math.cos(a)*84,100+Math.sin(a)*84,3.2,0,7);x.fillStyle='#fffbe0';x.fill();}
  STAR=mk(40,40);x=STAR.getContext('2d');x.beginPath();for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,r=i%2?8:18;x.lineTo(20+Math.cos(a)*r,20+Math.sin(a)*r);}x.closePath();
  const sg=x.createLinearGradient(0,2,0,38);sg.addColorStop(0,'#fffbd0');sg.addColorStop(1,'#ffb300');x.fillStyle=sg;x.fill();x.lineWidth=2;x.strokeStyle='#7a4a00';x.stroke();}
function buildTeamSprites(t){// asa, capa, orb do bot, ícone pentagonal
  const S={};const wing=mk(180,150),x=wing.getContext('2d');x.beginPath();x.moveTo(170,120);x.bezierCurveTo(120,20,60,0,8,14);x.bezierCurveTo(40,34,30,46,20,58);x.bezierCurveTo(50,62,46,74,30,86);x.bezierCurveTo(70,88,60,104,50,116);x.bezierCurveTo(100,108,130,124,170,120);x.closePath();
  const g=x.createLinearGradient(170,120,10,10);g.addColorStop(0,t.dk);g.addColorStop(.4,t.c);g.addColorStop(1,t.hi);x.fillStyle=g;x.fill();x.lineWidth=3;x.strokeStyle='rgba(255,255,255,.7)';x.stroke();
  x.strokeStyle='rgba(255,255,255,.35)';x.lineWidth=2;for(const [a,b,c2,d] of [[160,116,30,30],[160,116,40,64],[160,116,50,92]]){x.beginPath();x.moveTo(a,b);x.quadraticCurveTo(100,70,c2,d);x.stroke();}S.wing=wing;
  const cape=mk(160,170),y=cape.getContext('2d');y.beginPath();y.moveTo(40,10);y.lineTo(120,10);y.bezierCurveTo(140,60,160,120,150,160);y.quadraticCurveTo(120,145,105,165);y.quadraticCurveTo(80,145,55,165);y.quadraticCurveTo(40,145,10,160);y.bezierCurveTo(0,120,20,60,40,10);y.closePath();
  const cg=y.createLinearGradient(0,0,160,170);cg.addColorStop(0,t.hi);cg.addColorStop(.35,t.c);cg.addColorStop(1,t.dk);y.fillStyle=cg;y.fill();y.strokeStyle='#ffd34d';y.lineWidth=4;y.stroke();S.cape=cape;
  const orb=mk(96,96),o=orb.getContext('2d'),og=o.createRadialGradient(34,30,4,48,48,46);og.addColorStop(0,'#fff');og.addColorStop(.18,t.hi);og.addColorStop(.6,t.c);og.addColorStop(1,t.dk);o.beginPath();o.arc(48,48,44,0,7);o.fillStyle=og;o.fill();
  o.lineWidth=3;o.strokeStyle='rgba(255,255,255,.6)';o.stroke();o.fillStyle='rgba(255,255,255,.85)';o.font='bold 40px system-ui';o.textAlign='center';o.textBaseline='middle';o.fillText('✦',48,50);S.orb=orb;
  const ic=mk(64,64),ix=ic.getContext('2d');ix.beginPath();for(let i=0;i<5;i++){const a=-Math.PI/2+i*Math.PI*2/5;ix.lineTo(32+Math.cos(a)*28,34+Math.sin(a)*28);}ix.closePath();
  const ig=ix.createLinearGradient(0,4,0,60);ig.addColorStop(0,t.hi);ig.addColorStop(.5,t.c);ig.addColorStop(1,t.dk);ix.fillStyle=ig;ix.fill();ix.lineWidth=3;ix.strokeStyle='rgba(255,255,255,.75)';ix.stroke();S.icon=ic;
  t.spr=S;}
/* ============================ CAMADA DE PEÇAS ============================ */
// as peças ficam desenhadas numa imagem própria; só redesenha a peça que mudou de dono
function buildTileLayer(){const s=Q.tile;TSPR={};TL=mk(W*s,MAPH*s);TLx=TL.getContext('2d');TLx.setTransform(s,0,0,s,0,0);TLx.fillStyle='#070a18';TLx.fillRect(0,0,W,MAPH);for(const t of TILES)drawTile(t);}
function inset(t,k){return t.pts.map(p=>[t.cx+(p[0]-t.cx)*k,t.cy+(p[1]-t.cy)*k]);}
function polyPath(x,pts){x.beginPath();x.moveTo(pts[0][0],pts[0][1]);for(let i=1;i<pts.length;i++)x.lineTo(pts[i][0],pts[i][1]);x.closePath();}
// as 4 orientações do pentágono do Cairo têm a mesma forma: cada (forma, time) vira uma imagem pronta (rápido no celular)
let TSPR={};
function tileSig(t){return t.pts.map(p=>Math.round(p[0]-t.cx)+','+Math.round(p[1]-t.cy)).join(';');}
function tileSprite(t,key,tm){const id=t.sig+'|'+key;let s=TSPR[id];if(s)return s;
  const k=Q.tile,R=CS*.75,S=Math.ceil(R*2*k)+2,c=mk(S,S),x=c.getContext('2d');x.setTransform(k,0,0,k,S/2,S/2);
  const pts=t.pts.map(p=>[(p[0]-t.cx)*.9,(p[1]-t.cy)*.9]);polyPath(x,pts);const r=CS*.55;
  if(key==='none'){x.fillStyle='#161c33';x.fill();x.strokeStyle='#2a3358';x.lineWidth=2;x.stroke();}
  else if(key==='flash'){x.fillStyle='#fff';x.fill();}
  else{const g=x.createLinearGradient(-r,-r,r*.6,r);
    if(key==='ice'){g.addColorStop(0,'#ffffff');g.addColorStop(.45,'#bfeaff');g.addColorStop(1,'#5aa8d8');}else{g.addColorStop(0,tm.hi);g.addColorStop(.42,tm.c);g.addColorStop(1,tm.dk);}
    x.fillStyle=g;x.fill();x.save();x.clip();const hg=x.createLinearGradient(0,-r,0,0);hg.addColorStop(0,'rgba(255,255,255,.45)');hg.addColorStop(1,'rgba(255,255,255,0)');
    x.fillStyle=hg;x.beginPath();x.ellipse(-r*.12,-r*.45,r*.85,r*.5,-.3,0,7);x.fill();
    const sg=x.createRadialGradient(0,r*.2,0,0,r*.2,r);sg.addColorStop(0,'rgba(255,255,255,.10)');sg.addColorStop(1,'rgba(0,0,0,.18)');x.fillStyle=sg;x.fillRect(-r*1.5,-r*1.5,r*3,r*3);x.restore();
    polyPath(x,pts);x.lineWidth=2.2;x.strokeStyle=key==='ice'?'rgba(255,255,255,.9)':hexA(tm.hi,.75);x.stroke();}
  s={c,S:S/k};TSPR[id]=s;return s;}
function drawTile(t){if(!TLx)return;const x=TLx;polyPath(x,t.pts);x.fillStyle='#060816';x.fill();
  const tm=t.owner>=0?G.teams[t.owner]:null;const key=!tm?'none':t.ice?'ice':tm.k;const sp=tileSprite(t,key,tm);x.drawImage(sp.c,t.cx-sp.S/2,t.cy-sp.S/2,sp.S,sp.S);
  if(!tm)return;
  // fronteira com outro time: borda brilhante
  let any=false;for(let a=0;a<5;a++){const n=t['e'+a];if(n&&n.owner!==t.owner){if(!any){x.beginPath();any=true;}const p=t.pts[a],q=t.pts[(a+1)%5];
    x.moveTo(t.cx+(p[0]-t.cx)*.9,t.cy+(p[1]-t.cy)*.9);x.lineTo(t.cx+(q[0]-t.cx)*.9,t.cy+(q[1]-t.cy)*.9);}}
  if(any){if(Q.glow){x.lineWidth=7;x.strokeStyle=hexA(tm.hi,.35);x.stroke();}x.lineWidth=3;x.strokeStyle='#fff';x.stroke();}}
/* ============================ DESENHO ============================ */
function w2s(x,y){return[(x-CAM.x)*CAM.z+W/2,(y-CAM.y)*CAM.z+MAPH/2];}
function draw(){const c=ctx;c.setTransform(SC,0,0,SC,0,0);c.globalCompositeOperation='source-over';c.globalAlpha=1;
  c.drawImage(BG,0,0,W,H);
  const sx=G.shake>0?rnd(-1,1)*G.shake*14:0,sy=G.shake>0?rnd(-1,1)*G.shake*14:0;
  c.save();c.beginPath();c.rect(0,0,W,MAPH+40);c.clip();
  c.translate(W/2+sx,MAPH/2+sy);c.scale(CAM.z,CAM.z);c.translate(-CAM.x,-CAM.y);
  c.drawImage(TL,0,0,W,MAPH);
  // peças recém-capturadas piscam
  c.globalCompositeOperation='lighter';let nf=0;for(const t of FLASH){if(t.flash<=0||nf++>90)continue;c.globalAlpha=t.flash*.45;const sp=tileSprite(t,'flash');c.drawImage(sp.c,t.cx-sp.S/2,t.cy-sp.S/2,sp.S,sp.S);}
  c.globalAlpha=1;
  // brilho que passa pelo mapa
  if(Q.sheen){const ph=(G.time*.12)%1.6-.3,gx=ph*W*1.6;const g=c.createLinearGradient(gx-260,0,gx+260,MAPH*.6);g.addColorStop(0,'rgba(255,255,255,0)');g.addColorStop(.5,'rgba(255,255,255,.07)');g.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=g;c.fillRect(0,0,W,MAPH);}
  c.globalCompositeOperation='source-over';
  drawFxUnder(c);
  // jogadores (menores primeiro, campeões por cima)
  const L=G.list.slice().sort((a,b)=>a.r-b.r);for(const p of L)if(p.team)drawPlayer(c,p);
  drawFxOver(c);drawParticles(c);
  c.restore();
  if(G.storm){c.fillStyle='rgba(10,20,50,.25)';c.fillRect(0,0,W,MAPH);if(Q.glow){c.strokeStyle='rgba(180,210,255,.25)';c.lineWidth=2;c.beginPath();for(let i=0;i<40;i++){const x=(i*97+G.time*900)%W,y=(i*211+G.time*1400)%MAPH;c.moveTo(x,y);c.lineTo(x-10,y+40);}c.stroke();}}
  for(const f of FX)if(f.k==='flash'){c.globalAlpha=f.a*(1-f.t/f.life);c.fillStyle=f.c||'#fff';c.fillRect(0,0,W,H);c.globalAlpha=1;}
  // borda inferior do mapa se funde no HUD
  const fg=c.createLinearGradient(0,MAPH-120,0,MAPH+40);fg.addColorStop(0,'rgba(4,6,15,0)');fg.addColorStop(1,'rgba(4,6,15,.95)');c.fillStyle=fg;c.fillRect(0,MAPH-120,W,160);
  drawHud(c);drawBanner(c);if(G.phase==='win')drawWin(c);}
function drawPlayer(c,p){const t=p.team,r=p.r*(1+p.pop*.25),x=p.x,y=p.y,st=p.stage,bob=Math.sin(p.walk)*2,fz=G.frozen&&G.frozen.t===t;
  // sombra
  c.globalAlpha=.35;c.fillStyle='#000';c.beginPath();c.ellipse(x,y+r*.95,r*.9,r*.3,0,0,7);c.fill();c.globalAlpha=1;
  if(p.bot){c.drawImage(t.spr.orb,x-r,y-r+bob,r*2,r*2);return;}
  if(st>=4&&Q.glow){const a=st>=5?1.1+Math.sin(G.time*4)*.15:.8;c.globalCompositeOperation='lighter';c.globalAlpha=.55;const gs=r*(st>=5?4:3)*a;c.drawImage(glowSpr(st>=5?'#ffd34d':t.c),x-gs/2,y-gs/2,gs,gs);c.globalAlpha=1;c.globalCompositeOperation='source-over';}
  if(st>=5){const cw=r*1.9,ch=cw*1.06;c.save();c.translate(x,y+r*.3);c.rotate(Math.sin(p.walk*.5)*.06);c.drawImage(t.spr.cape,-cw/2,-ch*.15,cw,ch);c.restore();}
  if(st>=4){const flap=Math.sin(G.time*6+p.hash)*.18,ww=r*2.1,wh=ww*.83;for(const s of [-1,1]){c.save();c.translate(x+s*r*.55,y-r*.15+bob);c.scale(s,1);c.rotate(flap-.15);c.drawImage(t.spr.wing,-ww*.95,-wh*.8,ww,wh);c.restore();}}
  if(st>=1){// perninhas andando
    const ph=Math.sin(p.walk),lw=r*(st>=3?.32:.26),lh=r*(st>=3?.5:.38);c.fillStyle=t.dk;c.strokeStyle=t.hi;c.lineWidth=2;
    for(const s of [-1,1]){const lx=x+s*r*.38,ly=y+r*.78+(s*ph>0?-r*.12:0);c.beginPath();c.ellipse(lx,ly,lw,lh*.6,0,0,7);c.fill();c.stroke();}}
  if(st>=2){// bracinhos e orelhinhas
    c.fillStyle=t.c;c.strokeStyle=t.hi;c.lineWidth=2;for(const s of [-1,1]){c.beginPath();c.ellipse(x+s*r*1.02,y+r*.15+Math.sin(p.walk+s)*r*.1,r*.22,r*.3,s*.5,0,7);c.fill();c.stroke();
      c.beginPath();c.moveTo(x+s*r*.35,y-r*.8);c.lineTo(x+s*r*.85,y-r*1.35);c.lineTo(x+s*r*.82,y-r*.55);c.closePath();c.fill();c.stroke();}}
  if(st>=3){// ombreiras de metal e espada
    for(const s of [-1,1]){const g=c.createLinearGradient(x+s*r*.9,y-r*.4,x+s*r*.9,y+r*.2);g.addColorStop(0,'#f2f6ff');g.addColorStop(.5,'#9aa6c2');g.addColorStop(1,'#4b556e');c.fillStyle=g;c.beginPath();c.ellipse(x+s*r*.86,y-r*.28,r*.38,r*.26,s*.4,0,7);c.fill();c.strokeStyle='#2b3245';c.lineWidth=2;c.stroke();}
    c.save();c.translate(x+r*1.15,y+r*.2);c.rotate(-.5+Math.sin(p.walk)*.15);const sg=c.createLinearGradient(-4,0,4,0);sg.addColorStop(0,'#fff');sg.addColorStop(1,'#8b97b5');c.fillStyle=sg;c.fillRect(-3.5,-r*1.3,7,r*1.1);c.fillStyle='#ffd34d';c.fillRect(-r*.28,-r*.22,r*.56,5);c.restore();}
  // corpo: foto em círculo com aro do time
  c.save();c.translate(0,bob);
  c.beginPath();c.arc(x,y,r+4,0,7);c.fillStyle=t.dk;c.fill();c.lineWidth=st>=3?6:4;c.strokeStyle=t.c;c.stroke();
  c.drawImage(p.spr,x-r,y-r,r*2,r*2);
  if(fz){c.fillStyle='rgba(190,235,255,.5)';c.beginPath();c.arc(x,y,r,0,7);c.fill();}
  c.lineWidth=2;c.strokeStyle=hexA(t.hi,.9);c.beginPath();c.arc(x,y,r+1,0,7);c.stroke();
  if(st>=5){const gr=r*2.45;c.save();c.translate(x,y);c.rotate(G.time*.6);c.drawImage(GRING,-gr/2,-gr/2,gr,gr);c.restore();
    const cw=r*1.5,ch=cw*.75;c.drawImage(CROWN,x-cw/2,y-r*1.25-ch-6+Math.sin(G.time*3)*3,cw,ch);}
  // estrelas (Cavaleiro = 2, Campeão = 3) e nome
  const ns=st>=5?3:st>=4?2:st>=3?1:0;if(ns){const s=r*.42,top=st>=5?y-r*1.25-r*1.15*.75-s-6:y-r-s-8;for(let i=0;i<ns;i++)c.drawImage(STAR,x+(i-(ns-1)/2)*s*.95-s/2,top,s,s);}
  if(st>=2||p.coins>0){c.font=`800 ${Math.round(cl(r*.5,15,24))}px system-ui`;c.textAlign='center';c.textBaseline='top';c.lineWidth=4;c.strokeStyle='rgba(0,0,0,.8)';c.strokeText(p.name,x,y+r*1.12+(st>=1?r*.3:0));c.fillStyle=st>=5?'#ffe48a':'#fff';c.fillText(p.name,x,y+r*1.12+(st>=1?r*.3:0));}
  c.restore();}
function drawFxUnder(c){for(const f of FX){const k=f.t/f.life;
  if(f.k==='scorch'){c.globalAlpha=.5*(1-k);c.fillStyle='#000';c.beginPath();c.arc(f.x,f.y,48,0,7);c.fill();c.globalAlpha=1;}
  else if(f.k==='open'){c.globalCompositeOperation='lighter';const rad=60+k*260;c.globalAlpha=(1-k)*.8;c.lineWidth=18*(1-k)+3;c.strokeStyle=f.c;c.beginPath();c.arc(f.x,f.y,rad,0,7);c.stroke();
    c.drawImage(glowSpr(f.c),f.x-rad,f.y-rad,rad*2,rad*2);c.globalAlpha=1;c.globalCompositeOperation='source-over';}}}
function drawFxOver(c){c.globalCompositeOperation='lighter';
  for(const f of FX){const k=f.t/f.life;
    if(f.k==='ring'){c.globalAlpha=1-k;c.lineWidth=10*(1-k)+2;c.strokeStyle=f.c;c.beginPath();c.arc(f.x,f.y,f.r*ease(Math.min(1,k*1.2)),0,7);c.stroke();}
    else if(f.k==='beam'){const a=1-k;for(const [w,col,al] of [[30,f.c,.35],[14,f.hi,.7],[5,'#fff',1]]){c.globalAlpha=a*al;c.lineWidth=w*(Q.glow?1:.7);c.strokeStyle=col;c.lineCap='round';c.beginPath();c.moveTo(f.x,f.y);c.lineTo(f.x2,f.y2);c.stroke();}
      const gs=90*a;c.globalAlpha=a;c.drawImage(glowSpr(f.hi),f.x2-gs/2,f.y2-gs/2,gs,gs);c.drawImage(glowSpr('#ffffff'),f.x-gs/3,f.y-gs/3,gs/1.5,gs/1.5);}
    else if(f.k==='meteor'){const e=Math.min(1,k/0.85),x=lerp(f.x,f.x2,e),y=lerp(f.y,f.y2,e);if(e>=1&&!f.done){f.done=1;meteorHit(f);}
      if(e<1){const tx=x-(f.x2-f.x)*.25,ty=y-(f.y2-f.y)*.25,g=c.createLinearGradient(tx,ty,x,y);g.addColorStop(0,'rgba(255,120,30,0)');g.addColorStop(1,'rgba(255,220,120,.95)');
        c.globalAlpha=1;c.lineCap='round';c.lineWidth=22;c.strokeStyle=g;c.beginPath();c.moveTo(tx,ty);c.lineTo(x,y);c.stroke();c.lineWidth=7;c.strokeStyle='#fff';c.beginPath();c.moveTo(lerp(tx,x,.6),lerp(ty,y,.6));c.lineTo(x,y);c.stroke();
        c.drawImage(glowSpr('#ffb347'),x-50,y-50,100,100);}}
    else if(f.k==='bolt'){c.globalAlpha=(1-k);for(const [w,col] of [[16,hexA('#9fc8ff',.4)],[6,f.c],[2,'#fff']]){c.lineWidth=w;c.strokeStyle=col;c.lineJoin='round';c.beginPath();f.pts.forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));c.stroke();}}
    else if(f.k==='quake'){const rad=f.r*ease(Math.min(1,k*1.3));c.globalAlpha=(1-k);c.lineWidth=26*(1-k)+4;c.strokeStyle='#ffd34d';c.beginPath();c.arc(f.x,f.y,rad,0,7);c.stroke();
      c.lineWidth=8;c.strokeStyle=f.c;c.beginPath();c.arc(f.x,f.y,rad*.7,0,7);c.stroke();c.globalAlpha=(1-k)*.6;c.drawImage(glowSpr('#ffd34d'),f.x-rad,f.y-rad,rad*2,rad*2);
      const cw=220*(1+k*.3);c.globalCompositeOperation='source-over';c.globalAlpha=Math.min(1,(1-k)*2);c.drawImage(CROWN,f.x-cw/2,f.y-cw*.9-k*60,cw,cw*.75);c.globalCompositeOperation='lighter';}}
  c.globalAlpha=1;c.globalCompositeOperation='source-over';}
function drawParticles(c){c.globalCompositeOperation='lighter';for(const p of PT){const k=1-p.t/p.life;c.globalAlpha=k;c.fillStyle=p.c;
    if(p.petal){c.globalCompositeOperation='source-over';c.save();c.translate(p.x,p.y);c.rotate(p.rot);c.beginPath();c.ellipse(0,0,p.s,p.s*.55,0,0,7);c.fill();c.restore();c.globalCompositeOperation='lighter';}
    else{c.fillRect(p.x-p.s/2,p.y-p.s/2,p.s,p.s);}}
  c.globalAlpha=1;c.globalCompositeOperation='source-over';}
/* ============================ HUD ============================ */
function glass(c,x,y,w,h,r,a){rr(c,x,y,w,h,r);c.fillStyle=`rgba(8,11,28,${a==null?.72:a})`;c.fill();c.lineWidth=1.5;c.strokeStyle='rgba(255,255,255,.14)';c.stroke();}
function txt(c,s,x,y,size,col,align,weight){c.font=`${weight||800} ${size}px system-ui,-apple-system,"Segoe UI",Roboto,sans-serif`;c.textAlign=align||'left';c.textBaseline='middle';c.lineWidth=Math.max(3,size/6);c.strokeStyle='rgba(0,0,0,.75)';c.strokeText(s,x,y);c.fillStyle=col||'#fff';c.fillText(s,x,y);}
function avatar(c,p,x,y,r,ring){c.save();c.beginPath();c.arc(x,y,r,0,7);c.closePath();c.fillStyle='#0008';c.fill();c.clip();if(p&&p.spr)c.drawImage(p.spr,x-r,y-r,r*2,r*2);c.restore();if(ring){c.lineWidth=3;c.strokeStyle=ring;c.beginPath();c.arc(x,y,r,0,7);c.stroke();}}
function topGifter(t){let b=null;for(const p of G.list)if(p.team===t&&!p.bot&&(p.coins>0||p.likes>0)&&(!b||p.coins*10+p.likes>b.coins*10+b.likes))b=p;return b;}
function drawHud(c){const al=aliveTeams().slice().sort((a,b)=>b.tiles-a.tiles),rows=Math.max(3,al.length),RH=al.length>4?52:64,by=H-18-rows*RH-132,y0=by-8;
  {const g=c.createLinearGradient(0,by-70,0,by+40);g.addColorStop(0,'rgba(4,6,15,0)');g.addColorStop(1,'rgba(4,6,15,.92)');c.fillStyle=g;c.fillRect(0,by-70,W,110);c.fillStyle='rgba(4,6,15,.92)';c.fillRect(0,by+40,W,H-by-40);}
  // topo: rodada, tempo, jogadores
  const humans=G.list.filter(p=>!p.bot&&p.team).length;glass(c,W-330,24,306,64,32);txt(c,`RODADA ${G.round}`,W-308,56,26,'#ffd34d');txt(c,`⏱ ${fmtT(G.roundT)}`,W-140,56,28,G.roundT<=10?'#ff6b6b':'#fff');
  glass(c,W-330,96,306,46,23,.55);txt(c,`👥 ${humans} jogadores · meta ${SET.win}%`,W-177,119,20,'#cfe0ff','center',700);
  // legenda de presentes (gira)
  const L=LEGEND[G.legendI%LEGEND.length],la=Math.min(1,G.legendT*3,(4-G.legendT)*3);c.globalAlpha=cl(la,0,1);glass(c,24,24,470,96,22);
  txt(c,L.e,64,72,46,'#fff','center');txt(c,L.t,104,52,26,'#ffd34d');txt(c,L.d,104,90,22,'#fff','left',700);c.globalAlpha=1;
  // feed de presentes (esquerda, acima do HUD)
  let fy=y0-90;for(let i=0;i<G.feed.length;i++){const f=G.feed[i];const a=cl(Math.min(f.t*4,(7-f.t)),0,1);if(a<=0)continue;c.globalAlpha=a;const w=f.sys?440:500;
    const gg=c.createLinearGradient(24,0,24+w,0);gg.addColorStop(0,'rgba(10,12,30,.85)');gg.addColorStop(1,'rgba(10,12,30,0)');rr(c,24,fy-38,w,76,38);c.fillStyle=gg;c.fill();
    avatar(c,f.p,62,fy,32,f.c);txt(c,f.p.name||'?',106,fy-15,24,'#fff');txt(c,f.txt,106,fy+17,19,'#cfd6ee','left',600);
    if(f.e){txt(c,f.e,w-120,fy,48,'#fff','center');txt(c,'x'+f.n,w-70,fy+4,42,'#fff','left',900);}
    c.globalAlpha=1;fy-=88;}
  // faixa da rodada + destaque
  const bg=c.createLinearGradient(0,by,W,by);bg.addColorStop(0,'rgba(255,60,120,0)');bg.addColorStop(.5,'rgba(255,60,160,.9)');bg.addColorStop(1,'rgba(255,60,120,0)');c.fillStyle=bg;c.fillRect(0,by,W,3);
  glass(c,24,by+14,140,40,12,.8);txt(c,`RODADA ${G.round}`,94,by+34,20,'#fff','center',900);
  if(G.hi&&G.time-G.hiT<20){c.globalAlpha=cl(20-(G.time-G.hiT),0,1);const g=c.createLinearGradient(180,0,W,0);g.addColorStop(0,'#ffe48a');g.addColorStop(1,'#ff9f1a');txt(c,G.hi.slice(0,44),180,by+34,26,g,'left',900);c.globalAlpha=1;}
  // barra de habilidades
  const ay=by+66,AB=[['tempestade','🌪️','TEMPESTADE'],['meteoro','☄️','METEOROS'],['gelo','❄️','GELO'],['terremoto','👑','TERREMOTO']],aw=(W-48-30)/4;
  AB.forEach(([k,e,n],i)=>{const x=24+i*(aw+10),on=G.ab[k]>G.time;glass(c,x,ay,aw,52,14,on?.9:.6);if(on){c.globalCompositeOperation='lighter';rr(c,x,ay,aw,52,14);c.fillStyle='rgba(255,200,80,'+(.25+.15*Math.sin(G.time*8))+')';c.fill();c.globalCompositeOperation='source-over';}
    txt(c,e,x+30,ay+27,28,'#fff','center');txt(c,n,x+54,ay+27,18,on?'#ffe48a':'#9aa6c8','left',900);});
  // ranking dos times
  const ry=ay+66,rh=RH;
  al.forEach((t,i)=>{const y=ry+i*rh,h=rh-8,cy=y+h/2;const g=c.createLinearGradient(24,0,W-24,0);g.addColorStop(0,hexA(t.c,.38));g.addColorStop(.6,'rgba(10,12,30,.75)');g.addColorStop(1,'rgba(10,12,30,.85)');
    rr(c,24,y,W-48,h,h/2);c.fillStyle=g;c.fill();c.lineWidth=2;c.strokeStyle=hexA(t.hi,.5);c.stroke();
    txt(c,String(i+1),52,cy,h*.5,'#ffd34d','center',900);c.drawImage(t.spr.icon,72,cy-h*.42,h*.84,h*.84);txt(c,t.n,74+h*.9,cy,h*.42,t.hi,'left',900);
    const bx=320,bw=260,pct=teamPct(t);rr(c,bx,cy-9,bw,18,9);c.fillStyle='rgba(255,255,255,.1)';c.fill();
    const fw=Math.max(18,bw*Math.min(1,pct/Math.max(1,+SET.win)));const bgd=c.createLinearGradient(bx,0,bx+fw,0);bgd.addColorStop(0,t.dk);bgd.addColorStop(.7,t.c);bgd.addColorStop(1,'#fff');rr(c,bx,cy-9,fw,18,9);c.fillStyle=bgd;c.fill();
    txt(c,pct.toFixed(0)+'%',bx+bw+14,cy,h*.42,'#fff','left',900);txt(c,'👤'+teamPlayers(t).length,bx+bw+100,cy,h*.34,'#cfe0ff','left',800);txt(c,'👑'+t.wins,bx+bw+175,cy,h*.34,'#ffd34d','left',800);
    const tg=topGifter(t);if(tg){avatar(c,tg,W-24-h/2-4,cy,h/2-2,tg.stage>=5?'#ffd34d':t.hi);txt(c,tg.name,W-24-h-12,cy,h*.3,'#fff','right',800);}});
  if(G.frozen){txt(c,`❄️ ${G.frozen.t.n} congelado ${Math.ceil(G.frozen.until-G.time)}s`,W/2,y0-30,26,'#cdefff','center',900);}}
function drawBanner(c){const b=G.banner;if(!b)return;b.t=G.time-b.t0;if(b.t>b.life){G.banner=null;return;}const k=b.t,s=k<.25?ease(k/.25)*1.1:k<.4?1.1-(k-.25)/.15*.1:1;
  c.globalAlpha=cl((b.life-k)*3,0,1);c.save();c.translate(W/2,MAPH*.42);c.scale(s,s);const w=Math.min(1000,40+b.txt.length*30);
  const g=c.createLinearGradient(-w/2,0,w/2,0);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(.2,'rgba(5,8,22,.85)');g.addColorStop(.8,'rgba(5,8,22,.85)');g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.fillRect(-w/2,-50,w,100);
  c.fillStyle=b.c;c.fillRect(-w*.35,-52,w*.7,3);c.fillRect(-w*.35,49,w*.7,3);txt(c,b.txt,0,2,Math.min(54,1000/b.txt.length*1.6),b.c,'center',900);c.restore();c.globalAlpha=1;}
function drawWin(c){const t=G.winner;c.fillStyle='rgba(3,5,14,.72)';c.fillRect(0,0,W,H);const cy=MAPH*.36;
  c.globalCompositeOperation='lighter';c.globalAlpha=.6+.2*Math.sin(G.time*3);const gs=760;c.drawImage(glowSpr(t.c),W/2-gs/2,cy-gs/2,gs,gs);c.globalAlpha=1;c.globalCompositeOperation='source-over';
  c.drawImage(CROWN,W/2-130,cy-300,260,195);txt(c,'🏆 VITÓRIA!',W/2,cy-50,64,'#ffd34d','center',900);txt(c,`TIME ${t.n}`,W/2,cy+30,92,t.hi,'center',900);
  txt(c,`${teamPct(t).toFixed(0)}% do mapa · ${t.wins} 👑`,W/2,cy+110,32,'#fff','center',800);
  (G.winTop||[]).forEach((p,i)=>{const x=W/2+(i-(G.winTop.length-1)/2)*260,y=cy+250;avatar(c,p,x,y,i===0?70:56,i===0?'#ffd34d':t.hi);txt(c,(i===0?'🥇 ':i===1?'🥈 ':'🥉 ')+p.name,x,y+(i===0?100:84),26,'#fff','center',800);});
  txt(c,`Próxima rodada em ${Math.ceil(G.winT)}…`,W/2,cy+420,30,'#cfe0ff','center',700);}
/* ============================ INTERFACE (padrão dos outros jogos) ============================ */
const GH_KEY=PFX+'-gifts';let gh=[];try{gh=JSON.parse(localStorage.getItem(GH_KEY)||'[]');}catch(e){gh=[];}let ghLast='';
function ghLog(u,g,n,c){const k=u.id+'|'+g+'|'+n,now=Date.now();if(ghLast===k&&now-(ghLog.t||0)<5000)return;ghLast=k;ghLog.t=now;
  let live='';try{live=(JSON.parse(localStorage.getItem(PFX+'-cfg')||'{}').u)||'';}catch(e){}
  gh.push({t:now,l:live,u:u.name||u.uq||'?',g:String(g||'?'),n:Math.max(1,+n||1),c:+c||0});if(gh.length>5000)gh.splice(0,gh.length-5000);
  try{localStorage.setItem(GH_KEY,JSON.stringify(gh));}catch(e){}if(!$('cfg').hidden&&$('ghBox').open)ghRender();}
function ghRender(){const sum=$('ghSum'),list=$('ghList');if(!gh.length){sum.textContent='Nenhum ainda.';list.innerHTML='';return;}
  let coins=0;const by={};gh.forEach(r=>{coins+=r.c*r.n;by[r.g]=(by[r.g]||0)+r.n;});
  sum.innerHTML='<b>'+gh.length+'</b> envios · <b>'+coins+'</b> moedas<br>'+Object.keys(by).sort((a,b)=>by[b]-by[a]).slice(0,5).map(k=>esc(k)+' x'+by[k]).join(', ');
  list.innerHTML=gh.slice(-200).reverse().map(r=>{const dt=new Date(r.t);return dt.toLocaleDateString('pt-BR')+' '+dt.toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'})+' · '+esc(r.u)+' · '+esc(r.g)+' x'+r.n+' ('+(r.c*r.n)+' moedas)'+(r.l?' · @'+esc(r.l):'');}).join('<br>');}
function fs(toggle){try{const d=document.documentElement;if(toggle&&document.fullscreenElement){document.exitFullscreen();return;}
  if(!document.fullscreenElement&&d.requestFullscreen)d.requestFullscreen({navigationUI:'hide'}).catch(()=>{});screen.orientation&&screen.orientation.lock&&screen.orientation.lock('portrait').catch(()=>{});}catch(_){}}
let wl=null;async function wake(){try{if('wakeLock' in navigator&&!wl){wl=await navigator.wakeLock.request('screen');wl.addEventListener('release',()=>wl=null);}}catch(_){}}
function closeCfg(){$('cfg').hidden=true;$('intro').hidden=true;}
function syncCfg(){$('sSom').checked=SET.som;$('sMus').checked=SET.musica;$('vol').value=SET.vol;$('sQ').value=SET.q;$('sCam').checked=SET.cam;$('sBots').checked=SET.bots;
  $('sWin').value=SET.win;$('sTime').value=SET.time;$('sMax').value=SET.max;$('volB').textContent=SET.som?'🔊':'🔇';}
function startGame(test){G.test=!!test;audioUnlock();fs();wake();closeCfg();$('tbar').hidden=!test;$('tstB').classList.toggle('act',!!test);G.auto=!!test;syncAutoBtn();
  if(test)toast('🧪 Modo teste: a simulação manda chat, curtidas e presentes falsos');}
function bindUI(){const sv=JSON.parse(localStorage.getItem(PFX+'-cfg')||'{}');if(sv.u){$('u').value=sv.u;$('iu').value=sv.u;}if(sv.k){$('k').value=sv.k;$('ik').value=sv.k;}
  syncCfg();
  $('go').onclick=()=>{const u=$('u').value.trim().replace(/^@/,''),k=$('k').value.trim();if(!u||!k){setStatus('Preencha o @ e a chave do Euler');return;}
    localStorage.setItem(PFX+'-cfg',JSON.stringify({u,k}));startGame(false);connect(u,k);};
  $('iConn').onclick=()=>{const u=$('iu').value.trim().replace(/^@/,''),k=$('ik').value.trim();if(!u||!k){$('ist').textContent='⚠️ Preencha o seu @ e a chave do Euler';return;}
    $('u').value=u;$('k').value=k;localStorage.setItem(PFX+'-cfg',JSON.stringify({u,k}));startGame(false);connect(u,k);};
  $('demo').onclick=()=>startGame(true);
  $('iTF').onclick=()=>{startGame(false);connectTF();};$('sTF').onclick=()=>{startGame(false);connectTF();};
  $('hL').onclick=()=>{const u=$('u').value.trim().replace(/^@/,''),k=$('k').value.trim();if(!u||!k)return setStatus('Preencha o @ e a chave');
    const t=$('lnk');t.hidden=false;t.value=location.href.split('#')[0].split('?')[0]+'#u='+encodeURIComponent(u)+'&k='+encodeURIComponent(k);t.select();};
  $('cfgB').onclick=()=>{$('cfg').hidden=!$('cfg').hidden;if(!$('cfg').hidden)syncCfg();};$('cfgX').onclick=()=>{$('cfg').hidden=true;};
  $('fs').onclick=()=>fs(true);
  $('volB').onclick=()=>{audioUnlock();SET.som=!SET.som;saveSet();setVol();syncCfg();};
  $('tstB').onclick=()=>{const t=$('tbar');t.hidden=!t.hidden;$('tstB').classList.toggle('act',!t.hidden);};
  $('sSom').onchange=e=>{SET.som=e.target.checked;saveSet();setVol();syncCfg();};$('sMus').onchange=e=>{SET.musica=e.target.checked;saveSet();setVol();};
  $('vol').oninput=e=>{SET.vol=+e.target.value;SET.som=true;saveSet();setVol();};
  $('sQ').onchange=e=>{SET.q=e.target.value;QUAL.idx=SET.q==='auto'?0:+SET.q;saveSet();applyQuality();};
  $('sCam').onchange=e=>{SET.cam=e.target.checked;saveSet();if(!SET.cam)camOverview();};
  $('sBots').onchange=e=>{SET.bots=e.target.checked;saveSet();balanceBots();};
  $('sWin').onchange=e=>{SET.win=+e.target.value;saveSet();};$('sTime').onchange=e=>{SET.time=+e.target.value;saveSet();};$('sMax').onchange=e=>{SET.max=+e.target.value;saveSet();};
  $('sNext').onclick=()=>{$('cfg').hidden=true;newRound(false);};
  $('sZero').onclick=()=>{if(!confirm('Zerar o placar (vitórias e evolução de todos)?'))return;for(const t of G.teams)t.wins=0;for(const p of G.list){p.likes=0;p.roses=0;p.coins=0;p.stage=0;p.evo=0;p.rT=22;}toast('🗑️ Placar zerado');};
  $('sExit').onclick=()=>{if(!confirm('Sair do jogo? A conexão com a live será fechada.'))return;try{ws&&ws.close();tf&&tf.close();}catch(_){}wsCfg=null;G.test=false;G.auto=false;
    try{if(document.fullscreenElement)document.exitFullscreen();}catch(_){}$('cfg').hidden=true;$('tbar').hidden=true;$('intro').hidden=false;setStatus('Desconectado · os bots jogam sozinhos');};
  const b=$('ghBox');b.addEventListener('toggle',()=>{if(b.open)ghRender();});
  $('ghCsv').onclick=()=>{const rows=[['data','hora','live','quem','presente','qtd','moedas']].concat(gh.map(r=>{const dt=new Date(r.t);return[dt.toLocaleDateString('pt-BR'),dt.toLocaleTimeString('pt-BR'),r.l,r.u,r.g,r.n,r.c*r.n];}));
    const csv=rows.map(a=>a.map(x=>'"'+String(x).replace(/"/g,'""')+'"').join(';')).join('\n');const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+csv],{type:'text/csv'}));a.download='presentes-guerra-de-cores.csv';document.body.appendChild(a);a.click();a.remove();};
  $('ghClear').onclick=()=>{if(confirm('Apagar todo o histórico de presentes?')){gh=[];try{localStorage.removeItem(GH_KEY);}catch(e){}ghRender();}};
  document.addEventListener('pointerdown',()=>{audioUnlock();wake();$('bar').classList.add('on');clearTimeout(bindUI.t);bindUI.t=setTimeout(()=>$('bar').classList.remove('on'),4000);},{passive:true});
  addEventListener('keydown',e=>{if(e.target.tagName==='INPUT'||e.target.tagName==='TEXTAREA'||e.target.tagName==='SELECT')return;const k=e.key.toLowerCase();
    if(k==='s'){$('cfg').hidden=!$('cfg').hidden;if(!$('cfg').hidden)syncCfg();e.preventDefault();return;}
    if(!$('tbar').hidden){const t=TESTS.find(x=>x[1]===k);if(t){t[2]();e.preventDefault();}}});
  const hp=new URLSearchParams(location.hash.slice(1));if(hp.get('u')&&hp.get('k')){$('u').value=hp.get('u');$('k').value=hp.get('k');startGame(false);connect(hp.get('u').replace(/^@/,''),hp.get('k'));}
  if(new URLSearchParams(location.search).has('teste'))startGame(true);}
/* ============================ TESTE (eventos falsos pelo MESMO caminho da live) ============================ */
const FAKE=['Juninho','Mariana','Zé','Lucas','Bia','Rafa','Kaio','Duda','Thiago','Lari','Pedrão','Gabi','Matheus','Nanda','Vitor','Luana','Caio','Isa','Davi','Clara','Edinho','Sargento','Medicine','Brayan'];
let fakeN=0;
function fakeUser(i){const n=i!=null?i:fakeN++;return{userId:String(7000000+n),uniqueId:'teste_'+n,nickname:FAKE[n%FAKE.length]+(n>=FAKE.length?' '+(n/FAKE.length|0):'')};}
function fakeJoined(){const L=G.list.filter(p=>!p.bot&&p.team);if(!L.length)return fakeUser();const p=pick(L);const n=+String(p.id).replace(/\D/g,'')-7000000;return fakeUser(n>=0&&n<1e5?n:undefined);}
function sendFake(o){onFrame(JSON.stringify(o));}
function gift(name,dia,n){const u=fakeJoined();sendFake({type:'gift',data:{user:u,giftName:name,diamondCount:dia,repeatCount:n||1,repeatEnd:true,giftType:1}});}
const TESTS=[
  ['💬 Entrar (cor)','j',()=>sendFake({type:'chat',data:{user:fakeUser(),comment:pick(['vermelho','verde','azul','1','2','3'])}})],
  ['👥 +10 jogadores','p',()=>{for(let i=0;i<10;i++)sendFake({type:'chat',data:{user:fakeUser(),comment:pick(aliveTeams().map(t=>t.k))}});}],
  ['🎨 Cor nova','n',()=>{const free=COLORS.filter(c=>!teamByKey(c.k));if(free.length)sendFake({type:'chat',data:{user:fakeUser(),comment:pick(free).k}});}],
  ['❤️ 50 curtidas','l',()=>sendFake({type:'like',data:{user:fakeJoined(),likeCount:50}})],
  ['🌹 Rosa','1',()=>gift('Rose',1,1)],
  ['🌹 5 Rosas','2',()=>{const u=fakeJoined();for(let i=1;i<=5;i++)setTimeout(()=>sendFake({type:'gift',data:{user:u,giftName:'Rose',diamondCount:1,repeatCount:i,repeatEnd:i===5,giftType:1}}),i*150);}],
  ['⚡ Rajada (5)','3',()=>gift('Finger Heart',5,1)],
  ['☄️ Meteoros (20)','4',()=>gift('Perfume',20,1)],
  ['❄️ Gelo (100)','5',()=>gift('Confetti',100,1)],
  ['🌪️ Tempestade (300)','6',()=>gift('Corgi',299+1,1)],
  ['👑 Terremoto (1000)','7',()=>gift('Lion',29999,1)],
  ['🔁 Combo 15 rosas','c',()=>{const u=fakeJoined();for(let i=1;i<=15;i++)setTimeout(()=>sendFake({type:'gift',data:{user:u,giftName:'Rose',diamondCount:1,repeatCount:i,repeatEnd:i===15,giftType:1}}),i*110);}],
  ['🏁 Fim da rodada','f',()=>{if(G.phase==='play')endRound(aliveTeams().sort((a,b)=>b.tiles-a.tiles)[0]);}],
  ['🎥 Passear câmera','v',()=>{CAM.next=0;CAM.mode='over';CAM.ev=null;}],
  ['🤖 Simulação: LIGADA','a',()=>{G.auto=!G.auto;syncAutoBtn();}],
];
function syncAutoBtn(){const b=$('autoBtn');if(b){b.innerHTML=(G.auto?'🤖 Simulação: LIGADA':'🤖 Simulação: DESLIGADA')+'<kbd>A</kbd>';b.classList.toggle('act',G.auto);}}
function buildTest(){const T=$('tgrid');for(const [n,k,f] of TESTS){const b=document.createElement('button');b.innerHTML=n+`<kbd>${k.toUpperCase()}</kbd>`;b.onclick=e=>{e.stopPropagation();audioUnlock();f();};if(k==='a')b.id='autoBtn';T.appendChild(b);}}
function autoSim(dt){if(!G.auto||G.phase!=='play')return;G.autoT-=dt;if(G.autoT>0)return;G.autoT=rnd(.35,1.1);const r=Math.random(),humans=G.list.filter(p=>!p.bot).length;
  if(r<.3||humans<8){const ks=aliveTeams().map(t=>t.k);let k=pick(ks);if(Math.random()<.06){const free=COLORS.filter(c=>!teamByKey(c.k));if(free.length)k=pick(free).k;}
    if(humans<45)sendFake({type:'chat',data:{user:fakeUser(),comment:Math.random()<.2?COLORS.find(c=>c.k===k).num:k}});}
  else if(r<.75)sendFake({type:'like',data:{user:fakeJoined(),likeCount:ri(5,40)}});
  else if(r<.93)gift('Rose',1,ri(1,3));else if(r<.97)gift('Finger Heart',5,1);else if(r<.985)gift('Perfume',20,1);else if(r<.993)gift('Confetti',100,1);else if(r<.997)gift('Corgi',300,1);else gift('Lion',1000,1);}
/* ============================ LAÇO ============================ */
let last=performance.now();const DTMAX=+(new URLSearchParams(location.search).get('dtmax'))||.05;
function frame(now){requestAnimationFrame(frame);const real=(now-last)/1000,dt=Math.min(DTMAX,real);last=now;if(document.hidden)return;perf(Math.min(real,1));
  G.time+=dt;G.legendT+=dt;if(G.legendT>4){G.legendT=0;G.legendI++;}
  for(const f of G.feed)f.t+=dt;G.feed=G.feed.filter(f=>f.t<7);
  if(G.phase==='play')updPlayers(dt);updFx(dt);updRound(dt);updCam(dt);autoSim(dt);
  draw();}
function init(){resize();buildMap();buildBg();buildCommonSprites();for(const k of BASE)newTeam(k);newRound(true);buildTest();bindUI();
  CAM.x=W/2;CAM.y=MAPH/2;$('load').remove();requestAnimationFrame(frame);}
addEventListener('resize',()=>{const oldMH=MH;resize();buildBg();if(MH!==oldMH){/* mapa mantém o tamanho original */MH=MAPH;}});
try{init();}catch(e){console.error(e);const b=$('err');b.hidden=false;b.textContent='Erro ao iniciar: '+e.message;}
window.GDC={G,TILES,COLORS,onChat,onGift,onLike,sendFake,newRound};
