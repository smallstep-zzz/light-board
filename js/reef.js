// 거울 사막의 바닷속: 주차장이 녹은 자리에 드러나는 산호밭과 해초 숲, 쥐가오리, 거북, 해파리, 물고기 떼, 그리고 한 번 지나가는 펭귄들
import * as T from "three";
import { rng, trackGLSL } from "./track.js";
import { LIPS } from "./acts.js";
import { U, lightGLSL, mat } from "./world.js";
import { pipe, weld } from "./parts.js";
const cl = (x) => Math.max(0, Math.min(1, x)), sm = (a, b, x) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const FROM = 500, SHOALS = [610, 745], FISH = 760, BIRDS = 18, JELLY = 14, AIR = 220, VENTS = 22;
/** 울퉁불퉁한 덩이 */
const lump = (r, sx, sy, sz, k, amp = .3, det = 2) => { const g = new T.IcosahedronGeometry(1, det), q = g.attributes.position; for (let i = 0; i < q.count; i++) { const x = q.getX(i), y = q.getY(i), z = q.getZ(i), f = 1 + amp * Math.sin(x * 3.1 + k) * Math.cos(z * 2.7 + k * 2) + amp * .5 * Math.sin(y * 6.3 + x * 4 + k); q.setXYZ(i, x * f * sx * r, y * f * sy * r, z * f * sz * r); } g.computeVertexNormals(); return g; };
/** 얇은 잎 한 장: 밑동 a에서 끝 b까지, 가운데가 가장 넓다 */
const blade = (a, b, w) => { const A = new T.Vector3(...a), D = new T.Vector3(...b).sub(A), n = new T.Vector3(-D.z, 0, D.x).normalize(), P = [], at = (t, k) => A.clone().addScaledVector(D, t).addScaledVector(n, w * Math.sin(Math.PI * Math.min(.97, t * .85 + .12)) * k); for (let i = 0; i < 3; i++) { const t = i / 3, u = (i + 1) / 3, q = [at(t, -1), at(t, 1), at(u, 1), at(t, -1), at(u, 1), at(u, -1)]; for (const p of q) P.push(p.x, p.y, p.z); } const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); return g; };
const rod = (a, b, r0, r1) => { const g = pipe(a, b, r0, r1); return g; };

