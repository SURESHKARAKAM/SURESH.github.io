#version 300 es
precision highp float; precision highp int; out vec4 o; uniform vec2 uRes; uniform float uSeed,uKind,uRing; uniform vec3 uA,uB,uC,uAtm;
//#LIB
float surf(vec3 n,out vec3 alb){
  if(uKind<.5){ // banded giant
    float w=.16*fbm(n*3.+uSeed,5); float b=fbm(vec3(n.x*.7,(n.y+w*.5)*9.+uSeed,n.z*.7),5); float t=fbm(vec3(n.x*3.,(n.y+w)*22.,n.z*3.)+uSeed,5);
    vec3 sp=n-normalize(vec3(-.25,-.34,-.9)); float st=exp(-dot(sp*vec3(1.,1.9,1.),sp*vec3(1.,1.9,1.))*42.);
    alb=mix(uA,uB,smoothstep(-.28,.28,b+.35*t)); alb=mix(alb,uC,smoothstep(.12,.42,t+.4*b)*.7+st*.75); return 0.;
  } else if(uKind<1.5){ // ocean + cloud world
    float c=fbm(n*1.9+uSeed,7); float land=smoothstep(.02,.07,c); alb=mix(uA*(.8+.6*fbm(n*6.,4)),mix(uB,uC,smoothstep(.05,.30,c)),land);
    float cl=smoothstep(.02,.34,fbm(n*vec3(2.4,3.6,2.4)+uSeed*2.+1.3*vec3(fbm(n*2.,3)),7)); alb=mix(alb,vec3(.92,.95,1.),cl*.85); return c*.5*land+cl*.25;
  }  // cratered rock
  float h=fbm(n*2.2+uSeed,7)*.9; 
  for(int k=0;k<5;k++){ float s=2.2*pow(1.75,float(k)); vec3 q=n*s+uSeed*float(k+1), id=floor(q); 
    for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){ vec3 c=id+vec3(x,y,z); vec3 j=c+.5+.35*h33(c+3.); float rr=.20+.26*h13(c); float d=length(q-j)/rr; if(h13(c+9.)>.45) h+=(smoothstep(1.15,.95,d)*-.16+exp(-pow((d-1.)*6.,2.))*.09)/pow(1.35,float(k)); } }
  alb=mix(uA,uB,smoothstep(-.5,.45,h)); alb=mix(alb,uC,smoothstep(.2,.7,h)*.6); return h;
}
void main(){
  vec2 p=(gl_FragCoord.xy/uRes-.5)*2.*(uRing>.5?2.05:1.12); vec3 L=normalize(vec3(-.62,.50,-.60));
  float r=length(p); vec4 c=vec4(0.);
  if(r<1.){ float z=-sqrt(1.-r*r); vec3 n=vec3(p,z); float ca=cos(.38),sa=sin(.38); mat3 R=mat3(ca,sa,0.,-sa,ca,0.,0.,0.,1.); vec3 m=R*n;
    vec3 alb; float h=surf(m,alb); vec3 nn=n;
    if(uKind>.5){ float e=.006; vec3 d; vec3 t1=normalize(cross(n,vec3(0,1,.01))),t2=cross(n,t1); float hx=surf(R*normalize(n+t1*e),d),hy=surf(R*normalize(n+t2*e),d); nn=normalize(n-(t1*(hx-h)+t2*(hy-h))/e*(uKind>1.5?.20:.05)); }
    float dl=max(dot(nn,L),0.)*smoothstep(-.08,.22,dot(n,L)); float fr=pow(1.-max(-z,0.),3.2);
    vec3 col=alb*(dl*1.45+vec3(.012,.018,.038)); col+=uAtm*fr*smoothstep(-.25,.65,dot(n,L))*1.15;
    if(uRing>.5){ vec3 rn=normalize(vec3(.30,.90,.36)); float tt=-dot(n,rn)/dot(L,rn); if(tt>0.){ float rr=length(n+L*tt); col*=1.-.72*smoothstep(1.28,1.36,rr)*smoothstep(1.98,1.9,rr); } }
    col=col/(1.+col*.32); c=vec4(pow(col,vec3(1./1.75)),smoothstep(1.,.993,r));
  } else { float g=exp(-(r-1.)*26.)*smoothstep(-.5,.7,dot(normalize(p),normalize(L.xy))); c=vec4(uAtm,g*.55); }
  if(uRing>.5){ vec3 rn=normalize(vec3(.30,.90,.36)); float z=-(p.x*rn.x+p.y*rn.y)/rn.z; vec3 q=vec3(p,z); float rr=length(q);
    float a=smoothstep(1.28,1.34,rr)*smoothstep(1.97,1.88,rr); a*=.35+.65*smoothstep(-.2,.3,fbm(vec3(rr*26.,uSeed,1.),4)); a*=1.-.85*exp(-pow((rr-1.66)*38.,2.));
    bool front=z<(r<1.?-sqrt(1.-r*r):0.)||r>=1.; float b=dot(q,L), dd=length(q-L*b); float shd=(b<0.&&dd<1.)?smoothstep(.93,1.02,dd):1.;
    vec3 rc=mix(uB,uC,.5+.5*sin(rr*40.))*(.12+.95*shd); if(front&&a>0.){ a*=.82; c.rgb=mix(c.rgb*(r<1.?1.:c.a),rc,a/max(a+c.a*(1.-a),1e-4)); c.a=a+c.a*(1.-a); } }
  o=c;
}
