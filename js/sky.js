// 하늘들과, 하늘에서 하늘로 넘어가는 다섯 가지 모양. 모두 방향 하나로 색을 낸다.
import { POINTS, ROWS, SIZE } from "./dancer.js";
import { GROW, SEED } from "./seedsky.js";
import { GUST, WIND } from "./windsky.js";
import { HIDES, SEEK } from "./hidesky.js";
import { SHRINK, TINY } from "./tinysky.js";
import { CHOCOS, MELT } from "./chocosky.js";
import { HOTELS, STAY } from "./hotelsky.js";
export const noiseGLSL = `
float h1(float n){return fract(sin(n*127.1)*43758.5453);} float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
vec2 h22(vec2 p){float n=h2(p);return vec2(n,h2(p+n+7.1));} vec3 h33(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y);}
float vn3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec2 o=vec2(37.,17.)*i.z;return mix(mix(mix(h2(i.xy+o),h2(i.xy+o+vec2(1,0)),f.x),mix(h2(i.xy+o+vec2(0,1)),h2(i.xy+o+1.),f.x),f.y),mix(mix(h2(i.xy+o+vec2(37,17)),h2(i.xy+o+vec2(38,17)),f.x),mix(h2(i.xy+o+vec2(37,18)),h2(i.xy+o+vec2(38,18)),f.x),f.y),f.z);}
float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn3(p);p=p*2.03+vec3(1.7,9.2,3.1);a*=.5;}return s;}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
vec3 heatRamp(float x){x=clamp(x,0.,1.);vec3 c=mix(vec3(.62,.03,.16),vec3(1.,.13,.03),smoothstep(0.,.3,x));c=mix(c,vec3(1.,.36,.10),smoothstep(.25,.55,x));c=mix(c,vec3(1.,.72,.16),smoothstep(.5,.8,x));return mix(c,vec3(1.,.93,.55),smoothstep(.8,1.,x));}
float caustic(vec2 p,float t){float c=0.;for(int i=0;i<3;i++){float f=float(i);vec2 q=p*(1.+f*.35)+vec2(sin(t*.7+f*2.),cos(t*.6+f));q+=vec2(vn(q*1.3+t*.4),vn(q*1.3-t*.35+5.))*1.4;c+=pow(1.-abs(vn(q*1.6)*2.-1.),7.);}return c;}
`;
const HEAD = noiseGLSL + `
uniform vec4 uLook;
uniform float uT; uniform vec3 uVP; uniform ivec3 uSky; uniform ivec2 uCut; uniform float uP, uTear, uBolt, uBeat; uniform vec2 uSweep;
const vec3 INK=vec3(.004,.007,.028),NAVY=vec3(.010,.026,.11),BLUE=vec3(.03,.17,.8),ICE=vec3(.13,.78,1.),VIO=vec3(.42,.12,1.),MAG=vec3(1.,.07,.42),ORG=vec3(1.,.2,.02),AMB=vec3(1.,.55,.06),RED=vec3(.95,.03,.05);
vec3 stars(vec3 d,float k,float th,float size){vec3 p=d*k,c=floor(p);vec3 h=h33(c);if(h.x>th)return vec3(0.);float r=length(fract(p)-.25-.5*h33(c+9.));float tw=.65+.35*sin(uT*(1.+h.y*3.)+h.z*40.);float m=h.y*h.y;
  vec3 tint=h.z<.6?vec3(.75,.9,1.):h.z<.8?vec3(.35,.8,1.):h.z<.92?vec3(1.,.6,.3):vec3(1.,.35,.7);return tint*tw*(smoothstep(size*(.5+m),0.,r)*(1.+5.*m)+.035*m/(r*r*40.+.04));}
vec3 nightBase(vec3 d,vec3 lo,vec3 hi){return mix(lo,hi,smoothstep(-.04,.45,d.y));}
`;
const HILL = `
vec3 sStar(vec3 d,float az){float y=d.y;vec3 c=mix(vec3(.008,.055,.068),INK*.7,smoothstep(-.05,.24,y));c+=vec3(.0,.09,.11)*exp(-abs(y)*13.);
  float milky=exp(-pow(dot(d,normalize(vec3(.6,.55,.25)))*3.2,2.));float f=fbm(d*4.+3.);c+=(NAVY*2.2*f+VIO*.05*f*f)*milky;
  c+=stars(d,26.,.10,.10)+stars(d,60.,.10+.3*milky,.14)*.55+stars(d,11.,.05,.05)*2.2;return c;}
vec3 sSlit(vec3 d,float az){vec2 p=vec2(az*1.15,d.y*1.5);float L=p.x*.86-p.y*.52,K=p.x*.52+p.y*.86;
  vec3 c=INK*1.5;float n=vn(vec2(L*7.,K*2.));
  vec3 left=mix(NAVY*1.3,BLUE*.55,smoothstep(.45,.75,n))+ICE*.7*pow(vn(vec2(L*26.+n*6.,K*5.)),7.);
  float edge=.03*floor(vn(vec2(K*3.,1.))*4.);
  vec3 hot=mix(vec3(.95,.97,1.)*1.9,ICE*1.5,smoothstep(.12,-.28,L+K*.10));hot=mix(hot,VIO*.4+vec3(.9),.25*smoothstep(-.1,.3,L));
  c=mix(left,hot,smoothstep(-.42,-.40,L+edge));c=mix(c,BLUE*.8+ICE*.18*n,smoothstep(.12,.123,L-edge*.6)*(1.-smoothstep(.2,.203,L)));c=mix(c,INK*1.6+NAVY*.3*n,smoothstep(.2,.203,L));
  float tb=abs(L-.52-.02*sin(uT*.3));float dash=smoothstep(.04,.0,abs(fract(K*1.1-uT*.04)-.5)-.41);c+=(VIO*2.2+vec3(.5))*smoothstep(.013,.006,tb)*dash+VIO*.45*exp(-tb*16.);
  float o=smoothstep(.86,.865,L+.05*step(.6,vn(vec2(K*4.,7.))));c=mix(c,mix(ORG*.5,AMB*1.1,smoothstep(.9,1.5,L+.3*n)),o);c+=vec3(2.,1.7,.8)*smoothstep(.055,.04,abs(L-1.12))*smoothstep(.3,.28,abs(fract(K*.8)-.5))*o;
  c+=(RED*.35+MAG*.1)*exp(-abs(L-.72)*9.)*vn(vec2(L*9.,K*4.+uT*.1));
  float w1=abs(p.y-.55-.10*pow(p.x+.1,2.)*3.-.35*p.x),w2=abs(p.y-.75+.4*p.x-.2*p.x*p.x);c*=1.-.85*(smoothstep(.0045,.002,w1)+smoothstep(.0035,.0015,w2))*step(-.42,L)*step(L,.15);
  return mix(c,NAVY+BLUE*.12,smoothstep(.10,-.12,d.y)*.8);}
vec3 sRush(vec3 d,float az){float y=d.y;vec3 c=mix(vec3(.30,.03,.02),vec3(.012,.008,.028),smoothstep(-.02,.42,y));
  float s=0.;vec3 a=vec3(0.);for(int i=0;i<3;i++){float f=float(i);float k=26.+f*30.;float row=floor(y*k+f*3.);float n=vn(vec2(az*(1.1+f*.8)+uT*(1.2+f*1.3)*(h1(row+f*31.)-.2)+row*7.3,row));
    float line=smoothstep(.5,.15,abs(fract(y*k+f*3.)-.5))*smoothstep(.62,.95,n);float q=h1(row*3.1+f);a+=line*(q<.45?ORG*1.5:q<.68?RED:q<.84?MAG:q<.95?AMB*1.4:ICE*1.2);}
  c+=a*smoothstep(.62,.05,abs(y-.08))*1.1;
  for(int i=0;i<7;i++){float f=float(i);vec2 q=vec2(mod(f*1.37+uT*.05*(1.+h1(f)),4.2)-2.1,.10+.34*h1(f+4.));float r=length(vec2(az,y*1.1)-q),R=.06+.13*h1(f+9.);c+=(f<4.?ORG:MAG)*.20*smoothstep(R,R-.015,r)*(.6+.6*smoothstep(R*.6,R,r));}
  c+=MAG*.5*exp(-pow((az-.55)*2.2,2.)-pow((y-.03)*7.,2.))+ORG*.6*exp(-abs(y)*10.);return c;}
vec3 sHeat(vec3 d,float az){float y=d.y;vec3 c=mix(vec3(.30,.66,1.),vec3(.10,.42,.98),smoothstep(-.05,.8,y));vec3 q=vec3(d.xz/(max(y,.0)+.32),0.)*1.0;q.xy+=uT*.02;float n=fbm(q+vec3(0,0,uT*.03)),m=fbm(q*2.1+n*2.+uT*.03);
  float e=smoothstep(.56,.572,n+.1*(m-.5));c=mix(c,vec3(.02,.05,.16),smoothstep(.548,.558,n+.1*(m-.5))*(1.-e)*.8*step(.03,y));return mix(c,heatRamp((n-.52)*3.+m*.75-.1),e*smoothstep(.02,.06,y));}
vec3 sMoon(vec3 d,float az){float y=d.y;vec3 M=normalize(vec3(.10,.40,-1.));float a=acos(clamp(dot(d,M),-1.,1.)),R=.40;vec3 c=mix(vec3(.16,.035,.20),vec3(.010,.008,.05),smoothstep(-.05,.75,y));
  c+=ORG*.55*exp(-max(a-R,0.)*5.)+MAG*.20*exp(-max(a-R,0.)*2.2)+VIO*.10*exp(-max(a-R,0.)*1.0);c+=stars(d,34.,.10,.11)*smoothstep(.0,.5,a-R);
  if(a<R){vec3 X=normalize(cross(vec3(0,1,0),M)),Y=cross(M,X);vec2 p=vec2(dot(d,X),dot(d,Y))/sin(R);float z=sqrt(max(0.,1.-dot(p,p)));vec3 n=vec3(p,z);n.xz*=rot(uT*.012);
    float f=fbm(n*2.3+4.),g=fbm(n*7.);float sea=smoothstep(.46,.56,f);float cr=0.;for(int i=0;i<2;i++){vec3 q=n*(4.+5.*float(i)),k=floor(q);float r=length(fract(q)-.3-.4*h33(k));cr+=(smoothstep(.30,.26,r)-1.4*smoothstep(.27,.15,r))*.12;}
    vec3 s=mix(vec3(1.9,1.35,.55),vec3(1.5,.42,.06),sea*.8)*(.72+.5*g)+cr;s*=mix(.62,1.12,smoothstep(0.,.6,z));c=mix(s,c,smoothstep(R-.004,R,a));}
  float cl=smoothstep(.5,.78,fbm(vec3(az*1.6+uT*.02,y*13.,2.)));c=mix(c,vec3(.10,.018,.13),cl*.75*smoothstep(.5,.05,y));return c;}
vec3 sDawn(vec3 d,float az){float y=d.y;vec3 c=mix(vec3(.95,.42,.50),vec3(.42,.30,.85),smoothstep(-.02,.28,y));c=mix(c,vec3(.10,.16,.62),smoothstep(.2,.85,y));float s=acos(clamp(dot(d,normalize(vec3(.35,.13,-1.))),-1.,1.));c+=vec3(1.,.62,.35)*(.9*smoothstep(.085,.075,s)+.55*exp(-s*4.));
  for(int i=0;i<4;i++){float f=float(i);float n=fbm(vec3(az*(1.3+f*.5)+uT*(.02+.015*f),y*(7.+f*4.)-f,f*3.+uT*.02));c=mix(c,mix(vec3(1.,.62,.70),vec3(.45,.62,1.),f/3.),smoothstep(.48,.72,n)*.42*smoothstep(.62,.0,y));}return c+stars(d,34.,.05,.10)*smoothstep(.35,.8,y)*.8;}
vec3 sSea(vec3 d,float az){float y=max(d.y,-.1);vec3 c=mix(vec3(.004,.10,.24),vec3(.01,.20,.52),smoothstep(-.1,.7,y));vec2 q=d.xz/(max(y,.05)+.12);float ca=caustic(q*1.1,uT*.8);c+=ICE*ca*.55*smoothstep(.12,.75,y);c+=vec3(.6,1.,1.)*1.3*exp(-pow(acos(clamp(dot(d,normalize(vec3(.15,.95,-.45))),-1.,1.))*2.3,2.));
  float sh=vn(vec2(az*5.+d.y*1.5+uT*.06,uT*.12))*vn(vec2(az*11.-uT*.05,3.));c+=vec3(.05,.65,.70)*sh*.75*smoothstep(-.05,.5,y);
  vec2 p=vec2(az*1.0+.25,(y-.42)*1.6);float r=length(p);float ball=smoothstep(.62,.35,r+.12*vn(p*5.+uT*.2));vec2 w=rot(.35)*p*vec2(26.,90.);w.x+=uT*2.5+vn(p*6.)*5.;c=mix(c,vec3(.004,.05,.12),ball*.72);c+=vec3(.35,1.,.9)*pow(vn(w),9.)*2.4*ball;return c;}
vec3 sSpace(vec3 d,float az){vec3 q=d*2.2;q.xy*=rot(.5);float f=fbm(q+fbm(q*1.6+uT*.015)*1.8),g=fbm(q*2.4-f*2.);vec3 c=INK*.7;c+=VIO*.55*pow(f,2.2)*1.6+MAG*1.25*pow(max(0.,f*g*2.2-.30),1.4)*2.2+ICE*.8*pow(max(0.,g-.42),2.)*4.;c*=smoothstep(-.4,.3,d.y)*.9+.25;c+=stars(d,24.,.12,.10)*1.2+stars(d,64.,.35,.15)*.6;
  vec3 P=normalize(vec3(-.55,.52,-1.));float a=acos(clamp(dot(d,P),-1.,1.));vec3 X=normalize(cross(vec3(0,1,0),P)),Y=cross(P,X);vec2 p=rot(.42)*vec2(dot(d,X),dot(d,Y));float R=.17;vec2 e=p*vec2(1.,4.6);float rr=length(e);float ring=smoothstep(.235,.245,rr)*smoothstep(.40,.385,rr)*(.35+.65*vn(vec2(rr*90.,1.)));bool front=p.y<0.;
  float sh=smoothstep(-.3,.9,dot(normalize(vec3(p/R,sqrt(max(0.,1.-dot(p,p)/(R*R))))),normalize(vec3(.7,.5,.5))));vec3 body=mix(vec3(.02,.01,.10),mix(ICE*1.1,vec3(1.),.25),sh)*(.7+.5*vn(vec2(p.y*46.+vn(p*20.),2.)));
  if(!front)c+=mix(MAG,AMB,smoothstep(.24,.4,rr))*ring*.95;c=mix(body,c,smoothstep(R-.003,R,a));if(front)c+=mix(MAG,AMB,smoothstep(.24,.4,rr))*ring*.95;return c+ICE*.25*exp(-max(a-R,0.)*14.);}
vec3 sFlash(vec3 d,float az){vec3 S=normalize(vec3(.34,.30,-1.));float a=acos(clamp(dot(d,S),-1.,1.));vec3 X=normalize(cross(vec3(0,1,0),S)),Y=cross(S,X);vec2 p=vec2(dot(d,X),dot(d,Y));float th=atan(p.y,p.x);
  vec3 c=mix(vec3(.02,.12,.62),vec3(.004,.012,.07),smoothstep(.3,1.5,a));float r1=pow(vn(vec2(th*9.,uT*.25)),3.),r2=pow(vn(vec2(th*34.+3.,uT*.4)),4.);c+=ICE*(r1*1.5+r2*1.2)*exp(-a*1.3);c+=vec3(.75,.93,1.)*(2.6*exp(-a*a*14.)+.7*exp(-a*3.));
  float L=p.x*.8+p.y*.6;vec3 rb=vec3(smoothstep(.10,.0,abs(L-.50)),smoothstep(.09,.0,abs(L-.45))*.7,smoothstep(.12,.0,abs(L-.38)));c+=(rb*vec3(1.2,.7,1.1)+MAG*.3*smoothstep(.05,.0,abs(L-.56)))*.8*vn(vec2(L*3.,th*3.+uT*.1));
  c+=ORG*.75*exp(-pow((p.x+.62)*3.,2.)-pow((p.y+.02)*4.,2.));return c;}
`;
const VEGAS = `
vec3 sStrip(vec3 d,float az){float y=d.y;vec3 c=nightBase(d,vec3(.20,.03,.16),vec3(.010,.006,.045));c+=ORG*.35*exp(-abs(y)*11.)+MAG*.25*exp(-abs(y-.03)*6.);c+=stars(d,40.,.08,.10)*smoothstep(.15,.6,y);
  for(int i=0;i<8;i++){float f=float(i),b=-1.5+f*.43,a=.55*sin(uT*(.25+.07*f)+f*2.1);vec2 q=vec2(az-b,y+.04);float L=length(q),x=abs(atan(q.x,q.y)-a);vec3 k=f<3.?ICE:f<5.?vec3(1.,.8,.5):MAG;c+=k*(smoothstep(.045,.0,x)*.55+.12*exp(-x*14.))*exp(-L*1.5)*step(0.,q.y);}
  float cl=smoothstep(.45,.8,fbm(vec3(az*2.+uT*.03,y*7.,1.)));c+=vec3(.35,.08,.32)*cl*.35*smoothstep(.7,.1,y);
  vec2 g=vec2(az*1.1-.15,y*1.35-.62);float r=length(g);for(int i=0;i<3;i++){float f=float(i),R=.20+.085*f,n=26.+f*10.,a=atan(g.y,g.x)/6.28318*n,ph=fract(a);float on=.25+.95*step(.5,fract((floor(a)+uT*(6.-f*13.)*.7)/4.));c+=(i==0?AMB*1.6:i==1?MAG*1.5:ICE*1.4)*smoothstep(.34,.12,length(vec2((ph-.5)*R*6.28318/n,r-R)*n/(R*6.28318)))*on*1.7;}
  float star=cos(5.*atan(g.x,g.y))*.045+.105;c+=(AMB*1.5+.3)*smoothstep(.008,.0,abs(r-star))*(.7+.5*uBeat)+AMB*.25*smoothstep(star,star*.3,r);return c;}
float meander(vec2 q){vec2 p=abs(fract(q)-.5)*2.;float m=max(p.x,p.y),h=step(.5,fract(m*2.4+.15));vec2 s=fract(q)-.5;h=mix(h,1.-h,step(abs(s.y+.08),.07)*step(0.,s.x));return h;}
float carve(vec2 g){float lat=g.x,lon=g.y;if(lat<-.62){float r=(lat+1.5708),k=floor(r*9.5),n=8.+k*6.;float ring=step(.16,fract(r*9.5)),seg=step(.18,fract(lon*n/6.28318+k*.37));float glyph=step(.42,h2(vec2(floor(lon*n*2./6.28318),floor(r*28.))));return ring*mix(1.,seg*(.55+.45*glyph),step(1.,mod(k,3.)));}
  float b=lat*6.2,k=floor(b),v=fract(b);float line=step(.10,v)*step(v,.90);if(mod(k,3.)<.5)return line*meander(vec2(lon*16./6.28318,v));if(mod(k,3.)<1.5){vec2 c=vec2(lon*22./6.28318,b*2.);float h=h2(floor(c));vec2 q=abs(fract(c)-.5);return line*(h<.45?step(max(q.x,q.y),.36):h<.7?step(.16,max(q.x,q.y))*step(max(q.x,q.y),.40):step(length(q),.34));}return line*step(.22,abs(fract(lon*36./6.28318)-.5)+.12*step(.5,h1(floor(lon*36./6.28318))));}
vec3 sMeteor(vec3 d,float az){float y=d.y;vec3 c=nightBase(d,vec3(.03,.17,.30),vec3(.003,.018,.065));float f=fbm(d*2.6+vec3(0,uT*.01,0)),g=fbm(d*5.5+7.);c+=vec3(.03,.26,.50)*pow(f,2.)*1.5*smoothstep(.95,.1,y)+vec3(.30,.26,.24)*pow(max(0.,f*g*2.6-.35),1.2)*smoothstep(1.,.0,distance(d,normalize(vec3(.3,.35,-1.))));c+=stars(d,34.,.42,.11)*.9+stars(d,70.,.5,.16)*.45;
  vec3 F=normalize(vec3(.16,.20,-1.));vec3 e=d-F;e.y*=1.25;float r=length(e);float w=fbm(d*7.+vec3(uT*.05,-uT*.10,0.)),v=pow(1.-abs(2.*fbm(d*11.+w*2.4+vec3(0.,-uT*.16,0.))-1.),5.);float m=exp(-r*r*16.);c+=(mix(ORG*1.3,vec3(1.,.70,.14)*2.6,v)*v*1.9+ORG*.42*w)*m;
  vec3 G=normalize(vec3(.24,.04,-1.));float m2=exp(-dot(d-G,d-G)*38.);c+=(ICE*1.7*v+vec3(.10,.35,.9)*w*.8)*m2;
  for(int i=0;i<6;i++){float k=float(i);vec3 q=normalize(vec3(-.05+.62*h1(k+2.)+.03*sin(uT*.1+k),.12+.60*h1(k*3.7+1.),-1.));float R=.014+.042*h1(k*5.1)*h1(k+8.),a=distance(d,q);if(a<R){vec3 n=(d-q)/R;float s=.25+.95*smoothstep(-.7,.9,-n.x*.4-n.y*.7);c=mix(vec3(.75,.10,.05),vec3(.9,.42,.2),vn(d.xy*160.))*s;c=mix(c,vec3(.05,.35,.45)*s,step(4.5,k));}c+=ORG*.12*exp(-max(0.,a-R)*60.);}
  vec3 P=normalize(vec3(-.60,.46,-1.));float a=acos(clamp(dot(d,P),-1.,1.)),R=.46;if(a<R){vec3 X=normalize(cross(vec3(0,1,0),P)),Y=cross(P,X);vec2 p=vec2(dot(d,X),dot(d,Y))/sin(R);vec3 n=vec3(p,sqrt(max(0.,1.-dot(p,p)))),o=n;n.yz*=rot(-.62);n.xy*=rot(.16);vec2 ll=vec2(asin(clamp(n.y,-1.,1.)),atan(n.x,n.z)+uT*.07);
    float h=carve(ll),h3=carve(ll+vec2(.016,-.016/max(.25,cos(ll.x))));float grit=fbm(n*9.);vec3 s=mix(vec3(.16,.055,.022),vec3(.98,.44,.13),h*.75+.25*grit);float li=smoothstep(-.35,1.,dot(o,normalize(vec3(.55,.60,.55))));s*=.12+1.25*li;s+=vec3(1.,.5,.2)*(h-h3)*.42*li;s+=vec3(.05,.2,.32)*pow(1.-o.z,2.)*.9;s+=ORG*1.1*pow(max(0.,dot(o,normalize(vec3(.75,-.45,.1)))),5.);c=mix(s,c,smoothstep(R-.004,R,a));}
  c+=ORG*.16*exp(-max(a-R,0.)*9.);return c;}
vec3 sWind(vec3 d,float az){float y=d.y;vec3 c=mix(vec3(.42,.12,.13),vec3(.60,.24,.09),smoothstep(.1,.85,y));c=mix(c,vec3(.26,.075,.15),smoothstep(.45,-.02,y)*.8);float L=y*7.+az*.9;float a=fbm(vec3(L,az*.8-uT*.85,uT*.05)),b=fbm(vec3(L*2.6+3.,az*1.7-uT*1.7,2.));c*=.62+.75*a;c+=vec3(.75,.33,.12)*pow(b,3.)*1.3;c=mix(c,vec3(.9,.45,.25),smoothstep(.62,.9,a*b*2.6)*.35);
  for(int i=0;i<8;i++){float f=float(i);vec2 q=vec2(mod(f*1.31+uT*(.16+.1*h1(f)),4.4)-2.2,.16+.55*h1(f+3.));vec2 e=(vec2(az,y)-q)*vec2(6.5,44.);c+=vec3(1.,.70,.38)*exp(-dot(e,e))*(.5+.4*sin(uT*3.+f));}
  c+=vec3(1.,.85,.75)*pow(vn(vec2(az*90.-uT*26.,y*130.+az*14.)),22.)*1.1;return c;}
vec3 sHurricane(vec3 d,float az){float y=max(d.y,0.);vec3 c=mix(vec3(.88,.34,.13),vec3(.20,.045,.018),smoothstep(-.02,.72,y));
  float z=max(d.y,-.4),cx=.20+.05*sin(uT*.4)-z*.30-.07*sin(z*6.+uT*.6),w=(z<0.?.034*exp(3.8*z):.034+.13*y)+1.15*pow(y,3.);vec2 q=vec2(az-.04,(y-.60)*1.5);float r=length(q),th=atan(q.y,q.x);vec3 s=vec3(cos(th+uT*.22-r*2.6),sin(th+uT*.22-r*2.6),0.)*r*3.2;float n=fbm(s+vec3(0.,0.,uT*.05)),e=fbm(s*2.3+n*1.6);float deck=smoothstep(.14,.44,y);
  c=mix(c,mix(vec3(.16,.035,.015),vec3(.98,.42,.17),smoothstep(.28,.74,n*.7+e*.4)),deck*.85);c+=vec3(1.,.72,.50)*pow(e,4.)*2.6*deck*(.7+1.6*uBolt);
  float x=(az-cx)/w,tw=fbm(vec3(x*1.4+uT*1.3,z*13.-x*2.2+uT*1.7,uT*.3));float lo=max(0.,-d.y),body=smoothstep(1.12,.82,abs(x)+(tw-.5)*.5)*smoothstep(-.34,-.12,d.y);vec3 f=mix(vec3(.10,.018,.008),vec3(.74,.24,.07),smoothstep(.32,.82,tw));f+=vec3(1.,.80,.66)*exp(-pow((x+.74)*3.6,2.))*(1.2+.6*tw);float sk=exp(-pow((az-cx)*8./(1.+lo*5.),2.))*smoothstep(.10,.0,y)*smoothstep(-.40,-.10,d.y);c=mix(c,vec3(.30,.09,.03)*(.5+fbm(vec3(az*16.-uT*2.,y*30.,uT))*1.4),sk*.9);c=mix(c,f,body*smoothstep(.75,.40,y));
  c+=vec3(1.,.86,.78)*(exp(-pow((az+.25)*4.5,2.)-pow((y-.03)*10.,2.))*.7+.22*exp(-abs(y-.02)*18.)*(.3+vn(vec2(az*4.,2.))));float g=az+.62+.10*(vn(vec2(y*13.,floor(uT*.7)))-.5)*2.+.05*(vn(vec2(y*40.,floor(uT*.7)+4.))-.5);c+=vec3(1.,.9,.95)*(smoothstep(.007,.0,abs(g))*4.+.35*exp(-abs(g)*16.))*uBolt*step(.0,y)*step(y,.55);return c*vec3(.96,.68,.44)+vec3(.8,.5,.4)*uBolt*.28;}
vec3 sShow(vec3 d,float az){float y=d.y;vec3 c=nightBase(d,vec3(.05,.05,.24),vec3(.006,.008,.05));c+=stars(d,30.,.22,.12);c+=AMB*.5*exp(-abs(y)*9.);
  for(int i=0;i<4;i++){float f=float(i),b=(f-1.5)*.62;vec2 q=vec2(az-b,y+.06);float x=abs(q.x/max(.05,q.y)-.45*sin(uT*.5+f*1.7));c+=(i%2==0?vec3(1.,.85,.6):ICE)*smoothstep(.20,.0,x)*exp(-max(0.,q.y)*1.5)*step(0.,q.y)*.34;}return c;}
vec3 sFire(vec3 d,float az){float y=d.y;vec3 c=nightBase(d,vec3(.13,.02,.15),vec3(.007,.005,.04));c+=stars(d,40.,.06,.10)*.7;vec3 smoke=vec3(0.);
  for(int i=0;i<6;i++){float f=float(i),T=2.6+.5*h1(f+3.),t=uT/T+h1(f*7.3),k=floor(t);t=fract(t);vec2 q=vec2(az,y)-vec2((h1(k*3.1+f)-.5)*2.3,.30+.42*h1(k*1.7+f*5.));float r=length(q),R=.38*(1.-exp(-t*4.5))*(.7+.6*h1(k+f*2.));q.y+=t*t*.10;r=length(q);float th=atan(q.y,q.x),N=34.+floor(20.*h1(k+f)),a=th/6.28318*N,cell=floor(a),j=h1(cell+k*13.);float sp=smoothstep(.42,.0,abs(fract(a)-.5))*smoothstep(R*1.02+.004,R*(.97-.02*j),r)*smoothstep(R*(.45+.5*t),R,r);
    float r2=R*.58,b=smoothstep(.45,.0,abs(fract(a*.5+.25)-.5))*smoothstep(.022,.0,abs(r-r2));float h=h1(k*2.3+f);vec3 C=h<.35?AMB*1.3:h<.55?MAG*1.3:h<.75?ICE:h<.9?RED*1.4:VIO*1.5;float fade=pow(1.-t,1.4)*smoothstep(0.,.03,t);c+=(C*sp*3.4+(C*.5+.7)*b*1.7)*fade*(.7+.3*sin(uT*40.+cell*3.))+C*1.4*exp(-r*r*420.)*exp(-t*16.)*5.+C*.22*exp(-r*5.)*fade;smoke+=C*fade*exp(-r*3.);}
  return c+smoke*pow(fbm(vec3(az*3.,y*5.,uT*.04)),2.)*.8+ORG*.35*exp(-abs(y)*10.);}
`;
const SEOUL = `
float seoulHill(float az,float y){float h=.055+.075*exp(-pow((az-.42)*3.2,2.))+.018*vn(vec2(az*7.,1.))+.010*vn(vec2(az*31.,4.));float t=step(abs(az-.42),.0038+.0022*step(y,.20))*step(y,.305);t=max(t,step(abs(az-.42),.017)*step(abs(y-.205),.009));t=max(t,step(abs(az-.42),.011)*step(abs(y-.222),.008));return max(step(y,h),t);}
vec3 sDusk(vec3 d,float az){float y=d.y;vec3 c=mix(vec3(1.,.36,.10),vec3(.82,.09,.30),smoothstep(.0,.20,y));c=mix(c,vec3(.28,.07,.55),smoothstep(.14,.42,y));c=mix(c,vec3(.02,.06,.32),smoothstep(.36,.9,y));vec2 s=vec2(az-.30,(y-.10));c+=vec3(1.,.62,.22)*(1.5*smoothstep(.075,.070,length(s))+.6*exp(-length(s)*5.));
  for(int i=0;i<3;i++){float f=float(i),n=fbm(vec3(az*(1.4+f)+uT*(.012+.01*f),y*(10.+f*5.)+f*3.,f));float m=smoothstep(.50,.66,n)*smoothstep(.75,.12,y);c=mix(c,mix(vec3(.24,.03,.22),vec3(1.,.45,.24),smoothstep(.74,.50,n)),m*.72);}
  c+=stars(d,30.,.10,.10)*smoothstep(.4,.8,y);float hs=seoulHill(az,y);c=mix(c,vec3(.05,.012,.09),hs);c+=(MAG+.2)*1.4*smoothstep(.012,.0,length(vec2(az-.42,(y-.207)*1.2)))*(.7+.3*sin(uT*2.));return c;}
float ledDots(vec2 p,float k){vec2 f=fract(p*k)-.5;return mix(.62,1.30,smoothstep(.50,.18,length(f)));}
vec3 sSleepy(vec3 d,float az){float y=d.y;vec3 c=mix(vec3(1.,.44,.13),vec3(.62,.30,.42),smoothstep(-.02,.22,y));c=mix(c,vec3(.10,.17,.50),smoothstep(.14,.72,y));c=mix(c,vec3(.20,.13,.32),step(y,.045+.045*vn(vec2(az*3.3,3.))+.012*vn(vec2(az*17.,1.))));c=mix(c,vec3(.11,.06,.20),step(y,.02+.03*vn(vec2(az*5.+4.,8.))));c+=stars(d,30.,.10,.10)*smoothstep(.45,.85,y);
  vec3 P=normalize(vec3(.08,.33,-1.));float R=.40,a=acos(clamp(dot(d,P),-1.,1.));c+=vec3(1.,.50,.10)*.55*exp(-max(a-R,0.)*4.5);if(a<R){vec3 X=normalize(cross(vec3(0,1,0),P)),Y=cross(P,X);vec2 p=vec2(dot(d,X),dot(d,Y))/sin(R);float z=sqrt(max(0.,1.-dot(p,p)));vec2 q=vec2(atan(p.x,z),asin(clamp(p.y,-1.,1.)));
    float t=mod(uT,17.),wake=smoothstep(8.4,8.8,t)*smoothstep(14.6,14.1,t),wink=smoothstep(7.4,7.6,t)*(1.-smoothstep(8.3,8.4,t)),yawn=smoothstep(14.1,14.6,t)*smoothstep(16.6,16.1,t),bl=smoothstep(.10,.0,abs(t-11.2));vec2 look=vec2(.17*sin(uT*.9),.05*sin(uT*1.3)-.02)*wake;q-=look;q.y-=.03*sin(uT*1.4)*(1.-wake);
    vec3 s=mix(vec3(1.,.36,.03),vec3(1.,.70,.10),smoothstep(-.9,.7,p.y+p.x*.25));s*=.55+.62*z;s+=vec3(1.,.75,.4)*pow(1.-z,3.)*.35;float ink=0.;
    for(int i=0;i<2;i++){float g=i==0?-1.:1.,o=clamp(wake+(i==1?wink:0.),0.,1.)*(1.-bl);vec2 e=q-vec2(g*.40,.15);float shut=smoothstep(.026,.014,abs(e.y+.35*e.x*e.x-.012))*step(abs(e.x),.20);vec2 k=e/vec2(.075,.125*max(.12,o));float open=smoothstep(1.06,.94,length(k))*(1.-smoothstep(.30,.22,length(k-vec2(.25,.38))));ink=max(ink,mix(shut,open,step(.15,o)));s=mix(s,vec3(1.,.20,.12),.30*exp(-dot((q-vec2(g*.60,-.10))*7.,(q-vec2(g*.60,-.10))*7.)));}
    vec2 u=q-vec2(0.,-.20);float br=.05+.018*sin(uT*1.4);float mo=smoothstep(1.08,.92,length(u/vec2(br+.09*yawn,br*1.15+.17*yawn)));float sm=smoothstep(.024,.012,abs(u.y+.04-1.5*u.x*u.x))*step(abs(u.x),.20);ink=max(ink,mix(mo,sm,wake));s=mix(s,vec3(.10,.018,.008),ink*.95);s=mix(s,vec3(.95,.10,.08),smoothstep(1.,.8,length((u+vec2(0.,.11))/vec2(.085,.07)))*yawn);
    s*=ledDots(q,38.);c=mix(s,c,smoothstep(R-.004,R,a));}
  float zz=(1.-smoothstep(7.4,7.8,mod(uT,17.)))*step(.0,y);for(int i=0;i<3;i++){float f=float(i),t=fract(uT*.16+f/3.);vec2 q=(vec2(az,y)-vec2(.34+.20*t+.03*sin(uT+f*2.),.62+.36*t))/(.030+.045*t);float Z=max(step(abs(abs(q.y)-.8),.2)*step(abs(q.x),.9),step(abs(q.x*.95-q.y*.85),.24)*step(abs(q.y),.9));c=mix(c,vec3(.72,.62,1.)*1.5,Z*zz*sin(t*3.14159));}return c;}
vec3 sOdd(vec3 d,float az){float y=d.y;vec3 c=nightBase(d,vec3(.055,.05,.085),vec3(.006,.008,.03));c+=AMB*.10*exp(-abs(y)*9.)+stars(d,30.,.07,.10)*.8;vec3 P=normalize(vec3(.40,.44,-1.));float R=.66,a=acos(clamp(dot(d,P),-1.,1.));c+=vec3(.08,.20,1.)*.34*exp(-max(a-R,0.)*5.);
  if(a<R){vec3 X=normalize(cross(vec3(0,1,0),P)),Y=cross(P,X);vec2 p=vec2(dot(d,X),dot(d,Y))/sin(R);float z=sqrt(max(0.,1.-dot(p,p)));vec3 n=vec3(p,z);n.xz*=rot(uT*.05);n.xy*=rot(.25);float f=fbm(n*3.2),g=fbm(n*9.+f*3.),r=pow(1.-abs(2.*fbm(n*6.+4.)-1.),7.);float mixr=smoothstep(-.42,.36,p.y*.85+p.x*.45+(f-.5)*1.1+.25*sin(uT*.35));vec3 s=mix(vec3(.22,.012,.045),vec3(.05,.15,.95),mixr)*(.35+1.25*g);s+=mix(vec3(.9,.28,.22),vec3(.55,.75,1.),mixr)*(r*.55+pow(g,6.)*5.);
    for(int i=0;i<3;i++){float k=float(i);vec3 C=normalize(vec3(sin(k*2.4+1.),-.55+.6*k,cos(k*2.4+1.)));float q=acos(clamp(dot(n,C),-1.,1.)),th=atan(dot(n,normalize(cross(C,vec3(0,1,0)))),n.y-C.y*dot(n,C));s+=vec3(.6,.78,1.)*(smoothstep(.055,.03,q)*.9+pow(vn(vec2(th*11.,k)),4.)*exp(-q*4.2)*1.5);}
    float wv=sin((p.y+f*.16)*26.-uT*1.2);s*=.85+.25*wv*smoothstep(.2,.9,z);s*=(.42+.75*z);s*=ledDots(vec2(atan(p.x,z),asin(clamp(p.y,-1.,1.))),64.);s+=vec3(.12,.32,1.)*pow(1.-z,4.)*.9;c=mix(s,c,smoothstep(R-.003,R,a));}return c;}
vec3 sTank(vec3 d,float az){float y=max(d.y,-.05);vec3 c=mix(vec3(.004,.30,.34),vec3(.01,.52,.60),smoothstep(-.05,.5,y));c+=vec3(.10,.95,.90)*.55*exp(-pow((y-.13-.02*sin(az*3.+uT*.4))*15.,2.))*(.5+.6*vn(vec2(az*3.-uT*.08,1.)));vec2 q=d.xz/(max(y,.05)+.10);float ca=caustic(q*1.25,uT*.9),up=smoothstep(.36,.80,y+.05*vn(vec2(az*4.+uT*.3,uT*.2)));c=mix(c,vec3(.02,.80,.82),up*.7);c+=vec3(.55,1.,.96)*pow(ca,1.5)*.62*up;
  float sh=vn(vec2(az*6.+y*2.+uT*.05,uT*.10));c+=vec3(.05,.55,.45)*pow(sh,3.)*smoothstep(.0,.6,y);float ed=abs(az+.05)-.74-.16*vn(vec2(y*5.,sign(az)*3.))-.05*vn(vec2(y*19.,az));vec2 b=vec2(az*3.4+.35*step(1.,mod(y*7.,2.)),y*7.);vec2 fb=abs(fract(b)-.5);float crack=smoothstep(.44,.50,max(fb.x*1.02,fb.y)+.05*vn(d.xy*24.));float mo=fbm(vec3(az*5.,y*8.,2.));vec3 rk=mix(vec3(.012,.13,.11),vec3(.05,.36,.10),smoothstep(.35,.75,mo+y*.35));rk*=1.-.75*crack;rk+=vec3(.05,.55,.45)*ca*.16;rk=mix(rk,vec3(.01,.36,.38),.32);c=mix(c,rk,smoothstep(0.,.015,ed)*smoothstep(.62,.54,y+.06*vn(vec2(az*3.,7.))));return c;}
vec3 sPuddle(vec3 d,float az){vec2 p=vec2(az*1.25,d.y*1.7),o=vec2(0.);float hi=0.;for(int i=0;i<9;i++){float f=float(i),t=uT*(.42+.2*h1(f))+h1(f*3.3)*5.,k=floor(t);t=fract(t);vec2 c=vec2((h1(k*2.7+f*9.)-.5)*3.4,h1(k*5.1+f*4.)*1.55),v=p-c;v.y*=1.5;float r=length(v)+.001,w=sin((r-t*.75)*52.)*exp(-pow((r-t*.75)*9.,2.))*(1.-t);o+=v/r*w*.075;hi+=max(0.,w)*.6;}
  p+=o+vec2(.03*(vn(vec2(p.y*16.-uT*.7,3.))-.5),0.);vec3 c=mix(vec3(.018,.012,.065),vec3(.006,.012,.05),smoothstep(0.,1.2,p.y));for(int i=0;i<11;i++){float f=float(i),x=(f-5.)*.31+.10*(h1(f)-.5),w=.030+.055*h1(f+5.),g=exp(-pow((p.x-x)/w,2.));float br=.25+.9*vn(vec2(p.y*(5.+3.*h1(f))-uT*.12,f*7.));float h=h1(f*2.9+1.);vec3 C=h<.32?MAG:h<.55?vec3(.02,.85,.70):h<.75?AMB:h<.9?ICE:RED;float top=.55+.9*h1(f+11.);c+=C*g*br*smoothstep(top,top*.25,abs(p.y-.12))*1.35;c+=C*.10*exp(-abs(p.x-x)*5.)*smoothstep(1.4,0.,p.y);}
  float rw=smoothstep(.03,.0,abs(fract(p.y*3.2+.1)-.5)-.10)*vn(vec2(p.x*20.,floor(p.y*3.2)));c*=1.-.25*rw;return c+vec3(.55,.85,1.)*hi*.75;}
float ell(vec2 p,vec2 r){return length(p/r)-1.;}
vec3 sRabbit(vec3 d,float az){float y=d.y;vec3 c=mix(vec3(.62,.17,.16),vec3(.17,.06,.32),smoothstep(-.02,.26,y));c=mix(c,vec3(.008,.02,.13),smoothstep(.2,.78,y));c+=stars(d,32.,.16,.10)*smoothstep(.2,.6,y);vec3 M=normalize(vec3(-.20,.48,-1.));float R=.33,a=acos(clamp(dot(d,M),-1.,1.));c+=vec3(1.,.62,.25)*(.5*exp(-max(a-R,0.)*5.)+.14*exp(-max(a-R,0.)*1.4));
  if(a<R){vec3 X=normalize(cross(vec3(0,1,0),M)),Y=cross(M,X);vec2 p=vec2(dot(d,X),dot(d,Y))/sin(R);float z=sqrt(max(0.,1.-dot(p,p))),f=fbm(vec3(p*2.4,3.)),g=fbm(vec3(p*8.,1.));vec3 s=mix(vec3(1.55,1.08,.50),vec3(1.15,.66,.24),smoothstep(.4,.65,f))*(.75+.4*g)*(.70+.35*z);
    float hit=pow(abs(sin(uT*1.6)),3.);vec2 q=p-vec2(-.20,-.12);float b=min(ell(q-vec2(0.,-.16),vec2(.19,.25)),ell(q-vec2(.05,.18),vec2(.135,.125)));vec2 e1=rot(-.18)*(q-vec2(.0,.42)),e2=rot(.22-.10*hit)*(q-vec2(-.10,.41));b=min(b,min(ell(e1,vec2(.042,.17)),ell(e2,vec2(.040,.17))));b=min(b,ell(q-vec2(-.19,-.27),vec2(.06,.055)));b=min(b,ell(q-vec2(.06,-.40),vec2(.15,.05)));float ang=-.35+.85*hit;b=min(b,ell(rot(-.6+.5*hit)*(q-vec2(.18,.0-.05*hit)),vec2(.15,.042)));
    vec2 h=q-vec2(.42,.16-.20*hit);h=rot(ang*.25)*h;float ma=max(abs(h.x)-.026,abs(h.y)-.33)/.05;ma=min(ma,max(abs(h.x)-.062,abs(abs(h.y)-.27)-.075)/.05);vec2 k=p-vec2(.23,-.47);float mt=max(abs(k.x)-(.15+.10*k.y*k.y*20.*step(0.,k.y)-.05*smoothstep(.14,.0,abs(k.y+.02))),abs(k.y)-.15)/.05;float sh=min(b,min(ma,mt));s=mix(s,vec3(.42,.17,.08),smoothstep(.10,-.05,sh)*.88);c=mix(s,c,smoothstep(R-.004,R,a));}
  for(int i=0;i<4;i++){float f=float(i),k=7.+f*6.;vec2 u=vec2(az*k+f*3.1,y*k-uT*(.20+.05*f)),id=floor(u);float h=h2(id+f*17.);if(h<.30){vec2 q=fract(u)-.5-(h22(id)-.5)*.45;q.x+=.06*sin(uT+h*40.);float b=smoothstep(.17,.10,length(q*vec2(1.25,1.)));c+=vec3(1.,.42,.09)*(b*(1.3-1.2*q.y*3.)+.16*exp(-dot(q,q)*22.))*(1.1-f*.16)*smoothstep(.02,.10,y)*(.8+.2*sin(uT*5.+h*80.));}}
  c=mix(c,vec3(.03,.012,.075),seoulHill(az,y));c+=AMB*1.3*smoothstep(.012,.0,length(vec2(az-.42,(y-.207)*1.2)));return c;}
`;
const DAWN = `
uniform float uDay;
const vec3 T0=vec3(.024,.046,.052),T1=vec3(.085,.155,.16),PEA=vec3(1.25,.62,.36),SAL=vec3(.70,.22,.14),CRM=vec3(1.5,1.12,.78);
float bank(vec2 p,float k){return fbm(vec3(p.x*1.7+uT*.008,p.y*7.5,k+uT*.012));}
// 구름 낀 하늘과, 구름 틈으로 새는 살구빛 띠
vec3 teal(vec3 d,float az,float open){float y=d.y,n=bank(vec2(az,y),2.),n2=bank(vec2(az*1.6+4.,y*1.7),7.);vec3 c=mix(T1,T0,smoothstep(.28,.62,n));c=mix(c,T0*.8,smoothstep(.25,.9,y)*.6);
  float b=exp(-pow((y-.055)*(22.-10.*open),2.))+.75*open*exp(-pow((y-.17+.05*az)*26.,2.));float gap=b*smoothstep(.60,.40,n2+.10*n);
  c+=SAL*.34*exp(-abs(y-.06)*(12.-5.*open))*(.4+.8*n2)*(.35+.65*open);return mix(c,mix(SAL,PEA,smoothstep(.15,.6,gap)),smoothstep(.10,.42,gap)*(.55+.45*open));}
vec3 sPre(vec3 d,float az){float y=d.y;vec3 c=mix(vec3(.010,.026,.034),vec3(.0015,.003,.010),smoothstep(-.02,.34,y));float n=bank(vec2(az,y),3.);c+=stars(d,30.,.08,.10)*.55;return c*(1.-.75*smoothstep(.42,.62,n));}
vec3 sWood(vec3 d,float az){float y=d.y;vec3 c=mix(vec3(.030,.066,.074),vec3(.005,.011,.022),smoothstep(-.02,.5,y));return c*(1.25-.8*bank(vec2(az,y),5.))+stars(d,30.,.05,.10)*.25*smoothstep(.2,.6,y);}
vec3 sMist(vec3 d,float az){float y=d.y,n=fbm(vec3(az*2.-uT*.02,y*4.,uT*.03));vec3 c=mix(vec3(.115,.155,.155),vec3(.030,.048,.054),smoothstep(-.05,.75,y));c+=vec3(.42,.27,.17)*.55*exp(-(az*az*2.6+pow((y-.06)*2.4,2.)));return c*(.72+.55*n);}
vec3 sRise(vec3 d,float az){float y=d.y,k=smoothstep(3.02,3.86,uDay);vec3 a=teal(d,az,.25+.75*k);float r=length(vec2(az*1.25,(y-.05-.13*k)*1.1));
  float n=fbm(vec3(az*2.2,y*3.,uT*.03));vec3 b=mix(vec3(.125,.150,.142),vec3(.050,.066,.066),smoothstep(.1,.9,y))*(.8+.4*n)+vec3(1.12,.76,.48)*(1.05*exp(-r*r*7.)+.30*exp(-r*2.2));
  return mix(a+PEA*.5*k*exp(-r*4.),b,smoothstep(.35,1.,k)*.88);}
vec3 sCoast(vec3 d,float az){float y=d.y;const float S=-.52;float g=exp(-pow((az-S)*1.5,2.));
  if(y>0.){vec3 c=teal(d,az,1.);float n=bank(vec2(az*1.3,y),11.);float strip=smoothstep(.0,.006,y)*smoothstep(.075+.05*n,.035,y);c=mix(c,mix(SAL*.8,vec3(1.5,.62,.18),g),strip*(.35+.65*g));
    float ray=pow(vn(vec2((az-S)/(y+.09)*2.2,1.)),2.);c+=vec3(1.,.42,.16)*ray*g*exp(-y*13.)*.55;
    float m=.050*exp(-pow((az+1.75)*3.4,2.))+.020*exp(-pow((az+1.45)*4.,2.))+.006*vn(vec2(az*16.,3.));return mix(c,vec3(.065,.085,.095)+SAL*.10,smoothstep(m,m-.003,y)*step(.010,m));}
  float t=max(-y,.0015);vec2 q=d.xz/t;float w=vn(q*vec2(.55,1.6)+vec2(uT*.25,uT*.5))*.6+vn(q*vec2(1.7,4.1)-uT*.4)*.4,far=smoothstep(.0,.22,t);
  vec3 c=mix(mix(vec3(.105,.170,.180),vec3(.42,.25,.16),g),vec3(.012,.070,.092),far);c+=vec3(1.25,.60,.26)*exp(-pow((az-S)*(5.-3.*far),2.))*smoothstep(.45,.80,w)*(1.-.75*far)*1.3;c+=T1*.35*smoothstep(.55,.9,w)*far;
  float isl=smoothstep(.052,.046,abs(az+1.02))*smoothstep(.0035,.0,abs(t-.020)-.007*sqrt(max(0.,1.-pow((az+1.02)/.052,2.))));return mix(c,vec3(.020,.030,.032),isl);}
vec3 sLeaf(vec3 d,float az){float y=d.y;vec3 c=mix(vec3(.13,.27,.46),vec3(.022,.070,.20),smoothstep(-.02,.7,y));vec2 q=d.xz/(max(y,0.)+.30);float n=fbm(vec3(q*1.5+uT*.012,2.)),m=fbm(vec3(q*4.2+3.,uT*.02));float k=smoothstep(.47,.62,n+.16*(m-.5))*smoothstep(-.01,.11,y);c+=vec3(.16,.14,.09)*exp(-abs(y)*12.);
  return mix(c,mix(vec3(.20,.20,.17),vec3(1.00,.86,.52),smoothstep(.42,.72,n+.35*(m-.4))),k*.94);}
vec3 sPeak(vec3 d,float az){float y=d.y;vec3 c=mix(vec3(.17,.33,.36),vec3(.018,.060,.115),smoothstep(-.02,.62,y));vec3 S=normalize(vec3(.16,.36,-1.));float a=acos(clamp(dot(d,S),-1.,1.));
  c=mix(c,vec3(.10,.17,.18),.45*fbm(vec3(az*2.,y*5.,3.)));c+=vec3(.95,.62,.42)*(.42*exp(-a*3.4)+.55*exp(-max(a-.135,0.)*14.));c=mix(c,CRM,smoothstep(.142,.128,a));
  float st=vn(vec2(az*2.4,y*52.))*vn(vec2(az*5.+3.,y*21.));c+=PEA*.75*smoothstep(.34,.62,st)*exp(-pow((y-.10)*13.,2.));c+=vec3(.05,.75,.70)*.35*smoothstep(.042,.036,length(vec2(az+.26,y-.10)))+vec3(.02,.22,.21)*.5*smoothstep(.135,.12,length(vec2(az+.19,y-.12)));
  // 발아래 구름바다: 멀리서 가까이로 겹치고, 산등성이가 사이로 솟는다
  for(int i=0;i<4;i++){float f=float(i),x=az*(5.5-f*.7)+f*3.1+uT*.006*(f+1.)+.42*vn(vec2(az*13.+f*3.,y*34.))+.16*vn(vec2(az*34.,y*80.));float h=.040-.060*f-.028*f*f*.5+(.045+.012*f)*(fbm(vec3(x,f,uT*.01))*1.6-.45)+.017*(1.-pow(abs(vn(vec2(x*3.3,f+2.))*2.-1.),2.))+.009*(1.-pow(abs(vn(vec2(x*8.,f+5.))*2.-1.),2.));
    if(i==1||i==2){float r=-.045-.065*(f-1.)+.115*pow(vn(vec2(az*2.4+f*4.3,f)),1.5)+.020*(1.-abs(vn(vec2(az*8.,f))*2.-1.))+.006*vn(vec2(az*40.,f));vec3 mt=mix(vec3(.026,.046,.054),vec3(.075,.118,.125),2.-f)*(.8+.5*vn(vec2(az*22.+y*60.,y*38.)));c=mix(c,mt,smoothstep(r+.002,r-.002,y));}
    float e=h-y;vec3 l=mix(vec3(1.30,.88,.62),vec3(.20,.27,.30),smoothstep(.0,.055+.02*f,e+.03*(vn(vec2(x*2.,y*30.))-.5)));c=mix(c,l*(1.-.10*f),smoothstep(-.001,.004,e));}
  return c;}
vec3 sReed(vec3 d,float az){float y=d.y,n=bank(vec2(az,y*.8),4.),m=bank(vec2(az*2.+5.,y*1.6),9.);vec3 c=mix(vec3(.34,.37,.32),vec3(.095,.130,.132),smoothstep(.30,.66,n));c=mix(c,vec3(1.05,.70,.46),smoothstep(.36,.66,m)*smoothstep(-.4,1.1,az+y*.8)*.75);c=mix(c,c*.6,smoothstep(.35,.9,y));
  float h=.070-.050*az-.015*az*az+.014*vn(vec2(az*4.,1.))+.004*vn(vec2(az*24.,2.));vec3 g=mix(vec3(.026,.044,.045),vec3(.105,.088,.072),vn(vec2(az*7.+y*20.,y*42.))*smoothstep(h,h-.10,y));c=mix(c,g,smoothstep(h+.002,h-.002,y)*step(-2.3,az));
  float cap=smoothstep(.40,.62,fbm(vec3(az*3.+uT*.02,y*9.,6.)))*exp(-pow((y-h-.012)*20.,2.));return mix(c,vec3(.24,.27,.25),cap*.85);}
`;

