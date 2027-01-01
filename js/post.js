// 화면 마감: 소실점 번짐(주인공은 또렷하게) → 빛 번짐 → 색 정리
import * as T from "three";
import { U } from "./world.js";
export function buildPost(r, tri) {
  const cam = new T.Camera(), scene = new T.Scene(), quad = new T.Mesh(tri, null); quad.frustumCulled = false; scene.add(quad);
  const rt = (o = {}) => new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, depthBuffer: false, ...o });
  const env = new T.WebGLRenderTarget(256, 128, { type: T.HalfFloatType, depthBuffer: false, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, wrapS: T.RepeatWrapping }); U.uEnv.value = env.texture;
  const MS = { depthBuffer: true, samples: 4, resolveDepthBuffer: false }, world = rt(MS), mix = rt(MS), down = Array.from({ length: 6 }, () => rt()), up = Array.from({ length: 5 }, () => rt());
  const VS = `varying vec2 v;void main(){v=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}`, M = (fs, u) => new T.ShaderMaterial({ vertexShader: VS, fragmentShader: `varying vec2 v;uniform sampler2D a,b;uniform vec2 px;${fs}`, uniforms: { a: { value: null }, b: { value: null }, px: { value: new T.Vector2() }, ...u }, depthTest: false, depthWrite: false });
  const blur = M(`uniform vec2 vp;uniform float k,z,t;float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
    void main(){vec2 d=v-vp;float r=length(d*vec2(px.y/px.x,1.));float w=k*smoothstep(.06,.75,r)+z;vec3 c=vec3(0.);float s=0.,j=h(gl_FragCoord.xy+t);for(int i=0;i<9;i++){float f=(float(i)+j)/9.;float g=1.-f*.55;c+=texture2D(a,v-d*w*f).rgb*g;s+=g;}c/=s;if(!(c.r+c.g+c.b<1e4))c=vec3(0.);gl_FragColor=vec4(c,1.);}`, { vp: { value: new T.Vector2(.5, .5) }, k: { value: 0 }, z: { value: 0 }, t: { value: 0 } });
  const dn = M(`uniform float first;vec3 g(vec2 o){vec3 c=min(texture2D(a,v+o*px).rgb,vec3(12.));if(first>.5){float l=max(c.r,max(c.g,c.b));c*=smoothstep(.75,2.,l);}return c;}void main(){vec3 c=g(vec2(0))*.125+(g(vec2(-1,-1))+g(vec2(1,-1))+g(vec2(-1,1))+g(vec2(1,1)))*.125+(g(vec2(-2,0))+g(vec2(2,0))+g(vec2(0,2))+g(vec2(0,-2)))*.0625+(g(vec2(-2,-2))+g(vec2(2,-2))+g(vec2(-2,2))+g(vec2(2,2)))*.03125;gl_FragColor=vec4(c,1.);}`, { first: { value: 0 } });
  const upm = M(`void main(){vec3 c=texture2D(a,v).rgb*4.;c+=(texture2D(a,v+vec2(px.x,0)).rgb+texture2D(a,v-vec2(px.x,0)).rgb+texture2D(a,v+vec2(0,px.y)).rgb+texture2D(a,v-vec2(0,px.y)).rgb)*2.;c+=texture2D(a,v+px).rgb+texture2D(a,v-px).rgb+texture2D(a,v+vec2(px.x,-px.y)).rgb+texture2D(a,v+vec2(-px.x,px.y)).rgb;gl_FragColor=vec4(c/16.*.85+texture2D(b,v).rgb,1.);}`);
  const fin = M(`uniform sampler2D c2;uniform float t,ca,flash,leak,fade,asp,soft,grain,aa,toy;uniform vec3 tint;
    float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
    // 계단진 가장자리를 그 결을 따라 고른다. 아주 밝은 점 하나가 이웃을 물들이지 않게 눌러서 섞고 되편다
    vec3 T(vec2 p){vec3 c=texture2D(a,p).rgb;return c/(1.+max(c.r,max(c.g,c.b)));}float Y(vec3 c){return dot(c,vec3(.3,.6,.1));}
    vec3 even(vec2 p){float m=Y(T(p)),q=Y(T(p-px)),w=Y(T(p+px)),e=Y(T(p+vec2(px.x,-px.y))),f=Y(T(p+vec2(-px.x,px.y))),lo=min(m,min(min(q,w),min(e,f))),hi=max(m,max(max(q,w),max(e,f)));
     vec2 g=vec2(f+w-q-e,q+f-e-w);g=clamp(g/(min(abs(g.x),abs(g.y))+max((q+w+e+f)*.03,.008)),-6.,6.)*px;vec3 A=.5*(T(p-g/6.)+T(p+g/6.)),B=A*.5+.25*(T(p-g*.5)+T(p+g*.5));float y=Y(B);A=y<lo||y>hi?A:B;return A/max(1.-max(A.r,max(A.g,A.b)),1e-3);}
    void main(){vec2 d=v-.5;float r=dot(d,d);vec2 o=d*r*ca;vec3 c=vec3(texture2D(a,v+o).r,texture2D(a,v).g,texture2D(a,v-o).b);if(aa>.5)c+=even(v)-texture2D(a,v).rgb;c=max(c,0.);vec3 bl=texture2D(b,v).rgb;c=mix(c,c/(1.+.30*max(0.,max(c.r,max(c.g,c.b))-.45)),soft);c+=bl*mix(.21,.075,soft);
     vec3 s=vec3(0.);for(int i=-6;i<=6;i++){float f=float(i);s+=texture2D(c2,v+vec2(f*.022,0.)).rgb*exp(-f*f*.07);}c+=s*mix(.009,.0025,soft)*vec3(.6,.9,1.25);
     float L=v.x*.8+v.y*.6;vec3 rb=vec3(exp(-pow((L-1.12)*9.,2.)),exp(-pow((L-1.17)*10.,2.))*.6,exp(-pow((L-1.25)*8.,2.)))*vec3(1.,.55,1.);c+=(rb*.55+vec3(1.,.25,.05)*exp(-pow((v.x)*4.,2.))*(1.-v.y)*.22)*leak*(.75+.25*sin(t*1.7));
     c=mix(c,tint*1.2+.55,flash);float lum=dot(c,vec3(.25,.6,.15));c=max(vec3(0.),mix(vec3(lum),c,1.24+.30*toy));
     c=1.-exp(-c*1.42);c=mix(c,c*c*(3.-2.*c),.72+.14*toy);                      // 중간은 진하게, 밝은 곳은 하얗게 탄다
     c+=vec3(.004,.007,.026)*(1.-lum)*step(lum,1.);c*=1.-r*.85;c=pow(max(c,0.),vec3(1./2.2));c+=(h(gl_FragCoord.xy+fract(t)*61.)-.5)*grain;gl_FragColor=vec4(c*fade,1.);}`,
    { c2: { value: null }, t: { value: 0 }, ca: { value: 0 }, flash: { value: 0 }, leak: { value: 0 }, fade: { value: 1 }, asp: { value: 1 }, soft: { value: 0 }, grain: { value: .032 }, aa: { value: 0 }, toy: { value: 0 }, tint: { value: new T.Vector3(1, 1, 1) } });
  // 번진 세상을 fx 장면의 첫 물건으로 깔아, 여러 겹으로 뜬 화면을 두 번 펴지 않는다
  Object.assign(blur, { depthTest: false, depthWrite: false }); const back = new T.Mesh(tri, blur); back.frustumCulled = false; back.renderOrder = -1; back.visible = false;
  let W = 0, H = 0; const go = (m, target) => { quad.material = m; r.setRenderTarget(target); r.render(scene, cam); };
  return { target: world, fin: fin.uniforms, blur: blur.uniforms,
    size(w, h) { W = w; H = h; world.setSize(w, h); mix.setSize(w, h); down.forEach((d, i) => d.setSize(Math.max(2, w >> (i + 1)), Math.max(2, h >> (i + 1)))); up.forEach((d, i) => d.setSize(Math.max(2, w >> (i + 1)), Math.max(2, h >> (i + 1)))); },
    draw(envMat, worldScene, fxScene, camera) {
      go(envMat, env); r.setRenderTarget(world); r.clear(); r.render(worldScene, camera);
      blur.uniforms.a.value = world.texture; blur.uniforms.px.value.set(1 / W, 1 / H); if (!back.parent) fxScene.add(back); back.visible = true; r.setRenderTarget(mix); r.clear(); r.render(fxScene, camera); back.visible = false;
      let src = mix; down.forEach((d, i) => { dn.uniforms.a.value = src.texture; dn.uniforms.px.value.set(1 / src.width, 1 / src.height); dn.uniforms.first.value = i ? 0 : 1; go(dn, d); src = d; });
      for (let i = 4; i >= 0; i--) { upm.uniforms.a.value = src.texture; upm.uniforms.b.value = down[i].texture; upm.uniforms.px.value.set(1 / src.width, 1 / src.height); go(upm, up[i]); src = up[i]; }
      fin.uniforms.px.value.set(1 / W, 1 / H); fin.uniforms.a.value = mix.texture; fin.uniforms.b.value = up[0].texture; fin.uniforms.c2.value = down[3].texture; go(fin, null);
    } };
}
