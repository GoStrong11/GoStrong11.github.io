'use strict';
/* Cartoon renderer: flat colours, toon ramp, inverted-hull ink outline,
   crisp stencil planar shadows, instanced batches, sprite atlas. */
const R = (() => {
  let gl, cv, W = 1, H = 1, dpr = 1;
  const models = {}, order = [];
  const cam = { x: 0, z: 0, y: 0, yaw: .27, pitch: .93, dist: 40, fov: .42, zoom: 1, vp: new Float32Array(16), shake: 0, hw: 10, hz: 10, rx: 1, rz: 0, ux: 0, uy: 1, uz: 0 };
  let pMain, pFlat, pLine, pShadow, pSprite; const ring = [], spr = []; let ri = 0, si = 0, all = new Float32Array(16 * 4096);     // instance and sprite buffers take turns, so the card never has to wait
  const grd = { n: 0, d: new Float32Array(9 * 6 * 1024) }, bil = { n: 0, d: new Float32Array(9 * 6 * 4096) };
  let atlasTex, atlasCv, atlasCx, aX = 2, aY = 2, aRow = 0; const AS = 2048, slots = {};
  let time = 0, cw = 1, ch = 1, gpu = '';
  const SH = [-.62, .40];
  /* three levels the player can choose from: how many points the picture may have and how detailed the shapes are */
  const BUDGET = [3.6e6, 1.5e6, .62e6], DETAIL = [1, .78, .6]; let quality = 0;

  const HEAD = `#version 300 es
precision highp float;
`;
  const HEADF = HEAD.replace('highp', 'mediump');
  const VCOM = `
layout(location=0) in vec3 aPos; layout(location=1) in vec3 aNrm; layout(location=2) in vec3 aSn;
layout(location=3) in vec4 aCol; layout(location=4) in vec4 aFlag;
layout(location=5) in vec4 r0; layout(location=6) in vec4 r1; layout(location=7) in vec4 r2; layout(location=8) in vec4 tint;
uniform mat4 uVP; uniform float uT;
vec3 wpos(){
  vec4 h=vec4(aPos,1.); vec3 w=vec3(dot(r0,h),dot(r1,h),dot(r2,h));
  if(aFlag.w>0.){ float k=aFlag.w*.09*max(aPos.y,0.); w.x+=sin(uT*1.9+w.x*.7+w.z*.9)*k; w.z+=cos(uT*1.5+w.x*.9)*k*.6; }
  return w;
}
vec3 wdir(vec3 n){ return normalize(vec3(dot(r0.xyz,n),dot(r1.xyz,n),dot(r2.xyz,n))+1e-6); }
`;
  const VS_MAIN = HEAD + VCOM + `
out vec3 vN; out vec4 vC; out vec2 vF; out vec3 vV; uniform vec3 uEye;
void main(){ vec3 w=wpos(); vN=wdir(aNrm); vC=vec4(aCol.rgb*mix(vec3(1.),tint.rgb,aFlag.x),tint.a); vF=aFlag.yz; vV=uEye; gl_Position=uVP*vec4(w,1.); }`;
  const FS_MAIN = HEADF + `
in vec3 vN; in vec4 vC; in vec2 vF; in vec3 vV; out vec4 o; uniform float uAlpha;
const vec3 L=vec3(.42,.88,.22);
void main(){
  vec3 n=normalize(vN); float d=dot(n,L);
  float a=smoothstep(-.03,.03,d-.02), b=smoothstep(-.035,.035,d-.56);
  float l=.74+.16*a+.12*b+.045*n.x;
  vec3 c=vC.rgb;
  vec3 s=c*mix(vec3(.80,.74,.90),vec3(1.),clamp((l-.74)/.26,0.,1.));
  c=s*l/mix(.86,1.,clamp((l-.74)/.26,0.,1.));
  vec3 h=normalize(L+vV); float sp=smoothstep(.955,.975,dot(n,h));
  c=mix(c,vec3(1.),sp*vF.x*.72);
  c=mix(c,vC.rgb,vF.y);
  c=mix(c,vec3(1.),vC.a);
  o=vec4(c,uAlpha);
}`;
  const VS_FLAT = HEAD + VCOM + `
out vec3 vC; void main(){ vC=aCol.rgb*mix(vec3(1.),tint.rgb,aFlag.x); gl_Position=uVP*vec4(wpos(),1.); }`;
  const FS_FLAT = HEADF + `in vec3 vC; out vec4 o; void main(){ o=vec4(vC,1.); }`;
  const VS_LINE = HEAD + VCOM + `
uniform vec2 uPx; uniform float uAsp;
void main(){ vec3 w=wpos(); vec4 c=uVP*vec4(w,1.); vec2 e=(uVP*vec4(wdir(aSn),0.)).xy; e.x*=uAsp; float l=length(e);
  float sc=min(1.,length(vec3(r0.x,r1.x,r2.x))*2.2);
  e=e/max(l,1e-4)*min(1.,l*1.2)*uPx.x*sc; e.x/=uAsp; c.xy+=e*c.w; c.z+=.0006*c.w; gl_Position=c; }`;
  const FS_LINE = HEADF + `out vec4 o; void main(){ o=vec4(.105,.075,.10,1.); }`;
  const VS_SHADOW = HEAD + VCOM + `
void main(){ vec3 w=wpos(); float y=max(w.y,0.); gl_Position=uVP*vec4(w.x+y*${SH[0].toFixed(2)},0.,w.z+y*${SH[1].toFixed(2)},1.); }`;
  const FS_SHADOW = HEADF + `out vec4 o; void main(){ o=vec4(.72,.68,.745,1.); }`;
  const VS_SPR = HEAD + `
layout(location=0) in vec3 aPos; layout(location=1) in vec2 aUV; layout(location=2) in vec4 aCol; uniform mat4 uVP; out vec2 vU; out vec4 vC;
void main(){ vU=aUV; vC=aCol; gl_Position=uVP*vec4(aPos,1.); }`;
  const FS_SPR = HEADF + `in vec2 vU; in vec4 vC; out vec4 o; uniform sampler2D uTex; void main(){ vec4 t=texture(uTex,vU); o=vec4(t.rgb*vC.rgb*vC.a,t.a*vC.a); }`;

  function prog(vs, fs) {
    const p = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
      const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h);
      if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(h));
      gl.attachShader(p, h);
    }
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name] = gl.getUniformLocation(p, a.name); }
    return { p, u };
  }

  function init(canvas) {
    cv = canvas;
    gl = cv.getContext('webgl2', { antialias: true, stencil: true, alpha: false, powerPreference: 'high-performance' });
    if (!gl) return false; const info = gl.getExtension('WEBGL_debug_renderer_info'); gpu = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
    pMain = prog(VS_MAIN, FS_MAIN); pFlat = prog(VS_FLAT, FS_FLAT); pLine = prog(VS_LINE, FS_LINE); pShadow = prog(VS_SHADOW, FS_SHADOW); pSprite = prog(VS_SPR, FS_SPR);
    for (let i = 0; i < 3; i++) { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, all.byteLength, gl.DYNAMIC_DRAW); ring.push({ b, cap: all.length }); }
    for (let i = 0; i < 6; i++) {
      const s = { vao: gl.createVertexArray(), b: gl.createBuffer(), cap: 9 * 6 * 1024 }; gl.bindVertexArray(s.vao); gl.bindBuffer(gl.ARRAY_BUFFER, s.b); gl.bufferData(gl.ARRAY_BUFFER, s.cap * 4, gl.DYNAMIC_DRAW);
      gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 36, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 36, 12); gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 4, gl.FLOAT, false, 36, 20); spr.push(s);
    }
    gl.bindVertexArray(null);
    const fit = () => { cw = cv.clientWidth; ch = cv.clientHeight; }; fit(); addEventListener('resize', fit); if (window.ResizeObserver) new ResizeObserver(fit).observe(cv);
    atlasCv = document.createElement('canvas'); atlasCv.width = atlasCv.height = AS;
    atlasCx = atlasCv.getContext('2d');
    atlasCx.fillStyle = '#fff'; atlasCx.fillRect(0, 0, 8, 8); slots.white = { x: 3, y: 3, w: 1, h: 1 }; aX = 12;
    atlasTex = gl.createTexture();
    return true;
  }

  /* opts: ground(layer), noShadow, noLine, glass(alpha) */
  function model(name, build, opts = {}) {
    const geo = k => { Geo.k = k; const g = new Geo(); build(g); Geo.k = 1; return g; }, g = geo(opts.ground ? 1 : /^(head|hat_|hair_|body)/.test(name) ? Math.max(.9, DETAIL[quality]) : DETAIL[quality]), a = weld(g, [.06, .09, .12][quality]), cast = !opts.ground && !opts.noShadow, b = cast && weld(geo(.5), .2);     // a shadow is drawn from a lighter copy
    const m = { name, n: a.ia.length, hn: a.ih.length, sn: cast ? b.ih.length : 0, rad: g.rad, o: opts, cap: 8, cnt: 0, inst: new Float32Array(8 * 16), vao: gl.createVertexArray(), vb: gl.createBuffer(), eb: gl.createBuffer() };
    m.big = a.n + (cast ? b.n : 0) > 65535; const Z = m.big ? 4 : 2, idx = a.ia.concat(a.ih, cast ? b.ih.map(i => i + a.n) : []); m.h0 = m.n * Z; m.s0 = (m.n + m.hn) * Z; const v = new Uint8Array((a.n + (cast ? b.n : 0)) * 28); v.set(a.v); if (cast) v.set(b.v, a.n * 28);
    gl.bindVertexArray(m.vao); gl.bindBuffer(gl.ARRAY_BUFFER, m.vb); gl.bufferData(gl.ARRAY_BUFFER, v, gl.STATIC_DRAW); layout();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.eb); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new (m.big ? Uint32Array : Uint16Array)(idx), gl.STATIC_DRAW); gl.bindVertexArray(null); add(name, m); return m;
  }
  /* every corner is stored once; the outline and the shadow need only the shape, so they share even more corners and leave out tiny parts */
  function weld(g, tiny) {
    const N = g.data.length / 16, buf = new ArrayBuffer(N * 28), f = new Float32Array(buf), b = new Int8Array(buf), u = new Uint8Array(buf), I = new Uint32Array(buf), seen = new Map(), hull = new Map(), ia = [], ih = []; let n = 0, q = 0; const P = g.small;
    for (let i = 0; i < N; i++) {
      const s = i * 16, o = n * 28, w = n * 7; for (let k = 0; k < 3; k++) f[w + k] = g.data[s + k];
      for (let k = 0; k < 3; k++) { b[o + 12 + k] = Math.round(g.data[s + 3 + k] * 127); b[o + 16 + k] = Math.round(g.data[s + 6 + k] * 127); u[o + 20 + k] = Math.round(g.data[s + 9 + k] * 255); }
      b[o + 15] = b[o + 19] = 0; u[o + 23] = 255; for (let k = 0; k < 4; k++) u[o + 24 + k] = Math.round(g.data[s + 12 + k] * 255);
      while (i >= P[q][1]) q++; const H = Math.round(f[w] * 4e3) + ',' + Math.round(f[w + 1] * 4e3) + ',' + Math.round(f[w + 2] * 4e3) + ',' + I[w + 4] + ',' + u[o + 27], K = H + ',' + I[w + 3] + ',' + I[w + 5] + ',' + I[w + 6];
      let v = seen.get(K); if (v === undefined) { v = n++; seen.set(K, v); } ia.push(v); if (P[q][2] < tiny && g.rad > .1) continue; let h = hull.get(H); if (h === undefined) { h = v; hull.set(H, h); } ih.push(h);
    }
    return { v: new Uint8Array(buf, 0, n * 28), n, ia, ih };
  }
  function layout() {
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 28, 0);
    gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.BYTE, true, 28, 12);
    gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 3, gl.BYTE, true, 28, 16);
    gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3, 4, gl.UNSIGNED_BYTE, true, 28, 20);
    gl.enableVertexAttribArray(4); gl.vertexAttribPointer(4, 4, gl.UNSIGNED_BYTE, true, 28, 24);
    for (let i = 0; i < 4; i++) { gl.enableVertexAttribArray(5 + i); gl.vertexAttribDivisor(5 + i, 1); }
  }
  function add(name, m) {
    const old = models[name]; if (old) { order.splice(order.indexOf(old), 1); gl.deleteVertexArray(old.vao); gl.deleteBuffer(old.vb); gl.deleteBuffer(old.eb); }
    models[name] = m; order.push(m);
    order.sort((a, b) => (a.o.ground || 0) - (b.o.ground || 0));
    return m;
  }
  function grow(m, cap) { const o = m.inst; m.inst = new Float32Array(cap * 16); m.inst.set(o); m.cap = cap; }
  /* everything that moves goes to the card once per frame, in one piece */
  function upload() {
    let n = 0; for (const m of order) n += m.cnt; if (!n) return; if (all.length < n * 16) all = new Float32Array(Math.ceil(n * 1.5) * 16);
    const r = ring[ri = (ri + 1) % ring.length]; let o = 0; gl.bindBuffer(gl.ARRAY_BUFFER, r.b); if (r.cap < n * 16) { r.cap = all.length; gl.bufferData(gl.ARRAY_BUFFER, r.cap * 4, gl.DYNAMIC_DRAW); }
    for (const m of order) if (m.cnt) { all.set(m.cnt === m.cap ? m.inst : m.inst.subarray(0, m.cnt * 16), o * 16); gl.bindVertexArray(m.vao); for (let i = 0; i < 4; i++) gl.vertexAttribPointer(5 + i, 4, gl.FLOAT, false, 64, o * 64 + i * 16); o += m.cnt; stats.inst += m.cnt; stats.tris += m.cnt * m.n / 3; }
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, all, 0, n * 16);
  }

  let cull = true;
  const WHITE = [1, 1, 1];
  /* draw model with the current X transform */
  function draw(name, tint, flash = 0) {
    const m = models[name]; if (!m) throw new Error('model? ' + name);
    const M = X.m;
    if (cull) {
      const dx = M[3] - cam.x, dz = M[11] - cam.z, r = m.rad * Math.max(Math.abs(M[0]) + Math.abs(M[2]), Math.abs(M[5]), Math.abs(M[8]) + Math.abs(M[10])) + M[7] * .7 + 1;
      const rx = dx * cam.rx - dz * cam.rz, rz = dx * cam.rz + dz * cam.rx;
      if (rx > cam.hw + r || rx < -cam.hw - r || rz > cam.hz + r || rz < -cam.hz * 1.15 - r) return;
    }
    if (m.cnt >= m.cap) grow(m, m.cap * 2);
    const o = m.cnt++ * 16, a = m.inst, t = tint ? rgb(tint) : WHITE;
    a[o] = M[0]; a[o + 1] = M[1]; a[o + 2] = M[2]; a[o + 3] = M[3]; a[o + 4] = M[4]; a[o + 5] = M[5]; a[o + 6] = M[6]; a[o + 7] = M[7]; a[o + 8] = M[8]; a[o + 9] = M[9]; a[o + 10] = M[10]; a[o + 11] = M[11];
    a[o + 12] = t[0]; a[o + 13] = t[1]; a[o + 14] = t[2]; a[o + 15] = flash;
  }
  /* the short way for things that just stand there: turned by a, scaled by s; what is out of the picture costs nothing */
  function put(name, x, y, z, a = 0, s = 1, tint, flash = 0) {
    const m = models[name]; if (!m) throw new Error('model? ' + name);
    if (cull) { const dx = x - cam.x, dz = z - cam.z, r = m.rad * Math.abs(s) * 1.42 + y * .7 + 1, rx = dx * cam.rx - dz * cam.rz, rz = dx * cam.rz + dz * cam.rx; if (rx > cam.hw + r || rx < -cam.hw - r || rz > cam.hz + r || rz < -cam.hz * 1.15 - r) return; }
    if (m.cnt >= m.cap) grow(m, m.cap * 2); const o = m.cnt++ * 16, d = m.inst, t = tint ? rgb(tint) : WHITE, c = a ? Math.cos(a) * s : s, n = a ? Math.sin(a) * s : 0;
    d[o] = c; d[o + 1] = 0; d[o + 2] = n; d[o + 3] = x; d[o + 4] = 0; d[o + 5] = s; d[o + 6] = 0; d[o + 7] = y; d[o + 8] = -n; d[o + 9] = 0; d[o + 10] = c; d[o + 11] = z; d[o + 12] = t[0]; d[o + 13] = t[1]; d[o + 14] = t[2]; d[o + 15] = flash;
  }
  /* a coloured rectangle on the ground */
  const PL = Array.from({ length: 10 }, (_, i) => 'pl' + i);
  function rect(l, x0, z0, x1, z1, col) {
    const x = (x0 + x1) / 2, z = (z0 + z1) / 2, w = x1 - x0, h = z1 - z0, m = models[PL[l]];
    if (cull) { const dx = x - cam.x, dz = z - cam.z, r = Math.hypot(w, h) / 2 + .5, rx = dx * cam.rx - dz * cam.rz, rz = dx * cam.rz + dz * cam.rx; if (rx > cam.hw + r || rx < -cam.hw - r || rz > cam.hz + r || rz < -cam.hz * 1.15 - r) return; }
    if (m.cnt >= m.cap) grow(m, m.cap * 2); const o = m.cnt++ * 16, d = m.inst, t = rgb(col);
    d[o] = w; d[o + 1] = d[o + 2] = 0; d[o + 3] = x; d[o + 4] = 0; d[o + 5] = 1; d[o + 6] = d[o + 7] = d[o + 8] = d[o + 9] = 0; d[o + 10] = h; d[o + 11] = z; d[o + 12] = t[0]; d[o + 13] = t[1]; d[o + 14] = t[2]; d[o + 15] = 0;
  }
  function visible(x, z, r) {
    const dx = x - cam.x, dz = z - cam.z, rx = dx * cam.rx - dz * cam.rz, rz = dx * cam.rz + dz * cam.rx;
    return !(rx > cam.hw + r || rx < -cam.hw - r || rz > cam.hz + r || rz < -cam.hz * 1.15 - r);
  }

  /* ---- sprites ---- */
  function slot(name, w, h, fn) {
    if (slots[name]) return slots[name];
    if (aX + w + 2 > AS) { aX = 2; aY += aRow + 3; aRow = 0; }
    if (aY + h > AS) { console.warn('atlas full'); return slots.white; }
    const s = slots[name] = { x: aX, y: aY, w, h };
    atlasCx.save(); atlasCx.translate(aX, aY); atlasCx.beginPath(); atlasCx.rect(0, 0, w, h); atlasCx.clip(); fn(atlasCx, w, h); atlasCx.restore();
    aX += w + 3; aRow = Math.max(aRow, h); return s;
  }
  function uploadAtlas() {
    gl.bindTexture(gl.TEXTURE_2D, atlasTex);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, atlasCv);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  }
  function room(L) { if ((L.n + 6) * 9 > L.d.length) { const o = L.d; L.d = new Float32Array(o.length * 2); L.d.set(o); } const i = L.n * 9; L.n += 6; return i; }
  function vert(d, i, x, y, z, u, v, c, a) { d[i] = x; d[i + 1] = y; d[i + 2] = z; d[i + 3] = u; d[i + 4] = v; d[i + 5] = c[0]; d[i + 6] = c[1]; d[i + 7] = c[2]; d[i + 8] = a; }
  /* sprite lying on the ground: centre x,z, size w,d, rotation */
  function ground(name, x, z, w, d, col, a = 1, rot = 0, y = 0) {
    if (!visible(x, z, Math.max(w, d))) return;
    const s = slots[name] || slots.white, k = rot ? Math.cos(rot) : 1, n = rot ? Math.sin(rot) : 0, hw = w / 2, hd = d / 2, c = col ? rgb(col) : WHITE, u0 = s.x / AS, v0 = s.y / AS, u1 = (s.x + s.w) / AS, v1 = (s.y + s.h) / AS;
    const wx = hw * k, wz = -hw * n, dx = hd * n, dz = hd * k, i = room(grd), D = grd.d;
    vert(D, i, x - wx - dx, y, z - wz - dz, u0, v0, c, a); vert(D, i + 9, x - wx + dx, y, z - wz + dz, u0, v1, c, a); vert(D, i + 18, x + wx + dx, y, z + wz + dz, u1, v1, c, a);
    vert(D, i + 27, x - wx - dx, y, z - wz - dz, u0, v0, c, a); vert(D, i + 36, x + wx + dx, y, z + wz + dz, u1, v1, c, a); vert(D, i + 45, x + wx - dx, y, z + wz - dz, u1, v0, c, a);
  }
  /* camera facing sprite; ox/oy are offsets in the screen plane */
  function bill(name, x, y, z, ox, oy, w, h, col, a = 1, rot = 0) {
    if (!visible(x, z, 3)) return;
    const s = slots[name] || slots.white, hw = w / 2, hh = h / 2, cs = rot ? Math.cos(rot) : 1, sn = rot ? Math.sin(rot) : 0, c = col ? rgb(col) : WHITE, u0 = s.x / AS, v0 = s.y / AS, u1 = (s.x + s.w) / AS, v1 = (s.y + s.h) / AS, i = room(bil), D = bil.d;
    const cx = x + cam.rx * ox + cam.ux * oy, cy = y + cam.uy * oy, cz = z - cam.rz * ox + cam.uz * oy;            // middle of the sprite
    const ax = hw * cs, ay = hw * sn, bx = -hh * sn, by = hh * cs, rx = cam.rx * ax + cam.ux * ay, ry = cam.uy * ay, rz = -cam.rz * ax + cam.uz * ay, qx = cam.rx * bx + cam.ux * by, qy = cam.uy * by, qz = -cam.rz * bx + cam.uz * by;
    vert(D, i, cx - rx + qx, cy - ry + qy, cz - rz + qz, u0, v0, c, a); vert(D, i + 9, cx - rx - qx, cy - ry - qy, cz - rz - qz, u0, v1, c, a); vert(D, i + 18, cx + rx - qx, cy + ry - qy, cz + rz - qz, u1, v1, c, a);
    vert(D, i + 27, cx - rx + qx, cy - ry + qy, cz - rz + qz, u0, v0, c, a); vert(D, i + 36, cx + rx - qx, cy + ry - qy, cz + rz - qz, u1, v1, c, a); vert(D, i + 45, cx + rx + qx, cy + ry + qy, cz + rz + qz, u1, v0, c, a);
  }
  const gw = ch => { const s = slots['g' + ch]; return s ? s.adv : .5; };
  function textW(str, size) { let w = 0; for (const ch of str) w += gw(ch) * size; return w; }
  function text(str, x, y, z, ox, oy, size, col, a = 1, align = .5) {
    let px = ox - textW(str, size) * align;
    for (const ch of str) { const g = slots['g' + ch], w = gw(ch) * size; if (g) bill('g' + ch, x, y, z, px + w / 2, oy, g.w / 64 * size, g.h / 64 * size, col, a); px += w; }
  }
  function gtext(str, x, z, size, col, a = 1, align = .5) {
    let px = x - textW(str, size) * align;
    for (const ch of str) { const g = slots['g' + ch], w = gw(ch) * size; if (g) ground('g' + ch, px + w / 2, z, g.w / 64 * size, g.h / 64 * size, col, a); px += w; }
  }

  /* ---- camera ---- */
  function setCam(aspect) {
    const f = 1 / Math.tan(cam.fov / 2), D = cam.dist * cam.zoom, cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch), cy = Math.cos(cam.yaw), sy = Math.sin(cam.yaw);
    const sx = cam.shake ? rnd(-1, 1) * cam.shake : 0, sz = cam.shake ? rnd(-1, 1) * cam.shake : 0;
    const zx = sy * cp, zy = sp, zz = cy * cp;           // camera backward axis
    const ex = cam.x + sx + zx * D, ey = cam.y + zy * D, ez = cam.z + sz + zz * D;
    const rx = cy, rz = -sy;                             // right
    const ux = -sy * sp, uy = cp, uz = -cy * sp;         // up
    cam.rx = cy; cam.rz = sy; cam.ux = ux; cam.uy = uy; cam.uz = uz; cam.ex = zx; cam.ey = zy; cam.ez = zz;
    const n = D * .35, fr = D * 2.2, A = -(fr + n) / (fr - n), B = -2 * fr * n / (fr - n);
    const tx = -(rx * ex + rz * ez), ty = -(ux * ex + uy * ey + uz * ez), tz = -(zx * ex + zy * ey + zz * ez);
    const P0 = f / aspect, v = cam.vp;
    v[0] = P0 * rx; v[4] = 0; v[8] = P0 * rz; v[12] = P0 * tx;
    v[1] = f * ux; v[5] = f * uy; v[9] = f * uz; v[13] = f * ty;
    v[2] = A * zx; v[6] = A * zy; v[10] = A * zz; v[14] = A * tz + B;
    v[3] = -zx; v[7] = -zy; v[11] = -zz; v[15] = -tz;
    const hh = Math.tan(cam.fov / 2) * D; cam.hw = hh * aspect * 1.25; cam.hz = hh / sp * 1.25; cam.hh = hh;
  }
  function project(x, y, z) {
    const v = cam.vp, w = v[3] * x + v[7] * y + v[11] * z + v[15];
    return [((v[0] * x + v[4] * y + v[8] * z + v[12]) / w * .5 + .5) * W / dpr, (.5 - (v[1] * x + v[5] * y + v[9] * z + v[13]) / w * .5) * H / dpr];
  }
  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2, Math.max(.6, Math.sqrt(BUDGET[quality] / Math.max(1, cw * ch))));
    const w = Math.max(1, Math.round(cw * dpr)), h = Math.max(1, Math.round(ch * dpr));
    if (w !== W || h !== H || cv.width !== w || cv.height !== h) { cv.width = W = w; cv.height = H = h; }
  }

  function use(p, aspect, lineW) {
    gl.useProgram(p.p); gl.uniformMatrix4fv(p.u.uVP, false, cam.vp);
    if (p.u.uT) gl.uniform1f(p.u.uT, time);
    if (p.u.uEye) gl.uniform3f(p.u.uEye, cam.ex, cam.ey, cam.ez);
    if (p.u.uAlpha) gl.uniform1f(p.u.uAlpha, 1);
    if (p.u.uPx) { gl.uniform2f(p.u.uPx, lineW, lineW); gl.uniform1f(p.u.uAsp, aspect); }
  }
  const batch = (m, part = 0) => { gl.bindVertexArray(m.vao); gl.drawElementsInstanced(gl.TRIANGLES, part === 2 ? m.sn : part ? m.hn : m.n, m.big ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT, part === 2 ? m.s0 : part ? m.h0 : 0, m.cnt); };   // 1: outline, 2: shadow
  function sprites(L) {
    if (!L.n) return; const s = spr[si = (si + 1) % spr.length], n = L.n * 9;
    use(pSprite); gl.bindVertexArray(s.vao); gl.bindBuffer(gl.ARRAY_BUFFER, s.b); if (s.cap < n) { s.cap = L.d.length; gl.bufferData(gl.ARRAY_BUFFER, s.cap * 4, gl.DYNAMIC_DRAW); } gl.bufferSubData(gl.ARRAY_BUFFER, 0, L.d, 0, n);
    gl.bindTexture(gl.TEXTURE_2D, atlasTex); gl.uniform1i(pSprite.u.uTex, 0);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.drawArrays(gl.TRIANGLES, 0, L.n); gl.disable(gl.BLEND); L.n = 0;
  }

  let stats = { inst: 0, tris: 0 };
  function passes(aspect, lineW, icon) {
    stats.inst = stats.tris = 0;
    upload();
    gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK);
    // ground: painter's order, no depth
    gl.disable(gl.DEPTH_TEST); use(pFlat);
    for (const m of order) if (m.cnt && m.o.ground) batch(m);
    if (!icon) {
      sprites(grd);
      gl.enable(gl.STENCIL_TEST); gl.stencilFunc(gl.EQUAL, 0, 255); gl.stencilOp(gl.KEEP, gl.KEEP, gl.INCR);
      gl.enable(gl.BLEND); gl.blendFunc(gl.DST_COLOR, gl.ZERO); gl.disable(gl.CULL_FACE);
      use(pShadow, aspect); for (const m of order) if (m.cnt && !m.o.ground && !m.o.noShadow && (quality < 2 || m.rad > .3)) batch(m, 2);
      gl.disable(gl.STENCIL_TEST); gl.disable(gl.BLEND); gl.enable(gl.CULL_FACE);
    }
    gl.enable(gl.DEPTH_TEST); gl.depthMask(true);
    use(pMain, aspect); for (const m of order) if (m.cnt && !m.o.ground && !m.o.glass) batch(m);
    gl.cullFace(gl.FRONT); use(pLine, aspect, lineW);
    for (const m of order) if (m.cnt && !m.o.ground && !m.o.noLine && !m.o.glass) batch(m, 1);
    gl.cullFace(gl.BACK);
    let g = false; for (const m of order) if (m.cnt && m.o.glass) g = true;
    if (g) {
      use(pMain, aspect); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
      for (const m of order) if (m.cnt && m.o.glass) { gl.uniform1f(pMain.u.uAlpha, m.o.glass); batch(m); }
      gl.depthMask(true); gl.disable(gl.BLEND);
    }
    if (!icon) { gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); sprites(bil); }
    for (const m of order) m.cnt = 0;
  }
  function frame(t, sky) {
    time = t; gl.viewport(0, 0, W, H); gl.colorMask(true, true, true, true);
    const c = rgb(sky); gl.clearColor(c[0], c[1], c[2], 1); gl.stencilMask(255); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT | gl.STENCIL_BUFFER_BIT);
    const px = clamp(Math.min(W, H * 1.1) / 430, 1.1, 3.4);       // ink thickness, device px
    passes(W / H, 2 * px / H, false);
  }
  /* render many small pictures at once, [[fn, options], ...] -> square canvases with transparent background */
  function icons(size, list) {
    const sv = Object.assign({}, cam), S = size * 2, N = 6, A = S * N, out = [], px = new Uint8Array(A * A * 4); cull = false;
    const sm = Math.min(4, gl.getParameter(gl.MAX_SAMPLES)), fa = gl.createFramebuffer(), fb = gl.createFramebuffer(), rc = gl.createRenderbuffer(), rd = gl.createRenderbuffer(), rr = gl.createRenderbuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fa); gl.bindRenderbuffer(gl.RENDERBUFFER, rc); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, sm, gl.RGBA8, A, A); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, rc);
    gl.bindRenderbuffer(gl.RENDERBUFFER, rd); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, sm, gl.DEPTH24_STENCIL8, A, A); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_STENCIL_ATTACHMENT, gl.RENDERBUFFER, rd);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.bindRenderbuffer(gl.RENDERBUFFER, rr); gl.renderbufferStorage(gl.RENDERBUFFER, gl.RGBA8, A, A); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, rr);
    const big = document.createElement('canvas'); big.width = big.height = A; const q = big.getContext('2d', { willReadFrequently: true }), im = q.createImageData(A, A), d = im.data;
    for (let b = 0; b < list.length; b += N * N) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, fa); gl.colorMask(true, true, true, true); gl.depthMask(true); gl.clearColor(0, 0, 0, 0); gl.stencilMask(255); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT | gl.STENCIL_BUFFER_BIT);
      const part = list.slice(b, b + N * N); part.forEach(([fn, o], i) => iconCell(fn, o || {}, (i % N) * S, (N - 1 - (i / N | 0)) * S, S));
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, fa); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, fb); gl.blitFramebuffer(0, 0, A, A, 0, 0, A, A, gl.COLOR_BUFFER_BIT, gl.NEAREST); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.readPixels(0, 0, A, A, gl.RGBA, gl.UNSIGNED_BYTE, px);
      for (let y = 0; y < A; y++) for (let x = 0, i = (A - 1 - y) * A * 4, o = y * A * 4; x < A; x++, i += 4, o += 4) { const a = px[i + 3], k = a ? 255 / a : 0; d[o] = px[i] * k; d[o + 1] = px[i + 1] * k; d[o + 2] = px[i + 2] * k; d[o + 3] = a; } q.putImageData(im, 0, 0);
      part.forEach((_, i) => {                 // every picture is measured and centred, so nothing is cut off or sits askew
        const x0 = (i % N) * S, y0 = (i / N | 0) * S; let a = S, b = S, e = 0, f = 0;
        for (let y = 0; y < S; y += 2) for (let x = 0; x < S; x += 2) if (d[((y0 + y) * A + x0 + x) * 4 + 3] > 24) { if (x < a) a = x; if (x > e) e = x; if (y < b) b = y; if (y > f) f = y; }
        const c = document.createElement('canvas'); c.width = c.height = size; const w = e - a + 3, h = f - b + 3, k = size * .95 / Math.max(w, h), t = c.getContext('2d'); t.imageSmoothingQuality = 'high'; if (w > 4) t.drawImage(big, x0 + a, y0 + b, w, h, (size - w * k) / 2, (size - h * k) / 2, w * k, h * k); out.push(c);
      });
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); for (const r of [rc, rd, rr]) gl.deleteRenderbuffer(r); gl.deleteFramebuffer(fa); gl.deleteFramebuffer(fb); Object.assign(cam, sv); cull = true; return out;
  }
  function iconCell(fn, o, px, py, S) {
    Object.assign(cam, { x: 0, y: o.y || 0, z: 0, yaw: o.yaw === undefined ? .5 : o.yaw, pitch: o.pitch === undefined ? .55 : o.pitch, dist: 10, zoom: 1, fov: 2 * Math.atan((o.r || 1) * 1.3 / 10), shake: 0 });
    setCam(1); gl.viewport(px, py, S, S); for (const m of order) m.cnt = 0; X.reset(); fn(); passes(1, (o.line || .05) / 1.3, true);
  }
  return { init, model, models, draw, put, rect, slot, slots, uploadAtlas, ground, bill, text, gtext, textW, cam, setCam, project, resize, frame, icons, visible, stats,
    get atlas() { return atlasCv; }, get aspect() { return cw / Math.max(1, ch); }, setQuality(q) { quality = clamp(q | 0, 0, 2); }, finish() { const p = new Uint8Array(4); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, p); }, get quality() { return quality; }, get gpu() { return gpu; } };
})();
