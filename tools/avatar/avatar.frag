#version 300 es
precision highp float; precision highp int; out vec4 o;
uniform vec2 uRes; uniform vec4 uView;            // centre x,y  height  AA
uniform vec4 uMouth;                               // jaw, wide, round, smile
uniform vec4 uFace;                                // blink, brow, gazeX, gazeY
uniform vec3 uHead;                                // yaw, pitch, roll
uniform vec3 uBody;                                // yaw, lean, breath
uniform vec3 uArm[10];                             // per side: shoulder, elbow, wrist, finger direction, palm normal
uniform vec2 uPoint;uniform vec4 uHand;                                // curl, spread (his right), curl, spread (his left)
//#LIB
#define Z0 min(0,0)
float smin(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
float smax(float a,float b,float k){return -smin(-a,-b,k);}
float ell(vec3 p,vec3 r){float a=length(p/r),b=length(p/(r*r));return a*(a-1.)/b;}
float cone(vec3 p,vec3 a,vec3 b,float ra,float rb){vec3 pa=p-a,ba=b-a;float h=clamp(dot(pa,ba)/dot(ba,ba),0.,1.);return length(pa-ba*h)-mix(ra,rb,h);}
mat2 R(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
float sab(float x){return sqrt(x*x+.0012);}
vec2 U(vec2 a,vec2 b){return a.x<b.x?a:b;}
const float HW=1.075;
vec3 hw(vec3 p){p.x/=HW;return p;}
const vec3 EYE=vec3(.280,-.004,.492); const float ER=.180;
vec3 EV(vec3 s){return (s-EYE)*vec3(HW,1.,1.);}
vec3 jawWarp(vec3 p){float w=smoothstep(-.44,-.66,p.y)*smoothstep(-.35,.25,p.z);p.y+=uMouth.x*.17*w;p.z+=uMouth.x*.03*w;return p;}
float hairline(vec3 p){float h=.545+.035*sin(p.x*7.+1.2)-.02*p.x;h=mix(h,.36,smoothstep(.46,.24,p.z));h=mix(h,-.12,smoothstep(.21,.07,p.z));return mix(h,-.62,smoothstep(-.12,-.30,p.z));}
float sdSkin(vec3 p){
  vec3 j=jawWarp(p),q=vec3(sab(j.x),j.yz),s=vec3(sab(p.x),p.yz);float sm0=uMouth.w;
  float d=ell(p-vec3(0.,.16,-.17),vec3(.635,.70,.78));
  d=smin(d,ell(j-vec3(0.,-.30,.06),vec3(.622,.635,.590)),.22);
  d=smin(d,ell(q-vec3(.318+.012*sm0,-.335+.040*sm0,.335+.018*sm0),vec3(.262,.230,.235)),.16);
  d=smin(d,ell(q-vec3(.335,-.655,.12),vec3(.235,.235,.30)),.22);
  d=smin(d,ell(j-vec3(0.,-.815,.365),vec3(.255,.185,.185)),.20);
  d=smin(d,cone(s,vec3(.08,.165,.575),vec3(.43,.15,.415),.070,.055),.15);
  d=smax(d,-ell(s-vec3(.282,.022,.730),vec3(.205,.128,.165)),.13);
  float n=cone(p,vec3(0.,.09,.585),vec3(0.,-.175,.765),.052,.085);
  n=smin(n,ell(p-vec3(0.,-.215,.775),vec3(.122,.098,.105)),.07);
  n=smin(n,ell(s-vec3(.122,-.250,.672),vec3(.076,.062,.088)),.055);
  d=smin(d,n,.075);
  d=smax(d,-ell(s-vec3(.066,-.312,.742),vec3(.038,.020,.042)),.022);
  // lids
  vec3 e=EV(s);float r=length(e);float bl=uFace.x;float up=mix(.50,-.26,bl),lo=mix(-.47,-.30,bl)+uMouth.w*.13;
  e.y-=.10*e.x*e.x*4.;                                                       // almond shape
  float lu=max(abs(r-ER-.012)-.013,-(e.y*cos(up)-e.z*sin(up)));float ll=max(abs(r-ER-.007)-.008,(e.y*cos(lo)-e.z*sin(lo)));
  float back=smoothstep(-.02,.10,e.z);float lids=smin(lu,ll+.0,.012);d=smin(d,mix(1.,min(lu,1.),step(.0,back)),.034);d=smin(d,ll,.060);
  // mouth: lips, then the opening
  float sm=uMouth.w,w=.165+.050*uMouth.y-.075*uMouth.z+.062*sm;float cy=-.505;vec3 m=p-vec3(0.,cy,.0);m.y-=sm*1.45*m.x*m.x-sm*.012;
  float hh=.008+.115*uMouth.x+.018*uMouth.z+.036*sm;
  float zf=.665-.62*m.x*m.x+.045*uMouth.z;
  vec3 lp=vec3(m.x,m.y+hh*.95+.030,m.z-zf);float lip=length(vec2(lp.y,lp.z*.9))-.047*sqrt(max(1.-pow(abs(m.x)/(w*1.16),2.2),.0))+.004;lip=max(lip,abs(m.x)-w*1.16);
  vec3 up2=vec3(m.x,m.y-hh*.35-.026,m.z-zf+.004);float ul=length(up2.yz)-.034*sqrt(max(1.-pow(abs(m.x)/(w*1.14),2.2),.0))+.004;ul=max(ul,abs(m.x)-w*1.16);
  d=smin(d,min(lip,ul),.045);
  vec3 fo=vec3(sab(p.x),p.yz);float fold=cone(fo,vec3(.175,-.250,.700),vec3(.375,-.470,.570),.012,.020);d=smax(d,-fold,.075*(.35+.65*sm));
  hh=max(hh,.004);float cav=(length((m.xy-vec2(0.,-hh*.30))/vec2(w,hh))-1.)*hh;cav=max(max(cav,abs(m.z-.60)-.30),abs(m.x)-w*1.02);d=smax(d,-cav,min(.022,hh*.8));
  // ears
  vec3 a=s-vec3(.668,-.200,-.070);a.xz=R(-.62)*a.xz;a.xy=R(.10)*a.xy;float er=ell(a,vec3(.052,.232,.150));er=smax(er,-ell(a-vec3(.060,.030,.006),vec3(.052,.150,.092)),.030);er=smin(er,ell(a-vec3(.018,-.02,.062),vec3(.026,.060,.036)),.03);
  d=smin(d,er,.050);
  d=smin(d,cone(p,vec3(0.,-.70,-.14),vec3(0.,-1.80,-.24),.425,.44),.14);
  return d;
}
float strands(vec3 p,float f){return gn(vec3(p.x*f,p.y*f*.16,p.z*f*.32));}
float sdHair(vec3 p){
  float d=ell(p-vec3(0.,.245,-.185),vec3(.700,.70,.815));                       // short sides
  vec3 t=p-vec3(0.,.655,.03);t.y-=.05*sin(p.x*3.4+.6);d=smin(d,ell(t-vec3(0.,.010,-.045),vec3(.640,.330,.615)),.16);
  float top=smoothstep(.25,.75,p.y);
  vec3 f=p;f.x+=.22*(p.z-.3)*sin(p.x*2.)+.10*gn(p*2.6+3.);                       // comb direction
  float cl=gn(vec3(f.x*6.2,f.y*1.5+f.z*1.8,3.));float cl2=gn(vec3(f.x*12.5+4.,f.y*2.6+f.z*3.,9.));
  d-=top*(.075*cl+.040*cl2)+.010*gn(vec3(p.x*30.,p.y*9.,p.z*22.))*(1.-top*.4);
  d-=(.0060*sin(f.x*105.+9.*gn(p*4.))+.0045*sin(f.x*190.+14.*gn(p*5.)))*top;
  d=smax(d,hairline(p)-p.y+(.105*gn(vec3(p.x*8.5+1.7,p.z*6.,2.))+.050*gn(vec3(p.x*21.,p.z*13.,5.)))*smoothstep(.0,.35,p.z)+.022*gn(vec3(p.x*31.,p.z*19.,5.)),.150);
  return d;
}
float sdBrow(vec3 p){vec3 q=vec3(abs(p.x),p.yz);float b=uFace.y*.075;q.y-=b;
  q.y-=b*.30*smoothstep(.10,.34,q.x);float d=cone(q,vec3(.128,.166,.650),vec3(.312,.204,.588),.036,.040);d=smin(d,cone(q,vec3(.312,.204,.588),vec3(.482,.150,.462),.040,.014),.06);return d-.006*strands(vec3(p.y*1.8,p.x*2.4,p.z),26.);}
float sdTache(vec3 p){vec3 q=vec3(abs(p.x),p.yz);q.y-=.018*uMouth.w*q.x*3.-.010*uMouth.x;q.x*=1.-.05*uMouth.y+.10*uMouth.z;
  float d=cone(q,vec3(.010,-.372,.735),vec3(.165,-.400,.712),.058,.066);d=smin(d,cone(q,vec3(.165,-.400,.712),vec3(.292,-.478,.590),.066,.050),.05);d=smin(d,cone(q,vec3(.292,-.478,.590),vec3(.338,-.580,.520),.050,.018),.045);
  float s=gn(vec3(q.x*34.-q.y*20.,q.y*9.+q.x*7.,q.z*8.));return d-.013*s-.006*gn(q*vec3(70.,22.,20.));}
float sdGoat(vec3 p){vec3 j=jawWarp(p);float d=ell(j-vec3(0.,-.865,.430),vec3(.232,.128,.165));d=smin(d,ell(j-vec3(0.,-.672,.628),vec3(.098,.046,.040)),.05);
  return d-.013*gn(vec3(j.x*36.,j.y*9.,j.z*18.))-.006*gn(j*vec3(80.,24.,30.));}
vec2 mapHead(vec3 p){
  vec2 h=vec2(sdSkin(p),1.);
  h=U(h,vec2(sdHair(p),2.));h=U(h,vec2(min(sdBrow(p),min(sdTache(p),sdGoat(p))),2.5));
  vec3 s=vec3(abs(p.x),p.yz);h=U(h,vec2(length(EV(s))-ER,3.));
  float J=uMouth.x;float tz=.52-.5*p.x*p.x;h=U(h,vec2(max(ell(vec3(p.x,p.y+.484-uMouth.w*(1.45*p.x*p.x-.012),p.z-(tz-.018)),vec3(.225,.040,.150)),-1.),4.));
  h=U(h,vec2(ell(p-vec3(0.,-.590-.125*J,.40),vec3(.140,.040,.165)),5.));
  h=U(h,vec2(length(s-vec3(.700,-.372,.030))-.019,9.));
  return h;
}

float tri(vec3 p,vec3 a,vec3 b,vec3 c){vec3 ba=b-a,pa=p-a,cb=c-b,pb=p-b,ac=a-c,pc=p-c,n=cross(ba,ac);
 return sqrt((sign(dot(cross(ba,n),pa))+sign(dot(cross(cb,n),pb))+sign(dot(cross(ac,n),pc))<2.)?min(min(dot(ba*clamp(dot(ba,pa)/dot(ba,ba),0.,1.)-pa,ba*clamp(dot(ba,pa)/dot(ba,ba),0.,1.)-pa),dot(cb*clamp(dot(cb,pb)/dot(cb,cb),0.,1.)-pb,cb*clamp(dot(cb,pb)/dot(cb,cb),0.,1.)-pb)),dot(ac*clamp(dot(ac,pc)/dot(ac,ac),0.,1.)-pc,ac*clamp(dot(ac,pc)/dot(ac,ac),0.,1.)-pc)):dot(n,pa)*dot(n,pa)/dot(n,n));}
// hand: wrist at origin, fingers +y, palm faces +z, thumb +x
float sdHand(vec3 p,float curl,float spr,float pt){
  float d=length(max(abs(p-vec3(0.,.195,0.))-vec3(.108,.110,.006),0.))-.056;
  d=smin(d,ell(p-vec3(.105,.120,.030),vec3(.078,.115,.062)),.05);d=smin(d,cone(p,vec3(0.,-.06,0.),vec3(0.,.10,0.),.098,.100),.07);
  for(int i=Z0;i<4;i++){float f=float(i);float x=-.123+.082*f;float ln=i==0?.215:i==1?.285:i==2?.305:.275;float rd=i==0?.040:.046;
    vec3 q=p-vec3(x,.300-.012*abs(f-1.8),0.);float a=(f-1.6)*spr*.17;q.xy=R(a)*q.xy;float c=mix(curl*(1.+.10*(1.5-f)),i==3?.04:1.55,pt);
    q.yz=R(-c*.95)*q.yz;d=smin(d,cone(q,vec3(0.),vec3(0.,ln*.5,0.),rd,rd*.95),.022);q-=vec3(0.,ln*.5,0.);q.yz=R(-c*1.15)*q.yz;d=smin(d,cone(q,vec3(0.),vec3(0.,ln*.5,0.),rd*.95,rd*.82),.012);}
  vec3 t=p-vec3(.120,.085,.030);t.xy=R(.72+.22*spr)*t.xy;t.yz=R(-.25-.35*max(curl,pt*1.3))*t.yz;d=smin(d,cone(t,vec3(0.),vec3(0.,.155,0.),.056,.050),.045);t-=vec3(0.,.155,0.);t.xy=R(-.16)*t.xy;t.yz=R(-.45*curl)*t.yz;d=smin(d,cone(t,vec3(0.),vec3(0.,.125,0.),.050,.040),.015);
  return d;}
float wrinkle(vec3 p){vec3 q=p*vec3(1.7,2.7,1.7);q+=.5*gn(p*1.3+4.);float a=1.-abs(gn(q))*2.1,b=1.-abs(gn(q*2.3+7.))*2.1;return a*a*.62+b*b*.30;}
const vec3 CA=vec3(.300,-1.365,.235),CB=vec3(.520,-1.315,-.120),CC=vec3(.452,-1.800,.392),CD=vec3(.655,-1.500,.085);
vec2 mapBody(vec3 p){
  vec3 s=vec3(sab(p.x),p.yz);float br=uBody.z*.018;
  float chest=ell(p-vec3(0.,-2.46,-.23),vec3(1.00+br,.98,.61+br));
  float base=smin(chest,ell(p-vec3(0.,-3.40,-.19),vec3(.93,1.10,.61)),.35);base=smin(base,ell(p-vec3(0.,-4.35,-.19),vec3(.95,.85,.61)),.3);
  float cl=smin(base,cone(s,vec3(0.,-1.42,-.27),vec3(.86,-1.80,-.27),.300,.300),.30);
  vec2 res=vec2(base+.045,1.);                                              // skin under the shirt
  float bb=1e3,arm=1e3;vec2 sk=vec2(1e3,1.);
  for(int k=Z0;k<2;k++){vec3 S=uArm[k*5],E=uArm[k*5+1],W=uArm[k*5+2],F=uArm[k*5+3],N=uArm[k*5+4];
    float b=min(cone(p,S,E,.46,.40),cone(p,E,W+F*.32,.38,.42));if(b>.22){cl=min(cl,b);sk.x=min(sk.x,b);continue;}
    vec3 M=mix(E,W,.20);float up=cone(p,S,E,.330,.262);up=smin(up,cone(p,E,M,.262,.244),.12);cl=smin(cl,up,k==0?.16:.16);
    vec3 ax=normalize(W-E);float hq=dot(p-M,ax);float rq=length((p-M)-ax*hq);cl=smin(cl,length(vec2(max(abs(hq-.01)-.055,0.),rq-.245))-.028,.012);   // rolled cuff
    float fa=cone(p,E,W,.200,.112);
    vec3 X=cross(F,N);if(k==1)X=-X;vec3 h=vec3(dot(p-W,X),dot(p-W,F),dot(p-W,N));float hd=sdHand(h/1.13,k==0?uHand.x:uHand.z,k==0?uHand.y:uHand.w,k==0?uPoint.x:uPoint.y)*1.13;
    float a=smin(fa,hd,.05);if(a<sk.x)sk=vec2(a,1.);
    float wq=dot(p-(W-ax*.11),ax),wr=length((p-(W-ax*.11))-ax*wq);
    if(k==1){float st=length(vec2(max(abs(wq)-.045,0.),wr-.122))-.014;vec3 wb=normalize(-N);float wx=dot(p-W,wb);vec3 fc=vec3(wq,dot(p-W,cross(ax,wb)),wx-.138);float fd=length(max(abs(fc)-vec3(.068,.060,.012),0.))-.022;if(st<sk.x)sk=vec2(st,11.);if(fd<sk.x)sk=vec2(fd,12.);}
    else{float an=atan(dot(p-W,N),dot(p-W,X));float bd=length(vec2(wq,wr-.126))-.018*(.55+.45*abs(sin(an*11.)));if(bd<sk.x)sk=vec2(bd,13.);}
  }
  cl-=.030;cl+=.0195*(.55-wrinkle(p))*smoothstep(-1.60,-3.10,p.y)*(p.z>.1?mix(.12,1.,smoothstep(.07,.30,abs(p.x-.045))):1.);
  cl-=.011*smoothstep(.012,.0,abs(p.x-.045)-.085)*step(0.,p.z)*smoothstep(-1.95,-2.05,p.y);                // placket
  float vv=(s.x-(p.y+2.12)*.60);vv=max(-vv,-(p.z-.02));cl=smax(cl,-max(s.x-(p.y+2.12)*.60,.02-p.z),.018);     // open neck
    float ne=length(vec2(length((p-vec3(0.,0.,-.21)).xz)-.0,0.));cl=smax(cl,-max(ne-.475,-(p.y+1.62)),.03);
  // collar: two folded leaves and the stand behind the neck
  vec3 cq=s;cq.z+=.02*sin(p.x*6.);float co=min(tri(cq,CA,CB,CC),tri(cq,CB,CD,CC))-.030;
  float an=atan(p.x,-(p.z+.21));float ry=length((p-vec3(0.,0.,-.21)).xz);float hs=-1.40-.16*smoothstep(1.4,2.6,abs(an));float stnd=length(vec2(max(abs(p.y-hs)-.115,0.),ry-.500))-.024;stnd=max(stnd,abs(an)-2.15);
  cl=min(cl,smin(co,stnd,.05));
  if(cl<res.x)res=vec2(cl,6.);
  // chain
  float ca=atan(p.x,p.z+.16);vec3 cp=vec3(.420*sin(ca),-1.470-.390*pow(.5+.5*cos(ca),1.6),-.16+.455*cos(ca));vec3 cd=p-cp;float ch=length(cd)-.0175*(.80+.34*abs(sin(ca*46.)));if(ch*.8<res.x)res=vec2(ch*.8,7.);
  for(int i=Z0;i<4;i++){float y=-2.34-.47*float(i);float z=-.23+.61*sqrt(max(1.-pow((y+2.46)/.98,2.),.25))+.052;if(i>1)z=.455;vec3 b=p-vec3(.045,y,z+.012);float bt=length(vec2(max(length(b.xy)-.030,0.),b.z))-.013;if(bt<res.x)res=vec2(bt,8.);}
  if(sk.x<res.x)res=sk;return res;
}

const float LIFT=.17;
vec3 toBody(vec3 p){vec3 c=vec3(0.,-3.6,-.2);p-=c;p.xy=R(uBody.y)*p.xy;p.xz=R(uBody.x)*p.xz;p+=c;p.y-=uBody.z*.012;return p;}
vec2 map(vec3 p){
  p=toBody(p);
  vec3 c=vec3(0.,-1.02,-.16),q=p-c;q.xz=R(uHead.x)*q.xz;q.yz=R(uHead.y)*q.yz;q.xy=R(uHead.z)*q.xy;
  vec2 h=p.y>-2.05?mapHead(hw(q+c)):vec2(1e3,1.);h.x*=.95;
  if(p.y<-.92||abs(p.x)>.85){vec2 b=mapBody(p-vec3(0.,LIFT,0.));if(b.x<h.x)h=b;}else h.x=min(h.x,max(p.y+.92,.0)+.12);
  return h;
}
vec3 toHead(vec3 p){p=toBody(p);vec3 c=vec3(0.,-1.02,-.16),q=p-c;q.xz=R(uHead.x)*q.xz;q.yz=R(uHead.y)*q.yz;q.xy=R(uHead.z)*q.xy;return hw(q+c);}
vec3 nrm(vec3 p,float e){vec3 n=vec3(0.);for(int i=Z0;i<4;i++){vec3 k=.5773*(2.*vec3((((i+3)>>1)&1),((i>>1)&1),(i&1))-1.);n+=k*map(p+k*e).x;}return normalize(n);}
float shadow(vec3 p,vec3 l,float k){float r=1.,t=.02+.07*h12(gl_FragCoord.xy+7.*fract(p.xy*61.));for(int i=Z0;i<46;i++){float h=map(p+l*t).x;r=min(r,k*h/t);t+=clamp(h*.75,.016,.085);if(r<.004||t>3.2)break;}r=clamp(r,0.,1.);return r*r*(3.-2.*r);}
float ao(vec3 p,vec3 n){float a=0.,s=1.;for(int i=Z0;i<5;i++){float h=.012+.115*float(i);a+=(h-map(p+n*h).x)*s;s*=.78;}return clamp(1.-1.55*a,0.,1.);}
vec4 shade(vec2 fc){
  vec2 uv=(fc-.5*uRes)/uRes.y*uView.z+uView.xy;const float D=15.;
  vec3 ro=vec3(uView.xy*.35+vec2(0.,.0),D),ta=vec3(uv,0.),rd=normalize(ta-ro);
  float t=D-2.7;vec2 h=vec2(1.);float i0=0.;for(int i=Z0;i<150;i++){h=map(ro+rd*t);if(h.x<.0009)break;t+=h.x*.72;if(t>D+2.4)break;}
  if(t>D+2.4||h.x>.02)return vec4(0.);
  vec3 p=ro+rd*t,q=toHead(p);float m=h.y;vec3 n=nrm(p,m<2.?.0022:m<3.?.0032:.0015),v=-rd;
  vec3 alb=vec3(.5),spc=vec3(0.);float sss=0.,rough=.5,sp=.0;
  bool body=q.y<-.98&&length(p.xz)>.2&&(toBody(p).y<-1.02||abs(p.x)>.80);
  if(m<1.5&&body){alb=vec3(.325,.132,.062);sss=1.;sp=.24;rough=.46;alb*=1.+.10*gn(p*9.);}
  else if(m<1.5){ // skin
    alb=vec3(.335,.138,.066);vec3 s=vec3(abs(q.x),q.yz),j=jawWarp(q);sss=1.;sp=.30;rough=.42;
    alb=mix(alb,vec3(.430,.140,.066),.62*smoothstep(.34,.0,length((s-vec3(.34,-.24,.52))*vec3(1.,1.15,.6))));   // cheeks
    alb=mix(alb,vec3(.415,.142,.070),.5*smoothstep(.17,.0,length(q-vec3(0.,-.22,.84))));
    alb=mix(alb,vec3(.42,.130,.066),.6*smoothstep(.14,.04,abs(length(s.yz-vec2(-.2,-.05))-.0))*step(.63,s.x));
    float st=smoothstep(-.40,-.62,j.y)*smoothstep(.12,.46,j.z+.25*s.x)+.55*smoothstep(-.30,-.55,j.y)*smoothstep(.30,.52,s.x);alb=mix(alb,vec3(.150,.074,.046),.36*clamp(st,0.,1.)*(.8+.35*gn(q*42.)));  // beard shadow
    alb*=1.-.18*smoothstep(.20,.02,length((s-vec3(.285,-.03,.60))*vec3(.8,1.2,.7)));                            // eye area
    float hh=.008+.115*uMouth.x+.018*uMouth.z+.036*uMouth.w,w=.165+.050*uMouth.y-.075*uMouth.z+.062*uMouth.w;vec2 lp=vec2(q.x/(w*1.12),(q.y+.505+hh*.55-uMouth.w*(1.45*q.x*q.x-.012))/(hh+.060));
    float lm=smoothstep(1.06,.82,length(lp))*smoothstep(.5,.58,q.z);alb=mix(alb,vec3(.390,.118,.092),lm*.9);sp=mix(sp,.62,lm);rough=mix(rough,.26,lm);
    vec3 e=EV(s);float r=length(e);float up=mix(.50,-.26,uFace.x);float ed=abs((e.y-.4*e.x*e.x)*cos(up)-e.z*sin(up));float la=smoothstep(.020,.007,ed)*smoothstep(ER+.045,ER+.018,r)*step(.03,e.z);alb=mix(alb,vec3(.012,.008,.007),la);
    float lid=smoothstep(ER+.05,ER+.02,r)*step(0.,e.y);alb=mix(alb,alb*vec3(.80,.72,.70),lid*.55);
  }else if(m<2.2){alb=vec3(.0150,.0112,.0100);sp=.10;rough=.46;alb*=.75+.8*gn(vec3(q.x*48.,q.y*7.,q.z*16.));}
  else if(m<2.8){alb=vec3(.0135,.0095,.0080);sp=.08;rough=.5;alb*=.8+.7*gn(q*vec3(62.,30.,26.));}
  else if(m<3.5){ // eyes
    vec3 c=vec3(sign(q.x)*EYE.x,EYE.yz),e=normalize((q-c)*vec3(HW,1.,1.));vec3 g=normalize(vec3(uFace.z*.55-sign(q.x)*.035,uFace.w*.45-.02,1.));float a=acos(clamp(dot(e,g),-1.,1.));
    alb=vec3(.80,.77,.74);alb=mix(alb,vec3(.72,.42,.36),.28*smoothstep(.55,1.1,a));
    vec3 iris=mix(vec3(.150,.062,.022),vec3(.052,.020,.009),smoothstep(.22,.56,a));float an=atan(e.y-g.y,e.x-g.x);iris*=.78+.5*gn(vec3(cos(an)*7.,sin(an)*7.,a*5.));
    iris+=vec3(.16,.070,.022)*smoothstep(.0,-.32,e.y-g.y)*smoothstep(.62,.35,a)*.8;
    alb=mix(iris,alb,smoothstep(.565,.605,a));alb=mix(vec3(.004),alb,smoothstep(.245,.285,a));alb*=mix(.45,1.,smoothstep(.0,.05,abs(a-.585)));sp=.9;rough=.06;
    float up=mix(.50,-.26,uFace.x);vec3 ee=(q-c)*vec3(HW,1.,1.);alb*=.42+.58*smoothstep(-.005,.085,-(ee.y*cos(up)-ee.z*sin(up)));                     // lid shade
  }else if(m<4.5){alb=vec3(.93,.90,.84);sp=.5;rough=.18;alb*=.78+.22*smoothstep(.45,.62,q.z);alb*=1.-.22*smoothstep(.012,.0,abs(fract(q.x/.058+.5)-.5)*.058);}
  else if(m<5.5){alb=vec3(.42,.105,.090);sp=.4;rough=.3;}
  else if(m<6.5){vec3 b=toBody(p)-vec3(0.,LIFT,0.);float wv=gn(vec3(b.x*70.,b.y*12.,b.z*40.))+gn(vec3(b.x*14.,b.y*80.,b.z*40.));alb=vec3(.0215,.0390,.1340)*(1.+.26*wv)*(1.+.22*gn(b*3.));alb*=1.-.35*smoothstep(.010,.0,abs(abs(b.x-.045)-.078)-.003)*step(b.y,-2.08)*step(0.,b.z);sp=.05;rough=.75;sss=.0;}
  else if(m<7.5){alb=vec3(.78,.46,.13);sp=1.6;rough=.20;}
  else if(m<8.5){alb=vec3(.80,.80,.78);sp=.5;rough=.3;}
  else if(m<9.5){alb=vec3(.85,.80,.70);sp=1.4;rough=.15;}
  else if(m<11.5){alb=vec3(.020,.045,.120);sp=.12;rough=.5;}
  else if(m<12.5){alb=vec3(.010,.022,.024);sp=1.;rough=.08;}
  else{vec3 b=toBody(p)-vec3(0.,LIFT,0.);float k=fract(sin(floor(atan(b.z,b.x)*9.)*17.3)*43.7);alb=k<.55?vec3(.055,.022,.014):k<.8?vec3(.62,.55,.45):vec3(.30,.12,.05);sp=.6;rough=.25;}
  if(m<1.5&&!body){float c2=ell(q-vec3(0.,-.51-.03*uMouth.x,.50),vec3(.205,max(.02+.13*uMouth.x,.018),.215));alb*=mix(vec3(.16,.05,.05),vec3(1.),smoothstep(-.02,.030,c2));}
  float occ=ao(p,n);
  vec3 L=normalize(vec3(-.48,.62,.78)),Hh=normalize(L+v);float nl=dot(n,L),sh=shadow(p+n*.014,L,7.);if(m>3.5&&m<4.5){sh=mix(sh,1.,.5);occ=mix(occ,1.,.6);}
  vec3 key=vec3(1.,.93,.84)*2.75;
  vec3 dif=mix(vec3(max(nl,0.)),pow(vec3(clamp(nl*.62+.38,0.,1.)),vec3(1.05,1.55,1.85)),sss);vec3 shc=mix(vec3(sh),pow(vec3(sh),vec3(.62,1.05,1.25)),sss);
  vec3 col=alb*dif*shc*key;
  col+=alb*(vec3(.26,.42,.82)*(.5+.5*n.y)*.62+vec3(.95,.40,.17)*(.5-.5*n.y)*.52+vec3(.9,.72,.60)*(.5+.5*n.z)*.34)*mix(occ,1.,.08)*mix(vec3(1.),vec3(1.12,.95,.88),sss*(1.-occ));
  float fr=pow(clamp(1.-dot(n,v),0.,1.),3.2);
  vec3 r1=normalize(vec3(-.85,.28,-.55)),r2=normalize(vec3(.88,.05,-.48));
  float k1=pow(clamp(dot(n,r1)*.75+.25,0.,1.),2.2)*fr,k2=pow(clamp(dot(n,r2)*.75+.25,0.,1.),2.2)*fr;
  col+=(vec3(.55,.76,1.)*k1*3.4+vec3(1.,.50,.22)*k2*3.6)*mix(vec3(.5),alb*1.6+.18,.65)*mix(.18,1.,occ);
  float nh=max(dot(n,Hh),0.),gl=mix(260.,10.,rough);float D2=pow(nh,gl)*(gl+8.)/26.;col+=key*D2*sp*(.045+.40*pow(1.-max(dot(v,Hh),0.),5.))*max(nl,0.)*sh*2.2*occ*occ;
  if(m>1.9&&m<2.9){vec3 T=normalize(vec3(.25,.9,.35)-n*dot(n,vec3(.25,.9,.35)));float th=dot(T,Hh);float a1=pow(sqrt(max(1.-th*th,0.)),46.)*smoothstep(-.4,.4,nl);col+=vec3(.40,.46,.60)*a1*.050*sh*(.6+.9*gn(vec3(q.x*42.,q.y*5.,q.z*12.)));}
  if(m>2.9&&m<3.5){vec3 rf=reflect(rd,n);float w=smoothstep(.955,.975,dot(rf,normalize(vec3(-.42,.52,.80))));w+=.35*smoothstep(.975,.99,dot(rf,normalize(vec3(.45,.10,.90))));col+=vec3(1.,.98,.95)*w*1.5;}
  col*=1.02;col=col*(1.+col/3.2)/(1.+col*.92);col=pow(max(col,0.),vec3(1./2.2));col=mix(col,col*col*(3.-2.*col),.28);
  return vec4(col,1.);
}
void main(){vec4 s=vec4(0.);int A=int(uView.w);for(int y=Z0;y<A;y++)for(int x=Z0;x<A;x++)s+=shade(gl_FragCoord.xy-.5+(vec2(x,y)+.5)/float(A));s/=float(A*A);o=vec4(s.rgb/max(s.a,1e-4),s.a);}
