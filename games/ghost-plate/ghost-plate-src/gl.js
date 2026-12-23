/* ================= ДВИЖОК КАРТИНКИ: свет, тени, небо, отражения, эффекты, постобработка ================= */
const glc = document.getElementById('g'), gl = glc.getContext('webgl2',{alpha:false,antialias:false,powerPreference:'high-performance'});
const V3 = '#version 300 es\nprecision highp float;precision highp int;';
// общий свет: небо, туман, тени, фонари. Все программы видят одно и то же время суток
const ENV = `uniform vec3 uEye,uSun,uSunC,uZen,uHor,uGnd,uGlo;uniform vec4 uE,uE2;uniform sampler2D NT;
#define T uE.w
#define LI uE.x
#define WET uE.y
#define SNOW uE.z
uniform vec3 uN1,uN2;uniform float uRn;
vec3 nc(float h){return h<.28?uN1:h<.54?uN2:h<.70?vec3(1.,.42,.06):h<.82?vec3(1.,.07,.04):h<.92?vec3(.30,.12,1.):vec3(.10,1.,.42);}
float S(float a,float b,float x){float t=clamp((x-a)/(b-a),0.,1.);return t*t*(3.-2.*t);}
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
vec3 sky(vec3 d){float h=max(d.y,0.),s=max(dot(d,uSun),0.);vec3 c=mix(uHor,uZen,pow(h,.42));c+=uGlo*(pow(s,4.)*.55*exp(-h*3.5)+pow(s,24.)*.5);return c;}
float eW=0.; // насколько быстро меняется отражение от точки к точке: мелкую рябь гасим
vec3 env(vec3 d,float r){vec3 c=sky(d);float s=max(dot(d,uSun),0.);c+=uSunC*(pow(s,mix(900.,30.,r))*mix(7.,.35,r));
float a=atan(d.x,d.z)*9.,k=.10+.22*h1(vec2(floor(a),3.))+.06*h1(vec2(floor(a*3.),7.));float b=S(k+r*.2+.01,k-r*.2-.01,d.y);vec2 w=vec2(a*7.,d.y*60.);float l=step(.62,h1(floor(w)))*step(.25,fract(w.x))*step(.35,fract(w.y));
vec3 bc=mix(uHor*.28,uGnd*.6,.5)+vec3(1.,.66,.32)*mix(l,.3,min(1.,r*3.+eW*4.))*LI*.8;c=mix(c,bc,b);if(LI>.02){float q=(a+dot(uEye.xz,vec2(.045,.033)))*1.15,i=floor(q),n=h1(vec2(i,11.));c+=nc(h1(vec2(i,5.)))*step(.40,n)*S(.40-.1*n,.18-.1*n-.0,abs(fract(q)-.5)+r*.0)*S(-.01,.04,d.y)*S(.16+.34*n,.10+.30*n,d.y)*LI*LI*mix(2.6,.8,min(1.,r*1.4))*S(.9,.2,eW);}return mix(c,uGnd*.75,S(.02,-.10,d.y));}
vec3 tone(vec3 c){c*=uE2.x;return pow(clamp((c*(2.51*c+.03))/(c*(2.43*c+.59)+.14),0.,1.),vec3(1./2.2));}
vec3 fog(vec3 c,vec3 P){vec3 d=P-uEye;float l=length(d);float f=1.-exp(-max(l-18.,0.)*uE2.y*(1.-.5*S(0.,90.,P.y)));vec3 v=d/l;v.y=max(v.y,.02);return mix(c,sky(v)*.92,f);}
`;
/* ---------- город, машины и предметы ---------- */
const WVS = V3+`layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;layout(location=2)in float aM;layout(location=3)in vec2 aU;layout(location=4)in vec4 aC;
uniform mat4 uVP,uM,uSM;uniform vec4 uE;uniform float uSway;out vec3 P,N,O;out vec2 U;out vec4 C;out vec4 Q;flat out int M;
void main(){vec4 p=uM*vec4(aP,1.);M=int(aM+.5);if(M==9||M==10&&aC.a>.9)p.xz+=sin(uE.w*vec2(1.3,1.7)+p.xz*.3+p.y)*.05*uSway*max(p.y-1.5,0.);P=p.xyz;N=mat3(uM)*aN;O=aP;U=aU;C=aC;Q=uSM*p;gl_Position=uVP*p;}`.replace('uniform mat4','invariant gl_Position;uniform mat4');
const WFS = V3+ENV+`in vec3 P,N,O;in vec2 U;in vec4 C;in vec4 Q;flat in int M;layout(location=0)out vec4 F;

#ifdef LO
#define LN 3
#else
#define LN 6
#endif
uniform sampler2D LM,ST,RT,CT,CM;uniform highp sampler2DShadow SH;uniform vec4 uLM,uPL[6],uHL[2];uniform vec3 uPC[6],uTint,uHot;uniform vec4 uP;uniform vec2 uRes;uniform float uPass;
#define NN(p) texture(NT,p)
float shd(vec3 n){if(uSunC.r<.34)return 1.;vec3 q=Q.xyz*.5+.5;if(max(abs(Q.x),abs(Q.y))>.98||q.z>1.)return 1.;q.z-=.0016;float s=0.;
#ifdef LO
return mix(texture(SH,q),1.,S(.80,.98,max(abs(Q.x),abs(Q.y))));
#endif
for(int i=0;i<4;i++){vec2 o=vec2(float(i&1)-.5,float(i>>1)-.5);s+=texture(SH,vec3(q.xy+o*1.3/uE2.z,q.z));}s*=.25;return mix(s,1.,S(.80,.98,max(abs(Q.x),abs(Q.y))));}
// окно с настоящей глубиной комнаты
vec3 room(vec2 f,vec2 cs,vec3 V,vec3 n,vec2 id,out float lit){vec3 tx=vec3(n.z,0.,-n.x),r=vec3(dot(-V,tx),-V.y,dot(V,n));vec3 o=vec3(f*cs,0.);float D=3.6;vec3 t=vec3(((r.x>0.?cs.x:0.)-o.x)/r.x,((r.y>0.?cs.y:0.)-o.y)/r.y,D/max(r.z,.01));float m=min(t.x,min(t.y,t.z));vec3 h=o+r*m;float k=h1(id*1.7+3.1);
vec3 w=mix(vec3(.80,.62,.42),mix(vec3(.75,.78,.74),vec3(.85,.52,.36),step(.6,k)),step(.35,k));vec3 c;if(m==t.y)c=r.y>0.?vec3(1.3,1.2,1.):vec3(.30,.20,.13);else{c=w*(m==t.z?.85:.6);float sh=step(h.y,cs.y*(.16+.30*step(.55,h1(id+floor(h.x*.8)))))*step(D*.72,h.z);c=mix(c,w*.32,sh*.7);if(m==t.z)c=mix(c,vec3(.12,.07,.05),step(abs(h.x-cs.x*(.3+.4*k)),.22)*step(h.y,cs.y*.58));}
lit=step(1.-mix(.10,.34,LI),h1(id*3.3+.7))*(.30+.95*h1(id*5.1+2.))*mix(.62,1.18,f.y);vec3 lc=mix(vec3(1.,.70,.38),vec3(.72,.88,1.),step(.76,h1(id+9.)));return c*lc*(1.-.12*h.z)*mix(.05,1.,lit);}
void main(){vec3 n=normalize(N),V=uEye-P;float dist=length(V);V/=dist;vec3 A=pow(C.rgb,vec3(2.2)),Em=vec3(0.),ex=vec3(0.);float Ro=.8,Me=0.,cc=0.,ao=1.,glow=0.,lod=S(150.,40.,dist),rf=1.,trans=0.;
vec4 nz=NN(P.xz*.031),nf=NN(P.xz*.37);
if(dist<uP.w){float q=fract(sin(dot(floor(gl_FragCoord.xy),vec2(12.99,78.23)))*43758.5);if(q>S(uP.w*.74,uP.w,dist))discard;}
if(M==1){ // асфальт
 float x=U.x,s=U.y,hw=C.r*25.5,c=NN(vec2(x,s)*.9).b,p=S(.60,.66,NN(vec2(x*.018+.3,s*.011)).r);A=mix(vec3(.078,.079,.086),vec3(.046,.047,.053),p)*(.72+.42*c)*(.75+.5*nz.r);
 float l=fract(x/3.4+.5)-.5;A*=1.-.22*exp(-pow((abs(l)-.24)*9.,2.))*(1.-p);float cr=abs(NN(vec2(x,s)*.061).a-.5);A*=1.-.30*S(.010,.0,cr)*lod*S(.55,.7,nz.g);
 float seam=min(abs(fract(s/19.)-.5)*19.,9.);A*=1.-.35*S(.05,.0,seam)*lod;
 float w=S(.09,.06,abs(abs(x)-hw+.75))+S(.085,.055,abs(x))*step(fract(s/8.),.55)*step(6.,hw)*C.g;w*=S(.25,.55,nf.r*.6+c*.5+.15);A=mix(A,mix(vec3(.62,.61,.57),vec3(.62,.44,.12),step(abs(x),1.)*step(.5,C.b)),clamp(w,0.,1.)*.88);
 Ro=.86-.1*p;n=normalize(n+vec3(nf.g-.5,0.,NN(P.xz*.37+.03).g-.5)*.22*lod);ao*=1.-.35*S(1.2,-.2,hw-abs(x));trans=2.;}
else if(M==2){ // тротуарная плитка
 vec2 g=P.xz*vec2(1.7,3.4);g.x+=.5*step(.5,fract(g.y*.5));vec2 f=abs(fract(g)-.5);float k=h1(floor(g));A*=(.80+.28*k)*(.72+.5*nz.r);A*=1.-.42*S(.42,.49,max(f.x,f.y))*lod;Ro=.8;if(C.a<.5){vec2 q=fract(P.xz*3.3)-.5;A*=.72+.5*S(.32,.2,length(q))*lod;}trans=2.;}
else if(M==3||M==4||M==5||M==6||M==15){ // фасады
 vec2 cs=M==3?vec2(3.6,3.):M==4?vec2(2.1,3.3):M==5?vec2(1.55,3.6):M==6?vec2(1.9,2.9):vec2(3.4,3.5),g=U/cs,i=floor(g),f=fract(g);float se=C.a*255.;vec2 id=i+se;float gr=NN(U*.05+se*.1).r;A*=.66+.5*gr;A*=1.-.28*S(.52,.7,NN(vec2(U.x*.4+se,U.y*.02)).g);ao*=.55+.45*S(-.3,3.,P.y);
 vec4 b=M==3?vec4(.12,.16,.88,.86):M==4?vec4(.05,.32,.95,.88):M==5?vec4(.03,.03,.97,.97):M==6?vec4(.10,.12,.90,.70):vec4(.04,.0,.96,.78);vec2 e=max(b.xy-f,f-b.zw);float w=step(max(e.x,e.y),0.),ed=min(-e.x*cs.x,-e.y*cs.y);float lit=0.;
 vec2 ww=fwidth(g);float far=S(.25,.8,max(ww.x,ww.y));
 if(M==3){float rail=step(f.y,.34);if(rail>.5){A*=1.12*(.86+.14*step(.12,fract(U.x*5.5)));ao*=.7+.3*S(0.,.3,f.y);w=0.;}else{ao*=mix(.55,1.,S(.99,.62,f.y));}
  if(w>.5&&h1(id+2.)>.72&&f.y<.62){float cl=floor(U.x*3.);w=0.;A=mix(vec3(.7),vec3(h1(vec2(cl,se)),h1(vec2(cl,3.)),h1(vec2(cl,9.))),.5)*.6*step(.2,fract(U.x*3.));}}
 if(M==4){A*=.9+.16*h1(floor(U*vec2(3.3,9.)));if(f.y<.32)ao*=.82;}
 if(M==6){float pl=fract(U.x*4.4);A*=.7+.4*h1(vec2(floor(U.x*4.4),se));A*=1.-.45*S(.08,.0,pl);if(w>.5){float la=step(fract(U.x*6.5),.34)+step(abs(f.y-.42),.02);if(la>.5){w=0.;A=vec3(.045,.024,.014);}}}
 
#ifdef LO
if(w>.5&&(far>.45||dist>70.)){lit=step(1.-mix(.10,.34,LI),h1(id*3.3+.7))*(.30+.95*h1(id*5.1+2.))*mix(.62,1.18,f.y);Em=mix(vec3(.10,.09,.08),mix(vec3(1.,.62,.30),vec3(.6,.74,.9),step(.76,h1(id+9.)))*.62,lit)*mix(.10,1.,LI);A=vec3(.012);Ro=.05;ao=1.;glow=lit*LI*.3;}else
#endif
if(w>.5&&far<.97){float q=h1(id*1.3)-.5,q2=h1(id*2.1)-.5;vec3 tx=vec3(n.z,0.,-n.x),m=normalize(n+tx*q*.05+vec3(0.,q2*.04,0.));vec3 r=room((f-b.xy)/(b.zw-b.xy),cs*(b.zw-b.xy),V,n,id,lit);float cu=step(.7,h1(id+4.))*step(M==15?2.:.0,.5);if(cu>.5&&abs(f.x-.5)>.22)r=vec3(.75,.66,.5)*(.5+.3*sin(U.x*40.))*mix(.12,.8,lit);
  if(M==15){r*=1.7;lit=1.;}float day=mix(.10,1.,LI);Em=r*day*(M==15?1.25:.95);A=vec3(.012);Ro=.05;rf=1.15;float sil=S(.05,.02,ed);if(M==5)sil=S(.06,.03,ed);A=mix(A,vec3(.16,.17,.18),sil);Em*=1.-sil;rf*=1.-sil*.7;n=m;glow=lit*LI*.34;ao=1.;cc=1.;}
 else{Ro=M==5?.35:.78;ex=vec3(0.);} if(M==15&&f.y>.80){A=pow(C.rgb,vec3(2.2));A*=.7+.4*step(.5,fract(U.x*1.2+se*.3));}
 Em=mix(Em,vec3(.9,.6,.32)*.16*LI*(M==5?1.3:1.),far);}
else if(M==7){float k=abs(fract(U.x*2.2)-.5)*2.;A*=.62+.5*k;A=mix(A,vec3(.18,.075,.03)*(.5+NN(U*.3).b),S(.52,.72,NN(U*vec2(.35,.05)).g)*.8);Ro=.55;Me=.25;}
else if(M==8){vec2 g=U*vec2(3.2,2.6);float k=fract(g.x),q=fract(g.y);A*=.45+.75*sin(k*3.14)*(.6+.4*q);Ro=.42;cc=.35;}
else if(M==9){ // листва: пушистый край, просвет на солнце
 vec3 a=O*1.;vec3 w=abs(n);w/=w.x+w.y+w.z;float q=NN(P.zy*.21).g*w.x+NN(P.xz*.21).g*w.y+NN(P.xy*.21).g*w.z,q2=NN(P.zy*.55).b*w.x+NN(P.xz*.55).b*w.y+NN(P.xy*.55).b*w.z;float rim=abs(dot(n,V));if(rim<.52*q2+.10+.2*q)discard;A*=.45+1.05*q*(.6+.7*q2);n=normalize(n+vec3(q-.5,q2-.4,.5-q)*1.1);ao=.35+.65*S(-1.,1.,N.y+q-.3);trans=1.;Ro=.9;rf=.25;}
else if(M==10){float k=mix(C.a>.5?1.:.45,1.,1.);Em=A*(.10+1.15*LI)*k;A*=.8;glow=LI*.9+.05;Ro=.4;}
else if(M==11){vec4 s=texture(ST,U);if(C.b>.5&&s.a<.4)discard;A=pow(s.rgb,vec3(2.2))*.75;float fl=C.g>.5?.82+.18*step(.08,fract(T*.37+C.g*7.+sin(T*9.)*.02)):1.;float q=max(A.r,max(A.g,A.b));Em=A*LI*(1.3+5.*q)*C.r*fl;glow=LI*C.r*q*1.25*fl;Ro=.3;cc=.4;}
else if(M==12){vec2 q=P.xz*.045;float a=NN(q+T*.010).g+NN(q*2.3-T*.016).r-1.,b=NN(q.yx+T*.012).g+NN(q*2.1+.4+T*.014).b-1.;n=normalize(vec3(a*.34,1.,b*.34));A=vec3(.010,.026,.030);Ro=.06;rf=1.;cc=1.;trans=3.;}
else if(M==13){Ro=C.a;Me=.15;cc=.5;A*=.88+.2*NN(vec2(U.x+P.x,P.y+P.z)*.21).r;}
else if(M==14){float g=NN(P.xz*.21).g,k=NN(P.xz*1.3).b;A*=.45+.8*g*(.55+.8*k);Ro=.95;rf=.3;trans=2.;}
else if(M==16){float k=NN(P.xz*.33).r*.55+NN(P.xz*1.9).b*.5;if(k<.33+.2*(1.-C.a))discard;A*=.72+.5*S(.33,.62,k);A*=.95;Ro=.75;trans=2.;}
else if(M==17){vec4 s=texture(ST,U);if(s.a*(.6+.7*NN(P.xz*.33).r)*(.7+.5*NN(P.xz*1.9).b)<.42)discard;A=pow(C.rgb,vec3(2.2));Ro=.75;trans=2.;}
else if(M==18){A=vec3(.010);Ro=.92;}
else if(M==19){Ro=.14;Me=1.;A=max(A,vec3(.04));}
else if(M==21){vec4 k=vec4(.0);Me=1.;Ro=.26;A=vec3(.95,.60,.20);A*=.7+.3*NN(O.xy*1.7).r;float r=length(O.xy);A*=1.-.35*S(.03,.0,abs(r-.36))-.3*S(.04,.0,abs(max(abs(O.x),abs(O.y))-.16));Em=A*.16;glow=.12;}
else if(M==24){ // неоновая трубка: белая сердцевина, цветные края; некоторые трубки подмигивают
 float fk=C.a>.94?step(.10,fract(sin(floor(T*13.)+C.a*71.)*917.3)):1.,k=.06+.94*LI*fk,co=S(.35,1.,abs(dot(n,V)));vec3 c=A;Em=(c*2.3+vec3(.13)*co*co*max(c.r,max(c.g,c.b)))*k;glow=k*1.05;A=vec3(.35);Ro=.2;cc=1.;}
else if(M==25){ // большой экран из светодиодов
 float sd=C.a*37.,t=T*.22+sd,i=floor(t),k=mod(i,4.),f;vec3 a=nc(h1(vec2(i,sd))),b=nc(h1(vec2(i+7.,sd)));vec2 q=U,g=fract(q*vec2(56.,34.))-.5;q=(floor(q*vec2(56.,34.))+.5)/vec2(56.,34.);
 if(k<1.)f=S(.03,-.03,q.y-.42-.16*sin(q.x*8.+T*1.6)-.07*sin(q.x*19.-T*2.3));else if(k<2.)f=step(.5,fract((q.x*1.6+q.y)*2.6-T*.45));else if(k<3.)f=S(.05,.02,abs(length((q-.5)*vec2(1.65,1.))-fract(T*.45)*.95)-.05)+S(.17,.15,length((q-.5)*vec2(1.65,1.)));else f=step(q.y,.15+.75*NN(vec2(floor(q.x*14.)*.07+.03,T*.05)).g)*step(.18,fract(q.x*14.));
 vec3 c=mix(b*.10+.01,a+.06,clamp(f,0.,1.));c*=mix(1.3*S(.62,.10,length(g)),.62,S(30.,90.,dist))+.12;float sw=S(.0,.06,fract(t))*S(1.,.94,fract(t));Em=c*(.35+3.0*LI)*sw;glow=(.1+.8*LI)*max(c.r,max(c.g,c.b))*sw;A=vec3(.02);Ro=.25;cc=.5;}
else if(M>=22){ // мигалки: янтарь бежит по кругу
 float b=.5+.5*sin(T*11.+C.a*40.);b=pow(b,3.);Em=A*(M==22?(.25+2.6*b)*uP.y:uP.y*2.4);glow=.9*(M==22?b*uP.y:uP.y);Ro=.25;cc=1.;A*=.5;}
else if(M==20){ // кузов: краска с лаком, стекло, фары — всё нарисовано на развёртке
 vec4 t=texture(CT,U),m=texture(CM,U);A=pow(t.rgb,vec3(2.2));Ro=mix(.75,.26,m.r);cc=m.r;float g=m.g;Me=.12*m.r;if(g>.5){Ro=.04;A*=.35;cc=1.;rf=1.35;}float lm=m.b;bool re=U.y>.625?U.x>.5:U.x<.5;vec3 fl=NN(U*31.).bbb;A*=1.+.35*(fl-.5)*m.r*uP.z;Em=pow(t.rgb,vec3(1.6))*lm*(re?mix(.35,1.,LI)+uP.y*2.2:LI*2.4+.25);glow=lm*(re?.35+uP.y*.6:LI*.9);}
else{A*=.70+.5*NN(vec2(P.x+P.z,P.y)*.13).r;A*=.8+.35*nf.r;}
if(SNOW>.0&&M!=12&&M!=20){float k=S(.35,.75,n.y)*S(0.,.35,SNOW-.35*nz.g*(M==1?1.6+.8*S(4.,1.,abs(abs(U.x)-3.)):.6));A=mix(A,vec3(.80,.84,.92)*(.85+.2*nf.r)*mix(1.,.36,LI),k*.95);Ro=mix(Ro,.7,k);Em*=1.-k*.8;}
float pud=0.;if(trans>1.5&&trans<2.5&&WET>.01){pud=S(.40,.62,nz.r+nz.g*.35-.1)*WET;float d=WET*(.55+.45*pud);A*=1.-.62*d;Ro=mix(Ro,.22,d);Ro=mix(Ro,.05,pud);n=normalize(mix(n,vec3(0.,1.,0.),pud*.9)+vec3(0.));vec2 rp=NN(P.xz*.8+floor(T*24.)*.37*uRn).ba-.5;n=normalize(n+vec3(rp.x,0.,rp.y)*(.03+.07*uRn)*WET*lod);}
if(uPass>.5){if(P.y<.03)discard;}
vec3 L=uSun;float ndl=dot(n,L),sh=shd(n),nl=max(ndl,0.)*sh;if(trans==1.)nl=(max(ndl,0.)*.75+.42*pow(max(dot(-V,L)*.5+.5,0.),2.)+.12)*mix(.35,1.,sh);
vec3 amb=mix(uGnd,mix(uZen,uHor,.45-.24*max(n.y,0.)),n.y*.5+.5)*1.05,lamp=vec3(0.);vec2 lu=P.xz*uLM.xy+uLM.zw;vec4 lm=texture(LM,lu);ao*=mix(1.,lm.a,exp(-max(P.y,0.)*.5));float hf=exp(-max(P.y-.5,0.)*(M>2&&M<7||M==15?.075:.17));lamp=lm.rgb*lm.rgb*LI*1.9*hf*(n.y>.5?1.:.8);lamp*=mix(1.,.42,S(.5,2.6,max(lamp.r,max(lamp.g,lamp.b))));if(M==20||M==13||M==9)amb+=mix(uN2,uN1,n.x*.5+.5)*LI*(M==20?.16:.06)*(1.-.5*n.y);
vec3 pl=vec3(0.),ps=vec3(0.);for(int i=0;i<LN;i++){if(uPL[i].w<=0.)break;vec3 d=uPL[i].xyz-P;float r2=dot(d,d);if(r2>676.)continue;float k=uPL[i].w/(1.+r2*.12)*S(26.,8.,sqrt(r2));d/=sqrt(r2);pl+=uPC[i]*k*(max(dot(n,d),0.)*.8+.2);float hh=max(dot(n,normalize(d+V)),0.);ps+=uPC[i]*k*pow(hh,mix(160.,12.,Ro))*mix(1.6,.15,Ro);}
if(uHL[0].w>0.){vec3 d=P-uHL[0].xyz;float l=length(d);d/=l;float k=dot(d.xz,normalize(uHL[1].xy)),c=pow(S(.66,1.,k),2.6)*1.15*S(44.,4.,l)*S(-.2,1.2,l)*uHL[0].w;pl+=vec3(1.,.90,.70)*c*(max(dot(n,-d),0.)*1.6+.55*step(.5,n.y))*2.4;}
vec3 col=A*(1.-Me)*(uSunC*nl+amb*ao+lamp+pl);
vec3 F0=mix(vec3(.04),A,Me),h=normalize(L+V);float nv=max(dot(n,V),.04),nh=max(dot(n,h),0.),a2=Ro*Ro;a2*=a2;float D=nh*nh*(a2-1.)+1.;D=min(a2/(3.14*D*D),40.);vec3 R=reflect(-V,n);
eW=length(fwidth(N))*20.;if(M==20){A*=mix(1.,.60,LI);}float fr=pow(1.-nv,5.);vec3 Fr=F0+(max(vec3(1.-Ro),F0)-F0)*fr;vec3 er=env(R,Ro)*(1.+.0)+lamp*.35;if(cc>0.&&Ro>.1)er=mix(er,env(R,.03),cc*.6);
if(trans>1.5&&trans<2.5&&WET>.01){vec3 r=vec3(0.);if(uP.x>.5){vec2 sc=gl_FragCoord.xy/uRes,o=n.xz*vec2(.22,.5)*mix(.28,1.,S(8.,28.,length(P-uEye)));sc+=vec2(o.x*.4,o.y*.25);float w=mix(1.35,.40,pud),jt=fract(sin(dot(floor(gl_FragCoord.xy),vec2(12.99,78.23)))*43758.5);for(int i=0;i<5;i++){vec3 q=texture(RT,sc+vec2((fract(jt*7.+float(i)*.38)-.5)*.014,(float(i)-1.8+jt)*.026)*w).rgb;r+=q*q;}r*=.36;}else{
// лёгкая версия: цвет вывесок впереди вытягивается к зрителю полосами
vec2 rd=normalize(-V.xz)*(1.4-V.y);for(int i=1;i<4;i++){vec3 q=texture(LM,(P.xz+n.xz*3.+rd*float(i*i)*2.6)*uLM.xy+uLM.zw).rgb;r+=q*q*(1.25-.25*float(i));}r*=LI*.9;r=r*mix(1.,.4,S(.35,1.6,max(r.r,max(r.g,r.b))))+er*.35;}
er=mix(er,r,WET);Fr=max(Fr,vec3(mix(.13,.42,pud)*WET+fr*.6*WET));}
col+=Fr*er*rf*mix(.4,1.,ao)*(M==20?1.15:1.)+F0*uSunC*D*nl*.45*(1.+cc)+ps*(.4+cc);if(cc>.5&&M==20){float f2=.04+.7*fr;col+=env(R,.03)*f2*mix(.55,1.35,LI)*cc;}
col+=Em+uHot*(.4+pow(1.-nv,2.));col=fog(col,P);
if(uPass>.5){F=vec4(pow(clamp(col*.55*uE2.x,0.,1.),vec3(.5)),1.);return;}
F=vec4(tone(col),clamp(glow*exp(-dist*.004),0.,1.));}`;
const SVS = V3+`layout(location=0)in vec3 aP;layout(location=2)in float aM;invariant gl_Position;uniform mat4 uVP,uM;uniform vec3 uEye;out float D;void main(){vec4 p=uM*vec4(aP,1.);D=length(uEye-p.xyz);gl_Position=uVP*p;}`, SFS = V3+'out vec4 F;void main(){F=vec4(1.);}',
// контур города: только глубина, с той же прозрачностью у самой камеры
DFS = V3+'in float D;out vec4 F;uniform float uW;void main(){if(D<uW){float q=fract(sin(dot(floor(gl_FragCoord.xy),vec2(12.99,78.23)))*43758.5),t=clamp((D-uW*.74)/(uW*.26),0.,1.);if(q>t*t*(3.-2.*t))discard;}F=vec4(0.);}';
/* ---------- небо: солнце, облака, звёзды, луна, гора ---------- */
const QVS = V3+'layout(location=0)in vec2 a;out vec2 v;void main(){v=a;gl_Position=vec4(a,.9999,1.);}';
const KFS = V3+ENV+`in vec2 v;out vec4 F;uniform mat4 uIV;uniform float uPass;void main(){vec4 q=uIV*vec4(v,1.,1.);vec3 d=normalize(q.xyz/q.w-uEye);if(uPass>.5&&d.y<-.02)discard;vec3 c=sky(d);float h=max(d.y,0.),s=max(dot(d,uSun),0.),g=0.;
float night=uE2.w;vec2 st=d.xz/(d.y+.35)*34.;float r=h1(floor(st));vec2 so=fract(st)-.5;c+=vec3(.9,.95,1.)*step(.955,r)*S(.13,.0,length(so))*(.4+.6*sin(T*2.+r*90.))*night*S(.02,.25,h)*1.6;
float sd=S(.99955,.9998,s)*(1.-night);c+=uSunC*sd*9.;g=sd;if(night>.05){float m=dot(d,uSun);vec3 a=normalize(cross(uSun,vec3(0.,1.,0.))),b=cross(a,uSun);vec2 u=vec2(dot(d,a),dot(d,b))/.034;float l=length(u);float k=S(1.,.95,l)*step(0.,m);c=mix(c,vec3(1.,.95,.84)*(.62+.5*texture(NT,u*.16+.2).r)*1.5,k*night);c+=vec3(.5,.55,.7)*night*exp(-max(l-1.,0.)*.55)*.22*step(0.,m);g=max(g,k*night*.6);}
float mt=.0;{float a=atan(d.x,d.z)-.62;float w=abs(a)/.30;float H=.150*pow(max(0.,1.-w),1.55)+.006*texture(NT,vec2(a*3.,.1)).g;H=min(H,.128+.004*texture(NT,vec2(a*9.,.3)).b);if(d.y<H&&w<1.){float sn=S(.070+.03*texture(NT,vec2(a*7.,.7)).b,.085,d.y);vec3 b=mix(mix(uHor,uZen,.55)*.55,mix(uHor,vec3(1.),.3)*.95,sn*.8);b+=uSunC*.05*sn;c=mix(b,c,.18+.62*S(.05,.0,d.y));mt=1.;}}
vec2 u=d.xz/(d.y+.12)*.16;float f=texture(NT,u*.45+T*.0010).r*.6+texture(NT,u*1.3-T*.0015).g*.4,f2=texture(NT,u*.45+uSun.xz*.02+T*.0010).r*.6+texture(NT,u*1.3+uSun.xz*.03-T*.0015).g*.4;float cv=mix(.52,.30,WET+SNOW*.6);float k=S(cv,cv+.26,f)*S(.0,.16,d.y)*(1.-mt);vec3 cl=mix(uHor*1.05,uZen*.9+.08*uSunC,.35)+uSunC*(.22*clamp((f-f2)*6.+.6,0.,1.)+.35*pow(s,6.));c=mix(c,cl,k*.75);
F=uPass>.5?vec4(pow(clamp(c*.55*uE2.x,0.,1.),vec3(.5)),1.):vec4(tone(c),g);}`;
/* ---------- частицы: дым, искры, лепестки, дождь, снег, огни, трос ---------- */
const PVS = V3+`layout(location=0)in vec2 a;layout(location=1)in vec4 p;layout(location=2)in vec4 c;layout(location=3)in vec4 k;layout(location=4)in vec3 e;uniform mat4 uVP;uniform vec3 uR,uU;out vec2 u;out vec4 K;out vec4 co;out vec3 P;flat out int t;
void main(){t=int(k.x+.5);u=a;K=k;co=c;float cs=cos(k.y),sn=sin(k.y);vec2 q=vec2(a.x*cs-a.y*sn,a.x*sn+a.y*cs)*p.w;vec3 w=p.xyz;
if(t==5||t==7||t==10){if(t!=5&&k.w>0.){q=vec2(a.x*cs-a.y*k.w*sn,a.x*sn+a.y*k.w*cs)*p.w;q.x=-q.x;}w+=vec3(q.x,0.,q.y);}else if(t==1||t==8||t==6){vec3 d=normalize(e),s=normalize(cross(d,w-(uR*0.+uEyeP())));w+=d*a.y*k.w+s*a.x*p.w;}else w+=uR*q.x+uU*q.y;P=w;gl_Position=uVP*vec4(w,1.);}`.replace('void main','uniform vec3 uEye;vec3 uEyeP(){return uEye;}void main');
const PFS = V3+ENV+`in vec2 u;in vec4 K;in vec4 co;in vec3 P;flat in int t;uniform vec3 uR,uU;uniform vec4 uPL[6];uniform vec3 uPC[6];uniform sampler2D LM;uniform vec4 uLM;out vec4 F;
void main(){float r=length(u),a=0.,g=0.;vec3 c=co.rgb;
if(t==0){if(r>1.)discard;float s=K.z;float n1=texture(NT,u*.16+s).r,n2=texture(NT,u*.41+s*3.1).g;a=S(1.,.25,r+(n1-.5)*.95)*S(.12,.62,n2+.35*(1.-r)+.12)*S(1.,.5,r);vec3 n=normalize(uR*u.x+uU*u.y+cross(uR,uU)*sqrt(max(0.,1.-r*r))+vec3(0.,n1-.5,0.));vec3 l=mix(uN2,uN1,S(-.7,.7,n.x+n.y*.3))*LI*.42+uSunC*(max(dot(n,uSun),0.)*.42+.14+.30*pow(max(dot(normalize(P-uEye),uSun),0.),4.))+mix(uZen,uHor,.5)*(.8+.35*n.y)+texture(LM,P.xz*uLM.xy+uLM.zw).rgb*LI*.22;for(int i=0;i<6;i++){vec3 d=uPL[i].xyz-P;l+=uPC[i]*uPL[i].w/(1.+dot(d,d)*.16)*.42;}c=pow(c,vec3(2.2))*l*(.50+.62*fract(s*7.31))*(.45+.95*n1);c=tone(fog(c,P));a*=co.a*.86*S(-.1,.8,P.y+.3);F=vec4(c*a,0.);F=vec4(c*a,a);return;}
if(t==1){a=pow(max(0.,1.-abs(u.x)),1.4)*S(-1.,.8,u.y)*S(1.,.85,u.y);a*=co.a;F=vec4(mix(c,vec3(1.,.95,.8),a*.6)*a,0.);return;}
if(t==2){float d=length(vec2(u.x*(1.5+.6*u.y),u.y));if(d>1.)discard;c=pow(c,vec3(2.2))*(uSunC*.55+mix(uZen,uHor,.6)*.9+LI*vec3(.35,.25,.18))*(.75+.35*u.y);F=vec4(tone(c)*co.a,co.a);return;}
if(t==3){a=pow(max(0.,1.-r),2.4)*co.a;F=vec4(c*a,0.);return;}
if(t==4){vec2 q=abs(u);if(max(q.x,q.y)>.8)discard;c=pow(c,vec3(2.2))*(uSunC*.6+uHor*.8+LI*.3)*(.7+.4*u.y);F=vec4(tone(c)*co.a,co.a);return;}
if(t==5){a=S(.18,.0,abs(r-.80))*co.a;F=vec4(c*a,a*.0);return;}
if(t==6){a=S(1.,.0,abs(u.x))*co.a*S(1.,.4,abs(u.y));F=vec4(c*a,a*.25);return;}
if(t==7){a=K.z>.5?S(1.,.15,r)*co.a:S(1.,.4,r)*co.a;F=vec4(c*a,a);return;}
if(t==8){float w=1.-u.x*u.x;if(w<0.)discard;float tw=.6+.4*sin((u.y*K.w*2.)*34.+u.x*3.);c=pow(c,vec3(2.2))*(uSunC*.7+uHor+.3)*tw*(.35+.8*w);F=vec4(tone(c),1.);return;}
if(t==9){a=S(1.,.2,r)*co.a;F=vec4(c*a,a*.7);return;}
if(t==10){a=(K.z>.5?pow(max(0.,1.-r),1.35)*1.2:S(1.,.86,r)*(.75+.35*r))*co.a;F=vec4(c*a,0.);return;}
F=vec4(0.);}`;
/* ---------- следы шин ---------- */
const TVS = V3+'layout(location=0)in vec3 p;layout(location=1)in vec3 k;uniform mat4 uVP;out vec3 K;out vec3 P;void main(){K=k;P=p;gl_Position=uVP*vec4(p,1.);}';
const TFS = V3+ENV+'in vec3 K,P;out vec4 F;void main(){float e=S(1.,.55,abs(K.x)),b=texture(NT,vec2(K.x*.16+.3,K.y*.05)).b*.55+texture(NT,vec2(K.x*.55,K.y*.012)).g*.6;float a=K.z*e*S(.12,.62,b)*.82;a*=1.-.75*SNOW;F=vec4(tone(fog(vec3(.006),P))*a,a);}';
/* ---------- постобработка ---------- */
const BFS = V3+`in vec2 v;out vec4 F;uniform sampler2D TX;uniform vec2 uD;uniform float uM;void main(){vec2 u=v*.5+.5;if(uM<.5){vec4 c=(texture(TX,u+uD)+texture(TX,u-uD)+texture(TX,u+vec2(uD.x,-uD.y))+texture(TX,u+vec2(-uD.x,uD.y)))*.25;float l=max(c.r,max(c.g,c.b));float mn=min(c.r,min(c.g,c.b));F=vec4((c.rgb-mn*.55)*(c.a*1.5+smoothstep(.86,1.,l)*.40),1.);}else{vec3 c=texture(TX,u).rgb*.227;c+=(texture(TX,u+uD*1.385).rgb+texture(TX,u-uD*1.385).rgb)*.316;c+=(texture(TX,u+uD*3.231).rgb+texture(TX,u-uD*3.231).rgb)*.0703;F=vec4(c,1.);}}`;
const CFS = V3+`in vec2 v;out vec4 F;uniform sampler2D T0,T1,T2;uniform vec4 uA,uB,uC,uFl;uniform vec3 uShd,uHi;float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
void main(){vec2 u=v*.5+.5,c=u-vec2(.5,.44);float r=dot(c*vec2(1.,.8),c*vec2(1.,.8));vec3 k;float ab=uA.x*r;if(uA.y*r>.012){k=vec3(0.);float j=h1(v*317.+uA.w);for(int i=0;i<6;i++){float s=1.-uA.y*r*(float(i)+j*.7)*.30;vec2 q=vec2(.5,.44)+c*s;k+=texture(T0,q).rgb;}k/=6.;}else k=vec3(texture(T0,u+c*ab).r,texture(T0,u).g,texture(T0,u-c*ab).b);
vec3 b=texture(T1,u).rgb*.55+texture(T2,u).rgb*.80;if(uB.z>.01){vec2 s=uB.xy;vec3 g=vec3(0.);float j=h1(v*91.+uA.w);for(int i=0;i<10;i++)g+=texture(T1,mix(u,s,(float(i)+j)*.09)).rgb;b+=g*.1*uB.z;}
k+=b*(1.-k*.6)*uA.z;k=clamp(k,0.,1.);k=mix(k,k*k*(3.-2.*k),.30);float l=dot(k,vec3(.3,.59,.11));k=mix(vec3(l),k,uB.w);k+=uShd*(1.-l)*(1.-l)+uHi*l;k*=1.-.40*smoothstep(.14,.66,r);k=mix(k,k*vec3(1.05,.45,.38)+vec3(.10,0.,0.),uC.x*smoothstep(.05,.45,r));k+=vec3(.34,.10,.03)*uC.y*smoothstep(.16,.62,r);
k+=(h1(v*431.+fract(uA.w))-.5)*.035*(1.-l*.5);k=mix(k,uFl.rgb,uFl.a);F=vec4(k,1.);}`;

