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
const SET=Object.assign({som:true,musica:true,vol:.8,q:'auto',cam:true,bots:true,liveBots:false,win:60,time:240,max:8},
  (()=>{try{return JSON.parse(localStorage.getItem(PFX+'-set')||'{}');}catch(_){return{};}})());
SET.max=3;   // só 3 cores: vermelho, verde, azul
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
  {min:1,max:4,k:'rosa',e:'🌹',t:'Rosa',d:'cresce e evolui · 5 = CAMPEÃO 👑'},
  {min:5,max:19,k:'raio',e:'⚡',t:'Coração',d:'vira guerreiro e dispara raios'},
  {min:20,max:99,k:'meteoro',e:'☄️',t:'Perfume',d:'CHUVA DE METEOROS no inimigo'},
  {min:100,max:299,k:'gelo',e:'❄️',t:'Confete',d:'ERA DO GELO: congela o líder'},
  {min:300,max:999,k:'tempestade',e:'🌪️',t:'Corgi',d:'TEMPESTADE de raios'},
  {min:1000,max:1e9,k:'terremoto',e:'👑',t:'Leão',d:'TERREMOTO DA COROA'},
];
const LEGEND=[{e:'💬',t:'Digite uma COR',d:'vermelho, verde ou azul'},{e:'⚔️',t:'Mais força',d:'empurra a outra cor'},{e:'❤️',t:'Curtidas',d:'evoluem e atiram mais forte'}];
const GSHORT={rosa:['Rosa','+1 nível'],raio:['Coração','Raios'],meteoro:['Perfume','Meteoros'],gelo:['Confete','Congela'],tempestade:['Corgi','Tempestade'],terremoto:['Leão','Terremoto']};   // só o básico: presente + ação (vale qualquer presente da mesma faixa de moedas)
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
const G={time:0,test:false,live:false,players:{},list:[],teams:[],round:1,roundT:0,phase:'play',winT:0,winner:null,shake:0,shakeHold:0,gb:null,
  feed:[],banner:null,hi:'',hiT:0,ab:{},frozen:null,storm:null,openQ:[],legendI:0,legendT:0,auto:false,autoT:0};
const W=1080;let H=1920,MH=1420;                     // tela lógica (largura fixa 1080) e altura do mapa
/* ============================ QUALIDADE ============================ */
// começa no máximo; desce um degrau se ficar <45 fps por 6 s, sobe com 58+ fps por 20 s (mesma regra dos outros jogos)
const QLEV=[{n:'Ultra',s:1,tile:1.25,parts:900,beams:48,sheen:1,glow:1},{n:'Alta',s:.85,tile:1,parts:650,beams:36,sheen:1,glow:1},
  {n:'Média',s:.7,tile:.85,parts:420,beams:26,sheen:0,glow:1},{n:'Leve',s:.55,tile:.7,parts:240,beams:16,sheen:0,glow:0}];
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
function partition(teams){   // v4: cunhas a partir do centro: cada time começa com UMA região grande e contínua
  const n=teams.length,cx=W/2,cy=MAPH/2,off=rnd(0,Math.PI*2),TAU=Math.PI*2;
  for(const tile of TILES){let a=Math.atan2((tile.cy-cy)/MAPH,(tile.cx-cx)/W)-off;a=((a%TAU)+TAU)%TAU;
    tile.owner=teams[Math.min(n-1,Math.floor(a/TAU*n))].i;tile.prog=0;tile.flash=0;tile.ice=0;}
  RES.clear();recount();consolidate();FLASH.length=0;for(const t of TILES)t.flash=0;}
function recount(){for(const t of G.teams)t.tiles=0;for(const tile of TILES)if(tile.owner>=0)G.teams[tile.owner].tiles++;}
function setOwner(tile,ti,quiet){if(tile.owner===ti)return;const old=tile.owner;tile.ice=0;TDIRTY=true;if(old>=0)G.teams[old].tiles--;tile.owner=ti;tile.prog=0;tile.pt=-1;if(ti>=0)G.teams[ti].tiles++;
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
    // v4: nasce na BEIRA do mapa, dentro do maior time, o mais longe possível dos outros times (região contínua)
    const own=TILES.filter(x=>x.owner===fromT.i),d=new Map(),q=[];
    for(const c of own)if(c.nb.some(m=>m.owner!==fromT.i)){d.set(c.id,0);q.push(c);}
    for(let h=0;h<q.length;h++)for(const m of q[h].nb)if(m.owner===fromT.i&&!d.has(m.id)){d.set(m.id,d.get(q[h].id)+1);q.push(m);}
    const edge=own.filter(c=>c.nb.length<5||c.cx<CS*.8||c.cx>W-CS*.8||c.cy<CS*.8||c.cy>MAPH-CS*.8);
    let best=null,bs=-1;for(const c of (edge.length?edge:own)){const v=(d.has(c.id)?d.get(c.id):30)+Math.random()*.8;if(v>bs){bs=v;best=c;}}seed=best;}
  const want=Math.min(Math.max(16,Math.round(TILES.length*.055)),fromT?Math.floor(fromT.tiles*.5):999),got=[seed],seen=new Set([seed.id]);
  for(let q=0;q<got.length&&got.length<want;q++)for(const m of got[q].nb)if(!seen.has(m.id)&&(m.owner<0||m.owner===(fromT?fromT.i:-1))&&got.length<want){seen.add(m.id);got.push(m);}
  got.forEach((x,n)=>G.openQ.push({tile:x,ti:t.i,at:G.time+.35+n*.05}));
  t.tiles=0;t.seed={x:seed.cx,y:seed.cy};t.pending=got.length;
  fx({k:'open',x:seed.cx,y:seed.cy,c:t.c,life:2.2,r:0});burst(seed.cx,seed.cy,t.hi,40,420);
  banner(`🎨 NOVO TIME: ${t.n}!`,t.c,2.8);sfx('open');camFocus(seed.cx,seed.cy,1.45,4);balanceBots();return t;}
/* ============================ TERRITÓRIO (empurra-empurra, v4) ============================ */
// Cada time é UMA região contínua. Toda conquista (curtidas, raios, rosas, meteoros, tempestade, terremoto)
// só pega peças inimigas ENCOSTADAS na borda do atacante e avança como onda da borda para dentro. Nunca cria ilhas.
const RES=new Map();let TDIRTY=false;      // RES: peça já reservada por um ataque em andamento (prévia) → time
function canGain(t){return !!(t&&t.alive&&!(G.frozen&&G.frozen.t===t));}   // time congelado não conquista
// "frente de batalha": peças inimigas coladas no território do time
function frontierOf(t,victim){const out=[];if(!t)return out;const ti=t.i;
  for(const c of TILES){if(c.owner===ti||RES.has(c.id))continue;if(victim&&c.owner!==victim.i)continue;
    for(const m of c.nb)if(m.owner===ti){out.push(c);break;}}return out;}
// plano de avanço: n peças a partir da borda mais perto de (x,y). Cresce mais ao longo da borda que para dentro
// (faixa colada na borda). pd = camada (0 = encosta no atacante); cada peça tem um "pai" numa camada anterior.
function planPush(t,n,x,y,victim){if(!canGain(t)||n<=0)return[];
  let F=frontierOf(t,victim);if(!F.length&&victim){victim=null;F=frontierOf(t,null);}if(!F.length)return[];
  let s=null;if(x==null)s=pick(F);else{let bd=1e18;for(const c of F){const d=(c.cx-x)**2+(c.cy-y)**2;if(d<bd){bd=d;s=c;}}}
  const inF=new Set();for(const c of F)inF.add(c.id);
  const seen=new Set([s.id]),open=[s],plan=[];s.pd=0;
  while(plan.length<n&&open.length){let bi=0,bs=1e18;
    for(let i=0;i<open.length;i++){const c=open[i],sc=Math.hypot(c.cx-s.cx,c.cy-s.cy)+c.pd*CS*.8;if(sc<bs){bs=sc;bi=i;}}
    const c=open[bi];open[bi]=open[open.length-1];open.pop();plan.push(c);
    for(const m of c.nb){if(m.owner===t.i||seen.has(m.id)||RES.has(m.id))continue;if(victim&&m.owner!==victim.i)continue;
      seen.add(m.id);m.pd=inF.has(m.id)?0:c.pd+1;open.push(m);}}
  return plan;}
// ataque: prévia (peças piscando na cor do atacante com "-N", na borda dele) e depois viram em cascata da borda para dentro
function pushFront(t,n,o){o=o||{};const plan=planPush(t,Math.round(n),o.x,o.y,o.victim);if(!plan.length)return plan;
  const pre=o.pre!=null?o.pre:(plan.length>=6?.6:0),step=o.step||.075,t0=G.time+pre;let maxd=0,sx=0,sy=0;
  for(const c of plan){RES.set(c.id,t.i);if(c.pd>maxd)maxd=c.pd;sx+=c.cx;sy+=c.cy;
    G.openQ.push({tile:c,ti:t.i,at:t0+c.pd*step+Math.random()*step*.55,push:1,gold:o.gold});}
  plan.x=sx/plan.length;plan.y=sy/plan.length;
  if(pre>0&&plan.length>=3)fx({k:'preview',tiles:plan,team:t,c:t.c,hi:t.hi,n:plan.length,x:plan.x,y:plan.y,pre,life:pre+maxd*step+.5});
  return plan;}
// garante UMA região por time: um bolsão que ficou solto é absorvido pelo vizinho que mais encosta nele
function consolidate(){TDIRTY=false;let fixed=false;
  for(let pass=0;pass<6;pass++){const comp=new Int32Array(TILES.length).fill(-1),by={};fixed=false;
    for(const c of TILES){if(c.owner<0||comp[c.id]>=0)continue;const L=[c];comp[c.id]=c.id;
      for(let q=0;q<L.length;q++)for(const m of L[q].nb)if(m.owner===c.owner&&comp[m.id]<0){comp[m.id]=c.id;L.push(m);}
      (by[c.owner]||(by[c.owner]=[])).push(L);}
    for(const k in by){const parts=by[k];if(parts.length<2)continue;parts.sort((a,b)=>b.length-a.length);
      for(let i=1;i<parts.length;i++){const cnt={};for(const c of parts[i])for(const m of c.nb)if(m.owner>=0&&m.owner!==+k)cnt[m.owner]=(cnt[m.owner]||0)+1;
        let best=-1,bc=0;for(const o in cnt)if(cnt[o]>bc&&G.teams[o].alive){bc=cnt[o];best=+o;}if(best<0)continue;
        for(const c of parts[i]){RES.delete(c.id);setOwner(c,best,true);}fixed=true;}
      if(fixed)break;}
    if(!fixed)break;}
  TDIRTY=fixed;}
// tiro/raio/meteoro mira a frente de batalha; espalha os alvos (longe dos últimos)
function pickFront(team,avoid){const F=frontierOf(team);if(!F.length)return null;let best=null,bs=-1;
  for(let n=0;n<14;n++){const c=F[(Math.random()*F.length)|0];let md=400;if(avoid)for(const a of avoid){const d=Math.hypot(a.x-c.cx,a.y-c.cy);if(d<md)md=d;}
    const sc=md+Math.random()*40;if(sc>bs){bs=sc;best=c;}}return best;}
function frontierNear(p,range,avoid,F){F=F||frontierOf(p.team);let best=null,bd=1e18;
  for(const c of F){if(avoid&&avoid.has(c.id))continue;const d=(c.cx-p.x)**2+(c.cy-p.y)**2;if(d>range*range)continue;const sc=d*rnd(.5,1.5);if(sc<bd){bd=sc;best=c;}}return best;}
