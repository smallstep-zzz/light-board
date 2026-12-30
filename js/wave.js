// 파도 하나의 일생. 먼바다에서 솟아 다가오고, 벽처럼 서고, 물마루가 앞으로 던져져 길을 덮친다. 그 속을 달리다 앞질러 빠져나오면
// 더 크게 다시 덮쳐 물속으로 끌고 간다. 까닭: 덮치는 앞(uSurf.x)이 길을 따라 달려가고, 그 앞은 아직 서 있는 벽이고 그 뒤는 말린 속이다
import * as T from "three";
import { U, add, landGLSL, lightGLSL, mat } from "./world.js";

const FROM = 128, TO = 600;   // 파도가 있는 길(m). 480m에서 물속으로 들어간다
const cl = (x) => Math.min(1, Math.max(0, x)), ss = (x) => { x = cl(x); return x * x * (3 - 2 * x); };

/** 물의 결 한 장(이어 붙는다): R 거품의 그물, G 높낮이, BA 기울기 */
function water() {
  const N = 256, H = new Float32Array(N * N), D = new Uint8Array(N * N * 4), h = (x, y, k) => { const s = Math.sin(x * 127.1 + y * 311.7 + k * 74.7) * 43758.5453; return s - Math.floor(s); }, m = (a, n) => ((a % n) + n) % n;
  const val = (x, y, c, k) => { const X = Math.floor(x * c), Y = Math.floor(y * c), f = x * c - X, g = y * c - Y, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g), q = (i, j) => h(m(X + i, c), m(Y + j, c), k); return (q(0, 0) * (1 - u) + q(1, 0) * u) * (1 - v) + (q(0, 1) * (1 - u) + q(1, 1) * u) * v; };
  const cell = (x, y, c, k) => { const X = Math.floor(x * c), Y = Math.floor(y * c); let a = 9, b = 9; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const p = m(X + i, c), q = m(Y + j, c), d = Math.hypot(X + i + h(p, q, k) - x * c, Y + j + h(p, q, k + 5) - y * c); if (d < a) { b = a; a = d; } else if (d < b) b = d; } return b - a; };
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = i / N, y = j / N, r = (c, k) => 1 - Math.abs(2 * val(x, y, c, k) - 1); H[j * N + i] = .46 * r(4, 1) + .27 * r(9, 2) + .17 * val(x, y, 19, 3) + .10 * val(x, y, 41, 4); }
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const o = j * N + i, wx = (c, k, a) => a * (val(i / N, j / N, c, k) - .5), x = i / N + wx(5, 8, .11) + wx(13, 10, .05) + wx(37, 14, .022), y = j / N + wx(5, 9, .11) + wx(13, 11, .05) + wx(37, 15, .022), g = (a, b) => H[m(j + b, N) * N + m(i + a, N)], lace = (.62 * cl(1 - cell(x, y, 8, 20) * 2.1) + .55 * cl(1 - cell(x, y, 19, 30) * 1.7)) * (.30 + .75 * val(x, y, 5, 12) + .35 * val(x, y, 43, 16)); D.set([255 * cl(lace), 255 * cl(H[o]), 255 * cl(.5 + 5 * (g(1, 0) - g(-1, 0))), 255 * cl(.5 + 5 * (g(0, 1) - g(0, -1)))], o * 4); }
  const t = new T.DataTexture(D, N, N); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t;
}

