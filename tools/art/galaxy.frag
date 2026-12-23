#version 300 es
precision highp float; precision highp int; out vec4 o; uniform vec2 uRes; uniform float uSeed;
//#LIB
void main(){
  vec2 p=(gl_FragCoord.xy/uRes-.5)*2.06; float r=length(p), th=atan(p.y,p.x);
  float tp=.30, lr=log(max(r,.012));
  float wob=.55*fbm(vec3(p*2.2,uSeed),4)+.22*fbm(vec3(p*6.,uSeed+4.),4);
  float ph=th-lr/tp+wob*1.5;
  float a2=.5+.5*cos(2.*ph), a4=.5+.5*cos(4.*ph+1.1);
  float arms=pow(a2,2.6)*.85+pow(a4,3.)*.24;
  // feathering: noise sampled in a frame sheared along the spiral
  float sh=th-lr/tp*.86; vec2 q=vec2(cos(sh),sin(sh))*r;
  float fea=fbm(vec3(q*9.,uSeed+9.),6)+.5*fbm(vec3(p*22.,uSeed+2.),4);
  float rag=ridged(vec3(q*6.5,uSeed+5.),6);
  float disc=exp(-r*2.55)*smoothstep(1.02,.62,r+.12*wob);
  float bulge=.95*exp(-pow(r/.050,.95))+.34*exp(-r/.115);
  float dustA=pow(.5+.5*cos(2.*ph+1.02),5.);                          // dust hugs the inner edge of each arm
  float dust=clamp(dustA*1.25+.35*pow(a4,4.),0.,1.)*smoothstep(.04,.16,r)*smoothstep(1.,.5,r);
  dust*=smoothstep(.15,.75,rag+.35*fea+.18);
  vec3 cOld=vec3(1.,.78,.53), cYoung=vec3(.50,.68,1.), cHii=vec3(1.,.36,.24);
  vec3 col=cOld*bulge*1.15;
  col+=disc*(cOld*.20+cYoung*arms*2.5*(.62+1.45*fea)+cYoung*.13);
  col+=disc*arms*cYoung*smoothstep(.05,.42,fea)*1.7;
  // star-forming knots along the arms
  for(int k=0;k<3;k++){ float s=26.+float(k)*21.; vec2 g=p*s, id=floor(g); vec2 h=h22(id+uSeed*7.+float(k)*31.); float d=length(fract(g)-.2-.6*h);
    float on=step(.80-.06*float(k),h12(id+float(k)*9.+uSeed)); col+=cHii*on*exp(-d*d*(38.+20.*h.x))*arms*disc*(6.5-1.4*float(k)); }
  col*=mix(vec3(1.),vec3(.20,.115,.085),dust*.94);
  // resolved star grain
  for(int k=0;k<4;k++){ float s=190.+float(k)*130.; vec2 g=p*s, id=floor(g); vec2 h=h22(id+float(k)*17.+uSeed); float d=length(fract(g)-h);
    float on=step(.62,h12(id*1.7+float(k)*3.)); vec3 c=mix(cYoung,cOld,h.y); col+=c*on*exp(-d*d*26.)*(disc*(.30+arms*1.25)+bulge*.10)*(1.-dust*.8)*1.1; }
  col=1.-exp(-col*1.75); col=pow(col,vec3(1.12));
  col*=smoothstep(1.02,.80,r);
  o=vec4(col+(h12(gl_FragCoord.xy)-.5)/255.,1.);
}
