/* Guerra de Cores — conexão com a live (Euler Stream + TikFinity local).
   Copiado do padrão dos outros jogos (Guerra de Robôs / Guerra Moderna). Não mexer sem necessidade. */
'use strict';
/* ===== leitura de eventos do Euler Stream (mesma do Guerra Moderna) ===== */
function fanNum(){for(const v of arguments){const n=Number(v);if(isFinite(n)&&n>0)return n;}return 0;}
function firstUrl(v){if(!v)return null;if(typeof v==='string')return v;if(Array.isArray(v))return v.find(x=>typeof x==='string')||null;return null;}
function userOf(){
  const has=v=>v!=null&&v!==''&&v!==0&&v!=='0';
  const isU=o=>o&&typeof o==='object'&&!Array.isArray(o)&&(has(o.uniqueId)||has(o.nickname)||has(o.userId)||has(o.displayId)||has(o.id)||has(o.secUid));
  const isTop=o=>o&&typeof o==='object'&&(has(o.uniqueId)||has(o.nickname)||has(o.userId)||has(o.displayId));
  const cands=[];
  for(const d of arguments){if(!d||typeof d!=='object')continue;
    cands.push(d.user,d.userInfo,d.sender,d.fromUser,d.author,d.user&&d.user.user,d.data&&d.data.user,d.data&&d.data.userInfo);}
  let u=cands.find(isU)||null;
  if(!u){for(const d of arguments)if(isTop(d)){u=d;break;}}
  u=u||{};
  const s=v=>has(v)?String(v):'';
  // chave = userId (número fixo da conta) → uniqueId (@) → … ; apelido só em último caso (dois "Juninho" não podem virar um só)
  let uid=s(u.userId)||s(u.id),uq=s(u.uniqueId)||s(u.displayId);
  if(!uid&&!uq){for(const d of arguments){if(d&&typeof d==='object'){uid=s(d.userId);uq=s(d.uniqueId)||s(d.displayId);if(uid||uq)break;}}}
  let id=uid||uq||s(u.secUid)||(has(u.nickname)?'nick:'+String(u.nickname):'');
  let name='';
  for(const c of [u.nickname,u.uniqueId,u.displayId]){if(has(c)&&clean(String(c))!=='anon'){name=String(c);break;}}
  if(!name&&id)name='Piloto '+id.slice(-4);
  const pp=u.profilePicture||{},at=u.avatarThumb||{};
  return{id:id||'anon',name:name||'anon',uq:uq||'',uid:uid||'',
    photo:firstUrl(pp.urls)||firstUrl(pp.url)||firstUrl(pp.urlList)||firstUrl(at.urlList)||firstUrl(at.urls)||firstUrl(at.url)||
      (typeof u.profilePictureUrl==='string'?u.profilePictureUrl:null)||null};}
function textOf(){
  for(const d of arguments){if(!d||typeof d!=='object')continue;
    for(const o of [d,d.data,d.event]){if(!o||typeof o!=='object')continue;
      for(const x of [o.comment,o.content,o.text,o.msg,o.message]){if(typeof x==='string'&&x.trim())return x;}}}
  return '';}
/* toda mensagem com usuário vai para a lógica de entrada; nada é descartado pela fase do jogo */
function jsonSafe(s){if(typeof s!=='string'||!/\d{16}/.test(s))return s;
  const re=/-?\d+(\.\d+)?([eE][+-]?\d+)?/y;let o='',i=0,inS=false;const n=s.length;
  while(i<n){const c=s[i];
    if(inS){if(c==='\\'){o+=c+(s[i+1]||'');i+=2;continue;}if(c==='"')inS=false;o+=c;i++;continue;}
    if(c==='"'){inS=true;o+=c;i++;continue;}
    if(c==='-'||(c>='0'&&c<='9')){re.lastIndex=i;const mm=re.exec(s);
      if(mm){const t=mm[0];o+=(!mm[1]&&!mm[2]&&t.replace('-','').length>=16)?'"'+t+'"':t;i+=t.length;continue;}}
    o+=c;i++;}
  return o;}
/* valores JSON colados no mesmo frame ({..}{..}, {..}\n[..]): separa no nível de fora, respeitando strings */
function splitJson(s){const out=[];let d=0,inS=false,st=-1;
  for(let i=0;i<s.length;i++){const c=s[i];
    if(inS){if(c==='\\'){i++;continue;}if(c==='"')inS=false;continue;}
    if(c==='"'){inS=true;continue;}
    if(c==='{'||c==='['){if(d===0)st=i;d++;}
    else if(c==='}'||c===']'){if(d>0)d--;if(d===0&&st>=0){out.push(s.slice(st,i+1));st=-1;}}}
  return out;}