// teste: cada time vivo tem UMA região? (lista os que não têm)
function connCheck(){const bad=[];for(const t of aliveTeams()){const own=TILES.filter(c=>c.owner===t.i);if(!own.length){if(!t.pending)bad.push(t.k+':0');continue;}
  const seen=new Set([own[0].id]),q=[own[0]];for(let h=0;h<q.length;h++)for(const m of q[h].nb)if(m.owner===t.i&&!seen.has(m.id)){seen.add(m.id);q.push(m);}
  if(seen.size!==own.length)bad.push(t.k+':'+seen.size+'/'+own.length);}return bad;}
/* ============================ FORÇA (empurra-empurra) ============================ */
// força do time = soma dos jogadores (evolução e curtidas contam) + golpes acertados nos últimos segundos.
// Entre duas cores vizinhas, quem tem MAIS força empurra a borda da outra; quanto maior a diferença, mais rápido.
const MOM={},PACC={};
function addForce(t,v){MOM[t.i]=(MOM[t.i]||0)+v;}
function teamForce(t){if(!canGain(t))return 0;let F=0;for(const p of G.list)if(p.team===t&&!p.home)F+=(p.bot?.6:1)*(1+p.stage*.55)*(p.boost>0?1.5:1);return F+(MOM[t.i]||0);}
function updForce(dt){const al=aliveTeams();if(al.length<2)return;const F={};for(const t of al){MOM[t.i]=(MOM[t.i]||0)*Math.exp(-dt/5);F[t.i]=teamForce(t);t.force=F[t.i];}
  const by=borders();
  for(let i=0;i<al.length;i++)for(let j=i+1;j<al.length;j++){const a=al[i],b=al[j];
    // são vizinhas?
    const ba=by[a.i];if(!ba||!ba.list.some(c=>c.nb.some(m=>m.owner===b.i)))continue;
    const diff=F[a.i]-F[b.i],win=diff>=0?a:b,los=win===a?b:a,ad=Math.abs(diff),tot=F[a.i]+F[b.i]+1;
    const rate=Math.min(7,.25+ad*.35+ad/tot*2.2);const key=Math.min(a.i,b.i)+'-'+Math.max(a.i,b.i);
    let acc=PACC[key]||{v:0,w:-1};if(acc.w!==win.i)acc={v:0,w:win.i};acc.v+=dt*rate;PACC[key]=acc;
    if(acc.v>=1){const n=Math.floor(acc.v);acc.v-=n;const mates=G.list.filter(p=>p.team===win&&!p.home);const pl=mates.length?mates[(Math.random()*mates.length)|0]:null;
      pushFront(win,n,{x:pl?pl.x:null,y:pl?pl.y:null,pre:0,victim:los});}}}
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
    r:15,rT:15,boost:0,beamT:rnd(2,4),walk:Math.random()*9,bot:false,img:null,spr:null,pop:0,sendT:-99,evo:0,rd:0};
    p.spr=avatarSprite(p);G.players[u.id]=p;}
  if(u.photo&&!p.img){p.photo=u.photo;const im=new Image();im.referrerPolicy='no-referrer';im.decoding='async';im.onload=()=>{p.img=im;p.spr=avatarSprite(p);};im.src=u.photo;p.img=im;}
  if(u.name&&clean(u.name)!=='anon')p.name=clean(u.name);return p;}
function joinTeam(p,t){if(p.team===t)return;const first=!p.team;p.team=t;if(!G.list.includes(p))G.list.push(p);
  const sp=spawnPoint(t);p.x=sp.x;p.y=sp.y;p.pop=1;p.retT=0;burst(p.x,p.y,t.hi,14,220);sfx('join');
  balanceBots();}
// espalha os nascimentos pelo território do time: entre várias peças, escolhe a mais longe dos colegas
function spawnPoint(t){const own=TILES.filter(x=>x.owner===t.i);if(t.seed&&(!own.length||G.time-t.bornT<3))return{x:t.seed.x+rnd(-40,40),y:t.seed.y+rnd(-40,40)};
  if(!own.length)return{x:rnd(100,W-100),y:rnd(100,MAPH-100)};const mates=G.list.filter(m=>m.team===t);let best=null,bs=-1;
  for(let n=0;n<14;n++){const c=pick(own);let md=1e9;for(const m of mates){const d=(m.x-c.cx)**2+(m.y-c.cy)**2;if(d<md)md=d;}if(md>bs){bs=md;best=c;}}
  return{x:best.cx+rnd(-10,10),y:best.cy+rnd(-10,10)};}
function stageOf(p){let s=0;for(let i=0;i<STAGES.length;i++)if(p.likes>=STAGES[i].likes)s=i;s=Math.max(s,Math.min(5,p.roses),p.evo);return Math.min(5,s);}
// tamanho da bolinha: pequena no começo (mapa legível), cresce com a evolução
function maxHp(p){return (p.bot?60:100)*(1+p.stage*.6);}
function radiusOf(p){return 22.5+p.stage*4.6+Math.min(12,p.roses*1.1)+Math.min(8,Math.sqrt(p.coins)*.8);}
function updStage(p,why){const s=stageOf(p);if(s>p.stage){p.stage=s;p.pop=1;
    if(s===5){banner(`👑 ${p.name} virou CAMPEÃO do ${p.team?p.team.n:''}!`,'#ffd34d',2.6);sfx('champ');ring(p.x,p.y,'#ffd34d',260,1);ring(p.x,p.y,'#fff',180,.7);if(p.team)pushFront(p.team,10,{x:p.x,y:p.y,pre:.5});burst(p.x,p.y,'#ffe68a',60,560);sparkle(p.x,p.y,'#ffe68a',24,240);p.beamT=.4;if(!p.bot)camFocus(p.x,p.y,1.5,3.2);}
    else{sfx('evolve');ring(p.x,p.y,p.team?p.team.hi:'#fff',120,.6);burst(p.x,p.y,p.team?p.team.hi:'#fff',22,300);
      if(!p.bot&&s>=3)feedSys(p,`evoluiu: ${STAGES[s].n}`,p.team);}}
  p.rT=radiusOf(p);}
// Bots: no TESTE completam até 3 por cor. Na LIVE só se ligar "4 bots por cor": cada jogador que entra elimina 1 bot
// da sua cor e eles NÃO voltam, a não ser que a sala fique vazia (nenhum jogador de verdade).
function balanceBots(){const alive=aliveTeams();const anyHuman=G.list.some(p=>!p.bot);
  for(const t of alive){const humans=teamPlayers(t).length;let want=0;
    if(G.test)want=SET.bots?Math.max(0,3-humans):0;
    else if(SET.liveBots){if(!anyHuman||t.botCap==null)t.botCap=4;t.botCap=Math.min(t.botCap,Math.max(0,4-humans));want=t.botCap;}
    let bots=G.list.filter(p=>p.bot&&p.team===t);
    while(bots.length<want){const id='bot'+Math.random().toString(36).slice(2,7);const p={id,name:'',hash:hashStr(id),team:t,x:0,y:0,vx:0,vy:0,tx:0,ty:0,retT:0,likes:0,roses:0,coins:0,stage:0,r:19.5,rT:19.5,boost:0,beamT:9,walk:Math.random()*9,bot:true,pop:1,evo:0};
      const sp=spawnPoint(t);p.x=sp.x;p.y=sp.y;G.list.push(p);bots.push(p);}
    while(bots.length>want){const b=bots.pop();b.dead=true;if(!G.test||G.phase==='play')burst(b.x,b.y,t.c,24,320);}}
  G.list=G.list.filter(p=>!p.dead&&p.team&&p.team.alive||(!p.bot&&p.team&&p.team.alive));}
// fronteira de cada time (peças inimigas/livres coladas no território), recalculada poucas vezes por segundo
// borda de cada time = peças DO PRÓPRIO time que encostam no inimigo. Os jogadores patrulham ali, sem sair da cor.
const BORDER={t:-1,by:{}};
function borders(){if(G.time-BORDER.t<.5)return BORDER.by;BORDER.t=G.time;const by={};
  for(const c of TILES){if(c.owner<0)continue;const a=by[c.owner]||(by[c.owner]={list:[],own:[],sx:0,sy:0,n:0});a.own.push(c);a.sx+=c.cx;a.sy+=c.cy;a.n++;
    for(const m of c.nb)if(m.owner!==c.owner){a.list.push(c);break;}}
  for(const k in by){const a=by[k];a.cx=a.sx/a.n;a.cy=a.sy/a.n;}
  BORDER.by=by;return by;}
// cada jogador vai para um ponto DIFERENTE da borda: longe do alvo dos colegas, perto de si, e na "direção" dele (ângulo próprio)
function pickTarget(p){const t=p.team,b=borders()[t.i];let best=null,bs=-1e18;
  if(b&&b.list.length){if(p.ang==null)p.ang=(p.hash%360)/57.3;const ax=Math.cos(p.ang),ay=Math.sin(p.ang);const mates=G.list.filter(m=>m.team===t&&m!==p);
    for(let n=0;n<16;n++){const c=b.list[(Math.random()*b.list.length)|0];if(c.owner!==t.i)continue;let md=320;for(const m of mates){const d=Math.hypot(m.tx-c.cx,m.ty-c.cy);if(d<md)md=d;}
      const dp=Math.hypot(c.cx-p.x,c.cy-p.y),dx=c.cx-b.cx,dy=c.cy-b.cy,dl=Math.hypot(dx,dy)||1,dir=(dx*ax+dy*ay)/dl;
      const sc=md*1.15-dp*.38+dir*70+Math.random()*30;if(sc>bs){bs=sc;best=c;}}}
  if(!best&&b&&b.own.length)best=pick(b.own);if(!best){p.retT=1;return;}
  // fica um pouco para dentro: entre a peça da borda e a vizinha do mesmo time mais protegida
  let m=null,mc=9;for(const q of best.nb)if(q.owner===t.i){let e=0;for(const r of q.nb)if(r.owner!==t.i)e++;if(e<mc){mc=e;m=q;}}
  const k=m?.5:0;p.tx=lerp(best.cx,m?m.cx:best.cx,k)+rnd(-8,8);p.ty=lerp(best.cy,m?m.cy:best.cy,k)+rnd(-8,8);p.retT=rnd(1.8,3.6);if(Math.random()<.15)p.ang+=rnd(-1,1);}
// perdeu a peça? acha a peça mais perto da própria cor (busca pelos vizinhos) e volta correndo para lá
function goHome(p){const t=p.team;let s=tileAt(p.x,p.y);if(!s){let bd=1e18;for(const c of TILES){const d=(c.cx-p.x)**2+(c.cy-p.y)**2;if(d<bd){bd=d;s=c;}}}
  let f=s.owner===t.i?s:null;const seen=new Set([s.id]),q=[s];
  for(let h=0;h<q.length&&!f;h++)for(const m of q[h].nb){if(seen.has(m.id))continue;seen.add(m.id);if(m.owner===t.i){f=m;break;}q.push(m);}
  if(!f){const sp=spawnPoint(t);p.x=sp.x;p.y=sp.y;return;}
  let g=f;for(const m of f.nb)if(m.owner===t.i&&!m.nb.some(r=>r.owner!==t.i)){g=m;break;}
  p.home={x:g.cx+rnd(-6,6),y:g.cy+rnd(-6,6)};}