const SHAPE = `uniform vec4 uSurf;const float A0=-.96;
/** s에서 얼마나 덮쳤나: 0 서 있는 벽, 1 다 말려 떨어짐. 앞은 고르지 않게 달려간다 */
float broke(float s){return 1.-smoothstep(0.,62.,s-uSurf.x+15.*(n1(s*.052+3.)-.5)+5.*(n1(s*.21-uT*.3)-.5));}
/** 마지막에 앞쪽부터 주저앉는다 */
float shut(float s){return uSurf.w*smoothstep(4.,46.,s-uPS.x);}
float sweep(float s,float g){return mix(1.78,5.02,pow(g,1.12))+g*(.13*sin(s*.09-uT*1.3)+.30*(n1(s*.19+uT*.5)-.5)+.45*(n1(s*.055-uT*.22+4.)-.5));}
vec2 rad(float s,float g){float h=uSurf.z*smoothstep(${FROM}.,195.,s)*(1.-smoothstep(545.,598.,s))*(1.+.10*sin(s*.031+uT*.21)+.08*(n1(s*.09+uT*.25)-.5));return mix(vec2(19.,14.5)*max(h,.02),vec2(15.5,11.8)*mix(1.,h,.35),g)*(1.-.74*shut(s));}
vec2 mid(float s,float g){vec2 r=rad(s,g);float k=shut(s);return vec2(mix(29.+uSurf.y+3.*sin(s*.027-uT*.17),1.6,smoothstep(0.,.9,g))-3.*k,mix(-3.8,-5.,g)+.82*r.y+2.2*k);}
/** 던져진 물마루는 고르게 말리지 않는다: 벽을 타고 오르는 너울이 물마루에서 터진다 */
vec2 face(float s,float g,float t){float a=A0+sweep(s,g)*t,R=1.+(.022+.030*g)*sin(s*.13-uT*1.5+a*2.2)+.020*sin(s*.31+uT*2.1-a*4.)+.035*(n1(s*.16+a*1.7-uT*.9)-.5)*2.;return mid(s,g)+rad(s,g)*R*vec2(cos(a),sin(a));}
vec3 lay(float s,vec2 q){float k=slopeX(s),l=sqrt(1.+k*k);return vec3(roadX(s)+q.x/l,roadY(s)+q.y,-s+q.x*k/l);}`;
const HEAD = `uniform float uT,uP;uniform vec4 uPS;`;
/** 거품: m만큼만 그물이 남고, m이 1이면 하얗게 덮인다 */
const FOAM = `uniform sampler2D uSea;float froth(float m,float lace,float h){return smoothstep(.98-m,1.55-m,lace*.66+h*.46);}`;

