// 막마다 켜지는 볼거리: 유성, 모래, 비, 거품, 분수(줄기 입자)와 카드, 판자, 동전, 풍등, 펭귄(날아다니는 물체)
import * as T from "three";
import { ACT, at, rng, trackGLSL } from "./track.js";
import { PROP_VS, U, add, lightGLSL, mat } from "./world.js";
const FLOW_VS = `attribute vec4 i;uniform vec3 uOff,uVel,uBox,uCen;uniform vec4 uK;varying vec2 q;varying float f,vS,vR;
void main(){q=position.xy*2.;vec3 c=cameraPosition+uCen,e=mod(i.xyz*uBox+uOff-c,uBox)-.5*uBox,p=c+e,d=normalize(uVel),v=normalize(p-cameraPosition),r=normalize(cross(d,v)+1e-5);float w=uK.x*(.4+i.w*1.2);
p+=r*position.x*w*2.+d*position.y*(w*2.+uK.y*(.4+i.w));vec3 b=abs(e/uBox);f=smoothstep(.5,.36,max(b.x,max(b.y,b.z)))*smoothstep(1.2,4.,distance(p,cameraPosition))*uK.z;vS=-p.z;vR=i.w;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`;
const STREAK = `float a=max(0.,1.-abs(q.x));`;
const FLOW = {   // 개수, 상자, 중심, 속도, [굵기, 길이], 색
  meteor: [34, [420, 170, 420], [0, 120, -230], [-46, -38, 40], [.55, 46], `${STREAK}float h=pow(clamp(q.y*.5+.5,0.,1.),2.6);vec3 c=mix(mix(P(2),P(3),step(.62,vR)),vec3(1.,.93,.8),smoothstep(.75,1.,h))*a*h*(1.6+4.*smoothstep(.93,.99,h));`],
  dust: [900, [70, 22, 150], [0, 7, -62], [20, .6, 4], [.016, 1.5], `${STREAK}vec3 c=mix(P(2),vec3(1.,.86,.66),vR)*a*(1.-abs(q.y))*.85;`],
  rain: [1100, [54, 34, 110], [0, 8, -44], [-3, -34, 3], [.010, 1.3], `${STREAK}vec3 c=(vec3(.45,.75,1.)+mix(P(2),P(3),step(.5,vR))*.5)*a*(1.-abs(q.y))*.42;`],
  bubble: [170, [44, 34, 90], [0, 10, -40], [.2, 2.6, 0], [.10, 0], `float r=length(q);if(r>1.)discard;vec3 c=(P(2)+.35)*(smoothstep(.16,.0,abs(r-.84))*.8+.07)+vec3(1.)*smoothstep(.22,.05,length(q-vec2(-.35,.4)))*1.6;`],
};
export function buildShow(world, calm) {
  const { scene, kinds, inst, geo, put } = world, quad = new T.PlaneGeometry(1, 1), flows = {}, rnd = rng(31);
  for (const k in FLOW) { const [n, box, cen, vel, w, fs] = FLOW[k], g = new T.InstancedBufferGeometry(); g.index = quad.index; g.setAttribute("position", quad.attributes.position); g.setAttribute("i", new T.InstancedBufferAttribute(new Float32Array(n * 4).map(() => rnd()), 4)); g.instanceCount = n;
    const u = { uOff: { value: new T.Vector3() }, uVel: { value: new T.Vector3(...vel) }, uBox: { value: new T.Vector3(...box) }, uCen: { value: new T.Vector3(...cen) }, uK: { value: new T.Vector4(...w, 0, 0) } };
    const m = new T.Mesh(g, mat(FLOW_VS, lightGLSL + `varying vec2 q;varying float f,vS,vR;void main(){setW(vS);${fs}gl_FragColor=vec4(c*f,1.);}`, { ...add, side: T.DoubleSide, uniforms: { ...U, ...u } })); m.frustumCulled = false; m.visible = false; scene.add(m); flows[k] = { m, u, vel: new T.Vector3(...vel) }; }
  // 분수: 길 양옆에서 줄지어 솟고, 키가 물결처럼 바뀐다
  const FN = 3600, fg = new T.InstancedBufferGeometry(); fg.index = quad.index; fg.setAttribute("position", quad.attributes.position); fg.setAttribute("i", new T.InstancedBufferAttribute(new Float32Array(FN * 4).map((_, i) => (i % 4 === 0 ? (i >> 2) % 60 : rnd())), 4)); fg.instanceCount = FN; const fu = { uOn: { value: 0 } };
  const jets = new T.Mesh(fg, mat(trackGLSL + `attribute vec4 i;uniform vec4 uPS;uniform float uT,uOn;varying vec2 q;varying float vA,vS,vH;void main(){q=position.xy*2.;float j=floor(i.x/2.),side=mod(i.x,2.)*2.-1.,s=(floor(uPS.x/7.)+j-1.)*7.,u=side*(11.+1.*sin(s*.09));
    float V=12.5+4.5*sin(uT*1.5-s*.045)+5.*pow(max(0.,sin(uT*.8+s*.02)),4.),T1=V/5.2,a=fract(uT/T1+i.y),t=a*T1,sway=sin(uT*1.1+s*.03)*1.6;vec3 vel=vec3(sway+(i.z-.5)*.9,V*(.92+.08*i.w)-10.4*t,(i.w-.5)*.9);float k=slopeX(s);
    vec3 p=vec3(roadX(s)+u,roadY(s)-1.,-s+u*k)+vec3(vel.x*t,(V*(.92+.08*i.w)-5.2*t)*t,vel.z*t);vec3 v=normalize(p-cameraPosition),d=normalize(vel),r=normalize(cross(d,v));float w=.10+.26*a;p+=(r*position.x*w*2.+d*position.y*(w*2.+.8))*uOn;vA=a;vS=s;vH=i.w;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    lightGLSL + `uniform float uOn;varying vec2 q;varying float vA,vS,vH;void main(){setW(vS);float a=max(0.,1.-abs(q.x))*(1.-abs(q.y));vec3 L=mix(P(3),mix(P(2),P(8),step(.5,fract(vS*.0476))),smoothstep(0.,.5,vA));gl_FragColor=vec4((L+.35)*a*(1.15-vA*.85)*.8*uOn,1.);}`, { ...add, side: T.DoubleSide, uniforms: { ...U, ...fu } })); jets.frustumCulled = false; jets.visible = false; scene.add(jets);
  // 펭귄은 제 색을 가진다. 날개는 물살을 젓는다
  const pg = mat(PROP_VS.replace("vec4 w=m*", "vec3 position=position;float x=abs(position.x),ph=dot(m[3].xyz,vec3(.31,.7,.0));position.y+=sin(uT*7.+ph)*max(0.,x-.2)*.95;position.x*=1.-.12*step(.24,x)*abs(sin(uT*7.+ph));vec4 w=m*"),
    lightGLSL + `varying vec3 vP,vN,vC;void main(){setW(-vP.z);vec3 n=normalize(vN),v=normalize(cameraPosition-vP);if(dot(n,v)<0.)n=-n;float ca=caustic(vP.xz*.55+vP.y*.2,uT);vec3 c=vC*(env(normalize(n+vec3(0,.5,0)),4.5)*1.1+P(4)*max(0.,n.y*.6+.4)*.55+vec3(.75,.95,.9)*(.25+.35*max(0.,dot(n,v))));c+=(vC+.05)*ca*P(4)*1.2*max(0.,n.y);c+=env(reflect(-v,n),2.5)*pow(1.-max(0.,dot(n,v)),3.)*.7;c+=boardLight(vP,n)*(vC*.8+.02);gl_FragColor=vec4(fogged(c,vP,0.),1.);}`, { vertexColors: true, side: T.DoubleSide });
  const FLY = { card: 46, plank: 34, coin: 90, lantern: 64, penguin: 40 }; for (const k in FLY) kinds[k] = inst(geo(k), FLY[k], k === "penguin" ? pg : undefined);
  const seeds = Array.from({ length: 90 }, () => [rnd(), rnd(), rnd(), rnd()]), wrap = (x, n) => ((x % n) + n) % n;
  const fly = {
    card: (a, s0, t, z, wd) => { const s = s0 - 6 + wrap(a[0] * 150 - s0, 150), u = wrap(a[1] * 46 + wd.x, 46) - 23; put("card", s, u, 1.2 + a[2] * 9 + Math.sin(t * 2 + a[3] * 9) * .8, t * 3 + a[0] * 9, z * (1 + a[3] * .8), t * 5 * (a[1] + .4), t * 3 * a[2]); },
    plank: (a, s0, t, z, wd) => { const s = s0 - 6 + wrap(a[0] * 170 - s0, 170), r = 9 + a[1] * 22, th = a[2] * 6.3 + t * (1.1 + a[3]); put("plank", s, Math.cos(th) * r, 3.2 + a[3] * 15 + Math.sin(th) * 2.4, th, z * (1 + a[1]), t * 4 * (a[2] + .3), t * 2.4); },
    coin: (a, s0, t, z) => { const s = s0 - 4 + wrap(a[0] * 130 - s0, 130), u = (a[1] - .5) * 40; put("coin", s, u, wrap(a[2] * 30 - t * (6 + a[3] * 4), 30) - 1, t * (4 + a[3] * 4) + a[0] * 9, z * (.8 + a[3] * .7), t * 2 + a[1] * 6); },
    lantern: (a, s0, t, z) => { const s = s0 - 6 + wrap(a[0] * 240 - s0, 240), side = a[1] < .5 ? -1 : 1, h = wrap(a[2] * 46 + t * (1.1 + a[3]), 46); put("lantern", s, side * (9 + a[1] * 22 - Math.min(5, h * .2)) + Math.sin(t * .6 + a[3] * 9) * .8, h, a[0] * 6, z * (1.3 + a[3] * 1.1) * Math.min(1, h / 3)); },
    penguin: (a, s0, t, z) => { const d = wrap(a[0] * 90 + t * (3 + a[3] * 6), 90), c = t * (.5 + a[1] * .5) + a[2] * 6.3, side = a[1] < .5 ? -1 : 1, u = side * (4 + a[2] * 9) + Math.sin(c) * 4.5, h = 4.4 + a[3] * 8 + Math.sin(c * 1.4) * 1.6; put("penguin", s0 + d - 3, u, h, -Math.cos(c) * .7, z * (1.7 + a[2] * .9) * Math.min(1, (90 - d) / 12, (d + 1) / 6), Math.cos(c * 1.4) * .32, -Math.cos(c) * .8 + Math.max(0, Math.sin(t * .5 + a[0] * 20) - .92) * 78); },
  };
  let bolt = 0, wait = 2; const wd = new T.Vector3();
  return { update(p, act, local, dt, t) {
    const on = (k) => act.show.includes(k), z = Math.min(1, local / 40, Math.max(0, ACT + 30 - local) / 50); wd.x += p.wind * 7 * dt + dt * 2;
    for (const k in flows) { const f = flows[k], target = on(k) ? 1 : 0, w = f.u.uK.value; w.z += (target - w.z) * (1 - Math.exp(-2.5 * dt)); f.m.visible = w.z > .02; if (!f.m.visible) continue; const v = f.u.uVel.value.copy(f.vel); if (k === "dust") v.x = 6 + p.wind * 13; f.u.uOff.value.addScaledVector(v, dt); if (k === "dust" || k === "rain") v.z += p.v * .35; }
    fu.uOn.value += ((on("fountain") ? z : 0) - fu.uOn.value) * (1 - Math.exp(-4 * dt)); jets.visible = fu.uOn.value > .02;
    for (const k in FLY) { kinds[k].count = 0; if (on(k)) for (let i = 0; i < FLY[k]; i++) fly[k](seeds[i], p.s, t, Math.max(.001, z), wd); kinds[k].instanceMatrix.needsUpdate = true; }
    // 번개: 두 번 깜박이고 사그라든다. 움직임 줄이기를 켜면 약하고 드물다
    let struck = false; if (on("plank") && (wait -= dt) < 0) { wait = (calm ? 7 : 2.2) + Math.random() * 3; bolt = calm ? .3 : 1; struck = true; } bolt *= Math.exp(-4.2 * dt); U.uBolt.value = bolt * (calm ? 1 : .55 + .45 * Math.sign(Math.sin(bolt * 14))); return struck;
  } };
}