/** 그림 f(자리, 붓 방향)를 두 겹의 붓 자국으로 칠한다. a, b는 겹마다의 촘촘함. 색의 x가 음수면 그 자리는 비운다 */
const strokes = (f, a, b) => `  for(int l=0;l<2;l++){float f=float(l),k=l==0?${a}.:${b}.;vec2 q=p*k+f*7.3,g=floor(q);float best=0.;vec3 bc=c;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 id=g+vec2(x,y),j=h22(id+f*31.);vec2 o=id+.15+.7*j;vec2 dr;vec3 k3=${f}((o-f*7.3)/k,dr);if(k3.x<0.)continue;vec2 e=q-o;float u=dot(e,dr),w=dot(e,vec2(-dr.y,dr.x))+.10*u*u*(j.x-.5);
      float m=smoothstep(1.,.72,length(vec2(u/1.18,w/.30)));float pr=m*(.2+j.y);if(pr>best){best=pr;float br=.72+.56*vn(vec2(w*22.+j.x*40.,u*2.));bc=k3*(.66+.72*j.x)*br*(1.+.55*smoothstep(-.3,.3,w));}}c=mix(c,bc,step(.001,best));}`;
// 강가의 별밤에 뜨는 별 열두 개의 자리와, 날아온 별빛이 거기 꽂히는 때(uDay). 하늘과 날아가는 별빛(show.js)이 같이 쓴다
export const STARS = `const vec3 RS[12]=vec3[12](vec3(-.43,.56,1.),vec3(-.23,.66,.9),vec3(-.08,.60,.9),vec3(.05,.53,1.25),vec3(.15,.41,1.),vec3(.27,.47,1.1),vec3(.25,.66,.7),vec3(.50,.30,.9),vec3(.20,.22,.55),vec3(-.19,.23,.55),vec3(-.24,.38,.5),vec3(.62,.52,.8));
// 강가에 들어서면(uDay 1~2) 별자리 전체가 천천히 돌고, 별마다 제 둘레를 엇갈려 맴돈다
vec2 starAt(int i){float f=float(i),g=smoothstep(1.,1.12,uDay)*step(uDay,2.5),a=1.25*smoothstep(1.02,1.98,uDay)*g,t=uT*(1.0+.45*fract(f*.618))*(mod(f,2.)<.5?1.:-1.)+f*2.;vec2 q=(RS[i].xy-vec2(.05,.47))*vec2(1.,1.9);q=vec2(cos(a)*q.x-sin(a)*q.y,sin(a)*q.x+cos(a)*q.y)*vec2(1.,1./1.9);return vec2(uLook.z+.05,.47)+q+.010*vec2(sin(uT*.31+f),cos(uT*.27+f*2.))+.034*g*vec2(cos(t),.8*sin(t));}
float landAt(int i){return .80+.07*fract(float(i)*.618);}`;
const CANVAS = `
uniform float uDay;
// 안개인지 구름인지 모를 얇은 결과, 어디엔가 있는 달의 푸른 반사
vec3 haze(vec3 d,float az,float k){float y=d.y;vec3 q=vec3(az*1.1+uT*.010,y*2.2,uT*.014);float n=fbm(q*1.6+fbm(q*2.4)*1.1),m=fbm(q*3.4+5.);vec3 c=mix(vec3(.010,.028,.066),vec3(.002,.005,.024),smoothstep(-.02,.75,y));
  float g=exp(-pow((az+.55)*.9,2.)-pow((y-.50)*1.7,2.));c+=vec3(.030,.105,.185)*g*(.35+1.3*n);c+=vec3(.022,.060,.115)*smoothstep(.40,.72,n)*(.35+.65*g)*k;return c*(1.-.45*smoothstep(.45,.7,m)*k);}
vec3 lane(vec3 d,float az){vec3 c=haze(d,az,1.);c+=vec3(.05,.12,.22)*.45*exp(-pow((d.y-.05)*9.,2.))*fbm(vec3(az*3.-uT*.03,d.y*7.,1.));return c+stars(d,40.,.07,.10)*.42*smoothstep(.06,.35,d.y);}
// 강가의 별밤: 옆으로 누운 붓 자국, 방사로 뻗는 별, 강물에 길게 떨어지는 등불
${STARS}
// 화소마다 가까운 별만 먼저 골라 둔다. 붓 자국 하나하나가 별을 다 재면 무겁다
vec4 N0,N1,N2;void near(vec2 p){N0=N1=N2=vec4(0.);vec3 E=vec3(9.);   /* 제 크기에 견주어 가까운 셋. 아무 셋이나 남기면 네 별이 겹칠 때 하나가 잘려 나간다 */for(int i=0;i<12;i++){vec3 o=RS[i];float f=float(i);vec2 s=starAt(i);vec2 q=p-s;float R=.144*o.z+.09;if(dot(q,q)<R*R){vec4 n=vec4(s,o.z,f);float e=length(q)/o.z;if(e<E.x){N2=N1;N1=N0;N0=n;E=vec3(e,E.xy);}else if(e<E.y){N2=N1;N1=n;E=vec3(E.x,e,E.y);}else if(e<E.z){N2=n;E.z=e;}}}}
vec3 rhone(vec2 c,out vec2 dir){float x=c.x-uLook.z,n=vn(vec2(x*2.6+uT*.22,c.y*5.)),m=vn(vec2(x*7.-uT*.30,c.y*17.+4.));vec2 v=vec2(1.,.34*sin(x*5.+uT*.9)+.30*(n-.5));
  vec3 col=mix(vec3(.10,.25,.62),vec3(.018,.060,.27),smoothstep(.25,.95,c.y+.45*(n-.5)+.30*abs(x)));col=mix(col,vec3(.30,.52,.84),smoothstep(.48,.80,n*.6+m*.5)*smoothstep(.95,.35,c.y)*.85);col=mix(col,vec3(.035,.15,.36),smoothstep(.55,.80,m)*.6);
  for(int i=0;i<3;i++){vec4 o=i==0?N0:i==1?N1:N2;if(o.z<=0.)break;float f=o.w;vec2 q=c-o.xy;float r=length(q)+1e-4,R=.036*o.z*(1.+.20*sin(uT*(2.1+.2*f)+f*3.));if(r>R*4.)continue;float w=exp(-r*r/(R*R*2.4));float s=mod(f,2.)<.5?1.:-1.,ar=.5+.5*sin(atan(q.y,q.x)*s*3.-r*70.+uT*4.2);v=mix(v,q/r*1.2+vec2(-q.y,q.x)/r*s*1.8,clamp(w*1.8,0.,1.));col=mix(col,mix(vec3(.16,.42,.78),vec3(.78,.95,.74),ar),clamp(w*.95,0.,1.));col=mix(col,vec3(1.55,1.30,.42),smoothstep(R*1.15,R*.45,r));col=mix(col,vec3(2.1,1.9,1.2),smoothstep(R*.5,R*.2,r));}
  dir=normalize(v);return col;}
vec3 sRhone(vec3 d,float az){vec2 p=vec2(az,d.y*1.08+.36-uLook.y);near(p);vec2 dir;vec3 c=rhone(p,dir)*.62;if(d.y>-.03){${strokes("rhone", 19, 33)}}
  c*=vec3(.62,.64,.72);
  for(int i=0;i<3;i++){vec4 o=i==0?N0:i==1?N1:N2;if(o.z<=0.)break;float f=o.w;vec2 q=p-o.xy;float r=length(q),R=.036*o.z;if(r>R*3.2)continue;float a=atan(q.y,q.x),st=vn(vec2(abs(mod(a+uT*(mod(f,2.)<.5?1.1:-1.1),6.28318)-3.14159)*7.+f*9.,r*30.)),e=r*(1.+.45*(st-.5))/(1.+.16*sin(uT*(2.1+.2*f)+f*3.));c+=vec3(.55,.62,.36)*.34*exp(-r*r/(R*R*1.6))*(.5+st);c=mix(c,vec3(1.15,.95,.34)*(.75+.5*st),smoothstep(R*.92,R*.70,e));c=mix(c,vec3(1.45,1.38,.92),smoothstep(R*.46,R*.28,e));}
  float x=az,cell=floor(x*8.),lx=(cell+.25+.5*h1(cell+2.))/8.,big=step(.30,h1(cell+7.)),dx=x-lx,shore=.022+.020*vn(vec2(x*26.,1.))+.030*pow(vn(vec2(x*7.,3.)),3.);
  // 건너편 마을의 검푸른 윤곽과 가스등
  if(d.y<shore&&d.y>-.004){float b=vn(vec2(x*160.,d.y*70.));c=mix(vec3(.006,.012,.050),vec3(.030,.055,.130),b);}
  c+=vec3(1.5,.78,.16)*big*(exp(-(dx*dx+pow(d.y-.012,2.))*9000.)*1.6+exp(-(dx*dx+pow(d.y-.012,2.))*2200.)*.40)*smoothstep(.5,.36,abs(fract(x*8.)-.5));
  if(d.y<=-.004){float y=-d.y,lay=y/(y+.10),r=floor(lay*78.),j=h1(r),b=vn(vec2(x*22.+j*40.+uT*.25,r)),b2=vn(vec2(x*60.+j*9.,r*1.7));c=mix(vec3(.006,.022,.095),vec3(.030,.105,.30),b)*(.75+.5*b2);
    c=mix(c,vec3(.10,.24,.42),smoothstep(.62,.80,b)*.5);float wd=.0075+.030*lay,k=dx+(j-.5)*wd*1.1+.004*sin(uT*1.4+r);float on=smoothstep(wd,wd*.55,abs(k))*step(.24,h1(r+cell*13.+floor(uT*1.6+j*5.)*.37))*big;c=mix(c,mix(vec3(1.25,.74,.14),vec3(1.0,.40,.05),b2)*(.55+.6*b),on*(1.-.55*lay));}
  return c;}
// 첫 하늘. 날아온 별빛이 꽂힌 자리마다 별이 켜지고, 거기서 강가의 별밤이 번져 나와 하늘을 다 덮는다
vec3 sHaze(vec3 d,float az){if(uDay>=.985)return sRhone(d,az);vec3 c=lane(d,az);if(uDay<.79)return c;vec2 p=vec2(az,d.y*1.08+.36-uLook.y);float e=-9.,n=.10*(vn(vec2(p.x*7.,p.y*34.))-.5)+.05*(vn(p*46.)-.5);vec3 lit=vec3(0.);
  for(int i=0;i<12;i++){float t=uDay-landAt(i);if(t<=0.)continue;float r=length(p-starAt(i)),R=.036*RS[i].z,k=exp(-t*34.);e=max(e,2.4*pow(clamp((t-.012)/(.985-.012-landAt(i)),0.,1.),1.7)-r+n*smoothstep(.0,.05,t));
    lit+=vec3(1.,.62,.20)*(exp(-r*r/(R*R*(2.+90.*t)))*(.55+1.6*k)+.55*k*exp(-pow((r-t*2.6)*30.,2.)))+vec3(1.,.90,.60)*1.5*smoothstep(R*.8,R*.3,r);}
  return e>0.?sRhone(d,az)+vec3(1.,.66,.26)*exp(-e*34.)*.55:c+lit+vec3(1.,.60,.22)*exp(e*26.)*.35;}
// 사이프러스가 선 길: 겹겹이 도는 별과 주황 테두리의 초승달이 달리는 내내 서로를 돌아 자리를 바꾼다. 별에서는 물결이 퍼져 온 하늘을 지나가고, 끝으로 갈수록 새벽빛이 오른다
vec2 pair(){float a=3.3*smoothstep(2.08,2.98,uDay)+.16*sin(uT*.9);return vec2(-cos(a),sin(a)*.42)*(.36+.030*sin(uT*1.3));}
vec3 cypress(vec2 c,out vec2 dir){float x=c.x-uLook.z;vec2 O=pair(),so=vec2(x,c.y-.49)-O,mo=vec2(x,c.y-.51)+O;float dawn=smoothstep(2.45,2.98,uDay);vec2 v=vec2(1.,.60*sin(x*3.4+c.y*3.+uT*.7)+.25);float n=vn(vec2(x*3.+uT*.04,c.y*6.)),w0=.5+.5*sin((c.y+x*.22)*46.+sin(x*5.+uT*.9)*2.6-uT*.8);
  vec3 col=mix(vec3(.13,.22,.60),vec3(.028,.060,.30),smoothstep(.15,.80,c.y+.3*(n-.5)));col=mix(col,vec3(.24,.40,.80),w0*.45);
  float cl=smoothstep(.30,.10,c.y-.12*dawn+.10*sin(x*4.+1.-uT*.55)+.16*(n-.5));col=mix(col,mix(vec3(.36,.44,.70),mix(vec3(.86,.88,.92),vec3(1.10,.72,.50),dawn),w0),cl*.80);
  float R=length(so),wv=pow(.5+.5*sin(R*15.-uT*2.7),4.)*exp(-R*1.1)*smoothstep(.22,.42,R);col=mix(col,mix(vec3(.45,.78,.92),vec3(.95,.90,.55),wv),wv*.62);v=mix(v,vec2(-so.y,so.x)/(R+1e-4)*1.6,wv*.8);
  R=length(mo);wv=pow(.5+.5*sin(R*17.-uT*3.4+1.),4.)*exp(-R*1.3)*smoothstep(.16,.34,R);col=mix(col,mix(vec3(.30,.56,.95),vec3(1.10,.66,.34),wv),wv*.58);v=mix(v,vec2(mo.y,-mo.x)/(R+1e-4)*1.6,wv*.8);
  vec2 q=so;float r=length(q)+1e-4,a=atan(q.y,q.x),w=smoothstep(.42,.18,r);v=mix(v,vec2(-q.y,q.x)/r*2.5,w);float rg=.5+.5*sin(r*86.-uT*4.4-a*2.+.7*sin(a*3.+uT));col=mix(col,mix(vec3(.05,.13,.48),mix(vec3(.62,.84,.86),vec3(1.05,1.05,.62),smoothstep(.20,.06,r)),rg),smoothstep(.31,.20,r));col=mix(col,mix(vec3(1.45,1.20,.28),vec3(1.5,.62,.12),rg*.6),smoothstep(.066,.046,r+.010*sin(uT*2.6)));
  q=rot(.55*sin(uT*1.1))*mo;r=length(q)+1e-4;a=atan(mo.y,mo.x);w=smoothstep(.40,.16,r);v=mix(v,vec2(mo.y,-mo.x)/r*2.5,w);rg=.5+.5*sin(r*80.-uT*4.8+a*2.+.7*sin(a*3.-uT));col=mix(col,mix(vec3(.035,.10,.42),mix(vec3(.30,.60,.98),vec3(.70,.86,.90),smoothstep(.22,.10,r)),rg),smoothstep(.31,.18,r));float cr=smoothstep(.118,.104,r)*smoothstep(.088,.102,length(q-vec2(-.032,.012)));col=mix(col,mix(vec3(1.7,.62,.10),vec3(1.8,1.15,.34),rg),cr);col+=vec3(1.,.42,.10)*.20*exp(-abs(r-.11)*26.)*smoothstep(-.05,.10,q.x);
  dir=normalize(v);return col;}
vec3 sCypress(vec3 d,float az){vec2 p=vec2(az,d.y*1.08+.40-uLook.y);vec2 dir;vec3 c=cypress(p,dir)*.62;if(d.y>-.03){${strokes("cypress", 20, 36)}}c*=vec3(.62,.63,.70);
  float x=az*1.,h=.030+.022*sin(x*3.1+.6)+.010*sin(x*9.);if(d.y<h){float b=vn(vec2(x*50.+d.y*60.,(d.y-x*.1)*190.));c=mix(vec3(.018,.045,.16),vec3(.07,.15,.34),b);}h=-.006+.008*sin(x*5.);if(d.y<h){float b=vn(vec2(x*130.+d.y*90.,d.y*60.));vec3 gold=mix(vec3(.20,.105,.012),vec3(.62,.36,.05),b),fl=mix(vec3(.10,.27,.17),vec3(.36,.20,.24),smoothstep(.35,.65,vn(vec2(x*26.,d.y*70.))))*(.6+.8*b);   // 길옆 물결(world.js의 uRoom)이 먼 데까지 닿으면 끝자락도 따라 바뀐다
    float k=d.y*.12;c=mix(gold,fl,smoothstep(2.262,2.282,uDay-k)-smoothstep(2.662,2.682,uDay-k));}return c;}
// 손잡고 걷는 밤: 군청 붓질 위에 오려 붙인 듯한 노란 별, 그 아래로 손을 잡은 사람들이 줄지어 걷는다
float cone(vec2 p,vec2 a,vec2 b,float ra,float rb){vec2 d=b-a;float t=clamp(dot(p-a,d)/dot(d,d),0.,1.);return length(p-a-d*t)-mix(ra,rb,t);}
float melt(float a,float b){float h=max(.040-abs(a-b),0.)/.040;return min(a,b)-h*h*.010;}
float soft(float a,float b){float h=max(.075-abs(a-b),0.)/.075;return min(a,b)-h*h*.019;}
float spiky(vec2 q,float k,float n){float a=atan(q.y,q.x)/6.28318*n+k,i=floor(a),t=1.-abs(fract(a)-.5)*2.;return length(q)/(.42+(.75+.55*h1(mod(i,n)+k*7.))*t*t);}
const float PW=.35;   // 한 사람 폭의 반 (키가 1)
float hands(float i){return .690+.100*sin(i*2.4+uT*1.7);}
// 젊은 어른 여성과 남성이 번갈아 선 매끈한 그림자. 여성은 허리가 가늘고 골반이 부드럽게, 남성은 어깨가 넓고 골반이 좁다.
// 골반과 어깨가 엇갈려 흔들리고, 발끝으로 디딜 때마다 몸이 떠오르며, 든 다리는 무릎을 접는다
float rise(float ph){float c=cos(ph);return .060*c*c;}
float person(vec2 q,float id){float m=mod(id,2.),ph=uT*2.3+id*2.2,b=rise(ph),d,ln=.052*sin(ph*.5+id);q.y-=b;
  vec2 ch=vec2(.012+ln*.5,.775),wa=vec2(.012-ln*.10,.640),hip=vec2(.012-ln*.75,.520),sh=vec2(mix(.046,.084,m),0.),ne=vec2(ln*.9+.014,.885);
  // 몸통: 가슴에서 허리로, 허리에서 골반으로
  d=melt(cone(q,ch,wa,mix(.045,.060,m),mix(.029,.043,m)),cone(q,wa,hip,mix(.029,.043,m),mix(.057,.043,m)));
  d=soft(d,cone(q,ch+vec2(-sh.x*.85,.014),ch+vec2(sh.x*.85,.014),mix(.020,.025,m),mix(.020,.025,m)));d=melt(d,cone(q,ch+vec2(0.,.03),ne+vec2(0.,.02),mix(.018,.026,m),mix(.015,.022,m)));
  d=min(d,cone(q,vec2(ln*1.02+.015,.917),vec2(ln*1.25+.020,.952),mix(.030,.034,m),.040));
  // 팔다리는 마디마다 굵기를 맞춰 그대로 잇고, 몸에 닿는 데서만 녹인다
  for(int k=0;k<2;k++){float a=ph+3.14159*float(k),s=sin(a),u=max(0.,cos(a));u*=u;vec2 hj=hip+vec2((k==0?-.012:.012)+.010*s,-.012),kn=hip+vec2(.095*s+.105*u+.006,-.238+.090*u),ft=kn+vec2(.045*s-.145*u,-.232+.075*u),cf=mix(kn,ft,.35);
    float leg=min(min(cone(q,hj,kn,mix(.049,.044,m),.0245),cone(q,kn,cf,.0245,.0235)),min(cone(q,cf,ft,.0235,.011),cone(q,ft,ft+vec2(.020-.045*u,-.046),.011,.005)));d=melt(d,leg);}
  for(int k=0;k<2;k++){float sd=k==0?-1.:1.;vec2 so=ch+vec2(sh.x*sd,.012),hd=vec2(PW*sd,hands(id+(sd>0.?1.:0.))-b),el=mix(so,hd,.48)+vec2(0.,-.026);
    d=melt(d,min(cone(q,so,el,mix(.019,.028,m),mix(.0145,.020,m)),cone(q,el,hd,mix(.0145,.020,m),.011)));}
  return d;}
vec3 dance(vec2 c,out vec2 dir){float x=c.x-uLook.z,n=vn(vec2(x*3.-uT*.05,c.y*6.)),w0=.5+.5*sin((c.y+.07*sin(x*4.+uT*.22))*40.+n*4.);vec2 v=vec2(1.,.50*cos(x*4.+uT*.22)+.5*(n-.5));
  vec3 col=mix(vec3(.075,.13,.74),vec3(.030,.035,.34),smoothstep(.15,.90,c.y+.35*(n-.5)));col=mix(col,vec3(.13,.36,1.0),w0*.42);col=mix(col,vec3(.18,.62,.86),smoothstep(.66,.90,n*.6+w0*.4)*.55);
  for(int i=0;i<3;i++){vec4 o=i==0?N0:i==1?N1:N2;if(o.z<=0.)break;vec2 q=c-o.xy;float r=length(q)+1e-4,R=.040*o.z;if(r>R*3.)continue;float w=exp(-r*r/(R*R*2.2));v=mix(v,vec2(-q.y,q.x)/r*2.,clamp(w*1.5,0.,1.));col=mix(col,vec3(.22,.50,1.),w*.6);}
  dir=normalize(v);return col;}
vec3 sDance(vec3 d,float az){vec2 p=vec2(az,d.y*1.08+.40-uLook.y);near(p);const float H=.345;vec2 dir;vec3 c=dance(p,dir)*.62;if(d.y>-.03){${strokes("dance", 20, 35)}}c*=vec3(.62,.62,.74);
  for(int i=0;i<3;i++){vec4 o=i==0?N0:i==1?N1:N2;if(o.z<=0.)break;vec2 q=(p-o.xy)*rot(.25*sin(uT*.5+o.w));float R=.036*o.z,e=spiky(q/R,o.w,8.)+.10*(vn(q*160.)-.5);c=mix(c,vec3(1.20,.86,.12)*(.72+.5*vn(vec2(atan(q.y,q.x)*9.,length(q)*50.))),smoothstep(1.05,.95,e)*max(smoothstep(.63,.65,o.y),smoothstep(.045,.080,abs(fract((o.x-uT*.026)/(2.*PW*H))-.5)*2.*PW*H)));}   // 사람 머리 뒤에 오는 별은 왕관처럼 보여서 잠시 사그라든다
  // 사람들: 고른 간격으로 끝없이 이어져 천천히 지나간다
  vec2 q=vec2(p.x-uT*.026,p.y-.222-.030*sin(p.x*2.3+.5))/H;if(q.y>-.12&&q.y<1.32){float id=floor(q.x/(2.*PW));q.x-=(id+.5)*2.*PW;float ph=uT*2.3+id*2.2,ln=.052*sin(ph*.5+id),e=person(q,id)+.004*(vn(q*14.)-.5),in_=smoothstep(.013,-.011,e);
    q.y-=rise(ph);vec2 hd=q-vec2(ln*1.15+.017,.935);float o=max(e,0.),br=(.85+.15*sin(uT*1.6))*(.80+.40*vn(q*vec2(9.,13.)-uT*.3)),up=.35+.65*smoothstep(.1,.9,q.y),hr=max(length(hd)-.045,0.);
    // 몸에서 빛이 번진다. 머리 둘레가 가장 환하고, 뾰족한 데 없이 옅어진다
    c=mix(c,vec3(1.15,.74,.20),clamp((.80*exp(-o*26.)*up+.26*exp(-o*8.)*up+.70*exp(-hr*13.))*br,0.,.92)*(1.-in_));c+=vec3(1.,.72,.30)*.38*exp(-hr*24.)*br*(1.-in_);
    c=mix(c,mix(vec3(.006,.012,.070),vec3(.014,.040,.19),smoothstep(.0,.95,q.y)),in_*.87);c+=vec3(1.,.66,.22)*.42*smoothstep(-.030,.0,e)*in_*up*br;
    float hb=length((q-vec2(ln*.5+.032,.745))*vec2(1.15,1.))-(.020+.004*sin(uT*5.+id));c=mix(c,vec3(1.05,.10,.07),smoothstep(.007,-.006,hb)*.92);}
  float h=.004+.022*sin(az*2.7+.9)+.010*sin(az*7.);if(d.y<h){float b=vn(vec2(az*50.+d.y*60.,(d.y-az*.1)*190.));c=mix(vec3(.008,.014,.085),vec3(.035,.060,.26),b);}return c;}
// 소용돌이: 붓 자국 하나하나가 흐름을 따라 눕고, 소용돌이와 별이 서로를 도는 사이로 큰 달이 떠오른다
vec3 whorl(int i){float f=float(i);if(i<3){float a=uT*(.62-.09*f)+f*2.1;return vec3(uLook.z+(f-1.)*.46+.13*cos(a),.40+(f==1.?.36:.02)+.09*sin(a),.17+.045*f+.022*sin(uT*1.4+f*2.));}
  float a=uT*.24+f*1.73;return vec3(uLook.z+cos(a)*(.62+.14*h1(f)),.42+sin(a)*.27,.050+.030*h1(f+3.));}
const float MR=.165;vec2 moonAt(){float g=smoothstep(4.24,4.48,uDay);return vec2(uLook.z-.95*g,mix(-.20,.40,smoothstep(3.96,4.22,uDay))-.42*g*g);}
// 달이 지나간 뒤, 호박빛 물결이 하늘에 섞이는 정도
float dusk(){return smoothstep(4.62,4.76,uDay)*(1.-smoothstep(5.02,5.2,uDay));}
vec3 brush(vec2 c,out vec2 dir){vec2 v=vec2(1.,.42*sin(c.x*2.6+uT*.3)+.25*sin(c.y*7.-uT*.25));vec3 col=mix(vec3(.030,.125,.34),vec3(.008,.022,.115),smoothstep(.12,.75,c.y+.10*sin(c.x*4.+uT*.2)));float w0=.5+.5*sin(c.y*34.+sin(c.x*3.+uT*.4)*3.4);col=mix(col,vec3(.035,.24,.56),w0*.42);
  col=mix(col,vec3(.85,.50,.16),smoothstep(.17,.05,abs(c.y-.13-.05*sin(c.x*3.-uT*.35)))*.22*(.4+w0));
  for(int i=0;i<7;i++){vec3 o=whorl(i);vec2 q=c-o.xy;float R=o.z,far=i<3?2.5:3.9;if(dot(q,q)>R*R*far*far)continue;float r=length(q)+1e-4,s=mod(float(i),2.)<.5?1.:-1.;
    if(i<3){float w=exp(-r*r/(R*R));v=mix(v,vec2(-q.y,q.x)/r*s*3.-q/r*.5,clamp(w*1.7,0.,1.));float sp=.5+.5*sin(atan(q.y,q.x)*s*2.-r*44.+uT*(4.6-.5*float(i)));vec3 k=mix(vec3(.02,.09,.33),mix(vec3(.10,.50,.86),vec3(.95,.70,.34),smoothstep(.62,1.,sp)),sp);col=mix(col,k,clamp(w*1.35,0.,1.));}
    else{float w=exp(-r*r/(R*R*2.6));v=mix(v,vec2(-q.y,q.x)/r*s*2.,clamp(w*1.6,0.,1.));float h=h1(float(i)*3.7),ri=.55+.45*sin(r*120.-uT*5.5);vec3 k=h<.55?vec3(1.35,.74,.16):h<.8?vec3(1.3,.30,.20):vec3(.55,1.05,1.25);col=mix(col,k*(.45+.75*ri),clamp(w*1.25,0.,1.));col=mix(col,vec3(1.9,1.5,.85),smoothstep(R*.55,R*.35,r));}}
  // 달: 지붕 너머에서 떠오르고, 둘레의 하늘이 달을 따라 둥글게 눕는다
  float R=MR;vec2 m=c-moonAt();if(dot(m,m)<1.4){float a=length(m)+1e-4,o=max(a-R,0.),W=exp(-o*3.4),rb=.5+.5*sin(a*74.+1.3*sin(atan(m.y,m.x)*2.)-uT*.6);v=mix(v,vec2(-m.y,m.x)/a*2.5,min(1.,W*1.25));
  col=mix(col,mix(vec3(.012,.075,.23),vec3(.10,.40,.50),rb),W*.80);col+=vec3(.75,.72,.42)*.20*exp(-o*15.);}
  float D=dusk();if(D>.01){float y=c.y+.05*sin(c.x*4.2+uT*.5)+.03*sin(c.x*9.-uT*.35),b=.5+.5*sin(y*36.);float k=D*smoothstep(.14,.36,c.y)*smoothstep(.52,.74,b);col=mix(col,mix(vec3(1.05,.40,.07),vec3(1.10,.72,.20),.5+.5*sin(y*17.+1.)),k*.80);v=mix(v,vec2(1.,.45*cos(c.x*4.2+uT*.5)),D*.7*smoothstep(.12,.35,c.y));}
  dir=normalize(v);return col;}
// 두 귀를 감싸 쥔 사람. 뭉크의 몸짓을 이 하늘의 붓과 물감으로 그린다. q는 머리 가운데가 0, 머리 높이가 0.7
const float FS=.31;vec2 manAt(){float t=clamp((uDay-4.71)/.32,0.,1.)*2.-1.;return vec2(uLook.z-.66*(.45*t+.55*t*t*t),.45+.012*sin(uT*2.1));}
float limb(vec2 p,vec2 a,vec2 b){vec2 d=b-a;return length(p-a-d*clamp(dot(p-a,d)/dot(d,d),0.,1.));}
float skull(vec2 q){return length(vec2(q.x/mix(.120,.262,smoothstep(-.36,.10,q.y)),(q.y-.01)/.36));}
vec3 man(vec2 c,out vec2 dir){vec2 q=(c-manAt())/FS;dir=vec2(0.,1.);q.x-=.05*sin(q.y*2.4+uT*1.1)*smoothstep(-.1,-1.,q.y);float ax=abs(q.x),sd=sign(q.x),h=skull(q);vec2 m=vec2(ax,q.y);
  float hand=min(limb(m,vec2(.335,-.40),vec2(.262,-.06))-.045,limb(m,vec2(.262,-.06),vec2(.215,.15))-.034);
  if(hand<0.){dir=normalize(vec2(-sd*.25,1.));return mix(vec3(.90,.60,.22),vec3(.36,.50,.40),.6*step(.5,fract(q.y*8.)));}
  if(h<1.){float a=atan(q.y,q.x),rb=.5+.5*sin(h*17.);dir=normalize(vec2(-q.y*.55,q.x+.02*sd));vec3 k=mix(vec3(.98,.74,.32),vec3(.78,.50,.17),rb);k=mix(k,vec3(.20,.40,.44),.85*smoothstep(.62,.95,h));k=mix(k,vec3(.28,.46,.50),.65*exp(-pow((ax-.105)/.045,2.)-pow((q.y+.12)/.09,2.)));return k;}
  float arm=min(limb(m,vec2(.30,-.95),vec2(.46,-.66))-.10,limb(m,vec2(.46,-.66),vec2(.335,-.38))-.075),w=mix(.10,.40,smoothstep(-.28,-.85,q.y));
  if(arm<0.||(q.y<-.26&&ax<w)){float s=q.x*15.+1.6*sin(q.y*3.2+uT*.6);dir=normalize(vec2(.22*cos(q.y*3.2+uT*.6)+(arm<0.?sd*.5:0.),1.));float b=.5+.5*sin(s);return mix(vec3(.010,.030,.13),mix(vec3(.03,.20,.44),vec3(.62,.32,.08),step(.72,fract(s*.16))),b*.85);}
  return vec3(-1.);}
// 붉은 천을 든 무용수: 달이 지나간 자리를 가로지르며 춤춘다. 절규하는 사람보다 먼저 나온다. 춤은 dancer.js가 뼈대로 추고, 여기서는 관절 자리(uDan)에 붓질만 한다
uniform vec3 uDan[${POINTS}];uniform float uDanX;const float LS=${SIZE};
vec2 ladyQ(vec2 p){return (p-vec2(uLook.z+uDanX,.255))/LS;}
// 겹친 것 가운데 보는 사람에게 가장 가까운 것을 남긴다. gK는 1 살, 2 옷, 3 머리카락, 4 천. gE는 남은 것의 가장자리까지 거리
float gZ,gE,gF;int gK;vec2 gD;vec3 gN;
void hit(int k,float z,float e,vec2 d,vec3 n,float f){if(z>gZ){gZ=z;gK=k;gE=e;gD=d;gN=n;gF=f;}}
void limb3(vec2 q,int i,int j,float ra,float rb){vec3 a=uDan[i],b=uDan[j];vec2 d=b.xy-a.xy,w=q-a.xy;float t=clamp(dot(w,d)/(dot(d,d)+1e-5),0.,1.),r=mix(ra,rb,t);vec2 o=w-d*t;float l=dot(o,o);if(l>r*r)return;float h=sqrt(r*r-l);hit(1,mix(a.z,b.z,t)+h,r-sqrt(l),d,vec3(o,h)/r,0.);}
// 옷감: 축을 두른 원뿔. 주름은 몸을 두른 각도에 붙어 있어, 몸이 돌면 앞을 지나 옆으로 넘어간다
void cloth(vec2 q,vec3 a,vec3 b,float ra,float rb,float hem){vec2 d=b.xy-a.xy;float L=length(d)+1e-4;vec2 x=d/L,w=q-a.xy;float s=dot(w,x)/L,l=dot(w,vec2(-x.y,x.x));if(s<-.25||s>1.4)return;float r=mix(ra,rb,pow(clamp(s,0.,1.),1.25)),u=l/r;if(abs(u)>1.)return;float c=sqrt(1.-u*u),th=asin(u)-uDan[21].y,e=min(r*(1.-abs(u)),min((s+.06+.12*c)*L,(1.+hem*(.10*c+.075*sin(th*6.+uT*3.))-s)*L));if(e<0.)return;
  hit(2,mix(a.z,b.z,s)+r*c,e,x+vec2(-x.y,x.x)*u*.35*rb/ra*s,vec3(vec2(-x.y,x.x)*u,c),th);}
float cr(vec2 a,vec2 b){return a.x*b.y-a.y*b.x;}
void veil(vec2 q,vec3 a,vec3 b,vec3 c,vec2 A,vec2 B,vec2 C){vec2 e=b.xy-a.xy,f=c.xy-a.xy,w=q-a.xy;float D=cr(e,f);if(abs(D)<1e-6)return;float u=cr(w,f)/D,v=cr(e,w)/D;if(u<0.||v<0.||u+v>1.)return;vec2 g=A+(B-A)*u+(C-A)*v;float fo=g.y*17.+2.2*sin(g.x*5.-uT*4.)+uT*.8;hit(4,-2.+.01*g.x+.001*a.z,.5,vec2(0.),vec3(sign(D),g),fo);}
void scan(vec2 q){gZ=-9.;gK=0;gE=0.;
  for(int i=0;i<${ROWS - 1};i++){int k=24+i*2;vec3 a=uDan[k],b=uDan[k+1],c=uDan[k+2],d=uDan[k+3];float x=float(i);if(q.x<min(min(a.x,b.x),min(c.x,d.x))-.03||q.x>max(max(a.x,b.x),max(c.x,d.x))+.03)continue;int z=gK;veil(q,a,b,c,vec2(x,0.),vec2(x,1.),vec2(x+1.,0.));veil(q,d,c,b,vec2(x+1.,1.),vec2(x+1.,0.),vec2(x,1.));
    // 손에서 흘러내리는 두 가장자리는 도톰한 띠라 천이 꼬여도 끊기지 않는다
    for(int m=0;m<2;m++){vec3 e=m==0?a:b,f=m==0?c:d;vec2 g=f.xy-e.xy;float t=clamp(dot(q-e.xy,g)/(dot(g,g)+1e-5),0.,1.),r=.013+.017*sin(3.1416*min(1.,(x+t)/7.))-length(q-e.xy-g*t);if(r>0.)hit(4,-1.95+.01*x,r,g,vec3(1.,x+t,float(m)),x*.9+r*90.);}
    if(gK==4&&gD==vec2(0.))gD=normalize(c.xy-a.xy+d.xy-b.xy+1e-4);}
  if(abs(q.x)>.62)return;
  limb3(q,4,5,.021,.016);limb3(q,5,6,.016,.0105);limb3(q,6,7,.011,.006);limb3(q,8,9,.021,.016);limb3(q,9,10,.016,.0105);limb3(q,10,11,.011,.006);
  limb3(q,12,13,.038,.024);limb3(q,13,14,.025,.012);limb3(q,14,15,.0135,.006);limb3(q,16,17,.038,.024);limb3(q,17,18,.025,.012);limb3(q,18,19,.0135,.006);limb3(q,2,3,.020,.017);limb3(q,4,8,.021,.021);
  vec3 P=uDan[0],W=uDan[1],C=uDan[2],H=uDan[20];cloth(q,C+vec3(0.,.012,0.),W,.050,.033,0.);cloth(q,W,P,.033,.050,0.);cloth(q,mix(P,W,.55),H,.038,uDan[21].x,1.);
  // 든 다리 위로 치맛자락이 걸린다
  for(int i=12;i<17;i+=4){vec3 K=uDan[i+1];if(K.y>P.y-.19)cloth(q,mix(uDan[i],K,-.05),mix(uDan[i],K,.84),.052,.036+.014*uDan[21].z,1.6);}
  // 머리: 공처럼 둥글어서 얼굴이 향한 쪽만 살빛이고 나머지는 머리카락이다. 뒤통수에 묶은 머리
  vec3 E=uDan[3],F=uDan[22];vec2 o=(q-E.xy)*vec2(1.10,.94);float r=.040,l=dot(o,o);if(l<r*r){float h=sqrt(r*r-l);vec3 n=vec3(o,h)/r;hit(dot(n,F)>.30+.35*smoothstep(.2,.8,n.y)?1:3,E.z+h+.02,r-sqrt(l),vec2(-o.y,o.x),n,0.);}
  vec3 b=E-F*.040+vec3(0.,.020,0.);o=q-b.xy;l=dot(o,o);r=.023;if(l<r*r)hit(3,b.z+sqrt(r*r-l),r-sqrt(l),vec2(-o.y,o.x),vec3(o,sqrt(r*r-l))/r,0.);}
vec3 lady(vec2 p,out vec2 dir){vec2 q=ladyQ(p);dir=vec2(0.,1.);scan(q);if(gK==0)return vec3(-1.);dir=normalize(gD+1e-4);float n=vn(q*30.+3.),m=vn(q*10.-uT*.25),li=clamp(dot(gN,normalize(vec3(-.55,.55,.62))),-.3,1.);
  if(gK==1)return mix(mix(vec3(.30,.15,.34),vec3(.80,.38,.20),smoothstep(-.1,.45,li+.3*(n-.5))),vec3(1.12,.76,.44),smoothstep(.45,.90,li+.25*(n-.5)));
  if(gK==3)return mix(vec3(.03,.035,.10),vec3(.20,.17,.34),smoothstep(.45,1.,li+.3*(n-.5)));
  if(gK==2){float f=.5+.5*sin(gF*9.+1.2*m);vec3 c=mix(vec3(.17,.20,.56),vec3(.92,.90,.86),smoothstep(.10,.75,.62*li+.42*f+.2*(n-.5)));c=mix(c,vec3(1.12,.86,.46),.55*smoothstep(.66,.85,m)*li);return mix(c,vec3(.50,.40,.78),.5*smoothstep(.62,.80,n)*(1.-f));}
  float f=.5+.5*sin(gF);vec3 c=mix(mix(vec3(.50,.03,.05),vec3(1.10,.19,.03),smoothstep(.08,.55,f)),vec3(1.32,.62,.12),smoothstep(.68,.96,f+.25*(n-.5)));return gN.x<0.?c*vec3(.72,.62,.80):c;}
vec3 sSwirl(vec3 d,float az){vec2 p=vec2(az,d.y*1.08+.42-uLook.y);vec2 dir;vec3 c=brush(p,dir)*.62;
${strokes("brush", 21, 34)}
  c*=vec3(.60,.62,.70);
  // 달의 얼굴: 둥근 테두리 안에 두껍게 겹쳐 바른 크림빛 붓 자국
  vec2 m=p-moonAt();float a=length(m),an=atan(m.y,m.x);if(a<MR+.02){float kf=a*74.-uT*1.6,k=mod(floor(kf),64.),e=abs(fract(kf)-.5),sg=mod(k,2.)<.5?1.:-1.,t=vn(rot(sg*uT*(.35+.5*h1(k)))*m/(a+1e-4)*(1.4+a*24.)+k*7.3);
    // 고리마다 다른 쪽으로 돌고, 두 갈래 빛깔이 안으로 감겨 든다
    float sp=.5+.5*sin(an*2.+a*52.+uT*1.7+2.2*t),sq=.5+.5*sin(an*3.-a*38.+uT*1.1+1.5*t);vec3 w=mix(vec3(1.12,.70,.16),vec3(1.50,1.38,.86),smoothstep(.20,.80,t*.55+sp*.45));w=mix(w,vec3(1.20,.30,.07),.88*smoothstep(.52,.88,sq)*smoothstep(.02,.06,a));w=mix(w,vec3(.10,.46,.70),.85*smoothstep(.62,.92,sp*(1.2-.6*sq))*smoothstep(.03,.08,a));w*=1.-.38*smoothstep(.28,.50,e)*t;c=mix(c,w,smoothstep(MR+.004,MR-.004,a+.008*(vn(vec2(an*9.,1.))-.5)));}
  if(uDay>4.70&&uDay<5.2&&abs(p.x-manAt().x)<.215&&p.y<manAt().y+.155){vec2 z;vec3 b=man(p,z);if(b.x>=0.)c=b*.34;${strokes("man", 62, 96)}
    vec2 q=(p-manAt())/FS,e=vec2(abs(q.x)-.100,q.y-.050);float n=.030*(vn(q*30.)-.5),r=length(e*vec2(.86,1.05))+n,mx=abs(q.x),hd=min(limb(vec2(mx,q.y),vec2(.335,-.40),vec2(.262,-.06))-.045,limb(vec2(mx,q.y),vec2(.262,-.06),vec2(.215,.15))-.034)+n*.5,sk=skull(q)+n;
    c=mix(c,vec3(.012,.035,.12),.85*smoothstep(.020,.006,abs(hd-.006)));c=mix(c,vec3(.012,.035,.12),.75*smoothstep(.06,.02,abs(sk-1.))*step(.02,hd));
    c=mix(c,vec3(.035,.085,.17),smoothstep(.098,.050,r)*.90);c=mix(c,vec3(.52,.50,.32),smoothstep(.050,.036,r)*.85);c=mix(c,vec3(.015,.03,.09),smoothstep(.030,.018,length(e-vec2(.006*sin(uT*.8)*sign(q.x),0.))+n));
    c=mix(c,vec3(.10,.09,.14),smoothstep(.016,.008,length(vec2(abs(q.x)-.020,q.y+.055))+n*.5));float o=length(vec2(q.x/.052,(q.y+.190)/(.088+.012*sin(uT*2.6))))+n*8.;c=mix(c,vec3(.62,.26,.08),smoothstep(1.32,1.1,o)*.8);c=mix(c,vec3(.045,.02,.07),smoothstep(1.02,.90,o));}
  float h=-.035+.040*sin(az*2.1+1.+.12*sin(uT*.4))+.022*sin(az*5.3);if(d.y<h){float b=vn(vec2(az*7.,(h-d.y)*90.)),g=exp(-pow((az-moonAt().x)/.13,2.));c=mix(vec3(.004,.016,.075),vec3(.018,.085,.26),b)+vec3(1.2,.85,.35)*g*smoothstep(.55,.72,vn(vec2(az*9.+uT*.2,(h-d.y)*120.)));}
  // 무용수는 먼 언덕 앞에서 춘다
  if(uDay>4.36&&uDay<4.73){vec2 q=ladyQ(p);vec3 b=uDan[23];if(q.x>b.x&&q.x<b.y&&q.y>-.03&&q.y<b.z){vec2 z;vec3 k=lady(p,z);if(k.x>=0.)c=k*.40;${strokes("lady", 125, 215)}
    scan(q+.007*(vn(p*80.)-.5));if(gK>0&&gK<4)c=mix(c,vec3(.012,.030,.13),.72*smoothstep(.0055,.0015,gE));}}
  return c;}
// 찢어 붙인 종이 하늘과, 눈인가 싶은 해
vec3 torn(vec2 p,out float e){vec2 g=floor(p);float a=9.,b=9.;vec2 id=g;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 k=g+vec2(x,y),o=h22(k);vec2 v=abs(p-k-o);float r=max(v.x+v.y*.35,v.y+v.x*.2)+.25*h2(k+4.);if(r<a){b=a;a=r;id=k;}else if(r<b)b=r;}e=b-a;return vec3(h22(id),h2(id+9.));}
vec2 sunAt(){return vec2(uLook.z,clamp(uLook.y-.07,.18,.50));}
vec3 sEye(vec3 d,float az){float y=d.y,e;vec2 q=(vec2(az,y)-sunAt())/(.160*uLook.w);float D=length(q*vec2(.8,1.));
  vec3 h=torn(vec2(az*9.,y*12.)+.35*vn(d.xy*9.),e);float grain=.88+.24*vn(vec2(az*220.,y*220.));vec3 c=mix(vec3(.46,.62,.66),vec3(.07,.26,.56),smoothstep(-.02,.75,y+.22*(h.x-.5)));
  c=mix(c,h.y<.30?vec3(.20,.50,.60):h.y<.52?vec3(.62,.58,.70):h.y<.68?vec3(.82,.72,.52):h.y<.80?vec3(.13,.32,.62):c,.62);c*=.80+.42*h.z;
  // 해에서 뻗는 종잇조각 햇살
  float th=atan(q.y,q.x),N=26.,s=th/6.28318*N+.25*sin(uT*.12),sg=floor(s),sf=abs(fract(s)-.5),ln=1.62+.85*h1(sg+3.)+.10*sin(uT*.9+sg*2.);float ray=smoothstep(.47,.44,sf+.16*D/ln)*smoothstep(ln,ln-.03,D);vec3 rc=h1(sg*1.7)<.34?vec3(1.25,.62,.08):h1(sg*1.7)<.62?vec3(1.15,.27,.05):h1(sg*1.7)<.84?vec3(1.3,.92,.28):vec3(.95,.10,.22);c=mix(c,rc*(.60+.40*h.z),ray*.94);c+=vec3(1.,.50,.12)*.30*exp(-max(0.,D-1.)*2.6);
  // 해. 하늘이 열리는 동안 짙은 불씨도 열려 보드를 바라보고, 함께 닫힌다
  float E=smoothstep(5.255,5.280,uDay)*(1.-smoothstep(5.390,5.415,uDay));
  float R=length(q),bd=R+.010*(vn(vec2(sin(th)*9.+uT*.3,cos(th)*9.))-.5);c+=vec3(1.25,.50,.09)*.80*exp(-max(0.,R-.76)*3.4);
  if(bd<.80){vec2 i=q-E*vec2(uLook.x*.20+.02*sin(uT*.7),-.13)*(1.-R*R);float r=length(i),an=atan(i.y,i.x),M=46.,z=an/6.28318*M+.7*sin(r*9.+uT*.2),zi=mod(floor(z),M),zh=h1(zi+floor(r*5.+h1(zi)*3.)*7.),fl=vn(vec2(sin(an)*6.+uT*.12,cos(an)*6.-r*7.));
    float st=vn(vec2(an*17.,r*2.2-uT*.10))*.6+vn(vec2(an*39.,r*3.-uT*.16))*.4;vec3 w=mix(vec3(1.55,.94,.22),vec3(1.30,.38,.045),smoothstep(.20,.74,r+.18*(zh-.5)+.14*(fl-.5)));w*=(.80+.22*zh)*(.62+.72*st);w=mix(w,vec3(1.05,.20,.035),.70*smoothstep(.60,.80,bd));
    float pu=(.165+.022*sin(uT*.9))*E-.14*(1.-E);w+=E*vec3(1.1,.70,.22)*.50*exp(-pow((r-pu-.13)*9.,2.));w=mix(w,vec3(1.75,1.20,.42),(1.-E)*smoothstep(.55,.0,r)*.7);w=mix(w,vec3(.50,.085,.016),.86*E*smoothstep(pu+.13,pu-.05,r+.05*(st-.5)));c=mix(c,w,smoothstep(.80,.785,bd));}
  c*=grain*.86;float hill=-.040+.024*sin(az*2.3+.7)+.012*sin(az*6.1),fr=vn(vec2(az*90.,y*260.))*.6+vn(vec2(az*230.,y*600.))*.4,hb=vn(vec2(az*5.,y*30.));c=mix(c,mix(mix(vec3(.74,.47,.04),vec3(.20,.27,.06),smoothstep(.35,.75,hb*.6+fr*.4)),vec3(.52,.56,.42),.45*smoothstep(-.16,.0,y-hill))*(.72+.5*fr),smoothstep(hill+.002,hill-.002,y));return c;}
// 황금빛 하늘: 금빛 덩굴이 풀린다
vec3 leaf(vec2 p,out float dk){float g=fbm(vec3(p*3.2,uT*.05)),fh=h2(floor(p*105.));dk=smoothstep(.10,.52,p.y+.34*(g-.45));
  vec3 c=mix(mix(vec3(.60,.29,.045),vec3(1.08,.66,.21),smoothstep(.25,.62,g))*(.90+.18*fh),vec3(.050,.028,.018)+vec3(.10,.055,.015)*g,dk);
  return c+vec3(1.,.70,.26)*(.55*step(.93,fh)*pow(.5+.5*sin(uT*1.7+fh*900.),8.)+.20*(1.-.6*dk)*exp(-pow((fract(p.x*.35+p.y*.25-uT*.07)-.5)*9.,2.)));}
void curl(vec2 q,float R,float sd,float gap,inout float ln,inout float in_){float r=length(q);if(r>R+.006)return;in_=1.;float d=abs(fract(atan(q.y,q.x)/6.28318*sd+r/gap-uT*.24)-.5)*gap,w=.0032+.0056*r/R;ln=max(ln,smoothstep(w,w-.003,d)*step(r,R));ln=max(ln,smoothstep(.0080,.005,abs(r-R)));}
vec3 gold(vec2 p){p+=.012*sin(p.yx*6.+uT*vec2(.7,.55));float dk;vec3 c=leaf(p,dk);
  const vec2 S=vec2(.245,.225);vec2 u=floor(p/S);float st=0.,in_=0.,ln=0.;
  for(int y=-1;y<=2;y++)for(int x=-1;x<=1;x++){vec2 id=u+vec2(x,y);if(id.y<0.)continue;vec2 j=h22(id+3.);vec2 o=(id+.5+.24*(j-.5))*S;o+=.006*sin(uT*.6+j*9.);float R=.066+.030*j.x,sd=o.x>0.?-1.:1.;curl(p-o,R,sd,.0265,ln,in_);
    curl(p-(id+vec2(1.,1.)+.20*(j.yx-.5))*S,.030+.014*j.y,-sd,.0200,ln,in_);   // 사이를 메우는 작은 소용돌이
    vec2 a=o+vec2(sd*R,0.);float t=(a.y-p.y)/S.y;if(t>0.&&t<1.6){float sl=.14*sd*t/S.y,dx=abs(p.x-a.x-.07*sd*t*t)/sqrt(1.+sl*sl),w=(.005+.0055*t)*smoothstep(1.6,1.2,t);st=max(st,smoothstep(w,w-.0035,dx));}
  }
  vec3 vine=mix(vec3(.40,.19,.035),mix(vec3(.74,.36,.06),vec3(1.10,.63,.17),vn(p*40.)),dk);c=mix(c,vine,max(st*(1.-in_),ln));return c;}
vec3 field(vec3 c,vec3 d,float az){float y=d.y,h=-.040+.024*sin(az*2.3+.7)+.012*sin(az*6.1),fr=vn(vec2(az*90.,y*260.));c=c*.80+vec3(1.05,.62,.18)*.45*exp(-abs(y)*9.);return mix(c,mix(vec3(.36,.19,.035),vec3(.12,.062,.022),fr*.6+.4*smoothstep(.0,-.15,y-h))*(1.+1.2*exp(-(h-y)*26.)),smoothstep(h+.002,h-.002,y));}
vec3 sGold(vec3 d,float az){return field(gold(vec2(az-uLook.z,d.y*1.08+.38-uLook.y)),d,az);}
// 꽃밭의 맑은 하늘: 처음엔 볕 좋은 낮이고, 끝에 다다를수록 저녁으로 물든다. 뭉게구름 가장자리가 볕을 받고, 저녁에는 높은 데서 첫 별이 돋는다
vec3 sSet(vec3 d,float az){float y=d.y,x=az-uLook.z,w=smoothstep(5.44,5.55,uDay);vec3 c=mix(mix(vec3(1.02,.84,.54),vec3(1.05,.60,.30),w),mix(vec3(.66,.74,.80),vec3(.88,.38,.42),w),smoothstep(-.02,.24,y));c=mix(c,mix(vec3(.20,.46,.80),vec3(.36,.27,.62),w),smoothstep(.16,.48,y));c=mix(c,mix(vec3(.05,.19,.56),vec3(.075,.12,.38),w),smoothstep(.42,.95,y));vec2 s=vec2(x-.16*w,(y-mix(sunAt().y,.13,w))*1.05);float r=length(s);c+=vec3(1.,.55,.22)*(.55*exp(-r*4.2)+.35*exp(-r*13.));
  vec2 q=d.xz/(max(y,0.)+.40);float n=fbm(vec3(q*1.5+uT*vec2(.020,.006),2.)),m=fbm(vec3(q*4.2+n*1.6,uT*.03)),cl=smoothstep(.46,.68,n+.24*(m-.5));vec3 lit=mix(mix(vec3(.58,.62,.78),vec3(.46,.28,.50),w),mix(vec3(1.16,1.04,.88),vec3(1.20,.74,.52),w),smoothstep(.36,.66,m+.35*exp(-r*2.)-.10*y));c=mix(c,lit,cl*.82*smoothstep(-.01,.09,y));
  c=mix(c,vec3(1.75,1.22,.66),smoothstep(.077,.071,r)*(1.-.65*cl));c+=stars(d,34.,.09,.10)*.5*w*smoothstep(.40,.75,y)*(1.-cl);
  float h=-.040+.024*sin(az*2.3+.7)+.012*sin(az*6.1),fr=vn(vec2(az*90.,y*260.));return mix(c,mix(mix(vec3(.66,.44,.05),vec3(.40,.22,.055),w),mix(vec3(.21,.22,.06),vec3(.13,.066,.040),w),fr*.6+.4*smoothstep(.0,-.15,y-h))*(1.+1.2*exp(-(h-y)*26.)),smoothstep(h+.002,h-.002,y));}
// 해를 가운데 두고 눈꺼풀처럼 둥글게 열렸다 닫힌다
vec2 iris(vec3 d,float az,float t){if(t<=0.)return vec2(0.);if(t>=1.)return vec2(1.,0.);vec2 q=vec2(az,d.y)-sunAt();float r=length(q),e=t*t*t*3.8-r+.07*(vn(vec2(atan(q.y,q.x)*6.,r*5.))-.5)*smoothstep(0.,.1,r);return vec2(step(0.,e),exp(-abs(e)*70.));}
// 꽃밭: 소용돌이 → 맑은 낮 → 바라보는 해(2초쯤) → 맑은 낮 → 저녁
vec2 cut(int m,vec3 d,float az,float p);
vec3 sField(vec3 d,float az){const vec3 G=vec3(1.,.72,.30);vec2 k;
  if(uDay<5.22){k=cut(8,d,az,(uDay-5.15)/.06);return (k.x<.5?sGold(d,az):sSet(d,az))+G*k.y*.5;}
  if(uDay<5.445){k=iris(d,az,min((uDay-5.235)/.04,(5.435-uDay)/.04));return (k.x<.5?sSet(d,az):sEye(d,az))+G*k.y*.6;}
  return sSet(d,az);}
`;

