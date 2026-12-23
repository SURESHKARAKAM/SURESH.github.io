// two-bone arm solver and pose helpers shared by stills and animation
export const sub=(a,b)=>a.map((v,i)=>v-b[i]),add=(a,b)=>a.map((v,i)=>v+b[i]),mul=(a,k)=>a.map(v=>v*k),dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],len=a=>Math.hypot(...a),nor=a=>mul(a,1/(len(a)||1)),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
export const SR=[-1.06,-1.90,-.26],SL=[1.06,-1.90,-.26],L1=1.02,L2=.96;
export function arm(S,W,pole){let d=sub(W,S),l=Math.min(len(d),L1+L2-.02);const u=nor(d);W=add(S,mul(u,l));const a=(L1*L1-L2*L2+l*l)/(2*l),h=Math.sqrt(Math.max(L1*L1-a*a,0));let p=sub(pole,mul(u,dot(pole,u)));p=nor(p);return[S,add(add(S,mul(u,a)),mul(p,h)),W]}
export function hand(F,N){F=nor(F);N=nor(sub(N,mul(F,dot(N,F))));return[F,N]}
export function pose(r,l){const a=arm(SR,r.w,r.p||[-.6,-1,-.25]),b=arm(SL,l.w,l.p||[.6,-1,-.25]);return[...a,...hand(r.f,r.n),...b,...hand(l.f,l.n)]}
export const REST_R={w:[-1.22,-3.80,.02],p:[-1,-.1,-.4],f:[0,-1,.10],n:[.9,0,.45]},REST_L={w:[1.22,-3.80,.02],p:[1,-.1,-.4],f:[0,-1,.10],n:[-.9,0,.45]};
