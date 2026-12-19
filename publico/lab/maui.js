/* Mía con la apariencia de Maui (robot mascota). Uso: var CARA=MAUI.monta(canvas,'maui/',{toque:fn,cambia:fn}).
   Las imágenes viven en src/web/maui/. Demo: src/web/maui/index.html */
/* Mía (Maui) animada por piezas.
   Cuerpo: 20 imágenes (16 ángulos de la vuelta completa + ladeos + adelante/atrás), con un fundido muy corto al cambiar.
   Brazos: una pieza que se mueve, gira y pasa por delante o por detrás del cuerpo.
   Máscaras por imagen: pantalla (los ojos siguen el giro), piedra del cuello, mármol turquesa.
   API:  CARA.emo(n)  CARA.habla(b)  CARA.nivel(0..1)  CARA.energia(0..1)  CARA.mira(x,y)                    */
window.MAUI={monta:function(CV,BASE,OP){OP=OP||{};/* MiaLab: OP.sitio() da {x,y,s} (centro y tamaño en px) y OP.toca es la zona que se puede tocar; el lienzo ocupa toda la pantalla y nada se corta */var TC=OP.toca||CV;BASE=BASE||"";

var RIG={"cuerpos":[{"t":"g","yaw":0,"w":218,"h":312,"ox":0,"oy":0,"ax":108.5,"ay":308,"visor":[35,42,151,61],"gem":[93,129,39,36],"plate":[72,193,83,29],"base":[50,274,117,33]},{"t":"g","yaw":14,"w":213,"h":312,"ox":250,"oy":0,"ax":107.5,"ay":308,"visor":[43,42,146,61],"gem":[107,129,38,36],"plate":[84,193,80,29],"base":[49,273,117,34]},{"t":"g","yaw":31,"w":202,"h":312,"ox":500,"oy":0,"ax":103.5,"ay":308,"visor":[59,42,131,62],"gem":[128,129,36,37],"plate":[105,193,71,30],"base":[45,273,117,36]},{"t":"g","yaw":45,"w":192,"h":312,"ox":750,"oy":0,"ax":98.0,"ay":308,"visor":[74,42,112,62],"gem":[143,130,31,36],"plate":[120,193,58,30],"base":[41,274,114,34]},{"t":"g","yaw":60,"w":180,"h":312,"ox":1000,"oy":0,"ax":87.5,"ay":308,"visor":[89,43,86,62],"gem":[151,132,23,36],"plate":null,"base":[35,273,105,35]},{"t":"g","yaw":80,"w":170,"h":312,"ox":0,"oy":330,"ax":83.5,"ay":308,"visor":[124,48,36,61],"gem":[159,137,7,34],"plate":null,"base":[45,275,77,33]},{"t":"g","yaw":-14,"w":213,"h":312,"ox":250,"oy":330,"ax":105.5,"ay":308,"visor":[24,42,146,61],"gem":[68,129,38,36],"plate":[49,193,80,29],"base":[47,273,117,34]},{"t":"g","yaw":-31,"w":202,"h":312,"ox":500,"oy":330,"ax":98.5,"ay":308,"visor":[12,42,131,62],"gem":[38,129,36,37],"plate":[26,193,71,30],"base":[40,273,117,36]},{"t":"g","yaw":-45,"w":192,"h":312,"ox":750,"oy":330,"ax":94.0,"ay":308,"visor":[6,42,112,62],"gem":[18,130,31,36],"plate":[14,193,58,30],"base":[37,274,114,34]},{"t":"g","yaw":-60,"w":180,"h":312,"ox":1000,"oy":330,"ax":92.5,"ay":308,"visor":[5,43,86,62],"gem":[6,132,23,36],"plate":null,"base":[40,273,105,35]},{"t":"g","yaw":-74,"w":196,"h":312,"ox":0,"oy":660,"ax":99.5,"ay":308,"visor":[16,42,45,57],"gem":[3,128,21,34],"plate":null,"base":[39,276,121,33]},{"t":"g","yaw":-90,"w":187,"h":312,"ox":250,"oy":660,"ax":91.5,"ay":308,"visor":[13,46,18,55],"gem":[5,133,3,7],"plate":null,"base":[33,275,117,33]},{"t":"g","yaw":140,"w":203,"h":312,"ox":500,"oy":660,"ax":105.5,"ay":308,"visor":null,"gem":null,"plate":null,"base":[51,279,109,29]},{"t":"g","yaw":-115,"w":199,"h":312,"ox":750,"oy":660,"ax":91.5,"ay":308,"visor":[12,55,17,51],"gem":[4,131,7,25],"plate":null,"base":[42,274,99,34]},{"t":"g","yaw":115,"w":199,"h":312,"ox":1000,"oy":660,"ax":107.5,"ay":308,"visor":[170,55,17,51],"gem":[188,131,7,25],"plate":null,"base":[58,274,99,34]},{"t":"g","yaw":130,"w":206,"h":312,"ox":0,"oy":990,"ax":105.5,"ay":308,"visor":null,"gem":null,"plate":null,"base":[46,274,119,34]},{"t":"g","yaw":160,"w":207,"h":312,"ox":250,"oy":990,"ax":104.0,"ay":308,"visor":null,"gem":null,"plate":null,"base":[45,274,118,34]},{"t":"g","yaw":-140,"w":203,"h":312,"ox":500,"oy":990,"ax":97.5,"ay":308,"visor":null,"gem":null,"plate":null,"base":[43,279,109,29]},{"t":"g","yaw":180,"w":229,"h":312,"ox":750,"oy":990,"ax":117.0,"ay":308,"visor":null,"gem":null,"plate":null,"base":[60,276,114,32]},{"t":"g","yaw":-160,"w":207,"h":312,"ox":1000,"oy":990,"ax":103.0,"ay":308,"visor":null,"gem":null,"plate":null,"base":[44,274,118,34]},{"t":"g","yaw":-130,"w":206,"h":312,"ox":0,"oy":1320,"ax":100.5,"ay":308,"visor":null,"gem":null,"plate":null,"base":[41,274,119,34]},{"t":"li","yaw":0,"w":217,"h":312,"ox":250,"oy":1320,"ax":124.5,"ay":308,"visor":[37,37,148,66],"gem":[99,119,38,36],"plate":[85,180,81,34],"base":[66,271,117,37]},{"t":"ld","yaw":0,"w":221,"h":312,"ox":500,"oy":1320,"ax":89.5,"ay":308,"visor":[42,38,148,69],"gem":[96,122,37,36],"plate":[63,182,81,36],"base":[32,268,115,40]},{"t":"ad","yaw":0,"w":231,"h":312,"ox":750,"oy":1320,"ax":113.5,"ay":308,"visor":[39,84,156,64],"gem":[100,169,38,32],"plate":[77,220,83,27],"base":[54,276,119,32]},{"t":"at","yaw":0,"w":218,"h":312,"ox":1000,"oy":1320,"ax":127.5,"ay":308,"visor":[39,22,146,47],"gem":[97,77,39,32],"plate":[28,212,164,61],"base":[77,236,101,71]}],"brazos":[{"ox":0,"w":133,"h":299,"cx":66.1,"top":4,"bot":294},{"ox":150,"w":136,"h":296,"cx":70.8,"top":4,"bot":291},{"ox":300,"w":103,"h":292,"cx":51.4,"top":4,"bot":287},{"ox":450,"w":128,"h":290,"cx":63.7,"top":4,"bot":285}]};
var SRC={cuerpos:BASE+'cuerpos.webp',mascaras:BASE+'mascaras.webp',mascaras2:BASE+'mascaras2.webp',brazos:BASE+'brazos.webp'};
/* trazo del logo «mia» dentro de la placa (0..1 sobre su caja) */
var LOGO=[[[0.105,0.611],[0.145,0.444],[0.211,0.333],[0.276,0.407],[0.336,0.574],[0.395,0.426],[0.454,0.333],[0.513,0.444],[0.539,0.63]],
          [[0.579,0.333],[0.618,0.481],[0.664,0.556],[0.717,0.481],[0.783,0.333],[0.849,0.407],[0.888,0.593]]];
/* cada imagen del cuerpo trae su ángulo (t:'g') o es un ladeo (li, ld), inclinada adelante (ad) o atrás (at) */
function idxTipo(t){for(var i=0;i<RIG.cuerpos.length;i++)if(RIG.cuerpos[i].t===t)return i;return 0}
function envolver(a){a=((a+180)%360+360)%360-180;return a}
var CH=305;                                   /* alto del cuerpo en la hoja */
var BRAZO_L=140;                              /* largo del brazo en unidades de la hoja del cuerpo */

var cv=CV,g=cv.getContext('2d');
var W=0,H=0,DPR=1;
function tam(){DPR=Math.min(OP.sitio?1.5:2,window.devicePixelRatio||1);var r=cv.getBoundingClientRect();W=r.width;H=r.height;cv.width=Math.round(W*DPR);cv.height=Math.round(H*DPR)}
window.addEventListener('resize',tam);tam();if(window.ResizeObserver)new ResizeObserver(tam).observe(cv);
function lienzo(w,h){var c=document.createElement('canvas');c.width=Math.max(1,Math.ceil(w));c.height=Math.max(1,Math.ceil(h));return c}

/* ---------- carga y preparación de piezas ---------- */
var IM={},faltan=4,listo=false,FR=[];
Object.keys(SRC).forEach(function(k){var i=new Image();i.onload=function(){IM[k]=i;if(--faltan===0)prepara()};i.src=SRC[k]});
function canal(src,x,y,w,h,ch){             /* una máscara (canal R, G o B) como imagen alfa blanca */
 var c=lienzo(w,h),q=c.getContext('2d');q.drawImage(src,x,y,w,h,0,0,w,h);
 var d=q.getImageData(0,0,w,h),p=d.data;
 for(var i=0;i<p.length;i+=4){var v=p[i+ch];p[i]=p[i+1]=p[i+2]=255;p[i+3]=v}
 q.putImageData(d,0,0);return c}
function prepara(){
 RIG.cuerpos.forEach(function(f,i){
  var c=lienzo(f.w,f.h);c.getContext('2d').drawImage(IM.cuerpos,f.ox,f.oy,f.w,f.h,0,0,f.w,f.h);
  FR[i]={f:f,img:c,visor:canal(IM.mascaras,f.ox,f.oy,f.w,f.h,0),gema:canal(IM.mascaras,f.ox,f.oy,f.w,f.h,1),turq:canal(IM.mascaras,f.ox,f.oy,f.w,f.h,2),base:canal(IM.mascaras2,f.ox,f.oy,f.w,f.h,2),logo:canal(IM.mascaras2,f.ox,f.oy,f.w,f.h,0),orejas:canal(IM.mascaras2,f.ox,f.oy,f.w,f.h,1)};
 });
 BRZS=RIG.brazos.map(function(b){var c=lienzo(b.w,b.h);c.getContext('2d').drawImage(IM.brazos,b.ox,0,b.w,b.h,0,0,b.w,b.h);c.b=b;return c});BRZ=BRZS[0];
 BRZM=BRZS.map(function(im){var c=lienzo(im.width,im.height),q=c.getContext('2d');q.drawImage(im,0,0);var d=q.getImageData(0,0,c.width,c.height),p=d.data;
  for(var i=0;i<p.length;i+=4){var t=(p[i+1]-p[i]>25&&p[i+2]-p[i]>10&&p[i+3]>128)?255:0;p[i]=p[i+1]=p[i+2]=255;p[i+3]=t}q.putImageData(d,0,0);return c});
 listo=true;INTRO={m:'in',t:0,d:2.6};visible=0;
}
var BRZ=null,BRZS=[],BRZM=[],BRZR=[];

/* ---------- emociones: ojos + postura ---------- */
var TQ=[79,240,220];
function O(o){var b={ab:1,son:0,pa:0,es:1,dx:0,dy:0,co:0};for(var k in o)b[k]=o[k];return b}
/* brazo: [dx, dy, ángulo hacia fuera en grados, z (+ delante)] en unidades del alto del cuerpo, desde su centro */
var BR={
 reposo:[.45,.21,-14,0,.5], contenta:[.46,.08,8,0,.4], alegria:[.45,-.13,32,0,.3], explicar:[.30,.05,-80,1,.1],
 pensar:[.22,-.02,-38,1,.2], encoger:[.49,-.03,48,0,.75], triste:[.40,.30,-24,-.4,.65], sorpresa:[.47,-.14,40,0,.25],
 enfado:[.42,.27,-178,0,.6], medio:[.42,.03,12,0,.35], dormida:[.41,.33,-26,0,.7], saludo:[.40,-.17,22,0,.3], abrazo:[.26,.07,-100,1,.15]
};
function E(L,R,x){x=x||{};return{L:O(L),R:O(R||L),col:x.col||TQ,brillo:x.brillo==null?1:x.brillo,inc:x.inc||0,bot:x.bot||0,botf:x.botf||1.2,tiem:x.tiem||0,
 extra:x.extra||'',yaw:x.yaw||0,lean:x.lean||0,tilt:x.tilt||0,flota:x.flota==null?1:x.flota,bi:BR[x.bi||'reposo'],bd:BR[x.bd||x.bi||'reposo'],anim:x.anim||'',tinte:x.tinte}}
var EMO={
 reposo:     E({ab:1},null,{anim:'mira'}),
 hablando:   E({ab:1},null,{anim:'gesto'}),
 escuchando: E({ab:1,es:1.08},null,{lean:.55,inc:-3}),
 contenta:   E({son:1,dy:-4},null,{bi:'contenta',tilt:-3}),
 riendo:     E({son:1,dy:-6,es:1.05},null,{bot:6,botf:6,bi:'alegria',lean:-.3,anim:'salta'}),
 pensando:   E({ab:.8,dx:-26,dy:-20,pa:-.12},null,{inc:-6,col:[110,200,255],yaw:-15,tilt:-4,bi:'pensar',bd:'reposo'}),
 triste:     E({ab:.8,dy:12,pa:-.95,es:.95},null,{col:[110,170,255],brillo:.75,flota:.4,bi:'triste',lean:.45}),
 llorando:   E({ab:.75,dy:12,pa:-.95,es:.95},null,{col:[110,170,255],brillo:.8,flota:.4,extra:'lagrimas',bi:'triste',lean:.5}),
 enfadada:   E({ab:.72,pa:.55},null,{col:[255,120,95],tinte:.7,tiem:1.4,bi:'enfado',lean:.3}),
 sorprendida:E({ab:1,es:1.2},null,{col:[180,255,250],brillo:1.15,bi:'sorpresa',lean:-.7}),
 asustada:   E({ab:1,es:1.12,dy:-6},null,{col:[200,255,255],tiem:2.2,bi:'encoger',lean:-.5}),
 picara:     E({ab:1,pa:.15,dx:10},{son:1,dx:10},{inc:7,yaw:15,tilt:6}),
 enamorada:  E({co:1},null,{col:[255,120,170],tinte:.8,bot:3,botf:1.5,bi:'abrazo',tilt:-4}),
 cansada:    E({ab:.42,dy:8},null,{col:[90,190,200],brillo:.7,flota:.5,bi:'dormida',tilt:4}),
 dormida:    E({ab:.06,dy:14},null,{col:[60,140,160],brillo:.45,flota:.3,extra:'zzz',bi:'dormida',tilt:7,lean:.25}),
 curiosa:    E({ab:1,es:.9},{ab:1,es:1.16},{inc:9,col:[150,250,210],tilt:9,bi:'reposo',bd:'medio'}),
 cantando:   E({son:1,dy:-4},null,{bot:4,botf:2.6,extra:'notas',bi:'contenta',anim:'baila'}),
 reojo:      E({ab:.7,dx:34,pa:.4},null,{yaw:30}),
 saludando:  E({son:1,dy:-4},null,{bi:'reposo',bd:'saludo',anim:'saluda'}),
 girando:    E({son:1,dy:-4},null,{bi:'alegria',anim:'gira'}),
 bailando:   E({son:1,dy:-4},null,{bot:4,botf:2.6,bi:'contenta',anim:'baila'})
};
var NOMBRES=Object.keys(EMO);

/* ---------- estado ---------- */
function L(a,b,k){return a+(b-a)*k}
function ease(dt,v){return 1-Math.exp(-dt*v)}
var emo='reposo',cur={L:O({}),R:O({}),col:TQ.slice(),brillo:1,inc:0,bot:0,botf:1.2,tiem:0,flota:1,yaw:0,lean:0,tilt:0,bi:BR.reposo.slice(),bd:BR.reposo.slice()};
var TOQ={drag:null,yaw:0,tilt:0,salY:0,salV:0,aplast:0,feliz:0,brazo:{L:null,R:null},suelta:{L:0,R:0}},GEO={Hd:1,cx:0,cy:0},brillo2=1,sigBrillo=3,emoAnt='',escuchar=false,esc=0,oido=0,oidoExt=-1,velYaw=0,yawAnt=0,INTRO=null,visible=1,escala=1,subida=0,aro=0,COL=TQ.slice(),hablar=false,nivExt=-1,env=0,boca=0,energia=.8,enSuave=.8;
var parp=0,parpT=0,sigParp=2.5,mir={x:0,y:0},mirObj={x:0,y:0},sigMir=1.5,mirFijo=null,yawMira=0,yawMiraObj=0,sigYaw=3;
var giroT=0,giroFlash=0,BURST=[],T=0,ult=performance.now(),extraA={zzz:0,lagrimas:0,notas:0},gestoT=0,gestoObj=0,gesto=0;
var sim={t:0,dur:.18,pausa:0,pk:.8};
var sim2={t:0,dur:.2,pausa:0,pk:.7};
function vozSim2(dt){var q=sim2;q.t+=dt;if(q.pausa>0){q.pausa-=dt;return 0}
 if(q.t>q.dur){q.t=0;q.dur=.14+Math.random()*.14;q.pk=.4+Math.random()*.6;if(Math.random()<.22)q.pausa=.15+Math.random()*.4}
 return q.pk*Math.sin(Math.PI*q.t/q.dur)}
function vozSimulada(dt){sim.t+=dt;if(sim.pausa>0){sim.pausa-=dt;return 0}
 if(sim.t>sim.dur){sim.t=0;sim.dur=.13+Math.random()*.12;sim.pk=.55+Math.random()*.45;if(Math.random()<.18)sim.pausa=.12+Math.random()*.25}
 return sim.pk*Math.sin(Math.PI*sim.t/sim.dur)}

/* ---------- acciones que se le pueden pedir (CARA.accion): duran un rato y luego vuelve a su emoción ---------- */
var ACC=null;
var ACCIONES={
 salta:  {txt:'da saltitos (veces: cuántos)',emo:'contenta',d:function(v){return .95*v+.2},f:function(a){if(TOQ.salY>=0&&!TOQ.salV&&a.hechos<a.v){a.hechos++;TOQ.salV=-1.25;TOQ.feliz=1;chispitas(6);avisa('salto')}}},
 vuelta: {txt:'da vueltas sobre sí misma (veces: cuántas)',emo:'girando',d:function(v){return 1.2*v+.15}},
 saluda: {txt:'saluda con el brazo',emo:'saludando',d:function(){return 2.6}},
 baila:  {txt:'baila un poco, con saltitos',emo:'bailando',d:function(v){return 5*v},f:function(a){if(TOQ.salY>=0&&!TOQ.salV&&(a.t%1.3)<.05){TOQ.salV=-.85;chispitas(3)}}},
 izquierda:{txt:'se gira hacia su izquierda',emo:null,d:function(){return 2.6},yaw:-60},
 derecha:{txt:'se gira hacia su derecha',emo:null,d:function(){return 2.6},yaw:60},
 espalda:{txt:'se da la vuelta y enseña la espalda',emo:null,d:function(){return 4.6},yaw:180},
 brazos: {txt:'levanta los brazos',emo:'contenta',d:function(){return 2.6},brazos:1},
 presume:{txt:'presume: da una vuelta, levanta los brazos y salta (para cuando le dicen algo bonito)',emo:'contenta',d:function(){return 3.4},f:function(a){if(a.t<1.2)a.y=a.t/1.2*360;else a.y=0;if(a.t>1.5&&!a.hechos){a.hechos=1;TOQ.salV=-1.25;TOQ.feliz=1.2;chispitas(10);avisa('salto')}},brazos:1,giro:1},
 algo:   {txt:'hace algo divertido al azar (para «haz algo», «haz algo divertido»)',d:function(){return 0}},
 desaparece:{txt:'se va girando (y vuelve sola al rato si no se le dice nada)',d:function(){return 0}},
 aparece:{txt:'vuelve a aparecer girando',d:function(){return 0}}
};
function accion(n,v){var A=ACCIONES[n];if(!A)return false;v=Math.max(1,Math.min(5,v|0||1));
 if(n==='desaparece'){CARA.salida();clearTimeout(accion.vuelve);accion.vuelve=setTimeout(function(){if(visible<.01)CARA.entrada()},6000);return true}
 if(n==='algo'){var ops=['baila','presume','vuelta','salta','saluda','espalda'];var o2;do{o2=ops[Math.random()*ops.length|0]}while(o2===accion.ult&&ops.length>1);accion.ult=o2;return accion(o2,o2==='salta'||o2==='vuelta'?2:1)}
 if(n==='aparece'){clearTimeout(accion.vuelve);if(visible<.99||INTRO)CARA.entrada();return true}
 if(INTRO)return false;
 var prev=ACC?ACC.prev:emo;ACC={n:n,A:A,t:0,d:A.d(v),v:v,hechos:0,prev:prev};if(A.emo)emo=A.emo;marca();if(A.f)A.f(ACC);return true}
function paso(dt){
 T+=dt;
 if(ACC){ACC.t+=dt;if(ACC.A.f)ACC.A.f(ACC);if(ACC.t>=ACC.d&&!(TOQ.salY<0)){emo=ACC.prev;ACC=null;marca()}}var o=EMO[emo];if(hablar&&emo==='reposo')o=EMO.hablando;
 if(TOQ.feliz>0&&emo==='reposo'&&!hablar)o=EMO.contenta;
 var k=ease(dt,9),kc=ease(dt,5),kp=ease(dt,4.5);
 ['L','R'].forEach(function(s){for(var p in o[s])cur[s][p]=L(cur[s][p],o[s][p],k)});
 for(var i=0;i<3;i++)cur.col[i]=L(cur.col[i],o.col[i],kc);
 ['brillo','inc','bot','botf','tiem','flota'].forEach(function(p){cur[p]=L(cur[p],o[p],k)});
 for(var x in extraA)extraA[x]=L(extraA[x],o.extra===x?1:0,ease(dt,4));
 /* postura: el cuerpo va algo más lento que los ojos, para que se note el peso */
 var bi=o.bi.slice(),bd=o.bd.slice(),yaw=o.yaw,tilt=o.tilt,lean=o.lean;
 if(o.anim==='mira'){sigYaw-=dt;if(sigYaw<0){sigYaw=2.5+Math.random()*4;yawMiraObj=Math.random()<.5?0:(Math.random()*2-1)*14}}
 else yawMiraObj=0;
 yawMira=L(yawMira,yawMiraObj,ease(dt,2.5));yaw+=yawMira+(mirFijo?mirFijo.x*25:0);
 if(o.anim==='gesto'||(hablar&&emo==='reposo')){gestoT-=dt;if(gestoT<0){gestoT=1.2+Math.random()*1.8;gestoObj=Math.random()<.45?(.4+Math.random()*.6):0}
  gesto=L(gesto,gestoObj,ease(dt,3));bi=mezB(bi,BR.explicar,gesto*.7);if(gestoObj>.7)bd=mezB(bd,BR.contenta,gesto*.6)}
 if(o.anim==='saluda'){var w=Math.sin(T*7);bd=[bd[0],bd[1],bd[2]+w*18,0,.3+.25*w]}
 if(o.anim==='baila'){var s=Math.sin(T*3.2);tilt+=s*6;bi=[bi[0],bi[1]-s*.05,bi[2]+s*14,0,.4+.2*s];bd=[bd[0],bd[1]+s*.05,bd[2]-s*14,0,.4-.2*s]}
 if(o.anim==='salta'){lean+=Math.sin(T*9)*.1}
 /* presentación: sale del aro de energía girando muy rápido y saluda; la salida es al revés */
 if(INTRO){INTRO.t+=dt;var ip=Math.min(1,INTRO.t/INTRO.d);
  if(INTRO.m==='in'){var e4=1-Math.pow(1-ip,2.2),y4=e4*360*4;if(360*4-y4<28)y4=360*4;cur.yaw=y4;yaw=y4;escala=Math.min(1,ip<.55?(ip/.55)*(ip/.55)*(3-2*ip/.55):1+Math.sin((ip-.55)/.45*Math.PI)*.04);
   subida=(1-Math.min(1,ip/.6))*.55;visible=Math.min(1,ip*5);aro=1-ip*.6;if(!INTRO.b&&ip>.15){INTRO.b=1;destello()}
   if(ip>=1){INTRO=null;cur.yaw=0;escala=1;subida=0;aro=0;emo='saludando';marca();setTimeout(function(){if(emo==='saludando'){emo='reposo';marca()}},2200)}}
  else{var e5=ip*ip;cur.yaw=e5*360*4;yaw=cur.yaw;escala=ip<.45?1:Math.max(0,1-(ip-.45)/.55);escala=escala*escala*(3-2*escala);subida=Math.max(0,(ip-.45)/.55)*.5;
   aro=Math.min(1,ip*1.5);visible=ip<.9?1:(1-ip)*10;if(!INTRO.b&&ip>.8){INTRO.b=1;destello()}
   if(ip>=1){INTRO=null;visible=0;aro=0}}}
 /* vuelta sobre sí mismo: va al perfil, destello y vuelve por el otro lado */
 if(o.anim==='gira'&&!INTRO){giroT+=dt;var gp=(giroT%2.4)/1.2;
  if(gp<1){var e3=gp*gp*(3-2*gp),y3=e3*360;if(gp>.48&&!giroFlash){giroFlash=1;destello()}if(gp<.48)giroFlash=0;cur.yaw=y3;yaw=y3}
  else{yaw=0;cur.yaw=envolver(cur.yaw)}}
 else giroT=0;
 if(ACC&&ACC.A.giro&&ACC.y){yaw=ACC.y;cur.yaw=ACC.y}
 if(ACC&&ACC.A.yaw){var ay2=ACC.A.yaw,fin=Math.min(1,(ACC.d-ACC.t)/.8);yaw=ay2===180?(ACC.t<.2?0:180*fin):ay2*fin}
 /* ---- lo que hace el usuario con el dedo (solo en reposo) ---- */
 var libre=puedeTocar();
 var directo=CUE.on||(TOQ.drag&&TOQ.drag.tipo==='cuerpo');
 if(TOQ.drag&&TOQ.drag.tipo==='cuerpo'){yaw=TOQ.yaw;tilt+=TOQ.tilt}else{TOQ.yaw=L(TOQ.yaw,0,ease(dt,4));TOQ.tilt=L(TOQ.tilt,0,ease(dt,4));yaw+=TOQ.yaw;tilt+=TOQ.tilt}
 /* v135: a fuerza de saltitos sale por arriba de la pantalla; entonces cae muy fuerte y rebota con un anillo de luz y polvo */
 if(!TOQ.cae&&TOQ.salV<0&&GEO.Hd>8&&GEO.cy-GEO.Hd*.55<GEO.Hd*.03){TOQ.cae=1;TOQ.salV=2.2;avisa('cae')}
 if(TOQ.salV||TOQ.salY<0){TOQ.salV+=(TOQ.cae?15:6.5)*dt;TOQ.salY+=TOQ.salV*dt;if(TOQ.salY>=0&&TOQ.salV>0){TOQ.salY=0;
  if(TOQ.cae){TOQ.cae=0;TOQ.aplast=.26;TOQ.salV=-.6;golpe();avisa('golpe')}
  else{TOQ.aplast=Math.min(.12,TOQ.salV*.08);TOQ.salV=0;chispitas(6)}}}
 TOQ.aplast=L(TOQ.aplast,0,ease(dt,9));TOQ.feliz=Math.max(0,TOQ.feliz-dt);
 if(ACC&&ACC.A.brazos){bi=BR.alegria.slice();bd=BR.alegria.slice()}
 if(TOQ.salY<0){var ks=Math.min(1,-TOQ.salY*6);bi=mezB(bi,BR.alegria,ks);bd=mezB(bd,BR.alegria,ks)}
 giros(dt);
 ['L','R'].forEach(function(sd){var ov=TOQ.brazo[sd];var B=sd==='L'?bi:bd;
  if(ov){B[2]=ov.a;B[0]=Math.max(.3,Math.min(.6,B[0]+ov.dx));B[1]=Math.max(-.25,Math.min(.4,B[1]+ov.dy));B[4]=.25}
  if(sd==='L')bi=B;else bd=B});

 if(directo){var yd=CUE.on?CUE.a:TOQ.yaw;cur.yaw=envolver(cur.yaw);cur.yaw+=envolver(yd-cur.yaw)*(CUE.on?1:ease(dt,16));yaw=cur.yaw}
 else if(!INTRO&&!(o.anim==='gira'&&((giroT%2.4)/1.2)<1)){cur.yaw=envolver(cur.yaw);var dy2=envolver(yaw-cur.yaw)*ease(dt,2.6),mx=75*dt;cur.yaw+=Math.max(-mx,Math.min(mx,dy2))}velYaw=L(velYaw,envolver(cur.yaw-yawAnt)/Math.max(.008,dt),.35);yawAnt=cur.yaw;cur.tilt=L(cur.tilt,tilt,kp);cur.lean=L(cur.lean,lean,kp);
 for(var j=0;j<5;j++){cur.bi[j]=L(cur.bi[j],bi[j],ease(dt,6));cur.bd[j]=L(cur.bd[j],bd[j],ease(dt,6))}
 /* voz: sube rápido y baja despacio */
 var crudo=hablar?(nivExt>=0?nivExt:vozSimulada(dt)):0;
 env=crudo>env?L(env,crudo,ease(dt,26)):L(env,crudo,ease(dt,8));var oyendo=escuchar||emo==='escuchando';boca=L(boca,(hablar&&!oyendo)?1:0,ease(dt,5));
 var crO=oyendo?(oidoExt>=0?oidoExt:vozSim2(dt)):0;oido=crO>oido?L(oido,crO,ease(dt,22)):L(oido,crO,ease(dt,6));
 enSuave=L(enSuave,energia,ease(dt,2));
 sigBrillo-=dt;if(emo!==emoAnt){emoAnt=emo;if(brillo2>=1)sigBrillo=Math.min(sigBrillo,.35)}
 if(sigBrillo<0&&brillo2>=1&&Math.abs(cur.yaw)<20){brillo2=0;sigBrillo=5+Math.random()*4}
 if(brillo2<1)brillo2=Math.min(1,brillo2+dt/.55);
 esc=L(esc,(escuchar||emo==='escuchando')?1:0,ease(dt,4));
 /* el color de la emoción solo tiñe: la base turquesa se mantiene */
 var ti=EMO[emo].tinte||.38;cur.ti=L(cur.ti||.38,ti,kc);for(var q2=0;q2<3;q2++)COL[q2]=L(TQ[q2],cur.col[q2],cur.ti);
 parpT+=dt;if(parpT>sigParp&&emo!=='dormida'){parp=1;parpT=0;sigParp=(Math.random()<.2?.25:2.2+Math.random()*3.5)}
 parp=Math.max(0,parp-dt*7);
 sigMir-=dt;if(sigMir<0){sigMir=.8+Math.random()*2.6;mirObj=Math.random()<.45?{x:0,y:0}:{x:(Math.random()*2-1)*.7,y:(Math.random()*2-1)*.4}}
 var m=mirFijo||mirObj;mir.x=L(mir.x,m.x,ease(dt,10));mir.y=L(mir.y,m.y,ease(dt,10));
}
function mezB(a,b,t){return[L(a[0],b[0],t),L(a[1],b[1],t),L(a[2],b[2],t),L(a[3],b[3],t),L(a[4],b[4],t)]}

/* ---------- dibujo ---------- */
/* alfa siempre válida: en Safari un NaN o un 1e-7 dentro de rgba() rompe el dibujo (SyntaxError) */
function A(x){x=+x;return isFinite(x)?Math.max(0,Math.min(1,x)).toFixed(3):'0'}
function rgba(c,a){return 'rgba('+(c[0]|0)+','+(c[1]|0)+','+(c[2]|0)+','+A(a)+')'}
function claro(c,t){return[L(c[0],255,t),L(c[1],255,t),L(c[2],255,t)]}
function rr(c,x,y,w,h,r){r=Math.max(0,Math.min(r,w/2,h/2));c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath()}
function suave(c,P){var n=P.length;c.beginPath();c.moveTo(P[0][0],P[0][1]);for(var j=1;j<n-1;j++){c.quadraticCurveTo(P[j][0],P[j][1],(P[j][0]+P[j+1][0])/2,(P[j][1]+P[j+1][1])/2)}c.lineTo(P[n-1][0],P[n-1][1])}
/* pinta una máscara blanca con un color */
var TMP=lienzo(1,1),TMP2=lienzo(1,1);
function tinta(m,col,a,cv2){cv2=cv2||TMP;cv2.width=m.width;cv2.height=m.height;var q=cv2.getContext('2d');q.globalCompositeOperation='source-over';q.drawImage(m,0,0);q.globalCompositeOperation='source-in';q.fillStyle=rgba(col,a);q.fillRect(0,0,m.width,m.height);return cv2}

function ojo(c,s,cx,cy,U,sx){
 var o=cur[s],sg=s==='L'?-1:1;
 var bot=Math.sin(T*cur.botf*Math.PI*2)*cur.bot*U*.012,tiem=cur.tiem?(Math.random()-.5)*cur.tiem*U*.006:0;
 var es=o.es*(1+env*.04);
 var ow=U*.17*es*sx,oh=U*.30*es;
 var x=cx+(o.dx+mir.x*14)*U*.004*sx+tiem,y=cy+(o.dy+mir.y*10)*U*.004+bot+tiem;
 var ab=Math.max(.04,o.ab*(1-parp));
 c.save();c.translate(x,y);c.rotate(cur.inc*Math.PI/180*.3);
 var a=Math.min(1,.9*cur.brillo+.15*env+.08);c.fillStyle=rgba(COL,a);c.strokeStyle=rgba(COL,a);c.lineCap='round';
 var pill=Math.max(0,1-o.son-o.co);
 if(pill>.02){c.globalAlpha=pill;c.save();var hh=oh*ab;
  if(Math.abs(o.pa)>.01){c.beginPath();var cut=o.pa*oh*.9,inner=-sg;var yl=-hh/2+(inner<0?cut:-cut*.7),yr=-hh/2+(inner>0?cut:-cut*.7);
   c.moveTo(-ow,yl);c.lineTo(ow,yr);c.lineTo(ow,oh);c.lineTo(-ow,oh);c.closePath();c.clip()}
  rr(c,-ow/2,-hh/2,ow,hh,ow/2);c.fill();
  if(ab>.5){c.fillStyle='rgba(255,255,255,'+A(.35*(ab-.5)*2)+')';rr(c,-ow*.22,-hh*.36,ow*.2,hh*.18,ow*.1);c.fill()}
  c.restore()}
 c.lineWidth=U*.07*es;
 if(o.son>.02){c.globalAlpha=o.son;c.save();c.scale(sx,1);var rw=ow/sx*1.15,yy=oh*.2;
  /* media luna: arco de arriba gordo y arco de abajo más plano, puntas redondas */
  c.beginPath();c.arc(0,yy,rw,Math.PI*1.08,Math.PI*1.92);c.arc(0,yy+rw*.55,rw*1.12,Math.PI*1.78,Math.PI*1.22,true);c.closePath();c.restore();
  c.lineJoin='round';c.lineWidth=U*.018;c.fill();c.stroke()}
 if(o.co>.02){c.globalAlpha=o.co;var h=ow*1.05*(1+.06*Math.sin(T*6));c.beginPath();c.moveTo(0,h*.55);c.bezierCurveTo(-h*1.25,-h*.2,-h*.55,-h*1.05,0,-h*.42);c.bezierCurveTo(h*.55,-h*1.05,h*1.25,-h*.2,0,h*.55);c.fill()}
 /* profundidad: núcleo de luz interno que se mueve despacio y borde más hondo */
 c.globalAlpha=1;c.globalCompositeOperation='source-atop';
 var px=-ow*.12+Math.sin(T*.7+sg)*ow*.08,py=-oh*.12*Math.max(ab,.4)+Math.cos(T*.53+sg)*oh*.04,rr3=Math.max(ow*.9,oh*Math.max(ab,.35)*.62);
 var dg=c.createRadialGradient(px,py,0,0,0,rr3*1.05);
 dg.addColorStop(0,'rgba(255,255,255,'+A(.6*a)+')');dg.addColorStop(.25,rgba(claro(COL,.5),.3*a));dg.addColorStop(.5,rgba(COL,0));dg.addColorStop(.85,'rgba('+COL.map(function(q){return q*.3|0}).join()+','+A(.45*a)+')');dg.addColorStop(1,'rgba('+COL.map(function(q){return q*.2|0}).join()+','+A(.75*a)+')');
 c.fillStyle=dg;c.fillRect(-ow*1.4,-oh*.9,ow*2.8,oh*1.8);
 /* chispita de reflejo que respira */
 var cs=(.5+.5*Math.sin(T*1.7+sg*1.3))*.22*a*Math.min(1,ab*1.5);c.fillStyle='rgba(255,255,255,'+A(cs)+')';c.beginPath();c.arc(ow*.18,oh*.16*ab,ow*.07,0,6.29);c.fill();
 c.globalCompositeOperation='source-over';
 c.restore();c.globalAlpha=1;
}

/* luz que sale por detrás de una pieza: su silueta brillante, sin la pieza, y solo sobre el cuerpo */
function halo(c,m,img,fuerza,radio){
 var H2=TMP2;H2.width=m.width;H2.height=m.height;var hq=H2.getContext('2d');hq.clearRect(0,0,m.width,m.height);
 var t=tinta(m,COL,1,TMP);hq.shadowColor=rgba(COL,1);hq.shadowBlur=radio;hq.drawImage(t,0,0);hq.drawImage(t,0,0);
 hq.shadowBlur=0;hq.globalCompositeOperation='destination-out';hq.drawImage(m,0,0);   /* la pieza tapa la luz: sale de detrás */
 hq.globalCompositeOperation='destination-in';hq.drawImage(img,0,0);
 c.save();c.globalAlpha=Math.min(1,fuerza*.75);c.drawImage(H2,0,0);                    /* tiñe la madera y la cerámica */
 c.globalCompositeOperation='lighter';c.globalAlpha=Math.min(1,fuerza*.5);c.drawImage(H2,0,0);c.restore()}

/* luz que vive DENTRO de una pieza: la tiñe y la aclara sin tapar su textura */
function dentro(c,m,f,a,sc){
 var L3=TMP2;L3.width=m.width;L3.height=m.height;var lq=L3.getContext('2d');lq.clearRect(0,0,m.width,m.height);
 lq.filter='blur(.7px)';lq.drawImage(tinta(m,COL,1,TMP),0,0);lq.filter='none';
 c.save();c.globalAlpha=Math.min(1,.36*a);c.drawImage(L3,0,0);
 c.globalCompositeOperation='screen';c.globalAlpha=Math.min(1,.5*a);c.drawImage(L3,0,0);
 c.globalCompositeOperation='lighter';c.shadowColor=rgba(COL,1);c.shadowBlur=(2+4*a)*sc;c.globalAlpha=Math.min(1,.28*a);c.drawImage(L3,0,0);c.restore()}

/* compone UNA imagen del cuerpo con todo lo que lleva encima, a la escala final.
   Se hace por imagen para que, al cruzar dos giros, ojos y luces crucen con ellas. */
var CAPAS=[lienzo(1,1),lienzo(1,1),lienzo(1,1)];
function componer(idx,esp,sc,yawAbs,slot){
 var F=FR[idx],f=F.f,w=Math.ceil(f.w*sc),h=Math.ceil(f.h*sc),pad=Math.ceil(40*sc);
 var C=CAPAS[slot];C.width=w+pad*2;C.height=h+pad*2;var c=C.getContext('2d');
 c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,C.width,C.height);
 c.translate(pad,pad);if(esp){c.translate(w,0);c.scale(-1,1)}c.scale(sc,sc);
 /* 1) cuerpo */
 c.drawImage(F.img,0,0);
 /* 2) mármol turquesa: brillo mágico que recorre la piedra + la base respira */
 var resp=.5+.5*Math.sin(T*1.6);
 var t=tinta(F.turq,[255,255,255],1,TMP);var q=t.getContext('2d');q.globalCompositeOperation='source-in';
 var bandX=((T*.35)%1.6-.3)*f.w;var gr=q.createLinearGradient(bandX-40,0,bandX+40,f.h*.4);
 gr.addColorStop(0,'rgba(160,255,240,0)');gr.addColorStop(.5,'rgba(190,255,245,.55)');gr.addColorStop(1,'rgba(160,255,240,0)');
 q.fillStyle=gr;q.fillRect(0,0,f.w,f.h);
 c.save();c.globalCompositeOperation='lighter';c.globalAlpha=.32;c.drawImage(t,0,0);c.restore();
 var bs=f.base;if(bs){c.save();
  var tw=.5+.5*Math.sin(T*5.3)*Math.sin(T*2.1);c.globalCompositeOperation='lighter';c.globalAlpha=(.08+.14*resp+.06*tw)*cur.flota+.18*esc;c.drawImage(tinta(F.base,[90,255,225],1,TMP),0,0);c.restore()}
 /* 3) ojos en la pantalla, con su máscara */
 var v=f.visor;if(v){
  /* tapa el brillo blanco que trae el dibujo en la pantalla: así solo queda nuestro reflejo suave */
  c.save();c.globalAlpha=.9;c.drawImage(tinta(F.visor,[6,9,12],1,TMP),0,0);c.restore();
  var E2=TMP2;E2.width=f.w;E2.height=f.h;var e=E2.getContext('2d');e.clearRect(0,0,f.w,f.h);
  var U=v[2]*.9*Math.max(.55,v[2]/149)/(v[2]/149),sx=Math.max(.35,Math.cos(yawAbs*Math.PI/180));
  U=149*.9;var cy=v[1]+v[3]*.55,mid=v[0]+v[2]*(.5+.08*Math.sin(yawAbs*Math.PI/180)),sep=v[2]*.22/Math.max(.5,sx)*sx;
  /* con el giro, el ojo de atrás se esconde antes */
  ojo(e,'L',mid-sep*(esp?1:1),cy,U,sx*(esp?1:.9));ojo(e,'R',mid+sep,cy,U,sx*(esp?.9:1));
  e.globalCompositeOperation='destination-in';e.drawImage(F.visor,0,0);e.globalCompositeOperation='source-over';
  /* brillo de los ojos, solo dentro de la pantalla */
  var G=TMP;G.width=f.w;G.height=f.h;var gq=G.getContext('2d');gq.clearRect(0,0,f.w,f.h);
  gq.shadowColor=rgba(COL,.95);gq.shadowBlur=(7+5*cur.brillo)*sc*0+9;gq.drawImage(E2,0,0);gq.shadowBlur=3;gq.drawImage(E2,0,0);
  gq.shadowBlur=0;gq.globalCompositeOperation='destination-in';gq.drawImage(F.visor,0,0);
  var rg=c.createRadialGradient(v[0]+v[2]/2,cy,2,v[0]+v[2]/2,cy,v[2]*.7);
  c.save();c.drawImage(G,0,0);c.restore();
  /* cristal: un reflejo curvo arriba, una franja diagonal que pasa despacio y líneas finas de pantalla */
  var V=TMP;V.width=f.w;V.height=f.h;var vq=V.getContext('2d');vq.clearRect(0,0,f.w,f.h);
  /* reflejo suave del cristal: una mancha muy difusa arriba, sin bordes */
  vq.save();vq.translate(v[0]+v[2]*.42,v[1]+v[3]*.12);vq.scale(1,.42);
  var rg2=vq.createRadialGradient(0,0,0,0,0,v[2]*.62);rg2.addColorStop(0,'rgba(255,255,255,.09)');rg2.addColorStop(.5,'rgba(255,255,255,.04)');rg2.addColorStop(1,'rgba(255,255,255,0)');
  vq.fillStyle=rg2;vq.fillRect(-v[2],-v[2],v[2]*2,v[2]*2);vq.restore();
  var fr=Math.max(0,1-yawAbs/25);
  if(brillo2<1&&fr>0){var bx2=v[0]-v[2]*.3+brillo2*v[2]*1.6,ang=v[3]*.9;
   var dg=vq.createLinearGradient(bx2-v[2]*.08,0,bx2+v[2]*.08,0);dg.addColorStop(0,'rgba(255,255,255,0)');dg.addColorStop(.45,'rgba(255,255,255,'+A(.3*fr)+')');dg.addColorStop(.55,'rgba(255,255,255,'+A(.3*fr)+')');dg.addColorStop(1,'rgba(255,255,255,0)');
   vq.save();vq.translate(bx2,v[1]+v[3]/2);vq.transform(1,0,-.45,1,0,0);vq.translate(-bx2,-(v[1]+v[3]/2));vq.fillStyle=dg;vq.fillRect(bx2-v[2]*.1,v[1],v[2]*.2,v[3]);
   var dg2=vq.createLinearGradient(bx2+v[2]*.1,0,bx2+v[2]*.16,0);dg2.addColorStop(0,'rgba(255,255,255,0)');dg2.addColorStop(.5,'rgba(255,255,255,'+A(.15*fr)+')');dg2.addColorStop(1,'rgba(255,255,255,0)');
   vq.fillStyle=dg2;vq.fillRect(bx2+v[2]*.1,v[1],v[2]*.06,v[3]);vq.restore()}
  vq.globalAlpha=1;vq.globalCompositeOperation='destination-in';vq.drawImage(F.visor,0,0);c.drawImage(V,0,0);
  c.save();c.globalCompositeOperation='lighter';c.globalAlpha=.10*cur.brillo+.05*env;c.drawImage(tinta(F.visor,COL,1,TMP),0,0);c.restore();
 }
 /* 4) la boca: luz que sale de detrás de la piedra, por su contorno, al ritmo de la voz; la piedra se aclara un poco */
 gemS=L(gemS,env,ease(DT,env>gemS?10:4));var luz=boca*(.1+.32*gemS);   /* v132: la piedra respira con la voz, sin encenderse y apagarse */
 if(f.gem&&luz>.02){halo(c,F.gema,F.img,.1+.8*luz,3.5+4*luz);
  dentro(c,F.gema,f,.08+.55*luz,sc)}
 /* 4b) orejas: halo por detrás del disco y luz suave dentro, cuando escucha */
 if(esc>.02){var eo=esc*(.25+.75*oido);halo(c,F.orejas,F.img,.2+.7*eo,3+4*eo);dentro(c,F.orejas,f,.12+.7*eo,sc)}
 /* 5) logo «mia»: la luz de dentro del grabado ES la energía (mínimo: brasa apagada) */
 var luzL=(.14+.86*enSuave)*(.9+.1*Math.sin(T*1.8))*(.6+.4*cur.brillo)+.08*env*boca;
 dentro(c,F.logo,f,luzL*1.15,sc);
 return{c:C,pad:pad,ax:esp?(f.w-f.ax):f.ax,ay:f.ay}
}

/* qué imagen toca según giro y ladeo. Se cambia de imagen con un fundido muy corto
   (mezclar dos durante mucho rato deja doble imagen) */
var FA=null,FP=null,fundido=1;
function elegir(){
 var y=envolver(cur.yaw),a=Math.abs(y),i=0,best=1e9;
 RIG.cuerpos.forEach(function(f,n){if(f.t!=='g')return;var d=Math.abs(envolver(f.yaw-y));if(d<best){best=d;i=n}});
 var e={i:i,esp:false};
 if(a<20&&Math.abs(cur.lean)>.45)e={i:idxTipo(cur.lean>0?'ad':'at'),esp:false};
 return e}
function mezcla(dt){
 var e=elegir();
 if(!FA){FA=e;fundido=1}
 else if(e.i!==FA.i||e.esp!==FA.esp){FP=FA;FA=e;fundido=0}
 fundido=Math.min(1,fundido+dt/(Math.abs(velYaw)>140?.03:.12));
 var L2=[];if(FP&&fundido<1)L2.push({i:FP.i,esp:FP.esp,w:1});var fs=fundido*fundido*(3-2*fundido);L2.push({i:FA.i,esp:FA.esp,w:fs});
 return L2}

var HIST={L:[],R:[]},VEL={L:0,R:0},BRZT=null;
/* v133: brazos que giran sobre sí mismos (GIR.a, grados) y que vuelan como un bumerán (GIR.ox/oy, en alturas de cabeza) */
var GIR={L:{a:0,w:0,rot:'',ox:0,oy:0,vx:0,vy:0,pos:'',t:0,pas:0,son:0},R:{a:0,w:0,rot:'',ox:0,oy:0,vx:0,vy:0,pos:'',t:0,pas:0,son:0}},CUE={on:false,a:0,v:0,obj:0};
function brazoT(s,B,Hd,cx,cy,yawR,sc){
 var sg=s==='L'?-1:1,R=B[0]*Hd,ph=s==='L'?.6:1.4;
 var x=cx+sg*R*Math.cos(yawR),z=B[3]*Math.cos(yawR)+(-sg)*Math.sin(yawR)*1.2;
 var y=cy+B[1]*Hd+Math.sin(T*1.3+ph)*Hd*.014*cur.flota,G=GIR[s];x+=G.ox*Hd;y+=G.oy*Hd;
 /* vista del brazo: con el giro del cuerpo, el de delante enseña la cara y el de detrás se ve de canto */
 var v=Math.abs(envolver(B[4]*90+sg*cur.yaw+Math.sin(T*.9+ph)*5));   /* 0 frente · 90 canto · 180 espalda */
 var wob=Math.sin(T*1.1+ph*2)*2.5*cur.flota;            /* se balancea un poco al flotar */
 return{x:x,y:y,r:sg*(B[2]+wob)*Math.PI/180+cur.tilt*Math.PI/180*.5+G.a*Math.PI/180,sg:sg,k:sc*(1+z*.06),z:z,v:v}}
function pintaBrazo(c,t,a,op,tin){
 var i=t.v<22?0:t.v<67?1:t.v<115?2:t.v<160?1:3;                 /* la vista más cercana (mezclarlas deja doble imagen) */
 [[i,1]].forEach(function(p,n){if(p[1]<.02||p[0]>3)return;var img=BRZS[p[0]],b=img.b;if(tin)img=tin[p[0]];
  var k=t.k*BRAZO_L/(b.bot-b.top);c.save();if(op)c.globalCompositeOperation=op;c.globalAlpha=a*(n?p[1]*p[1]*(3-2*p[1]):1);
  c.translate(t.x,t.y);c.rotate(t.r);c.scale(k*t.sg,k);c.drawImage(img,-b.cx,-(b.top+b.bot)/2);c.restore()})}
function brazo(c,s,B,Hd,cx,cy,yawR,sc){
 var t=brazoT(s,B,Hd,cx,cy,yawR,sc),h=HIST[s],p=h[h.length-1];
 if(p){var v=(Math.hypot(t.x-p.x,t.y-p.y)/Hd*6+Math.abs(t.r-p.r)*1.5)/Math.max(.008,DT);VEL[s]=L(VEL[s],v,.3)}
 h.push(t);if(h.length>7)h.shift();
 var fz=Math.min(1,Math.max(0,(VEL[s]-1.2)/5));
 if(fz>.02){if(!BRZT||BRZT.col!==COL.join()){BRZT=BRZS.map(function(im){return tinta(im,claro(COL,.2),1,lienzo(1,1))});BRZT.col=COL.join()}
  for(var i=0;i<h.length-1;i+=2)pintaBrazo(c,h[i],fz*.2*(i+1)/h.length,'lighter',BRZT)}
 pintaBrazo(c,t,1);
 /* las franjas de piedra del brazo brillan un poco, y más al moverse */
 var bb=(.06+.05*Math.sin(T*2+(s==="L"?0:2)))*cur.flota+fz*.18+boca*env*.08;
 if(bb>.02){if(!BRZM.t||BRZM.col!==COL.join()){BRZM.t=BRZM.map(function(m){return tinta(m,claro(COL,.3),1,lienzo(1,1))});BRZM.col=COL.join()}
  pintaBrazo(c,t,bb,'lighter',BRZM.t)}
 /* reflejo de luz que baja por la piedra del brazo */
 var vi=t.v<22?0:t.v<67?1:t.v<115?2:t.v<160?1:3,bm=BRZM[vi];if(bm){var RF=BRZR[vi]||(BRZR[vi]=lienzo(bm.width,bm.height)),rq=RF.getContext('2d');
  rq.globalCompositeOperation='source-over';rq.clearRect(0,0,RF.width,RF.height);var py=((T*.28+(s==='L'?0:.5))%1.5-.25)*RF.height;
  var rg3=rq.createLinearGradient(0,py-RF.height*.1,RF.width*.3,py+RF.height*.1);rg3.addColorStop(0,'rgba(255,255,255,0)');rg3.addColorStop(.5,'rgba(255,255,255,.75)');rg3.addColorStop(1,'rgba(255,255,255,0)');
  rq.fillStyle=rg3;rq.fillRect(0,0,RF.width,RF.height);rq.globalCompositeOperation='destination-in';rq.drawImage(bm,0,0);
  var tt=Object.assign({},t);pintaBrazo(c,tt,.35,'lighter',BRZR)}
 return t.z}

/* v133: lo que pasa cuando sueltas un brazo girando o lanzado, y la vuelta entera del cuerpo */
function giros(dt){
 ['L','R'].forEach(function(s){var G=GIR[s],d=TOQ.drag;if(d&&d.tipo===s)return;
  if(G.rot==='gira'){var ant=Math.floor(G.a/360);G.a+=G.w*dt;G.w*=Math.exp(-(G.pos==='vuela'?.25:1.1)*dt);
   if(Math.floor(G.a/360)!==ant&&T-G.son>.22&&Math.abs(G.w)>300){G.son=T;avisa('vueltaBrazo')}
   if(Math.abs(G.w)<260&&G.pos!=='vuela'){G.rot='remata';G.v=Math.abs(G.w);var sg=G.w>=0?1:-1;G.obj=(sg>0?Math.ceil(G.a/360):Math.floor(G.a/360))*360;G.sg=sg}}
  if(G.rot==='remata'){var falta=G.obj-G.a,vel=Math.max(110,Math.min(G.v||260,Math.abs(falta)*3))*dt;
   if(Math.abs(falta)<=vel){G.a=0;G.w=0;G.rot='';chispitas(2)}else G.a+=Math.sign(falta)*vel}
  if(G.pos==='vuela'){G.t+=dt;var q=Math.min(1,G.t/G.D),e=q*q*(3-2*q),sa=Math.sin(Math.PI*q),cb=(1-Math.cos(2*Math.PI*q))/2;
   /* sale en la dirección del lanzamiento, se curva hacia un lado y vuelve a su sitio */
   G.ox=G.x0*(1-e)+G.ux*G.R*sa+G.nx*G.R*.55*cb;G.oy=G.y0*(1-e)+G.uy*G.R*sa+G.ny*G.R*.55*cb;
   if(q>=1){G.pos='vuelve';G.pas=1}}
  if(G.pos==='vuelve'){G.ox=L(G.ox,0,ease(dt,9));G.oy=L(G.oy,0,ease(dt,9));
   if(Math.hypot(G.ox,G.oy)<.004){G.ox=G.oy=G.vx=G.vy=0;G.pos='';if(G.pas){G.pas=0;chispitas(5);avisa('atrapa')}
    if(G.rot==='gira'&&Math.abs(G.w)>=260)G.w=Math.sign(G.w)*259}}});
 if(CUE.on){var f=CUE.obj-CUE.a,v=Math.max(380,Math.min(CUE.v,Math.abs(f)*5))*dt;
  if(Math.abs(f)<=v){CUE.on=false;CUE.a=0;cur.yaw=0;TOQ.yaw=0;chispitas(8);TOQ.feliz=1.2}else CUE.a+=Math.sign(f)*v}}
var GOLPE=[],POLVO=[];
function golpe(){GOLPE.push({t:0},{t:-.12});chispitas(12);
 for(var i=0;i<46;i++){var sd=Math.random()<.5?-1:1;POLVO.push({x:sd*Math.random()*.22,y:0,vx:sd*(.25+Math.random()*1.1),vy:-(.15+Math.random()*.9),t:0,v:.7+Math.random()*.9,r:.8+Math.random()*1.5})}}
function pintaGolpe(cx,fy,Hd){if(!GOLPE.length)return;g.save();g.globalCompositeOperation='lighter';
 GOLPE=GOLPE.filter(function(o){o.t+=DT;return o.t<.95});
 GOLPE.forEach(function(o){if(o.t<0)return;var q=o.t/.95,e=1-Math.pow(1-q,3),al=Math.pow(1-q,1.6);
  var rx=Hd*(.18+1.05*e),ry=rx*.2;g.shadowColor=rgba(COL,.9);g.shadowBlur=12*DPR;
  g.strokeStyle=rgba(claro(COL,.35),al*.9);g.lineWidth=(3.5-2.2*q)*DPR;g.beginPath();g.ellipse(cx,fy,rx,ry,0,0,6.29);g.stroke();
  var hg=g.createRadialGradient(0,0,0,0,0,1);g.save();g.translate(cx,fy);g.scale(rx,ry);hg.addColorStop(0,rgba(COL,0));hg.addColorStop(.75,rgba(COL,al*.12));hg.addColorStop(1,rgba(COL,0));
  g.fillStyle=hg;g.fillRect(-1,-1,2,2);g.restore()});
 g.restore()}
function pintaPolvo(cx,fy,Hd){if(!POLVO.length)return;g.save();g.globalCompositeOperation='lighter';
 POLVO=POLVO.filter(function(p){p.t+=DT;p.vy+=1.1*DT;p.vx*=Math.exp(-1.6*DT);p.vy*=Math.exp(-1.2*DT);p.x+=p.vx*DT;p.y+=p.vy*DT;if(p.y>0){p.y=0;p.vy*=-.3}return p.t<p.v});
 POLVO.forEach(function(p){var x=cx+p.x*Hd,y=fy+p.y*Hd,al=Math.pow(1-p.t/p.v,1.3)*.85,rr=p.r*DPR*3;
  var gr=g.createRadialGradient(x,y,0,x,y,rr);gr.addColorStop(0,rgba(claro(COL,.55),al));gr.addColorStop(1,rgba(COL,0));g.fillStyle=gr;g.beginPath();g.arc(x,y,rr,0,6.29);g.fill()});
 g.restore()}
function chispitas(n){for(var i=0;i<n;i++){BURST.push({a:Math.PI*(1+Math.random()),v:.15+Math.random()*.25,t:0,y:.42})}}
function destello(){for(var i=0;i<26;i++){var a=Math.random()*6.28,v=.25+Math.random()*.5;BURST.push({a:a,v:v,t:0,y:-.1+Math.random()*.5})}}
function pintaDestello(cx,cy,Hd){if(!BURST.length)return;g.save();g.globalCompositeOperation='lighter';
 BURST=BURST.filter(function(p){p.t+=DT;return p.t<.9});
 BURST.forEach(function(p){var r=p.v*p.t*Hd,x=cx+Math.cos(p.a)*r,y=cy+p.y*Hd+Math.sin(p.a)*r*.5,al=1-p.t/.9;
  var gr=g.createRadialGradient(x,y,0,x,y,5*DPR);gr.addColorStop(0,rgba(claro(COL,.6),al));gr.addColorStop(1,rgba(COL,0));g.fillStyle=gr;g.beginPath();g.arc(x,y,5*DPR,0,6.29);g.fill()});
 g.restore()}

/* chispas que flotan alrededor del cuerpo (las de detrás se pintan antes que él) */
var CHISPAS=[];for(var ci=0;ci<14;ci++)CHISPAS.push({a:Math.random()*6.28,v:.25+Math.random()*.35,r:.42+Math.random()*.18,y:-.45+Math.random()*.8,f:Math.random()*6.28,t:.6+Math.random()*.9});
function chispas(cx,cy,Hd,delante){
 g.save();g.globalCompositeOperation='lighter';
 CHISPAS.forEach(function(p){var a=p.a+T*p.v,z=Math.sin(a);if((z>=0)!==delante)return;
  var x=cx+Math.cos(a)*p.r*Hd,y=cy+(p.y+Math.sin(T*.6+p.f)*.04)*Hd+z*Hd*.03;
  var al=(.25+.35*Math.max(0,Math.sin(T*2.2*p.t+p.f)))*(delante?1:.5)*(.6+.4*cur.flota);
  var rr2=(1.2+z*.5)*DPR;
  var gr=g.createRadialGradient(x,y,0,x,y,rr2*4);gr.addColorStop(0,rgba(claro(COL,.5),al));gr.addColorStop(1,rgba(COL,0));
  g.fillStyle=gr;g.beginPath();g.arc(x,y,rr2*4,0,6.29);g.fill()});
 g.restore()}

function dibuja(){
 g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,cv.width,cv.height);if(!listo)return;
 var ST=OP.sitio?OP.sitio():{x:W/2,y:H/2,s:Math.min(H,W*.58/.56)};var Hd=ST.s*.56*DPR,sc=Hd/CH;   /* cabe a lo alto y a lo ancho (con los brazos abiertos) */
 if(!(Hd>8))return;   /* lienzo aún sin tamaño (oculto o cargando): no se pinta */
 var lev=Math.sin(T*1.3)*Hd*.022*cur.flota,base=ST.y*DPR+Hd*.57;
 var cx=ST.x*DPR,ay=base-Hd*.06+lev+subida*Hd+TOQ.salY*Hd;GEO.Hd=Hd;GEO.cx=cx;GEO.cy=ay-Hd*.5;GEO.sc=sc;
 /* sombra y anillos de levitación */
 var resp=.5+.5*Math.sin(T*1.3);
 var alt=Math.max(0,Math.min(1,.5-(lev+TOQ.salY*Hd+subida*Hd)/(Hd*.06)));   /* 0 abajo · 1 arriba */
 var ks=1.08-.22*alt-.5*Math.min(1,-TOQ.salY*2.5);ks=Math.max(.4,ks);
 g.save();g.translate(cx,base+Hd*.1);g.scale(Hd*.3*ks,Hd*.055*ks);
 var sh=g.createRadialGradient(0,0,0,0,0,1);sh.addColorStop(0,'rgba(0,0,0,'+A((.55-.2*alt)*Math.min(1,ks+.1))+')');sh.addColorStop(.6,'rgba(0,0,0,'+A(.22-.08*alt)+')');sh.addColorStop(1,'rgba(0,0,0,0)');
 g.fillStyle=sh;g.fillRect(-1.2,-1.2,2.4,2.4);g.restore();
 g.save();g.globalCompositeOperation='lighter';
 for(var r=0;r<3;r++){var ph=((T*(.45+aro*.9)+r/3)%1);g.shadowColor=rgba(COL,.8);g.shadowBlur=6*DPR;g.strokeStyle=rgba(COL,(1-ph)*(1-ph)*Math.min(1,ph*4)*(.24*cur.flota*Math.max(visible,.3)+aro*.6));g.lineWidth=(1.3+aro*2)*DPR;
  g.beginPath();g.ellipse(cx,ay+ph*Hd*.16,Hd*(.12+ph*.22),Hd*(.02+ph*.035),0,0,Math.PI*2);g.stroke()}
 g.shadowBlur=0;g.save();g.translate(cx,ay+Hd*.04);g.scale(Hd*.28,Hd*.09);   /* resplandor de la base: óvalo muy difuso */
 var cg=g.createRadialGradient(0,0,0,0,0,1);var ca=.16+.12*resp;cg.addColorStop(0,rgba(COL,ca));cg.addColorStop(.35,rgba(COL,ca*.55));cg.addColorStop(.7,rgba(COL,ca*.15));cg.addColorStop(1,rgba(COL,0));
 g.fillStyle=cg;g.fillRect(-1.1,-1.1,2.2,2.2);g.restore();
 /* chispas que suben */
 for(var s2=0;s2<7;s2++){var f2=((T*.3+s2*.137)%1),xx=cx+Math.sin(s2*12.9+T*.7)*Hd*.16,yy=ay+Hd*.12-f2*Hd*.25;
  g.fillStyle=rgba(claro(COL,.4),(1-f2)*.6*cur.flota);g.beginPath();g.arc(xx,yy,1.6*DPR,0,Math.PI*2);g.fill()}
 g.restore();

 pintaGolpe(cx,base+Hd*.1,Hd);
 if(visible<=.001){pintaDestello(cx,ay-Hd*.5,Hd);return}
 g.save();g.globalAlpha=visible;g.translate(cx,ay);g.scale(escala*(1+TOQ.aplast),escala*(1-TOQ.aplast));g.translate(-cx,-ay);
 var yawR=cur.yaw*Math.PI/180,bodyCy=ay-Hd*.5;
 var lista2=mezcla(DT);
 /* brazos de detrás */
 var ord=[['L',cur.bi],['R',cur.bd]];
 function zDe(s,B){return B[3]*Math.cos(yawR)+(s==='L'?1:-1)*Math.sin(yawR)*1.2}
 g.save();g.translate(cx,bodyCy);g.rotate(cur.tilt*Math.PI/180);g.translate(-cx,-bodyCy);
 chispas(cx,bodyCy,Hd,false);
 ord.forEach(function(o){if(zDe(o[0],o[1])<0)brazo(g,o[0],o[1],Hd,cx,bodyCy,yawR,sc)});
 /* cuerpo: imágenes mezcladas */
 lista2.forEach(function(e,n){
  var r=componer(e.i,e.esp,sc,Math.abs(cur.yaw),n);
  g.globalAlpha=e.w*visible;var sq=1-.035*Math.sin(Math.PI*Math.min(1,fundido));
  var dx0=cx-r.ax*sc-r.pad,dy0=ay-r.ay*sc-r.pad,mb=Math.min(1,Math.max(0,(Math.abs(velYaw)-120)/500));
  g.save();g.translate(cx,0);g.scale(sq,1);g.translate(-cx,0);
  if(mb>.02&&n===lista2.length-1){var dir=velYaw>0?-1:1,ga=g.globalAlpha;   /* estela de movimiento al girar rápido */
   for(var k3=3;k3>=1;k3--){g.globalAlpha=ga*mb*.22;g.drawImage(r.c,dx0+dir*k3*Hd*.012*mb*3,dy0)}g.globalAlpha=ga}
  g.drawImage(r.c,dx0,dy0);g.restore();
 });g.globalAlpha=1;
 ord.forEach(function(o){if(zDe(o[0],o[1])>=0)brazo(g,o[0],o[1],Hd,cx,bodyCy,yawR,sc)});
 chispas(cx,bodyCy,Hd,true);
 g.restore();
 extras(cx,bodyCy,Hd);
 g.restore();
 pintaDestello(cx,bodyCy,Hd);
 pintaPolvo(cx,base+Hd*.1,Hd);
}

