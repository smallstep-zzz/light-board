// 하늘들과, 하늘에서 하늘로 넘어가는 다섯 가지 모양. 모두 방향 하나로 색을 낸다.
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
uniform float uT; uniform vec3 uVP; uniform ivec3 uSky; uniform ivec2 uCut; uniform float uP, uTear, uBolt, uBeat;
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
  float cx=.20+.05*sin(uT*.4)-y*.30-.07*sin(y*6.+uT*.6),w=.034+.13*y+1.15*pow(y,3.);vec2 q=vec2(az-.04,(y-.60)*1.5);float r=length(q),th=atan(q.y,q.x);vec3 s=vec3(cos(th+uT*.22-r*2.6),sin(th+uT*.22-r*2.6),0.)*r*3.2;float n=fbm(s+vec3(0.,0.,uT*.05)),e=fbm(s*2.3+n*1.6);float deck=smoothstep(.14,.44,y);
  c=mix(c,mix(vec3(.16,.035,.015),vec3(.98,.42,.17),smoothstep(.28,.74,n*.7+e*.4)),deck*.85);c+=vec3(1.,.72,.50)*pow(e,4.)*2.6*deck*(.7+1.6*uBolt);
  float x=(az-cx)/w,tw=fbm(vec3(x*1.4+uT*1.3,y*13.-x*2.2+uT*1.7,uT*.3));float body=smoothstep(1.12,.82,abs(x)+(tw-.5)*.5)*step(-.01,d.y);vec3 f=mix(vec3(.10,.018,.008),vec3(.74,.24,.07),smoothstep(.32,.82,tw));f+=vec3(1.,.80,.66)*exp(-pow((x+.74)*3.6,2.))*(1.2+.6*tw);float sk=exp(-pow((az-cx)*8.,2.))*smoothstep(.10,.0,y);c=mix(c,vec3(.30,.09,.03)*(.5+fbm(vec3(az*16.-uT*2.,y*30.,uT))*1.4),sk*.9);c=mix(c,f,body*smoothstep(.75,.40,y));
  c+=vec3(1.,.86,.78)*(exp(-pow((az+.25)*4.5,2.)-pow((y-.03)*10.,2.))*.7+.22*exp(-abs(y-.02)*18.)*(.3+vn(vec2(az*4.,2.))));float g=az+.62+.10*(vn(vec2(y*13.,floor(uT*.7)))-.5)*2.+.05*(vn(vec2(y*40.,floor(uT*.7)+4.))-.5);c+=vec3(1.,.9,.95)*(smoothstep(.007,.0,abs(g))*4.+.35*exp(-abs(g)*16.))*uBolt*step(.0,y)*step(y,.55);return c*vec3(.96,.68,.44)+vec3(.8,.5,.4)*uBolt*.28;}
vec3 sShow(vec3 d,float az){float y=d.y,op=.30+.16*sin(uT*.21);vec3 c=nightBase(d,vec3(.05,.05,.24),vec3(.006,.008,.05));c+=stars(d,30.,.22,.12);c+=AMB*.5*exp(-abs(y)*9.);float sw=abs(az)-op-.42*pow(max(0.,y),1.5)-.07*sin(y*7.+uT*.5);float fold=sin(sw*46.+sin(y*3.+uT*.7)*1.6+vn(vec2(sw*7.,1.))*4.);vec3 v=mix(vec3(.10,.002,.018),vec3(.95,.025,.06),pow(.5+.5*fold,1.7));v+=vec3(1.,.35,.28)*pow(max(0.,fold),14.)*.55;float hem=smoothstep(.10,.07,abs(y-.10-.012*fold));v=mix(v,vec3(1.,.55,.08)*(.5+.6*vn(vec2(sw*120.,y*18.))),hem*.85);v*=.38+.85*smoothstep(1.,.05,y);c=mix(c,v,smoothstep(0.,.012,sw));
  float val=y-.60-.07*abs(sin(az*3.6));vec3 vv=mix(vec3(.12,.002,.02),vec3(.9,.03,.07),.5+.5*sin((y+abs(sin(az*3.6))*.25)*62.));vv=mix(vv,vec3(1.,.6,.10)*1.1,smoothstep(.03,.015,abs(val-.015)));c=mix(c,vv,smoothstep(0.,.006,val));
  for(int i=0;i<4;i++){float f=float(i),b=(f-1.5)*.62;vec2 q=vec2(az-b,1.02-y);float x=abs(q.x/max(.05,q.y)-.45*sin(uT*.5+f*1.7));c+=(i%2==0?vec3(1.,.85,.6):ICE)*smoothstep(.20,.0,x)*exp(-q.y*1.5)*.34;}return c;}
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

