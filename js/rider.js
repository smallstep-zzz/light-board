// 라이더와 보드. 자세는 저장된 동작이 아니라 매 순간 발·엉덩이·손의 자리를 정하고 관절을 푼다.
import * as T from "three";
import { BOWL, at, slopeX, slopeY } from "./track.js";
import { U, lightGLSL } from "./world.js";
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), lerp = (a, b, t) => a + (b - a) * t, cl = (x, a, b) => Math.max(a, Math.min(b, x));
const ease = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));

const COMMON = lightGLSL + `varying vec3 vP,vN,vC;uniform vec3 uE;uniform float uBlink;
vec3 bodyN(vec3 alb,float gloss,vec3 n){vec3 v=normalize(cameraPosition-vP);vec3 mx=P(5),my=P(6);float nv=max(0.,dot(n,v));
 vec3 c=alb*(env(normalize(n+vec3(0,.35,0)),5.)*1.7*my.y+.03+P(4)*max(0.,dot(n,normalize(P(7))))*.85);
 vec3 r=reflect(-v,n);c+=env(r,3.2)*(pow(1.-nv,2.6)*1.15+.04*gloss);                                   // 하늘빛이 테두리를 친다
 float lamp=pow(max(0.,cos((uPS.x-6.)*.2417)),14.);c+=(alb+.05)*vec3(1.,.55,.18)*lamp*max(0.,n.y*.6+.4)*1.3*(1.-mx.y)*(1.-P(10).y);   // 지나가는 가로등
 c+=(alb+.03)*vec3(1.,.86,.64)*uSpot*(max(0.,n.y*.75+.25)*1.5+pow(1.-nv,3.)*.5);                          // 위에서 비추는 조명
 vec3 g=vP-uPl;float dn=max(0.,-n.y*.55+.45);c+=(alb+.04)*uGlow*dn*.85/(dot(g,g)*2.2+.25);c+=(alb+.05)*headCol()*uHead.x*max(0.,-n.z*.5+.1)*.14;c+=(alb+.06)*vec3(1.,.36,.08)*uSpark.w*max(0.,.4-n.y*.4+dot(n,normalize(uSpark.xyz-vP))*.5)*1.6;c+=uPop*((alb*.5+.10)*pow(1.-nv,2.)*1.5+alb*.30);   // 먹은 빛이 테두리와 옷에 번진다
 return c;}
vec3 body(vec3 alb,float gloss){return bodyN(alb,gloss,normalize(vN));}`;
const FS = COMMON + `void main(){setW(uPS.x);vec3 mx=P(5);vec3 n=normalize(vN);vec3 c=body(vC,.6);float lum=max(vC.r,vC.g);
 if(mx.y>.01)c=mix(c,heatOn(vP*vec3(1.)-uPl*vec3(1.,1.,1.),n,2.6)*1.05,mx.y*smoothstep(.10,.25,lum));
 if(vC.b>.5&&vC.r<.2)c+=P(3)*1.1;gl_FragColor=vec4(c+vec3(1.,.1,.1)*uBlink,1.);}`;
const VS = `#include <common>
#include <skinning_pars_vertex>
varying vec3 vP,vN,vC;void main(){
#include <beginnormal_vertex>
#include <skinbase_vertex>
#include <skinnormal_vertex>
#include <begin_vertex>
#include <skinning_vertex>
vec4 w=modelMatrix*vec4(transformed,1.);vP=w.xyz;vN=normalize(mat3(modelMatrix)*objectNormal);vC=color.rgb;gl_Position=projectionMatrix*viewMatrix*w;}`;

