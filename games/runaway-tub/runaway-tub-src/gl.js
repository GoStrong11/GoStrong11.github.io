/* ================= ДВИЖОК КАРТИНКИ: свет, небо, склон, предметы, мех, частицы, постобработка ================= */
const glc = document.getElementById('g'), gl = glc.getContext('webgl2',{alpha:false,antialias:false,powerPreference:'high-performance'});
const V3 = '#version 300 es\nprecision highp float;precision highp int;';
const ENV = `uniform vec3 uEye,uSun,uSunC,uZen,uHor,uGnd,uGlo,uBn;uniform vec4 uE,uE2,uGl;uniform sampler2D NT;
#define T uE.z
#define LI uE.x
#define CAVE uE2.w
float S(float a,float b,float x){float t=clamp((x-a)/(b-a),0.,1.);return t*t*(3.-2.*t);}
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
vec3 sky(vec3 d){float h=max(d.y,0.),s=max(dot(d,uSun),0.);vec3 c=mix(uHor,uZen,pow(h,.5)*(1.6-.6*h));c+=uGlo*(pow(s,5.)*.55*exp(-h*2.6)+pow(s,42.)*.7);return mix(c,uGnd+uGlo*pow(s,8.)*.3,S(.03,-.22,d.y));}
vec3 tone(vec3 c){c*=uE.w;return pow(clamp((c*(2.51*c+.03))/(c*(2.43*c+.59)+.14),0.,1.),vec3(1./2.2));}
vec3 fog(vec3 c,vec3 P){vec3 d=P-uEye;float l=length(d),x=max(l-14.,0.)*uE.y;return mix(c,sky(d/l),1.-exp(-x*sqrt(x)));}
`;
const SHADOW = `uniform highp sampler2DShadow SH;in vec4 Q;float shd(){vec3 q=Q.xyz*.5+.5;float m=max(abs(Q.x),abs(Q.y));if(m>.98||q.z>1.)return 1.;q.z-=.0012;float s=0.,x=1.9/float(textureSize(SH,0).x),w=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))*1.571;for(int i=0;i<6;i++){float k=w+float(i)*2.4;s+=texture(SH,vec3(q.xy+vec2(cos(k),sin(k))*x*sqrt((float(i)+.7)/6.),q.z));}s/=6.;return mix(s,1.,S(.75,.98,m));}
`;
/* ---------- склон ---------- */
const GVS = V3+ENV+GLPATH+`layout(location=0)in vec3 a;uniform mat4 uVP,uSM;uniform float uS0;out vec3 P,N,R;out vec4 Q,G,K;out vec2 U;out float E;
void main(){float s=max(uS0+a.z,0.);vec4 q=pt(1,s),w=pt(3,s);float sg=a.x<0.?-1.:1.,u=a.x*q.x+sg*a.y,s2=s+.6;vec3 p=wp(u,s,q,w),pu=wp(u+.35,s,q,w),ps=wp(u,s2,pt(1,s2),pt(3,s2));P=p;N=normalize(cross(pu-p,ps-p));R=normalize(pu-p);U=vec2(u,s);E=abs(u)-q.x;G=pt(2,s);K=vec4(q.z,w.x,q.w,q.x);Q=uSM*vec4(p,1.);gl_Position=uVP*vec4(p,1.);}`;
const GFS = V3+ENV+SHADOW+`in vec3 P,N,R;in vec4 G,K;in vec2 U;in float E;out vec4 F;uniform float uCut;
void main(){if(U.y>uCut)discard;vec3 n=normalize(N),V=uEye-P;float dist=length(V);V/=dist;vec3 r=normalize(R),f=cross(n,r);float lod=S(75.,12.,dist),l2=S(34.,6.,dist),gs=0.;
vec4 a=texture(NT,U*.031),b=texture(NT,U*.19),c=texture(NT,U*.93);float tr=S(.6,-.6,E+(b.g-.5)*1.4),Ro=.75,rf=.12,ice=clamp(G.y*(1.-.45*S(.62,.8,a.g)),0.,1.);vec3 Em=vec3(0.),A;
// снег: укатанная трасса в рубчик, вокруг пухлый, с надувами
A=vec3(.76,.80,.87)*(.90+.14*b.r);float co=sin(U.x*17.5+.6*sin(U.y*.11))*tr*l2;vec2 w=vec2((b.g-.5)*.55*(1.-tr*.7)+co*.34+(c.b-.5)*.38*lod,(b.a-.5)*.42*(1.-tr*.6)+(c.g-.5)*.22*lod);A*=1.-.08*co*l2;A*=mix(vec3(1.),vec3(.70,.78,.90),S(.9,.1,abs(E-.15+(b.g-.5)*.8))*.75*(1.-K.x)*S(120.,40.,dist));
// скалы там, где круто
float rk=S(.80,.60,n.y+(b.r-.5)*.34+(a.a-.5)*.2)*S(1.2,4.,E)*(1.-G.z*.55)*(1.-K.x);if(rk>.01){vec4 d=texture(NT,vec2(P.y*.10,(U.x+U.y)*.016)),d2=texture(NT,vec2(P.y*.31+U.y*.05,U.y*.09));vec3 q=mix(vec3(.13,.115,.115),vec3(.36,.31,.29),d.r*.6+d2.g*.5)*(.6+.7*c.b);A=mix(A,q,rk);w=mix(w,vec2(d2.g-.5,d2.a-.5)*1.5,rk*lod);}
if(G.z>.01){ // луг
 float bl=texture(NT,vec2(U.x*3.1+.5*b.g,U.y*.62)).g,g=clamp(bl*.62*lod+c.b*.22+b.g*.30+.19*(1.-lod),0.,1.);vec3 q=mix(vec3(.030,.085,.014),vec3(.25,.42,.07),g)*(.72+.56*a.r);q=mix(q,mix(vec3(.17,.17,.05),vec3(.33,.37,.11),bl*.6+b.r*.4)*(.75+.4*c.g),tr*.50);vec2 fc=floor(U*1.7),fp=fract(U*1.7)-.5;float h=h1(fc);float fl=step(.80,h+.25*a.g)*S(.20,.10,length(fp-.3*vec2(h1(fc+3.)-.5,h1(fc+7.)-.5)))*(1.-tr)*l2;q=mix(q,h>.93?vec3(.85,.10,.07):h>.87?vec3(.95,.75,.12):vec3(.92,.90,.95),fl);float gk=G.z*(1.-rk);A=mix(A,q,gk);w=mix(w,vec2(c.b-.5,c.g-.5)*1.25*lod,gk);}
if(K.y>.01){ // мост: старые каменные плиты
 vec2 g=U*vec2(.72,.42);g.x+=.5*step(1.,mod(g.y,2.));vec2 q=abs(fract(g)-.5);float j=S(.44,.49,max(q.x,q.y)),h=h1(floor(g));vec3 q3=mix(vec3(.21,.19,.18),vec3(.40,.36,.32),h)*(.65+.6*c.b);if(E>.3)q3*=.55+.5*S(-7.,0.,-E);q3*=1.-.6*j*lod;float sn=S(.46,.66,b.r*.6+a.g*.45+.12*j);q3=mix(q3,vec3(.86,.89,.94),sn*.85);A=mix(A,q3,K.y);w=mix(w,vec2(h-.5,h1(floor(g)+5.)-.5)*.16+vec2(c.g-.5,c.b-.5)*.3*lod,K.y);}
if(ice>.01){ // лёд: трещины на двух глубинах
 vec2 pv=vec2(dot(V,r),dot(V,f))/max(dot(V,n),.25)*.05;float k1=abs(texture(NT,U*.052).a-.5),k2=abs(texture(NT,U*.083-pv*2.).r-.5);float cr=S(.022,.0,k1)*.7+S(.05,.0,k2)*.28;vec3 q=mix(vec3(.018,.15,.24),vec3(.10,.42,.52),a.r)+vec3(.42,.62,.66)*cr*lod;q=mix(q,vec3(.62,.78,.85),S(.60,.78,b.r)*.55);A=mix(A,q,ice);w=mix(w,(vec2(b.g,b.a)-.5)*.16,ice);Ro=mix(Ro,.10,ice);rf=mix(rf,1.,ice);}
float wa=G.w*S(.5,-.9,E+(b.g-.5)*1.6);if(wa>.01){ // река: струи, пена у берегов и на порогах
 float t=T*.62;vec4 q1=texture(NT,vec2(U.x*.09,U.y*.030-t*.22)),q2=texture(NT,vec2(U.x*.21+.3,U.y*.075-t*.60)),q3=texture(NT,vec2(U.x*.5,U.y*.11-t*.95));vec2 ww=vec2(q1.g-.5+(q2.g-.5)*.7,q1.a-.5+(q2.a-.5)*.7)*.62;float fo=S(.60,.80,q2.g*.55+q3.b*.42+.22*S(-2.2,.2,E)+.18*S(.62,.8,q1.r));vec3 q=mix(vec3(.012,.115,.125),vec3(.03,.24,.22),q1.r)+uSunC*.012;q=mix(q,vec3(.86,.93,.95),fo*.9);A=mix(A,q,wa);w=mix(w,ww,wa);Ro=mix(Ro,mix(.09,.7,fo),wa);rf=mix(rf,1.-.8*fo,wa);}
n=normalize(n+r*w.x+f*w.y);float ndl=dot(n,uSun),sh=shd()*(1.-K.x),soft=mix(ndl,(ndl+.30)/1.30,1.-max(ice,max(wa,rk)));float cl=.74+.26*S(.36,.6,texture(NT,P.xz*.0031+T*.004).r);vec3 L=uSunC*max(soft,0.)*sh*cl;
vec3 am=mix(uBn,uZen*.62+uHor*.5,n.y*.5+.5);am=mix(am,vec3(dot(am,vec3(.3,.55,.15))),.26);if(CAVE>.01||K.x>.01){ // в пещере светится сам лёд
 float sf=texture(NT,vec2(U.y*.0135,.3)).r,up=S(-1.,14.,P.y-uEye.y+3.);vec3 q=mix(vec3(.02,.10,.17),vec3(.10,.62,.80),S(.40,.72,sf)*(.35+.65*up)+.10);am=mix(am,q*1.15,K.x);Em+=vec3(.05,.42,.52)*pow(S(.45,.8,b.r*.5+sf*.6),2.)*K.x*.55*(.4+.6*S(-.5,3.,E));}
vec3 gd=uGl.xyz-P;float g2=dot(gd,gd);L+=vec3(1.,.42,.12)*uGl.w/(1.+g2*.5)*(.3+.7*max(dot(n,gd)/sqrt(g2),0.));
vec3 col=A*(L+am);float nv=max(dot(n,V),.03),fr=.03+.97*pow(1.-nv,5.);if(rf>.2){vec3 R2=reflect(-V,n);R2.y=abs(R2.y);vec3 er=mix(sky(R2),vec3(.06,.40,.52)*(.5+.8*a.g),K.x);col=mix(col,er,clamp(fr*rf*1.15,0.,.92));vec3 h=normalize(V+uSun);float s=pow(max(dot(n,h),0.),mix(420.,70.,Ro));col+=uSunC*s*sh*rf*2.2;gs+=s*sh*rf;}
else{ // искры на насте вспыхивают и гаснут, когда едешь мимо
 float g=texture(NT,U*2.9).b,sp=step(.965,fract(g*23.+dot(V,vec3(5.,9.,7.))*1.7))*step(.60,g)*S(26.,3.,dist)*max(1.-G.z-rk,0.);col+=uSunC*sp*sh*1.1+uZen*sp*.35;gs+=sp*sh*.8;col+=uSunC*pow(max(dot(-V,uSun),0.),6.)*.05*sh*A;}
col+=Em;F=vec4(tone(fog(col,P)),clamp(gs,0.,1.)*S(140.,20.,dist));}`;
/* ---------- предметы: одна форма рисуется сразу во всех местах ---------- */
const OVS = V3+ENV+`layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;layout(location=2)in vec4 aC;layout(location=4)in vec4 i0;layout(location=5)in vec4 i1;layout(location=6)in vec4 i2;layout(location=7)in vec4 iX;uniform mat4 uVP,uSM;out vec3 P,N,O,C;out vec4 Q,X;flat out int M;
#ifdef FUR
uniform vec2 uF;out float H;
#endif
void main(){vec3 p=aP;M=int(aC.w+.5);vec3 n=vec3(dot(i0.xyz,aN),dot(i1.xyz,aN),dot(i2.xyz,aN));O=aP;C=aC.rgb;X=iX;N=n;
#ifdef FUR
H=(float(gl_InstanceID)+1.)/uF.x;p+=aN*uF.y*H+vec3(0.,-.45,.25)*uF.y*H*H;
#endif
vec4 q=vec4(p,1.);vec3 w=vec3(dot(i0,q),dot(i1,q),dot(i2,q));if(M==1)w.xz+=sin(T*vec2(1.6,2.1)+w.xz*.35)*.018*p.y;P=w;Q=uSM*vec4(w,1.);gl_Position=uVP*vec4(w,1.);}`;
const OFS = V3+ENV+SHADOW+`in vec3 P,N,O,C;in vec4 X;flat in int M;out vec4 F;uniform vec4 uH;
#ifdef FUR
in float H;
#endif
vec3 env(vec3 d,float r){vec3 c=sky(vec3(d.x,abs(d.y),d.z)),g=(uBn*1.3+uSunC*.13)*(.35+1.1*S(.0,-.75,d.y));c=mix(g,c*1.15,S(-.06-r*.4,.06+r*.4,d.y));float a=atan(d.x,-d.z);c*=1.-(.62-.4*r)*S(.24+.12*sin(a*3.)+r*.2,.02,abs(d.y-.05));return mix(c,vec3(.30,.40,.46)*(.45+.9*max(d.y,0.)),CAVE)+vec3(1.,.55,.22)*LI*.35*S(.25,.0,abs(d.y-.10))*step(.55,fract(a*2.2))*(1.-r);}
void main(){vec3 n=normalize(N),V=uEye-P;float dist=length(V);V/=dist;vec3 A=pow(C*X.rgb,vec3(2.2)),Em=vec3(0.);float Ro=.8,Me=0.,cc=0.,tr=0.,gw=0.,ao=1.,wr=0.,sn=X.w;vec4 t=texture(NT,vec2(O.x+O.z*.73,O.y)*.33),t2=texture(NT,vec2(O.x-O.z*.6,O.y+O.z*.4)*1.3);
#ifdef FUR
vec3 bw=pow(abs(n),vec3(4.));bw/=bw.x+bw.y+bw.z;vec2 hu=O.xy+O.zy;float hr=(texture(NT,O.zy*uH.w).b*bw.x+texture(NT,O.xz*uH.w).b*bw.y+texture(NT,O.xy*uH.w).b*bw.z)*.75+texture(NT,hu*uH.w*.31).g*.35;float hc=H*.92+.06,ha=S(hc-.05,hc+.09,hr);if(ha<.02)discard;A*=(.38+.74*H)*(.72+.62*texture(NT,hu*.8).r);A=mix(A,A*1.5+.045,H*H*S(.35,.7,texture(NT,hu*2.1).g));wr=.35;tr=.25;Ro=.7;sn=0.;
#else
if(M==0){A*=.72+.5*t.r*(.7+.6*t2.b);}
else if(M==1){A*=.55+.9*t2.g;tr=.55;wr=.25;Ro=.8;ao=.55+.45*S(-.3,.6,N.y);}
else if(M==2){Ro=.22;cc=.75;tr=.28;wr=.2;A*=.93+.12*t.r;} // резина уток и глянцевая краска
else if(M==3){Me=1.;Ro=.24+.2*t.g;A*=.72+.45*t.r;}
else if(M==4){vec4 g=texture(NT,vec2((O.x+O.z)*1.15+O.y*.02,O.y*.10));A*=.68+.60*g.g*(.7+.5*t2.b);A*=1.-.45*S(.06,.0,abs(fract((O.x+O.z)*2.1)-.5)-.44+.0);Ro=.72;} // старое дерево
else if(M==5){vec4 g=texture(NT,vec2(O.y*.42,(O.x+O.z)*.12));A*=.5+.9*(g.r*.6+t2.g*.5);n=normalize(n+(vec3(t2.g,t2.a,t2.b)-.5)*.7);Ro=.85;} // камень
else if(M==6){float k=S(.03,.0,abs(t.a-.5));A=mix(vec3(.05,.30,.42),vec3(.55,.80,.88),pow(1.-abs(dot(n,V)),1.5)*.7+.25*t2.r)+k*.25;Em=vec3(.03,.30,.40)*(.25+CAVE*.75)*(.4+.6*t.r);Ro=.08;cc=1.;tr=.5;sn*=.6;} // лёд
else if(M==7){float fk=X.w>1.5?.86+.14*sin(T*9.+O.x*7.):1.;Em=A*(.05+2.5*LI*LI)*fk;A*=.3;Ro=.15;cc=.6;gw=LI*LI*.85;sn=0.;} // окна и лампы
else if(M==8){ // глаз: веко опускается сверху
 float lid=uH.x*2.4-1.2;if(O.y>-lid*uH.z){A=pow(vec3(.36,.25,.16),vec3(2.2));Ro=.7;}else{float r=length(O.xy-uH.xy*vec2(0.,0.));A=mix(vec3(.010,.007,.006),vec3(.16,.07,.02),S(.55,.95,r/uH.z)*.6);Ro=.04;cc=1.;}sn=0.;}
else if(M==9){ // кованая медь: вмятины от молотка, зелень в углублениях
 vec2 hu=vec2(abs(n.x)>abs(n.z)?O.z:O.x+3.,O.y*1.1)*10.5;vec2 ic=floor(hu),fc=fract(hu);float d1=9.;vec2 dv=vec2(0.);for(int j=0;j<9;j++){vec2 g=vec2(float(j%3)-1.,float(j/3)-1.),o=g+.5+.95*(vec2(h1(ic+g),h1(ic+g+9.))-.5)-fc;float d=dot(o,o);if(d<d1){d1=d;dv=o;}}vec3 tx=normalize(vec3(n.z,0.,-n.x)+1e-4);n=normalize(n-(tx*dv.x+cross(n,tx)*dv.y)*.62*S(.60,.22,sqrt(d1))*S(.8,.2,abs(N.y)));float pt=S(.64,.84,t.r*.6+t2.g*.3+.30*S(.25,-.05,O.y));A=mix(A*(.85+.4*t2.r),vec3(.10,.30,.24),pt*.55);Me=1.-pt*.6;Ro=.17+.45*pt+.10*t.g;Em=vec3(1.,.16,.02)*uH.y*(.35+.65*S(.7,.0,O.y))*1.6;gw=uH.y*.7;sn=0.;}
else if(M==10){ // вода в ванне
 vec4 q=texture(NT,P.xz*.0+O.xz*.30+vec2(T*.09,-T*.05)),q2=texture(NT,O.xz*.62-vec2(T*.13,T*.10));n=normalize(n+vec3(q.g+q2.g-1.,0.,q.a+q2.a-1.)*(.35+uH.y*1.2));A=mix(vec3(.03,.30,.32),vec3(.10,.55,.52),q.r);Ro=.05;cc=1.;float fm=S(.60,.72,q.r*.55+q2.b*.35+.30*S(.62,1.,C.r)+uH.y*.22);A=mix(A,vec3(.93,.96,.97),fm);cc*=1.-fm;Ro=mix(Ro,.8,fm);tr=.3;sn=0.;}
else if(M==11){float q=t2.b*.6+texture(NT,vec2(O.x+O.z,O.y)*4.).b*.6;A*=.55+.75*q;wr=.35;Ro=.95;sn=0.;} // махровая ткань
else if(M==12){Ro=.10;cc=1.;A*=.95+.08*t.r;A=mix(A,vec3(.20,.13,.09),S(.70,.80,t.g*.7+t2.b*.25)*.5);} // фаянс и эмаль со сколами
else if(M==13){Me=.55;Ro=.16;float r=length(O.xy);A*=1.-.45*S(.035,.0,abs(r-.30))-.45*S(.03,.0,abs(abs(O.x)+abs(O.y)*.7-.13));Em=A*vec3(.42,.36,.30);gw=.12;sn=0.;} // жетон
else if(M==14){A=vec3(.78,.82,.89)*(.90+.14*t.r);n=normalize(n+(vec3(t2.b,t2.g,t2.a)-.5)*.45);wr=.3;tr=.15;} // ком снега, пена
else if(M==15){Em=A*2.4*uH.y;A*=.4;gw=uH.y;}
if(sn>.01){float k=M==1?S(.17,.33,C.g+(t2.g-.5)*.16)*S(-.35,.3,N.y+(t2.b-.5)*.5)*sn*.92:S(.38,.66,n.y+(t.g-.5)*.6)*sn;A=mix(A,vec3(.76,.81,.89),k);Ro=mix(Ro,.8,k);Me*=1.-k;cc*=1.-k;wr=mix(wr,.3,k);tr*=1.-k;}
#endif
float ndl=dot(n,uSun),sh=shd()*(1.-CAVE);vec3 L=uSunC*(max((ndl+wr)/(1.+wr),0.)*sh+tr*pow(max(dot(-V,uSun)*.5+.5,0.),3.)*.5*(1.-CAVE)*mix(.3,1.,sh));vec3 am=mix(uBn,uZen*.62+uHor*.5,n.y*.5+.5);am=mix(am,mix(vec3(.10,.20,.27),vec3(.40,.68,.80),n.y*.5+.5),CAVE)*ao;am+=vec3(1.,.50,.20)*LI*.20*(.6-.4*n.y)+uSunC*.055*(1.-CAVE)*(1.-abs(n.y));
vec3 gd=uGl.xyz-P;float g2=dot(gd,gd);L+=vec3(1.,.42,.12)*uGl.w/(1.+g2*.6)*(.4+.6*max(dot(n,gd)/sqrt(g2+.01),0.));
vec3 col=A*(1.-Me)*(L+am);float nv=max(dot(n,V),.03);if(Me+cc>.01){vec3 F0=mix(vec3(.04),A,Me),Fr=F0+(max(vec3(1.-Ro),F0)-F0)*pow(1.-nv,5.),h=normalize(V+uSun);float a2=Ro*Ro;a2=max(a2*a2,.0006);float nh=max(dot(n,h),0.),D=nh*nh*(a2-1.)+1.;D=min(a2/(3.14*D*D),26.);col+=Fr*env(reflect(-V,n),Ro)*max(Me,cc)*mix(.5,1.,ao);vec3 sp=F0*uSunC*D*max(ndl,0.)*sh*.5;col+=sp;gw+=min(dot(sp,vec3(.12)),.5);}
else col+=(uZen*.5+uHor*.4)*pow(1.-nv,4.)*.35*(1.-CAVE)+uSunC*pow(1.-nv,3.)*max(dot(-V,uSun),0.)*.35*sh;

#ifdef FUR
F=vec4(tone(fog(col+Em,P)),ha);
#else
F=vec4(tone(fog(col+Em,P)),clamp(gw,0.,1.));
#endif
}`;
const SVS = V3+`layout(location=0)in vec3 aP;layout(location=4)in vec4 i0;layout(location=5)in vec4 i1;layout(location=6)in vec4 i2;uniform mat4 uVP;void main(){vec4 q=vec4(aP,1.);gl_Position=uVP*vec4(dot(i0,q),dot(i1,q),dot(i2,q),1.);}`, SFS = V3+'out vec4 F;void main(){F=vec4(1.);}';
/* ---------- небо: хребты, облачное море внизу, солнце, луна, звёзды, сияние ---------- */
const QVS = V3+'layout(location=0)in vec2 a;out vec2 v;void main(){v=a;gl_Position=vec4(a,.99999,1.);}';
const KFS = V3+ENV+`in vec2 v;out vec4 F;uniform mat4 uIV;uniform vec4 uK;
float rg(float a,float k,float o){float x=texture(NT,vec2(a*k,o)).r,y=texture(NT,vec2(a*k*3.,o+.37)).g;return (1.-abs(2.*x-1.))*.62+(1.-abs(2.*y-1.))*.24+texture(NT,vec2(a*k*11.,o+.71)).g*.06;}
void main(){vec4 q=uIV*vec4(v,1.,1.);vec3 d=normalize(q.xyz/q.w);if(CAVE>.98){F=vec4(tone(vec3(.03,.3,.4)),0.);return;}vec3 c=sky(d);float s=max(dot(d,uSun),0.),g=0.,nt=uE2.x,a=atan(d.x,-d.z)/6.28318;
if(d.y>-.02){vec2 st=d.xz/(d.y+.35)*30.;float r=h1(floor(st));vec2 so=fract(st)-.5;c+=vec3(.9,.95,1.)*step(.95,r)*S(.12,.0,length(so))*(.5+.5*sin(T*2.+r*90.))*nt*S(.02,.25,d.y)*1.5;
if(nt>.3){float x=a*9.+.35*sin(a*21.+T*.13),b=texture(NT,vec2(x*.13,T*.006)).r,h=S(.10,.24,d.y)*S(.75,.25,d.y);float ry=pow(texture(NT,vec2(a*7.+T*.004,.2)).g,2.);c+=mix(vec3(.05,.75,.42),vec3(.42,.15,.75),S(.15,.55,d.y))*S(.42,.70,b)*h*ry*nt*uK.w*1.5;}
float sd=S(.9993,.9997,s)*(1.-nt);c+=uSunC*sd*7.;g=sd;if(nt>.05){vec3 e1=normalize(cross(uSun,vec3(0.,1.,0.))),e2=cross(e1,uSun);vec2 u=vec2(dot(d,e1),dot(d,e2))/.042;float l=length(u),k=S(1.,.94,l)*step(0.,dot(d,uSun));c=mix(c,vec3(.95,.93,.86)*(.7+.6*texture(NT,u*.15+.2).r)*1.6,k*nt);c+=vec3(.4,.5,.75)*nt*exp(-max(l-1.,0.)*.6)*.25;g=max(g,k*nt*.5);}
vec2 u=d.xz/(d.y+.16)*.13;float f=texture(NT,u*.42+T*.0012).r*.62+texture(NT,u*1.25-T*.0018).g*.38,f2=texture(NT,(u+uSun.xz*.05)*.42+T*.0012).r*.62+texture(NT,(u+uSun.xz*.05)*1.25-T*.0018).g*.38;float k=S(uK.z,uK.z+.22,f)*S(.02,.2,d.y);vec3 cl=mix(uHor,uZen,.25)*1.05+uSunC*(.13*clamp((f-f2)*5.+.5,0.,1.)+.4*pow(s,7.));c=mix(c,cl,k*.85);}
// далёкие хребты: снег сверху, тень на гранях
for(int i=0;i<2;i++){float o=i==0?.13:.62,sc=i==0?2.:3.,H=(rg(a,sc,o)-.40)*(i==0?.40:.30)*uK.y-(i==0?.0:.055);if(d.y<H&&d.y>-.30){float y=(H-d.y)*5.,e=.010;vec2 q0=vec2(a*sc*6.+y*.22*sin(a*60.),y*.34+o),dq=vec2(e*sc*2.4,.012);float n1=texture(NT,q0).r*.6+texture(NT,q0*3.7).g*.4,n2=texture(NT,q0+dq).r*.6+texture(NT,(q0+dq)*3.7).g*.4,lt=clamp((n1-n2)*5.5+.45,0.,1.);vec3 sw=mix(uZen*.7+uHor*.35,uSunC*.62+uHor*.4,lt*(.4+.6*S(-.1,.15,H-d.y+.1))),ro=mix(uZen*.35+uHor*.18,uSunC*.16+uHor*.15,lt);vec3 m=mix(ro,sw,S(.30,.55,n1+(d.y-.02)*3.+.12));c=mix(c,mix(m,sky(vec3(d.x,.012,d.z)),(i==0?.50:.24)+.5*S(.05,-.08,d.y)),S(.0,.0022,H-d.y));g*=0.;}}
// внизу: облачное море (uK.x — высота над ним) или настоящее море
if(d.y<-.004){float t=uK.x/-d.y;vec2 h=uEye.xz+d.xz*t;float far=exp(-t*.0011);if(uE2.z>.01){vec2 w=h*.02;vec4 x=texture(NT,w+T*.01),y=texture(NT,w*3.1-T*.013);vec3 n=normalize(vec3((x.g+y.g-1.)*.30,1.,(x.a+y.a-1.)*.30)),r=reflect(d,n);r.y=abs(r.y);vec3 se=mix(vec3(.012,.10,.15),sky(r),.12+.75*pow(1.-max(-dot(d,n),0.),3.));float sp=pow(max(dot(r,uSun),0.),90.);se+=uSunC*sp*1.3;g=sp*uE2.z*.8;c=mix(c,mix(uHor*1.02,se,far),uE2.z*S(.0,-.012,d.y));}
if(uE2.z<.99){vec2 w=h*.0011;float f0=texture(NT,w+T*.0015).r;t*=1.-.42*f0;h=uEye.xz+d.xz*t;w=h*.0011;f0=texture(NT,w+T*.0015).r;w=(uEye.xz+d.xz*uK.x*(1.-.42*f0)/-d.y)*.0011;float f=texture(NT,w+T*.0015).r*.6+texture(NT,w*3.3-T*.002).g*.3+texture(NT,w*11.).b*.1,f2=texture(NT,w+uSun.xz*.030+T*.0015).r*.6+texture(NT,w*3.3+uSun.xz*.05-T*.002).g*.3+.05;vec3 cc=uGnd*(.42+.95*f)+uSunC*.24*clamp((f-f2)*4.+.35,0.,1.)+uGlo*pow(s,5.)*.30;c=mix(c,mix(uGnd+uGlo*pow(s,8.)*.3,cc,far*.85),(1.-uE2.z)*S(-.0,-.06,d.y));}}
F=vec4(tone(c),clamp(g,0.,1.));}`;
/* ---------- частицы ---------- */
const PVS = V3+`layout(location=0)in vec2 a;layout(location=1)in vec4 p;layout(location=2)in vec4 c;layout(location=3)in vec4 k;layout(location=4)in vec3 e;uniform mat4 uVP;uniform vec3 uR,uU,uEye;out vec2 u;out vec4 co;out vec3 P;out float sd;flat out int t;
void main(){t=int(k.x+.5);u=a;co=c;sd=k.z;float cs=cos(k.y),sn=sin(k.y);vec2 q=vec2(a.x*cs-a.y*sn,a.x*sn+a.y*cs)*p.w;vec3 w=p.xyz;if(t==5){vec3 n=normalize(e),x=normalize(cross(n,vec3(.1,.0,1.))),y=cross(n,x);w+=x*q.x+y*q.y;}else if(t==1||t==6){vec3 d=normalize(e),s=normalize(cross(d,w-uEye));w+=d*a.y*k.w+s*a.x*p.w;}else w+=uR*q.x+uU*q.y;P=w;gl_Position=uVP*vec4(w,1.);}`;
const PFS = V3+ENV+`in vec2 u;in vec4 co;in vec3 P;in float sd;flat in int t;uniform vec3 uR,uU;out vec4 F;
void main(){float r=length(u),a=0.;vec3 c=co.rgb;
if(t==0){if(r>1.)discard;float n1=texture(NT,u*.15+sd).r,n2=texture(NT,u*.42+sd*3.1).g;a=S(1.,.2,r+(n1-.5)*.9)*S(.10,.60,n2+.4*(1.-r)+.12);vec3 n=normalize(uR*u.x+uU*u.y+cross(uR,uU)*sqrt(max(0.,1.-r*r)));vec3 l=uSunC*(max(dot(n,uSun),0.)*.5+.18+.35*pow(max(dot(normalize(P-uEye),uSun),0.),4.))*(1.-CAVE)+mix(uZen*.6+uHor*.55,vec3(.10,.5,.62),CAVE)*(.85+.3*n.y);l+=vec3(1.,.42,.12)*uGl.w*.5/(1.+dot(uGl.xyz-P,uGl.xyz-P)*.4);c=tone(fog(c*c*l*(.75+.5*n1),P));a*=co.a*S(2.,10.5,length(P-uEye));F=vec4(c*a,a);return;} // снежная пыль и пар
if(t==1){a=pow(max(0.,1.-abs(u.x)),1.5)*S(-1.,.8,u.y)*S(1.,.85,u.y)*co.a;F=vec4(c*a,0.);return;} // искра-полоса
if(t==2){if(r>1.)discard;vec3 n=normalize(uR*u.x+uU*u.y+cross(uR,uU)*sqrt(1.-r*r));float s=pow(max(dot(normalize(normalize(uEye-P)+uSun),n),0.),30.);c=c*c*(uZen+uHor*.6+uSunC*.3)*(.6+.5*n.y)+uSunC*s+uHor*pow(r,4.)*.6;F=vec4(tone(c)*co.a,co.a);return;} // капля
if(t==3){a=pow(max(0.,1.-r),2.3)*co.a;F=vec4(c*a,0.);return;} // свечение
if(t==4){float l=length(vec2(u.x*(sd>5.?15.:1.5+.6*u.y),u.y));if(l>1.)discard;c=c*c*(uSunC*.6+uHor)*(.7+.4*u.y);a=co.a*S(1.5,4.,length(P-uEye));F=vec4(tone(c)*a,a);return;} // лист, лепесток, соломинка
if(t==5){a=sd>.5?S(.20,.0,abs(r-.78))*co.a:S(1.,.1,r)*co.a;F=sd>.5?vec4(c*a,a*.3):vec4(c*a,a);return;} // круг на снегу
if(t==6){a=S(1.,.0,abs(u.x))*S(1.,.3,abs(u.y))*co.a;F=vec4(c*a,a*.4);return;} // снежинка на лету
if(t==7){if(r>1.)discard;float k=pow(r,5.);vec3 i=.5+.5*cos(6.28*(vec3(0.,.33,.67)+r*1.3+sd+u.y*.6));a=(k*.75+.05)*co.a;float gl=S(.16,.04,length(u-vec2(-.42,.45)))+.5*S(.10,.02,length(u-vec2(.35,-.5)));F=vec4((mix(vec3(1.),i,.6)*a+gl*co.a),a*.5);return;} // мыльный пузырь
if(t==8){float w=1.-abs(u.x);a=w*S(-1.,-.2,u.y)*S(1.,.2,u.y)*co.a;F=vec4(c*a,0.);return;}
F=vec4(0.);}`;
/* ---------- борозда за ванной ---------- */
const TVS = V3+'layout(location=0)in vec3 p;layout(location=1)in vec4 k;uniform mat4 uVP;out vec4 K;out vec3 P;void main(){K=k;P=p;gl_Position=uVP*vec4(p,1.);}';
const TFS = V3+ENV+`uniform float uL;in vec4 K;in vec3 P;out vec4 F;void main(){float x=abs(K.x),n=texture(NT,vec2(K.x*.22,K.y*.12)).g,a=K.z*S(1.,.80,x+(n-.5)*.25)*S(.1,3.2,uL-K.y+(n-.5)*1.5);vec3 c;if(K.w<.5){float d=S(.75,.35,x);vec3 sh=uZen*.40+uHor*.34;c=mix(uSunC*.34+uZen*.5+uHor*.45,sh,d*(.75+.3*n));a*=mix(.55,.80,d);}else if(K.w<1.5){c=vec3(.75,.92,1.)*(uHor*.6+uZen*.4+vec3(.05,.12,.15)*CAVE*4.);a*=S(.10,.0,abs(x-.62))*.6+S(.62,.75,n)*.35;}else if(K.w<2.5){c=(uSunC*.4+uHor*.8+uZen*.4);a*=S(.38,.62,n+.25*x)*.85;}else{c=vec3(.16,.11,.05)*(uSunC*.5+uHor);a*=.5*S(.9,.4,x);}F=vec4(tone(fog(c,P))*a,a);}`;
/* ---------- постобработка ---------- */
const BFS = V3+`in vec2 v;out vec4 F;uniform sampler2D TX;uniform vec2 uD;uniform float uM;void main(){vec2 u=v*.5+.5;if(uM<.5){vec4 c=(texture(TX,u+uD)+texture(TX,u-uD)+texture(TX,u+vec2(uD.x,-uD.y))+texture(TX,u+vec2(-uD.x,uD.y)))*.25;float l=max(c.r,max(c.g,c.b));F=vec4(c.rgb*(c.a*1.35+smoothstep(.93,1.,l)*.16),1.);}else{vec3 c=texture(TX,u).rgb*.227;c+=(texture(TX,u+uD*1.385).rgb+texture(TX,u-uD*1.385).rgb)*.316;c+=(texture(TX,u+uD*3.231).rgb+texture(TX,u-uD*3.231).rgb)*.0703;F=vec4(c,1.);}}`;
// капли на стекле, размытие скорости, белый край лавины, цвет времени суток
const CFS = V3+`in vec2 v;out vec4 F;uniform sampler2D T0,T1,T2;uniform vec4 uA,uB,uFl,uEd;uniform vec3 uShd,uHi;float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
void main(){vec2 u=v*.5+.5;float dr=0.;if(uB.y>.01){vec2 g=u*vec2(6.,11.);g.y+=.25*uB.z*h1(floor(g.xx*vec2(1.,0.)));vec2 i=floor(g),f=fract(g)-.5;float h=h1(i),r=.06+.20*h1(i+3.)*h1(i+5.);vec2 o=f-(vec2(h,h1(i+7.))-.5)*.5;o.y*=1.12+.25*step(.0,o.y);float q=length(o)/r,k=smoothstep(1.,.86,q)*step(1.-uB.y*.6,h1(i+11.));u-=o*k*vec2(.34,.20)*(1.+q*q);dr=k*(.9*smoothstep(.34,.12,length(o/r-vec2(-.38,.42)))+.30*smoothstep(.2,1.,q)*smoothstep(.2,-.9,o.y/r)-.85*smoothstep(.62,1.,q)*smoothstep(-.3,.6,o.y/r));}
vec2 c=u-vec2(.5,.46);float r=dot(c*vec2(1.,.82),c*vec2(1.,.82));vec3 k;if(uA.y*r>.010){k=vec3(0.);float j=h1(v*317.+uA.w);for(int i=0;i<6;i++)k+=texture(T0,vec2(.5,.46)+c*(1.-uA.y*r*(float(i)+j*.8)*.26)).rgb;k/=6.;}else{float ab=uA.x*r;k=vec3(texture(T0,u+c*ab).r,texture(T0,u).g,texture(T0,u-c*ab).b);}
vec3 b=texture(T1,u).rgb*.6+texture(T2,u).rgb*.75;k+=b*(1.-k*.65)*uA.z+dr*.35;k=clamp(k,0.,1.);k=mix(k,k*k*(3.-2.*k),.22);float l=dot(k,vec3(.3,.59,.11));k=mix(vec3(l),k,uB.x);k+=uShd*(1.-l)*(1.-l)+uHi*l;k*=1.-.30*smoothstep(.16,.62,r);
k=mix(k,uEd.rgb,uEd.a*smoothstep(.05,.36,r+.05*(h1(floor(v*30.))-.5)*0.));k+=(h1(v*431.+fract(uA.w))-.5)*.014;k=mix(k,uFl.rgb,uFl.a);F=vec4(k,1.);}`;

