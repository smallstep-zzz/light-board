// 바람의 들판의 하늘: 넓은 하늘 여섯과, 바람이 하늘을 갈아 치우는 다섯 가지. 까닭은 design.md의 기획표에 있다
/** 구름, 새털구름, 먼 땅. 달토끼의 하늘도 쓴다 */
export const AIR = `
uniform float uDay;const vec2 WM=vec2(0.,.27);
float cf(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*vn(p);p=mat2(1.62,1.21,-1.21,1.62)*p+vec2(1.3,7.1);a*=.5;}return s;}
/** 멀리까지 이어지는 뭉게구름 밭. 해 쪽이 밝고 배가 그늘진다 */
vec4 puff(vec3 d,float cover,vec3 lit,vec3 dark){if(d.y<.004)return vec4(0.);float y=d.y+.055;vec2 p=d.xz/y*.62+vec2(uT*.010,uT*.055);float w=.25*vn(p*.45+9.),n=cf(p)+w-.11,a=smoothstep(cover,cover+.13,n);if(a<=0.)return vec4(0.);float s=cf(p+vec2(-.16,.22))+w-.11,l=clamp(.62+2.6*(n-s)-1.1*(n-cover-.1),0.,1.);return vec4(mix(dark,lit,l),a*smoothstep(.004,.06,d.y));}
/** 갈기 같은 새털구름: 바람 쪽으로 길게 빗긴다 */
float comb(vec3 d,float k){float y=max(d.y,0.)+.10;vec2 p=d.xz/y;p.x+=.6*vn(p*.5);float a=vn(vec2(p.x*2.6*k,p.y*.32+uT*.03)),b=vn(vec2(p.x*9.*k+3.*a,p.y*.55+uT*.05)),c=vn(vec2(p.x*27.*k+5.*b,p.y*1.1));return smoothstep(.42,.95,a*.55+b*.35+c*.22)*smoothstep(.02,.20,d.y);}
/** 겹겹의 먼 땅. 멀수록 하늘빛에 잠긴다 */
vec3 far(vec3 c,vec2 q,vec3 hz,vec3 lo,vec3 hi,float H){for(int i=0;i<4;i++){float f=float(i),x=q.x*(2.1+f*1.3)+f*5.7,h=H*(1.-.21*f)*(.25+1.0*vn(vec2(x,f))+.28*vn(vec2(x*3.1,f+4.))+.06*vn(vec2(x*11.,f)))-.004*f,k=smoothstep(-.0012,.0012,h-q.y);if(k<=0.)continue;float sl=vn(vec2(x*2.3+q.y*30.,q.y*26.+f*3.)),t=.30+.20*f;c=mix(c,mix(hz,mix(lo,hi,sl),t),k);}return c;}
`;
export const WIND = AIR + `
/** 아침 초원 */
vec3 vA(vec3 d,float az){vec2 q=vec2(az-uLook.z,d.y);vec3 c=mix(vec3(.60,.76,.86),vec3(.23,.48,.80),smoothstep(0.,.30,q.y));c=mix(c,vec3(.065,.24,.62),smoothstep(.22,.95,q.y));vec4 k=puff(d,.50,vec3(1.02,1.,.96),vec3(.50,.60,.72));c=mix(c,k.rgb,k.a*.94);return far(c,q,vec3(.60,.74,.82),vec3(.10,.20,.055),vec3(.30,.36,.11),.095);}
/** 금빛 오후. 구름이 갈기처럼 날린다 */
vec3 vB(vec3 d,float az){vec2 q=vec2(az-uLook.z,d.y),e=q-vec2(-.42,.30);vec3 c=mix(vec3(.98,.80,.50),vec3(.60,.68,.70),smoothstep(0.,.34,q.y));c=mix(c,vec3(.13,.32,.60),smoothstep(.20,.95,q.y));float r=length(e);c+=vec3(1.,.72,.34)*(.42*exp(-r*3.4)+.9*exp(-r*r*900.));float w=comb(d,1.);c=mix(c,vec3(1.05,.95,.80),w*.80);return far(c,q,vec3(.95,.78,.50),vec3(.34,.21,.055),vec3(.62,.42,.13),.070);}
/** 구름 위의 고원. 지평선 아래도 구름이다 */
vec3 vC(vec3 d,float az){vec2 q=vec2(az-uLook.z,d.y);vec3 c=mix(vec3(.50,.72,.90),vec3(.10,.32,.74),smoothstep(0.,.32,q.y));c=mix(c,vec3(.018,.10,.40),smoothstep(.25,.95,q.y));
 for(int i=0;i<4;i++){float f=float(i),x=az*(1.5+.8*f)+f*4.1+uT*.006*(1.+f),H=(.21-.052*f)*(.15+1.25*pow(vn(vec2(x,f+2.)),1.6)),b=.055*abs(vn(vec2(x*5.,q.y*16.+f))-.5)+.030*vn(vec2(x*15.,q.y*46.))+.012*vn(vec2(x*41.,q.y*120.)),k=H+b-q.y-.035;float a=smoothstep(0.,.008+.004*(3.-f),k);if(a<=0.)continue;float li=clamp(.95-2.6*k/(H+.05)*.36+3.2*(b-.045),0.,1.);c=mix(c,mix(mix(vec3(.48,.62,.82),vec3(.70,.80,.90),.25*(3.-f)),vec3(1.04,1.02,.98),li),a*(.80+.06*f));}
 return c;}
/** 눈 벌판의 낮은 해. 햇무리와 양옆의 무리해 */
vec3 vD(vec3 d,float az){vec2 q=vec2(az-uLook.z,d.y),e=q-vec2(.10,.30);float r=length(e);vec3 c=mix(vec3(.80,.86,.92),vec3(.42,.62,.82),smoothstep(0.,.40,q.y));c=mix(c,vec3(.13,.32,.62),smoothstep(.30,.98,q.y));c+=vec3(1.,.90,.72)*(.30*exp(-r*3.)+1.1*exp(-r*r*1100.));
 float R=.37,h=(r-R)*30.;vec3 ring=vec3(exp(-h*h*1.4),exp(-(h-.55)*(h-.55)*1.4),exp(-(h-1.1)*(h-1.1)*1.1));c+=ring*vec3(.34,.27,.24)*(.55+.45*vn(q*6.+uT*.1));for(int i=0;i<2;i++){float s=i==0?-1.:1.;vec2 g=e-vec2(s*(R+.012),0.);g.x*=s;float m=exp(-g.y*g.y*300.)*exp(-g.x*g.x*(g.x>0.?260.:1500.));c+=m*mix(vec3(1.,.46,.16),vec3(.85,.92,1.),smoothstep(-.02,.035,g.x))*.95;}c+=vec3(1.,.95,.85)*.14*exp(-e.x*e.x*900.)*smoothstep(.34,.0,abs(e.y));
 c=mix(c,vec3(.95,.97,1.),comb(d,.8)*.40);return far(c,q,vec3(.80,.86,.92),vec3(.40,.52,.68),vec3(.88,.92,.97),.085);}
/** 밤의 들. 은하수가 달리는 쪽으로 흐른다 */
vec3 vE(vec3 d,float az){vec2 q=vec2(az-uLook.z,d.y);vec3 c=mix(vec3(.030,.085,.11),vec3(.010,.022,.070),smoothstep(0.,.45,q.y));c+=vec3(.05,.16,.11)*.55*exp(-pow((q.y-.09)*9.,2.))*(.6+.6*vn(vec2(q.x*3.+uT*.03,q.y*8.)));
 vec2 a=vec2(.34,.94),p=q-vec2(-.05,.10);float t=dot(p,a),x=dot(p,vec2(a.y,-a.x))+.05*sin(t*3.),w=.10+.10*t,b=exp(-x*x/(w*w));float n=cf(vec2(x*9.,t*3.2)),m=cf(vec2(x*17.+4.,t*7.));vec3 g=mix(vec3(.20,.26,.50),vec3(.95,.72,.55),exp(-x*x/(w*w*.12))*(.4+.9*n));c+=g*b*(.10+1.05*pow(n,2.2))*.85;c*=1.-.72*smoothstep(.46,.72,m)*exp(-x*x/(w*w*.22));
 c+=stars(d,60.,.10,.13)*.9+stars(d,120.,.10+.30*b,.16)*(.30+.9*b);float T=fract(uT*.11)*5.;if(T<1.){float k=floor(uT*.11);vec2 o=vec2(-.8+1.5*h1(k),.55+.35*h1(k+4.)),v=vec2(.55,-.22),z=q-o-v*T;float l=dot(z,normalize(v)),y=abs(dot(z,normalize(vec2(-v.y,v.x))));c+=vec3(.8,.92,1.)*smoothstep(.0025,.0,y)*smoothstep(-.22,0.,l)*step(l,0.)*sin(T*3.14159);}
 return far(c,q,vec3(.030,.085,.10),vec3(.004,.010,.016),vec3(.010,.022,.028),.060);}
/** 카마르그의 새벽. 해가 막을 따라 떠오른다 */
/* 지평선 아래는 하늘을 비추는 얕은 바다다 */vec3 vF(vec3 d,float az){float up=smoothstep(5.0,5.75,uDay),low=smoothstep(.001,-.001,d.y),y0=d.y;if(d.y<0.)d.y=-d.y*1.5+.05*(vn(vec2(az*24.,d.y*330.+uT*.6))-.5)*smoothstep(0.,-.03,d.y);vec2 q=vec2(az-uLook.z,d.y),e=q-vec2(.05,mix(-.05,.135,up));float r=length(e);vec3 c=mix(mix(vec3(.86,.40,.30),vec3(1.,.66,.34),up),mix(vec3(.62,.30,.40),vec3(.92,.56,.44),up),smoothstep(0.,.20,q.y));c=mix(c,mix(vec3(.20,.20,.44),vec3(.42,.44,.62),up),smoothstep(.14,.52,q.y));c=mix(c,mix(vec3(.040,.060,.20),vec3(.12,.21,.46),up),smoothstep(.45,1.,q.y));
 c+=vec3(1.,.56,.22)*(.20+.45*up)*exp(-r*3.2);float w=comb(d,.7);c=mix(c,mix(vec3(.95,.40,.34),vec3(1.12,.74,.48),smoothstep(.55,.0,q.y)*up),w*.72);c=mix(c,vec3(1.35,1.02,.62),smoothstep(.062,.057,r));
 c=mix(c,c*vec3(.60,.62,.74)+vec3(1.,.70,.40)*up*exp(-e.x*e.x*130.)*smoothstep(.50,.80,vn(vec2(az*60.,y0*420.+uT*1.5)))*.9,low);return far(c,vec2(q.x,abs(y0)*1.5+.0001),mix(vec3(.62,.32,.32),vec3(.80,.48,.34),up),vec3(.10,.065,.085),vec3(.16,.10,.10),.013);}
`;
/** 하늘에서 하늘로: 이음매를 바람이 싣고 온 것(금빛 먼지, 구름, 눈, 밤, 아침빛)이 덮는다 */
export const GUST = `vec3 gust(vec3 d,float az){int i=uSky.x,m=uSky.y;float v=0.;vec3 o=vec3(0.);if(uP>=1.)i=m;else if(uP>0.){vec2 q=vec2(mod(az-uLook.z+3.14159,6.28318)-3.14159,d.y);float s=uP*uP*(3.-2.*uP),k,W;
 if(m==1){k=s*4.6-1.9-q.x-1.1*vn(vec2(q.x*.8-uP*3.,q.y*13.))-.35*vn(vec2(q.x*2.-uP*6.,q.y*47.))+.6*q.y;W=2.2;o=vec3(1.02,.82,.50);}
 else if(m==2){k=s*2.3-.45-q.y-.42*(cf(vec2(q.x*2.2,q.y*2.6-uP*2.))-.45);W=16.;o=mix(vec3(.62,.74,.88),vec3(1.02,1.,.98),clamp(.5+k*1.6+vn(q*7.)*.4,0.,1.));}
 else if(m==3){k=s*5.-2.1+q.x-1.2*vn(vec2(q.x*.7+uP*4.,q.y*9.))-.4*vn(vec2(q.x*3.+uP*9.,q.y*39.));W=1.1;o=vec3(.86,.91,.97)*(.92+.12*vn(vec2(q.x*4.+uP*12.,q.y*60.)));}
 else if(m==4){k=s*1.75-1.05+q.y+.10*vn(q*3.);W=9.;o=vec3(.10,.13,.26);}
 else{k=s*3.3-.35-length((q-vec2(.05,-.02))*vec2(.62,1.25))-.10*vn(q*4.);W=5.;o=vec3(1.,.58,.36);}
 v=exp(-k*k*W)*smoothstep(0.,.10,uP)*smoothstep(1.,.88,uP);if(k>0.)i=m;}
 return mix(sky1(i,d,az),o,v);}
`;
