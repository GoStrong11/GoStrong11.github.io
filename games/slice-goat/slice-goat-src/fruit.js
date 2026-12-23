/* ================= ПЛОДЫ: кожура и мякоть =================
   Внутренность задана во всём объёме: p — точка внутри плода (y — ось от хвостика), d — глубина под кожурой.
   Поэтому срез под любым углом показывает настоящую анатомию: дольки, косточки, кольца. */
const GLSL_LIT = `
uniform sampler3D uN,uV,uS;uniform vec3 uSun,uSunC,uSky,uGnd;uniform vec4 uF;uniform vec3 uCa,uCb,uCc,uKey,uBo;
float nz(vec3 p){return texture(uN,p*.125).a;}
vec3 gz(vec3 p){return texture(uN,p*.125).rgb-.5;}
float hs(float n){return fract(sin(n*91.7)*4375.5);}

vec3 env(vec3 r,float ro){float e=dot(r,vec3(0,.7071,.7071));vec3 c=mix(uGnd,uSky,smoothstep(-.45,.55,e));
 float l=textureLod(uN,r*.21+vec3(uF.x*.004,0,0),ro*4.).a;c*=mix(1.,.28+1.9*smoothstep(.42,.66,l),smoothstep(-.1,.5,e)*(1.-ro*.6));
 c+=uBo*smoothstep(.1,-.8,e)*.9;const vec3 K=vec3(-.5486,.6982,.4588),X=vec3(.6415,0.,.7671),Y=vec3(.5356,.7152,-.4479);float d=dot(r,K);vec2 q=abs(vec2(dot(r,X),dot(r,Y))/max(d,.05));float w=.05+ro*1.2;c+=uSunC*(1.-smoothstep(.34-w,.34+w,q.x))*(1.-smoothstep(.50-w,.50+w,q.y))*step(0.,d)*mix(5.2,.40,sqrt(ro))*mix(.35,1.,smoothstep(.40,.55,l));
 c+=uKey*uSunC*smoothstep(.30,.95,dot(r,vec3(.62,.42,-.66)))*mix(1.3,.25,ro);
 float s=max(dot(r,uSun),0.);return c+uSunC*(pow(s,mix(900.,14.,sqrt(ro)))*mix(7.,.35,sqrt(ro))+.12*pow(s,8.));}
struct Mt{vec3 a;float r;float m;float s;vec3 e;vec3 n;float o;};
vec3 lit(Mt m,vec3 n,vec3 v,float ao){
 float nl=dot(n,uSun),w=m.s*.55,df=max((nl+w)/(1.+w),0.),nv=max(dot(n,v),.02),u=dot(n,vec3(0,.7071,.7071));
 vec3 amb=mix(uGnd,uSky,u*.5+.5)*ao,c=m.a*(uSunC*df*mix(1.,ao,.55)*uF.w*.60+amb*.95);
 c+=m.a*uKey*uSunC*pow(1.-nv,3.)*max(dot(n,vec3(.68,.68,-.28)),0.)*.75*ao+m.a*uBo*max(-u,0.)*.55*ao;
 c+=m.a*m.a*uSunC*m.s*.30*(pow(1.-nv,2.)+.35*max(-nl,0.))*ao;
 vec3 r=reflect(-v,n);float f0=mix(.045,.8,m.m),f=f0+(1.-f0)*pow(1.-nv,5.)*(1.-m.r*.75);
 vec3 sp=env(r,m.r)*mix(vec3(1),m.a*1.1,m.m)*f*mix(ao,1.,.3);
 c=c*(1.-m.m*.9)+sp*(1.35-m.r*.8)*m.o+m.e;return c/(1.+.22*max(0.,max(c.r,max(c.g,c.b))-1.));}
`;
const FV = rig => VERT+`in vec4 aP,aN;uniform mat3 uR;uniform vec4 uP;uniform vec3 uPv,uQ;uniform vec4 uCam;uniform float uSh;out vec3 vP,vN,vW;out float vA;flat out int vM;
${rig ? 'uniform mat4 uB[7];uniform vec4 uW;out float vJ;' : ''}
void main(){vec3 p=aP.xyz*1.4,n=aN.xyz;int k=int(aN.w*127.+.5);vM=k&15;vA=aP.w;vP=p;vN=n;
${rig ? 'mat4 b=uB[k>>4];vJ=float(k>>4==1);p=(b*vec4(p,1)).xyz;n=mat3(b)*n;p+=(n+vec3(uW.x,-uSh*7.,0))*uSh*(vM==0?1.:vM==1?1.9:0.);' : 'p+=n*uSh;'}
vec3 w=uR*((p-uPv)*uQ)*uP.w+uP.xyz;vW=w;vN=${rig ? 'normalize(uR*n)' : 'n'};float z=uCam.w-w.z;gl_Position=vec4(w.x*2.*uCam.x+uCam.z*z,w.y*2.*uCam.y,(z-60.)/3600.*z*2.-z,z);}`;
/* кожура (S), мякоть (F), W — где твёрдо, если внутри пусто. m.a цвет, m.r шершавость, m.s просвет, d глубина, a угол, r радиус */
const GREEN = 'm.a=mix(vec3(.10,.22,.035),vec3(.24,.38,.08),nz(p*22.));m.r=.6;';
const KIND = {
  citrus:{S:'m.a=mix(uCa,uCa*vec3(1.05,.80,.55),smoothstep(.45,.8,nz(p*3.+9.)));vec3 q=texture(uV,p*1.55).rga;b=q.x<.42?-.55*(gz(p*52.)):vec3(0);m.a*=1.-.22*smoothstep(.30,.12,q.x);m.r=.34;b+=gz(p*46.)*.55;',
    F:`float n=9.,q=a/TAU*n+uF.y+.10*sin(p.y*3.+uF.y*7.),id=floor(q),f=q-id-.5,w=(.5-abs(f))*TAU/n*r;float pith=max(smoothstep(.145,.125,d+.02*nz(p*6.)),max(smoothstep(.024,.008,w),smoothstep(.12,.07,r)));
    vec3 sp=vec3(cos(a)*3.2+id*3.1,p.y*7.,sin(a)*3.2)+vec3(0,0,r*1.1);vec4 c=texture(uV,sp*.22);float jc=c.r;vec3 fl=mix(uCb,uCc,smoothstep(.12,.62,jc)*.75+.35*(nz(p*5.+id)-.4));fl=mix(fl,fl*1.5+.05,smoothstep(.10,.0,c.g)*.5);
    m.a=mix(fl,vec3(.90,.84,.62),pith);m.a=mix(m.a,uCa,smoothstep(.055,.035,d));m.s=mix(1.,.5,pith);m.r=mix(.16,.62,pith);m.n+=(1.-pith)*(gz(sp*4.)*.7+gz(p*30.)*.4);m.e=fl*(1.-pith)*.13;
    float sd=hs(id+floor(uF.y*50.));if(sd>.52){vec3 k=vec3(r-.30,p.y-.14*sin(id*4.+uF.y*9.),f*TAU/n*r)/vec3(.105,.065,.05);float e=dot(k,k);if(e<1.){m.a=mix(vec3(.93,.86,.62),vec3(.68,.55,.27),e*e);m.r=.3;m.e*=0.;m.n+=vec3(k.x,k.y,0)*.6;}}`},
  tomato:{S:'float g=nz(p*2.);m.a=mix(uCa,uCb,smoothstep(.55,1.,p.y+.5*g-.1)*.8);m.a*=.82+.3*nz(p*vec3(9,2,9));m.r=.13;m.s=.6;',
    F:`float n=6.,q=a/TAU*n+uF.y+.18*sin(p.y*4.+uF.y*5.)+.10*(nz(p*3.)-.5),id=floor(q),f=q-id-.5,w=(.5-abs(f))*TAU/n*r;float jel=smoothstep(.17,.21,d+.05*nz(p*4.+3.))*smoothstep(.045,.085,w)*smoothstep(.22,.30,r+.08*nz(p*5.));
    vec3 fl=mix(uCb*1.05,uCa*1.1,smoothstep(.0,.35,d))*(.85+.4*nz(vec3(cos(a)*9.,p.y*7.,sin(a)*9.)));fl=mix(fl,vec3(.80,.42,.24),smoothstep(.24,.05,r)*.6);
    vec4 c=texture(uV,p*.46+uF.y);vec3 j=mix(vec3(.50,.055,.01),vec3(.62,.24,.02),nz(p*4.));float se=smoothstep(.22,.17,c.r);j=mix(j,vec3(.88,.72,.36),se*.95);j=mix(j,vec3(.65,.5,.10),smoothstep(.36,.22,c.r)*(1.-se)*.6);
    m.a=mix(fl,j,jel);m.a=mix(m.a,uCa*.8,smoothstep(.035,.02,d));m.r=mix(.26,.07,jel);m.s=.9;m.n+=jel*gz(p*9.)*1.3+gz(p*24.)*.35;m.e=m.a*.08;`},
  kiwi:{S:'m.a=mix(vec3(.20,.115,.035),vec3(.36,.24,.09),nz(p*vec3(30,5,30)));b=gz(p*vec3(44,8,44))*1.5;m.r=.9;m.s=.5;m.o=.35;',
    F:`float R=length(vec3(p.x/.82,p.y/1.02,p.z/.78)),rd=nz(vec3(cos(a)*15.,p.y*4.,sin(a)*15.)+r);vec3 fl=mix(vec3(.23,.48,.03),vec3(.50,.70,.10),rd);fl=mix(fl,vec3(.16,.36,.02),smoothstep(.62,.50,R)*smoothstep(.30,.42,R));
    float co=smoothstep(.36,.27,length(vec2(r/.80,p.y*.42))/1.);fl=mix(fl,vec3(.88,.88,.62),co*.95);fl=mix(fl,fl*1.4+.03,smoothstep(.03,.0,abs(fract(a/TAU*30.)-.5)-.38)*smoothstep(.3,.5,R)*.4);
    float q=a/TAU*24.+.5*step(.5,fract(p.y*3.2)),k=fract(q)-.5,h=(fract(p.y*6.4)-.5)/6.4;float rr=.42+.05*hs(floor(q)*3.+floor(p.y*6.4))+.02*sin(p.y*9.);vec3 e=vec3((r-rr*sqrt(max(.1,1.-p.y*p.y*.9)))/.075,k*TAU/24.*r/.030,h/.048);float s=dot(e,e);
    m.a=mix(fl,mix(vec3(.13,.36,.02),vec3(.02,.012,.01),smoothstep(1.,.8,s)),smoothstep(1.7,1.2,s)*step(abs(p.y),.72));m.a=mix(m.a,vec3(.22,.30,.03),smoothstep(.06,.03,d));m.r=.15;m.s=1.;m.n+=gz(p*20.)*.5;m.e=m.a*.09;`},
  fig:{S:'m.a=mix(uCa,uCb,smoothstep(.2,1.05,p.y+.3*nz(p*3.)));m.a=mix(m.a,m.a*2.2+.02,smoothstep(.62,.8,nz(vec3(a*3.,p.y*.8,3.)*3.))*.35);m.a+=.05*vec3(.7,.7,1.)*smoothstep(.4,.8,nz(p*5.));m.r=.46;',
    F:`vec3 q=p-vec3(0,-.30,0);float R=length(q/vec3(.80,.86,.80)),fi=nz(normalize(q)*13.+R*2.);float in1=smoothstep(.13,.21,d+.03*nz(p*5.));vec4 c=texture(uV,p*.80+uF.y);
    vec3 fl=mix(vec3(.50,.035,.05),vec3(.74,.15,.12),fi);fl=mix(fl,vec3(.40,.025,.05),smoothstep(.52,.1,R)*.7);float se=smoothstep(.21,.13,c.r)*step(.25,c.b);fl=mix(fl,vec3(.92,.70,.34),se);
    m.a=mix(mix(vec3(.80,.72,.50),vec3(.88,.84,.68),nz(p*9.)),fl,in1);m.a=mix(m.a,uCa,smoothstep(.045,.025,d));float hol=smoothstep(.20,.10,R+.12*nz(p*6.));m.a*=1.-.65*hol;m.r=mix(.6,.12,in1);m.s=.9;m.n+=in1*(gz(p*17.)*1.5+(c.r-.3)*.4);m.e=m.a*.07*in1;`},
  pome:{S:'m.a=mix(uCa,uCb,smoothstep(.40,1.,nz(p*2.2)+.18*p.y)*.75);m.a*=.8+.4*nz(p*14.);m.r=.38;b=gz(p*16.)*.45;',
    F:`float n=6.,q=a/TAU*n+uF.y+.14*sin(p.y*5.),f=fract(q)-.5,w=(.5-abs(f))*TAU/n*r;float mem=max(smoothstep(.045,.02,w+.02*nz(p*7.)),max(smoothstep(.15,.11,d+.05*nz(p*5.)),smoothstep(.17,.10,r)));
    vec3 sp=p*.42+uF.y;vec4 c=texture(uV,sp);vec3 gr=vec3(texture(uV,sp+vec3(.012,0,0)).r,texture(uV,sp+vec3(0,.012,0)).r,texture(uV,sp+vec3(0,0,.012)).r)-c.r;float gem=smoothstep(.05,.13,c.g);
    vec3 j=mix(vec3(.62,.012,.03),vec3(.30,.0,.015),smoothstep(.1,.55,c.r));j=mix(j,vec3(.90,.50,.42),smoothstep(.17,.07,c.r)*.7);j=mix(vec3(.72,.45,.24),j,gem);
    m.a=mix(j,mix(vec3(.90,.80,.52),vec3(.80,.62,.34),nz(p*11.)),mem);m.a=mix(m.a,uCa,smoothstep(.05,.03,d));m.r=mix(.05,.6,mem);m.s=1.;m.n+=(1.-mem)*gr*13.;m.e=j*(1.-mem)*(.16+.5*smoothstep(.4,.1,c.r));`},
  eggplant:{S:'m.a=mix(uCa,uCa*2.2,smoothstep(.55,.8,nz(p*vec3(3,.8,3))));m.a=mix(m.a,vec3(.42,.34,.38),smoothstep(.70,.84,p.y)*.5);m.r=.07;',
    F:`float R=max(d,.0);vec3 fl=mix(vec3(.80,.80,.50),vec3(.90,.87,.68),smoothstep(.04,.2,d));fl*=.88+.2*nz(p*13.);vec4 c=texture(uV,p*vec3(.95,.75,.95)+uF.y);float zn=smoothstep(.13,.2,d)*smoothstep(.52,.36,d+.08*nz(p*4.))*smoothstep(.75,.45,p.y);fl=mix(fl,vec3(.70,.63,.36),zn*.55);float s=smoothstep(.25,.19,c.r)*zn;fl=mix(fl,vec3(.42,.27,.08),s);
    m.a=mix(fl,uCa,smoothstep(.035,.018,d));m.r=.52;m.s=.7;m.n+=gz(p*18.)*.6;m.o=.7;`},
  cucumber:{S:'float s=smoothstep(.42,.66,nz(vec3(cos(a)*5.,p.y*.5,sin(a)*5.)));m.a=mix(vec3(.028,.095,.012),vec3(.14,.29,.045),s*.8);m.a=mix(m.a,vec3(.45,.55,.22),smoothstep(-.7,-1.2,p.y)*.55);vec4 c=texture(uV,p*1.1);b=-gz(p*34.)*.5;m.a+=smoothstep(.17,.08,c.r)*vec3(.16,.2,.08);m.r=.24;',
    F:`float q=a/TAU*3.+uF.y,f=fract(q)-.5,R=r/.31;vec3 fl=mix(vec3(.62,.76,.36),vec3(.80,.87,.58),smoothstep(.04,.13,d));float jel=smoothstep(.70,.58,R+.08*nz(p*8.));fl=mix(fl,vec3(.56,.68,.30),jel*.7);fl=mix(fl,vec3(.86,.90,.66),jel*smoothstep(.06,.02,abs(abs(f)-.5)*r*2.));
    float yy=p.y*7.5+floor(abs(f)*6.),h=fract(yy)-.5;vec3 e=vec3((r-.115)/.055,(abs(f)-.24)*r*2.1/.028,h/7.5/.045);float s=dot(e,e);fl=mix(fl,mix(vec3(.93,.92,.74),vec3(.74,.74,.42),s),smoothstep(1.,.75,s));m.a=mix(fl,vec3(.06,.17,.02),smoothstep(.05,.02,d));m.r=.12;m.s=1.;m.n+=gz(p*15.)*.5;m.e=fl*.07;`},
  avocado:{S:'m.a=mix(vec3(.028,.05,.018),vec3(.10,.15,.03),nz(p*6.));m.a=mix(m.a,m.a*2.4,smoothstep(.6,.8,nz(p*30.)));b=gz(p*30.)*1.1;m.r=.40;',
    F:`vec3 c0=p-vec3(0,-.34,0);float R=length(c0)/.36;vec3 fl=mix(vec3(.30,.44,.045),vec3(.86,.80,.33),smoothstep(.03,.20,d));fl=mix(fl,vec3(.90,.84,.45),smoothstep(1.5,1.,R));fl*=.93+.12*nz(p*7.);float pit=smoothstep(1.02,.98,R);vec3 w=mix(vec3(.30,.115,.030),vec3(.52,.24,.075),nz(p*vec3(9,3,9)));w=mix(w,vec3(.16,.06,.02),smoothstep(.85,1.,R));
    m.a=mix(fl,w,pit);m.a=mix(m.a,vec3(.025,.04,.012),smoothstep(.055,.03,d));m.r=mix(.40,.20,pit);m.s=mix(.8,.2,pit);vec3 t=c0-N*dot(c0,N);m.n=normalize(m.n+pit*t*2.6*uF.z+gz(p*12.)*.25+(1.-pit)*t*smoothstep(1.25,1.,R)*-1.6);`},
  cabbage:{S:'float t=floor((a+.3)/TAU*5.);vec2 q=vec2(sin((a+.3)*5.),p.y);float ve=smoothstep(.55,.8,nz(vec3(a*7.,p.y*3.+abs(q.x)*1.4,t)*1.3));m.a=mix(uCa,uCb,.30*nz(p*3.)+.65*ve*.6);m.a+=vec3(.05,.05,.10)*smoothstep(.4,.8,nz(p*2.));b=gz(p*8.)*.8;m.r=.34;m.s=.5;',
    F:`vec3 q=p+gz(p*4.)*.42;float lay=length(q*vec3(1.,1.05,1.))*6.2+4.4*nz(q*2.3+uF.y)+1.1*sin(a*2.+q.y*3.),f=abs(fract(lay)-.5)*2.;float leaf=smoothstep(.10,.20,f);vec3 le=mix(uCa*1.15,uCb*1.2+.16,smoothstep(.52,.74,f));
    float st=length(vec2(r,max(0.,p.y+.05)*.42));float stem=smoothstep(.17,.10,st+.07*nz(p*6.)-.03);le=mix(le,vec3(.86,.80,.82),smoothstep(.55,.2,length(p-vec3(0,-.45,0)))*.65*step(.5,f));m.a=mix(vec3(.045,.008,.035),le,leaf);m.a=mix(m.a,vec3(.88,.84,.82),stem);m.a=mix(m.a,uCa,smoothstep(.05,.03,d));m.r=.24;m.s=.8;m.n+=(f-.5)*vec3(.3,.2,0)*leaf+gz(p*16.)*.4;`},
  dragon:{S:'m.a=mix(uCa,uCb,smoothstep(.35,.7,nz(p*4.))*.45);m.a=mix(m.a,vec3(.30,.46,.07),smoothstep(.70,.86,length(p.xz)+.10*nz(p*5.)-.12*p.y*p.y));m.r=.42;b=gz(p*13.)*.5;m.s=.7;',
    F:`vec4 c=texture(uV,p*1.05+uF.y),c2=texture(uV,p.zxy*1.2+uF.y+.4);float s=max(smoothstep(.29,.23,c.r),smoothstep(.27,.21,c2.r))*smoothstep(.10,.15,d);vec3 fl=mix(uCc*.90,uCc,nz(p*9.));fl=mix(uCa,fl,smoothstep(.075,.115,d+.02*nz(p*8.)));fl=mix(fl,fl*vec3(1.,.62,.74),smoothstep(.17,.09,d)*.8);
    m.a=mix(fl,vec3(.012,.01,.014),s);m.r=mix(.22,.12,s);m.s=1.;m.n+=gz(p*21.)*.45;m.e=fl*(1.-s)*.05;`},
  beet:{S:'m.a=mix(uCa,uCb,.6*nz(p*vec3(4,12,4)));m.a=mix(m.a,vec3(.34,.20,.12),smoothstep(-.55,-1.1,p.y)*.7);m.a*=.75+.4*nz(p*24.);b=gz(p*vec3(14,34,14))*.7;m.r=.52;',
    F:`float R=length((p-vec3(0,.10,0))*vec3(1.,.86,1.))+.030*(nz(p*3.)-.5),k=R*uCc.x,f=fract(k);float w=uCc.y>.5?smoothstep(.18,.36,f)*smoothstep(.95,.78,f):smoothstep(.55,.74,R)*.85;vec3 fi=vec3(.9+.2*nz(vec3(cos(a)*18.,p.y*12.,sin(a)*18.)));m.a=mix(uCb,uCc.y>.5?vec3(.93,.80,.80):vec3(.80,.88,.60),w)*fi;m.a=mix(m.a,uCa*.6,smoothstep(.05,.025,d));m.r=.17;m.s=1.;m.n+=gz(p*17.)*.5;m.e=m.a*.07;`},
  onion:{S:'float s=nz(vec3(cos(a)*11.,p.y*1.2,sin(a)*11.));m.a=mix(uCa,uCb,smoothstep(.35,.75,s)*.7);m.a=mix(m.a,vec3(.55,.30,.12),smoothstep(.55,1.05,p.y));b=gz(vec3(cos(a)*20.,p.y*2.,sin(a)*20.))*.5;m.r=.20;m.s=.7;',
    F:`vec3 q=p-vec3(0,-.10,0);float R=length(vec3(q.x/.92,(q.y>0.?q.y*.78:q.y*1.1)/.86,q.z/.92))+.03*(nz(p*2.5)-.5)*(1.-r),k=R*8.5,f=fract(k);vec3 fl=mix(vec3(.90,.84,.86),vec3(.80,.72,.80),nz(p*9.));float ln=smoothstep(.80,.95,f)+smoothstep(.10,.0,f);fl=mix(fl,uCa*1.15,clamp(ln*1.3,0.,1.)*mix(.55,1.,R));fl=mix(fl,mix(fl,uCa,.30),smoothstep(.4,.9,f)*R);m.a=mix(fl,uCa,smoothstep(.05,.03,d));m.r=.10;m.s=1.;m.n+=vec3((f-.5)*.35)+gz(p*14.)*.3;m.e=fl*.05;`},
  pepper:{S:'m.a=mix(uCa,uCb,.35*nz(p*2.));m.r=.06;b=gz(p*3.)*.35;m.s=.4;',W:`float k=atan(p.z,p.x),R=length(p.xz);float w=.19+.03*nz(p*4.)-d;float rb=.030-abs(sin((k+.4)*1.5))*R*.66;rb=max(rb,d-.62);vec3 g=p-vec3(0,.36,0);float co=.21-length(g*vec3(1.,.62,1.))-.03;vec4 c=texture(uV,p*.56);float se=min(.055-c.r*.32,.34-length(g*vec3(1.,.75,1.)));return max(max(w,min(rb,.6-R)),max(co,se));`,
    F:`bool in2=d>.215;vec3 g=p-vec3(0,.36,0);float co=.36-length(g*vec3(1.,.72,1.));vec3 fl=mix(uCb*1.12,uCa*1.05,smoothstep(.0,.12,abs(d-.10)))*(.9+.25*nz(p*10.));vec3 rb=mix(uCb,vec3(.86,.62,.40),.62)*(.85+.3*nz(p*8.));m.a=in2?rb:fl;if(in2&&co>0.){vec4 c=texture(uV,p*.56);m.a=mix(vec3(.90,.82,.58),vec3(.93,.88,.70),c.b);}m.a=mix(m.a,uCa,smoothstep(.04,.02,d));m.r=in2?.45:.13;m.s=1.;m.n+=gz(p*14.)*.35;m.e=m.a*.05;`},
  chili:{S:'m.a=mix(uCa,uCb,.5*nz(p*3.));m.r=.06;b=gz(p*4.)*.4;m.s=.5;',
    F:`vec3 fl=mix(uCa,uCb*1.2,smoothstep(.03,.08,d));vec4 c=texture(uV,p*1.5+uF.y);float in2=smoothstep(.085,.10,d);fl=mix(fl,vec3(.62,.26,.10),in2*.8);fl=mix(fl,vec3(.93,.84,.55),smoothstep(.30,.24,c.r)*in2);m.a=fl;m.r=.2;m.s=.9;m.n+=gz(p*14.)*.5;m.e=fl*.05;`},
  pumpkin:{S:'float l=abs(sin(a*5.5+.15*sin(a*3.)));m.a=mix(uCa*.62,uCa,smoothstep(.0,.55,l));m.a=mix(m.a,uCb,smoothstep(.45,.8,nz(p*vec3(5,2,5)))*.4);m.a*=.86+.25*nz(p*26.);m.r=.33;b=gz(p*18.)*.35;',W:`float w=.30+.05*nz(p*3.)-d;vec4 c=texture(uV,p*vec3(.42,.36,.42)+.2);float se=.17-c.r*.8;float fi=.05-abs(nz(p*3.1)-.5)*.42;float R=length(p*vec3(1.,1.3,1.));return max(w,max(min(se,R-.18),min(fi,R-.32)));`,
    F:`float t=smoothstep(.24,.34,d);vec3 fl=mix(uCb*1.1,uCa*1.05,nz(p*11.))*(.85+.25*nz(vec3(cos(a)*16.,p.y*5.,sin(a)*16.)));vec4 c=texture(uV,p*vec3(.42,.36,.42)+.2);vec3 se=mix(vec3(.93,.84,.62),vec3(.80,.66,.40),smoothstep(.05,.2,c.r));m.a=mix(fl,mix(vec3(.86,.36,.05),se,smoothstep(.21,.19,c.r)),t);m.a=mix(m.a,uCa*.75,smoothstep(.05,.03,d));m.r=mix(.4,.2,t);m.s=.9;m.n+=gz(p*15.)*.6;m.e=m.a*.04;`},
  artichoke:{S:'m.a=mix(uCa,uCb,smoothstep(.30,.70,nz(p*3.)+.18*p.y));m.a=mix(m.a,uCc,smoothstep(.55,.95,nz(p*2.+5.)+.3*p.y));float s=nz(vec3(a*9.,p.y*2.5,r*4.)*2.);m.a*=.80+.4*s;b=gz(vec3(a*16.,p.y*5.,r*5.))*.5;m.r=.5;m.s=.6;',
    F:`float R=length(vec3(p.x/.74,(p.y+.06)/.84,p.z/.74)),k=R*7.+.45*sin(a*8.+floor(R*7.)*2.4)+.5*p.y,f=fract(k);vec3 br=mix(vec3(.72,.74,.42),uCa*1.4,smoothstep(.2,.95,f));br=mix(br,vec3(.10,.13,.04),smoothstep(.10,.02,f)*.8);br=mix(br,uCc*1.3,smoothstep(.45,.25,R)*smoothstep(-.1,.2,p.y)*.8);
    vec3 h=p-vec3(0,-.42,0);float he=smoothstep(.36,.30,length(h*vec3(.75,1.5,.75)));br=mix(br,vec3(.86,.84,.60),he);float ch=smoothstep(.30,.24,length((p-vec3(0,-.16,0))*vec3(1.,1.25,1.)));br=mix(br,mix(vec3(.90,.85,.62),vec3(.62,.36,.58),smoothstep(-.2,.05,p.y))*(.55+.7*nz(vec3(p.x*22.,p.y*3.,p.z*22.))),ch);m.a=br;m.r=.42;m.s=.8;m.n+=(f-.5)*vec3(.4)*(1.-he)+gz(p*15.)*.4;`},
  star:{S:'float k=pow(abs(cos(a*2.5)),2.);m.a=mix(uCa*vec3(.8,.92,.7),uCb,k*.6+.3*nz(p*3.));m.a=mix(m.a,vec3(.35,.24,.05),smoothstep(.985,1.,k)*.6);m.r=.09;m.s=1.;m.e=uCb*.05;',
    F:`float f=(fract(a/TAU*5.)-.5)*TAU/5.,u=r*cos(f),v=abs(r*sin(f));float g=(fract(a/TAU*5.+.5)-.5)*TAU/5.,v2=abs(r*sin(g)),u2=r*cos(g);vec3 fl=mix(uCb,uCa,smoothstep(.0,.16,d)*.8)*(.9+.2*nz(p*12.));fl=mix(fl,vec3(.98,.90,.45),smoothstep(.016,.004,v2)*step(.12,r)*.8);float lob=length(vec2((u-.17)/.12,v/.055));fl=mix(fl,uCa*.62,smoothstep(1.1,.85,lob)*.6);float h=fract(p.y*3.+floor(a/TAU*5.)*.37)-.5;vec3 e=vec3((u-.18)/.075,v/.032,h/3./.085);float s=dot(e,e);fl=mix(fl,mix(vec3(.55,.34,.10),vec3(.30,.16,.04),s),smoothstep(1.,.8,s));m.a=mix(fl,uCa*.8,smoothstep(.05,.03,d));m.r=.09;m.s=1.;m.n+=gz(p*18.)*.45;m.e=fl*.14;`},
  coconut:{S:'float f=nz(vec3(cos(a)*24.,p.y*3.5,sin(a)*24.));m.a=mix(vec3(.10,.050,.020),vec3(.42,.26,.12),f);b=gz(vec3(cos(a)*30.,p.y*5.,sin(a)*30.))*2.2;m.r=.92;m.o=.4;',W:`float w=.335+.012*nz(p*4.)-d;return max(w,-(p.y+.30-.04*sin(uF.x*3.))*.8-.02);`,
    F:`float wt=smoothstep(.40,.42,d);m.a=mix(vec3(.12,.055,.022),vec3(.94,.93,.90),smoothstep(.125,.14,d+.012*nz(p*9.)));m.a=mix(m.a,vec3(.34,.20,.10)*(.6+.8*nz(p*22.)),smoothstep(.07,.04,d));m.r=.34;m.s=.8;m.n+=gz(p*16.)*.35;if(wt>.5&&p.y<-.2){m.a=vec3(.62,.70,.70);m.r=.02;m.n=normalize(m.n+gz(vec3(p.xz*4.,uF.x*.8).xzy)*.7);m.s=1.;}`},
  corn:{S:'if(r<.50){float q=a/TAU*14.,i=floor(q),v=p.y*8.6+mod(i,2.)*.16;float k=hs(i*7.+floor(v)*3.1);m.a=mix(uCa,uCb,k*.75);m.a=mix(m.a,m.a*.5,smoothstep(.36,.5,abs(fract(q)-.5))*.7);m.a+=.10*smoothstep(.4,.0,abs(fract(v)-.5));}else m.a=uCa;m.r=.13;m.s=.8;',
    F:`float q=a/TAU*14.,f=abs(fract(q)-.5),v=fract(p.y*8.6+mod(floor(q),2.)*.16)-.5;float ke=smoothstep(.255,.27,r);vec3 k=mix(uCa,uCb,nz(p*7.));k=mix(k,vec3(.95,.86,.55),smoothstep(.36,.28,r));k=mix(k,k*.35,smoothstep(.40,.5,max(f,abs(v)))*.8);vec3 co=mix(vec3(.80,.72,.46),vec3(.93,.90,.74),smoothstep(.24,.10,r))*(.85+.3*nz(p*20.));m.a=mix(co,k,ke);m.r=mix(.6,.16,ke);m.s=.8;m.n+=gz(p*18.)*.5;m.e=k*ke*.07;`},
  carrot:{S:'m.a=mix(uCa,uCb,.7*nz(p*vec3(3,14,3)));m.a*=1.-.35*smoothstep(.62,.8,nz(p*vec3(3,26,3)));b=gz(p*vec3(8,40,8))*.9;m.r=.45;',
    F:`float R=r/max(.05,.37*smoothstep(-1.45,.5,p.y)+.02);vec3 fl=mix(uCa*1.1,uCb*1.1,nz(vec3(cos(a)*14.,p.y*4.,sin(a)*14.)));float co=smoothstep(.52,.44,R+.06*sin(a*7.));fl=mix(fl,vec3(.93,.52,.09),co*.75);fl=mix(fl,uCa*.75,smoothstep(.06,.0,abs(R-.50))*.6);m.a=mix(fl,uCa*.7,smoothstep(.035,.015,d));m.r=.24;m.s=.9;m.n+=gz(p*18.)*.4;m.e=fl*.05;`},
  peach:{S:'m.a=mix(uCa,uCb,smoothstep(.35,.68,nz(p*1.7+2.)+.18*p.x));m.a*=.92+.16*nz(p*40.);b=gz(p*50.)*.35;m.r=.88;m.s=.8;m.o=.5;m.e=vec3(.10,.06,.045)*pow(1.-max(dot(n0,v0),0.),2.5);',
    F:`vec3 q=p/vec3(.36,.44,.30);float R=length(q);vec3 fl=mix(uCb*1.15,vec3(.96,.58,.12),smoothstep(.02,.12,d));fl*=.90+.2*nz(normalize(p)*12.+R);fl=mix(fl,vec3(.60,.035,.03),smoothstep(1.55,1.02,R+.25*(nz(normalize(p)*9.)-.5)));float pit=smoothstep(1.03,.97,R);vec3 w=mix(vec3(.20,.075,.03),vec3(.50,.25,.10),nz(p*vec3(12,20,12)));float ke=smoothstep(.62,.56,R);w=mix(w,vec3(.88,.80,.62),ke);m.a=mix(fl,w,pit);m.a=mix(m.a,uCb*.9,smoothstep(.035,.02,d));m.r=mix(.17,.65,pit);m.s=1.;m.n+=mix(gz(p*16.)*.45,gz(p*14.)*2.,pit*(1.-ke));m.e=fl*(1.-pit)*.07;`},
  garlic:{S:'float s=nz(vec3(cos(a)*13.,p.y*1.3,sin(a)*13.));m.a=mix(vec3(.80,.74,.66),vec3(.90,.88,.82),s);m.a=mix(m.a,uCa,smoothstep(.52,.76,nz(vec3(cos(a)*7.,p.y*.8+3.,sin(a)*7.)))*.6);b=gz(vec3(cos(a)*24.,p.y*3.,sin(a)*24.))*.6;m.r=.5;m.s=.8;',
    F:`float n=8.,q=a/TAU*n,f=(fract(q+.5)-.5)*TAU/n;vec2 c=vec2(r*cos(f)-.52,r*sin(f));float e=length(vec3(c.x/.27,c.y/.19,(p.y+.26)/.46));vec3 cl=mix(vec3(.94,.90,.74),vec3(.88,.82,.58),smoothstep(.2,.9,e));cl=mix(cl,vec3(.62,.74,.30),smoothstep(.22,.08,length(vec2(c.x/.27,c.y/.19)))*.5);vec3 pa=mix(vec3(.72,.62,.50),uCa,.4*nz(p*9.));m.a=mix(cl,pa,smoothstep(.94,1.02,e));m.a=mix(m.a,vec3(.86,.80,.64),smoothstep(.16,.10,r));m.a*=1.-.35*smoothstep(.10,.0,abs(e-1.03));m.r=.28;m.s=1.;m.n+=gz(p*12.)*.3;`},
  romanesco:{S:'m.a=mix(uCa,uCb,smoothstep(.45,1.,vA));m.a*=.85+.3*nz(p*20.);b=gz(p*26.)*1.;m.r=.62;m.s=.8;m.o=.6;',
    F:`float br=nz(vec3(cos(a)*7.,p.y*1.2-r*2.,sin(a)*7.));vec3 fl=mix(vec3(.88,.88,.66),vec3(.72,.80,.42),smoothstep(.45,.62,br)*smoothstep(.5,.12,d));fl=mix(fl,uCa,smoothstep(.16,.05,d+.05*nz(p*12.)));m.a=fl*(.88+.2*nz(p*14.));m.r=.46;m.s=.8;m.n+=gz(p*18.)*.5;`},
  passion:{S:'m.a=mix(uCa,uCb,.6*nz(p*4.));m.a+=.10*smoothstep(.72,.8,nz(p*22.));b=gz(p*6.)*1.2;m.r=.36;',W:`vec4 c=texture(uV,p*.50+uF.y);return max(.23-d,min(.42-c.r,d-.27));`,
    F:`vec4 c=texture(uV,p*.50+uF.y);if(d<.25){m.a=mix(vec3(.90,.80,.66),vec3(.62,.10,.18),smoothstep(.10,.055,d));m.r=.6;m.s=.7;}else{float s=smoothstep(.21,.17,c.r);m.a=mix(mix(vec3(.90,.44,.02),vec3(.96,.66,.08),nz(p*6.)),vec3(.015,.012,.01),s);m.r=.035;m.s=1.;m.e=m.a*.22;}m.n+=gz(p*10.)*.3;`},
  pear:{S:'m.a=mix(uCa,uCb,smoothstep(.45,.75,nz(p*1.4+4.)+.22*p.x));vec4 c=texture(uV,p*1.9);m.a=mix(m.a,vec3(.36,.22,.06),smoothstep(.13,.06,c.r)*.7);m.r=.28;m.s=.6;',
    F:`vec3 q=p-vec3(0,-.34,0);float R=length(q*vec3(1.,.85,1.));vec3 fl=mix(vec3(.90,.86,.58),vec3(.96,.93,.74),nz(p*24.));fl=mix(fl,vec3(.80,.76,.40),smoothstep(.05,.0,abs(R-.36))*.5);float f=(fract(a/TAU*5.)-.5)*TAU/5.;vec3 e=vec3((r*cos(f)-.15)/.10,r*sin(f)/.05,q.y/.13);float s=dot(e,e);fl=mix(fl,vec3(.62,.50,.24),smoothstep(1.7,1.2,s));fl=mix(fl,vec3(.045,.02,.01),smoothstep(1.,.8,s));m.a=mix(fl,uCa,smoothstep(.04,.02,d));m.r=.24;m.s=.9;m.n+=gz(p*26.)*.7;m.e=fl*.03;`},
  shroom:{S:'m.a=mix(uCa,uCb,smoothstep(.35,.7,nz(p*5.)));if(p.y<-.02&&r>.28)m.a=mix(vec3(.24,.14,.09),vec3(.62,.46,.34),smoothstep(-.3,.6,sin(a*60.)));m.r=.62;b=gz(p*13.)*.4;m.o=.6;m.s=.6;',
    F:'m.a=mix(vec3(.90,.86,.76),vec3(.80,.72,.60),nz(p*9.));m.a=mix(m.a,uCa,smoothstep(.05,.03,d));m.r=.6;m.s=.7;m.n+=gz(p*16.)*.5;'},
  gold:{S:'m.a=mix(uCa,uCb,.35*nz(p*4.));m.a*=mix(.55,1.,smoothstep(.45,1.,vA));m.m=1.;m.r=.20+.16*nz(p*9.);b=gz(p*7.)*.12+gz(p*30.)*.06;m.o=1.25;',F:'m.a=uCa;'},
  jar:{S:'float q=p.y;vec3 co=mix(uCa,uCb,nz(vec3(a*4.,p.y*6.,r*3.)));float se=smoothstep(.2,.12,texture(uV,p*1.1).r);co=mix(co,uCc,se*.8);m.a=q>.36?vec3(.50,.56,.56):co*(.75+.8*nz(p*8.));m.r=.06;m.s=1.;m.e=q>.36?vec3(0):co*.45;m.o=1.;float lb=step(abs(q+.26),.13);if(lb>.5){m.a=vec3(.62,.42,.24)*(.8+.4*nz(p*30.));m.a=mix(m.a,vec3(.95,.90,.78),smoothstep(.02,.0,abs(q+.26)-.045));m.r=.85;m.o=.5;m.e*=0.;}',F:'m.a=uCa;'},
  // простые шары: виноград, оливка, вишня, личи — для глаз и причёсок портретов
  ball:{S:'m.a=mix(uCa,uCb,smoothstep(.35,.75,nz(p*2.+uF.y*9.)));m.a+=uCc*smoothstep(.45,.8,nz(p*6.));m.r=.13;m.s=.9;m.e=uCb*.03;',F:'m.a=mix(uCb,uCa,smoothstep(.18,.05,d))*(.9+.2*nz(p*9.));m.a=mix(m.a,vec3(.55,.36,.18),smoothstep(.34,.28,length(p)));m.r=.12;m.s=1.;m.e=m.a*.06;m.n+=gz(p*12.)*.4;'},
  pod:{S:'m.a=mix(uCa,uCb,nz(p*4.));m.r=.3;b=gz(p*12.)*.3;m.s=.7;',F:'float k=fract(p.y/.27+.5)-.5;float e=length(vec3(p.x,k*.27,p.z))/.155;m.a=mix(uCb*1.15,vec3(.42,.62,.10),smoothstep(1.05,.95,e));m.a=mix(m.a,vec3(.07,.14,.01),smoothstep(.16,.0,abs(e-1.1))*.6);m.r=.2;m.s=.9;m.n+=gz(p*12.)*.3;'},
  leaf:{S:'float ve=smoothstep(.022,.006,abs(p.x))+smoothstep(.10,.02,abs(fract(p.y*4.-abs(p.x)*3.2)-.5))*.55;m.a=mix(mix(uCa,uCb,nz(p*4.)),uCb*1.9+.03,ve*.55);m.r=.26;m.s=1.;b=gz(p*9.)*.5;',F:'m.a=uCb;'},
  nest:{S:'float s=p.y*4.6+.35*sin(a*3.+floor(p.y*4.6)*1.7),q=nz(vec3(a*5.,s*4.,2.)*1.6);m.a=mix(vec3(.30,.235,.17),vec3(.66,.57,.45),q);m.a=mix(m.a,m.a*.45,smoothstep(.16,.0,fract(s)));m.a*=.8+.4*nz(p*28.);b=gz(vec3(a*7.,s*9.,r*4.))*1.4;m.r=.95;m.o=.3;',W:`return max(.20-d,min(.045-abs(fract(p.y*2.3)-.5)*.42,d-.30));`,
    F:`vec2 h=vec2(p.x+p.z*.5,p.z*.866)*7.;vec2 g=fract(h)-.5;float ce=length(g);m.a=mix(vec3(.55,.40,.20),vec3(.80,.62,.32),nz(p*8.));if(d>.27){m.a=mix(vec3(.10,.045,.01),m.a,smoothstep(.30,.42,ce));if(hs(floor(h.x)*3.+floor(h.y)*7.)>.55)m.a=mix(vec3(.92,.86,.66),m.a,smoothstep(.22,.32,ce));}m.r=.75;m.s=.6;m.n+=gz(p*13.)*.8;`}
};
const fragFruit = k => FRAG+`#define TAU 6.28318
in vec3 vP,vN,vW;in float vA;flat in int vM;uniform mat3 uR;uniform vec3 uE,uPv,uQ,uHi;uniform vec4 uC[4];uniform int uK;uniform vec4 uP,uCam;out vec4 o;
${GLSL_LIT}
float dp(vec3 p){return(texture(uS,p/2.7+.5).r-.1)/.9;}
${k.W ? `float wl(vec3 p){float d=dp(p);${k.W}}` : ''}
void skin(vec3 p,vec3 n0,vec3 v0,inout Mt m,inout vec3 b){float a=atan(p.z,p.x),r=length(p.xz);${k.S}}
void flesh(vec3 p,vec3 N,inout Mt m){float d=max(dp(p),0.),a=atan(p.z,p.x),r=length(p.xz);${k.F}}
void main(){bool bk=!gl_FrontFacing&&uK>1;if(!bk)for(int i=0;i<uK;i++)if(dot(vP,uC[i].xyz)>uC[i].w)discard;
 Mt m=Mt(vec3(.5),.4,0.,.3,vec3(0),vec3(0),1.);vec3 v=normalize(vec3(0,0,uCam.w)-vW),c;float z=vW.z;
 if(gl_FrontFacing){vec3 n=normalize(vN),b=vec3(0),v0=v*uR,p=vP;if(vM==0){skin(p,n,v0,m,b);

   vec4 q=texture(uV,p*uF.w*.0+p*1.25+uF.y);float ds=.05+.14*q.b*q.b;if(q.a>.42&&q.r<ds&&uF.w>0.){vec3 g=vec3(texture(uV,p*1.25+uF.y+vec3(.012,0,0)).r,texture(uV,p*1.25+uF.y+vec3(0,.012,0)).r,texture(uV,p*1.25+uF.y+vec3(0,0,.012)).r)-q.r;float e=q.r/ds;g-=n*dot(g,n);b=-normalize(g+1e-5)*e*1.15;m.a*=mix(1.25,.62,e*e*e);m.r=.03;m.o=1.6;m.e*=.5;}}
  else if(vM==1){${GREEN}b=gz(p*vec3(26,9,26))*.8;m.s=.6;m.o=.6;}
  else if(vM==2){m.a=mix(vec3(.10,.058,.026),vec3(.30,.21,.10),nz(p*vec3(24,5,24)));m.r=.85;b=gz(p*vec3(30,6,30))*1.6;m.o=.4;}
  else if(vM==3){m.a=mix(vec3(.62,.52,.36),vec3(.86,.80,.62),nz(p*9.));m.r=.7;b=gz(p*20.)*.8;m.s=.6;m.o=.5;}
  else{m.a=mix(vec3(.05,.022,.012),vec3(.18,.09,.05),nz(p*20.));m.r=.8;m.o=.4;}
  n=normalize(uR*(n-b*.62));if(dot(n,v)<.05)n=normalize(n+v*.2);c=lit(m,n,v,vA);}
 else{if(uK==0)discard;vec3 rd=normalize(vP-uE);float t=-1e5;vec3 N=vec3(0,0,1);for(int i=0;i<uK;i++){float k=dot(uC[i].xyz,rd);if(k<0.){float s=(uC[i].w-dot(uC[i].xyz,uE))/k;if(s>t){t=s;N=uC[i].xyz;}}}if(t<-1e4)discard;if(bk){vec3 h=uE+rd*(t+.004);for(int i=0;i<uK;i++)if(dot(h,uC[i].xyz)>uC[i].w)discard;if(dp(h)<=0.)discard;}
  vec3 p=uE+rd*t;float ao=1.;m.n=vec3(0);vec3 G=N;
${k.W ? `  if(wl(p)<0.){float s=0.,h=.055;bool hit=false;for(int i=0;i<26;i++){s+=h;if(wl(p+rd*s)>0.){hit=true;break;}}for(int i=0;i<4;i++){h*=.5;s+=wl(p+rd*s)>0.?-h:h;}vec3 q=p+rd*s;float w=wl(q);vec2 e=vec2(.03,0);vec3 g=vec3(wl(q+e.xyy),wl(q+e.yxy),wl(q+e.yyx))-w;G=-normalize(g+1e-5);if(dot(G,rd)>0.)G=-G;ao=clamp(1.15-s*1.15,.22,1.);p=q;}` : ''}
  flesh(p,N,m);float rim=1.;vec3 n=normalize(uR*normalize(G+(m.n-G*dot(m.n,G))*.55));c=lit(m,n,v,ao);
  vec3 w=uR*((p-uPv)*uQ)*uP.w+uP.xyz;z=w.z;}
 c+=uHi*(.35+.65*pow(1.-abs(dot(normalize(uR*(gl_FrontFacing?vN:vec3(0,0,1))),v)),2.));
 o=vec4(c,1);}`;

