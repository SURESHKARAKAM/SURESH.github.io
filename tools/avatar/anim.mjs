// The performance: lip shapes from the voice timings, gestures, looks and blinks. Edit the score `S` to change the acting.
import fs from 'fs'; import { fileURLToPath } from 'url'; process.chdir(fileURLToPath(new URL('.', import.meta.url))); import {pose,REST_R,REST_L,nor,add,mul} from './pose.mjs';
const TAU=Math.PI*2;
const V=JSON.parse(fs.readFileSync('voice.json')),FPS=30,T=V.total,IDLE=7,SUB=8,cl=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),mix=(a,b,t)=>a+(b-a)*t,sm=t=>{t=cl(t);return t*t*(3-2*t)};
const word=(w,n=0)=>V.words.filter(x=>x[1].toLowerCase()===w.toLowerCase())[n][0]; const P=V.phr;
/* ---- lips: SAPI viseme -> jaw, wide, round, closure ---- */
const M={0:[0,.15,0,0],1:[.55,.25,0,0],2:[.80,.12,0,0],3:[.58,.05,.50,0],4:[.42,.50,0,0],5:[.34,.05,.38,0],6:[.20,.85,0,0],7:[.16,0,1,0],8:[.44,0,.82,0],9:[.72,.05,.38,0],10:[.50,.05,.60,0],11:[.72,.32,0,0],12:[.30,.2,0,0],13:[.20,.05,.45,0],14:[.30,.35,0,0],15:[.06,.62,0,0],16:[.12,.05,.60,0],17:[.18,.32,0,0],18:[.02,.30,0,.55],19:[.15,.42,0,0],20:[.27,.25,0,0],21:[-.06,.10,.08,1]};
const DT=1/240,NS=Math.ceil(T/DT)+1,raw=[0,1,2,3].map(()=>new Float32Array(NS)); raw[1].fill(.15);
V.vis.forEach((v,i)=>{const n=V.vis[i+1],a=v[0]-.045,b=Math.max(a+.03,Math.min((n?n[0]:T)-.045,v[2]?a+.42:T));for(let k=Math.max(0,a/DT|0);k<Math.min(NS,b/DT);k++)for(let c=0;c<4;c++)raw[c][k]=(M[v[2]]||M[0])[c]});
const blur=(x,s)=>{const r=Math.ceil(s*2.6/DT),w=[];let sum=0;for(let i=-r;i<=r;i++){const g=Math.exp(-.5*(i*DT/s)**2);w.push(g);sum+=g}const o=new Float32Array(NS);for(let i=0;i<NS;i++){let a=0;for(let j=-r;j<=r;j++)a+=x[cl(i+j,0,NS-1)]*w[j+r];o[i]=a/sum}return o};
const lips=[blur(raw[0],.030),blur(raw[1],.045),blur(raw[2],.045),blur(raw[3],.016)];
const loud=t=>{const i=t*100;let m=0;for(let k=-6;k<=6;k++)m+=V.env[cl(Math.round(i+k),0,V.env.length-1)]||0;return cl(m/13/.075,0,1.25)};
/* ---- key poses ---- */
const mir=o=>({w:[-o.w[0],o.w[1],o.w[2]],p:o.p&&[-o.p[0],o.p[1],o.p[2]],f:[-o.f[0],o.f[1],o.f[2]],n:[-o.n[0],o.n[1],o.n[2]],c:o.c,s:o.s,pt:o.pt||0});
const K={rest:{...REST_R,c:.42,s:.2},wave:{w:[-1.46,-1.12,.66],p:[-.35,-1,-.1],f:[-.12,1,.04],n:[.05,0,1],c:.10,s:.85},heart:{w:[-.66,-2.28,.94],p:[-1,-.55,-.2],f:[.80,.40,.10],n:[.10,.05,-1],c:.22,s:.35},
 open:{w:[-1.44,-2.06,.72],p:[-.5,-1,-.3],f:[-.70,.52,.42],n:[.30,.66,.68],c:.12,s:.65},mid:{w:[-.76,-2.86,1.00],p:[-.9,-.7,-.4],f:[.28,.34,.88],n:[.45,.80,-.2],c:.42,s:.35},
 build:{w:[-.60,-2.52,1.04],p:[-1,-.5,-.3],f:[.10,.48,.86],n:[1,.05,.05],c:.36,s:.42},present:{w:[-.96,-2.60,.96],p:[-.8,-.9,-.3],f:[-.50,.42,.74],n:[.25,.86,.34],c:.20,s:.55},
 doc:{w:[-.74,-2.60,1.00],p:[-.8,-.9,-.3],f:[.62,.10,.62],n:[.05,.95,.25],c:.16,s:.35},tap:{w:[-.52,-2.18,1.08],p:[-1,-.35,-.3],f:[.60,-.42,.66],n:[-.1,-.75,-.4],c:.6,s:.2,pt:1},
 stop:{w:[-.86,-1.98,1.00],p:[-.7,-1,-.2],f:[-.07,1,.10],n:[.03,-.06,1],c:.05,s:.45},down:{w:[-.86,-2.50,1.04],p:[-.8,-.9,-.3],f:[.12,-.92,.42],n:[.30,-.20,-.9],c:.6,s:.2,pt:1},give:{w:[-.92,-2.70,1.04],p:[-.8,-.9,-.3],f:[-.32,.34,.88],n:[.20,.90,.22],c:.20,s:.55}};
