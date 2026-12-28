// 길 위의 달릴 거리의 모양: 가파른 점프대, 낮고 넓은 점프대, 튕기는 굴림대, 난간, 가속 발판, 미끄러운 물. 놓이는 자리와 힘은 track.js의 tricks와 play.js가 정한다
import * as T from "three";
import { slopeY, stretch, trackGLSL } from "./track.js";
import { lightGLSL, mat } from "./world.js";
import { box, pipe, weld } from "./parts.js";
/** 소품 재질(world.js의 PROP)의 꼭짓점 색: 빨강 첫째 네온, 초록 둘째 네온, 둘 다 셋째 네온, 파랑 바탕의 밝기 */
const mask = (parts) => { const g = weld(parts), a = g.attributes.paint, c = new Float32Array(a.count * 3); for (let i = 0; i < a.count; i++) c.set([a.getX(i), a.getY(i), a.getZ(i)], i * 3); g.deleteAttribute("paint"); g.setAttribute("color", new T.BufferAttribute(c, 3)); return g; };
const tilt = (s) => Math.atan(slopeY(s) / stretch(s));
const A = [1, 0, .5], B = [0, 1, .5], BODY = [0, 0, .7];
export function buildTricks(world) {
  const { kinds, inst, put } = world, wear = (n, g, k, m) => { kinds[n] = inst(g, k, m); world.worn.push(n); };
  // 점프대 둘은 있던 것의 비례와 네온 빛을 바꾼 것이다
  const slope = (n, sx, sy, f) => { const g = kinds.ramp.geometry.clone().scale(sx, sy, 1), c = g.attributes.color = g.attributes.color.clone(); for (let i = 0; i < c.count; i++) { const [r, q] = f(c.getX(i), c.getY(i)); c.setX(i, r); c.setY(i, q); } wear(n, g, 12); };
  slope("kick", .8, 1.6, (r, g) => [g, r]); slope("long", 1.28, .62, (r, g) => [Math.max(r, g), Math.max(r, g)]);
  { const q = [[pipe([-1.05, .42, 0], [1.05, .42, 0], .34), BODY]]; for (const s of [-1, 1]) q.push([new T.SphereGeometry(.34, 16, 10).scale(.7, 1, 1).translate(s * 1.05, .42, 0), BODY], [box(s * 1.12 - .06, s * 1.12 + .06, 0, .40, -.34, .34), [0, 0, .3]]); for (let i = 0; i < 7; i++) q.push([new T.TorusGeometry(.345, .035, 6, 22).rotateY(Math.PI / 2).translate(-.93 + i * .31, .42, 0), i % 2 ? A : B]); wear("bump", mask(q), 24); }
  const flat = (...p) => { const g = new T.BufferGeometry(), [a, b, c, d] = p.map(([x, z]) => [x, .05, z]); g.setAttribute("position", new T.Float32BufferAttribute([a, b, c, a, c, d].flat(), 3)); g.computeVertexNormals(); return g; };
  { const q = []; for (const z of [1.5, .3, -.9]) for (const s of [-1, 1]) q.push([flat([0, z - .9], [s * 1.25, z], [s * 1.25, z + .5], [0, z - .4]), B]); for (const s of [-1, 1]) q.push([flat([s * 1.40, 2.3], [s * 1.55, 2.3], [s * 1.55, -2.3], [s * 1.40, -2.3]), A], [box(s * 1.62 - .05, s * 1.62 + .05, 0, .62, -2.0, -1.9), B], [box(s * 1.62 - .05, s * 1.62 + .05, 0, .62, 1.9, 2.0), B]); wear("pad", mask(q), 16); }
  { const q = [[box(-.20, .20, .10, .50, -1.03, 1.03), BODY]]; for (const s of [-1, 1]) q.push([box(s * .20 - .05, s * .20 + .05, .46, .56, -1.03, 1.03), A], [box(s * .21 - .02, s * .21 + .02, .20, .26, -1.03, 1.03), B]); wear("rail", mask(q), 96); }   // 멀리서도 읽히게 가는 봉이 아니라 빛나는 턱으로 세운다
  { const q = [], y = (z) => .52 * (1 - z / 2.2) + .03, up = (...p) => { const g = new T.BufferGeometry(), [a, b, c, d] = p.map(([x, z, h = 0]) => [x, y(z) + h, z]); g.setAttribute("position", new T.Float32BufferAttribute([a, b, c, a, c, d].flat(), 3)); g.computeVertexNormals(); return g; }; q.push([up([-.55, 2.2], [.55, 2.2], [.22, 0], [-.22, 0]), BODY]); for (const s of [-1, 1]) q.push([up([s * .55, 2.2, .02], [s * .45, 2.2, .02], [s * .14, 0, .02], [s * .24, 0, .02]), A]); for (const z of [1.5, .7]) for (const s of [-1, 1]) q.push([up([0, z - .30, .02], [s * .26, z + .12, .02], [s * .26, z + .34, .02], [0, z - .08, .02]), B]); wear("railIn", mask(q), 8); }
  wear("slick", new T.PlaneGeometry(1, 1, 2, 14).rotateX(-Math.PI / 2), 16, mat(trackGLSL + `varying vec3 vP;varying vec2 q;varying float vK;void main(){vec4 w=modelMatrix*instanceMatrix*vec4(position,1.);float s=-w.z,k=slopeX(s);s+=(w.x-roadX(s))*k/(1.+k*k);w.y=roadY(s)+.05;vP=w.xyz;q=uv*2.-1.;vK=instanceMatrix[3].z;gl_Position=projectionMatrix*viewMatrix*w;}`,
    lightGLSL + `varying vec3 vP;varying vec2 q;varying float vK;void main(){setW(-vP.z);float a=atan(q.y,q.x),e=length(q)+.16*sin(a*3.+vK)+.09*sin(a*7.-vK*2.);if(e>.86)discard;vec3 v=normalize(cameraPosition-vP),n=normalize(vec3(vn(vP.xz*2.2+uT*.6)-.5,7.,vn(vP.xz*2.2-uT*.5+9.)-.5));vec3 c=env(reflect(-v,n),1.2)*(.35+.65*pow(1.-max(0.,dot(n,v)),2.))+boardLight(vP,n)*.10;vec3 k=P(3)/max(.25,max(P(3).x,max(P(3).y,P(3).z)))*.6+vec3(.10,.42,.55);c=c*.55+k*(smoothstep(.66,.76,e)*smoothstep(.86,.82,e)*2.2+.16+.7*exp(-abs(fract(e*2.2-uT*.45)-.5)*14.));gl_FragColor=vec4(fogged(c,vP,0.),1.);}`, { side: T.DoubleSide }));
  world.rolling = [];
  /** 매 순간 world.update가 부른다 */
  world.extra = (p, L, dt, salt) => {
    for (const e of p.ev) if (e.e === "roll") world.rolling.push({ o: e.o, v: p.v / .72, side: e.side, t: 0 });
    world.rolling = world.rolling.filter((q) => (q.t += dt) < 1.7); for (const { o, v, side, t } of world.rolling) put(salt ? world.dress(o) : "drum", o.s + v * 1.12 * t - 5 * t * t, o.u + side * 3.4 * t, .25 + 1.5 * Math.abs(Math.sin(t * 5)) * Math.exp(-t * 1.3), side * t * 3, Math.min(1, (1.7 - t) * 4), -t * 9);   // 차인 통이 통통 튀며 앞으로 굴러간다
    // 굽이가 큰 곳은 길이 늘어나 있으므로 바닥의 것도 그만큼 길게 깐다. 밟히는 길이(play.js)와 맞는다
    const see = (s, d = 0) => s + d > p.s - 8 && s < p.s + 320;
    for (const o of L.spots || []) if (see(o.s)) put(o.kind, o.s, o.u, 0, 0, o.kind === "slick" ? [3.4, 1, 8 * stretch(o.s)] : [1, 1, 1.25 * stretch(o.s)], tilt(o.s));
    for (const q of L.rails || []) if (see(q.s, q.len)) { put("railIn", q.s, q.u, 0, 0, 1, tilt(q.s)); for (let d = 1; d < q.len; d += 2) put("rail", q.s + d, q.u, 0, 0, [1, 1, stretch(q.s + d)], tilt(q.s + d)); }
  };
}
