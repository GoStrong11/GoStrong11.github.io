/* ================= ГОРА: места, путь вниз и рельеф. Одна формула на процессоре и на видеокарте ================= */
// hw — половина ширины трассы, wl — высота борта, cl — свод пещеры, dr — обрыв по краям, g — [снег, лёд, трава, вода],
// sl — уклон, cv — извилистость, ri — крутизна склонов, dk — камень под ногами, day — время суток, len — длина в метрах
const ZONES = [
  {id:'peak',  n:'SUNRISE PEAK', len:380, hw:7.2, wl:1.5, cl:0, dr:0,  g:[1,0,0,0], sl:.30, cv:.35, ri:.30, dk:0, day:0},
  {id:'pines', n:'PINE RUN',     len:400, hw:6.6, wl:1.7, cl:0, dr:0,  g:[1,0,0,0], sl:.27, cv:.95, ri:.34, dk:0, day:1},
  {id:'cave',  n:'BLUE CAVE',    len:380, hw:5.6, wl:1.6, cl:1, dr:0,  g:[0,1,0,0], sl:.24, cv:1.1, ri:.5,  dk:0, day:2},
  {id:'yeti',  n:'THE YETI',     len:560, hw:7.4, wl:1.8, cl:0, dr:0,  g:[1,0,0,0], sl:.26, cv:.5,  ri:.55, dk:0, day:3, boss:1},
  {id:'slide', n:'AVALANCHE',    len:430, hw:6.8, wl:1.9, cl:0, dr:0,  g:[1,0,0,0], sl:.33, cv:.8,  ri:.50, dk:0, day:4},
  {id:'town',  n:'TOY VILLAGE',  len:480, hw:6.4, wl:.7,  cl:0, dr:0,  g:[1,0,0,0], sl:.21, cv:.6,  ri:.10, dk:0, day:5},
  {id:'rail',  n:'OLD VIADUCT',  len:420, hw:5.0, wl:.0,  cl:0, dr:46, g:[.25,0,0,0],sl:.16, cv:.45, ri:.0,  dk:1, day:6},
  {id:'cows',  n:'COW PASS',     len:440, hw:7.2, wl:.9,  cl:0, dr:0,  g:[0,0,1,0], sl:.24, cv:.7,  ri:.24, dk:0, day:7},
  {id:'river', n:'WILD RIVER',   len:440, hw:6.6, wl:1.1, cl:0, dr:0,  g:[0,0,1,1], sl:.17, cv:1.2, ri:.62, dk:0, day:8},
  {id:'sea',   n:'THE SEA',      len:330, hw:7.4, wl:.6,  cl:0, dr:0,  g:[0,0,1,0], sl:.27, cv:.2,  ri:.02, dk:0, day:9}];