/* ---- score: [time, right pose, left pose, yaw, pitch, roll, smile, brow, gazeX, gazeY] ---- */
const S=[[0,'rest','rest',0,0,0,.70,.15,0,0],[.06,'wave','rest',-.05,-.04,-.07,1,.70,0,0],[P[1][1]-.28,'heart','rest',.05,.02,.06,.95,.35,0,0],[P[2][0]-.12,'open','open',.12,-.07,.02,.95,.65,.30,.35],[P[2][0]+.95,'open','open',-.13,-.06,-.03,.95,.55,-.25,.30],[P[2][1]-.30,'open','open',0,0,0,1,.45,0,0],
 [P[3][0]-.12,'mid','mid',-.05,.02,-.02,.70,.25,0,0],[word('Capgemini')-.15,'mid','present',.07,0,.03,.75,.40,0,0],[P[4][0]-.05,'mid','mid',.02,.03,.03,.85,.30,0,0],
 [P[5][0]-.18,'build','build',.05,.03,.02,.70,.45,0,0],[P[6][0]-.05,'present','build',-.07,.01,-.03,.75,.35,0,0],[P[7][0]+.45,'build','present',.06,.01,.02,.80,.40,0,0],
 [P[8][0]-.15,'mid','doc',.03,.02,.02,.60,.35,0,0],[word('approved')-.25,'tap','doc',.12,.09,.05,.60,.30,.28,-.55],[P[8][1]-.25,'tap','doc',.02,.02,.02,.70,.45,0,0],[P[9][0]-.18,'present','present',-.06,-.02,-.03,.85,.60,0,0],
 [P[10][0]-.15,'mid','mid',.05,.02,.04,.60,.30,0,0],[word('person')-.22,'stop','mid',-.05,.02,-.02,.42,.30,0,0],[P[11][1]-.10,'stop','mid',.02,.05,.02,.65,.25,0,0],
 [P[12][0]-.22,'down','rest',.02,.13,.03,.75,.45,-.12,-.70],[P[12][1]-.12,'down','rest',0,.05,.02,.85,.55,0,0],[P[13][0]+.05,'give','give',.04,0,-.03,.95,.55,0,0],[P[13][1]+.10,'give','give',0,.07,.02,1,.40,0,0],[P[13][1]+.55,'rest','rest',0,0,0,.80,.18,0,0]];
