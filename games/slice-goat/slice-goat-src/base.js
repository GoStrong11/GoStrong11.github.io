/* ================= ГЛАВНЫЕ ЧИСЛА ИГРЫ: меняй их, чтобы сделать легче или труднее ================= */
const TUNE = {
  foam:3,            // сколько раз котёл может вспениться, прежде чем убежит
  flight:2.05,       // сколько секунд плод в воздухе в начале игры
  flightMin:1.08,    // быстрее этого плоды не летают
  speedUp:.034,      // насколько быстрее с каждым этапом
  half:.085,         // насколько ровным должен быть срез, чтобы считался 50/50 (доля радиуса)
  goatNeed:120,      // сытость козы до GOAT MODE
  goatTime:7,        // сколько секунд длится GOAT MODE
  nestFrom:2,        // с какого этапа прилетают осиные гнёзда
  coinChance:.008,   // шанс, что внутри плода монетка
  bossHits:2,        // сколько частей босса можно срезать одним махом
  bossPause:.42,     // пауза между махами по боссу, секунды
  bossHp:3,          // сколько ломтей добавить к здоровью каждого босса
  revives:2          // сколько раз можно продолжить за рекламу
};

const TAU = Math.PI*2, {sin,cos,abs,min,max,sqrt,floor,PI,pow,exp,atan2,sign,round,random,ceil} = Math, hypot = (a, b=0, c=0) => sqrt(a*a+b*b+c*c); // своя длина вектора: в несколько раз быстрее встроенной
const rnd = (a, b) => a+random()*(b-a), any = a => a[floor(random()*a.length)], clamp = (x, a=0, b=1) => x < a ? a : x > b ? b : x, lerp = (a, b, t) => a+(b-a)*t, sst = (a, b, x) => { x = clamp((x-a)/(b-a)); return x*x*(3-2*x); };
const lin = h => [1,3,5].map(i => pow(parseInt(h.substr(i,2),16)/255,2.2)), mix3 = (a, b, t) => a.map((v,i) => lerp(v,b[i],t));
// пружина: предмет пролетает мимо цели и возвращается
const spring = (o, k, to, dt, s=160, f=12) => { const v = k+'v'; o[v] = (o[v]||0)+((to-o[k])*s-(o[v]||0)*f)*dt; o[k] += o[v]*dt; };
const back = t => { t = clamp(t)-1; return 1+t*t*(2.7*t+1.7); }, out3 = t => 1-pow(1-clamp(t),3), inout = t => sst(0,1,t);
// матрицы 3x3 по столбцам и повороты
const V = { dot:(a,b) => a[0]*b[0]+a[1]*b[1]+a[2]*b[2], cross:(a,b) => [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]], norm:a => { const l = hypot(...a)||1; return [a[0]/l,a[1]/l,a[2]/l]; }, add:(a,b,k=1) => [a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k] };
const M3 = { id:() => [1,0,0,0,1,0,0,0,1], mul:(a,b) => { const o = []; for (let c = 0; c < 3; c++) for (let r = 0; r < 3; r++) o.push(a[r]*b[c*3]+a[3+r]*b[c*3+1]+a[6+r]*b[c*3+2]); return o; }, axis:(v,t) => { const [x,y,z] = v, c = cos(t), s = sin(t), k = 1-c; return [c+x*x*k,y*x*k+z*s,z*x*k-y*s,x*y*k-z*s,c+y*y*k,z*y*k+x*s,x*z*k+y*s,y*z*k-x*s,c+z*z*k]; },
  ap:(m,v) => [m[0]*v[0]+m[3]*v[1]+m[6]*v[2],m[1]*v[0]+m[4]*v[1]+m[7]*v[2],m[2]*v[0]+m[5]*v[1]+m[8]*v[2]], tp:(m,v) => [m[0]*v[0]+m[1]*v[1]+m[2]*v[2],m[3]*v[0]+m[4]*v[1]+m[5]*v[2],m[6]*v[0]+m[7]*v[1]+m[8]*v[2]], fix:m => { const x = V.norm(m.slice(0,3)), z = V.norm(V.cross(x,m.slice(3,6))), y = V.cross(z,x); return [...x,...y,...z]; }, eul:(x,y,z) => M3.mul(M3.axis([0,0,1],z),M3.mul(M3.axis([0,1,0],y),M3.axis([1,0,0],x))) };