/* ---- список плодов: форма, материал, три цвета, размер, цвет сока, балансировка ---- */
const P = (m, k, a, b, c, s, j, o={}) => ({m,k,ca:lin(a),cb:lin(b),cc:c[0] === '#' ? lin(c) : c.split(',').map(Number),s,j:lin(j),...o});
const FR = {
  lemon:P('lemon','citrus','#f2c21a','#f6e27a','#e9c23c',49,'#f4dc5a',{n:'LEMON'}), orange:P('orange','citrus','#ee7d10','#f7a531','#e8730e',52,'#ff9a20',{n:'ORANGE'}), blood:P('orange','citrus','#e2601a','#c01f22','#5c0612',52,'#c01822',{n:'BLOOD ORANGE'}), lime:P('lemon','citrus','#5d9e1c','#c8dd7c','#92b83e',44,'#b7d85a',{n:'LIME'}),
  tomato:P('tomato','tomato','#cf1d12','#e8622c','#000000',55,'#d8331c',{n:'TOMATO'}), kiwi:P('kiwi','kiwi','#7a5a30','#7ea02e','#000000',49,'#8fc22c',{n:'KIWI'}), fig:P('fig','fig','#3a1a3c','#6d7a35','#000000',49,'#c2404a',{n:'FIG'}), pome:P('pome','pome','#b3141d','#e0743a','#000000',55,'#c00c20',{n:'POMEGRANATE'}),
  eggplant:P('eggplant','eggplant','#1c0a24','#e9e2b4','#000000',62,'#dfe0a0',{n:'EGGPLANT',long:1}), cucumber:P('cucumber','cucumber','#3a5a1a','#d6e29a','#000000',63,'#cbe39a',{n:'CUCUMBER',long:1}), avocado:P('avocado','avocado','#2c3a16','#d8cf6a','#000000',54,'#b9c84a',{n:'AVOCADO'}), cabbage:P('cabbage','cabbage','#5a1f56','#b98fc0','#000000',60,'#8a3a90',{n:'RED CABBAGE'}),
  dragon:P('dragon','dragon','#d3175c','#f06a70','#f4f1ee',58,'#f4d6e2',{n:'DRAGON FRUIT'}), beet:P('beet','beet','#8c1f45','#c22a66','7.5,1,0',52,'#d23a78',{n:'BEET'}), onion:P('onion','onion','#7a1642','#a8386a','#000000',52,'#e6c4dc',{n:'ONION'}), pepper:P('pepper','pepper','#e39a06','#f6c12a','#000000',55,'#f3c23a',{n:'PEPPER'}),
  chili:P('chili','chili','#c40e0a','#ef3a12','#000000',58,'#e8290e',{n:'CHILI',long:1}), pumpkin:P('pumpkin','pumpkin','#df6a0c','#f0a02c','#000000',62,'#f0922a',{n:'PUMPKIN'}), artichoke:P('artichoke','artichoke','#4c6a2a','#8aa04a','#6b3f68',58,'#b8c878',{n:'ARTICHOKE'}), star:P('star','star','#d9a80c','#f2d53a','#000000',56,'#ffe14a',{n:'STAR FRUIT'}),
  coconut:P('coconut','coconut','#5a3a1e','#f4f0ea','#000000',56,'#eef4f2',{n:'COCONUT'}), corn:P('corn','corn','#eba50f','#f7d24e','#000000',62,'#f6d768',{n:'CORN',long:1}), carrot:P('carrot','carrot','#e0600c','#f28a24','#000000',62,'#f58c28',{n:'CARROT',long:1}), peach:P('peach','peach','#f0a63c','#c93226','#000000',52,'#f7a640',{n:'PEACH'}),
  garlic:P('garlic','garlic','#a5709a','#f0e6d0','#000000',46,'#f2ecd2',{n:'GARLIC'}), romanesco:P('romanesco','romanesco','#6fa52c','#b7d35a','#000000',62,'#bcd873',{n:'ROMANESCO'}), passion:P('passion','passion','#3f1636','#6e2f56','#000000',48,'#f5a814',{n:'PASSION FRUIT'}), pear:P('pear','pear','#a9b132','#c8742c','#000000',54,'#eee6a0',{n:'PEAR'}),
  apple:P('apple','pear','#b41a1a','#e08a2c','#000000',50,'#f2eab4',{n:'APPLE'}), radish:P('beet','beet','#6f9e3a','#d51f63','1.3,0,0',44,'#f06a9a',{n:'RADISH'}), plum:P('peach','peach','#2f1c46','#5b2352','#000000',42,'#c8485a',{n:'PLUM'}), shroom:P('shroom','shroom','#b48a5c','#e6cfa8','#000000',50,'#e8dcc2',{n:'MUSHROOM'}),
  nest:P('nest','nest','#8a7a5a','#c8b48a','#000000',58,'#e0b24a',{n:'WASP NEST'}), leaf:P('leaf','leaf','#2c5a1a','#4f8a2a','#000000',50,'#6fae3a'), mint:P('leaf','leaf','#2f7a34','#5cae52','#000000',50,'#6fae3a'), pod:P('pod','pod','#3f7a1c','#7fb23a','#000000',54,'#a8d060'),
  grape:P('ball','ball','#3a1030','#7a2456','0.02,.02,.05',14,'#a03060'), green:P('ball','ball','#8aa632','#c6d468','0.02,.03,.01',14,'#c8dc70'), olive:P('ball','ball','#0c0a10','#1d1626','0.01,.01,.01',14,'#4a3a20'), cherry:P('ball','ball','#6e0512','#c21420','.03,.0,.0',14,'#c01020'), lychee:P('ball','ball','#dcd8d0','#f4f2ee','#000000',14,'#ffffff'),
  coin:P('coin','gold','#e8a92c','#ffd873','#000000',30,'#ffd060')
};
const FP = {}; const fruitProg = k => FP[k]||(FP[k] = prog(FV(0),fragFruit(KIND[k]),true));

