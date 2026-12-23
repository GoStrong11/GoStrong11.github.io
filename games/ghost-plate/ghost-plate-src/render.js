/* ================= СБОРКА КАДРА: экран, камера, тени, отражение, город, машины, дым ================= */
const cv = document.getElementById('c'), wrap = document.getElementById('w'), ctx = cv.getContext('2d'), W = 390, sin = Math.sin, cos = Math.cos;
let H = 780, qual = 1, refl = 1, time = 0;
const wrapA = a => { a %= TAU; return a > Math.PI ? a-TAU : a < -Math.PI ? a+TAU : a; }, fmt = n => Math.round(n).toLocaleString('en-US'), ease = (dt, k) => 1-Math.exp(-dt*k), out3 = t => 1-Math.pow(1-clamp(t,0,1),3), backO = t => { t = clamp(t,0,1)-1; return 1+2.7*t*t*t+1.7*t*t; };
function resize(){ const iw = innerWidth||390, ih = innerHeight||780, w = iw/ih > .7 ? ih*.52 : iw, d = devicePixelRatio||1; wrap.style.width = w+'px'; wrap.style.height = ih+'px'; vw = w; vh = ih; const u = Math.min(d,lowQ() ? 1.6 : 2.2); cv.width = Math.round(w*u); cv.height = Math.round(ih*u); S = cv.width/W; H = cv.height/S; TOP = 12+document.getElementById('sa').offsetHeight*W/w; sizeQ(); } let vw = 390, vh = 780; const lowQ = () => save.q < 2;
const sizeQ = () => { const d = Math.min(devicePixelRatio||1,2), g = Math.max(.7,qual); glc.width = Math.round(vw*d*g); glc.height = Math.round(vh*d*g); shKey = ''; sizeGL(Math.max(64,Math.round(vw*d*qual)),Math.max(64,Math.round(vh*d*qual))); }; let shKey = '';

/* ---------- камера ---------- */
const cam = {e:[0,8,-12], t:[0,1,0], f:1.25, roll:0, V:null, P:null, VP:null, fwd:[0,0,1]};
function camMat(c, asp, mirror){ const up = [sin(c.roll)*.6,1,0], v = lookAt(c.e,c.t,up), P = persp(c.f,asp,.3,1500); let VP = mul(P,v.m); if (mirror) VP = mul(VP,new Float32Array([1,0,0,0,0,-1,0,0,0,0,1,0,0,0,0,1])); return {VP, v, P}; }
const planes = m => { const r = []; for (const [i,s] of [[0,1],[0,-1],[1,1],[1,-1],[2,1],[2,-1]]) { const p = [0,1,2,3].map(k => m[k*4+3]+s*m[k*4+i]), l = Math.hypot(p[0],p[1],p[2]); r.push(p.map(x => x/l)); } return r; };
const seen = (pl, c, r) => { for (const p of pl) if (p[0]*c[0]+p[1]*c[1]+p[2]*c[2]+p[3] < -r) return false; return true; };
// точка мира на экране (в единицах интерфейса)
const project = p => { const m = cam.VP, w = m[3]*p[0]+m[7]*p[1]+m[11]*p[2]+m[15]; return w < .1 ? null : [((m[0]*p[0]+m[4]*p[1]+m[8]*p[2]+m[12])/w*.5+.5)*W,(.5-(m[1]*p[0]+m[5]*p[1]+m[9]*p[2]+m[13])/w*.5)*H,w]; };

