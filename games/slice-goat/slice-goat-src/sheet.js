// лист предметов: все плоды целиком и в разрезе — только для проверки, в игру не входит
let LIST = [], tone = null, RT = null;
function go(a, b){ LIST = Object.keys(FR).slice(a,b); startForge(['noise','cells',...new Set(LIST.map(k => FR[k].m))]); LIST.forEach(k => fruitProg(FR[k].k)); return LIST.length; }
const ok = () => N3 && C3 && LIST.every(k => MESH[FR[k].m] && fruitProg(FR[k].k).ready());
const snap = m => new Promise(r => requestAnimationFrame(() => { const q = sheet(5,m); requestAnimationFrame(() => r(q)); }));
function sheet(cols=8, mode=0){
  frameN++; W = 1200; H = 1500; CX = 600; const w = 1200, h = 1500; if (!RT) RT = target(w,h,{f:HDR ? gl.RGBA16F : gl.RGBA8,depth:1}); into(RT,[.30,.33,.36,1]); fruitBegin(w,h);
  const n = LIST.length, cw = w/cols, ch = cw*(mode === 2 ? 1 : 1.0); let miss = 0;
  LIST.forEach((k,i) => { const x = (i%cols+.5)*cw, y = (floor(i/cols)+.5)*ch, f = FR[k], s = cw*.36; const put = (R, c, dx=0, dy=0, pv, q=1) => { const p = [x-600+dx,750-y+dy,0]; if (!drawFruit({f:k,p,R,s:s*q,c,pv,seed:.31+i*.13})) miss++; };
    if (mode === 0) put(M3.eul(.45,.4+i,.2)); else { const R = M3.eul(1.05,0,.25), a = mode === 1 ? [0,1,0] : [0,0,1]; put(mode === 1 ? R : M3.eul(.15,.1,.2),[[...a,0]],0,0,[0,0,0],1.05); } });
  if (!tone) tone = prog(FULLV,FRAG+'in vec2 v;uniform sampler2D uT;out vec4 o;void main(){vec3 c=texture(uT,v).rgb*.62;c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);o=vec4(pow(c,vec3(1./2.2)),1);}');
  into(null); gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); bind(0,RT.t); use(tone,{uT:0}); full(); gl.finish(); return miss;
}