/* ================= ЭКРАН: 390 условных единиц в ширину ================= */
const glc = document.getElementById('g'), wrap = document.getElementById('w');
let W = 390, H = 844, S = 1, CX = 195, DPR = 1, time = 0, quality = .86;
const gl = glc.getContext('webgl2',{alpha:false,antialias:false,depth:false,stencil:false,powerPreference:'high-performance',preserveDrawingBuffer:false});
if (!gl) throw document.getElementById('load').textContent = 'WEBGL IS OFF';
const HDR = !!gl.getExtension('EXT_color_buffer_float')||!!gl.getExtension('EXT_color_buffer_half_float'), PSC = gl.getExtension('KHR_parallel_shader_compile'); gl.getExtension('OES_texture_float_linear');
// камера: точка (x,y,z) в единицах экрана; z > 0 — ближе к игроку; стол наклонён на 45 градусов
const CAM = 760, UP = [0,.7071,.7071], FW = [0,.7071,-.7071], POT = {z:-620, y:-120, r:292};
const proj = p => { const k = CAM/(CAM-p[2]); return {x:CX+p[0]*k, y:H*.5-p[1]*k, k}; }, unproj = (x, y, z) => { const k = (CAM-z)/CAM; return [(x-CX)*k,(H*.5-y)*k,z]; };

/* ---- программы, текстуры, кадры ---- */
const VERT = '#version 300 es\nprecision highp float;', FRAG = '#version 300 es\nprecision highp float;precision highp int;precision highp sampler3D;\n';
function prog(v, f, late){
  const p = gl.createProgram(), add = (t, s) => { const h = gl.createShader(t); gl.shaderSource(h,s); gl.compileShader(h); gl.attachShader(p,h); return h; }, a = add(gl.VERTEX_SHADER,v), b = add(gl.FRAGMENT_SHADER,f); ['aP','aN','aI','aJ','aK','aL'].forEach((n,i) => gl.bindAttribLocation(p,i,n)); gl.linkProgram(p);
  const o = {p, u:null, ready:() => o.u ? true : late && PSC && !gl.getProgramParameter(p,PSC.COMPLETION_STATUS_KHR) ? false : (fin(),true)}, fin = () => { if (!gl.getProgramParameter(p,gl.LINK_STATUS)) console.error(gl.getShaderInfoLog(a)||'',gl.getShaderInfoLog(b)||'',gl.getProgramInfoLog(p)); o.u = {}; const n = gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const u = gl.getActiveUniform(p,i), k = u.name.replace('[0]',''); o.u[k] = {l:gl.getUniformLocation(p,u.name),t:u.type}; } };
  if (!late) fin(); return o;
}
// записать параметры: тип берётся из самого шейдера
function setU(p, o){ for (const k in o) { const q = p.u[k]; if (!q) continue; const v = o[k]; switch (q.t) { case gl.FLOAT: v.length ? gl.uniform1fv(q.l,v) : gl.uniform1f(q.l,v); break; case gl.FLOAT_VEC2: gl.uniform2fv(q.l,v); break; case gl.FLOAT_VEC3: gl.uniform3fv(q.l,v); break; case gl.FLOAT_VEC4: gl.uniform4fv(q.l,v); break; case gl.FLOAT_MAT3: gl.uniformMatrix3fv(q.l,false,v); break; case gl.FLOAT_MAT4: gl.uniformMatrix4fv(q.l,false,v); break; default: gl.uniform1i(q.l,v); } } }
let cur = null; const use = (p, o) => { if (!p.u) p.ready(); if (cur !== p) { gl.useProgram(p.p); cur = p; } if (o) setU(p,o); };
const bind = (i, t, k=gl.TEXTURE_2D) => { gl.activeTexture(gl.TEXTURE0+i); gl.bindTexture(k,t); };
function tex(w, h, o={}){ const t = gl.createTexture(); bind(9,t); const f = o.f||gl.RGBA8; if (o.src) { gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!!o.pm); gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,o.src); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false); } else if (o.d) gl.texImage2D(gl.TEXTURE_2D,0,f,w,h,0,o.fm||gl.RGBA,gl.UNSIGNED_BYTE,o.d); else gl.texStorage2D(gl.TEXTURE_2D,o.mip ? floor(Math.log2(max(w,h)))+1 : 1,f,w,h); if (o.mip && (o.src || o.d)) gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,o.mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR); const w2 = o.rep ? gl.REPEAT : gl.CLAMP_TO_EDGE; gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,w2); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,w2); return t; }
function tex3(n, d, one){ const t = gl.createTexture(); bind(9,t,gl.TEXTURE_3D); gl.pixelStorei(gl.UNPACK_ALIGNMENT,1); gl.texImage3D(gl.TEXTURE_3D,0,one ? gl.R8 : gl.RGBA8,n,n,n,0,one ? gl.RED : gl.RGBA,gl.UNSIGNED_BYTE,d); if (!one) gl.generateMipmap(gl.TEXTURE_3D); gl.texParameteri(gl.TEXTURE_3D,gl.TEXTURE_MIN_FILTER,one ? gl.LINEAR : gl.LINEAR_MIPMAP_NEAREST); gl.texParameteri(gl.TEXTURE_3D,gl.TEXTURE_MAG_FILTER,gl.LINEAR); const w = one ? gl.CLAMP_TO_EDGE : gl.REPEAT; for (const a of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T,gl.TEXTURE_WRAP_R]) gl.texParameteri(gl.TEXTURE_3D,a,w); return t; }
function target(w, h, o={}){ const n = o.n||1, t = []; const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER,fb); for (let i = 0; i < n; i++) { t.push(tex(w,h,o)); gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0+i,gl.TEXTURE_2D,t[i],0); } if (n > 1) gl.drawBuffers(t.map((_,i) => gl.COLOR_ATTACHMENT0+i)); let rb = null; if (o.depth) { rb = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER,rb); gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT24,w,h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,rb); } return {fb,t:t[0],ts:t,w,h,free(){ t.forEach(x => gl.deleteTexture(x)); if (rb) gl.deleteRenderbuffer(rb); gl.deleteFramebuffer(fb); }}; }
const into = (r, clear) => { gl.bindFramebuffer(gl.FRAMEBUFFER,r ? r.fb : null); gl.viewport(0,0,r ? r.w : glc.width,r ? r.h : glc.height); if (clear) { gl.clearColor(...clear); gl.clear(gl.COLOR_BUFFER_BIT|(clear.length && r && r.d !== 0 ? gl.DEPTH_BUFFER_BIT : 0)); } };
const quadB = gl.createBuffer(), quadV = gl.createVertexArray(); gl.bindVertexArray(quadV); gl.bindBuffer(gl.ARRAY_BUFFER,quadB); gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0); gl.bindVertexArray(null);
const full = () => { gl.bindVertexArray(quadV); gl.drawArrays(gl.TRIANGLE_STRIP,0,4); };
const FULLV = VERT+'in vec2 aP;out vec2 v;void main(){v=aP*.5+.5;gl_Position=vec4(aP,0,1);}';

