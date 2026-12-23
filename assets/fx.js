// Переход между играми: одна картинка плавится по светящемуся краю, из-под неё проступает другая.
// Холст виден только во время перехода. Под ним всегда лежит обычная страница, поэтому застрять на экране он не может.
const FRAG = `precision highp float;
uniform sampler2D a,b;uniform vec2 r;uniform float p,t,way,ring;uniform vec3 c;
float h(vec2 v){v=fract(v*vec2(123.34,456.21));v+=dot(v,v+45.32);return fract(v.x*v.y);}
float n(vec2 v){vec2 i=floor(v),f=fract(v);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float m(vec2 v){return n(v)*.6+n(v*2.3+7.)*.28+n(v*5.1+3.)*.12;}
vec3 pal(float x){vec3 u=vec3(1.,.24,.37),v=vec3(.54,.17,1.),w=vec3(.07,.77,1.);return x<.5?mix(u,v,x*2.):mix(v,w,x*2.-1.);}
vec3 get(sampler2D s,vec2 u,vec2 k){return vec3(texture2D(s,u+k*1.35).r,texture2D(s,u+k).g,texture2D(s,u+k*.65).b);}
void main(){
  vec2 u=vec2(gl_FragCoord.x/r.x,1.-gl_FragCoord.y/r.y),s=(u-.5)*vec2(r.x/r.y,1.);
  float w=m(s*2.7+vec2(t*.12,-t*.09)),q=mix(.5+way*(u.x-.5)+(u.y-.5)*.22,length(s-vec2(0.,.08))/length(vec2(r.x/r.y,1.)*.5),ring);
  float e=p*1.62-.3-q*.72-(w-.5)*1.05;
  float edge=exp(-abs(e)*13.),hot=exp(-abs(e)*46.);
  vec2 g=vec2(m(s*3.4+11.)-.5,m(s*3.4+31.)-.5),k=(g*.34+vec2(way,0.)*-.05)*edge;
  vec2 ua=(u-.5)*(1.-.10*p)+.5+vec2(way*.07*p,0.)*(1.-ring),ub=(u-.5)*(1.-.12*(1.-p))+.5;
  vec3 A=get(a,ua,k),B=get(b,ub,-k*.7);
  A*=1.-.35*smoothstep(0.,1.,p);
  vec3 o=mix(A,B,smoothstep(-.02,.02,e)),f=mix(pal(fract(u.x*.7+u.y*.4+t*.05)),c,.25);
  o+=f*edge*edge*.75+(f*.6+.5)*hot*.9;
  gl_FragColor=vec4(o,1.);
}`;

/** host — куда положить холст. null — видеокарта не справилась, тогда картинки меняются простым проявлением. */
export function melt(host) {
  const cv = document.createElement('canvas');
  cv.className = 'melt'; cv.setAttribute('aria-hidden', 'true'); cv.hidden = true;
  const gl = cv.getContext('webgl', { antialias: false, alpha: false, depth: false });
  if (!gl) return null;
  const pr = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, 'attribute vec2 v;void main(){gl_Position=vec4(v,0,1);}'], [gl.FRAGMENT_SHADER, FRAG]]) { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(pr, s); }
  gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { console.warn(gl.getProgramInfoLog(pr)); return null; }
  gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const at = gl.getAttribLocation(pr, 'v'); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
  const U = Object.fromEntries(['a', 'b', 'r', 'p', 't', 'way', 'ring', 'c'].map(k => [k, gl.getUniformLocation(pr, k)]));
  const tex = [0, 1].map(i => {
    const x = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, x);
    for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    return x;
  });
  gl.uniform1i(U.a, 0); gl.uniform1i(U.b, 1);
  let lost = false;
  cv.addEventListener('webglcontextlost', () => { lost = true; cv.hidden = true; });
  host.append(cv);
  return {
    /** from и to — снимки экрана на canvas, from может не быть: тогда картинка разгорается из темноты. way: 1 — новая приходит слева, -1 — справа. */
    show(from, to, color, way) {
      if (lost) return false;
      cv.width = to.width; cv.height = to.height; gl.viewport(0, 0, cv.width, cv.height);
      [from, to].forEach((s, i) => { gl.activeTexture(gl.TEXTURE0 + i); if (s) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, s); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, 1, 1, 0, gl.RGB, gl.UNSIGNED_BYTE, new Uint8Array([10, 10, 15])); });
      gl.uniform2f(U.r, cv.width, cv.height); gl.uniform1f(U.way, way || 1); gl.uniform1f(U.ring, from ? 0 : 1);
      gl.uniform3f(U.c, ...[1, 3, 5].map(i => parseInt(color.slice(i, i + 2), 16) / 255));
      this.draw(0); cv.hidden = false; return true;
    },
    draw(p) { if (lost) return; gl.uniform1f(U.p, p); gl.uniform1f(U.t, performance.now() / 1000 % 600); gl.drawArrays(gl.TRIANGLES, 0, 3); },
    hide() { cv.hidden = true; },
  };
}
