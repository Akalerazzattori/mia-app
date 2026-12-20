{
const{P,COL,A,enl,lista,pagProyectos,pagFicha,SEO}=LABD,RUT=LABD.rutas;
const $=s=>document.querySelector(s),quiet=matchMedia('(prefers-reduced-motion:reduce)').matches;
const tp=$('#casa>template');if(tp)tp.replaceWith(tp.content);$('#lista').innerHTML=lista();
$('#dock').innerHTML=P.filter(p=>!p.solo).map(p=>`<a href="${enl('#'+p.id)}" data-k="${p.k}">${p.k==='empresa'?'IA privada':p.n}</a>`).join('');

/* ===== Motor =====
 Cada forma tiene dos estados: una imagen nítida (en reposo) y una nube de partículas (en viaje).
 Al cambiar de escena la imagen se deshace, las partículas pasan por la onda de MiaLab y reconstruyen la siguiente. */
const cv=$('#gl'),gl=(o=>cv.getContext('webgl2',o)||cv.getContext('webgl',o))({antialias:false,alpha:false,powerPreference:'high-performance'}),g2=window.WebGL2RenderingContext&&gl instanceof WebGL2RenderingContext;
const small=Math.min(innerWidth,innerHeight)<600,flojo=(navigator.hardwareConcurrency||4)<=4,N=small?24000:flojo?26000:56000,DUR=2.1;
const rand=Math.random,hex=h=>[1,3,5].map(i=>parseInt(h.substr(i,2),16)/255);
const lerp=(a,b,t)=>a+(b-a)*t,cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),sm=t=>t*t*(3-2*t);
const canvas=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
const IMG={mia:'mia',logo:'logo',fin:'fin',radio:'radio',mdemal:'mdemal_logo',ciutat:'ciutat_playa',elfos:'elfos',ciao:'pizza',empresa:'empresa',tutti:'tutti',phawna:'phawna',libro:'libro'};
const ORD=[...document.querySelectorAll('section')].map(s=>s.dataset.k),SEC=[...document.querySelectorAll('section')];
const F={},TEX={},GB={};
/* reparte las partículas por los píxeles visibles de una imagen */
function muestra(src,w0,h0){const k=Math.min(1,460/Math.max(w0,h0)),w=w0*k|0,h=h0*k|0,c=canvas(w,h),x=c.getContext('2d',{willReadFrequently:true});x.drawImage(src,0,0,w,h);const d=x.getImageData(0,0,w,h).data,ok=[],M=Math.max(w,h);
 for(let i=0;i<w*h;i++)if(d[i*4+3]>140)ok.push(i);const pos=new Float32Array(N*3),col=new Float32Array(N*3);if(!ok.length)return null;
 for(let i=0;i<N;i++){const q=ok[rand()*ok.length|0];pos[i*3]=(q%w+rand()-w/2)/M;pos[i*3+1]=(h/2-(q/w|0)-rand())/M;for(let j=0;j<3;j++)col[i*3+j]=d[q*4+j]/255}return{pos,col}}
function textura(k,src,w,h){if(!gl)return;const t=TEX[k]?.t||gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,src);
 for(const[a,b]of[[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_MIN_FILTER,g2?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR]])gl.texParameteri(gl.TEXTURE_2D,a,b);if(g2)gl.generateMipmap(gl.TEXTURE_2D);const M=Math.max(w,h);TEX[k]={t,a:[w/M,h/M]}}
const carga=s=>new Promise((r,f)=>{const i=new Image;i.onload=()=>r(i);i.onerror=f;i.src=s});
const pide={};
/* carga una forma solo cuando hace falta */
function trae(k){return pide[k]??=(async()=>{
 if(k==='onda'){const pos=new Float32Array(N*3),col=new Float32Array(N*3);for(let i=0;i<N;i++){const u=rand()*2-1,f=(rand()*46|0)/46,m=cl(.95-f*.75);pos.set([u*1.25,.08-f*.1,f*1.5-1.35],i*3);col.set([lerp(.15,.75,m*m),lerp(.6,1,m),lerp(.57,.93,m)],i*3)}F[k]={pos,col};return}
 const i=await carga(A+'img/'+IMG[k]+'.webp');if(i.decode)await i.decode().catch(()=>{});let s=i,w=i.width,h=i.height;const mx=small?820:1640;if(Math.max(w,h)>mx){const q=mx/Math.max(w,h);w=w*q|0;h=h*q|0;s=canvas(w,h);const x=s.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(i,0,0,w,h)}
 textura(k,s,w,h);F[k]=muestra(s,w,h);if(!F[k])throw new Error('imagen vacía')})().catch(e=>{console.warn('No se pudo cargar',k,e);delete pide[k]})}