/* "data" que chega como texto JSON (mensagem embrulhada duas vezes) */
function jparse(x){if(typeof x!=='string')return x;const t=x.trim();if(!/^[\[{]/.test(t))return x;
  try{return JSON.parse(jsonSafe(t));}catch(_){return x;}}
const LOTE=['messages','events','msgs','items','batch'];
/* envelope = objeto sem usuário/texto próprio que só carrega um lote (ou outro envelope) */
function isEnv(o,depth){if(!o||typeof o!=='object'||Array.isArray(o)||(depth||0)>6)return false;
  if(o.user||o.userId||o.uniqueId||o.comment!=null||o.content!=null)return false;
  if(LOTE.some(k=>Array.isArray(o[k]))||Array.isArray(o.data))return true;
  if(typeof o.data==='string')o.data=jparse(o.data);
  return isEnv(o.data,(depth||0)+1);}
function msgsOf(x,out,depth){out=out||[];depth=depth||0;
  x=jparse(x);
  if(!x||typeof x!=='object'||depth>8)return out;
  if(Array.isArray(x)){for(const y of x)msgsOf(y,out,depth+1);return out;}
  if(typeof x.data==='string')x.data=jparse(x.data);
  for(const k of LOTE)if(Array.isArray(x[k])){for(const y of x[k])msgsOf(y,out,depth+1);return out;}
  if(Array.isArray(x.data)){for(const y of x.data)msgsOf(y,out,depth+1);return out;}
  if(isEnv(x.data,0)){msgsOf(x.data,out,depth+1);return out;}
  out.push(x);return out;}
/* nome do evento: prefere o que diz o que é (chat, comment, gift, like…) entre todos os campos de tipo do item e do data */
function typeOf(m){const d=m.data&&typeof m.data==='object'?m.data:null;
  const all=[m.type,m.event,m.method,m.msgType,m.eventType,m.common&&m.common.method,
    d&&d.type,d&&d.event,d&&d.method,d&&d.msgType,d&&d.common&&d.common.method].filter(x=>typeof x==='string'&&x);
  return all.find(x=>/chat|comment|gift|member|join|enter|like|follow|social|share/i.test(x))||all[0]||'';}
/* um item do lote: erro num item nunca derruba os outros */
function parseFrame(s){
  if(typeof s!=='string'){const k=Object.prototype.toString.call(s);return (k==='[object Object]'||k==='[object Array]')?[s]:[];}
  s=jsonSafe(s);
  try{return [JSON.parse(s)];}catch(_){}
  const out=[];
  for(const p of splitJson(s)){try{out.push(JSON.parse(p));}catch(_){}}
  return out;}
/* um frame de texto do WebSocket → todos os itens do lote, um a um (o "Teste EU" usa exatamente este caminho) */

function clean(n){n=(n||'').normalize('NFC').replace(/[^\p{L}\p{N} ]/gu,' ').replace(/\s+/g,' ').trim().slice(0,14).trim();return n||'anon';}


/* ===================== LIVE: Euler Stream (+ TikFinity local) ===================== */
let ws=null,wsTry=0,wsTimer=0,wsCfg=null,wsLast=0,tf=null;const streak={};
function setStatus(t){for(const id of ['st','ist']){const e=$(id);if(e)e.textContent=t;}}
function connect(u,k,auto){clearTimeout(wsTimer);wsCfg={u,k};setStatus((auto?'Reconectando':'Conectando')+' @'+u+'…');
  try{if(ws){ws.onclose=null;ws.close();}}catch(_){}
  let s;try{s=new WebSocket('wss://ws.eulerstream.com?uniqueId='+encodeURIComponent(u)+'&apiKey='+encodeURIComponent(k)+'&features.rawMessages=false');}catch(e){return retry('Falha ao abrir');}
  ws=s;s.onopen=()=>{if(ws!==s)return;wsTry=0;wsLast=Date.now();G.live=true;setStatus('🟢 Ao vivo: @'+u);toast('🟢 Conectado à live @'+esc(u));};
  s.onmessage=e=>{wsLast=Date.now();onFrame(e.data);};
  s.onclose=e=>{if(ws!==s)return;const r=(e.code+' '+(e.reason||'')).toLowerCase();
    if(/api key|unauthori|4401|401|invalid/.test(r)){setStatus('🔴 Chave inválida ('+e.code+'). Confira a chave do Euler.');return;}
    retry('🟠 '+(/offline|not live|4404/.test(r)?'Live fechada':'Caiu ('+e.code+')'));};
  function retry(msg){const d=Math.min(15000,1500*Math.pow(2,Math.min(wsTry++,4)));setStatus(msg+' · tentando em '+Math.round(d/1000)+'s');
    wsTimer=setTimeout(()=>wsCfg&&connect(wsCfg.u,wsCfg.k,true),d);}}
addEventListener('online',()=>{if(wsCfg&&(!ws||ws.readyState>1)){wsTry=0;connect(wsCfg.u,wsCfg.k,true);}});
setInterval(()=>{if(!wsCfg||!ws)return;if(ws.readyState>1||(ws.readyState===1&&wsLast&&Date.now()-wsLast>90000)){wsTry=0;connect(wsCfg.u,wsCfg.k,true);}},15000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&wsCfg&&(!ws||ws.readyState>1)){wsTry=0;connect(wsCfg.u,wsCfg.k,true);}});
// TikFinity (programa no PC) — mesmo caminho de leitura
function connectTF(){try{if(tf){tf.onclose=null;tf.close();}}catch(_){}let s;try{s=new WebSocket('ws://localhost:21213/');}catch(e){setStatus('🔴 TikFinity não encontrado');return;}
  tf=s;s.onopen=()=>{G.live=true;setStatus('🟢 TikFinity conectado (localhost:21213)');toast('🟢 TikFinity conectado');};s.onmessage=e=>onFrame(e.data);
  s.onclose=()=>{if(tf!==s)return;setStatus('🟠 TikFinity desconectado · tentando de novo');setTimeout(()=>tf===s&&connectTF(),5000);};}
