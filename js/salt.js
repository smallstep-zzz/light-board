// 거울 사막의 볼거리: 지하주차장, 바다, 고래 입속, 밤의 얼음 바다, 백화점(mall.js), 출구. 때는 지나온 막(r)으로 잰다.
import * as T from "three";
import { ACT, at, edge, roadY, slopeX, trackGLSL } from "./track.js";
import { U, add, lightGLSL, mat } from "./world.js";
import { EXIT, HOLE, IN, LIPS } from "./acts.js";
import { MALL, buildMall } from "./mall.js";
import { buildReef } from "./reef.js";
import { buildWhale } from "./whale.js";
import { box, pipe, weld } from "./parts.js";
const cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), sm = (a, b, x) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t;
const ROOF = 5.4, WALL = 17, GAP = 14;   // 주차장 천장과 벽, 형광등 사이(m)
const OPEN = [1.10, 1.34];   // 천장이 걷히는 동안
const BESIDE = [512, 646], TURNED = 824;   // 고래가 옆에서 나란히 헤엄치는 동안(s), 다 돌아서서 마주 보는 자리
/** 고래의 남은 길(m): 60m 뒤에서 나타나 천천히 앞질러 간 뒤, 멀리서 크게 돌아 마주 본다 */
const left = (s) => { const k = 1.80, d0 = 1173.8 - (BESIDE[1] + 70); if (s < BESIDE[1]) return d0 + (BESIDE[1] - s) * k; const T0 = TURNED - BESIDE[1], x = cl((s - BESIDE[1]) / T0); return (2 * x ** 3 - 3 * x * x + 1) * d0 - (x ** 3 - 2 * x * x + x) * T0 * k; };

// 형광등의 빛은 자리를 셈해 모든 재질이 함께 받는다
const LIGHTS = lightGLSL + `uniform float uGone,uOut;
float sq(float x){return x*x;}
float flick(float s){float k=h1(s*.37);return (k<.07?step(.35,vn(vec2(uT*9.,s))):1.)*(.62+1.9*exp(-sq((mod(s+uT*95.,132.)-66.)/11.)));}
// 타는 사람이 있는 쪽 줄이 더 밝다
float lean(float side){return clamp(1.+side*uPS.y*.15,.22,1.8);}
vec3 tubes(vec3 p,vec3 n){float s=-p.z,u=p.x-roadX(s),y=p.y-roadY(s);vec3 o=vec3(0.);for(int i=0;i<2;i++)for(int k=-1;k<2;k++){float sd=float(i)*2.-1.,ts=(floor(s/${GAP}.)+.5+float(k))*${GAP}.;vec3 d=vec3(sd*3.4-u,5.05-y,-(ts-s));float q=dot(d,d);o+=vec3(.88,.96,1.)*flick(ts)*lean(sd)*(.30+.70*max(0.,dot(n,d/sqrt(q))))/(q+1.2);}return o*3.4;}
`;
/** 재질: 꼭짓점 색이 진짜 색이고 A가 역할이다. 1 벽, .9 자동차 칠, .8 유리, .7 스스로 빛남, .3 얼음. 고래 배 속을 지나기 전에는 바깥 것을 접어 둔다 */
const STUFF_VS = `attribute vec4 paint;uniform float uOut,uGone,uT;varying vec3 vP,vN,vL;varying vec4 vC;varying float vK;void main(){mat4 m=modelMatrix;vec3 o=vec3(0.),p=position;
#ifdef USE_INSTANCING
m=m*instanceMatrix;o=instanceMatrix[3].xyz;
#endif
#ifdef GROW
p*=smoothstep(.35,1.,uGone);
#endif
#ifdef SWAY
{float k=o.x*.4+o.z*.23,h=p.y;p.x+=(sin(uT*.8+k+h*.30)*.6+sin(uT*1.7+k*2.+h*.7)*.2)*h*h/(h+2.5)*.42;p.z+=cos(uT*.65+k+h*.26)*h*h/(h+2.5)*.26;}
#endif
#ifdef FLAP
p.y+=sin(uT*1.7+o.x*.2-abs(p.x)*1.5)*max(0.,abs(p.x)-.18)*.55;
#endif
vec4 w=m*vec4(p,1.);vP=w.xyz;vL=position;vN=normalize(mat3(m)*normal);vC=paint;vK=fract(sin(dot(o.xz,vec2(12.9,78.2)))*437.5);gl_Position=projectionMatrix*viewMatrix*w;
#ifndef STAY
if(uOut<.5&&-o.z>${LIPS}.)gl_Position=vec4(2.,2.,2.,1.);
#endif
}`;
const STUFF_FS = LIGHTS + `varying vec3 vP,vN,vL;varying vec4 vC;varying float vK;
void main(){setW(-vP.z);
#ifdef GONE
 float gn=vn3(vP*.55)*.8+vn3(vP*2.3)*.2-uGone*1.25+.12;if(gn<0.)discard;
#endif
 vec3 n=normalize(vN),v=normalize(cameraPosition-vP);if(dot(n,v)<0.)n=-n;vec3 k=P(12),alb=vC.rgb,c;float a=vC.a,g=vn(vP.zy*1.3+vP.x)*.6+vn(vP.zy*vec2(6.,4.)+vP.x*3.)*.4;
 bool car=abs(a-.9)<.04,glass=abs(a-.8)<.04,salt=abs(a-.3)<.04;
 if(car)alb=vK<.30?vec3(.012,.013,.016):vK<.52?vec3(.30,.31,.32):vK<.72?vec3(.10,.11,.12):vK<.86?vec3(.16,.018,.020):vec3(.030,.060,.13);else if(!glass)alb*=.66+.62*g;
 if(salt)alb=mix(vec3(.055,.17,.22),vec3(.42,.52,.57),smoothstep(-.1,.75,n.y+.25*(g-.5)));
 c=alb*(env(normalize(n+vec3(0.,.5,0.)),5.)*1.35*P(6).y+P(4)*max(0.,dot(n,normalize(P(7))))*1.7);
 if(k.x>.01)c+=alb*tubes(vP,n)*k.x*(1.-uGone);
 if(car||glass){vec3 r=reflect(-v,n);float f=.05+.95*pow(max(0.,1.-max(0.,dot(n,v))),4.);c+=env(r,1.5)*f*(glass?.9:.65);}
 if(P(5).z>.01)c+=P(2)*caustic(vP.xz*.16+vP.y*.09,uT)*.30*P(5).z*(.4+.6*max(0.,n.y));
 c+=boardLight(vP,n)*(alb*2.2+.012);
 if(abs(a-.7)<.04)c=vC.rgb;
#ifdef GONE
 c+=P(2)*exp(-gn*26.)*1.6*step(.01,uGone);
#endif
 gl_FragColor=vec4(fogged(c,vP,0.),1.);}`;