function extras(cx,cy,Hd){
 g.save();g.fillStyle=rgba(COL,.9);g.shadowColor=rgba(COL,1);g.shadowBlur=10*DPR;
 if(extraA.zzz>.02){g.font='700 '+(Hd*.08)+'px system-ui';
  for(var i=0;i<3;i++){var f=((T*.35+i/3)%1);g.globalAlpha=extraA.zzz*Math.sin(Math.PI*f);g.fillText('z',cx+Hd*.3+f*Hd*.12,cy-Hd*.3-f*Hd*.22)}}
 if(extraA.notas>.02){g.font=(Hd*.09)+'px system-ui';
  for(var k=0;k<2;k++){var f3=((T*.4+k*.5)%1);g.globalAlpha=extraA.notas*Math.sin(Math.PI*f3);g.fillText(k?'♫':'♪',cx+(k?Hd*.42:-Hd*.55),cy-Hd*.2-f3*Hd*.2)}}
 if(extraA.lagrimas>.02){for(var j=0;j<2;j++){var f4=((T*.6+j*.5)%1);g.globalAlpha=extraA.lagrimas*(1-f4);
  g.beginPath();g.ellipse(cx+(j?1:-1)*Hd*.12,cy-Hd*.18+f4*Hd*.12,Hd*.008,Hd*.015,0,0,Math.PI*2);g.fill()}}
 g.restore();
}