/* ---------- программы, текстуры, цели ---------- */
function prog(vs, fs, id){ const p = gl.createProgram(), o = {p, l:{}, id, sh:[]}; for (const [t,s] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]) { const h = gl.createShader(t); gl.shaderSource(h,s); gl.compileShader(h); gl.attachShader(p,h); o.sh.push(h); } gl.linkProgram(p); return o; }
function use(o){ if (!o.ok) { if (!gl.getProgramParameter(o.p,gl.LINK_STATUS)) throw new Error('shader '+o.id+': '+gl.getShaderInfoLog(o.sh[0])+gl.getShaderInfoLog(o.sh[1])+gl.getProgramInfoLog(o.p)); o.ok = true; } gl.useProgram(o.p); return n => n in o.l ? o.l[n] : (o.l[n] = gl.getUniformLocation(o.p,n)); }
function newTex(w, h, o={}){ const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE15); gl.bindTexture(gl.TEXTURE_2D,t); if (o.src) { gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,!!o.flip); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false); gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,o.src); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false); } else if (o.depth) gl.texImage2D(gl.TEXTURE_2D,0,gl.DEPTH_COMPONENT24,w,h,0,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null); else gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,o.data||null);
  const P = (a, b) => gl.texParameteri(gl.TEXTURE_2D,a,b), r = o.rep ? gl.REPEAT : gl.CLAMP_TO_EDGE; P(gl.TEXTURE_WRAP_S,r); P(gl.TEXTURE_WRAP_T,r); P(gl.TEXTURE_MAG_FILTER,gl.LINEAR); P(gl.TEXTURE_MIN_FILTER,o.mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); if (o.depth) { P(gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE); P(gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL); } if (o.mip) { gl.generateMipmap(gl.TEXTURE_2D); const e = gl.getExtension('EXT_texture_filter_anisotropic'); if (e) gl.texParameterf(gl.TEXTURE_2D,e.TEXTURE_MAX_ANISOTROPY_EXT,4); } return t; }
