/* ================= ЧАСТИЦЫ: сотни штук за один вызов, форму рисует шейдер ================= */
const DUST = 0, DROP = 1, GLOW = 2, PULP = 3, LEAF = 4, SHAD = 5, WASP = 6, SEED = 7, STAR = 8, RAIN = 9, RING = 10, FLAME = 11, SLASH = 12;
const PV = VERT+`in vec2 aP;in vec4 aI,aJ,aK;uniform vec4 uCam;out vec2 q;out vec4 c;flat out vec4 k;void main(){q=aP*1.02;c=aJ;k=aK;float s=sin(aI.w),o=cos(aI.w);vec2 p=vec2(aP.x*aK.z,aP.y)*aI.z;gl_Position=vec4((aI.xy+vec2(p.x*o-p.y*s,p.x*s+p.y*o)-vec2(195.,0))*uCam.xy-vec2(0,1.),0,1);gl_Position.y=-gl_Position.y;}`;
const PF = FRAG+`in vec2 q;in vec4 c;flat in vec4 k;out vec4 o;uniform sampler3D uN;uniform vec3 uSun,uSunC,uSky;uniform float uT;
void main(){int t=int(k.x+.5);float r=length(q),a=0.,ad=0.;vec3 l=c.rgb;
 if(t==0){float n=texture(uN,vec3(q*.16+k.y,k.y*3.+uT*.03)).a;a=smoothstep(1.,.1,r+.55*(n-.45))*c.a;l*=(uSky*.75+uSunC*(.22+.25*(q.y*-.5+.5)));}
 else if(t==1){if(r>1.)discard;float h=sqrt(1.-r*r);vec3 n=normalize(vec3(q.x,-q.y,h*1.1));float d=max(dot(n,uSun),0.);float inn=pow(max(dot(normalize(vec3(-n.x,-n.y,n.z)),uSun),0.),2.);l=c.rgb*(uSky*.35+uSunC*(.22*d+.75*inn));float f=.04+.96*pow(1.-h,3.);l+=uSky*f*.7+uSunC*pow(max(dot(reflect(vec3(0,0,-1),n),uSun),0.),60.)*4.;a=smoothstep(1.,.86,r)*c.a*mix(.80,1.,f);}
 else if(t==2){a=pow(max(0.,1.-r),2.4)*c.a;ad=1.;}
 else if(t==3){float n=texture(uN,vec3(q*.22+k.y*3.,k.y)).a;float e=r+.75*(n-.5);if(e>.86)discard;vec3 g=texture(uN,vec3(q*.4+k.y,k.y*5.)).rgb-.5;vec3 m=normalize(vec3(q.x,-q.y,sqrt(max(.05,1.-r*r)))+g*1.4);l=c.rgb*(uSky*.6+uSunC*(.25+.7*max(dot(m,uSun),0.)))+uSunC*pow(max(dot(reflect(vec3(0,0,-1),m),uSun),0.),26.)*.9;a=smoothstep(.86,.78,e)*c.a;}
 else if(t==4){float w=.42*(1.-q.x*q.x);if(abs(q.y)>w||r>1.)discard;float ve=smoothstep(.05,.015,abs(q.y))+.4*smoothstep(.08,.02,abs(fract(q.x*3.+abs(q.y)*2.)-.5));l=c.rgb*(uSky*.6+uSunC*(.35+.5*k.w))*(1.+.5*ve);a=c.a;}
 else if(t==5){a=smoothstep(1.,.0,r);a=a*a*(3.-2.*a)*c.a;l=vec3(0.02,.015,.03);}
 else if(t==6){
  vec2 p=q*1.5;float bo=length((p-vec2(.42,0))*vec2(1.,1.75))-.52;float th=length((p+vec2(.32,0))*vec2(1.,1.2))-.26;float he=length(p+vec2(.72,0))-.17;float d=min(bo,min(th,he));float fl=.5+.5*sin(uT*170.+k.y*40.);float wi=length((vec2(p.x-.02,abs(p.y)-.55-.16*fl))*vec2(1.7,1.4))-.50;
  if(d<0.){vec3 b=bo<0.?mix(vec3(.86,.50,.03),vec3(.03,.02,.015),step(.5,fract(p.x*3.4))):th<0.?vec3(.05,.03,.02):vec3(.70,.42,.05);float nn=clamp(-d*4.,0.,1.);l=b*(uSky*.6+uSunC*(.25+.8*nn))+uSunC*.5*smoothstep(.12,.0,length(p-vec2(.25,-.16)));a=c.a;}else if(wi<0.){l=vec3(.75,.80,.85)*(uSky+uSunC*.4);a=.34*c.a;}else discard;}
 else if(t==7){float e=length(q*vec2(1.,1.7));if(e>1.)discard;float h=sqrt(1.-e*e);vec3 n=normalize(vec3(q.x,-q.y*1.7,h));l=c.rgb*(uSky*.6+uSunC*(.2+.8*max(dot(n,uSun),0.)))+uSunC*pow(max(dot(reflect(vec3(0,0,-1),n),uSun),0.),40.)*1.2;a=smoothstep(1.,.88,e)*c.a;}
 else if(t==8){float x=max(0.,1.-abs(q.x)),y=max(0.,1.-abs(q.y));a=(pow(x,3.)*exp(-abs(q.y)*26.)+pow(y,3.)*exp(-abs(q.x)*26.)+.7*exp(-r*r*40.))*c.a;ad=1.;}
 else if(t==9){a=smoothstep(1.,0.,abs(q.x))*smoothstep(1.,.2,abs(q.y))*c.a;l*=uSky+uSunC*.3;}
 else if(t==10){float w=k.w;a=smoothstep(w,0.,abs(r-1.+w))*c.a;ad=.5;}
 else if(t==12){float x=1.-abs(q.x);a=smoothstep(0.,.75,x)*(exp(-q.y*q.y*26.)+.35*exp(-abs(q.y)*4.5)*(1.-q.y*q.y))*c.a;ad=.9;}
 else{float n=texture(uN,vec3(q.x*.22,q.y*.22+uT*.55+k.y,k.y)).a;float s=smoothstep(1.,.2,r+.9*(n-.45)+.25*q.y*-1.);a=s*c.a;l=mix(vec3(2.2,.35,.03),vec3(3.2,1.7,.45),s*s);ad=.85;}
 if(a<.003)discard;o=vec4(l*a,a*(1.-ad));}`;
