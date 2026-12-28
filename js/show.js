// 막마다 켜지는 볼거리: 유성, 모래, 비, 거품, 분수(줄기 입자)와 카드, 판자, 동전, 풍등, 펭귄(날아다니는 물체)
import * as T from "three";
import { ACT, at, rng, trackGLSL } from "./track.js";
import { STARS } from "./sky.js";
import { PROP_VS, U, add, lightGLSL, mat } from "./world.js";
export const FLOW_VS = `attribute vec4 i;uniform vec3 uOff,uVel,uBox,uCen;uniform vec4 uK;varying vec2 q;varying float f,vS,vR;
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
  // 꽃잎: 왼쪽 들판에서 일어난 바람 네 줄기가 길을 가로질러 오른쪽 하늘로 휘어 오른다. 꽃잎은 그 줄기를 따라서만 무리 지어 흐른다
  const PN = 320, pgeo = new T.InstancedBufferGeometry(); pgeo.index = quad.index; pgeo.setAttribute("position", quad.attributes.position); pgeo.setAttribute("i", new T.InstancedBufferAttribute(new Float32Array(PN * 4).map(() => rnd()), 4)); pgeo.instanceCount = PN; const pu = { uUp: { value: 0 } };
  const petals = new T.Mesh(pgeo, mat(trackGLSL + `attribute vec4 i;uniform float uT,uUp;uniform vec4 uPS;varying vec2 q;varying float vS,vR,vF;
    vec3 gust(float t,float g){float w=t*6.+g*2.3-uT*.9;return vec3(mix(-15.,19.,t)+1.6*sin(w*.7),.8+(5.+2.*sin(g*4.))*t*t+4.5*t+1.3*t*sin(w),9.*t+2.*cos(w*.6));}   // 옆, 높이, 앞
    vec3 spot(vec3 o,float g0){float s=uPS.x+1.+g0+o.z,k=slopeX(s),l=sqrt(1.+k*k);return vec3(roadX(s)+o.x/l,roadY(s)+max(o.y,.4),-s+o.x*k/l);}
    void main(){q=position.xy*2.;float g=floor(i.x*4.),g0=mod(g*12.-uPS.x*.22-uT*1.5,48.),y=i.y+.05*sin(i.y*18.85+g),t=fract(y+uT*(.17+.02*sin(g*3.))),r=i.z*i.z*mix(.4,1.9,t),an=i.w*50.+uT*.8;vec3 o=gust(t,g)+vec3(cos(an)*.6,sin(an),cos(an*1.3)*1.6)*r;
    vec3 p=spot(o,g0),Y=normalize(spot(o+gust(t+.02,g)-gust(t,g),g0)-p),S=normalize(cross(Y,vec3(0.,1.,0.))+1e-4),N=cross(S,Y);float a=uT*(2.+2.5*i.w)+i.y*40.;vec3 X=S*cos(a)+N*sin(a);Y=normalize(Y+N*.35*sin(a*.7));   // 바람 쪽으로 누워 팔랑인다
    float z=(.11+.11*i.w)*smoothstep(0.,8.,g0)*smoothstep(48.,36.,g0)*smoothstep(0.,.08,t)*smoothstep(1.,.80,t)*step(i.w*.97,uUp)*smoothstep(1.5,3.5,distance(p,cameraPosition));p+=(X*position.x+Y*position.y*1.7)*z*2.;vS=-p.z;vR=i.w;vF=abs(sin(a));gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    lightGLSL + `varying vec2 q;varying float vS,vR,vF;void main(){setW(vS);float w=1.-.45*q.y;if(q.x*q.x/(w*w*.55)+q.y*q.y>1.)discard;vec3 c=mix(vec3(1.,.55,.02),vec3(1.,.82,.20),vR)*(.75+.35*vF)*(env(vec3(0,1,0),6.)*1.1+P(4)*(.35+.55*vF)+.10);gl_FragColor=vec4(c,1.);}`, { side: T.DoubleSide, uniforms: { ...U, ...pu } })); petals.frustumCulled = false; petals.visible = false; scene.add(petals);
  // 별빛: 보는 사람의 등 뒤에서 하나둘 출발해, 화면 가장자리를 스치며 앞질러 저 멀리 하늘에 박힌다. 한 줄기의 머리와 꼬리는 조금 다른 때의 같은 길이라, 앞뒤(깊이)로 길게 뻗는다.
  // 처음 열둘은 강가의 별밤에 뜰 별이 된다. 때는 모두 uDay로 잰다
  const SN = 140, sg = new T.InstancedBufferGeometry(); sg.index = quad.index; sg.setAttribute("position", quad.attributes.position); sg.setAttribute("i", new T.InstancedBufferAttribute(new Float32Array(SN * 4).map(rnd), 4)); sg.instanceCount = SN;
  const sparks = new T.Mesh(sg, mat(trackGLSL + `attribute vec4 i;uniform float uT,uDay;uniform vec4 uLook;varying vec2 q;varying float vA,vL,vU;varying vec3 vC,vD;${STARS}
    const float FAR=560.;   // 진짜로 이만큼 멀어진다. 그래야 건물 뒤로도 숨고, 끝에서는 점이 된다
    float lands(){return gl_InstanceID<12?landAt(gl_InstanceID):.62+.255*pow(fract(float(gl_InstanceID)*.7548),.8);}
    float swim(float D){return clamp(1.-(lands()-D)/(.085+.035*i.w),0.,1.);}
    // 나온 쪽 하늘에 박힌다. 그래야 줄기끼리 엇갈리지 않고 한 곳으로 빨려들듯 모인다
    vec3 fly(float D){float h=swim(D),n=float(gl_InstanceID),a=(n*.618+.05*i.z)*6.2832,sw=sin(h*3.1416);const float MID=.52;
      vec2 s=vec2(cos(a)*.72,sin(a)*.24)*sqrt(.08+.92*i.y)+vec2(uLook.z,MID);if(gl_InstanceID<12){s=starAt(gl_InstanceID);a=atan((s.y-MID)*2.5,s.x-uLook.z);}
      vec3 X=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]),Y=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]),Z=vec3(viewMatrix[0][2],viewMatrix[1][2],viewMatrix[2][2]);
      vec2 e=vec2(cos(a),sin(a));vec3 S=(X*e.x*clamp(1.15/projectionMatrix[0][0],.32,1.)+Y*e.y*.8)*(2.6+5.*i.z)*(1.-h*h)+Z*7.*(1.-h);
      float y=clamp((s.y-.36+uLook.y)/1.08,-.9,.95),c=sqrt(1.-y*y);vec3 E=vec3(c*sin(s.x),y,-c*cos(s.x));
      float R=FAR*pow(h,2.4);vec3 p=cameraPosition+S+E*R+(X*-e.y+Y*e.x)*(.5*sw+.035*R*(1.-h));p.y=max(p.y,roadY(-p.z)+.35);return p;}
    void main(){q=position.xy*2.;float t=lands()-uDay,h=swim(uDay);vL=step(t,0.);vU=clamp(-t/.035,0.,1.);
      vec3 p0=fly(uDay),p1=fly(uDay-.022-.018*i.w),v=p0-cameraPosition;float D=length(v),D1=length(p1-cameraPosition);v/=D;
      float big=mix(.0110,.0340,i.w*i.w*i.w),w0=D*max(big*pow(5./max(D,5.),.50),.0042),w1=D1*big*pow(5./max(D1,5.),.50)*.55;
      vec3 v1=(p1-cameraPosition)/D1,r=cross(p0-p1,v);float l=length(r);r=l>1e-4?r/l:vec3(1.,0.,0.);vec3 d=cross(v,r),d1=cross(v1,r);
      vec3 p=q.y>0.?p0+d*w0+r*q.x*w0:p1-d1*w1+r*q.x*w1;if(vL>.5){float w=D*(.0105+.0120*i.y);p=p0+(d*q.y+r*q.x)*w;}
      // 등불의 호박빛이 바탕이고, 드물게 밤하늘의 푸른빛이 섞인다. 번지는 테두리는 장밋빛이나 보랏빛
      float n=floor(i.w*61.7),m=mod(n,7.);vC=m<3.?vec3(1.,.58,.20):m<5.?vec3(1.,.78,.44):m<6.?vec3(1.,.42,.24):vec3(.50,.72,1.);vD=m<3.?vec3(.95,.20,.26):m<5.?vec3(.90,.30,.42):m<6.?vec3(.62,.16,.60):vec3(.26,.24,.95);
      vA=step(.001,h)*(gl_InstanceID<12?1.-vL:mix(1.,(.60+.40*sin(uT*(2.+3.*i.y)+i.x*40.))*(1.-smoothstep(.90,.97,uDay)),vL));gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    // 가운데는 하얗게 타고, 바깥으로 갈수록 제 빛깔에서 이웃 빛깔로 물감처럼 번진다. 닿는 순간에는 고리가 퍼지고 별이 남는다
    `uniform float uT;varying vec2 q;varying float vA,vL,vU;varying vec3 vC,vD;void main(){vec3 c;
      if(vL>.5){float r=length(q),f=1.-vU;c=mix(vC,vec3(1.),.7)*(1.1+2.2*f*f)*exp(-r*r*mix(90.,26.,f))+vC*(.30+.7*f)*exp(-r*r*14.)+vD*.16*exp(-r*r*5.)+mix(vC,vD,.4)*.9*f*exp(-pow((r-vU*.85)*11.,2.));c*=smoothstep(1.,.75,r);}
      else{float y=clamp(q.y*.5+.5,0.,1.),k=pow(y,1.6),x=abs(q.x),e=1.-smoothstep(.90,1.,y),z=x*x;c=(mix(vC,vec3(1.,.95,.82),.65)*1.0*exp(-z*42.)*k*k*k+vC*.62*exp(-z*(17.-7.*y))*k+vD*.40*exp(-z*4.6)*y)*e*smoothstep(1.,.70,x)*smoothstep(0.,.18,y);}
      gl_FragColor=vec4(c*vA,1.);}`, { ...add, side: T.DoubleSide })); sparks.frustumCulled = false; sparks.visible = false; scene.add(sparks);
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
    penguin: (a, s0, t, z) => { const d = wrap(a[0] * 90 + t * (3 + a[3] * 6), 90), c = t * (.5 + a[1] * .5) + a[2] * 6.3, side = a[1] < .5 ? -1 : 1, u = side * (4 + a[2] * 9) + Math.sin(c) * 4.5, h = 4.4 + a[3] * 8 + Math.sin(c * 1.4) * 1.6; if (U.uCave.value.z > 0 && s0 + d - 3 > U.uCave.value.x) return; put("penguin", s0 + d - 3, u, h, -Math.cos(c) * .7, z * (1.7 + a[2] * .9) * Math.min(1, (90 - d) / 12, (d + 1) / 6), Math.cos(c * 1.4) * .32, -Math.cos(c) * .8 + Math.max(0, Math.sin(t * .5 + a[0] * 20) - .92) * 78); },
  };
  let bolt = 0, wait = 2; const wd = new T.Vector3();
  return { update(p, act, local, dt, t) {
    const on = (k) => act.show.includes(k), z = Math.min(1, local / 40, Math.max(0, ACT + 30 - local) / 50); wd.x += p.wind * 7 * dt + dt * 2;
    for (const k in flows) { const f = flows[k], target = on(k) ? 1 : 0, w = f.u.uK.value; w.z += (target - w.z) * (1 - Math.exp(-2.5 * dt)); f.m.visible = w.z > .02; if (!f.m.visible) continue; const v = f.u.uVel.value.copy(f.vel); if (k === "dust") v.x = 6 + p.wind * 13; f.u.uOff.value.addScaledVector(v, dt); if (k === "dust" || k === "rain") v.z += p.v * .35; }
    pu.uUp.value += ((on("petal") ? Math.max(0, Math.min(1, act.soft ? 1 - local / 1600 : .03 + .97 * Math.max(0, (local - 30) / 430) ** 1.5)) : 0) - pu.uUp.value) * (1 - Math.exp(-1.5 * dt)); petals.visible = pu.uUp.value > .01;
    sparks.visible = on("spark") && U.uDay.value > .46 && U.uDay.value < .97;
    fu.uOn.value += ((on("fountain") ? z : 0) - fu.uOn.value) * (1 - Math.exp(-4 * dt)); jets.visible = fu.uOn.value > .02;
    for (const k in FLY) { kinds[k].count = 0; if (on(k)) for (let i = 0; i < FLY[k]; i++) fly[k](seeds[i], p.s, t, Math.max(.001, z), wd); kinds[k].instanceMatrix.needsUpdate = true; }
    // 번개: 두 번 깜박이고 사그라든다. 움직임 줄이기를 켜면 약하고 드물다
    let struck = false; if (on("plank") && (wait -= dt) < 0) { wait = (calm ? 7 : 2.2) + Math.random() * 3; bolt = calm ? .3 : 1; struck = true; } bolt *= Math.exp(-4.2 * dt); U.uBolt.value = bolt * (calm ? 1 : .55 + .45 * Math.sign(Math.sin(bolt * 14))); return struck;
  } };
}
