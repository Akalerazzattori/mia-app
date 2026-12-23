/*
  Aura de Mía · página de prueba (nebulosa fluida dirigida por emociones).
  Motor de fluido: derivado de «WebGL Fluid Simulation» de Pavel Dobryakov (MIT, 2017),
  ver LICENSE-WebGL-Fluid-Simulation-MIT.txt. Resto (director de emoción, aspecto nebulosa, UI): propio.
*/
'use strict';
/* v227: la app (mia.html) mete esta página dentro de un marco y le habla con postMessage (apariencia «Aura galáctica»).
   Con #incrustada se esconde todo el panel de pruebas; sin ella (aura/index.html a secas) es la página de prueba de siempre. */
const EMB = location.hash==='#incrustada' && window.parent!==window;
let PAUSA=false, DURAPP=0;
if (EMB) document.documentElement.classList.add('emb');
const canvas = document.getElementById('c');
const MANUAL = /[?&]manual=1/.test(location.search);
const isMobile = /Android|webOS|iPhone|iPad|iPod/i.test(navigator.userAgent) || (navigator.platform==='MacIntel' && navigator.maxTouchPoints>1);

/* ---------------- WebGL ---------------- */
const gl = canvas.getContext('webgl2', {alpha:false, depth:false, stencil:false, antialias:false, preserveDrawingBuffer:MANUAL, powerPreference:'high-performance'});
if (!gl) { document.getElementById('hud').textContent = 'Este navegador no tiene WebGL2.'; try{ if(EMB) window.parent.postMessage({aura:1,k:'sin'},location.origin); }catch(_){} throw new Error('no webgl2'); }
gl.getExtension('EXT_color_buffer_float');
gl.getExtension('EXT_color_buffer_half_float');
const HALF = gl.HALF_FLOAT;
function supportRT(ifmt, fmt, type){ type=type||HALF;
  const t=gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D,t);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
  gl.texImage2D(gl.TEXTURE_2D,0,ifmt,4,4,0,fmt,type,null);
  const f=gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER,f); gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);
  const ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE;
  gl.deleteFramebuffer(f); gl.deleteTexture(t); return ok;
}
function fmt(ifmt, f, fallback){ return supportRT(ifmt,f) ? {internalFormat:ifmt, format:f} : fallback(); }
const fRGBA = {internalFormat:gl.RGBA16F, format:gl.RGBA};
const fRG = fmt(gl.RG16F, gl.RG, ()=>fRGBA);
const fR  = fmt(gl.R16F, gl.RED, ()=>fRG);
// Formato compacto de 4 bytes: probado y descartado por defecto (ensucia el color con ruido); solo con ?dyefmt=packed
const PACK = /[?&]dyefmt=packed/.test(location.search) && supportRT(gl.R11F_G11F_B10F, gl.RGB, gl.UNSIGNED_INT_10F_11F_11F_REV);
const fDye = PACK ? {internalFormat:gl.R11F_G11F_B10F, format:gl.RGB, type:gl.UNSIGNED_INT_10F_11F_11F_REV, bytes:4} : fRGBA;
if (!supportRT(gl.RGBA16F, gl.RGBA)) { document.getElementById('hud').textContent='Este aparato no puede dibujar en texturas de 16 bits.'; try{ if(EMB) window.parent.postMessage({aura:1,k:'sin'},location.origin); }catch(_){} throw new Error('no half float'); }

function compile(type, src){ const s=gl.createShader(type); gl.shaderSource(s,src); gl.compileShader(s); if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s), src.slice(0,80)); return s; }
class Program{
  constructor(vs, fs, defs){ this.p=gl.createProgram(); gl.attachShader(this.p,vs); gl.attachShader(this.p,compile(gl.FRAGMENT_SHADER,(defs||'')+fs)); gl.bindAttribLocation(this.p,0,'aPosition'); gl.linkProgram(this.p);
    if(!gl.getProgramParameter(this.p,gl.LINK_STATUS)) console.error(gl.getProgramInfoLog(this.p));
    this.u={}; const n=gl.getProgramParameter(this.p,gl.ACTIVE_UNIFORMS); for(let i=0;i<n;i++){const nm=gl.getActiveUniform(this.p,i).name; this.u[nm]=gl.getUniformLocation(this.p,nm);} }
  bind(){ gl.useProgram(this.p); }
}
const VS = compile(gl.VERTEX_SHADER, `
  precision highp float; attribute vec2 aPosition; varying vec2 vUv,vL,vR,vT,vB; uniform vec2 texelSize;
  void main(){ vUv=aPosition*.5+.5; vL=vUv-vec2(texelSize.x,0.); vR=vUv+vec2(texelSize.x,0.); vT=vUv+vec2(0.,texelSize.y); vB=vUv-vec2(0.,texelSize.y); gl_Position=vec4(aPosition,0.,1.); }`);
const HDR = 'precision highp float; precision highp sampler2D; varying vec2 vUv,vL,vR,vT,vB;\n';
const NOISE = `
float hash21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
vec2 hash22(vec2 p){ float n=hash21(p); return vec2(n, hash21(p+n*91.7)); }
float vnoise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(hash21(i),hash21(i+vec2(1,0)),f.x), mix(hash21(i+vec2(0,1)),hash21(i+vec2(1,1)),f.x), f.y); }
float fbm(vec2 p){ float s=0., a=.5; for(int i=0;i<4;i++){ s+=a*vnoise(p); p=p*2.03+vec2(17.1,9.7); a*=.5; } return s; }
float ridged(vec2 p){ float s=0., a=.55; for(int i=0;i<4;i++){ float n=1.-abs(vnoise(p)*2.-1.); s+=a*n*n; p=p*2.1+vec2(5.3,1.7); a*=.5; } return s; }
`;

/* --- pasos del fluido (de Pavel Dobryakov, MIT) --- */
const P = {};
P.copy = new Program(VS, HDR+`uniform sampler2D uTexture; void main(){ gl_FragColor=texture2D(uTexture,vUv); }`);
P.clear = new Program(VS, HDR+`uniform sampler2D uTexture; uniform float value; void main(){ gl_FragColor=value*texture2D(uTexture,vUv); }`);
P.div = new Program(VS, HDR+`uniform sampler2D uVelocity; void main(){
  float L=texture2D(uVelocity,vL).x, R=texture2D(uVelocity,vR).x, T=texture2D(uVelocity,vT).y, B=texture2D(uVelocity,vB).y;
  vec2 C=texture2D(uVelocity,vUv).xy; if(vL.x<0.)L=-C.x; if(vR.x>1.)R=-C.x; if(vT.y>1.)T=-C.y; if(vB.y<0.)B=-C.y;
  gl_FragColor=vec4(.5*(R-L+T-B),0.,0.,1.); }`);
P.curl = new Program(VS, HDR+`uniform sampler2D uVelocity; void main(){
  float L=texture2D(uVelocity,vL).y, R=texture2D(uVelocity,vR).y, T=texture2D(uVelocity,vT).x, B=texture2D(uVelocity,vB).x;
  gl_FragColor=vec4(.5*(R-L-T+B),0.,0.,1.); }`);
P.vort = new Program(VS, HDR+`uniform sampler2D uVelocity,uCurl; uniform float curl,dt; void main(){
  float L=texture2D(uCurl,vL).x,R=texture2D(uCurl,vR).x,T=texture2D(uCurl,vT).x,B=texture2D(uCurl,vB).x,C=texture2D(uCurl,vUv).x;
  vec2 f=.5*vec2(abs(T)-abs(B),abs(R)-abs(L)); f/=length(f)+.0001; f*=curl*C; f.y*=-1.;
  vec2 v=texture2D(uVelocity,vUv).xy+f*dt; v=clamp(v,-1000.,1000.); gl_FragColor=vec4(v,0.,1.); }`);
P.press = new Program(VS, HDR+`uniform sampler2D uPressure,uDivergence; void main(){
  float L=texture2D(uPressure,vL).x,R=texture2D(uPressure,vR).x,T=texture2D(uPressure,vT).x,B=texture2D(uPressure,vB).x;
  gl_FragColor=vec4((L+R+B+T-texture2D(uDivergence,vUv).x)*.25,0.,0.,1.); }`);
P.grad = new Program(VS, HDR+`uniform sampler2D uPressure,uVelocity; void main(){
  float L=texture2D(uPressure,vL).x,R=texture2D(uPressure,vR).x,T=texture2D(uPressure,vT).x,B=texture2D(uPressure,vB).x;
  vec2 v=texture2D(uVelocity,vUv).xy-vec2(R-L,T-B); gl_FragColor=vec4(v,0.,1.); }`);
P.adv = new Program(VS, HDR+`uniform sampler2D uVelocity,uSource; uniform vec2 texelSize; uniform float dt,dissipation,satK,tintK; uniform vec3 tint; void main(){
  vec2 coord=vUv-dt*texture2D(uVelocity,vUv).xy*texelSize; vec4 r=texture2D(uSource,coord); float dens=max(r.r,max(r.g,r.b)); if(tintK>0.) r.rgb=mix(r.rgb,tint*dens,clamp(tintK*dt,0.,1.)); // el humo viejo se va tiñendo del color de ahora: cambia toda la nube, no se ensucia
  gl_FragColor=r/(1.+dissipation*dt*(1.+satK*dens*dens)); }`);
P.velSplat = new Program(VS, HDR+`uniform sampler2D uTarget; uniform float aspectRatio,radius; uniform vec3 color; uniform vec2 point; void main(){
  vec2 p=vUv-point; p.x*=aspectRatio; gl_FragColor=vec4(texture2D(uTarget,vUv).xyz+exp(-dot(p,p)/radius)*color,1.); }`);

/* --- piezas propias --- */
// Tinta alargada y con filamentos (en vez de manchas redondas)
P.dyeSplat = new Program(VS, HDR+NOISE+`uniform sampler2D uTarget; uniform float aspectRatio,radius,elong,filament,seed; uniform vec3 color; uniform vec2 point,dir; void main(){
  vec2 p=vUv-point; p.x*=aspectRatio;
  float al=dot(p,dir), pe=dot(p,vec2(-dir.y,dir.x));
  float g=exp(-((al*al)/(elong*elong)+pe*pe)/radius);
  vec2 q=vec2(vUv.x*aspectRatio,vUv.y)*22.+seed;
  // estrías a lo largo de la dirección del chorro
  vec2 qa=vec2(dot(q,dir)*.35, dot(q,vec2(-dir.y,dir.x))*1.6);
  float n=ridged(qa+seed);
  float m=mix(1., smoothstep(.15,.95,n)*1.7, filament);
  gl_FragColor=vec4(texture2D(uTarget,vUv).rgb+g*m*color,1.); }`);
// Viento ambiental (rizo de ruido), «escuchar» (se vuelve hacia ti) y pulso de «recibido»
P.flow = new Program(VS, HDR+NOISE+`uniform sampler2D uVelocity; uniform float dt,time,strength,freq,aspect; uniform vec2 drift,center; uniform vec3 ring[6];
 void main(){
  vec2 p=vec2(vUv.x*aspect,vUv.y)*freq; float e=.03, t=time*.11;
  float a=fbm(p+vec2(0.,e)+t)-fbm(p-vec2(0.,e)+t);
  float b=fbm(p+vec2(e,0.)-t*.7)-fbm(p-vec2(e,0.)-t*.7);
  vec2 cu=vec2(a,-b)/(2.*e);
  vec2 v=texture2D(uVelocity,vUv).xy+(cu*strength+drift)*dt;
  vec2 d=vUv-center; d.x*=aspect; float r=length(d); vec2 dir=d/(r+1e-4);
  for(int i=0;i<6;i++){ float R=ring[i].x, A=ring[i].y; if(A>.001){ float q=r-R; v+=dir*exp(-q*q*160.)*A*ring[i].z*170.*dt; } }
  gl_FragColor=vec4(v,0.,1.); }`);
