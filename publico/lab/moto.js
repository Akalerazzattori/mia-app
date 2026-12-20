/* El motorista de «Ciao giò» (sacado de drawRide() de la app de la pizzería, repo ciaogio, sin música ni efectos de sonido):
   corre por las calles del pueblo; mantén pulsado sobre la moto para acelerar y toca para saltar. */
(()=>{
const cv=document.getElementById('moto');if(!cv||cv.dataset.on)return;cv.dataset.on='1';
const W=480,H=300,A=(document.documentElement.dataset.rutas==='1'?'/lab/':'')+'img/';
const cargar=s=>{const i=new Image();i.src=A+s+'.png';return i};
const town=cargar('moto_pueblo'),road=cargar('moto_calle'),bike=cargar('moto_ride'),wheel=cargar('moto_wheelie');
const ok=i=>i.complete&&i.naturalWidth>0,FW=107,FH=131,WW=92,WH=129;
const calma=matchMedia('(prefers-reduced-motion:reduce)').matches;
const rb=cv.getBoundingClientRect(),dpr=Math.min(2,devicePixelRatio||1);
cv.width=Math.max(320,Math.round((rb.width||360)*dpr));cv.height=Math.round(cv.width*H/W);
const ctx=cv.getContext('2d'),u=cv.height/H,parts=[];
let x1=0,x2=0,last=performance.now(),t0=last,wheelieAt=t0+4500,hold=false,holdAt=0,jumpAt=-9e9,boost=0,box=null,visible=true,tocado=!calma;
const hit=e=>{if(!box)return false;const r=cv.getBoundingClientRect(),k=cv.width/r.width,x=(e.clientX-r.left)*k,y=(e.clientY-r.top)*k;return x>box[0]-20*u&&x<box[2]+20*u&&y>box[1]-20*u&&y<box[3]+10*u};
cv.addEventListener('pointerdown',e=>{if(!hit(e))return;tocado=true;hold=true;holdAt=performance.now();try{cv.setPointerCapture(e.pointerId)}catch(_){}});
cv.addEventListener('pointerup',()=>{if(hold&&performance.now()-holdAt<260){jumpAt=performance.now();navigator.vibrate&&navigator.vibrate(20)}hold=false});
['pointercancel','pointerleave'].forEach(ev=>cv.addEventListener(ev,()=>{hold=false}));
cv.addEventListener('contextmenu',e=>e.preventDefault());
if('IntersectionObserver'in window)new IntersectionObserver(es=>{visible=es[0].isIntersecting;if(visible){last=performance.now();requestAnimationFrame(frame)}}).observe(cv);
const tile=(im,off,y,k)=>{const w=Math.round(im.naturalWidth*k),h=Math.round(im.naturalHeight*k);let x=-Math.round(off%(2*w));
 for(;x<cv.width;x+=2*w){ctx.drawImage(im,x,y,w+1,h);ctx.save();ctx.translate(x+2*w,y);ctx.scale(-1,1);ctx.drawImage(im,0,0,w+1,h);ctx.restore()}};
function frame(now){
 if(!cv.isConnected||!visible)return;
 if(!ok(town)||!ok(road)){requestAnimationFrame(frame);return}
 ctx.imageSmoothingEnabled=false;
 const dt=Math.min(.05,(now-last)/1000);last=now;const tt=(now-t0)/1000;
 const k=cv.height/(town.naturalHeight+road.naturalHeight),th=Math.round(town.naturalHeight*k),rh=cv.height-th;
 const full=hold&&now-holdAt>260;boost=Math.max(0,Math.min(1,boost+(full?2.5:-1.6)*dt));
 const sp=(tocado?300:0)*u*(1+2.4*boost);x1+=sp*dt*.42;x2+=sp*dt;
 tile(town,x1,0,k);tile(road,x2,th,k);
 const cx=cv.width*.5,base=th+rh*.78,w=FW*u,h=FH*u;
 for(let n=0;n<1+Math.round(boost*3);n++)if(sp&&Math.random()<.55)parts.push({x:cx-w*.48,y:base-h*(.1+Math.random()*.45),vx:-sp*1.4,vy:0,life:.3,c:'rgba(255,255,255,.8)',line:1});
 if(sp&&Math.random()<.1)parts.push({x:cx-w*.5,y:base-h*.12,vx:-sp*.5,vy:-18*u,life:.9,c:'#7fd88f',s:Math.ceil(3*u)});
 const wl=boost>.55||(now>wheelieAt&&now<wheelieAt+1000);if(now>wheelieAt+1000)wheelieAt=now+5500+Math.random()*4000;
 const jk=(now-jumpAt)/700,jy=jk>=0&&jk<1?Math.sin(Math.PI*jk)*70*u:0,rot=jk>=0&&jk<1?Math.sin(Math.PI*2*jk)*-.18:0,dx=boost*30*u;
 ctx.save();ctx.translate(Math.round(cx+dx),Math.round(base-jy));ctx.rotate(rot);
 if(wl&&ok(wheel))ctx.drawImage(wheel,Math.round(-WW*u*.55),Math.round(-WH*u),Math.round(WW*u),Math.round(WH*u));
 else if(ok(bike)){const f=sp?Math.floor(tt*(9+12*boost))%4:0,bob=(f%2)?Math.round(1.5*u):0;ctx.drawImage(bike,f*FW,0,FW,FH,Math.round(-w/2),Math.round(-h-bob),Math.round(w),Math.round(h))}
 ctx.restore();box=[cx+dx-w/2,base-jy-h,cx+dx+w/2,base-jy];
 if(jk>=0&&jk<.15&&Math.random()<.9)parts.push({x:cx-w*.3+Math.random()*w*.6,y:base,vx:(Math.random()-.5)*120*u,vy:-40*u,life:.4,c:'#d8cbb0',s:Math.ceil(3*u)});
 for(let i=parts.length-1;i>=0;i--){const p=parts[i];p.x+=p.vx*dt;p.y+=p.vy*dt;p.life-=dt;
  if(p.life<=0||p.x<-30||p.y>cv.height){parts.splice(i,1);continue}
  ctx.fillStyle=p.c;if(p.line)ctx.fillRect(Math.round(p.x-16*u),Math.round(p.y),Math.round(16*u),Math.max(1,Math.round(1.5*u)));else ctx.fillRect(Math.round(p.x),Math.round(p.y),p.s,p.s)}
 if(parts.length>260)parts.splice(0,parts.length-260);
 requestAnimationFrame(frame)}
requestAnimationFrame(frame);
})();
