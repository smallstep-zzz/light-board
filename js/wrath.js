// 토끼의 노여움: 능선에 꽂히는 번개, 길가를 때리는 번개, 튀는 흙과 먼지, 그 자리에 남는 구덩이.
import * as T from "three";
import { at } from "./track.js";
import { U, add, landGLSL, lightGLSL, mat, pitGLSL } from "./world.js";
const aim = (v, a, e, l) => v.set(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)).multiplyScalar(l);

export function buildWrath(world, peaks, swarm) {
  const { scene } = world, one = (m) => { m.frustumCulled = false; m.visible = false; scene.add(m); return m; };
  // 번개 줄기: 꺾인 줄기 둘, 가지 넷, 꽂힌 자리의 빛 하나
  const strip = new T.PlaneGeometry(2, 1, 1, 48).translate(0, .5, 0), rays = 7, zaps = [0, 1, 2].map(() => {
    const u = { uFrom: { value: new T.Vector3() }, uTo: { value: new T.Vector3() }, uZap: { value: new T.Vector3(9, 0, 1) } };   // uZap: 나이(초), 씨앗, 굵기
    const g = new T.InstancedBufferGeometry(); g.index = strip.index; g.setAttribute("position", strip.attributes.position); g.instanceCount = rays;
    const m = one(new T.Mesh(g, mat(`uniform vec3 uFrom,uTo,uZap;varying vec2 q;varying float vI;float h(float n){return fract(sin(n*91.7+uZap.y)*4375.5);}float w1(float x){float i=floor(x),f=fract(x);return mix(h(i),h(i+1.),f)-.5;}
      vec3 way(float n,float t,vec3 X,vec3 Y,float L){vec3 p=mix(uFrom,uTo,t)+(X*(w1(t*6.+n*40.)*.16+w1(t*17.+n*70.)*.07+w1(t*41.+n*90.)*.028)+Y*w1(t*9.+n*20.+50.)*.03)*L*smoothstep(1.,.86,t);return p;}
      void main(){float n=float(gl_InstanceID),t=1.-position.y;q=vec2(position.x,t);vI=n;vec3 d=uTo-uFrom,V=normalize(uTo-cameraPosition);float L=length(d);vec3 Y=d/L,X=normalize(cross(Y,V)),p;float wd=uZap.z;
      if(n>5.5){p=uTo+(X*position.x-Y*(position.y-.5)*2.)*uZap.z*30.;}
      else{if(n<1.5){p=way(n<.5?0.:.03,t,X,Y,L);wd*=n<.5?1.:.5;}else{float b=.12+.60*h(n*3.1);vec3 o=way(0.,b,X,Y,L);float sd=h(n*5.3)<.5?-1.:1.;p=o+Y*t*L*(.12+.20*h(n*7.7))+X*sd*t*L*(.10+.22*h(n*9.1))+X*(w1(t*7.+n*33.)-w1(n*33.))*.10*L;wd*=.55*(1.-t);}
      p+=X*position.x*wd*4.;}gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
      `uniform vec3 uZap;varying vec2 q;varying float vI;void main(){float a=uZap.x,f=exp(-a*4.6)*(.45+.55*step(.0,sin(a*52.+uZap.y)));vec3 c;if(vI>5.5){float r=length(vec2(q.x,(q.y-.5)*2.));c=vec3(1.,.72,.45)*(exp(-r*r*26.)*2.2+exp(-r*4.5)*.8)*smoothstep(1.,.6,r)*exp(-a*3.2);}else{float x=abs(q.x);c=(vec3(1.,.97,1.)*exp(-x*x*90.)*5.+vec3(.42,.50,1.)*exp(-x*4.2)*.75)*smoothstep(1.,.75,x)*f*(vI<1.5?1.:.6);}gl_FragColor=vec4(c,1.);}`, { ...add, side: T.DoubleSide, uniforms: u })));
    return { m, u, az: null };
  });
  const fire = (z, w) => { dirty = true; z.u.uZap.value.set(0, Math.random() * 60, w); z.m.visible = true; }; let turn = 0;
  const ridge = (az) => { const z = zaps[turn++ % 2]; z.az = az; z.lean = (Math.random() - .5) * .35; fire(z, 3.4); };

  // 구덩이: 땅을 도려낸 자리에 오목한 흙바닥과 솟은 테두리를 놓는다
  const RI = 18, SE = 64, bp = [], bi = []; for (let j = 0; j <= RI; j++) for (let i = 0; i <= SE; i++) { const r = (j / RI) ** .85 * 1.9, a = i / SE * Math.PI * 2; bp.push(Math.cos(a) * r, 0, Math.sin(a) * r); if (j && i) { const k = j * (SE + 1) + i; bi.push(k, k - 1, k - SE - 1, k - 1, k - SE - 2, k - SE - 1); } }
  const bowl = new T.BufferGeometry(); bowl.setAttribute("position", new T.Float32BufferAttribute(bp, 3)); bowl.setIndex(bi);
  const LIT = `vec3 lit(vec3 a,vec3 n,vec3 p){return a*(env(normalize(n+vec3(0,.5,0)),5.)*2.0+P(4)*(.3+1.1*max(0.,dot(n,normalize(P(7)))))+vec3(.62,.72,1.)*uBolt*.5+boardLight(p,n)*2.);}`;
  const clod = new T.IcosahedronGeometry(1, 0), pits = [0, 1, 2, 3].map((k) => {
    const u = { uK: { value: k }, uAge: { value: 0 }, uAt: { value: new T.Vector3() }, uLow: { value: 1 } }, uniforms = { ...U, ...u };
    const hole = one(new T.Mesh(bowl, mat(landGLSL + pitGLSL + `uniform int uK;varying vec3 vP;varying float vR;float hs(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*437.5);}float bump(vec2 p){vec2 i=floor(p),f=fract(p);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+1.),f.x),f.y)-.5;}
      void main(){vec4 q=uPits[uK];vec2 us=q.yx+position.xz*q.z;float r=pitK(us,q),k=slopeX(us.y),l=sqrt(1.+k*k);float h=-.62*pow(max(0.,1.-r*r),.55)+(.08+.40*pow(max(0.,position.z/max(length(position.xz),.01)),1.5)*(.75+bump(us*1.1)))*exp(-pow((r-1.10)*3.4,2.))-.12*smoothstep(1.25,1.8,r)+bump(us*1.7)*.16*smoothstep(1.9,1.2,r)+bump(us*4.1)*.06;vR=r;
      vP=vec3(roadX(us.y)+us.x/l,ground(us.y,us.x)+h*q.z,-us.y+us.x*k/l);gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`,
      lightGLSL + LIT.replace("vec3 lit", "uniform float uBolt,uAge;vec3 lit") + `varying vec3 vP;varying float vR;void main(){setW(-vP.z);vec3 n=normalize(cross(dFdx(vP),dFdy(vP)));if(n.y<0.)n=-n;vec3 v=normalize(cameraPosition-vP);float a=vn(vP.xz*2.6+vP.y),b=vn(vP.xz*9.+vP.y*7.);n=normalize(n+vec3(a-.5,0.,b-.5)*.5);
      vec3 al=mix(vec3(.050,.034,.024),vec3(.17,.112,.070),a*.6+b*.5);al=mix(al,vec3(.20,.10,.055),.5*smoothstep(.5,.7,vn(vec2(vP.x*.6,vP.y*6.))));al*=mix(.42,1.,smoothstep(.15,1.05,vR));vec3 c=lit(al,n,vP);
      c+=env(reflect(-v,n),2.6)*(.05+.35*pow(1.-max(0.,dot(n,v)),3.));c+=vec3(1.,.27,.04)*exp(-uAge*.55)*smoothstep(1.02,.45,vR)*(.10+pow(vn(vP.xz*3.4+uAge*.4),3.)*3.2);gl_FragColor=vec4(fogged(c,vP,0.),1.);}`, { side: T.DoubleSide, uniforms })));
    // 튀는 흙덩이: 불씨를 머금은 것도 섞인다
    const mud = one(new T.Mesh(swarm(210, clod), mat(`attribute vec4 i;uniform vec3 uAt;uniform float uAge,uLow;varying vec3 vP,vN;varying float vH;void main(){float t=uAge,a=i.x*6.283,sp=2.+11.*i.y*i.y;vec3 v=vec3(cos(a)*sp,(6.+15.*i.z*(1.-.45*i.y))*uLow,sin(a)*sp+5.*i.w);float z=mix(.05,.50,pow(fract(i.w*7.3),4.))*smoothstep(3.2,2.2,t);
      float c=cos(t*(3.+9.*i.x)+i.y*6.),s=sin(t*(3.+9.*i.x)+i.y*6.);mat3 R=mat3(c,s,0.,-s,c,0.,0.,0.,1.)*mat3(1.,0.,0.,0.,c,s,0.,-s,c);vN=R*normalize(position*vec3(1.,1.4,.8));vP=uAt+vec3(cos(a),0.,sin(a))*1.4*i.z+v*t-vec3(0.,11.5,0.)*t*t+R*(position*vec3(1.,.7,1.25))*z;vH=step(.86,fract(i.z*13.7));gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`,
      lightGLSL + LIT.replace("vec3 lit", "uniform float uBolt,uAge;vec3 lit") + `varying vec3 vP,vN;varying float vH;void main(){setW(-vP.z);vec3 c=lit(mix(vec3(.060,.040,.028),vec3(.17,.11,.07),vn(vP.xy*5.)),normalize(vN),vP)+vec3(1.,.32,.06)*vH*exp(-uAge*2.2)*2.4;gl_FragColor=vec4(fogged(c,vP,0.),1.);}`, { uniforms })));
    // 흙먼지: 곧게 솟는 흙기둥과 낮게 퍼지는 먼지
    const haze = one(new T.Mesh(swarm(46), mat(`attribute vec4 i;uniform vec3 uAt;uniform float uAge;varying vec2 q;varying float vA,vR;varying vec3 vP;void main(){q=position.xy*2.;float t=uAge,a=i.x*6.283,up=step(i.w,.55),g=1.-exp(-3.4*t);vec3 o=mix(vec3(cos(a)*(2.+4.5*i.y),.5+1.3*i.z,sin(a)*(2.+4.5*i.y)),vec3(cos(a)*1.7*i.y,2.+9.5*i.z,sin(a)*1.7*i.y),up)*g-vec3(0.,1.6,0.)*t*t*up*i.z;
      float z=(.7+2.3*g)*(.7+.6*i.y);vec3 X=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]),Y=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);vP=uAt+o+(X*position.x+Y*position.y*mix(1.,1.5,up))*z;vA=smoothstep(0.,.05,t)*exp(-t*1.15)*.62*smoothstep(3.2,2.2,t);vR=i.x*31.;gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`,
      lightGLSL + `uniform float uBolt,uAge;varying vec2 q;varying float vA,vR;varying vec3 vP;void main(){float r=length(q);if(r>1.)discard;setW(-vP.z);float n=vn(q*2.2+vR)*.65+vn(q*6.+vR*2.)*.35,a=smoothstep(1.,.15,r+.9*(n-.5))*vA;vec3 c=mix(vec3(.10,.070,.050),vec3(.34,.25,.18),n)*(env(vec3(0,1,0),6.)*2.2+P(4)+vec3(.6,.7,1.)*uBolt*.7)+vec3(1.,.42,.10)*exp(-uAge*7.)*.8;gl_FragColor=vec4(fogged(c,vP,0.),a);}`, { transparent: true, depthWrite: false, side: T.DoubleSide, uniforms }))); haze.renderOrder = 11;
    return { hole, mud, haze, u, s: 0, live: false };
  });

  let dirty = true, next = 0, prev = 0, late = -1, plan = null, jolt = 0;
  const show = (o, on, hole = on) => { if (on) dirty = true; o.live = on; o.hole.visible = hole; o.mud.visible = on; o.haze.visible = hole; };
  const clear = () => { if (!dirty) return; dirty = false; zaps.forEach((z) => { z.m.visible = false; }); pits.forEach((o, i) => { show(o, false); U.uPits.value[i].set(0, 0, 0, 0); }); next = 0; late = -1; jolt = 0; };
  return { ridge, clear, shake: () => jolt,
    /** 스테이지를 처음 고를 때 재질을 미리 만든다 */
    warm: (on) => { zaps.forEach((z) => { z.m.visible = on; }); pits.forEach((o) => show(o, on)); if (!on) clear(); },
    /** 번개를 꽂는 순간(times)에 true. 능선이 먼저 맞고, 곧이어 타는 사람 바로 옆 땅이 터진다 */
    update(d, times, p, cam, dt, calm, paw = null) {   // paw: 번개를 쏘는 손의 자리. 주면 길 위를 때리고 구덩이는 남기지 않는다
      if (d < prev || d - prev > .05) { clear(); while (next < times.length && times[next] < d) next++; } prev = d; let hit = false;
      if (next < times.length && d >= times[next]) { hit = true; const side = next % 2 ? 1 : -1, look = U.uLook.value.z; ridge(look + .30 * side + .1 * Math.random()); ridge(look - .42 * side - .15 * Math.random()); plan = { i: next % 4, s: p.s + 15 + p.v * (.38 + .26 * Math.random()), u: side * (paw ? 1.6 + 2.2 * Math.random() : 10.7 + 1.3 * Math.random()), r: 3.3 + .8 * Math.random() }; late = .08; next++; }
      if (late >= 0 && (late -= dt) < 0) { const o = pits[plan.i], y = world.ground(plan.s, plan.u); o.s = plan.s; o.r = plan.r; o.u.uAt.value.set(...at(plan.s, plan.u, y)); o.u.uAge.value = 0; o.u.uLow.value = paw ? .5 : 1; show(o, true, !paw); const z = zaps[2]; z.u.uTo.value.copy(o.u.uAt.value); z.u.uFrom.value.copy(o.u.uAt.value).add({ x: plan.u * 1.2, y: 95, z: -40 }); if (paw) z.u.uFrom.value.copy(paw); fire(z, paw ? .5 : .34); jolt = calm ? 0 : .9; if (!paw) U.uPits.value[plan.i].set(plan.s, plan.u, .02, 0); }
      jolt *= Math.exp(-4.5 * dt);
      zaps.forEach((z, i) => { const a = z.u.uZap.value; a.x += dt; if (a.x > 1.1) z.m.visible = false; if (i < 2 && z.m.visible) { aim(z.u.uTo.value, z.az, Math.asin(peaks.at(z.az)) - .012, 760).add(cam.position); aim(z.u.uFrom.value, z.az + z.lean, .62, 760).add(cam.position); } });
      pits.forEach((o, i) => { if (!o.live) return; const t = o.u.uAge.value += dt; if (o.hole.visible) U.uPits.value[i].z = o.r * (1 - Math.exp(-t * 16)); if (p.s > o.s + 14) { show(o, false); U.uPits.value[i].z = 0; } else if (t > 3.2) o.mud.visible = o.haze.visible = false; });
      return hit;
    } };
}