var DT=0,FALLOS=0,gemS=0;function bucle(ahora){requestAnimationFrame(bucle);if(PAUSA){ult=ahora;return}var dt=Math.min(.05,(ahora-ult)/1000);ult=ahora;DT=dt;
 try{paso(dt);dibuja()}catch(e){if(++FALLOS<4)try{console.warn('Maui:',e)}catch(e2){}}}   /* un fallo de un fotograma no para la animación (se avisa una vez) */
requestAnimationFrame(bucle);

var PAUSA=false;
function marca(){if(OP.cambia)try{OP.cambia({emo:emo,hablar:hablar})}catch(e){}}
var CARA={
 emo:function(n){if(!EMO[n])return;if(ACC)ACC.prev=n;else emo=n;marca()},
 accion:accion,
 acciones:function(){var o={};for(var k in ACCIONES)o[k]=ACCIONES[k].txt;return o},
 habla:function(b){hablar=!!b;if(!b)nivExt=-1;marca()},
 nivel:function(x){nivExt=Math.max(0,Math.min(1,x))},
 escucha:function(b){escuchar=!!b},
 nivelOido:function(x){oidoExt=Math.max(0,Math.min(1,x))},
 entrada:function(){INTRO={m:'in',t:0,d:2.6};visible=0},
 salida:function(){INTRO={m:'out',t:0,d:1.8}},
 energia:function(x){energia=Math.max(0,Math.min(1,x))},
 mira:function(x,y){mirFijo=(x==null)?null:{x:x,y:y||0}},
 lista:NOMBRES,
 pausa:function(b){PAUSA=!!b},
 estado:function(){return{emo:emo,hablar:hablar,listo:listo}}
};