function car() {   // 앞이 -x
  const side = (pts, w, b) => { const g = new T.ExtrudeGeometry(new T.Shape(pts.map((p) => new T.Vector2(...p))), { depth: w - 2 * b, bevelSize: b, bevelThickness: b, bevelSegments: 3, curveSegments: 6 }).translate(0, 0, -w / 2 + b); return g; };
  const parts = [[side([[-2.08, .34], [-2.14, .60], [-1.98, .76], [-1.05, .92], [1.45, .98], [2.0, .94], [2.10, .70], [2.06, .34]], 1.80, .09), [1, 1, 1], .9], [side([[-1.02, .92], [-.32, 1.36], [.95, 1.38], [1.62, .96]], 1.50, .07), [.010, .012, .015], .8], [side([[-.34, 1.38], [-.30, 1.42], [.92, 1.45], [1.0, 1.40]], 1.34, .05), [1, 1, 1], .9]];
  for (const x of [-1.32, 1.32]) for (const z of [-.80, .80]) { parts.push([new T.CylinderGeometry(.33, .33, .22, 20).rotateX(Math.PI / 2).translate(x, .33, z), [.012, .012, .013]]); parts.push([new T.CylinderGeometry(.20, .20, .24, 12).rotateX(Math.PI / 2).translate(x, .33, z), [.30, .31, .32], .9]); }
  for (const z of [-.62, .62]) { parts.push([box(-2.24, -2.10, .60, .70, z - .20, z + .20), [.9, .95, 1], .7]); parts.push([box(2.12, 2.21, .70, .80, z - .22, z + .22), [.45, .015, .01], .7]); }
  return weld(parts);
}
export function buildSalt(world, calm) {
  const { scene, kinds, inst, put, free } = world, all = new T.Group(); scene.add(all); all.visible = false;
  Object.assign(U, { uGone: { value: 0 }, uSwim: { value: new T.Vector2() }, uMir: { value: null }, uMirOn: { value: 0 }, uRes: { value: new T.Vector2(1, 1) }, uFlip: { value: 1 }, uWhale: { value: new T.Vector4() } });
  const stuff = (d = {}) => mat(STUFF_VS, STUFF_FS, { side: T.DoubleSide, defines: d }), plain = stuff(), gone = stuff({ GONE: 1 }), mall = buildMall(world), reef = buildReef(world, stuff), kind = (n, g, k, m) => { kinds[n] = inst(g, k, m); free.push(n); };

  // 바닥: 세 가지 땅을 한 재질로 그린다. 거울은 뒤집어 그린 장면(uMir)을 화면 자리 그대로 읽는다
  const floorM = mat(trackGLSL + `attribute vec2 a;varying vec3 vP;varying vec2 vU;uniform float uBase;void main(){float s=uBase+a.y,w=abs(a.x),u=(w>7.605&&w<7.7?sign(a.x)*8.6:a.x)*(w>20.?3.:1.),k=slopeX(s),l=sqrt(1.+k*k);vec3 p=vec3(roadX(s)+u/l,roadY(s),-s+u*k/l);vP=p;vU=vec2(u,s);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    LIGHTS + `uniform sampler2D uMir;uniform vec2 uRes;${MALL}uniform float uMirOn,uDay;uniform vec4 uWhale;uniform vec4 uLook;varying vec3 vP;varying vec2 vU;
    vec3 mir(vec2 o){vec2 q=gl_FragCoord.xy/uRes+o;return texture2D(uMir,clamp(q,.002,.998)).rgb;}
    // 다각형 금: 돌려주는 값은 [금까지의 거리, 조각의 번호]
    vec2 crack(vec2 p){vec2 g=floor(p),f=fract(p),mr=vec2(0.),mg=mr;float md=9.;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 o=vec2(i,j),r=o+.12+.76*h22(g+o)-f;float d=dot(r,r);if(d<md){md=d;mr=r;mg=o;}}float e=9.;for(int j=-2;j<=2;j++)for(int i=-2;i<=2;i++){vec2 o=mg+vec2(i,j),r=o+.12+.76*h22(g+o)-f;if(dot(mr-r,mr-r)>1e-5)e=min(e,dot(.5*(mr+r),normalize(r-mr)));}return vec2(e,h2(g+mg));}
    void main(){float u=vU.x,s=vU.y,au=abs(u);setW(s);float sea=uOut<.5?1.:step(s,${HOLE}.),shop=(1.-sea)*step(IN,s)*step(s,EXIT);vec3 kd=vec3(sea,(1.-sea)*(1.-shop),shop),up=vec3(0.,1.,0.);float d=length(cameraPosition-vP);vec3 v=(cameraPosition-vP)/d,c=vec3(0.),sun=P(4),L=normalize(P(7));float aa=fwidth(u)*1.2,near=exp(-d*.045),n1=vn(vP.xz*.9),n2=vn(vP.xz*4.3),fr=pow(clamp(1.-v.y,0.,1.),4.);
     vec2 du=vU-uPS.yx;float under=exp(-(du.x*du.x*18.+du.y*du.y*2.2))*uPS.w;vec3 bl=boardLight(vP,up);if(uOut<.5&&au>13.2)cvK=1.;float tg=sea*step(${LIPS}.,s)*step(au,13.2)*smoothstep(0.,.25,uWhale.y);
     float wet=smoothstep(.2,.95,uGone)*sea*(1.-tg);
     if(kd.x>.01){vec3 a=vec3(.055,.058,.062)*(.75+.5*n1)*(.85+.3*n2);a=mix(a,vec3(.020,.050,.036),.75*smoothstep(7.5-aa,7.5+aa,au));   // 달리는 길은 회색, 차 대는 칸은 초록 칠
      float paint=smoothstep(.07+aa,.05,abs(au-7.4))+smoothstep(.06+aa,.04,au)*step(.5,fract(s/7.))+smoothstep(.06+fwidth(s),.04,abs(mod(s,4.)-2.))*step(7.4,au)*step(au,14.);
      float ay=fract(s/42.)*42.-8.,ax=au-3.3;paint+=step(abs(ax),.13)*step(0.,ay)*step(ay,3.)+step(3.,ay)*step(ay,4.4)*step(abs(ax),(4.4-ay)*.42);
      a=mix(a,vec3(.58,.58,.54)*(.7+.4*n2),min(1.,paint)*.85*(1.-wet*step(7.8,au)));
      // 바다: 길섶은 물결무늬 모래밭이고, 달리는 길에도 모래가 얇게 쓸려 와 있다
      if(wet>0.){float dune=fbm(vec3(vP.xz*.10,3.)),rp=sin((vP.z*.9+vP.x*.35)*2.6+dune*16.+n1*2.),far=exp(-d*.035),sd=max(smoothstep(7.4,8.8,au+2.2*(dune-.5)),.62*smoothstep(.50,.66,fbm(vec3(vP.xz*vec2(.20,.07),8.))));vec3 sand=vec3(.40,.36,.25)*(.72+.35*dune+.22*n2*far)*(1.+.24*rp*far);sand=mix(sand,vec3(.10,.17,.09),.55*smoothstep(.56,.70,fbm(vec3(vP.xz*.16,21.)))*step(8.,au));a=mix(a*vec3(.85,1.,.95),sand,sd*wet);}
      c+=kd.x*(a*(env(up,6.)*1.2*P(6).y+tubes(vP,up)*(1.-uGone)*1.25+P(4)*.35)+bl*(a*1.4+.05));
      vec3 r=vec3(0.);float ro=.012+.030*n1;for(int i=0;i<5;i++)r+=mir(vec2((n2-.5)*.006*near,(float(i)-2.)*ro*.5));c+=kd.x*r*.2*(.16+.75*fr)*(1.-.94*wet)*uMirOn*(.55+.75*smoothstep(.35,.7,vn(vP.xz*vec2(.35,.10))));if(P(5).z>.01)c+=P(2)*caustic(vP.xz*.30,uT)*.40*P(5).z;
      // 혀에서 배 속까지 이어지는 길: 젖은 살결 위에 물결처럼 깜박이는 빛점이 양쪽 가장자리를 알려 준다
      if(tg>0.){float k=s-${LIPS}.,q=fbm(vec3(u*.55,s*.8,1.)),w=fbm(vec3(u*1.7,s*1.1,4.));vec3 a=mix(vec3(.10,.030,.034),vec3(.30,.105,.095),q*.65+w*.35)*(1.-.45*exp(-u*u*7.));vec2 e=vec2(au-7.2,(fract(s/3.)-.5)*3.);float r2=dot(e,e),on=.55+.45*sin(s*.14-uT*5.);
       vec3 m=a*(bl*1.25+.045+vec3(.35,.75,.80)*exp(-k*.11))+bl*.10*smoothstep(.55,.8,w)+vec3(.08,.30,.34)*smoothstep(${LIPS + 2}.,${LIPS + 75}.,uPS.x)*exp(-max(0.,${HOLE}.-s)*.075)*(.10+.30*n1)+vec3(.10,1.1,.95)*on*(smoothstep(.030,.012,r2)*1.5+exp(-r2*5.)*.20);c=mix(c,m,tg);}}
     // 검고 맑은 얼음: 속에 깊이가 다른 흰 금과 갇힌 거품이 있고, 하늘은 흐리게만 비친다. 길 바깥은 눈이 덮는다
     if(kd.y>.01){vec2 w0=vP.xz*.20+(vec2(n1,n2)-.5)*.07,dp=v.xz/max(v.y,.12);float fa=exp(-d*.040),k1=crack(w0).x,k2=crack(w0*1.7+dp*.10+7.).x,thin=smoothstep(.016+fwidth(w0.y)*.6,.0,k1),deep=smoothstep(.075,.0,k2);
      vec3 ice=mix(vec3(.0035,.016,.024),vec3(.008,.050,.062),fbm(vec3(vP.xz*.09,2.)))+vec3(.020,.075,.085)*deep*fa*.55+vec3(.13,.24,.27)*thin*fa*(.4+.6*n1);
      vec2 bq=vP.xz*2.1+dp*.16,bi=floor(bq),be=fract(bq)-.5-.28*(h22(bi)-.5);ice+=vec3(.05,.11,.12)*step(.80,h2(bi))*smoothstep(.17,.11,length(be))*exp(-d*.09);
      vec3 rf=vec3(0.);for(int i=0;i<5;i++)rf+=mix(env(vec3(-v.x,v.y,-v.z),2.),mir(vec2((n2-.5)*.004*near,(float(i)-2.)*.0055+(n1-.5)*.006)),uMirOn);rf*=.2;rf=rf/(1.+1.6*max(rf.r,max(rf.g,rf.b)));
      float sn=smoothstep(7.5,8.7,au+1.1*(fbm(vec3(vP.xz*.35,5.))-.5)+.4*(n2-.5))+.30*smoothstep(.62,.80,fbm(vec3(vP.xz*vec2(.5,.13)+uT*vec2(.05,0.),9.)))*fa;sn=min(sn,1.);
      vec3 w=ice+rf*(.20+.55*fr)+bl*(.055+.35*thin*fa);w*=1.-.45*under;vec3 snow=vec3(.40,.50,.56)*(.70+.45*n2)*(env(up,6.)*1.6+sun*.55+vec3(.010,.016,.020))+bl*.45;w=mix(w,snow,sn);
      vec2 e=vec2(au-7.25,(fract(s/6.)-.5)*6.);float r2=dot(e,e);w+=mix(P(2),P(3),step(.5,fract(s/12.)))*(smoothstep(.022,.010,r2)*.75+exp(-r2*7.)*.10);
      c+=kd.y*w;}
     if(kd.z>.01){vec3 L0=lamp(s);vec2 tq=vec2(u/1.625,s/1.625),ti=floor(tq),tf=abs(fract(tq)-.5);float h=h2(ti),seam=smoothstep(.5-.010-fwidth(tq.y),.5-.003,max(tf.x,tf.y))*exp(-d*.03),ve=fbm(vec3(vP.xz*.55+h*7.,h*3.)),vein=smoothstep(.045,.0,abs(ve-.5))*.5;
      vec3 a=mix(vec3(.50,.47,.42),vec3(.40,.37,.33),h*.5)*(.86+.28*ve);a=mix(a,vec3(.26,.23,.20),vein*.6);float band=smoothstep(7.3-aa,7.3+aa,au)*smoothstep(8.5+aa,8.5-aa,au);a=mix(a,vec3(.075,.060,.050)*(.8+.6*ve),band);a=mix(a,vec3(.60,.40,.14),smoothstep(.05+aa,.03,min(abs(au-7.3),abs(au-8.5))));a*=1.-.45*seam;float rug=smoothstep(7.25+aa,7.25-aa,au),wv0=vn(vP.xz*vec2(38.,9.)),ed=smoothstep(.05+aa,.03,abs(au-6.75))*(1.-.5*step(.5,fract(s*.5)));a=mix(a*.62,mix(vec3(.020,.028,.060),vec3(.030,.040,.080),wv0)*(.8+.4*n1),rug);a=mix(a,vec3(.34,.22,.08),ed*rug*.75+smoothstep(.035+aa,.02,au)*step(.5,fract(s/7.))*rug*.8);
      c+=kd.z*(a*L0*(.62+.08*sin(s*.483))+a*tone(s)*(1.-rug)*(.55+.6*fr)+L0*fr*.10*(1.-rug)+bl*(a*1.1+.02));c*=1.-.45*under;c=mix(c,L0*.34,1.-exp(-d*.0016));}
     else c*=1.-.45*under*kd.x;
     gl_FragColor=vec4(kd.x<.5||tg>.9?c:fogged(c,vP,0.),1.);}`, { side: T.DoubleSide });

  // 주차장의 껍데기: 벽, 천장, 관을 한 단면으로 그려 길을 따라 뽑는다. [u, 높이, 종류]
  const lines = [[[-WALL, -.1, 0], [-WALL, ROOF, 0]], [[-WALL, ROOF, 1], [0, ROOF, 1], [WALL, ROOF, 1]], [[WALL, ROOF, 0], [WALL, -.1, 0]]];
  for (const [u, h, r, k] of [[-6.4, 4.85, .20, 2], [-7.0, 5.0, .12, 3], [6.2, 4.75, .34, 2], [.9, 5.12, .07, 3], [10.5, 4.9, .16, 2], [-11.5, 4.8, .26, 2]]) lines.push(Array.from({ length: 9 }, (_, i) => [u + Math.cos(i / 8 * 6.2832) * r, h + Math.sin(i / 8 * 6.2832) * r, k]));
  const SS = Array.from({ length: 66 }, (_, i) => -16 + i * 6), ga = [], gn = [], gi = []; for (const l of lines) for (let k = 0; k < l.length - 1; k++) { const [p, q] = [l[k], l[k + 1]], nx = q[1] - p[1], ny = p[0] - q[0], len = Math.hypot(nx, ny), base = ga.length / 4; SS.forEach((s) => { for (const e of [p, q]) { ga.push(e[0], e[1], s, e[2]); gn.push(nx / len, ny / len, 0); } }); for (let j = 0; j < SS.length - 1; j++) { const o = base + j * 2; gi.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); } }
  const hg = new T.BufferGeometry(); hg.setAttribute("a", new T.Float32BufferAttribute(ga, 4)); hg.setAttribute("position", new T.Float32BufferAttribute(new Float32Array(ga.length / 4 * 3), 3)); hg.setAttribute("normal", new T.Float32BufferAttribute(gn, 3)); hg.setIndex(gi);
  const shell = new T.Mesh(hg, mat(trackGLSL + `attribute vec4 a;uniform vec4 uPS;varying vec3 vP,vN;varying vec3 vA;void main(){float s=floor(uPS.x/6.)*6.+a.z,k=slopeX(s),l=sqrt(1.+k*k);vec4 w=modelMatrix*vec4(roadX(s)+a.x/l,roadY(s)+a.y,-s+a.x*k/l,1.);vP=w.xyz;vN=mat3(modelMatrix)*normal;vA=vec3(a.x,s,a.w);gl_Position=projectionMatrix*viewMatrix*w;}`,
    LIGHTS + `varying vec3 vP,vN,vA;void main(){float s=vA.y;if(s>${edge(2)}.)discard;setW(s);float gn=vn3(vP*.55)*.8+vn3(vP*2.3)*.2-uGone*1.25+.12;if(gn<0.)discard;vec3 n=normalize(vN),v=normalize(cameraPosition-vP);if(dot(n,v)<0.)n=-n;float y=abs(vP.y-roadY(s)),g=vn(vP.zy*.7+vP.x*.6)*.55+vn(vP.zy*3.1+vP.x*2.)*.45;vec3 a=vec3(.150,.153,.158)*(.6+.7*g);
     if(vA.z<.5){float px=fwidth(y)+1e-3;a=mix(a,vec3(.032,.105,.080)*(.75+.5*g),smoothstep(1.25+px,1.25-px,y));a=mix(a,vec3(.60,.42,.05),smoothstep(.07+px,.07-px,abs(y-1.33)));a*=1.-.5*smoothstep(.02,.0,abs(fract(s/8.)-.5));}
     else if(vA.z<1.5){a=vec3(.060,.062,.066)*(.55+.9*g);a*=1.-.55*smoothstep(.03,.0,abs(fract(s/4.)-.5));}
     else if(vA.z<2.5){a=vec3(.17,.175,.18)*(.8+.3*g);a*=1.-.45*smoothstep(.04,.0,abs(fract(s/3.)-.5));}else a=vec3(.20,.045,.030);
     vec3 c=a*(env(normalize(n+vec3(0.,.3,0.)),5.)*1.3*P(6).y+tubes(vP,n)*(1.-uGone*.8)*(vA.z<1.5&&vA.z>.5?1.7:1.)+P(4)*.25);if(P(5).z>.01)c+=P(2)*caustic(vP.xz*.16+vP.y*.11,uT)*.45*P(5).z;c+=boardLight(vP,n)*(a*2.+.01);c+=P(2)*exp(-gn*26.)*1.8*step(.01,uGone);gl_FragColor=vec4(fogged(c,vP,0.),1.);}`, { side: T.DoubleSide })); shell.frustumCulled = false; all.add(shell);
  kind("beam", weld([[box(-WALL, WALL, 4.72, ROOF, -.28, .28), [.105, .108, .112]], [box(-WALL, WALL, 4.70, 4.74, -.36, .36), [.14, .143, .148]]]), 60, gone);
  kind("pillar", weld([[box(-.42, .42, -.1, ROOF, -.42, .42), [.24, .245, .25]], [box(-.435, .435, .0, 1.15, -.435, .435), [.50, .33, .025]], [box(-.44, .44, .28, .50, -.44, .44), [.018, .018, .018]], [box(-.44, .44, .74, .96, -.44, .44), [.018, .018, .018]], [box(-.44, .44, 2.2, 2.75, -.44, .44), [.030, .16, .115]]]), 90, gone);
  kind("car", car(), 90, gone); kind("strip", weld([[box(-.13, .13, 5.08, 5.20, -1.75, 1.75), [.10, .10, .105]]]), 120, gone);
  // 형광등과, 거기서 쏟아져 내리는 빛의 판. 앞에서부터 물결처럼 밝아져 머리 위로 지나간다
  const tubeM = (body, o) => mat(trackGLSL + `uniform float uT;uniform vec4 uPS;float lean(float side){return clamp(1.+side*uPS.y*.15,.22,1.8);}varying vec3 vP;varying vec2 vQ;varying float vF;float h1(float n){return fract(sin(n*127.1)*43758.5453);}void main(){vec4 w=modelMatrix*instanceMatrix*vec4(position,1.);w.x+=uPS.y*.42*max(0.,5.-position.y)/5.;vP=w.xyz;vQ=uv;float s=-instanceMatrix[3].z;float w0=(mod(s+uT*95.,132.)-66.)/11.;vF=(.62+1.4*exp(-w0*w0))*lean(sign(instanceMatrix[3].x-roadX(s)));if(h1(s*.37)<.07)vF*=step(.35,fract(sin(floor(uT*14.)+s)*43.7));gl_Position=projectionMatrix*viewMatrix*w;}`, LIGHTS + `varying vec3 vP;varying vec2 vQ;varying float vF;void main(){float gn=vn3(vP*.55)*.8+vn3(vP*2.3)*.2-uGone*1.25+.12;if(gn<0.)discard;setW(-vP.z);vec3 w=mix(vec3(.90,.97,1.),P(2)+.25,uGone);float d=distance(cameraPosition,vP);${body}}`, o);
  kind("tubeA", new T.CylinderGeometry(.055, .055, 3.2, 8).rotateX(Math.PI / 2).translate(0, 5.03, 0), 120, tubeM(`gl_FragColor=vec4(w*(.85+1.25*vF)*exp(-d*.0035),1.);`));
  const fan = (t) => { const g = new T.PlaneGeometry(1, 1, 1, 6), p = g.attributes.position, V = new T.Vector3(); for (let i = 0; i < p.count; i++) { const y = .5 - p.getY(i), z = p.getX(i) * (3.2 + y * 3.4); V.set(Math.sin(t) * y * 7.2, 5.0 - Math.cos(t) * y * 7.2, z); p.setXYZ(i, V.x, V.y, V.z); } return g; };
  const fg = (() => { const gs = [-.95, -.38, .38, .95].map((t) => fan(t).toNonIndexed()), g = new T.BufferGeometry(); for (const [k, n] of [["position", 3], ["uv", 2]]) g.setAttribute(k, new T.Float32BufferAttribute(gs.flatMap((q) => [...q.attributes[k].array]), n)); return g; })();
  kind("shaft", fg, 120, tubeM(`float y=1.-vQ.y,x=abs(vQ.x-.5)*2.,n=.55+.9*vn(vec2(vQ.x*7.+vP.z*.2,uT*.7));gl_FragColor=vec4(w*vF*.080*n*pow(max(0.,1.-y),1.25)*smoothstep(1.,.72,x)*smoothstep(1.,6.,d)*exp(-d*.010),1.);`, { ...add, side: T.DoubleSide }));

  const whale = buildWhale(LIGHTS); all.add(whale);
  // 배 속 끝의 빛: 먼 데서는 뿌연 빛이다가, 다가가면 걷히며 밤의 얼음 바다가 드러난다
  const end = new T.Mesh(new T.PlaneGeometry(60, 60), new T.ShaderMaterial({ uniforms: { uK: { value: 1 }, uL: { value: 0 } }, vertexShader: `void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`, fragmentShader: `uniform float uK,uL;void main(){gl_FragColor=vec4(mix(vec3(.012,.07,.085),vec3(.010,.045,.060),uL),uK);}`, transparent: true, depthWrite: false, side: T.DoubleSide })); end.renderOrder = 20; end.visible = false; all.add(end);

  // 얼음 덩이: 길가의 작은 조각과 먼 데 떠 있는 빙산. 각진 면마다 빛이 다르고 위에는 눈이 앉는다
  for (const [n, count, k] of [["floe", 120, 1.7], ["berg", 24, 5.1]]) { const g = new T.IcosahedronGeometry(1, 2), q = g.attributes.position; for (let i = 0; i < q.count; i++) { const x = q.getX(i), y = q.getY(i), z = q.getZ(i), f = 1 + .30 * Math.sin(x * 3.1 + k) * Math.cos(z * 2.7 + k * 2) + .16 * Math.sin(y * 6.3 + x * 4 + k); q.setXYZ(i, x * f, Math.max(-.12, y * f * (.8 + .35 * Math.sin(x * 2.3 + k))), z * f); } g.computeVertexNormals(); kind(n, weld([[g, [.4, .5, .55], .3]]), count, plain); }

  // 길 위의 것: 붉은 불이 켜진 것은 피하고(노랑과 검정 줄무늬 막대, 주황 통), 초록 화살표가 흐르는 비탈은 탄다. 백화점 안에서는 가게 물건으로 바뀐다
  const still = stuff({ STAY: 1 }), wear = (n, q) => { kinds[n] = inst(weld(q), 24, still); world.worn.push(n); }, YEL = [.85, .50, .02], BLK = [.012, .012, .014], LAMP = [4.2, .14, .06];
  { const q = []; for (let i = 0; i < 8; i++) q.push([box(-1.3 + i * .325, -.975 + i * .325, .16, .66, -.16, .16), i % 2 ? BLK : YEL]); for (const x of [-1, 1]) q.push([box(x - .16, x + .16, 0, .16, -.42, .42), BLK], [new T.SphereGeometry(.12, 14, 10).translate(x, .74, 0), LAMP, .7]); q.push([box(-1.3, 1.3, .10, .16, -.18, .18), LAMP, .7]); wear("bar", q); }
  { const q = [[new T.LatheGeometry([[.85, 0], [.85, .12], [.70, .14], [.62, .5], [.62, 1.36], [.50, 1.44], [0, 1.44]].map((p) => new T.Vector2(...p)), 24), [.80, .17, .02]], [new T.CylinderGeometry(.20, .22, .24, 16).translate(0, 1.56, 0), LAMP, .7]]; for (const y of [.42, .82, 1.2]) q.push([new T.CylinderGeometry(.632, .632, .17, 24, 1, true).translate(0, y, 0), y === .82 ? BLK : [.80, .80, .78]]); q.push([new T.CylinderGeometry(.86, .86, .06, 24, 1, true).translate(0, .06, 0), LAMP, .7]); wear("tub", q); }
  { const GO = [.16, 2.5, .62], q = [], y = (z) => { const t = (2.6 - z) / 5.2; return .02 + (.9 * t * t + .1 * t) * 1.15; }, tri = (...p) => { const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(p.flat(), 3)); g.computeVertexNormals(); return g; }, quad = (a, b, c, d) => tri(a, b, c, a, c, d);   // 비탈은 play.js의 rampH와 같은 곡선
    for (let i = 0; i < 13; i++) { const a = 2.6 - i * .4, b = a - .4; q.push([quad([-1.8, y(a), a], [1.8, y(a), a], [1.8, y(b), b], [-1.8, y(b), b]), [.012, .045, .035]]); for (const x of [-1.8, 1.8]) q.push([quad([x, 0, a], [x, y(a), a], [x, y(b), b], [x, 0, b]), [.012, .045, .035]], [pipe([x, y(a), a], [x, y(b), b], .05), GO, .7]); }
    q.push([box(-1.8, 1.8, 0, y(-2.6), -2.62, -2.58), [.012, .045, .035]], [box(-1.8, 1.8, y(-2.6) - .04, y(-2.6) + .05, -2.64, -2.54), GO, .7]);
    for (const z of [1.5, .5, -.5, -1.5, -2.4]) for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const p = (k, w) => { const c = z + k * .16 + w; return [s * k * .33, y(c) + .03, c]; }; q.push([quad(p(i, 0), p(i + 1, 0), p(i + 1, .34), p(i, .34)), GO, .7]); }
    for (const x of [-1.95, 1.95]) { q.push([pipe([x, 0, -2.5], [x, 2.3, -2.5], .035), GO, .7]); for (const s of [-1, 1]) q.push([pipe([x, 2.7, -2.5], [x + s * .26, 2.34, -2.5], .055), GO, .7]); } wear("jump", q);
    for (const [n, sx, sy, c] of [["jumpK", .8, 1.6, [.20, 1.1, 3.0]], ["jumpL", 1.28, .62, [2.4, 1.9, .25]]]) { const g = kinds.jump.geometry.clone().scale(sx, sy, 1), a = g.attributes.paint; for (let i = 0; i < a.count; i++) if (Math.abs(a.getW(i) - .7) < .04) a.setXYZ(i, ...c); kinds[n] = inst(g, 12, still); world.worn.push(n); } }
  world.worn.push(...mall.wares); world.dress = (o) => (o.kind === "ramp" ? "jump" : o.kind === "kick" ? "jumpK" : o.kind === "long" ? "jumpL" : o.kind === "bump" ? "bump" : o.s > IN && o.s < EXIT ? (o.kind === "drum" ? "tall" : "low") + Math.floor(o.s * 7) % 3 : o.kind === "drum" ? "tub" : "bar");

  /** 13m마다 놓는 것들(world.js의 SET) */
  world.set.salt = (i, side, s, act, r) => {
    const face = side > 0 ? 0 : Math.PI, end = edge(1) + ACT * .40;
    reef.place(i, side, s, r); if (s < end) { if (s < 0) return; put("pillar", s, side * 8.5, 0, 0, 1); if (side > 0) { put("beam", s, 0, 0, 0, 1); } for (const d of [2.1, 6.0, 9.9]) if (r() < .52) put("car", s + d + .5, side * (12.0 + r() * .5), 0, face + (r() - .5) * .05, 1);
      if (s < end - 40) for (let k = 0; k < 3; k++) { const x = (Math.floor(s / GAP) + .5 + k) * GAP; if (x >= s && x < s + 13) for (const n of ["tubeA", "strip", "shaft"]) put(n, x, side * 3.4, 0, 0, 1); } return; }
    if (s > IN - 13 && s < EXIT - 6) return s >= IN && s + 13 <= EXIT + 6 ? mall.place(i, side, s, r) : undefined;
    if (s > HOLE + 14) { const z = .85 + r() * .5; if (r() < .55) put("floe", s + r() * 9, side * (14.5 + r() * 5), -.05, r() * 6.3, [z, z * (.5 + r() * .7), z * 1.2]); if (r() < .5) { const q = 1 + r() * 2; put("floe", s + r() * 9, side * (22 + r() * 36), -.1, r() * 6.3, [q, q * .8, q]); } if (i % 5 === (side > 0 ? 1 : 3)) { const q = 6 + r() * 8; put("berg", s, side * (62 + r() * 50), -.5, r() * 6.3, [q * 1.4, q, q]); } }
  };

  // 거울: 온 장면을 땅 아래로 뒤집어 반 크기로 그려 둔다. 보드 타는 사람도 비친다
  const rt = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples: 0 }); U.uMir.value = rt.texture; const NAMES = [...world.worn, "item", "penguin", "pillar", "beam", "car", "strip", "tubeA", "floe", "berg", ...mall.names.filter((n) => /^(shop|sign|hull)/.test(n))]; let on = false, r0 = 0;
  const api = { floorM,
    size(w, h) { U.uRes.value.set(w, h); rt.setSize(Math.max(2, w >> 1), Math.max(2, h >> 1)); },
    mirror(r, cam, fx, rider) {   // 바닷속 모래와 백화점의 융단은 비치지 않으니 그리지 않는다
      const s = r0 * ACT, see = on && (s < edge(1) + 200 || (s > LIPS && s < IN + 10) || s > EXIT - 160); U.uMirOn.value = see ? 1 : 0; if (!see) return; const keep = new Set([...NAMES.map((n) => kinds[n]), all, mall.front, mall.back, world.sky, world.orbs]), h = 2 * roadY(r0 * ACT), was = [];
      for (const [s, ok] of [[scene, (o) => keep.has(o)], [fx, (o) => o === rider]]) { for (const o of s.children) { was.push([o, o.visible]); o.visible &&= !!ok(o); } s.scale.y = -1; s.position.y = h; } was.push([whale, whale.visible]); whale.visible = false; U.uFlip.value = -1;
      r.setRenderTarget(rt); r.clear(); r.render(scene, cam); r.render(fx, cam); for (const [o, v] of was) o.visible = v; for (const s of [scene, fx]) { s.scale.y = 1; s.position.y = 0; s.updateMatrixWorld(true); } U.uFlip.value = 1;
    },
    /** 앞등의 세기, 흔들림, 이번에 울린 소리를 돌려준다 */
    update(p, dt, now) {
      if (on !== now) { on = now; all.visible = on; r0 = 0; mall.front.visible = mall.back.visible = false; } if (!on) { U.uCave.value.set(0, 0, 0, 0); reef.reset(); return {}; } reef.update(p, U.uT.value); const r = p.s / ACT, was = r0 * ACT; r0 = r;
      U.uGone.value = cl((r - OPEN[0]) / (OPEN[1] - OPEN[0])); shell.visible = r < OPEN[1]; whale.visible = p.s > BESIDE[0] && p.s < HOLE + 12;
      const out = p.s > LIPS + 1, k = cl((r - 1.75) / .095), gape = k * k * (3 - 2 * k) * (1 + .16 * Math.sin(k * Math.PI));
      U.uSwim.value.set(Math.max(0, left(p.s)), 1 - sm(BESIDE[1] + 60, TURNED, p.s)); U.uWhale.value.set(LIPS, whale.visible ? gape : 0, out ? HOLE - LIPS : 95, out ? 1 : 0); const cave = out ? 1 : whale.visible ? sm(0, .5, gape) : 0, spot = sm(LIPS - 14, LIPS + 16, p.s) * (1 - sm(HOLE - 40, HOLE + 4, p.s)); U.uCave.value.set(LIPS, HOLE, cave, spot); U.uOut.value = out ? 1 : 0;
      end.visible = out && p.s < HOLE + 4; end.position.set(...at(HOLE, 0, 5)); end.material.uniforms.uL.value = sm(LIPS + 2, LIPS + 75, p.s); end.material.uniforms.uK.value = 1 - sm(985, 1050, p.s);
      mall.front.visible = out && p.s < IN + 20; mall.back.visible = out && p.s > IN && p.s < EXIT + 20; mall.front.position.set(...at(IN, 0)); mall.back.position.set(...at(EXIT, 0)); mall.front.rotation.y = -Math.atan(slopeX(IN)); mall.back.rotation.y = -Math.atan(slopeX(EXIT));
      return { head: spot > .5 ? .8 : undefined, boom: was && p.s - was < 40 && was < LIPS - 8 && p.s >= LIPS - 8 ? "thud" : null, shake: calm ? 0 : .5 * sm(LIPS - 30, LIPS - 4, p.s) * (1 - sm(LIPS, LIPS + 20, p.s)) };
    } };
  return api;
}
