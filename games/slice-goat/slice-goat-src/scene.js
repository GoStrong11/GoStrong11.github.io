/* ================= СЦЕНА: стол из глазурованной плитки, медный котёл, сад =================
   Тяжёлое (лучи, тени, отражения) считается один раз и хранится в двух слоях: тень и солнце.
   Каждый кадр дорисовывается живое: пятна света сквозь листву, варево, пена, переворот плиток. */
// кухни: g — глазурь (два тона) и шов, солнце, небо, отсвет, металл, y — сад (листва, даль, огни), особая погода
const TH = [
  {n:'LEMON YARD',g:['#0a4a3e','#1f8f6c','#1c1a16'],sun:[-.66,.64,.32],sc:[3.3,2.55,1.65],sky:[.30,.42,.56],gnd:[.24,.20,.13],cu:'#d06a38',y:['#4a8a2a','#10382c','#ffe08a'],night:0,fx:''},
  {n:'BLUE PATIO',g:['#0d2f74','#2f6cc0','#1a1c22'],sun:[-.55,.72,.36],sc:[3.3,2.85,2.15],sky:[.34,.46,.66],gnd:[.22,.22,.24],cu:'#d8903a',y:['#3a6a34','#123a4a','#fff0b8'],night:0,fx:''},
  {n:'SUNSET ROOF',g:['#7a2616','#cf6a3c','#241510'],sun:[-.80,.46,.30],sc:[3.9,1.95,.86],sky:[.40,.28,.46],gnd:[.34,.17,.12],cu:'#c85a2c',y:['#6a3424','#4a1c3a','#ffb050'],night:0,fx:''},
  {n:'LANTERN NIGHT',g:['#0c1836','#2a4a8a','#0c0d14'],sun:[-.42,.70,.52],sc:[2.3,1.35,.60],sky:[.10,.17,.36],gnd:[.24,.13,.07],cu:'#c0602c',y:['#0e2430','#080d22','#ffa53c'],night:1,fx:'fly'},
  {n:'RAINY GARDEN',g:['#1c3c46','#5f8f94','#15191b'],sun:[-.45,.78,.44],sc:[1.75,1.80,1.80],sky:[.40,.48,.56],gnd:[.20,.23,.22],cu:'#b86a44',y:['#2c5244','#24383e','#d8eef0'],night:0,fx:'rain'},
  {n:'SNOW TERRACE',g:['#8c2a2a','#c9504a','#e8ecee'],sun:[-.66,.56,.40],sc:[2.9,2.55,2.25],sky:[.46,.58,.80],gnd:[.34,.32,.34],cu:'#cc7a44',y:['#7f9aaa','#3a5674','#ffe2b0'],night:0,fx:'snow'}
];
const RAY = `uniform vec2 uWH;uniform sampler3D uN,uV;uniform vec4 uF;
float nz(vec3 p){return texture(uN,p*.125).a;}vec3 gz(vec3 p){return texture(uN,p*.125).rgb-.5;}float hs(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*4375.5);}
const vec3 EYE=vec3(0,3.6325,3.0513);const float TB=-.42,LQ=-.27,TS=.43;
vec3 ray(vec2 v){vec2 s=(v-.5)*uWH;return normalize(vec3(s.x,(s.y-760.)*.7071,-(s.y+760.)*.7071));}
vec2 toUv(vec3 p){vec3 q=p-EYE;float d=-(q.y+q.z)*.7071;vec2 s=vec2(q.x,(q.y-q.z)*.7071)/d*760.;return s/uWH+.5;}`;
// сад за столом: размытая листва и огни, рисуется отдельно и в половину размера
const YARDF = FRAG+`in vec2 v;out vec4 o;${RAY}
uniform vec3 uY[3];uniform float uNight;
#define Z int(min(uNight,0.))
vec3 bok(vec2 q,float s,float n){vec2 g=q*s,i=floor(g),f=fract(g);vec3 c=vec3(0);for(int j=Z;j<9;j++){vec2 k2=vec2(j%3-1,j/3-1),d=i+k2+n;float h=hs(d);vec2 w=k2+vec2(hs(d+3.),hs(d+7.))-f;float r=.16+.30*hs(d+11.),l=length(w);float m=smoothstep(r,r*.82,l)*(.50+.50*smoothstep(r*.3,r,l));float k=hs(d+5.);c+=step(.5,h)*m*(h-.42)*mix(uY[2],uY[0]*2.4+uY[2]*.12,k);}return c;}
vec3 yard(vec3 d){vec2 q=vec2(d.x,d.y+.42)*1.7;float n=textureLod(uN,vec3(q*.42,.3),2.6).a,m=textureLod(uN,vec3(q*.95+3.,.7),2.).a,w=textureLod(uN,vec3(q*2.1+1.,.2),1.4).a;
 float gl=exp(-dot((q-vec2(-.55,.75))*vec2(.9,1.1),(q-vec2(-.55,.75))*vec2(.9,1.1))*1.15);float gp=smoothstep(.44,.60,n*.55+m*.45);
 vec3 c=mix(uY[1],uY[0],smoothstep(.36,.62,m*.6+w*.4))*(.22+.55*gl);c+=mix(uY[0],uY[2],.45)*gp*gl*.95;c+=uY[2]*gl*gl*.30;
 float sp=.35+1.3*gp;for(int j=Z;j<(uNight>.5?4:3);j++){vec4 w=j==0?vec4(3.1,1,0,.34):j==1?vec4(5.3,40,.37,.42):j==2?vec4(9,90,.11,.30):vec4(2.86,17,.64,1.4);vec3 b=bok(q+w.z,w.x,w.y)*w.w;c=j<3?c+b*sp*(.35+gl):c*.55+b*uY[2];}return c;}
void main(){vec3 rd=ray(v),pt=EYE+rd*((TB-EYE.y)/rd.y);o=vec4(sqrt(clamp(yard(rd)*mix(.25,1.,smoothstep(-4.35,-4.75,pt.z))*.5,0.,1.)),.5);}`;
const BAKEF = FRAG+`in vec2 v;layout(location=0) out vec4 o;layout(location=1) out vec4 o1;${RAY}
uniform vec3 uG[3],uSun,uSunC,uSky,uGnd,uCu,uY[3];uniform float uNight;uniform sampler2D uYd;

#define Z int(min(uNight,0.))
float n0(vec3 p){return textureLod(uN,p*.125,0.).a;}
float sm(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
float cyl(vec3 p,float r,float h){vec2 d=vec2(length(p.xz)-r,abs(p.y)-h);return min(max(d.x,d.y),0.)+length(max(d,0.));}
vec2 op(vec2 a,vec2 b){return a.x<b.x?a:b;}

vec2 pot(vec3 p){float r=length(p.xz);
 vec2 q=vec2(r,p.y);float R=length(vec2(r,min(p.y+.02,0.)*1.05));float d=max(abs(R-1.03)-.028,p.y);vec2 h=vec2(d,2.);
 h=op(h,vec2(length(q-vec2(1.055,.005))-.050,2.));
 vec3 c=vec3(abs(p.x)-1.06,p.y+.06,abs(p.z));vec2 e=vec2(length((c.xz-vec2(.12,0))*vec2(1.,.62))-.17,c.y-.05);h=op(h,vec2(min(length(e)-.036,length(c-vec3(-.01,0,.24))-.050),3.));
 return h;}
float towel(vec3 p){p-=vec3(-1.42,TB+.05,1.72);float c=.86,s=.5;p.xz=mat2(c,-s,s,c)*p.xz;float f=.05*sin(p.x*7.+sin(p.z*3.)*1.4)+.035*sin(p.z*4.+p.x*2.)+.03*n0(p*4.);vec3 q=abs(p-vec3(0,f,0))-vec3(.60,.018,.85);return(length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-.024)*.65;}
vec2 map(vec3 p){vec2 h=pot(p);
 h=op(h,vec2(towel(p),5.));
 vec3 b=p-vec3(1.46,TB,-2.62);float R=length(b.xz);float bo=max(R-.27,abs(b.y-.42)-.42)-.03;bo=sm(bo,cyl(b-vec3(0,1.15,0),.075,.24)-.015,.28);h=op(h,vec2(bo,6.));h=op(h,vec2(cyl(b-vec3(0,1.46,0),.07,.09)-.01,7.));
 vec3 t=p-vec3(-1.42,TB,-2.62);R=length(t.xz);float te=max(abs(R-(.36+.16*t.y))-.03,abs(t.y-.36)-.36);te=min(te,length(vec2(R-.50,t.y-.68))-.055);te=min(te,cyl(t-vec3(0,.52,0),.41,.03)-.02*n0(t*9.));h=op(h,vec2(te,t.y>.45&&R<.43?9.:8.));
 vec3 s=p-vec3(1.58,TB+.07,1.36);s.xz=mat2(.80,.60,-.60,.80)*s.xz;float sp=length(vec3(s.x,s.y*1.,clamp(s.z,-.1,1.1)-s.z).xyz)-.042;vec3 bw=s-vec3(0,.01,-.28);float bl=length(bw*vec3(1.,1.9,.72))-.19;bl=max(bl*.55,-(length((bw-vec3(0,.12,0))*vec3(1.,1.5,.72))-.17)*.55);h=op(h,vec2(sm(sp,bl,.08),7.));
 return h;}
vec3 nor(vec3 p){vec3 n=vec3(0);for(int i=Z;i<4;i++){vec3 e=vec3((i+3)>>1&1,i>>1&1,i&1)*2.-1.;n+=e*map(p+e*.004).x;}return normalize(n);}

vec3 env(vec3 r){float l=textureLod(uN,r*.34+.2,1.6).a,l2=textureLod(uN,r*1.1+.6,.5).a;vec3 s=uSky*(.35+2.6*smoothstep(.44,.60,l*.7+l2*.3))+uSunC*(pow(max(dot(r,uSun),0.),20.)*1.1+.18*pow(max(dot(r,uSun),0.),4.));vec3 g=mix(uGnd,uG[1],.4);s=mix(s,uY[2]*.55+uY[0]*.4,smoothstep(.0,-.9,r.z)*.35);return mix(g,s,smoothstep(-.12,.25,r.y));}
void main(){vec3 rd=ray(v+uF.xy/uWH),p;float t=2.,m=0.;vec2 h;for(int i=0;i<110;i++){p=EYE+rd*t;h=map(p);if(h.x<.0015*t){m=h.y;break;}t+=h.x*.85;if(t>14.)break;}
 float tt=(TB-EYE.y)/rd.y;vec3 pt=EYE+rd*tt;bool tab=pt.z>-4.35;float tl=(LQ-EYE.y)/rd.y;vec3 pl=EYE+rd*tl;bool liq=length(pl.xz)<1.0;
 vec3 n=vec3(0,1,0),al=vec3(.5),em=vec3(0);float ro=.5,me=0.,g=1.,cl=0.;
 if(m>0.&&liq&&t>tl&&m<4.)m=0.;if(m==0.&&liq&&(!tab||tl<tt)){o=vec4(0);o1=vec4(0);return;}
 if(m==0.||(tab&&tt<t&&m!=0.)){if(tab){p=pt;t=tt;m=1.;}else{o=vec4(texture(uYd,v).rgb,.5);o1=vec4(0,0,0,.5);return;}}
 if(m<1.5){
   vec2 q=p.xz/TS+.5,id=floor(q),u=fract(q)-.5;float h1=hs(id),h2=hs(id+7.3),h3=hs(id+19.1);float an=(h3-.5)*.05,cs=cos(an),sn=sin(an);u=mat2(cs,sn,-sn,cs)*u+(vec2(h2,h1)-.5)*.018;
   vec2 e=abs(u)-(.462-.012*h2)+.03;float ed=-(length(max(e,0.))+min(max(e.x,e.y),0.)-.03)+.016*(nz(vec3(p.xz*17.,h1*5.))-.5);float gr=smoothstep(.0,.016,ed);
   float pool=nz(vec3(p.xz*4.2,h1*9.)),fine=nz(vec3(p.xz*21.,h2*7.));vec3 k=mix(uG[0],uG[1],clamp(h1*h1*.75+.42*(pool-.35),0.,1.));k*=.72+.55*h2;k*=.86+.28*fine;k=mix(k,k*1.5+uG[1]*.18,smoothstep(.075,.0,ed)*.75);
   float pit=smoothstep(.10,.055,texture(uV,vec3(p.xz*2.6,h3*3.)).r)*step(.72,h2+.2*fine);k=mix(k,k*.35,pit*.8);vec3 cr=texture(uV,vec3(p.xz*1.5,h1*3.)).rgb;k*=1.-.22*smoothstep(.030,.0,cr.g)*step(.45,h3);
   float chip=smoothstep(.12,.04,length(abs(u)-.46)-.05*nz(vec3(p.xz*9.,7.)))*step(.96,hs(id+floor((u+.5)*2.)*.5))*step(-2.6,p.z);k=mix(k,mix(vec3(.36,.15,.07),vec3(.50,.24,.12),fine),chip);
   al=mix(uG[2]*(.75+.6*nz(vec3(p.xz*23.,1.))),k,gr);
   vec2 ti=(vec2(h3,h1)-.5)*.115;vec3 ng=vec3(ti.x,1.,ti.y);ng.xz+=gz(vec3(p.xz*2.7,h1*4.)).xy*.20+gz(vec3(p.xz*8.,h2)).xy*.075;ng.xz+=sign(u)*pow(smoothstep(.09,.0,ed),2.)*vec2(step(abs(u.y),abs(u.x)),step(abs(u.x),abs(u.y)))*.55;n=normalize(ng);ro=mix(.92,mix(.07+.05*fine,.7,chip),gr);g=gr;cl=gr*(1.-chip);}
 else{n=nor(p);
  if(m<2.5){float r=length(p.xz),a=atan(p.z,p.x);al=uCu;me=1.;ro=.17+.16*nz(p*7.);al=mix(al,al*vec3(.50,.34,.32),smoothstep(.50,.85,nz(p*2.6+2.))*.55);al=mix(al,vec3(.12,.34,.26),smoothstep(.72,.88,nz(p*5.+7.))*.30);
    if(p.y<-.03){vec3 hq=vec3(cos(a)*1.25,p.y*1.55,sin(a)*1.25);float e=.018,f0=texture(uV,hq).r;vec3 gd=vec3(texture(uV,hq+vec3(e,0,0)).r,texture(uV,hq+vec3(0,e,0)).r,texture(uV,hq+vec3(0,0,e)).r)-f0;gd/=e;n=normalize(n+(gd-n*dot(gd,n))*.050);al*=.80+.42*smoothstep(.0,.5,f0);}
    float soot=smoothstep(-.14,-.42,p.y)*step(1.,r);al*=1.-.75*soot;ro+=soot*.4;}
  else if(m<3.5){al=mix(uCu,vec3(.78,.50,.18),.65);me=1.;ro=.20+.1*nz(p*9.);}
  else if(m<5.5){vec3 q=p-vec3(-1.42,TB,1.72);q.xz=mat2(.86,-.5,.5,.86)*q.xz;float s=smoothstep(.014,.0,abs(abs(q.z)-.66)-.040)+smoothstep(.012,.0,abs(abs(q.z)-.55)-.010);al=mix(vec3(.70,.63,.50),vec3(.50,.10,.06),clamp(s,0.,1.)*.9);al*=.84+.30*nz(q*vec3(46.,3.,5.))*nz(q*vec3(5.,3.,46.)+4.)*1.6;ro=.95;}
  else if(m<6.5){float f=pow(1.-abs(dot(n,rd)),1.4);float ol=smoothstep(.72,.70,p.y-TB);al=mix(vec3(.05,.09,.02),mix(vec3(.30,.24,.01),vec3(.62,.48,.03),smoothstep(.4,-.7,n.x)),ol);al*=.30+1.1*f;em=al*uSunC*(.10+.30*smoothstep(.2,-.8,n.x))*ol;ro=.03;}
  else if(m<7.5){float w=nz(vec3(p.x*5.+p.z*5.,p.y*9.,(p.z-p.x)*1.6)*2.2);al=mix(vec3(.17,.075,.03),vec3(.44,.24,.11),w);ro=.45;}
  else if(m<8.5){al=mix(vec3(.38,.13,.055),vec3(.58,.26,.13),nz(p*6.));al=mix(al,vec3(.60,.52,.44),smoothstep(.60,.8,nz(p*3.4+5.))*.45);al*=.86+.2*nz(vec3(1.,p.y*30.,2.));ro=.8;}
  else{al=vec3(.035,.022,.012)*(.6+nz(p*30.));ro=1.;}}
 float ao=1.;for(int j=Z+1;j<7;j++){float i=float(j),s=i*i*.022;ao-=(s-map(p+n*s).x)*.62/i;}ao=clamp(ao,.08,1.);if(m<1.5)ao*=mix(.5,1.,g);

 float sh=1.,q=.02;for(int i=0;i<44;i++){float d=map(p+vec3(0,.004,0)+uSun*q).x;sh=min(sh,.5+.5*d/(.075*q+.004));q+=clamp(d,.018,.22);if(sh<0.||q>5.)break;}sh=clamp(sh,0.,1.);sh=sh*sh*(3.-2.*sh);
 vec3 vv=-rd,r=reflect(rd,n);float nv=max(dot(n,vv),.03),f0=mix(.05,.78,me),f=f0+(1.-f0)*pow(1.-nv,5.)*(1.-ro*.8);
 vec3 amb=al*(1.-me*.94)*mix(uGnd,uSky,n.y*.5+.5)*ao*1.05;
 float oc=1.;if(cl>0.||me>0.){float a=.05;for(int i=0;i<14;i++){float d=map(p+n*.01+r*a).x;oc=min(oc,.5+.5*d/(.10*a+.01));a+=clamp(d,.03,.3);if(a>2.5)break;}oc=clamp(oc,0.,1.);}
 vec3 rc=mix(uGnd*.25+uCu*.05,env(normalize(mix(r,n,ro*.4))),oc);vec3 re=rc*mix(vec3(1),al*1.45,me)*f*(1.-ro*.6)*mix(ao,1.,.4)*(1.+cl*.9);
 vec3 hw=normalize(uSun+vv);float nh=max(dot(n,hw),0.),aa=max(ro*ro,.010);float D=aa*aa/pow(nh*nh*(aa*aa-1.)+1.,2.)*.32;
 vec3 su=uSunC*sh*max(dot(n,uSun),0.)*(al*(1.-me*.94)+min(D*.25,7.)*mix(vec3(1),al*1.3,me)*f);
 o=vec4(sqrt(clamp((amb+re+em)*.5,0.,1.)),m<1.5?1.:.75);o1=vec4(sqrt(clamp(su*.33,0.,1.)),g);}`;
