#version 300 es
precision highp float; precision highp int; out vec4 o;
uniform vec2 uRes; uniform float uSeed,uBase,uValley,uAmp,uZoom,uSlope,uFine,uExpo,uCool,uSoft,uExt,uHaze; uniform vec3 uL; 
//#LIB
float ridgeH(vec2 q){
  float h=uBase+uValley*smoothstep(.2,2.,abs(q.x))+uSlope*(q.y-1.);
  h+=uAmp*fbm(vec3(q.x*.8,uSeed,q.y*.9),4);
  float k=ridged(vec3(q.x*1.05+uSeed*3.,uSeed*1.7,q.y*1.1),3); h+=uAmp*.9*k*k*k;
  return h;
}
float dens(vec3 p,int oct){
  vec3 s=p+uSeed;
  vec3 w=vec3(fbm(s*1.2,3),fbm(s*1.2+7.3,3),fbm(s*1.2+13.1,3));
  vec3 q=p+.36*w;
  float d=ridgeH(q.xz)-q.y;
  if(d<-.5) return -1.;
  vec3 st=vec3(q.x,q.y*.7,q.z);
  d+=.60*(.27-billow(st*2.6+uSeed,oct));
  vec3 f=st*vec3(7.,4.6,7.)*uFine+uSeed+w*1.2;
  d+=.115*(.30-billow(f,oct-1))*2.;
  return d;
}
void main(){
  vec2 uv=gl_FragCoord.xy/uRes; float asp=uRes.x/uRes.y;
  vec2 xy=vec2((uv.x-.5)*asp,uv.y)*uZoom;
  vec3 ro=vec3(xy.x,xy.y,0.), rd=normalize(vec3((uv.x-.5)*.45,(uv.y-.35)*.30-.10,1.));
  vec3 L=normalize(uL);
  const int N=240; float D=2.2, dt=D/float(N); float T=1.; vec3 col=vec3(0.);
  float t=dt*h12(gl_FragCoord.xy); float zAcc=0.;
  for(int i=0;i<N;i++){
    vec3 p=ro+rd*t; float d=dens(p,6);
    if(d>0.){
      float rho=clamp(d*uSoft,0.,1.);
      float od=0.,l=.018,ps=0.; for(int k=0;k<8;k++){ ps+=l; od+=clamp(dens(p+L*ps,3)*7.,0.,1.)*l; l*=1.42; }
      float sun=exp(-od*uExt)+.10*exp(-od*uExt*.22);
      float edge=1.-smoothstep(0.,.10,d);
      vec3 alb=mix(vec3(.46,.130,.060),vec3(.78,.36,.17),smoothstep(-.22,.30,fbm(p*2.6+uSeed*2.,5)));
      alb=mix(alb,vec3(.95,.62,.40),edge*.45);
      vec3 amb=mix(vec3(.060,.018,.022),vec3(.050,.085,.20),clamp(.25+.5*(p.y-uBase+.35),0.,1.)*uCool);
      vec3 c=alb*(sun*vec3(1.55,1.22,.92)*1.5+amb*1.6)+edge*sun*vec3(.50,.38,.32)*.40;
      float a=1.-exp(-rho*dt*46.); col+=T*a*c; zAcc+=T*a*t; T*=1.-a; if(T<.006)break;
    }
    t+=dt;
  }
  float A=1.-T; col/=max(A,1e-3); zAcc/=max(A,1e-3);
  col=mix(col,vec3(.16,.24,.46)*uHaze,smoothstep(.5,2.3,zAcc)*.62*uCool);
  col*=uExpo; col=(col*(2.51*col+.03))/(col*(2.43*col+.59)+.14);
  col=pow(clamp(col,0.,1.),vec3(1./1.55));
  o=vec4(col+(h12(gl_FragCoord.xy+3.)-.5)/160.,A);
}