/* Mía: el mismo robot animado de la app. Sus partículas y su imagen copian la pose exacta en la que está */
let CARA=null,vivo=null,listaMia=false;
const espera=async()=>{while(est.p<1)await new Promise(r=>setTimeout(r,120));await new Promise(r=>(window.requestIdleCallback||setTimeout)(r,{timeout:400}))};
/* ¿el robot vivo se ha pintado de verdad? Hay ordenadores donde tarda: hasta entonces manda su imagen fija, que nunca falla */
const recorta=(x,n)=>{const k=vivo.width/W,q=sitioMia;x.drawImage(vivo,(q.x-q.s/2)*k,(q.y-q.s/2)*k,q.s*k,q.s*k,0,0,n,n)};let sitioMia={x:0,y:0,s:500};
const prueba=canvas(24,24),pintado=()=>{if(!vivo||!vivo.width)return false;try{const x=prueba.getContext('2d',{willReadFrequently:true});x.clearRect(0,0,24,24);recorta(x,24);const d=x.getImageData(0,0,24,24).data;let n=0;for(let i=3;i<d.length;i+=4)if(d[i]>140)n++;return n>50}catch(e){return false}};
const foto7=canvas(700,700);function copiaMia(){if(!pintado())return;const x=foto7.getContext('2d');x.clearRect(0,0,700,700);recorta(x,700);textura('mia',foto7,700,700)}
async function robot(){if(!window.MAUI)await new Promise((r,f)=>{const s=document.createElement('script');s.src=A+'maui.js?v=40ef9d7a';s.onload=r;s.onerror=f;document.body.append(s)});
 vivo=canvas(10,10);const zona=document.createElement('div');zona.id='zona';$('#ov').append(vivo,zona);CARA=MAUI.monta(vivo,A+'maui/',{toca:zona,sitio:()=>sitioMia,toque:q=>{if(q==='despierta'){CARA.emo('contenta');return}sfx(SFX[q]?q:'suelta')},espiritu:on=>sfx(on?'espiritu':'espirituSe')});try{CARA.emo('contenta')}catch(e){}
 await new Promise(r=>{const t=setInterval(()=>{const d=CARA._dbg();if(d.v>.99&&!d.I){clearInterval(t);r()}},120)});CARA.pausa(true);listaMia=true;console.info('MiaLab: robot listo, pintado',pintado(),vivo.width)}

/* Los mismos ruiditos de Mía que en la app */
const SFX={salto:{t:'sine',lp:2200,n:[[392,620,0,.12,.8],[620,523,.12,.1,.6]]},
 brazo:{t:'triangle',lp:2000,n:[[740,880,0,.06,.6],[880,740,.07,.07,.5]]},
 suelta:{t:'sine',lp:1800,n:[[660,523,0,.12,.5]]},
 aparece:{t:'sine',lp:2600,vib:[9,18],n:[[330,660,0,.35,.6],[660,988,.3,.3,.5],[988,1175,.55,.25,.35]]},
 giraBrazo1:{t:'triangle',lp:2000,vib:[10,22],n:[[523,740,0,.16,.5],[740,620,.15,.16,.4]]},
 giraBrazo2:{t:'triangle',lp:2200,vib:[12,26],n:[[494,880,0,.18,.6],[880,659,.17,.2,.5],[659,784,.36,.14,.35]]},
 giraBrazo3:{t:'triangle',lp:2400,vib:[14,30],n:[[440,988,0,.2,.65],[988,740,.19,.2,.55],[740,1047,.38,.18,.45],[1047,784,.55,.2,.35]]},
 vueltaBrazo:{t:'sine',lp:1800,n:[[740,880,0,.06,.28]]},
 lanza:{t:'sine',lp:2400,vib:[9,20],n:[[392,1047,0,.32,.6],[1047,880,.3,.2,.4]]},
 atrapa:{t:'triangle',lp:2000,n:[[988,660,0,.09,.55],[784,880,.1,.08,.45]]},
 vueltaCuerpo:{t:'triangle',lp:2400,vib:[12,30],n:[[392,880,0,.3,.6],[880,659,.28,.22,.5],[659,988,.48,.22,.45],[988,523,.68,.4,.4]]},
 cae:{t:'sine',lp:2200,vib:[6,12],n:[[1175,392,0,.5,.55]]},
 golpe:{t:'sine',lp:1400,n:[[170,55,0,.3,1.3],[523,784,.07,.18,.35],[784,1047,.17,.22,.25]]},
 espiritu:{t:'sine',lp:2600,vib:[5,14],n:[[523,784,0,.6,.35],[784,1047,.4,.7,.25]]},
 espirituSe:{t:'sine',lp:2000,vib:[5,12],n:[[784,392,0,.7,.25]]}};