const bind = (u, n, i, t) => { gl.activeTexture(gl.TEXTURE0+i); gl.bindTexture(gl.TEXTURE_2D,t); gl.uniform1i(u(n),i); };
const fbOf = (tex, dep) => { const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER,f); if (tex) gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,0); if (dep) gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,dep,0); return f; };
let WP, DP, SP, KP, PP, TP, BP, CP, NTEX, qVAO, SMAP, sFB, SMN = 1536, RT = {}, rw = 0, rh = 0;
function sizeGL(w, h){ // все промежуточные картинки под размер экрана
  for (const k in RT) { const o = RT[k]; if (o.f) gl.deleteFramebuffer(o.f); if (o.t) gl.deleteTexture(o.t); (o.r||[]).forEach(r => gl.deleteRenderbuffer(r)); } rw = w; rh = h; const mk = (w,h) => { w = Math.max(4,w|0); h = Math.max(4,h|0); const t = newTex(w,h); return {t, f:fbOf(t), w, h}; };
  RT = {scn:mk(w,h), b1:mk(w/4,h/4), b2:mk(w/4,h/4), c1:mk(w/16,h/16), c2:mk(w/16,h/16), ref:mk(w/3,h/3)};
  const rb = (f, w, h, s) => { const r = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER,r); s ? gl.renderbufferStorageMultisample(gl.RENDERBUFFER,s,f,w,h) : gl.renderbufferStorage(gl.RENDERBUFFER,f,w,h); return r; };
  const ms = Math.min(save.q > 2 ? 4 : 2,gl.getParameter(gl.MAX_SAMPLES)), f = gl.createFramebuffer(), c = rb(gl.RGBA8,w,h,ms), d = rb(gl.DEPTH_COMPONENT24,w,h,ms); gl.bindFramebuffer(gl.FRAMEBUFFER,f); gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.RENDERBUFFER,c); gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,d); RT.ms = {f, w, h, r:[c,d]};
  const rd = rb(gl.DEPTH_COMPONENT16,RT.ref.w,RT.ref.h); gl.bindFramebuffer(gl.FRAMEBUFFER,RT.ref.f); gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,rd); RT.ref.r = [rd];
}
const to = o => { gl.bindFramebuffer(gl.FRAMEBUFFER,o ? o.f : null); gl.viewport(0,0,o ? o.w : glc.width,o ? o.h : glc.height); };
const quad = () => { gl.bindVertexArray(qVAO); gl.drawArrays(gl.TRIANGLE_STRIP,0,4); };