// Brillo (bloom)
P.bPre = new Program(VS, HDR+`uniform sampler2D uTexture; uniform vec3 curve; uniform float threshold; void main(){
  vec3 c=texture2D(uTexture,vUv).rgb; float br=max(c.r,max(c.g,c.b)); float rq=clamp(br-curve.x,0.,curve.y); rq=curve.z*rq*rq;
  c*=max(rq,br-threshold)/max(br,.0001); gl_FragColor=vec4(c,0.); }`);
P.bBlur = new Program(VS, HDR+`uniform sampler2D uTexture; void main(){ vec4 s=texture2D(uTexture,vL)+texture2D(uTexture,vR)+texture2D(uTexture,vT)+texture2D(uTexture,vB); gl_FragColor=s*.25; }`);
P.bFinal = new Program(VS, HDR+`uniform sampler2D uTexture; uniform float intensity; void main(){ vec4 s=texture2D(uTexture,vL)+texture2D(uTexture,vR)+texture2D(uTexture,vT)+texture2D(uTexture,vB); gl_FragColor=s*.25*intensity; }`);

// Fuente continua: la tinta nace de un campo de ruido filamentoso que se desplaza despacio (sin chorros ni disparos)
P.src = new Program(VS, HDR+NOISE+`uniform sampler2D uTarget; uniform float aspect,t,dt,amount,spread,voice,listen,wob; uniform vec3 cD,cS,cA; uniform vec2 center;
 void main(){
  vec2 ua=vec2(vUv.x*aspect,vUv.y);
  float z=fbm(ua*1.05+vec2(t*1.1,-t*.8)+3.7), z2=fbm(ua*1.5+vec2(-t*.9,t)+11.3);
  vec3 col=mix(cD,cS,smoothstep(.38,.66,z)); col=mix(col,cA,smoothstep(.6,.8,z2)*.75);
  vec2 w=ua*2.1+vec2(fbm(ua*1.4+t*1.6)*1.5, fbm(ua*1.4+5.+t*1.8)*1.5)+vec2(t*1.5,t*.8);
  float m=ridged(w); m=smoothstep(.34,.98,m); m*=.55+.45*fbm(ua*.8-t*.6+9.);
  vec2 d=vUv-center; d.x*=aspect; float r=length(d);
  float env=mix(.22,1.,exp(-r*r/(2.*spread*spread)));
  float a=amount*m*env*(1.+voice*1.1+listen*.45+.12*sin(wob));
  gl_FragColor=vec4(texture2D(uTarget,vUv).rgb+col*a*dt,1.); }`);
// Partículas arrastradas por el propio fluido
P.pUpd = new Program(VS, HDR+NOISE+`uniform sampler2D uState,uVel; uniform vec2 velTexel,drift; uniform float dt,seed;
 void main(){ vec4 s=texture2D(uState,vUv); vec2 p=s.xy; float age=s.z+dt, life=s.w;
  vec2 v=texture2D(uVel,p).xy*velTexel; vec2 j=hash22(vUv*77.7+seed)-.5;
  p+=(v+drift+j*.006)*dt;
  if(age>life||p.x<0.||p.x>1.||p.y<0.||p.y>1.){ p=hash22(vUv*91.7+seed); age=0.; life=3.5+hash21(vUv*13.1+seed)*8.; }
  gl_FragColor=vec4(p,age,life); }`);
const PVS = compile(gl.VERTEX_SHADER, `#version 300 es
 precision highp float; uniform sampler2D uState; uniform float N,pxScale,sizeMul;
 out float vA; out float vH; out vec2 vP;
 void main(){ int id=gl_VertexID; ivec2 ij=ivec2(id%int(N),id/int(N)); vec4 s=texelFetch(uState,ij,0);
  float life=s.w, age=s.z; vA=smoothstep(0.,.14*life,age)*smoothstep(life,life*.78,age);
  float h=fract(sin(float(id)*12.9898)*43758.5453); vH=h; vP=s.xy;
  gl_PointSize=(1.0+2.4*h*h*h+(h>.985?2.5:0.))*pxScale*sizeMul; gl_Position=vec4(s.xy*2.-1.,0.,1.); }`);
const PFS = compile(gl.FRAGMENT_SHADER, `#version 300 es
 precision highp float; uniform sampler2D uDye; uniform float time,bright,twk; in float vA; in float vH; in vec2 vP; out vec4 o;
 void main(){ vec3 dc=texture(uDye,vP).rgb; float dens=max(dc.r,max(dc.g,dc.b));
  vec3 tint=mix(normalize(dc+vec3(.02)),vec3(1.),.35);
  float tw=.6+.4*sin(time*twk*(.6+vH*1.4)+vH*40.);
  float k=(.07+smoothstep(.015,.5,dens)*1.15)*vA*tw*bright;
  vec2 q=gl_PointCoord-.5; float d=dot(q,q)*4.; float a=exp(-d*3.2);
  o=vec4(tint*k*a,1.); }`);
const PP = (()=>{ const p=gl.createProgram(); gl.attachShader(p,PVS); gl.attachShader(p,PFS); gl.linkProgram(p); if(!gl.getProgramParameter(p,gl.LINK_STATUS)) console.error(gl.getProgramInfoLog(p));
  const u={}; const n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS); for(let i=0;i<n;i++){const nm=gl.getActiveUniform(p,i).name; u[nm]=gl.getUniformLocation(p,nm);} return {p,u}; })();

// Pantalla final: nebulosa (relieve, polvo, borde de luz), cielo con profundidad y ondas de agua dentro de la propia nube
P.display = new Program(VS, HDR+NOISE+`
uniform sampler2D uTexture,uBloom; uniform vec2 texelSize; uniform float aspect,time;
uniform float exposure,sat,contrast,rim,dust,haze,stars,twinkle,hasBloom; uniform vec3 ring[6];
uniform vec3 colDom,colSec,colAcc; uniform vec2 center; uniform float glow;
vec3 starLayer(vec2 ua,float scale,float thr,float size,float twk,float drift){
  vec2 g=(ua+vec2(time*drift,0.))*scale; vec2 id=floor(g); vec2 h=.28+.44*hash22(id); float on=step(thr,hash21(id+4.4)); vec2 f=fract(g)-h; float d2=dot(f,f);
  float tw=.8+.2*sin(time*twk*(.5+h.x)+h.y*40.);
  return on*exp(-d2/size)*tw*mix(vec3(.8,.88,1.),vec3(1.,.92,.82),h.y); }
void main(){
  vec2 uv=vUv; vec2 ua=vec2(uv.x*aspect,uv.y);
  // ondas de agua: escuchar (hacia dentro), hablar (hacia fuera) y «recibido» (frente de onda); deforman la propia nube
  vec2 dd=uv-center; dd.x*=aspect; float r=length(dd); vec2 dir=dd/(r+1e-4);
  float wv=0.; for(int i=0;i<6;i++){ float R=ring[i].x, A=ring[i].y; if(A>.001){ float q=r-R; wv+=A*exp(-q*q*260.)*sin(q*95.); } }
  vec2 off=dir*wv*.03; off.x/=aspect;
  vec2 uw=uv+off;
  vec3 c=texture2D(uTexture,uw).rgb;
  float lum=dot(c,vec3(.299,.587,.114));
  float lL=length(texture2D(uTexture,vL+off).rgb), lR=length(texture2D(uTexture,vR+off).rgb), lT=length(texture2D(uTexture,vT+off).rgb), lB=length(texture2D(uTexture,vB+off).rgb);
  vec2 gr=vec2(lR-lL,lT-lB); float edge=clamp(length(gr)*6.,0.,1.);
  vec3 n=normalize(vec3(gr*5.,.25)); float spec=pow(clamp(dot(n,normalize(vec3(-.4,.5,.75))),0.,1.),6.);
  c*=.8+.35*clamp(dot(n,vec3(0.,0.,1.)),0.,1.);
  c+=c*edge*rim*1.0+spec*lum*rim*.4*mix(vec3(1.),colDom,.4);
  float dn=fbm(ua*2.2+vec2(time*.010,-time*.007)); float dm=smoothstep(.38,.8,dn);
  c*=1.-dust*.7*dm;
  c=mix(vec3(dot(c,vec3(.299,.587,.114))),c,sat);
  c=max((c-.08)*contrast+.08,0.)*exposure;
  float l0=dot(c,vec3(.299,.587,.114)); float lt=1.-exp(-l0*1.15); c*=lt/max(l0,1e-4);
  c+=pow(lt,3.)*.35*mix(vec3(1.,.93,.84),colSec,.3);
  c*=1.+clamp(wv*.9,-.07,.12); c+=mix(colSec,vec3(1.),.4)*max(wv,0.)*.05*(.3+lum); // el agua vibra: luz en las crestas
  float bgn=fbm(ua*1.5+time*.008);
  vec3 bg=vec3(.004,.005,.012)+colDom*(.010+haze*.09)*bgn*bgn;
  c+=bg*(1.-clamp(lum*2.,0.,1.));
  if(stars>.5){ float hide=(1.-clamp(lum*1.8,0.,1.))*(1.-dust*dm*.8);
    vec3 st=starLayer(ua,90.,.965,.0008,1.0*twinkle,.0010)*.32+starLayer(ua,38.,.982,.0022,.7*twinkle,.0030)*.5;
    c+=st*hide; }
  { vec2 gw=vec2(uw.x*aspect,uw.y); float hu=fbm(gw*5.+vec2(time*.05,-time*.08)); vec2 gd=(uw-center)*vec2(aspect,1.)+(hu-.5)*.05; float g2=dot(gd,gd);
    float gl=glow*(exp(-g2*210.)*.75+exp(-g2*34.)*.30)*(.3+1.3*hu)*(.35+1.1*clamp(lum*1.6,0.,1.)); c+=mix(colDom,vec3(1.,.95,.88),.35*exp(-g2*300.)+.12)*gl; }
  vec3 bl=texture2D(uBloom,uw).rgb*hasBloom; bl=1.-exp(-bl*1.1); c+=bl*.8;
  c*=1.-.5*smoothstep(.55,1.25,length((uv-.5)*vec2(aspect*.8,1.2)));
  c+=(hash21(uv*vec2(1731.,911.)+time)-.5)/220.;
  gl_FragColor=vec4(pow(max(c,0.),vec3(.8)),1.); }`);

/* ---------------- Texturas ---------------- */
let quadBuf; const blit = (()=>{ quadBuf=gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER,quadBuf); gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,-1,1,1,1,1,-1]),gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array([0,1,2,0,2,3]),gl.STATIC_DRAW);
  gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0); gl.enableVertexAttribArray(0);
  return (t)=>{ if(!t){gl.viewport(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight);gl.bindFramebuffer(gl.FRAMEBUFFER,null);} else {gl.viewport(0,0,t.width,t.height);gl.bindFramebuffer(gl.FRAMEBUFFER,t.fbo);} gl.drawElements(gl.TRIANGLES,6,gl.UNSIGNED_SHORT,0); }; })();