let ctx=null,sfxM=null;
function sfx(nombre){
 var d=SFX[nombre];if(!d)return;
 try{
  ctx=ctx||new (window.AudioContext||window.webkitAudioContext)();if(ctx.state==='suspended')ctx.resume();
  if(!sfxM){sfxM=ctx.createGain();sfxM.gain.value=1;sfxM.connect(ctx.destination)}
  var t=ctx.currentTime+.02;
  d.n.forEach(function(n){
   var t0=t+n[2],du=n[3],g=(n[4]||1)*.1;
   var o=ctx.createOscillator(),e=ctx.createGain(),lp=ctx.createBiquadFilter();
   o.type=d.t||'sine';lp.type='lowpass';lp.frequency.value=d.lp||3200;lp.Q.value=.5;
   o.frequency.setValueAtTime(n[0],t0);o.frequency.exponentialRampToValueAtTime(n[1],t0+du*.9);
   e.gain.setValueAtTime(.0001,t0);e.gain.exponentialRampToValueAtTime(g,t0+.015);e.gain.exponentialRampToValueAtTime(.0001,t0+du);
   if(d.vib){var l=ctx.createOscillator(),lg=ctx.createGain();l.frequency.value=d.vib[0];lg.gain.value=d.vib[1];l.connect(lg);lg.connect(o.detune);l.start(t0);l.stop(t0+du+.03)}
   o.connect(e);e.connect(lp);lp.connect(sfxM);o.start(t0);o.stop(t0+du+.03)})
 }catch(e){}
}