/* ---------- что рисуем в этом кадре ---------- */
const ID = pose(0,0,0); let objs = [], plights = [], head = null, sceneM = null; // sceneM — отдельная сцена (гараж) вместо города
const put3 = (mesh, M, o) => { if (mesh) objs.push({mesh, M, ...o}); };
// машина целиком: кузов и четыре колеса
function putCar(c, M, o={}){ const k = c.k, x = k.W/2-.10+(k.fl||0)*.5, za = (k.za-.5)*k.L, zb = (k.zb-.5)*k.L; put3(c.mesh,M,{tex:c.tx, on:o.on||0, hot:o.hot, flake:o.flake||0}); if (o.nw) return; for (const [sx,z,f] of [[1,zb,1],[-1,zb,1],[1,za,0],[-1,za,0]]) put3(c.wh,mul(M,pose(sx*x,k.wr-(o.sq||0),z,f ? o.steer||0 : 0,o.spin||0,0)),{hot:!f ? o.hotw : null}); }
let curTex = null, shSM = null; function drawObjs(u, city, pl, near){
  gl.uniformMatrix4fv(u('uM'),false,ID); if (u('uP')) { gl.uniform3f(u('uTint'),0,0,0); }
  for (const o of objs) { if (drawObjs.still) break; const c = [o.M[12],o.M[13],o.M[14]]; if (o.mesh.r < 1e3 && !seen(pl,c,o.mesh.r*1.6+1)) continue; gl.uniformMatrix4fv(u('uM'),false,o.M); if (u('uP')) { gl.uniform4f(u('uP'),0,o.on||0,o.flake||0,0); gl.uniform3fv(u('uHot'),o.hot||[0,0,0]); if (o.tex && curTex !== o.tex) { curTex = o.tex; bind(u,'CT',4,o.tex[0]); bind(u,'CM',5,o.tex[1]); } } gl.bindVertexArray(o.mesh.vao); gl.drawElements(gl.TRIANGLES,o.mesh.n,o.mesh.big ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT,0); }
  // машины рисуются первыми: город за ними уже не считается
  gl.uniformMatrix4fv(u('uM'),false,ID); if (u('uP')) { gl.uniform4f(u('uP'),refl && wx.wet > .02 && !drawObjs.ref ? 1 : 0,1,0,near); gl.uniform3f(u('uHot'),0,0,0); }
  const vis = city.filter(m => (!drawObjs.ref || m.d < 170) && seen(pl,m.c,m.r)), T = m => m.big ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT; for (const m of vis) if (m.no) { gl.depthMask(!drawObjs.pre || m.d >= 260); gl.bindVertexArray(m.vao); gl.drawElements(gl.TRIANGLES,m.no,T(m),0); } gl.depthMask(true);
  if (!drawObjs.ref) for (const m of vis) if (m.n > m.no && (!drawObjs.still || m.d < 60)) { gl.bindVertexArray(m.vao); gl.drawElements(gl.TRIANGLES,m.n-m.no,T(m),m.no*(m.big ? 4 : 2)); }
}
/* ---------- следы шин: кольцевой запас полос ---------- */
const SKN = 5200, skA = new Float32Array(SKN*24); let skI = 0, skD0 = 0, skD1 = 0, skN = 0, skV, skB;
function initSkids(){ skV = gl.createVertexArray(); gl.bindVertexArray(skV); skB = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER,skB); gl.bufferData(gl.ARRAY_BUFFER,skA.byteLength,gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0,3,gl.FLOAT,false,24,0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1,3,gl.FLOAT,false,24,12); const ix = new Uint16Array(SKN*6); for (let i = 0; i < SKN; i++) ix.set([i*4,i*4+1,i*4+2,i*4+2,i*4+1,i*4+3],i*6); const ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,ix,gl.STATIC_DRAW); gl.bindVertexArray(null); }
function skid(x0, z0, x1, z1, w, a0, a1, l0){ const dx = x1-x0, dz = z1-z0, l = Math.hypot(dx,dz)||1, nx = dz/l*w/2, nz = -dx/l*w/2, q = skI%SKN*24, y = .045; skA.set([x0+nx,y,z0+nz,-1,l0,a0, x0-nx,y,z0-nz,1,l0,a0, x1+nx,y,z1+nz,-1,l0+l,a1, x1-nx,y,z1-nz,1,l0+l,a1],q); skI++; skN = Math.min(SKN,skN+1); }
const clearSkids = () => { skI = skD0 = 0; skN = 0; };
function flushSkids(){ if (skD0 === skI) return; gl.bindBuffer(gl.ARRAY_BUFFER,skB); const a = Math.max(skD0,skI-SKN), s = a%SKN, n = skI-a, k = Math.min(n,SKN-s); gl.bufferSubData(gl.ARRAY_BUFFER,s*96,skA.subarray(s*24,(s+k)*24)); if (n > k) gl.bufferSubData(gl.ARRAY_BUFFER,0,skA.subarray(0,(n-k)*24)); skD0 = skI; }