const STORM = `
uniform float uDay;uniform vec2 uStrike;uniform vec4 uMars;uniform vec3 uMood;
// 먼 산 세 겹. 뒤로 갈수록 하늘빛에 잠긴다
vec3 hills(vec3 c,float az,float y,vec3 tone,vec3 haze){float t=max(-y,0.);vec2 g=vec2(sin(az),cos(az))/(t+.045);for(int i=0;i<3;i++){float f=float(i),h=.010-.012*f+(.040-.010*f)*(vn(vec2(az*(2.2+f*1.3)+f*7.,f))-.35)+.010*(vn(vec2(az*(9.+f*4.),f+3.))-.5);if(y>h+.003)continue;float r=vn(g*(.55+.2*f)+f*9.)*.6+vn(g*(2.1+f)+f*3.)*.4;c=mix(c,mix(haze,tone*mix(vec3(.45,.62,.50),vec3(1.45,1.20,.95),smoothstep(.28,.72,r)),min(1.,.26+.30*f+t*1.1)),smoothstep(h+.0025,h-.0025,y));}return c;}
vec2 deck(vec3 d,float s){vec2 q=d.xz/(max(d.y,0.)+.26);float n=fbm(vec3(q*1.15*s+uT*vec2(.050,.018),2.));return vec2(n,fbm(vec3(q*3.6*s+n*1.8+uT*.03,uT*.035)));}
// 갈라지는 번개. 자리와 모양은 칠 때마다(uStrike) 다르다
float bolt(vec2 p,float s){float x=p.x-uStrike.x,y=.62-p.y;if(y<0.||p.y<-.02)return 0.;float w=.15*(vn(vec2(p.y*7.,s))-.5)+.055*(vn(vec2(p.y*26.,s+3.))-.5)+.018*(vn(vec2(p.y*80.,s+5.))-.5),g=abs(x-w),v=smoothstep(.0048,.0008,g)*5.+.55*exp(-g*26.);
  for(int i=0;i<3;i++){float f=float(i),y0=.12+.15*f+.05*h1(s+f),t=y-y0;if(t<0.||t>.24)continue;float sd=h1(s+f*3.)<.5?-1.:1.,k=abs(x-w-sd*t*(.55+.5*h1(s+f+9.))-.05*(vn(vec2(t*34.,s+f))-.5));v+=(smoothstep(.0030,.0005,k)*2.6+.20*exp(-k*40.))*(1.-t/.24);}return v;}
// 비구름이 덮은 정도 k, 어두운 정도 dk
vec3 gloom(vec3 d,float az,float dk){float y=d.y;vec2 n=deck(d,1.);float m=n.x*.62+n.y*.38;vec3 c=mix(vec3(.030,.040,.056),vec3(.30,.35,.39),smoothstep(.30,.68,m))*mix(1.,.36,dk);c*=.62+.5*smoothstep(.9,.05,y);
  c+=vec3(.20,.26,.29)*exp(-abs(y-.02)*8.)*mix(1.,.42,dk);
  float sh=vn(vec2(az*7.-uT*.10,1.))*vn(vec2(az*46.+y*9.-uT*.3,y*3.+uT*2.));c=mix(c,vec3(.13,.17,.20)*mix(1.,.5,dk),smoothstep(.12,.42,sh)*smoothstep(.34,.0,y)*.7);   // 멀리 드리운 빗줄기
  float a=exp(-pow((az-uStrike.x)*1.5,2.));return c+vec3(.62,.72,1.)*uBolt*((.10+.95*a)*pow(m,2.)*2.2+bolt(vec2(az,y),uStrike.y));}
vec3 sHill(vec3 d,float az){float y=d.y,k=smoothstep(.18,.72,uDay),dk=smoothstep(.75,1.9,uDay);
  vec3 c=mix(vec3(.62,.76,.78),vec3(.16,.40,.62),smoothstep(-.02,.34,y));c=mix(c,vec3(.035,.14,.36),smoothstep(.26,.95,y));vec2 n=deck(d,.9);float m=n.x+.30*(n.y-.5),cl=smoothstep(.53,.70,m)*smoothstep(-.02,.10,y);
  c=mix(c,mix(vec3(.40,.47,.53),vec3(1.10,1.06,.96),smoothstep(.34,.66,n.y+.25*(.62-m))),cl*.94);if(k>0.)c=mix(c,gloom(d,az,dk),smoothstep(0.,.45,k*1.5-(1.-n.x)*.9));
  return hills(c,az,y,mix(vec3(.105,.155,.030),vec3(.020,.034,.030),k),mix(vec3(.30,.42,.40),vec3(.085,.11,.125),k)*mix(1.,.5,dk));}
// 화성. 눈앞에 떠서 다가오고, 끝에는 오른쪽 위 가장자리가 터진다. uMars = 방향과 크기(storm.js)
vec3 crater(vec3 s,vec3 k,float r,vec3 c){float a=length(s-k)/r;if(a>1.6)return c;c=mix(c,vec3(.15,.050,.028),smoothstep(1.,.55,a)*.85);return c+vec3(.22,.08,.026)*exp(-pow((a-1.05)*7.,2.));}
vec3 marsSkin(vec3 s){float a=fbm(s*2.1+4.),b=fbm(s*5.6+a*2.),e=fbm(s*17.);vec3 c=mix(vec3(.30,.060,.014),vec3(.70,.215,.055),smoothstep(.26,.66,a*.55+b*.45));c*=.60+.75*e;
  c=mix(c,vec3(.075,.036,.030),.86*smoothstep(.53,.66,fbm(s*vec3(1.7,2.6,1.7)+11.)+.14*(b-.5)));
  float w=s.y+.10-.11*(vn(vec2(s.x*3.2,1.))-.5)-.05*(vn(vec2(s.x*11.,2.))-.5),ln=smoothstep(.95,.35,abs(s.x+.05)),cy=.030+.040*vn(vec2(s.x*6.,5.));   // 적도를 가로지르는 큰 협곡
  c=mix(c,vec3(.055,.022,.018),ln*smoothstep(cy,cy*.35,abs(w)));c+=vec3(.26,.10,.035)*ln*exp(-pow((abs(w)-cy*1.25)*55.,2.))*(.4+b);
  float v=abs(vn(vec2(s.x*6.+b*3.,s.y*7.))-.5);c=mix(c,vec3(.12,.045,.026),.55*smoothstep(.030,.0,v)*smoothstep(.46,.60,a));
  c=crater(s,vec3(-.72,.25,.64),.050,c);c=crater(s,vec3(-.80,.02,.59),.046,c);c=crater(s,vec3(-.60,-.42,.68),.085,c);c=crater(s,vec3(.42,.42,.80),.070,c);c=crater(s,vec3(.18,-.55,.81),.060,c);return crater(s,vec3(.62,-.30,.72),.048,c);}
vec3 sMars(vec3 d,float az){float y=d.y;vec3 c=mix(vec3(.13,.040,.016),vec3(.010,.010,.020),smoothstep(-.05,.60,y));c=mix(c,vec3(.006,.026,.046),.75*smoothstep(.25,-.75,az-uLook.z)*smoothstep(.0,.35,y));float du=fbm(vec3(az*1.6,y*2.6,uT*.02));c+=vec3(.30,.10,.025)*pow(du,2.)*smoothstep(-.7,.8,az-uLook.z);
  vec3 C=uMars.xyz,X=normalize(cross(C,vec3(0.,1.,0.))),Y=cross(X,C);float z=dot(d,C);vec2 q=vec2(dot(d,X),dot(d,Y))/max(z,.02)/uMars.w;float r=length(q),e=clamp((uDay-3.20)/.72,0.,1.);const vec2 I=vec2(.775,.455);
  if(z<.05)return hills(c+stars(d,34.,.10,.10)*.6,az,y,vec3(.030,.010,.006),vec3(.09,.028,.012));
  if(r>=1.)c+=stars(d,34.,.12,.11)*.8*smoothstep(1.,1.25,r);
  c+=vec3(1.,.26,.06)*(.26*exp(-max(r-1.,0.)*11.)+.09*exp(-max(r-1.,0.)*2.8))*step(1.,r);
  if(r<1.){vec3 n=vec3(q,sqrt(1.-r*r)),L=normalize(vec3(-.42,.40,.80));float g=.10+uT*.012;vec3 s=vec3(cos(g)*n.x+sin(g)*n.z,n.y,cos(g)*n.z-sin(g)*n.x);s.xy*=rot(.16);
    vec3 k=marsSkin(s);float li=max(0.,dot(n,L));k*=.035+.92*pow(li,.95);k+=vec3(1.,.30,.08)*pow(1.-n.z,3.)*.32*smoothstep(-.1,.5,dot(n,L));
    // 터진 자리: 껍질이 갈라지며 달아오르고, 뜨거운 고리가 별의 살갗을 타고 번진다
    if(e>0.){vec3 J=normalize(vec3(I,.50));float a=length(n-J)+.09*(fbm(n*9.)-.5),R=.80*pow(e,.60),cr=pow(1.-abs(vn3(n*13.+3.)*2.-1.),6.),hot=exp(-e*1.7);k*=1.-.55*smoothstep(R,R*.3,a);
      k+=vec3(1.3,.27,.03)*exp(-pow((a-R)*(26.-10.*e),2.))*hot*1.1+vec3(1.2,.22,.02)*cr*smoothstep(R,R*.35,a)*(.35+1.1*hot)+vec3(1.9,.95,.32)*exp(-a*a*(60.-20.*e))*hot*2.6;}
    c=mix(c,k,smoothstep(1.,.992,r));}
  if(e>0.){vec2 o=normalize(I),v=q-I;float rr=length(v),an=atan(v.y,v.x),up=dot(v,o),sd=dot(v,vec2(-o.y,o.x)),g=pow(e,.42),fade=1.-smoothstep(.72,1.,e);
    // 튀어 오르는 파편: 바깥쪽으로 부챗살처럼
    float fr=1.05*g*(.55+.75*h1(floor(an*22.))),ray=pow(vn(vec2(an*22.,3.)),3.)*smoothstep(-.10,.25,up/(rr+.01));c+=vec3(1.5,.60,.16)*ray*smoothstep(fr,fr*.55,rr)*smoothstep(.02,.12,rr)*fade*exp(-rr*1.2)*2.0;
    float sp=vn(vec2(an*46.,rr*12.-e*9.));c+=vec3(1.6,.85,.32)*smoothstep(.86,.93,sp)*smoothstep(1.25*g,.2*g,rr)*smoothstep(-.02,.1,up)*fade*2.;
    // 불덩이와 목: 뭉게뭉게 솟는다
    vec2 B=I+o*(.02+.36*g);float R=.05+.235*g,n=fbm(vec3((q-B)*7./(.45+g),e*3.5)),n2=fbm(vec3((q-B)*17./(.5+g)+n*2.,e*4.)),b=length(q-B)/R+.95*(n-.46)+.30*(n2-.46),neck=length(vec2(sd/(.055+.11*g*smoothstep(.36,.0,up)),(up-.14*g)/(.05+.24*g)))+.9*(n-.5)+.25*(n2-.5);
    float m=max(smoothstep(1.,.88,b),smoothstep(1.,.70,neck));float heat=clamp(.86-.52*min(b,neck+.1)-.42*e+1.9*(n2-.46)+.9*(n-.46)+.35*exp(-e*14.),0.,1.);vec3 f=mix(vec3(.10,.035,.022),vec3(1.25,.36,.06),smoothstep(.10,.42,heat));f=mix(f,vec3(1.45,.68,.17),smoothstep(.36,.68,heat));f=mix(f,vec3(1.75,1.45,.90),smoothstep(.70,1.,heat));c=mix(c,f,m*fade);
    c+=vec3(1.4,.50,.13)*(.20*exp(-length(q-B)*3.6)+2.4*exp(-e*22.)*exp(-rr*1.6))*fade;}
  return hills(c,az,y,vec3(.050,.016,.008)*(1.+2.*exp(-e*4.)*step(.001,e)),vec3(.16,.050,.020));}
// 구름이 걷히는 모양: 얇은 데부터 틈이 벌어진다. k 0 → 1
float parted(vec3 d,float k){if(k<=0.)return 0.;if(k>=1.)return 1.;float n=deck(d,1.).x;return smoothstep(0.,.22,k*1.22-clamp((n-.22)/.5,0.,1.));}
// 토끼가 이긴 뒤의 별하늘: 남보랏빛 하늘에 분홍 구름이 비치고, 왼쪽 아래에 푸르스름한 큰 별이 떠 있다
vec3 sNebula(vec3 d,float az){float y=d.y,x=az-uLook.z,w=uLook.w;vec2 q=d.xz/(max(y,0.)+.42);float a=fbm(vec3(q*1.25+uT*.012,4.)),b=fbm(vec3(q*vec2(2.7,3.6)+a*2.2,uT*.02)),e=fbm(vec3(q*7.5+b*2.,9.));
  vec3 c=mix(vec3(.105,.130,.36),vec3(.022,.026,.115),smoothstep(-.02,.75,y));c+=vec3(.10,.17,.52)*pow(a,1.6)*.9;
  float cl=smoothstep(.33,.60,b*.72+a*.28+.10*(e-.5));vec3 cc=mix(vec3(.27,.24,.52),vec3(.86,.62,.80),smoothstep(.40,.78,b+.35*(e-.45)));cc=mix(cc,vec3(.62,.30,.30),.55*smoothstep(.15*w,.75*w,x)*smoothstep(.55,.05,y));c=mix(c,cc*1.12,cl*.86);
  vec2 g=(vec2(x,y)-vec2(-.42*w,uLook.y+.15*w))/w;float r=length(g);c+=vec3(1.05,.30,.42)*(.42*exp(-r*r*30.)+.16*exp(-r*5.))*(.45+b)+vec3(1.3,.85,.55)*exp(-r*r*900.);
  c+=vec3(.30,.34,.20)*.30*smoothstep(.30*w,.85*w,x)*smoothstep(.5,.0,y)*e;
  float thin=1.-.70*cl;c+=(stars(d,30.,.26,.13)*1.5+stars(d.yzx,58.,.20,.15)*.8+stars(d.zxy,17.,.10,.075)*2.2)*thin*smoothstep(-.02,.05,y);
  vec2 p=(vec2(x,y)-vec2(-.50*w,uLook.y-.11*w))/(.150*w);float R=length(p);if(R<1.){float z=sqrt(1.-R*R),m=vn(p*3.+4.)*.6+vn(p*8.)*.4,rim=pow(1.-z,2.2);c=mix(c,vec3(.24,.36,.78)*(.45+.85*m)+vec3(.62,.78,1.15)*rim*.9*smoothstep(-1.3,.6,-p.x+p.y),(.34+.5*rim)*smoothstep(1.,.985,R));}c+=vec3(.22,.32,.75)*.30*exp(-max(R-1.,0.)*7.)*step(1.,R);
  return c;}
// 토끼가 뜨는 저녁 하늘: 자두빛에서 살구빛으로 내려오고, 구름 테두리만 금빛으로 탄다
vec3 sToy(vec3 d,float az){float gx=az-uMars.x,sag=uDay>4.37?uMars.z*exp(-gx*gx*2.6):0.;d=normalize(vec3(d.x,d.y+sag*(.35+d.y),d.z));float x=az-uLook.z;
  // 억수가 쏟아지는 먹구름. 구름 속이 번개에 비치고, 토끼 둘레만 겨우 금빛이 돈다
  vec3 c=vec3(0.);float k=parted(d,uMood.x);if(k<1.){c=gloom(d,az,1.)*vec3(.62,.64,.76);c*=1.-.35*min(1.,sag*2.);vec2 s=vec2(x,d.y-uLook.y+.02);c+=vec3(1.,.66,.28)*.055*exp(-length(s)*3.4);}return k>0.?mix(c,sNebula(d,az),k):c;}
// 파란 하늘: 흰 구름이 흘러 걷히고, 왼쪽에서 해가 솟고, 무지개가 길 위에 걸린다
vec3 sClear(vec3 d,float az){float y=d.y,k=.72+.28*smoothstep(5.0,5.5,uDay),su=smoothstep(5.26,5.64,uDay);vec2 S=vec2(uLook.z-.47*uLook.w,mix(-.06,clamp(uLook.y+.03,.14,.34),su)),q=vec2(az,y)-S;float r=length(q);
  vec3 c=mix(vec3(.60,.72,.78),vec3(.15,.42,.72),smoothstep(-.02,.24,y));c=mix(c,vec3(.020,.13,.44),smoothstep(.16,.75,y));c+=vec3(1.05,.55,.20)*su*(.32*exp(-r*4.2)+.7*exp(-r*12.));c=mix(c,vec3(2.6,2.1,1.35),su*smoothstep(.062,.054,r));
  vec2 n=deck(d,.95);float m=n.x+.26*(n.y-.5),th=mix(.18,.63,k)+.10*exp(-r*2.)*k,cl=smoothstep(th,th+.13,m);
  // 무지개: 해 반대쪽 산 너머에서 한쪽 다리만 솟아 화면 위로 사라진다. 빛의 폭이 겹쳐 번지고, 비가 남은 자리만 짙다
  float ra=uLook.z+.86*uLook.w,rr=.76*uLook.w;vec3 A=normalize(vec3(sin(ra),-.16*uLook.w,-cos(ra)));float an=acos(clamp(dot(d,A),-1.,1.)),b=(an-rr)/(.062*uLook.w),on=smoothstep(5.40,5.74,uDay)*(.30+.70*smoothstep(.46,.02,y))*(.45+.75*vn(vec2(az*3.1+uT*.03,y*4.3)));
  vec3 g=(vec3(b)-vec3(.86,.56,.27))/vec3(.21,.22,.21),bow=exp(-g*g)*vec3(1.,.80,.95);bow.r+=.22*exp(-pow((b-.06)/.14,2.));g=(vec3((an-rr-.150*uLook.w)/(.10*uLook.w))-vec3(.20,.48,.76))/.24;bow+=exp(-g*g)*.13;
  vec3 w=mix(vec3(.38,.46,.58),vec3(.98,.92,.84),smoothstep(.34,.72,n.y+.30*exp(-r*2.)));c=mix(c,w,cl*smoothstep(-.03,.08,y));c+=vec3(1.3,.80,.36)*k*su*exp(-pow((m-th-.02)*24.,2.))*exp(-r*2.4)*.6;
  c+=vec3(1.,.72,.40)*su*k*pow(vn(vec2(atan(q.y,q.x)*7.,uT*.06)),3.)*exp(-r*2.2)*.45;c+=(bow*vec3(.34,.27,.24)*(1.-.35*cl)+.035*smoothstep(.3,-1.6,b)*smoothstep(-9.,-1.,b))*on;
  return hills(c,az,y,mix(vec3(.030,.050,.040),vec3(.13,.21,.045),k),mix(vec3(.11,.14,.155),vec3(.40,.44,.36),k));}
// 하늘이 바뀔 때는 구름만 걷히거나 몰려온다. 맑은 하늘로 갈 때는 떠나는 구름을, 비구름이 올 때는 다가오는 구름을 본다
vec3 sky1(int i,vec3 d,float az);
vec3 clouds(vec3 d,float az){float e=uP*uP*(3.-2.*uP);return mix(sky1(uSky.x,d,az),sky1(uSky.y,d,az),uSky.y==3?1.-parted(d,1.-e):parted(d,e));}
`;

