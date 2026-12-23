/* ================= ПОЛЕ: трава, песчаная дорога кольцом, клетки, каменный бортик, пруд. Считается один раз в картинку ================= */
const COLS = 4, ROWS = 5, CW = 59, GX0 = 51, LAY = {}; // клетка шириной 59, поле начинается с 51: справа остаётся место под кнопки приложения
function layout(){ const top = SAFE+60, bot = H*.85-80, ch = clamp((bot-top-112)/5,46,67), sl = Math.max(0,bot-top-ch*5-92); LAY.ch = ch; LAY.K = clamp(ch/64,.76,1.03); LAY.gy = top+46+sl*.62; LAY.gb = LAY.gy+ch*5; LAY.rt = toY(-27); LAY.rb = toY(337); LAY.mid = toY(155); LAY.by = Math.min(H*.85-42,LAY.rb+(H*.85-LAY.rb)*.58); }
const toY = y => LAY.gy+y/62*LAY.ch; // правила считают в клетке высотой 62
// края: трава светлая, трава тёмная, дорога, клетка светлая, клетка тёмная, вода, оттенок деревьев
const LANDS = [
  {n:'GREEN MEADOW', c:['#58c23c','#1f9440','#f0bd7a','#b4da3c','#8dc428','#35c3d8'], tr:0},
  {n:'AUTUMN WOODS', c:['#b9c23c','#7f9630','#f0b878','#f0cf52','#d9ac34','#3fb4cc'], tr:['#ff6a2a','#ffc02e',.92]},
  {n:'SNOWY PASS', c:['#eaf4fb','#b4d2e8','#c2ccda','#f4fafe','#cfe4f2','#5ab8ec'], tr:['#a8dcf8','#eaf8ff',.84]},
  {n:'MOON GARDEN', c:['#5f78e0','#3b48ac','#cdb2ea','#92a0f4','#7280de','#7ae8ff'], tr:['#c06aff','#5ad8ff',.86]},
  {n:'EMBER VALLEY', c:['#c65a3c','#86303a','#f0b070','#ee9a5a','#d67646','#ffa22a'], tr:['#ff4a3a','#ffa42e',.90]}
];
const BRDFS = V0+`in vec2 v;out vec4 o;uniform sampler2D N;uniform vec2 uR;uniform vec4 uG,uE;uniform vec3 uC[6];uniform float uW;
float S(float a,float b,float x){float t=clamp((x-a)/(b-a),0.,1.);return t*t*(3.-2.*t);}float A(float d){return clamp(.5-d/uW,0.,1.);}
vec4 n4(vec2 p){return texture(N,p/256.);}vec2 h2(vec2 p){return fract(sin(vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3))))*43758.5453);}
float rb(vec2 p,vec2 b,float r){p=abs(p)-b+r;return length(max(p,0.))+min(max(p.x,p.y),0.)-r;}
float road(vec2 p){vec2 q=p-uE.xy;float w=(n4(p*2.6).r-.5)*5.;float d=abs(rb(q,uE.zw,30.))-19.;d=min(d,max(abs(q.y)-18.,abs(abs(q.x)-uE.z-26.)-28.));return d+w;}
float pond(vec2 p){vec2 q=(p-vec2(304.,uR.y-34.))/vec2(1.5,1.);return length(q)-46.+(n4(p*1.4+90.).r-.5)*26.;}
float wall(vec2 p){vec2 h=uG.zw*vec2(2.,2.5);return abs(rb(p-uG.xy-h,h+5.2,7.))-4.4;}
vec3 grass(vec2 p){float n=n4(p*.62).r,m=n4(p*1.7+40.).r;vec3 c=mix(uC[1],uC[0],S(.36,.60,n+(m-.5)*.5));c=mix(c,c*1.09,A(.545-m)*.7);c=mix(c,c*.93,A(m-.43)*.6);
vec2 g=floor(p/15.),e=(fract(p/15.)-.5)*15.,h=h2(g);e-=(h-.5)*7.;if(h.x<.42){float t=clamp(-e.y/6.,0.,1.),a=9.;for(int k=-1;k<2;k++){float f=float(k);a=min(a,abs(e.x-f*1.5-f*t*2.6)-1.25*(1.-t));}a=max(a,max(e.y,-6.-e.y));c=mix(c,h.y<.5?c*1.22+.03:c*.76,A(a)*.85);}
else if(h.x>.955){float r=length(e*vec2(1.,1.2)),q=atan(e.y,e.x),d=r-2.5-.9*cos(q*5.);c=mix(c,c*.6,A(length(e-vec2(.6,1.6))-3.4)*.6);vec3 f=h.y<.4?vec3(1.):h.y<.7?vec3(1.,.86,.30):vec3(1.,.60,.72);c=mix(c,f*(1.-.12*S(-1.,2.,e.y)),A(d));c=mix(c,h.y>.4&&h.y<.7?vec3(.95,.5,.1):vec3(1.,.78,.16),A(r-1.2));}return c;}
void main(){vec2 p=v*uR;float d=road(p),w0=pond(p);vec3 c;const vec3 O=vec3(.13,.07,.15);
c=grass(p);float vg=S(150.,470.,length((p-uE.xy)*vec2(1.25,.86)));c*=mix(vec3(1.05),vec3(.66,.74,.78),vg);
float rim=S(3.6,.8,d)*S(.0,.8,d);c=mix(c,c*1.18+.05,rim*.8);
if(d<.6){vec2 q=p-uE.xy;float n=n4(p*1.1).r,m=n4(p*3.6+9.).g;vec3 s=uC[2]*(1.+(n-.5)*.22);s=mix(s,uC[2]*.88,A(m-.44)*.55);s=mix(s,uC[2]*1.10+.02,A(.57-m)*.5);
float cd=abs(d+19.);s=mix(s,s*1.06,S(7.,1.,cd));s*=mix(.86,1.,S(0.,-7.,d));
vec2 g=floor(p/21.),e=(fract(p/21.)-.5)*21.,h=h2(g+7.);e-=(h-.5)*11.;if(h.x<.34){vec2 r=vec2(3.+2.*h.y,2.2+1.3*h.y);float k=length(e/r)-1.;s=mix(s,s*.68,A((length((e-vec2(.6,1.6))/r)-1.)*2.5)*.8);s=mix(s,uC[2]*mix(.78,1.16,S(.5,-.8,e.y/r.y)),A(k*2.5));}
float f=9.;for(int i=1;i<8;i++)if(road(p-vec2(0.,float(i)))>0.){f=float(i);break;}float sh=max(A(-road(p-vec2(-3.,12.))*.35),A(-road(p-vec2(-2.,9.))));s=mix(s,s*vec3(.70,.66,.72),sh*.75);
vec3 bank=mix(uC[1]*.62,uC[2]*vec3(.56,.44,.40),S(2.5,4.,8.-f));bank=mix(uC[2]*vec3(.50,.38,.36),uC[1]*.68,S(4.2,5.2,f));s=mix(s,bank,step(f,7.5));c=mix(c,s,A(d));c=mix(c,O,S(1.3,.2,abs(d+.3))*.42);}
if(w0<9.){float up=pond(p-vec2(0.,7.));vec3 k=mix(uC[2]*.80,uC[2]*1.02,S(9.,2.,w0));c=mix(c,k,A(w0-7.));float n=n4(p*2.+20.).r;vec3 wt=mix(uC[5],uC[5]*mix(uC[5],vec3(1.),.35),S(-4.,-34.,w0));wt=mix(wt,vec3(1.),.75*S(1.6,.4,abs(w0+5.+(n-.5)*5.)));wt=mix(wt,wt*.72,A(-up)*.6);c=mix(c,wt,A(w0));c=mix(c,O,S(1.4,.2,abs(w0))*.35);}
// клетки
vec2 G=p-uG.xy,sz=uG.zw*vec2(4.,5.);if(G.x>-1.&&G.y>-1.&&G.x<sz.x+1.&&G.y<sz.y+1.){vec2 i=floor(G/uG.zw),e=G-(i+.5)*uG.zw;bool L=mod(i.x+i.y,2.)<.5;vec3 b=L?uC[3]:uC[4];float n=n4(p*2.3).r,q=rb(e,uG.zw*.5-1.3,6.);b*=1.+(n-.5)*.14;
vec2 g=floor(p/9.),t=(fract(p/9.)-.5)*9.,h=h2(g+31.);t-=(h-.5)*4.;if(h.x<.20)b=mix(b,b*(h.y<.5?1.10:.90),A(max(abs(t.x)-.7-.10*t.y,abs(t.y)-2.4)));
b*=mix(1.,1.10,S(3.4,1.4,-q)*S(.2,-.6,e.y/uG.w*2.));b*=mix(1.,.84,S(4.6,1.6,-q)*S(.3,.8,e.y/uG.w*2.));vec3 gap=uC[4]*.62;c=mix(gap,b,A(q));vec2 cr=abs(G-floor(G/uG.zw+.5)*uG.zw);float dm=cr.x+cr.y-4.6;c=mix(c,uC[4]*.55,A(dm-1.2));c=mix(c,uC[3]*1.10+.03,A(dm));}
// каменный бортик: верх, лицо, тень
float ws=wall(p-vec2(-3.,6.)),wb=9.,wt=wall(p+vec2(0.,6.));for(int i=0;i<4;i++)wb=min(wb,wall(p+vec2(0.,float(i)*2.)));if(d>-3.)c*=mix(1.,.72,A(ws*.4)*.85);
if(wb<2.){vec2 h=uG.zw*vec2(2.,2.5),q=p+vec2(0.,6.)-uG.xy-h;bool vr=abs(q.x)-h.x>abs(q.y)-h.y;float s=vr?q.y:q.x,k=fract(s/19.+.5),r=h2(vec2(floor(s/19.+.5),vr?sign(q.x):sign(q.y)+5.)).x;vec3 st=mix(vec3(.90,.86,.80),vec3(.74,.70,.70),r*.8)*(1.+(n4(p*5.).g-.5)*.16);float sm=min(k,1.-k)*19.;
vec3 fr=st*vec3(.62,.58,.68);vec3 k2=mix(fr,st*mix(.88,1.10,S(-1.,-3.5,wt)),A(wt));k2=mix(k2,O,S(1.3,.3,sm)*.55);k2=mix(k2,O,S(1.,.1,abs(wt))*.35);c=mix(c,O,A(wb-1.5));c=mix(c,k2,A(wb));}
// мостовая у ворот замка
{vec2 q=p-vec2(372.,uE.y+6.);float k=rb(q,vec2(40.,34.),12.)+(n4(p*3.).r-.5)*5.;if(k<1.&&d>-1.){vec2 u=p/vec2(13.,9.);u.x+=.5*mod(floor(u.y),2.);vec2 e=(fract(u)-.5)*vec2(13.,9.);float r=h2(floor(u)).x;vec3 b=mix(vec3(.72,.68,.70),vec3(.58,.54,.60),r);b=mix(vec3(.36,.32,.38),b*(1.-.02*e.y),A(rb(e,vec2(5.6,3.7),2.)));c=mix(c,b,A(k));}}
o=vec4(clamp(c,0.,1.),1.);}`;
// вывод поля: тени облаков, блеск воды, ночь, свет от магии
const BSHFS = V0+`in vec2 v;out vec4 o;uniform sampler2D A,B,N,L;uniform vec2 uR;uniform float uT,uM,uNi,uFu,uDg;float S(float a,float b,float x){float t=clamp((x-a)/(b-a),0.,1.);return t*t*(3.-2.*t);}
void main(){vec2 p=v*uR;vec3 c=texture(A,v).rgb;if(uM>0.){float n=texture(N,p*.008).r;c=mix(c,texture(B,v).rgb,S(n-.12,n+.02,uM*1.3-.14));}
float cl=texture(N,p*.0007+vec2(uT*.005,uT*.002)).r;c*=1.-.10*S(.47,.60,cl);float wt=S(46.,40.,length((p-vec2(304.,uR.y-34.))/vec2(1.5,1.)));float g=texture(N,p*vec2(.011,.03)+vec2(uT*.02,-uT*.03)).r*texture(N,p*vec2(.013,.028)-vec2(uT*.024,0.)).r;c+=wt*S(.31,.36,g)*.35*step(c.r+.12,c.b);
vec3 l=texture(L,v).rgb;c*=mix(vec3(1.),vec3(.34,.38,.66),uNi);c+=c*l*(.9+1.6*uNi)+l*.05;c=mix(c,c*vec3(1.16,.98,.80)+vec3(.05,.01,0.),uFu);float e=length((v-.5)*vec2(1.2,1.05));c=mix(c,vec3(.75,.05,.08),uDg*S(.42,.80,e)*.75);o=vec4(c,1.);}`;
let BRDP, BSHP, BRD = [null,null], landA = 0, landB = 0, landM = 0;
function initBoard(){ BRDP = prog('board',QVS,BRDFS); BSHP = prog('ground',QVS,BSHFS); }
function bakeLand(k, i, row=0, n=1){ const w = Math.round(W*Math.min(RS0,2)), h = Math.round(H*Math.min(RS0,2)); if (!BRD[k] || BRD[k].w !== w || BRD[k].h !== h) { freeFbo(BRD[k]); BRD[k] = fbo(tex(w,h)); } const u = use(BRDP); gl.disable(gl.BLEND); into(BRD[k]); const y0 = Math.floor(h*row/n); gl.enable(gl.SCISSOR_TEST); gl.scissor(0,y0,w,Math.floor(h*(row+1)/n)-y0); tx(u,'N',0,NTEX); gl.uniform1f(u('uFlip'),0); gl.uniform2f(u('uR'),W,H); gl.uniform4f(u('uG'),GX0,LAY.gy,CW,LAY.ch); gl.uniform4f(u('uE'),168.5,LAY.mid,144.5,(LAY.rb-LAY.rt)/2); gl.uniform1f(u('uW'),W/w*1.3); gl.uniform3fv(u('uC[0]'),LANDS[i].c.map(rgb).flat()); quad(); gl.disable(gl.SCISSOR_TEST); }
const rgb = s => [1,3,5].map(i => parseInt(s.substr(i,2),16)/255);
let landJ = -1, landR = 0; // какая местность готовится и сколько полосок уже есть
const setLand = i => { landA = landB = i; landM = 0; landR = 0; for (let r = 0; r < 8; r++) { bakeLand(0,i,r,8); gl.flush(); } }, goLand = i => { if (i === landB) landJ = -1; else if (i !== landJ) { landJ = i; landR = 0; } };
function stepLand(){ if (landJ < 0 || landM > 0) return false; bakeLand(1,landJ,landR,40); if (++landR >= 40) { landA = landB; landB = landJ; landJ = -1; landM = .001; } return true; }
function drawGround(o){ const u = use(BSHP); gl.disable(gl.BLEND); tx(u,'A',0,BRD[0].t[0]); tx(u,'B',1,(BRD[1]||BRD[0]).t[0]); tx(u,'N',2,NTEX); tx(u,'L',3,o.light); gl.uniform1f(u('uFlip'),0); gl.uniform2f(u('uR'),W,H); gl.uniform1f(u('uT'),o.t); gl.uniform1f(u('uM'),landM); gl.uniform1f(u('uNi'),o.night); gl.uniform1f(u('uFu'),o.fury); gl.uniform1f(u('uDg'),o.danger); quad(); }
/* ---------- лес и постройки вокруг: [вид, x, y низа, рост, наклон ветром] ---------- */
let DECOR = [];
function plant(){ const t = LAY.rt, b = LAY.rb, m = LAY.mid, L = [[0,20,t-34,44],[1,66,t-52,36],[2,112,t-28,22],[0,150,t-58,38],[1,206,t-34,44],[7,246,t-27,18],[0,282,t-52,44],[1,330,t-30,40],[0,376,t-14,48],[2,372,m-86,24],[1,384,m+112,42],[7,352,m+92,17],[0,362,b+22,46],[11,24,b+50,24],[1,-4,b+42,42],[2,66,b+36,17]];
  for (let i = 0; i < 9; i++) { const x = [14,58,104,150,196,388,372,30,122][i], y = [H-92,H-34,H-66,H-20,H-52,H-86,H-2,H-6,H-4][i], k = [0,1,2,0,7,1,0,1,7][i]; if (y > b+70) L.push([k,x,y,[48,42,24,46,18,46,46,44,20][i]]); }
  if (b < LAY.by-62) L.push([10,298,LAY.by+20,20]); DECOR = L.filter(q => Math.abs(q[2]-LAY.by) > 40 || q[1] < 36 || q[1] > 288).sort((p,q) => p[2]-q[2]); }
