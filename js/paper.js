// 종이 달밤의 볼거리. 책을 읽다 그 속으로 빨려 든다. 감각의 차례: 손끝(종이) → 젖음(먹) → 열(불) → 무게(활자) → 빛깔(유리에 빛이 든다) → 내 크기(책상)
// 막과 막은 원인과 결과로 잇는다: 붓이 먹을 떨구고, 성냥이 불을 붙이고, 활자가 불을 누르고, 눌린 판이 금 가고, 책장이 넘어간다. 달은 늘 같은 자리에서 재료만 바꾼다
import * as T from "three";
import { ACT, at } from "./track.js";
import { CELLS, STRATA, TAME } from "./sky.js";
import { HOME_FLOOR, HOME_RISE, real } from "./home.js";
import { buildCanyon } from "./canyon.js";
import { U, add, landGLSL, lightGLSL, mat } from "./world.js";
import { box, pipe, weld } from "./parts.js";
import { hull, lumps, tube } from "./cast.js";
import { paperTale } from "./tales.js";

const EDGE = 1, SOLID = .9, LIT = .7;   // 종이 도시의 역할: 오린 종이(옆면이 하얗다), 접은 종이, 불 켜진 창
const [INK, SEAL, CHAR, LEAF, GLASS, STONE, BOOK, WOOD, GOLD, LAMP] = [20, 18, 16, 14, 10, 9, 8, 7, 6, 3].map((x) => x / 20);   // 나머지 세계의 역할
const v2 = (p) => new T.Vector2(...p), mul = (c, k) => c.map((x) => x * k), ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const DYE = 2130;   // 유리 세계에 빛이 드는 자리(m)

/** 종이가 일어선다: 멀리서는 길 쪽으로 누워 있다가, 다가가면 밑변을 축으로 서며 조금 지나쳤다 돌아온다. OPEN은 일어서기 시작하는 거리 */
const FOLD_VS = TAME + `attribute vec4 paint;uniform vec4 uPS;uniform float uT,uStill,uFront,uCur;varying vec3 vP,vN,vL;varying vec4 vC;varying float vK,vO,vE,vS;
void main(){vec3 p=position,n=normal,o=instanceMatrix[3].xyz;vK=fract(sin(dot(o.xz,vec2(12.9,78.2)))*437.5);vS=-o.z;float D=-o.z-uPS.x,k=mix(clamp((OPEN+vK*18.-D)/(OPEN*.40),0.,1.),1.,uStill);k*=floor(vS/480.)>uCur+.5?clamp((uFront-vS)/60.,0.,1.):tame(vS);vO=smoothstep(.55,1.,k);vE=1.-abs(n.z);
#ifdef FOLD
{float a=1.70*(1.-k)*(1.-k)*cos(k*6.),c=cos(a),s=sin(a);p.yz=vec2(p.y*c+p.z*s,p.z*c-p.y*s);n.yz=vec2(n.y*c+n.z*s,n.z*c-n.y*s);}
#endif
#ifdef HANG
{float a=sin(uT*.7+vK*30.)*.05,h=p.y-14.;p.x+=-h*a;p.y+=(1.-k*(2.-k))*26.;}
#endif
vL=position;p*=step(.001,tame(vS));vec4 w=modelMatrix*instanceMatrix*vec4(p,1.);vP=w.xyz;vN=normalize(mat3(modelMatrix*instanceMatrix)*n);vC=paint;gl_Position=projectionMatrix*viewMatrix*w;}`;
const FOLD_FS = lightGLSL + `varying vec3 vP,vN,vL;varying vec4 vC;varying float vK,vO,vE,vS;
void main(){setW(-vP.z);vec3 n=normalize(vN),v=normalize(cameraPosition-vP),L=normalize(P(7));if(dot(n,v)<0.)n=-n;float a=vC.a,d=length(cameraPosition-vP),nr=exp(-d*.03);
 float fib=1.+((vn(vL.xy*vec2(7.,31.)+vK*9.)-.5)*.22+(vn(vL.xy*23.)-.5)*.16)*nr;vec3 alb=vC.rgb*fib*(.88+.24*vK),up=env(normalize(n+vec3(0.,.6,0.)),5.);
 bool cut=a>.95;if(cut)alb=mix(alb,alb*1.5+.05,smoothstep(.4,.6,vE));
 vec3 c=alb*(up*1.35*P(6).y+P(4)*(.42+1.25*max(0.,dot(n,L))));
 // 얇은 종이 뒤에서 달빛이 배어난다
 c+=alb*P(4)*pow(max(0.,dot(-v,L)),3.)*.9;
 if(cut)c*=.50+.50*smoothstep(-.2,4.5,vL.y);
 if(abs(a-.8)<.04){float e=max(0.,dot(n,v));c=c*.35+vC.rgb*(.18+.80*e*e)*(.86+.14*sin(uT*2.+vK*40.))*smoothstep(-1.3,.2,vL.y/1.4+.4);}
 if(abs(a-.7)<.04)c=vC.rgb*(.25+.75*vO)*(.72+.45*vn(vL.xy*1.3+vK*20.))*(1.-.35*step(.8,vK));
 c+=boardLight(vP,n)*(alb*1.6+.006);gl_FragColor=vec4(fogged(c,vP,0.),1.);}`;

// 오리는 연장. 모두 길 가는 사람을 마주 보는 판이고 밑변이 접히는 자리다
const card = (pts, holes, z, th = .10) => { const s = pts instanceof T.Shape ? pts : new T.Shape(pts.map(v2)); s.holes = holes.map((h) => new T.Path(h.map(v2))); return new T.ExtrudeGeometry(s, { depth: th, bevelEnabled: false, curveSegments: 10 }).translate(0, 0, z); };
const rect = (x, y, w, h) => [[x - w / 2, y], [x + w / 2, y], [x + w / 2, y + h], [x - w / 2, y + h]];
const arch = (x, y, w, h) => [[x - w / 2, y], [x + w / 2, y], ...Array.from({ length: 7 }, (_, i) => [x + Math.cos(i / 6 * Math.PI) * w / 2, y + h - w / 2 + Math.sin(i / 6 * Math.PI) * w / 2])];
const star = (x, y, r) => Array.from({ length: 8 }, (_, i) => { const a = i / 8 * 6.2832 + Math.PI / 2, q = i % 2 ? r * .30 : r; return [x + Math.cos(a) * q, y + Math.sin(a) * q]; });
const leaf = (x, y, l, a) => { const w = l * .17, c = Math.cos(a), s = Math.sin(a); return [[0, 0], [.3, 1], [.65, .8], [1, 0], [.65, -.8], [.3, -1]].map(([t, k]) => [x + t * l * c - k * w * s, y + t * l * s + k * w * c]); };
const seed = (n) => () => { n = (n * 16807) % 2147483647; return n / 2147483647; };

/** 집 하나: 창을 오려 낸 앞판, 그 뒤의 불빛, 옆면, 앞의 낮은 덧판 */
function house(w, h, roof, col, lamp, k) {
  const r = seed(k * 97 + 5), x = w / 2, top = { gable: [[x, h], [0, h + w * .62], [-x, h]], step: [[x, h], [x, h + .9], [x * .66, h + .9], [x * .66, h + 1.8], [x * .33, h + 1.8], [x * .33, h + 2.9], [-x * .33, h + 2.9], [-x * .33, h + 1.8], [-x * .66, h + 1.8], [-x * .66, h + .9], [-x, h + .9], [-x, h]], spire: [[x, h], [x * 1.12, h], [x * .22, h + w * .55], [x * .10, h + w * 1.5], [0, h + w * 1.9], [-x * .10, h + w * 1.5], [-x * .22, h + w * .55], [-x * 1.12, h], [-x, h]], dome: [[x, h], ...Array.from({ length: 9 }, (_, i) => [Math.cos(i / 8 * Math.PI) * x * .8, h + .5 + Math.sin(i / 8 * Math.PI) * x * .9]), [-x, h]] }[roof];
  const holes = [], q = [], cols = Math.max(2, Math.round(w / 1.9)), rows = Math.floor((h - 2.6) / 2.3), dx = w / cols;
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { if (r() < .10) continue; const X = -x + dx * (i + .5), Y = 2.4 + j * 2.3, W = dx * .46; holes.push(j === rows - 1 ? arch(X, Y, W, 1.5) : rect(X, Y, W, 1.35)); const on = r() < .62; q.push([box(X - W * .7, X + W * .7, Y - .15, Y + 1.7, -.55, -.5), on ? mul(lamp, .55 + r() * .6) : mul(col, .28), on ? LIT : SOLID]); }
  if (roof === "gable" || roof === "spire") { holes.push(star(0, h + w * .16, w * .10)); q.push([box(-w * .13, w * .13, h + w * .03, h + w * .30, -.55, -.5), mul(lamp, .9), LIT]); }
  q.push([card([[-x, -.5], [x, -.5], ...top], holes, 0), col, EDGE]);
  for (const s of [-1, 1]) q.push([box(s * x - .05, s * x + .05, -.5, h, -2.6, 0), mul(col, .62), SOLID]);
  const f = []; for (let i = 0; i <= 8; i++) f.push([x * 1.12 - i * x * .28, 1.15 + (i % 2 ? .55 : 0)]); q.push([card([[-x * 1.12, -.5], [x * 1.12, -.5], ...f], [], .7), mul(col, 1.35), EDGE]);
  return weld(q);
}

