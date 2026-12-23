/* Aura de Mía · DINÁMICA: el dedo fantasma (29 gestos), qué gesto toca en cada momento y las fases de la charla
   (reposo → escuchando → recibido → pensando → hablando frase a frase → cierre), con corte de verdad al interrumpirla.
   Solo lógica: no dibuja ni habla. Quien la usa le pasa «manos» (H) para pintar, hablar y callar. Sirve en la página y en node. */
(function(raiz){
'use strict';
const TAU=Math.PI*2, clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const A=raiz.ACTOS_AURA||(typeof require!=='undefined'?require('./actos.js'):null), KI=A.KI;

/* ---------- 1. Los 29 gestos: curvas en una caja de −1 a 1 (y hacia arriba); cada gesto es una lista de trazos ---------- */
const tr=(n,f)=>{const o=[];for(let i=0;i<=n;i++)o.push(f(i/n));return o;};
const rec=(...p)=>{const o=[];for(let i=0;i<p.length-1;i++){const m=10;for(let k=0;k<m;k++)o.push([p[i][0]+(p[i+1][0]-p[i][0])*k/m,p[i][1]+(p[i+1][1]-p[i][1])*k/m]);}o.push(p[p.length-1]);return o;};
const circ=(r,v,a0)=>tr(Math.round(48*v)+8,t=>[r*Math.cos((a0||0)+TAU*v*t),r*Math.sin((a0||0)+TAU*v*t)]);
const punto=(x,y,r)=>tr(14,t=>[x+(r||.07)*Math.cos(TAU*1.5*t),y+(r||.07)*Math.sin(TAU*1.5*t)]);
const esp=(d,v)=>tr(90,t=>{const r=(d>0?t:1-t)*.93+.07,a=TAU*v*t;return[r*Math.cos(a),r*Math.sin(a)];});
const ruidoso=(n,amp,rng)=>{const f=[rng(),rng(),rng(),rng()].map(x=>x*TAU);return tr(n,t=>[amp*(.6*Math.sin(TAU*5*t+f[0])+.4*Math.sin(TAU*11*t+f[1])),amp*(.6*Math.sin(TAU*6*t+f[2])+.4*Math.sin(TAU*9*t+f[3]))]);};
// dur = segundos que tarda a ritmo normal; r = tamaño relativo; suave = se puede usar en calma
const G={
 circulo:{n:'Círculo',dur:2.4,r:.85,suave:1,f:()=>[circ(1,1.15,1.6)]},
 anillo:{n:'Anillo pequeño',dur:2.6,r:.30,suave:1,f:()=>[circ(1,1)]},
 espiralFuera:{n:'Espiral hacia fuera',dur:2,r:1,f:()=>[esp(1,2.2)]},
 espiralDentro:{n:'Espiral hacia dentro',dur:2.4,r:.9,suave:1,f:()=>[esp(-1,2.2)]},
 ocho:{n:'Ocho / infinito',dur:2.4,r:1,f:()=>[tr(96,t=>[Math.sin(TAU*t),.5*Math.sin(2*TAU*t)])]},
 ola:{n:'Ola',dur:2,r:1,f:()=>[tr(80,t=>[-1+2*t,.36*Math.sin(TAU*2*t)])]},
 zeta:{n:'Z / zigzag',dur:1.1,r:.85,duro:1,f:()=>[rec([-.8,.8],[.8,.8],[-.8,-.8],[.8,-.8])]},
 equis:{n:'X',dur:.9,r:.85,duro:1,f:()=>[rec([-.8,.8],[.8,-.8]),rec([.8,.8],[-.8,-.8])]},
 rayos:{n:'Rayos',dur:1.7,r:1,f:()=>[0,1,2,3,4,5,6,7].map(k=>{const a=TAU*((k*3)%8)/8+.2;return rec([.12*Math.cos(a),.12*Math.sin(a)],[.95*Math.cos(a),.95*Math.sin(a)]);})},
 sonrisa:{n:'Sonrisa',dur:1.5,r:.95,f:()=>[tr(40,t=>[-.8+1.6*t,.3-.75*(1-(2*t-1)**2)])]},
 arcoTriste:{n:'Arco triste',dur:2.8,r:.85,suave:1,f:()=>[tr(40,t=>[-.8+1.6*t,-.35+.7*(1-(2*t-1)**2)])]},
 goteo:{n:'Goteo',dur:3,r:.8,f:()=>[[-.55,.75,.15],[.05,.9,-.25],[.6,.7,.05]].map(g=>tr(18,t=>[g[0]+.03*Math.sin(TAU*t),g[1]+(g[2]-.5-g[1])*t*t]))},
 volutas:{n:'Volutas que suben',dur:2.6,r:1,f:()=>[tr(90,t=>[.38*Math.sin(TAU*2.6*t)*(1-.35*t),-.9+1.8*t])]},
 corazon:{n:'Corazón',dur:2.6,r:.95,f:()=>[tr(80,t=>{const a=TAU*t;return[16*Math.sin(a)**3/17,(13*Math.cos(a)-5*Math.cos(2*a)-2*Math.cos(3*a)-Math.cos(4*a))/17+.08];})]},
 latido:{n:'Latido (dos toques)',dur:1.1,r:.55,toque:1,suave:1,f:()=>[punto(-.12,0,.16),punto(.16,.03,.24)]},
 toque:{n:'Toque',dur:.4,r:.5,toque:1,f:()=>[punto(0,0,.14)]},
 temblor:{n:'Temblor',dur:1.4,r:.7,duro:1,f:r=>[ruidoso(110,.34,r)]},
 latigo:{n:'Látigo',dur:.55,r:1,duro:1,f:()=>[tr(26,t=>[-.95+1.9*Math.pow(t,1.7),.16-.5*Math.sin(Math.PI*t)*(1-t)-.05*t])]},
 interrogacion:{n:'Interrogación',dur:1.9,r:.9,f:()=>[tr(40,t=>{const a=Math.PI*(.95-1.5*t);return[.48*Math.cos(a),.45+.42*Math.sin(a)];}).concat(rec([.0,.02],[0,-.35])),punto(0,-.75,.07)]},
 exclamacion:{n:'Exclamación',dur:1.1,r:.9,f:()=>[rec([0,.9],[0,-.35]),punto(0,-.75,.08)]},
 garabato:{n:'Garabato',dur:2.6,r:.5,f:r=>[ruidoso(90,.8,r).map((p,i,a)=>{const q=a[Math.max(0,i-3)];return[(p[0]+q[0])/2,(p[1]+q[1])/2];})]},
 abrazo:{n:'Abrazo (dos arcos)',dur:3,r:.95,suave:1,f:()=>[tr(34,t=>{const a=Math.PI*(.55+.93*t);return[.85*Math.cos(a),.85*Math.sin(a)];}),tr(34,t=>{const a=Math.PI*(.45-.93*t);return[.85*Math.cos(a),.85*Math.sin(a)];})]},
 visto:{n:'Visto ✓',dur:.95,r:.8,f:()=>[rec([-.62,.02],[-.2,-.48],[.72,.66])]},
 no:{n:'«No» (balanceo)',dur:1.1,r:.75,f:()=>[tr(60,t=>[-.75*Math.cos(TAU*1.5*t)*(1-.45*t),.03*Math.sin(TAU*3*t)])]},
 si:{n:'«Sí» (cabeceo)',dur:1.1,r:.65,f:()=>[tr(60,t=>[.03*Math.sin(TAU*3*t),.7*Math.cos(TAU*1.5*t)*(1-.45*t)])]},
 duda:{n:'Duda (S lenta)',dur:2.6,r:.85,f:()=>[tr(60,t=>[.6*Math.sin(TAU*t)*(1-.6*t),.9-1.8*t])]},
 radar:{n:'Radar / buscar',dur:2.4,r:1,f:()=>[tr(100,t=>{const r=.18+.8*t,a=-TAU*1.8*t;return[r*Math.cos(a),r*Math.sin(a)];})]},
 orbita:{n:'Órbita',dur:2.6,r:.62,suave:1,f:()=>[circ(1,1.3)]},
 aureola:{n:'Aureola grande (calma)',dur:6,r:1.12,suave:1,f:()=>[circ(1,1.05,-1.57)]}
};
Object.keys(G).forEach((k,i)=>{G[k].id=k;G[k].c='C'+(i+1);});

/* ---------- 2. Qué gesto toca ---------- */
// por tipo de respuesta: los primeros son «el suyo»; el número es el peso
const POR_ACTO={
 saludo:{ola:3,sonrisa:1.5,si:1},despedida:{ola:2,anillo:1.5,circulo:1},agradecer:{abrazo:2,circulo:1.5,sonrisa:1},carino:{corazon:3,abrazo:1.5,latido:1},
 disculpa:{duda:2,arcoTriste:1.5},afirmar:{si:3,visto:1.5},negar:{no:3},duda:{duda:3,interrogacion:1},preguntar:{interrogacion:3},aclarar:{interrogacion:2,radar:1.5},
 invitar:{espiralDentro:2,circulo:1.5},explicar:{circulo:2,ola:1.6,ocho:.8},enumerar:{toque:3},consolar:{abrazo:3,circulo:1.5},celebrar:{rayos:2,espiralFuera:2,volutas:1.5},
 animar:{volutas:2.5,si:1,espiralFuera:1},bromear:{latigo:2,ola:1.5,ocho:1},aviso:{exclamacion:3,latido:1},limite:{no:2,zeta:1.2,exclamacion:1},error:{no:2,temblor:.8},
 buscando:{radar:3},ejecutando:{orbita:3},hecho:{visto:3},recordando:{espiralDentro:3},sorpresa:{rayos:2,toque:1.5,espiralFuera:1},cantar:{ola:2,ocho:2,volutas:1.5},
 contencion:{aureola:3,circulo:1.2},silencio:{anillo:1}};
// por emoción (las 18 caras)
const POR_EMO={
 reposo:{anillo:3,orbita:.6},contenta:{ocho:2,sonrisa:2,espiralFuera:1},riendo:{espiralFuera:2,ocho:2,volutas:1.5,toque:1},escuchando:{espiralDentro:2,anillo:2},pensando:{orbita:2,garabato:1.5,duda:1},
 triste:{arcoTriste:2.5,goteo:1.5,circulo:1},llorando:{goteo:3,arcoTriste:1.5,temblor:.8},enfadada:{zeta:2,equis:2,latigo:1.5},sorprendida:{toque:1.5,rayos:2.5,espiralFuera:1.5},asustada:{temblor:3,zeta:1,espiralDentro:1},
 'pícara':{ola:2,ocho:1.2,latigo:1.5},enamorada:{corazon:3,abrazo:1.5,circulo:1,latido:1},cansada:{circulo:2,arcoTriste:1.2},dormida:{anillo:1},curiosa:{interrogacion:2,radar:1.5,espiralFuera:1},
 cantando:{ola:2,ocho:2,volutas:1.5},reojo:{latigo:1.5,duda:1.5,ola:1},habla:{circulo:1.5,ola:1.5,ocho:1}};
const EMO8=['alegria','carino','miedo','sorpresa','tristeza','rechazo','enfado','curiosidad'];
const POR_EMO8={alegria:{ocho:1.5,sonrisa:1.5,espiralFuera:1.5,volutas:1},carino:{abrazo:1.5,circulo:1.2,corazon:1,latido:.7},miedo:{temblor:2,espiralDentro:1},sorpresa:{rayos:2,toque:1,espiralFuera:1},tristeza:{arcoTriste:2,goteo:1.3,circulo:1},rechazo:{no:1.5,latigo:1},enfado:{zeta:2,equis:2,latigo:1},curiosidad:{interrogacion:1.2,radar:1.5,espiralFuera:1}};

// E = los 16 valores; o = {acto, cara, primero, ultimo, calma, rng}
function elige(E,o){ const rng=o.rng||Math.random, w={};
 const suma=(t,k)=>{ if(t) for(const g in t) w[g]=(w[g]||0)+t[g]*k; };
 if(o.calma) suma(POR_ACTO.contencion,1);
 else if(o.acto&&o.primero) suma(POR_ACTO[o.acto],1);         // la primera figura de la frase es siempre la de su tipo de respuesta
 else { suma(POR_ACTO[o.acto],.55); suma(POR_EMO[o.cara],1.1); for(let i=0;i<8;i++) if(E[i]>.3) suma(POR_EMO8[EMO8[i]],E[i]*.5); }
 let L=Object.keys(w).filter(g=>permitido(g,E,o)); if(!L.length) L=['circulo'];
 const cer=E[KI.certeza], nov=E[KI.novedad]; let tot=0; const pw=L.map(g=>{ let x=Math.pow(w[g]||1,1+cer*.8-nov*.6); if(g===o.ultimo&&L.length>1) x*=.12; tot+=x; return x; });
 let r=rng()*tot; for(let i=0;i<L.length;i++){ r-=pw[i]; if(r<=0) return L[i]; } return L[L.length-1]; }
function permitido(g,E,o){ const q=G[g]; if(!q) return false;
 if(o.calma) return g==='aureola'||g==='circulo'||g==='anillo';
 if(o.cuidado&&(q.duro||g==='rayos'||g==='exclamacion')) return false;
 if(o.cara==='dormida'&&!o.acto&&!q.suave) return false;
 if(q.duro&&(E[KI.tristeza]>.45||E[KI.carino]>.7)&&!(g==='temblor'&&(E[KI.miedo]>.4||E[KI.tristeza]>.9))) return false;   // consolando o queriendo no hay X, Z ni látigo
 if(q.duro&&o.conf!==undefined&&o.conf<.7) return false;
 if((g==='abrazo'||g==='corazon')&&E[KI.enfado]>.5) return false;
 if(g==='goteo'&&E[KI.tristeza]<.4) return false;
 return true; }

/* ---------- 3. Del gesto a un trazo concreto: carácter = emoción ---------- */
function plan(id,E,o){ o=o||{}; const rng=o.rng||Math.random, g=G[id], e=k=>E[KI[k]], rn=()=>rng()*2-1;
 const act=clamp(e('activacion'),0,1), grav=e('gravedad'), dom=e('dominio'), cer=e('certeza'), cerca=e('cercania'), val=e('valencia');
 let tam=g.r*(.72+.32*dom+.18*act-.12*cerca)*(1+.07*rn()); if(o.calma) tam=g.r*.95;
 let vel=(.55+1.0*act+.35*e('urgencia'))*(1-.3*grav)*(1+.08*rn()); if(o.calma) vel=.8; vel=clamp(vel,.3,1.9); if(o.reposo){ vel=1.75; tam=g.r*1.25; }   // en reposo gira ligero para que el humo cierre el anillo
 let dur=g.dur/vel; if(o.max) dur=Math.min(dur,Math.max(.35,o.max));
 const trem=o.calma||o.reposo?0:clamp((1-cer-.35)*.05+e('miedo')*.07,0,.1);
 const pres=clamp(.62+.35*dom+.3*act+.2*grav,.5,1.35)*(o.calma?.72:1);
 const giro=o.reposo?0:(g.id==='no'||g.id==='si'||g.id==='interrogacion'||g.id==='visto'||g.id==='exclamacion'||g.id==='corazon'||o.calma)?.05*rn():.16*rn();
 const espejo=['circulo','anillo','ocho','ola','orbita','espiralFuera','espiralDentro','radar'].includes(id)&&!o.calma&&!o.reposo&&rng()<.5?-1:1;
 const cx=o.calma||o.reposo?0:.05*rn(), cy=(o.calma||o.reposo?0:.05*rn())+.05*val*(o.reposo?0:1);
 const tz=g.f(rng).map(t=>t.map(p=>{const x=p[0]*espejo*tam,y=p[1]*tam;return[cx+x*Math.cos(giro)-y*Math.sin(giro),cy+x*Math.sin(giro)+y*Math.cos(giro)];}));
 // longitudes para ir a ritmo constante; levantar el dedo entre trazos cuesta un respiro
 const L=tz.map(t=>{const a=[0];for(let i=1;i<t.length;i++)a.push(a[i-1]+Math.hypot(t[i][0]-t[i-1][0],t[i][1]-t[i-1][1]));return a;});
 const tot=L.reduce((s,a)=>s+a[a.length-1],0)||1, aire=tz.length>1?Math.min(.12,.4/tz.length):0, util=1-aire*(tz.length-1);
 const ph=[rng()*TAU,rng()*TAU];
 return {id,reposo:!!o.reposo,dur,tam,vel,pres,trem,toque:!!g.toque,loop:!!o.loop,tz,L,tot,aire,util,t:0,ph,calma:!!o.calma,
  // punto en la fracción u (0..1): {x,y,k (trazo), pluma}
  en(u){ let a=u*1; for(let k=0;k<tz.length;k++){ const f=L[k][L[k].length-1]/tot*util; if(a<=f||k===tz.length-1){ const s=clamp(f?a/f:1,0,1), suave=g.id==='latigo'?s:(s*.55+(s*s*(3-2*s))*.45); const d=suave*L[k][L[k].length-1]; let i=1; while(i<L[k].length-1&&L[k][i]<d) i++; const q=(d-L[k][i-1])/((L[k][i]-L[k][i-1])||1); const p=tz[k][i-1],n=tz[k][i];
        const w=trem*(.6*Math.sin(u*dur*31+ph[0])+.4*Math.sin(u*dur*53+ph[1])), w2=trem*(.6*Math.sin(u*dur*37+ph[1])+.4*Math.sin(u*dur*47+ph[0]));
        return {x:p[0]+(n[0]-p[0])*q+w,y:p[1]+(n[1]-p[1])*q+w2,k,pluma:true}; }
      a-=f; if(a<aire) return {x:tz[k+1][0][0],y:tz[k+1][0][1],k:k+1,pluma:false}; a-=aire; }
    return {x:0,y:0,k:0,pluma:false}; }}; }

/* ---------- 3 bis. Símbolos: caras (Tabler), dibujos (Quick, Draw!) y Blissymbolics ---------- */
// Se pintan con la nube calmada. Las caras, con todos los trazos a la vez; los dibujos, trazo a trazo, como los haría una persona.
function simbolo(tipo,nombre,datos){ const S0=datos||raiz.SIMBOLOS, tz=S0&&S0[tipo]&&S0[tipo][nombre]; if(!tz) return null;
 const L=tz.map(t=>{const a=[0];for(let i=1;i<t.length;i++)a.push(a[i-1]+Math.hypot(t[i][0]-t[i-1][0],t[i][1]-t[i-1][1]));return a;}), tot=L.reduce((s,a)=>s+a[a.length-1],0)||1;
 const simul=tipo!=='dibujos', dur=simul?1:clamp(tot*.11,1.3,2.6), prep=.65, fin=1.1, sale=.75;
 return {id:'simbolo',sim:{tipo,nombre},simul,tz,L,tot,t:0,prep,dur,fin,sale,total:prep+dur+fin+sale,prev:[],desde:null,via:[],ult:null}; }
const ARO=.375;   // radio del anillo de reposo
const suave=v=>v*v*(3-2*v);
// camino en espiral entre dos puntos (ángulo y radio), para que nada salte en línea recta
function espiral(a,b,v){ const ra=Math.hypot(a[0],a[1]), rb=Math.hypot(b[0],b[1]); let ta=Math.atan2(a[1],a[0]), d=Math.atan2(b[1],b[0])-ta; while(d>Math.PI) d-=TAU; while(d<-Math.PI) d+=TAU; const t=ta+d*v, rr=ra+(rb-ra)*v; return [rr*Math.cos(t),rr*Math.sin(t)]; }
const enAro=(p,giro)=>{ const t=Math.atan2(p[1],p[0])+giro; return [ARO*Math.cos(t),ARO*Math.sin(t)]; };
function puntoEn(t,L,u){ const d=clamp(u,0,1)*L[L.length-1]; let i=1; while(i<t.length-1&&L[i]<d) i++; const q=clamp((d-L[i-1])/((L[i]-L[i-1])||1),0,1); return [t[i-1][0]+(t[i][0]-t[i-1][0])*q, t[i-1][1]+(t[i][1]-t[i-1][1])*q]; }
// avanza un paso y devuelve los puntos por los que pasa cada «dedo»
function avanzaSimbolo(g,dt){ const ret=[], n=Math.max(1,Math.round(dt*90)), h=dt/n;
 const via=(i,p,q)=>{ const pr=g.via[i]; if(pr) ret.push({x:p[0],y:p[1],dx:p[0]-pr[0],dy:p[1]-pr[1],sim:3,k:i,p:q}); g.via[i]=p; g.ult=p; };
 const inicios=g.simul?g.tz.map(t=>t[0]):[g.tz[0][0]];
 for(let k=0;k<n;k++){ g.t+=h;
  // 1) llega: desde el aro (o desde donde estaba el dedo) hasta donde empieza cada trazo
  if(g.t<g.prep){ const v=suave(clamp(g.t/g.prep,0,1)); inicios.forEach((q,i)=>via(i,espiral(!g.simul&&g.desde?g.desde:enAro(q,-1.5),q,v),1-.3*v)); continue; }
  // 3) se va: cada trazo se vuelve a enrollar en el aro
  const s=(g.t-g.prep-g.dur-g.fin)/g.sale; if(s>0){ const v=suave(clamp(s,0,1)); if(!g.saliendo){ g.saliendo=1; g.via=[]; } (g.simul?g.tz:[g.tz[g.tz.length-1]]).forEach((t,i)=>{ const e=t[t.length-1]; via(i,espiral(e,enAro(e,1.6),v),1-.55*v); }); continue; }
  const u=(g.t-g.prep)/g.dur; if(u<=0||g.u1) continue; const uu=Math.min(1,u); if(u>=1) g.u1=true;
  const pon=(i,v)=>{ const p=puntoEn(g.tz[i],g.L[i],v), pr=g.prev[i]; if(pr) ret.push({x:p[0],y:p[1],dx:p[0]-pr[0],dy:p[1]-pr[1],sim:g.simul?1:2,k:i,p:1}); g.prev[i]=p; g.ult=p; };
  if(g.simul) g.tz.forEach((_,i)=>pon(i,uu));
  else { let a=uu*g.tot; for(let i=0;i<g.tz.length;i++){ const l=g.L[i][g.L[i].length-1]; if(a<=l||i===g.tz.length-1){ if(g.k!==i){ if(g.k!==undefined){ pon(g.k,1); } g.k=i; g.prev[i]=null; } pon(i,a/(l||1)); break; } a-=l; } } }
 return ret; }
// qué cara acompaña a cada tipo de respuesta (consolar, avisar, límite y calma NO llevan cara: sería de dibujos animados)
const CARA_ACTO={celebrar:['xd','crazy-happy','smile-beam'],bromear:['xd','tongue-wink','wink-2'],carino:['heart','smile-beam'],agradecer:['smile','happy'],saludo:['smile','happy'],sorpresa:['surprised'],duda:['confused','puzzled'],aclarar:['puzzled','confused'],disculpa:['sad'],error:['nervous','confuzed'],cantar:['sing'],animar:['happy','wink'],despedida:['wink','smile']};
const EMOTI=[[/😂|🤣|😆|\bxd+\b/i,'xd'],[/😍|🥰|❤|♥|<3/,'heart'],[/😉|;-?\)/,'wink'],[/😛|😜|😝|:-?p\b/i,'tongue-wink'],[/😀|😃|😄|😁|:-?d\b/i,'happy'],[/🙂|😊|:-?\)/,'smile'],[/😮|😲|😯|:-?o\b/i,'surprised'],[/🤔/,'puzzled'],[/🤓/,'nerd'],[/😢|😭|:'\(/,'cry'],[/☹|🙁|:-?\(/,'sad'],[/😠|😡/,'angry'],[/😐|😑/,'neutral']];
const CARAS_DICHAS={risa:'xd',xd:'xd',alegre:'happy',contenta:'happy',feliz:'happy',triste:'sad',llorar:'cry',llorando:'cry',sorpresa:'surprised',sorprendida:'surprised',enfadada:'angry',enfado:'angry',guino:'wink',corazon:'heart',amor:'heart',pensar:'puzzled',duda:'confused',empollona:'nerd',nervios:'nervous',enferma:'sick',cantar:'sing'};
const COSAS=[['gato',/\bgat(?:o|a|it[oa])s?\b/,1],['perro',/\bperr(?:o|a|it[oa])s?\b/,1],['pizza',/\bpizza/,1],['café',/\bcafe\b/,1],['flor',/\bflor(?:es)?\b/,1],['coche',/\bcoche\b/,1],['avión',/\bavion\b/,1],['guitarra',/\bguitarra\b/,1],['tarta de cumpleaños',/\b(?:cumpleanos|tarta|pastel)\b/,1],['arcoíris',/\barco ?iris\b/,1],['luna',/\bluna\b/,1],['estrella',/\bestrellas?\b/,1],['montaña',/\bmontana\b/,1],['bicicleta',/\bbici(?:cleta)?\b/,1],['pez',/\b(?:pez|peces)\b/,1],['pájaro',/\bpajar(?:o|ito)\b/,1],
 ['casa',/\bcasa\b/],['sol',/\bsol\b/],['árbol',/\barbol\b/],['manzana',/\bmanzana\b/],['libro',/\blibro\b/],['llave',/\bllaves?\b/],['bombilla',/\b(?:bombilla|idea)\b/],['teléfono',/\b(?:telefono|movil)\b/],['tele',/\b(?:tele|television)\b/],['paraguas',/\bparaguas\b/],['carta',/\bcarta\b/],['nube',/\bnube\b/],['despertador',/\b(?:despertador|alarma)\b/],['carita',/\bcarita\b/],['cara',/\bcara\b/]];
const SERES={gato:1,perro:1,pez:1,'pájaro':1}, LUGARES={casa:1,'montaña':1,nube:1,'árbol':1};
// cosas que también se pintan sin pedirlo (cuando son la noticia)
const IMPORTA={casa:1,'montaña':1,'árbol':1,libro:1,llave:1,carta:1,paraguas:1,despertador:1};
// un lugar solo se pinta si pasa algo con él (llegar, volver, mudarse…), no por estar
const NOTICIA=/\b(?:llegad\w+|llego|vuelt\w+|volv\w+|vamos|voy|mud\w+|nuev[oa]|comprad\w+)\b/;
// en qué punto de la frase de Mía se nombra la cosa (0 a 1); -1 si no la nombra
function dondeSeNombra(texto,nombre){ const c=COSAS.find(c=>c[0]===nombre); if(!c) return -1; const p=A.pelada(texto), m=p.match(c[1]); return m?m.index/Math.max(1,p.length):-1; }
// lo que la persona pide o menciona → {tipo, nombre, pedido}
function pedido(texto){ const raw=String(texto||''), p=A.pelada(raw), dib=/\b(?:dibuj\w+|pinta\w*|hazme|ensename|muestrame|pon(?:me)?)\b/.test(p), S0=raiz.SIMBOLOS; if(!S0) return null;
 if(/\bsimbolo\b/.test(p)){ for(const n in S0.bliss) if((' '+p+' ').includes(' '+A.pelada(n)+' ')) return {tipo:'bliss',nombre:n,pedido:true}; }
 const m=p.match(/\bcara (?:de |)(\w+)/); if(m&&CARAS_DICHAS[m[1]]) return {tipo:'caras',nombre:CARAS_DICHAS[m[1]],pedido:true};
 for(const [re,n] of EMOTI) if(re.test(raw)) return {tipo:'caras',nombre:n,pedido:false};
 // una mala noticia no se dibuja (se queda en el color)
 if(!dib&&/\b(?:escap\w+|perdid[oa]|perdio|muert[oa]|muri\w+|falleci\w+|enferm[oa]|atropell\w+|robad[oa]|robaron|accidente)\b/.test(p)) return null;
 const hay=[]; for(const [n,re,solo] of COSAS){ const m=p.match(re); if(!m||!(dib||solo||IMPORTA[n]&&(!LUGARES[n]||NOTICIA.test(p)))) continue;
  if(!dib&&/\b(?:no|sin|ni) (?:(?:tengo|hay|es|quiero|tiene|tenemos) )?(?:(?:un|una|el|la|ningun|ninguna|mi|de) )?$/.test(p.slice(0,m.index))) continue;   // «no tengo perro»: no se pinta
  hay.push({n,i:m.index,rango:dib?0:SERES[n]?0:LUGARES[n]?2:1}); }
 if(hay.length){ hay.sort((a,b)=>a.rango-b.rango||a.i-b.i); return {tipo:'dibujos',nombre:hay[0].n,pedido:dib}; }
 return null; }

// emoción (para el color): la de la cara; en dibujos, la de lo que se está hablando o, si es neutra, la de la cosa
const EMO_CARA={xd:'alegria','crazy-happy':'alegria','smile-beam':'alegria',smile:'alegria',happy:'alegria',kid:'alegria',heart:'carino',wink:'carino','wink-2':'carino','tongue-wink':'sorpresa','tongue-wink-2':'sorpresa',tongue:'sorpresa',surprised:'sorpresa',spark:'sorpresa',sing:'carino',sad:'tristeza','sad-2':'tristeza',cry:'tristeza','sad-squint':'tristeza','sad-dizzy':'tristeza',angry:'enfado',wrrr:'enfado',annoyed:'rechazo','annoyed-2':'rechazo',unamused:'rechazo',sick:'rechazo',nervous:'miedo',confused:'curiosidad',confuzed:'miedo',puzzled:'curiosidad',nerd:'curiosidad',search:'curiosidad',silence:'curiosidad',neutral:'sorpresa'};
const EMO_COSA={gato:'carino',perro:'curiosidad',flor:'carino',corazon:'carino',amor:'carino',familia:'carino',amigo:'carino','tarta de cumpleaños':'alegria',sol:'alegria',estrella:'alegria',arcoíris:'alegria','alegría':'alegria',luna:'sorpresa',nube:'sorpresa',pez:'sorpresa','avión':'sorpresa',agua:'sorpresa',dormir:'tristeza',tristeza:'tristeza','árbol':'curiosidad','montaña':'curiosidad',paz:'curiosidad',esperanza:'curiosidad',pregunta:'curiosidad',pensar:'curiosidad','pájaro':'curiosidad',miedo:'miedo','música':'carino',sorpresa:'sorpresa',pizza:'alegria','manzana':'enfado','coche':'enfado'};
Object.assign(EMO_COSA,{casa:'carino',hogar:'carino',café:'carino',cara:'alegria',carita:'alegria',libro:'curiosidad',llave:'curiosidad',bombilla:'alegria',idea:'alegria','teléfono':'sorpresa',tele:'sorpresa',carta:'carino',paraguas:'sorpresa',bicicleta:'curiosidad',guitarra:'carino',despertador:'miedo',ayuda:'curiosidad',hola:'alegria','adiós':'tristeza',gracias:'carino',comida:'alegria',tiempo:'miedo',trabajo:'curiosidad',persona:'carino'});
const COLORES=['carino','curiosidad','sorpresa','miedo','alegria'];
function emoSimbolo(tipo,nombre,animo){ const propia=tipo==='caras'?EMO_CARA[nombre]:EMO_COSA[nombre]; return (tipo==='caras'?propia||animo:animo||propia)||COLORES[String(nombre).length%COLORES.length]; }
// la emoción que se nota en las palabras (para el color)
const PALABRAS=[['tristeza',/\b(?:suspendid\w+|cansad\w+|agotad\w+|de mierda|triste\w*|pena|llor\w+|escapad\w+|se ha (?:ido|muerto|escapado|perdido)|perdid[oa]|muert[oa]|muri\w+|falleci\w+|enferm\w+|echo de menos|solo y|sola y|fatal|mal dia)\b/],
 ['enfado',/\b(?:(?:me|te) tiene frit\w+|hasta las narices|me revienta|enfad\w+|rabia|cabre\w+|indign\w+|harto|harta|odio|injust\w+|mosquead\w+)\b/],
 ['miedo',/\b(?:agobiad\w+|estres\w*|miedo|asusta\w*|susto|nervios\w*|preocup\w+|ansiedad|agobi\w+|temo)\b/],
 ['rechazo',/\b(?:asco|asqueros\w+|repugn\w+|no soporto)\b/],
 ['sorpresa',/\b(?:sorpresa|sorprend\w+|increible|alucin\w+|no me lo creo|en serio|vaya)\b/],
 ['carino',/\b(?:te quiero|abraz\w+|beso\w*|carin\w+|quiero mucho|contigo|animo)\b/],
 ['alegria',/\b(?:perro nuevo|gato nuevo|que bien|genial|alegr\w+|feliz|contento|contenta|enhorabuena|felicidades|aprobad\w+|conseguid\w+|ha vuelto|me han dado|guay)\b/],
 ['curiosidad',/\b(?:curios\w+|me pregunto|como funciona|por que|interesante)\b/]];
function animoTexto(t){ const p=A.pelada(t); for(const [k,re] of PALABRAS) if(re.test(p)) return k; return null; }
const FUERTE=['alegria','carino','miedo','sorpresa','tristeza','rechazo','enfado','curiosidad'];
function animoDe(E){ let m=null,v=.45; FUERTE.forEach(k=>{ if(E[KI[k]]>v){ v=E[KI[k]]; m=k; } }); return m; }
// lo que Mía puede pedir en su respuesta: [[dibuja: gato]] (o «cara: risa», «símbolo: paz»)
function nombrado(x){ const S0=raiz.SIMBOLOS; if(!S0) return null; const p=A.pelada(x).trim().replace(/\s+/g,' '); if(CARAS_DICHAS[p]) return {tipo:'caras',nombre:CARAS_DICHAS[p]};
 for(const tipo of ['dibujos','bliss','caras']) for(const n in S0[tipo]) if(A.pelada(n)===p) return {tipo,nombre:n}; return null; }
const ETIQUETA=/\[\[\s*(dibuja|cara|s[ií]mbolo)\s*:\s*([^\]]{1,40})\]\]/gi;
function sacaEtiqueta(t){ let sim=null; const texto=String(t).replace(ETIQUETA,(m,tipo,x,at,todo)=>{ if(!sim){ sim=nombrado(x); if(sim) sim.u=at/Math.max(1,todo.length-m.length); } return ''; }).replace(/\s{2,}/g,' ').trim(); return {texto,sim}; }

/* ---------- 4. Fases de la charla ---------- */
// H: {decir(frase,i,turno), callar(), fase(nueva,antes), onda(fuerza,sentido), perfil(E), gesto(plan,info), entrada(e)}
class Dinamica{
 constructor(H,o){ o=o||{}; this.H=Object.assign({decir(){},callar(){},fase(){},onda(){},perfil(){},gesto(){},entrada(){}},H||{}); this.rng=o.rng||Math.random; this.CARAS=o.caras||{};
  this.fase='REPOSO'; this.t=0; this.tf=0; this.turno=0; this.frases=[]; this.i=0; this.pend=null; this.cara='reposo'; this.E=A.perfil('silencio'); this.nivel=0; this.voz=0;
  this.g=null; this.ultimo=null; this.calma=false; this.sinRiesgo=0; this.cuidado=false; this.dedo=false; this.tDedo=-9; this.freno=0; this.entradaU=null; this.sigExtra=6; this.finF=0; this.pausa=0; this.act=null; this.nCortes=0; this.tSim=-99; this.pide=null; }
 dibuja(tipo,nombre){ const g=simbolo(tipo,nombre); if(!g) return false; g.desde=this.pos; g.emo=emoSimbolo(tipo,nombre,this.animo); this.g=g; this.tSim=this.t; this.H.simbolo&&this.H.simbolo(g); return true; }
 muestraSimbolo(tipo,nombre){ this.espera=null; this.turno++; this.H.callar(); this.frases=[]; this.resp=null; this.g=null; if(this.fase!=='REPOSO') this._reposo(); this.sigExtra=8; return this.dibuja(tipo,nombre); }
 // ¿toca acompañar esta frase con un símbolo?
 // ¿toca acompañar esta frase con un símbolo? Como mucho UNO por respuesta, y justo cuando Mía lo nombra
 _simboloFrase(f){ if(this.calma||this.cuidado||this.hecho) return false; const e=this.entradaU, p=this.pide;
  if(f.sim){ const grave=e&&(e.tipo==='cuidado'||e.tipo==='riesgo'); if(!grave) return this._apunta(f.sim,f.sim.u||0); }
  const serio=e&&['pena','cuidado','riesgo','insulto','trampa','enfado'].includes(e.tipo);
  if(p){ if(p.pedido||!serio&&this.t-this.tSim>12){ const u=p.tipo==='dibujos'?dondeSeNombra(f.texto,p.nombre):-1; if(u>=0) return this._apunta(p,u);
     if(this.i===0&&!this.frases.some(x=>x.sim||p.tipo==='dibujos'&&dondeSeNombra(x.texto,p.nombre)>=0)) return this._apunta(p,0); }
   return false; }
  if(this.i!==0||this.frases.some(x=>x.sim)) return false;
  // si Mía pone un emoji en su respuesta, esa es la cara (nunca si el tema es serio)
  const em=this.t-this.tSim>8&&!serio&&pedido(f.texto); if(em&&em.tipo==='caras') return this.dibuja('caras',em.nombre);
  const c=CARA_ACTO[f.acto]; if(!c||f.conf<.7||this.t-this.tSim<14) return false; return this.dibuja('caras',c[Math.floor(this.rng()*c.length)]); }
 // empieza un poco antes de la palabra (lo que tarda el dedo en llegar); si cae ya mismo, ahora
 _apunta(sim,u){ this.hecho=true; this.pide=null; const at=u*this.durF-.65; if(at<=.1) return this.dibuja(sim.tipo,sim.nombre); this.espera={tipo:sim.tipo,nombre:sim.nombre,at}; return false; }
 _suelta(){ const w=this.espera; if(!w) return; this.espera=null; this.dibuja(w.tipo,w.nombre); }
 // si la app dice qué cara lleva Mía, su emoción manda también en el color mientras habla
 // una frase neutra no borra lo que se está sintiendo en la charla
 _conAnimo(E){ if(!this.animo||animoDe(E)===this.animo) return E; const o=E.slice(); FUERTE.forEach(k=>{ o[KI[k]]*=.3; }); o[KI[this.animo]]=.85; return o; }
 _conCara(E){ const c=this.cara!=='reposo'&&this.CARAS[this.cara]; return c?E.map((v,i)=>v*.35+c[i]*.65):E; }
 _fase(f){ const a=this.fase; this.fase=f; this.tf=0; this.H.fase(f,a); }
 _emo(E){ if(this.calma) E=A.perfil('contencion'); this.E=E; this.H.perfil(E); }
 _pon(id,o){ const p=plan(id,this.E,Object.assign({rng:this.rng,calma:this.calma},o||{})); this.g=p; if(!(o&&o.reposo)) this.ultimo=id; this.H.gesto(p,{acto:this.act}); return p; }
 _elige(o){ return elige(this.E,Object.assign({rng:this.rng,ultimo:this.ultimo,calma:this.calma,cuidado:this.cuidado||this.reducir,cara:this.cara},o||{})); }
 setCara(c,E){ this.cara=c; if(this.fase==='REPOSO'){ this._emo(E||this.E); this.sigExtra=.25; this.g=null; } this.Ebase=E||this.Ebase; }

 /* --- la persona --- */
 // Empieza a hablar o a escribir. Si Mía estaba hablando, pensando o cerrando: SE CALLA YA y pasa a escuchar.
 personaEmpieza(){ this.espera=null; const hablaba=this.fase==='HABLANDO', corta=hablaba||this.fase==='PENSANDO'||this.fase==='RECIBIDO'||this.fase==='CIERRE';
  if(this.fase==='ESCUCHANDO'){ this.tf=0; return false; }
  if(corta){ this.turno++; this.nCortes++; if(hablaba) this.pend=this.frases.slice(this.i); this.H.callar(); this.frases=[]; this.i=0; this.act=null; this.voz=0; this.freno=1; }
  this.g=null; this.nivel=0; this._emo(this._conAnimo(this.CARAS.escuchando||this.E)); this._fase('ESCUCHANDO'); if(!corta&&!this.calma) this.H.onda(.35,-1); return corta; }
 personaNivel(v){ this.nivel=clamp(v,0,1); if(v>.15&&this.fase==='ESCUCHANDO') this.tf=0; }
 personaCancela(){ if(this.fase==='ESCUCHANDO'){ this.nivel=0; this._reposo(); } }
 // Acaba de hablar: devuelve {turno, entrada}. Quien contesta debe devolver ese mismo «turno» en responder().
 personaTermina(texto){ if(this.fase!=='ESCUCHANDO') this.personaEmpieza(); const e=A.entrada(texto); this.entradaU=e; this.nivel=0; const turno=++this.turno;
  if(e.riesgo==='grave'){ this.calma=true; this.sinRiesgo=0; } else if(this.calma&&e.tipo!=='si'&&e.tipo!=='no'&&e.tipo!=='parar'){ if(e.riesgo) this.sinRiesgo=0; else if(++this.sinRiesgo>=3) this.calma=false; }
  this.cuidado=e.riesgo==='duda'; this.pide=this.calma||e.riesgo?null:pedido(texto); this.H.entrada(e);
  this._emo(tinte(this.CARAS.escuchando||this.E,e.tinte)); this.animo=animoTexto(texto)||Object.keys(e.tinte||{}).find(k=>FUERTE.includes(k))||(e.tipo==='pena'?'tristeza':e.tipo==='logro'?'alegria':['charla','si','no','seguir'].includes(e.tipo)?this.animo:null); this.animoTu=this.animo; if(this.animo) this._emo(this._conAnimo(this.E)); this._fase('RECIBIDO'); this.g=null;
  if(this.calma) this._pon('circulo',{max:1.6}); else { this.H.onda(e.tipo==='logro'?1:e.tipo==='pena'||this.cuidado?.45:.8,1); this._pon(e.tipo==='pena'||this.cuidado?'latido':'toque',{max:.6}); }
  if(e.tipo==='parar'){ this.pendParar=true; } else this.pendParar=false;
  if(e.tipo==='seguir'&&this.pend&&this.pend.length){ const p=this.pend; this.pend=null; this.resp={turno,frases:p}; return {turno,entrada:e,sola:true}; }
  if(e.tipo!=='parar'&&e.tipo!=='seguir') this.pend=null;
  return {turno,entrada:e,sola:e.tipo==='parar'}; }

 /* --- Mía --- */
 // frases: [{texto, ruta?, plantilla?}] o un texto entero. Una respuesta vieja (de antes de un corte) se tira.
 responder(turno,frases){ if(turno!==this.turno||(this.fase!=='PENSANDO'&&this.fase!=='RECIBIDO')) return false;
  this.resp={turno,frases:this.prepara(frases)}; if(this.fase==='PENSANDO') this._habla(); return true; }
 prepara(fr){ if(typeof fr==='string') fr=A.parteFrases(fr).map(t=>({texto:t})); let prev=null; const tu=this.entradaU&&this.entradaU.tipo, out=[];
  fr.forEach(f=>{ if(f.E){ out.push(f); prev=f.acto; return; } const et=sacaEtiqueta(f.texto); if(et.sim) this.pedidoMia=et.sim; f={texto:et.texto,ruta:f.ruta,plantilla:f.plantilla}; const x=A.frase(f.texto,{ruta:f.ruta,plantilla:f.plantilla},{prev,tu,grave:this.calma}); prev=x.acto; if(x.texto){ if(this.pedidoMia){ x.sim=this.pedidoMia; this.pedidoMia=null; } out.push(x); } }); return out; }
 // Decir algo sin que nadie haya preguntado (demo, botones)
 di(frases){ this.animoTu=null; this.turno++; this.H.callar(); this.pend=null; this.entradaU=null; this.resp={turno:this.turno,frases:this.prepara(frases)}; this._habla(); return this.turno; }
 _habla(){ const r=this.resp; this.resp=null; if(!r||!r.frases.length){ this._reposo(); return; } this.frases=r.frases; this.i=0; this._fase('HABLANDO'); this._frase(); }
 _frase(){ const f=this.frases[this.i]; if(f.acto==='contencion') this.calma=true; this.act=f.acto; this.pausa=0; this.hablando=true; this.animo=this.animoTu||animoTexto(f.texto)||animoDe(f.E)||this.animo; this._emo(this._conCara(this._conAnimo(f.E))); this.primero=true; this.nToque=0; this.tFrase=0; this.espera=null; if(this.i===0) this.hecho=false; const sigue=this.g&&this.g.sim&&!this.calma;
  this.durF=f.dur=Math.max(.9,f.texto.length*(this.calma?.078:.066)); if(!sigue) this.g=null;
  const d=this.H.decir(f,this.i,this.turno); if(d>0) this.durF=d; if(!sigue&&!this._simboloFrase(f)) this._gestoHabla(f); }
 _gestoHabla(f){ const queda=this.durF-this.tFrase; if(queda<.45&&!this.primero) return;
  let id=this._elige({acto:f.acto,primero:this.primero,conf:f.conf}); if(f.acto==='enumerar'&&this.primero) id='toque';
  this.primero=false; this._pon(id,{max:Math.max(.5,Math.min(queda+.25,this.calma?7:3.6))}); if(f.acto==='enumerar'){ const k=this.nToque++; this.g.dx=-.55+.36*(k%4); } }
 // La voz dice que ha acabado esta frase
 finFrase(turno){ if(turno!==this.turno||this.fase!=='HABLANDO'||!this.hablando) return false; if(!this.calma) this._suelta(); this.hablando=false; this.voz=0; this.i++;
  if(this.i>=this.frases.length){ this.act=null; this._fase('CIERRE'); if(!(this.g&&this.g.sim)) this._pon('anillo',{max:1.2}); } else this.pausa=.22; return true; }
 vozNivel(v){ if(this.fase==='HABLANDO') this.voz=clamp(v,0,1); }
 callate(){ this.espera=null; if(this.fase==='HABLANDO'){ this.turno++; this.pend=this.frases.slice(this.i); this.H.callar(); this.freno=1; this.frases=[]; this.voz=0; this.act=null; } this._reposo(); }
 _reposo(){ this.act=null; if(!(this.g&&this.g.sim&&!this.calma)) this.g=null; this.cuidado=false; this.voz=0; this.tHumor=this.animo?45:0; this._emo(this._conAnimo(this.Ebase||this.CARAS[this.cara]||this.E)); this.sigExtra=7+8*this.rng(); this._fase('REPOSO'); }
 muestra(id){ this.espera=null; this.turno++; this.H.callar(); this.frases=[]; this.resp=null; this.g=null; if(this.fase!=='REPOSO') this._reposo(); this.sigExtra=6; return this._pon(id); }
 soltarCalma(){ this.calma=false; this._emo(this.Ebase||this.CARAS[this.cara]||this.E); }

 /* --- el dedo de verdad manda --- */
 toca(on){ this.dedo=on; this.tDedo=this.t; }
 get libre(){ return !this.dedo&&this.t-this.tDedo>1.5; }

 /* --- reloj --- */
 paso(dt){ this.t+=dt; this.tf+=dt; this.freno*=Math.exp(-dt*5); if(this.freno<.02) this.freno=0; const f=this.fase;
  if(f==='RECIBIDO'){ if(this.tf>.6){ if(this.pendParar){ this.pendParar=false; this._reposo(); this._pon('si',{max:1.1}); this.H.onda(.3,1); } else if(this.resp) this._habla(); else { this._fase('PENSANDO'); this._emo(this._conAnimo(this.CARAS.pensando||this.E)); this.g=null; } } }
  else if(f==='PENSANDO'){ if(!this.g){ const e=this.entradaU, busca=e&&(e.tipo==='pregunta'||e.tipo==='orden'); this._pon(this.calma?'circulo':this.tf>5?'duda':busca?(this.rng()<.6?'radar':'orbita'):e&&(e.tipo==='pena'||this.cuidado)?'orbita':(this.rng()<.65?'orbita':'garabato')); } }
  else if(f==='ESCUCHANDO'){ if(!this.g) this._pon(this.calma?'circulo':(this.rng()<.7?'espiralDentro':'anillo')); if(this.tf>12){ this._reposo(); } }
  else if(f==='HABLANDO'){ if(this.hablando){ this.tFrase+=dt; if(this.espera&&this.tFrase>=this.espera.at) this._suelta(); if(!this.g) this._gestoHabla(this.frases[this.i]); } else if((this.pausa-=dt)<=0) this._frase(); }
  else if(f==='CIERRE'){ if(this.tf>1) this._reposo(); }
  else if(f==='REPOSO'){ if(this.tHumor>0&&(this.tHumor-=dt)<=0){ this.animo=null; this._emo(this.Ebase||this.CARAS[this.cara]||this.E); } this.sigExtra-=dt; if(!this.g){ if(this.sigExtra<=0){ this._pon(this._elige({}),{}); this.sigExtra=this.cara==='reposo'||this.cara==='dormida'?9+9*this.rng():.7+2.6*this.rng(); } else this._pon('anillo',{reposo:true}); } } }
 // Avanza el dedo dt y devuelve por dónde ha pasado: [{x,y,dx,dy,p}] en unidades del gesto (o null si no toca)
 trazo(dt){ const g=this.g; if(!g) return null; const ret=[]; if(!this.libre) { return null; }
  if(g.sim){ // si está hablando, el dibujo avanza y aprieta al ritmo de la voz
   const v=this.fase==='HABLANDO'?this.voz:null, q=avanzaSimbolo(g,v===null?dt:dt*(.7+.7*v)); if(v!==null) q.forEach(p=>p.p*=.7+.8*v); if(g.ult) this.pos=g.ult; if(g.t>=g.total) this.g=null; return q; }
  if(g.desliza===undefined){ const q=g.en(0), a=this.pos, b=[q.x+(g.dx||0),q.y]; g.desliza=a&&Math.hypot(b[0]-a[0],b[1]-a[1])>.04?{a,b,t:0,T:.4,pr:a}:null; }
  if(g.desliza){ const z=g.desliza, n=Math.max(1,Math.round(dt*60)); for(let i=0;i<n&&z.t<z.T;i++){ z.t+=dt/n; const p=espiral(z.a,z.b,suave(clamp(z.t/z.T,0,1))); ret.push({x:p[0],y:p[1],dx:p[0]-z.pr[0],dy:p[1]-z.pr[1],p:g.pres*.8}); z.pr=p; this.pos=p; } if(z.t>=z.T) g.desliza=null; return ret; }
  // hablando, el dedo avanza con la voz: en los silencios casi se para
  const ritmo=this.fase==='HABLANDO'?.55+.75*this.voz:this.fase==='ESCUCHANDO'?.75+.6*this.nivel:1;
  const n=Math.max(1,Math.round(dt*60)), h=dt/n; for(let i=0;i<n;i++){ g.t+=h*ritmo; const u=Math.min(1,g.t/g.dur), q=g.en(u), x=q.x+(g.dx||0), y=q.y; const pr=g.prev; if(pr&&q.pluma&&pr.k===q.k&&pr.pluma) ret.push({x,y,dx:x-pr.x,dy:y-pr.y,p:g.pres*this._presion(),toque:g.toque}); else if(q.pluma) ret.push({x,y,dx:0,dy:0,p:g.pres,nuevo:true,toque:g.toque}); g.prev={x,y,k:q.k,pluma:q.pluma}; if(q.pluma) this.pos=[x,y]; if(u>=1){ this.g=null; break; } }
  return ret; }
 _presion(){ const f=this.fase; return f==='HABLANDO'?.55+.8*this.voz:f==='ESCUCHANDO'?.5+.7*this.nivel:f==='REPOSO'?(this.g&&this.g.id==='anillo'?.5:.7):.75; }
}
function tinte(E,t){ const o=E.slice(); for(const k in t||{}) o[KI[k]]=Math.min(1,o[KI[k]]+.15); return o; }

const API={animoTexto,nombrado,sacaEtiqueta,emoSimbolo,simbolo,avanzaSimbolo,pedido,CARA_ACTO,G,POR_ACTO,POR_EMO,elige,plan,permitido,Dinamica}; raiz.DINAMICA_AURA=API; if(typeof module!=='undefined'&&module.exports) module.exports=API;
})(typeof window!=='undefined'?window:globalThis);