const DS = 4, PN_ = 256, PTX = new Float32Array(PN_*4*4); // путь хранится кольцом: точка каждые 4 метра
let pEnd = 0, pH = 0, pX = 0, pY = 0, pZ = 0, pCv = 0, zoneAt = [], pDirty = [0,0]; // zoneAt: где начинается каждое место
const zoneOf = s => { let r = zoneAt[0]; for (const z of zoneAt) if (z.s <= s) r = z; return r; }, zoneNext = s => zoneAt.find(z => z.s > s);
function resetPath(first=0, loop=0){ pEnd = 0; pH = pX = pY = pZ = pCv = 0; zoneAt = [{s:-200, z:ZONES[first], i:first, loop, no:loop*10+first}]; let s = 60+ZONES[first].len; zoneAt[0].e = s; for (let i = 0; i < PN_-8; i++) growPath(); }
function needZone(s){ let l = zoneAt[zoneAt.length-1]; while (l.e < s+60) { const i = (l.i+1)%10, lp = l.loop+(i ? 0 : 1); l = {s:l.e, z:ZONES[i], i, loop:lp, no:lp*10+i, e:l.e+ZONES[i].len*(1+Math.min(.5,lp*.15)), fresh:1}; zoneAt.push(l); if (zoneAt.length > 5) zoneAt.shift(); } }
function growPath(){ // дописать одну точку пути
  const s = pEnd*DS; needZone(s); const Z = zoneOf(s), nx = zoneNext(s), z = Z.z, k = nx ? sm(nx.s-44,nx.s+4,s) : 0, q = nx ? nx.z : z, m = n => mix(z[n],q[n],k);
  const o = pEnd%PN_*4, R = PN_*4, ls = s-Z.s, calm = sm(30,90,s);
  // поворот: две волны разной длины, курс мягко возвращается к главному направлению
  const c = (sin(s*.021+Z.no*2.1)*.6+sin(s*.0093+Z.no)*.8)*.0105*m('cv')*calm-pH*.0085; pCv = mix(pCv,c,.35); pH += pCv*DS;
  let sl = m('sl')*(1+.32*sin(s*.047+Z.no)*calm); if (s < 40) sl = mix(.05,sl,sm(6,40,s)); if (z.id === 'sea') sl = mix(sl,.02,sm(z.len*.70,z.len*.86,ls)); if (!Z.i && Z.s > 0) sl = .02; // в конце пляж и трамплин в море
  PTX.set([pX,pY,pZ,pH],o); PTX.set([m('hw')+sin(s*.05)*.35,m('wl'),m('cl'),m('dr')],o+R); PTX.set([0,1,2,3].map(i => mix(z.g[i],q.g[i],i === 3 ? sm(.3,.9,k) : k)),o+R*2); PTX.set([m('dk'),mix(z.day,q.day === 0 ? 10 : q.day,k),m('ri'),pCv],o+R*3);
  pX += sin(pH)*DS*cos(sl); pZ -= cos(pH)*DS*cos(sl); pY -= sin(sl)*DS; pEnd++; }
// сглаженное чтение: r — строка (место, форма, покрытие, прочее)
const PO = [new Float32Array(4),new Float32Array(4),new Float32Array(4),new Float32Array(4)];
function pt(r, s, out=PO[r]){ const t = s/DS, i = Math.floor(t+.5), f = t-i, w0 = .5*(.5-f)*(.5-f), w1 = .75-f*f, w2 = .5*(.5+f)*(.5+f), R = r*PN_*4, a = Math.max(0,i-1)%PN_*4+R, b = Math.max(0,i)%PN_*4+R, c = (i+1)%PN_*4+R; for (let k = 0; k < 4; k++) out[k] = PTX[a+k]*w0+PTX[b+k]*w1+PTX[c+k]*w2; return out; }
/* карта шума: облака, зерно, трещины, рельеф — всё берётся из неё */
const NS = 256, ND = new Uint8Array(NS*NS*4);
function makeNoise(){ const n = NS, lat = new Float32Array(65536); for (let i = 0; i < 65536; i++) lat[i] = sr(); const vn = (x, y, p, o) => { const i = Math.floor(x), j = Math.floor(y); let f = x-i, g = y-j; f = f*f*(3-2*f); g = g*g*(3-2*g); const q = (a, b) => lat[((a%p)*131+(b%p)*7919+o*977)&65535]; return (q(i,j)*(1-f)+q(i+1,j)*f)*(1-g)+(q(i,j+1)*(1-f)+q(i+1,j+1)*f)*g; }, fb = (x, y, p, o, c) => { let s = 0, a = .5; for (let k = 0; k < c; k++) { s += a*vn(x*p/n,y*p/n,p,o+k); p *= 2; a *= .5; } return s/(1-a*2+1e-6)/1; }; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const k = (y*n+x)*4, r = (v, c) => clamp(((v-.5)*c+.5)*255,0,255); ND[k] = r(fb(x,y,4,1,5),1.8); ND[k+1] = r(fb(x,y,10,9,5),1.8); ND[k+2] = r(fb(x,y,40,20,3)*.5+sr()*.5,1.25); ND[k+3] = r(fb(x,y,6,33,5),1.5); } }
const ns = (c, u, v) => { u = (u-Math.floor(u))*NS-.5; v = (v-Math.floor(v))*NS-.5; const i = Math.floor(u), j = Math.floor(v), f = u-i, g = v-j, q = (a, b) => ND[((b&255)*NS+(a&255))*4+c]; return ((q(i,j)*(1-f)+q(i+1,j)*f)*(1-g)+(q(i,j+1)*(1-f)+q(i+1,j+1)*f)*g)/255; };
// поперечный срез горы: от середины трассы u (метры) к точке [вбок, вверх]
const pf = [0,0]; function prof(u, s, q, w){ const a = abs(u), e = Math.max(a-q[0],0), sg = u < 0 ? -1 : 1, k = Math.min(a/q[0],1), b = .32*k*k; let x = u, y = b;
  if (e > 0) { const n = e > 2 ? ns(0,u*.011,s*.011) : .5, m = e > 1.6 ? ns(1,u*.037,s*.037) : .5, f = Math.max(e-2.2,0); y += q[1]*sm(0,3,e)+f*w[2]*(.35+1.5*n)+(m-.5)*3.2*sm(1.6,9,e)*(q[3] > 1 ? 0 : 1)-q[3]*sm(.5,3.5,e);
    if (q[2] > .001) { const Rx = q[0]+3.4, p0 = Math.asin(q[0]/Rx), p = p0+(Math.PI-p0)*Math.min(e/21,1), wo = (m-.5)*1.5*sm(3,8,e); x = mix(x,sg*(Rx-wo)*sin(p),q[2]); y = mix(y,b+(7.6-wo)*(cos(p0)-cos(p)),q[2]); } }
  pf[0] = x; pf[1] = y; return pf; }