let est={p:0,b:'logo'};
let W,H,D,calidad=1,nd=N,prog,malla,bg,buf={};const loc=new Map;
const OLA=`vec3 ola(vec3 v,float w,float t){if(w>1.5){v.y+=.09*sin(v.x*5.+t*1.1+v.z*3.)*sin(v.z*4.-t*.7)+.045*sin(v.x*11.-t*1.6);}else v.y+=w*.013*sin(v.x*13.-t*2.2)*(.65+.35*sin(t*.8+v.x*3.));return v;}
vec3 rot(vec3 v,vec2 y){float s=sin(y.x),o=cos(y.x);v=vec3(v.x*o+v.z*s,v.y,v.z*o-v.x*s);s=sin(y.y);o=cos(y.y);return vec3(v.x,v.y*o-v.z*s,v.y*s+v.z*o);}`;
const VS=`attribute vec3 a,b,ca,cb;attribute vec4 r;uniform float p,t,dpr,wa,wb,sz,h;uniform vec2 R,m,ya,yb,sol;uniform vec4 A,B;uniform float en;varying vec3 c;varying float al;${OLA}
void main(){float e=clamp(p*1.7-r.x*.45-(a.x+.6)*.2,0.,1.);e=e*e*(3.-2.*e);float k=sin(3.14159*e);
vec3 P=rot(ola(a,wa,t),ya)*A.z+vec3(A.xy,0.),Q=rot(ola(b,wb,t),yb)*B.z+vec3(B.xy,0.);
/* el viaje pasa por una onda de voz */
float u=r.y,g1=(r.z-.5)*(r.w-.5)*4.;float lado=step(860.,R.x),cx=mix(mix(A.x,B.x,.5),R.x*.2,lado*.8),an=mix(R.x*.95,min(R.x*.56,900.),lado);
vec3 O=vec3(cx+(u-.5)*an,mix(A.y,B.y,.5)+sin(u*15.-t*1.8)*R.y*.16*(.35+.65*sin(u*3.14159))+g1*R.y*.026,cos(u*11.+t)*130.+g1*60.);
float q=1.-e;vec3 v=P*q*q*q+O*3.*e*q+Q*e*e*e;
v+=k*(14.+22.*r.w)*vec3(sin(r.y*40.+t*1.3),cos(r.z*40.+t*1.1),sin(r.x*40.+t));
vec2 g=v.xy-m;float d=length(g),vu=en*k,z=exp(-d*d/mix(7000.,30000.,vu))*h;v.xy+=g/(d+1.)*z*mix(20.+70.*r.y,50.+170.*r.y,vu)+vec2(-g.y,g.x)/(d+1.)*z*vu*(60.+120.*r.w);v.z+=z*mix(120.,320.,vu)*r.z;
float s=1300./max(200.,1300.-v.z);gl_Position=vec4(v.xy*s/R*2.,0.,1.);gl_PointSize=dpr*sz*s*(.8+r.w*.8)*(1.+k*.35);
c=mix(ca,cb,e);float fa=mix(1.,smoothstep(0.,.05,p),sol.x),fb=mix(1.,1.-smoothstep(.93,.995,p),sol.y);al=max(min(fa,fb),min(1.,z*2.5))*mix(1.,.85,k);if(al<.01)gl_Position=vec4(9.);}`;
const FS=`precision mediump float;varying vec3 c;varying float al;void main(){float d=length(gl_PointCoord-.5),a=al*smoothstep(.5,.36,d);if(a<.01)discard;gl_FragColor=vec4(c*a,a);}`;
/* La pieza nítida se dibuja de una vez, calculando cada píxel: sin malla no hay triángulos que se puedan romper */
const MF=`precision highp float;varying vec2 u;uniform sampler2D T;uniform float p,e,h,w,t;uniform vec2 m,R,as,y;uniform vec4 A;
float H(vec2 q){vec3 a=fract(vec3(q.xyx)*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
void main(){vec2 s=u*R*.5;float a=sin(y.x),b=cos(y.x),c=sin(y.y),d=cos(y.y);vec3 X=vec3(b,a*c,-a*d),Y=vec3(0.,d,c);
vec2 ax=A.z*(1300.*X.xy+s*X.z),ay=A.z*(1300.*Y.xy+s*Y.z),q=1300.*(s-A.xy);float D=ax.x*ay.y-ax.y*ay.x;vec2 n=vec2(q.x*ay.y-q.y*ay.x,ax.x*q.y-ax.y*q.x)/D;
n.y-=w*.013*sin(n.x*13.-t*2.2)*(.65+.35*sin(t*.8+n.x*3.));vec2 uv=n/as+.5;vec4 o=texture2D(T,uv);vec2 bo=step(vec2(0.),uv)*step(uv,vec2(1.));float v=bo.x*bo.y;
float r=H(floor(n*300.)+500.)*.7+.3*H(floor(n*22.)+90.);
if(p<1.){float k=e<.5?r*.45+(n.x+.6)*.2-p*1.7:p*1.7-r*.45-1.2;v*=smoothstep(-.015,.015,k);}
if(h>.01){float l=length(s-m);v*=1.-h*smoothstep(0.,.5,exp(-l*l/5200.)-r*.55);}
gl_FragColor=o*v;}`;
const BV=`attribute vec2 a;varying vec2 u;void main(){u=a;gl_Position=vec4(a,0.,1.);}`,BF=`precision highp float;varying vec2 u;uniform vec3 i,o;uniform vec2 c;uniform float s;void main(){float d=length((u-c)*vec2(s,1.))*.62;float n=fract(sin(dot(gl_FragCoord.xy,vec2(12.9,78.2)))*43758.5)-.5;gl_FragColor=vec4(mix(i,o,smoothstep(0.,1.1,d))+n*.008,1.);}`;
const mk=(v,f)=>{const g=gl.createProgram();for(const[t,s]of[[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);if(!gl.getShaderParameter(h,gl.COMPILE_STATUS))console.error(gl.getShaderInfoLog(h));gl.attachShader(g,h)}gl.linkProgram(g);return g};
const U=(g,n)=>{let m=loc.get(g);m||loc.set(g,m={});return m[n]??=gl.getUniformLocation(g,n)};
const sb=d=>{const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,d,gl.STATIC_DRAW);return b};
if(gl){prog=mk(VS,FS);malla=mk(BV,MF);bg=mk(BV,BF);buf.r=sb(new Float32Array(N*4).map(rand));buf.q=sb(new Float32Array([-1,-1,3,-1,-1,3]));
 gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA)}