/* ---------- матрицы ---------- */
const mul = (a, b) => { const o = new Float32Array(16); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) o[i*4+j] = a[j]*b[i*4]+a[4+j]*b[i*4+1]+a[8+j]*b[i*4+2]+a[12+j]*b[i*4+3]; return o; };
const sub = (a, b) => [a[0]-b[0],a[1]-b[1],a[2]-b[2]], dot = (a, b) => a[0]*b[0]+a[1]*b[1]+a[2]*b[2], cross = (a, b) => [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]], nrm = a => { const l = Math.hypot(...a)||1; return [a[0]/l,a[1]/l,a[2]/l]; };
function lookAt(e, t, up){ const z = nrm(sub(e,t)), x = nrm(cross(up,z)), y = cross(z,x); return {m:new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot(x,e),-dot(y,e),-dot(z,e),1]), x, y, z}; }
const persp = (f, a, n, r) => { const t = 1/Math.tan(f/2); return new Float32Array([t/a,0,0,0,0,t,0,0,0,0,(r+n)/(n-r),-1,0,0,2*r*n/(n-r),0]); };
const ortho = (s, n, f) => new Float32Array([1/s,0,0,0,0,1/s,0,0,0,0,-2/(f-n),0,0,0,-(f+n)/(f-n),1]);
// положение предмета: поворот вокруг вертикали a, наклон вперёд p, крен r, размер s
function pose(x, y, z, a=0, p=0, r=0, s=1){ const ca = Math.cos(a), sa = Math.sin(a), cp = Math.cos(p), sp = Math.sin(p), cr = Math.cos(r), sr = Math.sin(r); return new Float32Array([(ca*cr+sa*sp*sr)*s,cp*sr*s,(-sa*cr+ca*sp*sr)*s,0,(-ca*sr+sa*sp*cr)*s,cp*cr*s,(sa*sr+ca*sp*cr)*s,0,sa*cp*s,-sp*s,ca*cp*s,0,x,y,z,1]); }

