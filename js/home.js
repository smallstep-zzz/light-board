// 세상에 있지만 가 보지 않은 곳: 종이 달밤, 스르르 잠든 밤, 파도 속으로가 시작하고 끝나는 여섯 곳. 까닭은 design.md의 기획표에 있다
// uHome: 0 호이안의 보름밤, 1 카파도키아의 새벽, 2 페로 제도의 저녁, 3 발랑솔의 라벤더 밭, 4 나자레의 낮, 5 바두섬의 밤바다
// uReal: x 첫머리의 풍경이 변해 버린 데까지(m), y 끝에서 풍경이 돌아온 데까지(m), z와 w는 그때 하늘이 바뀐 정도(0~1)
import * as T from "three";
import { TAME } from "./sky.js";
import { U, lightGLSL, mat } from "./world.js";
import { box, pipe, weld } from "./parts.js";
import { slopeY, trackGLSL } from "./track.js";
import { row } from "./town.js";

const [DYE, TURF, PLASTER, TILE, PANE, TRIM, BARK, LEAFY, METAL, LAMP, ROCK, CLOTH, PLANT] = [19, 20, 18, 16, 14, 12, 10, 8, 6, 4, 3, 2, 1].map((x) => x / 20);   // 역할. DYE는 놓인 자리마다 빛깔이 달라진다(r 무엇인가 / 10, g 밝기)
const SHUT = [0, 1, 0], BASE = [.1, 1, 0], HULL = [.2, 1, 0], WALL = [.3, 1, 0], BOARD = [.4, 1, 0], WOOL = (g) => [.5, g, 0];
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
  float y=au-7.7+.35*(vn(vec2(s*.13,3.))-.5),k=smoothstep(.46,.54,abs(fract((y+.42*sin(s*1.35))/1.5)-.5)*2.);vec2 q=vec2(y,s)*9.;float j=smoothstep(.30,.5,max(abs(fract(q.x)-.5),abs(fract(q.y)-.5)))*smoothstep(.9,.2,fwidth(q.y));k=mix(k,.35,.75*smoothstep(.55,.72,vn(vec2(s*.21,y*.5+4.))));vec3 w=mix(vec3(.50,.48,.43),vec3(.055,.058,.065),mix(k,.5,smoothstep(.3,1.,fs)))*(.85+.3*h2(floor(q))*nr)*(1.-.35*j)*E;o=mix(w,o,smoothstep(11.6,11.6+aa,au));}
 else o=vec3(0.);
 if(uHome<4.5&&uHome>1.5&&uHome<3.5){vec3 w=vec3(.17,.145,.115)*(.6+.8*vn(p.xz*13.)*nr+.2*g);o=mix(w*E,o,smoothstep(8.0,8.7,au+.7*(vn(p.xz*1.7)-.5)));}
 return mix(o*(uHome>4.5?1.:1.-.35*exp(-(au-7.5)*2.)),c,1.-smoothstep(7.5-aa,7.5+aa,au));}`;

const VS = trackGLSL + LIGHT + `attribute vec4 paint;uniform float uT,uStill;varying vec3 vP,vN,vL;varying vec4 vC;varying float vK;varying vec2 vU;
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
 p.y=mix(-.6,p.y,k*k*(3.-2.*k));p.z*=k;p.x*=.4+.6*k;vec4 w=modelMatrix*instanceMatrix*vec4(p,1.);if(k<=.001)w.y-=500.;if(uHome>3.5&&uHome<4.5&&s<470.){float K=slopeX(s),u=(o.x-roadX(s))*sqrt(1.+K*K),q=s+u*K/sqrt(1.+K*K);u=(o.x-roadX(q))*sqrt(1.+K*K);w.y-=hRise(u,q)*(1.-homeAt(q));}/* 바다가 마을을 삼킬 때 땅과 함께 가라앉는다 */vP=w.xyz;vN=normalize(mat3(modelMatrix*instanceMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*w;}`;
const FS = lightGLSL + LIGHT + `varying vec3 vP,vN,vL;varying vec4 vC;varying float vK;varying vec2 vU;
/** 같은 모양을 여러 번 놓아도 자리마다 빛깔이 다르다. 0 덧창과 문, 1 벽 밑의 띠, 2 뱃전, 3 회벽, 4 널벽, 5 양털 */
vec3 dye(int S,float k){
 if(S==0)return uHome<.5?(k<.6?vec3(.085,.045,.026):k<.8?vec3(.050,.075,.050):vec3(.13,.070,.040)):uHome<2.5?(k<.4?vec3(.55,.55,.52):k<.6?vec3(.07,.16,.24):k<.8?vec3(.30,.06,.04):vec3(.10,.17,.09)):k<.24?vec3(.055,.17,.40):k<.42?vec3(.06,.19,.11):k<.56?vec3(.40,.06,.04):k<.72?vec3(.24,.13,.065):k<.92?vec3(.42,.45,.44):vec3(.09,.27,.32);
 if(S==1)return k<.30?vec3(.60,.59,.55):k<.52?vec3(.055,.17,.42):k<.70?vec3(.60,.39,.080):k<.86?vec3(.36,.35,.33):vec3(.36,.12,.070);
 if(S==2)return k<.3?vec3(.05,.20,.34):k<.5?vec3(.50,.07,.045):k<.7?vec3(.58,.40,.06):k<.85?vec3(.06,.26,.16):vec3(.50,.50,.47);
 if(S==3)return uHome<.5?(k<.3?vec3(.60,.36,.085):k<.55?vec3(.68,.46,.16):k<.72?vec3(.50,.27,.075):k<.93?vec3(.55,.42,.22):vec3(.27,.38,.38)):k<.58?vec3(.66,.65,.61):k<.72?vec3(.64,.58,.47):k<.82?vec3(.62,.50,.43):k<.92?vec3(.60,.52,.27):vec3(.47,.56,.60);
 if(S==4)return k<.40?vec3(.050,.046,.046):k<.60?vec3(.27,.050,.036):k<.75?vec3(.115,.070,.042):k<.88?vec3(.060,.105,.070):vec3(.42,.41,.38);
 return k<.62?vec3(.52,.49,.43):k<.80?vec3(.30,.27,.24):k<.92?vec3(.17,.115,.080):vec3(.070,.062,.060);}
void main(){setW(-vP.z);vec3 n=normalize(vN),v=normalize(cameraPosition-vP),L=hDir(),K=hKey(),l=abs(normalize(cross(dFdx(vL),dFdy(vL))));if(dot(n,v)<0.)n=-n;int R=int(vC.a*20.+.5);float K0=floor(vK*61.);float d=length(cameraPosition-vP),nr=exp(-d*.03),dl=max(0.,dot(n,L)),fr=pow(1.-max(0.,dot(n,v)),4.),s=-vP.z,bk=max(0.,dot(-v,L));vec3 A=vC.rgb;if(R==19){int S=int(vC.r*10.+.5);A=dye(S,fract(K0*.618+float(S)*.37))*vC.g*(.90+.18*h1(K0+5.));R=S==0||S==2?12:S==4?10:18;}vec3 up=env(normalize(n+vec3(0.,.7,0.)),5.),c;
 float x=mod(s+13.,26.)-13.,h=vP.y-roadY(s)-5.,near=hPool()*exp(-(x*x*.012+h*h*.030))*smoothstep(26.,9.,abs(vP.x-roadX(s)));vec3 E=up*1.4+K*(.22+.95*dl)+vec3(1.,.55,.22)*near*.8;vec2 f=l.x>.6?vL.zy:vL.xy;
 if(R==20){float w=vn(vL.xz*3.)*.5+vn(vL.xz*11.)*.5;A=mix(vec3(.050,.105,.030),vec3(.15,.17,.050),vn(vL.xz*.9+vK*9.))*(.5+w);c=A*E*1.5;}
 else if(R==18){float st=vn(f*.9+vK*7.),ag=smoothstep(.45,.75,vn(vec2(f.x*1.7,f.y*.5)+vK*5.));c=A*(.86+.20*st+.12*(vn(f*19.)-.5)*nr)*mix(1.,.70,ag*step(uHome,.5))*E*(.66+.34*smoothstep(0.,1.8,vL.y));}
 else if(R==16){vec2 g=l.x>l.z?vec2(vL.z/.30,(vL.y+abs(vL.x))/.42):vec2(vL.x/.30,(vL.y+abs(vL.z))/.42);A*=.72+.50*h1(K0+2.);A=mix(A,A.ggg*vec3(1.15,1.,.85),.45*h1(K0+8.));A*=1.-.35*smoothstep(.55,.75,vn(vL.xz*.7+K0));float w=max(fwidth(g.x),fwidth(g.y)),b=abs(fract(g.x)-.5)*2.;A*=mix(1.,(.70+.5*h2(floor(g)))*(.55+.65*(1.-b*b))*(.75+.35*fract(g.y)),smoothstep(.9,.3,w));c=A*E;}
 else if(R==14){float on=vC.g*hLit()*(vC.r>0.?step(fract(vC.r+h1(K0+3.)),vC.b):1.),cu=smoothstep(.30,.22,abs(vU.x-.5))*.8+.2;vec3 in_=mix(vec3(1.,.58,.24),vec3(1.,.74,.44),h1(floor(vK*50.)+floor(vL.x)))*(.30+.38*cu)*(.65+.45*vU.y);c=mix(vec3(.018,.022,.030)+env(reflect(-v,n),2.)*(.22+.6*fr),in_,on);}
 else if(R==12)c=A*(.92+.12*vn(f*7.))*E;
 else if(R==10){float w=vn(vec2(vL.x*5.+vL.z*4.,vL.y*1.3))*.6+vn(vec2(vL.x*16.+vL.z*13.,vL.y*4.))*.4;c=A*(.45+1.1*w)*E;}
 else if(R==8){vec2 q=vU*2.-1.;q.x*=1.+.6*abs(q.y);if(dot(q,q)>.95)discard;float ve=1.-.25*smoothstep(.10,.0,abs(q.x)),ao=.40+.60*smoothstep(.45,1.,vC.b);A=mix(vec3(.050,.115,.030),vec3(.13,.17,.035),vC.r)*(.85+.3*vK);if(vC.g>.5)A=mix(vec3(.55,.05,.22),vec3(.75,.12,.38),vC.r);c=A*ve*ao*(up*1.6+K*(.25+.85*dl)+vec3(1.,.55,.22)*near*.7)+A*K*1.3*pow(bk,3.)*ao;}
 else if(R==6)c=A*E*.7+env(reflect(-v,n),3.)*(.12+.5*fr);
 else if(R==4){float rb=.80+.20*cos(atan(vL.z,vL.x)*12.);c=mix(vec3(.34,.35,.36)*E*.5+A*.5*E,A*(.62+.55*max(0.,dot(n,v)))*(uHome<.5?1.05:.95),hLit());c*=mix(1.,rb,nr);}
 else if(R==3){float y=vP.y-roadY(s),b=vn(vec2(vL.y*2.6+.8*vn(vL.xz*.5),vK*9.)),w=vn(vec2(vL.x*2.+vL.z*1.7,vL.y*.35)),e=vn3(vL*1.7);A*=(.80+.36*h1(K0+4.))*mix(vec3(1.),vec3(1.07,.97,.86),h1(K0+6.));A*=(.74+.30*b+.28*(w-.5))*(.72+.5*e)*(1.+.34*nr*(vn(vec2(vL.x*6.+vL.z*5.,vL.y*2.2))-.5)+.30*nr*(vn(vec2(vL.x*19.+vL.z*17.,vL.y*15.))-.5));c=A*E*(.70+.30*smoothstep(0.,2.5,vL.y));}
 else if(R==2){float a=atan(vL.z,vL.x),g=abs(fract(a*24./6.28318)-.5),sy=fract(vK*7.31),bd=sy<.35?step(.5,fract(a*vC.b*10./6.28318+vL.y*.035)):sy<.55?step(.5,fract(vL.y*.19)):sy<.75?step(.5,fract(vL.y*.15+abs(fract(a*6./6.28318)-.5)*.9)):sy<.88?step(.5,fract(a*3./6.28318+vL.y*.11)):step(abs(vL.y-7.5),1.7);vec3 B=vK<.25?vec3(.72,.08,.045):vK<.45?vec3(.05,.20,.50):vK<.65?vec3(.86,.42,.04):vK<.85?vec3(.42,.07,.30):vec3(.05,.36,.33),D=vK<.5?vec3(.86,.66,.28):vec3(.82,.76,.66);A=mix(B,D,bd)*(1.-.30*smoothstep(.42,.5,g)*nr);
  // 불을 넣는 순간 얇은 천이 속에서부터 밝아진다
  float fl=smoothstep(.55,.95,sin(uT*.55+vK*40.))*(.8+.2*sin(uT*21.));c=A*(up*1.2+K*(.30+.85*dl))+A*K*.55*pow(bk,2.)+A*vec3(1.,.62,.26)*fl*2.2*exp(-max(0.,vL.y-1.)*.17);}
 else c=A*(up*1.7+K*(.55+.5*dl)+vec3(1.,.55,.22)*near)+A*K*1.1*pow(bk,3.);
 c+=boardLight(vP,n)*(A*1.1+.01);gl_FragColor=vec4(fogged(c,vP,0.),1.);}`;

/** 길을 마주 보는 집의 조각들. 앞면이 z=0이고 뒤로 깊다. 창의 자리와 덧창이 열린 모양을 집마다 흩는다. 격자로 늘어선 창이 복사한 티를 가장 크게 낸다
 *  top: ridge 용마루가 길과 나란하다, gable 박공이 길을 본다, flat 옥상. ground: door, shop(차양), wide(큰 나무문), front(통째로 열린 나무 가게) */
function house(w, floors, k, { wall = WALL, role = DYE, frame = [.60, .59, .55], shut = SHUT, base, roof = [.46, .17, .080], tile = TILE, pitch = 2, eave = .35, lit = .6, ground = "door", top = "ridge", balcony = 0, wash = 0, flue = true, D = 8, leaves = true }) {
  const r = seed(k * 131 + 7), h = floors * 2.8 + .4, x = w / 2, q = [[box(-x, x, -3, h, -D, 0), wall, role]], n = Math.max(1, Math.round(w / 2.75)), sr = shut === SHUT ? DYE : TRIM, wd = Array.from({ length: n }, () => .72 + r() * .56), sum = wd.reduce((a, b) => a + b), cx = []; wd.reduce((a, b) => (cx.push(-x + .15 + (a + b / 2) / sum * (w - .3)), a + b), 0);
  if (base) q.push([box(-x - .03, x + .03, -3, .7 + r() * .5, -D - .03, .03), base, base === BASE ? DYE : PLASTER]);
  // side: 0 앞면, -1과 1은 옆면. how: 덧창 0 없음, 1 활짝, 2 닫힘, 3 한 짝만
  const win = (X, Y, W, H, how = 0, side = 0) => { const p = (g, c, a) => q.push([side ? g.rotateY(side * Math.PI / 2).translate(side * x, 0, -D / 2) : g, c, a]), leaf = (a, b) => p(box(a, b, Y - .04, Y + H + .04, .02, .10), shut, sr);
    p(new T.PlaneGeometry(W, H).translate(X, Y + H / 2, .05), [.02 + r() * .97, 1, lit], PANE); p(box(X - W / 2 - .13, X + W / 2 + .13, Y + H, Y + H + .15, 0, .13), frame, TRIM); p(box(X - W / 2 - .13, X + W / 2 + .13, Y - .13, Y, 0, .18), frame, TRIM); if (W > .8) p(box(X - .035, X + .035, Y, Y + H, .03, .09), frame, TRIM); for (const s of [-1, 1]) p(box(X + s * (W / 2 + .06) - .07, X + s * (W / 2 + .06) + .07, Y, Y + H, 0, .11), frame, TRIM);
    if (how === 2) { leaf(X - W / 2, X - .01); leaf(X + .01, X + W / 2); } else if (how) for (const s of how === 3 ? [-1] : [-1, 1]) leaf(X + s * (W / 2 + .39) - .25, X + s * (W / 2 + .39) + .25); if (how === 3) leaf(X + .01, X + W / 2); };
  const how = () => { if (!leaves) return 0; const a = r(); return a < .46 ? 1 : a < .66 ? 2 : a < .80 ? 3 : 0; }, door = Math.floor(r() * n), bal = balcony ? Math.floor(r() * n) : -1, tall = 1.3 + r() * .3;
  for (let j = 0; j < floors; j++) for (let i = 0; i < n; i++) { const X = cx[i], Y = j * 2.8 + 1.15; if (j === 0 && (ground !== "door" || i === door)) continue;
    if (j && i === bal && j <= balcony) { win(X, Y - .75, 1.05, 2.1, how()); q.push([box(X - .95, X + .95, Y - .95, Y - .80, 0, .95), frame, TRIM], [box(X - .95, X + .95, Y + .12, Y + .18, .86, .92), [.05, .055, .06], METAL]); for (let b = 0; b <= 9; b++) q.push([box(X - .93 + b * .206 - .015, X - .93 + b * .206 + .015, Y - .8, Y + .14, .875, .905), [.05, .055, .06], METAL]); continue; }
    const a = r(); if (a < .10 && n > 1) continue; a < .24 ? win(X, Y + .45, .62, .75, r() < .4 ? 2 : 0) : win(X, Y + (j === floors - 1 ? .05 : 0), .85 + r() * .25, j === floors - 1 && floors > 2 ? tall - .3 : tall, how()); }
  // 길을 따라 달리면 옆면이 먼저 보인다
  for (const side of [-1, 1]) for (let j = 0; j < floors; j++) for (const X of [-D * .24, D * .24]) if (r() < .42) win(X + r() * .6 - .3, j * 2.8 + 1.2, .8, 1.15, how(), side);
  const X = cx[door];
  if (ground === "front") {   // 나무 기둥 사이로 온통 불이 새어 나오는 가게. 칸마다 열리고 닫힌 것이 다르다
    const m = n * 2, step = (w - .4) / m, by = 1 + Math.floor(r() * 3); for (let i = 0; i < m; i++) { const a = -x + .2 + i * step; if (r() < .15) q.push([box(a, a + step, .1, 2.55, .02, .07), shut, sr]); else q.push([new T.PlaneGeometry(step, 2.3).translate(a + step / 2, 1.35, .04), [0, 1, 0], PANE]); } for (let i = 0; i <= m; i++) q.push([box(-x + .2 + i * step - .07, -x + .2 + i * step + .07, 0, 2.6, .02, .16), shut, sr]);
    if (by < 3) q.push([box(-x, x, 2.55, 2.85, 0, 1.1), shut, sr], [box(-x, x, 3.7, 3.8, .98, 1.12), shut, sr], ...Array.from({ length: by === 1 ? 15 : 6 }, (_, i, z = by === 1 ? 14 : 5) => [box(-x + i * w / z - .03, -x + i * w / z + .03, 2.85, 3.7, 1.02, 1.08), shut, sr])); else q.push([new T.BoxGeometry(w * .9, .10, 1.5).rotateX(.42).translate(0, 2.75, .62), roof, TILE]);
  } else if (ground === "shop") { q.push([new T.PlaneGeometry(w * .62, 1.7).translate(-w * .12, 1.25, .05), [.3, 1, lit], PANE], [box(w * .24, w * .24 + .95, .1, 2.3, 0, .08), shut, sr]); const m = 9; for (let i = 0; i < m; i++) q.push([new T.BoxGeometry(w * .74 / m, .06, 1.5).rotateX(.40).translate(-w * .12 + (i - 4) * w * .74 / m, 2.55, .68), i % 2 ? [.60, .58, .53] : HULL, i % 2 ? TRIM : DYE]); }
  else if (ground === "wide") q.push([box(-w * .30, w * .06, 0, 2.35, 0, .08), shut, sr], [box(-w * .125, -w * .115, 0, 2.35, .08, .10), [.03, .03, .03], TRIM], [box(w * .22, w * .22 + .95, .1, 2.2, 0, .08), shut, sr]);
  else { q.push([box(X - .5, X + .5, .1, 2.3, 0, .08), shut, sr], [box(X - .75, X + .75, -.6, .1, 0, .7), [.27, .26, .25], TRIM], [box(X - .62, X + .62, 2.3, 2.45, 0, .13), frame, TRIM]); if (r() < .6) for (const [a, z] of [[X + .95, .42], [X + 1.35, .34]]) q.push([new T.CylinderGeometry(.19, .13, .34, 9).translate(a, .12, z), [.40, .17, .09], TRIM], [new T.IcosahedronGeometry(.27, 1).scale(1, 1.2, 1).translate(a, .50, z), [.045, .12, .030], TRIM]); }
  if (top === "flat") { for (const [a, b, c, d] of [[-x, x, -.18, 0], [-x, x, -D, -D + .18], [-x, -x + .18, -D, 0], [x - .18, x, -D, 0]]) q.push([box(a, b, h, h + .75, c, d), wall, role]); q.push([box(x * .1, x * .75, h, h + 2.0, -D + .6, -D * .5), wall, role]); }
  else if (top === "gable") { const P = pitch * Math.max(.8, w / D), g = new T.Shape([[-x, h], [x, h], [0, h + P]].map(([a, b]) => new T.Vector2(a, b))); q.push([new T.ExtrudeGeometry(g, { depth: D, bevelEnabled: false }).translate(0, 0, -D), wall, role]); const run = x + eave, an = Math.atan2(P, x), len = run / Math.cos(an); for (const s of [1, -1]) q.push([new T.BoxGeometry(len, .15, D + eave * 1.6).rotateZ(-s * an).translate(s * run / 2, h + P - Math.sin(an) * len / 2 + .06, -D / 2), roof, tile]); if (w > 5.5) win(0, h + .1, .6, .7); }
  else {
    const g = new T.Shape([[0, h], [D, h], [D / 2, h + pitch]].map(([a, b]) => new T.Vector2(a, b))); q.push([new T.ExtrudeGeometry(g, { depth: w, bevelEnabled: false }).rotateY(Math.PI / 2).translate(-x, 0, 0), wall, role]);
    const run = D / 2 + eave, len = Math.hypot(run, pitch * run / (D / 2)), an = Math.atan2(pitch, D / 2), th = tile === TURF ? .42 : .15; for (const s of [1, -1]) q.push([new T.BoxGeometry(w + eave * 1.6, th, len).rotateX(s * an).translate(0, h + pitch - Math.sin(an) * len / 2 + th * .4, -D / 2 + s * Math.cos(an) * len / 2), roof, tile]);
    if (tile === TURF) for (let i = 0; i < 260; i++) { const t = r(), s = i % 2 ? 1 : -1, X0 = (r() - .5) * (w + eave), Y = h + pitch * (1 - t * run / (D / 2)) + .35, Z = -D / 2 + s * t * run, H = .22 + r() * .42, G = new T.BufferGeometry(); G.setAttribute("position", new T.Float32BufferAttribute([X0 - .06, Y, Z, X0 + .06, Y, Z, X0 + (r() - .5) * .3, Y + H, Z + s * .1], 3)); G.setAttribute("normal", new T.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0], 3)); q.push([G, [.10 + r() * .08, .15 + r() * .05, .045], PLANT]); }
  }
  if (flue && top !== "flat") { const a = (r() - .5) * w * .7, z = -D * (.35 + r() * .3); q.push([box(a - .38, a + .38, h + .6, h + pitch + .5 + r() * .8, z - .32, z + .32), wall, role], [box(a - .46, a + .46, h + pitch + .5, h + pitch + .62, z - .4, z + .4), roof, TRIM]); }
  if (wash) { const y = top === "flat" ? h + 1.9 : 4.75, z = top === "flat" ? -1.2 : .55, C = [[.62, .60, .56], [.10, .22, .42], [.55, .10, .07], [.60, .46, .15], [.30, .40, .36]]; q.push([pipe([-x * .85, y, z], [x * .85, y, z], .018), [.2, .2, .2], TRIM]); if (top === "flat") for (const s of [-1, 1]) q.push([pipe([s * x * .85, h, z], [s * x * .85, y + .1, z], .04), [.2, .2, .2], TRIM]); for (let a = -x * .8; a < x * .75;) { const W = .35 + r() * .8, H = .5 + r() * .8; if (r() < .8) q.push([box(a, a + W, y - H, y, z - .02, z + .02), C[Math.floor(r() * 5)], TRIM]); a += W + .1 + r() * .4; } }
  return q;
}
/** 높이가 다른 두 채를 잇는다. 한 채는 길에서 물러난다 */
const pair = (wa, a, wb, b, back) => [...a.map(([g, ...c]) => [g.translate(-wb / 2, 0, 0), ...c]), ...b.map(([g, ...c]) => [g.translate(wa / 2, 0, -back), ...c])];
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
function boat(dyed) {
  const P = [], I = [], M = 10, N = 18; for (let i = 0; i <= N; i++) for (let j = 0; j <= M; j++) { const z = i / N * 2 - 1, a = (j / M - .5) * Math.PI, w = 1.25 * (z < 0 ? Math.sqrt(1 - Math.pow(-z, 2.4)) : 1 - .18 * z * z), top = .95 + .75 * Math.pow(Math.max(0, -z), 2); P.push(Math.sin(a) * w, top - Math.pow(Math.cos(a), .6) * (1.25 + .5 * Math.max(0, -z)), z * 4.2); if (i < N && j < M) { const p = i * (M + 1) + j; I.push(p, p + M + 1, p + 1, p + 1, p + M + 1, p + M + 2); } }
  const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); const white = [.52, .52, .50], blue = dyed ? HULL : [.05, .20, .34], iron = [.10, .11, .12];
  return [[g, blue, dyed ? DYE : TRIM], [box(-1.0, 1.0, .55, .66, -2.6, 4.0), [.24, .20, .15], TRIM], [box(-1.27, -1.15, .80, 1.0, -1.2, 4.1), white, TRIM], [box(1.15, 1.27, .80, 1.0, -1.2, 4.1), white, TRIM], [box(-1.2, 1.2, .3, 1.0, 4.02, 4.14), white, TRIM], [box(-.75, .75, .6, 2.5, .4, 2.6), white, TRIM], [box(-.9, .9, 2.5, 2.65, .2, 2.8), [.42, .13, .06], TRIM], [box(-.62, .62, 1.6, 2.25, .37, .40), [.03, .05, .06], TRIM], [box(-.77, .77, 1.6, 2.25, .8, 2.2), [.03, .05, .06], TRIM], [pipe([0, .6, -1], [0, 5.2, -1], .07, .04), iron, METAL], [pipe([0, 5.0, -1], [0, 1.7, -4.1], .018), iron, METAL], [pipe([0, 5.0, -1], [0, 2.6, 2.4], .018), iron, METAL]];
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
  const INK = [.085, .045, .026], SILK = [[1., .46, .10], [1., .13, .075], [.98, .72, .26], [.90, .16, .46], [1., .30, .06], [.62, .66, .30], [1., .55, .16]], silk = (x, y, z, k, c) => [[new T.SphereGeometry(1, 18, 12).scale(k, k * (.72 + .5 * (c % 3) * .5), k).translate(x, y, z), SILK[c % 7], LAMP], [new T.CylinderGeometry(k * .34, k * .34, .07, 10).translate(x, y + k * (.72 + .25 * (c % 3)), z), INK, TRIM], [pipe([x, y - k * .8, z], [x, y - k * 1.9, z], .022, .05), SILK[c % 7].map((v) => v * .6), TRIM]];
  // 폭, 층수, 가게 앞, 지붕 방향이 다른 여덟 채. 이웃한 세 채는 서로 다르다(row)
  const WOOD = [.085, .045, .026], hoi = (w, f, k, o) => house(w, f, k, { frame: WOOD, roof: [.115, .070, .050], pitch: 2.5, eave: .8, ground: "front", lit: .9, D: 9, ...o }), HOI = [8.6, 6.2, 9.6, 4.8, 7.2, 9.4, 5.6, 8.0];
  [hoi(8.6, 2, 1, { balcony: 1 }), hoi(6.2, 2, 2, { pitch: 1.9 }), hoi(9.6, 1, 3, { pitch: 3.1 }), hoi(4.8, 2, 4, { top: "gable", eave: .5 }), hoi(7.2, 2, 5, { ground: "door", lit: .5 }), pair(5.4, hoi(5.4, 2, 6, {}), 4.0, hoi(4.0, 1, 7, { pitch: 1.7 }), .9), hoi(5.6, 1, 8, { ground: "wide", pitch: 2.8 }), hoi(8.0, 2, 9, { ground: "shop", balcony: 1, pitch: 2.1 })].forEach((g, i) => kind("aho" + i, g, 34));
  // 한 번뿐인 건물: 화교 회관의 문
  { const T0 = [.30, .055, .035], W0 = [.62, .42, .30], q = [[box(-5.6, 5.6, 0, 3.6, -.7, 0), W0, PLASTER], [box(-2.6, 2.6, 3.6, 5.4, -.7, 0), W0, PLASTER]]; for (const [x, w, h] of [[0, 1.25, 2.9], [-3.9, .8, 2.3], [3.9, .8, 2.3]]) q.push([box(x - w, x + w, 0, h, .0, .05), [.04, .022, .016], TRIM], [new T.PlaneGeometry(w * 1.5, h * .8).translate(x, h * .45, .07), [0, 1, 0], PANE]); for (const [w, y, z] of [[6.4, 3.7, 1.1], [3.3, 5.5, 1.0]]) for (const s of [-1, 1]) q.push([new T.BoxGeometry(w * 2, .16, z * 1.25).rotateX(s * .55).translate(0, y + .25, -.35 + s * z * .5), [.10, .16, .10], TILE]); for (const [x, y] of [[6.4, 3.95], [3.3, 5.75]]) for (const s of [-1, 1]) q.push([pipe([s * (x - .5), y, -.35], [s * (x + .35), y + .75, -.35], .14, .04), T0, TRIM]); for (const x of [-2.6, 2.6]) q.push(...silk(x, 2.5, .8, .42, 1)); kind("agate", q, 2); }
  // 등줄: 처진 깊이, 등의 수와 간격, 크기가 줄마다 다르다
  [0, 1, 2, 3, 4].forEach((v) => { const r = seed(v * 53 + 9), q = [], dip = 1.0 + v * 5 % 4 * .32, off = (v - 2) * .7, sag = (x) => 8.6 - dip * (1 - ((x - off) / 9.6) ** 2); for (let i = 0; i < 16; i++) { const a = -9.6 + i * 1.2; q.push([pipe([a, sag(a), 0], [a + 1.2, sag(a + 1.2), 0], .02), iron, METAL]); } for (let x = -8.4 + r() * 1.2; x < 8.4; x += 1.1 + r() * 1.9 + (r() < .15 ? 1.6 : 0)) { const d = .12 + r() * r() * 1.1, k = .27 + r() * .32; q.push([pipe([x, sag(x) - d, 0], [x, sag(x), 0], .02), iron, METAL], ...silk(x, sag(x) - d - k, 0, k, Math.floor(r() * 21))); } kind("alan" + v, q, 6, "SWAY"); });
  [[1], [3], [2], [4]].forEach(([n], v) => { const r = seed(v * 71 + 5), q = []; for (let i = 0; i < n; i++) q.push(...silk((r() - .5) * .3, 2.35 - r() * .7, (i - (n - 1) / 2) * (.9 + r() * .8), .22 + r() * .16, Math.floor(r() * 21))); kind("adrop" + v, q, 30); });
  kind("aboat", [[box(-.22, .22, 0, .30, -.22, .22), [1., .55, .20], LAMP], [box(-.42, .42, -.05, .02, -.42, .42), SILK[3], TRIM]], 220, "BOB"); kind("aarec", palm(), 60);
  kind("asamp", [...boat().slice(0, 2).map(([g, , a]) => [g.scale(.85, .55, 1.05), [.11, .070, .045], a]), ...silk(0, 1.5, -2.2, .36, 1), [pipe([0, .2, -2.2], [0, 2.1, -2.2], .03), WOOD, BARK]], 14, "BOB"); kind("abloom", tree(3, .8), 26);

  // 카파도키아: 바람이 깎은 돌기둥과 굴집, 하늘에 가득한 열기구
  // 원뿔은 밑이 넓고 빗물 골이 패였다. 꼭대기의 단단한 돌은 몇에만 비스듬히 얹혔다
  [0, 1, 2, 3, 4].forEach((v) => { const q = [], one = (x, z, H, R, k, hat) => { const f = (y) => R * (1.12 * Math.pow(1 - y, 1.25) + .10 * (1 - y) + .05), g = crag(f, H, .24, k, 40, 22); q.push([g.translate(x, -1.2, z), [.60, .435, .315], ROCK]); if (hat) q.push([crag((y) => R * .31 * Math.pow(1 - y, .7) + .02, R * .52, .22, k + 2, 16, 6).rotateZ(.10).translate(x, H * .87 - 1.2, z), [.33, .225, .17], ROCK]); for (let i = 0; i < 4 + v; i++) { const y = .10 + (i * 5 % 7) * .075, a = k + i * 2.1, d = f(y) * (1 + .24 * (Math.sin(a * 3 + k) * .5 + Math.sin(a * 5 - k * 2 + y * 4) * .3 + Math.sin(a * 11 + y * 9 + k) * .2)); q.push([box(-.24, .24, -.40, .40, -.5, .07).rotateY(Math.PI / 2 - a).translate(x + Math.cos(a) * d, y * H - 1.2, z + Math.sin(a) * d), [.055, .036, .026], TRIM]); } }; [() => one(0, 0, 11, 4.6, 1), () => { one(0, 0, 13.2, 5.1, 3, true); one(5.0, 3.0, 8.5, 3.6, 6); }, () => { one(0, 0, 15.4, 5.6, 5); one(5.0, 3.0, 9.5, 3.6, 7, true); one(-4.6, 3.4, 6, 3.2, 8); }, () => { one(0, 0, 8.4, 6.4, 11); one(-3.6, -2.6, 11.5, 3.0, 13, true); }, () => { for (const [x, z, H, R] of [[0, 0, 9.6, 2.7], [3.7, .8, 12.4, 2.9], [7.0, -.6, 7.8, 2.5], [-3.2, 1.4, 6.6, 2.4]]) one(x, z, H, R, x + 17, H > 9 && H < 10); }][v](); kind("bcone" + v, q, 40); });
  { const env = new T.LatheGeometry([[.95, 0], [1.9, 1.6], [3.9, 4.6], [5.4, 7.6], [5.9, 10], [5.3, 12.4], [3.6, 14.3], [1.6, 15.2], [0, 15.4]].map((p) => new T.Vector2(...p)), 40); kind("bball", [[env, [.5, .5, .4], CLOTH], [box(-.65, .65, -3.6, -2.5, -.65, .65), [.26, .15, .070], BARK], ...[[-1, -1], [-1, 1], [1, -1], [1, 1]].map(([x, z]) => [pipe([x * .6, -2.6, z * .6], [x * .66, .1, z * .66], .025), iron, METAL])], 46, "DRIFT"); }
  kind("bbush", tree(5), 40);

  // 페로 제도: 풀 지붕을 인 검은 집, 돌담, 누운 양, 바다에서 솟은 바위
const fro = (w, f, k, o) => house(w, f, k, { wall: BOARD, frame: [.56, .56, .53], roof: [.1, .14, .04], tile: TURF, pitch: 3.2, eave: .35, lit: .55, base: [.42, .42, .40], D: 7, ...o }), FAR = [8, 10.4, 5.6, 9.2, 6.8];
  [fro(8, 1, 11, {}), pair(6.6, fro(6.6, 1, 12, {}), 3.8, fro(3.8, 1, 13, { pitch: 2.1, D: 5, flue: false }), 1.2), fro(5.6, 1, 14, { pitch: 3.8, ground: "wide", flue: false }), fro(9.2, 2, 15, { tile: TILE, roof: [.07, .075, .08], pitch: 2.8 }), fro(6.8, 1, 16, { top: "gable", tile: TILE, roof: [.23, .05, .035], pitch: 3.6 })].forEach((g, i) => kind("cturf" + i, g, 22));
  // 한 번뿐인 건물: 검은 널벽에 흰 종탑을 얹은 교회
  kind("ckirk", (() => { const q = house(6.4, 1, 17, { wall: [.050, .046, .046], role: BARK, frame: [.56, .56, .53], roof: [.1, .14, .04], tile: TURF, pitch: 4.2, base: [.42, .42, .40], lit: 1, D: 6, flue: false, leaves: false }), W = [.56, .56, .53]; q.push([box(3.0, 5.4, -3, 7.4, -4.2, -1.8), [.050, .046, .046], BARK], [box(3.2, 5.2, 7.4, 9.4, -4.0, -2.0), W, TRIM], [new T.PlaneGeometry(.8, 1.2).translate(4.2, 8.4, -1.97), [0, 1, 0], PANE], [new T.ConeGeometry(1.75, 3.6, 4).rotateY(Math.PI / 4).translate(4.2, 11.2, -3), [.055, .06, .065], TRIM], [box(4.16, 4.24, 13, 14.1, -3.04, -2.96), W, TRIM], [box(3.9, 4.5, 13.55, 13.63, -3.04, -2.96), W, TRIM]); return q; })(), 2);
  // 돌담은 쌓은 높이가 들쭉날쭉하고 군데군데 무너졌다
  [0, 1, 2].forEach((v) => kind("cwall" + v, Array.from({ length: 48 }, (_, i) => { const z = -6.6 + (i % 24) * .575, up = i >= 24, gone = up && (v === 1 ? Math.abs(z - 2) < 2.2 : v === 2 ? z < -2 && r0() < .7 : r0() < .12), k = .26 + r0() * .20; return gone ? null : [new T.IcosahedronGeometry(k, 1).scale(1.0 + r0() * .3, .66 + r0() * .3, 1 + r0() * .4).rotateY(r0() * 6).translate((r0() - .5) * .22, up ? .56 + r0() * .14 : .18, z + (r0() - .5) * .25), [.17 + r0() * .10, .18 + r0() * .05, .165 + r0() * .05], ROCK]; }).filter(Boolean), 24));
  kind("csheep", [[new T.SphereGeometry(1, 20, 14).scale(.60, .48, .92).translate(0, .34, 0), WOOL(1), DYE], ...Array.from({ length: 64 }, (_, i) => { const y = 1 - (i + .5) / 64 * 1.5, a = i * 2.4, m = Math.sqrt(Math.max(0, 1 - y * y)); return [new T.IcosahedronGeometry(.13 + r0() * .06, 1).translate(Math.cos(a) * m * .60, .34 + y * .48, Math.sin(a) * m * .92), WOOL(.94 + r0() * .2), DYE]; }), [new T.SphereGeometry(.22, 14, 10).scale(1, 1, 1.2).translate(.06, .58, -.90), WOOL(.95), DYE], [new T.SphereGeometry(.24, 14, 10).scale(.78, .85, 1.45).translate(.10, .52, -1.18), [.055, .050, .050], TRIM], ...[-1, 1].map((s) => [new T.SphereGeometry(.10, 8, 6).scale(1.5, .5, .8).translate(.10 + s * .25, .64, -1.02), [.055, .050, .050], TRIM])], 60, "BREATHE");
  kind("cstack", [[crag((y) => 17 * Math.pow(1 - y, .8) + .4, 66, .34, 2, 44, 30), [.105, .115, .110], ROCK], [crag((y) => 8 * Math.pow(1 - y, .9) + .3, 30, .34, 5, 30, 20).translate(19, 0, 9), [.10, .11, .105], ROCK]], 3);

  // 발랑솔: 라벤더 이랑, 돌로 지은 농가, 뾰족한 삼나무
  kind("llow", (() => { const S = [], H = []; for (let i = 0; i < 230; i++) { const z = (r0() - .5) * 13, a = r0() * 6.28, l = .30 + r0() * .42, h = .42 + r0() * .24, x = Math.cos(a) * l * .30, X = Math.cos(a) * l * 1.15, Z = z + Math.sin(a) * l * .7, w = .040; S.push(x, 0, z, x + .03, 0, z, X, h, Z); H.push(X - w, h - .02, Z - w * .5, X + w, h - .02, Z + w * .5, X + X * .22, h + .26 + r0() * .1, Z, X - w * .5, h - .02, Z + w, X + w * .5, h - .02, Z - w, X + X * .22, h + .26, Z); } return [[shards(S), [.115, .165, .080], PLANT], [shards(H.slice(0, H.length / 2 - H.length / 2 % 18)), [.30, .155, .56], PLANT], [shards(H.slice(H.length / 2 - H.length / 2 % 18)), [.43, .25, .66], PLANT]]; })(), 260);
  const mas = (w, f, k, o) => house(w, f, k, { wall: [.46, .36, .245], role: PLASTER, frame: [.44, .40, .33], shut: [.20, .25, .42], roof: [.38, .175, .095], pitch: 2.1, ...o }); kind("lmas0", pair(10, mas(10, 2, 21, {}), 6, mas(6, 1, 22, { ground: "wide" }), 1), 3); kind("lmas1", pair(6, mas(6, 1, 23, { top: "gable", ground: "wide" }), 9, mas(9, 2, 24, { shut: [.16, .26, .20] }), -1.5), 3); kind("lcyp", (() => { const r = seed(5), q = [[pipe([0, -.5, 0], [0, 1.4, 0], .18), [.13, .095, .07], BARK]]; for (let i = 0; i < 700; i++) { const y = r(), a = r() * 6.28, R = (1.15 * Math.sin(Math.PI * Math.pow(y, .55)) + .08) * (.75 + .25 * r()), n = new T.Vector3(Math.cos(a), .35, Math.sin(a)).normalize(), g = new T.PlaneGeometry(.34, .75).rotateX(-.2).rotateY(Math.PI / 2 - a + r() - .5).translate(Math.cos(a) * R, .8 + y * 9.4, Math.sin(a) * R), N = g.attributes.normal; for (let j = 0; j < 4; j++) N.setXYZ(j, n.x, n.y, n.z); q.push([g, [r() * .4, 0, .55 + .45 * r()], LEAFY]); } return q; })(), 26);

  // 나자레: 파란 띠와 황토 띠를 두른 흰 집, 절벽 위의 요새와 붉은 등대
  const naz = (w, f, k, o) => house(w, f, k, { base: BASE, lit: 0, ...o }), NAZ = [7.4, 8.8, 5.6, 10.4, 8.2, 9.6, 6.6, 9.4, 4.9, 11.2];
  [naz(7.4, 2, 31, {}), naz(8.8, 3, 32, { top: "gable", balcony: 2 }), naz(5.6, 2, 33, { top: "gable", ground: "wide" }), naz(10.4, 2, 34, { balcony: 1, ground: "shop" }), naz(8.2, 3, 35, { top: "flat", wash: 1 }), pair(5.4, naz(5.4, 3, 36, { flue: false }), 4.2, naz(4.2, 1, 37, { pitch: 1.4, ground: "wide" }), .6), naz(6.6, 1, 38, { pitch: 1.8 }), naz(9.4, 3, 39, { balcony: 2, wash: 1, pitch: 1.6 }), naz(4.9, 3, 40, { top: "gable", balcony: 1 }), pair(6.4, naz(6.4, 2, 41, { wash: 1 }), 4.8, naz(4.8, 2, 42, { top: "flat", ground: "shop" }), 1.8)].forEach((g, i) => kind("nhou" + i, g, 34));
  // 한 번뿐인 건물: 파란 타일을 두른 작은 예배당
  kind("nchap", (() => { const W = [.68, .67, .63], B = [.055, .16, .38], S = [.42, .36, .27], sh = new T.Shape([[-3.8, 0], [3.8, 0], [3.8, 5.4], [2.6, 6.0], [1.7, 7.4], [1.7, 9.6], [0, 11.0], [-1.7, 9.6], [-1.7, 7.4], [-2.6, 6.0], [-3.8, 5.4]].map((p) => new T.Vector2(...p))), q = [[new T.ExtrudeGeometry(sh, { depth: .7, bevelEnabled: false }).translate(0, 0, -.7), W, PLASTER], [box(-3.6, 3.6, -3, 5.2, -11, -.7), W, PLASTER], [box(-3.84, 3.84, -3, 1.3, -11.02, .03), B, PLASTER], [box(-.95, .95, 0, 2.9, .02, .10), [.13, .055, .03], TRIM], [new T.CircleGeometry(.95, 20, 0, Math.PI).translate(0, 2.9, .10), [.13, .055, .03], TRIM], [new T.CircleGeometry(.62, 24).translate(0, 5.0, .04), [.5, 0, 0], PANE], [new T.TorusGeometry(.66, .09, 6, 28).translate(0, 5.0, .05), S, TRIM], [box(-.6, .6, 7.6, 9.3, .01, .05), [.05, .06, .08], TRIM], [new T.CylinderGeometry(.16, .40, .62, 12).translate(0, 8.5, .18), [.30, .20, .07], METAL], [box(-.05, .05, 11, 12.3, -.4, -.3), S, TRIM], [box(-.38, .38, 11.75, 11.85, -.4, -.3), S, TRIM]]; for (const s of [-1, 1]) q.push([box(s * 3.8 - .16, s * 3.8 + .16, 0, 5.5, -.7, .12), S, TRIM], [box(s * 1.35 - .14, s * 1.35 + .14, 0, 3.0, 0, .16), S, TRIM], [new T.BoxGeometry(4.3, .15, 10.6).rotateZ(-s * .42).translate(s * 1.9, 6.0, -5.9), [.46, .17, .080], TILE]); return q; })(), 2);
  // 뭍에 올려 둔 배와 받침
  kind("nskif", [...boat(true).slice(0, 5).map(([g, ...c]) => [g.translate(0, 1.0, 0), ...c]), ...[-2.2, 2.0].map((z) => [box(-1.0, 1.0, 0, .32, z - .14, z + .14), [.20, .13, .08], BARK])], 6);
  kind("ncliff", [[crag((y) => 19 * (1 - .22 * y) + 2.2 * Math.sin(y * 17) * (1 - y), 15, .22, 3, 60, 26).scale(1, 1, 1.35), [.47, .345, .215], ROCK], [new T.CylinderGeometry(15, 15.6, .8, 40).scale(1, 1, 1.3).translate(0, 15, 0), [.10, .14, .045], TURF], [box(-7, 5, 14.6, 19.4, -8, 7), [.50, .43, .33], PLASTER], ...[[-7, -8], [5, -8], [-7, 7], [5, 7]].map(([x, z]) => [new T.CylinderGeometry(.8, .8, 1.9, 12).translate(x, 19.4, z), [.50, .43, .33], PLASTER]), [new T.CylinderGeometry(1.35, 1.5, 4.6, 20).translate(-5, 21.4, -3), [.60, .57, .50], PLASTER], [new T.CylinderGeometry(1.75, 1.75, .35, 20).translate(-5, 23.8, -3), RED, TRIM], [new T.CylinderGeometry(1.1, 1.1, 1.8, 14).translate(-5, 24.8, -3), RED, TRIM], [new T.SphereGeometry(1.25, 18, 9, 0, 6.2832, 0, 1.6).translate(-5, 25.6, -3), RED, TRIM], [pipe([-5, 26.6, -3], [-5, 28, -3], .06), iron, METAL]], 2);
  kind("sboat", boat(true), 24);
  // 바닷가 담: 길의 비탈을 따라 이어진다. 통담, 낮은 턱에 난간, 물가로 내려가는 트인 데
  { const W = [.58, .56, .51], C = [.46, .43, .38], I = [.30, .32, .33], cap = (h, a = -3.29, b = 3.29) => [[box(-.28, .28, -2.6, h, a, b), W, PLASTER], [box(-.36, .36, h, h + .13, a, b), C, PLASTER]], bar = (y) => [box(-.03, .03, y - .03, y + .03, -3.29, 3.29), I, METAL]; kind("swall0", cap(.62), 80); kind("swall1", [...cap(.05), bar(.95), bar(.60), ...[-2.6, -.9, .8, 2.5].map((z) => [box(-.04, .04, .1, .98, z - .04, z + .04), I, METAL])], 80); kind("swall2", [...cap(.62, -3.29, -1.5), ...cap(.62, 1.5, 3.29), [box(-.30, .30, -2.6, -.05, -1.5, 1.5), C, PLASTER], ...[-1.7, 1.7].map((z) => [box(-.42, .42, -.4, 1.05, z - .24, z + .24), W, PLASTER])], 24); }
  { const wing = (k) => shards([0, 0, -.22, 0, 0, .22, k * .8, .12, -.10, k * .8, .12, -.10, 0, 0, .22, k * 1.5, .02, .28]); kind("sgull", [[wing(1), [.50, .51, .53], TRIM], [wing(-1), [.50, .51, .53], TRIM], [new T.SphereGeometry(.16, 10, 8).scale(1, .9, 3.2), [.56, .56, .56], TRIM]], 40, "DRIFT"); }

  // 바두섬: 바다 위로 뻗은 나무 잔교, 말뚝 위의 풀 지붕 오두막, 야자
  // 오두막 넷: 네모 지붕, 둥근 지붕, 길쭉한 집, 두 채를 이은 집
  [0, 1, 2, 3].forEach((v) => { const r = seed(v * 41 + 3), w = [.20, .135, .085], st = [.36 - v % 2 * .07, .27 - v % 2 * .05, .155], one = (cx, cz, a, b, h, round) => { const q = []; for (const x of [-a, 0, a]) for (const z of [-b, b]) q.push([pipe([x, -5, z], [x, 1, z], .16), w, BARK]); q.push([box(-a - 1, a + 1, .8, 1.05, -b - .8, b + 1.9), w, BARK], [box(-a, a, 1.05, h, -b, b), [.27, .185, .115], BARK], [new T.PlaneGeometry(a * .7, 1.9).translate(-a * .4, 2.2, b + .03), [.02 + r() * .9, 1, .8], PANE], [new T.PlaneGeometry(1.0, 2.2).translate(a * .5, 2.2, b + .03), [.02 + r() * .9, 1, .8], PANE], ...[-1, 1].map((s) => [new T.PlaneGeometry(b * .5, 1.2).rotateY(s * Math.PI / 2).translate(s * (a + .03), 2.4, (r() - .5) * b), [.02 + r() * .9, 1, .6], PANE]), [round ? new T.ConeGeometry(Math.max(a, b) * 1.75, 4.6, 18, 6).translate(0, h + 2.0, 0) : new T.ConeGeometry(1.42, 1, 4, 6).rotateY(Math.PI / 4).scale(a + 1.15, 3.6 + r(), b + 1.15).translate(0, h + 1.8, 0), st, BARK], [new T.SphereGeometry(.24, 12, 9).translate(a + .4, 2.3, b + 1.2), [1., .66, .32], LAMP]); if (r() < .6) for (const s of [-.35, .35]) q.push([pipe([a * .2 + s, -1.6, b + 2.6], [a * .2 + s, 1.0, b + 1.9], .05), w, BARK]); return q.map(([g, ...c]) => [g.translate(cx, 0, cz), ...c]); };
    kind("mhut" + v, [() => one(0, 0, 3, 3, 3.6), () => one(0, 0, 2.9, 2.9, 3.4, true), () => one(0, 0, 4.4, 2.5, 3.3), () => [...one(-2.6, .4, 2.4, 2.6, 3.4), ...one(4.2, -1.4, 2.0, 2.2, 3.0, true)]][v](), 14); });
    kind("mpost", [[pipe([0, -4, 0], [0, 1.15, 0], .13), [.20, .135, .085], BARK], [new T.SphereGeometry(.20, 12, 9).translate(0, 1.32, 0), [1., .66, .32], LAMP]], 90); kind("mpalm", palm(), 40); kind("misle", [[crag((y) => 13 * Math.sqrt(1 - y) + .2, 2.4, .14, 4, 30, 8), [.44, .39, .30], ROCK]], 10);

  const face = (side) => -side * Math.PI / 2, any = (n, k) => n + Math.floor(k);
  /** 땅의 높이에 맞춰 놓는다. slope 길의 비탈만큼 기울인다 */
  const on = (w) => (k, s, u, h, ...a) => lay(k, s, u, h + rise[w](u, s), ...a), [P0, P1, P2, P3, P4] = [0, 1, 2, 3, 4].map(on), slope = (s) => Math.atan(slopeY(s));
  const town = (at, name, lots, i, side, u, h) => { for (const o of lots(i)) at(name + o.v, o.s, side * (u + o.u), h, face(side) + o.a, o.z); };
  // 여섯 곳의 집줄. 앞줄은 어깨를 맞대고 뒷줄로 갈수록 성기고 비틀린다. 한 번뿐인 건물 자리는 비워 둔다
  const A = [row(3, HOI, 0, 640, { gap: .10, alley: [1.2, 2.6], back: 1.1, leave: [[70, 83]] }), row(7, HOI, 4, 640, { gap: .5, alley: [2, 9], back: 7, turn: .12 }), row(11, HOI, 0, 640, { gap: .45, alley: [2, 16], back: 5, turn: .10 })];
  const F = [row(5, FAR, 3, 640, { gap: .85, alley: [4, 17], back: 4, turn: .30, leave: [[96, 112]] }), row(17, FAR, 9, 640, { gap: .9, alley: [7, 30], back: 15, turn: .6 })];
  const N = [row(19, NAZ, 0, 640, { gap: .16, alley: [1.6, 3.4], back: 1.3, turn: .035, leave: [[74, 98]] }), row(23, NAZ, -4, 640, { gap: .35, alley: [2, 8], back: 4, turn: .10 }), row(29, NAZ, 2, 640, { gap: .45, alley: [2, 12], back: 6, turn: .16 }), row(31, NAZ, 5, 640, { gap: .6, alley: [3, 18], back: 9, turn: .24 })];
  const M = [-1, 1].map((side) => row(side + 40, [9, 9, 12, 14], 2560, 3500, { gap: 1, alley: [9, 34], back: 9, turn: .45 }));
  /** 13m마다 놓는 것들 */
  return {
    boat, pod, tower,
    hoian(i, side, s, r) {
      if (side > 0 && i % 2 === 0) lay("alan" + i / 2 * 3 % 5, s + (r() - .5) * 5, 0, (r() - .5) * .9, (r() - .5) * .22, [r() < .5 ? -1 : 1, 1, 1]);
      if (side < 0) { town(P0, "aho", A[0], i, -1, 11.8, 0); town(P0, "aho", A[1], i, -1, 25, 0); if (i === 5) P0("agate", s + 11.5, -11.4, 0, face(side), 1); for (const o of A[0](i)) if (r() < .72) lay(any("adrop", r() * 4), o.s + (r() - .5) * 2, -10.6, (r() - .5) * .3, 0, 1); if (r() < .35) P0("abloom", s + r() * 13, -10.6, 0, r() * 6, .34 + r() * .24); return; }
      for (let k = 0; k < 5; k++) P0("aboat", s + r() * 13, 12 + r() * r() * 20, .12, r() * 3, .9 + r() * .7); if (i % 5 === 1) P0("asamp", s, 15.5 + r() * 4, .15, .25 - r() * .5, 1); if (r() < .30) P0("aarec", s + 3, 9.2, 0, r() * 6, .62 + r() * .15);
      town(lay, "aho", A[2], i, 1, 40, -.6); if (r() < .4) lay("aarec", s + r() * 13, 36 + r() * 3, -.8, r() * 6, .8);
    },
    cappadocia(i, side, s, r) {
      const wide = (z) => { const a = .82 + r() * .28; return [z * a, z * (.90 + r() * .5), z * a * (.9 + r() * .2)]; }, thick = .5 + .5 * Math.sin(s * .045 + side * 1.7);   // 뭉친 데와 빈 데가 번갈아 온다
      if (r() < .15 + .75 * thick) P1(any("bcone", r() * 5), s + r() * 11, side * (15 + r() * 9), -.4, r() * 6, wide(.58 + r() * .36)); for (let k = 0; k < 2; k++) if (r() < .60 - .35 * k) P1(any("bcone", r() * 5), s + r() * 13, side * (30 + r() * 34), -1, r() * 6, wide(.8 + r() * .8)); if (r() < .4) P1("bbush", s + r() * 10, side * (10.5 + r() * 5), 0, r() * 6, .22 + r() * .18);
      if (r() < .42) lay("bball", s + r() * 10, side * (17 + r() * 24), 13 + r() * 22, r() * 6, .72 + r() * .25); if (r() < .45) lay("bball", s + r() * 10, side * (44 + r() * 40), 20 + r() * 34, r() * 6, 1); if (side > 0 && i % 7 === 4) lay("bball", s, (r() - .5) * 8, 25 + r() * 6, r() * 6, .8);
    },
    faroe(i, side, s, r) {
      if (side < 0) { town(P2, "cturf", F[0], i, -1, 14.5, -.1); town(P2, "cturf", F[1], i, -1, 28, -.4); if (i === 7) P2("ckirk", s + 13, -17.5, -.1, face(side) + .16, 1.1); }
      else { if (r() < .93) P2(any("cwall", r() * 3), s + 6.5, 10.6 + r() * .4, -.05 - r() * .15, r() < .5 ? 0 : Math.PI, [1, .85 + r() * .4, 1], 0); if (i === 7 || i === 22) lay("cstack", s, 95, -38, r() * 6, i > 9 ? 1.1 : .9); }
      if (r() < .8) for (let k = 0, x = s + r() * 8, u = side < 0 ? 9.9 : 14 + r() * 8; k < 1 + r() * 3; k++) P2("csheep", x + k * 1.7 + r(), side * (u + r() * 2.2), .12, r() * 6.3, k && r() < .4 ? .62 + r() * .15 : 1.0 + r() * .35);
      if (r() < .35) P2("csheep", s + r() * 9, side < 0 ? -(24 + r() * 22) : 15 + r() * 9, 0, r() * 6.3, 1);
    },
    valensole(i, side, s, r) {
      for (let k = 0; k < 5; k++) P3("llow", s + 6.5, side * (10.55 + k * 2.3), -.05, 0, [1.05, .92 + r() * .16, 1.02]);
      if (i % 13 === (side > 0 ? 3 : 9)) { P3(side > 0 ? "lmas0" : "lmas1", s, side * 40, 0, face(side) + side * .35, 1.1); for (let k = 0, x = s - 18; k < 3 + side; k++) { x += 2.2 + r() * 3.6; P3("lcyp", x, side * (30 + r() * 3), 0, r() * 6, [.8 + r() * .5, .62 + r() * .6, .8 + r() * .5]); } } if (r() < .07) P3("bbush", s, side * (24 + r() * 30), 0, r() * 6, 1.1 + r() * .4);
    },
    nazare(i, side, s, r) {   // 마을은 파도가 오기 전(110m)에 끝난다. 그 너머에 집을 두면 파도가 올 때 가라앉는 것이 보인다
      if (s > 104 && !(side > 0 && i === 9)) return;
      if (side > 0) {
        for (const k of [0, 6.5]) { const x = s + k + 3.25, n = Math.round(x / 6.5), run = Math.sin(n * .37) + Math.sin(n * .83 + 1); lay("swall" + (n % 11 === 7 ? 2 : run > .15 ? 1 : 0), x, 11.4, 0, 0, 1, slope(x)); } if (i === 9) lay("ncliff", s + 5, 41, -4.2, -.25, 1);
        if (r() < .34 && s < 80) lay("sboat", s + r() * 10, 27 + r() * 55, -2.7, r() * 6.3, 1.1 + r() * .6); if (r() < .4) lay("sgull", s + r() * 13, 12 + r() * 26, 9 + r() * 16, r() * 6.3, .9 + r() * .5); return;
      }
      town(P4, "nhou", N[0], i, -1, 12.8, 0); town(P4, "nhou", N[1], i, -1, 27, 1.2); town(P4, "nhou", N[2], i, -1, 42, 3.6); town(P4, "nhou", N[3], i, -1, 57, 7.6);
      if (i === 6) { P4("nchap", s + 4.5, -14.5, 0, face(side), 1); P4("nskif", s + 14.5, -13.6, 0, .5, .8); P4("nskif", s + 17.5, -17.5, 0, -.35, .92); P4("bbush", s + 12, -20, 0, 1, .55); }
    },
    vaadhoo(i, side, s, r) {
      for (const k of [0, 6.5]) lay("mpost", s + k, side * 7.75, -r() * .18, r() * 6, 1);
      town(lay, "mhut", M[side > 0 ? 1 : 0], i, side, 17, -.8); if (i % 5 === (side > 0 ? 3 : 1)) { const u = side * (40 + r() * 18), z = .6 + r() * .7; lay("misle", s, u, -2.4, r() * 6, [z * (1 + r() * .6), z, z]); for (let k = 0; k < 2 + r() * 4; k++) lay("mpalm", s + (r() - .5) * 13, u + (r() - .5) * 13, -.5, r() * 6, .9 + r() * .4); }
    },
  };
}
