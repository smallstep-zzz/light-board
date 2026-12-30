// 점점 작게의 하늘 여섯과 넘어가는 다섯 가지. 까닭은 design.md의 기획표에 있다
import { AIR } from "./windsky.js";
/** 마지막 막의 먼바다. 바닥의 바다도 멀어지면 이 식으로 바뀌어 이음매가 없다. x 해에서 잰 방위 */
/** 마지막 막에서 보는 쪽의 방위. 해와 먼 땅은 세상에 붙어 있다. 보드를 따라 돌면 산이 땅 위로 미끄러져 보인다 */
export const SEAT = .40;
export const BAY = `const float SEAT=.40;vec3 bay(vec3 d,float x){vec3 w=mix(vec3(.55,.61,.61),vec3(.040,.15,.20),smoothstep(0.,-.16,d.y));w+=vec3(1.,.78,.48)*.30*exp(-pow((x-.40)/(.05-.5*d.y),2.))*(.35+.65*smoothstep(.45,.65,vn(vec2(x*160.,d.y*420.+uT*1.5))));return w;}`;
/** 첫 막의 바다. 하늘 쪽 바다와 바닥의 바다가 멀어지며 이 식 하나로 만나 이음매가 없다. 수평선 가까이는 하늘을 비추고, 발밑으로 올수록 깊은 물빛이다 */
export const FJORD = `vec3 fjord(vec3 d){float y=-d.y,a=atan(d.x,-d.z),t=1./max(y,.004);vec2 p=d.xz*t;p+=uPl.xz*.022;float f1=exp(-t*.030),w=(vn(p*vec2(1.7,3.1)+uT*vec2(.34,.52))-.5)*f1*1.3+(vn(p*vec2(.32,.9)+uT*vec2(.10,.17))-.5)*1.1*exp(-t*.008),st=mix(.5,vn(p*vec2(.09,.14)+uT*vec2(.05,.03)),exp(-t*.012)),cap=.8*smoothstep(.40,.75,vn(p*vec2(31.,74.)-uT*vec2(.9,1.3)))*smoothstep(.70,.92,vn(p*vec2(8.,43.)+uT*vec2(.55,.9)))*smoothstep(.52,.74,vn(p*vec2(.9,1.9)+uT*vec2(.12,.2)))*f1;vec3 c=mix(vec3(.40,.55,.66),vec3(.085,.215,.315),smoothstep(0.,.20,y+.05*(st-.5)));c=mix(c,vec3(.050,.150,.225),smoothstep(.18,.55,y));return c*(1.+.75*w)+vec3(.62,.70,.74)*cap*.75+vec3(.05,.07,.08)*smoothstep(.55,.8,st)*smoothstep(.0,.03,y)*smoothstep(.22,.05,y);}`;
/** 먼 블록 바다를 블록 하나하나 놓지 않고 그린다. 멀수록 두 배씩 큰 칸으로 묶고, 칸마다 물결 높이에 따른 빛깔, 앞면의 그늘, 위의 동그란 단추를 셈으로만 넣는다. p 물낯의 자리(m), t 거리(m), g 내려다보는 기울기 */
export const FARSEA = `vec3 tint0(float h,float r){vec3 A=h<-3.?vec3(.010,.075,.22):h<-1.2?vec3(.012,.12,.34):h<1.?vec3(.018,.20,.47):h<2.6?vec3(.045,.36,.56):vec3(.30,.66,.74);if(h>3.7||(h>2.6&&r>.86))A=vec3(.80,.85,.85);return A*(.88+.24*r);}
 float hill0(vec2 c){return 2.5*sin(c.y*.050+uT*1.15+c.x*.055)+1.3*sin(c.x*.13-c.y*.031+uT*.8)+.9*sin(c.y*.17-c.x*.21+uT*1.7)+1.6*(vn(c*.020+uT*.03)-.5);}
 vec3 tile0(vec2 p,float c,float t,float g){vec2 z=p/c,i=floor(z),f=z-i;float r=h2(mod(i,911.)),h=floor((hill0((i+.5)*c)+.7*(r-.5))/.62)*.62,b=floor(hill0((i+vec2(.5,1.5))*c)/.62)*.62,px=c*1000./max(t,1.),fine=smoothstep(3.,9.,px),fy=smoothstep(1.5,5.,px*g);vec3 A=c>4.?tint0(min(h,2.5),r*.95):tint0(h,r);
  float face=clamp((h-b)/max(g,.02)/c,0.,.62);A*=1.-.50*step(1.-face,f.y)*fy;vec2 e=abs(f-.5);A*=1.-.34*fine*max(smoothstep(.44,.50,e.x),fy*smoothstep(.42,.50,e.y));vec2 q=f-vec2(.5,.42);float l=length(q);A*=1.+fine*fy*(.20*smoothstep(.31,.27,l)-.30*smoothstep(.40,.31,length(q-vec2(.05,.07)))*step(.29,l));return A;}
 vec3 farsea(vec2 p,float t,float g){float n=max(0.,log2(t*13./(1000.*2.4))),k=floor(n),w=smoothstep(.75,1.,n-k),c=2.4*exp2(k);vec3 A=tile0(p,c,t,g);return w>0.?mix(A,tile0(p,c*2.,t,g),w):A;}
 vec3 bsea(vec3 d){float g=max(-d.y,.0035),t=62./g;return mix(farsea(d.xz*t+vec2(uPl.x,-uPS.x),t,g)*vec3(1.35,1.40,1.42)*(.72+.56*vn((d.xz*t+vec2(uPl.x,-uPS.x))*vec2(.0035,.0022)+uT*.03)),vec3(.46,.70,.84),.85*exp(-g*34.)+.12);}`;
