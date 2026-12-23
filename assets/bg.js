// Живой фон: складки светящегося шёлка. Считается на видеокарте в малом размере, поэтому почти ничего не стоит.
const FRAG = `precision highp float;
uniform vec2 r,m;uniform float t,k,w;uniform vec3 c;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);
  return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
vec3 pal(float x){vec3 a=vec3(1.,.20,.34),b=vec3(.46,.12,1.),d=vec3(.22,.36,1.),e=vec3(.03,.74,1.);
  x=clamp(x,0.,1.);return x<.42?mix(a,b,x/.42):x<.7?mix(b,d,(x-.42)/.28):mix(d,e,(x-.7)/.3);}
void main(){
  float wide=step(1.,r.x/r.y);
  vec2 s=(gl_FragCoord.xy*2.-r)/r.y,o=mix(vec2(0.,.45),vec2(r.x/r.y*.46,-.02),wide),u=s-o-m*vec2(.06,.04);
  vec2 f=s-m*vec2(r.x/r.y,1.);float near=exp(-dot(f,f)*3.2)*wide;   // под курсором шёлк приподнимается и светится
  vec2 l=s-o;float d=length(l),wave=exp(-pow((d-w*2.6)*4.5,2.))*max(0.,1.-w)*step(.001,w);   // круги от удара
  u-=f*near*.22+l/max(d,.001)*wave*.16;
  u=mat2(.80,.60,-.60,.80)*u;
  float bend=.34*sin(u.x*1.25+t*.19)+.12*sin(u.x*2.9-t*.15+1.4);
  float y=u.y-bend;
  float w=n(vec2(u.x*.95-t*.06,y*1.5+t*.04))*1.7+n(vec2(u.x*2.1+t*.05,y*3.1-t*.03))*.5;
  float q=y*7.5+w*5.2+u.x*1.1;
  float fold=.5+.5*sin(q),slope=cos(q),fine=.5+.5*sin(q*3.+w*4.);
  float env=exp(-y*y*2.3)*smoothstep(-1.75,-.45,u.x)*smoothstep(2.4,1.,u.x);
  env*=mix(1.,smoothstep(-.42,.42,s.x+.10*s.y),wide)*mix(.8,1.,wide);
  vec3 base=pal(.46+u.x*.34+y*.30+slope*.16);
  vec3 col=base*(.03+pow(fold,3.)*.80+pow(fold,2.)*fine*.10)*env;
  col+=mix(base,vec3(1.),.6)*pow(fold,22.)*.62*env*smoothstep(-.6,.9,slope+fold*.6);
  col*=1.-.45*exp(-pow((fold-.18)*4.,2.));
  col*=1.+near*.7+wave*1.3;
  col+=base*(near*.05+wave*.22);
  col+=c*exp(-dot(s-o,s-o)*1.5)*(.13+.35*max(0.,.35-w)*step(.001,w));
  col+=pal(.3)*exp(-dot(s-vec2(-r.x/r.y,1.),s-vec2(-r.x/r.y,1.))*.9)*.13;
  col*=k;
  col+=vec3(.038,.036,.056)+(h(gl_FragCoord.xy+fract(t))-.5)*.014;
  gl_FragColor=vec4(col,1.);
}`;

/** power — яркость: на страницах с текстом поверх фона она меньше. */
export function background(power = 1) {
  const cv = document.createElement('canvas');
  cv.id = 'bg'; cv.setAttribute('aria-hidden', 'true');
  document.body.prepend(cv);
  const gl = cv.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' });
  if (!gl) { cv.remove(); return { tint() { }, pause() { }, pulse() { } }; }
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
  const p = gl.createProgram();
  gl.attachShader(p, sh(gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0,1);}'));
  gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FRAG));
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { console.warn(gl.getProgramInfoLog(p)); cv.remove(); return { tint() { }, pause() { }, pulse() { } }; }
  gl.useProgram(p);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.bindAttribLocation(p, 0, 'a'); gl.vertexAttribPointer(gl.getAttribLocation(p, 'a'), 2, gl.FLOAT, false, 0, 0);
  const U = Object.fromEntries(['r', 'm', 't', 'k', 'c', 'w'].map(x => [x, gl.getUniformLocation(p, x)]));

  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const m = [0, 0], mt = [0, 0], c = [.4, .1, .8], ct = [...c];
  let last = 0, off = false, k = 1, hit = -1e9;
  const size = () => {
    const s = Math.min(1, 1200 / innerWidth);
    cv.width = Math.max(2, innerWidth * s | 0); cv.height = Math.max(2, innerHeight * s | 0);
    gl.viewport(0, 0, cv.width, cv.height); if (calm) draw(9000);
  };
  const draw = now => {
    // ниже первого экрана шёлк тускнеет, чтобы не спорить с карточками
    const want = Math.max(.26, 1 - scrollY / innerHeight * .95);
    k += (want - k) * .12;
    for (let i = 0; i < 2; i++) m[i] += (mt[i] - m[i]) * .05;
    for (let i = 0; i < 3; i++) c[i] += (ct[i] - c[i]) * .05;
    gl.uniform2f(U.r, cv.width, cv.height); gl.uniform2f(U.m, ...m); gl.uniform1f(U.t, now / 1000 + 20); gl.uniform1f(U.k, k * power); gl.uniform3f(U.c, ...c);
    const w = (now - hit) / 1300; gl.uniform1f(U.w, w < 1 ? Math.max(.001, w) : 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  const loop = now => {
    requestAnimationFrame(loop);
    if (off || document.hidden || now - last < 30) return;
    last = now; draw(now);
  };
  addEventListener('resize', size); size();
  addEventListener('pointermove', e => { mt[0] = e.clientX / innerWidth * 2 - 1; mt[1] = 1 - e.clientY / innerHeight * 2; }, { passive: true });
  if (!calm) requestAnimationFrame(loop);
  return {
    tint(hex) { [1, 3, 5].forEach((i, j) => { ct[j] = parseInt(hex.slice(i, i + 2), 16) / 255; }); if (calm) { c.splice(0, 3, ...ct); draw(9000); } },
    /** Волна по шёлку от устройства. */
    pulse() { hit = performance.now(); },
    /** Пока идёт игра, фон замирает и не отнимает у неё видеокарту. */
    pause(v) { off = v; },
  };
}