function invert(m){ const r = new Float32Array(16), b = []; for (let i = 0; i < 4; i++) { b.push([m[i],m[4+i],m[8+i],m[12+i],...[0,1,2,3].map(j => i === j ? 1 : 0)]); } for (let c = 0; c < 4; c++) { let p = c; for (let i = c+1; i < 4; i++) if (Math.abs(b[i][c]) > Math.abs(b[p][c])) p = i; [b[c],b[p]] = [b[p],b[c]]; const d = b[c][c]||1e-9; for (let j = 0; j < 8; j++) b[c][j] /= d; for (let i = 0; i < 4; i++) if (i !== c) { const k = b[i][c]; for (let j = 0; j < 8; j++) b[i][j] -= k*b[c][j]; } } for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) r[j*4+i] = b[i][4+j]; return r; }

/* ---------- частицы: одна пачка за кадр ---------- */
const PN = 1500, pA = new Float32Array(PN*15), pB = new Float32Array(PN*15); let pn = 0, pAdd = 0, pVAO, pBuf;
// вид, место, размер, цвет, непрозрачность, поворот, зерно, длина и направление (для полос)
function pq(k, x, y, z, s, c, a, rot=0, seed=0, len=0, dx=0, dy=1, dz=0){ if (a <= .004) return; const add = k === 1 || k === 3 || k === 5 || k === 10, A = add ? pB : pA; if ((add ? pAdd : pn) >= PN) return; let p = (add ? pAdd++ : pn++)*15; A[p] = x; A[p+1] = y; A[p+2] = z; A[p+3] = s; A[p+4] = c[0]; A[p+5] = c[1]; A[p+6] = c[2]; A[p+7] = a; A[p+8] = k; A[p+9] = rot; A[p+10] = seed; A[p+11] = len; A[p+12] = dx; A[p+13] = dy; A[p+14] = dz; }
function initGL(){
  gl.getExtension('EXT_color_buffer_float'); qVAO = gl.createVertexArray(); gl.bindVertexArray(qVAO); const qb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER,qb); gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
  pVAO = gl.createVertexArray(); gl.bindVertexArray(pVAO); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0); pBuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER,pBuf); gl.bufferData(gl.ARRAY_BUFFER,pA.byteLength,gl.DYNAMIC_DRAW); [[1,4,0],[2,4,16],[3,4,32],[4,3,48]].forEach(([l,n,o]) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l,n,gl.FLOAT,false,60,o); gl.vertexAttribDivisor(l,1); }); gl.bindVertexArray(null);
  WP = [prog(WVS,WFS.replace('precision highp int;','precision highp int;\n#define LO\n'),'worldLo'),prog(WVS,WFS,'world')]; SP = prog(SVS,SFS,'shadow'); DP = prog(SVS,DFS,'depth'); KP = prog(QVS,KFS,'sky'); PP = prog(PVS,PFS,'fx'); TP = prog(TVS,TFS,'trail'); BP = prog(QVS,BFS,'blur'); CP = prog(QVS,CFS,'post');
  SMAP = newTex(SMN,SMN,{depth:1}); sFB = {f:fbOf(null,SMAP), w:SMN, h:SMN}; gl.drawBuffers([gl.NONE]);
  // карта шума 256x256: облака, зерно, трещины — всё берётся из неё
  const n = 256, d = new Uint8Array(n*n*4), lat = new Float32Array(65536); for (let i = 0; i < 65536; i++) lat[i] = Math.random(); const vn = (x, y, p, o) => { const i = Math.floor(x), j = Math.floor(y); let f = x-i, g = y-j; f = f*f*(3-2*f); g = g*g*(3-2*g); const q = (a, b) => lat[(((a%p+p)%p)*131+((b%p+p)%p)*7919+o*977)&65535]; return (q(i,j)*(1-f)+q(i+1,j)*f)*(1-g)+(q(i,j+1)*(1-f)+q(i+1,j+1)*f)*g; };
  const fb = (x, y, p, o) => { let s = 0, a = .5; for (let k = 0; k < 5; k++) { s += a*vn(x*p/n,y*p/n,p,o+k); p *= 2; a *= .5; } return s/.97; }; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const k = (y*n+x)*4, r = (v, c=1.5) => Math.max(0,Math.min(255,((v-.5)*c+.5)*255)); d[k] = r(fb(x,y,4,1),1.7); d[k+1] = r(fb(x,y,10,9),1.7); d[k+2] = r(fb(x,y,40,20)*.5+Math.random()*.5,1.2); d[k+3] = r(fb(x,y,6,33),1.2); }
  NTEX = newTex(n,n,{data:d, rep:1, mip:1}); gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.depthFunc(gl.LEQUAL);
}

