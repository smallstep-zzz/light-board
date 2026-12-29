// 세상에 있지만 가 보지 않은 곳: 종이 달밤, 스르르 잠든 밤, 파도 속으로가 시작하고 끝나는 여섯 곳. 까닭은 design.md의 기획표에 있다
// uHome: 0 호이안의 보름밤, 1 카파도키아의 새벽, 2 페로 제도의 저녁, 3 발랑솔의 라벤더 밭, 4 나자레의 낮, 5 바두섬의 밤바다
// uReal: x 첫머리의 풍경이 변해 버린 데까지(m), y 끝에서 풍경이 돌아온 데까지(m), z와 w는 그때 하늘이 바뀐 정도(0~1)
import * as T from "three";
import { TAME } from "./sky.js";
import { U, lightGLSL, mat } from "./world.js";
import { box, pipe, weld } from "./parts.js";

const [TURF, PLASTER, TILE, PANE, TRIM, BARK, LEAFY, METAL, LAMP, ROCK, CLOTH, PLANT] = [20, 18, 16, 14, 12, 10, 8, 6, 4, 3, 2, 1].map((x) => x / 20);   // 역할
const seed = (k) => () => (k = (k * 16807) % 2147483647) / 2147483647, ss = (x) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };
/** 100km/h보다 느리면 바뀔 자리보다 먼저 내려앉는다. 그만큼(m) 앞당겨 내려앉는 순간에 바꾼다. main.js가 적는다 */
export const cue = { lead: 0 };
/** 지금 자리에서 풍경이 어디까지 바뀌었나. out에서 떠나고 back에서 돌아온다. 자리만 보고 정하므로 어디서 시작해도 맞는다 */
export function real(at, out, back) { const s = at + cue.lead, far = (a) => (s < a ? -1e4 : s + 6 + (s - a) * 3.5); U.uReal.value.set(far(out), far(back), ss((s - out) / 120), ss((s - back) / 120)); }

/** 곳마다의 햇빛이나 달빛과 그 방향. hLit 창에 불이 켜진 정도, hPool 길에 떨어지는 등불 */
const LIGHT = TAME + `uniform float uHome;
vec3 hKey(){return uHome>4.5?vec3(.10,.16,.26):uHome>3.5?vec3(1.05,.93,.74):uHome<.5?vec3(.20,.22,.36):uHome<1.5?vec3(1.05,.66,.42):uHome<2.5?vec3(.27,.36,.50):vec3(1.08,.80,.54);}
vec3 hDir(){return normalize(uHome>4.5?vec3(-.2,.8,-.5):uHome>3.5?vec3(.45,.70,-.45):uHome<.5?vec3(0.,.5,-.8):uHome<1.5?vec3(.75,.30,-.35):uHome<2.5?vec3(0.,.6,-.75):vec3(.10,.42,-.75));}
/** 지금 그 자리에 이 풍경이 서 있나(0~1) */
float homeAt(float s){return s<470.?smoothstep(-30.,0.,s-uReal.x):s>2400.?smoothstep(0.,30.,uReal.y-s):0.;}
float hLit(){return uHome>4.5||uHome<.5||(uHome>1.5&&uHome<2.5)?1.:0.;}
float hPool(){return uHome<.5?1.:uHome>4.5?.45:0.;}
/** 등불이 떨어진 자리: 26m마다 */
float pool(float s,float au){float x=mod(s+13.,26.)-13.,y=au-(uHome<.5?3.:7.9);return exp(-(x*x*.026+y*y*.030))*hPool();}
/** 땅의 생김새: 페로는 왼쪽이 언덕이고 오른쪽이 바다로 떨어지는 벼랑이다. 나자레는 왼쪽이 비탈 마을, 오른쪽이 바다. 호이안은 오른쪽이 강 */
float hRise(float u,float s){return uHome<.5?-1.3*smoothstep(10.3,10.7,u):uHome<1.5?2.4*smoothstep(12.,60.,abs(u))*(.5+sin(s*.05+u*.08)):uHome<2.5?26.*smoothstep(12.,95.,-u)+1.4*smoothstep(10.,22.,abs(u))*sin(s*.06+u*.11)-34.*smoothstep(30.,46.,u):uHome<3.5?1.2*smoothstep(26.,80.,abs(u))*sin(s*.03+u*.05):uHome<4.5?-2.9*smoothstep(11.6,13.2,u)+4.*smoothstep(17.,34.,-u)+5.*smoothstep(36.,60.,-u):-.45*smoothstep(7.7,8.1,abs(u));}
`;
/** 높이를 소품 쪽에서도 쓴다. 위 hRise와 같은 식 */
const clamp = (a, b, x) => ss((x - a) / (b - a)), rise = [(u) => -1.3 * clamp(10.3, 10.7, u), (u, s) => 2.4 * clamp(12, 60, Math.abs(u)) * (.5 + Math.sin(s * .05 + u * .08)), (u, s) => 26 * clamp(12, 95, -u) + 1.4 * clamp(10, 22, Math.abs(u)) * Math.sin(s * .06 + u * .11) - 34 * clamp(30, 46, u), (u, s) => 1.2 * clamp(26, 80, Math.abs(u)) * Math.sin(s * .03 + u * .05), (u) => -2.9 * clamp(11.6, 13.2, u) + 4 * clamp(17, 34, -u) + 5 * clamp(36, 60, -u), (u) => -.45 * clamp(7.7, 8.1, Math.abs(u))];
export const HOME_RISE = LIGHT;

