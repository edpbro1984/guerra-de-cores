/* Guerra de Cores — SOM: tudo sintetizado em WebAudio (mesma ideia dos outros jogos: compressor + limitador + reverb).
   Música de fundo gerada em tempo real (loop) + efeitos: entrar, captura, evolução, rosa, meteoro, raio, gelo, tempestade, terremoto, vitória. */
'use strict';
let AC=null,OUT,BUS,MUS,REV,NOISE;const SFXT={};
function audioUnlock(){if(AC){if(AC.state==='suspended')AC.resume();return;}
  try{AC=new (window.AudioContext||window.webkitAudioContext)({latencyHint:'interactive'});}catch(e){return;}
  OUT=AC.createGain();const lim=AC.createDynamicsCompressor();lim.threshold.value=-4;lim.ratio.value=18;lim.attack.value=.002;lim.release.value=.15;
  const comp=AC.createDynamicsCompressor();comp.threshold.value=-20;comp.ratio.value=4;comp.knee.value=10;
  BUS=AC.createGain();BUS.connect(comp);comp.connect(lim);lim.connect(OUT);OUT.connect(AC.destination);
  MUS=AC.createGain();MUS.gain.value=.0001;MUS.connect(comp);
  REV=AC.createConvolver();const n=AC.sampleRate*2.2|0,b=AC.createBuffer(2,n,AC.sampleRate);
  for(let c=0;c<2;c++){const d=b.getChannelData(c);for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/n,2.6);}
  REV.buffer=b;const rg=AC.createGain();rg.gain.value=.28;REV.connect(rg);rg.connect(comp);
  const L=AC.sampleRate*2,nb=AC.createBuffer(1,L,AC.sampleRate),nd=nb.getChannelData(0);for(let i=0;i<L;i++)nd[i]=Math.random()*2-1;NOISE=nb;
  setVol();musicStart();}
function setVol(){if(!AC)return;const t=AC.currentTime;OUT.gain.setTargetAtTime(SET.som?SET.vol:0,t,.05);MUS.gain.setTargetAtTime(SET.musica?.42:0.0001,t,.3);}
function dst(g,rev){const x=AC.createGain();x.gain.value=g;x.connect(BUS);if(rev){const s=AC.createGain();s.gain.value=rev;x.connect(s);s.connect(REV);}return x;}
function tone(type,f0,f1,t,dur,peak,to,a){const o=AC.createOscillator(),g=AC.createGain();o.type=type;o.frequency.setValueAtTime(f0,t);
  if(f1&&f1!==f0)o.frequency.exponentialRampToValueAtTime(Math.max(20,f1),t+dur);
  g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(peak,t+(a||.005));g.gain.exponentialRampToValueAtTime(.0001,t+dur);
  o.connect(g);g.connect(to);o.start(t);o.stop(t+dur+.05);}
function noise(t,dur,peak,type,f0,f1,q,to,a){const s=AC.createBufferSource();s.buffer=NOISE;s.loop=true;const f=AC.createBiquadFilter();f.type=type;f.Q.value=q||1;
  f.frequency.setValueAtTime(f0,t);if(f1)f.frequency.exponentialRampToValueAtTime(f1,t+dur);const g=AC.createGain();
  g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(peak,t+(a||.01));g.gain.exponentialRampToValueAtTime(.0001,t+dur);
  s.connect(f);f.connect(g);g.connect(to);s.start(t,Math.random());s.stop(t+dur+.05);}