const geoOf = (m) => m.geometry.clone();
export function buildReef(world, stuff) {
  const { scene, kinds, inst, put, free } = world, r = rng(91), seed = Array.from({ length: 48 }, () => [r(), r(), r(), r()]), grow = stuff({ GROW: 1, STAY: 1 }), sway = stuff({ GROW: 1, STAY: 1, SWAY: 1 }), flap = stuff({ STAY: 1, FLAP: 1 }), kind = (n, parts, k, m = grow) => { kinds[n] = inst(weld(parts), k, m); free.push(n); };
  // 바위와 산호
  kind("reefRock", [[lump(1, 1.3, .8, 1, 2.1), [.16, .17, .15]], [lump(.55, 1.2, .9, 1, 4.4).translate(1.1, -.1, .5), [.13, .15, .13]]], 90);
  const brain = [[lump(1, 1, .72, 1, .8, .06, 3), [.62, .44, .16]]]; for (let i = 0; i < 12; i++) { const a = r() * 6.28, h = r() * .5, g = new T.TorusGeometry(.28 + r() * .3, .045, 5, 14, 3.6).rotateX(-1.2).rotateY(a).translate(Math.cos(a) * .72, .45 - h * .4 + .06, Math.sin(a) * .72); brain.push([g, [.80, .62, .28]]); } kind("coralBrain", brain, 40);
  const horn = (c, tip, n, seedN) => { const q = [], f = rng(seedN), go = (a, d, len, rad, lv) => { const b = a.map((x, i) => x + d[i] * len); q.push([rod(a, b, rad, rad * .72), c]); if (lv === 0) { q.push([new T.SphereGeometry(rad * .85, 6, 4).translate(...b), tip]); return; } for (let i = 0; i < 2 + (f() < .4); i++) { const e = [d[0] + (f() - .5) * 1.5, d[1] * .9 + .25, d[2] + (f() - .5) * 1.5], l = Math.hypot(...e); go(b, e.map((x) => x / l), len * .78, rad * .72, lv - 1); } }; for (let i = 0; i < n; i++) { const a = i / n * 6.28 + f(), d = [Math.cos(a) * .55, .85, Math.sin(a) * .55]; go([d[0] * .2, -.05, d[2] * .2], d, .55, .085, 3); } return q; };
  kind("coralHorn", horn([.62, .20, .17], [.95, .62, .48], 4, 5), 40); kind("coralBlue", horn([.20, .20, .52], [.60, .62, .95], 4, 9), 34);
  const table = []; for (const [x, y, z, R] of [[0, 1.0, 0, 1.25], [.7, .62, .6, .8], [-.8, 1.45, -.2, .75]]) { table.push([new T.CylinderGeometry(R, R * .55, .14, 18).translate(x, y, z), [.30, .46, .28]], [rod([x * .3, -.1, z * .3], [x, y, z], .16, .26), [.30, .26, .18]]); for (let i = 0; i < 16; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * R * .9; table.push([new T.ConeGeometry(.06, .16, 5).translate(x + Math.cos(a) * d, y + .13, z + Math.sin(a) * d), [.55, .72, .42]]); } } kind("coralTable", table, 34);
  const tubes = []; for (let i = 0; i < 9; i++) { const a = r() * 6.28, d = r() * .5, h = .6 + r() * 1.3, R = .11 + r() * .09; tubes.push([new T.LatheGeometry([[R * .7, -.1], [R, h * .5], [R * 1.15, h], [R * .75, h + .02], [R * .55, h * .6]].map((p) => new T.Vector2(...p)), 9).rotateZ((r() - .5) * .3).translate(Math.cos(a) * d, 0, Math.sin(a) * d), i % 3 ? [.70, .46, .10] : [.52, .20, .44]]); } kind("sponge", tubes, 40);
  const fan = []; { const f = rng(17), go = (x, y, a, len, rad, lv) => { const X = x + Math.sin(a) * len, Y = y + Math.cos(a) * len; fan.push([rod([x, y, 0], [X, Y, (f() - .5) * .08], rad, rad * .75), [.55, .13, .30]]); if (lv) for (const k of [-1, 1]) go(X, Y, a + k * (.24 + f() * .30), len * .84, rad * .72, lv - 1); }; go(0, -.1, 0, .5, .06, 6); } kind("coralFan", fan, 34, sway);
  // 해초 숲: 키 큰 다시마와 바닥의 잎
  const kelp = []; for (let k = 0; k < 3; k++) { const H = 9 + k * 2.6, X = Math.cos(k * 2.1) * .5, Z = Math.sin(k * 2.1) * .5; for (let i = 0; i < 6; i++) kelp.push([rod([X, H * i / 6, Z], [X, H * (i + 1) / 6, Z], .05, .045), [.11, .13, .035]]); for (let y = .8; y < H; y += .62) { const a = y * 2.4 + k, l = 1.1 + r() * .7; kelp.push([blade([X, y, Z], [X + Math.cos(a) * l, y + .45 + r() * .5, Z + Math.sin(a) * l], .15), [.17 + r() * .10, .21 + r() * .08, .045]]); } } kind("kelp", kelp, 90, sway);
  const grass = []; for (let i = 0; i < 26; i++) { const a = r() * 6.28, d = r() * .9, x = Math.cos(a) * d, z = Math.sin(a) * d, h = .6 + r() * 1.0; grass.push([blade([x, -.05, z], [x + (r() - .5) * .4, h, z + (r() - .5) * .4], .045), [.09, .27 + r() * .12, .10]]); } kind("seagrass", grass, 110, sway);
  // 쥐가오리와 바다거북. 꼭짓점의 |x|가 클수록 크게 젓는다(FLAP)
  const wing = (up) => { const g = new T.PlaneGeometry(2, 1, 28, 8), q = g.attributes.position; for (let i = 0; i < q.count; i++) { const x = q.getX(i), v = q.getY(i) + .5, k = Math.abs(x), f = -.62 * (1 - k ** 1.5) + .30 * k, b = .52 * (1 - k ** .8) + .36 * k, z = f + (b - f) * (1 - v); q.setXYZ(i, x * 1.35, (up ? 1 : -.55) * .17 * (1 - k) ** 1.4 * Math.sin(Math.PI * Math.min(1, v * .96 + .02)), z); } g.computeVertexNormals(); return g; };
  kind("manta", [[wing(1), [.035, .050, .065]], [wing(0), [.56, .60, .60]], [rod([0, .02, .5], [0, .02, 1.5], .022, .005), [.03, .04, .05]], ...[-1, 1].flatMap((k) => [[rod([k * .16, 0, -.56], [k * .20, -.03, -.80], .05, .025), [.04, .055, .07]], [lump(.10, .8, .25, 1.6, 1, 0, 1).translate(k * .36, .13, -.16), [.34, .37, .38]]])], 4, flap);
  const turtle = [[lump(.5, .86, .36, 1.05, 0, 0, 3).translate(0, .06, 0), [.13, .115, .045]], [lump(.48, .80, .20, 1, 0, 0, 2).translate(0, -.03, 0), [.52, .47, .28]], [lump(.16, .8, .75, 1.2, 0, 0, 2).translate(0, .06, -.66), [.22, .24, .12]]]; for (let i = 0; i < 9; i++) { const x = [0, -.2, .2][i % 3], z = -.30 + (i / 3 | 0) * .28; turtle.push([new T.CylinderGeometry(.10, .125, .03, 6).rotateZ(-x * .9).translate(x * 1.15, .235 - Math.abs(x) * .28 - Math.abs(z) * .05, z), [.26, .19, .07]]); }
  for (const k of [-1, 1]) { const f = lump(.36, 1.25, .07, .42, 0, 0, 2).rotateY(k * .55).translate(k * .74, 0, -.18), b = lump(.2, 1, .1, .6, 0, 0, 1).rotateY(-k * .8).translate(k * .42, -.02, .52); turtle.push([f, [.24, .26, .14]], [b, [.22, .24, .13]]); } kind("turtle", turtle, 3, flap);
  // 해파리: 갓이 오므라들며 떠오르고 실이 늘어진다
  const bell = new T.LatheGeometry(Array.from({ length: 12 }, (_, i) => { const a = i / 11 * 1.75; return new T.Vector2(Math.sin(a) * .5 + .001, Math.cos(a) * .42); }), 22).toNonIndexed(), arms = [[bell, [1, 1, 1]]]; for (let i = 0; i < 12; i++) { const a = i / 12 * 6.28, R = i % 3 ? .42 : .12; for (let j = 0; j < 7; j++) arms.push([rod([Math.cos(a) * R, -.05 - j * .28, Math.sin(a) * R], [Math.cos(a) * R, -.33 - j * .28, Math.sin(a) * R], i % 3 ? .010 : .035, i % 3 ? .008 : .028), [.4, .4, .4]]); }
  kinds.jelly = inst(weld(arms), JELLY, mat(`attribute vec4 paint;uniform float uT;varying vec3 vP,vN;varying float vB,vH;void main(){vec3 p=position,o=instanceMatrix[3].xyz;float k=o.x*3.1+o.y,s=sin(uT*2.1+k),d=max(0.,-p.y);p.xz*=1.+.13*s*smoothstep(.45,-.1,p.y);p.x+=sin(uT*1.4-d*2.6+k)*.16*d;p.z+=cos(uT*1.1-d*2.2+k)*.13*d;vec4 w=modelMatrix*instanceMatrix*vec4(p,1.);vP=w.xyz;vN=normalize(mat3(instanceMatrix)*normal);vB=paint.x;vH=fract(k*.37);gl_Position=projectionMatrix*viewMatrix*w;}`,
    lightGLSL + `varying vec3 vP,vN;varying float vB,vH;void main(){setW(-vP.z);float f=1.-abs(dot(normalize(vN),normalize(cameraPosition-vP)));vec3 c=mix(vec3(.52,.30,.50),vec3(.30,.50,.62),step(.5,vH))*(.45+.75*f*f);gl_FragColor=vec4(fogged(c,vP,0.),(vB>.9?.20+.55*f*f:.35)*smoothstep(1.5,5.,distance(cameraPosition,vP)));}`, { transparent: true, depthWrite: false, side: T.DoubleSide })); kinds.jelly.renderOrder = 5; free.push("jelly");

  // 아기 펭귄: 같은 몸을 짧고 통통하게 줄이고 머리는 크게, 날개는 짧게. 등은 잿빛 솜털이다
  { const g = geoOf(kinds.penguin), q = g.attributes.position, c = g.attributes.color; for (let i = 0; i < q.count; i++) { const x = q.getX(i), y = q.getY(i), z = q.getZ(i), head = sm(-.34, -.50, z), wing = Math.abs(x) > .24 && head < .5; q.setXYZ(i, wing ? Math.sign(x) * (.24 + (Math.abs(x) - .24) * .55) : x * (1.10 + head * .34), y * (1.12 + head * .30), z < -.5 ? -.5 + (z + .5) * .86 : z * .92); if (c.getX(i) < .1 && c.getZ(i) > .02 && head < .5) c.setXYZW(i, .30, .32, .34, c.itemSize > 3 ? c.getW(i) : 1); } g.computeVertexNormals(); kinds.chick = inst(g, BIRDS, kinds.penguin.material); free.push("chick"); }
  // 물방울: 보드가 지나간 자리와 바다 바닥의 틈에서 흔들리며 올라간다
  kinds.air = inst(new T.IcosahedronGeometry(1, 2), AIR + VENTS * 9, mat(`varying vec3 vP,vN;void main(){vec4 w=modelMatrix*instanceMatrix*vec4(position,1.);vP=w.xyz;vN=normalize(position);gl_Position=projectionMatrix*viewMatrix*w;}`, lightGLSL + `varying vec3 vP,vN;void main(){setW(-vP.z);vec3 n=normalize(vN),v=normalize(cameraPosition-vP);float f=1.-abs(dot(n,v)),h=smoothstep(.90,.97,dot(n,normalize(v+vec3(-.5,.9,.2))));gl_FragColor=vec4(fogged(mix(vec3(.12,.36,.40),vec3(.50,.78,.80),f*f)+h*.6,vP,0.),(.07+.60*f*f+.5*h)*smoothstep(.8,3.,distance(cameraPosition,vP)));}`, { transparent: true, depthWrite: false })); kinds.air.renderOrder = 6; free.push("air");
  const air = Array.from({ length: AIR }, () => ({ s: 0, u: 0, h: 0, t: 9, k: 0, w: 0 })); let next = 0, owed = 0, last = 0;

  // 물고기: 큰 떼 둘은 공처럼 뭉쳐 돌다가 타는 사람이 다가오면 갈라지고, 나머지는 산호 위에서 작은 무리로 논다
  const g = new T.InstancedBufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute([0, 0, -.5, 0, .13, -.08, .035, 0, -.08, 0, 0, -.5, .035, 0, -.08, 0, -.13, -.08, 0, 0, -.5, 0, -.13, -.08, -.035, 0, -.08, 0, 0, -.5, -.035, 0, -.08, 0, .13, -.08, 0, .13, -.08, 0, 0, .34, .035, 0, -.08, .035, 0, -.08, 0, 0, .34, 0, -.13, -.08, 0, -.13, -.08, 0, 0, .34, -.035, 0, -.08, -.035, 0, -.08, 0, 0, .34, 0, .13, -.08, 0, 0, .28, 0, .13, .52, 0, -.13, .52], 3)); g.setAttribute("i", new T.InstancedBufferAttribute(new Float32Array(FISH * 4).map(() => r()), 4)); g.instanceCount = FISH;
  const fish = new T.Mesh(g, mat(trackGLSL + `attribute vec4 i;uniform vec4 uPS;uniform float uT;varying vec3 vP;varying float vK,vB,vR;
    vec3 swim(float t){float a=i.x*6.2832+t*(.55+.5*i.w),b=(i.y-.5)*2.6+.35*sin(t*.7+i.x*20.),R=3.6+4.8*sqrt(i.z);return vec3(cos(a)*cos(b)*R*1.25,6.4+sin(b)*R*.62,sin(a)*cos(b)*R*1.9);}
    vec3 part(vec3 q,float C){float near=exp(-pow((C+q.z-uPS.x-6.)/20.,2.));vec2 e=q.xy-vec2(uPS.y*near,2.);float l=length(e)+.01,hole=mix(3.6,7.2,near);q.xy+=e/l*hole*exp(-l*l/(hole*hole*1.3));q.y=max(q.y,.5+.8*i.w);return q;}
    // 산호 위의 무리: [길 옆, 높이, 앞뒤]
    vec3 play(float t){float n=floor(i.x*17.),f=fract(i.x*17.),sd=mod(n,2.)*2.-1.,a=f*6.2832+t*(.5+.3*fract(n*.37));return vec3(sd*(11.5+3.5*fract(n*.61))+cos(a)*(1.+1.4*i.y),1.3+1.8*i.z+.35*sin(t*.9+f*30.),${FROM + 60}.+n*19.+sin(a)*(1.2+1.6*i.y));}
    void main(){bool re=i.w>.80;vR=re?1.+floor(fract(floor(i.x*17.)*.43)*3.):0.;float C=re?0.:i.w<.4?${SHOALS[0]}.:${SHOALS[1]}.;vec3 q=re?play(uT):part(swim(uT),C),n=re?play(uT+.06):part(swim(uT+.06),C),f=normalize(vec3(n.xy-q.xy,-(n.z-q.z))+vec3(0.,0.,-.002)),x=normalize(cross(f,vec3(0.,1.,0.))),y=cross(x,f);vec3 o=position*(.75+.7*i.y)*(re?vec3(1.3,1.7,.75):vec3(1.));o.x+=sin(uT*16.+i.x*40.+o.z*5.)*.09*smoothstep(-.3,.5,o.z);
      float s=C+q.z;vec3 p=vec3(roadX(s)+q.x,roadY(s)+q.y,-s)+x*o.x+y*o.y-f*o.z;vP=p;vK=i.z;vB=pow(max(0.,sin(i.x*6.2832+uT*1.3+q.y*.6)),6.);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    lightGLSL + `varying vec3 vP;varying float vK,vB,vR;void main(){setW(-vP.z);vec3 n=normalize(cross(dFdx(vP),dFdy(vP))),v=normalize(cameraPosition-vP);if(dot(n,v)<0.)n=-n;vec3 a=mix(vec3(.07,.12,.14),vec3(.30,.38,.38),vK*.6+vB*.5);if(vR>.5)a=(vR<1.5?vec3(.95,.62,.06):vR<2.5?vec3(.90,.26,.10):vec3(.12,.32,.85))*(.8+.5*vK);vec3 c=a*(env(normalize(n+vec3(0.,.5,0.)),5.)*1.5+P(4)*max(.15,n.y)+(vR>.5?.10:0.))+a*vec3(.55,.80,.75)*vB*.55+boardLight(vP,n)*a*.6;gl_FragColor=vec4(fogged(c,vP,0.),1.);}`, { side: T.DoubleSide })); fish.frustumCulled = false; fish.visible = false; scene.add(fish);

  const CORAL = ["coralHorn", "coralBrain", "coralTable", "sponge", "coralBlue", "coralFan"];
  return {
    reset() { kinds.chick.count = kinds.air.count = kinds.jelly.count = kinds.manta.count = kinds.turtle.count = 0; fish.visible = false; },
    /** 13m마다 놓는다. 길에서 가까울수록 낮은 것, 멀수록 키 큰 해초 */
    place(i, side, s, f) {
      if (s < FROM || s > LIPS - 20) return;
      for (let k = 0; k < 2; k++) { const x = s + k * 6.5 + f() * 3, u = side * (10.4 + f() * 3.2), q = .8 + f() * .7; put("reefRock", x, u, -.1, f() * 6.3, q); for (let j = 0; j < 2; j++) put(CORAL[Math.floor(f() * 6)], x + (f() - .5) * 3.4, u + side * (f() * 2.4 - .3), j ? 0 : q * .35, f() * 6.3, .8 + f() * .9); }
      for (let k = 0; k < 2; k++) put("seagrass", s + f() * 13, side * (9 + f() * 7), 0, f() * 6.3, .8 + f() * .7);
      for (let k = 0; k < 2; k++) put("kelp", s + f() * 13, side * (17 + f() * 26), -.2, f() * 6.3, .8 + f() * .65);
      if (f() < .55) { const q = 2 + f() * 3.5; put("reefRock", s + f() * 13, side * (24 + f() * 34), -.4, f() * 6.3, [q, q * (.8 + f() * .9), q]); }
    },
    update(p, t) {
      this.reset(); if (p.s < FROM - 30 || p.s > LIPS) return; const up = U.uGone.value; fish.visible = up > .5;
      if (up > .3) {
        for (let i = 0; i < JELLY; i++) { const [a, b, c, e] = seed[i]; put("jelly", FROM + 30 + i * 26 + a * 14, (i % 2 ? 1 : -1) * (8.5 + b * 15), 4.5 + c * 8 + Math.sin(t * .5 + e * 9) * .9, a * 6, (1 + e * 1.5) * up, .12 * Math.sin(t * .4 + a * 9), .12 * Math.cos(t * .37 + b * 9)); }
        for (let i = 0; i < 2; i++) { const [a, b] = seed[20 + i], w = t * .16 + a * 6.3 + i * 3.1, x = 600 + i * 120 + Math.sin(w) * 34, u = Math.cos(w) * 15 + (i ? 5 : -5); put("manta", x, u, 9.5 + i * 3 + Math.sin(t * .4 + b * 6) * 1.2, -Math.atan2(-Math.sin(w) * 15, Math.cos(w) * 34), 3.0, 0, .32); }
        // 큰 가오리 한 마리: 왼쪽 뒤에서 나타나 머리 위를 비스듬히 덮고 오른쪽 앞으로 간다
        const big = (p.s - 770) / 100; if (big > 0 && big < 1) put("manta", p.s - 22 + big * 92, -26 + big * 52, 11.5 - 4 * Math.sin(big * Math.PI) + Math.sin(t * .8) * .4, -.46, 8.5, .06, -.16 + .1 * Math.sin(t * .6));
        for (let i = 0; i < 2; i++) { const [a, b] = seed[24 + i], k = t * 1.4; put("turtle", 575 + i * 175 + (k + a * 30) % 60, (i ? 1 : -1) * (9 + b * 2 + Math.sin(t * .3 + a * 5) * 1.4), 3.2 + b * 2.4 + Math.sin(t * .5 + a) * .6, (i ? -1 : 1) * .25 * Math.cos(t * .3 + a * 5), 1.7, .08 * Math.sin(t * .5), 0); }
      }
      // 펭귄은 잠깐 나온다: 뒤에서 제각기 헤엄쳐 와 옆과 위를 지나 앞으로 사라진다
      if (p.s > 548 && p.s < 800) for (let i = 0; i < BIRDS; i++) {
        const [a, b, c, e] = seed[i + 28], go = (p.s - 556 - a * 95) * (.62 + e * .30), d = -12 + go; if (d < -9 || d > 88) continue;
        const w = t * (.7 + b * .6) + c * 6.3, side = b < .5 ? -1 : 1, U0 = side * (3.5 + c * 9.5), u = U0 + Math.sin(w) * 3.4, h = 3.6 + e * 7.5 + Math.sin(w * 1.37 + a * 6) * 1.7, roll = Math.max(0, Math.sin(t * .5 + a * 20) - .92) * 78;
        // 체형: 마른 것, 통통한 것, 긴 것. 다섯에 둘쯤은 아기로, 작고 바삐 움직인다
        const chick = i % 5 === 1 || i % 5 === 3, z = (chick ? 1.0 + c * .25 : 1.65 + c * .75) * sm(88, 70, d), fat = .86 + ((i * 7) % 10) * .034, long = .90 + ((i * 3) % 7) * .038;
        put(chick ? "chick" : "penguin", p.s + d, u, h, -Math.cos(w) * .62, [z * fat, z * (fat + .04), z * long], Math.cos(w * 1.37 + a * 6) * .34, -Math.cos(w) * .8 + roll);
      }
      if (up > .5) {
        const dt = Math.min(.1, Math.max(0, t - last)); owed += dt * (p.h > .3 ? 6 : 24 + p.v * .9); while (owed > 1) { owed--; const b = air[next = (next + 1) % AIR]; Object.assign(b, { s: p.s - .4 - r() * 1.4, u: p.u + (r() - .5) * .9, h: p.h + .1 + r() * .3, t: 0, k: .022 + r() * r() * .13, w: r() * 6.3 }); }
        for (const b of air) if (b.t < 6) { b.t += dt; b.h += dt * (1.5 + b.k * 9); put("air", b.s, b.u + Math.sin(t * 3.2 + b.w) * .18, b.h, 0, b.k * Math.min(1, b.t * 5) * (1 + b.t * .14)); }
        for (let i = 0; i < VENTS; i++) { const [a, b, c, e] = seed[i], s = FROM + 20 + i * 17 + a * 9; if (s > p.s - 8 && s < p.s + 110) for (let j = 0; j < 9; j++) { const h = (t * (1.7 + b * .8) + j * 1.75 + c * 9) % 15.5, k = (.05 + .13 * ((i * 5 + j * 7) % 9) / 9) * (1 + h * .05); put("air", s + Math.sin(h * .8 + j) * .3, (i % 2 ? 1 : -1) * (8.8 + e * 5) + Math.sin(h * 1.3 + j * 2) * .35, h, 0, [k * 1.12, k * .92, k * 1.12]); } }
      }
      last = t;
      for (const n of ["chick", "air", "jelly", "manta", "turtle", "penguin"]) kinds[n].instanceMatrix.needsUpdate = true;
    } };
}