const BGF = FRAG+`in vec2 v;out vec4 o;${RAY}
uniform sampler2D uA,uA1,uB,uB1;uniform vec3 uSun,uSunC,uSky,uSoup,uSoup2,uCu;uniform vec4 uFoam;uniform vec4 uRip[8];uniform vec4 uFl;uniform float uNight,uWet;
float dap(vec2 p){float t=uF.x;vec2 w=vec2(sin(t*.7)*.05+sin(t*1.9)*.018,cos(t*.53)*.04);float a=textureLod(uN,vec3(p*.15+w,t*.012),1.2).a,b=textureLod(uN,vec3(p*.40-w*1.7+.4,t*.02+.3),.7).a;return mix(.10,1.18,smoothstep(.40,.56,a*.66+b*.38));}

vec4 foam(vec2 p,out vec3 n){float t=uF.x*.03,h=0.,k=1.,s=1.35,ca=1.,sp=0.;vec2 g=gz(vec3(p*1.4,t)).xy*.5;for(int i=0;i<3;i++){vec3 x=vec3(p*s,t+float(i)*.31);vec4 c=texture(uV,x);float ra=.22+.25*c.b,z=clamp(c.r/ra,0.,1.);vec2 d=vec2(texture(uV,x+vec3(.012,0,0)).r,texture(uV,x+vec3(0,.012,0)).r)-c.r;d/=length(d)+1e-4;g+=d*z*z*k*.60;h+=sqrt(1.-z*z)*k;ca*=1.-.22*k*smoothstep(.85,1.,z);sp+=k*step(.62,c.a)*smoothstep(.16,.07,length(d*z-vec2(-.40,-.28)));s*=2.3;k*=.58;}n=normalize(vec3(g.x,1.,g.y));return vec4(h*.55,ca,sp,0);}
vec3 frot(vec2 p,vec2 dir,float ed,vec3 rd,float dp){vec3 n;vec4 fo=foam(p,n);n=normalize(n+vec3(dir.x,0,dir.y)*(1.-ed)*1.4);vec3 fc=mix(vec3(1.,.965,.89),uSoup2*.95+.16,clamp(.05+1.05*(1.-fo.y)+.42*(1.-ed),0.,1.));float df=max(dot(n,uSun)*.60+.40,0.);return fc*(uSunC*(.07+dp*(.07+.36*df))+uSky*.86)*mix(.74,1.,fo.y)*(.95+.45*fo.x)*mix(.78,1.,ed)+uSoup2*uSunC*.10*(1.-fo.y)+(uSky*.6+uSunC*.42*dp)*min(fo.z,1.);}
void main(){vec2 uv=v;vec3 rd=ray(v);float tt=(TB-EYE.y)/rd.y;vec3 p=EYE+rd*tt;float hide=0.,fl=1.,xf=0.,ta=texture(uA,v).a;

 float k=0.;if(uFl.x>0.&&p.z>-4.35){vec2 q=p.xz/TS+.5,id=floor(q);vec2 c=(id)*TS;float ph=clamp((uFl.x*7.5-length(c-uFl.yz))*1.25+.35*hs(id),0.,1.);ph=ph*ph*(3.-2.*ph);if(ta<.9)xf=ph;else{float cs=cos(ph*3.14159);k=step(.5,ph);fl=.55+.45*abs(cs);vec2 d=(p.xz-c)/vec2(max(abs(cs),.03),1.);if(ph>.001&&ph<.999){if(abs(d.x)>TS*.49)hide=1.;uv=toUv(vec3(c.x+d.x,TB,c.y+d.y));}}}
 vec4 a=k>.5?texture(uB,uv):texture(uA,uv),b=k>.5?texture(uB1,uv):texture(uA1,uv);if(uFl.x>0.&&(p.z<=-4.35||ta<.9)){float z=p.z<=-4.35?smoothstep(.45,.9,uFl.x):xf;a=mix(a,texture(uB,uv),z);b=mix(b,texture(uB1,uv),z);}
 vec3 c=vec3(0),c2=vec3(0);float lm=smoothstep(.44,.06,a.a);
 if(lm>0.){float tl=(LQ-EYE.y)/rd.y;vec3 q=EYE+rd*tl;float r=length(q.xz),t=uF.x;vec2 sw=q.xz;float an=uFoam.z*smoothstep(1.,.0,r)*3.+t*.03;sw=mat2(cos(an),-sin(an),sin(an),cos(an))*sw;
  vec2 g=gz(vec3(sw*2.6,t*.35)).xy*.55+gz(vec3(sw*7.3+3.,t*.7)).xy*.22;float cr=0.;
  for(int i=0;i<8;i++){vec4 w=uRip[i];if(w.w<=0.)continue;vec2 d=q.xz-w.xy;float l=length(d),e=w.z*.95,x=(l-e)*17.;float am=exp(-x*x*.10)*w.w*exp(-w.z*2.2);g+=d/(l+.01)*cos(x)*am*3.4;cr+=am*(.5+.5*sin(x));}
  vec3 n=normalize(vec3(g.x*.40,1.,g.y*.40));

  vec2 w1=gz(vec3(sw*1.5,t*.05)).xy,w2=gz(vec3(sw*2.4+w1*2.8,t*.07+2.)).xy;float f1=nz(vec3(sw*2.0+w2*3.2,t*.08)),f2=nz(vec3(sw*4.6+w2*4.5+3.,t*.10));float fi=pow(1.-abs(f1*2.-1.),4.);
  vec3 so=mix(uSoup*.40,uSoup*.95,smoothstep(.30,.66,f1*.7+f2*.3));so=mix(so,uSoup2,fi*.26+.26*smoothstep(.62,.80,f2));so*=mix(1.12,.50,smoothstep(.45,1.,r));so=mix(so,uCu*.30,smoothstep(.86,1.,r)*.5);
  float dp=mix(.45,1.,dap(q.xz)),sp=0.,oil=0.;vec3 on=n;

  for(int i=0;i<2;i++){float s=i==0?1.05:2.3;vec3 x=vec3(sw*s+w1*.10,.37+float(i)*.3+t*.004);vec4 k4=texture(uV,x);float ra=.07+.13*k4.b;if(k4.a>.50&&k4.r<ra){float e=k4.r/ra;vec2 gd=vec2(texture(uV,x+vec3(.012,0,0)).r,texture(uV,x+vec3(0,.012,0)).r)-k4.r;gd=normalize(gd+1e-5);on=normalize(vec3(gd.x*e*.75,1.,gd.y*e*.75)+vec3(n.x,0,n.z));so=mix(so,mix(uSoup2,vec3(.95,.62,.10),.45)*1.05,.55*smoothstep(1.,.85,e));so*=1.-.35*smoothstep(.75,1.,e);oil=1.;}}
  vec4 he=texture(uV,vec3(sw*3.6+w1*.2,.81));if(he.a>.80&&he.r<.17*(.6+.8*nz(vec3(sw*40.,1.))))so=mix(vec3(.06,.17,.02),vec3(.16,.34,.05),nz(vec3(sw*60.,2.)));
  float nl=max(dot(on,uSun),0.);c2=so*(uSunC*dp*nl*.78+uSky*.85);
  vec3 rf=reflect(rd,on);float l=textureLod(uN,rf*.5+vec3(t*.01,0,0),.8).a;vec3 sk=uSky*(.25+2.8*smoothstep(.46,.60,l));float f=.045+.955*pow(1.-max(dot(on,-rd),0.),5.);c2+=sk*f*1.7;
  sp=pow(max(dot(rf,uSun),0.),oil>.5?120.:260.);c2+=uSunC*sp*(oil>.5?1.7:3.)*dp;c2+=(so*.8+uSky*.12)*cr;

  vec4 bu=texture(uV,vec3(sw*1.7,t*.21));float br=.05+.17*bu.b*bu.b,be=bu.r/br;if(be<1.&&bu.a>.62-uFoam.y*.45){float ri=smoothstep(.55,1.,be);c2=mix(c2,c2*1.2+uSky*.06,.6);c2+=(uSky*.55+uSunC*.18)*ri*ri*.7;}
  c2+=(uSky*.5+uSunC*.16)*smoothstep(.018,.0,abs(r-.978))*.5*step(uFoam.x,1.);

  if(uFoam.x>.004){float fr=r+.20*(nz(vec3(sw*2.6,t*.1))-.5)+.07*(f2-.5);float ln=1.04-uFoam.x*1.10;float fm=smoothstep(ln,ln+.035,fr);if(fm>.001){vec3 lf=frot(sw,-q.xz,smoothstep(ln,ln+.16,fr),rd,dp);c2=mix(c2*mix(1.,.65,smoothstep(ln-.10,ln,fr)),lf,fm);}else c2*=mix(1.,.65,smoothstep(ln-.10,ln,fr));}
  c2*=mix(1.,mix(.42,1.,smoothstep(1.0,.80,r-.16*smoothstep(-.5,.7,q.z))),smoothstep(1.2,1.,uFoam.x));c2+=uSoup*uFoam.w*.6;
 }
 if(lm<1.){c=a.rgb*a.rgb*2.;vec3 s=b.rgb*b.rgb*3.;float dp=a.a>.6?dap(p.xz*(a.a>.9?1.:.8)):1.;c=(c*mix(.80,1.06,dp)+s*dp)*fl;if(hide>.5)c=vec3(.020,.016,.013);
  float r=length(p.xz);if(a.a>.6){c*=mix(.36,1.,smoothstep(3.6,1.0,length((p.xz-vec2(-.2,-.5))*vec2(1.,.85))));c+=uSoup*max(0.,dot(c,vec3(.6)))*exp(-abs(r-1.1)*3.)*.5;}

  if(uNight>.4){float gl=exp(-max(r-1.,0.)*1.5);c+=c*vec3(1.,.48,.16)*gl*(2.2+.4*sin(uF.x*9.)*sin(uF.x*5.3))*uNight;}
  if(uWet>0.&&a.a>.9){float pu=smoothstep(.45,.62,nz(vec3(p.xz*2.,3.)));vec2 w=gz(vec3(p.xz*9.,uF.x*3.)).xy;vec3 rf=reflect(rd,normalize(vec3(w.x*.12,1.,w.y*.12)));float l=textureLod(uN,rf*.5,2.).a;c=mix(c,c*.7+uSky*(.12+.5*smoothstep(.4,.62,l)),pu*uWet*.75);}

  if(uFoam.x>1.){float R=length(p.xz-vec2(0,.10)),an=atan(p.z,p.x),ov=(uFoam.x-1.)*.50+.92+.17*abs(sin(an*2.5+.7))+.10*abs(sin(an*5.5+2.))+.04*abs(sin(an*13.));if(p.z>-4.35){c*=mix(.45,1.,smoothstep(ov-.02,ov+.13,R));float m=smoothstep(ov,ov-.02,R);if(m>0.)c=mix(c,frot(p.xz,p.xz,smoothstep(ov,ov-.20,R),rd,mix(.45,1.,dap(p.xz))),m);}}
 }
 o=vec4(mix(c,c2,lm)*uFl.w,1);}`;