/* ---------- программы, текстуры, цели ---------- */
function prog(vs, fs, id){ const p = gl.createProgram(), o = {p, l:{}, id, sh:[]}; for (const [t,s] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]) { const h = gl.createShader(t); gl.shaderSource(h,s); gl.compileShader(h); gl.attachShader(p,h); o.sh.push(h); } gl.linkProgram(p); return o; }
let pext; const ready = o => o.ok || !pext || gl.getProgramParameter(o.p,pext.COMPLETION_STATUS_KHR); // готова ли программа: спрашиваем, не останавливая заставку
function use(o){ if (!o.ok) { if (!gl.getProgramParameter(o.p,gl.LINK_STATUS)) throw new Error('shader '+o.id+': '+gl.getShaderInfoLog(o.sh[0])+gl.getShaderInfoLog(o.sh[1])+gl.getProgramInfoLog(o.p)); o.ok = true; } gl.useProgram(o.p); return n => n in o.l ? o.l[n] : (o.l[n] = gl.getUniformLocation(o.p,n)); }
function newTex(w, h, o={}){ const t = gl.createTexture(), G = gl.TEXTURE_2D; gl.activeTexture(gl.TEXTURE15); gl.bindTexture(G,t); if (o.depth) gl.texImage2D(G,0,gl.DEPTH_COMPONENT24,w,h,0,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null); else if (o.float) gl.texImage2D(G,0,gl.RGBA32F,w,h,0,gl.RGBA,gl.FLOAT,o.float); else gl.texImage2D(G,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,o.data||null);
  const P = (a, b) => gl.texParameteri(G,a,b), r = o.rep ? gl.REPEAT : gl.CLAMP_TO_EDGE, f = o.float ? gl.NEAREST : gl.LINEAR; P(gl.TEXTURE_WRAP_S,r); P(gl.TEXTURE_WRAP_T,r); P(gl.TEXTURE_MAG_FILTER,f); P(gl.TEXTURE_MIN_FILTER,o.mip ? gl.LINEAR_MIPMAP_LINEAR : f); if (o.depth) { P(gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE); P(gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL); } if (o.mip) { gl.generateMipmap(G); const e = gl.getExtension('EXT_texture_filter_anisotropic'); if (e) gl.texParameterf(G,e.TEXTURE_MAX_ANISOTROPY_EXT,4); } return t; }