/* ---------- tocar a Maui ----------
   toque corto en el cuerpo: saltito · mantener y arrastrar el cuerpo: lo giras un poco · coger un brazo: lo mueves.
   Solo en reposo (no mientras habla, gira o entra). */
function puedeTocar(){return !PAUSA&&!INTRO&&!ACC&&visible>.99&&(emo==='reposo'||emo==='contenta'||emo==='escuchando'||emo==='dormida'||emo==='curiosa')&&!hablar}   /* v132: también dormida y escuchando (antes el ruido de la sala lo bloqueaba) */
function avisa(q){if(OP.toque)try{OP.toque(q)}catch(e){}}
function aCanvas(e){var r=cv.getBoundingClientRect();return{x:(e.clientX-r.left)*DPR,y:(e.clientY-r.top)*DPR}}
function queToca(p){
 var Hd=GEO.Hd,best=null;
 ['L','R'].forEach(function(sd){var h=HIST[sd],t=h[h.length-1];if(!t)return;
  var dx=p.x-t.x,dy=p.y-t.y,ca=Math.cos(-t.r),sa=Math.sin(-t.r),lx=dx*ca-dy*sa,ly=dx*sa+dy*ca;
  if(Math.abs(lx)<Hd*.11&&Math.abs(ly)<Hd*.26)best=sd});
 if(best)return best;
 var ex=(p.x-GEO.cx)/(Hd*.36),ey=(p.y-GEO.cy)/(Hd*.52);return ex*ex+ey*ey<1?'cuerpo':null}