const SALT = `
uniform float uDay;uniform vec4 uPS;
// 주차장: 되비침에만 쓴다. 두 줄의 형광등이 머리 위로 흘러간다
vec3 sPark(vec3 d,float az){float y=d.y;vec3 c=vec3(.010,.011,.012)*(1.+.8*smoothstep(0.,.5,y));if(y<.03)return c*1.4;vec2 q=d.xz/y*4.2;float z=-q.y+uPS.x,t=smoothstep(.35,.10,abs(abs(q.x)-3.4))*smoothstep(1.9,1.5,abs(fract(z/14.)*14.-7.));return c+vec3(.90,.97,1.)*t*2.2*exp(-length(q)*.02);}
vec3 sDeep(vec3 d,float az){float y=d.y;vec3 c=mix(vec3(.003,.085,.125),vec3(.006,.20,.28),smoothstep(-.12,.55,y));c+=vec3(.03,.30,.31)*.26*exp(-abs(y-.05)*7.);vec2 q=d.xz/(max(y,.05)+.12);float ca=caustic(q*1.05,uT*.8),up=smoothstep(.22,.85,y);c=mix(c,vec3(.03,.36,.42),up*.55);c+=vec3(.35,.70,.68)*pow(ca,1.4)*.26*up;
  float L=az*1.6+y*.45,sh=vn(vec2(L*5.+uT*.10,2.))*vn(vec2(L*13.-uT*.16,7.));c+=vec3(.14,.55,.54)*pow(sh,1.6)*1.0*smoothstep(-.05,.6,y);return c;}
// 극지의 밤: 별과 낮은 달, 천천히 흔들리는 오로라. 백화점을 나선 뒤에는 보랏빛이 섞인다. 지평선 아래는 거울처럼 접는다
float sVeil(float az,float y,float k){float f=k*7.3,b=.10+.055*k+.13*vn(vec2(az*1.15+f+uT*.018,uT*.03+k))+.035*sin(az*5.+f+uT*.10),h=y-b,ray=.45+.75*vn(vec2(az*(34.+k*11.)+uT*.35,k*3.))*vn(vec2(az*7.-uT*.12+f,2.))*1.6;return smoothstep(-.012,.030,h)*exp(-max(0.,h)*(5.2-k))*ray*smoothstep(.22,.62,vn(vec2(az*1.4-uT*.03+f*2.,5.)));}
vec3 sPolar(vec3 d,float az){float y=abs(d.y),x=az-uLook.z,t=smoothstep(5.,5.7,uDay);vec3 c=mix(vec3(.020,.062,.086),vec3(.0065,.017,.040),smoothstep(0.,.42,y));c+=vec3(.010,.045,.050)*exp(-y*16.);
  vec2 q=vec2(az*46.,y*52.),id=floor(q),o=fract(q)-.2-.6*h22(id);float h=h2(id+3.);c+=vec3(.75,.88,1.)*smoothstep(.085,.0,length(o))*step(.80,h)*(.25+.55*fract(h*37.))*(.7+.3*sin(uT*1.6+h*90.))*smoothstep(.03,.14,y);
  vec3 g=vec3(.05,.52,.34),v=mix(vec3(.05,.34,.46),vec3(.34,.12,.50),t);for(int i=0;i<3;i++){float k=float(i),a=sVeil(az,y,k);c+=mix(g,v,clamp(.30*k+smoothstep(.12,.50,y)*.9,0.,1.))*a*(.52-.09*k);}
  vec2 m=vec2(x+.34,y-.30);float r=length(m);c=mix(c,vec3(.50,.56,.58)*(.72+.28*vn(m*42.)),smoothstep(.034,.031,r));c+=vec3(.05,.08,.10)*exp(-r*9.);
  float e=.006+.022*vn(vec2(az*3.1,4.))*vn(vec2(az*11.,2.));return mix(c,vec3(.020,.042,.055),smoothstep(e+.002,e-.002,y)*.85);}
`;

