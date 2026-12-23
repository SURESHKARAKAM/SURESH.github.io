vec3 h33(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx)*2.-1.;}
float h13(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float h12(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec2 h22(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);}
float gn(vec3 x){vec3 i=floor(x),f=fract(x),u=f*f*f*(f*(f*6.-15.)+10.);
 float a=dot(h33(i),f),b=dot(h33(i+vec3(1,0,0)),f-vec3(1,0,0)),c=dot(h33(i+vec3(0,1,0)),f-vec3(0,1,0)),d=dot(h33(i+vec3(1,1,0)),f-vec3(1,1,0));
 float e=dot(h33(i+vec3(0,0,1)),f-vec3(0,0,1)),g=dot(h33(i+vec3(1,0,1)),f-vec3(1,0,1)),h=dot(h33(i+vec3(0,1,1)),f-vec3(0,1,1)),k=dot(h33(i+1.),f-1.);
 return mix(mix(mix(a,b,u.x),mix(c,d,u.x),u.y),mix(mix(e,g,u.x),mix(h,k,u.x),u.y),u.z);}
const mat3 RM=mat3(0.,.8,.6,-.8,.36,-.48,-.6,-.48,.64);
float fbm(vec3 p,int n){float s=0.,a=.5;for(int i=0;i<n;i++){s+=a*gn(p);p=RM*p*2.03;a*=.5;}return s;}
float billow(vec3 p,int n){float s=0.,a=.5;for(int i=0;i<n;i++){s+=a*abs(gn(p));p=RM*p*2.07;a*=.52;}return s;}
float ridged(vec3 p,int n){float s=0.,a=.5,w=1.;for(int i=0;i<n;i++){float r=1.-abs(gn(p))*1.9;r=clamp(r,0.,1.);r*=r;s+=a*r*w;w=clamp(r*1.6,0.,1.);p=RM*p*2.1;a*=.5;}return s;}