const at=(g,n,b,s)=>{const l=gl.getAttribLocation(g,n);gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,s,gl.FLOAT,false,0,0)},de=(g,a)=>a.forEach(n=>gl.disableVertexAttribArray(gl.getAttribLocation(g,n)));
const sube=k=>GB[k]??=F[k]&&{pos:sb(F[k].pos),col:sb(F[k].col)};
let techos={},res=null;
/* en reposo, a toda resolución; en pleno vuelo, la que el aparato pueda mover con fluidez */
const quieto=()=>est.p>=1&&est.b!=='onda';
function mide(){W=document.documentElement.clientWidth;H=innerHeight;techos={};D=Math.min(devicePixelRatio||1,2)*(quieto()?1:calidad);cv.width=W*D;cv.height=H*D}
addEventListener('resize',()=>mide());document.fonts?.ready.then(()=>techos={});

/* sitio y tamaño de cada forma, en píxeles desde el centro de la pantalla */
/* hasta dónde puede bajar la forma sin pisar el texto */
function techo(k){return techos[k]??=(()=>{if(k==='_f')return document.querySelector('#ficha h1')?.offsetTop||H*.5;const c=SEC[ORD.indexOf(k)]?.firstElementChild,e=c&&c.querySelector('.hueco,h1,h2');return e&&e.offsetTop?e.offsetTop:H*.55})()}
const PK=Object.fromEntries(P.map(p=>[p.k,p]));
function sitio(k,q=0){const m=W<=860,arr=H<640?66:76;let r;
 if(k==='onda')return[0,H*.2,W*(m?1.3:.95)];
 if(k==='logo'||k==='fin'){const f=techo(k)-arr-14;return[0,H/2-arr-f/2,Math.min(W*(m?.94:.8),f*2.75,1250)]}
 const g=k==='radio'?1.04:k==='ciutat'?(m?1.04:1.5):k==='mdemal'?1.04:k==='libro'?1.1:k==='elfos'?1.12:k==='phawna'||k==='empresa'?.78:k==='tutti'?.92:1;
 if(m){const f=(ficha?techo('_f'):techo(k))-arr-8;r=[0,H/2-arr-f/2,Math.min(W*.82*g,f*(k==='radio'?2.4:k==='ciutat'?1.5:k==='mdemal'?1.2:k==='libro'?1.4:1.02))]}
 else r=[W*.245,k==='mia'?0:-H*.01,Math.min(W*.42,(H-150)*.98)*(k==='mia'?1.16:g)];
 if(k==='ciutat'&&!m)r[2]=Math.min(r[2],W*.42);
 const p=PK[k];if(q<=0||!p?.v)return r;
 /* segunda parada: el logo pasa a encabezar el texto y deja sitio a las pantallas; el arte se aparta */
 let d;if(p.logo){const s=SEC[ORD.indexOf(k)],h=s.querySelector('.hueco'),t=h.offsetHeight,as=TEX[k]?TEX[k].a:[1,1],z=Math.min(t/as[1],W*.5);d=[h.offsetLeft+z*as[0]/2-W/2,H/2-h.offsetTop-t/2,z]}
 else if(k==='ciutat')d=r;
 else d=m?[-W*.17,r[1],r[2]*.66]:[W*.155,r[1],r[2]*.7];
 const e=sm(q),off=cl(scrollY-SEC[ORD.indexOf(k)].offsetTop,-H*.1,H*.1)*e;return[lerp(r[0],d[0],e),lerp(r[1],d[1],e)+off,lerp(r[2],d[2],e)]}
const mo={x:9e3,y:9e3,rx:0,ry:0,nx:0,ny:0,h:0,q:0,en:0};
/* también con el dedo: mientras desplazas, empujas las partículas */
for(const n of['touchstart','touchmove'])addEventListener(n,e=>{const c=e.touches[0];mo.x=c.clientX-W/2;mo.y=H/2-c.clientY;mo.en=1},{passive:true});
for(const n of['touchend','touchcancel'])addEventListener(n,()=>mo.en=0,{passive:true});
document.addEventListener('mouseleave',()=>mo.en=0);
addEventListener('pointermove',e=>{if(e.pointerType==='touch')return;mo.x=e.clientX-W/2;mo.y=H/2-e.clientY;mo.nx=e.clientX/W-.5;mo.ny=e.clientY/H-.5;mo.q=.55;mo.en=1;
 if(listaMia&&paso.pv){try{CARA.mira(cl((e.clientX-sitioMia.x)/(W*.35),-1,1),cl((e.clientY-sitioMia.y)/(H*.45),-1,1))}catch(_){}}},{passive:true});