export function buildRider(riderGltf, boardGltf) {
  const root = new T.Group(), roll = new T.Group(), yaw = new T.Group(); root.add(roll); roll.add(yaw);
  U.uBlink = { value: 0 };
  const rig = riderGltf.scene; yaw.add(rig); let mesh; rig.traverse((o) => { if (o.isSkinnedMesh) mesh = o; });
  mesh.material = new T.ShaderMaterial({ uniforms: U, vertexShader: VS, fragmentShader: FS, vertexColors: true }); mesh.frustumCulled = false;
  const B = {}; rig.updateMatrixWorld(true);
  const up = V(0, 1, 0), basis = (dir, ref) => { const y = dir.clone().normalize(), z = ref.clone().addScaledVector(y, -ref.dot(y)).normalize(), x = V().crossVectors(y, z); return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x, y, z)); };
  for (const b of mesh.skeleton.bones) { const q = b.quaternion.clone(), foot = b.name.startsWith("foot"); B[b.name] = { b, fix: basis(V(0, 1, 0).applyQuaternion(q), foot ? up : V(1, 0, 0)).invert().multiply(q), foot }; }
  const bone = (n, a, b, ref) => { const o = B[n]; o.b.position.copy(a); o.b.quaternion.copy(basis(b.clone().sub(a), ref)).multiply(o.fix); };
  const limb = (up1, up2, a, target, l1, l2, pole, ref) => {               // 두 마디 관절 풀기
    const d = target.clone().sub(a), L = Math.min(d.length(), (l1 + l2) * .995); d.normalize(); const end = a.clone().addScaledVector(d, L), x = (l1 * l1 - l2 * l2 + L * L) / (2 * L), h = Math.sqrt(Math.max(0, l1 * l1 - x * x));
    const mid = a.clone().addScaledVector(d, x).addScaledVector(pole.clone().addScaledVector(d, -pole.dot(d)).normalize(), h); bone(up1, a, mid, ref); bone(up2, mid, end, ref); return end;
  };

  const SH = Math.abs(B.upperArmL.b.position.z);   // 어깨 너비는 모델이 정한다

  // 보드
  const board = new T.Group(); yaw.add(board); const lit = {}, bm = (e, dark) => new T.ShaderMaterial({ uniforms: { ...U, uE: { value: e } }, vertexShader: `varying vec3 vP,vN,vC;void main(){vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;vN=normalize(mat3(modelMatrix)*normal);vC=vec3(${dark});gl_Position=projectionMatrix*viewMatrix*w;}`, fragmentShader: COMMON + `void main(){setW(uPS.x);gl_FragColor=vec4(body(vC,2.)+uE,1.);}` });
  const get = (n) => boardGltf.scene.getObjectByName(n).geometry, part = (n, dark = ".02") => { const e = new T.Vector3(); lit[n] = e; const m = new T.Mesh(get(n), bm(e, dark)); board.add(m); return m; };
  for (const n of ["deck", "battery", "sideL", "sideR", "underglow", "headlamp", "taillamp", "truck"]) part(n, n === "deck" ? ".035" : ".02");
  const wheels = []; for (const z of [-.4, .4]) for (const x of [-.145, .145]) { const g = new T.Group(); g.position.set(x, .067, z); for (const n of ["tyre", "wheelglow"]) { if (!lit[n]) { lit[n] = new T.Vector3(); lit[n + "M"] = bm(lit[n], ".02"); } g.add(new T.Mesh(get(n), lit[n + "M"])); } board.add(g); wheels.push(g); }

  // 목도리: 목에 한 바퀴 감고 두 자락을 등 뒤로 늘어뜨린다. 달리면 바람에 눕고, 서면 무게로 처진다
  const knit = new T.ShaderMaterial({ uniforms: U, side: T.DoubleSide, vertexShader: `attribute vec2 k;varying vec2 vK;varying vec3 vP,vN,vC;void main(){vK=k;vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;vN=vec3(0.,1.,0.);vC=vec3(0.);gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader: COMMON + `varying vec2 vK;void main(){setW(uPS.x);vec3 n=normalize(cross(dFdx(vP),dFdy(vP)));if(dot(n,cameraPosition-vP)<0.)n=-n;float rib=.82+.18*sin(vK.y*40.),end=smoothstep(.70,.71,vK.x)*smoothstep(.95,.94,vK.x)*step(.5,fract(vK.x*14.));vec3 a=mix(vec3(.62,.24,.03),vec3(.80,.74,.62),end)*rib;gl_FragColor=vec4(bodyN(a,0.,n),1.);}` });
  const SEG = .068, tails = [[-.045, 9], [.05, 7]].map(([off, n]) => { const g = new T.BufferGeometry(), k = []; for (let i = 0; i < n; i++) k.push(i / (n - 1), 0, i / (n - 1), .5, i / (n - 1), 1);
    g.setAttribute("position", new T.BufferAttribute(new Float32Array(n * 9), 3).setUsage(T.DynamicDrawUsage)); g.setAttribute("k", new T.BufferAttribute(new Float32Array(k), 2)); g.setIndex(Array.from({ length: n - 1 }, (_, i) => [0, 1].map((q) => { const a = i * 3 + q; return [a, a + 1, a + 3, a + 1, a + 4, a + 3]; })).flat(2));
    const m = new T.Mesh(g, knit); m.frustumCulled = false; root.add(m); return { off, n, g, p: Array.from({ length: n }, (_, i) => V(off, 1.4 - i * SEG, .2)), v: Array.from({ length: n }, () => V()) }; });
  const wg = new T.TorusGeometry(.082, .040, 10, 28); { const a = wg.attributes.position, k = []; for (let i = 0; i < a.count; i++) { const an = Math.atan2(a.getY(i), a.getX(i)), f = 1 + .10 * Math.sin(an * 5 + a.getZ(i) * 40); a.setXYZ(i, a.getX(i) * f * 1.05, a.getY(i) * f, a.getZ(i) * 1.35 + .012 * Math.sin(an * 2)); k.push(.2, an); } wg.setAttribute("k", new T.BufferAttribute(new Float32Array(k), 2)); wg.rotateX(Math.PI / 2); }
  const wrap = new T.Mesh(wg, knit); yaw.add(wrap);

  const st = { crouch: .4, lean: 0, yaw: 0, tuck: 0, air: 0, bump: 0, bumpV: 0, hurt: 0, rest: 0, held: 0, plant: 0, bank: 0 }, hL = V(.2, 1, -.5), hR = V(.1, 1, .5), m4 = new T.Matrix4(), pos = V();
  const api = { root, lit, board, pos, st, wheelWorld: [V(), V()], handWorld: [V(), V()] };
  api.update = (p, input, dt, t) => {
    const slide = p.slide, turn = p.steer, rush = p.rush * (1 - st.rest), surge = cl(p.rushV / 2.9, -1, 1), kickUp = Math.max(0, surge);   // surge: 힘이 붙는 순간 +, 빠지는 순간 -
    st.bumpV += (-st.bump * 160 - st.bumpV * 14) * dt; st.bump += st.bumpV * dt; for (const e of p.ev) { if (e.e === "land") st.bumpV += 2 + e.k * 7; if (e.e === "roll" || e.e === "bounce" || e.e === "grind") st.bumpV += 4; if (e.e === "crash") { st.bumpV += 7; st.hurt = 1; } if (e.e === "jump" || e.e === "launch") st.bumpV -= 4; }
    st.hurt = ease(st.hurt, 0, 2.4, dt); st.tuck = ease(st.tuck, input.tuck || p.boost > 0 || p.burst > 0 ? 1 : 0, 5, dt); st.air = ease(st.air, p.air && p.airT > .12 ? 1 : 0, 8, dt);
    st.lean = ease(st.lean, cl(p.vu / 11, -1, 1), 9, dt); st.yaw = ease(st.yaw, -turn * (slide * 1.02 + .10) - p.vu * .012 - (p.rail ? 1.15 : 0), 10, dt);
    st.rest = ease(st.rest, p.done && p.v < 7 ? 1 : 0, 2.2, dt); const rs = st.rest * st.rest * (3 - 2 * st.rest);
    const c = lerp(cl(.30 * Math.abs(st.plant) + .32 + .42 * st.tuck + .34 * slide * Math.abs(turn) + .10 * slide + .20 * st.air + .30 * rush * (1 - st.tuck) + .10 * kickUp + st.bump + Math.sin(t * 7) * .008, .16, .96), .14 + Math.sin(t * 1.7) * .012, rs), jit = Math.sin(t * 47) * .004 * p.v / 40 * (1 + rush);
    // 땅 짚기: 미끄러지며 돌거나 한쪽으로 끝까지 꺾은 채 버티면 안쪽 손이 땅에 닿는다. plant의 부호는 도는 쪽(+ 오른쪽)
    st.held = Math.abs(turn) > .8 && !p.air && !p.wall ? st.held + dt : 0; const dig = !p.air && !p.done && p.v > 9 && ((slide > .4 && Math.abs(turn) > .35) || st.held > .12);
    st.plant = ease(st.plant, dig ? Math.sign(turn) : 0, dig ? 9 : 6, dt); const pl = Math.abs(st.plant), sg = Math.sign(st.plant) || 1;
    // 길에 맞춰 세운다
    const k = slopeX(p.s), f = V(k, p.air ? lerp(slopeY(p.s), .05, st.air * .5) : slopeY(p.s) + (p.onRamp ? .32 : 0), -1).normalize(), x = V().crossVectors(f, up).normalize(), y = V().crossVectors(x, f); st.bank = ease(st.bank, p.wall * Math.asin(p.out / BOWL), 16, dt); if (Math.abs(st.bank) > 1e-3) { x.applyAxisAngle(f, -st.bank); y.applyAxisAngle(f, -st.bank); }   // 벽을 타면 벽에 수직으로 선다
   
    root.quaternion.setFromRotationMatrix(m4.makeBasis(x, y, f.clone().negate())); root.position.set(...at(p.s, p.u, p.h + .01)); pos.copy(root.position);
    const lean = st.lean * (.22 + .30 * slide) * (1 - .45 * pl) + st.plant * .12; roll.rotation.z = -lean + Math.sin(t * 31) * .10 * st.hurt; yaw.rotation.y = st.yaw + p.spin * -1; yaw.rotation.x = .13 * kickUp * (1 - st.air); yaw.position.y = .05 * kickUp * (1 - st.air);   // 앞머리가 들리며 튀어 나간다
    board.position.y = jit; board.rotation.x = p.air ? -.10 * st.air : 0; board.rotation.z = -st.lean * .10;

    const cs = Math.cos(st.yaw), sn = Math.sin(st.yaw), fwd = V(sn, 0, -cs), side = V(cs, 0, sn);      // 보드 틀에서 본 진행 방향과 오른쪽
    const aL = V(-.07, .235 + jit, -.27), aR = V(-.07, .235 + jit, .27), inn = side.clone().multiplyScalar(st.lean * (.10 + .20 * slide) * (1 - pl) + st.plant * .40), add = (o, ...vs) => { const q = o.clone(); for (const [v, k] of vs) q.addScaledVector(v, k); return q; };
    const tk = 1 - (1 - st.tuck) * (1 - rush);
    // 엉덩이는 발 위에 두고, 가슴은 진행 방향으로 연다
    const pel = add(V(-.03 - .08 * c, 1.065 - .47 * c, .02), [inn, 1], [fwd, .05 * (1 - rs) - .11 * surge + .05 * rush]), dir1 = add(V(.05 + .16 * c, 1, 0), [fwd, (.08 + .26 * tk) * (1 - rs) - .10 * surge], [side, st.plant * .55]).normalize(), wa = add(pel, [dir1, .18]);
    const dir2 = add(V(.07 + .28 * c, 1, 0), [fwd, (.12 + .74 * tk) * (1 - rs) - .16 * surge], [side, -st.lean * .22 * (1 - slide) * (1 - pl) + st.plant * .95]).normalize(), neck = add(wa, [dir2, .37]);
    const tw = lerp(.80 + .20 * slide, .45, rs), face = add(V(Math.cos(tw), 0, 0), [fwd, Math.sin(tw)]).normalize(), left = V().crossVectors(up, face).normalize();
    const facB = add(face, [dir2, -face.dot(dir2)]).normalize(); left.addScaledVector(dir2, -left.dot(dir2)).normalize();
    bone("pelvis", pel, wa, add(V(1, 0, 0), [fwd, .30])); bone("chest", wa, neck, facB);
    const look = fwd.clone().addScaledVector(side, turn * .35 + .10).addScaledVector(up, .55 * rs).normalize(), hd = V(0, 1, 0).addScaledVector(look, .20 - .28 * rs).addScaledVector(dir2, .15).normalize(); bone("head", neck, neck.clone().addScaledVector(hd, .29), look);
    const hipA = V(0, 0, -1).multiplyScalar(.10), hp = pel.clone();
    limb("thighL", "shinL", hp.clone().add(hipA), aL, .4219, .412, V(1, .1, -.22), V(1, 0, -.25)); limb("thighR", "shinR", hp.clone().sub(hipA), aR, .4219, .412, V(1, .1, .08), V(1, 0, .1));
    bone("footL", aL, aL.clone().add(V(.135, -.06, -.10)), up); bone("footR", aR, aR.clone().add(V(.168, -.06, .03)), up);
    // 손: 늘어뜨려 균형을 잡는다 → 빠르면 등 뒤로 모은다 → 미끄러질 때 안쪽 손이 땅을 스친다
    const sL = add(neck, [dir2, -.07], [left, SH]), sR = add(neck, [dir2, -.07], [left, -SH]), sway = Math.sin(t * 2.6) * .015, bal = Math.abs(st.lean) * (1 - slide);
    const tL = add(sL, [left, lerp(.15, .04, rs) + .16 * bal], [face, .10], [up, lerp(-.43, -.505, rs) + .16 * bal + sway]), tR = add(sR, [left, -lerp(.17, .04, rs) - .16 * bal], [face, .05], [up, lerp(-.43, -.505, rs) + .16 * bal - sway]);
    const bk = add(wa, [face, -.19], [up, .02]); tL.lerp(add(bk, [left, .05]), st.tuck * .92 * (1 - st.air)); tR.lerp(add(bk, [left, -.05], [up, -.04]), st.tuck * .92 * (1 - st.air));
    const sweep = rush * (1 - st.air), shiver = Math.sin(t * 39) * .008 * rush; tL.lerp(add(sL, [fwd, -.40], [left, .20], [up, -.16 + shiver]), sweep); tR.lerp(add(sR, [fwd, -.40], [left, -.20], [up, -.16 - shiver]), sweep);   // 번개: 두 팔을 뒤로 젖혀 바람을 가른다
    // 아래로 내려온 어깨 쪽 손이 짚는다(오른쪽으로 돌면 뒷손, 왼쪽이면 앞손). 짚는 손은 실제 길 위의 한 점으로, 바깥 손은 위로 뻗어 균형을 잡는다
    const inner = sg > 0 ? tR : tL, outer = sg > 0 ? tL : tR, sIn = sg > 0 ? sR : sL, sOut = sg > 0 ? sL : sR, o = sg > 0 ? 1 : -1;
    yaw.updateMatrix(); roll.updateMatrix(); const flat = m4.multiplyMatrices(roll.matrix, yaw.matrix), g = sIn.clone().applyMatrix4(flat); g.x += sg * .16; g.y = .075; g.z -= .06; g.applyMatrix4(flat.clone().invert());
    inner.lerp(g, pl); outer.lerp(add(sOut, [left, .30 * o], [up, .30]), pl);
    tR.lerp(add(sR, [left, -.36], [up, -.20]), st.air); tL.lerp(add(sL, [left, .36], [up, -.16]), st.air);
    const q = 1 - Math.exp(-13 * dt); hL.lerp(tL, q); hR.lerp(tR, q);
    const wL = limb("upperArmL", "foreArmL", sL, hL, .2793, .2581, add(V(0, -.35, 0), [face, -1], [left, .45]), facB), wR = limb("upperArmR", "foreArmR", sR, hR, .2793, .2581, add(V(0, -.35, 0), [face, -1], [left, -.45]), facB);
    const palm = add(V(0, -.10, 0), [side, sg * .55], [fwd, -.6]).normalize(), ha = (n, s, w, k) => { const e = w.clone().sub(s).normalize().multiplyScalar(.15).add(V(0, -.03, 0)).lerp(palm.clone().multiplyScalar(.15), k); bone(n, w, w.clone().add(e), facB); }; ha("handL", sL, wL, sg < 0 ? pl : 0); ha("handR", sR, wR, sg > 0 ? pl : 0);   // 짚은 손바닥은 뒤로 눕는다
    for (const w of wheels) w.rotation.x -= p.v * dt / .067;

    // 목도리 자락: 바람은 속도의 제곱으로 세지고, 몸통 안으로 파고들지 않는다
    wrap.position.copy(add(neck, [hd, .035])); wrap.quaternion.setFromUnitVectors(up, add(hd, [dir2, .6]).normalize()); root.updateMatrixWorld(true);
    const loc = (o) => root.worldToLocal(yaw.localToWorld(o.clone())), nk = loc(neck), pv = loc(pel), ax = nk.clone().sub(pv), n = Math.max(1, Math.round(dt * 120)), h = dt / n, wind = p.v * p.v * .028, d = V(), foot = V();
    for (const T2 of tails) {
      for (let z = 0; z < n; z++) for (let i = 0; i < T2.n; i++) { const o = T2.p[i], w = T2.v[i]; if (i === 0) { o.set(nk.x + T2.off, nk.y + .02, nk.z + .10); continue; }
        const f = i / T2.n, ph = t * 8.5 - i * .8 + T2.off * 40; w.x += (Math.sin(ph) * wind * .22 * f - p.vu * .7 + p.wind * 3 - w.x * 4.5) * h; w.y += (-9.8 + Math.sin(ph * .73) * wind * .20 * f - (p.air ? p.vh * .5 : 0) - w.y * 4.5) * h; w.z += (wind - w.z * 4.5) * h; o.addScaledVector(w, h);
        d.copy(o).sub(pv); const k = cl(d.dot(ax) / ax.lengthSq(), 0, 1); foot.copy(pv).addScaledVector(ax, k); d.copy(o).sub(foot); const ln = d.length(), R = .20 - .05 * k; if (ln < R) { d.multiplyScalar(1 / (ln || 1)); o.copy(foot).addScaledVector(d, R); w.addScaledVector(d, -Math.min(0, w.dot(d))); }
        d.copy(o).sub(T2.p[i - 1]); const l = d.length() || 1; o.copy(T2.p[i - 1]).addScaledVector(d, SEG / l); if (l > SEG) w.addScaledVector(d, -Math.max(0, w.dot(d)) / (l * l)); }
      const arr = T2.g.attributes.position.array; for (let i = 0; i < T2.n; i++) { const o = T2.p[i], wd = .058 + .012 * i / T2.n, r = Math.sin(t * 3.1 - i * .55 + T2.off * 30) * .30 * Math.min(1, wind / 25), x = Math.cos(r) * wd, y = Math.sin(r) * wd; arr.set([o.x - x, o.y - y, o.z, o.x, o.y, o.z + .012, o.x + x, o.y + y, o.z], i * 9); } T2.g.attributes.position.needsUpdate = true;
    }
    board.updateMatrixWorld(true); api.wheelWorld[0].set(0, .02, .42).applyMatrix4(board.matrixWorld); api.wheelWorld[1].set(0, .02, -.42).applyMatrix4(board.matrixWorld); yaw.localToWorld(api.handWorld[0].copy(wL)); yaw.localToWorld(api.handWorld[1].copy(wR));
    U.uPl.value.copy(root.position); U.uFwd.value.copy(f); U.uBlink.value = p.hurt > 0 ? .10 * (.5 + .5 * Math.sin(t * 22)) : 0;
  };
  return api;
}