async function onFrame(d){try{if(d instanceof Blob)d=await d.text();else if(d instanceof ArrayBuffer)d=new TextDecoder().decode(d);}catch(_){}
  const all=[];for(const f of parseFrame(d))for(const m of msgsOf(f))all.push(m);
  for(const pass of [0,1])for(const m of all){if(isLikeItem(m)!==(pass===1))continue;try{handleItem(m);}catch(err){console.error('[gdc] evento',err);}}}
function later(f){f();}
const likeQ=new Map();
function queueLike(u,n){const e=likeQ.get(u.id);if(e){e.n+=n;e.u=u;}else likeQ.set(u.id,{u,n});}
setInterval(()=>{if(!likeQ.size)return;const L=[...likeQ.values()];likeQ.clear();for(const e of L)try{onLike(e.u,e.n);}catch(err){console.error(err);}},1500);
function isLikeItem(m){return /like/i.test(typeOf(m))&&!/gift/i.test(typeOf(m));}
const ALIAS={};
function resolveId(u){const uq=u.uq?'uq:'+u.uq.toLowerCase():'',ui=u.uid?String(u.uid):'';
  if(uq&&ui){ALIAS[ui]=uq;const a=G.players[ui],b=G.players[uq];if(a&&!b){G.players[uq]=a;a.id=uq;delete G.players[ui];}return uq;}
  if(ui){if(ALIAS[ui])return ALIAS[ui];return ui;}
  if(uq)return uq;return u.id;}
let memberT=0;
function handleItem(m){const type=typeOf(m);let d=m.data&&typeof m.data==='object'&&!Array.isArray(m.data)?m.data:m;
  if(d.data&&typeof d.data==='object'&&!d.user&&(d.data.user||d.data.comment!=null))d=d.data;
  const u=userOf(d,m);if(!u||u.id==='anon')return;u.id=resolveId(u);
  if(/gift/i.test(type)){const gd=d.giftDetails||d.gift||{},ex=d.extendedGiftInfo||{};
    const dia=fanNum(d.diamondCount,gd.diamondCount,gd.diamond_count,ex.diamond_count)||1;
    const name=d.giftName||gd.giftName||gd.name||ex.name||'';const gid=String(d.giftId||gd.id||name);
    const rc=fanNum(d.repeatCount,m.repeatCount)||1,gt=d.giftType!=null?d.giftType:gd.giftType;
    const end=d.repeatEnd!=null?d.repeatEnd:m.repeatEnd,streaking=d.streaking===true||(Number(gt)===1&&!(end===true||Number(end)===1));
    const key=u.id+'|'+gid,prev=streak[key]||0,delta=Math.max(0,rc-prev);
    if(streaking)streak[key]=rc;else delete streak[key];
    if(!streaking&&!G.test)try{ghLog(u,name||gid,rc,dia);}catch(e){}
    if(delta>0)later(()=>onGift(u,dia,delta,name,rc));return;}
  if(/like/i.test(type)){queueLike(u,Math.min(200,fanNum(d.likeCount,d.count,m.likeCount)||1));return;}
  if(/member|join|enter/i.test(type)){if(!G.players[u.id]&&G.time-memberT>8){memberT=G.time;later(()=>toast(`👋 ${esc(clean(u.name))} chegou · digite uma <b>cor</b> para entrar`));}return;}
  const txt=textOf(d,m);if(txt&&(/chat|comment/i.test(type)||!type))later(()=>onChat(u,txt));}