let partP = null; const PMAX = 700, pbuf = new Float32Array(PMAX*12), parts = [], pv = gl.createVertexArray(), pb = gl.createBuffer(); let ptN = 0;
gl.bindVertexArray(pv); gl.bindBuffer(gl.ARRAY_BUFFER,quadB); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0); gl.bindBuffer(gl.ARRAY_BUFFER,pb); gl.bufferData(gl.ARRAY_BUFFER,pbuf.byteLength,gl.DYNAMIC_DRAW); [2,3,4].forEach((l,i) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l,4,gl.FLOAT,false,48,i*16); gl.vertexAttribDivisor(l,1); }); gl.bindVertexArray(null);
const quadP = (t, x, y, s, rot, c, a, seed=0, st=1, w=0) => { if (ptN >= PMAX) return; pbuf.set([x,y,s,rot,c[0],c[1],c[2],a,t,seed,st,w],ptN*12); ptN++; };
function flushP(){ if (!ptN) return; gl.enable(gl.BLEND); gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA); gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); bind(0,N3,gl.TEXTURE_3D); use(partP,{...LIGHT,uN:0,uT:time,uCam:[2/W,2/H,0,0]}); gl.bindVertexArray(pv); gl.bindBuffer(gl.ARRAY_BUFFER,pb); gl.bufferSubData(gl.ARRAY_BUFFER,0,pbuf.subarray(0,ptN*12)); gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,ptN); ptN = 0; }
/* частица: t вид, p место, v скорость, s размер, l жизнь, c цвет, g притяжение, d торможение, gr рост */
const GRAV = V.add([0,0,0],UP,-1); // вниз для этого мира — от игрока к столу
function em(t, p, v, s, l, c, o={}){ if (parts.length > PMAX-120) return; parts.push({t,p:[...p],v:[...v],s,l,L:l,c,a:1,g:900,d:.4,gr:0,r:rnd(0,TAU),w:rnd(-6,6),sd:random(),st:1,back:0,...o}); }
function stepParts(dt){ for (let i = parts.length-1; i >= 0; i--) { const q = parts[i]; if (q.wait > 0) { q.wait -= dt; continue; } q.l -= dt; if (q.l <= 0) { if (q.end) q.end(q); parts[i] = parts[parts.length-1]; parts.pop(); continue; } const k = exp(-q.d*dt); for (let j = 0; j < 3; j++) { q.v[j] = q.v[j]*k+GRAV[j]*q.g*dt; q.p[j] += q.v[j]*dt; } q.r += q.w*dt; q.s += q.gr*dt; if (q.fn) q.fn(q,dt);
  if (q.wet && V.dot([q.p[0],q.p[1]-POT.y,q.p[2]-POT.z],UP) < -80) { const l = local(q.p); if (hypot(l[0],l[2]) < .92) { if (random() < .35) splashAt(l[0],l[2],.22); } q.l = 0; } } }