/* ---------- время суток: ключевые кадры, между ними всё плавно переходит ---------- */
// t, солнце(высота, сторона), цвет солнца, зенит, горизонт, отсвет земли, ореол, огни, яркость, туман, ночь, тени, света, насыщенность
const DAYS = [
  [0.00, .62,2.5, [.10,.13,.22], [.005,.010,.028],[.036,.032,.062],[.011,.010,.018],[.02,.03,.05], 1,   1.28,.0050,1, [-.008,.000,.024],[.008,.000,.002],1.22],
  [0.20, .30,2.0, [.12,.13,.22], [.016,.026,.072],[.110,.090,.150],[.018,.018,.028],[.10,.06,.08], 1,   1.40,.0050,.8,[-.004,.000,.024],[.012,.004,-.004],1.12],
  [0.26, .10,1.2, [1.5,.68,.58], [.090,.120,.360],[.600,.320,.500],[.065,.055,.080],[1.1,.38,.40], .85, 1.05,.0046,.05,[.000,.000,.026],[.012,-.002,.006],1.16],
  [0.34, .42,1.0, [2.7,2.05,1.45],[.130,.270,.560],[.560,.620,.680],[.130,.125,.115],[.5,.35,.18],.0,  .92, .0032,0, [-.004,.002,.012],[.012,.006,-.006],1.08],
  [0.50, 1.00,.5, [3.1,2.8,2.35],[.110,.270,.600],[.470,.610,.760],[.160,.155,.145],[.2,.2,.16],  .0,  .86, .0024,0, [-.006,.002,.012],[.010,.006,-.004],1.08],
  [0.68, .40,-.3, [3.0,1.90,1.20],[.120,.210,.500],[.680,.540,.540],[.140,.115,.095],[.9,.5,.2],  .05, .92, .0034,0, [.000,.000,.014],[.018,.006,-.012],1.10],
  [0.745,.135,-.42,[2.8,.86,.46],[.120,.070,.340],[.860,.270,.360],[.074,.044,.080],[1.7,.46,.30],.85, 1.02,.0040,0, [.002,-.004,.034],[.018,-.002,.002],1.20],
  [0.80, .05,-.5, [.70,.24,.26], [.044,.034,.190],[.420,.140,.270],[.034,.028,.044],[.6,.20,.18], .95, 1.25,.0050,.25,[.000,-.002,.026],[.016,.002,-.004],1.15],
  [0.86, .50,2.6, [.12,.14,.24], [.008,.018,.062],[.095,.050,.120],[.016,.013,.026],[.05,.04,.07], 1,   1.26,.0050,.9,[-.008,.000,.028],[.010,.000,.002],1.22],
  [1.00, .62,2.5, [.10,.13,.22], [.005,.010,.028],[.036,.032,.062],[.011,.010,.018],[.02,.03,.05], 1,   1.28,.0050,1, [-.008,.000,.024],[.008,.000,.002],1.22]];