/** 0~1: 새 차원의 것이 얼마나 서 있나. 첫머리와 끝에서는 익숙한 풍경(home.js)에 자리를 내준다 */
export const TAME = `uniform vec4 uReal;float tame(float s){return s<1000.?clamp((uReal.x-s)/60.,0.,1.):s>2400.?1.-clamp((uReal.y-s)/60.,0.,1.):1.;}`;
/** 세상의 하늘(home.js의 여섯 곳) 가운데 달. m은 달이나 해의 자리 */
const HOMESKY = `uniform vec4 uReal;
vec3 hMoon(vec3 c,vec2 e,float R,float k){float r=length(e)/R;c+=vec3(.75,.78,.85)*.16*k*exp(-max(0.,r-1.)*1.3);if(r>1.05)return c;vec2 u=e/R;float m=smoothstep(.10,.75,fbm(vec3(u*2.6+21.,6.))*.9+.55*exp(-dot(u-vec2(-.35,.30),u-vec2(-.35,.30))*3.)+.35*exp(-dot(u-vec2(.15,.55),u-vec2(.15,.55))*7.)-.35),cr=smoothstep(.60,.72,vn(u*7.+19.))+2.*exp(-dot(u-vec2(.10,-.62),u-vec2(.10,-.62))*60.);vec3 g=vec3(.93,.90,.82)*(.86-.26*m+.08*cr)*(1.-.18*r*r);return mix(c,k<.9?c+g*.30:g,smoothstep(1.02,.98,r));}
`;
/** 돌의 결과 빛깔. h는 결을 따라가는 높이, lit는 위에서 새어 든 빛 */
export const STRATA = `float grainy(float h){return .5+.28*sin(h*3.1+1.3*sin(h*.7))+.16*sin(h*8.7+2.*sin(h*1.9))+.10*sin(h*21.);}
vec3 slotRock(float h,float lit){float b=grainy(h);vec3 c=mix(vec3(.050,.026,.110),vec3(.25,.085,.190),smoothstep(0.,.36,lit));c=mix(c,vec3(.72,.27,.20),smoothstep(.28,.66,lit));c=mix(c,vec3(1.,.68,.40),smoothstep(.66,1.0,lit));return c*(.66+.50*b);}`;
/** 0 호이안의 보름밤, 1 열기구가 뜨는 카파도키아의 새벽 */
const EAST = `vec3 homeSky(int w,vec2 q,vec2 m){float y=q.y;vec3 c;vec2 e=q-m;
 if(w==0){float cl=smoothstep(.48,.76,fbm(vec3(q.x*1.4+uT*.006+4.,y*4.2,2.)));c=mix(vec3(.30,.165,.095),vec3(.085,.095,.175),smoothstep(0.,.15,y));c=mix(c,vec3(.016,.030,.085),smoothstep(.10,.70,y));c+=stars(normalize(vec3(sin(q.x),y,-cos(q.x))),40.,.07,.09)*.45*smoothstep(.2,.6,y)*(1.-cl);c=mix(c,vec3(.075,.085,.140)+vec3(.24,.23,.22)*exp(-length(e)*4.5),cl*.65);c=hMoon(c,e,.098,1.);
  // 강 건너 낮은 기와지붕과 등불
  for(int i=0;i<2;i++){float k=float(i),x=q.x*(17.-5.*k)+k*7.+1.5*vn(vec2(q.x*4.,k+2.)),id=floor(x),n0=h1(id+k*9.),f=abs(fract(x)-.3-.4*n0),h=.022-.008*k+.016*vn(vec2(q.x*3.,k*5.))+step(.22,h1(id*1.7+k))*(.020*n0+(n0<.4?.004:.017*max(0.,1.-f*(1.6+n0))));c=mix(c,mix(vec3(.105,.080,.095),vec3(.040,.032,.042),k),smoothstep(.0015,-.0015,y-h));vec2 g=vec2(q.x*(46.-10.*k),y*(95.-15.*k)),j=floor(g);float n=h2(j+k*7.);c+=mix(vec3(1.,.50,.14),n>.86?vec3(1.,.14,.10):vec3(1.,.66,.30),step(.7,n))*.85*step(.62+.34*smoothstep(.35,.62,vn(vec2(q.x*7.,y*22.+k*4.))),n)*smoothstep(.34,.10,length(fract(g)-.5-.42*(h22(j+3.)-.5)))*step(y,h-.006)*step(-.012,y);}return c;}
 c=mix(vec3(1.,.60,.34),vec3(.74,.52,.55),smoothstep(0.,.20,y));c=mix(c,vec3(.24,.36,.62),smoothstep(.14,.78,y));c+=vec3(.60,.30,.08)*exp(-length((q-vec2(.95,.03))*vec2(1.,1.6))*2.4);float wi=smoothstep(.45,.75,fbm(vec3(q.x*2.2-uT*.004+9.,y*12.,5.)));c=mix(c,vec3(1.,.70,.52),wi*.38*smoothstep(.7,.1,y));c=hMoon(c,e,.080,.6);
 // 멀리 떠오른 기구들
 for(int i=0;i<15;i++){float k=float(i),R=.010+.022*h1(k*3.7+1.)*h1(k+9.);vec2 b=q-vec2(-1.15+2.3*fract(k*.618+.1),.075+.42*h1(k*1.9+4.)+.006*sin(uT*.2+k*2.));if(abs(b.x)>R*1.1||abs(b.y)>R*1.9)continue;b/=R;float W=b.y>-.2?length(vec2(b.x,b.y*.92+.02)):abs(b.x)/max(.12,1.-pow((-b.y-.2)/1.15,1.35)*.86);float a=smoothstep(1.,.93,W)*step(-1.30,b.y)+step(abs(b.x),.13)*step(-1.75,b.y)*step(b.y,-1.5);vec3 A=k<4.?vec3(.62,.10,.07):k<8.?vec3(.80,.44,.08):k<12.?vec3(.12,.24,.46):vec3(.48,.12,.30);A=mix(A,vec3(.86,.70,.48),step(.5,fract(b.x*(2.2-.5*b.x*b.x)+.5)));c=mix(c,mix(A*(.62+.42*b.x)+vec3(.22,.10,.04),c,.28),min(1.,a));}
 // 깎인 바위 골짜기
 for(int i=0;i<3;i++){float k=float(i),x=q.x*(9.+7.*k)+k*5.+2.4*vn(vec2(q.x*3.1,k+6.)),id=floor(x),n0=h1(id+k*13.),f=abs(fract(x)-.34-.32*n0)*2.,h=.020-.018*k+.052*vn(vec2(q.x*2.2,k))*vn(vec2(q.x*5.,k+3.))+.006*vn(vec2(q.x*31.,k))+(.008+.054*n0*n0)*pow(max(0.,1.-f*(1.05+n0)),1.2+n0)*smoothstep(.22,.55,vn(vec2(q.x*4.3,k*3.+9.)));c=mix(c,mix(vec3(.80,.52,.42),vec3(.46,.29,.225),k*.5)*(1.-.12*vn(vec2(q.x*90.,y*60.))),smoothstep(.0018,-.0018,y-h));}return c;}
`;
/** 2 페로 제도의 저녁, 3 라벤더 밭의 아침 */
const NORTH = `vec3 homeSky(int w,vec2 q,vec2 m){float y=q.y;vec3 c;vec2 e=q-m;
 if(w==2){float cl=smoothstep(.42,.72,fbm(vec3(q.x*1.2+uT*.008+4.,y*5.6,2.)));c=mix(vec3(.62,.42,.36),vec3(.22,.29,.42),smoothstep(0.,.13,y));c=mix(c,vec3(.030,.060,.145),smoothstep(.10,.66,y));c+=stars(normalize(vec3(sin(q.x),y,-cos(q.x))),34.,.11,.09)*.6*(1.-cl)*smoothstep(.2,.5,y);c=mix(c,mix(vec3(.34,.29,.33),vec3(.085,.115,.19),smoothstep(.04,.40,y))+vec3(.18,.19,.21)*exp(-length(e)*4.),cl*.62);c=hMoon(c,e,.085,1.);
  // 바다, 그리고 계단처럼 깎인 섬들
  vec3 s=mix(vec3(.20,.23,.30),vec3(.060,.095,.150),smoothstep(0.,-.09,y));s+=vec3(.30,.27,.26)*smoothstep(.80,.96,vn(vec2(q.x*60.,y*900.+uT)))*smoothstep(-.10,0.,y)*.4;c=mix(c,s,smoothstep(.0012,-.0012,y));
  for(int i=0;i<3;i++){float k=float(i),x=q.x*(1.5+.5*k)+k*3.3+.4,p=vn(vec2(x*1.6,k)),h=(.24-.045*k)*smoothstep(.38,.86,p)*(k==2.?smoothstep(.05,-.35,q.x):1.),w=.5*vn(vec2(q.x*9.,k*3.+y*20.));h+=.006*vn(vec2(q.x*70.,k))-.010*smoothstep(.5,.9,vn(vec2(q.x*17.,k+5.)));vec3 M=mix(vec3(.175,.215,.275),vec3(.050,.082,.075),k*.5);M*=.90+.16*vn(vec2(q.x*26.,y*150.))-.13*smoothstep(.55,.9,.5+.5*sin(y*210.+w*9.+k))*(.3+w);c=mix(c,M,smoothstep(.0014,-.0014,y-h)*step(-.004,y));}
  return mix(c,vec3(.30,.31,.37),.42*exp(-abs(y-.012)*38.));}
 c=mix(vec3(1.,.70,.50),vec3(.70,.62,.68),smoothstep(0.,.20,y));c=mix(c,vec3(.17,.32,.62),smoothstep(.12,.80,y));float wi=smoothstep(.46,.74,fbm(vec3(q.x*1.8+uT*.005,y*10.,8.)));c=mix(c,vec3(1.,.74,.62),wi*.45*smoothstep(.75,.1,y));float r=length(e);return c+vec3(1.,.72,.40)*(.40*exp(-r*4.2)+.55*smoothstep(.080,.052,r));}
`;
/** 유리 조각(가까운 거리, 납줄까지의 거리, 번호 둘)과 그 색, 활자판의 글자. 바닥과 소품(paper.js)도 함께 쓴다 */
export const CELLS = `uniform sampler2D uGlyph;float gly(vec2 q,float id){return texture2D(uGlyph,(vec2(mod(id,8.),floor(id/8.))+clamp(q,.03,.97))/8.).r;}
vec4 cells(vec2 p){vec2 i=floor(p),f=fract(p),mr=vec2(0.),mg=vec2(0.);float m=9.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(float(x),float(y)),r=g+.15+.7*h22(i+g)-f;float k=dot(r,r);if(k<m){m=k;mr=r;mg=g;}}float e=9.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(float(x),float(y)),r=g+.15+.7*h22(i+g)-f;if(dot(mr-r,mr-r)>.0001)e=min(e,dot(.5*(mr+r),normalize(r-mr)));}return vec4(m,e,h2(i+mg),h2(i+mg+5.));}
vec3 pane(float n){n=fract(n)*6.;return n<1.?vec3(.05,.20,.78):n<2.?vec3(.03,.55,.55):n<3.?vec3(.95,.52,.08):n<4.?vec3(.80,.08,.12):n<5.?vec3(.42,.12,.70):vec3(.10,.58,.24);}
vec3 normal_(vec3 p){vec3 a=abs(p);a.y=abs(p.y)<=.5?a.y:0.;return a.z>=max(a.x,a.y)-1e-4?vec3(0.,0.,1.):a.x>=a.y?vec3(1.,0.,0.):vec3(0.,1.,0.);}
`;
// 종이 달밤: 달을 둘러싼 고리 모양으로 겹겹이 오려 붙인 하늘. 앞 장일수록 짙고, 겹마다 그림자가 진다
const PAPER = CELLS + HOMESKY + EAST + STRATA + `
uniform float uDay;uniform vec4 uPoke;uniform vec2 uDye;
float pG(vec2 q){return .93+.09*vn(q*95.)+.07*vn(q*vec2(24.,230.));}
vec3 pLay(vec3 c,float d,vec3 k){float w=fwidth(d)*.8+.0006;c*=1.-.58*exp(-max(d,0.)*24.);return mix(c,k*(1.+.50*smoothstep(.0065,.0,-d)),smoothstep(w,-w,d));}
vec3 pMoon(vec2 q,vec2 m,float R,vec3 mo,vec3 lo,vec3 hi,float n){vec2 e=q-m;float r=length(e),a=atan(e.y,e.x);vec3 c=lo*1.25+mo*.10*exp(-max(0.,r-R)*7.);c*=1.-.35*exp(-max(0.,r-R)*30.);
 float cr=smoothstep(.02,.0,length(e-R*vec2(.30,.25))-R*.20)+smoothstep(.02,.0,length(e+R*vec2(.38,.10))-R*.13)+smoothstep(.02,.0,length(e-R*vec2(-.05,-.48))-R*.16);c=mix(c,mo*(1.-.14*min(1.,cr))*(.9+.2*vn(e*40.)),smoothstep(.0025,-.0025,r-R));
 for(int i=0;i<5;i++){float k=float(i),g=R*1.55+.155*k+.018*k*sin(a*(n+k)+k*2.1)+.012*sin(a*(n*2.+1.)-k);c=pLay(c,g-r,mix(lo,hi,(k+1.)/5.));}return c;}
float pTri(float x){return abs(fract(x)-.5)*2.;}
vec3 pCity(vec3 d,float az){vec2 q=vec2(az-uLook.z,d.y);if(uReal.z<=0.)return homeSky(0,q,vec2(0.,.315));vec3 c=pMoon(q,vec2(0.,.315),.115,vec3(1.,.83,.52),vec3(.085,.125,.33),vec3(.010,.016,.062),5.);
 for(int i=0;i<3;i++){float k=float(i),x=q.x*(15.-k*3.)+k*4.3,id=floor(x),f=fract(x),h=.115-.030*k+.075*h1(id+k*31.),g=h1(id*1.7+k)<.5?.026*(1.-pTri(x)*1.):.018*step(.3,f)*step(f,.7);vec3 b=mix(vec3(.050,.075,.20),vec3(.018,.028,.085),k*.5);c=pLay(c,q.y-h-g,b);vec2 w=vec2(f*5.,q.y*(58.-k*8.)),wi=floor(w);w=abs(fract(w)-.5);if(q.y<h-.012&&q.y>.0)c+=vec3(1.,.52,.16)*.50*step(max(w.x*1.2,w.y),.24)*step(.60,h2(wi+id*7.+k));}c*=pG(q);
 // 하늘은 얇은 종이다. 뒤에서 손가락이 다가와 침 묻은 자리가 젖고, 폭 뚫린다. uPoke: 다가옴, 젖음, 뚫림, 빠짐
 if(uPoke.x>0.){vec2 e=q-vec2(-.215,.225),e0=vec2(-e.x,e.y);e.y=-e.y;e=mat2(.94,.34,-.34,.94)*e;float w=vn(e*34.)*.5+vn(e*90.)*.3,r=length(e),fw=.052,y=max(0.,-e.y),tip=length(e+vec2(0.,fw))-fw,fg=min(tip,max(abs(e.x)-fw*(1.+.35*y),e.y+fw)),bl=mix(.16,.012,uPoke.x*uPoke.x);
  float sd=smoothstep(bl,-bl*.35,fg)*uPoke.x*(1.-uPoke.w);c*=1.-.85*sd;c+=vec3(.55,.40,.22)*.10*uPoke.x*(1.-uPoke.w)*exp(-max(0.,fg)*9.);
  float wt=smoothstep(.0,-.02,r-.104*uPoke.y-.016*w);c=mix(c,c*.45+vec3(.150,.112,.060),wt*.9);c+=vec3(.16,.13,.08)*exp(-abs(r-.104*uPoke.y-.016*w)*190.)*uPoke.y;
  if(uPoke.z>0.){float a=atan(e.y,e.x),R=.080*uPoke.z*(1.+.20*sin(a*5.+1.)+.13*sin(a*9.)+.30*(w-.4)),k=r-R;vec3 nail=mix(vec3(.62,.36,.24),vec3(.80,.55,.42),smoothstep(.02,-.05,e.x+e.y*.4))*(1.-.4*smoothstep(.0,.05,abs(e.x)));vec3 in_=mix(vec3(1.,.90,.62),nail,(1.-uPoke.w)*smoothstep(.004,-.004,length(e+vec2(0.,.026))-.054));c=mix(c,in_,smoothstep(.002,-.002,k));c=mix(c,vec3(.72,.66,.54)*(.7+.6*w),smoothstep(.013,.009,k)*smoothstep(-.001,.001,k));
   // 뚫린 구멍으로 바깥의 밝은 빛이 한 줄기 든다
   float ray=smoothstep(.075,.0,abs(dot(e0,normalize(vec2(.80,-.60))))-.02-.10*max(0.,dot(e0,vec2(-.6,-.8))))*step(0.,dot(e0,vec2(-.6,-.8))-R*.4);c+=vec3(1.,.84,.52)*uPoke.w*(.34*ray*exp(-r*1.5)+.22*exp(-max(0.,k)*9.));}}
 // 진짜 하늘이 달을 남기고 오려져 나간다: 바깥에서부터 종이가 된다
 if(uReal.z<1.){vec2 e=q-vec2(0.,.315);float a=atan(e.y,e.x),R=mix(2.7,.09,sqrt(uReal.z)),k=length(e)-R*(1.+.07*sin(a*5.+1.)+.03*sin(a*11.));if(k<.02){vec3 h=homeSky(0,q,vec2(0.,.315))*(1.-.60*exp(min(0.,k)*16.));c=mix(h,mix(c,vec3(.62,.58,.50),smoothstep(.014,.008,k)),smoothstep(-.0015,.0015,k));}}return c;}
const vec2 YM=vec2(0.,.315);const float YR=.115;   // 달은 여섯 세계에서 늘 이 자리다
float pHump(float x){float f=fract(x)-.5;return sqrt(max(0.,.25-f*f))*2.;}
/** 먹: 달은 칠하지 않고 둘레를 물들여 드러낸다. 빈 종이에 산이 한 겹씩 번져 그려지고, 기러기 떼가 달 앞을 지난다 */
vec3 yInk(vec3 d,float az){vec2 q=vec2(az-uLook.z,d.y),e=q-YM;float T=uDay-1.;float r=length(e),w=fbm(vec3(q*vec2(1.6,2.6),uT*.015)),fi=.96+.07*vn(q*vec2(40.,220.))+.05*vn(q*120.);vec3 pap=mix(vec3(.43,.41,.365),vec3(.27,.265,.255),smoothstep(.1,.95,q.y));float ink=.62*smoothstep(.35,.75,w)*smoothstep(.0,.35,q.y)+.50*exp(-max(0.,r-YR)*9.)*(.6+.7*vn(e*9.));ink*=smoothstep(YR-.004,YR+.004,r);vec3 c=mix(pap,vec3(.050,.055,.072),clamp(ink,0.,.86));c=mix(c,vec3(.60,.575,.51),smoothstep(YR+.004,YR-.004,r)*(.85+.15*vn(e*30.)));
 for(int i=0;i<4;i++){float k=float(i),x=q.x*(1.5+.45*k)+k*7.,h=.26-.062*k+.17*(fbm(vec3(x*1.6,k*3.,1.))-.45)+.022*vn(vec2(x*17.,k)),y=h-q.y,a=smoothstep(-.003,.004,y)*exp(-max(0.,y)*(11.-k*1.2))*(.42+.15*k)*(.65+.6*vn(vec2(x*23.+q.y*9.,q.y*46.))),f=T*4.4+.15-.35*k-(q.x*.55+.55)-.40*vn(q*vec2(5.,9.)+k*3.),wet=smoothstep(0.,.16,f);a=a*wet*(1.+.9*exp(-abs(f-.08)*22.));c=mix(c,vec3(.032,.036,.050),clamp(a,0.,.92));c=mix(c,pap*1.02,smoothstep(.05,.16,y)*.34*wet);}
 if(T>.70&&T<1.1){vec2 o=vec2(mix(.95,-1.10,(T-.70)/.34),.315+.03*sin(T*9.));for(int i=0;i<9;i++){float j=float(i)-4.,g=abs(j);vec2 b=(q-o-vec2(g*.066+.012*h1(g+3.),-j*.025+.009*h1(j+9.)))/.040;if(abs(b.x)>1.1||abs(b.y)>1.)continue;float x=abs(b.x),fl=sin(uT*5.+g*.9),w=b.y-x*(.55*fl+.18)+x*x*.42*fl,t=.135*(1.-x)+.03;c=mix(c,vec3(.022,.024,.034),.93*smoothstep(.05,-.03,abs(w)-t)*step(x,1.));c=mix(c,vec3(.022,.024,.034),.93*smoothstep(.04,-.03,length(b*vec2(1.,3.6)+vec2(.10,0.))-.42));}}
 vec2 z=(q-vec2(.235,.245))/.030;if(max(abs(z.x),abs(z.y))<1.){float k=gly(z*.5+.5,3.);c=mix(vec3(.52,.055,.030),pap,k*.9)*(.85+.25*vn(z*9.));}return c*fi;}
/** 불: 달은 꺼지지 않는 숯이다. 불길 속에서 얇은 종이 등이 하나둘 떠올라 하늘을 채운다 */
vec3 yFire(vec3 d,float az){vec2 q=vec2(az-uLook.z,d.y),e=q-YM;float r=length(e),s=fbm(vec3(q.x*2.2,q.y*2.4-uT*.10,uT*.04));vec3 c=mix(vec3(.36,.075,.020),vec3(.030,.012,.016),smoothstep(-.02,.55,q.y));c=mix(c,vec3(.085,.036,.030),smoothstep(.42,.75,s)*.75);c+=vec3(1.,.26,.04)*.16*exp(-max(0.,r-YR)*6.);
 vec4 z=cells(e*26.+3.);float cr=smoothstep(.16,.0,z.y),heat=.45+.55*vn(e*9.+vec2(0.,uT*.25));vec3 m=mix(vec3(.17,.030,.012)*(.6+.8*z.z),vec3(1.,.42,.08),cr*heat)+vec3(.9,.20,.02)*.30*heat*smoothstep(YR,.0,r);c=mix(c,m,smoothstep(.003,-.003,r-YR-.004*vn(e*50.)));
 float T=uDay-2.;if(T>.16)for(int i=0;i<3;i++){float k=float(i),S=13.5-4.2*k,up=(T-.16)*(1.25-.12*k);vec2 g=vec2(q.x*S+.22*sin(uT*.4+k*2.+q.y*3.)+k*4.3,(q.y-up)*S*.62),n=floor(g);float h=h2(n+k*17.);if(n.y>-1.||h<.50)continue;vec2 b=(fract(g)-.5-vec2(.34,.22)*(h22(n+k*5.)-.5))/vec2(1.,.62);float r2=length(b),y=b.y/.30,x=abs(b.x)-.155*(1.+.22*y-.16*y*y),bd=max(x,abs(b.y)-.27),fl=.86+.14*sin(uT*7.+h*50.);vec3 L=mix(vec3(1.,.80,.40),vec3(.92,.28,.07),smoothstep(-.9,.9,y))*(.62+.30*k*.5)*fl;c+=vec3(1.,.42,.10)*.13*exp(-r2*5.)*fl;c=mix(c,L*(1.-.25*smoothstep(-.05,.0,x)),smoothstep(.018,-.018,bd));}
 for(int i=0;i<3;i++){float k=float(i),x=q.x*(9.-k*2.)+k*5.,h=.15-.040*k+.05*vn(vec2(x*.7,k))+.075*pow(vn(vec2(x*4.,uT*(.8+k*.2)+k)),1.6)*(1.+.4*vn(vec2(x*11.,uT*1.7)));float w=q.y-h;c=mix(c,mix(vec3(.40,.075,.016),vec3(.13,.024,.012),k*.5)+vec3(1.,.36,.06)*.22*smoothstep(-.05,.0,w),smoothstep(.022,-.012,w));}return c;}
/** 협곡: 겹겹이 굽이친 벽 사이로 하늘이 실처럼 보인다. 벽은 canyon.js가 세우고, 여기서는 더 먼 데의 벽을 잇는다 */
vec3 ySlot(vec3 d,float az){vec2 q=vec2(az-uLook.z,d.y);float y=q.y,x=q.x-.10*sin(y*5.+.6)-.05*sin(y*13.),lit=.12+.62*smoothstep(-.05,.95,y)+.30*exp(-abs(x)*3.2)*smoothstep(-.05,.5,y),k=.0;vec3 c=vec3(0.);
 for(int i=0;i<4;i++){float f=float(i),sd=mod(f,2.)<.5?-1.:1.,W=.030+.085*f+.050*sin(y*(6.+f*2.)+f*2.3)+.10*(1.-smoothstep(.0,.5,y))*(.3+.3*f);if(i==0)c=mix(vec3(.34,.56,.88),vec3(.98,.86,.68),smoothstep(.6,.0,y));float e=sd*x-W,h=y*22.+f*5.+2.2*sin(q.x*3.+f)+1.2*vn(vec2(q.x*5.,y*4.+f)),g=lit-.08*f+.24*exp(-max(0.,e)*16.);c=mix(c,slotRock(h,g),smoothstep(-.003,.003,e));}
 return mix(c,vec3(.085,.045,.105),smoothstep(.10,-.05,y)*.6);}
/** 유리: 달을 가운데 둔 장미창. 빛이 다 들면 고리가 엇갈려 돈다 */
vec3 yGlass(vec3 d,float az){vec2 q=vec2(az-uLook.z,d.y),e=q-YM;float r=length(e),a=atan(e.y,e.x)/6.28318,ly=r<YR?0.:r<.27?1.:r<.46?2.:r<.72?3.:4.,sp=smoothstep(4.54,5.02,uDay);a+=(mod(ly,2.)<.5?1.:-1.)*sp*(.20+.09*ly);float N=ly<1.?8.:ly<2.?16.:ly<3.?24.:ly<4.?32.:40.,x=a*N+ly*.5,i=floor(x),f=abs(fract(x)-.5),pt=(.5-f)/N*6.28318*r,rr=min(min(abs(r-YR),abs(r-.27)),min(abs(r-.46),abs(r-.72)));vec4 z=cells(vec2(x*.9,r*17.));float ld=min(min(pt,rr),ly>1.?z.y*.035:1.),w=fwidth(r)+.0008;vec3 k=pane(fract(ly*.23+h1(mod(i,N)*.5+ly*9.)*.35+z.z*.22));k*=(.30+.26*vn(q*46.))*(.9-.30*smoothstep(.2,1.1,r))+.10*uBeat;
 if(ly<1.)k=vec3(.80,.76,.62)*(.72+.25*vn(e*60.));k+=vec3(.9,.8,.6)*.10*exp(-r*4.);if(r>.46){k=mix(vec3(.030,.030,.052),vec3(.052,.050,.080),vn(q*vec2(9.,30.)))+k*.07;ld=max(ld,.0045*step(ly,2.5));}k=mix(vec3(dot(k,vec3(.3,.5,.2)))*vec3(.62,.70,.80),k*1.12,smoothstep(.0,.10,uDye.y*1.9-r));return mix(k,vec3(.014,.014,.022),smoothstep(.0045+w,.0030,ld));}
/** 책상 위: 달은 독서등이었다. 창밖에는 첫 장의 도시가 있다 */
vec3 yDesk(vec3 d,float az){vec2 q=vec2(az-uLook.z,d.y),e=q-YM;if(uReal.w>=1.)return homeSky(1,q,YM);float r=length(e),lp=exp(-r*2.6);vec3 c=vec3(.050,.026,.017)+vec3(.62,.31,.11)*.42*lp;
 // 뒤쪽 서가
 float x=q.x*24.,i=floor(x),sh=floor((q.y+.02)/.235),fy=fract((q.y+.02)/.235),h=.62+.26*h1(i+sh*17.);float bk=step(fy,h)*step(.07,fract(x))*step(-.05,q.y);float hb=h1(i*3.+sh);vec3 k=mix(vec3(.085,.030,.022),mix(vec3(.034,.036,.044),vec3(.075,.050,.020),step(.6,hb)),step(.35,hb));k+=vec3(.55,.36,.14)*.30*step(abs(fy-h*.8),.018);c=mix(c*.55,k*(.35+1.5*lp),bk);c=mix(c,vec3(.075,.036,.018)*(.5+2.*lp),step(.93,fy));
 vec2 W=q-vec2(-.72,.44);if(abs(W.x)<.27&&abs(W.y)<.36){vec3 s=mix(vec3(.055,.085,.23),vec3(.012,.020,.075),smoothstep(-.3,.3,W.y))+stars(d,34.,.16,.10)*.6;float bx=W.x*26.,bh=-.20+.13*h1(floor(bx)+3.);if(W.y<bh)s=vec3(.016,.024,.070)+vec3(1.,.55,.18)*.42*step(abs(fract(bx*3.)-.5),.24)*step(abs(fract(W.y*46.)-.5),.24)*step(.55,h2(floor(vec2(bx*3.,W.y*46.))));float fr=min(min(abs(W.x),.27-abs(W.x)),min(abs(W.y-.05),.36-abs(W.y)));c=mix(vec3(.11,.055,.028),s,smoothstep(.010,.014,fr));}
 // 등: 둥근 갓과 휜 목
 float nk=abs(length(q-vec2(.30,.315))-.30);nk=q.y>.315+YR*.6&&q.x>-.0?nk:9.;float st=max(abs(q.x-.60)-.008,q.y-.315);float arm=min(nk-.008,st);c=mix(c,vec3(.36,.22,.085)*(.6+.6*lp),smoothstep(.002,-.002,arm));c+=vec3(1.,.66,.30)*.34*exp(-max(0.,r-YR)*7.);vec3 g=mix(vec3(1.,.80,.50),vec3(.92,.60,.28),smoothstep(.2,1.,r/YR))*.88;c=mix(c,g,smoothstep(.003,-.003,r-YR));
 // 창으로 나간다: 아침이 든 창이 다가와 온 하늘이 된다
 if(uReal.w>0.){float t=uReal.w,R=.02+3.4*t*t*t+.34*t;vec2 z=(q-vec2(0.,.27))/vec2(1.,1.12);float k=max(abs(z.x),abs(z.y))-R;if(k<.05){float ba=min(abs(z.x),abs(z.y-R*.12));vec3 fr=vec3(.20,.105,.050)*(.7+.5*vn(q*vec2(30.,6.)));vec3 h=homeSky(1,q,YM);h=mix(h,fr,smoothstep(.009+.012*R,.008+.012*R,ba)*smoothstep(.62,.40,R));c=mix(h,mix(fr,c,smoothstep(.030,.034,k)),smoothstep(-.001,.001,k));}else c+=vec3(.80,.60,.45)*.30*t*exp(-(k-.05)*3.);}return c;}
`;
// 막마다 앞 세계가 다음 세계에 먹힌다: 달에서 떨어진 먹이 번지고, 종이가 타들어 가고, 활자판이 내려와 찍고, 금이 가고, 책장이 넘어간다(뒷면에 줄글이 비친다)
// 앞 하늘과 다음 하늘에 곱할 값(a, b)과 더할 값(o)만 정하고 하늘은 필요한 쪽만 한 번씩 그린다: sky1을 부르는 자리가 늘면 그만큼 느려진다
const TURN = `vec3 turn(vec3 d,float az){int m=uSky.y;vec3 a=vec3(1.),b=vec3(0.),o=vec3(0.);if(uP>=1.){a=b;b=vec3(1.);}else if(uP>0.){vec2 q=vec2(mod(az-uLook.z+3.14159,6.28318)-3.14159,d.y),e=q-YM;float r=length(e),k,t,g;
 if(m==1){k=uP*uP*3.6+.10*uP-r-.55*(fbm(vec3(q*3.2,1.))-.45)*(.3+r)-.10*smoothstep(.12,.5,r)*vn(vec2(atan(e.y,e.x)*9.,r*2.));t=smoothstep(0.,.05,k);g=exp(-abs(k-.02)*16.)*.92;a*=(1.-.75*exp(min(0.,k)*9.))*(1.-t)*(1.-g);b+=t*(1.-g);o=vec3(.014,.016,.024)*g;}
 else if(m==2){k=uP*1.75-.25-fbm(vec3(q*vec2(1.7,2.1),7.))*1.15-.22*smoothstep(0.,1.2,q.y)-.08*vn(q*16.);b+=step(0.,k);a=step(k,0.)*smoothstep(0.,-.16,k)*mix(vec3(1.,.72,.45),vec3(1.),smoothstep(0.,-.35,k));o=vec3(1.,.36,.06)*.80*exp(-abs(k)*46.)+vec3(1.,.18,.02)*.20*exp(-abs(k)*11.);}
 else if(m==3){float st=vn(vec2(q.x*70.,q.y*5.+uT*9.));t=clamp(uP*2.1-.75*vn(vec2(q.x*3.2,4.))-.20*vn(vec2(q.x*17.,2.)),0.,1.);k=q.y-mix(1.40,-.45,t*t)+.05*st;b+=step(0.,k);a*=step(k,0.)*(1.-.55*exp(min(0.,k)*6.));o=vec3(.78,.36,.12)*(.25+1.0*st)*exp(-abs(k)*9.)*step(t,.99);}   // 재가 모래가 되어 쏟아져 내린다
 else if(m==4){vec4 z=cells(q*4.2+9.);k=uP*1.9-z.z*.75-r*.42;t=smoothstep(.0,.10,k);a*=1.-t;b+=t;o=vec3(.95,.95,1.)*(smoothstep(.030,.0,z.y)*smoothstep(-.45,-.05,k)*smoothstep(.55,.1,k)*.9+.35*exp(-abs(k-.05)*14.));}
 else{t=1.-2.*uP;g=1.-t*t;float w=.02+.42*g;k=q.x-(.95*t+2.6*t*t*t+.30*(d.y-.2)*g);if(k>0.){a*=0.;b+=1.-.62*exp(-k*7.);}else if(k<-w)a*=1.-.45*exp((k+w)*9.);
  else{a*=0.;float s=(k+w)/w,ro=floor(d.y*34.),ln=step(.34,fract(d.y*34.))*step(fract(d.y*34.),.62)*step(.12,s)*step(s,.90)*step(.24,h2(vec2(floor(s*(17.+5.*h1(ro))),ro)))*step(.12,fract(ro/7.));o=mix(vec3(.50,.45,.38),vec3(.22,.19,.18),ln*.7)*(.10+.62*pow(max(0.,sin(s*2.7+.25)),1.4))*pG(vec2(s,d.y));}}}
 if(a.r>.002)o+=a*sky1(uSky.x,d,az);if(b.r>.002)o+=b*sky1(uSky.y,d,az);return o;}
`;

