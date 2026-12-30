// 씨앗 하나의 하늘: 막마다 작은 것 하나가 자라 하늘을 채운다. 까닭은 design.md의 기획표에 있다
// 뿌리(내려와 하늘을 엮는다) → 땅속의 실(씨앗에서 뻗는 그물) → 이슬(부풀어 뒤집힌 세상을 담는다) → 잎(몇 초에 단풍이 든다) → 나이테(한 겹씩 늘어난다) → 서리(유리를 덮다 입김에 녹는다)
export const SEED = `
uniform vec4 uReal;uniform float uDay;const vec2 SM=vec2(0.,.27);
/** 빙글빙글 도는 날개 달린 씨앗: 색과 덮는 정도 */
vec4 wing(vec2 p,float z){p/=z;float a=.5*sin(uT*2.1),c=cos(a),s=sin(a);p=mat2(c,s,-s,c)*p;float f=cos(uT*13.);p.x/=(abs(f)<.18?.18:f);if(abs(p.x)>1.7||abs(p.y)>.8)return vec4(0.);
 float nut=length((p+vec2(.62,0.))*vec2(1.,1.35))-.24,x=clamp((p.x+.5)/1.7,0.,1.),w=.40*pow(x,.6)*pow(1.-x,.35),fl=max(abs(p.y-.16*x)-w,-(p.x+.5)),v=smoothstep(.35,.0,abs(fract((p.y-.16*x)*9.-p.x*2.)-.5));
 vec3 k=mix(vec3(.72,.46,.18),vec3(.95,.76,.42),x)*(.8+.25*v);if(nut<fl)k=vec3(.30,.16,.06);return vec4(k,smoothstep(.03,-.02,min(nut,fl)));}
/** 갈라진 그물눈: x 가장자리까지의 거리, y 칸의 번호 */
vec2 mesh(vec2 p){vec2 n=floor(p),f=fract(p),mg,mr;float md=9.;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 g=vec2(i,j),r=g+h22(n+g)-f;float d=dot(r,r);if(d<md){md=d;mr=r;mg=g;}}float e=9.;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 g=mg+vec2(i,j),r=g+h22(n+g)-f;if(dot(mr-r,mr-r)>1e-5)e=min(e,dot(.5*(mr+r),normalize(r-mr)));}return vec2(e,h2(n+mg+3.));}

/** 산비탈의 굴곡: x는 가로, y는 능선에서 내려온 깊이. 물길이 능선에서 갈라져 내려온다 */
float rz(float x){return 1.-abs(2.*x-1.);}
float slope(vec2 p){p.x+=.55*vn(p*vec2(.9,.7)+3.)+.25*p.y;float a=rz(vn(vec2(p.x,p.y*.38))),b=rz(vn(vec2(p.x*2.6-p.y*.7,p.y*.95)+7.));return a*.62+b*.30*(.4+a)+.12*vn(p*vec2(6.1,3.2));}
/** 겹겹의 숲 산. 가까운 것부터 보고, 다 가려지면 그친다 */
vec3 hills(vec3 c,vec2 q,vec2 sun){if(q.y>.50||q.y<-.30)return c;float left=1.;vec3 o=vec3(0.);for(int i=2;i>=0;i--){float f=float(i),x=q.x*(1.9+f*.9)+f*7.3,h=(.120-.022*f)*(.35+1.15*vn(vec2(x,f)))+(.075-.010*f)*pow(rz(vn(vec2(x*1.9,f+3.))),1.4)+.022*rz(vn(vec2(x*5.3,f+5.)))+.0035*(1.+f)*vn(vec2(q.x*(150.-22.*f),f))+.26*(.35+.25*f)*smoothstep(.15,1.05,abs(q.x))-.012*f,k=smoothstep(-.0016,.0016,h-q.y);if(k<=0.)continue;
  float z=(h-q.y),K=9.-1.1*f,sd=sign(sun.x-q.x)*smoothstep(0.,.12,abs(sun.x-q.x));vec2 p=vec2(q.x,z)*K+f*13.;float r=slope(p),li=clamp(.42+2.6*(r-slope(p+vec2(.16*sd,-.12))),0.,1.);
  /* 나무 우듬지: 위쪽이 밝고 아래가 그늘진 작은 덩어리 */
  vec2 u=q*vec2(88.,100.)*(1.6-.28*f);float tl=i==0?.5:clamp(.5+1.5*(vn(u)-vn(u+vec2(.40*sd,.45))),0.,1.);
  vec3 g=mix(vec3(.030,.058,.022),vec3(.20,.215,.070),li*(.55+.45*r))*(.55+.9*mix(.5,tl,.35+.16*f));g=mix(g,vec3(.23,.20,.14)*(.5+li),.55*smoothstep(.80,.92,r)*smoothstep(.10,.02,z)*step(f,1.5));
  float hz=clamp(.78-.27*f+1.3*z*(.75-.10*f),0.,.90);vec3 a=mix(vec3(.47,.52,.42),vec3(.86,.66,.36),exp(-length(q-sun)*3.2));o+=left*k*mix(g,a,hz);left*=1.-k;if(left<.01)break;}return o+c*left;}

/** 타프롬의 비 갠 새벽. 뿌리가 위에서 내려와 하늘을 엮는다 */
vec3 zRoot(vec3 d,float az){vec2 q=vec2(az-uLook.z,d.y),e=q-vec2(.10,.25);float r=length(e),g=smoothstep(.26,.96,uDay),op=mix(.74,.30,smoothstep(.10,.70,uDay));
 vec3 c=mix(vec3(.74,.62,.38),vec3(.40,.54,.52),smoothstep(0.,.62,q.y));c+=vec3(.46,.30,.10)*exp(-r*2.8);
 float lf=vn(q*46.+.25*sin(uT*.8+q.yx*7.))*.55+vn(q*131.)*.45,k=r*.92+.55*(fbm(vec3(q*2.8,2.))-.5)+.20*(vn(q*15.)-.5)+.12*(lf-.5)-op;
 if(k<.016){c=hills(c,q,vec2(.10,.25));
 vec2 sr=q-vec2(.24,.95);float ra=atan(sr.x,-sr.y),ry=smoothstep(.42,.85,vn(vec2(ra*7.,uT*.05)))*(.55+.45*vn(vec2(ra*19.+4.,uT*.07)));c+=vec3(.62,.46,.20)*ry*.42*smoothstep(.0,.5,length(sr))*smoothstep(1.35,.5,length(sr));}
 // 머리 위의 잎. 햇빛이 드는 가장자리는 비쳐서 연두다
 if(k>-.02){float cv=smoothstep(-.006,.016,k);vec3 l=vec3(.012,.030,.012)+vec3(.20,.26,.055)*exp(-max(0.,k)*7.5)*(.05+1.35*lf*lf*1.5)+vec3(.040,.085,.025)*lf*exp(-k*1.6);l+=vec3(.72,.66,.34)*smoothstep(.72,.92,vn(q*83.+3.))*exp(-k*4.5)*.45;c=mix(c,l,cv);}
 float T=(uDay-.055)/.27;if(T>0.&&T<1.){vec4 s=wing(q-vec2(.13*sin(T*8.),mix(.60,-.05,T)),.050);c=mix(c,s.rgb,s.a);}
 return c;}

/** 땅속: 씨앗 하나에서 빛나는 실이 뻗어 별자리처럼 이어진다. 신호가 실을 타고 퍼진다 */
vec3 zSoil(vec3 d,float az){vec2 q=vec2(az-uLook.z,d.y),e=q-SM*vec2(1.,1.08);float r=length(e),y=q.y*6.+1.1*vn(q*1.9)+.30*vn(q*8.),b=floor(y),f=fract(y),gr=vn(q*75.)*.55+vn(q*170.)*.45;
 vec3 A=mix(vec3(.040,.022,.013),vec3(.105,.056,.028),h1(b+3.)),B=mix(vec3(.040,.022,.013),vec3(.105,.056,.028),h1(b+4.)),c=mix(A,B,smoothstep(.70,1.,f))*(.45+1.0*gr);
 vec2 pc=q*vec2(9.,11.),pi=floor(pc);float ph=h2(pi+3.),pr=length((fract(pc)-.3-.4*h22(pi))*vec2(1.,1.5+ph));if(ph>.55){float R=.08+.16*fract(ph*17.);c=mix(c,mix(vec3(.13,.115,.10),vec3(.20,.13,.080),fract(ph*31.))*(.40+.9*smoothstep(R,-R,(fract(pc)-.3-.4*h22(pi)).y*-1.))*(.7+.5*gr),smoothstep(R,R-.02,pr));}
 float g=max(0.,uDay-1.06),R=.05+g*g*3.4+g*.6,on=smoothstep(R,R-.22,r);
 if(on>0.){vec2 w=q+.050*vec2(vn(q*7.),vn(q*7.+9.))+.018*vec2(vn(q*23.),vn(q*23.+5.)),m=mesh(w*4.2),n=mesh(w*11.+7.);float pu=pow(.5+.5*sin(r*8.5-uT*3.4+m.y*1.2),7.),tk=.5+.5*vn(q*11.),fw=fwidth(q.y)*4.2;
  float a=smoothstep(.030*tk+fw,.006,m.x),h=exp(-m.x*11.),a2=smoothstep(.055*tk+fw*2.6,.01,n.x)*step(.30,n.y),nd=smoothstep(.10,.0,m.x+n.x);vec3 C=mix(vec3(1.,.62,.22),vec3(.42,.92,.66),smoothstep(.15,.95,r+.3*vn(q*2.)));
  c+=on*(C*(a*(.24+1.0*pu)+h*(.045+.20*pu)+a2*(.055+.20*pu))+vec3(1.,.90,.66)*nd*(.35+.9*pu));}
 // 씨앗: 부풀며 두근거린다
 float sz=.034*(1.+.9*smoothstep(1.02,1.7,uDay))*(1.+.05*sin(uT*3.4)),o=length(e*vec2(1.28,1.)+vec2(0.,.3*e.x*e.x/sz))/sz;c+=vec3(1.,.60,.20)*.40*exp(-max(0.,o-1.)*.8);if(o<1.05){float z=sqrt(max(0.,1.-o*o));vec3 s=mix(vec3(.42,.17,.05),vec3(1.,.66,.24),.25+.55*z+.25*sin(uT*3.4))*(.8+.25*vn(e*vec2(90.,20.)/sz*.034));c=mix(c,s,smoothstep(1.05,.96,o));}
 return c;}

/** 풀숲의 아침. 커다란 풀잎은 앞일수록 짙다 */
vec3 meadow(vec2 q){vec2 s=q-vec2(.34,.62);vec3 c=mix(vec3(.13,.24,.055),vec3(.44,.60,.24),smoothstep(-.05,.42,q.y));c=mix(c,vec3(.42,.66,.76),smoothstep(.36,.95,q.y));c+=vec3(.42,.36,.16)*exp(-length(s)*2.6);
 for(int i=0;i<2;i++){float f=float(i),K=5.-1.8*f;vec2 p=q*K+f*4.,n=floor(p);float h=h2(n+f*9.),R=.20+.24*fract(h*13.),r=length(fract(p)-.5-.1*(h22(n)-.5));c+=mix(vec3(.55,.72,.22),vec3(.95,.86,.48),fract(h*7.))*step(.52,h)*(.10+.09*smoothstep(R*.75,R,r))*smoothstep(R,R-.05,r);}
 for(int i=0;i<3;i++){float f=float(i),K=2.3+.9*(2.-f);for(int j=-1;j<=1;j++){float n=floor(q.x*K+f*.37)+float(j),h=h1(n*1.7+f*13.),k=h1(n+f*5.+2.),top=(.42+.62*k)*(1.-.16*(2.-f)),y=q.y/top;if(y>1.||y<-.3)continue;float x=q.x*K+f*.37-n-.2-.6*h-(h-.5)*2.2*y*y-.05*sin(uT*.9+n*2.)*y*y,w=(.10+.09*k)*pow(max(0.,1.-y),.55),u=x/max(w,.001);if(abs(u)<1.){float vv=.88+.12*sin(u*17.),lt=u*(h-.5)>0.?1.:.72;vec3 g=mix(vec3(.24,.42,.13),vec3(.080,.20,.030),f*.5)*lt*vv+vec3(.26,.30,.05)*smoothstep(.12,.0,abs(u))*.6;g*=.75+.6*smoothstep(0.,1.,y);c=mix(c,g,smoothstep(1.,.90,abs(u))*(.72+.14*f));}}}
 return c;}
/** 풀 끝의 이슬이 부풀며 뒤집힌 세상을 담는다 */
vec3 zDew(vec3 d,float az){vec2 q=vec2(az-uLook.z,d.y);float g=smoothstep(2.05,2.84,uDay),R=mix(.022,.30,g*g),sw=.018*sin(uT*1.3)*(1.-g);vec2 D=SM+vec2(sw,.10*(1.-g)),e=q-D;e.y-=.0;float yy=e.y/R,nk=1.+.55*smoothstep(.1,1.35,yy)*(1.-.45*g);vec2 n=vec2(e.x*nk,e.y/(yy>0.?1.12:1.))/R;float r=length(n),z=sqrt(max(0.,1.-r*r));bool in_=r<1.;
 vec2 p=in_?vec2(0.,.30)-n*(.55+.75*r*r)*vec2(1.1,.62)+vec2(0.,.06):q;vec3 c=meadow(p);
 // 이슬이 매달린 풀잎
 if(!in_){float tx=D.x+.004,ty=D.y+R*1.05,x=(q.x-tx),t=clamp(-x/1.25,0.,1.),Y=ty+.52*t-.62*t*t+.030*sin(uT*.7)*t,w=.085*pow(t,.55)*(1.-.35*t)+.002,u=(q.y-Y)/w;if(x<.004&&abs(u)<1.){vec3 l=mix(vec3(.10,.25,.030),vec3(.42,.58,.12),smoothstep(-1.,1.,u))*(.86+.14*sin(u*15.));l+=vec3(.35,.36,.10)*smoothstep(.10,.0,abs(u-.05));c=mix(c,l,smoothstep(1.,.93,abs(u)));}c*=1.-.35*exp(-max(0.,r-1.)*5.)*step(e.y,0.);}
 else{c=c*(1.06-.62*pow(r,7.))+vec3(.80,.90,.62)*.30*smoothstep(.55,.95,r)*smoothstep(.2,-.9,n.y);{float ha=atan(n.x,n.y);c+=vec3(.90,.95,.90)*.62*smoothstep(.055,.02,abs(r-.74))*smoothstep(.34,.20,abs(ha-.72));}c+=vec3(.55,.70,.75)*.28*smoothstep(.86,.98,r)*step(0.,n.y);c=mix(c,c*vec3(.55,.70,.45),smoothstep(.95,1.,r));}
 return c;}

/** 잎 한 장을 햇빛에 비춘 하늘. 잎맥에서 먼 데부터 단풍이 든다 */
vec3 zLeaf(vec3 d,float az){vec2 q=vec2(az-uLook.z,d.y),e=q-vec2(.16,.40);float r=length(e),F=smoothstep(3.20,3.68,uDay),x=q.x-.05*sin(q.y*2.6),s=x<0.?-1.:1.,a=abs(x),v=(q.y-a*.62+.11*a*a+(s>0.?.085:0.)+.02*sin(a*7.+s))*4.6,l=abs(fract(v)-.5),iv=floor(v);
 vec2 w=vec2(x,q.y)+.02*vec2(vn(q*9.),vn(q*9.+4.)),m=mesh(w*8.5),n=mesh(w*25.+3.);float fw=fwidth(q.y);
 float mid=smoothstep(.022*(1.15-.55*clamp(q.y,0.,1.))+fw,.012*(1.15-.55*clamp(q.y,0.,1.)),a),sec=smoothstep(.055*exp(-a*.9)+fw*4.6,.020*exp(-a*.9),.5-l)*0.+smoothstep(.052*exp(-a*.8)+fw*4.6,.022*exp(-a*.8),l),ter=smoothstep(.055+fw*8.5,.015,m.x),fin=smoothstep(.09+fw*25.,.03,n.x);
 float t=clamp(F*2.7-.75*vn(q*1.7+3.)-.45*m.y-.5*exp(-min(l*2.4,a*6.)*3.),0.,2.);vec3 K=mix(vec3(.155,.36,.030),vec3(.74,.47,.045),smoothstep(0.,1.,t));K=mix(K,vec3(.60,.155,.030),smoothstep(1.0,2.2,t));
 vec3 c=K*(.80+.28*m.y)*(.90+.20*n.y)*(1.-.20*smoothstep(.35,.0,l)*0.);c*=1.-.30*smoothstep(.30,.05,l)*(1.-sec)*.6;c=mix(c,K*1.32+vec3(.05,.06,.01),fin*.25);c=mix(c,K*1.42+vec3(.06,.07,.015),ter*.45);vec3 V=mix(vec3(.50,.66,.20),vec3(.88,.66,.30),smoothstep(.2,1.,F));c=mix(c,V*(.75+.25*vn(vec2(q.y*40.,a*40.))),max(sec*.82,mid));
 c*=.50+.62*exp(-r*1.25);c*=1.-.30*smoothstep(.72,.86,vn(q*29.+20.))*smoothstep(.5,.62,vn(q*2.1+8.))*F;
 // 볕을 등진 애벌레의 그림자가 잎을 갉으러 간다
 float T=(uDay-3.44)/.54;if(T>0.&&T<1.){float k=T*9.,st=floor(k),fr=fract(k),hx=mix(.78,-.05,(st+smoothstep(.0,.5,fr))/9.),tx=mix(.78,-.05,(st+smoothstep(.5,1.,fr)-1.)/9.)+.02,Y=.47-.10*T;float L=max(.03,tx-hx),u=(q.x-hx)/L,hump=max(0.,.215-L)*.95,by=Y+4.*u*(1.-u)*hump,th=.0185*(1.+.10*sin(u*34.));float D=u<0.?length(q-vec2(hx,Y))-th*1.15:u>1.?length(q-vec2(tx,Y))-th:(abs(q.y-by)-th)*inversesqrt(1.+pow(4.*(1.-2.*u)*hump/L,2.));c*=1.-.66*smoothstep(.007,-.004,D);c*=1.-.20*smoothstep(.05,.0,D);}
 return c;}

/** 나이테: 가운데서 한 겹씩 늘고, 음반처럼 천천히 돈다. 산불이 난 해가 검게 남았다 */
vec3 zRing(vec3 d,float az){vec2 q=vec2(az-uLook.z,d.y),e=q-SM*vec2(1.,1.05);float an=uT*.10,cs=cos(an),sn=sin(an),l=length(e)+1e-4;vec2 u=mat2(cs,sn,-sn,cs)*e/l;float r=l*(.86+.20*vn(u*1.6+5.)+.05*vn(u*5.+2.))+.012*vn(mat2(cs,sn,-sn,cs)*e*9.),t=clamp((uDay-4.0)/.86,0.,1.),R=.05+2.3*pow(t,1.25);
 vec3 c=vec3(.050,.026,.014)*(.6+.8*fbm(vec3(q*5.,2.)));
 float x=r*21.+2.2*vn(vec2(r*7.,3.)),i=floor(x),f=fract(x),fw=fwidth(x),h=h1(i+5.),tx=vn(vec2(atan(u.y,u.x)*60.,r*5.))*.5+vn(vec2(atan(u.y,u.x)*170.,r*9.))*.5;
 vec3 lo=mix(vec3(.60,.345,.135),vec3(.72,.45,.19),h),hi=mix(vec3(.30,.140,.052),vec3(.20,.085,.032),h),w=mix(lo,hi,pow(f,2.6)*smoothstep(1.,.95-fw,f));w=mix(w,mix(lo,hi,.32),smoothstep(.35,1.2,fw));w*=.80+.36*tx;w*=mix(1.,.72,smoothstep(.012,.0,abs(vn(u*7.+1.)-.5))*smoothstep(.05,.3,r));
 float fa=smoothstep(-.35,.45,u.x+.4*u.y),fk=(r-.60-.03*vn(u*9.))*22.,ch=exp(-fk*fk)*fa;w=mix(w,vec3(.018,.012,.010),clamp(ch*1.5,0.,1.));w+=vec3(1.,.28,.04)*smoothstep(.06,.0,abs(vn(vec2(atan(u.y,u.x)*44.,r*24.))-.5))*smoothstep(.45,.75,vn(vec2(atan(u.y,u.x)*7.,3.)))*ch*(.45+.25*sin(uT*3.+u.x*9.));w*=1.-.35*smoothstep(1.5,.0,fk)*step(0.,fk)*fa;
 // 음반의 결을 따라 도는 빛
 vec2 k=e/l;float sh=pow(abs(k.x*cos(uT*.45)+k.y*sin(uT*.45)),22.)+.6*pow(abs(k.x*cos(uT*.45+1.1)+k.y*sin(uT*.45+1.1)),40.);w+=vec3(1.,.74,.42)*sh*.20*(.5+f);w*=1.-.16*smoothstep(.1,1.4,l);w=mix(w,vec3(.14,.065,.028),smoothstep(.022,.012,r));
 float z=R-r;c=mix(c,w,smoothstep(0.,.006,z));c+=vec3(.55,.72,.26)*exp(-abs(z)*70.)*.75*(1.-t*.3);if(z<0.){float bk=smoothstep(-.13,-.02,z);c=mix(c,vec3(.115,.062,.032)*(.35+1.3*vn(vec2(atan(u.y,u.x)*34.,r*16.)))*(.5+.5*smoothstep(-.12,0.,z)),bk);}
 return c;}

/** 바오밥 거리의 저녁 */
vec3 zBao(vec2 q){float y=q.y;vec2 S=vec2(.16,.118),e=q-S;float r=length(e);vec3 c=mix(vec3(.98,.50,.17),vec3(.80,.28,.20),smoothstep(0.,.20,y));c=mix(c,vec3(.36,.17,.32),smoothstep(.14,.46,y));c=mix(c,vec3(.070,.085,.22),smoothstep(.40,.95,y));c+=vec3(1.,.50,.16)*.42*exp(-r*4.6);
 float cl=smoothstep(.52,.74,fbm(vec3(q.x*1.5+uT*.004,y*11.,8.)));c=mix(c,mix(vec3(1.,.44,.18),vec3(.42,.16,.26),smoothstep(.10,.50,y)),cl*.55*smoothstep(.03,.12,y));
 c=mix(c,mix(vec3(1.,.42,.10),vec3(1.,.74,.32),smoothstep(-.08,.08,e.y)),smoothstep(.083,.079,r));
 // 지평선에 늘어선 먼 바오밥
 float h=.010+.008*vn(vec2(q.x*31.,2.))+.004*vn(vec2(q.x*130.,5.)),K=smoothstep(.001,-.001,y-h);for(int i=0;i<2;i++){float f=float(i),X=q.x*(5.+3.*f)+f*.4,n=floor(X),g=h1(n+f*17.+4.);if(g<.34)continue;float z=(.055+.055*h1(n+3.))*(1.-.35*f),x=(fract(X)-.3-.4*h1(n+7.))/(5.+3.*f)/z,Y=(y-.004)/z,w=.105*(1.-.25*Y)+.03*sin(Y*7.+n),tr=max(abs(x)-w,Y-.80);float cr=9.;if(Y>.55&&Y<1.3)for(int j=0;j<6;j++){float b=float(j)-2.5,e1=.90+.20*h1(n+b*3.)-.018*b*b,ex=b*.125+.05*(h1(n*2.+b)-.5),u=clamp((Y-.68)/(e1-.68),0.,1.);cr=min(cr,length((vec2(x,Y)-vec2(ex,e1))*vec2(1.,1.7))-.045-.075*vn(vec2(x*34.+n*9.,Y*46.)));cr=min(cr,abs(x-ex*pow(u,1.5))+max(0.,abs(Y-.5*(.68+e1))-.5*(e1-.68))-.030*(1.2-u));}K=max(K,smoothstep(.02,-.02,min(tr,cr))*step(0.,Y)*(1.-.25*f));}
 c=mix(c,mix(vec3(.17,.060,.050),c,.16),K);
 float T=(uDay-5.60)/.34;if(T>0.&&T<1.){vec4 s=wing(q-vec2(mix(-.75,.62,T),.33+.13*sin(T*5.)-.10*T),.044);c=mix(c,s.rgb*vec3(.85,.52,.36),s.a);}
 return c;}
/** 유리창의 서리. 가장자리에서 깃털처럼 자라고, 입김이 닿은 자리부터 녹는다 */
vec3 zFrost(vec3 d,float az){vec2 q=vec2(az-uLook.z,d.y),e=q-SM*vec2(1.,.9);float r=length(e),k=-9.;if(uReal.w>=1.)return zBao(q);
 if(uReal.w>0.){k=2.7*pow(uReal.w,1.5)-r*(.92+.16*vn(e*3.+2.))-.03*vn(e*21.);if(k>.0){vec3 b=zBao(q);float rm=exp(-k*26.);return mix(b*(1.-.22*exp(-k*6.)),vec3(.86,.88,.86),rm*.55*(.4+.8*vn(q*60.)));}}
 vec3 c=mix(vec3(.34,.44,.56),vec3(.085,.15,.32),smoothstep(-.02,.70,q.y));c+=vec3(.90,.52,.26)*.26*exp(-length(q-vec2(.10,.08))*4.2);c*=.86+.22*fbm(vec3(q*2.3,4.));
 float g=smoothstep(4.99,5.46,uDay),ic=0.,ed=0.;
 for(int i=0;i<11;i++){float f=float(i),h=h1(f+3.),A=f*2.39996+.6,L=(.55+.75*h1(f+8.))*clamp(g*1.7-h*.6,0.,1.);if(L<.02)continue;vec2 o=SM+vec2(cos(A)*(1.05+.4*h),sin(A)*.62+.05),t=normalize(SM+vec2(.5*(h-.5),.3*(h1(f+5.)-.5))-o),p=q-o;p=vec2(dot(p,t),dot(p,vec2(-t.y,t.x)));if(p.x<-.05||p.x>L||abs(p.y)>.5)continue;p.y+=(h-.5)*1.1*p.x*p.x;
  float a=abs(p.y),X=p.x/L,b=(p.x-a*(.62+.5*a))*(25.+9.*h),W=.31*L*pow(max(0.,1.-X),.8)*smoothstep(-.02,.20,X)*(.30+.95*h2(vec2(floor(b),f+step(0.,p.y)*7.))*(.5+vn(vec2(p.x*7.,f))))+.004;if(a>W)continue;float bi=abs(fract(b)-.5),fb=fwidth(b)*.6,s=smoothstep(.20+fb,.05,bi)*(1.-.4*a/W),b2=(a+(fract(b)-.5)*(fract(b)>.5?.022:-.022))*95.,s2=smoothstep(.36,.10,abs(fract(b2)-.5))*smoothstep(1.3,.4,fwidth(b2)),st=smoothstep(.0075*(1.-.6*X)+.001,.001,a);float m=max(st,max(s*.74,s2*.40))*smoothstep(0.,.10,W-a)+.05*(1.-a/W);ic=max(ic,m);}
 c+=vec3(.05,.07,.09)*g*vn(q*90.)*smoothstep(.1,.9,r);c=mix(c,vec3(.80,.90,.98),clamp(ic,0.,1.)*.72);
 vec2 sp=q*34.,sn=floor(sp);float sh=h2(sn+2.);c+=vec3(.9,.96,1.)*step(.955,sh)*smoothstep(.14,.0,length(fract(sp)-.5))*(.5+.5*sin(uT*2.2+sh*90.))*.7*g;
 if(k>-.6)c=mix(c,vec3(.60,.64,.66),.42*exp(k*7.));return c;}
`;
/** 하늘에서 하늘로: 흙이 차오른다, 새싹이 땅을 가른다, 이슬이 터진다, 벌레가 갉는다, 서리가 번진다. sky1은 한 자리에서만 부른다 */
export const GROW = `vec3 grow(vec3 d,float az){int i=uSky.x,m=uSky.y;vec3 a=vec3(1.),o=vec3(0.);if(uP>=1.)i=m;else if(uP>0.){vec2 q=vec2(mod(az-uLook.z+3.14159,6.28318)-3.14159,d.y),e=q-SM;float r=length(e),p=uP,s=p*p*(3.-2.*p),k;
 if(m==1){k=mix(-.22,1.62,s)+.16*(fbm(vec3(q*vec2(2.4,1.),3.))-.5)+.030*(vn(q*31.)-.5)-q.y;float bl=.075*pow(vn(vec2(q.x*85.+q.y*9.,1.)),2.);if(k>0.){i=m;a*=1.-.7*exp(-k*9.);o=vec3(.115,.060,.028)*(.4+vn(q*80.))*exp(-k*10.);}else if(k>-bl){a*=0.;o=vec3(.060,.115,.022)*(.6+.8*vn(vec2(q.x*85.,3.)));}else a*=1.-.35*exp(k*9.);}
 else if(m==2){float h=mix(-.05,1.9,smoothstep(0.,.55,p)),W=.012+2.9*p*p*p,j=.16*(vn(vec2(q.y*4.,1.))-.5)+.05*(vn(vec2(q.y*19.,4.))-.5),t=clamp((h-q.y)*1.6,0.,1.);k=W*t-abs(q.x+j*(1.-p))-.018*vn(q*30.);if(k>0.&&t>0.){i=m;a*=1.-.45*exp(-k*16.);}else{o=vec3(.86,.80,.40)*.50*exp(k*9.)*t*(1.-p*.5);a*=1.-.3*exp(k*20.)*t;}}
 else if(m==3){float w=atan(e.y,e.x);k=.30+2.5*pow(p,1.8)+.018*sin(w*3.+uT*8.)*(1.-p)-r;if(k>0.){i=m;float b=exp(-k*(5.+4.*p))*(1.-p*.5);e*=1.-1.7*b;az=uLook.z+e.x+SM.x;d.y=abs(e.y+SM.y);d.xz=vec2(sin(az),-cos(az))*sqrt(max(0.,1.-d.y*d.y));a*=1.-.35*exp(-k*30.);o=vec3(.80,.92,.86)*.50*exp(-k*70.);}else a*=1.-.30*exp(k*14.);}
 else if(m==4){k=-9.;for(int j=0;j<7;j++){float f=float(j),h=h1(f+11.);vec2 c=j==0?vec2(-.05,.40):vec2((h-.5)*2.6,.05+.75*h1(f+4.));vec2 v=q-c;float t=max(0.,p*1.25-.11*f),R=2.9*pow(t,2.1)+.10*smoothstep(0.,.12,t);k=max(k,R-length(v)-.030*abs(sin(atan(v.y,v.x)*(5.+floor(R*7.)))));}if(k>0.){i=m;a*=1.-.60*exp(-k*10.);}else{float b=exp(k*22.);a*=mix(vec3(1.),vec3(.42,.22,.08),b);}}
 else{vec2 u=e/max(r,.001);k=r+.42*pow(vn(u*4.+3.),2.)+.20*pow(vn(u*15.),3.)+.05*vn(q*24.)-mix(2.1,-.10,s);if(k>0.){i=m;o=vec3(.80,.92,1.)*.45*exp(-k*13.)*(.5+.7*vn(q*70.));}else{o=vec3(.55,.76,.95)*.26*exp(k*11.);a*=1.-.25*exp(k*5.);}}}
 return sky1(i,d,az)*a+o;}
`;