const TAIL = `
// 0 소실점에서 고리로 열림(z축) · 1 기운 블라인드 · 2 조각 · 3 번짐 · 4 가로 칼날. 돌려주는 값: 얼마나 열렸나, 테두리 빛
vec2 cut(int m,vec3 d,float az,float p){if(p<=0.)return vec2(0.);if(p>=1.)return vec2(1.,0.);float a,e;
  if(m==5)return vec2(step(.5,p),0.);if(m==0){a=acos(clamp(dot(d,uVP),-1.,1.))/3.1416;float ed=p*p*1.35;a+=.055*sign(sin(a*(70.-40.*p)-uT*9.))*(1.-p);e=ed-a;}
  else if(m==1){float L=az*.86-d.y*.78,k=floor(L*4.5),w=abs(fract(L*4.5)-.5)*2.;e=(p*1.9-h1(k)*.8)-w;e*=.12;}
  else if(m==2){vec2 q=vec2(az*2.6,d.y*4.),c=floor(q);float b=9.;vec2 id=c;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 k=c+vec2(x,y);float r=length(q-k-h22(k));if(r<b){b=r;id=k;}}e=(p*1.9-h2(id)*.9-b*.9)*.12;}
  else if(m==3){e=(p*1.25-.12-fbm(vec3(az*1.7,d.y*3.4-p,uT*.08)))*.25+max(0.,p-.8);}
  else{float k=floor(d.y*15.),s=h1(k)>.5?1.:-1.;e=(p*2.2-h1(k+3.)*.9)*3.4-(az*s+3.2);e*=.12;e+=max(0.,p-.9);}
  return vec2(smoothstep(-.0015,.0015,e),exp(-abs(e)*70.));}
vec3 skyAll(vec3 d){float az=atan(d.x,-d.z);vec2 k=cut(uCut.x,d,az,uP);vec3 c=k.x<.5?sky1(uSky.x,d,az):sky1(uSky.y,d,az);
  if(uCut.x==5&&uP>0.&&uP<1.)c=mix(sky1(uSky.x,d,az),sky1(uSky.y,d,az),uP*uP*(3.-2.*uP));   // 5 천천히 번갈기
  // 어긋난 하늘: 비스듬한 띠 모양으로 딴 하늘이 비집고 들어온다
  if(uTear>0.){float L=az*.8+d.y*.62,w=-9.;float o=.24*uTear;for(int i=0;i<3;i++){float f=float(i);float b=o*(f==1.?1.:.38)-abs(L-(f-1.)*.72+.05*sin(uT*.6+f)-.12);w=max(w,b);}vec2 t=uCut.y==9?cut(0,d,az,uTear*.98):vec2(smoothstep(-.001,.001,w),o>.01?.8*exp(-abs(w)*320.)+.10*exp(-abs(w)*40.):0.);if(t.x>.5)c=sky1(uSky.z,d,az);k.y=max(k.y,t.y);}
  return c+vec3(.75,.92,1.)*k.y*1.5;}
`;
/** 스테이지 k의 하늘 셰이더. 막의 sky 번호는 아래 목록의 차례다 */
const SETS = [[HILL, ["sStar", "sSlit", "sRush", "sHeat", "sMoon", "sDawn", "sSea", "sSpace", "sFlash"]], [VEGAS, ["sStrip", "sMeteor", "sWind", "sHurricane", "sShow", "sFire"]], [SEOUL, ["sDusk", "sSleepy", "sOdd", "sTank", "sPuddle", "sRabbit"]], [DAWN, ["sPre", "sWood", "sMist", "sRise", "sCoast", "sLeaf", "sPeak", "sReed"]]];
export const skyGLSL = (k) => HEAD + SETS[k][0] + `vec3 sky1(int i,vec3 d,float az){${SETS[k][1].map((f, i, all) => (i < all.length - 1 ? `if(i==${i})` : "") + `return ${f}(d,az);`).join("")}}\n` + TAIL;