let bakeP = null, yardP = null, bgP = null, BK = null, BK2 = null, thm = 0;
const TBL = v => [v[0],V.dot(v,UP),-V.dot(v,FW)]; // из осей камеры в оси стола
const lightOf = th => ({uSun:V.norm(th.sun),uSunC:th.sc,uSky:th.sky,uGnd:th.gnd,uKey:th.y.flatMap(lin).slice(6)});
const scene = {foam:0, boil:0, swirl:0, flash:0, soup:lin('#d8601c'), soup2:lin('#f0a030'), to:null, rip:[], flip:0, fx:0, fz:0, dim:1};
const bakeW = () => [round(min(1100,glc.width)),round(min(1100,glc.width)*glc.height/glc.width)];
// четыре прохода со сдвигом на долю пикселя: края гладкие. n — сколько проходов сделать сейчас
function bakeStep(B, n=4){ const th = TH[B.i], Y = target(B.w>>1,B.h>>1); gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); bind(0,N3,gl.TEXTURE_3D); bind(1,C3,gl.TEXTURE_3D); into(Y); use(yardP,{uN:0,uWH:[W,H],uY:th.y.flatMap(lin),uNight:th.night}); full(); into(B); bind(2,Y.t); for (; n > 0 && B.n < 4; n--) { const j = [[-.3,-.1],[.1,.3],[.3,-.3],[-.1,.1]][B.n]; gl.enable(gl.BLEND); gl.blendColor(0,0,0,1/(B.n+1)); gl.blendFunc(gl.CONSTANT_ALPHA,gl.ONE_MINUS_CONSTANT_ALPHA); use(bakeP,{uN:0,uV:1,uYd:2,uWH:[W,H],uF:[j[0]*W/B.w,j[1]*W/B.w,0,0],uG:th.g.flatMap(lin),uSun:TBL(V.norm(th.sun)),uSunC:th.sc,uSky:th.sky,uGnd:th.gnd,uCu:lin(th.cu),uY:th.y.flatMap(lin),uNight:th.night}); full(); B.n++; } gl.disable(gl.BLEND); Y.free(); return B; }
function bakeTheme(i, n=4){ const [w,h] = bakeW(), T = target(w,h,{n:2}); T.i = i; T.n = 0; return bakeStep(T,n); }
function drawScene(){ // фон кадра
  const th = TH[thm]; gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); bind(0,N3,gl.TEXTURE_3D); bind(1,C3,gl.TEXTURE_3D); const b2 = BK2||BK; bind(3,BK.ts[0]); bind(4,BK.ts[1]); bind(5,b2.ts[0]); bind(6,b2.ts[1]);
  const rp = []; for (let i = 0; i < 8; i++) { const r = scene.rip[i]; r ? rp.push(r.x,r.z,r.t,r.a) : rp.push(0,0,9,0); }
  use(bgP,{...LIGHT,uSun:TBL(LIGHT.uSun),uN:0,uV:1,uA:3,uA1:4,uB:5,uB1:6,uWH:[W,H],uF:[time,0,0,0],uSoup:scene.soup,uSoup2:scene.soup2,uCu:lin(th.cu),uFoam:[scene.foam,scene.boil,scene.swirl,scene.flash],uRip:rp,uFl:[scene.flip,scene.fx,scene.fz,scene.dim],uNight:th.night,uWet:th.fx === 'rain' ? 1 : 0}); full();
}
const splashAt = (x, z, a=1) => { scene.rip.unshift({x,z,t:0,a}); scene.rip.length = min(8,scene.rip.length); };
// точка (x,y,z) в осях стола (в радиусах котла) → место в мире игры и обратно
const world = (x, y, z) => { const r = POT.r, c = [0,POT.y,POT.z]; return [c[0]+x*r, c[1]+y*r*UP[1]-z*r*FW[1], c[2]+y*r*UP[2]-z*r*FW[2]]; };
const local = p => { const q = [p[0],p[1]-POT.y,p[2]-POT.z]; return [q[0]/POT.r,V.dot(q,UP)/POT.r,-V.dot(q,FW)/POT.r]; };
