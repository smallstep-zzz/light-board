// 거울 사막의 혹등고래: 옆을 앞질러 간 뒤 크게 돌아 마주 보고 입을 벌린다. 몸은 헤엄치는 길(way)을 따라 휘고, 삼킨 뒤에는 같은 껍질이 배 속 굴이 된다
import * as T from "three";
import { trackGLSL } from "./track.js";
import { HOLE, LIPS } from "./acts.js";
import { mat } from "./world.js";
/** 몸 조각: 0 위턱과 등, 1 아래턱과 배, 2 수염, 3·4 가슴지느러미, 5·6 꼬리지느러미, 7 등지느러미. [번호, 둘레 칸, 길이 칸] */
const PARTS = [[0, 96, 200], [1, 96, 200], [2, 96, 10], [3, 28, 72], [4, 28, 72], [5, 28, 40], [6, 28, 40], [7, 20, 16]];
/** uWhale = [입술의 s, 벌린 정도, 몸길이, 배 속이 뚫렸나], uSwim = [남은 길, 몸짓] */
export function buildWhale(LIGHTS) {
  const a = [], idx = []; for (const [part, W, H] of PARTS) { const o = a.length / 3; for (let j = 0; j <= H; j++) for (let i = 0; i <= W; i++) a.push(i / W * 2 - 1, part < 1.5 ? (j / H) ** 1.5 : j / H, part); for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const k = o + j * (W + 1) + i; idx.push(k, k + 1, k + W + 1, k + 1, k + W + 2, k + W + 1); } }
  const g = new T.BufferGeometry(); g.setAttribute("a", new T.Float32BufferAttribute(a, 3)); g.setAttribute("position", new T.Float32BufferAttribute(new Float32Array(a.length), 3)); g.setIndex(idx);
  const m = new T.Mesh(g, mat(trackGLSL + `attribute vec3 a;uniform vec4 uWhale;uniform vec2 uSwim;uniform float uT;varying vec3 vP,vA,vN;
    float sq(float x){return x*x;}
    vec3 way(float d){if(uWhale.w>.5)return vec3(uWhale.x+d,0.,0.);float a=clamp((d-64.)/45.,0.,3.14159),x=max(0.,d-205.4);return vec3(uWhale.x+min(d,64.)+45.*sin(a)-x,45.*(1.-cos(a))-min(x*.2,50.),13.*smoothstep(34.,214.,d));}
    // 고래의 헤엄은 위아래 물결이다: 머리는 거의 가만하고 꼬리로 갈수록 크게 젓는다
    vec3 lay(float d,float u,float y,float v){vec3 p=way(d),t=way(d+2.)-way(d-2.);vec2 q=normalize(t.xy);float s=p.x-q.y*u,x=p.y+q.x*u;y+=p.z+sin(uT*1.7-v*3.6)*(v*v*9.+.5)*smoothstep(0.,.25,uSwim.y);return vec3(roadX(s)+x,roadY(s)+y,-s);}
    // 머리의 혹: 가운데 한 줄, 입술을 따라 양쪽 두 줄
    float knob(float k,float q,float r,float o,float w){float f=(fract(q*27.+o)-.5)*3.5,b=(k-r)*w*1.45;return .46*exp(-(f*f+b*b)*2.6)*smoothstep(.012,.03,q)*smoothstep(.205,.17,q);}
    /** 몸통의 한 점 [옆, 높이, 앞뒤로 민 거리]. q는 입술에서 잰 거리라 몸이 굴로 바뀌어도 가까운 곳의 모양은 그대로다 */
    vec3 body(float x,float v,float low){float g=uWhale.y,w=uWhale.w,q=v*uWhale.z/95.,t=x*1.5708,k=abs(x),ct=cos(t),tail=smoothstep(.38,.965,v),shut=1.-g,cap=sqrt(clamp(q/.055,0.,1.));
      float wide=mix(9.8*(.42+.58*smoothstep(-.08,.33,q)),mix(12.,14.,smoothstep(0.,.5,q))*(1.-.10*exp(-q*9.)),g),line=shut*k*k*k*(1.3*exp(-sq((q-.075)/.055))-3.*exp(-sq((q-.215)/.050))),ds=-mix(8.,3.4,g)*ct*ct*exp(-q*6.),y;
      if(low<.5){float h=mix(9.2,2.1,smoothstep(.37,.02,q))*cap;h+=.5*exp(-x*x*110.)*smoothstep(.03,.08,q)*smoothstep(.17,.13,q)+.85*exp(-x*x*60.)*exp(-sq((q-.172)/.020));y=ct*h*shut+pow(ct+1e-4,mix(.62,1.,smoothstep(0.,.5,q)))*mix(8.2,14.,smoothstep(0.,.6,q))*g+g*(mix(3.4,0.,min(q*1.6,1.))+(1.-w)*5.2*pow(ct+1e-4,1.4)*exp(-sq((q-.125)/.062)));
        y+=(1.-w)*(knob(k,q,0.,0.,wide)*1.1+knob(k,q,.40,.5,wide)+knob(k,q,.80,.2,wide)+1.3*exp(-sq((v-.635)/.045))*exp(-x*x*30.));}
      else{float h=mix(9.,3.4,smoothstep(.30,.0,q))*cap+1.3*exp(-sq((q-.20)/.12));y=-ct*mix(h*mix(1.,.90,smoothstep(.3,.6,q)),mix(5.,12.,smoothstep(0.,.5,q)),g)+g*mix(4.6,.5,min(q*1.6,1.))*x*x;ds=mix(ds,2.5*k-2.,g);wide+=mix(.55*smoothstep(.0,.03,q)*smoothstep(.26,.18,q),.5,g);y-=(1.-w)*shut*knob(k,q,.86,.6,wide)*.8;}
      y+=line;float end=sqrt(max(0.,1.-smoothstep(.955,1.,v)));return vec3(sin(t)*wide*mix((1.-.885*pow(tail,.80))*end,1.,w),y*mix((1.-.765*pow(tail,.92))*end,1.,w),ds);}
    vec3 pos(vec3 a){float x=a.x,c=a.y,part=a.z,L=uWhale.z,side=mod(part,2.)>.5?-1.:1.,h=1.-uWhale.w;
      if(part<1.5){vec3 b=body(x,c,part);return lay(uSwim.x+c*L+b.z,b.x,b.y,c);}
      if(part<2.5){float v=1.1/L;vec3 b=body(x,v,0.);b.xy*=.945;b.x-=sin(x*1.5708)*c*.7;b.y-=c*(1.4+3.6*pow(abs(x),1.2))*(.35+.65*uWhale.y)*step(.05,uWhale.y);return lay(uSwim.x+v*L+b.z+.5+c*1.0,b.x,b.y,v);}
      float an=x*3.14159,cx=cos(an),th=sin(an),lead=.5-.5*cx,u,y,ds,v;
      // 가슴지느러미: 몸길이의 삼분의 일. 앞날이 울퉁불퉁하고 새의 날개처럼 천천히 젓는다
      if(part<4.5){float ch=mix(8.4,3.4,pow(c,.8))*sqrt(max(0.,1.-pow(c,7.))),b=.02+.30*sin(uT*.85-c*1.1)*(.35+.65*c),n=.55*pow(abs(sin(c*31.)),2.)*lead*(1.-c*.4);v=.30;u=side*(7.4+6.2*uWhale.y+cos(b)*30.*c);y=-4.2+13.*smoothstep(150.,20.,uSwim.x)-1.5*c+sin(b)*30.*c+th*(.95-.75*c)*sqrt(max(0.,1.-pow(c,9.)));ds=.255*95.+3.*c+12.*c*c+ch*.5*cx-n+th*0.;}
      else if(part<6.5){float ch=mix(9.5,.4,pow(c,.72)),tr=1.-lead;v=.955;u=side*c*16.5;ds=.915*95.+9.5*pow(c,1.25)+ch*tr-tr*3.4*exp(-c*8.)+.30*sin(c*70.)*tr*smoothstep(.05,.2,c);y=th*.55*(1.-c*.85)+c*c*3.2*cos(uT*1.7-3.44)*uSwim.y*1.3-cos(uT*1.7-3.44)*tr*ch*.16;}
      else{float ch=6.2*(1.-pow(c,.75))+.5;v=.655;vec3 b=body(0.,v,0.);u=th*.45*(1.-c*.8);y=b.y-.9+c*4.;ds=.625*95.+c*4.6+ch*.5*(cx+1.);}
      return lay(uSwim.x+ds*h,u*h,y*h,v);}
    void main(){vec3 p=pos(a);float e=.004;vec3 dx=a.x>.5?p-pos(a-vec3(e,0.,0.)):pos(a+vec3(e,0.,0.))-p,dy=a.y>.5?p-pos(a-vec3(0.,e,0.)):pos(a+vec3(0.,e,0.))-p,n=cross(dx,dy);if(a.z<1.5){vec3 q=lay(uSwim.x+a.y*uWhale.z,0.,0.,a.y);if(dot(n,p-q)<0.)n=-n;}
      vN=n/(length(n)+1e-7);vP=p;vA=a;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    LIGHTS + `varying vec3 vP,vA,vN;uniform vec4 uWhale;void main(){vec3 n=normalize(vN+1e-6),v=normalize(cameraPosition-vP);setW(-vP.z);cvK=1.;bool fin=vA.z>2.5,baleen=vA.z>1.5&&!fin,inside=vA.z<1.5&&dot(n,v)<0.;if(dot(n,v)<0.)n=-n;
     float g=vn(vec2(vA.x*30.,vA.y*18.))*.6+vn(vec2(vA.x*90.,vA.y*70.))*.4,k=abs(vA.x),q=vA.y*uWhale.z/95.;vec3 c,sky=env(vec3(0.,1.,0.),5.);
     if(baleen){float x=vA.x*64.,f=abs(fract(x)-.5),l=1.-.22*h1(floor(x));if(f>.36-.16*vA.y||vA.y>l||uWhale.y<.06)discard;c=mix(vec3(.18,.17,.13),vec3(.62,.56,.42),vA.y)*(.5+.8*(1.-f*2.2))*(.7+.5*g);c=c*(sky*1.4+P(4)*.35)+c*boardLight(vP,n)*.5;}
     // 벌린 입의 윗입술: 살갗이 안쪽으로 말려 들어온 두툼한 테
     else if(inside&&vA.z<.5&&q<.030&&uWhale.w<.5){float X=vA.x*13.,o=mod(floor(X),2.);vec2 e=vec2((fract(X)-.5)*2.1,(q-.011-o*.004)*150.);float r=length(e),dome=smoothstep(.62+.3*h1(floor(X)),.0,r)*step(.35,h1(floor(X)+9.));vec3 a=mix(vec3(.045,.062,.075),vec3(.10,.125,.135),fbm(vec3(vA.x*14.,q*95.,2.)));a=mix(a,vec3(.20,.225,.225),dome*.45);
      c=a*(sky*2.+P(4)*(.65+.5*dome*(.5-.5*e.y)))+boardLight(vP,n)*a*.8;c*=1.-.55*smoothstep(.022,.030,q);}
     // 배 속: 입에서 드는 빛이 잦아들면 스포트라이트가 주름과 갈비뼈를 훑고, 저 끝에서 바깥빛이 든다
     else if(inside){float m=vA.y*uWhale.z,x=(fract(m/9.)-.5)*9.,rib=exp(-x*x*1.6),fold=.5+.5*sin(m*.737+3.*sin(vA.x*4.)+g*2.);vec3 a=mix(vec3(.17,.035,.045),vec3(.42,.13,.13),fold*.6+g*.4);a=mix(a,vec3(.62,.36,.31),rib*.55);
      float far=smoothstep(${LIPS + 2}.,${LIPS + 75}.,uPS.x)*exp(-max(0.,uWhale.z-m)*.050);c=a*((sky*1.5+P(4)*.4)*exp(-m*.10)+boardLight(vP,n)*1.1+.050+.055*rib+vec3(.12,.42,.46)*far);vec2 e=vec2((abs(fract(vA.x*9.)-.5))*4.,x);c+=vec3(.08,.9,.8)*exp(-dot(e,e)*26.)*(.6+.4*sin(m*.14-uT*5.))*step(6.,m)*uWhale.w;}
     // 살갗: 등은 짙은 잿빛, 배와 지느러미 밑은 희다. 목에서 배꼽까지 주름이 패고, 턱과 지느러미 앞날에 따개비가 앉았다
     else{float deep=vA.z<.5?k*.5:1.-.5*k,blot=fbm(vec3(vA.x*3.,fin?vA.y*5.:q*13.,vA.z)),fine=fbm(vec3(vA.x*8.,q*(fin?1.:62.)+(fin?vA.y*14.:0.),3.+vA.z));vec3 dark=mix(vec3(.030,.044,.056),vec3(.082,.108,.124),fine*.75+blot*.35),pale=vec3(.50,.54,.53)*(.62+.5*fine),a;float w;
      if(fin){float un=vA.z<4.5?smoothstep(.12,-.12,vA.x):smoothstep(.1,-.1,vA.x)*.8,ld=.5-.5*cos(vA.x*3.14159);w=vA.z>6.5?0.:vA.z<4.5?clamp(un+.75*smoothstep(.50,.62,blot+ld*.10),0.,1.):un*smoothstep(.36,.52,blot+.15*(1.-vA.y));a=mix(dark,pale,w);a=mix(a,vec3(.40,.42,.38),smoothstep(.74,.82,vn(vec2(vA.x*40.,vA.y*70.)))*smoothstep(.72,.98,ld)*(vA.z<4.5?.8:.3));}
      else{w=smoothstep(.66,.80,deep+.42*(blot-.5)-.30*smoothstep(.45,.75,vA.y));a=mix(dark,pale,w*.88);
       float pl=vA.z>.5?smoothstep(.60,.50,vA.y+.10*k)*smoothstep(1.,.93,k)*smoothstep(.012,.05,q):0.,x=vA.x*15.,fw=fwidth(x),gr=smoothstep(.16+fw,.02,abs(fract(x)-.5))*smoothstep(.9,.3,fw);a*=1.-.72*gr*pl;n=normalize(n+vec3(sin(fract(x)*6.2832)*.32*pl*smoothstep(.8,.3,fw),0.,0.));
       float kn=q<.205&&vA.z<.5?max(max(exp(-k*k*900.),exp(-pow((k-.40)*30.,2.))),exp(-pow((k-.80)*30.,2.)))*smoothstep(.22,.0,abs(fract(q*27.+(k<.2?0.:k<.6?.5:.2))-.5)):0.;a=mix(a,vec3(.17,.19,.19),kn*.55);
       float bc=smoothstep(.76,.84,vn(vec2(vA.x*52.,vA.y*150.)))*smoothstep(.13,.0,q+.10*blot)*(1.-uWhale.w);a=mix(a,vec3(.46,.47,.42),bc*.75);
       float sc=abs(vn(vec2(vA.x*5.+vA.y*22.,vA.z*3.+vA.y*4.))-.5);a+=vec3(.10,.12,.13)*smoothstep(.010,.0,sc)*step(.5,blot);}
      float wet=pow(max(0.,1.-max(0.,dot(n,v))),4.);vec3 Lk=normalize(P(7));c=a*(env(normalize(n+vec3(0.,.4,0.)),5.)*1.75+P(4)*(max(0.,dot(n,Lk))*1.9+.10))+env(reflect(-v,n),3.)*(wet*.30+.02);c+=(a+.03)*P(2)*caustic(vP.xz*.15+vP.y*.08,uT)*2.6*max(0.,n.y);
      if(vA.z<1.5&&uWhale.w<.5){float lip=smoothstep(.965,.995,k)*smoothstep(.225,.205,q);c*=1.-.85*lip;   // 다문 입의 금
       if(vA.z<.5){vec2 e=vec2((k-.90)*15.,(q-.212)*70.);float r=length(e);c*=1.-.45*smoothstep(2.3,1.1,r);c=mix(c,vec3(.004,.006,.008),smoothstep(1.,.85,r));c+=vec3(.25,.32,.32)*smoothstep(.20,.08,length(e-vec2(-.35,-.2)));vec2 b=vec2((k-.035)*70.,(q-.170)*85.);c*=1.-.85*smoothstep(1.1,.6,length(b));}}}
     if(vA.z<1.5&&uWhale.y>.02)c=mix(c,vec3(.10,.13,.15)*sky*2.,exp(-q*46.)*.6*(1.-uWhale.w)*uWhale.y);gl_FragColor=vec4(uWhale.w>.5?mix(mix(fogged(c,vP,0.),c,.30),c,smoothstep(${LIPS}.,${LIPS + 40}.,uPS.x)):mix(fogged(c,vP,0.),c,.30),1.);}`, { side: T.DoubleSide })); m.frustumCulled = false; return m;
}