/** 굳은 모래의 띠: 크림, 주황, 붉은 결. 바닥과 소품(shell.js)도 함께 쓴다 */
export const BANDS = `uniform float uHour;
/** 돌이 된 파도에서 몇 초에 지나가는 하루: 노을(x)과 밤(y)의 정도, 그때 땅의 빛 */
vec2 dusk(){float n=smoothstep(.24,.42,uHour)*(1.-smoothstep(.64,.82,uHour));return vec2(smoothstep(.04,.26,uHour)*(1.-smoothstep(.78,.98,uHour))*(1.-n),n);}
vec3 hour(vec3 c){if(uHour<=0.||uHour>=1.)return c;vec2 k=dusk();c*=mix(vec3(1.),vec3(1.02,.62,.44),k.x);return mix(c,vec3(dot(c,vec3(.3,.5,.2)))*vec3(.13,.17,.32)+c*.06,k.y);}
vec3 bands(float h){float w=min(1.,fwidth(h)*.9),a=.5+.5*sin(h*2.1+1.4*sin(h*.43)),b=.5+.5*sin(h*7.3+2.*sin(h*.9)),l=smoothstep(.80,.97,.5+.5*sin(h*13.7+sin(h*2.3)*2.));vec3 c=mix(vec3(.60,.185,.070),vec3(.84,.50,.27),a);c=mix(c,vec3(.44,.085,.050),smoothstep(.55,.95,b)*.75);c=mix(c,vec3(.92,.72,.50),l*.60);return mix(c,vec3(.68,.30,.145),w);}`;
/** 뜨개코 하나하나: [높이, 코, 단]. 바닥과 소품(clock.js)도 함께 쓴다 */
export const KNIT = `vec3 knit(vec2 p){float x=fract(p.x)-.5,y=p.y-abs(x)*1.2,k=(abs(x)-.25)/.25,f=fract(y)-.5,w=max(fwidth(p.x),fwidth(p.y));float h=sqrt(max(0.,1.-k*k))*(1.-.75*pow(abs(f)*2.,3.));h*=.86+.14*sin((f*2.+k*sign(x)*.8)*14.);return vec3(mix(h,.62,smoothstep(.25,.7,w)),floor(p.x),floor(y));}
`;
// 스르르 잠든 밤: 이불 언덕, 털실 저녁, 레몬이 지는 홍차 노을, 현이 떠는 밤, 머리 위의 도시, 민들레가 뜨는 아침
/** 뒤집힌 도시의 발밑 하늘. 머리 위와 같은 빛으로 이어지고 구름, 달, 별이 있다. 하늘(wCity)과 바닥(clock.js)이 함께 써서 이음매가 없다 */
export const UNDER = `vec3 under(vec3 dn,float az,float z){float y=-dn.y;vec3 o=mix(vec3(.34,.145,.30),vec3(.050,.045,.13),smoothstep(-.02,.42,y));vec2 cl=dn.xz/max(.05,y)*.55+vec2(uT*.03,z*-.004);float m=fbm(vec3(cl,uT*.03));o+=vec3(.40,.28,.50)*smoothstep(.48,.80,m)*.40*smoothstep(.0,.08,y);
 vec2 mq=vec2(abs(az)-.52,y-.155);float mr=length(mq);o=mix(o,vec3(.88,.84,.70)*(.55+.4*fbm(vec3(mq*14.,3.))),smoothstep(.084,.080,mr)*step(az,0.));o+=vec3(.6,.6,.8)*.22*exp(-mr*7.)*step(az,.3);return o+vec3(.8,.9,1.)*step(.9965,h2(floor(dn.xy/max(.1,abs(dn.z))*190.)))*.7*(1.-smoothstep(.4,.7,m));}
`;
const CLOCK = KNIT + HOMESKY + NORTH + UNDER + `
uniform float uDay;uniform vec4 uGate;uniform vec3 uEye;uniform vec2 uGo;uniform float uPull,uStill;
/** 골짜기로 겹겹이 내려가는 능선: 먼 far에서 가까운 near로 */
vec3 ridges(vec3 c,float y,float az,vec3 far,vec3 near){if(y>.10)return c;for(int i=0;i<4;i++){float f=float(i),h=.045-.058*f+(.050+.012*f)*(vn(vec2(az*(3.+f*1.7)+f*9.,f))+.45*vn(vec2(az*(9.+f*4.),f+5.))-.6);c=mix(c,mix(far,near,f/3.)*(.82+.30*smoothstep(-.07,.0,y-h)),smoothstep(.0022,-.0022,y-h));}return c;}
/** 이불 언덕: 밤하늘에 별을 수놓고, 반쯤 감긴 눈 같은 달을 건다. 막이 바뀔 때 눈꺼풀이 내려왔다 올라가면 꿈속이다 */
float seamY(float x){return .235+.050*sin(x*3.1+.8)+.018*sin(x*8.);}
/** 조각 이불: 바늘이 지나간 자리의 밤하늘 */
vec3 quilt(vec2 q){vec2 g=mat2(.92,.39,-.39,.92)*q*4.6+vec2(uT*.010,0.),n=floor(g),f=abs(fract(g)-.5);float h=h2(n+3.),e=.5-max(f.x,f.y),pf=length(fract(g*4.)-.5);vec3 k=h<.25?vec3(.12,.15,.36):h<.45?vec3(.25,.14,.33):h<.65?vec3(.10,.22,.33):h<.82?vec3(.34,.22,.30):vec3(.36,.30,.24);float m=h2(n+11.);k*=m<.35?1.+.55*smoothstep(.20,.14,pf):m<.6?.85+.35*step(.5,fract((g.x+g.y)*3.)):1.;k*=(.62+.55*smoothstep(0.,.16,e))*(.94+.12*vn(q*160.));float al=f.x>f.y?g.y:g.x;return k+vec3(.75,.70,.58)*.42*smoothstep(.016,.004,abs(e-.045))*step(.42,fract(al*9.));}
vec3 wBed(vec3 d,float az){vec2 q=vec2(az-uLook.z,d.y);if(uReal.z<=0.)return homeSky(2,q,vec2(0.,.40));float z=uReal.z,o=uStill>.5?1.:1.-.62*exp(-pow((z-.20)*9.,2.))-exp(-pow((z-.62)*6.5,2.)),lid=q.x*q.x*.10;/* 한 번 버티고, 두 번째에 감긴다 */vec3 c;
 if(uReal.z<.62)c=homeSky(2,q,vec2(0.,.40));
 else{c=mix(vec3(.21,.25,.46),vec3(.030,.045,.150),smoothstep(-.02,.75,q.y));vec2 g=vec2(az,d.y)*15.,id=floor(g),f=fract(g)-.5;float n=h2(id),r=length(f),a=atan(f.y,f.x)+n*6.;float st=step(.80,n)*smoothstep(.030+fwidth(g.y),.0,min(abs(f.x*cos(n*9.)+f.y*sin(n*9.)),abs(f.x*sin(n*9.)-f.y*cos(n*9.))))*step(r,.16+.22*fract(n*37.));c+=vec3(1.,.86,.58)*st*(.55+.35*sin(uT*1.3+n*40.))*smoothstep(.02,.2,q.y);
  // 바늘이 하늘을 가로질러 꿰맨다. 꿰맨 데까지 밤하늘이 조각 이불이 된다
  float hx=mix(-1.7,1.9,clamp((uDay-.40)/.50,0.,1.)),sy=seamY(q.x),sl=1./sqrt(1.+pow((seamY(q.x+.01)-sy)*100.,2.)),sd=(q.y-sy)*sl;if(q.x<hx){float w=smoothstep(0.,.55,hx-q.x+.10*vn(q*9.)-(q.y-sy)*.8);if(sd>0.)c=mix(c,quilt(q)+c*.35,w*smoothstep(0.,.004,sd));c*=1.-.35*exp(-abs(sd)*70.);float dh=abs(fract(q.x*13.)-.5);c=mix(c,vec3(1.,.74,.36)*.85,smoothstep(.0058,.0030,abs(sd))*smoothstep(.33,.29,dh));}
  {vec2 b=q-vec2(hx,seamY(hx));float k=(seamY(hx+.02)-seamY(hx))*50.,l=1./sqrt(1.+k*k);b=vec2(b.x+b.y*k,b.y-b.x*k)*l;float L=.26,t=b.x/L;if(t>-.02&&t<1.)c=mix(c,vec3(.78,.82,.92)*(.55+.6*smoothstep(-.006,.006,b.y)),smoothstep(.0016,-.0010,abs(b.y)-.0075*sqrt(max(0.,1.-t))+.008*step(abs(t-.10),.055)*step(abs(b.y),.0028)));}
  // 능선은 겹겹의 이불이다. 가장자리를 따라 바늘땀이 간다
  vec2 m=q-vec2(0.,.40);float R=.175,l=length(m)/R;c+=vec3(.55,.62,.85)*.22*exp(-max(0.,l-1.)*1.5);if(l<1.02){float z=sqrt(max(0.,1.-l*l)),cr=fbm(vec3(m/R*2.2+7.,3.));vec3 k=vec3(1.,.93,.76)*(.62+.45*cr)*(.55+.5*z);float y=m.y/R,sh=y+.10-.34*(1.-m.x*m.x/(R*R))+.10+.05*sin(uT*.6);k=mix(k,vec3(.20,.23,.40)*(.8+.5*z),smoothstep(-.012,.012,sh));k*=1.-.6*smoothstep(.030,.012,abs(sh))*step(abs(m.x),R*.86);for(int i=0;i<7;i++){float x=(float(i)-3.)*.235,yy=.34*(1.-x*x)-.20-.05*sin(uT*.6);vec2 e=m/R-vec2(x,yy),t=normalize(vec2(x*.8,-1.));float p=clamp(dot(e,t),0.,.15);k*=1.-.75*smoothstep(.022,.008,length(e-t*p));}c=mix(c,k,smoothstep(1.02,.99,l));}
  if(q.y<.20)for(int i=0;i<3;i++){float k=float(i),h=.115-.050*k+.035*sin(az*(3.1+k*1.7)+k*2.)+.016*sin(az*(7.+k*3.)+k);float e=h-q.y;vec3 b=mix(vec3(.20,.25,.44),vec3(.10,.13,.27),k*.5);b*=.80+.55*smoothstep(.045,.0,e);float u=az*(46.-8.*k);b+=vec3(.75,.72,.62)*.40*smoothstep(.0016,.0,abs(e-.010))*step(.45,fract(u));c=mix(c,b,smoothstep(-.0012,.0012,e));}}
 if(uReal.z<1.){float t=o*1.05-lid,b=o*.55-.12+lid,y=q.y-.22,s=max(y-t,-y-b);c=mix(c,vec3(.050,.036,.060),smoothstep(-.012,.004,s));c+=vec3(.9,.62,.45)*.16*exp(-abs(s)*60.)*step(.02,1.-o);}return c;}
/** 털실: 길 위의 양이 풀리고 나면 하늘도 한 단씩 풀리고, 풀린 실이 달에 감겨 달이 커진다 */
vec3 wWool(vec3 d,float az){vec2 q=vec2(az-uLook.z,d.y);float un=smoothstep(1.44,1.90,uDay),rr=mix(38.,3.4,un),mr=.150+.075*un;vec3 k=knit(vec2(az*34.,d.y*30.));float y=(k.z+.5)/30.,b=mod(k.z,9.);vec3 c=mix(vec3(.46,.21,.22),vec3(.19,.13,.31),smoothstep(-.02,.30,y));c=mix(c,vec3(.040,.055,.19),smoothstep(.26,.72,y));
 float dots=step(b,.5)*step(1.5,mod(k.y,3.))+step(abs(b-3.),.5)*step(mod(k.y+3.,6.),.5);c=mix(c,vec3(.62,.50,.42),dots*.55*smoothstep(.75,.2,y));c*=(.30+.95*k.x)*(.86+.2*h2(k.yz));
 if(un>0.){float row=floor(rr),sd=mod(row,2.)<.5?1.:-1.;if(k.z>row||(k.z==row&&q.x*sd>mix(-1.4,1.4,fract(rr)))){c=mix(vec3(.80,.40,.22),vec3(.34,.15,.24),smoothstep(0.,.30,q.y));c=mix(c,vec3(.060,.050,.14),smoothstep(.24,.75,q.y))+stars(d,34.,.14,.10)*.6*smoothstep(.25,.6,q.y);
  // 풀린 실은 고불고불하다. 뜨개코의 버릇이 남아서다
  vec2 A=vec2(sd*mix(-1.4,1.4,fract(rr)),(row+1.)/30.),B=vec2(.34,.40),v=B-A,p=q-A;float t=clamp(dot(p,v)/dot(v,v),0.,1.),l=length(v),off=dot(p-v*t,vec2(-v.y,v.x)/l),sag=-.10*sin(t*3.14159)*l*sign(v.x);c=mix(c,vec3(.88,.68,.40),smoothstep(.0055,.0030,abs(off-sag-.011*sin(t*l*95.-uT*16.)*(1.-t))));for(int i=0;i<6;i++){float f=float(i),x=-1.05+.42*f+.05*sin(f*5.),y0=(row+1.)/30.,h=.05+.07*h1(f+4.);if(q.y<y0+h)c=mix(c,mix(vec3(.46,.21,.22),vec3(.19,.13,.31),.5)*1.5,smoothstep(.0050,.0025,abs(q.x-x-.016*sin((q.y-y0)*120.+f))));}}}
 // 실뭉치 달
 vec2 m=q-vec2(.34,.40);float R=mr,r=length(m)/R;if(r<1.){vec3 n=vec3(m/R,sqrt(1.-r*r));{float t=un*16.,c0=cos(t),s0=sin(t);n.yz=mat2(c0,s0,-s0,c0)*n.yz;}float z=vn3(n*2.1+3.),x=z<.44?dot(n,vec3(.3,.9,.3)):z<.57?dot(n,vec3(.9,-.3,.3)):dot(n,vec3(-.5,.6,.62)),h=sqrt(max(0.,1.-pow(abs(fract(x*13.)-.5)*2.,2.)));c=vec3(.86,.68,.42)*(.18+.62*h)*(.35+.65*max(0.,dot(vec3(m/R,sqrt(1.-r*r)),normalize(vec3(-.3,.5,.8)))));}
 else c+=vec3(.8,.5,.35)*.16*exp(-(r-1.)*2.2);return c;}
vec3 wTea(vec3 d,float az){vec2 q=vec2(az-uLook.z,d.y);vec3 c=mix(vec3(.62,.30,.115),vec3(.36,.105,.085),smoothstep(.0,.34,q.y));c=mix(c,vec3(.085,.035,.075),smoothstep(.25,.85,q.y));
 // 지는 해는 레몬 한 조각
 vec2 m=q-vec2(0.,.15);float R=.215,r=length(m)/R,a=atan(m.y,m.x)/6.28318*10.+.25,w=fwidth(r)+.002,s=abs(fract(a)-.5)*2.;c+=vec3(1.,.62,.18)*.30*exp(-max(0.,r-1.)*1.9);
 float seg=smoothstep(.90+w,.86-w,r)*smoothstep(.09,.14,r)*smoothstep(1.-.055/max(r,.1)-.03,1.-.055/max(r,.1)-.09,s),pulp=vn(vec2(floor(a)*7.+(fract(a)-.5)*16.*r,r*7.+floor(a)*3.));vec3 lem=mix(vec3(.80,.66,.32),mix(vec3(.78,.46,.05),vec3(.92,.66,.13),pulp),seg);lem=mix(lem,vec3(.84,.54,.05),smoothstep(.955-w,.965+w,r));c=mix(c,lem*.86,smoothstep(1.+w,1.-w,r));
 float f=fbm(vec3(q.x*2.4+uT*.02,q.y*6.-uT*.05,uT*.03));c=mix(c,vec3(.74,.44,.26),smoothstep(.46,.80,f)*.42*smoothstep(.75,.1,q.y));
 // 하늘에 우유가 쏟아져 뭉게뭉게 번진다
 float T=smoothstep(2.26,2.92,uDay);if(T>0.){vec2 p=q*vec2(2.1,2.3)+vec2(.3,-T*.9);p+=.55*vec2(vn(p*2.1+uT*.10),vn(p*2.4+7.-uT*.12));float n=fbm(vec3(p,uT*.05)),n2=fbm(vec3(p*2.3+n*1.6,3.)),k=T*2.5-(1.02-q.y)*1.55-1.2*abs(q.x+.16)*(1.-T)+1.5*(n-.5),b=smoothstep(0.,.10,k);c=mix(c,mix(vec3(.46,.235,.135),vec3(.80,.60,.43),clamp(.15+1.25*n2-.25*exp(-k*4.),0.,1.)),b*(.60+.28*n));c*=1.-.22*exp(-abs(k)*20.);float st=abs(q.x+.16+.012*sin(q.y*14.+uT*3.))-.030*(1.-.25*vn(vec2(q.y*7.+uT*3.,1.))),sv=smoothstep(2.26,2.32,uDay)*(1.-smoothstep(2.56,2.66,uDay));if(sv>0.)c=mix(c,vec3(.84,.66,.49)*(.80+.25*smoothstep(-.03,.0,st)),smoothstep(.004,-.004,st)*sv*step(1.05-smoothstep(2.26,2.36,uDay)*1.0,q.y)*smoothstep(-.02,.16,q.y));}return c;}
vec3 wKeys(vec3 d,float az){vec2 q=vec2(az-uLook.z,d.y);vec3 c=mix(vec3(.10,.17,.32),vec3(.010,.016,.060),smoothstep(-.02,.55,q.y));c+=stars(d,34.,.16,.10)*.55;
 // 오로라는 떨리는 현이다. 한 번 누가 손끝으로 쓸고 지나가고, 빛깔이 초록에서 장미로 옮겨 간다
 float sw=exp(-pow((q.x-mix(-1.5,1.7,smoothstep(3.40,3.62,uDay)))*3.6,2.)),wm=smoothstep(3.45,3.90,uDay+.08*q.x);
 for(int i=0;i<2;i++){float f=float(i),x=q.x*(24.+f*13.)+f*3.+1.3*sin(q.y*3.+uT*.22+f*2.)+2.2*vn(vec2(q.x*2.,uT*.12+f)),n=floor(x),v=sin(q.y*(9.+4.*h1(n)))*sin(uT*(7.+5.*h1(n+3.)))*(.10+.30*sw),l=abs(fract(x)-.5+v),w=fwidth(x),g=smoothstep(.05+w,.0,l),b=pow(vn(vec2(n*.21+f*7.,uT*.25)),1.6),y=smoothstep(.06,.22,q.y)*smoothstep(1.05,.25+.35*b,q.y);c+=mix(mix(vec3(.12,.85,.60),vec3(.62,.24,.88),smoothstep(.18,.70,q.y+.12*f)),mix(vec3(.95,.36,.50),vec3(.30,.34,.95),smoothstep(.18,.70,q.y+.12*f)),wm)*(b+.55*sw)*y*(.62*g+.15);}
 return ridges(c,q.y,az,vec3(.10,.15,.28),vec3(.24,.31,.47));}
vec3 wCity(vec3 d,float az){vec2 q=vec2(az-uLook.z,d.y);if(q.y<0.)return under(d,q.x,uEye.z);vec3 c=mix(vec3(.34,.145,.30),vec3(.050,.045,.13),smoothstep(-.02,.42,abs(q.y)));
 // 머리 위의 거리: 천장에 펼친 지도처럼 멀어진다
 if(q.y>.10){vec2 g=d.xz/q.y*2.6-vec2(0.,uEye.z*.045),i=floor(g),f=abs(fract(g)-.5);float w=max(fwidth(g.x),fwidth(g.y)),k=smoothstep(.10,.34,q.y),st=smoothstep(.40,.44,max(f.x,f.y));vec3 b=vec3(.016,.018,.040)+mix(vec3(1.,.55,.2),vec3(.4,.7,1.),step(.7,h2(i)))*.22*step(.55,h2(floor(g*7.)))*(1.-st);float run=f.x>f.y?fract(g.y*1.5+uT*(h1(i.x)>.5?.5:-.5)):fract(g.x*1.5-uT*.5);b+=st*(vec3(.16,.07,.05)+mix(vec3(1.,.25,.12),vec3(1.,.85,.6),step(.5,h1(i.x+i.y)))*.6*smoothstep(.16,.0,abs(run-.5)));c=mix(c,mix(b,vec3(.07,.05,.09),smoothstep(.2,.8,w)),k);}
 for(int l=0;l<2;l++){float f=float(l),x=az*(17.-5.*f)+f*4.,i=floor(x),u=fract(x),h=.50-(.12+.27*h1(i+f*31.))*(.75+.35*f),b=step(.05,u)*step(u,.95)*smoothstep(-.002,.002,q.y-h)*smoothstep(.62,.40,q.y);vec2 g=vec2(u*6.,q.y*95.),e=abs(fract(g)-.5);float on=step(.52,h2(floor(g)+i*3.))*step(e.x,.3)*step(e.y,.28);c=mix(c,mix(vec3(.10,.055,.13),vec3(.032,.028,.065),f)+vec3(1.,.62,.30)*on*(.20+.20*f),b);}return c;}
vec3 wSeed(vec3 d,float az){vec2 q=vec2(az-uLook.z,d.y);vec3 c=mix(vec3(.66,.42,.29),vec3(.42,.36,.42),smoothstep(-.02,.30,q.y));c=mix(c,vec3(.17,.25,.42),smoothstep(.22,.85,q.y));if(uReal.w<1.)c+=vec3(.20,.12,.06)*smoothstep(.45,.75,fbm(vec3(q.x*1.6+uT*.01,q.y*5.,2.)))*smoothstep(.8,.2,q.y);
 // 끝에서는 라벤더 밭의 아침 하늘이 된다. 해가 있던 자리부터 번진다
 if(uReal.w>0.)c=mix(c,homeSky(3,q,vec2(0.,.27)),smoothstep(0.,.5,uReal.w*3.-length(q-vec2(0.,.27))));
 // 해는 다 여문 민들레다. 끝에 다다르면 바람에 풀려 흩어진다
 vec2 m=q-vec2(0.,.27);float go=smoothstep(5.45,5.98,uDay),r=length(m)/.20,a=atan(m.y,m.x);c+=(vec3(1.,.66,.34)*.34*exp(-r*1.15)+vec3(1.,.80,.50)*.30*smoothstep(.30,.0,r))*(1.-uReal.w);
 for(int i=0;i<3;i++){float f=float(i),N=46.-f*11.,x=a/6.28318*N+f*.37,n=floor(x),id=h1(n+f*50.),L=(1.-.26*f)*(.95+.08*id),t=max(0.,go*1.7-id*.7),off=t*t*2.6;float aa=(fract(x)-.5)/N*6.28318+.22*t*sin(uT+id*20.),rr=r-off;float y=abs(aa)*r,w=fwidth(r)*.8+.002,stem=smoothstep(.006+w,.0,y)*step(.10,rr)*step(rr,L*.80)*.42,tq=(rr-L*.80)/(L*.20),fan=abs(fract((aa*r/(L*.20)/max(tq,.12)+.5)*4.)-.5),tuft=step(0.,tq)*step(tq,1.)*step(abs(aa*r),L*.13*tq+.01)*(.34+.45*smoothstep(.30,.05,fan));c+=vec3(1.,.90,.72)*(stem+tuft)*(.62-.12*f)*(1.-.75*smoothstep(.5,1.6,t));}
 c=mix(c,vec3(.36,.22,.10),smoothstep(.115,.095,r)*(1.-.6*go)*(1.-uReal.w));
 return ridges(c,q.y,az,mix(vec3(.50,.35,.30),vec3(.58,.46,.56),uReal.w),mix(vec3(.15,.17,.075),vec3(.30,.19,.46),uReal.w));}
`;
// 구멍: 그 안은 다음 하늘이고, 둘레의 하늘은 휘고 돌며 끌려 든다. 카메라가 지나는 순간 온 하늘이 다음 세계다
const HOLES = `vec3 hole(vec3 d,float az){int i=int(uGo.x);vec3 m=vec3(1.),o=vec3(0.);   // 하늘은 맨 끝에서 한 번만 그린다
 if(uGate.w>0.&&d.z<-.02){float D=uGate.z-uEye.z;vec2 q=uEye.xy+d.xy*D/d.z-uGate.xy;float r=length(q)/uGate.w;if(r<1.)i=int(uGo.y);
 else{float k=exp(-(r-1.)*1.1)*(.35+.65*uPull)*(1.-.7*uStill),t=-1.9*k,c=cos(t),s=sin(t);q=mat2(c,s,-s,c)*q*(1.+.5*k);vec3 e=normalize(vec3(q+uGate.xy-uEye.xy,D));e.y=mix(e.y,abs(e.y),k);d=e;az=atan(e.x,-e.z);m*=1.-.45*k;o=vec3(1.,.80,.50)*(.20+.25*uPull)*exp(-(r-1.)*9.);}}
 return sky1(i,d,az)*m+o;}
`;