// grade espacial para separar as bolinhas sem custo alto
const GRID=new Map(),GCS=90;
function updPlayers(dt){const frozen=G.frozen;
  for(const p of G.list){if(!p.team)continue;{const m=maxHp(p);if(p.hp==null||p.hp>m)p.hp=Math.min(m,p.hp==null?m:p.hp);p.hp=Math.min(m,p.hp+dt*m*.05);}p.r+=(p.rT-p.r)*Math.min(1,dt*4);p.pop=Math.max(0,p.pop-dt*1.6);if(p.hitT>0)p.hitT-=dt;p.walk+=dt*(6+p.stage);
    // voltando para dentro da própria cor (a peça dele foi tomada)
    if(p.home){const dx=p.home.x-p.x,dy=p.home.y-p.y,d=Math.hypot(dx,dy),st=Math.min(d,dt*520);if(d>1){p.x+=dx/d*st;p.y+=dy/d*st;}p.vx=0;p.vy=0;
      if(d<8){p.home=null;p.okx=p.x;p.oky=p.y;p.retT=0;}continue;}
    if(frozen&&frozen.t===p.team){p.vx*=.9;p.vy*=.9;continue;}
    p.boost=Math.max(0,p.boost-dt);p.retT-=dt;
    if(p.retT<=0||Math.hypot(p.tx-p.x,p.ty-p.y)<16)pickTarget(p);
    const sp=(p.bot?55:66)+p.stage*8+(p.boost>0?60:0),dx=p.tx-p.x,dy=p.ty-p.y,d=Math.hypot(dx,dy)||1;
    p.vx+=(dx/d*sp-p.vx)*Math.min(1,dt*3);p.vy+=(dy/d*sp-p.vy)*Math.min(1,dt*3);
    // separação (empurrão suave) já calculada no quadro anterior
    if(p.sx){p.vx+=p.sx*dt;p.vy+=p.sy*dt;}
    p.x=cl(p.x+p.vx*dt,14,W-14);p.y=cl(p.y+p.vy*dt,14,MAPH-14);
    // EMPURRA-EMPURRA: cada jogador empurra a borda na frente dele (evolução e curtidas aceleram; quem congelou o líder empurra o gelo mais rápido)
    // TIROS: todo mundo (bolinha ou campeão, bot ou não) atira no jogador inimigo mais perto; quanto maior, mais forte e mais tiros
    p.beamT-=dt;if(p.beamT<=0){
      if(p.beamBoost>0){p.beamBoost--;p.beamT=rnd(.3,.5);volley(p,p.stage>=5?4:3,p.stage>=5?1.1:.9);}
      else{const st=p.stage,n=st>=5?ri(3,4):st>=4?2:1,pow=p.bot?.3:.35+st*.13;p.beamT=(p.bot?rnd(1.6,2.6):rnd(1.1,1.7))*(1-st*.07)*(p.boost>0?.7:1);volley(p,n,pow);}}}
  separate(dt);
  guardPlayers();}
// ninguém sai da própria cor: se entrou na peça inimiga, volta para a última posição boa; se perdeu a peça, volta correndo
function guardPlayers(){for(const p of G.list){if(!p.team||p.home)continue;const tl=tileAt(p.x,p.y);
    if(!tl||tl.owner===p.team.i){p.okx=p.x;p.oky=p.y;continue;}
    const back=p.okx!=null?tileAt(p.okx,p.oky):null;
    if(back&&back.owner===p.team.i&&Math.hypot(p.okx-p.x,p.oky-p.y)<45){p.x=p.okx;p.y=p.oky;p.vx*=-.2;p.vy*=-.2;if(p.retT>.6)p.retT=.6;}
    else goHome(p);}}
function separate(dt){const L=G.list,n=L.length;GRID.clear();
  for(let i=0;i<n;i++){const p=L[i];p.sx=0;p.sy=0;const k=((p.x/GCS)|0)+((p.y/GCS)|0)*64;let a=GRID.get(k);if(!a){a=[];GRID.set(k,a);}a.push(p);}
  for(let i=0;i<n;i++){const A=L[i];if(!A.team)continue;const gx=(A.x/GCS)|0,gy=(A.y/GCS)|0;
    for(let oy=-1;oy<=1;oy++)for(let ox=-1;ox<=1;ox++){const a=GRID.get(gx+ox+(gy+oy)*64);if(!a)continue;
      for(const B of a){if(B===A||!B.team)continue;const dx=A.x-B.x,dy=A.y-B.y,d2=dx*dx+dy*dy;
        // espaço pessoal: maior entre colegas do mesmo time (eles se espalham pela fronteira)
        const R=A.r+B.r+(A.team===B.team?54:26);if(d2>=R*R)continue;const d=Math.sqrt(d2)||.01,k=1-d/R;
        const push=(A.team===B.team?520:300)*k*k*(B.r/(A.r+B.r))*2;A.sx+=dx/d*push;A.sy+=dy/d*push;
        // sem sobreposição: correção direta
        const hard=(A.r+B.r)*.95;if(d<hard){const o=(hard-d)*(B.r/(A.r+B.r));A.x+=dx/d*o;A.y+=dy/d*o;}}}}
  // bolinhas parecem "presas" no mesmo ponto? empurrão lateral aleatório
  for(const p of L){if(Math.abs(p.sx)+Math.abs(p.sy)>300&&Math.random()<dt*2)p.retT=0;}}
function enemyTileNear(p,range,avoid){return frontierNear(p,range,avoid);}
// rajada: vários raios grossos em alvos diferentes, com clarão na boca e explosão no impacto
// inimigos ao alcance, do mais perto para o mais longe
function enemiesNear(p,range){const out=[];for(const q of G.list){if(!q.team||q.team===p.team||q.home)continue;const d=Math.hypot(q.x-p.x,q.y-p.y);if(d<range)out.push([d,q]);}
  out.sort((a,b)=>a[0]-b[0]);return out.map(a=>a[1]);}
function volley(p,n,pow){if(!p.team)return;const E=enemiesNear(p,300+p.stage*45+pow*120);if(!E.length)return;let shots=0;
  for(let i=0;i<n;i++){const q=E[i%E.length];setTimeout(()=>{if(p.team&&p.team.alive&&q.team)fireBeam(p,q,pow);},i*95);shots++;}
  if(shots&&pow>=.6)fx({k:'muzzle',p,life:.28+n*.09,c:p.team.hi,pow});}
// tiro: vai do atirador até o JOGADOR inimigo (não no chão)
function fireBeam(p,q,pow){pow=pow||1;if(!q||!q.team)return;let nb=0;for(const f of FX)if(f.k==='beam')nb++;
  const sx=p.x,sy=p.y-p.r*.2,f={k:'beam',x:sx,y:sy,x2:q.x,y2:q.y,c:p.stage>=5?'#ffd34d':p.team.c,hi:p.team.hi,life:.32+pow*.12,w:pow,hit:0,team:p.team,tgt:q,src:p};
  if(nb<Q.beams)fx(f);else setTimeout(()=>beamHit(f),70);
  if(pow>=.5)sparkle(sx,sy,p.team.hi,Math.round(2*pow),160);if(pow>=1)sfx('beamBig');else if(Math.random()<(p.bot?.12:.35))sfx('beam');}
// acertou o jogador: ele leva o golpe (tranco para trás, piscada) e o time de quem atirou ganha FORÇA (não toma chão direto)
function beamHit(f){const t=f.team,q=f.tgt;if(!t||!t.alive)return;let x=f.x2,y=f.y2;
  if(q&&q.team&&q.team!==t){x=q.x;y=q.y;f.x2=x;f.y2=y;const dx=q.x-f.x,dy=q.y-f.y,d=Math.hypot(dx,dy)||1,kb=(10+f.w*22)*(q.r>30?.6:1);q.x+=dx/d*kb;q.y+=dy/d*kb;q.hitT=.25;q.pop=Math.max(q.pop||0,.35);{const m=maxHp(q);if(q.hp==null)q.hp=m;q.hp-=8+f.w*30;if(q.hp<=0){burst(q.x,q.y,q.team.c,18,320);ring(q.x,q.y,q.team.hi,60,.4,1.2);const sp=spawnPoint(q.team);q.x=sp.x;q.y=sp.y;q.home=null;q.okx=null;q.retT=0;q.hp=m;q.pop=1;}}
    addForce(t,.35+f.w*.9);}
  burst(x,y,t.hi,Math.round(4+f.w*10),200+f.w*160);if(f.w>=.6){sparkle(x,y,'#fff4c0',Math.round(1+f.w*3),220);ring(x,y,t.hi,30+f.w*50,.4,1.2);fx({k:'boom',x,y,c:t.c,r:30+f.w*45,life:.3});}if(f.w>=1)shake(.1);}