const bind = (u, n, i, t) => { gl.activeTexture(gl.TEXTURE0+i); gl.bindTexture(gl.TEXTURE_2D,t); gl.uniform1i(u(n),i); };
const fbOf = (tex, dep) => { const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER,f); if (tex) gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,0); if (dep) gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,dep,0); return f; };
let GP, OP, FP, SP, KP, PP, TP, BP, CP, NTEX, PTEX, qVAO, SMAP, sFB, SMN = 1024, RT = {}, rw = 0, rh = 0;
const freeRT = R => { for (const k in R) { const o = R[k]; if (o.f) gl.deleteFramebuffer(o.f); if (o.t) gl.deleteTexture(o.t); (o.r||[]).forEach(r => gl.deleteRenderbuffer(r)); } };
function sizeSM(n){ if (SMAP) { if (n === SMN) return; gl.deleteFramebuffer(sFB.f); gl.deleteTexture(SMAP); } SMN = n; SMAP = newTex(n,n,{depth:1}); sFB = {f:fbOf(null,SMAP), w:n, h:n}; gl.drawBuffers([gl.NONE]); } // карта теней: крупная на быстрых телефонах
function sizeGL(w, h){ freeRT(RT); rw = w; rh = h; const mk = (w,h) => { w = Math.max(4,w|0); h = Math.max(4,h|0); const t = newTex(w,h); return {t, f:fbOf(t), w, h}; }; RT = {scn:mk(w,h), b1:mk(w/4,h/4), b2:mk(w/4,h/4), c1:mk(w/16,h/16), c2:mk(w/16,h/16)};
  const rb = (f, s) => { const r = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER,r); gl.renderbufferStorageMultisample(gl.RENDERBUFFER,s,f,w,h); return r; }, ms = Math.min(save.q > 1 ? 4 : 2,gl.getParameter(gl.MAX_SAMPLES)), f = gl.createFramebuffer(), c = rb(gl.RGBA8,ms), d = rb(gl.DEPTH_COMPONENT24,ms); gl.bindFramebuffer(gl.FRAMEBUFFER,f); gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.RENDERBUFFER,c); gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,d); RT.ms = {f, w, h, r:[c,d]}; }