/* v137: secreto — mantener pulsado (o pulsar y arrastrar) en el fondo, fuera de Maui, hace aparecer el espíritu de Mía; al soltar se va */
var FONDO=null;
function espiritu(on){if(OP.espiritu)try{OP.espiritu(on)}catch(e){}}
TC.addEventListener('pointerdown',function(e){var p=aCanvas(e),q=queToca(p);
 if(!q){if(PAUSA||FONDO)return;try{TC.setPointerCapture(e.pointerId)}catch(_){}FONDO={x:p.x,y:p.y,on:false,tm:setTimeout(function(){if(FONDO&&!FONDO.on){FONDO.on=true;espiritu(true)}},450)};return}
 if(!puedeTocar())return;
 TC.setPointerCapture(e.pointerId);TOQ.drag={tipo:q,x0:p.x,y0:p.y,t0:performance.now(),mov:false,yaw0:TOQ.yaw};
 var d=TOQ.drag;d.tp=d.t0;d.w=0;d.vx=0;d.vy=0;d.lx=p.x;d.ly=p.y;
 if(q==='cuerpo'){if(CUE.on){CUE.on=false;TOQ.yaw=envolver(CUE.a);d.yaw0=TOQ.yaw}}
 else{var h=HIST[q],t=h[h.length-1],G=GIR[q];d.px=t.x;d.py=t.y;
  var ddx=p.x-t.x,ddy=p.y-t.y,ca=Math.cos(-t.r),sa=Math.sin(-t.r),ly=ddx*sa+ddy*ca;
  d.punta=Math.abs(ly)>GEO.Hd*.11;           /* por la punta: lo giras · por el centro: lo coges y lo lanzas */
  G.pos='';G.vx=G.vy=0;G.pas=0;if(G.rot)G.rot='';G.w=0;G.a=envolver(G.a);
  d.ang=Math.atan2(ddy,ddx)*180/Math.PI;d.a0=G.a;d.ox0=G.ox;d.oy0=G.oy;d.giro=0}
 e.preventDefault()});