// 파도 속으로: 하늘이 바뀔 때마다 물마루가 바깥에서 한 바퀴 감겨 들어온다
const SHELL = BANDS + `
uniform vec4 uReal;uniform float uDay;const vec2 SM=vec2(0.,.27);
/** 4 나자레의 낮, 5 바두섬의 밤바다 */
vec3 coast(int w,vec2 q){float y=q.y;vec3 c;
 if(w==5){c=mix(vec3(.070,.115,.155),vec3(.012,.026,.070),smoothstep(0.,.34,y));c=mix(c,vec3(.004,.008,.030),smoothstep(.3,.95,y));vec3 D=normalize(vec3(sin(q.x),y,-cos(q.x)));c+=stars(D,46.,.30,.09)*.8*smoothstep(.0,.14,y)+stars(D,22.,.16,.11)*1.1*smoothstep(.02,.2,y);
  // 은하수
  vec2 g=mat2(.62,.78,-.78,.62)*(q-vec2(.05,.42));float n=fbm(vec3(g*vec2(2.2,5.),3.)),b=exp(-g.y*g.y*17.),dk=smoothstep(.42,.66,fbm(vec3(g*vec2(3.1,8.),9.)))*exp(-g.y*g.y*70.);c+=(vec3(.42,.46,.66)*.55*n+vec3(.70,.50,.42)*.30*exp(-g.y*g.y*60.)*n)*b*(1.-.85*dk)*smoothstep(.02,.20,y);
  // 수평선 아래: 부서지는 데만 파랗게 빛나는 물
  if(y<.004){float k=smoothstep(.70,.95,vn(vec2(q.x*9.+uT*.1,y*(260.+2000.*(y+.1))+uT*.5)))*smoothstep(.25,.7,vn(vec2(q.x*70.,y*300.+uT)));vec3 s=vec3(.006,.016,.030)+vec3(.02,.36,.95)*k*.62*smoothstep(-.10,-.006,y);c=mix(c,s,smoothstep(.0015,-.0015,y));}
  float is=.016*smoothstep(.20,.0,abs(q.x+.62))+.012*smoothstep(.13,.0,abs(q.x-.80)),t=(is>.001?.010*vn(vec2(q.x*150.,2.))+.012*step(.86,vn(vec2(q.x*60.,7.))):0.);return mix(c,vec3(.006,.010,.016),smoothstep(.001,-.001,y-is-t)*step(-.001,y)*step(.001,is));}
 vec2 sun=vec2(.62,.66);float r=length((q-sun)*vec2(1.,1.04));c=mix(vec3(.62,.72,.76),vec3(.25,.48,.72),smoothstep(0.,.26,y));c=mix(c,vec3(.070,.22,.55),smoothstep(.16,.85,y));c+=vec3(.5,.42,.30)*exp(-r*4.);
 float cu=smoothstep(.50,.70,fbm(vec3(q.x*1.7+uT*.005+3.,y*5.,4.)));if(cu>.001)c=mix(c,mix(vec3(.60,.66,.72),vec3(.88,.87,.84),smoothstep(.40,.72,fbm(vec3(q.x*1.7+3.08,y*5.+.28,4.)))),cu*.80*smoothstep(.02,.12,y));
 // 왼쪽은 마을 뒷산. 수평선 아래는 바다
 float h=.008+.15*smoothstep(-.05,-.95,q.x)*(.7+.5*vn(vec2(q.x*4.,1.)))+.010*vn(vec2(q.x*40.,2.))*smoothstep(.0,-.2,q.x);c=mix(c,vec3(.34,.46,.54),smoothstep(.0015,-.0015,y-(q.x<0.?h:0.)));
 if(y<.0){float gl=smoothstep(.70,.92,vn(vec2(q.x*70.,y*900.+uT*1.3)))*smoothstep(.34,.0,abs(q.x-sun.x));vec3 s=mix(vec3(.20,.40,.50)+gl*.275,vec3(.40,.57,.62),smoothstep(-.01,-.10,y)*.55);s=mix(s,vec3(.74,.82,.84),smoothstep(.55,.75,vn(vec2(q.x*26.,y*520.+uT*.5)))*smoothstep(-.012,-.002,y)*smoothstep(-.02,-.3,q.x)*.6);c=mix(c,s,smoothstep(.0,-.002,y));}return c;}
/** 감겨 드는 물마루: 0보다 크면 새 하늘. 파도가 말리듯 한 바퀴 도는 동안 좁아진다 */
float coilK(vec2 e,float z){return length(e)-2.15*pow(1.-z,1.35)*(1.-.44*fract(atan(e.y,e.x)/6.28318+z*1.3+.1));}
vec3 lipCol(float s,float a){float n=vn(vec2(a*70.,s*2.-uT*1.5))*.6+vn(vec2(a*190.,s*4.+uT))*.4;vec3 c=mix(vec3(.010,.085,.110),vec3(.10,.44,.39),smoothstep(0.,.8,s))*(.6+.8*n);return mix(c,vec3(.68,.80,.81),smoothstep(.62,.90,s*.75+n*.45));}
/** 파도 속: 하늘은 진짜 낮 하늘 그대로다. 덮치는 물은 wave.js의 진짜 모양이다 */
vec3 xWave(vec3 d,float az){return coast(4,vec2(az-uLook.z,d.y));}
vec3 xDeep(vec3 d,float az){vec2 q=vec2(az-uLook.z,d.y),e=q-SM*vec2(1.,.1);float r=length(e);vec3 c=mix(vec3(.004,.034,.044),vec3(.002,.008,.024),smoothstep(-.02,.5,q.y));c+=stars(d,26.,.10,.12)*vec3(.25,.9,.8)*.45;
 // 울림이 지나는 자리에서만 바위 결이 드러난다
 float a=0.;for(int i=0;i<2;i++){float R=fract(uT*.21+.5*float(i))*1.9,k=r-R;a+=(exp(-pow(k*13.,2.))+.40*step(k,0.)*exp(k*3.4))*(1.-R/1.9);}
 // 울림이 지날 때마다 헤엄치는 큰 고래가 드러난다
 float T=(uDay-1.06)/.42,in_=0.;if(T>0.&&T<1.){vec2 p=(q-vec2(mix(1.55,-1.6,T),.285+.03*sin(T*6.)))/.50;if(abs(p.x)<1.3&&abs(p.y)<.6){float X=p.x,u=clamp((X+1.)/2.02,0.,1.),bd=.060*sin(X*2.3-uT*1.1)*(X+1.),y=p.y-bd,th=.57*pow(u,.44)*pow(1.-u,1.05)*(y<0.?1.08:.90)+.018*step(.001,u),D=max(abs(y)-th,max(-1.-X,X-1.0));D=min(D,.7*max(abs(y)-.012-pow(max(0.,X-.84),1.25)*1.65,max(.84-X,X-1.10+.26*exp(-abs(y)*14.)-abs(y)*.30)));vec2 g=vec2(X+.42,y+.17),h=vec2(.36,-.27);float fl=clamp(dot(g,h)/dot(h,h),0.,1.),fin=length(g-h*fl)-.055*(1.-.8*fl);D=min(D,fin);
  in_=smoothstep(.012,-.012,D);float v=y/max(th,.02),w=fwidth(v),ln=smoothstep(.10+w*4.,.02,abs(fract(v*4.5+.5*vn(vec2(X*4.,v*2.)))-.5))*step(w,.4),rim=smoothstep(.026,.0,abs(D)),gr=v<-.12&&X<-.12?smoothstep(.35,.1,abs(fract(v*13.)-.5))*smoothstep(-.12,-.3,X):0.,mo=smoothstep(.012,.003,abs(y+.035-.10*(X+.98)*(X+.98)))*step(X,-.52)*step(-.985,X);rim=max(rim,mo);ln*=step(.02,fin);vec3 C=mix(vec3(.10,.85,.78),vec3(.30,.45,1.),smoothstep(-.9,.9,X));c=mix(c,vec3(.003,.018,.030),in_*.85);c+=C*(rim*(.16+1.1*a)+in_*(ln*.75+gr*.6)*a);c+=vec3(.8,1.,.95)*smoothstep(.016,.006,length(vec2(X+.52,y-.030)))*.8;}}
 a*=1.-in_;if(a>.01){float h=fbm(vec3(q*vec2(2.6,3.4),6.)),x=h*15.,g=fwidth(x),L=smoothstep(.09+g,.03,abs(fract(x)-.5));c+=mix(vec3(.05,.62,.58),vec3(.25,.35,.95),h*1.6-.3)*a*(L*.62+.07);}
 return c;}
vec3 xScent(vec3 d,float az){vec2 q=vec2(az-uLook.z,d.y),e=q-SM*vec2(1.,.98);float op=smoothstep(2.04,2.42,uDay),sh=clamp((uDay-2.60)/.36,0.,1.);vec3 c=mix(vec3(.38,.20,.20),vec3(.13,.095,.155),smoothstep(-.02,.42,q.y));c=mix(c,vec3(.018,.050,.056),smoothstep(.30,.95,q.y));
 // 향기의 띠
 for(int i=0;i<4;i++){float f=float(i),x=q.x,Y=.10+.17*f+.10*sin(x*2.1+uT*.13+f*2.1)+.045*sin(x*5.3-uT*.19+f*1.3),W=.035+.060*vn(vec2(x*1.8-uT*.07,f*5.)),k=(q.y-Y)/W;if(abs(k)>2.6)continue;float s=vn(vec2(x*2.2-uT*.16+k*.25,k*3.+f*11.))*.65+vn(vec2(x*5.-uT*.24,k*8.+f*7.))*.35;c+=mix(mix(vec3(.80,.22,.36),vec3(.92,.50,.20),h1(f+2.)),vec3(.42,.25,.72),h1(f*3.+1.))*exp(-k*k*.9)*smoothstep(.22,.78,s)*.50;}
 // 달 자리에 핀 꽃. 다섯 잎이 한쪽으로 겹쳐 감긴다. 봉오리로 와서 피고, 한 잎씩 떨어져 향기를 타고 간다
 float Z=.235*mix(.42,1.,op),r=length(e)/Z,a;c+=vec3(.9,.45,.40)*.22*exp(-max(0.,r-.8)*2.2)*(1.-.6*sh);if(r<1.25||sh>0.){vec3 b=c;for(int i=4;i>=0;i--){float f=float(i),t=max(0.,sh*2.0-.22*mod(f*2.,5.)),n=t*(1.2+f*.35);t*=t;vec2 v=e-t*vec2(.62+.12*f,.10*sin(f*2.+t*5.)-.05*f);if(sh>0.){float A=(f*.2+.06)*6.28318;vec2 o=vec2(cos(A),sin(A))*Z*.5*min(1.,t*9.);v+=-o;v=mat2(cos(n),sin(n),-sin(n),cos(n))*v;v+=o;}r=length(v)/Z;if(r>1.25)continue;a=atan(v.y,v.x)/6.28318+.02*sin(uT*.3)+(1.-op)*.35*(1.-r);float p=fract(a-r*.13-f*.2+.5)-.5,x=p/mix(.215,.155,op),m=.98*sqrt(max(0.,1.-pow(abs(x),2.6))),k=r-m*(.94+.06*cos(x*3.));float w=fwidth(r)+.004;b*=1.-.36*exp(-max(0.,k)*20.)*step(abs(x),1.3);
   vec3 P=mix(vec3(.92,.56,.10),vec3(.86,.72,.66),smoothstep(.10,.55,r));P=mix(P,vec3(.80,.34,.42),smoothstep(.52,1.0,r+.25*x*x));P*=(.58+.34*smoothstep(-1.,1.,x))*(.93+.07*sin(x*26.+r*4.));b=mix(b,P,smoothstep(w,-w,k)*step(abs(x),1.));}c=b;}
 return c;}
/** 돌이 된 파도: 하루가 몇 초에 지나고 별이 줄을 그으며 돈다. 새파란 사막 하늘 아래, 모래가 굳어 물결 그대로 돌이 되었다 */
vec3 xStone(vec3 d,float az){vec2 q=vec2(az-uLook.z,d.y),e=q-SM*vec2(1.,1.25)-(uHour<.5?vec2(-.42,-.48)*smoothstep(0.,.36,uHour):vec2(.42,-.48)*(1.-smoothstep(.70,1.,uHour)));float y=q.y,r=length(e);vec3 c=mix(vec3(.72,.70,.66),vec3(.20,.46,.80),smoothstep(0.,.22,y));c=mix(c,vec3(.030,.140,.46),smoothstep(.14,.80,y));c+=vec3(1.,.82,.52)*(.34*exp(-r*5.)+.6*smoothstep(.060,.040,r));float wi=smoothstep(.52,.78,fbm(vec3(q.x*1.3+uT*.004+uHour*1.5,y*13.,3.)));c=mix(c,vec3(.86,.86,.86),wi*.45);
 if(uHour>0.&&uHour<1.){vec2 k=dusk();vec3 g=mix(vec3(1.,.46,.16),vec3(.52,.20,.32),smoothstep(0.,.26,y));g=mix(g,vec3(.10,.10,.30),smoothstep(.18,.62,y));c=mix(c,g+vec3(1.,.45,.12)*.5*exp(-r*4.5)+vec3(1.,.55,.22)*wi*.35,k.x);
  if(k.y>0.){vec2 P=q-vec2(-.20,.44);float R=length(P),ri=floor(R*62.),A=atan(P.y,P.x)/6.28318,h=h1(ri+2.),n=0.;vec3 S=mix(vec3(.10,.085,.12),vec3(.012,.018,.060),smoothstep(0.,.42,y));for(int j=0;j<2;j++){float f=float(j),N=2.+floor(3.*h1(ri+f*31.)),x=fract(A*N+h1(ri*3.+f*7.)-uHour*N*.55),L=min(.92,(uHour-.24)*2.2)*(.35+.55*h1(ri+f*13.));n+=step(.34,h1(ri*1.7+f*5.))*smoothstep(0.,.03,x)*smoothstep(L,L-.05,x)*smoothstep(.42,.18,abs(fract(R*62.)-.5))*(.35+.65*h1(ri+f*3.));}S+=mix(vec3(.62,.75,1.),vec3(1.,.80,.56),h)*n*.62*smoothstep(.02,.14,y);c=mix(c,S,k.y);}}
 for(int i=0;i<4;i++){float f=float(i),x=az*(1.9+.8*f)+f*2.7,h=(.17-.040*f)*(.35+.9*pow(.5+.5*sin(x+.7*sin(x*.6+f)),1.6))-.050*f,k=y-h;if(k<.004){vec3 g=bands((h-y)*(30.-3.*f)+2.2*sin(az*(3.+f)+f*2.)+f*3.)*(.62+.55*smoothstep(.10,.0,h-y));c=mix(c,hour(mix(vec3(.72,.52,.42),g,.50+.16*f)),smoothstep(.0014,-.0014,k));}}return c;}
/** 자석: 두 극이 서로 자리를 맞바꾸고 쇳가루가 따라 돈다 */
vec3 xPull(vec3 d,float az){float W=3.14159*smoothstep(4.36,4.74,uDay);vec2 q=vec2(az-uLook.z,d.y),O=vec2(.36*cos(W),.17*sin(W)),n=SM-O-vec2(0.,.02),s=SM+O-vec2(0.,.02),a=q-n,b=q-s;float ra=length(a),rb=length(b);vec3 c=mix(vec3(.27,.275,.30),vec3(.080,.085,.105),smoothstep(-.02,.75,q.y));
 // 두 극 사이에 늘어선 쇳가루
 float ps=(atan(a.y,a.x)-atan(b.y,b.x))/6.28318,ph=log(ra/rb),x=ps*46.,i=floor(x),w=fwidth(x),l=abs(fract(x)-.5),gr=vn(vec2(ph*17.+h1(mod(i,46.))*40.,mod(i,46.)*3.)),L=smoothstep(.40,.12,l+.22*(1.-gr))*smoothstep(.22,.55,gr)*smoothstep(1.1,.35,w);
 c=mix(c,mix(vec3(.028,.030,.038),vec3(.50,.52,.56),step(.86,gr)*.7),L*.82*smoothstep(-.02,.10,q.y));c+=vec3(.85,.10,.05)*.40*exp(-ra*5.5)+vec3(.06,.22,.85)*.45*exp(-rb*5.5);
 for(int j=0;j<2;j++){vec2 e=j==0?a:b;float r=length(e)/.105;if(r<1.){float z=sqrt(1.-r*r);vec3 N=vec3(e/.105,z),A=j==0?vec3(.62,.050,.035):vec3(.035,.12,.52);float h=dot(N,normalize(vec3(j==0?.6:-.6,.55,.6)));vec3 g=A*(.16+.75*max(0.,h))+vec3(.9,.92,1.)*.55*pow(max(0.,h),26.)+mix(A,vec3(.5),.4)*.55*pow(1.-z,2.5);c=mix(c,g,smoothstep(1.,.97,r));}}
 return c;}
vec3 xFloat(vec3 d,float az){vec2 q=vec2(az-uLook.z,d.y),e=q-SM;float r=length(e),A=atan(e.y,e.x)/6.28318,k=-1.,w=0.;
 // 끝: 물 위로 나온다. 가운데에서 노을 바다가 열린다
 if(uReal.w>=1.)return coast(5,q);if(uReal.w>0.){w=.020+.05*(1.-uReal.w);k=2.3*pow(uReal.w,1.5)*(1.-.40*fract(A+uReal.w*1.2+.1))-r;if(k>w)return coast(5,q)*(1.-.45*exp(-(k-w)*10.));if(k>0.)return lipCol(1.-k/w,A);}
 vec3 c=mix(vec3(.20,.18,.33),vec3(.022,.028,.090),smoothstep(-.03,.46,q.y));c+=stars(d,36.,.20,.09)*.75;
 // 은하도 감긴다
 vec2 g=mat2(.94,.34,-.34,.94)*e*vec2(1.,1.75);float R=length(g)+.004,B=atan(g.y,g.x)/6.28318,f=fract(2.*(B-log(R)*.52)+uT*.012),arm=exp(-pow((f-.5)*3.4,2.)),u=vn(g*26.+3.)*.55+vn(g*61.)*.45;c+=(mix(vec3(1.,.78,.56),mix(vec3(.45,.55,1.),vec3(.95,.45,.62),smoothstep(.45,.75,vn(g*9.+5.))),smoothstep(.02,.24,R))*arm*(.30+.85*u)*exp(-R*4.6)+vec3(1.,.80,.60)*.62*exp(-R*R*480.)+vec3(.9,.7,.6)*.22*exp(-R*9.));
 if(k>-.5&&uReal.w>0.)c*=1.-.55*exp(k*9.);return c;}
`;
// 한 바퀴 감기: 새 하늘이 바깥에서 감겨 들며 지금 하늘을 가운데 구멍만큼만 남긴다. sky1은 한 자리에서만 부른다
const COIL = `vec3 coil(vec3 d,float az){int i=uSky.x;vec3 m=vec3(1.);if(uP>=1.)i=uSky.y;else if(uP>0.){vec2 e=vec2(mod(az-uLook.z+3.14159,6.28318)-3.14159,d.y)-SM;float z=uP*uP*(3.-2.*uP),k=coilK(e,z),w=.012+.07*(1.-z);if(k<0.)m*=1.-.62*exp(k*11.);else if(k<w)return lipCol(k/w,atan(e.y,e.x)/6.28318);else{i=uSky.y;m*=1.-.55*exp(-(k-w)*9.);}}return sky1(i,d,az)*m;}
`;