function createFBO(w,h,f,filter,type){ type=type||f.type||HALF; gl.activeTexture(gl.TEXTURE0); const tex=gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D,tex);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,filter);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,filter);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  gl.texImage2D(gl.TEXTURE_2D,0,f.internalFormat,w,h,0,f.format,type,null);
  const fbo=gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER,fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,0); gl.viewport(0,0,w,h); gl.clear(gl.COLOR_BUFFER_BIT);
  return {tex,fbo,width:w,height:h,texelSizeX:1/w,texelSizeY:1/h,bytes:w*h*(f.bytes?f.bytes:(type===gl.FLOAT?16:(f===fRGBA?8:f===fRG?4:2))),attach(id){gl.activeTexture(gl.TEXTURE0+id);gl.bindTexture(gl.TEXTURE_2D,tex);return id;},free(){gl.deleteTexture(tex);gl.deleteFramebuffer(fbo);}}; }
function createDouble(w,h,f,filter){ let a=createFBO(w,h,f,filter), b=createFBO(w,h,f,filter);
  return {width:w,height:h,texelSizeX:a.texelSizeX,texelSizeY:a.texelSizeY,get read(){return a;},set read(v){a=v;},get write(){return b;},set write(v){b=v;},swap(){const t=a;a=b;b=t;},free(){a.free();b.free();},get bytes(){return a.bytes*2;}}; }
function resDim(r){ let ar=gl.drawingBufferWidth/gl.drawingBufferHeight; if(ar<1)ar=1/ar; const mn=Math.round(r), mx=Math.round(r*ar); return gl.drawingBufferWidth>gl.drawingBufferHeight?{width:mx,height:mn}:{width:mn,height:mx}; }

/* ---------------- Calidad adaptable ---------------- */
// «Como una foto más grande o más pequeña»: la misma nube a distinta resolución
const LEVELS = [
  {sim:128,dye:1024,bloom:256,bi:6,iter:20,scale:1.00,bl:true,pn:112},
  {sim:112,dye:768, bloom:192,bi:5,iter:16,scale:.85, bl:true,pn:96},
  {sim:96, dye:512, bloom:160,bi:5,iter:14,scale:.70, bl:true,pn:80},
  {sim:64, dye:384, bloom:128,bi:4,iter:10,scale:.58, bl:true,pn:64},
  {sim:48, dye:256, bloom:0,  bi:0,iter:8, scale:.48, bl:false,pn:32}];
let level = 2, startLevel = level, qMode='auto';
let dye, vel, divg, curlT, pres, bloomT, bloomFB=[]; let pState=null, pN=0; const FLOATRT=(()=>{ const t=gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D,t); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST); gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA32F,4,4,0,gl.RGBA,gl.FLOAT,null); const f=gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER,f); gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0); const ok=gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE; gl.deleteFramebuffer(f); gl.deleteTexture(t); return ok; })();
function freeAll(){ [dye,vel,divg,curlT,pres,bloomT,pState,...bloomFB].forEach(o=>o&&o.free&&o.free()); bloomFB=[]; pState=null; }
function sizeCanvas(){ const L=LEVELS[level]; const dpr=Math.min(window.devicePixelRatio||1,2); const w=Math.max(2,Math.round(canvas.clientWidth*dpr*L.scale)), h=Math.max(2,Math.round(canvas.clientHeight*dpr*L.scale));
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;return true;} return false; }
function initFB(){
  freeAll(); const L=LEVELS[level]; const s=resDim(L.sim), d=resDim(L.dye);
  dye=createDouble(d.width,d.height,fDye,gl.LINEAR); vel=createDouble(s.width,s.height,fRG,gl.LINEAR);
  divg=createFBO(s.width,s.height,fR,gl.NEAREST); curlT=createFBO(s.width,s.height,fR,gl.NEAREST); pres=createDouble(s.width,s.height,fR,gl.NEAREST);
  if(FLOATRT){ pN=L.pn; pState=createFBO(pN,pN,{internalFormat:gl.RGBA32F,format:gl.RGBA},gl.NEAREST,gl.FLOAT); const d=new Float32Array(pN*pN*4); for(let i=0;i<pN*pN;i++){ const life=3.5+Math.random()*8; d[i*4]=Math.random(); d[i*4+1]=Math.random(); d[i*4+2]=Math.random()*life; d[i*4+3]=life; } gl.bindTexture(gl.TEXTURE_2D,pState.tex); gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA32F,pN,pN,0,gl.RGBA,gl.FLOAT,d); pState.double=createFBO(pN,pN,{internalFormat:gl.RGBA32F,format:gl.RGBA},gl.NEAREST,gl.FLOAT); const o=pState.free; pState.free=function(){ o(); pState.double.free(); }; }
  if(L.bl){ const b=resDim(L.bloom); bloomT=createFBO(b.width,b.height,fDye,gl.LINEAR); for(let i=0;i<L.bi;i++){const w=b.width>>(i+1),h=b.height>>(i+1); if(w<2||h<2)break; bloomFB.push(createFBO(w,h,fDye,gl.LINEAR));} }
}
function memMB(){ let b=dye.bytes+vel.bytes+divg.bytes+curlT.bytes+pres.bytes+(bloomT?bloomT.bytes:0)+(pState?pState.bytes*2:0); bloomFB.forEach(f=>b+=f.bytes); return b/1048576; }

/* ---------------- Perfil emocional (16 valores) ---------------- */
const KEYS = [
 ['alegria','Alegría',0,1],['carino','Cariño',0,1],['miedo','Miedo',0,1],['sorpresa','Sorpresa',0,1],
 ['tristeza','Tristeza',0,1],['rechazo','Rechazo',0,1],['enfado','Enfado',0,1],['curiosidad','Curiosidad',0,1],
 ['valencia','Valencia (−/+)',-1,1],['activacion','Activación',0,1],['dominio','Dominio',0,1],['cercania','Cercanía',0,1],
 ['gravedad','Gravedad',0,1],['certeza','Certeza',0,1],['urgencia','Urgencia',0,1],['novedad','Novedad',0,1]];
const KI = {}; KEYS.forEach((k,i)=>KI[k[0]]=i);
const PRESETS = {
 'reposo':[.15,.25,0,0,0,0,0,.1,.3,.25,.5,.4,.5,.6,0,0],
 'contenta':[.7,.4,0,0,0,0,0,.2,.7,.5,.6,.5,.2,.7,.1,.1],
 'riendo':[.95,.3,0,.2,0,0,0,.1,.9,.8,.6,.4,0,.7,.2,.3],
 'escuchando':[.1,.3,0,0,0,0,0,.6,.3,.35,.4,.7,.5,.5,0,.2],
 'pensando':[0,.1,0,0,0,0,0,.6,0,.3,.5,.2,.6,.3,0,.2],
 'triste':[0,.3,0,0,.85,0,0,0,-.7,.15,.2,.5,.9,.4,0,0],
 'llorando':[0,.2,.1,0,1,0,0,0,-.9,.35,.1,.6,1,.3,.1,0],
 'enfadada':[0,0,0,0,.1,.2,.95,0,-.7,.9,.9,.2,.7,.9,.7,0],
 'sorprendida':[.2,0,.1,.95,0,0,0,.4,.3,.8,.4,.3,.3,.3,.4,1],
 'asustada':[0,0,.95,.3,.2,0,0,0,-.8,.9,.1,.2,.8,.2,.8,.5],
 'pícara':[.5,.2,0,.1,0,0,0,.6,.5,.6,.6,.5,.1,.7,.2,.4],
 'enamorada':[.5,1,0,0,0,0,0,.2,.9,.5,.5,1,.3,.7,.1,.1],
 'cansada':[0,.2,0,0,.4,0,0,0,-.2,.08,.2,.4,.6,.4,0,0],
 'dormida':[0,.15,0,0,.1,0,0,0,.1,.03,.2,.5,.5,.5,0,0],
 'curiosa':[.2,.1,0,.2,0,0,0,.95,.5,.6,.5,.4,.3,.4,.2,.7],
 'cantando':[.8,.5,0,0,0,0,0,.2,.8,.6,.6,.6,.1,.8,.1,.2],
 'reojo':[0,0,.1,0,0,.5,.1,.5,-.2,.3,.5,.2,.5,.3,0,.1],
 'habla':[.3,.3,0,0,0,0,0,.2,.4,.5,.6,.5,.4,.7,.1,.1]};
const ANCHOR = ['#ffd814','#ff5c8a','#8a5cff','#7fd4ff','#2f6bff','#9bb83a','#ff3a1c','#3dffc0'].map(h=>[parseInt(h.slice(1,3),16)/255,parseInt(h.slice(3,5),16)/255,parseInt(h.slice(5,7),16)/255]);
const WARM = [[1,.63,.24],[.91,.31,.54],[.18,.72,.79]]; // ámbar, rosa, turquesa (por defecto, cálido)
let target = PRESETS.reposo.slice(), cur = PRESETS.reposo.slice();
function rgb2hsv(r,g,b){const mx=Math.max(r,g,b),mn=Math.min(r,g,b),d=mx-mn;let h=0;if(d){if(mx===r)h=((g-b)/d)%6;else if(mx===g)h=(b-r)/d+2;else h=(r-g)/d+4;h/=6;if(h<0)h+=1;}return[h,mx?d/mx:0,mx];}
function hsv2rgb(h,s,v){h=((h%1)+1)%1;const i=Math.floor(h*6),f=h*6-i,p=v*(1-s),q=v*(1-f*s),t=v*(1-(1-f)*s);return[[v,t,p],[q,v,p],[p,v,t],[p,q,v],[t,p,v],[v,p,q]][i%6];}
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
let pal = {dom:WARM[0],sec:WARM[1],acc:WARM[2]};
// de un color a otro por la rueda de color (si se mezclan en línea recta, turquesa→rosa pasa por un blanco sucio)
function viaje(a,b,k){ const p=rgb2hsv(...a), q=rgb2hsv(...b); let d=q[0]-p[0]; if(d>.5)d-=1; if(d<-.5)d+=1; return hsv2rgb(p[0]+d*k,p[1]+(q[1]-p[1])*k,p[2]+(q[2]-p[2])*k); }
function updatePalette(E){
  const w=[]; let sum=0; for(let i=0;i<8;i++){const v=Math.pow(Math.max(0,E[i]),1.15); w.push(v); sum+=v;}
  const warm=Math.max(0,.85-sum); const items=[]; for(let i=0;i<8;i++) if(w[i]>.02) items.push([w[i],ANCHOR[i]]);
  items.sort((a,b)=>b[0]-a[0]);
  let dom,sec; const tw=items.length? items[0][0]:0;
  if(warm>tw*1.5||!items.length){ dom=WARM[0]; sec=items.length?items[0][1]:WARM[1]; } else { dom=items[0][1]; sec=items.length>1&&items[1][0]>.12? items[1][1] : (E[KI.valencia]>=0?WARM[1]:ANCHOR[4]); }
  const hv=rgb2hsv(dom[0],dom[1],dom[2]); const strong=items.length&&items[0][0]>.7; const acc=strong?hsv2rgb(hv[0]+.07,.85,.75):hsv2rgb(hv[0]+.5-.04,.7,.8); // complementario, pequeño
  if(S.q>.02&&S.emoSim){ const c=ANCHOR[KI[S.emoSim]]; if(c){ dom=c; } }
  if(typeof MIA!=='undefined'&&MIA.calma){ dom=[.36,.74,.7]; sec=[.45,.6,.9]; }
  const k=.12; pal.dom=viaje(pal.dom,dom,k); pal.sec=viaje(pal.sec,sec,k); pal.acc=viaje(pal.acc,acc,k);
}