/** 새 세계의 것들은 앞줄(uFront)이 지나갈 때 비로소 생긴다: RISE 자라고, SWELL 부풀고, SLAM 떨어진다. HERALD는 다음 세계를 일으키는 물건이라 미리 보인다 */
const VS = TAME + `attribute vec4 paint;uniform vec4 uPS;uniform float uT,uStill,uFront,uCur;varying vec3 vP,vN,vL;varying vec4 vC;varying float vK,vS,vG;varying vec2 vU;
void main(){vec3 p=position,n=normal,o=instanceMatrix[3].xyz;float t=uT*(1.-.75*uStill);vK=fract(sin(dot(o.xz,vec2(12.9,78.2)))*437.5);vS=-o.z;vL=position;vU=uv;float D=vS-uPS.x,k=1.;
#ifndef HERALD
if(floor(vS/480.)>uCur+.5)k=clamp((uFront-vS)/80.-vK*.25,0.,1.);
#endif
if(vS>2400.)k*=tame(vS);if(vS<500.)k*=clamp((uReal.x-vS)/60.,0.,1.);
vG=k;float e=k*k*(3.-2.*k)*(1.+.22*sin(k*3.14159));
#ifdef RISE
p.y*=e;p.xz*=.3+.7*k;
#endif
#ifdef SWELL
p*=e;
#endif
#ifdef DIP
p.y+=20.*smoothstep(10.,150.,D);
#endif
#ifdef SWIM
{float z=p.z*.16;p.x+=sin(z*2.2+t*2.3+vK*20.)*(.30+.55*smoothstep(-6.,9.,p.z));n.x+=cos(z*2.2+t*2.3+vK*20.)*.25;p.z-=9.*sin(t*.32+vK*30.);p.y+=1.3*sin(t*.5+vK*12.);}
#endif
#ifdef WAFT
{float q=mod(t*(.7+vK)+vK*30.,26.);p.xy=mat2(cos(t+vK*9.),sin(t+vK*9.),-sin(t+vK*9.),cos(t+vK*9.))*p.xy;p.y+=q-3.;p.x+=sin(t*.6+vK*40.)*2.;}
#endif
vec4 w=modelMatrix*instanceMatrix*vec4(p,1.);vP=w.xyz;vN=normalize(mat3(modelMatrix*instanceMatrix)*n);vC=paint;gl_Position=projectionMatrix*viewMatrix*w;}`;
// 앞줄의 밝은 띠는 다른 스테이지의 것이라 여기서는 뺀다: 경계는 재료가 그린다
const GLSL = lightGLSL + CELLS + `vec3 misty(vec3 c,vec3 p,float l){float e=abs(-p.z-uFront);return fogged(c,p,l)-(P(2)+.25)*exp(-e*.16)*step(-p.z,uFront+30.)*.9;}`;
const FS = GLSL + `varying vec3 vP,vN,vL;varying vec4 vC;varying float vK,vS,vG;varying vec2 vU;uniform float uBeat;uniform vec2 uDye;
void main(){if(vG<=.001)discard;setW(-vP.z);vec3 n=normalize(vN),v=normalize(cameraPosition-vP),L=normalize(P(7)+vec3(0.,.2,.5));if(dot(n,v)<0.)n=-n;int R=int(vC.a*20.+.5);float d=length(cameraPosition-vP),nr=exp(-d*.03),dl=max(0.,dot(n,L)),nv=max(0.,dot(n,v)),fr=pow(1.-nv,3.);vec3 c,A=vC.rgb,up=env(vec3(0.,1.,0.),5.);
 if(R==20||R==18){   // 먹: 가장자리는 짙고 속은 물에 풀린다
  float w=fbm(vL*.55+vK*9.),b=vn(vec2(vL.x*9.+vL.z*7.,vL.y*.8));if(R==18){vec2 g=vec2(atan(vL.y,abs(vL.x)+.001)*3.4,-vL.z*1.7);g.x+=.5*mod(floor(g.y),2.);vec2 f=vec2(fract(g.x)-.5,fract(g.y));b=(smoothstep(.10,.0,abs(length(f)-.52))*1.6+.3*f.y)*smoothstep(-4.4,-3.2,vL.z)*nr+smoothstep(.34,.26,length(vL.yz-vec2(.35,-4.75)))*9.;}float k=.10+.42*w+.95*pow(1.-nv,1.4)+.18*b;k*=vC.r*2.;c=mix(vec3(.40,.385,.35),vec3(.022,.024,.032),clamp(k,0.,1.));if(R==18)c=mix(c,vec3(.52,.055,.030),smoothstep(.50,.58,vn3(vL*.42+vK*5.))*.9);}
 else if(R==16){float w=vn(vec2(vL.x*5.+vL.z*4.,vL.y*2.))*.6+vn(vec2(vL.x*17.+vL.z*13.,vL.y*6.))*.4,q=smoothstep(.10,.0,abs(vn3(vL*vec3(1.5,.8,1.5)+3.)-.5));c=vec3(.030,.022,.020)*(.5+w)*(up*2.+P(4)*(.3+dl))+vec3(1.,.24,.03)*q*(.35+.55*vn(vec2(vL.y*.7-uT*.9,vK*9.)))*smoothstep(13.,1.,vL.y)+vec3(1.,.36,.08)*fr*.22;}
 else if(R==14){vec2 q=vL.xy;float e=min(1.-abs(q.x)/.8,1.-abs(q.y)/1.1)-.42*fbm(vec3(q*2.2,vK*9.))-.10*sin(uT*.4+vK*20.);if(e<-.06)discard;float ln=step(.62,fract(q.y*8.))*step(abs(q.x),.58)*step(.14,h2(floor(vec2(q.x*13.+h1(floor(q.y*8.))*5.,q.y*8.))));c=mix(vec3(.62,.47,.29),vec3(.16,.10,.07),ln*.75)*.8;c=mix(vec3(.02),c,smoothstep(.04,.16,e));c+=vec3(1.,.36,.05)*1.1*smoothstep(.055,.0,abs(e));}
 else if(R==10){vec2 q=vL.xy;float far=abs(q.x)*(vC.b>.9?14.:1.),rt=length(q-vec2(0.,1.5)),an=atan(q.y-1.5,abs(q.x));vec4 z=cells(vec2(an*5.2+vC.g*7.,rt*(vC.b>.9?3.2:.21)));float w=fwidth(rt)*.21,ld=smoothstep(.055+w,.045,z.y),tp=clamp(rt/(vC.b>.9?2.0:27.),0.,1.);int pl=int(mod(floor(vC.b*3.+.5+(vC.b>.9?floor(vK*3.):0.)),3.));vec3 k=pl==0?mix(vec3(1.,.62,.12),vec3(.08,.30,.95),smoothstep(.15,.75,tp)):pl==1?mix(vec3(.95,.85,.45),vec3(.92,.16,.10),smoothstep(.10,.8,tp)):mix(vec3(.75,.95,.60),vec3(.05,.55,.62),smoothstep(.10,.8,tp));k*=.72+.55*z.z;float th=.55+.45*vn(q*3.)+.15*vn(q*11.);c=k*th*(.50+.45*pow(max(0.,dot(-v,L)),2.)+.16*uBeat);c=mix(c,vec3(.020,.020,.028)+env(reflect(-v,n),2.)*.18,max(ld,vC.r));c=mix(vec3(dot(c,vec3(.33)))*vec3(.8,.9,1.),c,smoothstep(8.,-8.,vS-uDye.x));c+=vec3(1.)*.35*pow(max(0.,dot(reflect(-v,n),L)),40.)*(1.-ld);}
 else if(R==9)c=A*(.8+.3*vn(vL.xy*3.))*(up*1.5+P(4)*(.22+.8*dl));
 else if(R==8){   // 책: 천을 씌운 등과 금박, 속장의 결
  float pg=vC.r;if(pg>.95){float ln=.80+.28*vn(vec2(vL.y*70.,vL.z*2.))*nr;c=vec3(.52,.45,.34)*ln*(up*1.5+P(4)*(.25+.75*dl));}
  else{vec3 k=vK<.2?vec3(.27,.045,.050):vK<.4?vec3(.045,.10,.20):vK<.6?vec3(.055,.15,.11):vK<.8?vec3(.30,.17,.055):vec3(.13,.075,.17);float cl=.85+.25*vn(vL.xy*40.)*nr,y=vL.y;float bd=(smoothstep(.012,.006,abs(y-.86))+smoothstep(.012,.006,abs(y-.82))+smoothstep(.012,.006,abs(y-.14))+smoothstep(.012,.006,abs(y-.10)));float gl=0.;if(abs(vL.x)<.42&&y>.26&&y<.76){float j=floor((y-.26)/.125);gl=gly(vec2(vL.x/.84+.5,fract((y-.26)/.125)),floor(fract(vK*37.7+j*.317)*63.99));}c=k*cl*(up*1.6+P(4)*(.22+.85*dl));c=mix(c,vec3(.80,.55,.22)*(up*1.4+P(4)*(.3+.9*dl)),min(1.,bd+gl*.85)*step(.5,abs(normal_(vL).z)));}}
 else if(R==7){float g=vn(vec2(vL.x*14.+vL.z*11.,vL.y*.9))*.6+vn(vec2(vL.x*40.,vL.y*3.))*.4;c=A*(.70+.5*g)*(up*1.5+P(4)*(.25+.8*dl))+env(reflect(-v,n),3.)*fr*.3;}
 else if(R==6)c=A*(env(reflect(-v,n),2.5)*1.2+up*.5+P(4)*(.12+1.6*pow(max(0.,dot(reflect(-v,n),L)),12.)));
 else c=A*(.75+.25*uBeat);
 c+=boardLight(vP,n)*(R==20||R==18?vec3(.12):A*.8+.03);gl_FragColor=vec4(misty(c,vP,0.),1.);}`;