const to = o => { gl.bindFramebuffer(gl.FRAMEBUFFER,o ? o.f : null); gl.viewport(0,0,o ? o.w : glc.width,o ? o.h : glc.height); };
const quad = () => { gl.bindVertexArray(qVAO); gl.drawArrays(gl.TRIANGLE_STRIP,0,4); };
/* ---------- матрицы ---------- */
const mul = (a, b) => { const o = new Float32Array(16); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) o[i*4+j] = a[j]*b[i*4]+a[4+j]*b[i*4+1]+a[8+j]*b[i*4+2]+a[12+j]*b[i*4+3]; return o; };
const sub = (a, b) => [a[0]-b[0],a[1]-b[1],a[2]-b[2]], add = (a, b, k=1) => [a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k], dot = (a, b) => a[0]*b[0]+a[1]*b[1]+a[2]*b[2], cross = (a, b) => [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]], nrm = a => { const l = Math.sqrt(a[0]*a[0]+a[1]*a[1]+a[2]*a[2])||1; return [a[0]/l,a[1]/l,a[2]/l]; }, lerp3 = (a, b, t) => [mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)];
function lookAt(e, t, up){ const z = nrm(sub(e,t)), x = nrm(cross(up,z)), y = cross(z,x); return {m:new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot(x,e),-dot(y,e),-dot(z,e),1]), x, y, z}; }
const persp = (f, a, n, r) => { const t = 1/Math.tan(f/2); return new Float32Array([t/a,0,0,0,0,t,0,0,0,0,(r+n)/(n-r),-1,0,0,2*r*n/(n-r),0]); }, ortho = (s, n, f) => new Float32Array([1/s,0,0,0,0,1/s,0,0,0,0,-2/(f-n),0,0,0,-(f+n)/(f-n),1]);
function invert(m){ const r = new Float32Array(16), b = []; for (let i = 0; i < 4; i++) b.push([m[i],m[4+i],m[8+i],m[12+i],...[0,1,2,3].map(j => i === j ? 1 : 0)]); for (let c = 0; c < 4; c++) { let p = c; for (let i = c+1; i < 4; i++) if (abs(b[i][c]) > abs(b[p][c])) p = i; [b[c],b[p]] = [b[p],b[c]]; const d = b[c][c]||1e-9; for (let j = 0; j < 8; j++) b[c][j] /= d; for (let i = 0; i < 4; i++) if (i !== c) { const k = b[i][c]; for (let j = 0; j < 8; j++) b[i][j] -= k*b[c][j]; } } for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) r[j*4+i] = b[i][4+j]; return r; }
// положение предмета 3x4 строками: опора {p,x,y,z}, затем поворот вокруг вертикали a, наклон вперёд q, крен r, размер s
const FR0 = {p:[0,0,0], x:[1,0,0], y:[0,1,0], z:[0,0,1]};
function mat(F, a=0, q=0, r=0, s=1, o=[0,0,0], sx=1, sy=1, sz=1){ const ca = cos(a), sa = sin(a), cp = cos(q), sp = sin(q), cr = cos(r), sr_ = sin(r), X = [(ca*cr+sa*sp*sr_),cp*sr_,(-sa*cr+ca*sp*sr_)], Y = [(-ca*sr_+sa*sp*cr),cp*cr,(sa*sr_+ca*sp*cr)], Z = [sa*cp,-sp,ca*cp], m = new Float32Array(12); for (let i = 0; i < 3; i++) { m[i*4] = (F.x[i]*X[0]+F.y[i]*X[1]+F.z[i]*X[2])*s*sx; m[i*4+1] = (F.x[i]*Y[0]+F.y[i]*Y[1]+F.z[i]*Y[2])*s*sy; m[i*4+2] = (F.x[i]*Z[0]+F.y[i]*Z[1]+F.z[i]*Z[2])*s*sz; m[i*4+3] = F.p[i]+F.x[i]*o[0]+F.y[i]*o[1]+F.z[i]*o[2]; } return m; }
const mfr = m => ({p:[m[3],m[7],m[11]], x:[m[0],m[4],m[8]], y:[m[1],m[5],m[9]], z:[m[2],m[6],m[10]]}); // из положения снова опора: для деталей на детали