function drawParts(back){ for (const q of parts) { if (q.wait > 0 || !!q.back !== back) continue; const s = proj(q.p); if (s.k <= 0) continue; const f = q.l/q.L, a = q.a*(q.fade === 0 ? 1 : min(1,f*(q.fade||3)))*min(1,(q.L-q.l)*(q.in||60)); let rot = q.r, st = q.st; if (q.t === DROP) { const vx = q.v[0], vy = -q.v[1], sp = hypot(vx,vy); rot = atan2(vy,vx); st = 1+min(1.6,sp/420); } quadP(q.t,s.x,s.y,q.s*s.k,rot,q.c,a,q.sd,st,q.t === LEAF ? abs(sin(q.r*1.7)) : q.wd||.12); } flushP(); }

/* ================= СЛЕД ЛЕЗВИЯ: лента по точкам пальца ================= */
const TV = VERT+`in vec4 aP;out vec4 q;uniform vec4 uCam;void main(){q=vec4(aP.zw,aP.xy);gl_Position=vec4((aP.x-195.)*uCam.x,1.-aP.y*uCam.y,0,1);}`;
const TF = FRAG+`in vec4 q;out vec4 o;uniform sampler3D uN,uV;uniform vec3 uA,uB,uC;uniform int uK;uniform float uT,uPow;uniform vec3 uSunC,uSky;
void main(){float u=q.x,s=abs(q.y);float n=texture(uN,vec3(q.zw*.012,uT*.6)).a,m=texture(uN,vec3(q.zw*.035,uT*1.1)).a;float f=smoothstep(0.,.5,u);vec3 c;float a,ad=.35;
 float ed=1.-smoothstep(.55,1.,s+(n-.5)*.5*(1.-u));float co=exp(-s*s*22.);
 if(uK==0){c=mix(uB,uA,co)*(uSky*.5+uSunC*.6)+uC*co*1.6;a=ed*f*.9;}
 else if(uK==1){float b=smoothstep(.45,.7,m);vec3 g=vec3(q.y*.8+(n-.5),.4,.6);c=uA*(uSky*.8+uSunC*.35)+uSunC*pow(max(0.,1.-abs(q.y+.35+(m-.5)*.7)),18.)*1.5+uB*b*.3;a=ed*f*.78;ad=.05;}
 else if(uK==2){float g=step(.60,texture(uV,vec3(q.zw*.030,uT*.2)).b)*smoothstep(.22,.08,texture(uV,vec3(q.zw*.030,uT*.2)).r);c=mix(uB,uA,g)*(uSky+uSunC*.6)+uC*g;a=(g+.30*co)*f*(1.-s*.6);ad=.1;}
 else if(uK==3){float w=smoothstep(.30,.75,n+.35*(1.-s)*u);c=mix(uB,uA,w*co)*2.2;a=w*f*ed;ad=.8;}
 else if(uK==4){float h=fract(u*1.4+q.y*.22+uT*.25);vec3 r=clamp(abs(mod(h*6.+vec3(0,4,2),6.)-3.)-1.,0.,1.);c=mix(r*1.3,vec3(1.6),co*.6)*(.8+uC*.4);a=ed*f*.85;}
 else if(uK==5){float w=smoothstep(.42,.60,m+.25*(1.-s)-.15*(1.-u));c=uA*(uSky*.6+uSunC*.4);a=w*f*ed*.95;ad=0.;}
 else if(uK==6){float w=smoothstep(.25,.8,n);c=mix(uB,uA,w)*(uSky+uSunC*.45);a=w*ed*f*.62;ad=.15;}
 else{float x=sin(u*42.+uT*7.+q.y*2.);float b=smoothstep(.55,.0,abs(q.y-x*.45));c=mix(uB,uA,b)*(uSky+uSunC*.6)+uC*co*1.2;a=(b*.8+co*.8)*f;}
 c+=uC*co*uPow;a=clamp(a+co*uPow*.3,0.,1.);if(a<.004)discard;o=vec4(c*a,a*(1.-ad));}`;