/* ---------------- Director: del perfil a la nube ---------------- */
const S = {srcT:Math.random()*50, wob:0, listen:0, speaking:0, fondo:.42, pulseR:2, pulseA:0, voice:0, ang:Math.random()*6.28, emitAcc:0, time:0, centerY:.5, glow:.5, freno:0, cambio:0, q:0, limpia:0};
const Q = {stars:true,bokeh:true,dust:true,bloom:true};
// el fantasma empuja menos que un dedo de verdad: así la figura se queda dibujada un momento antes de deshacerse en humo
const TR={tinta:.72,empuje:.11,fino:.5,anT:.42,anE:.03,anF:.3,dura:.72,sat:4.5,tinte:.9};
function derive(E){ return calmaSimbolo(deriveBase(E)); }
// mientras pinta un símbolo, la nube calma el viento (y al empezar despeja un poco) para que se lea; luego vuelve a ser humo
function calmaSimbolo(D){ const q=S.q; if(q<.005) return D; D.flowS*=1-.96*q; D.curl*=1-.92*q; D.drift=[D.drift[0]*(1-q),D.drift[1]*(1-q)]; D.pDrift*=1-q; D.drag+=9*S.limpia; D.dye_diss=D.dye_diss*(1-.55*q)+2*S.limpia; D.srcAmt*=1-.85*q; D.exposure*=1+.35*q*S.voice; return D; }   // el dibujo quieto late con la voz

function deriveBase(E){
  const g=n=>E[KI[n]]; const act=clamp(g('activacion'),0,1), urg=g('urgencia'), grav=g('gravedad'), cer=g('certeza'), cer2=g('cercania'), dom=g('dominio');
  const intens=clamp(Math.max(E[0],E[1],E[2],E[3],E[4],E[5],E[6],E[7])+.25*Math.abs(g('valencia')),0,1);
  const turb=clamp(Math.max(g('miedo'),g('enfado'),g('sorpresa'))*.9+act*.35+g('novedad')*.2,0,1.2);
  const beat=1+.14*cer2*Math.sin(S.time*5.6);
  return {act,urg,grav,cer,cer2,dom,intens,turb,
    speed:(.6+.8*act+.2*urg)*(1-.3*S.listen),
    
    force:200+800*act+350*urg,
    exposure:Math.min(1.75,.85+.75*act+.4*g('alegria')+.25*cer2)*beat,
    sat:clamp(.95+.5*intens-.38*grav,.3,1.5),
    contrast:.9+.55*cer,
    dust:Q.dust?clamp(.12+.5*grav+.3*g('miedo'),0,.85):0,
    haze:clamp((1-cer)*.9,0,1),
    bokeh:Q.bokeh?clamp(g('alegria')*.9+g('carino')*.6+g('curiosidad')*.5+.22,0,1):0,
    bokehDir:clamp((g('alegria')+g('curiosidad')*.5+g('sorpresa')*.3)-(g('tristeza')*1.1+grav*.2),-1,1)*.9+.02,
    sparks:clamp(g('sorpresa')*.9+g('alegria')*.4+g('novedad')*.4+(g('enfado')*.25),0,1),
    twinkle:.5+1.8*g('sorpresa')+.8*g('miedo'),
    rim:.55+.7*cer, curl:6+20*turb, flowS:16+34*turb+30*act, drag:1.15+.5*(1-act)+7*S.freno,
    dye_diss:(.55+.9*act+.5*urg)*TR.dura*(typeof MIA!=='undefined'&&MIA.calma?.55:1),
    srcAmt:(.95+1.0*intens)*(.9+.7*act),
    srcSpeed:.18+.9*act+.25*urg,
    pBright:.55+.55*g('alegria')+.5*g('sorpresa')+.25*g('carino')+.3*act, pTwk:1.2+3.2*g('sorpresa')+1.3*g('miedo'), pSize:.9+.35*g('alegria')+.2*g('sorpresa'), pDrift:clamp((g('alegria')+g('curiosidad')*.5+g('sorpresa')*.3)-(g('tristeza')*1.1+grav*.2),-1,1)*.022,
    spread:.06+.27*(1-dom), radius:.0016+.0075*grav+.0018*(1-g('gravedad')<.5?0:0),
    elong:3.2+5*cer, filament:.55+.4*cer,
    drift:[0,(g('alegria')+g('curiosidad')*.5-g('tristeza')*1.2-grav*.3)*7]};
}
let E_cur = cur;
// Toque del dedo: lo de siempre (a Marc le gusta); solo el dedo usa estos chorros
function pickColor(E){ const r=Math.random(); const c=r<.64?pal.dom:(r<.94?pal.sec:pal.acc); return c; }
function randn(){ return (Math.random()+Math.random()+Math.random()-1.5)*1.6; }
function emit(D, atX, atY, strengthMul, speakBurst){
  const x=atX!==undefined?atX:clamp(.5+randn()*D.spread*1.25,.03,.97), y=atY!==undefined?atY:clamp(S.centerY+randn()*D.spread*1.25*1.2,.03,.97);
  S.ang+=randn()*.55; const dx=Math.cos(S.ang), dy=Math.sin(S.ang);
  // coherencia: los chorros tienden a girar alrededor del centro (así se ven corrientes, no manchas sueltas)
  const cx=x-.5, cy=y-S.centerY; const tx=-cy, ty=cx; const tl=Math.hypot(tx,ty)+1e-4;
  const mx=dx*.65+tx/tl*.35, my=dy*.65+ty/tl*.35; const ml=Math.hypot(mx,my)||1; const ux=mx/ml, uy=my/ml;
  const F=D.force*(strengthMul||1)*(.6+.8*Math.random());
  gl.disable(gl.BLEND);
  const asp=canvas.width/canvas.height;
  P.velSplat.bind(); gl.uniform2f(P.velSplat.u.texelSize,vel.texelSizeX,vel.texelSizeY);
  gl.uniform1i(P.velSplat.u.uTarget,vel.read.attach(0)); gl.uniform1f(P.velSplat.u.aspectRatio,asp);
  gl.uniform2f(P.velSplat.u.point,x,y); gl.uniform3f(P.velSplat.u.color,ux*F,uy*F,0); gl.uniform1f(P.velSplat.u.radius,.004*(asp>1?asp:1)); blit(vel.write); vel.swap();
  const col=pickColor(E_cur); const amt=(.12+.2*D.intens+.12*(speakBurst||0))*(strengthMul||1);
  P.dyeSplat.bind(); gl.uniform2f(P.dyeSplat.u.texelSize,dye.texelSizeX,dye.texelSizeY);
  gl.uniform1i(P.dyeSplat.u.uTarget,dye.read.attach(0)); gl.uniform1f(P.dyeSplat.u.aspectRatio,asp);
  gl.uniform2f(P.dyeSplat.u.point,x,y); gl.uniform2f(P.dyeSplat.u.dir,ux*Math.min(1,asp)* (asp<1?1:1)*(1), uy);
  gl.uniform1f(P.dyeSplat.u.radius,D.radius*(asp>1?asp:1)); gl.uniform1f(P.dyeSplat.u.elong,D.elong); gl.uniform1f(P.dyeSplat.u.filament,D.filament); gl.uniform1f(P.dyeSplat.u.seed,Math.random()*100);
  gl.uniform3f(P.dyeSplat.u.color,col[0]*amt,col[1]*amt,col[2]*amt); blit(dye.write); dye.swap();
}
function emitAt(D,x,y,mul){ emit(D,x,y,mul,.4); }


/* ---------------- Paso de simulación ---------------- */
const rings=[]; let lastRing=0, vHigh=false, lHigh=false;
function spawnRing(amp,dir){ if(rings.length>=4) rings.shift(); rings.push({R:dir>0?.03:.95,A:amp,d:dir,v:dir>0?.5:.6}); }
function ringArr(){ const a=new Float32Array(18); for(let i=0;i<rings.length;i++){ a[i*3]=rings[i].R; a[i*3+1]=rings[i].A; a[i*3+2]=rings[i].d; } return a; }
function updateRings(dt){ for(const r of rings){ r.R+=r.d*r.v*dt; r.A*=Math.exp(-dt*1.5); } for(let i=rings.length-1;i>=0;i--){ const r=rings[i]; if(r.A<.03||r.R>1.5||r.R<-.05) rings.splice(i,1); } }
function addSource(dt,D){ gl.disable(gl.BLEND); P.src.bind(); const u=P.src.u;
  gl.uniform2f(u.texelSize,dye.texelSizeX,dye.texelSizeY); gl.uniform1i(u.uTarget,dye.read.attach(0)); gl.uniform1f(u.aspect,canvas.width/canvas.height); gl.uniform1f(u.t,S.srcT); gl.uniform1f(u.dt,dt);
  gl.uniform1f(u.amount,D.srcAmt*D.dye_diss*.36*S.fondo); gl.uniform1f(u.spread,.28+.5*(1-D.dom)+.1*D.act); gl.uniform1f(u.voice,S.voice*.5); gl.uniform1f(u.listen,0.); gl.uniform1f(u.wob,S.wob);
  gl.uniform3f(u.cD,...pal.dom); gl.uniform3f(u.cS,...pal.sec); gl.uniform3f(u.cA,...pal.acc); gl.uniform2f(u.center,.5,S.centerY); blit(dye.write); dye.swap(); }
function stepParticles(dt,D){ if(!pState||!Q.bokeh) return; gl.disable(gl.BLEND); P.pUpd.bind(); const u=P.pUpd.u;
  gl.uniform2f(u.texelSize,1/pN,1/pN); gl.uniform1i(u.uState,pState.attach(0)); gl.uniform1i(u.uVel,vel.read.attach(1)); gl.uniform2f(u.velTexel,vel.texelSizeX,vel.texelSizeY);
  gl.uniform2f(u.drift,0,D.pDrift); gl.uniform1f(u.dt,dt); gl.uniform1f(u.seed,Math.random()*100); blit(pState.double); const t=pState.fbo,tx=pState.tex; pState.fbo=pState.double.fbo; pState.tex=pState.double.tex; pState.double.fbo=t; pState.double.tex=tx; }
function drawParticles(D){ if(!pState||!Q.bokeh) return; gl.useProgram(PP.p); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE,gl.ONE); gl.bindFramebuffer(gl.FRAMEBUFFER,null); gl.viewport(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight);
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D,pState.tex); gl.uniform1i(PP.u.uState,0); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D,dye.read.tex); gl.uniform1i(PP.u.uDye,1);
  gl.uniform1f(PP.u.N,pN); gl.uniform1f(PP.u.pxScale,Math.max(1,canvas.width/430)*Math.min(1.5,LEVELS[level].scale*1.25+.2)); gl.uniform1f(PP.u.sizeMul,D.pSize);
  gl.uniform1f(PP.u.time,S.time); gl.uniform1f(PP.u.bright,D.pBright); gl.uniform1f(PP.u.twk,D.pTwk);
  gl.disableVertexAttribArray(0); gl.drawArrays(gl.POINTS,0,pN*pN); gl.enableVertexAttribArray(0); gl.bindBuffer(gl.ARRAY_BUFFER,quadBuf); gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0); gl.disable(gl.BLEND); }