/* ============================ EFEITOS ============================ */
// partículas num "pool" fixo (sem criar objetos novos a cada quadro: liso no celular)
// tipos: 0 faísca (brilho) · 1 pétala · 2 cristal de gelo · 3 fogo · 4 estrelinha · 5 neve · 7 confete
const FX=[],PMAX=900,PT=[];let NP=0,FLASH=[];
for(let i=0;i<PMAX;i++)PT.push({x:0,y:0,vx:0,vy:0,life:1,t:0,c:'#fff',s:4,k:0,g:0,dr:.96,rot:0,vr:0,gr:0});
function part(x,y,vx,vy,life,c,s,k,g,dr){if(NP>=Q.parts||NP>=PMAX)return null;const p=PT[NP++];p.x=x;p.y=y;p.vx=vx;p.vy=vy;p.life=life;p.t=0;p.c=c;p.s=s;p.k=k||0;p.g=g||0;p.dr=dr==null?.96:dr;p.rot=Math.random()*6.3;p.vr=rnd(-4,4);p.gr=0;return p;}
const PQ=()=>Q.parts/900;
function fx(o){o.t=0;o.max=o.max||o.life;FX.push(o);return o;}
function ring(x,y,c,r,life,w){fx({k:'ring',x,y,c,r,life:life||.6,w:w||1});}
function burst(x,y,c,n,sp){n=Math.max(1,Math.round(n*PQ()*1.6));for(let i=0;i<n;i++){const a=Math.random()*6.3,v=rnd(.25,1)*(sp||250);if(!part(x,y,Math.cos(a)*v,Math.sin(a)*v,rnd(.35,.9),c,rnd(5,12),0))break;}}
function sparkle(x,y,c,n,sp){n=Math.max(1,Math.round(n*PQ()*1.6));for(let i=0;i<n;i++){const a=Math.random()*6.3,v=rnd(.2,1)*(sp||220);if(!part(x+rnd(-8,8),y+rnd(-8,8),Math.cos(a)*v,Math.sin(a)*v,rnd(.5,1.1),c,rnd(14,30),4,0,.93))break;}}
function fire(x,y,n,sp,c){n=Math.max(1,Math.round(n*PQ()*1.6));for(let i=0;i<n;i++){const a=Math.random()*6.3,v=rnd(.2,1)*(sp||200);if(!part(x,y,Math.cos(a)*v,Math.sin(a)*v-40,rnd(.4,1),c||pick(['#ffb347','#ff7a1a','#ffd36b','#ff4d1a']),rnd(18,40),3,-60,.94))break;}}
function shards(x,y,n,sp){n=Math.max(1,Math.round(n*PQ()*1.6));for(let i=0;i<n;i++){const a=Math.random()*6.3,v=rnd(.3,1)*(sp||300);if(!part(x,y,Math.cos(a)*v,Math.sin(a)*v-60,rnd(.6,1.3),'#e6f9ff',rnd(14,30),2,420,.98))break;}}
function petals(x,y,n,spread){n=Math.max(1,Math.round(n*PQ()*1.6));spread=spread||180;for(let i=0;i<n;i++){if(!part(x+rnd(-spread,spread),y-rnd(60,300),rnd(-40,40),rnd(50,150),rnd(1.4,2.4),'#ff4f7a',rnd(16,28),1,30,1))break;}}
function banner(txt,c,life){G.banner={txt,c,t0:G.time,t:0,life:life||2.4};}
function feedSys(p,txt,t){G.feed.unshift({p,txt,t:0,c:t?t.c:'#fff',sys:1});if(G.feed.length>4)G.feed.length=4;}
function shake(a,hold){G.shake=Math.max(G.shake,a);if(hold)G.shakeHold=Math.max(G.shakeHold||0,G.time+hold);}
const ICEQ=[];
function updFx(dt){for(let i=FX.length-1;i>=0;i--){const f=FX[i];f.t+=dt;
    if(f.k==='beam'&&!f.hit&&f.t>=.07){f.hit=1;beamHit(f);}
    else if(f.k==='meteor')updMeteor(f,dt);
    else if(f.k==='icewave'&&Math.random()<.7){const a=Math.random()*6.3,rad=f.r*ease(Math.min(1,f.t/f.life*1.2));const x=f.x+Math.cos(a)*rad,y=f.y+Math.sin(a)*rad;if(x>0&&x<W&&y>0&&y<MAPH)part(x,y,Math.cos(a)*120,Math.sin(a)*120-40,rnd(.5,1),'#e6f9ff',rnd(12,24),2,300,.98);}
    if(f.t>=f.life)FX.splice(i,1);}
  for(let i=0;i<NP;i++){const p=PT[i];p.t+=dt;if(p.t>=p.life){const l=PT[--NP];PT[NP]=p;PT[i]=l;i--;continue;}
    p.vy+=p.g*dt;p.vx*=p.dr;p.vy*=p.dr;p.x+=p.vx*dt;p.y+=p.vy*dt;p.rot+=p.vr*dt;if(p.k===1||p.k===5||p.k===7)p.vx+=Math.sin(p.t*3+p.s)*40*dt;}
  // fila de viradas: processa em ordem de horário (a borda vira antes das peças de dentro). Avanço só vale se ainda encosta no atacante.
  if(G.openQ.length){const due=[];G.openQ=G.openQ.filter(q=>G.time>=q.at?(due.push(q),false):true);due.sort((a,b)=>a.at-b.at);
    for(const q of due){if(q.push&&RES.get(q.tile.id)===q.ti)RES.delete(q.tile.id);const t=G.teams[q.ti];if(!t||!t.alive||q.tile.owner===q.ti)continue;
      if(q.push&&(G.phase!=='play'||!canGain(t)||!q.tile.nb.some(m=>m.owner===q.ti)))continue;
      setOwner(q.tile,q.ti,Math.random()<.8);
      if(q.gold){if(Math.random()<.5)sparkle(q.tile.cx,q.tile.cy,'#ffe48a',1,120);}else if(Math.random()<.3)burst(q.tile.cx,q.tile.cy,t.hi,3,120);}}
  if(TDIRTY)consolidate();
  for(let i=ICEQ.length-1;i>=0;i--){const q=ICEQ[i];if(G.time>=q.at){ICEQ.splice(i,1);if(G.frozen&&q.tile.owner===G.frozen.t.i){q.tile.ice=1;drawTile(q.tile);q.tile.flash=.8;FLASH.push(q.tile);if(Math.random()<.25)shards(q.tile.cx,q.tile.cy,2,160);}}}
  for(const t of FLASH)t.flash=Math.max(0,t.flash-dt*1.6);FLASH=FLASH.filter(t=>t.flash>0);
  if(G.shakeHold&&G.time<G.shakeHold)G.shake=Math.max(G.shake,.7);G.shake=Math.max(0,G.shake-dt*1.8);
  if(G.frozen){const fz=G.frozen;if(Math.random()<dt*30){const c=TILES[(Math.random()*TILES.length)|0];if(c.ice)part(c.cx+rnd(-30,30),c.cy-rnd(20,80),rnd(-15,15),rnd(30,70),rnd(1.2,2.2),'#ffffff',rnd(6,12),5,0,1);}
    if(G.time>fz.until){const ft=fz.t;G.frozen=null;ICEQ.length=0;let n=0;for(const t of TILES)if(t.ice){t.ice=0;drawTile(t);if(n++%6===0)shards(t.cx,t.cy,2,180);}sfx('thaw');toast(`🧊 O gelo derreteu · ${ft.n} voltou a andar`);}}
  if(G.storm){const s=G.storm;for(const cd of s.clouds)cd.x+=cd.v*dt;s.next-=dt;
    if(s.next<=0&&s.team.alive&&G.time<s.until){s.next=rnd(.14,.28);strike(s);if(Math.random()<.3)setTimeout(()=>strike(s,1),70);}
    if(G.time>s.until+1.2)G.storm=null;}
  for(const k in G.ab)if(G.ab[k]<G.time)delete G.ab[k];
  updGiftBanner(dt);}
// ⚡ raio da tempestade: mira a frente de batalha, prévia rápida, o raio cai na borda e empurra o inimigo
function strike(s,small){const team=s.team;if(!team.alive||!G.storm)return;s.hits=s.hits||[];const tg=pickFront(team,s.hits);if(!tg)return;
  const plan=pushFront(team,small?3:5,{x:tg.cx,y:tg.cy,pre:.3,step:.06});if(!plan.length)return;s.hits.push({x:plan.x,y:plan.y});if(s.hits.length>5)s.hits.shift();
  fx({k:'target',x:plan.x,y:plan.y,life:.3,c:team.hi,r:70});setTimeout(()=>{if(G.storm)lightning(plan.x,plan.y,team,small);},300);}
function boltPath(x0,y0,x,y,n,j){const pts=[];for(let i=0;i<=n;i++)pts.push([lerp(x0,x,i/n)+(i&&i<n?rnd(-j,j):0),lerp(y0,y,i/n)+(i&&i<n?rnd(-j*.3,j*.3):0)]);return pts;}
function lightning(x,y,team,small){const x0=x+rnd(-120,120),y0=-30;const main=boltPath(x0,y0,x,y,12,42);const paths=[main];
  for(let b=0;b<2;b++){const k=ri(3,8),p=main[k];paths.push(boltPath(p[0],p[1],p[0]+rnd(-160,160),p[1]+rnd(80,220),5,26));}
  fx({k:'bolt',paths,c:team.hi,life:.42,x,y,x0});sfx('bolt');shake(small?.25:.4);
  burst(x,y,'#e6f2ff',18,360);sparkle(x,y,team.hi,6,260);ring(x,y,team.hi,110,.45,1.4);fx({k:'boom',x,y,c:'#cfe4ff',r:120,life:.3});fx({k:'crater',x,y,life:2.5,s:.6,ice:0});
  fx({k:'flash',life:.14,a:small?.12:.26,c:'#dfe9ff'});}
/* ============================ PRESENTES ============================ */
const GIFTFX={rosa:{c:'#ff4f8a',t:'ROSA!'},raio:{c:'#6fd0ff',t:'RAJADA DE RAIOS!'},meteoro:{c:'#ff8a2a',t:'CHUVA DE METEOROS!'},gelo:{c:'#9fe6ff',t:'ERA DO GELO!'},
  tempestade:{c:'#b48cff',t:'TEMPESTADE!'},terremoto:{c:'#ffd34d',t:'TERREMOTO DA COROA!'}};
function giftOf(dia){return GIFTS.find(g=>dia>=g.min&&dia<=g.max)||GIFTS[0];}
function ensureTeam(p){if(p.team&&p.team.alive)return p.team;const alive=aliveTeams();if(!alive.length)return null;
  const t=alive.slice().sort((a,b)=>(a.tiles+(a.force||0)*3)-(b.tiles+(b.force||0)*3))[0];joinTeam(p,t);return t;}   // sem time? vai pro time mais FRACO
function onGift(u,dia,count,name,rc){const p=getPlayer(u);const t=ensureTeam(p);if(!t)return;const g=giftOf(dia);const coins=dia*count;
  p.coins+=coins;p.sendT=G.time;
  G.feed.unshift({p,txt:`enviou ${giftLabel(name,g)}`,n:rc||count,e:g.e,t:0,c:t.c});if(G.feed.length>4)G.feed.length=4;
  giftBanner(p,g,rc||count);
  if(g.k==='rosa'){p.roses+=count;roseFx(p,t,count);updStage(p);hiText(p,`🌹 ROSA x${rc||count}`);}
  else if(g.k==='raio'){p.evo=Math.max(p.evo,3);updStage(p);beamNova(p,t,count);hiText(p,`⚡ RAJADA x${rc||count}`);}
  else if(g.k==='meteoro'){meteorShower(p,t,Math.min(40,12+count*6));hiText(p,`☄️ METEOROS x${rc||count}`);}
  else if(g.k==='gelo'){iceAge(p,t,8+Math.min(10,count*2));hiText(p,`❄️ ERA DO GELO x${rc||count}`);}
  else if(g.k==='tempestade'){storm(p,t,8+Math.min(12,count*3));hiText(p,`🌪️ TEMPESTADE x${rc||count}`);}
  else{crownQuake(p,t,count);hiText(p,`👑 TERREMOTO DA COROA x${rc||count}`);}
  if(g.k!=='rosa'){p.evo=Math.max(p.evo,g.k==='raio'?3:5);updStage(p);}
  p.rT=radiusOf(p);}
function giftLabel(name,g){const n=String(name||'').trim();if(/^rose$/i.test(n)||(!n&&g.k==='rosa'))return 'Rosa';return n||g.t;}
function hiText(p,txt){G.hi=`${p.name} ${txt}`;G.hiT=G.time;}
// ---- anúncio grande do presente (foto + nome de quem mandou) ----
const GBQ=[];const TIER={rosa:0,raio:1,meteoro:2,gelo:3,tempestade:4,terremoto:5};
// card de presente simples: atravessa a tela da ESQUERDA p/ DIREITA em 10s; até 3 faixas ao mesmo tempo
const GB_DUR=10,GB_LANES=3;G.gbs=[];
function giftBanner(p,g,n){const cur=G.gbs.find(b=>b.p===p&&b.g.k===g.k);if(cur){cur.n=n;cur.bump=1;return;}
  const q=GBQ.find(b=>b.p===p&&b.g.k===g.k);if(q){q.n=n;return;}
  GBQ.push({p,g,n,t:0,bump:0});GBQ.sort((a,b)=>TIER[b.g.k]-TIER[a.g.k]);if(GBQ.length>8)GBQ.length=8;}
function updGiftBanner(dt){for(const b of G.gbs){b.t+=dt;b.bump=Math.max(0,b.bump-dt*3);}G.gbs=G.gbs.filter(b=>b.t<GB_DUR);
  while(GBQ.length&&G.gbs.length<GB_LANES){const used=G.gbs.map(b=>b.lane);let l=0;while(used.includes(l))l++;
    // só entra numa faixa quando o card anterior já andou um pouco (não empilha colado)
    const b=GBQ.shift();b.t=0;b.lane=l;G.gbs.push(b);sfx('giftIn',TIER[b.g.k]);}}