let trailP = null; const tv = gl.createVertexArray(), tb = gl.createBuffer(), tdat = new Float32Array(80*2*4); gl.bindVertexArray(tv); gl.bindBuffer(gl.ARRAY_BUFFER,tb); gl.bufferData(gl.ARRAY_BUFFER,tdat.byteLength,gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0,4,gl.FLOAT,false,0,0); gl.bindVertexArray(null);
// pts: [{x,y,t}], w — ширина, st — вкус лезвия
function drawTrail(pts, w, st, pw){ const P2 = []; for (let i = 0; i < pts.length-1; i++) { const a = pts[max(0,i-1)], b = pts[i], c = pts[i+1], d = pts[min(pts.length-1,i+2)]; for (let k = 0; k < 3; k++) { const t = k/3, t2 = t*t, t3 = t2*t; P2.push([.5*(2*b.x+(c.x-a.x)*t+(2*a.x-5*b.x+4*c.x-d.x)*t2+(3*b.x-a.x-3*c.x+d.x)*t3),.5*(2*b.y+(c.y-a.y)*t+(2*a.y-5*b.y+4*c.y-d.y)*t2+(3*b.y-a.y-3*c.y+d.y)*t3),lerp(b.f,c.f,t)]); } } const e = pts[pts.length-1]; if (!e) return; P2.push([e.x,e.y,e.f]); const n = min(80,P2.length); if (n < 2) return; const Q = P2.slice(-n);
  for (let i = 0; i < n; i++) { const a = Q[max(0,i-1)], b = Q[min(n-1,i+1)], l = hypot(b[0]-a[0],b[1]-a[1])||1, nx = -(b[1]-a[1])/l, ny = (b[0]-a[0])/l, u = i/(n-1), hw = w*pow(sin(min(1,u*1.06)*PI*.5),1.3)*(u > .93 ? 1-pow((u-.93)/.07,2)*.85 : 1)*Q[i][2]+1.1; tdat.set([Q[i][0]+nx*hw,Q[i][1]+ny*hw,u*Q[i][2],1,Q[i][0]-nx*hw,Q[i][1]-ny*hw,u*Q[i][2],-1],i*8); }
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA); gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); bind(0,N3,gl.TEXTURE_3D); bind(1,C3,gl.TEXTURE_3D); use(trailP,{...LIGHT,uN:0,uV:1,uA:st.a,uB:st.b,uC:st.c,uK:st.k,uT:time,uPow:pw,uCam:[2/W,2/H,0,0]}); gl.bindVertexArray(tv); gl.bindBuffer(gl.ARRAY_BUFFER,tb); gl.bufferSubData(gl.ARRAY_BUFFER,0,tdat.subarray(0,n*8)); gl.drawArrays(gl.TRIANGLE_STRIP,0,n*2); }

/* ================= СБОРКА КАДРА: свечение, ударные волны, цвет, зерно ================= */
const DOWNF = FRAG+'in vec2 v;uniform sampler2D uT;uniform vec4 uP;out vec4 o;void main(){vec2 e=uP.xy;vec3 c=texture(uT,v+e*vec2(-1,-1)).rgb+texture(uT,v+e*vec2(1,-1)).rgb+texture(uT,v+e*vec2(-1,1)).rgb+texture(uT,v+e).rgb;c=min(c*.25,vec3(9.));float b=max(c.r,max(c.g,c.b));if(uP.z>0.)c*=smoothstep(uP.z,uP.z*2.4,b);o=vec4(c,1);}';
const BLURF = FRAG+'in vec2 v;uniform sampler2D uT;uniform vec2 uD;out vec4 o;void main(){vec3 c=texture(uT,v).rgb*.227;c+=(texture(uT,v+uD*1.385).rgb+texture(uT,v-uD*1.385).rgb)*.316;c+=(texture(uT,v+uD*3.231).rgb+texture(uT,v-uD*3.231).rgb)*.0703;o=vec4(c,1);}';
const POSTF = FRAG+`in vec2 v;out vec4 o;uniform sampler2D uT,uB,uB2;uniform vec2 uWH;uniform vec4 uS[4];uniform vec4 uM;uniform vec4 uG;uniform vec3 uTint,uFlash;uniform float uBl;uniform vec4 uLa;
void main(){vec2 p=v,px=vec2((v.x-.5)*uWH.x+195.,(1.-v.y)*uWH.y);for(int i=0;i<4;i++){vec4 s=uS[i];if(s.w<=0.)continue;vec2 d=px-s.xy;float l=length(d),x=(l-s.z)/26.;float w=exp(-x*x)*s.w;p-=vec2(d.x,-d.y)/(l+.01)*w/uWH*vec2(1.,1.);}
 p=(p-.5)*uM.y+.5+uM.zw;vec2 ab=(p-.5)*uM.x;vec3 c=vec3(texture(uT,p+ab).r,texture(uT,p).g,texture(uT,p-ab).b);
 if(uBl>0.){vec3 b2=texture(uB,p).rgb*.5+texture(uB2,p).rgb*.5;c=mix(c,b2,uBl);}else c+=texture(uB,p).rgb*.16+texture(uB2,p).rgb*.20;
 if(uLa.w>.01){float ld=length((px-uLa.xy)*vec2(1.,.92)),la=smoothstep(uLa.z*1.45,uLa.z*.35,ld);c*=mix(vec3(1),mix(vec3(.045,.06,.10),vec3(1.5,1.22,.86),la),uLa.w);}
 c*=uG.x;c=c*(1.+uTint*.35);float vg=dot(v-.5,v-.5);c*=1.-vg*uG.y;c+=uFlash;
 c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,uG.z);c=mix(c,c*c*(3.-2.*c),.28);c+=vec3(.010,.006,.022)*(1.-l);
 float g=fract(sin(dot(v*uWH+uG.w,vec2(12.98,78.23)))*43758.5);o=vec4(pow(clamp(c,0.,1.),vec3(1./2.2))+(g-.5)*.022,1);}`;
