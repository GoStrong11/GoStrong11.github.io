/* ================= ФОРМЫ КОЗЫ И ПРЕДМЕТОВ (дополняют кузницу) =================
   Последнее число в add — сустав: 1 челюсть, 2 и 3 уши. Материалы: 0-1 шерсть, 5 глаз, 6 кожа, 7 рог, 8 пасть */
function forgeCast(T){
  const {add,sm,cut,ell,cap,N,st,cl,mix,set,get} = T, {sin,cos,abs,max,min,atan2,PI,sqrt} = Math, hypot = (a, b=0, c=0) => sqrt(a*a+b*b+c*c);
  const HORN = []; for (let i = 0; i < 9; i++) { const t = i/8, a = t*1.75; HORN.push([.19+.30*t*t+.05*t,.60+.60*sin(a),.02-.62*(1-cos(a))*.75,.125*(1-t)+.034]); }
  return {
    goat:[76,(x,y,z) => { const s = x < 0 ? -1 : 1, X = abs(x);
      set(ell(x,y-.22,z+.02,.50,.46,.47),0); sm(ell(X-.29,y+.05,z-.17,.24,.25,.26),.20); sm(cap(x,y,z,[0,-.02,.34],[0,-.15,.68],.27,.205),.18); sm(ell(X-.095,y+.21,z-.78,.135,.12,.12),.08); sm(cap(x,y,z,[0,-.1,-.25],[0,-1.3,-.5],.34,.50),.30,1); sm(ell(X-.25,y-.45,z-.33,.16,.06,.12),.12); sm(ell(x,y-.60,z-.24,.17,.12,.18),.12,1);
      cut(-(hypot(X-.255,y-.235,z-.47)-.17)); add(hypot(X-.24,y-.23,z-.375)-.18,5);
      { const w = .13+.35*(y+.10), d = ell(x,y+.095,z-.905,max(.05,w),.075,.075); if (d < get()+.02) add(min(d,get()-.004),6); } cut(-ell(X-.052,y+.105,z-.985,.024,.017,.05)); if (abs(x) < .012 && y < -.15 && z > .7) cut(-.0);
      for (let i = 0; i < 8; i++) { const a = HORN[i], b = HORN[i+1], d = cap(X,y,z,a,b,a[3],b[3]); add(d-.010*sin((y-z*.8)*52),7); }
      add(cap(x,y,z,[0,-.22,.20],[0,-.385,.60],.17,.115),0,1); add(cap(x,y,z,[0,-.46,.56],[.02,-.86,.46],.095,.03)-.010*sin(atan2(z-.5,x)*6),1,1); add(ell(x,y+.315,z-.62,.10,.045,.19),8,1);
      { const ex = X-.42, ey = y-.26, ez = z+.06, u = ex*.95-ey*.31, v = ex*.31+ey*.95, L = cl(u/.72), w = .19*sin(min(1,L*1.05)*PI*.86+.32), o = ez-.12*sin(L*3)+.9*v*v-.05; const d = hypot(max(0,abs(v)-w),max(0,abs(o)-.018),max(0,-u,u-.72))-.032; add(d*.85,o > .012 && abs(v) < w*.72 && L > .06 ? 6 : 0,s < 0 ? 2 : 3); }
      return get(); }],
    coin:[48,(x,y,z) => { const r = hypot(x,z), a = atan2(z,x); set(hypot(max(0,r-.98),max(0,abs(y)-.13))-.045,0); const rim = max(abs(r-.90)-.075,abs(y)-.20)-.02; add(rim,0); const Y = abs(y)-.17, Z = y > 0 ? z : -z; add(max(ell(x,Y,Z-.12,.26,.10,.40),0-9),0); for (const s of [-1,1]) for (let i = 0; i < 5; i++) { const t = i/4*1.9, u = (i+1)/4*1.9; if (i < 4) add(cap(x,Y,Z,[s*(.12+.42*sin(t)),0,-.22-.40*(1-cos(t))+.0],[s*(.12+.42*sin(u)),0,-.22-.40*(1-cos(u))],.075,.06),0); } add(cap(x,Y,Z,[0,0,.45],[0,0,.70],.07,.02),0); return get()*.9; }],
    jar:[46,(x,y,z) => { const r = hypot(x,z), q = max(r-.66,abs(y+.22)-.72); set(hypot(max(0,r-.60),max(0,abs(y+.22)-.66))-.08,0); sm(max(r-.46,abs(y-.58)-.14)-.02,.14); add(hypot(max(0,abs(r-.47)-.02),max(0,abs(y-.70)-.02))-.035,0); add(max(r-.41+.03*(1-y),abs(y-.90)-.20)-.03,2); return get(); }]
  };
}