// ---- 🌹 rosa: pulso no avatar, explosão de brilhos, pétalas ----
function roseFx(p,t,count){sfx('rose');p.pop=1;fx({k:'pulse',p,x:p.x,y:p.y,c:'#ff5c8a',life:1.3});
  sparkle(p.x,p.y,'#ffd1e0',12+count*3,320);burst(p.x,p.y,'#ff6b8a',16+count*3,340);petals(p.x,p.y,10+Math.min(40,count*4),160+Math.min(200,count*10));
  ring(p.x,p.y,'#ff6b8a',90+count*8,.6,1.4);ring(p.x,p.y,'#fff',60+count*5,.45);fx({k:'boom',x:p.x,y:p.y,c:'#ff5c8a',r:110+count*6,life:.45});
  pushFront(t,count>=5?Math.min(70,10+count*3):2+count*2,{x:p.x,y:p.y,pre:count>=5?.8:count>=3?.5:0,gold:count>=5});
  if(count>=10){banner(`🌹 CHUVA DE ROSAS · ${p.name} x${count}`,'#ff5c8a',2.2);shake(.4);for(let i=0;i<4;i++)petals(rnd(150,W-150),rnd(200,MAPH*.6),14,240);}}
// ---- ⚡ 5–19 moedas: anel de raios em todas as direções + rajadas extras ----
function beamNova(p,t,count){const n=Math.min(18,9+count*3);p.boost=Math.max(p.boost,8);p.beamBoost=(p.beamBoost||0)+Math.min(12,2+2*count);p.beamT=n*.05+.5;
  sfx('zap');shake(.45);fx({k:'flash',life:.16,a:.16,c:'#bfe6ff'});ring(p.x,p.y,'#bfe6ff',220,.7,2);ring(p.x,p.y,t.hi,160,.55,1.5);fx({k:'muzzle',p,life:1,c:'#bfe6ff',pow:1.6});
  sparkle(p.x,p.y,'#e6f6ff',24,420);const E=enemiesNear(p,900);
  for(let i=0;i<n&&E.length;i++){const q=E[i%E.length];setTimeout(()=>{if(p.team&&p.team.alive&&q.team)fireBeam(p,q,1.15);},i*45);}
  pushFront(t,6+count*3,{x:p.x,y:p.y,pre:.8});}
// ---- ☄️ chuva de meteoros: muitos meteoros grandes de fogo, mira no chão, onda de choque, cratera, tremor ----
function meteorShower(p,t,n){const dir=Math.random()<.5?-1:1;G.ab.meteoro=G.time+n*.15+2;sfx('meteorStart');fx({k:'flash',life:.35,a:.22,c:'#ff9a3a'});shake(.3);
  const hits=[];   // cada meteoro cai do lado inimigo colado na borda; a faixa que ele vai tomar aparece antes (prévia "-8")
  for(let i=0;i<n;i++)setTimeout(()=>{if(!t.alive)return;const tg=pickFront(t,hits);if(!tg)return;const dur=rnd(.65,.9),sz=rnd(28,44);
    const plan=pushFront(t,8,{x:tg.cx,y:tg.cy,pre:dur,step:.06});if(!plan.length)return;const x=plan.x,y=plan.y;hits.push({x,y});if(hits.length>6)hits.shift();
    fx({k:'target',x,y,life:dur,c:'#ff6a2a',r:sz*2.4});
    fx({k:'meteor',x:x-dir*rnd(240,380),y:y-rnd(620,820),x2:x,y2:y,life:dur,team:t,done:0,s:sz,em:0});sfx('meteor');},i*150+rnd(0,110));}
function updMeteor(f,dt){const e=Math.min(1,f.t/f.life),x=lerp(f.x,f.x2,e*e*.4+e*.6),y=lerp(f.y,f.y2,e*e*.4+e*.6);f.cx=x;f.cy=y;
  f.em+=dt;while(f.em>.016){f.em-=.016;part(x+rnd(-6,6),y+rnd(-6,6),rnd(-30,30),rnd(-60,-10),rnd(.3,.6),pick(['#ffb347','#ff7a1a','#ffd36b','#ff4d1a']),f.s*rnd(.7,1.2),3,-40,.92);}
  if(e>=1&&!f.done){f.done=1;meteorHit(f);}}
function meteorHit(f){const t=f.team;fire(f.x2,f.y2,26,420);burst(f.x2,f.y2,'#ffe2a0',22,520);burst(f.x2,f.y2,t.hi,12,300);
  for(let i=0;i<10;i++){const a=rnd(Math.PI*1.05,Math.PI*1.95),v=rnd(260,520);part(f.x2,f.y2,Math.cos(a)*v,Math.sin(a)*v,rnd(.6,1),'#ffcf6b',rnd(8,14),0,900,.99);}
  fx({k:'shock',x:f.x2,y:f.y2,r:200,life:.6,c:'#ffb347'});fx({k:'boom',x:f.x2,y:f.y2,c:'#ffb347',r:170,life:.4});fx({k:'crater',x:f.x2,y:f.y2,life:5,s:1});
  ring(f.x2,f.y2,'#fff',120,.35,1.2);shake(.6);sfx('meteorHit');if(Math.random()<.35)fx({k:'flash',life:.08,a:.12,c:'#ffb347'});}
// ---- ❄️ era do gelo: onda de gelo pelo mapa, peças congeladas em cascata, cristais, neve ----
function iceAge(p,t,dur){const target=aliveTeams().filter(x=>x!==t).sort((a,b)=>b.tiles-a.tiles)[0];if(!target)return;G.ab.gelo=G.time+dur;
  G.frozen={t:target,until:G.time+dur,by:t,t0:G.time};ICEQ.length=0;const speed=1300;
  for(const tl of TILES)if(tl.owner===target.i)ICEQ.push({tile:tl,at:G.time+.15+Math.hypot(tl.cx-p.x,tl.cy-p.y)/speed});
  banner(`❄️ ${target.n} CONGELADO!`,'#bfeaff',2.6);sfx('ice');fx({k:'flash',life:.6,a:.45,c:'#cdefff'});shake(.5);
  fx({k:'icewave',x:p.x,y:p.y,r:1900,life:1.5});ring(p.x,p.y,'#e6f9ff',260,.8,2.4);shards(p.x,p.y,40,560);sparkle(p.x,p.y,'#e6f9ff',20,420);
  // o time de quem mandou já ganha uma faixa da fronteira
  setTimeout(()=>{if(t.alive&&target.alive)pushFront(t,26,{x:p.x,y:p.y,victim:target,pre:.9,step:.08});},500);}
// ---- 🌪️ tempestade: nuvens escuras, chuva, muitos raios ramificados ----
function storm(p,t,dur){G.ab.tempestade=G.time+dur;const clouds=[];for(let i=0;i<9;i++)clouds.push({x:rnd(-200,W+100),y:rnd(-60,MAPH*.35),s:rnd(.9,1.8),v:rnd(-40,40)});
  G.storm={team:t,until:G.time+dur,next:.6,t0:G.time,clouds};sfx('storm');fx({k:'flash',life:.4,a:.35,c:'#cfd8ff'});shake(.4);}
// ---- 👑 terremoto da coroa: anéis dourados gigantes, cascata de peças, tremor forte, raios de luz ----
function crownQuake(p,t,count){const r=Math.min(640,320+count*80);G.ab.terremoto=G.time+4;banner(`👑 TERREMOTO DA COROA!`,'#ffd34d',3.2);sfx('quake');shake(1.6,1.3);
  for(let i=0;i<4;i++)fx({k:'quake',x:p.x,y:p.y,r:r*(1+i*.18),life:1.8,c:i%2?t.hi:'#ffd34d',d:i*.28,crown:i===0});
  fx({k:'rays',x:p.x,y:p.y,r:r*1.3,life:2.6});fx({k:'flash',life:.45,a:.5,c:'#ffe48a'});fx({k:'crater',x:p.x,y:p.y,life:6,s:2.2});
  pushFront(t,Math.min(260,110+count*40),{x:p.x,y:p.y,pre:1.1,step:.085,gold:1});burst(p.x,p.y,'#ffd34d',90,800);sparkle(p.x,p.y,'#fff2b0',40,700);fire(p.x,p.y,20,500,'#ffd34d');camFocus(p.x,p.y,1.12,3);}
/* ============================ CHAT / CURTIDAS ============================ */
function colorFromText(txt){const s=norm(txt).replace(/[!?.,;:]/g,' ');const raw=String(txt||'');
  if(raw.length<=24)for(const c of COLORS)for(const w of c.words)if(!/^[a-z]/.test(w)&&raw.includes(w))return c.k;
  const toks=s.split(/\s+/).filter(Boolean);if(toks.length>3)return null;
  for(const tk of toks){for(const c of COLORS){if(c.words.includes(tk)||c.num===tk)return c.k;}if(tk==='azul'+'claro')return 'ciano';}
  if(/\bazul claro\b/.test(s))return 'ciano';return null;}
function onChat(u,txt){const k=colorFromText(txt);const p=getPlayer(u);
  if(k){let t=BASE.includes(k)?teamByKey(k):null;if(!t){if(!BASE.includes(k)&&!p.team)toast('Só 3 cores: 🔴 vermelho · 🟢 verde · 🔵 azul');ensureTeam(p);return;}joinTeam(p,t);return;}
  if(/^\s*(entrar|entra|join|jogar|eu)\s*$/i.test(norm(txt))){ensureTeam(p);}}
function onLike(u,n){const p=getPlayer(u);if(!ensureTeam(p))return;p.likes+=n;p.boost=Math.min(10,p.boost+1.5+n*.05);sfx('like');
  if(NP<Q.parts)burst(p.x,p.y,'#ff5c8a',Math.min(8,2+n/10|0),160);updStage(p);}
/* ============================ RODADAS ============================ */
function newRound(first){G.phase='play';G.roundT=+SET.time;G.winner=null;G.frozen=null;G.storm=null;G.openQ.length=0;RES.clear();FX.length=0;ICEQ.length=0;G.gbs=[];GBQ.length=0;
  if(!first)G.round++;
  for(const t of G.teams)if(t.alive&&!teamPlayers(t).length&&!BASE.includes(t.k))t.alive=false;   // times vazios somem na rodada nova
  for(const k of BASE)if(!teamByKey(k))newTeam(k);
  const alive=aliveTeams();for(const t of G.teams)t.seed=null;partition(alive);buildTileLayer();
  for(const p of G.list){if(p.team&&!p.team.alive)p.team=null;if(p.team){const s=spawnPoint(p.team);p.x=s.x;p.y=s.y;p.retT=0;p.home=null;p.okx=null;}}
  balanceBots();banner(`⚔️ RODADA ${G.round}`,'#fff',2.2);sfx('open');}
function updRound(dt){if(G.phase==='play'){G.roundT-=dt;const al=aliveTeams();const top=al.slice().sort((a,b)=>b.tiles-a.tiles)[0];
    if(top&&al.length===1)endRound(top);}   // só acaba quando sobrar UMA cor
  else if(G.phase==='win'){G.winT-=dt;if(Math.random()<.6)part(rnd(0,W),-10,rnd(-40,40),rnd(160,320),4,pick(['#ffd34d','#fff',G.winner.c,G.winner.hi]),rnd(9,15),7,0,1);
    if(G.winT<=0)newRound(false);}}
function endRound(t){if(!t)return;G.phase='win';G.winT=7;G.winner=t;t.wins++;sfx('win');
  G.winTop=G.list.filter(p=>p.team===t&&!p.bot).sort((a,b)=>(b.coins*10+b.likes)-(a.coins*10+a.likes)).slice(0,3);camOverview();}