/** 길과 길옆을 한꺼번에 칠한다. 길은 곳마다 다르다: 젖은 돌길, 먼지 앉은 길, 아스팔트, 나무 잔교 */
export const HOME_FLOOR = LIGHT + `
vec3 sea(vec3 p,vec3 v,float d,vec3 B,float amp){vec2 g=p.xz*.16;vec2 n2=vec2(vn(g+uT*.32)-.5,vn(g.yx*1.3-uT*.27)-.5)+.6*vec2(vn(g*3.7-uT*.7)-.5,vn(g.yx*4.1+uT*.6)-.5)*exp(-d*.012);vec3 m=normalize(vec3(n2.x*amp,1.,n2.y*amp)),R=reflect(-v,m);R.y=abs(R.y);float F=.04+.80*pow(1.-max(0.,dot(m,v)),4.);return B*(1.2+.9*n2.x)+env(R,1.8)*F+hKey()*.55*smoothstep(.975,.995,dot(R,hDir()));}
vec3 homeFloor(float u,float s,vec3 p,float d,out vec3 al){float au=abs(u),aa=fwidth(u)*1.2,fs=fwidth(s)*1.2,nr=exp(-d*.045);vec3 up=vec3(0.,1.,0.),v=normalize(cameraPosition-p),E=env(up,6.)*1.25+hKey()*.55,r=reflect(-v,up),W=vec3(1.,.58,.24)*pool(s,au)*.95;
 float g=vn(p.xz*21.)*.5+vn(p.xz*57.)*.5,pt=smoothstep(.60,.63,vn(vec2(u*.30,s*.055)+9.)),ck=smoothstep(.030,.0,abs(vn(p.xz*.45)-.5))*smoothstep(.50,.62,vn(p.xz*.13)),tr=exp(-pow((abs(au-3.6)-.85)*1.6,2.)),fr=pow(clamp(1.-dot(v,up),0.,1.),4.);
 al=vec3(.078,.080,.088)*(1.+(g-.5)*.95*nr)*(1.-.24*pt)*(1.-.5*ck*nr)*(1.+.16*tr);
 if(uHome>.5&&uHome<1.5)al=mix(al,vec3(.27,.20,.145)*(.8+.4*g),.35+.5*smoothstep(3.,7.4,au+2.*vn(p.xz*.4)));
 vec3 c=al*(E+W*1.6)+env(r,4.)*(.02+.16*fr);
 if(uHome<.5){vec2 q=vec2(u/1.1,s/.62);q.x+=.5*mod(floor(q.y),2.);vec2 f=abs(fract(q)-.5);float j=smoothstep(.45,.5,max(f.x,f.y))*smoothstep(.7,.15,max(fs,aa)),n=h2(floor(q)),wet=smoothstep(.35,.62,vn(p.xz*.35));al=vec3(.105,.098,.095)*(.72+.5*n)*(1.-.55*j);c=al*(E+W*2.1)+env(r,mix(3.,.8,wet))*(.05+.55*fr)*(1.-.6*j);
  // 젖은 돌에 비친 비단 등의 빛깔
  float x=mod(s+13.,26.)-13.,k=floor((u+9.)/2.25);vec3 K=mix(vec3(1.,.42,.10),mix(vec3(1.,.12,.10),vec3(.95,.20,.55),step(.5,h1(k+3.))),step(.45,h1(k)));c+=K*wet*.20*exp(-x*x*.020)*(1.-.7*j)*smoothstep(.5,.0,abs(fract((u+9.)/2.25)-.5+.5*(vn(vec2(u*1.5,s*.8))-.5)))*smoothstep(.30,.75,vn(vec2(u*2.6,s*1.1)));}
 if(uHome>4.5){float b=s/.42,n=h1(floor(b)),j=smoothstep(.40,.5,abs(fract(b)-.5))*smoothstep(1.2,.2,fwidth(b));al=vec3(.150,.112,.080)*(.62+.6*n)*(.75+.5*vn(vec2(u*1.3+n*30.,s*9.)))*(1.-.7*j);c=al*(E*1.6+W*2.4)+env(r,3.)*(.03+.30*fr);}
 float wear=.75+.25*smoothstep(.3,.6,vn(p.xz*3.)),ln=smoothstep(.07+aa,.05,abs(au-6.95)),md=smoothstep(.07+aa,.05,au)*smoothstep(.0,fs+.02,fract(s/8.)*8.)*step(fract(s/8.)*8.,3.6);if(uHome>4.5)c+=vec3(1.,.62,.28)*ln*.55;else if(uHome>.5){c=mix(c,vec3(.60,.60,.57)*(E+W),ln*wear);c=mix(c,vec3(.62,.60,.55)*(E+W),md*wear);}
 // 길옆
 float n=vn(p.xz*vec2(5.,3.))*.5+vn(p.xz*vec2(15.,9.))*.5*nr,b=vn(p.xz*.09);vec3 o;
 if(uHome<.5){if(u>10.3){o=sea(p,v,d,vec3(.010,.020,.026),.30);float x=p.x*.45,k=floor(x);o+=mix(vec3(1.,.50,.14),vec3(1.,.16,.12),step(.6,h1(k)))*.34*smoothstep(.5,.0,abs(fract(x)-.5+.35*(vn(vec2(p.z*1.1,uT*.8+k))-.5)))*step(.35,h1(k+5.))*smoothstep(.35,.75,vn(vec2(k*3.,p.z*.9+uT*.6)))*(.3+fr);}
  else{vec2 q=vec2(au-7.86,s)/vec2(.80,1.2);q.y+=.5*mod(floor(q.x),2.);vec2 f=abs(fract(q)-.5);float j=smoothstep(.47,.5,max(f.x,f.y))*smoothstep(.6,.15,fs);o=vec3(.185,.170,.155)*(.80+.30*h2(floor(q)))*(1.-.5*j)*(E+W*1.7);}}
 else if(uHome<1.5){o=mix(vec3(.50,.35,.245),vec3(.36,.255,.19),b)*(.62+.62*n)*E;o=mix(o,vec3(.13,.14,.070)*E,smoothstep(.62,.74,vn(p.xz*.6))*.7);}
 else if(uHome<2.5){o=mix(vec3(.060,.125,.045),vec3(.115,.150,.050),b)*(.45+1.1*n)*E*1.5;o=mix(o,vec3(.10,.10,.105)*(.6+.8*n)*E,smoothstep(29.,33.,u+2.*n));}
 else if(uHome<3.5){float x=(au-9.4)/2.3,w=fwidth(x),k=smoothstep(.40,.22,abs(fract(x)-.5)+.10*(vn(p.xz*2.2)-.5));k=mix(k,.62,smoothstep(.35,.9,w))*step(9.4,au);vec3 soil=vec3(.33,.215,.14)*(.6+.8*n),lv=mix(vec3(.17,.085,.36),vec3(.36,.20,.58),n)*(.75+.5*vn(p.xz*vec2(1.6,.5)));o=mix(soil,lv,k)*E*1.25+lv*k*hKey()*.55*pow(max(0.,dot(-v,hDir())),2.);}
 else if(uHome<4.5){o=mix(vec3(.080,.155,.035),vec3(.20,.20,.075),b)*(.45+1.1*n)*E*1.25;
  // 물결무늬 돌바닥: 검은 돌과 흰 돌을 잘게 깨어 박은 포르투갈의 길
  float y=au-7.7,k=smoothstep(.46,.54,abs(fract((y+.42*sin(s*1.35))/1.5)-.5)*2.);vec2 q=vec2(y,s)*9.;float j=smoothstep(.30,.5,max(abs(fract(q.x)-.5),abs(fract(q.y)-.5)))*smoothstep(.9,.2,fwidth(q.y));vec3 w=mix(vec3(.50,.48,.43),vec3(.055,.058,.065),mix(k,.5,smoothstep(.3,1.,fs)))*(.85+.3*h2(floor(q))*nr)*(1.-.35*j)*E;o=mix(w,o,smoothstep(11.6,11.6+aa,au));}
 else o=vec3(0.);
 if(uHome<4.5&&uHome>1.5&&uHome<3.5){vec3 w=vec3(.17,.145,.115)*(.6+.8*vn(p.xz*13.)*nr+.2*g);o=mix(w*E,o,smoothstep(8.0,8.7,au+.7*(vn(p.xz*1.7)-.5)));}
 return mix(o*(uHome>4.5?1.:1.-.35*exp(-(au-7.5)*2.)),c,1.-smoothstep(7.5-aa,7.5+aa,au));}`;