/* ===== Recorrido: cada escena se anima entera, nunca se queda a medias ===== */
let ficha=null;est={a:'caos',b:'logo',p:0},arranca=false,ult=0,lento=0,lentos=0;
mide();
const j2='#0a4a48';
const meta=()=>{if(ficha)return ficha.k;let i=0;while(i<SEC.length-1&&SEC[i+1].offsetTop-scrollY<H*.55)i++;return ORD[i]};
function pinta(now){requestAnimationFrame(pinta);const d=(now-ult)/1000;ult=now;if(document.hidden)return;
 /* si el aparato va justo, se baja la resolución y no la fluidez */
 if(arranca&&d<.2){lento=lerp(lento,d,.06);if(lento>.027&&++lentos>50&&calidad*Math.min(devicePixelRatio||1,2)>.95){calidad*=.8;nd=Math.max(N*.45,nd*.75)|0;lentos=0;lento=.016;mide()}}
 paso(Math.min(.05,d),now/1000)}
function paso(dt,t){
 const M=meta();
 if(arranca){if(M!==est.b){if(est.p>=1){if(F[M]){if(est.b==='mia'&&listaMia){CARA.pausa(true);copiaMia()}est={a:est.b,b:M,p:0,qa:est.q||0,q:0}}else trae(M)}else if(M===est.a&&est.p<.45){est={a:est.b,b:est.a,p:1-est.p,qa:est.q||0,q:est.qa||0}}}
  if(est.p<1)est.p=quiet?1:Math.min(1,est.p+dt/DUR*(M!==est.b?2.2:1))}
 {const pv=!ficha&&PK[est.b]?.v&&est.p>=1&&M===est.b;est.es=pv?(est.es||0)+dt:0;est.q=cl((est.q||0)+(pv?(est.es>.45||quiet?dt/.9:0):-dt/.6));if(quiet)est.q=pv?1:0}
 if(res!==quieto()){res=quieto();mide()}
 const{a:ka,b:kb,p}=est,m=sm(cl(p*1.3-.15)),A=COL[ka]||COL[kb],B=COL[kb],LZ=c=>hex(c)[1]>.75,hondo=(LZ(A[0])&&LZ(B[0])?0:Math.sin(Math.PI*m)*.75),HN=hex(j2),mix=j=>hex(A[j]).map((v,i)=>lerp(lerp(v,hex(B[j])[i],m),HN[i]*(j?.7:1.3),hondo)),fuera=ficha?scrollY:0;
 if(paso.k!==M){paso.k=M;const i=ORD.indexOf(M);for(const j of[i+1,i-1])ORD[j]&&arranca&&est.a!=='caos'&&trae(ORD[j]);const sc={logo:'#inicio',libro:'#editorial',onda:'#laboratorio',fin:'#contacto'}[M]||(M==='mia'?'#inicio':'#proyectos');if(!ficha)document.querySelectorAll('header nav a').forEach(a=>a.getAttribute('href')===enl(sc)?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));for(const j of[i,i+1])SEC[j]?.querySelectorAll('img[data-src]').forEach(x=>{x.src=x.dataset.src;x.removeAttribute('data-src')});
  document.querySelectorAll('#dock a').forEach(a=>{const on=a.dataset.k===M;on?a.setAttribute('aria-current','true'):a.removeAttribute('aria-current');if(on)a.parentNode.scrollTo({left:a.offsetLeft-a.parentNode.clientWidth/2+a.clientWidth/2,behavior:'smooth'})});$('#dock').classList.toggle('on',!ficha&&P.some(q=>!q.solo&&q.k===M));}
 if(paso.tk!==M&&W<=860&&!ficha){paso.tk=M;SEC.forEach(e=>e.querySelector('.pan')?.style.setProperty('--te',techo(e.dataset.k)+'px'))}
 const cl1=(p>.52||est.a==='caos')&&M===kb?kb:'',cl2=est.q>.35?kb:'';if(paso.c!==cl1+'|'+cl2){paso.c=cl1+'|'+cl2;SEC.forEach(e=>{e.classList.toggle('ya',e.dataset.k===cl1);e.classList.toggle('fin',e.dataset.k===cl2)})}
 const ci=p<.1?(COL[ka]?ka:kb):p<.6?'logo':kb;if(paso.ci!==ci){paso.ci=ci;const s=document.documentElement.style;s.setProperty('--ink',COL[ci][2]);s.setProperty('--bg',COL[ci][1])}
 const y=scrollY,bj=ficha&&y>60&&(y>paso.y||(y===paso.y&&paso.bj));paso.y=y;if(paso.bj!==bj){paso.bj=bj;$('header').classList.toggle('fuera',!!bj)}
 mo.rx=lerp(mo.rx,mo.nx,.06);mo.ry=lerp(mo.ry,mo.ny,.06);mo.q-=dt;mo.h=lerp(mo.h,p<1?mo.en:mo.q>0&&kb!=='mia'?1:0,p<1?.15:.08);
 const sa=sitio(ka==='caos'?kb:ka,est.qa||0),sB=sitio(kb,est.q||0),gira=k=>k==='mia'||quiet?[0,0]:k==='onda'?[mo.rx*.25,.42]:[mo.rx*.42+Math.sin(t*.5)*(k==='logo'||k==='fin'?.03:.09),mo.ry*.3+Math.sin(t*.37)*.03],ol=k=>quiet?0:k==='onda'?2:k==='logo'||k==='fin'?1:0;
 const viva=listaMia&&kb==='mia'&&p>=1;if(!viva){paso.pv=false;paso.vn=0}else if(!paso.pv&&++paso.vn%12===0){paso.pv=pintado();if(paso.pv)console.info('MiaLab: robot en vivo')}
 if(vivo){vivo.style.opacity=viva&&paso.pv?1:viva?.01:0;vivo.style.visibility=viva?'visible':'hidden';$('#zona').style.display=viva?'block':'none';$('#ov').style.zIndex=viva?6:3;if(listaMia&&paso.mp!==viva){paso.mp=viva;CARA.pausa(!viva)}
  if(kb==='mia'){sitioMia={x:W/2+sB[0],y:H/2-sB[1]-fuera,s:sB[2]};const z=sB[2],c=`translate(${sitioMia.x-z*.47}px,${sitioMia.y-z*.4}px)`,e=$('#zona').style;if(paso.zt!==c){paso.zt=c;e.transform=c;e.width=z*.94+'px';e.height=z*.86+'px'}}}
 if(!gl)return;
 gl.viewport(0,0,cv.width,cv.height);gl.useProgram(bg);at(bg,'a',buf.q,2);gl.uniform3fv(U(bg,'i'),mix(0));gl.uniform3fv(U(bg,'o'),mix(1));gl.uniform2f(U(bg,'c'),lerp(sa[0],sB[0],m)/W*2,lerp(sa[1],sB[1],m)/H*2);gl.uniform1f(U(bg,'s'),W/H);gl.drawArrays(gl.TRIANGLES,0,3);de(bg,['a']);
 const fa=sube(ka),fb=sube(kb);
 if(fa&&fb&&(p<1||kb==='onda'||mo.h>.02)){gl.useProgram(prog);at(prog,'a',fa.pos,3);at(prog,'b',fb.pos,3);at(prog,'ca',fa.col,3);at(prog,'cb',fb.col,3);at(prog,'r',buf.r,4);const u=(n,v)=>gl.uniform1f(U(prog,n),v);
  u('p',p);u('t',t);u('dpr',D);u('wa',ol(ka));u('wb',ol(kb));u('h',mo.h);u('en',p<1?1:0);u('sz',(small?1.6:1.9)*cl(W/1400,.85,1.6));gl.uniform2f(U(prog,'R'),W,H);gl.uniform2f(U(prog,'m'),mo.x,mo.y);gl.uniform2fv(U(prog,'ya'),gira(ka));gl.uniform2fv(U(prog,'yb'),gira(kb));gl.uniform2f(U(prog,'sol'),ka==='onda'?0:1,kb==='onda'?0:1);
  gl.uniform4f(U(prog,'A'),sa[0],sa[1]+fuera,sa[2],0);gl.uniform4f(U(prog,'B'),sB[0],sB[1]+fuera,sB[2],0);gl.drawArrays(gl.POINTS,0,nd);de(prog,['a','b','ca','cb','r'])}
 const lam=(k,s,e)=>{const T=TEX[k];if(!T)return;gl.useProgram(malla);at(malla,'a',buf.q,2);gl.bindTexture(gl.TEXTURE_2D,T.t);const u=(n,v)=>gl.uniform1f(U(malla,n),v),y=s[1]+fuera,r=s[2]*.62+30;
  gl.enable(gl.SCISSOR_TEST);gl.scissor(Math.max(0,(W/2+s[0]-r)*D),Math.max(0,(H/2+y-r)*D),2*r*D,2*r*D);
  u('p',p);u('e',e);u('t',t%6283);u('w',ol(k));u('h',mo.h);gl.uniform2fv(U(malla,'as'),T.a);gl.uniform2f(U(malla,'R'),W,H);gl.uniform2f(U(malla,'m'),mo.x,mo.y);gl.uniform2fv(U(malla,'y'),gira(k));gl.uniform4f(U(malla,'A'),s[0],y,s[2],0);gl.drawArrays(gl.TRIANGLES,0,3);de(malla,['a']);gl.disable(gl.SCISSOR_TEST)};
 if(p<.5)lam(ka,sa,0);else if(!viva||!paso.pv)lam(kb,sB,1);
}
/* ===== Páginas: #proyectos y una ficha por proyecto (en el dominio serán /projects y /projects/nombre) ===== */
let volver=0;function motoCarga(){const s=document.createElement('script');s.src=A+'moto.js?v=40ef9d7a';document.body.append(s)}
/* En el dominio las direcciones son de verdad (/home, /projects, /projects/nombre); en la vista previa van con # */
const donde=()=>{const m=RUT&&location.pathname.match(/^\/projects(?:\/([a-z0-9-]+))?\/?$/);return m?(m[1]?'p-'+m[1]:'proyectos'):location.hash.slice(1)};
function ruta(){const h=donde(),p=h==='proyectos'?{k:'onda'}:h.startsWith('p-')&&P.find(q=>q.id===h.slice(2));
 document.documentElement.classList.toggle('lee',!!p);techos={};
 if(p){if(!ficha)volver=scrollY;ficha=p;$('#ficha').innerHTML=h==='proyectos'?pagProyectos():pagFicha(p);if(p.moto)motoCarga();$('#casa').hidden=true;$('#ficha').hidden=false;scrollTo(0,0);paso.k=0}
 else{const era=ficha;ficha=null;$('#casa').hidden=false;$('#ficha').hidden=true;paso.k=0;const el=h&&document.getElementById(h);if(el)scrollTo(0,el.offsetTop);else if(era)scrollTo(0,volver)}
 document.querySelectorAll('header nav a').forEach(a=>{const x=a.getAttribute('href'),on=x===enl('#'+h)||(x===enl('#proyectos')&&h.startsWith('p-')&&h!=='p-editorial')||(x===enl('#inicio')&&!h);on?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current')})}
if(!RUT)addEventListener('hashchange',ruta);else{
 addEventListener('popstate',()=>{ruta();cierra()});
 document.addEventListener('click',e=>{const a=e.target.closest('a[href]');if(!a||e.defaultPrevented||e.button||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||a.target||a.origin!==location.origin||!/^\/(home|projects(\/[a-z0-9-]+)?)$/.test(a.pathname))return;
  e.preventDefault();if(a.href!==location.href)history.pushState(null,'',a.href);if(a.pathname==='/home'&&!a.hash){ficha=null;volver=0;ruta();scrollTo(0,0)}else ruta();document.title=SEO(donde()).t;cierra()})}
if(!RUT)document.addEventListener('click',e=>{const a=e.target.closest('a[href^="#"]');if(a&&a.hash===location.hash){e.preventDefault();ruta()}});
$('#menu').onclick=()=>{const o=$('header').classList.toggle('abre');$('#menu').setAttribute('aria-expanded',o)};addEventListener('hashchange',cierra);function cierra(){$('header').classList.remove('abre');$('#menu').setAttribute('aria-expanded',false)}
(async()=>{
 const pos=new Float32Array(N*3),col=new Float32Array(N*3);for(let i=0;i<N;i++){const x=(rand()-.5)*1.5;pos.set([x,Math.sin(x*9)*.11+(rand()-.5)*(rand()-.5)*.5,(rand()-.5)*.5],i*3);col.set([.35,.85,.8],i*3)}F.caos={pos,col};
 ruta();est.b=meta();requestAnimationFrame(pinta);await trae(est.b);arranca=true;if(est.b==='logo')trae('mia');
 /* lo demás, en segundo plano y por orden, sin frenar la portada */
 await espera();await trae('mia');await espera();robot().catch(e=>console.warn('robot',e));for(const k of ORD){await espera();await trae(k)}})();
window.LAB={est:()=>({...est,M:meta(),listas:Object.keys(F).length,mia:listaMia,calidad,pon:0}),pon:p=>est.p=p};
}