const ring = (r, t, n = 60) => new T.TorusGeometry(r, t, 12, n), ball = (r, x = 0, y = 0, z = 0, k = [1, 1, 1]) => new T.SphereGeometry(r, 28, 18).scale(...k).translate(x, y, z), slab = (pts, th) => new T.ExtrudeGeometry(new T.Shape(pts.map(v2)), { depth: th, bevelEnabled: true, bevelSize: th * .3, bevelThickness: th * .3, bevelSegments: 1 }).translate(0, 0, -th / 2);
/** 글자 64개를 한 장에 새긴다: 여러 나라의 글자가 섞인 활자 상자 */
function glyphs() {
  const c = document.createElement("canvas"), n = 128, list = [..."가나달책밤빛글숲말꿈ㄱㅎㅁㅅABGQRSM&agek?§あのめ夢月書文字永風水火山木夜讀ñßçøΩλφЖДя0123578!"].slice(0, 64); c.width = c.height = n * 8; const g = c.getContext("2d"); g.fillStyle = "#000"; g.fillRect(0, 0, n * 8, n * 8); g.fillStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "middle"; g.font = `700 ${n * .70}px "AppleMyungjo","Nanum Myeongjo","Batang","Noto Serif KR",Georgia,serif`;
  for (let i = 0; i < 64; i++) g.fillText(list[i % list.length], (i % 8 + .5) * n, (7 - (i >> 3) + .53) * n); const t = new T.CanvasTexture(c); t.anisotropy = 4; return t;
}