export const TINY = "uniform vec4 uPS;uniform vec3 uPl;" + AIR + BAY + FJORD + FARSEA + `
/** 구워 둔 먼 산(blender/far_bake.py)을 지평선에 두른다. b 0 눈 덮인 북쪽 산, 1 바다 건너의 낮은 산과 도시. 방위에 붙어 있어 길이 휘면 옆으로 흐른다 */
uniform sampler2D uFar;vec3 peaks(vec3 c,vec3 d,float b){float e=d.y/max(.05,length(d.xz))/.20;if(e<0.||e>=1.)return c;vec4 a=texture2D(uFar,vec2(atan(d.x,-d.z)/3.4+.5,.5*clamp(e,.004,.996)+.5-.5*b));vec3 m=a.rgb*a.rgb*1.3;
 // 물가: 산자락은 젖은 바위로 어두워지고, 물과 닿는 데에 가는 거품 줄이 선다
 if(b<.5){m*=mix(.50,1.,smoothstep(0.,.16,e));m=mix(m,vec3(.40,.48,.52),smoothstep(.016,.004,e)*.45*smoothstep(.35,.65,vn(vec2(atan(d.x,-d.z)*60.,1.))));}return mix(c,m,a.a);}
/** 구름의 결과 흐르는 쪽을 길에서 비스듬히 옆으로 돌리고 천천히 흐르게 한다. 길을 따라 달려오지 않는다 */
vec3 aside(vec3 d,float a,float v,float y){float c=cos(a),s=sin(a);vec3 q=vec3(d.x*c-d.z*s,d.y,d.x*s+d.z*c);q.z-=uT*v*(max(d.y,0.)+y);return q;}
/** 북쪽의 맑은 낮. 지평선 아래는 바다다 */
vec3 kA(vec3 d,float az){vec2 q=vec2(az,d.y);vec3 c=mix(vec3(.66,.79,.88),vec3(.27,.51,.79),smoothstep(0.,.26,q.y));c=mix(c,vec3(.060,.20,.52),smoothstep(.20,.95,q.y));float w=comb(aside(d,1.15,.21,.10),.8);c=mix(c,vec3(.98,.97,.95),w*.55);vec4 k=puff(aside(d,1.35,.19,.055),.60,vec3(1.02,1.,.97),vec3(.56,.65,.76));c=mix(c,k.rgb,k.a*.75);if(d.y<0.){vec3 w=fjord(d);float y=-d.y;if(y<.11){float rp=.012*(vn(vec2(az*90.,y*700.+uT*1.2))-.5)+.02*(vn(vec2(az*22.,y*260.-uT))-.5);vec3 e=normalize(vec3(d.x,y*1.35+rp*smoothstep(0.,.03,y)+.002,d.z)),z=peaks(vec3(.62,.75,.85),e,0.);w=mix(w,z*vec3(.42,.52,.60),.72*smoothstep(.11,.01,y));w*=1.-.45*smoothstep(.0045,.0005,y);}return w;}return peaks(c,d,0.);}
/** 지평선에서 솟는 구름 봉우리 네 겹. H 높이, lit 볕 든 쪽, dk 그늘 */
vec3 tower(vec3 c,vec2 q,float H,vec3 lit,vec3 dk,vec3 hz){for(int i=0;i<4;i++){float f=float(i),x=q.x*(1.3+.75*f)+f*4.7+uT*.004*(1.+f),h=H*(1.-.21*f)*(.10+1.35*pow(vn(vec2(x,f+2.)),1.7)),b=.060*abs(vn(vec2(x*5.,q.y*15.+f))-.5)+.032*vn(vec2(x*15.,q.y*44.))+.012*vn(vec2(x*41.,q.y*120.)),k=h+b-q.y-.03;float a=smoothstep(0.,.007+.004*(3.-f),k);if(a<=0.)continue;float li=clamp(.98-1.15*k/(h+.06)+3.4*(b-.045),0.,1.);c=mix(c,mix(mix(dk,hz,.24*(3.-f)*.8+.25*smoothstep(.10,0.,q.y)),lit,li),a*(.80+.06*f));}return c;}
/** 겹겹의 숲 능선. 볕 쪽은 밝고 등진 쪽은 그늘지며, 나무 끝이 들쭉날쭉하다 */
vec3 ridge(vec3 c,vec2 q,vec3 hz){for(int i=0;i<5;i++){float f=float(i),x=q.x*(1.5+.95*f)+f*6.3,r0=vn(vec2(x,f+1.)),h=(.090-.017*f)*(.20+1.15*r0+.30*vn(vec2(x*3.3,f+8.)))-.003*f,tr=(.0010+.0011*f)*(vn(vec2(x*46.,f))+.8*vn(vec2(x*130.,f+3.)));h+=tr;float k=smoothstep(-.0009,.0009,h-q.y);if(k<=0.)continue;float dp=(h-q.y)/.03,sl=clamp(.5+2.2*(vn(vec2(x-.10,f+1.))-r0)+.9*(vn(vec2(x*5.+q.y*24.,q.y*38.+f))-.5),0.,1.),tx=.70+.6*vn(vec2(x*60.,q.y*520.));vec3 g=mix(mix(vec3(.045,.085,.045),vec3(.30,.33,.12),sl)*tx,hz,(.86-.17*f)*(.72+.28*smoothstep(0.,1.2,dp)));c=c.r<0.?g:mix(c,g,k);}return c;}
/** 작업대를 내다 놓은 마당의 아침. 하늘은 끝없이 트였고, 지평선에는 집채만 한 풀잎과 들꽃이 섰다 */
vec3 kB(vec3 d,float az){vec2 q=vec2(az,d.y);vec3 c=mix(vec3(.98,.86,.62),vec3(.50,.71,.76),smoothstep(0.,.24,q.y));c=mix(c,vec3(.070,.30,.56),smoothstep(.16,.90,q.y));vec2 e=q-vec2(-.52,.30);c+=vec3(1.,.74,.38)*(.42*exp(-length(e)*3.2)+1.3*exp(-dot(e,e)*700.));
 c=mix(c,vec3(1.04,.97,.86),comb(aside(d,.95,.060,.09),1.2)*.62);vec4 k=puff(aside(d,1.3,.12,.055),.64,vec3(1.06,.98,.86),vec3(.58,.62,.68));c=mix(c,k.rgb,k.a*.70);
 vec3 hz=vec3(.86,.82,.66);if(d.y>=0.)return ridge(c,q,hz);
 // 산 아래는 만의 물이다. 물빛은 푸르고, 물가에만 산 그림자가 짙푸르게 비쳐 잔물결에 흔들린다. 물결은 세상에 붙어 있어 달리면 뒤로 흐른다
 float y=-d.y,t=1./(y+.006);vec2 p=d.xz*t+uPl.xz*.022;float f1=exp(-t*.026),a=(vn(p*vec2(1.5,3.3)+uT*vec2(.26,.40))-.5)*f1,b=(vn(p*vec2(.30,.95)+uT*vec2(.09,.15))-.5)*exp(-t*.008);
 vec3 w=mix(vec3(.50,.66,.70),vec3(.075,.25,.36),smoothstep(0.,.13,y));w=mix(w,vec3(.035,.15,.24),smoothstep(.12,.45,y));w*=1.+.8*a+.7*b;float rp=.010*(vn(vec2(az*70.,y*620.+uT*1.6))-.5)+.6*y*a;
 if(y<.10){vec3 r=ridge(vec3(-1.),vec2(q.x+rp,y*1.2+rp),vec3(.60,.72,.72));if(r.r>=0.)w=mix(w,dot(r,vec3(.3,.5,.2))*vec3(.50,.86,.98),.55*smoothstep(.10,.01,y));}
 w+=vec3(1.,.80,.50)*exp(-pow((q.x+.52)/(.05+.5*y),2.))*smoothstep(.60,.80,vn(vec2(az*150.,y*380.+uT*1.8)))*.6;return w*(1.-.40*smoothstep(.0035,.0004,y));}
/** 한바다의 하늘. 쪽빛 높은 하늘 아래 먼 소나기구름이 봉우리처럼 솟는다 */
vec3 kC(vec3 d,float az){vec2 q=vec2(az,d.y);if(d.y<0.)return bsea(d);vec3 c=mix(vec3(.62,.84,.92),vec3(.13,.46,.80),smoothstep(0.,.28,q.y));c=mix(c,vec3(.018,.15,.50),smoothstep(.20,.92,q.y));vec2 s=q-vec2(.46,.56);c+=vec3(1.,.90,.66)*(.26*exp(-length(s)*3.)+1.5*exp(-dot(s,s)*520.));c=mix(c,vec3(.96,.98,1.),comb(aside(d,1.2,.05,.10),.7)*.34);return tower(c,q,.27,vec3(1.08,1.05,.98),vec3(.42,.58,.76),vec3(.66,.84,.92));}
/** 우주: 하늘은 진짜 우주이고, 떠 있는 것들만 블록이다. 아래로도 이어진다 */
float star(vec3 d,float n,float k){vec3 p=d*n,i=floor(p),f=fract(p)-.5;vec3 h=vec3(h2(i.xy+i.z*17.1),h2(i.yz+i.x*13.7+5.),h2(i.zx+i.y*11.3+9.));float on=step(k,h.x);float l=length(f-(h-.5)*vec3(.5,.6,.6));return on*exp(-l*l*(70.+160.*h.y))*(.35+.9*h.z)*(.75+.25*sin(uT*(1.+3.*h.y)+h.z*60.));}
vec3 kD(vec3 d,float az){vec3 e=vec3(d.x,d.y*.80+d.x*.36+d.z*.12-.16,d.z);float n=cf(d.xy*2.1+d.z*1.3+4.),m=cf(d.zy*3.7+d.x*2.+11.),b=exp(-e.y*e.y*9.),dk=smoothstep(.44,.70,m)*exp(-e.y*e.y*60.);vec3 c=vec3(.0035,.0045,.013);c+=b*(vec3(.045,.050,.090)*(.4+1.3*n)+vec3(.16,.085,.12)*pow(max(0.,n-.30)*1.9,2.)*exp(-e.y*e.y*26.));c*=1.-.72*dk;
 vec2 q=vec2(mod(az+3.14159,6.28318)-3.14159,d.y)-vec2(.62,.40);float g=exp(-dot(q,q)*7.);c+=g*(vec3(.02,.12,.16)*n*1.5+vec3(.26,.07,.10)*pow(max(0.,m-.22)*1.7,2.));
 return c+star(d,62.,.935)*vec3(.95,.98,1.10)*(1.+b)+star(d,31.,.965)*vec3(1.5,1.3,1.05)+star(d+7.,118.,.93)*vec3(.40,.44,.55)*(.5+1.6*b);}
/** 야시장의 초저녁. 노을이 지평선에 얇게 남고 그 위로는 별이 뜬 높은 하늘이다. 먼 집들은 낮게 깔린다 */
vec3 kE(vec3 d,float az){vec2 q=vec2(az,d.y);vec3 c=mix(vec3(1.05,.46,.17),vec3(.46,.17,.26),smoothstep(.0,.13,q.y));c=mix(c,vec3(.105,.085,.27),smoothstep(.08,.34,q.y));c=mix(c,vec3(.012,.026,.115),smoothstep(.26,.92,q.y));float up=smoothstep(.12,.45,q.y),b=exp(-pow((q.y-.55-.55*q.x)*3.2,2.)),n=cf(vec2(q.x*3.+2.,q.y*5.));c+=b*vec3(.070,.065,.13)*(.3+1.5*n)*up;
 c+=(star(d,62.,.945)*vec3(.95,.98,1.10)*1.2+star(d,118.,.93)*vec3(.45,.48,.60)*(.5+b))*up;float w=comb(aside(d,1.35,.035,.07),.8);c=mix(c,mix(vec3(1.10,.42,.22),vec3(.22,.13,.30),smoothstep(.06,.34,q.y)),w*.62*smoothstep(.75,.25,q.y));
 vec2 h=vec2(az/.0125,q.y/.0105);float x=floor(h.x),k=floor(x/4.),t=1.+floor(7.*h1(k*3.7)*h1(k+9.));if(h.y<0.)return mix(vec3(.16,.075,.085),vec3(.05,.03,.05),smoothstep(0.,-.12,q.y));if(h.y<t){vec2 o=floor(h);c=h2(o+7.)>.84&&h.y<t-1.?vec3(.95,.50,.16):vec3(.075,.040,.080);}return c;}
/** 북쪽 섬의 늦은 낮. 낮은 구름이 갈라진 틈으로 해가 든다 */
vec3 kF(vec3 d,float az){vec2 q=vec2(az-SEAT,d.y);vec3 c=mix(vec3(.74,.69,.58),vec3(.33,.51,.66),smoothstep(0.,.22,q.y));c=mix(c,vec3(.070,.23,.47),smoothstep(.18,.95,q.y));vec2 s=q-vec2(.40,.24);c+=vec3(1.,.72,.38)*(.26*exp(-length(s*vec2(.8,1.5))*3.2)+1.1*exp(-dot(s,s)*620.));vec4 k=puff(aside(d,1.25,.066,.055),.56,vec3(.90,.84,.75),vec3(.36,.41,.49));c=mix(c,k.rgb,k.a*.88);c+=vec3(1.,.80,.50)*.06*smoothstep(.45,.80,vn(vec2((q.x-.40)/(abs(.62-q.y)+.25)*4.,2.)))*smoothstep(.55,.05,q.y)*smoothstep(.9,.1,abs(q.x-.4));if(d.y<0.)return bay(d,q.x);return peaks(c,d,1.);}
`;
/** 넘어가는 모양: 지평선에서 차오르는 구름, 통째로 도는 하늘, 물기둥이 덮었다 걷히는 자리(uFlood), 지평선에서 번지는 노을, 달이 있던 자리에서 열리는 진짜 하늘. 하늘을 네모 칸으로 쪼개지 않는다(사용자) */
export const SHRINK = `uniform float uFlood;vec3 shrink(vec3 d,float az){int i=uSky.x,m=uSky.y;float v=0.;vec3 o=vec3(0.);if(uP>=1.)i=m;else if(uP>0.){vec2 q=vec2(mod(az-uLook.z+3.14159,6.28318)-3.14159,d.y);float s=uP*uP*(3.-2.*uP),k;
 if(m==1){k=s*2.2-.35-q.y-.45*(cf(vec2(q.x*2.2,q.y*2.6-uP*2.))-.45);if(k>0.)i=m;o=mix(vec3(.74,.80,.86),vec3(1.08,1.,.88),clamp(.5+k*1.6+vn(q*7.)*.4,0.,1.));v=exp(-k*k*18.)*smoothstep(0.,.10,uP)*smoothstep(1.,.88,uP);}
 else if(m==2){float g=clamp(uP/.74,0.,1.);g=g*g*g*(g*(6.*g-15.)+10.);float a=3.14159*(g-.022*pow(sin(3.14159*clamp(uP/.22,0.,1.)),2.)+.026*pow(sin(3.14159*clamp((uP-.60)/.40,0.,1.)),2.)),   /* 살짝 뒤로 당겼다가 휙 넘어가고, 조금 지나쳤다 제자리에 앉는다 */
   x=dot(d,normalize(vec3(cos(uLook.z),0.,sin(uLook.z)))),y=d.y;vec3 X=normalize(vec3(cos(uLook.z),0.,sin(uLook.z)));k=(y+.32)*cos(a)-x*sin(a);   // 하늘이 통째로 돌아간다: 앞의 하늘은 제 지평선째 오른쪽으로 넘어가고, 등을 맞댄 새 하늘이 왼쪽에서 돌아 나온다
   float b=k<0.?a-3.14159:a;if(k<0.)i=m;d+=X*(x*cos(b)+y*sin(b)-x)+vec3(0.,y*cos(b)-x*sin(b)-y,0.);az=atan(d.x,-d.z);v=.85*exp(-k*k*260.)*smoothstep(0.,.10,uP)*smoothstep(1.,.90,uP);o=vec3(1.02,1.,.94);}
 else if(m==3){if(uFlood>.5)i=m;}
 else if(m==4){k=s*2.3-.45-q.y-.50*(cf(vec2(q.x*1.6+uP,q.y*3.2-uP*1.5))-.45);if(k>0.)i=m;o=mix(vec3(.30,.10,.26),vec3(1.05,.46,.18),clamp(.5+k*1.8+.5*(vn(q*6.)-.5),0.,1.));v=exp(-k*k*22.)*smoothstep(0.,.10,uP)*smoothstep(1.,.88,uP);}
 else{k=s*3.8-.40-length((q-vec2(.55,.36))*vec2(.85,1.1))-.55*(cf(q*2.3+uP*.8)-.45);if(k>0.)i=m;o=mix(vec3(.86,.58,.46),vec3(1.12,1.0,.80),clamp(.5+k*1.5+.4*vn(q*6.),0.,1.));v=exp(-k*k*14.)*smoothstep(0.,.10,uP)*smoothstep(1.,.88,uP);}
 }return mix(sky1(i,d,az),o,clamp(v,0.,1.));}
`;
