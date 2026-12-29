// 파도 하나. 바닷길 오른쪽에서 부풀어 길 위로 말리고, 그 속을 달린다. 진짜 물처럼 보이게 하는 것이 전부다:
// 얇은 데(물마루)는 햇빛이 비쳐 밝고 두꺼운 데(밑)는 어둡다. 물은 벽을 타고 올라가 머리 위로 넘어온다
import * as T from "three";
import { U, add, landGLSL, lightGLSL, mat } from "./world.js";

const FROM = 132, TO = 600;   // 파도가 있는 길(m). 480m에서 물속으로 들어가고, 그 앞은 말려 닫힌 어두운 끝이다
const SHAPE = `const float A0=-.96;
/** s에서 얼마나 말렸나. 멀수록 더 말린다 */
float curl(float s){return smoothstep(130.,225.,s);}
float sweep(float s,float g){return mix(.30,4.25,g)+1.3*smoothstep(440.,560.,s)+g*(.16*sin(s*.09-uT*1.1)+.22*(n1(s*.21+uT*.35)-.5)+.55*(n1(s*.055-uT*.16+4.)-.5));}
vec2 face(float s,float g,float a){float R=1.+g*(.035*sin(s*.10-uT*1.3+a*1.4)+.020*sin(s*.23+uT*1.9-a*2.));vec2 r=mix(vec2(9.,3.),vec2(15.5,11.8),g)*R*(1.-.93*smoothstep(505.,600.,s));return mix(vec2(25.,-3.4),vec2(1.6,4.6),g)+r*vec2(cos(a),sin(a));}
vec3 lay(float s,vec2 q){float k=slopeX(s),l=sqrt(1.+k*k);return vec3(roadX(s)+q.x/l,roadY(s)+q.y,-s+q.x*k/l);}`;