/* ---- потоки: формы и звуки готовятся, пока игрок смотрит вход ---- */
const MESH = {}; let N3 = null, C3 = null; const meshWait = [];
function onForge(m){
  if (m.n === 'noise') { N3 = tex3(64,m.d); return; } if (m.n === 'cells') { C3 = tex3(64,m.d); return; }
  const va = gl.createVertexArray(), vb = gl.createBuffer(), ib = gl.createBuffer(); gl.bindVertexArray(va); gl.bindBuffer(gl.ARRAY_BUFFER,vb); gl.bufferData(gl.ARRAY_BUFFER,m.v,gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0,4,gl.SHORT,true,12,0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1,4,gl.BYTE,true,12,8); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,m.i,gl.STATIC_DRAW); gl.bindVertexArray(null);
  MESH[m.n] = {va, n:m.i.length, t:m.i.BYTES_PER_ELEMENT === 4 ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT, s:tex3(m.q,m.s,1)};
}
function runWorker(src, list, cb, fallback){ // поток из текста функции; если потоки запрещены, считаем прямо здесь
  let ok = false; try { const w = new Worker(URL.createObjectURL(new Blob([src+';onmessage=e=>{const L=e.data;go(m=>{const t=[];for(const k in m){const v=m[k];if(v&&v.buffer)t.push(v.buffer);else if(v instanceof ArrayBuffer)t.push(v);}postMessage(m,t);},L);};'],{type:'text/javascript'}))); w.onmessage = e => { ok = true; cb(e.data); }; w.onerror = e => { if (!ok) { ok = true; console.warn('worker',e.message); fallback(); } }; w.postMessage(list); } catch (e) { fallback(); }
}
// формы делят между собой до трёх потоков
const startForge = list => { const n = max(1,min(3,(navigator.hardwareConcurrency||4)-1)); for (let k = 0; k < n; k++) { const l = list.filter((_,i) => i%n === k); runWorker(forgeCast+';'+forge+';const go=(p,l)=>forge(p,l)',l,onForge,() => forge(onForge,l)); } };