TC.addEventListener('pointermove',function(e){var p=aCanvas(e),d=TOQ.drag;
 if(FONDO){if(!FONDO.on&&Math.hypot(p.x-FONDO.x,p.y-FONDO.y)>18*DPR){FONDO.on=true;clearTimeout(FONDO.tm);espiritu(true)}return}
 if(!d){var r=TC.getBoundingClientRect();if(e.pointerType==='mouse')CARA.mira(((e.clientX-r.left)/r.width*2-1),((e.clientY-r.top)/r.height*2-1));
  TC.style.cursor=puedeTocar()&&queToca(p)?'grab':'default';return}
 var dx=p.x-d.x0,dy=p.y-d.y0,Hd=GEO.Hd;if(Math.hypot(dx,dy)>6*DPR)d.mov=true;TC.style.cursor='grabbing';
 var ahora=performance.now(),pdt=Math.max(.008,(ahora-d.tp)/1000);d.tp=ahora;
 if(d.tipo==='cuerpo'){var y0=TOQ.yaw;TOQ.yaw=d.yaw0+dx/Hd*140;d.w=L(d.w,(TOQ.yaw-y0)/pdt,.45);TOQ.tilt=Math.max(-12,Math.min(12,dy/Hd*-25*Math.sign(dx||1)))}
 else{var G=GIR[d.tipo];
  if(d.punta){var an=Math.atan2(p.y-d.py,p.x-d.px)*180/Math.PI,da=envolver(an-d.ang);d.ang=an;d.giro+=da;G.a=d.a0+d.giro;d.w=L(d.w,da/pdt,.45)}
  else{G.ox=d.ox0+dx/Hd;G.oy=d.oy0+dy/Hd;d.vx=L(d.vx,(p.x-d.lx)/Hd/pdt,.45);d.vy=L(d.vy,(p.y-d.ly)/Hd/pdt,.45);G.a=d.a0+Math.max(-25,Math.min(25,d.vx*6))}}
 d.lx=p.x;d.ly=p.y});