/* ---------- частицы: одна пачка за кадр ---------- */
const PN = 1400, pA = new Float32Array(PN*15), pB = new Float32Array(PN*15); let pn = 0, pAdd = 0, pVAO, pBuf;
function pq(k, x, y, z, s, c, a, rot=0, seed=0, len=0, dx=0, dy=1, dz=0){ if (a <= .004) return; const ad = k === 1 || k === 3 || k === 8, A = ad ? pB : pA; if ((ad ? pAdd : pn) >= PN) return; let p = (ad ? pAdd++ : pn++)*15; A[p] = x; A[p+1] = y; A[p+2] = z; A[p+3] = s; A[p+4] = c[0]; A[p+5] = c[1]; A[p+6] = c[2]; A[p+7] = a; A[p+8] = k; A[p+9] = rot; A[p+10] = seed; A[p+11] = len; A[p+12] = dx; A[p+13] = dy; A[p+14] = dz; }
/* ---------- предметы: форма и её места ---------- */
let gVAO, gN = 0; const ISZ = 16;
function newMesh(v, ix, cap=64){ const vao = gl.createVertexArray(), vb = gl.createBuffer(), ib = gl.createBuffer(), nb = gl.createBuffer(), big = v.length/10 > 65535; gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER,vb); gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(v),gl.STATIC_DRAW); [[0,3,0],[1,3,12],[2,4,24]].forEach(([l,n,o]) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l,n,gl.FLOAT,false,40,o); });
  gl.bindBuffer(gl.ARRAY_BUFFER,nb); gl.bufferData(gl.ARRAY_BUFFER,cap*ISZ*4,gl.DYNAMIC_DRAW); for (let i = 0; i < 4; i++) { gl.enableVertexAttribArray(4+i); gl.vertexAttribPointer(4+i,4,gl.FLOAT,false,ISZ*4,i*16); gl.vertexAttribDivisor(4+i,1); } gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,big ? new Uint32Array(ix) : new Uint16Array(ix),gl.STATIC_DRAW); gl.bindVertexArray(null); let r = 0; for (let i = 0; i < v.length; i += 10) r = Math.max(r,v[i]*v[i]+v[i+1]*v[i+1]+v[i+2]*v[i+2]); return {vao, nb, kn:0, n:ix.length, ty:big ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT, cap, d:new Float32Array(cap*ISZ), k:0, r:Math.sqrt(r)}; }