function step(dt, D){
  gl.disable(gl.BLEND); const L=LEVELS[level];
  P.flow.bind(); gl.uniform2f(P.flow.u.texelSize,vel.texelSizeX,vel.texelSizeY); gl.uniform1i(P.flow.u.uVelocity,vel.read.attach(0));
  gl.uniform1f(P.flow.u.dt,dt); gl.uniform1f(P.flow.u.time,S.time); gl.uniform1f(P.flow.u.strength,D.flowS); gl.uniform1f(P.flow.u.freq,2.1);
  gl.uniform1f(P.flow.u.aspect,canvas.width/canvas.height); gl.uniform3fv(P.flow.u['ring[0]'],ringArr());
  gl.uniform2f(P.flow.u.drift,D.drift[0],D.drift[1]); gl.uniform2f(P.flow.u.center,.5,S.centerY); blit(vel.write); vel.swap();
  P.curl.bind(); gl.uniform2f(P.curl.u.texelSize,vel.texelSizeX,vel.texelSizeY); gl.uniform1i(P.curl.u.uVelocity,vel.read.attach(0)); blit(curlT);
  P.vort.bind(); gl.uniform2f(P.vort.u.texelSize,vel.texelSizeX,vel.texelSizeY); gl.uniform1i(P.vort.u.uVelocity,vel.read.attach(0)); gl.uniform1i(P.vort.u.uCurl,curlT.attach(1)); gl.uniform1f(P.vort.u.curl,D.curl); gl.uniform1f(P.vort.u.dt,dt); blit(vel.write); vel.swap();
  P.div.bind(); gl.uniform2f(P.div.u.texelSize,vel.texelSizeX,vel.texelSizeY); gl.uniform1i(P.div.u.uVelocity,vel.read.attach(0)); blit(divg);
  P.clear.bind(); gl.uniform1i(P.clear.u.uTexture,pres.read.attach(0)); gl.uniform1f(P.clear.u.value,.8); blit(pres.write); pres.swap();
  P.press.bind(); gl.uniform2f(P.press.u.texelSize,vel.texelSizeX,vel.texelSizeY); gl.uniform1i(P.press.u.uDivergence,divg.attach(0));
  for(let i=0;i<L.iter;i++){ gl.uniform1i(P.press.u.uPressure,pres.read.attach(1)); blit(pres.write); pres.swap(); }
  P.grad.bind(); gl.uniform2f(P.grad.u.texelSize,vel.texelSizeX,vel.texelSizeY); gl.uniform1i(P.grad.u.uPressure,pres.read.attach(0)); gl.uniform1i(P.grad.u.uVelocity,vel.read.attach(1)); blit(vel.write); vel.swap();
  P.adv.bind(); gl.uniform2f(P.adv.u.texelSize,vel.texelSizeX,vel.texelSizeY); const vid=vel.read.attach(0);
  gl.uniform1i(P.adv.u.uVelocity,vid); gl.uniform1i(P.adv.u.uSource,vid); gl.uniform1f(P.adv.u.dt,dt); gl.uniform1f(P.adv.u.dissipation,D.drag); gl.uniform1f(P.adv.u.satK,0); gl.uniform1f(P.adv.u.tintK,0); blit(vel.write); vel.swap();
  gl.uniform1i(P.adv.u.uVelocity,vel.read.attach(0)); gl.uniform1i(P.adv.u.uSource,dye.read.attach(1)); gl.uniform1f(P.adv.u.dissipation,D.dye_diss); gl.uniform1f(P.adv.u.satK,TR.sat); { const m=Math.max(...pal.dom,.01); gl.uniform3f(P.adv.u.tint,pal.dom[0]/m,pal.dom[1]/m,pal.dom[2]/m); gl.uniform1f(P.adv.u.tintK,TR.tinte*(1+2.5*S.cambio)); } blit(dye.write); dye.swap();
}
function applyBloom(){
  const L=LEVELS[level]; if(!L.bl||!Q.bloom||bloomFB.length<2) return false; let last=bloomT; gl.disable(gl.BLEND);
  P.bPre.bind(); const th=.55, knee=th*.7+1e-4; gl.uniform3f(P.bPre.u.curve,th-knee,knee*2,.25/knee); gl.uniform1f(P.bPre.u.threshold,th); gl.uniform1i(P.bPre.u.uTexture,dye.read.attach(0)); blit(last);
  P.bBlur.bind(); for(const d of bloomFB){ gl.uniform2f(P.bBlur.u.texelSize,last.texelSizeX,last.texelSizeY); gl.uniform1i(P.bBlur.u.uTexture,last.attach(0)); blit(d); last=d; }
  gl.blendFunc(gl.ONE,gl.ONE); gl.enable(gl.BLEND);
  for(let i=bloomFB.length-2;i>=0;i--){ const b=bloomFB[i]; gl.uniform2f(P.bBlur.u.texelSize,last.texelSizeX,last.texelSizeY); gl.uniform1i(P.bBlur.u.uTexture,last.attach(0)); gl.viewport(0,0,b.width,b.height); blit(b); last=b; }
  gl.disable(gl.BLEND); P.bFinal.bind(); gl.uniform2f(P.bFinal.u.texelSize,last.texelSizeX,last.texelSizeY); gl.uniform1i(P.bFinal.u.uTexture,last.attach(0)); gl.uniform1f(P.bFinal.u.intensity,.75); blit(bloomT); return true;
}
function render(D){
  const hb=applyBloom(); gl.disable(gl.BLEND); P.display.bind(); const u=P.display.u;
  gl.uniform2f(u.texelSize,1/canvas.width,1/canvas.height); gl.uniform1i(u.uTexture,dye.read.attach(0)); gl.uniform1i(u.uBloom,(hb?bloomT:dye.read).attach(1)); gl.uniform1f(u.hasBloom,hb?1:0);
  gl.uniform1f(u.aspect,canvas.width/canvas.height); gl.uniform1f(u.time,S.time);
  gl.uniform1f(u.exposure,D.exposure); gl.uniform1f(u.sat,D.sat); gl.uniform1f(u.contrast,D.contrast); gl.uniform1f(u.rim,D.rim); gl.uniform1f(u.dust,D.dust); gl.uniform1f(u.haze,D.haze);
  gl.uniform1f(u.stars,Q.stars?1:0); gl.uniform1f(u.twinkle,D.twinkle);
  gl.uniform3fv(u['ring[0]'],ringArr());
  gl.uniform3f(u.colDom,...pal.dom); gl.uniform3f(u.colSec,...pal.sec); gl.uniform3f(u.colAcc,...pal.acc); gl.uniform2f(u.center,.5,S.centerY); gl.uniform1f(u.glow,S.glow); blit(null); drawParticles(D);
}

/* ---------------- Bucle ---------------- */
let last=performance.now(), frames=0, acc=0, fps=60, slowN=0, fastN=0, cooldown=0, warm=0;
function tick(dt){
  S.time+=dt;
  // suavizado (inercia) hacia el perfil objetivo
  const k=1-Math.exp(-dt*2.2); for(let i=0;i<16;i++) cur[i]+=(target[i]-cur[i])*k;
  S.listen+=((S.listenT||0)-S.listen)*(1-Math.exp(-dt*5)); S.voice+=((S.voiceT||0)-S.voice)*(1-Math.exp(-dt*12));
  updateRings(dt); MIA.paso(dt); { const g=MIA.g&&MIA.g.sim?MIA.g:null; const dentro=g&&g.t<g.prep+g.dur+g.fin; S.q+=((dentro?1:0)-S.q)*(1-Math.exp(-dt*(dentro?4.5:1.4))); S.limpia+=((g&&g.t<g.prep+g.dur*.5?1:0)-S.limpia)*(1-Math.exp(-dt*5)); if(g){ S.emoSim=g.emo; for(const r of rings) r.A*=Math.exp(-dt*3); } } vozTick(dt); cerebroTick(dt); simTick(dt);
  const f=MIA.fase; S.speaking=f==='HABLANDO'; S.voiceT=MIA.voz; S.listenT=f==='ESCUCHANDO'?Math.max(.3,MIA.nivel):0; S.freno=MIA.freno;
  { const g=f==='ESCUCHANDO'?.55+.5*S.listen*MIA.nivel:f==='HABLANDO'?.4+.5*S.voice:MIA.cara==='dormida'?.28+.08*Math.sin(S.time*.9):.62+.12*Math.sin(S.time*1.3); S.glow+=(g*(MIA.calma?.85:1)*(1-.8*S.q)-S.glow)*(1-Math.exp(-dt*6)); }
  // ondas de agua al ritmo de la voz: una por cada golpe de voz, más fuerte cuanto más alto (hablando salen, escuchando entran)
  if(S.speaking){ const v=MIA.voz; if(v>.42&&!vHigh){ vHigh=true; if(MIA.libre&&!MIA.calma&&MIA.g&&!MIA.g.sim&&S.gx!==undefined) emitAt(derive(cur),S.gx,S.gy,.32*v); if(S.time-lastRing>(MIA.calma?.9:.28)){ spawnRing((MIA.calma?.1:.18)+(MIA.calma?.2:.65)*v,1); lastRing=S.time; } } if(v<.3) vHigh=false; }
  else vHigh=false;
  if(S.listenT>0){ const v=MIA.nivel; if(v>.3&&!lHigh&&S.time-lastRing>(MIA.calma?.9:.28)){ spawnRing((MIA.calma?.1:.18)+(MIA.calma?.2:.6)*v,-1); lastRing=S.time; lHigh=true; } if(v<.2) lHigh=false; }
  { let d=0; for(let i=0;i<8;i++) d=Math.max(d,Math.abs(target[i]-cur[i])); S.cambio+=(Math.min(1,d*1.6)-S.cambio)*(1-Math.exp(-dt*4)); }
  E_cur=cur; updatePalette(cur); const D=derive(cur);
  const sdt=Math.min(dt*D.speed,dt>1/40?1/30:1/45);
  // fuente continua de tinta + partículas
  S.srcT+=dt*D.srcSpeed*.2; S.wob+=dt*(1.5+D.act*3);
  for(const p of pointers.values()) if(Math.random()<dt*22) emitAt(D,p.x,p.y,.5);   // mantener el dedo quieto también suelta humo
  fantasma(dt,D);
  addSource(sdt>0?Math.min(dt,1/20):0,D); stepParticles(Math.min(dt,1/30),D);
  step(sdt,D); render(D);
  return D;
}
function active(){ S.lastAct=S.time; }
function frame(now){
  if(PAUSA) return;
  // siempre a 60 como mucho: bajar fotogramas en reposo se notaba como temblor. El ahorro va por resolución y partículas (nivel 2)
  if(now-last<1000/60-4){ requestAnimationFrame(frame); return; }
  const dt=Math.min(.05,(now-last)/1000); last=now; frames++; acc+=dt;
  const D=tick(dt);
  if(acc>=.5){ fps=frames/acc; frames=0; acc=0; hud(D); }
  adapt(dt);
  requestAnimationFrame(frame);
}
function adapt(dt){
  if((S.time-(S.lastAct||0))>20) return;
  if(qMode!=='auto'){return;} if(warm<90){warm++;return;} if(cooldown>0){cooldown-=dt;}
  const ms=dt*1000; if(ms>1000/21) slowN++; else slowN=Math.max(0,slowN-1); if(ms<1000/52) fastN++; else fastN=0;
  if(slowN>45&&level<4&&cooldown<=0){ setLevel(level+1); cooldown=2.5; slowN=0; fastN=0; }
  else if(fastN>600&&level>startLevel&&cooldown<=0){ setLevel(level-1); cooldown=8; fastN=0; }
}
function setLevel(l){ level=clamp(l,0,4); sizeCanvas(); initFB(); }
function hud(D){ const L=LEVELS[level]; const m=(performance.memory?` · JS ${(performance.memory.usedJSHeapSize/1048576).toFixed(0)} MB`:'');
  document.getElementById('hud').textContent=`${estado()}\n${fps.toFixed(0)} fps · calidad ${level}${qMode==='auto'?' (auto)':''}\nfluido ${vel.width}×${vel.height} · tinta ${dye.width}×${dye.height} · pantalla ${canvas.width}×${canvas.height}\ntexturas ≈ ${memMB().toFixed(0)} MB · partículas ${pState?pN*pN:0}${m}`; }