const VS = LIGHT + `attribute vec4 paint;uniform float uT,uStill;varying vec3 vP,vN,vL;varying vec4 vC;varying float vK;varying vec2 vU;
void main(){vec3 p=position,o=instanceMatrix[3].xyz;float s=-o.z,k=1.-tame(s),t=uT*(1.-.8*uStill);vK=fract(sin(dot(o.xz,vec2(12.9,78.2)))*437.5);vL=p;vU=uv;vC=paint;int R=int(paint.a*20.+.5);if(R==8)p+=.05*sin(t*1.7+p.yzx*2.+vK*20.);if(R==1)p.x+=.05*sin(t*1.9+o.z*.3+position.z*.7+vK*3.)*min(4.,p.y*p.y*.5);
#ifdef DRIFT
 p.y+=1.6*sin(t*.22+vK*20.);p.x+=1.2*sin(t*.15+vK*40.);
#endif
#ifdef SWAY
 {float w=.10*sin(t*1.3+p.x*.5+vK*9.);p.z+=w*(8.4-p.y);}
#endif
#ifdef BOB
 p.y+=.05*sin(t*1.4+vK*30.);
#endif
#ifdef BREATHE
 p.y*=1.+.03*sin(t*1.1+vK*9.);
#endif
 // 떠날 때는 접히고 돌아올 때는 선다
 p.y=mix(-.6,p.y,k*k*(3.-2.*k));p.z*=k;p.x*=.4+.6*k;vec4 w=modelMatrix*instanceMatrix*vec4(p,1.);if(k<=.001)w.y-=500.;vP=w.xyz;vN=normalize(mat3(modelMatrix*instanceMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*w;}`;
const FS = lightGLSL + LIGHT + `varying vec3 vP,vN,vL;varying vec4 vC;varying float vK;varying vec2 vU;
void main(){setW(-vP.z);vec3 n=normalize(vN),v=normalize(cameraPosition-vP),L=hDir(),K=hKey(),l=abs(normalize(cross(dFdx(vL),dFdy(vL))));if(dot(n,v)<0.)n=-n;int R=int(vC.a*20.+.5);float d=length(cameraPosition-vP),nr=exp(-d*.03),dl=max(0.,dot(n,L)),fr=pow(1.-max(0.,dot(n,v)),4.),s=-vP.z,bk=max(0.,dot(-v,L));vec3 A=vC.rgb,up=env(normalize(n+vec3(0.,.7,0.)),5.),c;
 float x=mod(s+13.,26.)-13.,h=vP.y-roadY(s)-5.,near=hPool()*exp(-(x*x*.012+h*h*.030))*smoothstep(26.,9.,abs(vP.x-roadX(s)));vec3 E=up*1.4+K*(.22+.95*dl)+vec3(1.,.55,.22)*near*.8;vec2 f=l.x>.6?vL.zy:vL.xy;
 if(R==20){float w=vn(vL.xz*3.)*.5+vn(vL.xz*11.)*.5;A=mix(vec3(.050,.105,.030),vec3(.15,.17,.050),vn(vL.xz*.9+vK*9.))*(.5+w);c=A*E*1.5;}
 else if(R==18){float st=vn(f*.9+vK*7.),ag=smoothstep(.45,.75,vn(vec2(f.x*1.7,f.y*.5)+vK*5.));c=A*(.86+.20*st+.12*(vn(f*19.)-.5)*nr)*mix(1.,.70,ag*step(uHome,.5))*E*(.66+.34*smoothstep(0.,1.8,vL.y));}
 else if(R==16){vec2 g=vec2(vL.x/.30,(vL.y+abs(vL.z))/.42);float w=max(fwidth(g.x),fwidth(g.y)),b=abs(fract(g.x)-.5)*2.;A*=mix(1.,(.70+.5*h2(floor(g)))*(.55+.65*(1.-b*b))*(.75+.35*fract(g.y)),smoothstep(.9,.3,w));c=A*E;}
 else if(R==14){float on=vC.g*hLit(),cu=smoothstep(.30,.22,abs(vU.x-.5))*.8+.2;vec3 in_=mix(vec3(1.,.58,.24),vec3(1.,.74,.44),h1(floor(vK*50.)+floor(vL.x)))*(.30+.38*cu)*(.65+.45*vU.y);c=mix(vec3(.018,.022,.030)+env(reflect(-v,n),2.)*(.22+.6*fr),in_,on);}
 else if(R==12)c=A*(.92+.12*vn(f*7.))*E;
 else if(R==10){float w=vn(vec2(vL.x*5.+vL.z*4.,vL.y*1.3))*.6+vn(vec2(vL.x*16.+vL.z*13.,vL.y*4.))*.4;c=A*(.45+1.1*w)*E;}
 else if(R==8){vec2 q=vU*2.-1.;q.x*=1.+.6*abs(q.y);if(dot(q,q)>.95)discard;float ve=1.-.25*smoothstep(.10,.0,abs(q.x)),ao=.40+.60*smoothstep(.45,1.,vC.b);A=mix(vec3(.050,.115,.030),vec3(.13,.17,.035),vC.r)*(.85+.3*vK);if(vC.g>.5)A=mix(vec3(.55,.05,.22),vec3(.75,.12,.38),vC.r);c=A*ve*ao*(up*1.6+K*(.25+.85*dl)+vec3(1.,.55,.22)*near*.7)+A*K*1.3*pow(bk,3.)*ao;}
 else if(R==6)c=A*E*.7+env(reflect(-v,n),3.)*(.12+.5*fr);
 else if(R==4){float rb=.80+.20*cos(atan(vL.z,vL.x)*12.);c=mix(vec3(.34,.35,.36)*E*.5+A*.5*E,A*(.62+.55*max(0.,dot(n,v)))*(uHome<.5?1.05:.95),hLit());c*=mix(1.,rb,nr);}
 else if(R==3){float y=vP.y-roadY(s),b=vn(vec2(vL.y*2.6+.8*vn(vL.xz*.5),vK*9.)),w=vn(vec2(vL.x*2.+vL.z*1.7,vL.y*.35)),e=vn3(vL*1.7);A*=(.74+.30*b+.28*(w-.5))*(.72+.5*e)*(1.+.34*nr*(vn(vec2(vL.x*6.+vL.z*5.,vL.y*2.2))-.5)+.30*nr*(vn(vec2(vL.x*19.+vL.z*17.,vL.y*15.))-.5));c=A*E*(.70+.30*smoothstep(0.,2.5,vL.y));}
 else if(R==2){float a=atan(vL.z,vL.x),g=abs(fract(a*24./6.28318)-.5),bd=step(.5,fract(a*vC.b*10./6.28318+vL.y*.035));vec3 B=vK<.25?vec3(.72,.08,.045):vK<.45?vec3(.05,.20,.50):vK<.65?vec3(.86,.42,.04):vK<.85?vec3(.42,.07,.30):vec3(.05,.36,.33),D=vK<.5?vec3(.86,.66,.28):vec3(.82,.76,.66);A=mix(B,D,bd)*(1.-.30*smoothstep(.42,.5,g)*nr);
  // 불을 넣는 순간 얇은 천이 속에서부터 밝아진다
  float fl=smoothstep(.55,.95,sin(uT*.55+vK*40.))*(.8+.2*sin(uT*21.));c=A*(up*1.2+K*(.30+.85*dl))+A*K*.55*pow(bk,2.)+A*vec3(1.,.62,.26)*fl*2.2*exp(-max(0.,vL.y-1.)*.17);}
 else c=A*(up*1.7+K*(.55+.5*dl)+vec3(1.,.55,.22)*near)+A*K*1.1*pow(bk,3.);
 c+=boardLight(vP,n)*(A*1.1+.01);gl_FragColor=vec4(fogged(c,vP,0.),1.);}`;