/* ============================ CÂMERA ============================ */
// padrão: mapa inteiro PARADO (como Crownquake). Raramente (~1,5 min) passeia suave até um time por 4s e volta.
const CAM={x:W/2,y:0,z:1,tx:W/2,ty:0,tz:1,mode:'over',t:0,next:75,cyc:0,ev:null,cool:0};
function camOverview(){CAM.mode='over';CAM.t=0;CAM.ev=null;}
function camFocus(x,y,z,hold){if(G.phase!=='play'||G.time<CAM.cool)return;CAM.cool=G.time+45;CAM.ev={x,y,z:Math.min(z,1.2),until:G.time+Math.min(hold||3,3)};}  // raro: no máx. 1 a cada 45s
function updCam(dt){const over={x:W/2,y:MAPH/2,z:1};let tg=over;
  if(CAM.ev){if(G.time>CAM.ev.until){CAM.ev=null;CAM.next=Math.max(CAM.next,60);}else tg=CAM.ev;}
  else if(SET.cam&&G.phase==='play'){CAM.next-=dt;
    if(CAM.mode==='over'&&CAM.next<=0){const al=aliveTeams();if(al.length){const t=al[CAM.cyc++%al.length];let sx=0,sy=0,n=0;for(const c of TILES)if(c.owner===t.i){sx+=c.cx;sy+=c.cy;n++;}
        if(n){CAM.mode='team';CAM.t=0;CAM.team={x:sx/n,y:sy/n,z:1.22};}}CAM.next=90;}
    if(CAM.mode==='team'){CAM.t+=dt;tg=CAM.team;if(CAM.t>4.5){CAM.mode='over';CAM.next=90;}}}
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
let PETAL,SHARD,SPARK4,CRATER,CLOUD,RAYS,FROST;
function buildFxSprites(){let x;
  PETAL=mk(48,48);x=PETAL.getContext('2d');let g=x.createLinearGradient(0,4,0,44);g.addColorStop(0,'#ffc2d1');g.addColorStop(.5,'#ff3b62');g.addColorStop(1,'#9a0626');
  x.beginPath();x.moveTo(24,44);x.bezierCurveTo(2,30,6,6,24,4);x.bezierCurveTo(42,6,46,30,24,44);x.fillStyle=g;x.fill();x.strokeStyle='rgba(255,255,255,.5)';x.lineWidth=1.5;x.beginPath();x.moveTo(24,40);x.quadraticCurveTo(20,22,24,8);x.stroke();
  SHARD=mk(24,64);x=SHARD.getContext('2d');g=x.createLinearGradient(0,0,24,64);g.addColorStop(0,'#ffffff');g.addColorStop(.5,'#bff0ff');g.addColorStop(1,'#4fb8ff');x.beginPath();x.moveTo(12,0);x.lineTo(23,30);x.lineTo(12,64);x.lineTo(1,30);x.closePath();x.fillStyle=g;x.fill();x.strokeStyle='#fff';x.lineWidth=1.5;x.stroke();
  SPARK4=mk(64,64);x=SPARK4.getContext('2d');g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.2,'rgba(255,255,255,.5)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;
  x.beginPath();x.moveTo(32,0);x.quadraticCurveTo(36,28,64,32);x.quadraticCurveTo(36,36,32,64);x.quadraticCurveTo(28,36,0,32);x.quadraticCurveTo(28,28,32,0);x.fill();
  CRATER=mk(160,160);x=CRATER.getContext('2d');g=x.createRadialGradient(80,80,0,80,80,80);g.addColorStop(0,'rgba(10,4,0,.85)');g.addColorStop(.45,'rgba(30,10,0,.65)');g.addColorStop(.62,'rgba(255,110,20,.55)');g.addColorStop(.75,'rgba(120,40,0,.3)');g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(0,0,160,160);
  x.strokeStyle='rgba(255,160,60,.5)';x.lineWidth=2;for(let i=0;i<9;i++){const a=i/9*6.28+Math.random()*.4;x.beginPath();x.moveTo(80+Math.cos(a)*30,80+Math.sin(a)*30);x.lineTo(80+Math.cos(a+.15)*55,80+Math.sin(a+.15)*55);x.lineTo(80+Math.cos(a-.05)*70,80+Math.sin(a-.05)*70);x.stroke();}
  CLOUD=mk(320,180);x=CLOUD.getContext('2d');for(let i=0;i<14;i++){const cx=rnd(60,260),cy=rnd(60,120),r=rnd(40,80);g=x.createRadialGradient(cx,cy-r*.3,0,cx,cy,r);g.addColorStop(0,'rgba(70,80,120,.9)');g.addColorStop(.6,'rgba(25,30,55,.7)');g.addColorStop(1,'rgba(10,12,30,0)');x.fillStyle=g;x.fillRect(0,0,320,180);}
  RAYS=mk(512,512);x=RAYS.getContext('2d');x.translate(256,256);for(let i=0;i<16;i++){x.rotate(Math.PI*2/16);g=x.createLinearGradient(0,0,0,-256);g.addColorStop(0,'rgba(255,230,140,.9)');g.addColorStop(1,'rgba(255,200,60,0)');x.fillStyle=g;x.beginPath();x.moveTo(0,0);x.lineTo(-22,-256);x.lineTo(22,-256);x.closePath();x.fill();}
  FROST=mk(270,400);x=FROST.getContext('2d');g=x.createRadialGradient(135,200,90,135,200,260);g.addColorStop(0,'rgba(200,240,255,0)');g.addColorStop(.7,'rgba(200,240,255,.25)');g.addColorStop(1,'rgba(235,250,255,.85)');x.fillStyle=g;x.fillRect(0,0,270,400);
  x.strokeStyle='rgba(255,255,255,.55)';x.lineWidth=1.2;for(let i=0;i<40;i++){const side=i%4;let px=side===0?rnd(0,270):side===1?rnd(0,270):side===2?0:270,py=side===0?0:side===1?400:rnd(0,400);x.beginPath();x.moveTo(px,py);
    for(let j=0;j<4;j++){px+=(135-px)*.08+rnd(-12,12);py+=(200-py)*.08+rnd(-12,12);x.lineTo(px,py);}x.stroke();}}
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
    if(key==='ice'){x.save();polyPath(x,pts);x.clip();x.strokeStyle='rgba(255,255,255,.8)';x.lineWidth=1.6;for(let i=0;i<6;i++){const a=i/6*6.28+.3;x.beginPath();x.moveTo(0,0);x.lineTo(Math.cos(a)*r*.9,Math.sin(a)*r*.9);x.moveTo(Math.cos(a)*r*.45,Math.sin(a)*r*.45);x.lineTo(Math.cos(a+.5)*r*.6,Math.sin(a+.5)*r*.6);x.stroke();}x.restore();}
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
  const sx=G.shake>0?rnd(-1,1)*G.shake*22:0,sy=G.shake>0?rnd(-1,1)*G.shake*22:0;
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
  drawFxOver(c);drawParticles(c);for(const f of FX)if(f.k==='preview')drawPreviewLabel(c,f);
  c.restore();
  if(G.frozen){const fz=G.frozen,e=cl(Math.min((G.time-fz.t0)*1.5,fz.until-G.time),0,1);c.globalAlpha=e*.5;c.drawImage(FROST,0,0,W,MAPH+40);c.globalAlpha=1;}
  if(G.storm){const s=G.storm,e=cl(Math.min((G.time-s.t0)*2,(s.until+1.2-G.time)),0,1);c.fillStyle=`rgba(4,6,22,${.42*e})`;c.fillRect(0,0,W,MAPH+40);
    let lit=0;for(const f of FX)if(f.k==='bolt'&&f.t<.12)lit=1;c.globalAlpha=e*(lit?1:.88);for(const cd of s.clouds){const w=420*cd.s,h=w*.56,x=((cd.x%(W+w))+W+w)%(W+w)-w;c.drawImage(CLOUD,x,cd.y,w,h);}
    if(lit){c.globalCompositeOperation='lighter';c.globalAlpha=.3*e;c.fillStyle='#9fb8ff';c.fillRect(0,0,W,MAPH*.35);c.globalCompositeOperation='source-over';}
    c.globalAlpha=e;c.strokeStyle='rgba(180,210,255,.35)';c.lineWidth=2.5;c.beginPath();const nR=Q.glow?90:40;for(let i=0;i<nR;i++){const x=(i*97+G.time*900)%W,y=(i*211+G.time*1600)%MAPH;c.moveTo(x,y);c.lineTo(x-14,y+56);}c.stroke();c.globalAlpha=1;}
  for(const f of FX)if(f.k==='flash'){c.globalAlpha=f.a*(1-f.t/f.life);c.fillStyle=f.c||'#fff';c.fillRect(0,0,W,H);c.globalAlpha=1;}
  // borda inferior do mapa se funde no HUD
  const fg=c.createLinearGradient(0,MAPH-120,0,MAPH+40);fg.addColorStop(0,'rgba(4,6,15,0)');fg.addColorStop(1,'rgba(4,6,15,.95)');c.fillStyle=fg;c.fillRect(0,MAPH-120,W,160);
  drawHud(c);drawBanner(c);drawGiftBanner(c);if(G.phase==='win')drawWin(c);}
function drawPlayer(c,p){drawPlayer0(c,p);{const m=maxHp(p),h=p.hp==null?1:cl(p.hp/m,0,1),r=p.r,bw=Math.max(30,r*1.7),bh=r>40?8:6,bx=p.x-bw/2,by=p.y+Math.sin(p.walk)*2-r-bh-6;c.fillStyle='rgba(0,0,0,.7)';c.fillRect(bx-2,by-2,bw+4,bh+4);c.fillStyle=h>.5?'#3ee06a':h>.25?'#ffc93c':'#ff4848';c.fillRect(bx,by,bw*h,bh);}if(p.hitT>0){c.globalAlpha=Math.min(1,p.hitT*3)*.7;c.fillStyle='#fff';c.beginPath();c.arc(p.x,p.y+Math.sin(p.walk)*2,p.r*(1+p.pop*.25),0,7);c.fill();c.globalAlpha=1;}}
function drawPlayer0(c,p){const t=p.team,r=p.r*(1+p.pop*.25),x=p.x,y=p.y,st=p.stage,bob=Math.sin(p.walk)*2,fz=G.frozen&&G.frozen.t===t;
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
  if(!p.bot&&G.time-p.sendT<GB_DUR){const k=(G.time*1.6)%1;c.lineWidth=4;c.strokeStyle=hexA('#ffd34d',1-k);c.beginPath();c.arc(x,y+bob,r+6+k*r*1.2,0,7);c.stroke();}  // quem mandou presente pisca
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
  if(!p.bot&&p.name){c.font=`800 ${Math.round(cl(r*.5,15,24))}px system-ui`;c.textAlign='center';c.textBaseline='top';c.lineWidth=4;c.strokeStyle='rgba(0,0,0,.8)';c.strokeText(p.name,x,y+r*1.12+(st>=1?r*.3:0));c.fillStyle=st>=5?'#ffe48a':'#fff';c.fillText(p.name,x,y+r*1.12+(st>=1?r*.3:0));}
  c.restore();}
function drawFxUnder(c){for(const f of FX){const k=f.t/f.life;
  if(f.k==='preview'){drawPreview(c,f);continue;}
  if(f.k==='crater'){c.globalAlpha=k<.6?.9:(1-k)/.4*.9;const s=150*f.s;c.drawImage(CRATER,f.x-s/2,f.y-s/2,s,s);c.globalAlpha=1;}
  else if(f.k==='target'){c.globalCompositeOperation='lighter';const pr=f.r*(1.3-k*.5),a=.35+.5*k;c.globalAlpha=a;c.lineWidth=5;c.strokeStyle=f.c;c.beginPath();c.arc(f.x,f.y,pr,0,7);c.stroke();
    c.beginPath();for(let i=0;i<4;i++){const an=i*Math.PI/2+G.time*2;c.moveTo(f.x+Math.cos(an)*pr*.55,f.y+Math.sin(an)*pr*.55);c.lineTo(f.x+Math.cos(an)*pr*1.15,f.y+Math.sin(an)*pr*1.15);}c.stroke();
    c.globalAlpha=a*.6;c.drawImage(glowSpr(f.c),f.x-pr,f.y-pr,pr*2,pr*2);c.globalAlpha=1;c.globalCompositeOperation='source-over';}
  else if(f.k==='open'){c.globalCompositeOperation='lighter';const rad=60+k*260;c.globalAlpha=(1-k)*.8;c.lineWidth=18*(1-k)+3;c.strokeStyle=f.c;c.beginPath();c.arc(f.x,f.y,rad,0,7);c.stroke();
    c.drawImage(glowSpr(f.c),f.x-rad,f.y-rad,rad*2,rad*2);c.globalAlpha=1;c.globalCompositeOperation='source-over';}}}