function wpos(u, s, h=0, o=[0,0,0]){ const c = pt(0,s), q = pt(1,s), w = pt(3,s), p = prof(u,s,q,w); o[0] = c[0]+cos(c[3])*p[0]; o[1] = c[1]+p[1]+h; o[2] = c[2]+sin(c[3])*p[0]; return o; }
// опора в точке: где стоим и куда смотрят «вправо, вверх, назад» с учётом уклона и борта
function frameAt(u, s, h=0){ const p = wpos(u,s), a = wpos(u+.4,s), b = wpos(u-.4,s), c = wpos(u,s+.8), d = wpos(u,s-.8), x = nrm(sub(a,b)), f = nrm(sub(c,d)), y = nrm(cross(x,f)), z = cross(x,y); return {p:[p[0]+y[0]*h,p[1]+y[1]*h,p[2]+y[2]*h], x, y, z}; }
// тот же рельеф для видеокарты
const GLPATH = `uniform highp sampler2D PT;vec4 pt(int r,float s){float t=s*.25,i=floor(t+.5),f=t-i;int a=int(i);return texelFetch(PT,ivec2(max(a-1,0)&255,r),0)*(.5*(.5-f)*(.5-f))+texelFetch(PT,ivec2(max(a,0)&255,r),0)*(.75-f*f)+texelFetch(PT,ivec2((a+1)&255,r),0)*(.5*(.5+f)*(.5+f));}
vec2 prof(float u,float s,vec4 q,vec4 w){float a=abs(u),e=max(a-q.x,0.),sg=u<0.?-1.:1.,k=min(a/q.x,1.),b=.32*k*k,x=u,y=b;if(e>0.){float n=textureLod(NT,vec2(u,s)*.011,0.).r,m=textureLod(NT,vec2(u,s)*.037,0.).g,f=max(e-2.2,0.);y+=q.y*S(0.,3.,e)+f*w.z*(.35+1.5*n)+(m-.5)*3.2*S(1.6,9.,e)*(q.w>1.?0.:1.)-q.w*S(.5,3.5,e);
if(q.z>.001){float R=q.x+3.4,p0=asin(q.x/R),p=p0+(3.14159-p0)*min(e/21.,1.),o=(m-.5)*1.5*S(3.,8.,e);x=mix(x,sg*(R-o)*sin(p),q.z);y=mix(y,b+(7.6-o)*(cos(p0)-cos(p)),q.z);}}return vec2(x,y);}
vec3 wp(float u,float s,vec4 q,vec4 w){vec4 c=pt(0,s);vec2 p=prof(u,s,q,w);return vec3(c.x+cos(c.w)*p.x,c.y+p.y,c.z+sin(c.w)*p.x);}`;