export function buildWave({ scene }) {
  Object.assign(U, { uSea: { value: water() }, uSurf: { value: new T.Vector4(-999, 80, 0, 0) } });
  const sheet = (N, M) => { const P = [], I = []; for (let i = 0; i <= N; i++) for (let j = 0; j <= M; j++) { P.push(i / N, j / M, 0); if (i < N && j < M) { const p = i * (M + 1) + j; I.push(p, p + 1, p + M + 1, p + 1, p + M + 2, p + M + 1); } } const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(P, 3)); g.setIndex(I); return g; };
  const show = [], mesh = (g, m, o = 0) => { const x = new T.Mesh(g, m); x.frustumCulled = false; x.visible = false; x.renderOrder = o; scene.add(x); show.push(x); return x; };

  mesh(sheet(230, 64), mat(landGLSL + HEAD + SHAPE + `varying vec3 vP,vN,vW;varying vec2 vG;
void main(){float s=mix(max(${FROM}.,uPS.x-14.),${TO}.,pow(position.x,1.25)),t=position.y,G=broke(s);vec2 q=face(s,G,t);vP=lay(s,q);vec3 A=lay(s+.7,face(s+.7,broke(s+.7),t))-vP,B=lay(s,face(s,G,t+.012))-vP;vN=cross(A,B);if(dot(vN,lay(s,mid(s,G))-vP)<0.)vN=-vN;vW=vec3(s,t,sweep(s,G)*t*mix(15.,13.,G));vG=vec2(G,shut(s));gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`,
    lightGLSL + `uniform float uP;varying vec3 vP,vN,vW;varying vec2 vG;` + FOAM + `
void main(){setW(-vP.z);float s=vW.x,t=vW.y,G=vG.x,f=uT*9.,d=length(cameraPosition-vP),nr=exp(-d*.022);vec3 v=(cameraPosition-vP)/d,n=normalize(vN);
 // 던져지는 물마루의 끝은 손가락처럼 갈라지다 물방울이 된다
 float air=smoothstep(.12,.5,G),rag=air*(.12*smoothstep(.35,.8,vn(vec2(s*.13-uT*.3,2.)))+.09*vn(vec2(s*.8,uT*1.9))+.05*vn(vec2(s*2.9,uT*3.4)))*mix(1.,.26,smoothstep(.70,.96,G));if(t>1.-rag)discard;
 // 물은 벽을 타고 오른다. 큰 너울, 잔물결, 살결이 저마다 다른 빠르기로 흐른다
 vec4 a=texture2D(uSea,vec2(s+.10*f,vW.z-f)/vec2(27.,39.)),b=texture2D(uSea,vec2(s,vW.z-f*1.3)/vec2(7.1,21.)+a.g*.16),e=texture2D(uSea,vec2(s-.2*f,vW.z-f*1.6)/vec2(2.3,5.6)+b.g*.12);float st=texture2D(uSea,vec2(s/5.3+a.g*.10,(vW.z-f*1.2)/74.)).g,h=a.g*.36+b.g*.30+st*.34;
 vec2 g=(a.ba-.5)*.55+(b.ba-.5)*.62+(e.ba-.5)*.50*nr;vec3 al=normalize(cross(n,vec3(0.,0.,1.))+1e-4);n=normalize(n+vec3(0.,0.,-1.)*g.x*.85+al*g.y*.70);
 vec3 sun=normalize(vec3(.55,.52,-.66));float thin=smoothstep(.10,.92,t)*mix(.80,1.,G),k=exp(-(1.-thin)*3.0)*(.75+.5*h);
 // 비쳐 드는 빛: 두꺼운 밑은 검푸르고 얇은 물마루는 옥빛이다. 해 쪽은 노란 기가 돈다
 vec3 c=mix(vec3(.004,.050,.082),vec3(.012,.190,.205),smoothstep(0.,.42,k));c=mix(c,vec3(.100,.47,.40),smoothstep(.32,1.05,k));c*=.42+1.15*h;float g2=max(0.,dot(-v,sun));c+=vec3(.42,.70,.38)*(pow(g2,5.)*.40+pow(g2,40.)*.5)*k*(.3+1.1*h);
 vec3 r=reflect(-v,n);float F=.025+.75*pow(1.-max(0.,dot(n,v)),4.5);c=mix(c,env(r,1.4)*vec3(.62,.88,.95),min(.8,F));c+=vec3(1.,.97,.88)*(.9*smoothstep(.955,.99,dot(r,sun))+.10*pow(max(0.,dot(r,sun)),18.))*(.25+.75*nr)*(1.-.6*G);
 // 거품: 부서지는 끝, 밑동에서 빨려 올라오는 흰 물, 지나간 거품이 늘어진 자국
 float lip=smoothstep(.70,1.,t+.10*(b.g-.5))*air,foot=smoothstep(.20,.0,t+.16*(a.g-.5)),old=smoothstep(.48,.80,a.g)*smoothstep(.40,.62,st),m=max(max(lip*.92,foot*.80),old*.46*(.4+.6*G))+.30*exp(-pow((G-.72)*5.,2.))*smoothstep(.45,.9,t)+vG.y*.95,fo=froth(clamp(m,0.,1.25),max(b.r,e.r*(.35+.65*nr)),b.g*.6+e.g*.4)*(.75+.25*smoothstep(0.,.3,m));
 c=mix(c,mix(vec3(.40,.60,.63),vec3(.80,.88,.88),.35*n.y+.45+.5*(e.g-.5))*(.62+.55*b.g)*(1.-.45*vG.y),clamp(fo,0.,.94));c+=boardLight(vP,n)*(.10+.4*fo);gl_FragColor=vec4(mix(fogged(c,vP,.03),vec3(.002,.012,.020),smoothstep(0.,.28,uP)),1.);}`, { side: T.DoubleSide }));

  // 파도는 길 옆에서 끝나지 않는다: 먼 앞에서 길을 가로질러 왼쪽 해안까지 이어지는 물마루. 거기 닿기 전에 물속으로 들어간다
  mesh(sheet(150, 14), mat(landGLSL + HEAD + `uniform vec4 uSurf;varying vec3 vP;varying vec3 vW;
vec3 far(float x,float t){float u=mix(120.,-520.,x),S=590.-95.*x*x+9.*n1(u*.016+3.),h=mix(25.,17.,x)*(.55+.45*uSurf.z)*(.80+.42*n1(u*.021-uT*.10)),s=S-9.*sin(t*3.14159)*(1.-t)+62.*t*t,k=slopeX(s),l=sqrt(1.+k*k);return vec3(roadX(s)+u/l,roadY(s)-3.+h*smoothstep(0.,.34,t)*(1.-smoothstep(.36,1.,t)),-s+u*k/l);}
void main(){vP=far(position.x,position.y);vW=vec3(mix(120.,-520.,position.x),position.y,position.x);gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`,
    lightGLSL + `uniform float uP;varying vec3 vP,vW;` + FOAM + `
void main(){setW(-vP.z);vec3 v=normalize(cameraPosition-vP),n=normalize(cross(dFdx(vP),dFdy(vP)));if(dot(n,v)<0.)n=-n;float f=uT*5.;vec4 a=texture2D(uSea,vec2(vW.x+f*.3,vW.y*46.-f)/vec2(48.,60.)),b=texture2D(uSea,vec2(vW.x-f*.2,vW.y*46.-f*1.4)/vec2(15.,24.)+a.g*.12);n=normalize(n+vec3(a.b-.5+b.b-.5,0.,a.a-.5+b.a-.5)*.8);
 float k=smoothstep(.02,.34,vW.y),h=a.g*.5+b.g*.5;vec3 c=mix(mix(vec3(.006,.070,.100),vec3(.014,.21,.225),k),vec3(.10,.46,.41),k*k*(.25+.8*h));c=mix(c,env(reflect(-v,n),2.)*vec3(.62,.88,.95),min(.6,.03+.7*pow(1.-max(0.,dot(n,v)),4.)));
 float brk=smoothstep(.44,.66,vn(vec2(vW.x*.013+uT*.05,3.))),m=smoothstep(.25,.36,vW.y)*(.45+.75*brk)*smoothstep(.75,.38,vW.y)+brk*.55*smoothstep(.36,.05,vW.y)+.12;c=mix(c,vec3(.80,.89,.90)*(.62+.45*b.g),clamp(froth(m,max(a.r,b.r),h),0.,.92));/* 안개에 다 잠기면 파도가 바다 가운데서 끊긴 듯 보인다 */gl_FragColor=vec4(mix(mix(c,fogged(c,vP,.03),.38),vec3(.002,.012,.020),smoothstep(0.,.28,uP)),1.);}`, { side: T.DoubleSide }));

  // 물마루가 떨어진 자리: 바다가 하얗게 끓어오른다
  mesh(sheet(150, 16), mat(landGLSL + HEAD + SHAPE + `varying vec3 vP;varying vec4 vW;
void main(){float s=mix(uPS.x-10.,uPS.x+190.,position.x),G=broke(s),on=smoothstep(.74,.97,G)*step(${FROM}.,s)*step(s,560.),new=exp(-pow(max(0.,uSurf.x-s)/26.,2.)),x=position.y;float w=mix(7.5,21.,on),u=-8.7-w*x,y=on*sin(3.14159*pow(x,.62))*(.35+1.9*new)*(.15+1.1*n1(s*.34-uT*1.9+x*5.)*n1(s*.13+uT*.8-x*3.+7.)*2.+.55*n1(s*1.15+uT*3.4-x*9.));vP=lay(s,vec2(u,-1.05+y));vW=vec4(s,-u,on,x);gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`,
    lightGLSL + `uniform float uP;varying vec3 vP;varying vec4 vW;` + FOAM + `
void main(){setW(-vP.z);vec2 p=vW.xy;vec4 a=texture2D(uSea,(p+vec2(0.,-uT*2.2))/vec2(9.,7.)),b=texture2D(uSea,(p+vec2(uT*.7,-uT*3.1))/vec2(2.7,2.4)+a.g*.2);float m=vW.z*(1.12-1.5*pow(abs(vW.w-.30)*1.40,2.))*(.62+.62*vn(p*vec2(.16,.30)+vec2(uT*.25,-uT*.7))),fo=froth(m,max(a.r,b.r),a.g*.5+b.g*.5);if(fo<.16)discard;vec3 n=normalize(cross(dFdx(vP),dFdy(vP)));if(n.y<0.)n=-n;n=normalize(n+vec3(b.b-.5,0.,b.a-.5)*1.3+vec3(a.b-.5,0.,a.a-.5));
 vec3 c=mix(vec3(.035,.22,.25),vec3(.80,.89,.90),smoothstep(.18,.92,fo)*smoothstep(.12,.62,a.g*.5+b.g*.5+.12*n.y))*(.42+.28*n.y+.46*max(0.,dot(n,normalize(vec3(.55,.52,-.66)))))*(.50+.85*b.g);c+=boardLight(vP,n)*.4;gl_FragColor=vec4(mix(fogged(c,vP,.03),vec3(.002,.012,.020),smoothstep(0.,.28,uP)),1.);}`, { side: T.DoubleSide }));

  // 물보라. 길에 붙박인 자리에서 튀고, 덮치는 앞이 지나갈 때 가장 크다
  let z = 9; const r = () => (z = z * 16807 % 2147483647) / 2147483647;
  const motes = (C, body, frag, o) => { const q = new T.InstancedBufferGeometry(); q.setAttribute("position", new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); q.setIndex([0, 1, 2, 0, 2, 3]); q.setAttribute("i", new T.InstancedBufferAttribute(new Float32Array(C * 4).map(r), 4)); q.instanceCount = C;
    mesh(q, mat(landGLSL + `attribute vec4 i;` + HEAD + SHAPE + `varying vec2 e;varying vec3 vA;
void main(){e=position.xy;float L=170.,s=uPS.x-6.+mod(i.x*L-uPS.x,L),G=broke(s),k=fract(i.y+uT*(.45+.40*i.z)),z=1.,A=0.,new=exp(-pow((uSurf.x-s-4.)/20.,2.));vec2 p=vec2(0.);` + body + `vec4 c=viewMatrix*vec4(lay(s,p),1.);float w=i.w*6.28+k*(i.z-.5)*2.;c.xy+=mat2(cos(w),sin(w),-sin(w),cos(w))*e*z;A*=step(${FROM + 8}.,s)*step(s,545.)*(1.-smoothstep(0.,.3,uP))*smoothstep(2.,8.,-c.z)*smoothstep(160.,110.,s-uPS.x);vA=vec3(A,i.x*7.,k);if(A<.004)c.xyz=vec3(0.,0.,9.);gl_Position=projectionMatrix*c;}`, lightGLSL + FOAM + `varying vec2 e;varying vec3 vA;void main(){float r=length(e);` + frag + `}`, o), 12); };
  // 덩어리진 흰 물보라: 떨어진 자리에서 솟는다
  motes(230, `float up=i.z*i.z;p=vec2(-13.-6.*i.w+(i.w-.5)*9.*k,-.6+(2.+11.*up)*(.25+new)*4.*k*(1.-k));z=(.5+2.6*k)*(.55+.9*i.w)*(.55+.75*new);A=smoothstep(.66,.92,G)*(.16+.70*new)*smoothstep(0.,.12,k)*(1.-k)*(1.-.8*uSurf.w);`,
    `float b=texture2D(uSea,e*.33+vA.y).g*.6+texture2D(uSea,e*.9+vA.y*1.7).r*.5,a=smoothstep(1.,.25,r+.75*(.55-b))*vA.x;if(a<.01)discard;gl_FragColor=vec4(mix(vec3(.50,.66,.69),vec3(.86,.92,.92),.5+.5*e.y*.6+.4*(b-.5)),a);`, { transparent: true, depthWrite: false });
  // 물마루에서 날리는 잔 물방울
  motes(300, `vec2 q=face(s,G,.985);p=q+vec2(-3.2*k*(1.-G)+1.6*(i.w-.5),1.3*(i.z-.3)-k*k*7.);z=mix(.05,.42,i.w*i.w)*(.6+k);A=smoothstep(.08,.4,G)*sin(k*3.14159)*(.75-.45*i.w);`, `gl_FragColor=vec4(vec3(.62,.78,.80)*pow(max(0.,1.-r),1.5)*vA.x,1.);`, add);

  let at = -1, front = -999, told = 0;
  /** 덮치는 앞이 있을 자리. 되돌아가지 않는다: 덮친 물은 다시 서지 않는다 */
  const aim = (s, t) => s < 318 ? s - 95 + (143 + 9 * Math.sin(t * .9)) * ss((s - 138) / 82) : s < 402 ? 366 + (s - 318) * .12 : 376 + (s + 62 - 376) * ss((s - 402) / 34);
  return (s, on, t) => { const v = on && s < TO && U.uSky.value.x === 0 && U.uP.value < .5; for (const x of show) x.visible = v; if (!v) { at = -1; return null; }
    if (at < 0 || s < at - 4 || s > at + 40) { front = aim(s, t); told = s < 170 ? 0 : s < 410 ? 1 : 2; } front = Math.max(front, aim(s, t)); at = s;
    U.uSurf.value.set(front, 85 * (1 - ss((s - 10) / 165)), .35 + .65 * ss((s - 10) / 150), ss((s - 440) / 40));
    if (told < 2 && front > s - 12 && s > [170, 404][told]) { told++; return "crash"; } return null; };
}
