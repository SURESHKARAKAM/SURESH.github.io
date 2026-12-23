/* The live sky behind the page. Raw WebGL2, no libraries.
   main.js writes to `universe.s` (the scene state); this file only draws it. */
(() => {
'use strict';

const HASH = `
float h11(float n){n=fract(n*.1031);n*=n+33.33;n*=n+n;return fract(n);}
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec3 h31(float n){vec3 q=fract(vec3(n)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xxy+q.yzz)*q.zyx);}
vec2 h22(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
`;
const HEAD = `#version 300 es
precision highp float;precision highp int;
`;
const VS_FULL = HEAD + `out vec2 v;void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);v=p;gl_Position=vec4(p*2.-1.,0.,1.);}`;

// Units everywhere: viewport height = 1, origin at the centre, y up. uA = aspect ratio.
const VS_QUAD = HEAD + `uniform vec2 uC,uS;uniform float uA;out vec2 v;
void main(){vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1);v=vec2(q.x,1.-q.y);vec2 p=uC+(q*2.-1.)*uS;gl_Position=vec4(p.x*2./uA,p.y*2.,0.,1.);}`;

const FS_NOISE = HEAD + HASH + `in vec2 v;out vec4 o;
vec2 g(vec2 i,float per,float s){i=mod(i,per);float a=h21(i+s)*6.28318;return vec2(cos(a),sin(a));}
float n(vec2 p,float per,float s){vec2 i=floor(p),f=fract(p),u=f*f*f*(f*(f*6.-15.)+10.);
 return mix(mix(dot(g(i,per,s),f),dot(g(i+vec2(1,0),per,s),f-vec2(1,0)),u.x),mix(dot(g(i+vec2(0,1),per,s),f-vec2(0,1)),dot(g(i+1.,per,s),f-1.),u.x),u.y);}
float fbm(vec2 p,float per,float s){float r=0.,a=.5;for(int i=0;i<6;i++){r+=a*n(p*per,per,s+float(i)*17.);per*=2.;a*=.5;}return r;}
float rid(vec2 p,float per,float s){float r=0.,a=.5;for(int i=0;i<6;i++){float k=1.-abs(n(p*per,per,s+float(i)*13.))*2.;r+=a*k*k;per*=2.;a*=.5;}return r;}
void main(){o=vec4(fbm(v,4.,1.)*.9+.5,rid(v,4.,40.),fbm(v,4.,90.)*.9+.5,fbm(v,16.,140.)*.9+.5);}`;

const FS_SKY = HEAD + `in vec2 v;out vec4 o;uniform sampler2D uN;uniform vec3 uTop,uBot,uHz;uniform float uAmt,uA,uT;uniform vec2 uOff;
void main(){vec3 c=mix(uBot,uTop,smoothstep(.12,.98,v.y));
 vec2 p=vec2(v.x*uA,v.y)*.42+uOff;vec2 w=texture(uN,p*.7+uT*.0008).rb-.5;
 float a=texture(uN,p+w*.35).r,b=texture(uN,p*1.9-w*.5+.3).g,d=texture(uN,p*.6+w*.2+.61).b;
 float m=smoothstep(.42,.86,a)*.75+smoothstep(.5,.95,d)*.5;
 c+=uHz*uAmt*m*(.45+.9*b*b);o=vec4(c,1.);}`;

const VS_STAR = HEAD + HASH + `uniform float uTravel,uA,uPx,uTime,uDim;uniform vec2 uPan;out vec3 vC;out float vB;
void main(){float i=float(gl_VertexID);vec3 h=h31(i+1.7),k=h31(i*1.37+91.);
 float z=mix(.55,7.5,fract(h.z-uTravel));vec2 X=(h.xy*2.-1.)*vec2(uA*.62,.62)*7.5;
 X=mod(X-uPan*7.5+vec2(uA*.62,.62)*7.5,vec2(uA*1.24,1.24)*7.5)-vec2(uA*.62,.62)*7.5;
 vec2 p=X/z;float mag=pow(k.x,7.);float s=(.55+2.6*mag)*2.1/sqrt(z);
 float f=smoothstep(7.5,5.6,z)*smoothstep(.55,1.2,z);
 vec3 c=k.y<.34?vec3(.66,.79,1.):k.y<.72?vec3(.95,.97,1.):k.y<.9?vec3(1.,.9,.74):vec3(1.,.72,.5);
 float tw=1.-.28*(.5+.5*sin(uTime*(.6+1.9*k.z)+i));
 vC=c*(.34+.9*mag+.22*k.z)*f*tw*uDim;vB=0.;
 gl_Position=vec4(p.x*2./uA,p.y*2.,0.,1.);gl_PointSize=max(s*uPx*2.4,2.);}`;
const FS_STAR = HEAD + `in vec3 vC;in float vB;out vec4 o;void main(){vec2 p=gl_PointCoord*2.-1.;float r=dot(p,p);
 float g=exp(-r*6.5)+.55*exp(-r*28.);o=vec4(vC*g*smoothstep(1.,.6,r),0.);}`;

// Bright foreground stars with the eight-point diffraction pattern of a hexagonal-mirror telescope.
const VS_FLARE = HEAD + HASH + `uniform float uA,uPx,uTime,uDim,uP;uniform vec2 uPan,uPar;uniform vec4 uF[16];out vec3 vC;out float vT;
void main(){vec4 f=uF[gl_VertexID];float i=float(gl_VertexID);vec3 k=h31(i*3.1+5.);
 vec2 p=vec2((fract(f.x-uPan.x*.5/f.w)*1.1-.55)*uA,fract((f.y+.56-uPan.y*1.5/f.w)/1.12)*1.12-.56)*(1.+uP*.55/f.w)+uPar*.012/f.w+vec2(0.,-uP*.10);
 float s=f.z*(1.+.06*sin(uTime*(.5+k.x)+i*2.));vT=k.y;
 vC=mix(vec3(.72,.84,1.),vec3(1.,.83,.62),step(.62,k.z))*uDim;
 gl_Position=vec4(p.x*2./uA,p.y*2.,0.,1.);gl_PointSize=s*uPx;}`;
const FS_FLARE = HEAD + `in vec3 vC;in float vT;out vec4 o;
float sp(vec2 p,float a,float l,float w){vec2 d=vec2(cos(a),sin(a));float x=abs(dot(p,d)),y=abs(dot(p,vec2(-d.y,d.x)));return exp(-y*w)*exp(-x*l)*(.8+.2*cos(x*52.));}
void main(){vec2 p=gl_PointCoord*2.-1.;p.y=-p.y;float r=length(p);
 float s=sp(p,1.5708,3.6,120.)+sp(p,.5236,3.6,120.)+sp(p,2.618,3.6,120.)+.42*sp(p,0.,6.5,130.);
 float c=exp(-r*r*900.)*2.4+exp(-r*15.)*.85+exp(-r*5.)*.075;
 vec3 col=vC*(s*.92+c)+vec3(1.)*exp(-r*r*1500.);o=vec4(col*smoothstep(1.,.72,r),0.);}`;

const FS_GAS = HEAD + `in vec2 v;out vec4 o;uniform sampler2D uT,uN;uniform float uTime,uW,uF;uniform vec3 uTint,uLow;uniform vec2 uLowR;
void main(){vec2 w=texture(uN,v*vec2(1.3,.6)+vec2(uTime*.0040,uTime*.0022)).rb-.5;w+=.5*(texture(uN,v*vec2(3.1,1.5)-vec2(uTime*.0056,uTime*.003)).br-.5);
 vec4 c=texture(uT,v+w*uW*smoothstep(1.,.9,v.y));c.rgb*=uTint;
 c.rgb=mix(c.rgb,c.rgb*.16+uLow*c.a,smoothstep(uLowR.x,uLowR.y,v.y));
 float e=smoothstep(0.,.03,v.x)*smoothstep(1.,.97,v.x)*smoothstep(1.,.85,v.y);o=c*uF*e;}`;

const VS_NAME = HEAD + `uniform vec2 uC,uS;uniform float uA,uGap,uSplit;out vec2 v;
void main(){float h=float(gl_InstanceID);vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1);
 float u=mix(h<.5?0.:uSplit,h<.5?uSplit:1.,q.x);v=vec2(u,mix(3.2,-.05,q.y));
 vec2 p=uC+vec2((u*2.-1.)*uS.x+(h<.5?-.5:.5)*uGap,(1.-2.*v.y)*uS.y);gl_Position=vec4(p.x*2./uA,p.y*2.,0.,1.);}`;
const FS_NAME = HEAD + `in vec2 v;out vec4 o;uniform sampler2D uT;uniform float uR,uF;uniform float uB[7];
void main(){int k=0;for(int i=1;i<6;i++)if(v.x>uB[i])k=i;
 float t=clamp(uR*1.75-float(k)*.15,0.,1.);float e=1.-pow(1.-t,4.);vec2 p=vec2(v.x,v.y-(1.-e)*2.1);
 if(p.y<0.||p.y>1.||v.x<uB[k]+.0005)discard;float a=textureGrad(uT,p,dFdx(v),dFdy(v)).a;
 vec3 c=mix(vec3(.97,.98,1.),vec3(.60,.73,.95),p.y*.62);float al=a*(1.-.16*p.y)*uF;o=vec4(c*al,al);}`;

const DUST = `
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+1.),f.x),f.y);}
float startT(vec2 c,vec2 n){vec2 u=c/n;float r=vn(c/17.+3.)*.46+vn(c/6.+9.)*.26+h21(c)*.28;float d=length((u-vec2(.52,.17))*vec2(.72,1.));return clamp(.62*(1.-d/.86)+.42*r,0.,1.);} // the face goes last and comes back first
float startA(vec2 c,vec2 n){vec2 u=c/n;float r=vn(c/17.+3.)*.46+vn(c/6.+9.)*.26+h21(c)*.28;float d=length((u-vec2(.5,.25))*vec2(.85,1.));return clamp(.62*(1.-d/.86)+.42*r,0.,1.);}
const float WIN=.62;`;
const FS_FIG = HEAD + HASH + DUST + `in vec2 v;out vec4 o;uniform sampler2D uT;uniform vec2 uN;uniform float uD,uF;uniform vec3 uTint;
void main(){vec2 c=floor(v*uN);float D=uD*(1.+WIN),s=startT(c,uN);float k=uD<=0.?1.:1.-smoothstep(s,s+.025,D);
 vec4 t=texture(uT,v);t.rgb*=mix(vec3(1.),uTint,smoothstep(.55,1.,v.y));o=t*k*uF*smoothstep(1.,.90,v.y);}`;
// The avatar's video holds colour in its left half and the cut-out matte in its right half.
const FS_AV = HEAD + HASH + DUST + `in vec2 v;out vec4 o;uniform sampler2D uT;uniform vec2 uN;uniform float uD;uniform vec3 uTint;
void main(){vec2 a=vec2(clamp(v.x*.5,.0008,.4992),v.y);vec3 c=texture(uT,a,-.4).rgb;float m=texture(uT,a+vec2(.5,0.),-.4).r,al=smoothstep(.05,.95,m);
 float s=startA(floor(v*uN),uN),k=uD<=0.?1.:1.-smoothstep(s,s+.025,uD*(1.+WIN));c*=min(al/max(m,.02),1.)*mix(vec3(1.),uTint,smoothstep(.55,1.,v.y));o=vec4(c,al)*k*smoothstep(1.,.90,v.y);}`;
const VS_DUST = HEAD + HASH + DUST + `uniform sampler2D uT;uniform vec2 uN,uC,uS;uniform float uD,uAsm,uTime,uA,uPx,uLod,uFade,uSwirl,uAv;uniform vec4 uCard,uCrop;out vec4 vC;out float vK;
void main(){int nx=int(uN.x);vec2 c=vec2(gl_VertexID%nx,gl_VertexID/nx);vec2 uv=(c+.5)/uN;vec4 t=uAv>.5?vec4(textureLod(uT,vec2(uv.x*.5,uv.y),uLod).rgb,textureLod(uT,vec2(uv.x*.5+.5,uv.y),uLod).r):textureLod(uT,uv,uLod);
 float D=uD*(1.+WIN),s=uAv>.5?startA(c,uN):startT(c,uN),l=clamp((D-s)/WIN,0.,1.);
 if(t.a<.4||D<=s){gl_Position=vec4(3.);gl_PointSize=1.;return;}
 vec3 h=h31(float(gl_VertexID)+.5);vec3 k=h31(float(gl_VertexID)*1.9+77.);
 vec2 p0=uC+vec2(uv.x*2.-1.,1.-uv.y*2.)*uS;
 float e=l*l*(3.-2.*l);
 vec2 cu=vec2(sin(p0.y*9.+k.x*5.+uTime*.35),cos(p0.x*8.+k.y*5.-uTime*.3));
 vec2 p=p0+vec2(.34,.40)*e*(.35+1.1*h.x)+cu*.085*e*(.4+h.y);
 p*=1.+e*(.25+1.5*h.z*h.z);
 float an=uTime*.045*(.4+k.z)+uSwirl;vec2 cl=(h.xy*2.-1.)*vec2(uA*.58,.58);cl=rot(an*.25)*cl+cu*.02;
 p=mix(p,cl,smoothstep(.45,1.,l));
 float px=uS.y*2.*uPx*1000./uN.y*1.35;float sz=mix(px,(1.1+2.4*pow(k.x,4.))*uPx*1.5,smoothstep(0.,.20,l));
 vec3 col=t.rgb/max(t.a,.01);vec3 st=mix(vec3(.80,.88,1.),vec3(1.,.80,.58),step(.55,k.y));
 float cloud=smoothstep(.03,.62,l);vec3 cc=mix(col*1.1,st*(.62+.6*k.x),smoothstep(.0,.30,l)*.86);
 float al=mix(1.,.62*(.6+.4*sin(uTime*(.7+k.z)+h.x*40.)),cloud)*mix(1.,uFade,cloud);
 vec2 cu2=(uv-uCrop.xy)/uCrop.zw;float in2=step(0.,min(min(cu2.x,cu2.y),min(1.-cu2.x,1.-cu2.y)));
 float a=clamp(uAsm*1.7-h.x*.7,0.,1.);a=a*a*(3.-2.*a);
 vec2 tg=uCard.xy+vec2(cu2.x*2.-1.,1.-cu2.y*2.)*uCard.zw;vec2 d=tg-p;
 if(uAsm>0.){p+=d*a+vec2(-d.y,d.x)*sin(a*3.14159)*.42*(.4+h.y);float cpx=uCard.w*2.*uPx*1000./(uN.y*uCrop.w)*1.5;
  sz=mix(sz,cpx,a*in2);cc=mix(cc,col,a*in2);al=mix(al,in2,a);cloud=mix(cloud,0.,a);}
 vC=vec4(cc*al,al);vK=1.-cloud;gl_Position=vec4(p.x*2./uA,p.y*2.,0.,1.);gl_PointSize=max(sz,1.);}`;
const FS_DUST = HEAD + `in vec4 vC;in float vK;out vec4 o;void main(){vec2 p=gl_PointCoord*2.-1.;float r=dot(p,p);
 float a=mix(exp(-r*3.2)*1.25*smoothstep(1.,.7,r),smoothstep(1.25,.7,r),vK);o=vec4(vC.rgb*a,vC.a*a*vK);}`;

const GAL = `uniform float uA,uSpin,uTilt,uRoll,uK;uniform vec2 uC;
vec4 place(vec3 q){q.yz=rot(uTilt)*q.yz;q.xy=rot(uRoll)*q.xy;float w=1.+q.z*.34;vec2 p=uC*w+q.xy*uK;return vec4(p.x*2./uA,p.y*2.,0.,w);}`;
const VS_GALQ = HEAD + HASH + GAL + `out vec2 v;void main(){vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;v=q;gl_Position=place(vec3(q,0.));}`;
const FS_GALQ = HEAD + HASH + `in vec2 v;out vec4 o;uniform sampler2D uT;uniform float uSpin,uF,uTilt;
void main(){float r=length(v);if(r>1.)discard;vec2 p=rot(uSpin)*v;vec3 c=texture(uT,p*.5+.5).rgb;
 c=c*(.34+.80*c);o=vec4(c*uF*smoothstep(1.,.86,r),0.);}`;
const VS_GALP = HEAD + HASH + GAL + `uniform float uPx,uF,uTime;out vec3 vC;out float vB;
void main(){float i=float(gl_VertexID);vec3 h=h31(i+3.3),k=h31(i*2.1+11.);
 float r=.045+.93*pow(h.x,1.28);float arm=floor(h.y*2.)*3.14159;float sc=(k.x+k.y+h.z-1.5)*(.42+.30*(1.-r));
 bool bu=k.z<.20;float th=log(r)/.30+arm+sc;float z=(k.y-.5)*.055*(1.-r*.5);
 if(bu){r=.17*pow(h.x,.8);th=h.y*6.28318;z=(k.y-.5)*.20*exp(-r*7.);}
 float sp=-uSpin;th+=sp;vec4 p=place(vec3(cos(th)*r,sin(th)*r,z));
 vec3 c=bu?vec3(1.,.80,.56):k.x<.10?vec3(1.,.42,.30):mix(vec3(.55,.72,1.),vec3(.96,.96,1.),h.z);
 float m=pow(k.y,5.);vC=c*(.16+.85*m)*smoothstep(1.,.72,r)*uF*(1.-.25*sin(uTime*(1.+k.x*2.)+i));vB=0.;
 gl_Position=p;gl_PointSize=max((.8+2.1*m)*uPx*1.7/p.w,1.5);}`;

// Black hole. The light paths (Schwarzschild geodesics) are integrated once into textures;
// every frame then only looks up where each ray met the disc and shades it.
const FS_GEO = HEAD + `in vec2 v;layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;layout(location=2) out vec4 o2;uniform float uAs;
void main(){vec2 p=(v-.5)*vec2(uAs,1.)*1.02;float inc=.155;vec3 ro=vec3(0.,sin(inc),-cos(inc))*17.;vec3 f=normalize(-ro),r=normalize(cross(vec3(0,1,0),f)),u=cross(f,r);
 float roll=-.20;p=vec2(p.x*cos(roll)-p.y*sin(roll),p.x*sin(roll)+p.y*cos(roll));
 vec3 d=normalize(f*1.18+r*p.x+u*p.y),x=ro;vec3 hv=cross(x,d);float h2=dot(hv,hv);
 o0=vec4(0.);o1=vec4(0.);o2=vec4(0.);int hit=0;float cap=0.;
 for(int i=0;i<420;i++){float rr=length(x);if(rr<1.01){cap=1.;break;}if(rr>24.&&dot(x,d)>0.)break;
  float dt=clamp(.055*rr,.02,.8);vec3 a=-1.5*h2*x/pow(rr,5.);vec3 xm=x+d*dt*.5,dm=d+a*dt*.5;float rm=length(xm);vec3 am=-1.5*h2*xm/pow(rm,5.);
  vec3 nx=x+dm*dt;d+=am*dt;
  if(x.y*nx.y<0.&&hit<2){vec3 q=mix(x,nx,x.y/(x.y-nx.y));float R=length(q.xz);if(R>2.6&&R<11.5){vec3 vel=normalize(vec3(-q.z,0.,q.x))*sqrt(.5/max(R-1.,.5));
    float g=1./sqrt(max(1.-dot(vel,vel),.05));float dop=1./(g*(1.+dot(vel,normalize(d))));vec4 w=vec4(q.x,q.z,dop,1.);if(hit==0)o0=w;else o1=w;hit++;}}
  x=nx;}
 o2=vec4(normalize(d),cap);}`;
const FS_BH = HEAD + HASH + `in vec2 v;out vec4 o;uniform sampler2D uG0,uG1,uG2,uN;uniform float uTime,uF;
vec4 disc(vec4 g){float ok=smoothstep(.40,.98,g.w);if(ok<=0.)return vec4(0.);float R=length(g.xy);float om=1.9/pow(R,1.5);vec3 acc=vec3(0.);float al=0.;
 for(int i=0;i<2;i++){float ph=fract(uTime*.028+float(i)*.5);float w=1.-abs(ph*2.-1.);float a=-om*(ph-.5)*36.;vec2 q=rot(a)*g.xy;
  float th=atan(q.y,q.x);float s1=texture(uN,vec2(th*.4775,R*.17+.2*float(i))).r;float s2=texture(uN,vec2(th*.9549+.3,R*.62)).g;float s3=texture(uN,q*.045+.5).b;
  float dn=(.30+1.25*smoothstep(.34,.72,s1))*(.45+.85*s2)*(.6+.8*s3);al+=dn*w;}
 float edge=smoothstep(2.65,3.35,R)*smoothstep(11.4,6.4,R);float T=pow(3.1/R,.82);
 vec3 c=mix(vec3(.62,.15,.045),vec3(1.,.50,.18),smoothstep(.22,.58,T));c=mix(c,vec3(1.,.86,.66),smoothstep(.52,.96,T));
 float D=clamp(g.z,.35,1.9);float I=al*edge*pow(T,1.5)*pow(D,2.5)*1.75;c=mix(c,c*vec3(.86,.96,1.16),clamp(D-1.,0.,1.)*.7);
 c*=I;c=1.-exp(-c*1.05);return vec4(c,clamp(al*edge*.95,0.,1.))*ok;}
vec3 field(vec3 d){vec3 c=vec3(0.);vec2 u=vec2(atan(d.x,d.z),asin(clamp(d.y,-1.,1.)));for(int k=0;k<2;k++){vec2 g=u*(34.+22.*float(k)),i=floor(g);vec2 h=h22(i+float(k)*7.);float e=length(fract(g)-.2-.6*h);
  c+=step(.80,h21(i+4.+float(k)))*exp(-e*e*170.)*mix(vec3(.7,.82,1.),vec3(1.,.86,.7),h.x)*(.25+.75*h.y);}return c;}
void main(){vec4 a=texture(uG0,v),b=texture(uG1,v),e=texture(uG2,v);
 vec2 q=(v-.5)*2.;float vg=smoothstep(1.,.62,max(abs(q.x),abs(q.y)));
 vec4 A=disc(vec4(a.xyz/max(a.w,1e-3),a.w)),B=disc(vec4(b.xyz/max(b.w,1e-3),b.w));
 vec3 bg=field(normalize(e.xyz))*(1.-e.w);vec3 c=A.rgb+(1.-A.a*.55)*(B.rgb+(1.-B.a*.55)*bg*.8);
 float occ=max(e.w,max(A.a*.55,B.a*.4))*vg;o=vec4(c*vg*uF,occ*uF);}`;

// Final pass. Inside uPl (top, bottom, on) the sky flips to a photographic glass-plate negative.
const FS_POST = HEAD + HASH + `in vec2 v;out vec4 o;uniform sampler2D uS,uN;uniform vec3 uPl;uniform float uA,uTime,uVig;uniform vec2 uR;
void main(){vec3 c=texture(uS,v).rgb;float y=1.-v.y;vec2 a=vec2(v.x*uA,y);
 float m=0.;if(uPl.z>0.){float n=(texture(uN,vec2(a.x*.55,uPl.x*.12)).r-.5)*.10+(texture(uN,vec2(a.x*2.1,.4)).a-.5)*.035;
  float n2=(texture(uN,vec2(a.x*.55,uPl.y*.12+.5)).b-.5)*.10+(texture(uN,vec2(a.x*2.1,.8)).a-.5)*.035;
  float t=y-uPl.x+n,b=uPl.y-y+n2;m=smoothstep(0.,.012,t)*smoothstep(0.,.012,b);
  float l=dot(c,vec3(.34,.42,.24));l=1.-exp(-max(l-.035,0.)*3.1);
  vec2 g=gl_FragCoord.xy;float em=(texture(uN,a*.9+.13).r-.5)*.045+(texture(uN,a*3.7).a-.5)*.03+(h21(floor(g))-.5)*.035;
  vec3 pl=mix(vec3(.838,.856,.866)+em,vec3(.050,.082,.155),clamp(l,0.,1.));
  float wet=exp(-abs(t)*42.)*step(0.,uPl.x+.2)+exp(-abs(b)*42.);pl-=vec3(.10,.085,.06)*wet;
  c+=vec3(.95,.56,.30)*exp(-abs(min(t,b))*60.)*(1.-m)*.40;c=mix(c,pl,m);}
 float vg=1.-uVig*(1.-m)*pow(length((v-.5)*vec2(1.05,1.))*1.28,3.2);c*=vg;
 c+=(h21(gl_FragCoord.xy+fract(uTime)*61.)-.5)*(.020*(1.-m)+.004);o=vec4(c,1.);}`;

class Universe {
  constructor(canvas, base) {
    const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' });
    if (!gl) throw new Error('WebGL2 is not available');
    this.c = canvas; this.gl = gl; this.base = base; this.tex = {}; this.prog = {}; this.time = 0;
    gl.disable(gl.DEPTH_TEST); gl.disable(gl.DITHER); gl.enable(gl.BLEND);
    gl.bindVertexArray(gl.createVertexArray());
    this.coarse = matchMedia('(pointer:coarse)').matches || Math.min(screen.width, screen.height) < 700;
    this.stars = this.coarse ? 3600 : 8000; this.galPts = this.coarse ? 9000 : 26000;
    this.cells = this.coarse ? [110, 158] : [160, 230];
    this.s = {
      hero: 0, shift: 0, gas: 0, name: 0, body: 0, av: 0, carry: false, sky: 0, px: 0, py: 0, travel: 0, panX: 0, panY: 0, starDim: 1, flareDim: 1,
      top: [.016, .040, .108], bot: [.125, .255, .465], hazeC: [.16, .26, .44], haze: .5,
      gal: { a: 0, x: 0, y: 0, k: 1, tilt: 1.1, roll: -.35, spin: 0 }, bh: { a: 0, x: 0, y: 0, k: 1 },
      plate: [2, 3, 0], card: [0, 0, .1, .1], crop: [.17, .015, .66, .44], asm: 0, dust: 0, vig: .42
    };
    const P = (n, vs, fs) => { this.prog[n] = this.#program(vs, fs, n); };
    P('noise', VS_FULL, FS_NOISE); P('sky', VS_FULL, FS_SKY); P('star', VS_STAR, FS_STAR); P('flare', VS_FLARE, FS_FLARE);
    P('gas', VS_QUAD, FS_GAS); P('name', VS_NAME, FS_NAME); P('fig', VS_QUAD, FS_FIG); P('dust', VS_DUST, FS_DUST); P('av', VS_QUAD, FS_AV);
    P('galq', VS_GALQ, FS_GALQ); P('galp', VS_GALP, FS_STAR); P('post', VS_FULL, FS_POST);
    this.#noise();
    // x, y, size, depth of the bright stars; the first group frames the hero lettering
    const f = [[.055, .40, 150, 1.6], [.945, .43, 118, 1.8], [.30, .455, 64, 2.4], [.665, .465, 82, 2.2], [.155, .16, 70, 2.2], [.84, .17, 96, 1.7], [.42, .43, 40, 3], [.75, .30, 38, 3],
      [.235, .05, 44, 2.8], [.90, -.16, 74, 2], [.08, -.22, 88, 1.8], [.56, -.33, 46, 2.8], [.36, -.40, 60, 2.2], [.72, -.42, 52, 2.4], [.52, .10, 34, 3.2], [.19, -.44, 40, 2.6]];
    this.flares = new Float32Array(f.flat());
    this.resize();
  }
  #program(vs, fs, name) {
    const gl = this.gl, mk = (t, src) => { const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); return s; };
    const p = gl.createProgram(), a = mk(gl.VERTEX_SHADER, vs), b = mk(gl.FRAGMENT_SHADER, fs);
    gl.attachShader(p, a); gl.attachShader(p, b); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(name + ': ' + (gl.getShaderInfoLog(a) || gl.getShaderInfoLog(b) || gl.getProgramInfoLog(p)));
    const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) { const k = gl.getActiveUniform(p, i).name.replace('[0]', ''); u[k] = gl.getUniformLocation(p, k); }
    return { p, u };
  }
  #use(n, set) {
    const gl = this.gl, { p, u } = this.prog[n]; gl.useProgram(p); let unit = 0;
    for (const k in set) {
      const l = u[k], v = set[k]; if (!l) continue;
      if (v instanceof WebGLTexture) { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, v); gl.uniform1i(l, unit++); }
      else if (v instanceof Float32Array) (v.length === 64 ? gl.uniform4fv(l, v) : gl.uniform1fv(l, v));
      else if (typeof v === 'number') gl.uniform1f(l, v);
      else gl['uniform' + v.length + 'f'](l, ...v);
    }
  }
  #target(w, h, half, n = 1) {
    const gl = this.gl, fb = gl.createFramebuffer(), tx = []; gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    for (let i = 0; i < n; i++) {
      const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
      half ? gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null) : gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, t, 0); tx.push(t);
    }
    if (n > 1) gl.drawBuffers(tx.map((_, i) => gl.COLOR_ATTACHMENT0 + i));
    const ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE; gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    return { fb, tx, w, h, ok };
  }
  #free(t) { if (t) { t.tx.forEach(x => this.gl.deleteTexture(x)); this.gl.deleteFramebuffer(t.fb); } }
  #noise() {
    const gl = this.gl, t = this.#target(512, 512, false); gl.bindFramebuffer(gl.FRAMEBUFFER, t.fb); gl.viewport(0, 0, 512, 512); gl.disable(gl.BLEND);
    this.#use('noise', {}); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.enable(gl.BLEND); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.bindTexture(gl.TEXTURE_2D, t.tx[0]); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
    this.tex.noise = t.tx[0];
  }
  async load(name, file) {
    const im = new Image(); im.decoding = 'async'; im.src = this.base + file; await im.decode();
    const gl = this.gl, t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    t.w = im.naturalWidth; t.h = im.naturalHeight; this.tex[name] = t;
  }
  loadHero() {
    const s = innerWidth * Math.min(devicePixelRatio, 2) < 1100 ? '-s' : '';
    return Promise.all([this.load('far', `gas-far${s}.webp`), this.load('mid', `gas-mid${s}.webp`), this.load('near', `gas-near${s}.webp`), this.load('name', 'name.webp'), this.load('fig', `suresh${s}.webp`)]);
  }
  loadGalaxy() { return this.load('galaxy', 'galaxy.webp'); }
  prepareBlackHole() {
    if (this.geo !== undefined) return; const gl = this.gl;
    if (!gl.getExtension('EXT_color_buffer_float') && !gl.getExtension('EXT_color_buffer_half_float')) { this.geo = null; return; }
    try { this.prog.geo = this.#program(VS_FULL, FS_GEO, 'geo'); this.prog.bh = this.#program(VS_QUAD, FS_BH, 'bh'); } catch (e) { this.geo = null; return; }
    const w = this.coarse ? 880 : 1600, h = w * 10 / 16, t = this.#target(w, h, true, 3); if (!t.ok) { this.geo = null; return; }
    this.geo = t; this.geoRow = 0;
  }
  #geoStep() {
    const gl = this.gl, t = this.geo, n = Math.ceil(t.h / 24); gl.bindFramebuffer(gl.FRAMEBUFFER, t.fb); gl.viewport(0, 0, t.w, t.h); gl.disable(gl.BLEND); gl.enable(gl.SCISSOR_TEST); gl.scissor(0, this.geoRow, t.w, n);
    this.#use('geo', { uAs: 1.6 }); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disable(gl.SCISSOR_TEST); gl.enable(gl.BLEND); this.geoRow += n;
  }
  resize(q) {
    if (q) this.q = q; this.q ??= 1;
    const cap = this.coarse ? 1.6 : 1.75, dpr = Math.min(devicePixelRatio || 1, cap) * this.q, w = Math.max(2, Math.round((this.c.clientWidth || innerWidth) * dpr)), h = Math.max(2, Math.round((this.c.clientHeight || innerHeight) * dpr));
    if (w === this.w && h === this.h) return; this.w = w; this.h = h; this.c.width = w; this.c.height = h; this.A = w / h; this.dpr = dpr;
    this.#free(this.fbo); this.fbo = this.#target(w, h, false); this.layout();
  }
  /* Where the hero pieces stand, in viewport heights. main.js reads this for the portrait fallback. */
  layout() {
    const A = this.A, wide = A >= 1, L = this.L = {};
    if (wide) {
      const gw = Math.max(A * 1.18, 2.02), t = Math.min(1, (A - 1) / .5);
      L.far = { w: gw, top: .085, d: 9 }; L.mid = { w: gw * 1.02, top: .10, d: 5.4 }; L.near = { w: gw * 1.04, top: .070, d: 2.5 };
      L.fig = { h: .86, top: .372, d: 3.4 }; L.av = { h: .80, top: .432, part: .075 * t }; const nw = Math.min(A * .90, 1.66); L.name = { w: nw, gap: .165 * t + .02, y: .238, d: 6.6 };
    } else {
      const gw = Math.max(A * 1.9, 1.28); L.far = { w: gw, top: .02, d: 9 }; L.mid = { w: gw * 1.12, top: .0, d: 5.4 }; L.near = { w: gw * 1.34, top: .055, d: 2.5 };
      const fh = Math.min(.66, A * 1.36); L.fig = { h: fh, top: .285, d: 3.4 }; L.av = { h: Math.min(.72, A * 1.30), part: 0 }; L.av.top = .272 + .045 * L.av.h; const nw = A * .93; L.name = { w: nw, gap: 0, y: .285 + nw * .165 * .5 - .012, d: 6.6 };
    }
  }
  render(dt) {
    const gl = this.gl, s = this.s, T = this.tex, A = this.A, N = T.noise, L = this.L; this.time += dt; const t = this.time, px = this.h / 1000; if (this.geo && this.geoRow < this.geo.h) this.#geoStep();
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo.fb); gl.viewport(0, 0, this.w, this.h);
    gl.disable(gl.BLEND); this.#use('sky', { uN: N, uTop: s.top, uBot: s.bot, uHz: s.hazeC, uAmt: s.haze, uA: A, uT: t, uOff: [s.px * .004 + s.panX * .06, s.travel * .05 + s.py * .004] }); gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    const pan = [s.panX + s.px * .012, s.panY + s.py * .010];
    this.#use('star', { uTravel: s.travel, uA: A, uPx: px * 1.0, uTime: t, uDim: s.starDim * s.sky, uPan: pan }); gl.drawArrays(gl.POINTS, 0, this.stars);
    if (s.flareDim > .01) { this.#use('flare', { uA: A, uPx: px * (A < 1 ? .72 : 1), uTime: t, uDim: s.flareDim * s.sky, uP: s.hero, uPan: pan, uPar: [s.px, s.py], uF: this.flares }); gl.drawArrays(gl.POINTS, 0, 16); }
    const g = s.gal;
    if (g.a > .004) {
      const u = { uA: A, uSpin: g.spin, uTilt: g.tilt, uRoll: g.roll, uK: g.k, uC: [g.x + s.px * .012, g.y + s.py * .010], uF: g.a, uPx: px, uTime: t };
      if (T.galaxy) { this.#use('galq', { ...u, uT: T.galaxy }); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
      this.#use('galp', u); gl.drawArrays(gl.POINTS, 0, this.galPts);
    }
    const b = s.bh;
    if (b.a > .004 && this.geo && this.geoRow >= this.geo.h) { const G = this.geo.tx; this.#use('bh', { uC: [b.x + s.px * .010, b.y + s.py * .008], uS: [b.k * 1.6, b.k], uA: A, uG0: G[0], uG1: G[1], uG2: G[2], uN: N, uTime: t, uF: b.a }); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }

    if (s.hero < 1 && s.shift < 1.15 && T.near) this.#hero(gl, s, T, A, N, L, t);
    if (this.#dusty(s) && T.fig && (s.dust > .01 || s.hero < 1)) {
      const av = s.carry && T.av && this.avA, src = av ? T.av : T.fig, f = this.#cam(L.fig, s), h = (av ? L.av.h : L.fig.h) * .5, w = h * (av ? this.avA : T.fig.w / T.fig.h), D = this.#dusty(s);
      this.#use('dust', { uT: src, uAv: av ? 1 : 0, uN: this.cells, uC: [f.x, f.y((av ? L.av.top : L.fig.top) - h)], uS: [w * f.k, h * f.k], uD: D, uAsm: s.asm, uTime: t, uA: A, uPx: px, uLod: Math.log2((av ? this.avW : T.fig.w) / this.cells[0]), uFade: s.dust, uSwirl: s.travel * 2, uCard: s.card, uCrop: s.crop });
      gl.drawArrays(gl.POINTS, 0, this.cells[0] * this.cells[1]);
      if (s.hero < 1) this.#near(gl, s, T, N, L, t, A);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.disable(gl.BLEND);
    this.#use('post', { uS: this.fbo.tx[0], uN: N, uPl: s.plate, uA: A, uTime: t, uVig: s.vig, uR: [this.w, this.h] }); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.enable(gl.BLEND);
  }
  /* How far the figure has turned to stardust. While the avatar is on stage (`carry`) only scrolling scatters it. */
  #gone(s) { return Math.min(1, Math.max(0, (s.hero - .07) / .55)); }
  #dusty(s) { return s.carry ? this.#gone(s) : Math.max(1 - s.body, this.#gone(s)); }
  video(v) {
    if (v.readyState < 2 || !v.videoWidth) return; const gl = this.gl, first = !this.tex.av, t = this.tex.av ??= gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    if (first) for (const [k, x] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, x);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, v); gl.generateMipmap(gl.TEXTURE_2D); this.avW = v.videoWidth / 2; this.avA = this.avW / v.videoHeight;
  }
  /* Camera pushes forward and up as the hero scrolls; each layer reacts by depth. */
  #cam(l, s) {
    const z = s.hero * 3.0, k = z < l.d - .12 ? l.d / (l.d - z) : 25, cy = .10, lift = s.hero * s.hero * 2.2 / l.d;
    return { k, x: -s.px * .055 / l.d * k, y: v => (v - cy) * k + cy - lift * k - s.py * .040 / l.d * k + s.shift, f: 1 - Math.min(1, Math.max(0, (k - 2.1) / 2.2)) };
  }
  #layer(gl, s, T, N, l, tex, t, A, o) {
    const c = this.#cam(l, s), w = l.w * .5, h = w * tex.h / tex.w, rise = (1 - o.in) * o.rise; if (c.f <= 0) return;
    this.#use('gas', { uC: [c.x, c.y(l.top - h - rise)], uS: [w * c.k, h * c.k], uA: A, uT: tex, uN: N, uTime: t, uW: o.warp, uF: c.f * Math.min(1, o.in * 1.6), uTint: o.tint, uLow: o.low, uLowR: o.lowR }); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
  #hero(gl, s, T, A, N, L, t) {
    const e = x => 1 - Math.pow(1 - x, 3);
    this.#layer(gl, s, T, N, L.far, T.far, t, A, { in: e(s.gas), rise: .10, warp: .010, tint: [.80, .84, 1.0], low: [.05, .02, .03], lowR: [.7, 1.2] });
    const n = this.#cam(L.name, s), nw = (L.name.w - L.name.gap) * .5, nf = 1 - Math.min(1, Math.max(0, (s.hero - .42) / .34));
    if (nf > 0) { this.#use('name', { uC: [n.x, n.y(L.name.y)], uS: [nw * n.k, nw * T.name.h / T.name.w * n.k], uA: A, uGap: (L.name.gap + L.av.part * s.av) * n.k, uSplit: .5106, uT: T.name, uR: s.name, uF: nf, uB: new Float32Array([-.01, .1614, .3343, .5106, .6606, .8279, 1.01]) }); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, 2); }
    this.#layer(gl, s, T, N, L.mid, T.mid, t, A, { in: e(s.gas), rise: .20, warp: .008, tint: [.96, .92, .92], low: [.045, .014, .016], lowR: [.45, 1.0] });
    const f = this.#cam(L.fig, s), h = L.fig.h * .5, w = h * T.fig.w / T.fig.h, D = Math.max(1 - s.body, Math.min(1, Math.max(0, (s.hero - .07) / .55)));
    if (D < 1) { this.#use('fig', { uC: [f.x, f.y(L.fig.top - h)], uS: [w * f.k, h * f.k], uA: A, uT: T.fig, uN: this.cells, uD: D, uF: 1, uTint: [.86, .62, .52] }); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
    if (s.av > 0 && T.av && this.avA) {
      const h2 = L.av.h * .5, D2 = Math.max(1 - s.av, this.#gone(s));
      if (D2 < 1) { this.#use('av', { uC: [f.x, f.y(L.av.top - h2)], uS: [h2 * this.avA * f.k, h2 * f.k], uA: A, uT: T.av, uN: this.cells, uD: D2, uTint: [.86, .62, .52] }); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
    }
    if (!this.#dusty(s)) this.#near(gl, s, T, N, L, t, A);
  }
  #near(gl, s, T, N, L, t, A) {
    const e = x => 1 - Math.pow(1 - x, 3);
    this.#layer(gl, s, T, N, { ...L.near, top: L.near.top - .035 * s.av }, T.near, t, A, { in: e(s.gas), rise: .34, warp: .007, tint: [.92, .82, .80], low: [.040, .012, .014], lowR: [.16, .62] });
  }
}
window.Universe = Universe;
})();