// limita repetição do mesmo som (live com muitos eventos não pode virar barulho)
function sfx(name,arg){if(!AC||!SET.som||AC.state!=='running')return;const now=AC.currentTime,gap={cap:.07,join:.12,rose:.08,beam:.09,beamBig:.07,meteor:.12,meteorHit:.09,bolt:.12,giftIn:.3}[name]||.05;
  if(SFXT[name]&&now-SFXT[name]<gap)return;SFXT[name]=now;const t=now+.01;
  switch(name){
  case 'cap':{const d=dst(.11,.1);tone('triangle',880+Math.random()*300,1300,t,.07,.5,d);break;}
  case 'join':{const d=dst(.25,.25);tone('sine',520,780,t,.12,.6,d);tone('sine',780,1170,t+.07,.14,.5,d);break;}
  case 'like':{const d=dst(.12,.2);tone('sine',1200,1500,t,.08,.4,d);break;}
  case 'rose':{const d=dst(.5,.5);[1318,1568,2093,2637,3136].forEach((f,i)=>{tone('sine',f,f,t+i*.05,.45,.38,d);tone('triangle',f/2,f/2,t+i*.05,.3,.12,d);});noise(t,.5,.14,'highpass',6000,11000,1,d,.02);tone('sine',220,440,t,.25,.3,d);break;}
  case 'evolve':{const d=dst(.32,.4);[392,494,587,784,988].forEach((f,i)=>{tone('sawtooth',f,f*1.01,t+i*.06,.22,.18,d,.01);tone('sine',f*2,f*2,t+i*.06,.25,.2,d);});break;}
  case 'champ':{const d=dst(.5,.55);[523,659,784,1047].forEach((f,i)=>{tone('sawtooth',f,f,t+i*.09,.5,.2,d,.02);tone('square',f/2,f/2,t+i*.09,.4,.08,d);});
    tone('sine',1568,1568,t+.4,1.2,.25,d);noise(t+.35,.9,.12,'highpass',5000,12000,1,d,.05);tone('sine',70,40,t,.6,.7,d);break;}
  case 'beamBig':{const d=dst(.38,.35);tone('sawtooth',2400,180,t,.45,.4,d);tone('square',1200,90,t,.4,.2,d);noise(t,.35,.35,'bandpass',4000,600,2,d);tone('sine',90,40,t+.05,.3,.6,d);break;}
  case 'zap':{const d=dst(.6,.45);for(let i=0;i<6;i++)tone('sawtooth',2600-i*250,200,t+i*.035,.35,.3,d);noise(t,.6,.4,'bandpass',5000,500,2,d);tone('sine',140,35,t,.7,.8,d);break;}
  case 'beam':{const d=dst(.26,.3);tone('sawtooth',1800,300,t,.35,.35,d);tone('square',900,120,t,.3,.15,d);noise(t,.25,.2,'bandpass',3000,800,3,d);break;}
  case 'meteorStart':{const d=dst(.6,.5);noise(t,1.6,.5,'lowpass',300,1400,1,d,.4);tone('sawtooth',50,35,t,1.6,.3,d,.3);tone('sine',38,30,t,1.8,.6,d,.2);break;}
  case 'meteorHit':{const d=dst(.75,.35);tone('sine',110,28,t,.7,1,d,.003);noise(t,.6,.8,'lowpass',1600,90,1,d,.003);noise(t,.12,.4,'highpass',2500,0,1,d,.001);break;}
  case 'giftIn':{const d=dst(.45,.5),lv=arg||0;noise(t,.4,.3,'bandpass',800,5000,1,d,.15);const base=[659,784,880,988,1047,1319][lv]||784;[1,1.25,1.5,2].forEach((m,i)=>tone('triangle',base*m,base*m,t+.12+i*.06,.4,.22,d));if(lv>=2)tone('sine',80,45,t,.6,.6,d);break;}
  case 'thaw':{const d=dst(.35,.6);for(let i=0;i<10;i++)tone('sine',3000-i*200,1500,t+i*.05,.2,.15,d);break;}
  case 'meteor':{const d=dst(.5,.35);noise(t,.5,.35,'bandpass',2500,300,2,d,.2);tone('sine',120,35,t+.45,.6,.9,d,.005);noise(t+.45,.5,.5,'lowpass',900,120,1,d,.005);break;}
  case 'ice':{const d=dst(.7,.6);noise(t,.5,.6,'highpass',2500,8000,1,d,.01);tone('sine',90,40,t,.8,.7,d);for(let i=0;i<14;i++)tone('sine',2000+Math.random()*2500,0,t+i*.04,.6,.18,d);noise(t,1.2,.18,'highpass',4000,9000,2,d,.3);tone('triangle',330,220,t,1.2,.25,d,.1);break;}
  case 'bolt':{const d=dst(.65,.5);noise(t,.08,.9,'highpass',2000,0,1,d,.001);noise(t+.05,1.4,.6,'lowpass',600,80,1,d,.02);tone('sine',60,30,t,1,.6,d);break;}
  case 'storm':{const d=dst(.55,.6);noise(t,5,.4,'bandpass',500,1800,.7,d,1);noise(t,5,.25,'highpass',3000,6000,1,d,1.5);tone('sawtooth',55,45,t,4,.18,d,.8);noise(t+.2,1.6,.7,'lowpass',700,70,1,d,.02);break;}
  case 'quake':{const d=dst(.95,.6);tone('sine',35,20,t,3,1,d,.05);noise(t+.2,2.6,.6,'lowpass',250,40,1,d,.1);tone('sine',55,22,t,2.2,1,d,.01);tone('sawtooth',40,25,t,1.8,.35,d,.02);noise(t,2,.7,'lowpass',400,60,1,d,.02);
    [523,659,784,1047,1319].forEach((f,i)=>tone('triangle',f,f,t+.5+i*.08,.8,.15,d));break;}
  case 'open':{const d=dst(.4,.5);[392,523,659].forEach((f,i)=>tone('sawtooth',f,f,t+i*.12,.6,.18,d,.03));noise(t,.8,.15,'bandpass',800,4000,1,d,.2);break;}
  case 'elim':{const d=dst(.35,.5);[523,440,349,262].forEach((f,i)=>tone('triangle',f,f*.98,t+i*.14,.4,.3,d));break;}
  case 'win':{const d=dst(.5,.55);const seq=[523,523,523,659,784,659,784,1047];seq.forEach((f,i)=>{tone('sawtooth',f,f,t+i*.13,.3,.2,d,.01);tone('sine',f*2,f*2,t+i*.13,.35,.12,d);});
    tone('sine',130,130,t,1.6,.3,d,.05);noise(t+1,1.2,.15,'highpass',5000,12000,1,d,.1);break;}
  case 'tick':{const d=dst(.2,0);tone('square',1000,1000,t,.05,.3,d);break;}
  }}