/** 길을 마주 보는 집. 앞면이 z=0이고 뒤로 깊다. 벽, 지붕, 창틀, 덧창과 띠의 빛깔로 네 고장의 집이 된다 */
function house(w, floors, k, { wall, role = PLASTER, frame, shut, base, roof, tile = TILE, pitch = 3, eave = .45, lit = .6, front }) {
  const r = seed(k * 131 + 7), h = floors * 2.8 + .4, x = w / 2, D = 8, q = [[box(-x, x, -3, h, -D, 0), wall, role]], n = Math.max(2, Math.round(w / 2.6)), dx = w / n, door = Math.floor(r() * n);
  if (base) q.push([box(-x - .03, x + .03, -3, .95, -D - .03, .03), base, PLASTER]);
  const win = (X, Y, W, H, on) => { q.push([new T.PlaneGeometry(W, H).translate(X, Y + H / 2, .05), [0, on ? 1 : 0, 0], PANE], [box(X - W / 2 - .13, X + W / 2 + .13, Y + H, Y + H + .15, 0, .13), frame, TRIM], [box(X - W / 2 - .13, X + W / 2 + .13, Y - .13, Y, 0, .18), frame, TRIM], [box(X - .035, X + .035, Y, Y + H, .03, .09), frame, TRIM], ...[-1, 1].map((s) => [box(X + s * (W / 2 + .06) - .07, X + s * (W / 2 + .06) + .07, Y, Y + H, 0, .11), frame, TRIM])); if (shut) for (const s of [-1, 1]) q.push([box(X + s * (W / 2 + .42) - .28, X + s * (W / 2 + .42) + .28, Y - .04, Y + H + .04, .02, .09), shut, TRIM]); };
  for (let j = 0; j < floors; j++) for (let i = 0; i < n; i++) { const X = -x + dx * (i + .5), Y = j * 2.8 + 1.15; if (j === 0 && (front || i === door)) continue; win(X, Y, 1.05, 1.45, r() < lit); }
  const X = -x + dx * (door + .5);
  if (front) {   // 나무 기둥 사이로 온통 불이 새어 나오는 가게
    q.push([new T.PlaneGeometry(w - .9, 2.3).translate(0, 1.35, .04), [0, 1, 0], PANE], [box(-x, x, 2.55, 2.85, 0, 1.1), shut, BARK], [box(-x, x, 2.85, 2.93, 0, 1.15), shut, BARK]); for (let i = 0; i <= n * 2; i++) q.push([box(-x + .2 + i * (w - .4) / (n * 2) - .07, -x + .2 + i * (w - .4) / (n * 2) + .07, 0, 2.6, .02, .16), shut, BARK]); for (let i = 0; i <= 14; i++) q.push([box(-x + i * w / 14 - .03, -x + i * w / 14 + .03, 2.93, 3.7, 1.02, 1.08), shut, BARK]); q.push([box(-x, x, 3.7, 3.8, .98, 1.12), shut, BARK]);
  } else q.push([box(X - .5, X + .5, .1, 2.3, 0, .08), shut ?? [.20, .055, .045], TRIM], [box(X - .75, X + .75, -.6, .1, 0, .7), [.27, .26, .25], TRIM], [box(X - .62, X + .62, 2.3, 2.45, 0, .13), frame, TRIM]);
  const g = new T.Shape([[0, h], [D, h], [D / 2, h + pitch]].map(([a, b]) => new T.Vector2(a, b))); q.push([new T.ExtrudeGeometry(g, { depth: w, bevelEnabled: false }).rotateY(Math.PI / 2).translate(-x, 0, 0), wall, role]);
  const run = D / 2 + eave, len = Math.hypot(run, pitch * run / (D / 2)), an = Math.atan2(pitch, D / 2), th = tile === TURF ? .42 : .15; for (const s of [1, -1]) q.push([new T.BoxGeometry(w + eave * 1.6, th, len).rotateX(s * an).translate(0, h + pitch - Math.sin(an) * len / 2 + th * .4, -D / 2 + s * Math.cos(an) * len / 2), roof, tile]);
  if (tile === TURF) { for (let i = 0; i < 260; i++) { const t = r(), s = i % 2 ? 1 : -1, X0 = (r() - .5) * (w + eave), Y = h + pitch * (1 - t * run / (D / 2)) + .35, Z = -D / 2 + s * t * run, H = .22 + r() * .42, G = new T.BufferGeometry(); G.setAttribute("position", new T.Float32BufferAttribute([X0 - .06, Y, Z, X0 + .06, Y, Z, X0 + (r() - .5) * .3, Y + H, Z + s * .1], 3)); G.setAttribute("normal", new T.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0], 3)); q.push([G, [.10 + r() * .08, .15 + r() * .05, .045], PLANT]); } }
  else q.push([box(-x * .55 - .4, -x * .55 + .4, h + 1, h + pitch + .9, -D * .62 - .35, -D * .62 + .35), wall, role]);
  return weld(q);
}
/** 줄기에서 갈라진 가지 끝마다 잎이 모인 나무. 잎의 b에는 속에서 겉까지(그늘), g에는 꽃을 넣는다 */
function tree(k, bloom = 0) {
  const r = seed(k * 37 + 11), q = [], tips = [], grow = (p, d, l, w, n) => { const e = p.map((x, i) => x + d[i] * l); q.push([pipe(p, e, w, w * .7), [.13, .095, .070], BARK]); if (!n) return void tips.push(e); for (let j = 0; j < 3; j++) { const a = j * 2.09 + r() * 1.3, s = .55 + r() * .35, u = [d[0] * .6 + Math.cos(a) * s, d[1] * .7 + .25, d[2] * .6 + Math.sin(a) * s], m = Math.hypot(...u); grow(e, u.map((x) => x / m), l * .66, w * .6, n - 1); } }; grow([0, -.4, 0], [.03, 1, 0], 3.1, .27, 2);
  const c = tips.reduce((a, t) => a.map((x, i) => x + t[i] / tips.length), [0, 0, 0]), far = 3.9;
  for (let i = 0; i < 1000; i++) { const t = tips[i % tips.length], a = r() * 6.283, z = r() * 2 - 1, R = 1.75 * Math.cbrt(r()), m = Math.sqrt(1 - z * z), p = [t[0] + Math.cos(a) * m * R, t[1] + z * R * .85 + .3, t[2] + Math.sin(a) * m * R], n = new T.Vector3(p[0] - c[0], p[1] - c[1] + .8, p[2] - c[2]), o = Math.min(1, n.length() / far); n.normalize(); const g = new T.PlaneGeometry(.38, .58).rotateX(r() * 6.3).rotateY(r() * 6.3).translate(...p), N = g.attributes.normal; for (let j = 0; j < 4; j++) N.setXYZ(j, n.x, n.y, n.z); q.push([g, [r(), r() < bloom * o ? 1 : 0, o], LEAFY]); }
  return weld(q);
}
/** 삼각형 몇 장: [x, y, z] 아홉 숫자씩. 법선은 위를 본다 */
const shards = (P) => { const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(P, 3)); g.setAttribute("normal", new T.Float32BufferAttribute(P.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); return g; };
function palm() {
  const q = [], at = (t) => [2.2 * t * t, 9.5 * t, 0]; for (let i = 0; i < 9; i++) q.push([pipe(at(i / 9), at((i + 1) / 9), .26 - i * .012, .25 - i * .012), [.17, .14, .11], BARK]);
  for (let f = 0; f < 15; f++) { const a = f * 2.4, L = 3.7 + (f * 7 % 5) * .22, up = .9 - (f % 5) * .34, ca = Math.cos(a), sa = Math.sin(a), rib = (t) => [2.2 + ca * L * t, 9.5 + up * 2.2 * t - 2.9 * t * t, sa * L * t], P = []; for (let i = 0; i < 15; i++) { const t = i / 15, b = rib(t), e = rib(t + .055), w = 1.05 * Math.sin(Math.PI * Math.min(1, t * .8 + .18)); for (const s of [-1, 1]) P.push(...b, ...e, e[0] - sa * s * w + ca * .3, e[1] - w * .55, e[2] + ca * s * w + sa * .3); } q.push([shards(P), [.050 + f % 3 * .015, .115, .040], PLANT]); }
  return weld(q);
}

