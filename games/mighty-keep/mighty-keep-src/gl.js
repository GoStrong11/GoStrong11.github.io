/* ================= ОСНОВА КАРТИНКИ: WebGL2, шейдеры, текстуры ================= */
const TAU = Math.PI*2, el = id => document.getElementById(id), clamp = (x, a=0, b=1) => x < a ? a : x > b ? b : x, mix = (a, b, t) => a+(b-a)*t, rnd = (a=1, b) => b === undefined ? Math.random()*a : a+Math.random()*(b-a), pick = a => a[Math.floor(Math.random()*a.length)], smooth = (a, b, x) => { x = clamp((x-a)/(b-a)); return x*x*(3-2*x); };
const hex = s => [1,3,5].map(i => Math.pow(parseInt(s.substr(i,2),16)/255,2.2));
const cvs = el('g'), gl = cvs.getContext('webgl2',{alpha:false,antialias:false,depth:false,stencil:false,powerPreference:'high-performance'});
let W = 390, H = 844, DPR = 2, RS = 2, SAFE = 0; // единицы экрана; DPR — чёткость меню, RS — чёткость сцены
const V0 = '#version 300 es\nprecision highp float;precision highp int;precision highp sampler2D;\n';
// общие функции шейдеров: шум, плавные переходы
const NOISE = `float S(float a,float b,float x){float t=clamp((x-a)/(b-a),0.,1.);return t*t*(3.-2.*t);}
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float N2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+1.),f.x),f.y);}
float F2(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*N2(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.1;a*=.5;}return s;}
vec3 V2(vec2 p){p+=37.7;vec2 i=floor(p),f=fract(p);float a=9.,b=9.,c=0.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 g=vec2(x,y);vec2 o=vec2(h1(i+g),h1(i+g+17.3));float d=length(g+o-f);if(d<a){b=a;a=d;c=h1(i+g+5.1);}else if(d<b)b=d;}return vec3(a,b,c);}
`;
// объёмные фигуры, из которых слеплены мастерская и звери
const SDF = `float el(vec3 p,vec3 c,vec3 r){p-=c;float a=length(p/r),b=length(p/(r*r));return a*(a-1.)/max(b,.001);}
float cc(vec3 p,vec3 a,vec3 b,float r,float s){vec3 d=b-a;float h=clamp(dot(p-a,d)/dot(d,d),0.,1.);return length(p-a-d*h)-mix(r,s,h);}
float bx(vec3 p,vec3 c,vec3 b,float r){p=abs(p-c)-b+r;return length(max(p,0.))+min(max(p.x,max(p.y,p.z)),0.)-r;}
float to(vec3 p,vec3 c,float R,float r){p-=c;return length(vec2(length(p.xy)-R,p.z))-r;}
float sm(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
float sx(float a,float b,float k){return -sm(-a,-b,k);}
mat2 R2(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
`;
// во всех внутренних картинках y растёт вниз, как на экране; переворачивается только последний вывод
const QVS = V0+'layout(location=0) in vec2 a;out vec2 v;uniform float uFlip;void main(){v=a*.5+.5;gl_Position=vec4(a.x,uFlip>.5?-a.y:a.y,0.,1.);}';
const PRG = [], par = gl && gl.getExtension('KHR_parallel_shader_compile');
function prog(id, vs, fs){ const p = gl.createProgram(), o = {p, l:{}, id, ok:false, sh:[]}; for (const [t,s] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]) { const h = gl.createShader(t); gl.shaderSource(h,s); gl.compileShader(h); gl.attachShader(p,h); o.sh.push(h); } gl.linkProgram(p); PRG.push(o); return o; }
const compiled = o => o.ok || !par || gl.getProgramParameter(o.p,par.COMPLETION_STATUS_KHR);
function use(o){ if (!o.ok) { if (!gl.getProgramParameter(o.p,gl.LINK_STATUS)) throw new Error('shader '+o.id+': '+gl.getShaderInfoLog(o.sh[0])+gl.getShaderInfoLog(o.sh[1])+gl.getProgramInfoLog(o.p)); o.ok = true; } gl.useProgram(o.p); return n => n in o.l ? o.l[n] : (o.l[n] = gl.getUniformLocation(o.p,n)); }
function tex(w, h, mip, rep, half){ const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D,t); gl.texStorage2D(gl.TEXTURE_2D,mip ? Math.floor(Math.log2(Math.max(w,h)))+1 : 1,half ? gl.RGBA16F : gl.RGBA8,w,h); const c = rep ? gl.REPEAT : gl.CLAMP_TO_EDGE; gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,c); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,c); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); t.w = w; t.h = h; return t; }
const mips = t => { gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D,t); gl.generateMipmap(gl.TEXTURE_2D); };
function fbo(...ts){ const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER,f); ts.forEach((t,i) => gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0+i,gl.TEXTURE_2D,t,0)); if (ts.length > 1) gl.drawBuffers(ts.map((_,i) => gl.COLOR_ATTACHMENT0+i)); return {f, w:ts[0].w, h:ts[0].h, t:ts}; }
const into = (o, x=0, y=0, w, h) => { gl.bindFramebuffer(gl.FRAMEBUFFER,o ? o.f : null); gl.viewport(x,y,w||(o ? o.w : cvs.width),h||(o ? o.h : cvs.height)); };
const freeFbo = o => { if (o) { o.t.forEach(t => gl.deleteTexture(t)); gl.deleteFramebuffer(o.f); } };
const tx = (u, n, i, t) => { gl.activeTexture(gl.TEXTURE0+i); gl.bindTexture(gl.TEXTURE_2D,t); gl.uniform1i(u(n),i); };
let QVAO; const quad = () => { gl.bindVertexArray(QVAO); gl.drawArrays(gl.TRIANGLE_STRIP,0,4); };
let QBUF, NTEX;
// пачка прямоугольников: все предметы одного вида рисуются за один вызов
function batch(max, sizes){ const n = sizes.reduce((a,b) => a+b,0), d = new Float32Array(max*n), b = gl.createBuffer(), va = gl.createVertexArray(); gl.bindVertexArray(va); gl.bindBuffer(gl.ARRAY_BUFFER,QBUF); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0); gl.bindBuffer(gl.ARRAY_BUFFER,b); gl.bufferData(gl.ARRAY_BUFFER,d.byteLength,gl.DYNAMIC_DRAW); let o = 0; sizes.forEach((s,i) => { gl.enableVertexAttribArray(i+1); gl.vertexAttribPointer(i+1,s,gl.FLOAT,false,n*4,o*4); gl.vertexAttribDivisor(i+1,1); o += s; }); gl.bindVertexArray(null);
  return {d, n, c:0, max, add(...v){ if (this.c < max) { d.set(v,this.c*n); this.c++; } }, flush(){ if (!this.c) return; gl.bindVertexArray(va); gl.bindBuffer(gl.ARRAY_BUFFER,b); gl.bufferSubData(gl.ARRAY_BUFFER,0,d,0,this.c*n); gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,this.c); this.c = 0; }}; }
const over = () => gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA), plus = () => gl.blendFunc(gl.ONE,gl.ONE);
function initGL(){
  QBUF = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER,QBUF); gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
  QVAO = gl.createVertexArray(); gl.bindVertexArray(QVAO); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0); gl.bindVertexArray(null);
  // бесшовный шум: облака, мелкий шум, зерно, прожилки
  const np = prog('noise',QVS,V0+NOISE+`in vec2 v;out vec4 o;float q(vec2 p,float P){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(mod(i,P)+.5),h1(mod(i+vec2(1,0),P)+.5),f.x),mix(h1(mod(i+vec2(0,1),P)+.5),h1(mod(i+1.,P)+.5),f.x),f.y);}
float g(vec2 p,float P){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*q(p,P);p*=2.;P*=2.;a*=.5;}return s;}void main(){vec2 p=v;o=vec4(g(p*4.,4.),g(p*16.+3.,16.),h1(p*917.),abs(g(p*6.+7.,6.)-.5)*2.);}`);
  NTEX = tex(256,256,true,true); const f = fbo(NTEX); gl.disable(gl.BLEND); into(f); use(np); quad(); mips(NTEX); gl.deleteFramebuffer(f.f);
}
