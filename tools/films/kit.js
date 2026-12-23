// Shared toolkit for the project films. Everything is a pure function of time t, so frames are exact and loops are seamless.
const W=1600,H=900,TAU=Math.PI*2; let D=12;
const cl=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),L=(a,b,t)=>a+(b-a)*t,seg=(t,a,b)=>cl((t-a)/(b-a));
const E={o:t=>1-Math.pow(1-t,3),io:t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2,s:t=>t*t*(3-2*t),b:t=>1+2.5*Math.pow(t-1,3)+1.5*Math.pow(t-1,2)};
const win=(t,a,b,f=.45,g=f)=>Math.min(E.s(seg(t,a,a+f)),1-E.s(seg(t,b-g,b)));
function R(s){return()=>{s=(s+0x6D2B79F5)|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const C={star:'#f3f4f8',haze:'#b7c6e2',ink:'#0c1730',navy:'#0c1c40',rust:'#b54a1e',ember:'#f09a5c',blue:'#7fb0ff',space:'#050b1c'};
const rgba=(h,a)=>{const n=parseInt(h.slice(1),16);return `rgba(${n>>16},${n>>8&255},${n&255},${a})`};
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
function canvas(z){const c=document.createElement('canvas');c.width=W;c.height=H;c.style.cssText=`position:absolute;inset:0;z-index:${z}`;document.body.append(c);return c.getContext('2d')}
const spr={};function sprite(col){if(spr[col])return spr[col];const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d'),g=x.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,rgba(col,1));g.addColorStop(.12,rgba(col,.62));g.addColorStop(.35,rgba(col,.17));g.addColorStop(1,rgba(col,0));x.fillStyle=g;x.fillRect(0,0,128,128);return spr[col]=c}
function glow(x,px,py,r,col,a=1){if(a<=0||r<=0)return;const o=x.globalCompositeOperation,ga=x.globalAlpha;x.globalCompositeOperation='lighter';x.globalAlpha=a;x.drawImage(sprite(col),px-r,py-r,r*2,r*2);x.globalAlpha=ga;x.globalCompositeOperation=o}
function rr(x,a,b,w,h,r){x.beginPath();x.roundRect(a,b,w,h,r)}
// backdrop: gradient, soft colour clouds, looping stars, fixed dither so dark gradients do not band once encoded
function backdrop(top,bot,clouds,seed=1,n=230){
  const s=document.createElement('canvas');s.width=W;s.height=H;const x=s.getContext('2d');const g=x.createLinearGradient(0,0,0,H);g.addColorStop(0,top);g.addColorStop(1,bot);x.fillStyle=g;x.fillRect(0,0,W,H);
  const r=R(seed);const s2=document.createElement('canvas');s2.width=W;s2.height=H;const y=s2.getContext('2d');y.globalCompositeOperation='lighter';for(const [cx,cy,rad,col,a] of clouds){for(let i=0;i<26;i++){const an=r()*TAU,d=Math.sqrt(r())*rad*.72,q=rad*(.24+.42*r());const px=cx+Math.cos(an)*d*1.35,py=cy+Math.sin(an)*d*.72;const k=y.createRadialGradient(px,py,0,px,py,q);k.addColorStop(0,rgba(col,a*.13));k.addColorStop(.5,rgba(col,a*.05));k.addColorStop(1,rgba(col,0));y.fillStyle=k;y.fillRect(px-q,py-q,q*2,q*2)}}
  x.globalCompositeOperation='lighter';x.filter='blur(48px)';x.drawImage(s2,0,0);x.filter='none';x.globalCompositeOperation='source-over';const im=x.getImageData(0,0,W,H);for(let i=0;i<im.data.length;i+=4){const d=(r()-.5)*3.4;im.data[i]+=d;im.data[i+1]+=d;im.data[i+2]+=d}x.putImageData(im,0,0);
  const st=Array.from({length:n},()=>({x:r()*W,y:r()*H,m:Math.pow(r(),6),p:r()*TAU,k:1+Math.floor(r()*3),w:r()<.24}));
  return (c,t,dx=0,dy=0)=>{c.drawImage(s,0,0);for(const q of st){const z=.3+q.m*1.4,px=(q.x+dx*z+W*2)%W,py=(q.y+dy*z+H*2)%H;const a=(.28+.72*q.m)*(.72+.28*Math.sin(TAU*q.k*t/D+q.p));glow(c,px,py,2.4+q.m*13,q.w?'#ffd2a4':'#cfe0ff',a)}}
}
const type=(s,p)=>s.slice(0,Math.round(s.length*cl(p)));
// 3D: yaw/pitch camera with perspective
function cam(o){const cy=Math.cos(o.yaw),sy=Math.sin(o.yaw),cp=Math.cos(o.pitch),sp=Math.sin(o.pitch);return(x,y,z)=>{const X=x*cy+z*sy,Z=-x*sy+z*cy,Y=y*cp-Z*sp,Q=y*sp+Z*cp,k=o.f/(o.f+Q+o.dist);return{x:o.cx+X*k,y:o.cy+Y*k,k,z:Q}}}
const css=document.createElement('style');css.textContent=`@font-face{font-family:Mona;src:url(../../assets/fonts/mona-sans.woff2);font-weight:200 900;font-stretch:75% 125%}
*{box-sizing:border-box;margin:0}body{width:${W}px;height:${H}px;overflow:hidden;background:${C.space};font:500 24px/1.32 Mona;color:${C.star};letter-spacing:-.012em;-webkit-font-smoothing:antialiased}
#stage{position:absolute;inset:0;z-index:3;perspective:1700px;perspective-origin:64% 46%;transform-style:preserve-3d}#stage>*{position:absolute;transform-style:preserve-3d}
.lt{background:#eef1f6;color:${C.ink};border-radius:26px;box-shadow:0 40px 90px rgba(2,6,20,.55),0 0 0 1.5px rgba(255,255,255,.35) inset}
.dk{background:rgba(8,18,46,.86);color:${C.star};border-radius:24px;box-shadow:0 30px 80px rgba(2,6,20,.5),0 0 0 1.5px rgba(183,198,226,.24) inset}
.mut{color:#52617f}.dk .mut{color:#9fb1d4}b{font-weight:680}`;document.head.append(css);
window.ready=async f=>{await document.fonts.load('600 24px Mona');await document.fonts.ready;f&&await f();window.isReady=true};