/** 고깃배. 뱃전의 줄과 조타실, 돛대까지. 앞이 -z다 */
function boat() {
  const P = [], I = [], M = 10, N = 18; for (let i = 0; i <= N; i++) for (let j = 0; j <= M; j++) { const z = i / N * 2 - 1, a = (j / M - .5) * Math.PI, w = 1.25 * (z < 0 ? Math.sqrt(1 - Math.pow(-z, 2.4)) : 1 - .18 * z * z), top = .95 + .75 * Math.pow(Math.max(0, -z), 2); P.push(Math.sin(a) * w, top - Math.pow(Math.cos(a), .6) * (1.25 + .5 * Math.max(0, -z)), z * 4.2); if (i < N && j < M) { const p = i * (M + 1) + j; I.push(p, p + M + 1, p + 1, p + 1, p + M + 1, p + M + 2); } }
  const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); const white = [.52, .52, .50], blue = [.05, .20, .34], iron = [.10, .11, .12];
  return [[g, blue, TRIM], [box(-1.0, 1.0, .55, .66, -2.6, 4.0), [.24, .20, .15], TRIM], [box(-1.27, -1.15, .80, 1.0, -1.2, 4.1), white, TRIM], [box(1.15, 1.27, .80, 1.0, -1.2, 4.1), white, TRIM], [box(-1.2, 1.2, .3, 1.0, 4.02, 4.14), white, TRIM], [box(-.75, .75, .6, 2.5, .4, 2.6), white, TRIM], [box(-.9, .9, 2.5, 2.65, .2, 2.8), [.42, .13, .06], TRIM], [box(-.62, .62, 1.6, 2.25, .37, .40), [.03, .05, .06], TRIM], [box(-.77, .77, 1.6, 2.25, .8, 2.2), [.03, .05, .06], TRIM], [pipe([0, .6, -1], [0, 5.2, -1], .07, .04), iron, METAL], [pipe([0, 5.0, -1], [0, 1.7, -4.1], .018), iron, METAL], [pipe([0, 5.0, -1], [0, 2.6, 2.4], .018), iron, METAL]];
}
const pod = () => [[0, 1, 0], [.943, -.333, 0], [-.471, -.333, .816], [-.471, -.333, -.816]].map((d) => [pipe(d.map((x) => -x * .1), d.map((x) => x * 1.7), .62, .40), [.34, .33, .31], PLASTER]);
const RED = [.52, .045, .030];
const tower = () => { const w = [.55, .54, .51], iron = [.2, .2, .2]; return [[new T.CylinderGeometry(1.5, 2.1, 12, 24).translate(0, 6, 0), w, PLASTER], ...[3, 8.2].map((y) => [new T.CylinderGeometry(2.0 - y * .05, 2.13 - y * .05, 2.2, 24).translate(0, y, 0), RED, PLASTER]), [new T.CylinderGeometry(2.3, 2.0, .5, 24).translate(0, 12.2, 0), w, TRIM], [new T.CylinderGeometry(1.0, 1.0, 1.9, 16).translate(0, 13.4, 0), [1., .84, .55], LAMP], [new T.ConeGeometry(1.5, 1.4, 20).translate(0, 15, 0), RED, TRIM], ...Array.from({ length: 12 }, (_, i) => [pipe([Math.cos(i * .5236) * 2.1, 12.4, Math.sin(i * .5236) * 2.1], [Math.cos(i * .5236) * 2.1, 13.4, Math.sin(i * .5236) * 2.1], .05), iron, METAL]), [new T.TorusGeometry(2.1, .06, 6, 32).rotateX(Math.PI / 2).translate(0, 13.4, 0), iron, METAL], [new T.CylinderGeometry(4.2, 4.8, 3, 20).translate(0, -1.2, 0), [.30, .29, .27], PLASTER]]; };
/** 울퉁불퉁한 돌기둥. f(y)가 반지름, wob가 울퉁불퉁한 정도 */
const crag = (f, H, wob, k, N = 26, M = 16) => { const P = [], I = []; for (let j = 0; j <= M; j++) for (let i = 0; i <= N; i++) { const a = i / N * 6.28318, y = j / M, w = 1 + wob * (Math.sin(a * 3 + k) * .5 + Math.sin(a * 5 - k * 2 + y * 4) * .3 + Math.sin(a * 11 + y * 9 + k) * .2), R = f(y) * w; P.push(Math.cos(a) * R, y * H, Math.sin(a) * R); if (i < N && j < M) { const p = j * (N + 1) + i; I.push(p, p + N + 1, p + 1, p + 1, p + N + 1, p + N + 2); } } const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g; };