export function buildWave({ scene }) {
  const N = 240, M = 72, P = [], I = []; for (let i = 0; i <= N; i++) for (let j = 0; j <= M; j++) { P.push(i / N, j / M, 0); if (i < N && j < M) { const p = i * (M + 1) + j; I.push(p, p + 1, p + M + 1, p + 1, p + M + 2, p + M + 1); } }
  const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(P, 3)); g.setIndex(I);
  const wall = new T.Mesh(g, mat(landGLSL + `uniform float uT;varying vec3 vP,vN,vW;` + SHAPE + `
void main(){float s=mix(${FROM}.,${TO}.,position.x),t=position.y,G=curl(s),S=sweep(s,G),a=A0+S*t;vec2 q=face(s,G,a);vP=lay(s,q);vec2 c=mix(vec2(25.,-3.4),vec2(1.6,4.6),G);vN=lay(s,c+vec2(0.))-vP;vW=vec3(s,t,S*t*13.*mix(.5,1.,G));gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`,
    lightGLSL + `uniform float uP;varying vec3 vP,vN,vW;
float grain(vec2 p){return vn(p*vec2(.85,.15))*.45+vn(p*vec2(2.3,.34)+7.)*.33+vn(p*vec2(6.1,.8)+3.)*.22;}
void main(){setW(-vP.z);float s=vW.x,t=vW.y,l=vW.z-uT*8.5,d=length(cameraPosition-vP),nr=exp(-d*.012);vec3 v=(cameraPosition-vP)/d,n=normalize(vN);
 // 끝자락은 물방울로 부서진다
 float rag=.13*smoothstep(.35,.8,vn(vec2(s*.11-uT*.25,2.)))+vn(vec2(s*.9,uT*1.7))*.05+vn(vec2(s*3.1,uT*3.))*.04;if(t>1.-rag*1.1)discard;
 vec2 p=vec2(s+.9*vn(vec2(s*.3,l*.12)),l);float h=grain(p),hx=grain(p+vec2(.12,0.))-h,hy=grain(p+vec2(0.,.5))-h;vec3 al=normalize(cross(n,vec3(0.,0.,1.))+1e-4);n=normalize(n+(vec3(0.,0.,1.)*hx*1.9+al*hy*1.1)*(.25+.75*nr));
 vec3 sun=normalize(vec3(.55,.52,-.66));float thin=smoothstep(.12,.90,t),k=exp(-(1.-thin)*3.1);
 // 비쳐 드는 빛: 푸른 밑바닥에서 옥빛 물마루까지. 해 쪽은 노란 기가 돈다
 vec3 c=mix(vec3(.003,.055,.095),vec3(.014,.215,.235),smoothstep(0.,.45,k));c=mix(c,vec3(.110,.50,.43),smoothstep(.35,1.,k));c*=.62+.80*h;float g2=max(0.,dot(-v,sun));c+=vec3(.42,.70,.38)*(pow(g2,5.)*.42+pow(g2,40.)*.5)*k*(.5+h);
 vec3 r=reflect(-v,n);float f=.03+.62*pow(1.-max(0.,dot(n,v)),4.);c=mix(c,env(r,2.)*vec3(.55,.86,.95),f*.55);c+=vec3(1.,.97,.88)*.55*smoothstep(.965,.992,dot(r,sun))*nr;
 // 거품: 물마루와 밑동에서 흰 결이 되어 벽을 타고 끌려 올라간다
 float w=abs(vn(vec2(p.x*.55+2.*vn(p*vec2(.3,.07)),p.y*.10))-.5),ve=smoothstep(.055,.0,w)*smoothstep(.35,.70,vn(p*vec2(.2,.05)+9.)),fo=max(ve*.55,max(smoothstep(.80,1.,t+.22*(h-.5)),smoothstep(.17,.02,t+.20*(h-.5))*.9)*smoothstep(.30,.62,h+.15));
 c=mix(c,vec3(.66,.78,.80)*(.62+.5*h),clamp(fo,0.,.88));c+=boardLight(vP,n)*(.10+.4*fo);c*=1.-.92*smoothstep(440.,580.,s);gl_FragColor=vec4(mix(fogged(c,vP,.03),vec3(.002,.012,.020),smoothstep(0.,.28,uP)),1.);}`, { side: T.DoubleSide }));
  wall.frustumCulled = false; wall.visible = false; scene.add(wall);
  // 물마루에서 떨어지는 물보라
  const C = 420, q = new T.InstancedBufferGeometry(); q.setAttribute("position", new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); q.setIndex([0, 1, 2, 0, 2, 3]); let z = 9; const r = () => (z = z * 16807 % 2147483647) / 2147483647;
  q.setAttribute("i", new T.InstancedBufferAttribute(new Float32Array(C * 4).map(r), 4)); q.instanceCount = C;
  const spray = new T.Mesh(q, mat(landGLSL + `attribute vec4 i;uniform float uT,uP;uniform vec4 uPS;varying vec2 e;varying float vA;` + SHAPE + `
void main(){e=position.xy;float s=uPS.x-4.+i.x*150.,G=curl(s),k=fract(i.y+uT*(.55+.35*i.z)),a=A0+sweep(s,G);vec2 p=face(s,G,a)+vec2(-1.8*k+1.4*(i.w-.5),1.2*(i.z-.4)-k*k*7.5);vec4 c=viewMatrix*vec4(lay(s,p),1.);float z=mix(.10,.95,i.w*i.w)*(.5+k);c.xy+=e*z*vec2(1.,1.25);vA=G*step(s,540.)*(1.-uP)*sin(k*3.14159)*(.55-.42*i.w)*smoothstep(3.,9.,-c.z)*smoothstep(150.,90.,s-uPS.x);gl_Position=projectionMatrix*c;}`,
    lightGLSL + `varying vec2 e;varying float vA;void main(){float r=length(e);gl_FragColor=vec4(vec3(.55,.72,.74)*pow(max(0.,1.-r),1.6)*vA,1.);}`, add));
  spray.frustumCulled = false; spray.visible = false; scene.add(spray);
  return (s, on) => { wall.visible = spray.visible = on && s < TO && U.uSky.value.x === 0 && U.uP.value < .5; };
}