/* ---- нарисовать один плод или кусок ----
   o: {f, p:[x,y,z], R:[9], s, c:[[nx,ny,nz,d]...], pv, q:сплющивание, seed, hi:подсветка} */
let LIGHT = {uSun:V.norm([-.55,.62,.62]),uSunC:[2.15,1.84,1.42],uSky:[.36,.48,.68],uGnd:[.34,.28,.22],uKey:[1,.6,.2],uBo:[.5,.2,.05]}, camV = [0,0,0,CAM];
const ZERO = [0,0,0], ONE = [1,1,1];
function fruitBegin(w, h){ camV = [CAM/w,CAM/h,0,CAM]; gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); bind(0,N3,gl.TEXTURE_3D); bind(1,C3,gl.TEXTURE_3D); }
function drawFruit(o){
  const f = typeof o.f === 'string' ? FR[o.f] : o.f, me = MESH[f.m], pr = fruitProg(f.k); if (!me || !pr.ready()) return false;
  const s = o.s||f.s, pv = o.pv||ZERO, q = o.q||ONE, e = V.add(M3.tp(o.R,[-o.p[0]/s,-o.p[1]/s,(CAM-o.p[2])/s]),ZERO); for (let i = 0; i < 3; i++) e[i] = e[i]/q[i]+pv[i];
  const c = o.c||[], pl = []; for (const a of c) pl.push(...a); while (pl.length < 16) pl.push(0,0,0,9);
  const fresh = pr.f !== frameN; pr.f = frameN; use(pr,fresh ? {...LIGHT,uCam:camV,uN:0,uV:1,uS:2} : null);
  if (c.length) gl.disable(gl.CULL_FACE); else gl.enable(gl.CULL_FACE);
  setU(pr,{uCa:f.ca,uCb:f.cb,uCc:f.cc,uR:o.R,uP:[...o.p,s],uPv:pv,uQ:q,uE:e,uC:pl,uK:c.length,uF:[time,o.seed||0,o.side||1,o.sh === undefined ? 1 : o.sh],uHi:o.hi||ZERO,uSh:0}); bind(2,me.s,gl.TEXTURE_3D);
  gl.bindVertexArray(me.va); gl.drawElements(gl.TRIANGLES,me.n,me.t,0); return true;
}
let frameN = 0;