export function buildHome(world, calm) {
  const { inst, put: lay, free, kinds } = world; Object.assign(U, { uStill: U.uStill ?? { value: calm ? 1 : 0 }, uReal: { value: new T.Vector4(-1e4, -1e4, 0, 0) }, uHome: { value: 0 } });
  const mats = {}, kind = (n, g, count, how = "") => { kinds[n] = inst(g.isBufferGeometry ? g : weld(g), count, mats[how] ??= mat(VS, FS, { side: T.DoubleSide, defines: how ? { [how]: 1 } : {} })); free.push(n); }, r0 = seed(77), iron = [.035, .040, .042];

  // 호이안: 노란 벽과 검은 나무 가게, 길을 가로질러 매단 비단 등, 강에 띄운 종이배 등불
  const WOOD = [.085, .045, .026], hoi = { frame: WOOD, shut: WOOD, roof: [.115, .070, .050], pitch: 2.5, eave: .8, front: true, lit: .8 }; [[9, [.60, .36, .085]], [10.5, [.66, .43, .14]], [8, [.52, .30, .070]]].forEach(([w, wall], i) => kind("aho" + i, house(w, 2, i + 1, { ...hoi, wall }), 50));
  const SILK = [[1., .46, .10], [1., .13, .075], [.98, .72, .26], [.90, .16, .46], [1., .30, .06], [.62, .66, .30], [1., .55, .16]], silk = (x, y, z, k, c) => [[new T.SphereGeometry(1, 18, 12).scale(k, k * (.72 + .5 * (c % 3) * .5), k).translate(x, y, z), SILK[c % 7], LAMP], [new T.CylinderGeometry(k * .34, k * .34, .07, 10).translate(x, y + k * (.72 + .25 * (c % 3)), z), WOOD, TRIM], [pipe([x, y - k * .8, z], [x, y - k * 1.9, z], .022, .05), SILK[c % 7].map((v) => v * .6), TRIM]];
  [0, 1].forEach((v) => { const q = [], sag = (x) => 7.0 + 1.5 * (x / 9.6) ** 2; for (let i = 0; i < 16; i++) { const a = -9.6 + i * 1.2; q.push([pipe([a, sag(a), 0], [a + 1.2, sag(a + 1.2), 0], .02), iron, METAL]); } for (let i = 0; i < 9; i++) { const x = -8 + i * 2; q.push([pipe([x, sag(x) - .5 - (i * 5 % 3) * .22, 0], [x, sag(x), 0], .02), iron, METAL], ...silk(x, sag(x) - .95 - (i * 5 % 3) * .22, 0, .42 + (i * 7 % 4) * .055, i * 3 + v * 2)); } kind("alan" + v, q, 14, "SWAY"); });
  kind("adrop", [0, 1, 2].flatMap((i) => silk(0, 2.05 - i * .02, (i - 1) * 1.7, .30, i * 2 + 1)), 60);
  kind("aboat", [[box(-.22, .22, 0, .30, -.22, .22), [1., .55, .20], LAMP], [box(-.42, .42, -.05, .02, -.42, .42), SILK[3], TRIM]], 220, "BOB"); kind("aarec", palm(), 60);
  kind("asamp", [...boat().slice(0, 2).map(([g, , a]) => [g.scale(.85, .55, 1.05), [.11, .070, .045], a]), ...silk(0, 1.5, -2.2, .36, 1), [pipe([0, .2, -2.2], [0, 2.1, -2.2], .03), WOOD, BARK]], 14, "BOB"); kind("abloom", tree(3, .8), 26);

  // 카파도키아: 바람이 깎은 돌기둥과 굴집, 하늘에 가득한 열기구
  // 원뿔은 밑이 넓고 빗물 골이 패였다. 꼭대기의 단단한 돌은 몇에만 비스듬히 얹혔다
  [0, 1, 2].forEach((v) => { const q = [], one = (x, z, H, R, k, hat) => { const f = (y) => R * (1.12 * Math.pow(1 - y, 1.25) + .10 * (1 - y) + .05), g = crag(f, H, .24, k, 40, 22); q.push([g.translate(x, -1.2, z), [.60, .435, .315], ROCK]); if (hat) q.push([crag((y) => R * .31 * Math.pow(1 - y, .7) + .02, R * .52, .22, k + 2, 16, 6).rotateZ(.10).translate(x, H * .87 - 1.2, z), [.33, .225, .17], ROCK]); for (let i = 0; i < 4 + v; i++) { const y = .10 + (i * 5 % 7) * .075, a = k + i * 2.1, d = f(y) * (1 + .24 * (Math.sin(a * 3 + k) * .5 + Math.sin(a * 5 - k * 2 + y * 4) * .3 + Math.sin(a * 11 + y * 9 + k) * .2)); q.push([box(-.24, .24, -.40, .40, -.5, .07).rotateY(Math.PI / 2 - a).translate(x + Math.cos(a) * d, y * H - 1.2, z + Math.sin(a) * d), [.055, .036, .026], TRIM]); } }; one(0, 0, 11 + v * 2.2, 4.6 + v * .5, v * 2 + 1, v === 1); if (v) one(5.0, 3.0, 7.5 + v, 3.6, v + 5, v === 2); if (v > 1) one(-4.6, 3.4, 6, 3.2, 8); kind("bcone" + v, q, 60); });
  { const env = new T.LatheGeometry([[.95, 0], [1.9, 1.6], [3.9, 4.6], [5.4, 7.6], [5.9, 10], [5.3, 12.4], [3.6, 14.3], [1.6, 15.2], [0, 15.4]].map((p) => new T.Vector2(...p)), 40); kind("bball", [[env, [.5, .5, .4], CLOTH], [box(-.65, .65, -3.6, -2.5, -.65, .65), [.26, .15, .070], BARK], ...[[-1, -1], [-1, 1], [1, -1], [1, 1]].map(([x, z]) => [pipe([x * .6, -2.6, z * .6], [x * .66, .1, z * .66], .025), iron, METAL])], 46, "DRIFT"); }
  kind("bbush", tree(5), 40);

  // 페로 제도: 풀 지붕을 인 검은 집, 돌담, 누운 양, 바다에서 솟은 바위
  const tar = { role: BARK, wall: [.050, .046, .046], frame: [.56, .56, .53], roof: [.1, .14, .04], tile: TURF, pitch: 3.2, eave: .35, lit: .75, base: [.42, .42, .40] }; [[8, tar], [10, { ...tar, wall: [.27, .050, .036] }], [7, { ...tar, shut: [.07, .16, .20] }]].forEach(([w, st], i) => kind("cturf" + i, house(w, 1, i + 11, st), 30));
  kind("cwall", Array.from({ length: 44 }, (_, i) => { const z = -6.4 + (i % 22) * .6, y = i < 22 ? .22 : .60; return [new T.IcosahedronGeometry(.36, 1).scale(1.0, .62 + r0() * .2, .95 + r0() * .2).rotateY(r0() * 6).translate((r0() - .5) * .12, y, z + (i < 22 ? 0 : .3)), [.20 + r0() * .06, .20, .195], ROCK]; }), 50);
  kind("csheep", [[new T.SphereGeometry(1, 20, 14).scale(.60, .48, .92).translate(0, .34, 0), [.52, .49, .43], PLASTER], ...Array.from({ length: 64 }, (_, i) => { const y = 1 - (i + .5) / 64 * 1.5, a = i * 2.4, m = Math.sqrt(Math.max(0, 1 - y * y)); return [new T.IcosahedronGeometry(.13 + r0() * .06, 1).translate(Math.cos(a) * m * .60, .34 + y * .48, Math.sin(a) * m * .92), [.50 + r0() * .10, .48 + r0() * .08, .42 + r0() * .07], PLASTER]; }), [new T.SphereGeometry(.22, 14, 10).scale(1, 1, 1.2).translate(.06, .58, -.90), [.50, .47, .41], PLASTER], [new T.SphereGeometry(.24, 14, 10).scale(.78, .85, 1.45).translate(.10, .52, -1.18), [.055, .050, .050], TRIM], ...[-1, 1].map((s) => [new T.SphereGeometry(.10, 8, 6).scale(1.5, .5, .8).translate(.10 + s * .25, .64, -1.02), [.055, .050, .050], TRIM])], 60, "BREATHE");
  kind("cstack", [[crag((y) => 17 * Math.pow(1 - y, .8) + .4, 66, .34, 2, 44, 30), [.105, .115, .110], ROCK], [crag((y) => 8 * Math.pow(1 - y, .9) + .3, 30, .34, 5, 30, 20).translate(19, 0, 9), [.10, .11, .105], ROCK]], 3);

  // 발랑솔: 라벤더 이랑, 돌로 지은 농가, 뾰족한 삼나무
  kind("llow", (() => { const S = [], H = []; for (let i = 0; i < 230; i++) { const z = (r0() - .5) * 13, a = r0() * 6.28, l = .30 + r0() * .42, h = .42 + r0() * .24, x = Math.cos(a) * l * .30, X = Math.cos(a) * l * 1.15, Z = z + Math.sin(a) * l * .7, w = .040; S.push(x, 0, z, x + .03, 0, z, X, h, Z); H.push(X - w, h - .02, Z - w * .5, X + w, h - .02, Z + w * .5, X + X * .22, h + .26 + r0() * .1, Z, X - w * .5, h - .02, Z + w, X + w * .5, h - .02, Z - w, X + X * .22, h + .26, Z); } return [[shards(S), [.115, .165, .080], PLANT], [shards(H.slice(0, H.length / 2 - H.length / 2 % 18)), [.30, .155, .56], PLANT], [shards(H.slice(H.length / 2 - H.length / 2 % 18)), [.43, .25, .66], PLANT]]; })(), 260);
  kind("lmas", house(15, 2, 21, { wall: [.46, .36, .245], frame: [.44, .40, .33], shut: [.20, .25, .42], roof: [.38, .175, .095], pitch: 2.1 }), 4); kind("lcyp", (() => { const r = seed(5), q = [[pipe([0, -.5, 0], [0, 1.4, 0], .18), [.13, .095, .07], BARK]]; for (let i = 0; i < 700; i++) { const y = r(), a = r() * 6.28, R = (1.15 * Math.sin(Math.PI * Math.pow(y, .55)) + .08) * (.75 + .25 * r()), n = new T.Vector3(Math.cos(a), .35, Math.sin(a)).normalize(), g = new T.PlaneGeometry(.34, .75).rotateX(-.2).rotateY(Math.PI / 2 - a + r() - .5).translate(Math.cos(a) * R, .8 + y * 9.4, Math.sin(a) * R), N = g.attributes.normal; for (let j = 0; j < 4; j++) N.setXYZ(j, n.x, n.y, n.z); q.push([g, [r() * .4, 0, .55 + .45 * r()], LEAFY]); } return q; })(), 26);

  // 나자레: 파란 띠와 황토 띠를 두른 흰 집, 절벽 위의 요새와 붉은 등대
  const naz = { wall: [.66, .65, .61], frame: [.60, .59, .55], roof: [.46, .17, .080], pitch: 2.0, eave: .35 }; [[9, 2, [.055, .17, .42], [.06, .20, .38]], [10.5, 3, [.62, .40, .075], [.07, .20, .12]], [8, 2, [.055, .17, .42], [.42, .05, .035]], [9.5, 2, [.40, .38, .36], [.06, .20, .38]]].forEach(([w, f, base, shut], i) => kind("nhou" + i, house(w, f, i + 31, { ...naz, base, shut }), 60));
  kind("ncliff", [[crag((y) => 19 * (1 - .22 * y) + 2.2 * Math.sin(y * 17) * (1 - y), 15, .22, 3, 60, 26).scale(1, 1, 1.35), [.47, .345, .215], ROCK], [new T.CylinderGeometry(15, 15.6, .8, 40).scale(1, 1, 1.3).translate(0, 15, 0), [.10, .14, .045], TURF], [box(-7, 5, 14.6, 19.4, -8, 7), [.50, .43, .33], PLASTER], ...[[-7, -8], [5, -8], [-7, 7], [5, 7]].map(([x, z]) => [new T.CylinderGeometry(.8, .8, 1.9, 12).translate(x, 19.4, z), [.50, .43, .33], PLASTER]), [new T.CylinderGeometry(1.35, 1.5, 4.6, 20).translate(-5, 21.4, -3), [.60, .57, .50], PLASTER], [new T.CylinderGeometry(1.75, 1.75, .35, 20).translate(-5, 23.8, -3), RED, TRIM], [new T.CylinderGeometry(1.1, 1.1, 1.8, 14).translate(-5, 24.8, -3), RED, TRIM], [new T.SphereGeometry(1.25, 18, 9, 0, 6.2832, 0, 1.6).translate(-5, 25.6, -3), RED, TRIM], [pipe([-5, 26.6, -3], [-5, 28, -3], .06), iron, METAL]], 2);
  kind("sboat", boat(), 24); kind("swall", [[box(-.28, .28, -2.6, .62, -3.27, 3.27), [.58, .56, .51], PLASTER], [box(-.36, .36, .62, .76, -3.27, 3.27), [.46, .43, .38], PLASTER]], 130);
  { const wing = (k) => shards([0, 0, -.22, 0, 0, .22, k * .8, .12, -.10, k * .8, .12, -.10, 0, 0, .22, k * 1.5, .02, .28]); kind("sgull", [[wing(1), [.50, .51, .53], TRIM], [wing(-1), [.50, .51, .53], TRIM], [new T.SphereGeometry(.16, 10, 8).scale(1, .9, 3.2), [.56, .56, .56], TRIM]], 40, "DRIFT"); }

  // 바두섬: 바다 위로 뻗은 나무 잔교, 말뚝 위의 풀 지붕 오두막, 야자
  { const q = [], w = [.20, .135, .085], st = [.36, .27, .155]; for (const x of [-3, 0, 3]) for (const z of [-3, 3]) q.push([pipe([x, -5, z], [x, 1, z], .16), w, BARK]); q.push([box(-4, 4, .8, 1.05, -4, 4.8), w, BARK], [box(-3, 3, 1.05, 3.6, -3, 3), [.27, .185, .115], BARK], [new T.PlaneGeometry(2.0, 1.9).translate(-1.0, 2.2, 3.03), [0, 1, 0], PANE], [new T.PlaneGeometry(1.1, 2.2).translate(1.5, 2.2, 3.03), [0, 1, 0], PANE], [new T.PlaneGeometry(1.4, 1.2).rotateY(Math.PI / 2).translate(3.03, 2.4, 0), [0, 1, 0], PANE], [new T.PlaneGeometry(1.4, 1.2).rotateY(-Math.PI / 2).translate(-3.03, 2.4, 0), [0, 1, 0], PANE], [new T.ConeGeometry(5.9, 4.2, 4, 6).rotateY(Math.PI / 4).translate(0, 5.5, 0), st, BARK], [new T.SphereGeometry(.24, 12, 9).translate(3.4, 2.3, 4.2), [1., .66, .32], LAMP]); kind("mhut", q, 34); }
  kind("mpost", [[pipe([0, -4, 0], [0, 1.15, 0], .13), [.20, .135, .085], BARK], [new T.SphereGeometry(.20, 12, 9).translate(0, 1.32, 0), [1., .66, .32], LAMP]], 90); kind("mpalm", palm(), 40); kind("misle", [[crag((y) => 13 * Math.sqrt(1 - y) + .2, 2.4, .14, 4, 30, 8), [.44, .39, .30], ROCK]], 10);

  const face = (side) => -side * Math.PI / 2, any = (n, k) => n + Math.floor(k);
  /** 땅의 높이에 맞춰 놓는다 */
  const on = (w) => (k, s, u, h, ...a) => lay(k, s, u, h + rise[w](u, s), ...a), [P0, P1, P2, P3, P4] = [0, 1, 2, 3, 4].map(on);
  /** 13m마다 놓는 것들 */
  return {
    boat, pod, tower,
    hoian(i, side, s, r) {
      if (side > 0 && i % 2 === 0) lay(any("alan", i / 2 % 2), s, 0, 0, 0, 1);
      if (side < 0) { for (let k = 0; k < 2; k++) if (r() < .92) { P0(any("aho", r() * 3), s + k * 6.5 + 1, -(12.0 + r() * .5), 0, face(side), [.70, 1, 1]); lay("adrop", s + k * 6.5 + 1, -10.6, 0, 0, 1); } if (r() < .35) P0("abloom", s + 4, -10.6, 0, r() * 6, .42 + r() * .12); if (r() < .7) P0(any("aho", r() * 3), s + 5, -(26 + r() * 5), 0, face(side), 1.15); return; }
      for (let k = 0; k < 5; k++) P0("aboat", s + r() * 13, 12 + r() * r() * 20, .12, r() * 3, .9 + r() * .7); if (i % 5 === 1) P0("asamp", s, 15.5 + r() * 4, .15, .25 - r() * .5, 1); if (r() < .30) P0("aarec", s + 3, 9.2, 0, r() * 6, .62 + r() * .15);
      if (r() < .95) lay(any("aho", r() * 3), s + 4, 40 + r() * 3, -.6, face(side), [1, 1, 1]); if (r() < .4) lay("aarec", s + 9, 37, -.8, r() * 6, .8);
    },
    cappadocia(i, side, s, r) {
      if (r() < .62) P1(any("bcone", r() * 3), s + r() * 8, side * (15 + r() * 7), -.4, r() * 6, .62 + r() * .42); if (r() < .75) P1(any("bcone", r() * 3), s + r() * 10, side * (32 + r() * 22), -1, r() * 6, 1.0 + r() * .7); if (r() < .4) P1("bbush", s + r() * 10, side * (10.5 + r() * 5), 0, r() * 6, .22 + r() * .18);
      if (r() < .42) lay("bball", s + r() * 10, side * (17 + r() * 24), 13 + r() * 22, r() * 6, .72 + r() * .25); if (r() < .45) lay("bball", s + r() * 10, side * (44 + r() * 40), 20 + r() * 34, r() * 6, 1); if (side > 0 && i % 7 === 4) lay("bball", s, (r() - .5) * 8, 25 + r() * 6, r() * 6, .8);
    },
    faroe(i, side, s, r) {
      if (side < 0) { if (i % 3 !== 1) P2(any("cturf", r() * 3), s + 3, -(14.5 + r() * 2), -.1, face(side) + (r() - .5) * .25, 1); if (r() < .55) P2(any("cturf", r() * 3), s + 8, -(29 + r() * 10), -.4, face(side) + (r() - .5) * .5, 1); }
      else { P2("cwall", s + 6.5, 10.6, 0, 0, 1); if (i === 7 || i === 22) lay("cstack", s, 95, -38, r() * 6, i > 9 ? 1.1 : .9); }
      if (r() < .8) for (let k = 0, x = s + r() * 8, u = side < 0 ? 9.9 : 14 + r() * 8; k < 1 + r() * 3; k++) P2("csheep", x + k * 1.7 + r(), side * (u + r() * 2.2), .12, r() * 6.3, 1.05 + r() * .3);
      if (r() < .35) P2("csheep", s + r() * 9, side < 0 ? -(24 + r() * 22) : 15 + r() * 9, 0, r() * 6.3, 1);
    },
    valensole(i, side, s, r) {
      for (let k = 0; k < 5; k++) P3("llow", s + 6.5, side * (10.55 + k * 2.3), -.05, 0, [1.05, .92 + r() * .16, 1.02]);
      if (i % 13 === (side > 0 ? 3 : 9)) { P3("lmas", s, side * 40, 0, face(side) + side * .35, 1.1); for (let k = 0; k < 4; k++) P3("lcyp", s - 16 + k * 3.4, side * (31 + k * .6), 0, r() * 6, .85 + r() * .3); } if (r() < .07) P3("bbush", s, side * (24 + r() * 30), 0, r() * 6, 1.1 + r() * .4);
    },
    nazare(i, side, s, r) {
      if (side > 0) {
        for (const k of [0, 6.5]) lay("swall", s + k + 3.25, 11.4, 0, 0, 1); if (i === 9) lay("ncliff", s + 5, 41, -4.2, -.25, 1);
        if (r() < .34 && s < 80) lay("sboat", s + r() * 10, 27 + r() * 55, -2.7, r() * 6.3, 1.1 + r() * .6); if (r() < .4) lay("sgull", s + r() * 13, 12 + r() * 26, 9 + r() * 16, r() * 6.3, .9 + r() * .5); return;
      }
      P4(any("nhou", r() * 4), s + 6.5, -(13.0 + r() * .5), 0, face(side), [1.18, 1, 1]); if (r() < .9) P4(any("nhou", r() * 4), s + 3, -(28 + r() * 4), 1.5, face(side), 1); if (r() < .85) P4(any("nhou", r() * 4), s + 9, -(43 + r() * 6), 4, face(side), 1.05); if (r() < .7) P4(any("nhou", r() * 4), s + 5, -(58 + r() * 6), 8, face(side), 1.1);
    },
    vaadhoo(i, side, s, r) {
      lay("mpost", s, side * 7.75, 0, 0, 1); lay("mpost", s + 6.5, side * 7.75, 0, 0, 1);
      if (i % 3 === (side > 0 ? 0 : 1)) lay("mhut", s, side * (18 + r() * 5), -.8, face(side) + (r() - .5) * .5, 1); if (i % 5 === (side > 0 ? 3 : 1)) { const u = side * (40 + r() * 18); lay("misle", s, u, -2.4, r() * 6, 1); for (let k = 0; k < 4; k++) lay("mpalm", s + (r() - .5) * 13, u + (r() - .5) * 13, -.5, r() * 6, .9 + r() * .4); }
    },
  };
}
