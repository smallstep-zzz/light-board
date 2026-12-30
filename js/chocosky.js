// 달콤한 굴뚝의 하늘 여섯과 넘어가는 다섯 가지. 까닭은 design.md의 기획표에 있다
import { AIR } from "./windsky.js";
/** 천장: 눈길이 높이 H의 판에 닿는 자리. x 옆, y 앞. 달리는 만큼 흘러간다. 겨울 호텔도 쓴다 */
export const ROOF = `uniform vec4 uPS;vec2 roof(vec3 d,float H){float c=cos(uLook.z),k=sin(uLook.z);return vec2(d.x*c+d.z*k,-d.z*c+d.x*k)/max(d.y,.02)*H+vec2(-uPS.y,uPS.x);}
float bar(float x,float w){float a=fwidth(x)*1.2;return smoothstep(w+a,w-a*.2,abs(fract(x)-.5))*smoothstep(1.2,.3,a);}
`;
export const CHOCOS = AIR + ROOF + `
/** 바닷가 산마을의 아침 */
vec3 cA(vec3 d,float az){vec2 q=vec2(az-uLook.z,d.y);vec3 c=mix(vec3(.95,.86,.70),vec3(.42,.66,.80),smoothstep(0.,.24,q.y));c=mix(c,vec3(.075,.27,.55),smoothstep(.18,.95,q.y));vec2 s=q-vec2(-.50,.40);c+=vec3(1.,.78,.46)*(.38*exp(-length(s)*3.)+2.*exp(-dot(s,s)*700.));vec4 k=puff(d,.52,vec3(1.08,1.01,.92),vec3(.50,.60,.70));c=mix(c,k.rgb,k.a*.9);return far(c,q,vec3(.66,.76,.74),vec3(.020,.075,.035),vec3(.10,.19,.06),.20);}
/** 초콜릿 가게: 크림 빛 격자 천장. 칸마다 놋쇠 테를 두르고 가운데에 등이 박혀 있다 */
vec3 cB(vec3 d,float az){vec2 q=vec2(az-uLook.z,d.y);vec3 c=mix(vec3(.80,.42,.34),vec3(.26,.070,.10),smoothstep(-.02,.5,q.y));if(d.y>.04){vec2 p=roof(d,30.)/vec2(9.,13.);float f=smoothstep(.05,.22,d.y);vec2 z=fract(p+.5)-.5,w=abs(z)*vec2(9.,13.);float e=max(abs(z.x),abs(z.y)),a=fwidth(p.x)+fwidth(p.y)*.6,g=smoothstep(.36-a,.36+a,e),b=smoothstep(.035+a,.0,abs(e-.35)),L=length(w);vec3 t=mix(vec3(.86,.66,.52),vec3(.34,.085,.12),g);t=mix(t,vec3(1.15,.74,.28),b*.9);t+=vec3(1.3,.85,.45)*(exp(-L*L*.35)*1.4+.35*exp(-L*.35));c=mix(c,t,f*.9);}
 return c+vec3(1.,.55,.32)*.22*exp(-max(0.,q.y)*7.);}
/** 크림을 저어 놓은 둥근 천장 */
vec3 cC(vec3 d,float az){vec2 q=vec2(az-uLook.z,d.y);float r=acos(clamp(d.y,-1.,1.)),a=az+3.2*exp(-r*1.1)*3.-uT*.02;vec2 p=vec2(cos(a),sin(a))*r;float n=cf(p*1.7+2.),m=vn(vec2(a*2.6+n*4.,r*5.+n*3.));vec3 c=mix(vec3(.94,.90,.86),vec3(.98,.78,.68),smoothstep(.30,.72,m*.6+n*.5));c=mix(c,vec3(.86,.44,.43),smoothstep(.54,.70,m*.55+n*.55)*.85);c*=.62+.45*smoothstep(-.1,.7,q.y);c+=vec3(1.,.86,.60)*.35*exp(-length(q-vec2(.45,.55))*2.2);return mix(c,vec3(.96,.80,.72),exp(-max(0.,q.y)*9.)*.8);}
/** 색유리 온실 */
vec3 cD(vec3 d,float az){vec2 q=vec2(az-uLook.z,d.y);vec3 c=mix(vec3(.62,.42,.36),vec3(.26,.28,.42),smoothstep(0.,.7,q.y));if(d.y>.05){vec2 p=roof(d,28.)/vec2(9.,11.);float f=smoothstep(.05,.20,d.y),id=h2(floor(p)+3.),b=max(bar(p.x+.5,.045),bar(p.y+.5,.035)),B=bar(p.y/4.+.5,.035);vec3 t=id<.24?vec3(1.05,.25,.22):id<.44?vec3(1.10,.68,.14):id<.60?vec3(.18,.72,.62):id<.76?vec3(.98,.42,.62):vec3(.96,.93,.84);vec3 g=t*(.30+.55*cf(d.xz/d.y*.8+uT*.01));c=mix(c,g,f*.88);c=mix(c,vec3(.05,.045,.045),f*max(b,B));}
 c+=vec3(1.,.72,.44)*.55*exp(-length(q-vec2(-.35,.42))*2.4);return mix(c,vec3(.66,.44,.36),exp(-max(0.,q.y)*11.)*.75);}
/** 구겨진 금박 */
vec3 cE(vec3 d,float az){vec2 q=vec2(az-uLook.z,d.y);vec3 p=d*3.4,n=vec3(0.);float e=9.,e2=9.,id=0.;vec3 c0=floor(p);for(int x=-1;x<2;x++)for(int y=-1;y<2;y++)for(int z=-1;z<2;z++){vec3 g=c0+vec3(x,y,z),h=h33(g);float l=length(g+h-p);if(l<e){e2=e;e=l;id=h.x;n=h33(g+7.)-.5;}else e2=min(e2,l);}
 vec3 m=normalize(d+n*.75+(vec3(vn(p.xy*3.),vn(p.yz*3.),vn(p.zx*3.))-.5)*.30);float g=.5+.5*sin(dot(m,vec3(7.,9.,5.))+uT*.35),s=pow(max(0.,sin(dot(m,vec3(11.,6.,8.))+uT*.5)),14.);vec3 c=mix(vec3(.30,.115,.025),vec3(1.05,.66,.20),g);c+=vec3(1.3,1.05,.62)*s;c=mix(c,c*.35,smoothstep(.09,.0,e2-e)*.7);c*=.55+.55*smoothstep(-.1,.6,q.y);return mix(c,vec3(.88,.56,.26),exp(-max(0.,q.y)*8.)*.7);}
/** 줄지어 선 둥근 언덕 네 겹. 앞으로 올수록 크고 진하며, 발치에는 숲과 안개가 깔린다 */
vec3 domes(vec3 c,vec2 q){for(int j=0;j<4;j++){float f=float(j),w=.105+.055*f,b=.030-.016*f,hz=.62-.17*f;for(int k=0;k<2;k++){float x=q.x/w+float(k)*.5+f*3.3,i=floor(x),h=h1(i+f*17.+float(k)*5.),u=(fract(x)-.5)*2./(.80+.20*h),y=b+w*(.34+.26*h)*pow(max(0.,1.-u*u),.72);if(q.y<y&&abs(u)<1.){float s=smoothstep(-.9,.9,u),e=(q.y-b)/(y-b+.001);vec3 m=mix(vec3(.105,.050,.026),vec3(.36,.19,.088),s)*(.82+.30*vn(vec2(x*21.,q.y*90.)));m=mix(m,vec3(.055,.085,.030),smoothstep(.34,.10,e));c=mix(m,vec3(1.02,.68,.42),hz+.20*smoothstep(.5,.0,e));}}float t=b+.006+.007*vn(vec2(q.x*70.,f));if(q.y<t)c=mix(vec3(.050,.080,.028),vec3(1.,.68,.42),hz);}return c;}
/** 건기의 저녁 해 */
vec3 cF(vec3 d,float az){vec2 q=vec2(az-uLook.z,d.y);vec3 c=mix(vec3(1.12,.70,.36),vec3(.78,.60,.52),smoothstep(0.,.18,q.y));c=mix(c,vec3(.22,.32,.50),smoothstep(.12,.90,q.y));vec2 s=q-vec2(.26,.155);c+=vec3(1.,.60,.24)*(.60*exp(-length(s*vec2(.8,1.3))*3.4)+3.*smoothstep(.040,.034,length(s)));float w=comb(d,.7);c=mix(c,vec3(1.10,.72,.50),w*.6);vec4 k=puff(d,.62,vec3(1.10,.80,.58),vec3(.48,.36,.38));c=mix(c,k.rgb,k.a*.65);return domes(c,q);}
`;
/** 넘어가는 모양: 피어오르는 코코아 가루, 녹아 흘러내림, 감기는 사탕 줄무늬, 펴지는 은박, 굴뚝 끝에서 커지는 하늘 */
export const MELT = `vec3 melt(vec3 d,float az){int i=uSky.x,m=uSky.y;float v=0.;vec3 o=vec3(0.);if(uP>=1.)i=m;else if(uP>0.){vec2 q=vec2(mod(az-uLook.z+3.14159,6.28318)-3.14159,d.y);float s=uP*uP*(3.-2.*uP),k;
 if(m==1){float w=cf(vec2(q.x*2.2,q.y*2.6-uP*3.))*1.1+.12*vn(q*14.-vec2(0.,uP*16.)),a=1.-abs(uP*2.-1.);if(uP>.5)i=m;v=smoothstep(.98-a*1.5+.35*max(0.,q.y),1.46-a*1.5+.35*max(0.,q.y),w);o=mix(vec3(.16,.085,.050),vec3(.52,.34,.21),w);}
 else if(m==2){float dr=0.;for(int j=0;j<3;j++){float f=float(j),x=q.x*(3.1+f*2.3)+f*7.;dr=max(dr,(.20+.42*h1(floor(x)+f*9.))*pow(max(0.,1.-pow(abs(fract(x)-.5)*2.4,2.)),.5)*(1.-.22*f));}k=q.y-1.12+s*1.75+dr*smoothstep(0.,.35,uP)*.85-.05;if(k>.0)i=m;float e=exp(-abs(k)*26.);v=k>0.?.85*smoothstep(.16,.0,k)*smoothstep(1.,.88,uP):0.;o=mix(vec3(.15,.055,.022),vec3(.95,.62,.38),pow(smoothstep(.0,.05,k)*smoothstep(.12,.05,k),3.));}
 else if(m==3){float a=atan(q.y-.18,q.x),r=length(q-vec2(0.,.18)),x=fract((a*1.2732+r*2.6-uP*2.2)*.5)*2.,g=s*1.25;k=g-abs(x-1.);if(k>0.)i=m;v=.9*exp(-abs(k)*46.)*smoothstep(0.,.1,uP);o=x<1.?vec3(1.15,.24,.20):vec3(1.2,1.05,.92);}
 else if(m==4){vec2 c=floor(vec2(q.x*4.2+q.y*2.4,q.y*4.6-q.x*1.7));float h=h2(c+2.);k=s*1.7-h*.6-length(q-vec2(0.,.05))*.38;if(k>0.)i=m;v=smoothstep(.16,.0,abs(k-.06));o=vec3(1.35,1.02,.52)*(.5+.9*h2(c+9.));}
 else{float r=length((q-vec2(0.,.12))*vec2(1.,1.15)),R=.10+3.*s*s;k=R-r+.010*(vn(vec2(atan(q.y-.12,q.x)*3.,2.))-.5)*2.;if(k>0.)i=m;else{float b=q.x*0.+atan(q.y-.12,q.x)*8.,l=log(max(r,.01))*5.;b+=.5*mod(floor(l),2.);vec2 f=abs(fract(vec2(b,l))-.5);o=mix(vec3(.115,.050,.032),vec3(.030,.022,.020),smoothstep(.40,.47,max(f.x,f.y)))*(.35+2.2*exp(-(r-R)*3.5));v=smoothstep(0.,.10,uP);}if(k>0.){v=.5*exp(-k*16.);o=vec3(1.2,.92,.62);}}
 }return mix(sky1(i,d,az),o,clamp(v,0.,1.));}
`;