// prévia do ataque: as peças que o inimigo vai perder piscam na cor do atacante, coladas na borda dele, com o "-N"
function drawPreview(c,f){const al=f.t<f.pre?Math.min(1,f.t*5):Math.max(0,1-(f.t-f.pre)/Math.max(.1,f.life-f.pre)),pu=.5+.5*Math.sin(G.time*11);if(al<=0)return;
  c.beginPath();let any=0;for(const t of f.tiles){if(t.owner===f.team.i)continue;any=1;const P=t.pts;
    c.moveTo(t.cx+(P[0][0]-t.cx)*.9,t.cy+(P[0][1]-t.cy)*.9);for(let a=1;a<5;a++)c.lineTo(t.cx+(P[a][0]-t.cx)*.9,t.cy+(P[a][1]-t.cy)*.9);c.closePath();}
  if(any){c.globalAlpha=al*(.42+.3*pu);c.fillStyle=f.c;c.fill();c.globalCompositeOperation='lighter';c.globalAlpha=al*(.1+.16*pu);c.fillStyle=f.hi;c.fill();c.globalAlpha=al*(.35+.5*pu);c.lineWidth=4;c.strokeStyle=f.hi;c.stroke();c.globalCompositeOperation='source-over';}
}
function drawPreviewLabel(c,f){const al=f.t<f.pre?Math.min(1,f.t*5):Math.max(0,1-(f.t-f.pre)/Math.max(.1,f.life-f.pre));if(al<=0||f.n<3)return;
  const sz=Math.round(cl(26+f.n*.25,28,64)),pop=f.t<.25?easeBack(f.t/.25):1,tx=`-${f.n}`;c.save();c.translate(f.x,f.y);c.scale(pop,pop);c.globalAlpha=Math.min(1,al*1.3);
  c.font=`900 ${sz}px system-ui`;const w=c.measureText(tx).width+sz*.8,h=sz*1.25;rr(c,-w/2,-h/2,w,h,h/2);c.fillStyle=hexA(f.team.dk,.88);c.fill();c.lineWidth=3;c.strokeStyle=f.hi;c.stroke();
  c.textAlign='center';c.textBaseline='middle';c.fillStyle='#fff';c.fillText(tx,0,sz*.04);c.restore();c.globalAlpha=1;}
function fxPos(f){if(f.p&&f.p.team){f.x=f.p.x;f.y=f.p.y;}return f;}
function drawFxOver(c){c.globalCompositeOperation='lighter';c.lineCap='round';c.lineJoin='round';const GL=Q.glow;
  for(const f of FX){const k=f.t/f.life;
    if(f.k==='ring'){c.globalAlpha=1-k;c.lineWidth=(12*(1-k)+2)*f.w;c.strokeStyle=f.c;c.beginPath();c.arc(f.x,f.y,f.r*ease(Math.min(1,k*1.2)),0,7);c.stroke();}
    else if(f.k==='boom'){const a=1-k,s=f.r*2*(.6+k*.7);c.globalAlpha=a;c.drawImage(glowSpr(f.c),f.x-s/2,f.y-s/2,s,s);const w=f.r*(1-k)*.45;c.drawImage(glowSpr('#ffffff'),f.x-w/2,f.y-w/2,w,w);}
    else if(f.k==='muzzle'){fxPos(f);const p=f.p,r=(p.r||30)*f.pow,a=1-k,pulse=1+Math.sin(f.t*40)*.15;c.globalAlpha=a*.7;const s=r*4.2*pulse;c.drawImage(glowSpr(f.c),f.x-s/2,f.y-s/2,s,s);c.globalAlpha=a;
      const s2=r*2.6*pulse;c.save();c.translate(f.x,f.y-r*.2);c.rotate(f.t*3);c.drawImage(SPARK4,-s2/2,-s2/2,s2,s2);c.rotate(.78);c.drawImage(SPARK4,-s2*.35,-s2*.35,s2*.7,s2*.7);c.restore();}
    else if(f.k==='pulse'){fxPos(f);for(let i=0;i<3;i++){const kk=(k*1.6+i*.25)%1,rad=(f.p.r||24)*(1.1+kk*2.6);c.globalAlpha=(1-kk)*(1-k*.6);c.lineWidth=10*(1-kk)+2;c.strokeStyle=i===1?'#fff':f.c;c.beginPath();c.arc(f.x,f.y,rad,0,7);c.stroke();}
      c.globalAlpha=(1-k)*.8;const s=(f.p.r||24)*6;c.drawImage(glowSpr(f.c),f.x-s/2,f.y-s/2,s,s);}
    else if(f.k==='beam'){const e=Math.min(1,k/.16),a=k<.16?1:1-(k-.16)/.84,ex=lerp(f.x,f.x2,e),ey=lerp(f.y,f.y2,e),w=f.w;
      const L=GL?[[46*w,f.c,.28],[22*w,f.hi,.6],[8*w,'#fff',1]]:[[20*w,f.hi,.7],[7*w,'#fff',1]];
      for(const [lw,col,al] of L){c.globalAlpha=a*al;c.lineWidth=lw*(.8+.2*Math.sin(f.t*60));c.strokeStyle=col;c.beginPath();c.moveTo(f.x,f.y);c.lineTo(ex,ey);c.stroke();}
      c.globalAlpha=a*.85;const gs=130*w;c.drawImage(glowSpr(f.hi),ex-gs/2,ey-gs/2,gs,gs);const ms=55*w*a;c.drawImage(glowSpr('#ffffff'),f.x-ms/2,f.y-ms/2,ms,ms);}
    else if(f.k==='meteor'){if(f.cx==null||f.done)continue;const x=f.cx,y=f.cy,dx=f.x2-f.x,dy=f.y2-f.y,dl=Math.hypot(dx,dy),ux=dx/dl,uy=dy/dl,tl=f.s*7;
      const tx=x-ux*tl,ty=y-uy*tl,g=c.createLinearGradient(tx,ty,x,y);g.addColorStop(0,'rgba(255,90,20,0)');g.addColorStop(.6,'rgba(255,140,40,.7)');g.addColorStop(1,'rgba(255,240,180,1)');
      c.globalAlpha=1;c.lineWidth=f.s*1.3;c.strokeStyle=g;c.beginPath();c.moveTo(tx,ty);c.lineTo(x,y);c.stroke();c.lineWidth=f.s*.45;c.strokeStyle='#fff6d8';c.beginPath();c.moveTo(x-ux*tl*.4,y-uy*tl*.4);c.lineTo(x,y);c.stroke();
      const hs=f.s*4.5;c.drawImage(glowSpr('#ff8a2a'),x-hs/2,y-hs/2,hs,hs);const cs=f.s*1.8;c.drawImage(glowSpr('#ffffff'),x-cs/2,y-cs/2,cs,cs);}
    else if(f.k==='shock'){const rad=f.r*ease(Math.min(1,k*1.1)),a=1-k;c.globalAlpha=a;c.lineWidth=34*a+4;c.strokeStyle=f.c;c.beginPath();c.arc(f.x,f.y,rad,0,7);c.stroke();
      c.lineWidth=8*a+1;c.strokeStyle='#fff';c.beginPath();c.arc(f.x,f.y,rad*.92,0,7);c.stroke();if(GL){c.globalAlpha=a*.35;c.drawImage(glowSpr(f.c),f.x-rad,f.y-rad,rad*2,rad*2);}}
    else if(f.k==='bolt'){const a=k<.15?1:(1-k)*(Math.random()<.25?.5:1.1);c.globalAlpha=cl(a,0,1);
      f.paths.forEach((pts,pi)=>{const m=pi?.55:1;for(const [w,col] of GL?[[30*m,hexA('#9fc8ff',.35)],[10*m,f.c],[3.5*m,'#fff']]:[[10*m,f.c],[3.5*m,'#fff']]){c.lineWidth=w;c.strokeStyle=col;c.beginPath();pts.forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));c.stroke();}});
      const gs=260*(1-k);c.drawImage(glowSpr('#cfe4ff'),f.x-gs/2,f.y-gs/2,gs,gs);c.drawImage(glowSpr('#cfe4ff'),f.x0-gs,-gs*.6,gs*2,gs*1.2);}
    else if(f.k==='quake'){const kk=(f.t-f.d)/(f.life-f.d);if(kk<0)continue;const rad=f.r*ease(Math.min(1,kk*1.2)),a=1-kk;c.globalAlpha=a;c.lineWidth=48*a+6;c.strokeStyle=f.c;c.beginPath();c.arc(f.x,f.y,rad,0,7);c.stroke();
      c.lineWidth=10*a+2;c.strokeStyle='#fffbe0';c.beginPath();c.arc(f.x,f.y,rad*.94,0,7);c.stroke();if(GL){c.globalAlpha=a*.45;c.drawImage(glowSpr('#ffd34d'),f.x-rad,f.y-rad,rad*2,rad*2);}
      if(f.crown){const cw=260*(1+kk*.35);c.globalCompositeOperation='source-over';c.globalAlpha=Math.min(1,a*2);c.drawImage(CROWN,f.x-cw/2,f.y-cw*.95-kk*90,cw,cw*.75);c.globalCompositeOperation='lighter';}}
    else if(f.k==='rays'){const a=Math.sin(Math.min(1,k)*Math.PI),s=f.r*2*(.8+k*.4);c.globalAlpha=a*.8;c.save();c.translate(f.x,f.y);c.rotate(G.time*.5);c.drawImage(RAYS,-s/2,-s/2,s,s);c.rotate(-G.time*1.1);c.globalAlpha=a*.5;c.drawImage(RAYS,-s*.35,-s*.35,s*.7,s*.7);c.restore();}
    else if(f.k==='icewave'){const rad=f.r*ease(Math.min(1,k*1.2)),a=1-k;c.globalAlpha=a*.85;c.lineWidth=90*a+12;c.strokeStyle='#9fe6ff';c.beginPath();c.arc(f.x,f.y,rad,0,7);c.stroke();
      c.lineWidth=14*a+3;c.strokeStyle='#ffffff';c.beginPath();c.arc(f.x,f.y,rad+30*a,0,7);c.stroke();c.globalAlpha=a*.25;c.fillStyle='#cdefff';c.beginPath();c.arc(f.x,f.y,rad,0,7);c.fill();}}
  c.globalAlpha=1;c.globalCompositeOperation='source-over';}