const sky_ = {}; let wx = {wet:0, snow:0, black:0, rain:0}, N12 = [[1,.06,.30],[.03,.62,1]]; // N12 — два главных неоновых цвета района
function setDay(t){ t = ((t%1)+1)%1; let i = 0; while (i < DAYS.length-2 && DAYS[i+1][0] < t) i++; const a = DAYS[i], b = DAYS[i+1]; let k = (t-a[0])/(b[0]-a[0]); const m = (x, y) => x.map ? x.map((v,j) => v+(y[j]-v)*k) : x+(y-x)*k, v = a.map((x,j) => m(x,b[j]));
  // ночью вместо солнца светит луна; в момент смены свет гаснет, поэтому прыжка не видно
  if (Math.abs(a[2]-b[2]) > 1.5) { const s = Math.abs(k-.5)*2; v[1] = k < .5 ? a[1] : b[1]; v[2] = k < .5 ? a[2] : b[2]; v[3] = v[3].map(x => x*s); }
  const el = v[1], az = v[2], g = Math.max(wx.rain,wx.snow*.8)*.75, gray = (c, q) => { const l = (c[0]+c[1]+c[2])/3; return c.map(x => x+(l*.92-x)*g*q); };
  Object.assign(sky_,{sun:nrm([Math.sin(az)*Math.cos(el),Math.sin(el),Math.cos(az)*Math.cos(el)]), sunC:v[3].map(x => x*(1-g*.86)), zen:gray(v[4],.8).map(x => x*(1-g*.1)), hor:gray(v[5],.75).map(x => x*(1-g*.35)), gnd:v[6].map(x => x*(1-wx.black*.4)), glo:v[7].map(x => x*(1-g*.9)), li:Math.min(1,v[8]+g*.5)*(1-wx.black), ex:v[9]*(1+wx.black*.5+g*.12), fog:v[10]*(1+wx.rain*1.1+wx.snow*2), night:v[11]*(1-g), shd:v[12], hi:v[13], sat:v[14]*(1-g*.12)}); { const q = sky_.night*sky_.li*.030; sky_.hor = sky_.hor.map((x,i) => x+(N12[0][i]*.8+N12[1][i]*.5)*q); } /* зарево своего района */ return sky_; }
function setEnv(u, eye, time){ const k = sky_, a = (n, v) => gl.uniform3fv(u(n),v); a('uEye',eye); a('uSun',k.sun); a('uSunC',k.sunC); a('uZen',k.zen); a('uHor',k.hor); a('uGnd',k.gnd); a('uGlo',k.glo); a('uN1',N12[0]); a('uN2',N12[1]); gl.uniform1f(u('uRn'),wx.rain); gl.uniform4f(u('uE'),k.li,wx.wet,wx.snow,time); gl.uniform4f(u('uE2'),k.ex,k.fog,SMN,k.night); bind(u,'NT',0,NTEX); }