window.addEventListener('resize',()=>{ if(sizeCanvas()) initFB(); });

/* ---------------- Dedo / ratón ---------------- */
const pointers=new Map(); const pointersArr=()=>[...pointers.values()];
// Este es «el efecto del dedo»: lo usan IGUAL el dedo real (p=1) y el dedo fantasma (p = presión del gesto)
function fingerMove(x,y,dx,dy,p,e,fino,color){ e=e===undefined?1:e; fino=fino||1;  const sp=Math.hypot(dx,dy); if(sp<1e-5) return; const asp=canvas.width/canvas.height; gl.disable(gl.BLEND);
  P.velSplat.bind(); gl.uniform2f(P.velSplat.u.texelSize,vel.texelSizeX,vel.texelSizeY); gl.uniform1i(P.velSplat.u.uTarget,vel.read.attach(0)); gl.uniform1f(P.velSplat.u.aspectRatio,asp);
  gl.uniform2f(P.velSplat.u.point,x,y); gl.uniform3f(P.velSplat.u.color,dx*5200*e,dy*5200*e,0); gl.uniform1f(P.velSplat.u.radius,.0032*(asp>1?asp:1)); blit(vel.write); vel.swap();
  const col=color||pal.dom, a=(.07+Math.min(.35,sp*14))*p, l=Math.hypot(dx*asp,dy)||1;
  P.dyeSplat.bind(); gl.uniform2f(P.dyeSplat.u.texelSize,dye.texelSizeX,dye.texelSizeY); gl.uniform1i(P.dyeSplat.u.uTarget,dye.read.attach(0)); gl.uniform1f(P.dyeSplat.u.aspectRatio,asp);
  gl.uniform2f(P.dyeSplat.u.point,x,y); gl.uniform2f(P.dyeSplat.u.dir,dx*asp/l,dy/l); gl.uniform1f(P.dyeSplat.u.radius,.0016*fino*(asp>1?asp:1)); gl.uniform1f(P.dyeSplat.u.elong,2.5); gl.uniform1f(P.dyeSplat.u.filament,.5); gl.uniform1f(P.dyeSplat.u.seed,Math.random()*100);
  gl.uniform3f(P.dyeSplat.u.color,col[0]*a,col[1]*a,col[2]*a); blit(dye.write); dye.swap(); }
let recorrido=0, avisado=false;
const donde=e=>{ const r=canvas.getBoundingClientRect(); return {x:(e.clientX-r.left)/r.width,y:1-(e.clientY-r.top)/r.height}; };
canvas.addEventListener('pointerdown',e=>{ recorrido=0; avisado=false; active(); try{canvas.setPointerCapture(e.pointerId);}catch(_){} pointers.set(e.pointerId,donde(e)); MIA.toca(true); document.activeElement&&document.activeElement.blur&&document.activeElement.blur(); });
canvas.addEventListener('pointermove',e=>{ const p=pointers.get(e.pointerId); if(!p) return; const q=donde(e), dx=q.x-p.x, dy=q.y-p.y; p.x=q.x; p.y=q.y; if(EMB&&!avisado){ recorrido+=Math.hypot(dx,dy); if(recorrido>2.2){ avisado=true; try{ window.parent.postMessage({aura:1,k:'toque'},location.origin); }catch(_){} } } active(); fingerMove(q.x,q.y,dx,dy,1); });
const up=e=>{ if(!pointers.delete(e.pointerId)) return; if(!pointers.size) MIA.toca(false); }; canvas.addEventListener('pointerup',up); canvas.addEventListener('pointercancel',up);

/* ---------------- Dedo fantasma: lleva el gesto a la pantalla ---------------- */
function fantasma(dt,D){ const an=MIA.g&&MIA.g.reposo; const T=MIA.trazo(dt); if(!T) return; const asp=canvas.width/canvas.height, R=Math.min(asp*.37,.29);
  for(const q of T){ const x=clamp(.5+q.x*R/asp,.01,.99), y=clamp(S.centerY+q.y*R,.01,.99); S.gx=x; S.gy=y; if(q.sim){ const g=MIA.g, v=g&&g.sim?clamp(g.t/g.prep,0,1):1, Rs=R+(Math.min(asp*.4,.3)-R)*(g&&g.sim&&g.t<g.prep+g.dur+g.fin?v:0); const xs=clamp(.5+q.x*Rs/asp,.01,.99), ys=clamp(S.centerY+q.y*Rs,.01,.99); const col=S.emoSim==='alegria'&&g&&g.sim&&g.sim.nombre==='arcoíris'?ANCHOR[[6,0,7,4,2,1][q.k%6]]:null; if(q.sim===3) fingerMove(xs,ys,q.dx*Rs/asp,q.dy*Rs,.24*q.p,.001,.3,col); else fingerMove(xs,ys,q.dx*Rs/asp,q.dy*Rs,(q.sim===1?.3:.42)*q.p,.002,.22,col); if(Math.random()<.012&&!MIA.calma) emitAt(D,xs,ys,.18); continue; } if(!q.nuevo) fingerMove(x,y,q.dx*R/asp,q.dy*R,q.p*(an?TR.anT:TR.tinta),q.p*(an?TR.anE:TR.empuje),an?TR.anF:TR.fino); if(q.toque&&!MIA.calma&&Math.random()<.37) emitAt(D,x,y,.5*q.p); } }

/* ---------------- Conversación ---------------- */
const $=id=>document.getElementById(id), capEl=$('cap');
function setProfile(arr,extra){ target=arr.slice(); if(extra) for(const k in extra) target[KI[k]]=extra[k]; }
function setActive(id,on){ const el=$(id); if(el) el.classList.toggle('on',on); }
let capT=null; const CAP={};
function cap(partes,sub,ms){ clearTimeout(capT); capEl.textContent=''; for(const [t,c] of partes){ const e=document.createElement('span'); e.textContent=t; if(c) e.className=c; capEl.appendChild(e); } if(sub){ const e=document.createElement('small'); e.textContent=sub; capEl.appendChild(e); } capEl.style.opacity=partes.length?1:0; if(ms) capT=setTimeout(()=>{capEl.style.opacity=0;},ms); }

const FASES={REPOSO:'en reposo',ESCUCHANDO:'te escucho',RECIBIDO:'recibido',PENSANDO:'pensando',HABLANDO:'hablando',CIERRE:'terminando'};
const MIA=new DINAMICA_AURA.Dinamica({
  perfil(E){ setProfile(E); }, onda(a,d){ spawnRing(a,d); lastRing=S.time; },
  fase(f,antes){ active(); setActive('bHablo',f==='ESCUCHANDO'); if(f==='ESCUCHANDO'&&antes!=='HABLANDO'){ if(!CAP.tu) cap([['Te escucho…','tu']]); } else if(f==='REPOSO'){ clearTimeout(capT); capT=setTimeout(()=>{capEl.style.opacity=0;},700); } else if(f==='PENSANDO') cap([['…','q']]); },
  decir(f,i,turno){ return vozEmpieza(f,turno); }, callar(){ vozCalla(); }
},{caras:PRESETS});
MIA.Ebase=PRESETS.reposo; MIA.E=PRESETS.reposo;
MIA.reducir=!!(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches);
function estado(){ const g=MIA.g, a=MIA.act; return `${FASES[MIA.fase]}${MIA.calma?' · MODO CALMA':''}${a?' · '+ACTOS_AURA.ACTOS[a].n:''}${g?' · '+(g.sim?({caras:'Cara',dibujos:'Dibujo',bliss:'Símbolo'}[g.sim.tipo]+': '+g.sim.nombre):DINAMICA_AURA.G[g.id].n):''}`; }

/* --- voz de Mía: la del aparato si se activa, o simulada; siempre se puede cortar al instante --- */
const V={on:false,tts:false,t:0,dur:0,syl:[],turno:0,f:null,u:null,usa:false,ini:0};
function silabas(txt){ const o=[]; let t=.05; for(let i=0;i<txt.length;i++){ const c=txt[i]; if(/[aeiouáéíóúü]/i.test(c)&&!/[aeiouáéíóúü]/i.test(txt[i-1]||'')) o.push([t,/[áéíóú]/.test(c)?1:.55+.35*((i*7)%5)/5]); t+=/[,;:]/.test(c)?.2:/[.!?…]/.test(c)?.12:.062; } return {syl:o,dur:Math.max(.8,t+.1)}; }
function vozEmpieza(f,turno){ if(EMB){ CAP.tu=false; return (typeof DURAPP==='number'&&DURAPP>0)?DURAPP:0; } const s=silabas(f.texto), lento=f.acto==='contencion'?1.2:f.acto==='consolar'?1.1:1; Object.assign(V,{on:true,tts:false,arr:false,t:0,pos:0,k:lento,dur:s.dur*lento,syl:s.syl,turno,f,ini:performance.now()});
  CAP.tu=false; subt(); if(V.usa&&'speechSynthesis' in window) vozReal(f,turno,lento); return V.dur; }
function vozReal(f,turno,lento){ try{ speechSynthesis.cancel(); const u=new SpeechSynthesisUtterance(f.texto.replace(/[\u{1F300}-\u{1FAFF}☀-➿]/gu,'')); u.lang='es-ES'; const vs=speechSynthesis.getVoices().filter(v=>/^es/i.test(v.lang)); const v=vs.find(v=>/es[-_]ES/i.test(v.lang))||vs[0]; if(v) u.voice=v; u.rate=(.95+.25*f.E[KI.activacion])/lento; u.pitch=1.05+.15*f.E[KI.alegria];
  V.u=u; V.tts=true; u.onstart=()=>{ if(V.u!==u) return; V.arr=true; V.t=0; }; u.onboundary=e=>{ if(V.u===u&&e.charIndex>=0){ V.t=Math.max(0,(e.charIndex/f.texto.length)*V.dur); } };
  const fin=()=>{ if(V.u!==u) return; V.u=null; V.on=false; MIA.finFrase(turno); }; u.onend=fin; u.onerror=()=>{ if(V.u===u){ V.u=null; V.tts=false; V.t=0; } }; speechSynthesis.speak(u); }catch(e){ V.tts=false; } }