const ONE = [1,1,1,0]; let used = [];
function inst(m, M, x=ONE){ if (!m || m.k >= m.cap) return; if (!m.k) used.push(m); const o = m.k++*ISZ; m.d.set(M,o); m.d.set(x,o+12); if (inNear) m.kn = m.k; }
function initGL(){
  qVAO = gl.createVertexArray(); gl.bindVertexArray(qVAO); const qb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER,qb); gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
  pVAO = gl.createVertexArray(); gl.bindVertexArray(pVAO); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0); pBuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER,pBuf); gl.bufferData(gl.ARRAY_BUFFER,pA.byteLength,gl.DYNAMIC_DRAW); [[1,4,0],[2,4,16],[3,4,32],[4,3,48]].forEach(([l,n,o]) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l,n,gl.FLOAT,false,60,o); gl.vertexAttribDivisor(l,1); });
  const fu = s => s.replace('precision highp int;','precision highp int;\n#define FUR\n'); pext = gl.getExtension('KHR_parallel_shader_compile'); GP = prog(GVS,GFS,'snow'); OP = prog(OVS,OFS,'thing'); FP = prog(fu(OVS),fu(OFS),'fur'); SP = prog(SVS,SFS,'shadow'); KP = prog(QVS,KFS,'sky'); PP = prog(PVS,PFS,'fx'); TP = prog(TVS,TFS,'trail'); BP = prog(QVS,BFS,'blur'); CP = prog(QVS,CFS,'post');
  sizeSM(SMN); PTEX = newTex(PN_,4,{float:PTX});
  // сетка склона: густая у ванны, редкая вдали; едет вместе с нами и не пересобирается
  const cs = []; for (const e of [78,60,46,36,28,21,16,12,9,6.8,5,3.7,2.7,1.9,1.2,.6]) cs.push([-1,e]); for (let i = -8; i <= 8; i++) cs.push([i/8,0]); for (const c of cs.slice(0,16).reverse()) cs.push([1,c[1]]); const rs = []; for (let z = -16; z < 28; z += .5) rs.push(z); for (let z = 28; z < 84; z++) rs.push(z); for (let z = 84; z <= 300; z += 4) rs.push(z); const v = [], ix = [], n = cs.length; rs.forEach((z,j) => cs.forEach((c,i) => { v.push(c[0],c[1],z); if (j && i) { const a = j*n+i; ix.push(a-n-1,a-n,a-1,a-1,a-n,a); } })); gVAO = gl.createVertexArray(); gl.bindVertexArray(gVAO); const vb = gl.createBuffer(), ib = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER,vb); gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(v),gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0,3,gl.FLOAT,false,0,0); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(ix),gl.STATIC_DRAW); gN = ix.length; gl.bindVertexArray(null);
  gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.depthFunc(gl.LEQUAL);
}
/* ---------- время суток: у каждого места своё, между ними плавный переход ---------- */
// солнце(высота, сторона), цвет солнца, зенит, горизонт, дымка долины, ореол, отсвет снизу, огни, яркость, туман, ночь, высота над облаками, хребты, облака, море, сияние, снегопад, тени, света, насыщенность
const DAYS = [
  [.40,.46, [3.5,2.75,1.95],[.030,.200,.700],[.20,.50,.90],[.38,.58,.84],[.8,.55,.22],[.15,.25,.44],.1, .56,.0036,0, 150,1.0,.58,0,0,0, [-.010,.002,.024],[.012,.006,-.004],1.20],
  [.44,.62, [3.4,2.70,1.90],[.034,.210,.700],[.22,.52,.90],[.42,.61,.86],[.7,.45,.18],[.15,.25,.44],0,  .54,.0038,0, 120,1.0,.55,0,0,0, [-.010,.003,.022],[.010,.006,-.006],1.20],
  [.60,.5,  [.9,1.1,1.2],  [.030,.190,.280],[.10,.42,.52],[.05,.30,.40],[0,.1,.1],   [.05,.20,.26],.25,1.10,.0042,0, 90, 1.0,.50,0,0,0, [-.010,.004,.020],[.000,.008,.010],1.16],
  [.52,-.4, [1.55,1.55,1.65],[.200,.310,.520],[.56,.67,.82],[.56,.66,.80],[.2,.2,.2], [.20,.27,.40],.15,.74,.0058,0, 60, .60,.30,0,0,1, [-.006,.004,.026],[.006,.004,.000],1.10],
  [.36,-.62,[3.4,2.55,1.75],[.036,.200,.660],[.24,.52,.88],[.42,.59,.82],[.9,.5,.2],[.15,.24,.42],0, .55,.0034,0, 80, 1.0,.57,0,0,.35,[-.010,.002,.024],[.012,.006,-.006],1.18],
  [.09,-.50,[2.0,.95,.52], [.050,.115,.320],[.48,.40,.42],[.18,.24,.38],[1.4,.50,.22],[.12,.15,.25],1,  1.04,.0052,.12,60, .9,.44,0,0,.3, [-.004,.000,.026],[.020,.003,-.008],1.10],
  [.42,.35, [.42,.52,.85], [.012,.030,.105],[.075,.105,.230],[.09,.12,.24],[.06,.09,.16],[.04,.06,.13],1,  1.42,.0042,1, 46, 1.1,.62,0,1,0, [-.008,.000,.030],[.004,.006,.006],1.14],
  [.36,.55, [3.4,2.60,1.70],[.036,.220,.680],[.28,.58,.90],[.42,.62,.78],[.9,.55,.24],[.13,.20,.14],0, .72,.0036,0, 110,.9,.55,0,0,0, [-.006,.004,.018],[.012,.008,-.008],1.18],
  [.72,-.35,[3.2,2.75,2.1],[.070,.250,.640],[.52,.70,.86],[.46,.64,.74],[.4,.3,.15], [.14,.22,.20],0,  .84,.0050,0, 60, .8,.46,0,0,0, [-.006,.004,.016],[.010,.008,-.006],1.14],
  [.13,.12, [3.3,1.35,.62],[.110,.150,.420],[.80,.42,.36],[.42,.30,.38],[1.15,.42,.16],[.20,.17,.24],.4, .82,.0026,0, 34, .35,.40,1,0,0, [.000,-.002,.026],[.024,.002,-.012],1.18]];