/* ---------- música: loop simples, calmo, épico (Am–F–C–G) ---------- */
const MUSIC={on:false,next:0,step:0};
function musicStart(){if(MUSIC.on)return;MUSIC.on=true;MUSIC.next=AC.currentTime+.2;setInterval(musicTick,120);}
function musicTick(){if(!AC||AC.state!=='running')return;const spb=60/112/2;   // colcheias a 112 bpm
  const CH=[[220,261.6,329.6],[174.6,220,261.6],[261.6,329.6,392],[196,246.9,293.7]];
  while(MUSIC.next<AC.currentTime+.4){const t=MUSIC.next,s=MUSIC.step,bar=(s>>3)%4,ch=CH[bar],i=s%8;
    if(i===0){for(const f of ch){const o=AC.createOscillator(),g=AC.createGain(),fl=AC.createBiquadFilter();o.type='sawtooth';o.frequency.value=f;fl.type='lowpass';fl.frequency.value=900;
        g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.05,t+.3);g.gain.exponentialRampToValueAtTime(.0001,t+spb*8);o.connect(fl);fl.connect(g);g.connect(MUS);o.start(t);o.stop(t+spb*8+.1);}
      tone('sine',ch[0]/2,ch[0]/2,t,spb*3,.35,MUS,.01);}
    if(i===4)tone('sine',ch[0]/2,ch[0]/2,t,spb*3,.25,MUS,.01);
    const arp=[0,1,2,1,2,0,2,1][i];tone('triangle',ch[arp]*2,ch[arp]*2,t,spb*.9,.07,MUS,.005);
    if(i%4===0)tone('sine',110,40,t,.18,.35,MUS,.002);
    if(i%4===2)noise(t,.06,.05,'highpass',7000,0,1,MUS,.002);
    MUSIC.next+=spb;MUSIC.step++;}}