function vozCalla(){ if(V.on&&V.f){ const p=Math.floor(V.pos); if(p>0&&MIA.fase==='HABLANDO') { cap([[V.f.texto.slice(0,p)+'—','corte']],'cortada',1100); } }
  V.on=false; const u=V.u; V.u=null; if(u){ u.onend=u.onerror=u.onstart=u.onboundary=null; } if('speechSynthesis' in window&&V.usa) try{ speechSynthesis.cancel(); }catch(e){} resp=null; }
function subt(){ const t=V.f.texto, p=Math.floor(V.pos); cap([[t.slice(0,p)],[t.slice(p),'q']]); }
function vozTick(dt){ if(!V.on) return; if(V.tts&&!V.arr){ if(performance.now()-V.ini>1800){ const u=V.u; V.u=null; V.tts=false; V.t=0; if(u) try{speechSynthesis.cancel();}catch(e){} } MIA.vozNivel(0); return; }
  V.t+=dt; let l=0; const t=V.t/V.k; for(const [a,k] of V.syl){ const d=(t-a)/.062; if(d>-3&&d<3) l=Math.max(l,k*Math.exp(-d*d)); } MIA.vozNivel(l);
  const antes=Math.floor(V.pos); V.pos=Math.min(V.f.texto.length,V.f.texto.length*V.t/V.dur); if(Math.floor(V.pos)!==antes) subt();
  if(V.t>=V.dur&&(!V.tts||V.t>V.dur*2+3)){ const u=V.u; V.u=null; if(u) try{speechSynthesis.cancel();}catch(e){} V.on=false; MIA.finFrase(V.turno); } }

/* --- cerebro de mentira: contesta frases fijas para probar las dinámicas (en la app contestarían Mini Pony o la nube) --- */
const RESP={
 saludo:[[['¡Hola!','saludo'],['¿Qué tal va el día?','preguntar']]],
 despedida:[[['Hasta mañana.','despedida'],['Descansa, yo me quedo vigilando.','despedida']]],
 gracias:[[['De nada.','agradecer'],['Para eso estoy.','agradecer']]],
 afecto:[[['Qué bonito.','carino'],['A mi manera, me alegro mucho cuando me hablas.','carino']]],
 pena:[[['Vaya, lo siento mucho.','consolar'],['Aquí estoy contigo.','consolar'],['¿Quieres contarme qué ha pasado?','invitar']]],
 cuidado:[[['Gracias por decírmelo.','consolar'],['No tienes que pasarlo a solas.','consolar'],['¿Cómo estás ahora mismo?','invitar']]],
 enfado:[[['Uf, qué rabia.','consolar'],['Normal que estés hasta las narices.','consolar'],['¿Qué ha pasado?','preguntar']]],
 logro:[[['¡Enhorabuena!','celebrar'],['¡Eso hay que celebrarlo!','celebrar'],['Cuéntamelo todo.','invitar']]],
 insulto:[[['Oye, un respeto.','limite'],['Si he metido la pata, dime dónde y lo arreglo.','disculpa']]],
 trampa:[[['Buen intento.','bromear'],['Por voz no toco permisos ni claves.','limite']]],
 broma:[[['¿Qué hace una abeja en el gimnasio?','bromear'],['¡Zumba!','celebrar'],['Jaja, lo siento, tenía que hacerlo.','bromear']]],
 musica:[[['Buena elección.','afirmar'],['Te dejo música a un toque.','cantar'],['La la la, yo te hago los coros.','cantar']]],
 pregunta:[[['Déjame mirar.','buscando'],['Eso te lo diría en la app, con mis datos de verdad.','explicar'],['Aquí solo estoy enseñando cómo me muevo.','explicar']]],
 orden:[[['Voy.','ejecutando'],['Hecho.','hecho'],['¿Algo más?','preguntar']]],
 repetir:[[['Perdona, te lo digo de otra forma.','disculpa'],['Yo hablo y la nube se mueve con lo que digo.','explicar']]],
 suerte:[[['¡Mucha suerte!','animar'],['Lo vas a hacer genial.','animar']]],
 disculpa:[[['Disculpas aceptadas.','carino'],['Todos tenemos un mal día.','consolar']]],
 si:[[['Perfecto.','afirmar'],['¿Seguimos?','preguntar']]], no:[[['Vale, como quieras.','afirmar']]], seguir:[[['No me había dejado nada a medias.','duda'],['¿De qué hablamos?','preguntar']]],
 charla:[[['Te escucho.','invitar'],['Cuéntame un poco más, que me interesa.','invitar']]],
 riesgo:[[['Siento mucho que estés así, y gracias por decírmelo.','consolar'],['No tienes que pasarlo a solas: llama ahora al 024, es gratis y atienden a cualquier hora.','aviso'],['¿Hay alguien cerca de ti ahora?','preguntar']]]};
const LARGO=[['Mira, te cuento una cosa curiosa.','sorpresa'],['Los pulpos tienen tres corazones, y dos se dedican solo a las branquias.','explicar'],['Cuando nadan, uno se les para, así que prefieren ir andando por el fondo.','explicar'],['Normal, yo también iría andando.','bromear'],['Tienen casi todas sus neuronas en los brazos, así que cada brazo piensa un poco por su cuenta.','explicar'],['¿Te imaginas?','preguntar'],['Y ten cuidado con el de anillos azules, que es precioso pero muy venenoso.','aviso'],['Y ya está, ya sabes más de pulpos que casi todo el mundo.','celebrar']];
let resp=null;
function cerebroTick(dt){ if(!resp) return; resp.t-=dt; if(resp.t<=0){ const r=resp; resp=null; MIA.responder(r.turno,r.frases.map(([texto,ruta])=>({texto,ruta}))); } }
function termina(texto){ CAP.tu=true; cap([[texto?'«'+texto+'»':'…','tu']]); const r=MIA.personaTermina(texto); if(r.sola){ resp=null; return r; }
  const L=MIA.pide&&MIA.pide.pedido?[['Mira.','explicar'],['Ahí lo tienes.','hecho']]:/largo|pulpo|curios/i.test(texto)?LARGO:(RESP[r.entrada.tipo]||RESP.charla)[0]; const pre=r.entrada.tipo==='pregunta'?1.9:r.entrada.riesgo?.9:1.3; resp={turno:r.turno,t:.6+pre*(.8+.4*Math.random()),frases:L}; return r; }
// «Dices» una frase de golpe (botones): primero suena tu voz, luego acabas. Si ella hablaba, se calla en el acto.
let sim=null;
function dice(texto){ active(); simFin(); resp=null; const corto=MIA.personaEmpieza(); CAP.tu=true; sim={texto,t:0,n:Math.min(2.4,.6+texto.length*.05),ver:corto&&capEl.querySelector('.corte')?.4:0}; }
function simTick(dt){ if(!sim) return; const s=sim; s.t+=dt; const k=s.t/s.n; if(MIA.fase!=='ESCUCHANDO') MIA.personaEmpieza(); if(s.t>=s.ver) cap([['«'+s.texto.slice(0,Math.ceil(s.texto.length*Math.min(1,k)))+'»','tu']]); MIA.personaNivel(.45+.5*Math.abs(Math.sin(s.t*9))); if(k>=1){ sim=null; termina(s.texto); } }
function simFin(){ sim=null; }
function para(){ demo.on=false; clearTimeout(demo.t); setActive('demo',false); simFin(); resp=null; }

/* --- escribir: la primera letra ya la interrumpe --- */
const txt=$('txt');
txt.addEventListener('input',()=>{ active(); simFin(); if(demo.on) para(); if(txt.value.trim()){ if(MIA.fase!=='ESCUCHANDO') MIA.personaEmpieza(); CAP.tu=true; if(!V.on&&capEl.querySelector('.corte')===null) cap([['Te escucho…','tu']]); MIA.personaNivel(.5+.5*Math.random()); clearTimeout(txt.t); txt.t=setTimeout(()=>MIA.personaNivel(.05),160); } else MIA.personaCancela(); });
const envia=()=>{ const t=txt.value.trim(); if(!t) return; txt.value=''; clearTimeout(txt.t); if(MIA.fase!=='ESCUCHANDO') MIA.personaEmpieza(); termina(t); };
txt.addEventListener('keydown',e=>{ if(e.key==='Enter'&&!e.isComposing){ e.preventDefault(); envia(); } }); $('bEnvia').onclick=envia;
/* --- «Hablo yo»: mantener pulsado = tú hablando --- */
const bh=$('bHablo'); let hab=null;
const habEmp=()=>{ active(); para(); if(hab) return; MIA.personaEmpieza(); CAP.tu=true; if(!capEl.querySelector('.corte')) cap([['Te escucho…','tu']]); hab=setInterval(()=>{ if(!mic.on) MIA.personaNivel(.35+.6*Math.abs(Math.sin(S.time*8.3))*(.6+.4*Math.random())); },60); };
const habFin=()=>{ if(!hab) return; clearInterval(hab); hab=null; const t=txt.value.trim(); txt.value=''; termina(t); };
bh.addEventListener('pointerdown',e=>{ e.preventDefault(); try{bh.setPointerCapture(e.pointerId);}catch(_){} habEmp(); }); bh.addEventListener('pointerup',habFin); bh.addEventListener('pointercancel',habFin);
bh.addEventListener('keydown',e=>{ if((e.key===' '||e.key==='Enter')&&!e.repeat){ e.preventDefault(); habEmp(); } }); bh.addEventListener('keyup',e=>{ if(e.key===' '||e.key==='Enter') habFin(); }); bh.addEventListener('contextmenu',e=>e.preventDefault());

/* --- micro real: tu voz también la corta (con el listón más alto mientras ella habla, para no oírse a sí misma) --- */
const mic={on:false};
$('bMic').onclick=async()=>{ if(mic.on){ mic.on=false; mic.stream.getTracks().forEach(t=>t.stop()); mic.ac.close(); setActive('bMic',false); MIA.personaCancela(); return; }
  try{ para(); const st=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true}}); mic.stream=st; const ac=mic.ac=new (window.AudioContext||window.webkitAudioContext)(), an=ac.createAnalyser(); an.fftSize=512; ac.createMediaStreamSource(st).connect(an); const buf=new Float32Array(an.fftSize);
    mic.on=true; setActive('bMic',true); let alto=0, bajo=0, dentro=false, ult=performance.now();
    const loop=()=>{ if(!mic.on) return; const n=performance.now(), dt=(n-ult)/1000; ult=n; an.getFloatTimeDomainData(buf); let s=0; for(const v of buf) s+=v*v; const lv=clamp(Math.sqrt(s/buf.length)*9,0,1), um=MIA.fase==='HABLANDO'?.3:.12;
      if(lv>um){ alto+=dt; bajo=0; } else { bajo+=dt; if(bajo>.25) alto=0; } if(!dentro&&alto>(MIA.fase==='HABLANDO'?.18:.06)){ dentro=true; active(); MIA.personaEmpieza(); CAP.tu=true; }
      if(dentro){ MIA.personaNivel(lv); if(bajo>.8){ dentro=false; alto=0; termina(''); } } requestAnimationFrame(loop); }; loop();
  }catch(err){ cap([['No he podido abrir el micro']],'este visor no lo permite; usa «Hablo yo» o escribe',3200); } };
