// 달토끼의 하늘 여섯과, 하늘에서 하늘로 넘어가는 모양. 까닭은 design.md의 기획표에 있다
import { AIR } from "./windsky.js";
export const HIDES = AIR + `
/** 무지개 산: 공기가 옅은 높은 데의 짙은 파랑 */
vec3 hA(vec3 d,float az){vec2 q=vec2(az-uLook.z,d.y);vec3 c=mix(vec3(.52,.72,.88),vec3(.12,.36,.76),smoothstep(-.02,.30,q.y));c=mix(c,vec3(.016,.085,.36),smoothstep(.18,.90,q.y));c=mix(c,vec3(1.02,1.02,1.),comb(d,.8)*.55);vec4 k=puff(d,.60,vec3(1.04,1.02,.98),vec3(.48,.60,.78));return mix(c,k.rgb,k.a*.9);}
/** 붉은 골짜기: 뭉게구름이 골짜기를 넘어간다 */
vec3 hB(vec3 d,float az){vec2 q=vec2(az-uLook.z,d.y);vec3 c=mix(vec3(.72,.80,.84),vec3(.22,.50,.78),smoothstep(-.02,.32,q.y));c=mix(c,vec3(.05,.20,.54),smoothstep(.22,.95,q.y));vec4 k=puff(d,.47,vec3(1.08,1.02,.94),vec3(.50,.52,.62));return mix(c,k.rgb,k.a*.95);}
/** 밤색 비탈: 늦은 오후의 금빛이, 달이 다가오는 만큼 저물어 밤이 된다 */
vec3 hCd(vec3 d,float az){vec2 q=vec2(az-uLook.z,d.y),e=q-vec2(.46,.30);vec3 c=mix(vec3(1.02,.76,.44),vec3(.70,.66,.60),smoothstep(-.02,.34,q.y));c=mix(c,vec3(.17,.30,.50),smoothstep(.22,.95,q.y));float r=length(e);c+=vec3(1.,.68,.30)*(.44*exp(-r*3.2)+.9*exp(-r*r*900.));return mix(c,vec3(1.10,.90,.66),comb(d,1.)*.75);}
vec3 hCn(vec3 d,float az){vec2 q=vec2(az-uLook.z,d.y);vec3 c=mix(vec3(.17,.14,.24),vec3(.045,.070,.19),smoothstep(-.02,.30,q.y));c=mix(c,vec3(.007,.015,.058),smoothstep(.22,.95,q.y));c+=vec3(1.,.42,.16)*.15*exp(-max(0.,q.y)*8.);c+=stars(d,60.,.11,.13)+stars(d,120.,.12,.16)*.45;return mix(c,vec3(.17,.20,.36),comb(d,1.)*.50);}
vec3 hC(vec3 d,float az){float k=smoothstep(2.31,2.70,uDay);if(k<=0.)return hCd(d,az);if(k>=1.)return hCn(d,az);return mix(hCd(d,az),hCn(d,az),k)+vec3(1.,.36,.12)*k*(1.-k)*1.6*exp(-max(0.,d.y)*6.);}
/** 구름바다: 발밑이 희고 머리 위가 맑다 */
vec3 hD(vec3 d,float az){vec2 q=vec2(az-uLook.z,d.y);vec3 c=mix(vec3(.62,.78,.92),vec3(.26,.54,.86),smoothstep(-.02,.30,q.y));c=mix(c,vec3(.06,.24,.62),smoothstep(.24,.95,q.y));return mix(c,vec3(1.04,1.03,1.01),comb(d,1.3)*.45);}
/** 눈 덮인 밤. 달은 hide.js가 띄운다 */
vec3 hE(vec3 d,float az){vec2 q=vec2(az-uLook.z,d.y);vec3 c=mix(vec3(.050,.095,.19),vec3(.014,.030,.095),smoothstep(-.02,.36,q.y));c=mix(c,vec3(.005,.010,.038),smoothstep(.3,1.,q.y));float x=q.x*.80+q.y*.55-.18,b=exp(-x*x*16.),n=cf(vec2(x*7.,q.y*3.-q.x*3.));c+=mix(vec3(.10,.14,.34),vec3(.50,.36,.42),n)*b*pow(n,2.)*.75;return c+stars(d,60.,.11,.13)*.95+stars(d,120.,.10+.25*b,.16)*(.35+.8*b);}
/** 돌기둥: 토끼를 태운 달이 떨어질 때까지 밤이고, 떨어지는 그 순간 낮으로 바뀐다 */
vec3 hF(vec3 d,float az){float up=smoothstep(5.521,5.688,uDay);vec2 q=vec2(az-uLook.z,d.y),e=q-vec2(-.10,mix(-.10,.150,up));float r=length(e);vec3 c=mix(mix(vec3(.13,.12,.25),vec3(.98,.88,.74),up),mix(vec3(.050,.062,.18),vec3(.50,.68,.86),up),smoothstep(-.02,.22,q.y));c=mix(c,mix(vec3(.010,.016,.062),vec3(.12,.34,.70),up),smoothstep(.16,.70,q.y));c+=vec3(1.,.58,.26)*(.46*up)*exp(-r*3.)+(stars(d,60.,.11,.13)+stars(d,120.,.12,.16)*.45)*(1.-smoothstep(.0,.5,up));c=mix(c,vec3(1.3,1.02,.70),smoothstep(.050,.045,r));return mix(c,mix(vec3(.17,.17,.33),vec3(1.06,1.,.92),up),comb(d,.8)*.62);}
`;
/** 넘어가는 모양: 구름 그늘, 번지는 저녁빛, 차오르는 구름, 재채기 바람, 밝아 오는 지평선 */
export const SEEK = `vec3 seek(vec3 d,float az){int i=uSky.x,m=uSky.y;float v=0.;vec3 o=vec3(0.);if(uP>=1.)i=m;else if(uP>0.){vec2 q=vec2(mod(az-uLook.z+3.14159,6.28318)-3.14159,d.y);float s=uP*uP*(3.-2.*uP),k,W;
 if(m==1){k=s*5.-2.2+q.x-1.1*(cf(vec2(q.x*1.6+uP*2.,q.y*3.))-.45)-.5*q.y;W=5.;o=mix(vec3(.55,.60,.70),vec3(1.05,1.01,.96),clamp(.5+k*1.1+.5*cf(q*4.),0.,1.));}
 else if(m==2){k=s*3.4-.3-length((q-vec2(.46,.30))*vec2(.8,1.))-.25*vn(q*3.);W=2.4;o=vec3(1.08,.80,.48);}
 else if(m==3){k=s*2.1-.30-q.y-.42*(cf(vec2(q.x*2.2,q.y*2.6-uP*2.))-.45);W=16.;o=mix(vec3(.66,.76,.88),vec3(1.04,1.02,1.),clamp(.5+k*1.6+.4*vn(q*7.),0.,1.));}
 else if(m==4){float a=atan(q.y-.02,q.x);k=s*3.6-.25-length(q-vec2(0.,.02))*(1.+.35*vn(vec2(a*5.,1.)))-.35*vn(vec2(a*13.,length(q)*2.-uP*6.));W=4.;o=vec3(.84,.90,.97)*(.7+.4*vn(vec2(a*21.,length(q)*3.-uP*9.)));}
 else{k=s*1.7-.12-q.y-.10*vn(q*3.);W=7.;o=vec3(.16,.16,.34);}
 v=exp(-k*k*W)*smoothstep(0.,.10,uP)*smoothstep(1.,.88,uP);if(k>0.)i=m;}
 return mix(sky1(i,d,az),o,v);}
`;