export function buildPaper(world, calm, home) {
  const { inst, put, free, kinds, scene } = world, mats = {}, folds = {}; U.uStill ??= { value: calm ? 1 : 0 }; U.uCur = { value: 0 }; U.uPoke = { value: new T.Vector4() }; U.uDye = { value: new T.Vector2(-1e4, 0) }; U.uGlyph = { value: glyphs() };
  const defs = (how) => Object.fromEntries(how.split(" ").filter(Boolean).map((k) => [k, 1])), kind = (n, g, count, how = "RISE", m) => { kinds[n] = inst(g, count, m ?? (mats[how] ??= mat(VS, FS, { side: T.DoubleSide, defines: defs(how) }))); free.push(n); }, paper = (n, g, count, how = "FOLD", open = 200) => { kinds[n] = inst(g, count, folds[how] ??= mat(FOLD_VS, FOLD_FS, { side: T.DoubleSide, defines: { ...defs(how), OPEN: open.toFixed(1) } })); free.push(n); };

  // 1 종이 도시
  const WARM = [1.15, .58, .17], BLUE = [.060, .095, .26];
  [[7.4, 9, "gable"], [8.6, 12, "step"], [5.2, 13, "spire"], [8, 10, "dome"]].forEach(([w, h, roof], i) => paper("ppn" + i, house(w, h, roof, BLUE.map((x, j) => x * (1 + (i - 1.5) * .16 * (j === 1 ? 1 : .6))), WARM, i + 1), 60));
  // 집은 모양과 빛깔이 저마다 다르고, 사이사이 나무와 풍차와 다리가 선다
  [[10, 6, "step", [.050, .13, .23]], [4.2, 16, "spire", [.12, .080, .25]], [6, 7, "gable", [.16, .085, .20]], [11, 12, "dome", [.045, .11, .19]], [4.8, 9, "step", [.085, .10, .30]]].forEach(([w, h, roof, c], i) => paper("ppn" + (i + 4), house(w, h, roof, c, i % 2 ? [1.1, .80, .42] : WARM, i + 11), 30));
  const TEAL = [.045, .15, .18], VIOLET = [.13, .085, .25];
  paper("ptree0", weld([[card([[-.3, -.5], [.3, -.5], [.22, 3], [2.4, 3], [1.1, 5], [1.9, 5], [.8, 6.8], [1.3, 6.8], [0, 9.4], [-1.3, 6.8], [-.8, 6.8], [-1.9, 5], [-1.1, 5], [-2.4, 3], [-.22, 3]], [], 0), TEAL, EDGE], [card([[-.3, -.5], [.3, -.5], [.2, 2], [1.9, 2], [0, 6]], [], .8), mul(TEAL, 1.5), EDGE]]), 40);
  paper("ptree1", weld([[card([[-.25, -.5], [.25, -.5], [.18, 4], [-.18, 4]], [], 0), VIOLET, EDGE], ...[[0, 6.2, 2.5], [-1.7, 5, 1.7], [1.8, 5.1, 1.6]].map(([x, y, r], k) => [card(Array.from({ length: 22 }, (_, i) => { const a = i / 22 * 6.2832, q = r * (i % 2 ? 1 : .88); return [x + Math.cos(a) * q, y + Math.sin(a) * q]; }), k ? [] : [leaf(-.9, 5.6, 1.7, .7), leaf(.1, 6.5, 1.6, .4)], .15 * k), mul(VIOLET, 1 + .3 * k), EDGE])]), 40);
  { const q = [[card([[-2.6, -.5], [2.6, -.5], [1.7, 10], [0, 12.4], [-1.7, 10]], [arch(0, 0, 1.6, 2.6), rect(-.5, 5, 1, 1.5)], 0), [.075, .10, .25], EDGE], [box(-.8, .8, 0, 2.6, -.55, -.5), WARM, LIT], [box(-.6, .6, 4.9, 6.7, -.55, -.5), WARM, LIT]]; for (let i = 0; i < 4; i++) q.push([card([[-.12, 0], [.12, 0], [.12, 1.4], [1.1, 1.6], [.95, 7], [-.12, 7]], [rect(.5, 2.2, .5, 1.1), rect(.48, 3.8, .45, 1.1), rect(.45, 5.4, .4, 1.1)], .5).rotateZ(i * 1.5708 + .3).translate(0, 9.6, 0), [.52, .50, .46], EDGE]); paper("pmill", weld(q), 8); }
  { const s = new T.Shape(); s.moveTo(-15, -1); s.lineTo(-15, 13.4); s.lineTo(15, 13.4); s.lineTo(15, -1); s.lineTo(10.6, -1); s.lineTo(10.6, 5); s.absarc(0, 5, 10.6 * .72, 0, Math.PI, false); s.lineTo(-10.6, 5); s.lineTo(-10.6, -1); const q = [[card(s, [], 0, .2), [.070, .11, .29], EDGE]]; for (let i = 0; i < 7; i++) { const x = -13 + i * 4.33; q.push([card([[-1.7, 13.2], [1.7, 13.2], [1.7, 16.5 + i % 3], [0, 18.6 + i % 3 * 1.4], [-1.7, 16.5 + i % 3]].map(([a, b]) => [a + x, b]), [arch(x, 14.2, .9, 1.6)], .1 * (i % 2)), i % 2 ? VIOLET : [.055, .10, .27], EDGE], [box(x - .6, x + .6, 14, 16, -.55, -.5), WARM, LIT]); } paper("pbridge", weld(q), 3); }
  paper("pps", weld([[card(star(0, 0, .85), [], -.04, .08), [1.0, .74, .34], LIT], [box(-.012, .012, .8, 24, -.012, .012), [.30, .32, .40], SOLID]]), 60, "HANG", 220);

  // 2 먹물 산수: 물에 번진 산, 한 획씩 자라는 대, 안개를 헤엄치는 잉어
  kind("imount", new T.PlaneGeometry(1, 1).translate(0, .5, 0), 70, "", mat(`uniform float uFront,uCur;varying vec2 q;varying vec3 vP;varying float vK,vG;void main(){vec3 o=instanceMatrix[3].xyz;vK=fract(sin(dot(o.xz,vec2(12.9,78.2)))*437.5);vG=floor(-o.z/480.)>uCur+.5?clamp((uFront+o.z)/130.,0.,1.):1.;q=position.xy;vec4 w=modelMatrix*instanceMatrix*vec4(position,1.);vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
    GLSL + `varying vec2 q;varying vec3 vP;varying float vK,vG;void main(){float x=q.x*3.+vK*40.,env_=1.-pow(abs(q.x)*2.,2.);if(vG<=0.||q.y>env_)discard;float h=(.30+.55*fbm(vec3(x,vK*9.,1.))+.10*vn(vec2(x*7.,2.)))*env_,y=h-q.y,e=.02+.03*(1.-vG);if(vG<=0.)discard;float ed=smoothstep(-.006,.010,y),wash=exp(-max(0.,y)*4.2),st=vn(vec2(x*9.+q.y*5.,q.y*26.)),wet=smoothstep(0.,1.,vG*1.6-fbm(vec3(q*4.,vK))*.6);float a=ed*(.86*wash*(.55+.6*st)+.10)*smoothstep(.0,.16,q.y)*env_*wet;gl_FragColor=vec4(vec3(.026,.030,.042),clamp(a,0.,.94)*exp(-length(cameraPosition-vP)*.0016));}`, { transparent: true, depthWrite: false, side: T.DoubleSide }));
  { const q = []; let y = 0; for (let i = 0; i < 9; i++) { const h = 1.5 + i * .12, r = .30 - i * .021; q.push([pipe([i * i * .012, y, 0], [(i + 1) * (i + 1) * .012, y + h - .07, 0], r, r * .94), [.42, 0, 0], INK], [new T.CylinderGeometry(r * 1.22, r * 1.22, .09, 10).translate((i + 1) * (i + 1) * .012, y + h - .03, 0), [.9, 0, 0], INK]); if (i > 3) for (let k = 0; k < 4; k++) { const a = -.5 - k * .32 + (k % 2 ? 0 : 3.6), l = 1.8 + (k * 7 % 3) * .5; q.push([slab([[0, 0], [l * .3, .15], [l, 0], [l * .3, -.13]], .02).rotateZ(a).rotateY(k * 1.3 + i).translate((i + 1) * (i + 1) * .012, y + h, 0), [.75, 0, 0], INK]); } y += h; } kind("ibam", weld(q), 150); }
  { const g = new T.SphereGeometry(1, 40, 28).rotateX(Math.PI / 2), Q = g.attributes.position; for (let i = 0; i < Q.count; i++) { const z = Q.getZ(i), k = (z + 1) / 2, r = Math.pow(Math.max(0, k), .42) * Math.pow(Math.max(0, 1 - k), .75) * 2.1, l = Math.hypot(Q.getX(i), Q.getY(i)) || 1; Q.setXYZ(i, Q.getX(i) / l * r * 1.05, Q.getY(i) / l * r * 1.45, z * 6); } g.computeVertexNormals(); const fin = (pts) => slab(pts, .05).rotateY(-Math.PI / 2), wide = (pts, s) => slab(pts.map(([x, y]) => [x * s, y]), .05).rotateX(Math.PI / 2 + .35).translate(s * 1.0, -.7, -3.2);
    kind("ikoi", weld([[g, [.62, 0, 0], SEAL], [fin([[5.0, .25], [7.2, 1.5], [9.6, 2.5], [8.7, .8], [8.3, 0], [8.9, -1.1], [9.9, -2.6], [7.0, -1.6], [5.0, -.25]]), [.40, 0, 0], INK], [fin([[-1.6, 1.3], [-.6, 3.1], [2.2, 3.0], [3.4, .9]]), [.50, 0, 0], INK], ...[1, -1].map((s) => [wide([[0, 0], [2.8, 1.4], [4.3, 3.2], [2.2, 3.0], [.2, 1.5]], s), [.42, 0, 0], INK]), ...[1, -1].map((s) => [pipe([s * .5, -.3, -5.4], [s * 1.5, -1.3, -6.6], .06, .015), [.9, 0, 0], INK])]), 40, "SWELL SWIM"); }

  { const roof = (y, w, d) => { const g = new T.CylinderGeometry(.25, w, 1.7, 4, 6).rotateY(Math.PI / 4).scale(1, 1, d), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const r = Math.hypot(P.getX(i), P.getZ(i)) / w; P.setY(i, P.getY(i) + .9 * r * r * r); } g.computeVertexNormals(); return [g.translate(0, y, 0), [.85, 0, 0], INK]; }, legs = (y, h, a) => [-1, 1].flatMap((x) => [-1, 1].map((z) => [pipe([x * a, y, z * a], [x * a, y + h, z * a], .16), [.6, 0, 0], INK]));
    kind("ipav", weld([[box(-3.6, 3.6, -1, .5, -3.6, 3.6), [.3, 0, 0], INK], ...legs(.5, 3.6, 2.6), roof(4.8, 5.2, 1), ...legs(5.4, 2.2, 1.7), roof(8.2, 3.8, 1), [pipe([0, 9, 0], [0, 10.6, 0], .16, .04), [.9, 0, 0], INK]]), 8);
    kind("iboat", weld([[hull([[-5, .05, 1.5, 1], [-3.6, .7, .8, 1.1], [0, 1.1, .5, 1.1], [3.6, .7, .8, 1.1], [5, .05, 1.6, 1]]), [.7, 0, 0], INK], [new T.CylinderGeometry(1.25, 1.25, 3.4, 16, 1, true, -1.6, 3.2).rotateX(Math.PI / 2).translate(0, 1.1, .4), [.4, 0, 0], INK], [pipe([1.2, 5.6, -4.4], [.6, .5, -2.8], .06), [.8, 0, 0], INK]]), 10);
    kind("ipine", weld([[tube([[0, -1, 0], [.8, 2.6, 0], [-.6, 5, .2], [.9, 7.4, 0], [.3, 9, 0]], .34, 24, 8), [.85, 0, 0], INK], ...[[2.2, 5.2, 2.5], [-2.4, 6.5, 2.2], [1.6, 8.4, 2.0], [-.4, 9.8, 1.7]].map(([x, y, r], i) => [lumps([r, r * .30, r * .8], 26, .4, i + 2, 30).translate(x, y, 0), [.75, 0, 0], INK])]), 26);
    kind("ispan", weld([[tube([[-15, -1, 0], [-9.5, 8.4, 0], [0, 12.2, 0], [9.5, 8.4, 0], [15, -1, 0]], .55, 50, 8), [.75, 0, 0], INK], [tube([[-15, 1, 0], [-9.5, 10.6, 0], [0, 14.4, 0], [9.5, 10.6, 0], [15, 1, 0]], .16, 50, 6), [.9, 0, 0], INK], ...Array.from({ length: 13 }, (_, i) => { const x = (i - 6) * 2.05, y = 12.2 - x * x * .055; return [pipe([x, y, 0], [x, y + 2.3, 0], .12), [.8, 0, 0], INK]; })]), 3); }

  // 3 불꽃 숲: 숯이 된 나무와 불꽃 잎, 타며 날아오르는 책장
  { const q = [], r = seed(77), grow = (p, dir, l, w, n) => { const e = p.map((x, i) => x + dir[i] * l); q.push([pipe(p, e, w, w * .66), [1, 1, 1], CHAR]); if (n) for (let k = 0; k < 3; k++) { const a = k * 2.1 + r() * 1.2, s = .55 + r() * .35; const u = [dir[0] * .7 + Math.cos(a) * s, dir[1] * .75 + .15, dir[2] * .7 + Math.sin(a) * s], m = Math.hypot(...u); grow(e, u.map((x) => x / m), l * .68, w * .62, n - 1); } }; grow([0, -.5, 0], [.05, 1, 0], 4.6, .52, 3); for (let i = 0; i < 5; i++) { const a = i * 1.26; q.push([pipe([0, .6, 0], [Math.cos(a) * 1.8, -.6, Math.sin(a) * 1.8], .34, .08), [1, 1, 1], CHAR]); } kind("ftree", weld(q), 60); }
  // 불타는 숲의 다른 것들: 뼈대만 남은 집, 길 위로 쓰러진 통나무, 그루터기, 불붙은 책더미
  { const b = (...a) => [box(...a), [1, 1, 1], CHAR], p = (a, c, r, r1) => [pipe(a, c, r, r1), [1, 1, 1], CHAR]; kind("fhouse", weld([...[-3.4, 3.4].flatMap((x) => [-3, 0, 3].map((z) => p([x, -.4, z], [x, 6 - (x > 0 && z === 3 ? 2.6 : 0), z], .28))), ...[-3, 0, 3].flatMap((z) => [p([-3.8, 5.8, z], [0, 9.4, z], .22), p([3.8, 5.8, z], [0, 9.4, z], .22)]), b(-3.6, 3.6, 5.7, 6.1, -3.3, -2.9), b(-3.6, 3.6, 5.7, 6.1, -.2, .2), b(-.2, .2, 9.2, 9.6, -3.4, 3.4), b(1.4, 2.6, 0, 10.6, -2.4, -1.2), b(-3.6, 3.6, -.5, .2, -3.2, 3.2)]), 8);
    kind("flog", weld([[tube([[-17, 1, 2], [-9, 10, .6], [0, 13.5, 0], [9, 12.4, -.6], [16, 8, -1]], .9, 40, 9), [1, 1, 1], CHAR], ...[[-9, 10, 2.6], [-3, 13, -3], [4, 13.4, 3.4], [10, 12, -2.2]].map(([x, y, a]) => p([x, y, 0], [x + a, y + 3.6, a * .6], .34, .08))]), 3);
    kind("fstump", weld([p([0, -.4, 0], [0, 1.7, 0], 1.3, 1.0), ...Array.from({ length: 7 }, (_, i) => p([Math.cos(i * .9) * .9, 1.4, Math.sin(i * .9) * .9], [Math.cos(i * .9) * 1.1, 2 + (i * 5 % 4) * .5, Math.sin(i * .9) * 1.1], .3, .03)), ...Array.from({ length: 5 }, (_, i) => p([0, .5, 0], [Math.cos(i * 1.3) * 2.8, -.5, Math.sin(i * 1.3) * 2.8], .4, .08))]), 24); }
  const FLAME_VS = `uniform float uFront,uCur,uT;varying vec2 q;varying vec3 vP;varying float vK,vG;void main(){vec3 o=instanceMatrix[3].xyz;float k=length(instanceMatrix[1].xyz);vK=fract(sin(dot(o.xz,vec2(12.9,78.2)))*437.5);HOW;q=position.xy;vec3 f=cameraPosition-o,r=normalize(vec3(f.z,0.,-f.x));vP=o+r*position.x*k*.9+vec3(0.,(position.y-.25)*k,0.)*(.2+.8*vG);gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`,
    FLAME_FS = GLSL + `varying vec2 q;varying vec3 vP;varying float vK,vG;void main(){float y=q.y,x=q.x+(vn(vec2(y*3.-uT*1.6,vK*20.))-.5)*.42*y,n=fbm(vec3(x*3.6,y*2.6-uT*1.25,vK*30.)),w=.40*pow(max(0.,y+.02),.45)*pow(max(0.,1.-y),.75),e=w-abs(x)-(n-.42)*.42*y;float a=smoothstep(0.,.09,e)*vG;if(a<=.002)discard;float h=smoothstep(.0,.26,e)*(1.-y*.8);gl_FragColor=vec4(mix(vec3(.72,.085,.012),vec3(1.,.50,.10),h)*a*(.34+.20*h)*smoothstep(3.,10.,distance(cameraPosition,vP)),1.);}`;
  kind("fleaf", new T.PlaneGeometry(1, 1).translate(0, .5, 0), 330, "", mat(FLAME_VS.replace("HOW", "vG=floor(-o.z/480.)>uCur+.5?clamp((uFront+o.z)/110.-vK*.3,0.,1.):1."), FLAME_FS, { ...add, side: T.DoubleSide })); kind("mflame", new T.PlaneGeometry(1, 1).translate(0, .5, 0), 4, "", mat(FLAME_VS.replace("HOW", "vG=1."), FLAME_FS, { ...add, side: T.DoubleSide }));
  kind("fpage", weld([[new T.PlaneGeometry(1.6, 2.2, 6, 8), [1, 1, 1], LEAF]]), 90, "SWELL WAFT");

  // 4 빛의 협곡은 canyon.js가 통째로 세운다. 소품은 두지 않는다

  // 5 빛이 드는 창: 뾰족한 창이 길을 따라 선다. 빛이 지나가기 전에는 빛깔이 없다
  { const half = [[5.2, 0], [5.2, 15], [4.9, 18.5], [3.9, 22], [2.2, 25.2], [0, 27.6]], arch = [...half, ...half.slice(0, -1).reverse().map(([x, y]) => [-x, y])], edge = arch.map((p, i) => [p, arch[(i + 1) % arch.length]]), lead = (a, b, w = .16) => [pipe([...a, 0], [...b, 0], w), [1, 0, 0], GLASS];
    [0, 1, 2].forEach((i) => kind("gwin" + i, weld([[slab(arch, .10), [0, i * .37, i * .34], GLASS], ...edge.map(([a, b]) => lead(a, b, .30)), lead([0, 0], [0, 18.5]), lead([0, 18.5], [3.9, 22]), lead([0, 18.5], [-3.9, 22]), lead([-5.2, 9], [5.2, 9])]), 26, "RISE")); }
  kind("gpane", weld([[ring(15.2, .5, 80), [1, 0, 0], GLASS], [ring(10.4, .26, 80), [1, 0, 0], GLASS], [new T.RingGeometry(10.4, 15.2, 80), [0, .3, .6], GLASS], ...Array.from({ length: 16 }, (_, i) => { const a = i / 16 * 6.2832; return [pipe([Math.cos(a) * 10.4, Math.sin(a) * 10.4, 0], [Math.cos(a) * 15.2, Math.sin(a) * 15.2, 0], .16), [1, 0, 0], GLASS]; })]), 2, "HERALD");

  // 유리로 부푼 튤립, 납줄로 엮은 등, 둥근 장미창
  { const bud = (k) => { const g = new T.SphereGeometry(1, 30, 20, 0, 6.2832, 0, 2.5), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const a = Math.atan2(P.getZ(i), P.getX(i)), y = P.getY(i), r = 1 + .12 * Math.cos(a * 3) * (1 + y); P.setXYZ(i, P.getX(i) * r * k, y * 1.5 * k + (y > .3 ? .4 * Math.cos(a * 3) : 0), P.getZ(i) * r * k); } g.computeVertexNormals(); return g; };
    kind("gtulip", weld([[bud(1.5).rotateX(Math.PI).translate(0, 7.4, 0), [0, .3, 1], GLASS], [tube([[0, -1, 0], [.3, 2, 0], [0, 5.4, 0]], .16, 14, 7), [1, 0, 0], GLASS], ...[-1, 1].map((s) => [slab([[0, 0], [s * .9, 2], [s * 2.3, 4.6], [s * .35, 2.6]], .06), [0, .7, .34], GLASS])]), 34);
    kind("glamp", weld([[new T.CylinderGeometry(1.1, 1.6, 3.4, 6).translate(0, 9.2, 0), [0, .15, 1], GLASS], [new T.ConeGeometry(1.8, 1.4, 6).translate(0, 11.6, 0), [1, 0, 0], GLASS], [pipe([0, -1, 0], [0, 7.6, 0], .22), [1, 0, 0], GLASS], ...Array.from({ length: 6 }, (_, i) => { const a = i / 6 * 6.2832; return [pipe([Math.cos(a) * 1.6, 7.5, Math.sin(a) * 1.6], [Math.cos(a) * 1.1, 10.9, Math.sin(a) * 1.1], .09), [1, 0, 0], GLASS]; })]), 26);
    kind("grose", weld([[ring(7.4, .4, 60), [1, 0, 0], GLASS], [ring(2.0, .22, 40), [1, 0, 0], GLASS], [new T.CircleGeometry(7.4, 60), [0, .6, .67], GLASS], ...Array.from({ length: 12 }, (_, i) => { const a = i / 12 * 6.2832; return [pipe([Math.cos(a) * 2, Math.sin(a) * 2, 0], [Math.cos(a) * 7.4, Math.sin(a) * 7.4, 0], .14), [1, 0, 0], GLASS]; })].map(([g, c, a]) => [g.translate(0, 8.4, 0), c, a])), 10); }

  // 6 책상 위: 책, 연필, 안경, 잉크병. 앞의 세계를 일으킨 붓과 성냥과 활자도 여기 놓여 있다
  const book = [[box(-.5, .5, 0, 1, .32, .5), [.2, 0, 0], BOOK], [box(-.5, -.44, 0, 1, -.5, .5), [.2, 0, 0], BOOK], [box(.44, .5, 0, 1, -.5, .5), [.2, 0, 0], BOOK], [box(-.44, .44, .02, .98, -.47, .32), [1, 0, 0], BOOK]]; kind("dbook", weld(book), 150); kind("dflat", weld([[box(-.5, .5, 0, .08, -.5, .5), [.2, 0, 0], BOOK], [box(-.5, .5, .92, 1, -.5, .5), [.2, 0, 0], BOOK], [box(-.5, -.42, 0, 1, -.5, .5), [.2, 0, 0], BOOK], [box(-.42, .47, .08, .92, -.47, .47), [1, 0, 0], BOOK]]), 60);
  kind("dpen", weld([[new T.CylinderGeometry(1, 1, 26, 6).translate(0, 16, 0), [.52, .32, .07], WOOD], [new T.CylinderGeometry(1, .22, 3.4, 12).translate(0, 1.3, 0), [.50, .34, .20], WOOD], [new T.CylinderGeometry(.24, .02, .8, 10).translate(0, -.8, 0), [.03, .03, .035], WOOD], [new T.CylinderGeometry(1.05, 1.05, 1.8, 20).translate(0, 29.8, 0), [.80, .60, .30], GOLD], [new T.CylinderGeometry(.95, .95, 1.8, 20).translate(0, 31.4, 0), [.46, .16, .14], WOOD]]), 16);
  kind("dglass", weld([[ring(12.5, .55, 90).translate(0, 9.4, 0), [.62, .43, .20], GOLD], [ring(12.5, .55, 90).translate(31, 9.4, 0), [.62, .43, .20], GOLD], [new T.TubeGeometry(new T.CatmullRomCurve3([[12.2, 12, 0], [15.5, 15, 0], [18.8, 12, 0]].map((p) => new T.Vector3(...p))), 16, .45, 8), [.62, .43, .20], GOLD], [pipe([-12.4, 11, 0], [-14, 10.6, -46], .42), [.62, .43, .20], GOLD], [pipe([43.4, 11, 0], [45, 10.6, -46], .42), [.62, .43, .20], GOLD]]), 3);
  kind("dink", weld([[new T.LatheGeometry([[0, 0], [3.4, 0], [3.8, .5], [3.8, 4.2], [3.2, 5.2], [1.7, 5.7], [1.6, 7.0], [2.0, 7.1], [2.0, 7.9], [1.2, 7.9]].map(v2), 40), [.035, .055, .12], GOLD], [new T.CylinderGeometry(1.25, 1.25, .1, 24).translate(0, 7.6, 0), [.9, 0, 0], INK]]), 8);
  // 지구본, 찻잔 대신 연필꽂이, 촛대
  kind("dglobe", weld([[ball(5, 0, 9, 0), [.055, .15, .22], GOLD], [ring(5.7, .25, 60).rotateZ(.4).translate(0, 9, 0), [.80, .60, .30], GOLD], [new T.LatheGeometry([[0, 0], [3.4, 0], [3.4, .6], [1, 1.2], [.6, 3.2], [0, 3.4]].map(v2), 32), [.30, .15, .07], WOOD]]), 6);
  kind("dcan", weld([[new T.CylinderGeometry(3.1, 2.8, 8, 32, 1, true).translate(0, 4, 0), [.10, .23, .20], GOLD], [ring(3.1, .2, 40).rotateX(Math.PI / 2).translate(0, 8, 0), [.80, .60, .30], GOLD], ...[[-1.2, .4, .16, [.50, .12, .08]], [.9, -.9, -.13, [.08, .20, .40]], [.3, 1.3, .05, [.60, .42, .10]], [-.5, -1.2, .1, [.10, .30, .16]]].flatMap(([x, z, a, c]) => [[new T.CylinderGeometry(.5, .5, 13, 6).translate(0, 7, 0).rotateZ(a).translate(x, 0, z), c, WOOD], [new T.ConeGeometry(.5, 1.5, 6).translate(0, 14.2, 0).rotateZ(a).translate(x, 0, z), [.55, .38, .22], WOOD]])]), 8);
  const brush = [[pipe([0, 5.2, 0], [0, 34, 0], .72, .55), [.34, .17, .075], WOOD], [new T.CylinderGeometry(.85, .85, 1.4, 20).translate(0, 5.2, 0), [.80, .60, .30], GOLD], [new T.LatheGeometry([[0, 0], [.12, .5], [.62, 1.7], [1.02, 3.1], [.95, 4.2], [.72, 4.9], [0, 5]].map(v2), 28), [.95, 0, 0], INK]], match = [[box(-.45, .45, 0, 23, -.45, .45), [.50, .36, .20], WOOD], [ball(1, 0, 23.6, 0, [.95, 1.35, .95]), [.42, .045, .030], WOOD]];
  kind("hbrush", weld([...brush, [ball(.7, 0, -1.6, 0, [1, 1.5, 1]), [1, 0, 0], INK]]), 2, "HERALD DIP"); kind("hmatch", weld(match), 2, "HERALD"); kind("dbrush", weld(brush), 4); kind("dmatch", weld(match), 8);

  // 불티와 먼지
  { const N = 260, g = new T.InstancedBufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute([-.5, -.5, 0, .5, -.5, 0, .5, .5, 0, -.5, .5, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute("i", new T.InstancedBufferAttribute(new Float32Array(Array.from({ length: N * 4 }, () => Math.random())), 4)); g.instanceCount = N;
    const m = world.dust = new T.Mesh(g, mat(`attribute vec4 i;uniform float uT,uCur;uniform vec3 uX,uY;varying vec2 q;varying float vA;varying vec3 vP;void main(){q=position.xy*2.;bool f=uCur<3.;vec3 B=vec3(50.,26.,64.),p=i.xyz*B+(f?vec3(1.5,4.5+4.*i.w,0.):vec3(.3,.25,0.))*uT;p.x+=sin(uT*(f?2.2:.5)+i.w*40.)*(f?.9:1.6);vec3 o=cameraPosition+vec3(0.,6.,-30.);p=o+mod(p-o,B)-B*.5;float z=f?.07+.10*i.w:.05+.06*i.w;vA=f?.5+.5*sin(uT*9.+i.w*60.):.35;vP=p;gl_Position=projectionMatrix*viewMatrix*vec4(p+uX*position.x*z+uY*position.y*z,1.);}`,
      `uniform float uCur;varying vec2 q;varying float vA;varying vec3 vP;void main(){float a=smoothstep(1.,.1,length(q))*vA*smoothstep(2.,8.,distance(vP,cameraPosition));gl_FragColor=vec4((uCur<3.?vec3(1.,.42,.08):vec3(1.,.82,.55))*a,1.);}`, { ...add })); m.frustumCulled = false; m.visible = false; scene.add(m); }

  // 바닥: 앞줄이 지나간 자리까지가 새 세계다. 경계는 세계마다 번지고, 타고, 찍히고, 금 간다
  const floorM = mat(landGLSL + HOME_RISE + `attribute vec2 a;varying vec3 vP;varying vec2 vU;uniform float uBase;void main(){float s=uBase+a.y,u=a.x,k=slopeX(s),l=sqrt(1.+k*k);vec3 p=vec3(roadX(s)+u/l,ground(s,u)+hRise(u,s)*homeAt(s),-s+u*k/l);vP=p;vU=vec2(u,s);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    GLSL + HOME_FLOOR + STRATA + `varying vec3 vP;varying vec2 vU;uniform float uCur,uBeat;uniform vec4 uLook;uniform vec2 uDye;
    float lay(vec2 p){return vn(p*.045)*.62+vn(p*.13+7.)*.28+vn(p*.5)*.05;}
    
    void main(){float u=vU.x,s=vU.y,au=abs(u);setW(s);float wd=clamp(floor(s/480.),0.,5.),rag=0.,W0=min(wd,uCur);if(wd>uCur+.5){rag=s+(wd==3.?26.*vn(vec2(u*.16,s*.05)):wd==4.?22.*cells(vP.xz*.11).z:30.*fbm(vec3(vP.xz*.10,2.))+8.*vn(vP.xz*.7))-uFront;W0=rag<0.?wd:uCur;}int W=int(W0+.5),NX=int(wd+.5);
     vec3 up=vec3(0.,1.,0.),L=normalize(P(7)),q=cameraPosition-vP;float d=length(q),nr=exp(-d*.045),aa=fwidth(u)*1.2,fs=fwidth(s),fr=pow(clamp(1.-q.y/d,0.,1.),4.),road=1.-smoothstep(7.5-aa,7.5+aa,au),fib=1.+((vn(vP.xz*vec2(5.,21.))-.5)*.20+(vn(vP.xz*17.)-.5)*.16)*nr;
     vec3 r=reflect(-q/d,up),lit=env(up,6.)*1.25*P(6).y+P(4)*.62,a,c,o;float rim=smoothstep(.055+aa,.025,abs(au-7.1)),mid=smoothstep(.055+aa,.03,au)*step(.45,fract(s/6.));
     // 첫머리와 끝은 늘 다니던 길이다. 종이는 발밑에서부터 앞으로 번진다
     float hr=5.*vn(vP.xz*.35)+1.5*sin(u*1.3),hx=s+hr-(W==0?uReal.x:uReal.y);if(W==0?hx>0.:W==5&&hx<0.){c=homeFloor(u,s,vP,d,a);o=c;}
     else if(W==0){float zz=7.45+.16*(abs(fract(s*1.1)-.5)*2.-.5)*smoothstep(.9,.3,fs*1.1);road=1.-smoothstep(zz-aa,zz+aa,au);float f=s/24.,fold=(fract(f*.5)<.5?1.:-1.),line=smoothstep(.5-.0035-fwidth(f),.5-.001,abs(fract(f)-.5));a=vec3(.045,.052,.105)*fib*(1.+.10*fold);
      // 첫머리는 글줄이 찍힌 책장이다. 도시는 이 글줄에서 일어선다
      float ln=step(.30,fract(s/1.5))*step(fract(s/1.5),.72)*step(.20,h2(vec2(floor(u*2.4+7.*h1(floor(s/1.5))),floor(s/1.5))))*(.55+.45*step(.35,fract(u*2.4*3.+h1(floor(s/1.5))*21.)))*step(au,6.2)*smoothstep(1.1,.2,fs),pg=smoothstep(345.,235.,s+20.*vn(vP.xz*.2));a=mix(a,mix(vec3(.30,.27,.22),vec3(.055,.050,.060),ln*.85)*fib,pg);
      c=a*lit*(1.-.35*line);float st=step(.36,fract(s/2.6)),e=smoothstep(.075+aa,.045,abs(au-6.95))*st*(.75+.25*sin(s*22.+u*30.));c+=vec3(.55,.75,1.)*.75*e+P(3)*.45*mid;
      float h=lay(vP.xz)*7.,i=floor(h),t=fract(h),w=fwidth(h);vec3 g=vec3(.050,.078,.21)*(.62+.13*i)*fib;g*=1.-.50*exp(-t*9.)*smoothstep(1.2,.2,w);g*=1.+.45*smoothstep(1.-w*1.5-.03,1.,t)*smoothstep(.7,.2,w);float gl=step(.36,fract(s/3.1))*step(fract(s/3.1),.68)*step(.26,h2(vec2(floor(u*.8+9.*h1(floor(s/3.1))),floor(s/3.1))))*smoothstep(1.5,.3,fs);g=mix(g,mix(vec3(.30,.27,.22),vec3(.055,.05,.06),gl*.85)*fib,pg);o=g*(1.-.45*exp(-(au-zz)*1.5))*lit;}
     else if(W==1){float br=vn(vec2(u*5.,s*.05))*.6+vn(vec2(u*17.,s*.11))*.4,dry=smoothstep(.35,.75,br+.35*smoothstep(4.,7.4,au)),pd=smoothstep(.45,.7,vn(vP.xz*vec2(.35,.10)));a=mix(vec3(.040,.043,.055),vec3(.17,.165,.155),dry*.55);road=1.-smoothstep(7.35,7.5+aa,au+.5*(br-.5));c=a*lit*1.3+env(r,mix(3.2,1.,pd))*(.08+.5*fr)*(1.-.6*dry);
      float bl=fbm(vec3(vP.xz*.055,3.)),b2=smoothstep(.52,.60,bl),be=smoothstep(.035,.0,abs(bl-.54));o=mix(vec3(.40,.385,.345),vec3(.13,.135,.15),b2*.65+be*.35)*fib*(env(up,6.)*.85+.38)*(1.-.55*exp(-(au-7.4)*.9));c+=vec3(.75,.72,.64)*rim*.6+vec3(.62,.07,.035)*mid*.9;}
     else if(W==2){vec4 z=cells(vP.xz*.55);float hot=vn(vP.xz*.16+vec2(0.,uT*.12)),cr=smoothstep(.05+fs*.4,.0,z.y);a=vec3(.030,.022,.020)*(.7+.6*vn(vP.xz*3.));c=a*lit*1.6+env(r,3.)*(.03+.25*fr)+vec3(1.,.22,.02)*cr*(.10+.50*smoothstep(.45,.8,hot))*exp(-d*.012);
      float f=fbm(vec3(vP.xz*.075,uT*.03)),e=abs(fract(f*7.)-.5);o=vec3(.055,.026,.016)*fib*lit*1.7+vec3(1.,.27,.03)*(smoothstep(.10+fwidth(f)*5.,.0,e)*.62+.05*smoothstep(.45,.0,e))*(.5+.5*hot);c+=vec3(1.,.52,.14)*(rim*.95+mid*.8);}
     else if(W==3){float n=vn(vP.xz*vec2(3.,7.))*.6+vn(vP.xz*vec2(11.,23.))*.4*nr,rp=vn(vec2(u*.35+.8*vn(vP.xz*.3),s*1.5)),sp=0.;sp=max(sp,smoothstep(1.,.35,length(vec2((u-(-5.4))/1.7,(s-1586.)/2.9))));sp=max(sp,smoothstep(1.,.35,length(vec2((u-(0.0))/2.8,(s-1700.)/4.9))));sp=max(sp,smoothstep(1.,.35,length(vec2((u-(5.0))/1.8,(s-1812.)/3.1))));
      // 바람이 쓸어 온 고운 모래. 빛기둥이 닿은 데만 하얗게 탄다
      a=vec3(.27,.160,.165)*(.70+.45*n)*(.84+.28*rp);c=a*(lit*1.10+vec3(.10,.07,.09));o=vec3(.31,.170,.170)*(.55+.55*n)*(.75+.5*rp)*(lit+vec3(.10,.06,.08))*(1.-.45*smoothstep(8.,12.,au));vec3 hot=vec3(1.,.74,.42)*sp*(.72+.35*n);c+=hot;o+=hot;float warm=exp(-pow((s-1700.)*.05,2.))*.10;c+=vec3(1.,.45,.15)*warm*a*3.;c+=vec3(1.,.72,.42)*(rim*.55+mid*.5);}
     else if(W==4){float sh=uT*.10;float dye=smoothstep(12.,-12.,s+6.*vn(vP.xz*.3)-uDye.x);vec4 z=cells(vP.xz*vec2(.20,.13)+vec2(sh,0.));vec3 k=pane(z.z)*smoothstep(.02,.10,z.y),m2=pane(fract(z.w+.4));float bm=.35+.65*smoothstep(.30,.65,vn(vP.xz*.07+4.));a=vec3(.050,.050,.068)*(.85+.3*vn(vP.xz*2.));c=a*lit*1.2+env(r,1.8)*(.07+.5*fr)+k*.13*bm;vec4 z2=cells(vP.xz*vec2(.11,.08)-vec2(sh*.6,3.));o=vec3(.040,.038,.060)*lit*1.3+env(r,2.4)*(.05+.35*fr)+pane(z2.z)*smoothstep(.01,.10,z2.y)*.17*bm;c=mix(vec3(dot(c,vec3(.33)))*vec3(.8,.9,1.),c,dye);o=mix(vec3(dot(o,vec3(.33)))*vec3(.8,.9,1.),o,dye);c+=vec3(.9,.92,1.)*(rim*.85+mid*.5)+vec3(1.,.86,.60)*.9*exp(-abs(s-uDye.x)*.16);}
     else{float w1=vn(vec2(u*9.,s*9.)),tw=.5+.5*sin(s*9.)*smoothstep(1.,.2,fs);a=vec3(.20,.030,.038)*(.75+.25*tw)*(.85+.3*w1);c=a*lit*1.25+env(r,4.)*.04+vec3(.95,.66,.28)*(rim+smoothstep(.03+aa,.012,abs(au-6.8)))*.62+vec3(.95,.66,.28)*mid*.5;road=1.-smoothstep(7.45-aa,7.45+aa,au);
      float pl=floor(vP.x/17.),gx=vP.x+pl*3.7,g=vn(vec2(gx*1.1+1.6*vn(vec2(gx*.10,vP.z*.012)),vP.z*.035)),g2=vn(vec2(gx*7.,vP.z*.12)),jn=smoothstep(.10+fwidth(vP.x),.02,abs(fract(vP.x/17.+.5)-.5)*17.);o=mix(vec3(.20,.095,.040),vec3(.085,.036,.017),smoothstep(.3,.7,g)*.75+.25*g2)*(1.-.7*jn)*lit*1.35+env(r,3.)*(.03+.30*fr);float az=atan(-q.x,q.z)-uLook.z;o+=vec3(1.,.62,.26)*.20*exp(-az*az*14.)*smoothstep(8.,60.,d)*exp(-d*.006);}
     // 경계: 먹의 젖은 테, 타는 테, 찍히는 그림자, 금 간 빛
     c=mix(o,c,road);if(wd>uCur+.5){float e=abs(rag);if(NX==1)c=mix(c,vec3(.014,.015,.022),exp(-e*.22)*.92);else if(NX==2){c*=1.-.9*exp(-max(0.,rag)*.13)*step(0.,rag);c+=vec3(1.,.38,.06)*1.2*exp(-e*.45);}else if(NX==3)c=mix(c,vec3(.42,.23,.22)*(.6+.8*vn(vP.xz*4.)),exp(-e*.20)*.85);else if(NX==4)c+=vec3(.9,.92,1.)*.8*exp(-e*.5);else c*=1.-.6*exp(-max(0.,rag)*.08)*step(0.,rag);}
     if(W==0||W==5)c=mix(c,W==0?vec3(.60,.56,.48):vec3(.95,.70,.48),.85*exp(-abs(hx)*(W==0?2.2:.5))*step(abs(hx),30.));
     vec2 du=vU-uPS.yx;c*=1.-.60*exp(-(du.x*du.x*18.+du.y*du.y*2.2))*uPS.w;
     c+=boardLight(vP,up)*(a*1.2+.035);gl_FragColor=vec4(misty(c,vP,.05*(1.-road)),1.);}`, { side: T.DoubleSide });

  /** 13m마다 놓는 것들(world.js의 SET) */
  world.set.paper = (i, side, s, act, r) => {
    if (s < 0) return; const g = act.sky, l = s % ACT, any = (n, k) => n + Math.floor(r() * k), tilt = -side * (.10 + r() * .18), odd = i % 2 === (side > 0 ? 0 : 1);
    if (side > 0) { const n = Math.ceil(s / ACT), x = n * ACT; if (n > 0 && n < 5 && x < s + 13) { if (n === 1) put("hbrush", x + 2, 1.2, 9.5, 0, 1, 0, -.30); if (n === 2) { put("hmatch", x + 2, 14.5, -2, 0, 1, 0, .72); const [dx, dy] = [Math.sin(.72) * 23.6, Math.cos(.72) * 23.6]; put("mflame", x + 2.4, 14.5 - dx, dy - 2.4, 0, 9); } if (n === 4) put("gpane", x, 0, 6.5, 0, 1); } }
    if (l > ACT - 14 && g < 5) return;
    if (g === 0) { home.hoian(i, side, s, r); const m = 1; if (l > 120) { put(any("ppn", 9), s + r() * 3, side * (14 + r() * 2.6), -.15, tilt, m * (.80 + r() * .35)); if (r() < .75) put(any("ptree", 2), s + 6 + r() * 3, side * (9.4 + r() * 1.4), -.1, tilt * .5, .62 + r() * .35); if (i % 11 === (side > 0 ? 3 : 8)) put("pmill", s + 4, side * 21, -.1, tilt, 1.5); if (side > 0 && i === 27) put("pbridge", s, 0, 0, 0, 1); if (r() < .75) put(any("ppn", 9), s + 5 + r() * 4, side * (25 + r() * 6), -.15, tilt, 1.2 + r() * .5); if (r() < .5) put(any("ppn", 9), s + 8, side * (42 + r() * 14), -.15, tilt, 1.7 + r() * .7); } if (l > 120 && r() < .42) put("pps", s + r() * 10, side * (3 + r() * 13), 9.5 + r() * 8, 0, .8 + r() * .5); return; }
    if (g === 1) { if (r() < .85) put("imount", s + r() * 9, side * (34 + r() * 40), -7, 0, [58 + r() * 50, 36 + r() * 40, 1]); const grove = .5 + .5 * Math.sin(s * .031 + side); for (let k = 0; k < 3; k++) if (r() < .95 * grove) put("ibam", s + r() * 12, side * (9.8 + r() * r() * 11), -.6, r() * 6.3, .8 + r() * .55); if (grove < .55 && r() < .7) put("ipine", s + r() * 6, side * (12.5 + r() * 5), -.4, r() * 6.3, .8 + r() * .7); if (i % 13 === (side > 0 ? 6 : 11)) put("ipav", s, side * 17.5, 0, r(), 1.3); if (i % 10 === (side > 0 ? 9 : 3)) put("iboat", s + 4, side * (14 + r() * 4), .1, .5 + r(), 1); if (side > 0 && i === 64) put("ispan", s, 0, 0, 0, 1); const calmed = s > 640 && s < 810;   // 잉어가 용이 되는 자리에서는 다른 잉어를 비운다
      if (!calmed && odd && r() < .36) put("ikoi", s + 6, side * (15 + r() * 13), 6 + r() * 9, side * (1.05 + r() * .5), 1 + r() * .7); if (!calmed && side > 0 && i % 9 === 4) put("ikoi", s, (r() - .5) * 6, 13.5, i % 2 ? 1.2 : -1.2, 1.6); return; }
    if (g === 2) { if (odd || r() < .35) { const z = 1 + r() * .45, u = 12 + r() * 3.5; put("ftree", s, side * u, 0, r() * 6.3, z); for (let k = 0; k < 7; k++) { const a = k * .9 + r(), q = (1.2 + 2.6 * r()) * z; put("fleaf", s + Math.sin(a) * q, side * u + Math.cos(a) * q, (7.2 + r() * 4.6) * z, 0, (3.6 + r() * 2.6) * z); } } if (r() < .6) { const z = 1.6 + r(), u = 30 + r() * 26; put("ftree", s + 5, side * u, -1, r() * 6.3, z); for (let k = 0; k < 4; k++) put("fleaf", s + 5 + (r() - .5) * 5, side * u + (r() - .5) * 7, (8 + r() * 4) * z, 0, 6.4 * z); } if (i % 9 === (side > 0 ? 2 : 6)) { const u = side * 20; put("fhouse", s + 6, u, 0, side * -.4, 1.25); for (let k = 0; k < 3; k++) put("fleaf", s + 4 + k * 2, u + (k - 1) * 3, 7.5, 0, 6 + r() * 3); } if (r() < .35) { const u = side * (10 + r() * 2); put("fstump", s + 8, u, 0, r() * 6, .8 + r() * .5); if (r() < .6) put("fleaf", s + 8, u, 1.4, 0, 3); } if (side > 0 && i === 98) put("flog", s, 0, 0, .1, 1); for (let k = 0; k < 2; k++) put("fpage", s + r() * 13, side * (9 + r() * 16), 1 + r() * 4, 0, .8 + r() * .9); return; }
    if (g === 3) return;
    if (g === 4) { const m4 = i % 6; if (m4 === 0 || m4 === 2 || m4 === 3) put(any("gwin", 3), s, side * (15.5 + r() * 2), -.4, side * -.75, .85 + r() * .35); else if (m4 === 4) { put("grose", s, side * 17, 0, -side * .45, .9 + r() * .4); } if (m4 % 2) { const z = .8 + r() * .7; put(r() < .6 ? "gtulip" : "glamp", s + 3, side * (10.4 + r() * 2.4), 0, r() * 6, z); if (r() < .6) put("gtulip", s + 7, side * (14 + r() * 6), 0, r() * 6, 1 + r()); } return; }
    // 책상 위
    if (l < 60 && side < 0 && i % 2) return; if (s > 2600) home.cappadocia(i, side, s, r); if (s > 2800) return;
    if (side > 0 && i % 14 === 9) put("dglass", s, 0, -.2, 0, [r() < .5 ? 1 : -1, 1, 1]);
    if (i % 11 === (side > 0 ? 4 : 9)) { put(i % 2 ? "dglobe" : "dcan", s + 4, side * 17, 0, r() * 6, 1.15); }
    else if (i % 5 === (side > 0 ? 0 : 3)) { let h = 0; for (let k = 0; k < 4; k++) { const z = 2.6 + r() * 1.6; put("dflat", s + 6, side * (19 + r() * 1.6), h, (r() - .5) * .5, [17 - k * 1.6, z, 15 - k]); h += z; } if (r() < .5) put("dink", s + 6, side * 18, h + 0, r() * 6, 1.5); }
    else if (i % 5 === (side > 0 ? 1 : 4)) { put("dink", s + 2, side * 16, 0, r() * 6, 1.1); put("dbrush", s + 3, side * 14.5, 2, 0, .9, 0, side * -.42); }
    else if (i % 5 === (side > 0 ? 3 : 1)) { put("dpen", s + 4, side * 13.5, 1.2, r(), .95, side * .25, -side * .85); }
    else if (i % 5 === (side > 0 ? 4 : 0)) for (let k = 0; k < 3; k++) put("dmatch", s + 3 + k * 2.4, side * (11 + r()), .7, (r() - .5) * .3, .62, Math.PI / 2 - .02, 0);
    for (let k = 0; k < 3; k++) { const w = 3.6 + r() * 3.4; put("dbook", s + k * 4.4, side * (40 + r() * 4), 0, -side * Math.PI / 2, [w > 4.3 ? 4.3 : w, 26 + r() * 14, 16]); }
  };
  const tale = paperTale(world, FS, { PAPER: STONE, INK, SEAL });
  const canyon = buildCanyon(world);
  /** 어느 세계를 지나는지 알린다 */
  return { floorM, update(p, on) {
    const cue = tale(p.s, U.uT.value, on); canyon(p.s, on); if (!on) { world.dust.visible = false; return { world: -1 }; }
    real(p.s, 130, 2600); const q = p.s; U.uPoke.value.set(ss(395, 425, q), ss(418, 436, q), ss(434, 439, q), ss(446, 458, q)); U.uDye.value.set(q < DYE ? -1e4 : q - 10 + (q - DYE) * 7, ss(DYE, DYE + 70, q)); U.uHome.value = p.s < 1400 ? 0 : 1; const cur = U.uSky.value.x, now = Math.min(5, Math.max(0, Math.floor(p.s / ACT))); U.uCur.value = cur; world.dust.visible = now === 2 || (now === 5 && p.s < 2620); return { world: p.s < 130 ? 6 : p.s > 2660 ? 7 : now, cue };
  } };
}
