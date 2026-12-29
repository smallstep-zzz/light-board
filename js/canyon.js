// 빛의 협곡: 물이 사암을 깎아 낸 좁은 틈. 앤털로프 협곡처럼 벽이 천처럼 굽이치고, 한낮에만 빛기둥이 바닥까지 닿는다
// 깊은 데는 보랏빛으로 어둡고, 위로 갈수록 벽끼리 되비친 빛에 살구색으로 달아오른다. 빛기둥 하나는 길 한가운데에 떨어진다
import * as T from "three";
import { STRATA } from "./sky.js";
import { U, add, landGLSL, lightGLSL, mat } from "./world.js";

const FROM = 1440, TO = 1916;
/** 빛기둥이 떨어지는 자리 [s, u, 굵기]. 가운데 것을 뚫고 달린다 */
export const SHAFTS = [[1586, -5.4, 1.1], [1700, 0, 1.9], [1812, 5.0, 1.2]];
export function buildCanyon({ scene }) {
  const N = 260, M = 54, P = [], I = []; for (const side of [-1, 1]) { const o = P.length / 3; for (let i = 0; i <= N; i++) for (let j = 0; j <= M; j++) { P.push(i / N, j / M, side); if (i < N && j < M) { const p = o + i * (M + 1) + j; I.push(p, p + 1, p + M + 1, p + 1, p + M + 2, p + M + 1); } } }
  const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(P, 3)); g.setIndex(I);
  const wall = new T.Mesh(g, mat(landGLSL + `uniform float uFront,uCur;varying vec3 vP,vN;varying vec2 vW;
/** 벽이 길에서 떨어진 만큼. 위로 갈수록 두 벽이 엇갈리며 다가온다 */
float off(float s,float t,float m){float w=1.9*sin(s*.047+t*2.6+m*1.7)+1.1*sin(s*.113-t*4.3+m*.8)+.7*sin(s*.021+t*7.+m*2.);float o=12.6-9.6*smoothstep(.22,.95,t)+1.6*sin(t*6.3)+w*(.35+.95*t)+3.*m*sin(s*.031)*smoothstep(.3,1.,t);return max(o,mix(9.0,1.6+1.2*sin(s*.06+m),smoothstep(.24,.55,t)));}
vec3 lay(float s,float t,float m){float k=slopeX(s),l=sqrt(1.+k*k),u=m*off(s,t,m);return vec3(roadX(s)+u/l,roadY(s)-1.5+33.*t,-s+u*k/l);}
void main(){float s=mix(${FROM}.,${TO}.,position.x),t=position.y,m=position.z;vP=lay(s,t,m);vN=m*cross(lay(s,t+.02,m)-vP,lay(s+.8,t,m)-vP);vW=vec2(s,t);float k=uCur<2.5?clamp((uFront-s)/90.,0.,1.):1.;vP.y-=36.*(1.-k)*(1.-k);if(k<=0.)vP.y-=400.;gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`,
    lightGLSL + STRATA + `varying vec3 vP,vN;varying vec2 vW;
void main(){setW(vW.x);float s=vW.x,t=vW.y,d=length(cameraPosition-vP),nr=exp(-d*.02);vec3 v=(cameraPosition-vP)/d,n=normalize(vN);if(dot(n,v)<0.)n=-n;
 // 결은 물이 흐른 대로 휜다
 float h=vP.y-roadY(s)+1.6*sin(s*.040+t*3.)+1.1*vn(vec2(s*.09,t*5.))+.5*vn(vec2(s*.31,t*13.)),b=grainy(h),bx=grainy(h+.10);n=normalize(n+vec3(0.,(b-bx)*1.7*nr,0.)+(vn(vec2(s*2.3,t*70.))-.5)*.16*nr);
 float lit=.10+.62*smoothstep(.05,1.,t)*(.55+.45*max(0.,n.y+.6))+.34*pow(max(0.,dot(n,normalize(vec3(0.,.75,.45)))),1.5)*smoothstep(.0,.55,t)+.22*(vn(vec2(s*.045,t*2.+3.))-.5);
 vec3 c=slotRock(h,lit);
 // 빛기둥이 둘레 벽을 데운다
 float q=0.;${SHAFTS.map(([s, u, r]) => `q+=${r.toFixed(1)}*exp(-pow((s-${s}.)*.055,2.));`).join("")}c+=vec3(1.,.44,.13)*q*.17*(1.-t*.6)*(.6+.6*b);
 c+=boardLight(vP,n)*vec3(.50,.22,.10);gl_FragColor=vec4(fogged(c,vP,0.),1.);}`, { side: T.DoubleSide }));
  // 빛기둥: 떠도는 모래 먼지가 있어서 빛이 보인다
  const q = new T.InstancedBufferGeometry(); q.setAttribute("position", new T.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); q.setIndex([0, 1, 2, 0, 2, 3]); q.setAttribute("i", new T.InstancedBufferAttribute(new Float32Array(SHAFTS.flat()), 3)); q.instanceCount = SHAFTS.length;
  const beam = new T.Mesh(q, mat(landGLSL + `attribute vec3 i;uniform float uFront,uCur;varying vec2 e;varying vec3 vP;varying float vA;void main(){e=position.xy;float s=i.x,k=slopeX(s),l=sqrt(1.+k*k),y=position.y;vec3 p=vec3(roadX(s)+i.y/l,roadY(s)-.1+30.*y,-s+i.y*k/l),f=cameraPosition-p,r=normalize(vec3(f.z,0.,-f.x));p.x+=5.*y;p+=r*position.x*i.z*(1.5-.45*y);vP=p;vA=uCur<2.5?step(s,uFront-60.):1.;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    lightGLSL + `varying vec2 e;varying vec3 vP;varying float vA;void main(){float d=distance(vP,cameraPosition),x=1.-abs(e.x),a=smoothstep(0.,.75,x)*(.55+.60*vn(vec2(e.x*2.+uT*.10,vP.y*.35-uT*.22)))*smoothstep(1.,.80,e.y)*smoothstep(2.,16.,d);vec2 g=vec2(vP.x*2.2+vP.z,vP.y*2.2-uT*.35);float m=smoothstep(.22,.0,length(fract(g)-.5+.3*(h22(floor(g))-.5)))*step(.80,h2(floor(g)));gl_FragColor=vec4((vec3(1.,.74,.42)*.42*a+vec3(1.,.86,.62)*m*a*.8)*vA,1.);}`, { ...add, side: T.DoubleSide }));
  for (const m of [wall, beam]) { m.frustumCulled = false; m.visible = false; scene.add(m); } beam.renderOrder = 2;
  return (s, on) => { const c = U.uSky.value; wall.visible = beam.visible = on && s < TO && (c.x === 3 || (c.x === 2 && c.y === 3 && U.uP.value > 0)); };
}