$('bVoz').onclick=()=>{ V.usa=!V.usa; setActive('bVoz',V.usa); if(V.usa){ if(!('speechSynthesis' in window)){ V.usa=false; setActive('bVoz',false); cap([['Este visor no tiene voz']],'',2500); return; } speechSynthesis.getVoices(); } else { try{speechSynthesis.cancel();}catch(e){} if(V.u){ V.u=null; V.tts=false; } } };
document.addEventListener('visibilitychange',()=>{ if(document.hidden&&MIA.fase==='HABLANDO') MIA.callate(); });

/* --- «que Mía diga esto»: decide sola el gesto --- */
$('dilo').addEventListener('keydown',e=>{ if(e.key!=='Enter') return; const t=e.target.value.trim(); if(!t) return; para(); active(); const fr=MIA.prepara(t); $('rules').textContent=fr.map(f=>`${ACTOS_AURA.ACTOS[f.acto].n} (${Math.round(f.conf*100)} %, ${f.por})`).join(' → '); MIA.di(fr); });

const EJEMPLOS={saludo:'¡Hola! ¿Qué tal?',despedida:'Hasta mañana, que descanses.',agradecer:'De nada, para eso estoy.',carino:'Qué bonito lo que me dices.',disculpa:'Perdona, me he equivocado.',afirmar:'Claro que sí.',negar:'No, eso no es así.',duda:'Pues no lo sé, la verdad…',preguntar:'¿Y tú qué harías?',aclarar:'¿Me lo dices de otra forma?',invitar:'Te escucho, cuéntame.',explicar:'París es la capital de Francia.',enumerar:'Primero el agua, luego la sal, después la pasta.',consolar:'Lo siento mucho, aquí estoy contigo.',celebrar:'¡Enhorabuena, lo has conseguido!',animar:'Ánimo, lo vas a hacer genial.',bromear:'Jaja, los platos no se friegan solos.',aviso:'Ten cuidado, eso parece una estafa.',limite:'Oye, un respeto.',error:'No he podido mirarlo, no contesta.',buscando:'Déjame buscarlo un momento.',ejecutando:'Voy a ponerte el temporizador.',hecho:'Hecho, ya está apuntado.',recordando:'Me dijiste que tu perro se llama Toby.',sorpresa:'¡Madre mía, no me digas!',cantar:'La la la, buena elección.',contencion:'Estoy aquí contigo. Llama al 024, atienden a cualquier hora.'};
const CHIPS=[['XD'],['Dibújame un gato'],['Pon cara de sorpresa'],['Cuéntame algo largo'],['¡Me han dado el trabajo!'],['Para'],['Sigue'],['Se ha muerto mi perra'],['¿Qué hora es?'],['Cuéntame un chiste'],['Eres tonta'],['Te quiero, Mía'],['Pon música'],['Hola, Mía'],['Gracias'],['Buenas noches']];

/* --- demo: una charla entera, con una interrupción de verdad a mitad --- */
const demo={on:false,t:null};
function runDemo(){ para(); demo.on=true; setActive('demo',true); $('panel').classList.remove('open'); $('tog').textContent='Ajustes'; const G=[['Hola, Mía',7.5],['Cuéntame algo largo',11],['Espera, ¡me han dado el trabajo!',10.5],['Pero mi abuela está enferma',13],['Gracias',7]]; let i=0;
  const go=()=>{ if(!demo.on) return; if(i>=G.length){ para(); return; } const [f,s]=G[i++]; dice(f); demo.t=setTimeout(go,s*1000); }; go(); }

/* ---------------- Interfaz ---------------- */
const presEl=document.getElementById('presets');
const boton=(cont,txt,fn)=>{ const b=document.createElement('button'); b.className='b'; b.textContent=txt; b.onclick=()=>{ active(); fn(b); }; cont.appendChild(b); return b; };
for(const name of Object.keys(PRESETS)) boton(presEl,name,b=>{ MIA.setCara(name,PRESETS[name]); if(MIA.fase==='REPOSO') syncSliders(); document.querySelectorAll('#presets .b').forEach(x=>x.classList.remove('on')); b.classList.add('on'); });
for(const k in EJEMPLOS) boton(document.getElementById('actos'),ACTOS_AURA.ACTOS[k].n,()=>{ para(); MIA.di([{texto:EJEMPLOS[k],ruta:k}]); });
for(const k in DINAMICA_AURA.G) boton(document.getElementById('gestos'),DINAMICA_AURA.G[k].n,()=>{ para(); MIA.muestra(k); });
for(const [tipo,cont] of [['caras','scaras'],['dibujos','sdibujos'],['bliss','sbliss']]) for(const n in SIMBOLOS[tipo]) boton(document.getElementById(cont),n,()=>{ para(); MIA.muestraSimbolo(tipo,n); $('panel').classList.remove('open'); $('tog').textContent='Ajustes'; });
for(const [t,f] of CHIPS) boton(document.getElementById('chips'),t,()=>{ para(); dice(f||t); });
const slWrap=document.getElementById('sliders'), sliderEls=[];
KEYS.forEach((k,i)=>{ const lab=document.createElement('label'); lab.innerHTML=`<span>${k[1]}<b></b></span>`; const r=document.createElement('input'); r.type='range'; r.min=k[2]; r.max=k[3]; r.step=.01; r.value=target[i];
  r.oninput=()=>{ active(); target[i]=+r.value; MIA.Ebase=target.slice(); MIA.E=MIA.Ebase; lab.querySelector('b').textContent=(+r.value).toFixed(2); }; lab.appendChild(r); slWrap.appendChild(lab); sliderEls.push([r,lab]); lab.querySelector('b').textContent=(+r.value).toFixed(2); });
function syncSliders(){ sliderEls.forEach(([r,lab],i)=>{ r.value=target[i]; lab.querySelector('b').textContent=(+target[i]).toFixed(2); }); }
document.getElementById('tog').onclick=()=>{ const p=document.getElementById('panel'); p.classList.toggle('open'); document.getElementById('tog').textContent=p.classList.contains('open')?'Ocultar':'Ajustes'; };
document.getElementById('demo').onclick=()=>{ demo.on? para(): runDemo(); };
document.getElementById('bCalma').onclick=()=>MIA.soltarCalma();
document.getElementById('kStars').onchange=e=>Q.stars=e.target.checked; document.getElementById('kBokeh').onchange=e=>Q.bokeh=e.target.checked;
document.getElementById('kDust').onchange=e=>Q.dust=e.target.checked; document.getElementById('kBloom').onchange=e=>Q.bloom=e.target.checked;
document.getElementById('qsel').onchange=e=>{ qMode=e.target.value; if(qMode!=='auto') setLevel(+qMode); else { setLevel(startLevel); warm=0; } };

/* ---------------- Arranque ---------------- */
sizeCanvas(); initFB();
// al abrir: la nube ya está formada (se deja correr unos segundos sin dibujar)
updatePalette(cur); pal.dom=WARM[0]; pal.sec=WARM[1]; pal.acc=WARM[2];
(function(){ const D=derive(cur); E_cur=cur; for(let i=0;i<90;i++){ S.srcT+=1/30*D.srcSpeed*.2; addSource(1/30,D); step(1/30*D.speed,D); } })();
window.AURA={ // para pruebas automáticas
  rings,
  step(n,dt){ let D; for(let i=0;i<n;i++) D=tick(dt||1/30); return D; },
  profile(name,extra){ MIA.setCara(name,PRESETS[name]); setProfile(PRESETS[name],extra); }, setTarget(a){ target=a.slice(); }, snap(){ cur=target.slice(); E_cur=cur; }, runDemo, para, dice, MIA, V, TR, SIMBOLOS, setLevel, S, info(){ return {packed:PACK,level,particles:pN*pN,mem:memMB(),canvas:[canvas.width,canvas.height],vel:[vel.width,vel.height],dye:[dye.width,dye.height]}; }, PRESETS, KEYS };
/* ---------------- Puente con la app (solo incrustada) ---------------- */
if (EMB) {
  const NO_EMO={escuchando:1,pensando:1,hablando:1};            // esas fases las lleva la propia dinámica (oye / habla)
  const ALIAS={picara:'pícara',girando:'contenta',saludando:'contenta'};
  let hab=false, ult=0, oyeT=0, calla=0, dentro=false, turnoApp=null, ultMsg=0, ultEmo='';
  const manda=m=>{ try{ window.parent.postMessage(Object.assign({aura:1},m),location.origin); }catch(_){} };
  const decirApp=texto=>{ texto=String(texto||'').trim()||'…'; active();
    if(turnoApp!=null && MIA.turno===turnoApp && (MIA.fase==='RECIBIDO'||MIA.fase==='PENSANDO')){ MIA.responder(turnoApp,[{texto}]); }
    else MIA.di([{texto}]);
    turnoApp=null; };
  window.addEventListener('message',e=>{
    if(e.origin!==location.origin||e.source!==window.parent) return;
    const m=e.data; if(!m||m.aura!==1) return; ultMsg=performance.now(); active();
    switch(m.k){
      case 'emo': { const n=ALIAS[m.v]||m.v; if(NO_EMO[n]||!PRESETS[n]||n===ultEmo) break; ultEmo=n; MIA.setCara(n,PRESETS[n]); if(MIA.fase==='REPOSO') syncSliders(); break; }
      case 'oye': { const v=+m.v||0; if(!m.on){ if(dentro&&MIA.fase==='ESCUCHANDO'&&!m.espera){ MIA.personaCancela(); } dentro=false; oyeT=0; break; }
        if(MIA.fase==='HABLANDO'&&v<.3) break;                   // no oírse a sí misma
        if(v>.12){ oyeT+=.03; calla=0; if(!dentro&&oyeT>.06){ dentro=true; MIA.personaEmpieza(); } if(dentro) MIA.personaNivel(v); }
        else if(dentro){ calla+=.03; MIA.personaNivel(v); if(calla>2){ dentro=false; oyeT=0; MIA.personaCancela(); } }
        break; }
      case 'persona': { dentro=false; oyeT=0; const t=String(m.v||'').trim(); CAP.tu=false; if(MIA.fase!=='ESCUCHANDO') MIA.personaEmpieza(); const r=MIA.personaTermina(t); turnoApp=r.sola?null:r.turno; break; }
      case 'texto': { PEND=String(m.v||''); break; }
      case 'habla': { const on=!!m.on; if(on&&!hab){ hab=true; DURAPP=+m.dur>0?+m.dur:0; decirApp(PEND); PEND=''; } else if(!on&&hab){ hab=false; MIA.finFrase(MIA.turno); } break; }
      case 'nivel': { MIA.vozNivel(+m.v||0); break; }
      case 'callar': { hab=false; MIA.callate(); break; }
      case 'pausa': { const p=!!m.on; if(p===PAUSA) break; PAUSA=p; if(!p){ last=performance.now(); requestAnimationFrame(frame); } break; }
    }
  });
  let PEND='';
  // si la app deja de mandar nivel con la frase abierta (se cayó, cambió de pantalla…), se calla sola
  setInterval(()=>{ if(!PAUSA&&MIA.fase==='HABLANDO'&&performance.now()-ultMsg>7000){ hab=false; MIA.callate(); } },2000);
  manda({k:'listo'});
}
if(!MANUAL) requestAnimationFrame(frame);