/* ---------- кадр ---------- */
const FX = {ca:.005, zoom:0, red:0, warm:0, fl:[0,0,0,0], bloom:1, shx:0, shy:0};
function setLights(u){ const a = new Float32Array(24), b = new Float32Array(18); plights.sort((p,q) => q.k-p.k).slice(0,6).forEach((l,i) => { a.set([l.x,l.y,l.z,l.k],i*4); b.set(l.c,i*3); }); gl.uniform4fv(u('uPL[0]'),a); gl.uniform3fv(u('uPC[0]'),b); }
function draw3D(){
  const asp = rw/rh, C = camMat(cam,asp), city = sceneM ? sceneM : cityM; cam.VP = C.VP; cam.v = C.v; const eye = cam.e, f = nrm(sub(cam.t,cam.e)), pl = planes(C.VP), e2 = FX; let u;
  /* тени от солнца (или луны) */
  const R = sceneM ? 9 : 50, c0 = sceneM ? cam.t : [cam.e[0]+f[0]*36,0,cam.e[2]+f[2]*36], sun = sky_.sun, lv = lookAt([sun[0],sun[1],sun[2]],[0,0,0],Math.abs(sun[1]) > .98 ? [0,0,1] : [0,1,0]), sn = SMN/(2*R), px = Math.round(dot(c0,lv.x)*sn)/sn, py = Math.round(dot(c0,lv.y)*sn)/sn, pz = dot(c0,lv.z), ce = [0,1,2].map(i => lv.x[i]*px+lv.y[i]*py+lv.z[i]*(pz+240)), LV = lookAt(ce,sub(ce,lv.z),Math.abs(sun[1]) > .98 ? [0,0,1] : [0,1,0]), SM_ = mul(ortho(R,1,480),LV.m), still = lowQ() && !sceneM, key = still ? [Math.round(c0[0]/9),Math.round(c0[2]/9),Math.round(sun[0]*60),Math.round(sun[1]*60),save.map].join() : '', fresh = !key || key !== shKey, SM = fresh ? (shSM = SM_) : shSM; shKey = key;
  // на слабом телефоне тени города считаются не каждый кадр, а раз в девять метров пути
  gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); if (fresh && sky_.sunC[0] > .33) { to(sFB); gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(2.2,4); u = use(SP); gl.uniformMatrix4fv(u('uVP'),false,SM); gl.disable(gl.CULL_FACE); drawObjs.still = still; drawObjs(u,city,planes(SM),0); drawObjs.still = false; gl.enable(gl.CULL_FACE); gl.disable(gl.POLYGON_OFFSET_FILL); }
  flushSkids(); gl.bindBuffer(gl.ARRAY_BUFFER,pBuf); if (pn) gl.bufferSubData(gl.ARRAY_BUFFER,0,pA.subarray(0,pn*15));
  if (!sceneM) { for (const m of cityM) m.d = Math.hypot(m.c[0]-eye[0],m.c[2]-eye[2])-m.r*.7; cityM.sort((a,b) => a.d-b.d); } // ближние куски первыми: закрытое ими не красится
  const world = (VP, eye, pass) => { const u = use(WP[lowQ() || pass ? 0 : 1]); setEnv(u,eye,time); gl.uniformMatrix4fv(u('uVP'),false,VP); gl.uniformMatrix4fv(u('uSM'),false,SM); gl.uniform1f(u('uPass'),pass); gl.uniform1f(u('uSway'),1+wx.wet*1.5); gl.uniform2f(u('uRes'),RT.ms.w,RT.ms.h); bind(u,'LM',1,LTEX); bind(u,'ST',2,STEX); bind(u,'RT',3,pass ? NTEX : RT.ref.t); curTex = null; bind(u,'CT',4,NTEX); bind(u,'CM',5,NTEX); bind(u,'SH',6,SMAP); gl.uniform4fv(u('uLM'),sceneM ? [0,0,.5,.5] : uLM); setLights(u); const h = head||{x:0,y:-99,z:0,k:0,dx:0,dz:1}; gl.uniform4fv(u('uHL[0]'),[h.x,h.y,h.z,h.k,h.dx,h.dz,0,0]); return u; };
  const sky = (VP, eye, pass) => { const u = use(KP); setEnv(u,eye,time); gl.uniformMatrix4fv(u('uIV'),false,invert(VP)); gl.uniform1f(u('uPass'),pass); gl.depthMask(false); quad(); gl.depthMask(true); };
  /* отражение в мокрой дороге: город вверх ногами */
  if (refl && wx.wet > .02 && (!sceneM || view === 'vend')) { const M = camMat(cam,asp,1), e = [eye[0],-eye[1],eye[2]]; to(RT.ref); gl.clearColor(0,0,0,1); gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT); gl.frontFace(gl.CW); drawObjs.ref = 1; drawObjs(world(M.VP,e,1),city,planes(M.VP),5); drawObjs.ref = 0; gl.frontFace(gl.CCW); sky(M.VP,e,1); }
  /* основной проход */
  to(RT.ms); gl.clearColor(0,0,0,0); gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT); if (!sceneM && !window.NOPRE) { gl.colorMask(false,false,false,false); const u = use(DP); gl.uniformMatrix4fv(u('uVP'),false,C.VP); gl.uniformMatrix4fv(u('uM'),false,ID); gl.uniform3fv(u('uEye'),eye); gl.uniform1f(u('uW'),cam.near === undefined ? 9 : cam.near); for (const m of city) if (m.no && m.d < 260 && seen(pl,m.c,m.r)) { gl.bindVertexArray(m.vao); gl.drawElements(gl.TRIANGLES,m.no,m.big ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT,0); } gl.colorMask(true,true,true,true); drawObjs.pre = 1; }
  drawObjs(world(C.VP,eye,0),city,pl,sceneM ? 0 : cam.near === undefined ? 9 : cam.near); drawObjs.pre = 0; sky(C.VP,eye,0);
  gl.enable(gl.BLEND); gl.depthMask(false); if (skN && !sceneM) { gl.blendFuncSeparate(gl.ONE,gl.ONE_MINUS_SRC_ALPHA,gl.ZERO,gl.ONE_MINUS_SRC_ALPHA); u = use(TP); setEnv(u,eye,time); gl.uniformMatrix4fv(u('uVP'),false,C.VP); gl.disable(gl.CULL_FACE); gl.bindVertexArray(skV); gl.drawElements(gl.TRIANGLES,skN*6,gl.UNSIGNED_SHORT,0); }
  gl.disable(gl.CULL_FACE); if (pn || pAdd) { u = use(PP); setEnv(u,eye,time); gl.uniformMatrix4fv(u('uVP'),false,C.VP); gl.uniform3fv(u('uR'),C.v.x); gl.uniform3fv(u('uU'),C.v.y); bind(u,'LM',1,LTEX); gl.uniform4fv(u('uLM'),uLM); setLights(u); gl.bindVertexArray(pVAO); if (pn) { gl.blendFuncSeparate(gl.ONE,gl.ONE_MINUS_SRC_ALPHA,gl.ZERO,gl.ONE_MINUS_SRC_ALPHA); gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,pn); } if (pAdd) { gl.bindBuffer(gl.ARRAY_BUFFER,pBuf); gl.bufferSubData(gl.ARRAY_BUFFER,0,pB.subarray(0,pAdd*15)); gl.blendFunc(gl.ONE,gl.ONE); gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,pAdd); } } pn = pAdd = 0; gl.enable(gl.CULL_FACE); gl.depthMask(true); gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST);
  gl.bindFramebuffer(gl.READ_FRAMEBUFFER,RT.ms.f); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,RT.scn.f); gl.blitFramebuffer(0,0,rw,rh,0,0,rw,rh,gl.COLOR_BUFFER_BIT,gl.NEAREST);
  /* свечение, лучи солнца, цветокоррекция */
  const bl = (src, dst, dx, dy, m) => { to(dst); const u = use(BP); bind(u,'TX',0,src.t); gl.uniform2f(u('uD'),dx,dy); gl.uniform1f(u('uM'),m); quad(); }, {scn,b1,b2,c1,c2} = RT; bl(scn,b1,1/rw,1/rh,0); bl(b1,b2,1/b1.w,0,1); bl(b2,b1,0,1/b1.h,1); bl(b1,c1,1/c1.w,0,1); bl(c1,c2,0,1/c1.h,1); bl(c2,c1,2/c1.w,0,1); bl(c1,c2,0,2/c1.h,1);
  to(null); u = use(CP); bind(u,'T0',0,scn.t); bind(u,'T1',1,b1.t); bind(u,'T2',2,c2.t); const sp = project([eye[0]+sun[0]*500,eye[1]+sun[1]*500,eye[2]+sun[2]*500]); gl.uniform4f(u('uA'),e2.ca,e2.zoom,e2.bloom,time%10); gl.uniform4f(u('uB'),sp ? sp[0]/W : 0,sp ? 1-sp[1]/H : 0,sp && !sceneM ? smooth(1.5,.6,Math.abs(sp[0]/W-.5)*1.2)*smooth(.9,.3,sky_.night)*smooth(-.4,.0,1-sp[1]/H < 1.35 ? 0 : -1) : 0,sky_.sat); gl.uniform4f(u('uC'),e2.red,e2.warm,0,0); gl.uniform4fv(u('uFl'),e2.fl); gl.uniform3fv(u('uShd'),sky_.shd); gl.uniform3fv(u('uHi'),sky_.hi); quad();
}
// снимок машины для меню и картинок