const at=t=>{let r=S[0];for(const s of S)if(s[0]<=t)r=s;return r};
const beats=['Suresh','Karakam','universe','engineer','Capgemini','Hyderabad','agents','Copilot','Azure','answer','approved','documents','sources','person','critical','show','built'].flatMap(w=>V.words.filter(x=>x[1].toLowerCase()===w.toLowerCase()).map(x=>x[0]+.05));
const blinkT=[.62,P[1][1]+.10,P[2][1]+.12,P[3][0]+1.2,P[4][1]+.16,P[6][1]+.05,P[7][1]+.14,P[8][1]+.05,P[9][1]+.1,P[11][0]+.7,P[12][0]-.18,P[13][1]+.2];
const blink=(t,L)=>{let b=0;for(const x of L){const d=t-x;if(d>-.07&&d<.19)b=Math.max(b,d<0?sm(d/.07+1):d<.03?1:1-sm((d-.03)/.16))}return b};
// second-order follow so the body has weight
class Sp{constructor(v,w,z=.82){this.v=[...v];this.d=v.map(()=>0);this.w=w;this.z=z}to(x,h){this.v=this.v.map((v,i)=>{const a=this.w*this.w*(x[i]-v)-2*this.z*this.w*this.d[i];this.d[i]+=a*h;return v+this.d[i]*h});return this.v}}
const nz=(t,s)=>Math.sin(t*1.13+s)*.5+Math.sin(t*2.07+s*2.3)*.3+Math.sin(t*3.31+s*4.1)*.2;
const L=n=>mir(K[n]);const arr=o=>[...o.w,...o.p,...o.f,...o.n,o.c,o.s,o.pt||0];
const R0=arr(K.rest),L0=arr(L('rest'));const sr=new Sp(R0,7.8,.80),sl=new Sp(L0,7.4,.82),hd=new Sp([0,0,0],7.2,.85),fc=new Sp([.70,.15],8),gz=new Sp([0,0],22,1);
const un=v=>pose({w:v[0].slice(0,3),p:v[0].slice(3,6),f:v[0].slice(6,9),n:v[0].slice(9,12)},{w:v[1].slice(0,3),p:v[1].slice(3,6),f:v[1].slice(6,9),n:v[1].slice(9,12)});
const out=[];const r3=x=>Array.isArray(x)?x.map(r3):typeof x==='object'?Object.fromEntries(Object.entries(x).map(([k,v])=>[k,r3(v)])):Math.round(x*1e4)/1e4;const N=Math.round(T*FPS);
for(let i=0;i<N;i++){let t=i/FPS;for(let k=0;k<SUB;k++){const h=1/FPS/SUB,u=t-(SUB-1-k)*h,s=at(u);const a=arr(K[s[1]]),b=arr(L(s[2]));
   if(s[1]==='wave'){const q=u-.48;if(q>0){const o=Math.sin(q*TAU*1.75);a[0]+=-.02+.11*o;a[6]+=.40*o;a[8]+=.02}}
   if(s[1]==='down'){const q=u-P[12][0];a[1]-=.16*Math.max(0,Math.sin(q*TAU*2.0))*(q>0&&q<1.1)}
   let nod=0;for(const x of beats){const d=u-x;if(d>-.05&&d<.45)nod+=Math.sin(cl((d+.05)/.5)*Math.PI)*.055}
   if(s[1]!=='wave'&&s[1]!=='rest'&&s[1]!=='stop'){a[1]-=nod*1.15}if(s[2]!=='rest')b[1]-=nod*1.05;
   const shake=(s[1]==='stop')?Math.sin((u-word('before'))*TAU*1.35)*.055*sm((u-word('before'))/.2)*(1-sm((u-word('runs')-.1)/.3)):0;
   sr.to(a,h);sl.to(b,h);hd.to([s[3]+shake+.022*nz(u,1),s[4]+nod+.014*nz(u,5),s[5]+.016*nz(u,9)],h);fc.to([s[6],s[7]+nod*3.2],h);gz.to([s[8]-shake*.8,s[9]],h)}
  const f0=Math.min(1,i/8),f1=Math.min(1,(N-i)/26);const j=cl(Math.round(t/DT),0,NS-1),ld=.72+.36*loud(t);const cz=lips[3][j];let jaw=lips[0][j]*ld;jaw=jaw*(1-cz)-.20*cz;const smile=fc.v[0];
  const g=v=>v*sm(f1);const ra=sr.v.map((v,q)=>mix(R0[q],v,sm(f1))),la=sl.v.map((v,q)=>mix(L0[q],v,sm(f1)));
  const br=.5+.5*Math.sin(t/3.5*TAU-1.2);
  out.push({m:[jaw,lips[1][j]*(1-lips[2][j]*.6),lips[2][j],mix(.80,smile,sm(f1))*(1-.32*lips[2][j]-.12*Math.max(jaw,0))],f:[blink(t,blinkT),mix(.18,fc.v[1],sm(f1)),g(gz.v[0]),g(gz.v[1])],h:hd.v.map(g),b:[g(.05*hd.v[0]/.12*.9+.010*nz(t,3)),g(.020*hd.v[2]/.06+.006*nz(t,7)),br],a:un([ra,la]),hd:[ra[12],ra[13],la[12],la[13]],pt:[ra[14],la[14]]});}
// idle: starts and ends on the same rest pose
const NI=0;for(let i=0;i<NI;i++){const t=i/FPS,w=TAU*t/IDLE,e=Math.sin(w/2)**2;const br=.5+.5*Math.sin((T/3.5)*TAU-1.2+TAU*2*t/IDLE);const yw=.055*Math.sin(w)*e*1.6,pt=.02*Math.sin(w*2)*e,rl=.030*Math.sin(w+1.2)*e-.0;
 const dy=.05*Math.sin(w*2)*e,a=[...R0],b=[...L0];a[1]+=dy;b[1]+=dy;const lookx=.24*win(t,2.4,3.7),looky=.10*win(t,2.4,3.7);
 out.push({m:[0,.15,0,.80+.12*Math.sin(w)*e],f:[blink(t,[1.35,2.36,3.78,5.7]),.18+.22*win(t,3.7,5.0),lookx,looky],h:[yw+lookx*.25,pt,rl],b:[yw*.35,rl*.3,br],a:un([a,b]),hd:[R0[12],R0[13],L0[12],L0[13]],pt:[0,0]});}
function win(t,a,b){return sm((t-a)/.25)*(1-sm((t-b)/.35))}
fs.writeFileSync('frames.json',JSON.stringify(r3(out)));let mx=0,wh=0;for(let i=1;i<out.length;i++)for(let k of [2,7]){const d=Math.hypot(...out[i].a[k].map((v,q)=>v-out[i-1].a[k][q]));if(d>mx){mx=d;wh=i}}
console.log(N,'intro +',NI,'idle frames | fastest hand move',mx.toFixed(3),'units/frame at',(wh/FPS).toFixed(2)+'s','| seam',JSON.stringify([out[N-1].h.map(v=>+v.toFixed(4)),out.at(-1).h.map(v=>+v.toFixed(4))]));