function drawParticles(c){
  for(let i=0;i<NP;i++){const p=PT[i];if(p.k!==1&&p.k!==7)continue;const k=1-p.t/p.life;c.globalAlpha=Math.min(1,k*2);
    if(p.k===1){c.save();c.translate(p.x,p.y);c.rotate(p.rot);c.drawImage(PETAL,-p.s/2,-p.s/2,p.s,p.s);c.restore();}
    else{c.fillStyle=p.c;const w=p.s*Math.abs(Math.cos(p.rot));c.fillRect(p.x-w/2,p.y-p.s/2,w,p.s*.6);}}
  c.globalCompositeOperation='lighter';
  for(let i=0;i<NP;i++){const p=PT[i];if(p.k===1||p.k===7)continue;const k=1-p.t/p.life;c.globalAlpha=k;
    if(p.k===0){const s=p.s*(.5+k*.8);c.drawImage(glowSpr(p.c),p.x-s,p.y-s,s*2,s*2);}
    else if(p.k===3){const s=p.s*(1.6-k*.8);c.globalAlpha=k*.9;c.drawImage(glowSpr(p.c),p.x-s/2,p.y-s/2,s,s);}
    else if(p.k===4){const s=p.s*(.4+.6*Math.abs(Math.sin(p.t*9+p.rot)))*k;c.drawImage(SPARK4,p.x-s/2,p.y-s/2,s,s);}
    else if(p.k===2){c.save();c.translate(p.x,p.y);c.rotate(p.rot);c.drawImage(SHARD,-p.s*.2,-p.s/2,p.s*.4,p.s);c.restore();}
    else{const s=p.s;c.drawImage(glowSpr('#ffffff'),p.x-s/2,p.y-s/2,s,s);}}
  c.globalAlpha=1;c.globalCompositeOperation='source-over';}
// anúncio grande do presente: foto + nome + o que aconteceu
function drawGiftBanner(c){for(const b of G.gbs)drawGiftCard(c,b);}
function drawGiftCard(c,b){if(!b.p)return;const gf=GIFTFX[b.g.k],col=gf.c,t=b.t;
  const PW=420,PH=84,x=-PW+(W+PW)*(t/GB_DUR),y=250+b.lane*(PH+12),sc=1+b.bump*.06;
  c.save();c.translate(x+PW/2,y);c.scale(sc,sc);const x0=-PW/2;
  const g=c.createLinearGradient(x0,0,-x0,0);g.addColorStop(0,hexA(col,.9));g.addColorStop(.4,'rgba(12,14,34,.9)');g.addColorStop(1,'rgba(12,14,34,.75)');
  rr(c,x0,-PH/2,PW,PH,PH/2);c.fillStyle=g;c.fill();c.lineWidth=3;c.strokeStyle=col;c.stroke();
  const ax=x0+PH/2,ar=34;avatar(c,b.p,ax,0,ar,col);
  let nm=String(b.p.name||'?');if(nm.length>14)nm=nm.slice(0,13)+'…';const tx=ax+ar+14;
  txt(c,nm,tx,-15,26,'#fff','left',900);txt(c,b.g.e+' '+(b.g.k==='rosa'?'Rosa':gf.t.replace('!','').toLowerCase().replace(/^./,m=>m.toUpperCase())),tx,17,22,col,'left',800);
  if(b.n>1)txt(c,'x'+b.n,-x0-22,2,46,'#fff','right',900);
  c.restore();}
function easeBack(t){const k=1.70158;return 1+(k+1)*Math.pow(t-1,3)+k*Math.pow(t-1,2);}
/* ============================ HUD ============================ */
function glass(c,x,y,w,h,r,a){rr(c,x,y,w,h,r);c.fillStyle=`rgba(8,11,28,${a==null?.72:a})`;c.fill();c.lineWidth=1.5;c.strokeStyle='rgba(255,255,255,.14)';c.stroke();}
function txt(c,s,x,y,size,col,align,weight){c.font=`${weight||800} ${size}px system-ui,-apple-system,"Segoe UI",Roboto,sans-serif`;c.textAlign=align||'left';c.textBaseline='middle';c.lineWidth=Math.max(3,size/6);c.strokeStyle='rgba(0,0,0,.75)';c.strokeText(s,x,y);c.fillStyle=col||'#fff';c.fillText(s,x,y);}
function avatar(c,p,x,y,r,ring){c.save();c.beginPath();c.arc(x,y,r,0,7);c.closePath();c.fillStyle='#0008';c.fill();c.clip();if(p&&p.spr)c.drawImage(p.spr,x-r,y-r,r*2,r*2);c.restore();if(ring){c.lineWidth=3;c.strokeStyle=ring;c.beginPath();c.arc(x,y,r,0,7);c.stroke();}}
function topGifter(t){let b=null;for(const p of G.list)if(p.team===t&&!p.bot&&(p.coins>0||p.likes>0)&&(!b||p.coins*10+p.likes>b.coins*10+b.likes))b=p;return b;}
function drawHud(c){const al=aliveTeams().slice().sort((a,b)=>b.tiles-a.tiles),rows=Math.max(3,al.length),RH=al.length>4?52:64,by=H-18-rows*RH-132,y0=by-8;
  {const g=c.createLinearGradient(0,by-70,0,by+40);g.addColorStop(0,'rgba(4,6,15,0)');g.addColorStop(1,'rgba(4,6,15,.92)');c.fillStyle=g;c.fillRect(0,by-70,W,110);c.fillStyle='rgba(4,6,15,.92)';c.fillRect(0,by+40,W,H-by-40);}
  // topo: rodada, tempo, jogadores
  const humans=G.list.filter(p=>!p.bot&&p.team).length;glass(c,W-330,24,306,64,32);txt(c,`RODADA ${G.round}`,W-308,56,26,'#ffd34d');txt(c,`⏱ ${fmtT(-G.roundT)}`,W-140,56,28,'#fff');
  glass(c,W-330,96,306,46,23,.55);txt(c,`👥 ${humans} jogadores · vence a última cor`,W-177,119,20,'#cfe0ff','center',700);
  // legenda de presentes (gira)
  const L=LEGEND[G.legendI%LEGEND.length],la=Math.min(1,G.legendT*3,(4-G.legendT)*3);c.globalAlpha=cl(la,0,1);glass(c,24,24,470,96,22);
  txt(c,L.e,64,72,46,'#fff','center');txt(c,L.t,104,52,26,'#ffd34d');txt(c,L.d,104,90,22,'#fff','left',700);c.globalAlpha=1;
  // faixa dos PRESENTES (acima do placar): cada presente na sua caixinha, passando da ESQUERDA p/ DIREITA
  // (cada caixa leva 10s pra cruzar a tela, em loop contínuo); o presente que acabou de chegar acende
  {const TW=240,TH=70,step=W/2,N=GIFTS.length,sp=(W+TW)/10,py=y0-TH-14,run=(W+TW+(N-1)*step)/sp,cyc=run+30,t=G.time%cyc;
   // onda: as 6 caixas passam uma vez (a 1ª sai quando a 3ª entra), depois 30s de pausa e recomeça
   c.save();c.beginPath();c.rect(0,py-4,W,TH+8);c.clip();
   for(let i=0;i<N&&t<run;i++){const g=GIFTS[i],x=-TW+sp*t-i*step;if(x>W||x+TW<0)continue;
     const y=py,fx=GIFTFX[g.k],on=G.gbs.some(b=>b.g.k===g.k);
     rr(c,x,y,TW,TH,16);c.fillStyle=on?hexA(fx.c,.27+.12*Math.sin(G.time*8)):'rgba(10,12,30,.51)';c.fill();c.lineWidth=on?3:2;c.strokeStyle=on?fx.c:hexA(fx.c,.7);c.stroke();
     txt(c,g.e,x+36,y+TH/2+2,40,'#fff','center');txt(c,GSHORT[g.k][0],x+68,y+23,21,on?'#fff':fx.c,'left',900);txt(c,GSHORT[g.k][1],x+68,y+50,18,'#fff','left',700);}
   c.restore();}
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
    const fw=Math.max(18,bw*Math.min(1,pct/100));const bgd=c.createLinearGradient(bx,0,bx+fw,0);bgd.addColorStop(0,t.dk);bgd.addColorStop(.7,t.c);bgd.addColorStop(1,'#fff');rr(c,bx,cy-9,fw,18,9);c.fillStyle=bgd;c.fill();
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
function syncCfg(){$('sSom').checked=SET.som;$('sMus').checked=SET.musica;$('vol').value=SET.vol;$('sQ').value=SET.q;$('sCam').checked=SET.cam;$('sBots').checked=SET.bots;$('sLiveBots').checked=!!SET.liveBots;
  $('sWin').value=SET.win;$('sTime').value=SET.time;$('sMax').value=SET.max;$('volB').textContent=SET.som?'🔊':'🔇';}
function startGame(test){G.test=!!test;audioUnlock();fs();wake();closeCfg();$('tbar').hidden=!test;$('tstB').classList.toggle('act',!!test);G.auto=!!test;syncAutoBtn();balanceBots();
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
  $('sLiveBots').onchange=e=>{SET.liveBots=e.target.checked;for(const t of G.teams)t.botCap=null;saveSet();balanceBots();};
  $('sWin').onchange=e=>{SET.win=+e.target.value;saveSet();};$('sTime').onchange=e=>{SET.time=+e.target.value;saveSet();};$('sMax').onchange=e=>{SET.max=+e.target.value;saveSet();};
  $('sNext').onclick=()=>{$('cfg').hidden=true;newRound(false);};
  $('sZero').onclick=()=>{if(!confirm('Zerar o placar (vitórias e evolução de todos)?'))return;for(const t of G.teams)t.wins=0;for(const p of G.list){p.likes=0;p.roses=0;p.coins=0;p.stage=0;p.evo=0;p.rT=22.5;p.hp=null;}toast('🗑️ Placar zerado');};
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
  if(r<.3||humans<8){const ks=aliveTeams().map(t=>t.k);let k=pick(ks);
    if(humans<45)sendFake({type:'chat',data:{user:fakeUser(),comment:Math.random()<.2?COLORS.find(c=>c.k===k).num:k}});}
  else if(r<.75)sendFake({type:'like',data:{user:fakeJoined(),likeCount:ri(5,40)}});
  else if(r<.93)gift('Rose',1,ri(1,3));else if(r<.97)gift('Finger Heart',5,1);else if(r<.985)gift('Perfume',20,1);else if(r<.993)gift('Confetti',100,1);else if(r<.997)gift('Corgi',300,1);else gift('Lion',1000,1);}
/* ============================ LAÇO ============================ */
let last=performance.now();const DTMAX=+(new URLSearchParams(location.search).get('dtmax'))||.05;
function frame(now){requestAnimationFrame(frame);const real=(now-last)/1000,dt=Math.min(DTMAX,real);last=now;if(document.hidden||G.pause)return;   // G.pause: congela a imagem (usado no teste para tirar print)
  perf(Math.min(real,1));
  G.time+=dt;G.legendT+=dt;if(G.legendT>4){G.legendT=0;G.legendI++;}
  for(const f of G.feed)f.t+=dt;G.feed=G.feed.filter(f=>f.t<7);
  if(G.phase==='play'){updPlayers(dt);updForce(dt);}updFx(dt);if(G.phase==='play')guardPlayers();updRound(dt);updCam(dt);autoSim(dt);
  draw();}
function init(){resize();buildMap();buildBg();buildCommonSprites();buildFxSprites();for(const k of BASE)newTeam(k);newRound(true);buildTest();bindUI();
  CAM.x=W/2;CAM.y=MAPH/2;$('load').remove();requestAnimationFrame(frame);}
addEventListener('resize',()=>{const oldMH=MH;resize();buildBg();if(MH!==oldMH){/* mapa mantém o tamanho original */MH=MAPH;}});
try{init();}catch(e){console.error(e);const b=$('err');b.hidden=false;b.textContent='Erro ao iniciar: '+e.message;}
window.GDC={G,TILES,COLORS,onChat,onGift,onLike,sendFake,newRound,connCheck,pushFront,frontierOf};