const TAIL = `
// 0 소실점에서 고리로 열림(z축) · 1 기운 블라인드 · 2 조각 · 3 번짐 · 4 가로 칼날. 돌려주는 값: 얼마나 열렸나, 테두리 빛
vec2 cut(int m,vec3 d,float az,float p){if(p<=0.)return vec2(0.);if(p>=1.)return vec2(1.,0.);float a,e;
  if(m==5)return vec2(step(.5,p),0.);if(m==9)return vec2(1.,0.);if(m==0){a=acos(clamp(dot(d,uVP),-1.,1.))/3.1416;float ed=p*p*1.35;a+=.055*sign(sin(a*(70.-40.*p)-uT*9.))*(1.-p);e=ed-a;}
  // 6 큰 굽이: 길이 도는 쪽 모퉁이에서 새 하늘이 나타나 반대쪽으로 쓸고 지나간다
  else if(m==6){float E=uSweep.x+uSweep.y*(1.-2.*p);e=uSweep.y*(az-E)+(d.y-.3)*.55+.34*(fbm(vec3(d.y*5.,az*1.3,uT*.10))-.5)+.05*(h1(floor(d.y*26.))-.5);e*=.7;}
  // 7 붓질: 옆으로 누운 붓 자국이 도는 쪽부터 한 획씩 그어지며 하늘을 덮는다
  else if(m==7){float ro=floor(d.y*30.+.25*sin(az*4.)),X=az*1.7*uSweep.y+h1(ro)*7.,cx=floor(X),fx=fract(X),wait=(uSweep.x*uSweep.y+1.-az*uSweep.y)*.30+.35*h2(vec2(cx,ro));e=(p*2.1-wait)*1.6-(1.-fx)-.16*vn(vec2(az*3.,d.y*420.));e*=.35;e+=max(0.,p-.9)*9.;}
  // 8 물감 소용돌이: 별을 가운데 두고 세 갈래 팔이 감기며 넓어진다
  else if(m==8){vec2 q=vec2(az-uLook.z+.36,d.y-.44);float r=length(q)+.02,f=fract(atan(q.y,q.x)/6.28318*3.+log(r)*1.15+p*1.3);e=(p*1.75-.12-abs(f-.5)*1.8-.30*min(r,1.4)+.10*(vn(vec2(f*40.,r*9.))-.5))*.55;}
  else if(m==1){float L=az*.86-d.y*.78,k=floor(L*4.5),w=abs(fract(L*4.5)-.5)*2.;e=(p*1.9-h1(k)*.8)-w;e*=.12;}
  else if(m==2){vec2 q=vec2(az*2.6,d.y*4.),c=floor(q);float b=9.;vec2 id=c;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 k=c+vec2(x,y);float r=length(q-k-h22(k));if(r<b){b=r;id=k;}}e=(p*1.9-h2(id)*.9-b*.9)*.12;}
  else if(m==3){e=(p*1.25-.12-fbm(vec3(az*1.7,d.y*3.4-p,uT*.08)))*.25+max(0.,p-.8);}
  else{float k=floor(d.y*15.),s=h1(k)>.5?1.:-1.;e=(p*2.2-h1(k+3.)*.9)*3.4-(az*s+3.2);e*=.12;e+=max(0.,p-.9);}
  return vec2(smoothstep(-.0015,.0015,e),exp(-abs(e)*70.));}
vec3 skyAll(vec3 d){float az=atan(d.x,-d.z);vec2 k=cut(uCut.x,d,az,uP);vec3 c=k.x<.5?sky1(uSky.x,d,az):sky1(uSky.y,d,az);
  if(uCut.x==5&&uP>0.&&uP<1.)c=mix(sky1(uSky.x,d,az),sky1(uSky.y,d,az),uP*uP*(3.-2.*uP));   // 5 천천히 번갈기
  return c+vec3(.75,.92,1.)*k.y*1.5;}
`;
/** 스테이지 k의 하늘 셰이더. 막의 sky 번호는 아래 목록의 차례다 */
const SETS = [[HILL, ["sStar", "sSlit", "sRush", "sHeat", "sMoon", "sDawn", "sSea", "sSpace", "sFlash"]], [VEGAS, ["sStrip", "sMeteor", "sWind", "sHurricane", "sShow", "sFire"]], [SEOUL, ["sDusk", "sSleepy", "sOdd", "sTank", "sPuddle", "sRabbit"]], [DAWN, ["sPre", "sWood", "sMist", "sRise", "sCoast", "sLeaf", "sPeak", "sReed"]], [CANVAS, ["sHaze", "sRhone", "sCypress", "sDance", "sSwirl", "sField"]], [STORM, ["sHill", "sHill", "sMars", "sToy", "sToy", "sClear"]], [SALT, ["sPark", "sDeep", "sPolar", "sPolar", "sPolar", "sPolar"]], [PAPER, ["pCity", "yInk", "yFire", "ySlot", "yGlass", "yDesk"]], [CLOCK, ["wBed", "wWool", "wTea", "wKeys", "wCity", "wSeed"]], [SHELL, ["xWave", "xDeep", "xScent", "xStone", "xPull", "xFloat"]], [SEED, ["zRoot", "zSoil", "zDew", "zLeaf", "zRing", "zFrost"]], [WIND, ["vA", "vB", "vC", "vD", "vE", "vF"]], [HIDES, ["hA", "hB", "hC", "hD", "hE", "hF"]], [TINY, ["kA", "kB", "kC", "kD", "kE", "kF"]], [CHOCOS, ["cA", "cB", "cC", "cD", "cE", "cF"]], [HOTELS, ["gA", "gB", "gC", "gD", "gE", "gF"]]];
/** 스테이지만의 하늘 전환: [부르는 줄, 그 함수] */
const BLEND = `
// 물감 하늘의 전환: 경계에 빛을 두르지 않고, 맞닿은 데서 두 하늘이 젖은 물감처럼 섞인다. sky1은 한 자리에서만 부른다
vec3 wet(vec3 d,float az){vec2 k=cut(uCut.x,d,az,uP);float w=.5*smoothstep(.25,1.,k.y);if(k.x>.5)w=1.-w;if(uCut.x==5)w=uP*uP*(3.-2.*uP);vec3 o=vec3(0.);for(int i=0;i<2;i++){float g=i==0?1.-w:w;if(g>.002)o+=g*sky1(i==0?uSky.x:uSky.y,d,az);}return o;}
`;
const TORN = `
  // 비집고 들어오는 하늘: 비스듬한 띠 모양으로 딴 하늘이 보였다가 닫힌다
  if(uTear>0.){float L=az*.8+d.y*.62,w=-9.,o=.24*uTear;for(int i=0;i<3;i++){float f=float(i);w=max(w,o*(f==1.?1.:.38)-abs(L-(f-1.)*.72+.05*sin(uT*.6+f)-.12));}if(w>0.)c=sky1(uSky.z,d,az);k.y=max(k.y,o>.01?.8*exp(-abs(w)*320.)+.10*exp(-abs(w)*40.):0.);}
`;
const OVER = { 4: ["return wet(d,atan(d.x,-d.z));", BLEND], 5: ["if(uCut.x==10&&uP>0.&&uP<1.)return clouds(d,atan(d.x,-d.z));", ""], 7: ["return turn(d,atan(d.x,-d.z));", TURN], 8: ["return hole(d,atan(d.x,-d.z));", HOLES], 9: ["return coil(d,atan(d.x,-d.z));", COIL], 10: ["return grow(d,atan(d.x,-d.z));", GROW], 11: ["return gust(d,atan(d.x,-d.z));", GUST], 12: ["return seek(d,atan(d.x,-d.z));", SEEK], 13: ["return shrink(d,atan(d.x,-d.z));", SHRINK], 14: ["return melt(d,atan(d.x,-d.z));", MELT], 15: ["return stay(d,atan(d.x,-d.z));", STAY] };
export const skyGLSL = (k) => HEAD + SETS[k][0] + `vec3 sky1(int i,vec3 d,float az){${SETS[k][1].map((f, i, all) => (i < all.length - 1 ? `if(i==${i})` : "") + `return ${f}(d,az);`).join("")}}\n` + (OVER[k] ? TAIL.replace("vec3 skyAll(vec3 d){", OVER[k][1] + "vec3 skyAll(vec3 d){" + OVER[k][0]) : k === 1 || k === 2 ? TAIL.replace("  return c+vec3(.75", TORN + "  return c+vec3(.75") : TAIL);