const sky_ = {};
function setDay(d){ const i = Math.floor(d)%10, a = DAYS[i], b = DAYS[(i+1)%10], k = sm(.0,1.,d-Math.floor(d)), v = a.map((x,j) => x.map ? x.map((q,l) => mix(q,b[j][l],k)) : mix(x,b[j],k));
  // ночью светит луна: в момент смены свет гаснет, прыжка не видно
  if (abs(a[1]-b[1]) > .7) { const s = abs(k-.5)*2; v[0] = k < .5 ? a[0] : b[0]; v[1] = k < .5 ? a[1] : b[1]; v[2] = v[2].map(x => x*s); }
  const [el,az,sunC,zen,hor,gnd,glo,bn,li,ex,fg,night,cy,rdg,cov,sea,aur,snow,shd,hi,sat] = v; Object.assign(sky_,{sun:[sin(az)*cos(el),sin(el),-cos(az)*cos(el)],sunC,zen,hor,gnd,glo,bn,li,ex,fog:fg,night,cy,rdg,cov,sea,aur,snow,shd,hi,sat}); return sky_; }
const glow = [0,0,0,0]; let caveK = 0, time = 0;
function setEnv(u, eye){ const k = sky_, a = (n, v) => gl.uniform3fv(u(n),v); a('uEye',eye); a('uSun',k.sun); a('uSunC',k.sunC); a('uZen',k.zen); a('uHor',k.hor); a('uGnd',k.gnd); a('uGlo',k.glo); a('uBn',k.bn); gl.uniform4f(u('uE'),k.li,k.fog,time,k.ex); gl.uniform4f(u('uE2'),k.night,k.cy,k.sea,caveK); gl.uniform4fv(u('uGl'),glow); bind(u,'NT',0,NTEX); }