let downP, blurP, postP, SC = null; const look = {ab:0, zoom:1, sx:0, sy:0, ex:.66, vig:.85, sat:.96, tint:[0,0,0], flash:[0,0,0], blur:0, lamp:[195,300,120,0]}, waves = [];
function makeScene(){ if (SC) SC.free(); const k = min(1,2/DPR)*quality, w = max(2,round(glc.width*k)), h = max(2,round(glc.height*k)), f = gl.getExtension('EXT_color_buffer_float') ? gl.R11F_G11F_B10F : HDR ? gl.RGBA16F : gl.RGBA8; const ms = min(quality > .6 ? 4 : 2,gl.getParameter(gl.MAX_SAMPLES)); const fb = gl.createFramebuffer(), rc = gl.createRenderbuffer(), rd = gl.createRenderbuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER,fb); gl.bindRenderbuffer(gl.RENDERBUFFER,rc); gl.renderbufferStorageMultisample(gl.RENDERBUFFER,ms,f,w,h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.RENDERBUFFER,rc); gl.bindRenderbuffer(gl.RENDERBUFFER,rd); gl.renderbufferStorageMultisample(gl.RENDERBUFFER,ms,gl.DEPTH_COMPONENT24,w,h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,rd);
  const r = target(w,h,{f}), q = (d) => [target(ceil(w/d),ceil(h/d),{f}),target(ceil(w/d),ceil(h/d),{f})], a = q(4), b = q(12); SC = {fb,w,h,r,a,b,free(){ gl.deleteFramebuffer(fb); gl.deleteRenderbuffer(rc); gl.deleteRenderbuffer(rd); [r,...a,...b].forEach(t => t.free()); }}; }
function finishScene(to){ // собрать кадр на экран (или в to)
  const D = SC, pass = (p, src, dst, o) => { into(dst); bind(0,src); use(p,{uT:0,...o}); full(); }; gl.bindFramebuffer(gl.READ_FRAMEBUFFER,D.fb); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,D.r.fb); gl.blitFramebuffer(0,0,D.w,D.h,0,0,D.w,D.h,gl.COLOR_BUFFER_BIT,gl.NEAREST); gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE);
  const th = look.blur > 0 ? 0 : 1.25; pass(downP,D.r.t,D.a[0],{uP:[1/D.w,1/D.h,th,0]}); for (const [s,n] of [[D.a,look.blur > 0 ? 2 : 1],[D.b,1]]) { if (s === D.b) pass(downP,D.a[0].t,s[0],{uP:[.7/D.a[0].w,.7/D.a[0].h,0,0]}); for (let i = 0; i < n; i++) { pass(blurP,s[0].t,s[1],{uD:[1/s[0].w,0]}); pass(blurP,s[1].t,s[0],{uD:[0,1/s[0].h]}); } }
  const sh = []; for (let i = 0; i < 4; i++) { const w = waves[i]; w ? sh.push(w.x,w.y,w.r,w.a) : sh.push(0,0,0,0); } bind(1,D.a[0].t); bind(2,D.b[0].t);
  pass(postP,D.r.t,to||null,{uB:1,uB2:2,uWH:[W,H],uS:sh,uM:[look.ab,look.zoom,look.sx/W,-look.sy/H],uG:[look.ex,look.vig,look.sat,(time*60)%97],uTint:look.tint,uFlash:look.flash,uBl:look.blur,uLa:look.lamp}); }
const shock = (x, y, a=16, v=620) => { waves.unshift({x,y,r:4,a:a*.7,v}); waves.length = min(4,waves.length); };