function suelta(e){if(FONDO){clearTimeout(FONDO.tm);if(FONDO.on)espiritu(false);FONDO=null;return}
 var d=TOQ.drag;if(!d)return;TOQ.drag=null;TC.style.cursor='default';
 var quieto=performance.now()-d.tp>120;              /* si te paras antes de soltar, no hay impulso */
 if(d.mov&&d.tipo==='cuerpo'){var w=quieto?0:d.w;
  if(Math.abs(TOQ.yaw)>100||Math.abs(w)>300){var sg=Math.abs(w)>300?Math.sign(w):Math.sign(TOQ.yaw);
   CUE.on=true;CUE.a=TOQ.yaw;CUE.v=Math.max(520,Math.min(1300,Math.abs(w)));CUE.obj=sg*Math.ceil((sg*TOQ.yaw+90)/360)*360;
   TOQ.yaw=0;TOQ.feliz=2;destello();avisa('vueltaCuerpo');avisa('despierta')}
  else TOQ.yaw=Math.max(-70,Math.min(70,envolver(TOQ.yaw)));return}
 if(d.mov&&d.tipo!=='cuerpo'){var G=GIR[d.tipo];
  if(d.punta){var w=quieto?0:Math.max(-2000,Math.min(2000,d.w*1.3));G.w=w;G.v=Math.max(140,Math.abs(w));G.rot='gira';
   if(Math.abs(w)<260){G.rot='remata';var s2=w?Math.sign(w):(d.giro>=0?1:-1);G.obj=(s2>0?Math.ceil(G.a/360):Math.floor(G.a/360))*360;if(G.obj===G.a)G.obj+=s2*360}
   var f=Math.abs(w);avisa(f>1100?'giraBrazo3':f>500?'giraBrazo2':'giraBrazo1')}
  else{var vx=quieto?0:d.vx,vy=quieto?0:d.vy,sp=Math.hypot(vx,vy);
   if(sp>1.3){var ux=vx/sp,uy=vy/sp,cs=(d.tipo==='L'?-1:1);G.ux=ux;G.uy=uy;G.nx=-uy*cs;G.ny=ux*cs;G.x0=G.ox;G.y0=G.oy;
    G.R=Math.min(.75,.18+sp*.09);
    /* que no se salga del lienzo */
    var h=HIST[d.tipo],t=h[h.length-1],Hd=GEO.Hd,mg=Hd*.14,ex=Math.abs(ux)+.55*Math.abs(G.nx),ey=Math.abs(uy)+.55*Math.abs(G.ny);
    var hx=(ux<0?t.x-mg:cv.width-mg-t.x)/Hd,hy=(uy<0?t.y-mg:cv.height-mg-t.y)/Hd;G.R=Math.max(.15,Math.min(G.R,hx/Math.max(.2,ex),hy/Math.max(.2,ey)));G.D=1.05+G.R*.6;G.pos='vuela';G.t=0;
    G.rot='gira';G.w=(vx>=0?1:-1)*Math.min(1500,700+sp*220);avisa('lanza')}
   else{G.pos='vuelve';G.a=d.a0;avisa('suelta')}}
  chispitas(3);return}
 if(!d.mov&&performance.now()-d.t0<350){
  if(d.tipo==='cuerpo'){if(TOQ.cae)return;TOQ.salV=-1.25;TOQ.feliz=1.1;chispitas(8);avisa('salto')}
  else{TOQ.brazo[d.tipo]=null;var sd=d.tipo;var B=sd==='L'?cur.bi:cur.bd;B[2]+=40;avisa('brazo')}   /* toque en un brazo: lo sacude */
 }else if(d.tipo!=='cuerpo'){TOQ.brazo[d.tipo]=null;chispitas(4);avisa('suelta')}}
TC.addEventListener('pointerup',suelta);TC.addEventListener('pointercancel',suelta);
TC.addEventListener('pointerleave',function(){if(!TOQ.drag)CARA.mira(null)});
CARA._dbg=function(){return{cae:TOQ.cae,H:HIST,G:GIR,C:CUE,Q:GEO,DPR:DPR,emo:emo,yaw:cur.yaw,ok:puedeTocar(),P:PAUSA,I:!!INTRO,A:!!ACC,v:visible}};   /* solo para pruebas */
return CARA}};
