/* Beds, bedside tables, storage and TVs. See kit.js for how a piece is described.
   Bedding is worked out as cloth: a point on the flat cloth goes over the top of the mattress, round its edge and down the side,
   and the hanging part folds. Duvet, turned-down sheet and throw all use the same sum, so each lies on the one below. */
(function(){
'use strict';
const T=window.THREE,PI=Math.PI;
const clamp=(v,a,b)=>v<a?a:v>b?b:v,mix=(a,b,t)=>a+(b-a)*t,ease=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
const hash=(x,y,s)=>{let n=Math.imul(x*374761393+y*668265263+s*1442695041|0,1274126177);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967295;};
// smooth noise from -1 to 1
function noise(x,y,s){const a=Math.floor(x),b=Math.floor(y),u=ease(x-a),v=ease(y-b);
  return mix(mix(hash(a,b,s),hash(a+1,b,s),u),mix(hash(a,b+1,s),hash(a+1,b+1,s),u),v)*2-1;}
// the profile of a rounded edge: 0 at the edge, 1 from w inwards
const rim=(e,w)=>{const q=1-clamp(e/w,0,1);return Math.sqrt(1-q*q);};
const geometry=(pos,idx,uv)=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));if(uv)g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);return g;};
// phones get fewer triangles; the kit does not say so directly, but its round shapes show it
const lite=k=>k.lathe([[0,0],[1,1]],40).parameters.segments<40;

// the kit's wood texture does not join up along the grain: keep each board inside one 1.5 m length of it (a longer one is stretched a little)
// upright: the grain runs up although the part is wider than it is tall
// Wood is known by the size of its tile, 1.5 by 0.3 m, because asking the kit for it would draw it for pieces that have none.
function fit(m,g,upright){const q=m.map.repeat;if(Math.abs(q.x*1.5-1)>1e-6||Math.abs(q.y*.3-1)>1e-6)return g;const u=g.attributes.uv;if(upright)for(let i=0;i<u.count;i++)u.setXY(i,u.getY(i),u.getX(i));let a=1e9,b=-1e9;for(let i=0;i<u.count;i++){const q=u.getX(i);if(q<a)a=q;if(q>b)b=q;}
  const s=Math.min(1,1.49/(b-a)),o=(a*7.31%1+1)%1*(1.49-(b-a)*s);for(let i=0;i<u.count;i++)u.setX(i,.005+o+(u.getX(i)-a)*s);return g;}
/* parts are gathered by material and added as one mesh each: the grain still follows every part, and a full bookcase stays a handful of meshes */
function bin(k){const all=new Map(),scrap=new T.Group();
  // o: rx,ry,rz (order YXZ), s, uv:false, upright
  return {put(m,geo,x,y,z,o){o=o||{};const g=o.uv===false||!m.map||m.userData.own?geo:fit(m,k.add(geo,m,0,0,0,{to:scrap}).geometry,o.upright);
      if(!all.has(m))all.set(m,[]);all.get(m).push([g,x,y,z,o.rx,o.ry,o.rz,o.s]);},
    // the same on both sides of x=0
    pair(m,make,x,y,z,o){o=o||{};this.put(m,make(),x,y,z,o);this.put(m,make(),-x,y,z,Object.assign({},o,{ry:-(o.ry||0),rz:-(o.rz||0)}));},
    done(){all.forEach((l,m)=>k.add(k.merge(l),m,0,0,0,{uv:false}));}};}

/* ---------- washed linen: the creases that are too fine to model ---------- */
// 0.9 m of cloth that repeats: `shade` multiplies the colour, `relief` is its bump map. Drawn once for all the bedding.
let washed=null;const SPAN=.9;
function creases(){if(washed)return washed;const N=256,big=(f)=>{const c=document.createElement('canvas');c.width=c.height=N;const g=c.getContext('2d',{willReadFrequently:true}),im=g.createImageData(N,N),d=im.data;for(let i=0;i<N*N;i++){d[i*4]=d[i*4+1]=d[i*4+2]=f(i);d[i*4+3]=255;}g.putImageData(im,0,0);return c;};
  const wrap=(a,n)=>((a%n)+n)%n,soft=(x,y,n,s)=>{const a=Math.floor(x),b=Math.floor(y),u=ease(x-a),v=ease(y-b),a0=wrap(a,n),a1=wrap(a+1,n),b0=wrap(b,n),b1=wrap(b+1,n);return mix(mix(hash(a0,b0,s),hash(a1,b0,s),u),mix(hash(a0,b1,s),hash(a1,b1,s),u),v)*2-1;};
  // noise stretched along a slant; it still repeats, because the lattice point is brought back into the first tile before it is hashed
  const skew=(u,v,a,b,c,d,wx,wy,s)=>{const D=a*c-b*d,f=(X,Y)=>{let U=(c*X-b*Y)/D,V=(a*Y-d*X)/D;U-=Math.floor(U+1e-6);V-=Math.floor(V+1e-6);return hash(Math.round(U*997),Math.round(V*997),s);},x=a*u+b*v+wx,y=c*v+d*u+wy,X=Math.floor(x),Y=Math.floor(y),p=ease(x-X),q=ease(y-Y);return mix(mix(f(X,Y),f(X+1,Y),p),mix(f(X,Y+1),f(X+1,Y+1),p),q)*2-1;};
  // rounded crests where slow noise crosses zero, bent by slower noise still; some patches stay smooth
  const H=new Float32Array(N*N);for(let j=0;j<N;j++)for(let i=0;i<N;i++){const u=i/N,v=j/N,wx=soft(u*3,v*3,3,1)*.34,wy=soft(u*3,v*3,3,2)*.34;
    const a=1-Math.abs(skew(u,v,2,2,7,-2,wx*1.7,wy*2.4,3)),b=1-Math.abs(skew(u,v,9,-4,3,5,wx*4,wy*3,4)),m=.5+.5*soft(u*4,v*4,4,5);H[j*N+i]=.62*a*a*a+.38*b*b*b*m;}
  const at=(i,j)=>H[wrap(j,N)*N+wrap(i,N)];
  return washed={relief:big(i=>30+H[i]*170+(hash(i%N,i/N|0,8)-.5)*9),shade:big(i=>{const x=i%N,y=i/N|0,h=at(x,y),low=(at(x-5,y)+at(x+5,y)+at(x,y-5)+at(x,y+5))/4-h;return 249-Math.max(0,low)*125-hash(x,y>>3,6)*5-hash(x>>3,y,7)*5;})};}
// bedding linen in a colour of the palette; its texture coordinates are metres of cloth divided by SPAN
const reliefs=new WeakMap();
const laid=g=>{const p=g.attributes.position,u=g.attributes.uv;for(let i=0;i<p.count;i++)u.setXY(i,(p.getX(i)+p.getY(i))/SPAN,(p.getZ(i)+p.getY(i))/SPAN);return g;};
function linen(k,role){const w=creases();let b=reliefs.get(k);if(!b){b=k.canvas(512,512,g=>g.drawImage(w.relief,0,0,512,512));b.wrapS=b.wrapT=T.RepeatWrapping;reliefs.set(k,b);}
  const m=k.pictureOf('washed '+role,512,512,(g,W,H,c)=>{g.globalCompositeOperation='source-over';g.fillStyle=c(role);g.fillRect(0,0,W,H);g.globalCompositeOperation='multiply';g.drawImage(w.shade,0,0,W,H);g.globalCompositeOperation='source-over';},{roughness:.93,bumpMap:b,bumpScale:.03});
  m.map.wrapS=m.map.wrapT=T.RepeatWrapping;return m;}

/* ---------- soft shapes ---------- */
// a padded panel on the plane z=0, swelling toward +z: r is how round its rim is, puff how much fuller the middle is
function pad(k,w,h,d,r,puff,nx,ny){r=Math.min(r,w/2*.98,h/2*.98);puff=puff||0;const n=lite(k)?2:4;
  const line=(a,m)=>{const o=[];for(let j=0;j<=n;j++)o.push(-a+r-r*Math.tan((n-j)/n*PI/4));for(let j=1;j<=m;j++)o.push(-a+r+(2*a-2*r)*j/m);for(let j=1;j<=n;j++)o.push(a-r+r*Math.tan(j/n*PI/4));return o;};
  const X=line(w/2,nx||(puff?5:1)),Y=line(h/2,ny||(puff?5:1)),pos=[],idx=[],c=X.length;
  Y.forEach(y=>X.forEach(x=>{const cx=clamp(x,r-w/2,w/2-r),cy=clamp(y,r-h/2,h/2-r),dx=x-cx,dy=y-cy,far=Math.max(Math.abs(dx),Math.abs(dy)),l=Math.hypot(dx,dy)||1;
    const u=x/w*2,v=y/h*2;pos.push(cx+dx/l*far,cy+dy/l*far,d*rim(r-far,r)+puff*(1-u*u*u*u)*(1-v*v*v*v));}));
  for(let j=0;j<Y.length-1;j++)for(let i=0;i<c-1;i++){const a=j*c+i;idx.push(a,a+1,a+c+1,a,a+c+1,a+c);}
  return k.smooth(geometry(pos,idx));}
/* a filled pillow standing on its lower edge in the x-y plane. o: flange (a flat border), chop (a dent in the top edge), slump (fuller below), flat (lies on its back: how round that side stays), over (how far its rim hangs below that), seed */
function pillow(k,w,h,t,o){o=o||{};const n=o.n||(lite(k)?9:12),f=o.flange||0,s=o.seed||1,L=[],pos=[],uv=[],idx=[];
  if(f)L.push(-1.002,-1.001);for(let i=0;i<=n;i++)L.push(Math.sin((i/n-.5)*PI*.96)/Math.sin(PI*.48));if(f)L.push(1.001,1.002);
  const c=L.length,out=q=>f&&Math.abs(q)>1?Math.sign(q)*f*(Math.abs(q)>1.0015?1:.8):0,last=q=>Math.abs(q)>1.0015;
  [1,-1].forEach(side=>L.forEach(v0=>L.forEach(u0=>{const u=clamp(u0,-1,1),v=clamp(v0,-1,1),a=Math.abs(u),b=Math.abs(v);
    const full=Math.pow((1-Math.pow(a,2.2))*(1-Math.pow(b,2.2)),o.flat?.45:.56);
    let x=u*w/2*(1-.05*(1-v*v)*u*u)+out(u0),y=v*h/2*(1-.06*(1-u*u)*v*v)+out(v0);
    // short creases run in from the corners, and the filling is never quite even
    const near=Math.exp(-2.6*Math.hypot(1-a,1-b)),fan=Math.sin(Math.atan2(1-b+.02,1-a+.02)*8+s*2+side)*near*.02,lump=noise(u*1.6+s*3.1,v*1.6+side*7,s)*.016;
    let z=side*(t/2*full*(1-(o.slump||0)*v)+(fan+lump)*Math.min(1,full*1.6));if(o.flat){if(side<0)z*=o.flat;z-=t*.5*(1-full)*(o.flat+(o.over||0));}   // lying: the rim hangs down round what is under it
    if(o.chop)y-=o.chop*h*Math.exp(-u*u/.09)*ease((v+.15)/1.15);else y-=(o.droop==null?.05:o.droop)*h*Math.pow(a,4)*ease(v);   // upper corners sag
    pos.push(x,y+h/2+f,z+(f&&!last(u0)&&!last(v0)?side*.0028:0));uv.push((x+s*.37)/SPAN,(y+side*.31+s*.21)/SPAN);})));
  [0,1].forEach(q=>{const b0=q*c*c;for(let j=0;j<c-1;j++)for(let i=0;i<c-1;i++){const a=b0+j*c+i,b=a+1,d=a+c,e=d+1;if(q)idx.push(a,e,b,a,d,e);else idx.push(a,b,e,a,e,d);}});
  return k.smooth(geometry(pos,idx,uv));}

/* ---------- bedding ---------- */
/* returns place(s,t,lift) -> [x,y,z]: s runs across the bed and t along it, in metres on the flat cloth, lift is the height above the mattress.
   o: a half the mattress's width, foot its end, top, side and front how much cloth goes over those edges, fold how deep the hanging folds are, rest the height of a ledge the hem lies on, seed */
function drape(o){const r=.06,A=o.a-r,Z=o.foot-r,turn=r*PI/2,round=.42*PI/2,mid=Z+round+A;
  return (s,t,lift)=>{const dx=Math.max(0,Math.abs(s)-A),dz=Math.max(0,t-Z);let d=Math.hypot(dx,dz);if(!d)return [s,o.top+lift,t];
    const nx=(s<0?-1:1)*dx/d,nz=dz/d,phi=Math.atan2(dz,dx),sq=Math.sin(2*phi);
    // at a corner the cloth is longer than at the sides: most of that is taken up by the folds
    d*=mix(o.side,o.front,ease(phi/(PI/2)))*(1+.16*sq)/Math.min(o.side/Math.max(.001,Math.cos(phi)),o.front/Math.max(.001,Math.sin(phi)));
    const th=Math.min(PI/2,d/r),fall=Math.max(0,d-turn),q0=dz?Z+phi*.42+(dx?0:A-Math.abs(s)):t,q=s<0?2*mid-q0:q0;
    const wave=.5+.5*Math.sin(q*20+2.6*noise(q*2.1,.5,o.seed)),deep=.45+.55*noise(q*1.7,3.5,o.seed+4),hang=ease(fall/.17);
    const thin=lift*(1-.3*hang),out=(r+thin)*Math.sin(th)+hang*(o.fold*wave*deep+(o.fold*.9)*Math.pow(sq,2)*(.5+.5*Math.cos(phi*8))+.01);
    return [clamp(s,-A,A)+nx*out,Math.max(o.rest||-1,o.top-r+(r+thin)*Math.cos(th)-fall-hang*.012*wave),Math.min(t,Z)+nz*out];};}
// a thread of fringe: three thin sides from a to b
function strand(a,b,r){const pos=[],nor=[],idx=[];for(let i=0;i<3;i++){const q=i/3*PI*2,x=Math.cos(q),z=Math.sin(q);pos.push(a[0]+x*r,a[1],a[2]+z*r,b[0]+x*r*.7,b[1],b[2]+z*r*.7);nor.push(x,0,z,x,0,z);const n=(i+1)%3;idx.push(i*2,n*2,i*2+1,n*2,n*2+1,i*2+1);}
  const g=geometry(pos,idx);g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));return g;}
// points from a to b, closer together at both ends so that a rounded rim comes out round
function steps(a,b,step){const R=[0,.006,.018,.04],out=R.map(r=>a+r),n=Math.max(1,Math.round((b-a-.08)/step));for(let i=1;i<n;i++)out.push(a+.04+(b-a-.08)*i/n);return out.concat(R.slice().reverse().map(r=>b-r));}
/* one layer of cloth. q: s:[from,to], t:[from,to], lo(s,t) the lift of its underside, up(s,t,r) the lift of its top where r goes 0..1 in from the rim,
   warp(s,t) -> [s,t] for a crooked edge, skirt how far in the underside is drawn, only how far in the top is (when another layer covers it) */
function layer(k,place,q){const S=steps(q.s[0],q.s[1],q.step),U=steps(q.t[0],q.t[1],q.step),n=S.length,pos=[],uv=[],idx=[],E=[];
  const edge=(s,t)=>Math.min(s-q.s[0],q.s[1]-s,t-q.t[0],q.t[1]-t);
  [1,0].forEach(top=>U.forEach(t=>S.forEach(s=>{const [a,b]=q.warp?q.warp(s,t):[s,t],e=edge(s,t);if(top)E.push(e);
    const p=place(a,b,top?q.up(a,b,rim(e,q.rim||.04)):q.lo(a,b));pos.push(p[0],p[1],p[2]);uv.push((a+(q.shift||0))/SPAN,(b+(q.shift||0)*.7)/SPAN);})));
  const N=n*U.length;for(let j=0;j<U.length-1;j++)for(let i=0;i<n-1;i++){const a=j*n+i,b=a+1,c=a+n,d=c+1,e=Math.min(E[a],E[b],E[c],E[d]);if(!q.only||e<q.only)idx.push(a,c,b,b,c,d);
    if(e<(q.skirt||.06))idx.push(a+N,b+N,c+N,b+N,d+N,c+N);}   // the underside is only seen near the edges
  return k.smooth(geometry(pos,idx,uv));}
/* mattress, duvet and whatever lies on them. o, besides what drape() takes: head (where the mattress starts), thick (the mattress), from (where the duvet starts),
   duvet: material, puff its thickness, lumps, sheet: material of the turned-down part, down its length, blanket {m, at, wide, over, skew, fringe, under} */
function bedding(k,B,o){const place=drape(o),step=o.step||(lite(k)?.06:.036),S=o.a-.06+o.side,F=o.foot-.06+o.front,H=o.puff,lump=o.lumps||1,sd=o.seed;
  B.put(linen(k,'white'),laid(k.box(o.a*2-.024,o.thick-.008,o.foot-o.head-.012,.029)),0,o.top-.008-(o.thick-.008)/2,(o.foot+o.head)/2-.006);
  // soft hills, plus a few long creases where the filling has parted
  const nap=(s,t)=>{const w=noise(s*1.7+9,t*1.7,sd+1)*.45,c1=1-Math.abs(noise(s*1.5+t*.9+w,t*2.6-s*1.1+w,sd+2)),c2=1-Math.abs(noise(s*2.7-t*1.3,t*1.6+s*1.9+w,sd+3));
    const flat=1-.55*ease((Math.abs(s)-o.a+.04)/.1);return lump*flat*(.015*noise(s*3.1,t*3.3,sd)+.008*noise(s*7,t*6.4,sd+5)-.022*Math.pow(c1,7)-.015*Math.pow(c2,8));};
  const hem=s=>rim(S-Math.abs(s),.05),duvet=(s,t)=>hem(s)*(H+nap(s,t));
  B.put(o.duvet,layer(k,place,{s:[-S,S],t:[o.from,F],step,shift:sd*.13,rim:.05,lo:()=>0,up:(s,t,r)=>r*(H+nap(s,t))}),0,0,0);
  if(o.sheet){const t0=o.from-.022,t1=o.from+o.down;   // the end is folded back over itself: a fat rounded roll, then a thinner layer on top
    B.put(o.sheet,layer(k,place,{s:[-S-.004,S+.004],t:[t0,t1],step,shift:sd*.13+.4,rim:.045,warp:(s,t)=>[s,t+(t-t0)/o.down*(.016*noise(s*2.3,1,sd+7)+(o.askew||0)*s)],
      lo:(s,t)=>duvet(clamp(s,.004-S,S-.004),t)*rim(t-t0,.045),up:(s,t,r)=>duvet(clamp(s,.004-S,S-.004),t)*rim(t-t0,.045)+r*(H*.55+.4*nap(s+3,t))}),0,0,0);}
  const b=o.blanket;if(b)(b.under?[1,0]:[0]).forEach(deep=>{   // folded double: the lower fold peeps out from under the upper one
    const from=b.from==null?-b.over:b.from,w=b.wide/2+deep*.016,lift=deep?.002:b.under?.014:.002,th=b.thick||.016;
    const warp=(s,t)=>[s,t+(b.skew||0)*s+.02*noise(s*1.7,t*.8+deep,sd+11)+deep*.01],lo=(s,t)=>duvet(s,t)*(t>F-.06?rim(F-t,.06):1)+lift,s0=from-deep*.012,s1=b.over+deep*.012;
    B.put(b.m,layer(k,place,{s:[s0,s1],t:[b.at-w,b.at+w],step:step*1.45,rim:.022,skirt:deep?.075:.03,only:deep?.07:0,warp,lo,up:(s,t,r)=>lo(s,t)+r*(th+.007*noise(s*5+4,t*6,sd+12))}),0,0,0);
    if(b.fringe&&!deep){const n=Math.round(w*2/.03),l=[];for(const e of [-1,1]){const end=e<0?s0:s1;for(let i=0;i<=n;i++){const t=b.at-w+.008+(w*2-.016)*i/n,p=warp(end,t),j=(hash(i,e+2,sd)-.5)*.016;
        l.push([strand(place(p[0]-e*.004,p[1],lo(p[0],p[1])+.006),place(p[0]+e*(b.fringe+j*.6),p[1]+j,Math.max(.022,lo(p[0]+e*b.fringe,p[1])+.004)),.0045),0,0,0]);}}
      B.put(b.m,k.merge(l),0,0,0);}});
  return {place,duvet,S,F};}
// pillows lean on the headboard: z is the middle of the lower edge, tip how far it leans back
const lean=(k,B,m,w,h,t,x,y,z,tip,o)=>{o=o||{};B.put(m,pillow(k,w,h,t,o),x,y-.012,z,{rx:-tip,ry:o.ry||0,rz:o.rz||0});};

/* ---------- beds ---------- */
piece('bedLinen',{name:'Upholstered bed',cat:'beds',w:1.75,d:2.15,h:1.14,seat:{lie:true,at:[[-.4,.6,.3],[.4,.6,.3]],eye:[.38,.97,-.4],pit:.1},
build(k){const B=bin(k),main=k.mat('main','linen'),W=1.75;
  // headboard: a padded frame round six soft panels
  B.put(main,k.box(W,1.08,.07,.02),0,.6,-1.035);
  const pw=(W-.1)/3,ph=.355;for(let i=0;i<3;i++)for(let j=0;j<2;j++)B.put(main,pad(k,pw-.006,ph-.006,.028,.028,.016),(i-1)*pw,1.09-ph*(j+.5),-1.0);
  B.pair(main,()=>k.box(.052,1.08,.1,.02),W/2-.026,.6,-1.02);B.put(main,k.box(W,.052,.1,.02),0,1.114,-1.02);
  // divan base on short feet
  B.put(main,k.box(1.56,.25,1.97,.022),0,.185,.015);
  B.put(k.mat('dark','matte'),k.box(1.5,.05,1.9,.004),0,.05,.0);
  [[-1,-.88],[1,-.88],[-1,.92],[1,.92]].forEach(p=>B.put(k.mat('wood2','wood'),k.cyl(.02,.027,.07,16),p[0]*.7,.035,p[1]));
  bedding(k,B,{a:.765,head:-.975,foot:.97,top:.53,thick:.23,side:.335,front:.33,fold:.042,step:lite(k)?.06:.041,seed:3,from:-.45,puff:.05,duvet:linen(k,'soft'),sheet:linen(k,'white'),down:.3,
    blanket:{m:k.mat('accent2','knit'),at:.5,wide:.46,over:1.02,skew:.05,fringe:.05,under:true}});
  const y=.53,white=linen(k,'white'),soft=linen(k,'soft');
  lean(k,B,white,.7,.48,.21,-.375,y,-.8,.3,{seed:2,slump:.12,rz:.02});lean(k,B,white,.7,.48,.21,.38,y,-.8,.31,{seed:5,slump:.12,rz:-.03});
  lean(k,B,soft,.6,.41,.2,-.36,y,-.635,.38,{seed:8,slump:.14,flange:.028,ry:.06});lean(k,B,soft,.6,.41,.2,.35,y,-.635,.39,{seed:11,slump:.14,flange:.028,ry:-.05});
  lean(k,B,k.mat('accent','velvet'),.52,.3,.17,.03,y,-.505,.46,{seed:14,slump:.1,rz:.03});
  B.done();}});

piece('bedChannel',{name:'Channel bed',cat:'beds',w:1.85,d:2.15,h:1.32,seat:{lie:true,at:[[-.4,.62,.3],[.4,.62,.3]],eye:[.38,1,-.4],pit:.1},
build(k){const B=bin(k),main=k.mat('main','velvet'),W=1.85,n=13,cw=W/n;
  // the channels rise toward the middle, each with its own round top
  const tall=i=>{const x=(i-(n-1)/2)/((n-1)/2);return .98+.34*Math.cos(x*PI/2*.86);},back=new T.Shape();back.moveTo(-W/2+.006,.05);
  for(let i=0;i<n;i++){const x0=-W/2+i*cw+(i?0:.006),x1=-W/2+(i+1)*cw-(i<n-1?0:.006),r=(x1-x0)/2,h=tall(i)-.006;back.lineTo(x0,h-r);back.absarc((x0+x1)/2,h-r,r,PI,0,true);
    B.put(main,pad(k,cw-.002,h+.006-.05,.062,cw*.46,.006,1,6),-W/2+(i+.5)*cw,(h+.006+.05)/2,-1.025);}
  back.lineTo(W/2-.006,.05);B.put(main,k.extrude(back,.05,0,6),0,0,-1.05);
  // a deep rail runs round the mattress
  B.pair(main,()=>k.box(.095,.25,2.06,.0299),.855,.21,.04);B.put(main,k.box(1.8,.25,.095,.0299),0,.21,1.0225);
  B.put(main,k.box(1.63,.06,1.96,.004),0,.275,.0);
  B.pair(k.mat('metal','brass'),()=>k.cyl(.018,.024,.09,18),.8,.045,.98);B.pair(k.mat('metal','brass'),()=>k.cyl(.018,.024,.09,18),.8,.045,-.95);
  bedding(k,B,{a:.785,head:-.965,foot:.95,top:.56,thick:.26,side:.275,front:.265,fold:.036,seed:21,from:-.42,puff:.055,duvet:linen(k,'soft'),sheet:linen(k,'white'),down:.36,
    blanket:{m:k.mat('accent','boucle'),at:.62,wide:.4,over:.99,skew:-.07}});
  const y=.56,white=linen(k,'white');
  lean(k,B,white,.72,.49,.22,-.385,y,-.785,.28,{seed:3,slump:.12,rz:-.02});lean(k,B,white,.72,.49,.22,.385,y,-.785,.29,{seed:6,slump:.12,rz:.025});
  lean(k,B,main,.52,.5,.2,-.33,y,-.615,.36,{seed:9,slump:.1,ry:.08,chop:.07});lean(k,B,main,.52,.5,.2,.33,y,-.615,.36,{seed:12,slump:.1,ry:-.07,chop:.06});
  lean(k,B,k.mat('accent2','velvet'),.58,.28,.17,-.02,y,-.475,.46,{seed:15,slump:.1,rz:-.025});
  B.done();}});

piece('bedWood',{name:'Timber bed',cat:'beds',w:1.75,d:2.15,h:1.06,seat:{lie:true,at:[[-.4,.6,.3],[.4,.6,.3]],eye:[.38,.98,-.4],pit:.1},
build(k){const B=bin(k),wood=k.mat('wood','wood'),W=1.75;
  // headboard: turned posts, a bowed top rail and three panels of cane
  B.pair(wood,()=>k.rod([0,0,0],[0,1.03,0],.019,.026,18),W/2-.03,0,-1.035);
  B.pair(wood,()=>k.ball(.026,16),W/2-.03,1.03,-1.035);
  const top=new T.Shape();top.moveTo(-.83,.955);top.lineTo(.83,.955);top.lineTo(.83,.99);top.quadraticCurveTo(0,1.09,-.83,.99);top.closePath();B.put(wood,k.extrude(top,.034,.008,28),0,0,-1.035);
  B.put(wood,k.box(1.66,.05,.03,.01),0,.5,-1.035);
  [-.277,.277].forEach(x=>B.put(wood,k.box(.04,.46,.028,.009),x,.735,-1.035));
  B.pair(wood,()=>k.box(.035,.46,.028,.009),.812,.735,-1.035);
  [-1,0,1].forEach(i=>B.put(k.mat('cane','cane'),k.box(i?.51:.52,.46,.008,0),i*.546,.735,-1.035));
  // the frame, with tapered legs that lean outward
  B.pair(wood,()=>k.box(.032,.13,2.02,.01),.772,.285,.0);B.put(wood,k.box(1.576,.13,.032,.01),0,.285,1.0);B.put(wood,k.box(1.68,.11,.03,.008),0,.285,-1.03);
  B.put(k.mat('wood2','matte'),k.box(1.5,.02,1.96,0),0,.33,0);
  B.pair(wood,()=>k.rod([0,.25,0],[.035,0,.03],.026,.014,18),.73,0,.95);B.pair(wood,()=>k.rod([0,.25,0],[.035,0,0],.026,.014,18),.73,0,-.1);
  bedding(k,B,{a:.775,head:-1.005,foot:.99,top:.55,thick:.21,side:.26,front:.255,fold:.034,seed:41,from:-.46,puff:.045,duvet:linen(k,'main'),sheet:linen(k,'white'),down:.27,
    blanket:{m:k.mat('soft','boucle'),at:.56,wide:.5,over:.97,skew:.03,fringe:.045,under:true}});
  const y=.55,white=linen(k,'white');
  lean(k,B,white,.7,.47,.21,-.375,y,-.83,.34,{seed:4,slump:.13,rz:.03});lean(k,B,white,.7,.47,.21,.375,y,-.83,.32,{seed:7,slump:.13,rz:-.015});
  lean(k,B,linen(k,'main'),.62,.4,.2,-.36,y,-.665,.41,{seed:10,slump:.14,flange:.025,ry:.05});lean(k,B,linen(k,'main'),.62,.4,.2,.36,y,-.665,.4,{seed:13,slump:.14,flange:.025,ry:-.07});
  lean(k,B,k.mat('accent','boucle'),.43,.41,.19,.05,y,-.525,.44,{seed:16,slump:.1,chop:.08,rz:-.04});
  B.done();}});

piece('bedLow',{name:'Low platform bed',cat:'beds',tint:'soft',w:1.95,d:2.15,h:.82,seat:{lie:true,at:[[-.4,.5,.3],[.4,.5,.3]],eye:[.38,.92,-.4],pit:.1},
build(k){const B=bin(k),wood=k.mat('wood','wood'),W=1.95;
  // three long boards make the deck; a set-back plinth lets it float
  B.put(k.mat('dark','matte'),k.box(1.6,.14,1.75,.004),0,.07,0);
  B.pair(wood,()=>k.box(.225,.06,2.12,.012),W/2-.1125,.17,.015);B.put(wood,k.box(1.494,.06,2.12,.006),0,.17,.015);
  // headboard: two wide planks on battens, leaning back a little
  [.36,.655].forEach(y=>B.put(wood,k.box(W,.285,.036,.012),0,y,-1.022-(y-.36)*.06,{rx:-.06}));
  B.pair(k.mat('wood2','wood'),()=>k.box(.07,.6,.026,.004),.62,.5,-1.055,{rx:-.03});
  const plain=linen(k,'soft'),white=linen(k,'white');
  bedding(k,B,{a:.785,head:-.985,foot:.985,top:.43,thick:.23,side:.268,front:.26,fold:.036,rest:.204,seed:63,from:-.37,puff:.055,lumps:1.35,duvet:plain,sheet:plain,down:.42,askew:.05,
    blanket:{m:k.mat('main','knit'),from:-.12,over:.95,at:.52,wide:.62,skew:.3,fringe:.035}});
  const y=.43;
  // the ledge is wide enough for a book and a cup
  const t=pile(k,B,.885,.2,-.42,[[1,.02,.19,.125,.04],[4,.018,.17,.115,-.07]],{ry:PI/2,label:false});cup(k,B,k.mat('clay','matte'),.885,t,-.42);
  // two sleeping pillows lie one on the other on each side
  [[-1,2],[1,5]].forEach(p=>{const x=p[0]*.385;B.put(white,pillow(k,.7,.48,.2,{seed:p[1],flat:.4,droop:0}),x,y+.035,-.475,{rx:-PI/2,ry:p[0]*.03});
    B.put(plain,pillow(k,.7,.48,.21,{seed:p[1]+9,flat:.5,over:.55,droop:.03}),x+p[0]*.014,y+.17,-.51,{rx:-PI/2+.22,ry:-p[0]*.05});});
  B.done();}});

/* ---------- things that stand on furniture ---------- */
const dice=s=>{let q=(s*48271+11)%2147483647;return ()=>(q=q*16807%2147483647)/2147483647;};
// a band bent round the back of a book: cover (whole) or a label on the spine
function binding(w,d,h,back,grow){const b=Math.min(.007,w*.3),p=[],pos=[],nor=[],idx=[];w+=grow*2;
  if(back)p.push([-w/2,-d/2,-1,0],[-w/2,d/2-b,-1,0]);for(let i=0;i<=5;i++){const a=(i/5-.5)*PI;p.push([Math.sin(a)*w/2,d/2-b+grow+Math.cos(a)*b,Math.sin(a),Math.cos(a)]);}if(back)p.push([w/2,d/2-b,1,0],[w/2,-d/2,1,0]);
  p.forEach(q=>{pos.push(q[0],-h/2,q[1],q[0],h/2,q[1]);nor.push(q[2],0,q[3],q[2],0,q[3]);});for(let i=0;i<p.length-1;i++){const a=i*2;idx.push(a,a+2,a+1,a+1,a+2,a+3);}
  const g=geometry(pos,idx);g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));return g;}
// a book: w thick, h tall, d deep, spine toward +z. o.rz=PI/2 lays it down
function book(k,B,m,w,h,d,x,y,z,o,label){o=o||{};B.put(m,binding(w,d,h,true,0),x,y,z,o);B.put(k.mat('paper','matte'),new T.BoxGeometry(w-.004,h-.006,d-.01),x,y,z,o);
  if(label!=null){const c=Math.cos(o.rz||0),s=Math.sin(o.rz||0);[label].concat(label>.12?[label-.05]:[]).forEach((q,i)=>B.put(k.mat(i?'brass':'paper',i?'brass':'matte'),binding(w,d,i?.0022:.012,false,.0005),x-s*q*(o.flip||1),y+c*q,z,o));}}
const covers=k=>['main','accent','soft','accent2','dark','white','wood2','main','accent','dark','accent2'].map(r=>k.mat(r,'paint'));
// a row of books from x0 to x1 with their spines at z; they come in sets of the same height, and the last ones may lean
function row(k,B,x0,x1,y,z,h,seed,o){o=o||{};const r=dice(seed),C=covers(k);let x=x0,m,bh,bw,bd,left=0,lb;
  while(x<x1-.012){if(!left){left=1+Math.floor(r()*r()*4.4);const was=m;do m=C[Math.floor(r()*C.length)];while(m===was);bh=h*(.68+r()*.3);bw=.014+r()*r()*.034;bd=(o.d||.2)*(.72+r()*.28);lb=r()<.42?bh*(.32-r()*.14):null;}left--;
    const w=Math.min(bw*(left?1:.85+r()*.3),x1-x);if(w<.008)break;const last=o.lean&&x+w+.05>x1;
    if(last){const a=Math.min(.2,.045/bh);book(k,B,m,w,bh,bd,x+w/2+Math.sin(a)*bh/2,y+Math.cos(a)*bh/2+w/2*Math.sin(a),z-bd/2,{rz:a},lb);break;}
    book(k,B,m,w-.0008,bh,bd,x+w/2,y+bh/2,z-bd/2-r()*.006,null,lb);x+=w;}}
// a pile of books lying down; returns the height of its top
function pile(k,B,x,y,z,list,o){o=o||{};const C=covers(k);list.forEach((q,i)=>{const [c,t,l,d,turn]=q;book(k,B,C[c],t,l,d,x+(i%2?.004:-.003),y+t/2,z,{rz:PI/2,ry:(o.ry||0)+(turn||0)},o.label===false?null:l*.18);y+=t;});return y;}
// a small pointed leaf along +x, for sprigs of many
function leaflet(l,w){const pos=[],uv=[],idx=[],W=[0,.8,1,.62,0];W.forEach((q,i)=>{const t=i/4;[-1,0,1].forEach(s=>{pos.push(l*t,-l*.16*t*t+Math.abs(s)*w*.12*q,s*w/2*q);uv.push(t,.5+s/2);});});
  for(let i=0;i<4;i++)for(let j=0;j<2;j++){const a=i*3+j,b=a+3;idx.push(a,a+1,b,b,a+1,b+1);}const g=geometry(pos,idx,uv);g.computeVertexNormals();return g;}
// cut branches: o.n stems, o.h tall, o.wide how far they spread, o.leaf [length,width], o.m the leaves' material, o.per leaves on each stem
function sprig(k,B,x,y,z,o){const r=dice(o.seed||1),leaf=leaflet(o.leaf[0],o.leaf[1]);
  for(let i=0;i<o.n;i++){const a=(o.turn||0)+i/o.n*PI*2+r()*.7,far=o.wide*(.35+.65*r()),h=o.h*(.74+.26*r()),at=t=>[x+Math.cos(a)*far*t*t,y+h*t-(o.nod||0)*h*t*t*t,z+Math.sin(a)*far*t*t*(o.shallow||1)];
    B.put(k.mat('wood2','matte'),k.tube([0,.25,.5,.75,1].map(at),.0017,{seg:7,sides:4}),0,0,0);
    for(let j=0;j<o.per;j++){const t=.3+.7*(j+1)/o.per,p=at(Math.min(1,t)),end=j===o.per-1,s=(.65+.45*r())*(end?.8:1.1-.35*t);B.put(o.m,leaf,p[0],p[1],p[2],{uv:false,ry:end?-a:-a+(j%2?1:-1)*(1.1+r()*.5),rz:.35+r()*.5,s});}}}
// a turned vase or bowl: profile in metres, open at the top
const pot=(k,B,m,prof,x,y,z,seg)=>B.put(m,k.lathe(curve(prof),seg||26),x,y,z);
// a smooth line through a few profile points
function curve(p,n){const c=new T.CatmullRomCurve3(p.map(q=>new T.Vector3(q[0],q[1],0)),false,'centripetal');return c.getPoints(n||Math.round(p.length*2.6)).map(v=>[v.x,v.y]);}
/* table lamps: every shade is k.glow, which lights up in the evening */
// a shade like a slightly tapered drum, with a hem at both ends
function shade(k,B,x,y,z,r0,r1,h){B.put(k.glow,k.lathe([[r0,0],[r1,h]],40),x,y,z);const hem=r=>k.lathe([[r-.001,0],[r+.0014,0],[r+.0014,.0045],[r-.001,.0045]],36);B.put(k.mat('soft','paint'),hem(r0),x,y-.001,z);B.put(k.mat('soft','paint'),hem(r1),x,y+h-.0035,z);
  B.put(k.mat('brass','brass'),k.rod([-r1,0,0],[r1,0,0],.0014,.0014,5),x,y+h-.012,z);}
function drumLamp(k,B,m,x,y,z,prof,r0,r1,h){pot(k,B,m,prof,x,y,z,30);const t=y+prof[prof.length-1][1];B.put(k.mat('brass','brass'),k.cyl(.008,.008,.05,12),x,t+.02,z);B.put(k.mat('brass','brass'),k.cyl(.014,.012,.012,16),x,t+.004,z);shade(k,B,x,t+.03,z,r0,r1,h);
  B.put(k.mat('brass','brass'),k.ball(.007,10),x,t+.03+h+.002,z);}
const cup=(k,B,m,x,y,z)=>{pot(k,B,m,[[0,0],[.026,.002],[.034,.02],[.036,.075],[.0345,.075],[.032,.02],[0,.012]],x,y,z,22);B.put(m,k.torus(.02,.0042,14,PI*1.1),x+.034,y+.042,z,{rz:-PI*.55});};

/* ---------- bedside ---------- */
piece('sideRound',{name:'Round nightstand',cat:'bedside',w:.45,d:.45,h:.87,
build(k){const B=bin(k),R=.212,main=k.mat('main','lacquer'),brass=k.mat('metal','brass');
  // a fluted drum: the wall is one sheet bent into 44 hollows
  const n=44;B.put(main,k.cloth((u,v)=>{const a=u*PI*2,r=R-.006*Math.pow(Math.abs(Math.cos(u*n*PI)),4);return [Math.sin(a)*r,.075+(1-v)*.405,Math.cos(a)*r];},n*(lite(k)?4:6),1),0,0,0);
  B.put(k.mat('dark','matte'),k.cyl(.17,.17,.05,36),0,.03,0);B.put(brass,k.drum(.216,.014,.004,48),0,.07,0);B.put(brass,k.drum(.175,.012,.003,40),0,.006,0);
  B.put(k.mat('stone','marble'),k.drum(.225,.022,.007,56),0,.492,0);
  B.put(brass,k.ball(.01,14),.05,.34,R+.003);
  // mushroom lamp
  const y=.503,x=-.05,z=-.05;B.put(brass,k.drum(.058,.014,.005,36),x,y+.007,z);B.put(brass,k.cyl(.013,.01,.23,18),x,y+.125,z);
  B.put(k.glow,k.lathe(curve([[.122,.215],[.129,.222],[.127,.25],[.108,.3],[.07,.338],[.03,.352],[0,.354]],24),40),x,y,z);B.put(brass,k.drum(.03,.008,.003,20),x,y+.232,z);B.put(brass,k.ball(.007,10),x,y+.358,z);
  const t=pile(k,B,.075,y,.085,[[1,.022,.17,.115,-.25],[2,.016,.15,.105,-.05]],{ry:.35});
  pot(k,B,k.mat('accent2','ceramic'),[[0,0],[.022,.001],[.034,.016],[.036,.03],[.033,.03],[.03,.016],[0,.008]],.09,t,.08,20);
  B.done();}});

piece('sideWood',{name:'Timber nightstand',cat:'bedside',tint:'wood',w:.5,d:.4,h:.91,
build(k){const B=bin(k),wood=k.mat('wood','wood'),w=.5,d=.4;
  // the case is one wrapped board; a drawer above, an open shelf below
  const s=k.rounded(w,.3,.03);s.holes.push(k.rounded(w-.036,.264,.014));B.put(wood,k.extrude(s,d-.01,.003,8),0,.36,-.005);
  B.put(k.mat('wood2','wood'),k.box(w-.03,.27,.008,0),0,.36,-d/2+.016);B.put(wood,k.box(w-.036,.014,d-.03,.003),0,.352,-.004);
  B.put(wood,k.box(w-.044,.12,.018,.004),0,.424,d/2-.022);B.put(k.mat('metal','brass'),k.box(.12,.009,.012,.004),0,.44,d/2+-.004);
  B.pair(k.mat('metal','brass'),()=>k.cyl(.003,.003,.016,8),.05,.44,d/2-.01,{rx:PI/2});
  [[1,1],[1,-1],[-1,1],[-1,-1]].forEach(q=>B.put(wood,k.rod([q[0]*.19,.215,q[1]*.14],[q[0]*.225,0,q[1]*.175],.017,.0095,16),0,0,0));
  pile(k,B,-.05,.228,.03,[[4,.026,.24,.17,.02],[2,.02,.22,.16,-.04],[1,.018,.2,.15,.05]]);
  drumLamp(k,B,k.mat('accent','ceramic'),-.09,.51,-.03,[[0,0],[.05,0],[.056,.006],[.078,.05],[.082,.085],[.062,.13],[.026,.165],[.018,.19]],.135,.105,.17);
  const t=pile(k,B,.13,.51,.05,[[3,.02,.18,.12,.1]],{ry:-1.35,label:false});cup(k,B,k.mat('white','ceramic'),.13,t,.045);
  B.done();}});

piece('sideCube',{name:'Open nightstand',cat:'bedside',tint:'wood',w:.42,d:.38,h:.73,
build(k){const B=bin(k),wood=k.mat('wood','wood'),w=.42,h=.44,t=.02;
  const s=k.rounded(w,h,.022);s.holes.push(k.rounded(w-2*t,h-2*t,.006));B.put(wood,k.extrude(s,.374,.003,6),0,.03+h/2,0);
  B.put(k.mat('dark','matte'),k.box(w-.07,.03,.31,.002),0,.015,0);B.put(wood,k.box(w-2*t,h-2*t,.01,0),0,.03+h/2,-.177);
  B.put(wood,k.box(w-2*t,t*.9,.345,.003),0,.265,.008);
  row(k,B,-.186,.14,.05,.135,.2,27,{lean:true});
  pile(k,B,-.055,.275,.05,[[4,.03,.23,.17,0],[1,.022,.21,.16,.05],[5,.018,.2,.15,-.04]]);
  pot(k,B,k.mat('clay','matte'),[[0,0],[.03,0],[.044,.02],[.046,.05],[.03,.076],[.024,.084],[.027,.09]],.128,.275,.07,24);
  // globe lamp
  const y=.47;B.put(k.mat('stone','marble'),k.drum(.05,.03,.005,36),-.08,y+.015,-.04);B.put(k.mat('metal','brass'),k.cyl(.007,.007,.05,14),-.08,y+.05,-.04);B.put(k.mat('metal','brass'),k.lathe([[0,.07],[.03,.07],[.036,.084]],28),-.08,y,-.04);
  B.put(k.glow,k.ball(.092,32),-.08,y+.16,-.04);
  const p=pile(k,B,.09,y,.05,[[3,.018,.17,.12,.05],[1,.014,.15,.105,-.06]],{ry:1.25,label:false});cup(k,B,k.mat('white','ceramic'),.09,p,.05);
  B.done();}});

/* ---------- storage ---------- */
// a case with a rounded outline, open at the front (its side edges get a strip of their own, so that the grain there runs upright): w,h,d outside, t thick, standing with its underside at y
function carcass(k,B,m,w,h,d,t,r,y,inside){const s=k.rounded(w,h,r);s.holes.push(k.rounded(w-2*t,h-2*t,Math.max(.002,r-t)));B.put(m,k.extrude(s,d,.003,8),0,y+h/2,0);[-1,1].forEach(e=>B.put(m,k.box(t-.003,h-2*r,.003,0),e*(w-t)/2,y+h/2,d/2-.0008));B.put(inside||m,k.box(w-t,h-t,.008,0),0,y+h/2,-d/2+.012);}
// four turned legs leaning outward from under a case: x,z where they meet it, y its underside
const legs=(k,B,m,x,z,y,out,r0,r1)=>[[1,1],[1,-1],[-1,1],[-1,-1]].forEach(q=>B.put(m,k.rod([q[0]*x,y,q[1]*z],[q[0]*(x+out),0,q[1]*(z+out*.5)],r0||.018,r1||.01,16),0,0,0));

piece('dresser',{name:'Chest of drawers',cat:'storage',w:1.4,d:.45,h:1.27,
build(k){const B=bin(k),wood=k.mat('wood','wood'),front=k.mat('main','lacquer'),brass=k.mat('metal','brass'),W=1.4,D=.45,y0=.16,H=.69;
  carcass(k,B,wood,W,H,D-.012,.024,.026,y0,k.mat('wood2','wood'));
  B.put(wood,k.box(.022,H-.05,D-.03,.002),0,y0+H/2,-.006);
  const rows=[[.031,.24],[.274,.21],[.487,.172]],cw=(W-.07)/2;
  rows.forEach(q=>[-1,1].forEach(s=>{const x=s*(cw/2+.0135),y=y0+q[0]+q[1]/2;B.put(front,k.box(cw-.006,q[1]-.004,.02,.004),x,y,D/2-.02);
    // a shallow raised field on each front
    B.put(front,pad(k,cw-.07,q[1]-.06,.004,.005,0),x,y,D/2-.0102);[-1,1].forEach(e=>{B.put(brass,k.lathe([[0,.024],[.011,.023],[.0145,.018],[.013,.012],[.006,.008],[.006,0]].reverse(),18),x+e*cw*.24,y,D/2-.006,{rx:PI/2});});}));
  legs(k,B,wood,.6,.155,y0+.004,.045,.022,.012);B.put(wood,k.box(1.24,.03,.02,.004),0,y0-.012,.15);
  // top: a vase of branches, a tray with small bottles, books under a bowl
  const y=y0+H,leaf=k.mat('leaf2','leaf');
  pot(k,B,k.mat('white','ceramic'),[[0,0],[.045,0],[.062,.02],[.085,.085],[.078,.14],[.045,.185],[.028,.21],[.027,.235],[.033,.245]],-.46,y,-.03);
  sprig(k,B,-.46,y+.16,-.03,{n:6,h:.24,wide:.2,leaf:[.055,.02],per:9,m:leaf,seed:4,shallow:.7});
  B.put(brass,k.lathe([[0,0],[.115,0],[.12,.004],[.121,.016],[.118,.016],[.116,.006],[0,.005]],40),.02,y,.03);
  pot(k,B,k.mat('accent2','gloss'),[[0,0],[.03,.001],[.033,.008],[.033,.055],[.026,.068],[.011,.074],[.01,.09]],-.03,y+.005,.01,24);B.put(brass,k.cyl(.012,.012,.024,16),-.03,y+.105,.01);
  B.put(k.mat('accent','gloss'),k.box(.045,.05,.03,.005),.055,y+.031,.03,{ry:.3});B.put(k.mat('dark','gloss'),k.box(.02,.02,.02,.003),.055,y+.066,.03,{ry:.3});B.put(k.mat('white','ceramic'),k.drum(.024,.026,.006,24),.015,y+.019,.085);
  const t=pile(k,B,.46,y,.01,[[1,.03,.28,.2,.03],[2,.024,.26,.19,-.05],[4,.02,.23,.17,.04]]);
  pot(k,B,k.mat('clay','matte'),[[0,.012],[.03,.004],[.035,.004],[.07,.03],[.095,.062],[.092,.064],[.066,.035],[0,.018]],.45,t-.004,.01,36);
  B.done();}});

piece('sideboard',{name:'Cane sideboard',cat:'storage',tint:'wood',w:1.6,d:.42,h:1.2,
build(k){const B=bin(k),wood=k.mat('wood','wood'),brass=k.mat('metal','brass'),W=1.6,D=.42,y0=.2,H=.55,t=.024;
  carcass(k,B,wood,W,H,D-.01,t,.045,y0,k.mat('wood2','wood'));
  const n=4,dw=(W-2*t-.008)/n,dh=H-2*t-.006,z=D/2-.024;
  for(let i=0;i<n;i++){const x=(i-(n-1)/2)*dw,y=y0+H/2,f=.036;
    const s=k.rounded(dw-.004,dh,i===0||i===n-1?.012:.004);s.holes.push(k.rounded(dw-.004-2*f,dh-2*f,.03));B.put(wood,k.extrude(s,.02,.002,3),x,y,z);
    B.put(k.mat('cane','cane'),new T.PlaneGeometry(dw-2*f+.01,dh-2*f+.012),x,y,z-.003);
    B.put(brass,k.box(.007,.1,.012,.003),x+(i%2?-1:1)*(dw/2-.02),y,z+.017);}
  B.put(wood,k.box(.018,dh,D-.05,.002),0,y0+H/2,-.012);
  // a light frame carries it
  legs(k,B,wood,.68,.14,y0+.005,.035,.02,.011);[-1,1].forEach(s=>B.put(wood,k.box(1.36,.026,.02,.005),0,y0-.012,s*.14));
  const y=y0+H;
  drumLamp(k,B,k.mat('main','ceramic'),-.56,y,-.02,[[0,0],[.052,0],[.058,.005],[.05,.02],[.075,.06],[.088,.1],[.075,.14],[.036,.165],[.05,.19],[.036,.215],[.016,.232]],.15,.115,.18);
  const p=pile(k,B,-.2,y,.02,[[0,.034,.3,.22,.02],[5,.026,.28,.2,-.04]]);B.put(k.mat('dark','ceramic'),k.torus(.052,.018,30),-.2,p+.07,.02,{ry:.45});
  pot(k,B,k.mat('accent','ceramic'),[[0,0],[.05,0],[.07,.03],[.088,.1],[.08,.16],[.04,.2],[.034,.225],[.043,.24]],.5,y,-.01);
  sprig(k,B,.5,y+.15,-.01,{n:7,h:.29,wide:.22,leaf:[.075,.032],per:8,m:k.mat('leaf','leaf'),seed:9,shallow:.6});
  pot(k,B,k.mat('accent2','ceramic'),[[0,.004],[.03,0],[.05,.02],[.062,.045],[.059,.046],[.046,.024],[0,.012]],.27,y,.05,28);
  B.done();}});

piece('bookcase',{name:'Bookcase',cat:'storage',tint:'wood',w:.95,d:.32,h:1.95,
build(k){const B=bin(k),wood=k.mat('wood','wood'),W=.95,D=.32,H=1.95,t=.024,y0=.06;
  carcass(k,B,wood,W,H-y0,D-.004,t,.006,y0,k.mat('soft','paint'));B.put(k.mat('dark','matte'),k.box(W-.05,y0,D-.06,.002),0,y0/2,-.01);
  const levels=[y0+t,.46,.83,1.19,1.54];levels.slice(1).forEach(y=>B.put(wood,k.box(W-2*t,.022,D-.02,.002),0,y-.011,.003));
  // the lowest space is closed by two doors
  [-1,1].forEach(s=>{const w=(W-2*t)/2-.003,x=s*(w/2+.0015);B.put(wood,k.box(w,.352,.018,.003),x,.267,D/2-.014);B.put(wood,pad(k,w-.09,.262,.005,.006,0),x,.267,D/2-.006);B.put(k.mat('metal','brass'),k.ball(.011,14),x-s*(w/2-.03),.31,D/2+.004);});
  B.put(wood,k.box(.018,.346,D-.03,.002),.11,1.018-.004,.0);B.put(wood,k.box(.018,.328,D-.03,.002),-.12,1.36-.002,.0);
  const a=-W/2+t+.004,b=W/2-t-.004,z=.115;
  // from the bottom up: books and boxes, then lighter things
  row(k,B,a,-.02,levels[1],z,.3,3);row(k,B,-.02,.13,levels[1],z,.27,14,{lean:true});
  const box=(m,x,y,w,h,ry)=>{B.put(m,k.box(w,h,.24,.005),x,y+h/2,-.005,{ry:ry||0});B.put(m,k.box(w+.008,.036,.248,.005),x,y+h-.014,-.005,{ry:ry||0});B.put(k.mat('metal','brass'),k.box(.056,.03,.003,.001),x,y+h*.45,.1165);B.put(k.mat('paper','matte'),new T.PlaneGeometry(.044,.019),x,y+h*.45,.1185);};
  box(k.mat('accent2','linen'),.315,levels[1],.225,.17);{const p=pile(k,B,.31,levels[1]+.176,.0,[[4,.022,.22,.17,.04],[5,.018,.2,.16,-.05]]);pot(k,B,k.mat('white','ceramic'),[[0,0],[.022,0],[.034,.02],[.03,.045],[.02,.052],[.022,.06]],.32,p,0,20);}
  row(k,B,.125,b,levels[2],z,.29,22);{const p=pile(k,B,-.32,levels[2],-.005,[[1,.036,.24,.19,.03],[2,.03,.23,.18,-.03],[0,.026,.21,.17,.05]]);B.put(k.mat('brass','brass'),k.ball(.036,24),-.33,p+.036,0);}
  pot(k,B,k.mat('accent','ceramic'),[[0,0],[.04,0],[.06,.03],[.078,.1],[.064,.165],[.03,.2],[.024,.23],[.03,.245]],-.05,levels[2],.0);
  row(k,B,a,-.135,levels[3],z,.28,31);
  frame(k,B,.05,levels[3],.0,.17,.225);pot(k,B,k.mat('clay','matte'),[[0,0],[.042,0],[.05,.012],[.062,.09],[.066,.1],[.058,.1],[.052,.088],[0,.082]],.3,levels[3],.02,30);
  sprig(k,B,.3,levels[3]+.085,.02,{n:9,h:.13,wide:.12,leaf:[.055,.026],per:5,m:k.mat('leaf','leaf'),seed:6,nod:.35,shallow:.7});
  row(k,B,.02,.3,levels[4],z,.28,44,{lean:true});box(k.mat('soft','linen'),-.29,levels[4],.25,.19);
  {const p=levels[4]+.194;pot(k,B,k.mat('dark','ceramic'),[[0,.008],[.03,0],[.07,.03],[.09,.06],[.087,.062],[.064,.035],[0,.014]],-.29,p,0,30);}
  B.put(k.mat('stone','marble'),k.torus(.045,.017,28),.375,levels[4]+.061,.01,{ry:-.4});
  B.done();}});
// a small picture leaning back in a frame, standing at y
function frame(k,B,x,y,z,w,h){const tip=.13,o={rx:-tip},s=k.rounded(w,h,.002);s.holes.push(k.rounded(w-.028,h-.028,.001));
  const m=k.pictureOf('shelf print',256,340,(g,W,H,c)=>{g.fillStyle='#f6f1e6';g.fillRect(0,0,W,H);g.save();g.beginPath();g.rect(34,40,W-68,H-80);g.clip();g.fillStyle=c('soft');g.fillRect(0,0,W,H);g.fillStyle=c('accent2');g.beginPath();g.arc(W*.62,H*.36,44,0,7);g.fill();
    [[.56,'main'],[.68,'accent'],[.8,'dark']].forEach((q,i)=>{g.fillStyle=c(q[1]);g.beginPath();g.moveTo(0,H*q[0]);g.bezierCurveTo(W*.3,H*(q[0]-.12+i*.05),W*.6,H*(q[0]+.1-i*.04),W,H*(q[0]-.04));g.lineTo(W,H);g.lineTo(0,H);g.fill();});g.restore();});
  B.put(k.mat('wood2','wood'),k.extrude(s,.016,.002,4),x,y+h/2*Math.cos(tip),z,o);B.put(m,new T.PlaneGeometry(w-.026,h-.026),x,y+h/2*Math.cos(tip),z,{rx:-tip,uv:false});
  B.put(k.mat('wood2','wood'),k.box(w-.01,h-.01,.004,0),x,y+h/2*Math.cos(tip),z-.005,o);}

// stems that climb over the rim of a pot and hang down: o.n how many, o.r the pot's radius, o.drop how far, o.leaf, o.m
function trail(k,B,x,y,z,o){const r=dice(o.seed||1),leaf=leaflet(o.leaf[0],o.leaf[1]);
  for(let i=0;i<o.n;i++){const a=(o.from||0)+(i+r()*.5)/o.n*(o.arc||PI*2),R=o.r*(1.05+.35*r()),L=o.drop*(.35+.65*r()),c=Math.cos(a),s=Math.sin(a);
    const at=t=>{const u=Math.min(1,t/.35),v=Math.max(0,(t-.35)/.65);return [x+c*(R*Math.sin(u*PI/2)+v*.02),y+.05*Math.sin(u*PI)*(1-v)-L*v*v*.4-L*v*.6,z+s*(R*Math.sin(u*PI/2)+v*.02)];};
    B.put(k.mat('leaf3','matte'),k.tube([0,.18,.35,.55,.78,1].map(at),.0016,{seg:9,sides:4}),0,0,0);
    const n=Math.max(4,Math.round(L/.035)+3);for(let j=0;j<n;j++){const t=.12+.88*(j+.6)/n,p=at(Math.min(1,t)),q=(.7+.4*r())*(1.1-.35*t);B.put(o.m,leaf,p[0],p[1],p[2],{uv:false,ry:-a+(j%2?1:-1)*(.5+r()*.7),rz:.35-t*1.3+r()*.3,s:q});}}}
// a woven basket with a rolled rim
function basket(k,B,x,y,z,w,h,d){B.put(k.mat('cane','wicker'),k.cloth((u,v)=>{const a=u*PI*2,q=1-.1*v,n=4,c=Math.cos(a),s=Math.sin(a),f=Math.pow(Math.pow(Math.abs(c),n)+Math.pow(Math.abs(s),n),-1/n);return [s*f*w/2*q,h*(1-v),c*f*d/2*q];},36,5),x,y,z);
  B.put(k.mat('cane','wicker'),k.tube(Array.from({length:24},(_,i)=>{const a=i/24*PI*2,c=Math.cos(a),s=Math.sin(a),f=Math.pow(c*c*c*c+s*s*s*s,-.25);return [s*f*w/2,h,c*f*d/2];}),.008,{closed:true,seg:48,sides:6}),x,y,z);
  B.put(k.mat('dark','matte'),k.box(w*.7,.004,d*.7,0),x,y+h*.55,z);}

piece('ladder',{name:'Ladder shelf',cat:'storage',tint:'wood',w:.62,d:.42,h:1.85,
build(k){const B=bin(k),wood=k.mat('wood','wood'),W=.62,back=-.195,front=y=>.195-.33*y/1.8,tilt=Math.atan(.33/1.8);
  B.pair(wood,()=>k.box(.022,1.85,.024,.005),W/2-.011,.925,back);
  B.pair(wood,()=>k.box(.022,1.845/Math.cos(tilt),.03,.006),W/2-.011,.924,front(.924)-.004,{rx:-tilt});
  B.put(k.mat('metal','brass'),k.rod([-W/2+.02,0,0],[W/2-.02,0,0],.006,.006,10),0,1.8,front(1.8)-.004);
  const Y=[.16,.52,.88,1.23,1.56],leaf=k.mat('leaf','leaf');
  Y.forEach(y=>{const f=front(y)-.012,d=f-back;B.put(k.mat('wood2','wood'),k.box(W-.046,.02,d,.004),0,y-.01,back+d/2);B.put(wood,k.box(W-.046,.03,.01,.003),0,y+.015,back+.0);
    B.pair(k.mat('metal','brass'),()=>k.cyl(.006,.006,.006,12),W/2+-.001,y-.01,f-.01,{rz:PI/2});});
  // bottom: a basket with a rolled throw
  basket(k,B,-.07,Y[0],-.02,.34,.17,.26);[-.05,.05].forEach((q,i)=>{const s=i?.05:.056;B.put(k.mat(i?'soft':'main','knit'),k.lathe([[0,-.125],[s*.8,-.125],[s,-.11],[s,.11],[s*.8,.125],[0,.125]],22),-.07,Y[0]+.165,-.02+q,{rz:PI/2});});
  row(k,B,.13,.275,Y[0],.12,.25,8,{d:.18});
  // books, lying and standing
  row(k,B,-.28,-.03,Y[1],.06,.27,19,{d:.18,lean:true});const p=pile(k,B,.14,Y[1],-.045,[[0,.03,.24,.18,.04],[2,.024,.22,.17,-.05],[4,.022,.2,.15,.02]]);
  pot(k,B,k.mat('accent2','ceramic'),[[0,0],[.024,0],[.042,.022],[.036,.048],[.024,.056],[.027,.064]],.14,p,-.045,22);
  pot(k,B,k.mat('white','ceramic'),[[0,0],[.045,0],[.08,.04],[.1,.1],[.084,.15],[.05,.17],[.034,.18],[.038,.196]],-.13,Y[2],-.075,30);
  row(k,B,.04,.27,Y[2],.01,.24,33,{d:.17});
  // a plant trailing over the edge
  pot(k,B,k.mat('clay','matte'),[[0,0],[.045,0],[.053,.012],[.064,.085],[.068,.092],[.06,.092],[.052,.08],[0,.075]],.13,Y[3],-.085,24);
  trail(k,B,.13,Y[3]+.085,-.085,{n:10,r:.075,drop:.36,leaf:[.05,.04],m:leaf,seed:3,from:-.35,arc:PI*1.15});sprig(k,B,.13,Y[3]+.08,-.085,{n:6,h:.09,wide:.06,leaf:[.05,.04],per:3,m:leaf,seed:5});
  pile(k,B,-.12,Y[3],-.09,[[3,.03,.21,.15,.03],[1,.022,.19,.14,-.06]]);B.put(k.mat('brass','brass'),k.ball(.026,20),-.14,Y[3]+.078,-.09);
  // top: a candle holder and a small box
  B.put(k.mat('accent','linen'),k.box(.17,.075,.12,.004),.12,Y[4]+.0375,-.115);B.put(k.mat('accent','linen'),k.box(.176,.024,.126,.004),.12,Y[4]+.078,-.115);
  pot(k,B,k.mat('metal','brass'),[[0,0],[.036,0],[.038,.004],[.01,.012],[.007,.05],[.009,.075],[.018,.08],[.018,.09]],-.1,Y[4],-.115,20);B.put(k.mat('soft','matte'),k.cyl(.0105,.009,.13,14),-.1,Y[4]+.15,-.115);
  B.done();}});

piece('console',{name:'Hall console',cat:'storage',tint:'wood',w:1.1,d:.32,h:1.32,
build(k){const B=bin(k),wood=k.mat('wood','wood'),brass=k.mat('metal','brass'),W=1.1,D=.32,H=.82;
  B.put(wood,k.extrude(k.rounded(W,D,.07),.024,.006,10),0,H-.012,0,{rx:-PI/2});
  B.put(k.mat('wood2','wood'),k.box(W-.12,.1,D-.075,.004),0,H-.076,0);[-1,1].forEach(s=>{B.put(wood,k.box((W-.15)/2-.004,.084,.016,.004),s*(W-.15)/4,H-.075,D/2-.04);B.put(brass,k.ball(.0105,14),s*(W-.15)/4,H-.075,D/2-.024);});
  [[1,1],[1,-1],[-1,1],[-1,-1]].forEach(q=>B.put(wood,k.rod([q[0]*.475,H-.02,q[1]*.118],[q[0]*.5,0,q[1]*.13],.0175,.0105,16),0,0,0));
  // a slatted shelf near the floor
  const y1=.2;[-1,1].forEach(s=>B.put(wood,k.box(.98,.022,.02,.004),0,y1,s*.115));for(let i=0;i<6;i++)B.put(wood,k.box(.96,.012,.026,.003),0,y1+.006,(i-2.5)*.0375);
  basket(k,B,-.24,y1+.014,0,.36,.2,.24);basket(k,B,.2,y1+.014,0,.3,.15,.22);
  B.put(k.mat('soft','knit'),pillow(k,.3,.2,.1,{seed:4,flat:.5,droop:0}),-.24,y1+.16,.1,{rx:-PI/2});
  // a leaning picture, branches, and somewhere to drop the keys
  framed(k,B,-.3,H,-.09,.3,.38);
  pot(k,B,k.mat('accent','ceramic'),[[0,0],[.045,0],[.05,.01],[.06,.09],[.052,.16],[.03,.2],[.026,.215],[.03,.225]],.36,H,-.01,30);
  sprig(k,B,.36,H+.15,-.01,{n:6,h:.35,wide:.15,leaf:[.058,.024],per:10,m:k.mat('leaf2','leaf'),seed:12,shallow:.55});
  pot(k,B,k.mat('white','ceramic'),[[0,.005],[.035,0],[.06,.012],[.088,.045],[.085,.047],[.056,.018],[0,.012]],.1,H,.03,30);
  B.put(brass,k.torus(.013,.0016,18),.1,H+.02,.035,{rx:PI/2-.3});[[.4,.03],[1.1,.02]].forEach(q=>B.put(brass,k.box(.05,.002,.012,0),.1+q[1],H+.022,.05,{ry:q[0],rz:.15}));
  pile(k,B,-.09,H,.06,[[1,.024,.2,.14,.04],[5,.02,.18,.13,-.05]],{ry:.06});
  B.done();}});
// a bigger leaning picture with a wide mount
function framed(k,B,x,y,z,w,h){const tip=.1,o={rx:-tip},s=k.rounded(w,h,.002);s.holes.push(k.rounded(w-.03,h-.03,.001));
  const m=k.pictureOf('console print',384,488,(g,W,H,c)=>{g.fillStyle='#f7f3ea';g.fillRect(0,0,W,H);const X=W/2,Y=H*.47;
    // a vase and three leaves, cut out of paper
    g.fillStyle=c('soft');g.fillRect(62,70,W-124,H-140);g.save();g.beginPath();g.rect(62,70,W-124,H-140);g.clip();g.fillStyle=c('accent2');g.beginPath();g.arc(X+52,Y-62,46,0,7);g.fill();
    g.strokeStyle=c('dark');g.lineWidth=3;[[-.5,.95],[.08,1.15],[.62,.8]].forEach((q,i)=>{const ex=X+q[0]*110,ey=Y+60-q[1]*150;g.beginPath();g.moveTo(X,Y+70);g.quadraticCurveTo(X+q[0]*20,Y-10,ex,ey);g.stroke();
      g.fillStyle=c(['accent','dark','accent'][i]);for(let j=0;j<5;j++){const t=.35+j*.15,px=X+(ex-X)*t*t,py=Y+70+(ey-Y-70)*t;[-1,1].forEach(e=>{g.save();g.translate(px,py);g.rotate(e*.9+q[0]*.7);g.beginPath();g.ellipse(0,-17,6.5,17,0,0,7);g.fill();g.restore();});}});
    g.fillStyle=c('main');g.beginPath();g.moveTo(X-22,Y+62);g.lineTo(X+22,Y+62);g.bezierCurveTo(X+20,Y+90,X+58,Y+96,X+50,Y+136);g.quadraticCurveTo(X+44,Y+170,X+24,Y+176);g.lineTo(X-24,Y+176);g.quadraticCurveTo(X-44,Y+170,X-50,Y+136);g.bezierCurveTo(X-58,Y+96,X-20,Y+90,X-22,Y+62);g.fill();g.restore();});
  B.put(k.mat('wood2','wood'),k.extrude(s,.02,.002,4),x,y+h/2*Math.cos(tip),z,o);B.put(m,new T.PlaneGeometry(w-.028,h-.028),x,y+h/2*Math.cos(tip),z,o);B.put(k.mat('wood2','wood'),k.box(w-.01,h-.01,.004,0),x,y+h/2*Math.cos(tip),z-.006,o);}

/* ---------- TVs: a 55 inch picture, 1.22 by 0.69 m ---------- */
// centred on x,y, its front at z
function screen(k,B,x,y,z){B.put(k.mat('black','powder'),k.box(1.232,.704,.022,.005),x,y,z-.0125);B.put(k.mat('black','powder'),k.box(.86,.42,.03,.01),x,y-.08,z-.036);
  B.put(k.screen,new T.PlaneGeometry(1.218,.688),x,y+.001,z,{uv:false});B.put(k.mat('metal','metal'),k.box(1.232,.005,.024,.001),x,y-.3525,z-.012);}
// a sheet of upright half-round slats, w by h, on the plane z=0
const reeds=(k,w,h,n)=>k.cloth((u,v)=>[(u-.5)*w,(.5-v)*h,.007*Math.pow(Math.abs(Math.sin(u*n*PI)),.6)],n*(lite(k)?4:6),1);
const soundbar=(k,B,x,y,z)=>{B.put(k.mat('dark','linen'),k.box(.82,.055,.075,.02),x,y+.032,z);B.put(k.mat('black','powder'),k.box(.76,.008,.06,.002),x,y+.004,z);};

piece('tvLow',{name:'TV on a low unit',cat:'tv',tint:'wood',screen:true,w:1.9,d:.42,h:1.19,
build(k){const B=bin(k),wood=k.mat('wood','wood'),W=1.9,D=.42,y0=.1,H=.32,t=.024,z=D/2-.022;
  carcass(k,B,wood,W,H,D-.01,t,.02,y0,k.mat('wood2','wood'));B.put(k.mat('dark','matte'),k.box(W-.2,y0,D-.12,.003),0,y0/2,-.01);
  // reeded sliding doors either side of an open bay
  const dw=.625,dh=H-2*t-.004;[-1,1].forEach(s=>{const x=s*(W/2-t-dw/2-.002);B.put(k.mat('wood2','wood'),k.box(dw,dh,.012,.001),x,y0+H/2,z-.006);B.put(wood,reeds(k,dw-.01,dh,30),x,y0+H/2,z+.0005,{upright:true});B.put(wood,k.box(.018,H-2*t,D-.04,.002),s*.303,y0+H/2,-.012);});
  B.put(wood,k.box(.588,.014,D-.06,.002),0,y0+H/2+.0,-.012);
  B.put(k.mat('black','powder'),k.box(.3,.05,.2,.006),-.06,y0+t+.026,.03);B.put(k.mat('black','powder'),k.box(.15,.035,.1,.008),.17,y0+t+.018,.06,{ry:-.3});
  pile(k,B,-.1,y0+H/2+.007,.03,[[1,.024,.26,.19,.03],[4,.02,.25,.18,-.03],[3,.022,.22,.17,.02]]);pile(k,B,.185,y0+H/2+.007,.04,[[5,.02,.16,.13,.1],[2,.022,.15,.12,0]]);
  const y=y0+H;screen(k,B,0,y+.055+.352,-.02);
  B.pair(k.mat('black','powder'),()=>k.rod([0,.07,-.035],[.03,.005,.1],.007,.006,8),.42,y,-.0);B.pair(k.mat('black','powder'),()=>k.rod([0,.07,-.035],[.03,.005,-.15],.007,.006,8),.42,y,-.0);
  soundbar(k,B,0,y,.125);
  pot(k,B,k.mat('accent','ceramic'),[[0,0],[.04,0],[.066,.03],[.08,.09],[.066,.145],[.034,.18],[.028,.2],[.034,.212]],-.79,y,.0,28);sprig(k,B,-.79,y+.14,0,{n:6,h:.3,wide:.12,leaf:[.062,.028],per:8,m:k.mat('leaf','leaf'),seed:21,shallow:.8});
  const p=pile(k,B,.79,y,.02,[[0,.032,.25,.19,.04],[1,.026,.23,.18,-.05]],{ry:.05});pot(k,B,k.mat('accent2','ceramic'),[[0,.004],[.03,0],[.05,.02],[.064,.05],[.061,.051],[.046,.024],[0,.012]],.79,p,.02,26);
  B.done();}});

piece('tvStand',{name:'TV on a rolling stand',cat:'tv',tint:'wood',screen:true,w:1.24,d:.55,h:1.5,solid:[[-.62,-.1,.62,.08],[-.42,-.275,.42,.275]],
build(k){const B=bin(k),metal=k.mat('dark','powder'),wood=k.mat('wood','wood');
  // a bent tube on four castors, two uprights, and a timber shelf between them
  const a=.4,b=.235,r=.09,ring=[];[[1,1],[-1,1],[-1,-1],[1,-1]].forEach((q,i)=>{for(let j=0;j<=3;j++){const t=(i+j/3)*PI/2;ring.push([q[0]*(a-r)+Math.cos(t)*r,.085,q[1]*(b-r)+Math.sin(t)*r]);}});
  B.put(metal,k.tube(ring,.014,{closed:true,seg:64,sides:10}),0,0,0);
  [[1,1],[-1,1],[1,-1],[-1,-1]].forEach((q,i)=>{const x=q[0]*.335,z=q[1]*.222;B.put(k.mat('metal','metal'),k.cyl(.006,.006,.05,10),x,.075,z);[-1,1].forEach(e=>B.put(k.mat('black','powder'),k.drum(.025,.011,.004,20),x+e*.009,.026,z+.004,{rz:PI/2,ry:0}));B.put(k.mat('metal','metal'),k.box(.03,.022,.03,.006),x,.046,z);});
  B.put(metal,k.box(.72,.022,.05,.006),0,.085,-.05);
  B.pair(metal,()=>k.cyl(.0145,.0145,1.17,16),.2,.67,-.05);B.pair(metal,()=>k.drum(.0145,.012,.004,16),.2,1.26,-.05);
  B.put(k.mat('black','powder'),k.box(.5,.3,.012,.004),0,1.12,-.03);
  B.put(wood,k.extrude(k.rounded(.6,.3,.05),.02,.004,8),0,.56,-.03,{rx:-PI/2});B.pair(metal,()=>k.cyl(.02,.02,.03,16),.2,.545,-.05);
  B.put(k.mat('black','powder'),k.box(.25,.045,.13,.008),-.11,.594,.04);pile(k,B,.16,.571,.042,[[1,.024,.19,.125,.04],[2,.02,.17,.12,-.03]]);
  screen(k,B,0,1.147,.02);
  B.done();}});

piece('tvWall',{name:'Wall TV and shelf',cat:'tv',tint:'wood',on:'wall',raise:1.25,screen:true,w:1.4,d:.24,h:1.02,
build(k){const B=bin(k),wood=k.mat('wood','wood'),W=1.4,D=.23,y0=-.5,H=.15;
  // a floating unit with two flaps, the TV on the wall above it
  const s=k.rounded(W,H,.02);s.holes.push(k.rounded(W-.036,H-.036,.004));B.put(wood,k.extrude(s,D-.004,.003,8),0,y0+H/2,D/2+.002);B.put(k.mat('wood2','wood'),k.box(W-.03,H-.03,.008,0),0,y0+H/2,.006);
  [-1,1].forEach(e=>{B.put(wood,reeds(k,.53,H-.04,26),e*(W/2-.02-.265),y0+H/2,D-.022,{upright:true});B.put(wood,k.box(.012,H-.034,D-.02,.001),e*(W/2-.556),y0+H/2,D/2);});
  B.put(k.mat('black','powder'),k.box(.2,.035,.13,.006),0,y0+.037,.12);
  const y=y0+H;screen(k,B,0,.158,.06);soundbar(k,B,0,y,.13);
  pot(k,B,k.mat('accent','ceramic'),[[0,0],[.026,0],[.042,.02],[.05,.06],[.036,.095],[.018,.115],[.021,.125]],.58,y,.12,24);
  const p=pile(k,B,-.57,y,.115,[[2,.024,.19,.15,.03],[0,.02,.17,.14,-.05]]);B.put(k.mat('brass','brass'),k.ball(.026,20),-.57,p+.026,.115);
  B.done();}});

/* ---------- the painted chest ---------- */
/* An avdar stands in the place of honour in a ger. Its front is lacquered orange-red and painted with an endless knot (ulzii), horn scrolls (ugalz)
   and a key fret (alkhan khee), each drawn in bands from dark to light with a gold edge. The left half mirrors the right and the top the bottom. */
const LAC={red:'#ad3317',deep:'#7d1f10',gold:'#dba13a',pale:'#f6dc98',ink:'#4a140b',green:['#0f5141','#23805f','#74bd8d','#d6ecc6'],blue:['#173f78','#2f6fb0','#83b8dc','#dcedf4'],rose:['#7d1d20','#c04a3c','#eda07c','#fbe3c4']};
// one horn scroll as a list of [x,y,heading,width]: it leaves x,y in direction a and curls tighter and tighter, `turn` radians in all; o.e is how late the curl begins
function horn(x,y,a,len,turn,w0,w1,o){o=o||{};const n=90,p=[],e=o.e||2.6;let A=a;for(let i=0;i<=n;i++){const t=i/n;
    p.push([x,y,A,mix(w0,w1,t)*Math.min(1,.35+t*7)]);A+=turn*(e+1)*Math.pow(t,e)/n;x+=Math.cos(A)*len/n*(1-.45*t);y+=Math.sin(A)*len/n*(1-.45*t);}return p;}
// a pointed leaf from x,y in direction a
const petal=(x,y,a,len,w,bend)=>{const n=30,p=[];let A=a;for(let i=0;i<=n;i++){const t=i/n;p.push([x,y,A,w*Math.pow(Math.sin(PI*Math.pow(t,.72)),.9)]);A+=(bend||0)/n;x+=Math.cos(A)*len/n;y+=Math.sin(A)*len/n;}return p;};
function ribbon(g,p,inset){const L=[],R=[];let q;for(q of p){const w=q[3]/2-inset;if(w<=.25)continue;const s=Math.sin(q[2])*w,c=Math.cos(q[2])*w;L.push([q[0]+s,q[1]-c]);R.push([q[0]-s,q[1]+c]);}
  if(L.length<2)return;g.beginPath();L.forEach((v,i)=>i?g.lineTo(v[0],v[1]):g.moveTo(v[0],v[1]));R.reverse().forEach(v=>g.lineTo(v[0],v[1]));g.closePath();g.fill();
  const e=p[p.length-1],r=e[3]/2-inset;if(r>1&&!p.leaf){g.beginPath();g.arc(e[0],e[1],r*1.35,0,7);g.fill();}}
// draws a set of ribbons in bands of colour. flips: how it is mirrored about cx,cy: 1 as it is, 2 left and right, 4 all ways
function bands(g,set,tones,cx,cy,flips,u){const F=[[1,1],[-1,1],[1,-1],[-1,-1]].slice(0,flips);
  [[-1.6,LAC.ink],[0,LAC.gold],[1.9,tones[0]],[4.3,tones[1]],[7.4,tones[2]],[10.4,tones[3]]].forEach(b=>{g.fillStyle=b[1];F.forEach(f=>set.forEach(p=>{const q=p.map(v=>[cx+f[0]*(v[0]-cx),cy+f[1]*(v[1]-cy),Math.atan2(f[1]*Math.sin(v[2]),f[0]*Math.cos(v[2])),v[3]]);q.leaf=p.leaf;ribbon(g,q,b[0]*u);}));});}
/* the endless knot: three lines cross three, over and under in turn, and one thread runs through all of them. Turned by 45 degrees it stands on its point. s is the spacing. */
function knot(g,cx,cy,s,tones){g.save();g.translate(cx,cy);g.rotate(-PI/4);g.lineCap='butt';g.lineJoin='round';const r=s*.5,e=s*1.28;
  // neighbouring ends are joined by round loops, the last two pairs meet in loops at the corners
  const thread=()=>{g.beginPath();g.moveTo(-e,-s);g.lineTo(e,-s);g.arc(e,-e,e-s,PI/2,PI,true);g.lineTo(s,e);g.arc(s-r,e,r,0,PI);g.lineTo(0,-e);g.arc(-r,-e,r,0,PI,true);g.lineTo(-s,e);
    g.arc(-e,e,e-s,0,PI*1.5);g.lineTo(e,s);g.arc(e,s-r,r,PI/2,-PI/2,true);g.lineTo(-e,0);g.arc(-e,-r,r,PI/2,PI*1.5);g.closePath();};
  const w=s*.5,B=[[w+s*.13,LAC.ink],[w+s*.05,LAC.gold],[w-s*.07,tones[0]],[w-s*.19,tones[1]],[w-s*.32,tones[2]]];
  B.forEach(b=>{g.lineWidth=b[0];g.strokeStyle=b[1];thread();g.stroke();});
  // each crossing again, for the thread on top; every band is a little longer than the one under it, so that no seam shows
  for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)B.forEach((b,n)=>{const h=s*.4+n*1.1,x=i*s,y=j*s;g.lineWidth=b[0];g.strokeStyle=b[1];g.beginPath();if((i+j)%2){g.moveTo(x,y-h);g.lineTo(x,y+h);}else{g.moveTo(x-h,y);g.lineTo(x+h,y);}g.stroke();});
  g.restore();}
// the key fret between x0 and x1, with its middle line at y: a battlement line with a hammer in every bay, so it reads the same both ways up
function fret(g,x0,x1,y,h,colour,lw){const n=Math.max(2,Math.round((x1-x0)/(h*1.5)/2)*2+1),b=(x1-x0)/n,a=h/2;g.strokeStyle=colour;g.lineWidth=lw;g.lineJoin='miter';g.lineCap='butt';g.beginPath();
  for(let i=0;i<n;i++){const s=i%2?1:-1,x=x0+i*b;if(!i)g.moveTo(x,y+a);g.lineTo(x,y+s*a);g.lineTo(x+b,y+s*a);}g.lineTo(x1,y+a);
  for(let i=0;i<n;i++){const s=i%2?1:-1,x=x0+(i+.5)*b;g.moveTo(x,y-s*a);g.lineTo(x,y+s*a*.3);g.moveTo(x-b*.25,y+s*a*.3);g.lineTo(x+b*.25,y+s*a*.3);}g.stroke();}
/* paints one face, w by h. u is the size of the ornament; o.medal the radius of the round with the knot; o.kind: 'front', 'side' or 'lid' */
function avdar(g,w,h,u,o){const c=LAC,X=w/2,Y=h/2,line=(d,t,col)=>{g.strokeStyle=col;g.lineWidth=t;g.strokeRect(d,d,w-2*d,h-2*d);};
  g.fillStyle=c.red;g.fillRect(0,0,w,h);
  // border: gold, green with the fret in gold, then bands of blue and white
  const b0=9*u,bw=40*u,b1=b0+bw;g.fillStyle=c.green[0];g.fillRect(b0,b0,w-2*b0,h-2*b0);g.fillStyle=c.red;g.fillRect(b1,b1,w-2*b1,h-2*b1);
  line(b0,3.2*u,c.gold);const m=b0+bw/2,fh=bw*.46,q=b1+1*u;
  fret(g,q,w-q,m,fh,c.gold,3*u);fret(g,q,w-q,h-m,fh,c.gold,3*u);g.save();g.rotate(PI/2);fret(g,q,h-q,-m,fh,c.gold,3*u);fret(g,q,h-q,-(w-m),fh,c.gold,3*u);g.restore();
  [[m,m],[w-m,m],[m,h-m],[w-m,h-m]].forEach(p=>{const s=bw*.5;g.fillStyle=c.red;g.fillRect(p[0]-s,p[1]-s,2*s,2*s);g.strokeStyle=c.gold;g.lineWidth=2.4*u;g.strokeRect(p[0]-s,p[1]-s,2*s,2*s);knot(g,p[0],p[1],s*.34,c.green);});
  line(b1,3*u,c.gold);line(b1+5*u,5*u,c.blue[1]);line(b1+9.5*u,3*u,c.blue[2]);line(b1+13*u,2.6*u,c.pale);
  // the field: deeper toward its edges
  const f=b1+15*u,G=g.createRadialGradient(X,Y,h*.12,X,Y,w*.56);G.addColorStop(0,'#bf401b');G.addColorStop(1,'#982912');g.fillStyle=G;g.fillRect(f,f,w-2*f,h-2*f);
  o.draw(g,w,h,u,f);
  // lacquer darkens a little with age toward the edges
  const E=g.createRadialGradient(X,Y,h*.35,X,Y,w*.62);E.addColorStop(0,'rgba(40,10,0,0)');E.addColorStop(1,'rgba(40,10,0,.22)');g.fillStyle=E;g.fillRect(0,0,w,h);}
const leafOf=p=>{p.leaf=true;return p;};
// the round in the middle: lotus petals round a blue disc, and the knot in it
function medal(g,X,Y,R,u){const c=LAC,n=16,ring=(k0,d,col)=>{g.fillStyle=col;g.beginPath();g.arc(X,Y,R*k0+d*u,0,7);g.fill();};
  [[1.8,c.ink],[0,c.gold],[-2.2,c.rose[0]],[-5,c.rose[1]],[-9,c.rose[2]],[-13,c.rose[3]]].forEach(b=>{g.fillStyle=b[1];for(let i=0;i<n;i++){const a=(i+.5)/n*PI*2,rr=R*.19+b[0]*u;if(rr<=0)continue;g.save();g.translate(X+Math.cos(a)*R*.86,Y+Math.sin(a)*R*.86);g.rotate(a);g.beginPath();g.ellipse(0,0,rr*1.12,rr*.98,0,0,7);g.fill();g.restore();}});
  ring(.87,0,c.ink);ring(.87,-1.6,c.gold);ring(.87,-4.6,c.green[0]);ring(.87,-8,c.green[1]);ring(.87,-12,c.green[2]);ring(.87,-15,c.ink);ring(.87,-16.2,c.gold);
  // a string of pearls
  g.fillStyle=c.deep;g.beginPath();g.arc(X,Y,R*.87-19*u,0,7);g.fill();const pr=R*.87-24.5*u,np=Math.round(PI*2*pr/(10.5*u)/4)*4;g.fillStyle=c.pale;for(let i=0;i<np;i++){const a=i/np*PI*2;g.beginPath();g.arc(X+Math.cos(a)*pr,Y+Math.sin(a)*pr,3.5*u,0,7);g.fill();}
  ring(.87,-30,c.gold);const q=R*.87-33*u,G=g.createRadialGradient(X,Y,0,X,Y,q);G.addColorStop(0,c.blue[1]);G.addColorStop(1,c.blue[0]);g.fillStyle=G;g.beginPath();g.arc(X,Y,q,0,7);g.fill();
  knot(g,X,Y,q*.31,['#8f5a12','#d99a2e','#f7dd94']);}
// what fills the field, in one quarter: [ribbons, colours, how many ways it is mirrored]
function paintField(g,w,h,u,sets){sets.forEach(q=>bands(g,q[0],q[1],w/2,h/2,q[2],u));}
// corner scrolls: two horns that run along the edges and curl inward, smaller ones in their arms, a bud on the diagonal. along and up are how long the two horns are
const corners=(a,u,along,up)=>[
  [[horn(a+30*u,a+15*u,.03,along*u,8.6,23*u,11*u,{e:2.1}),horn(a+15*u,a+30*u,PI/2-.03,up*u,-8.4,23*u,11*u,{e:1.9})],LAC.green,4],
  [[horn(a+46*u,a+42*u,.5,along*.5*u,-7.8,16*u,8*u,{e:1.8}),horn(a+42*u,a+46*u,PI/2-.5,up*.5*u,7.6,16*u,8*u,{e:1.8})],LAC.blue,4],
  [[leafOf(petal(a+6*u,a+6*u,PI/4,up*.37*u,27*u))],LAC.rose,4]];
function faceFront(g,w,h,u,f){const X=w/2,Y=h/2,R=172*u,a=f+13*u,x=X-R*.98;
  paintField(g,w,h,u,corners(a,u,420,300).concat([   // and cloud scrolls stream from the medallion to both sides
    [[horn(x+18*u,Y-26*u,PI+.86,330*u,-8.8,25*u,11*u,{e:2.3})],LAC.blue,4],
    [[horn(x+4*u,Y-10*u,PI+.2,205*u,8.6,20*u,10*u,{e:1.8})],LAC.green,4],
    [[leafOf(petal(x+12*u,Y,PI,212*u,30*u))],LAC.rose,2]]));
  medal(g,X,Y,R,u);}
function faceSide(g,w,h,u,f){const X=w/2,Y=h/2,R=104*u,a=f+13*u;paintField(g,w,h,u,corners(a,u,232,250));medal(g,X,Y,R,u*.8);}
// the lid carries no knot, because things are put down on it: four horns meet round a flower
function faceLid(g,w,h,u,f){const X=w/2,Y=h/2,a=f+13*u,c=LAC;paintField(g,w,h,u,corners(a,u,420,272).concat([
    [[horn(X-22*u,Y-16*u,PI+.75,330*u,-8.8,24*u,11*u,{e:2.2})],c.green,4],[[horn(X-34*u,Y-9*u,PI+.12,236*u,8.2,19*u,9*u,{e:1.9})],c.blue,4],
    [[leafOf(petal(X-30*u,Y,PI,230*u,30*u))],c.rose,2],[[leafOf(petal(X,Y-20*u,-PI/2,104*u,30*u))],c.rose,4]]));
  [[46,c.ink],[44.5,c.gold],[41,c.rose[1]],[35,c.rose[2]],[28,c.rose[3]]].forEach(b=>{g.fillStyle=b[1];for(let i=0;i<8;i++){const q=(i+.5)/8*PI*2,rr=(b[0]-24)*u;if(rr<=0)continue;g.beginPath();g.arc(X+Math.cos(q)*30*u,Y+Math.sin(q)*30*u,rr,0,7);g.fill();}});
  [[19,c.ink],[17.5,c.gold],[14,c.blue[0]],[10,c.blue[1]],[5,c.pale]].forEach(b=>{g.fillStyle=b[1];g.beginPath();g.arc(X,Y,b[0]*u,0,7);g.fill();});}
// the edge of the lid: one run of the fret
function edging(g,w,h){const u=h/64;g.fillStyle=LAC.green[0];g.fillRect(0,0,w,h);fret(g,16*u,w-16*u,h/2,26*u,LAC.gold,3.4*u);[[5,LAC.gold,3],[0,LAC.red,7]].forEach(b=>{g.fillStyle=b[1];g.fillRect(0,b[0]*u,w,b[2]*u);g.fillRect(0,h-(b[0]+b[2])*u,w,b[2]*u);});}

piece('chest',{name:'Painted chest',cat:'storage',tint:null,w:1,d:.5,h:.62,
build(k){const B=bin(k),W=1,D=.5,red=k.mat(LAC.red,'lacquer'),deep=k.mat(LAC.deep,'lacquer'),brass=k.mat('brass','brass'),bw=.96,bd=.46,y0=.075,bh=.465,o={roughness:.5};
  const pic=(key,w,h,u,draw)=>k.picture('avdar '+key,w,h,(g,a,b)=>avdar(g,a,b,u,{draw}),o);
  B.put(red,k.box(bw,bh,bd,.004),0,y0+bh/2,0);
  // painted panels, a hair proud of the case
  B.put(pic('front',1024,512,.9,faceFront),new T.PlaneGeometry(bw-.012,bh-.01),0,y0+bh/2,bd/2+.0012,{uv:false});
  [-1,1].forEach(s=>B.put(pic('side',512,528,.92,faceSide),new T.PlaneGeometry(bd-.012,bh-.01),s*(bw/2+.0012),y0+bh/2,0,{uv:false,ry:s*PI/2}));
  // bracket feet joined by a curved apron, front, back and sides
  const apron=(w,h)=>{const s=new T.Shape(),a=w/2,f=.075;s.moveTo(-a,0);s.lineTo(-a+f,0);s.bezierCurveTo(-a+f+.004,h*.45,-a+f+.03,h*.3,-a+f+.05,h*.55);s.bezierCurveTo(-a+f+.07,h*.8,-.06,h*.62,0,h*.42);
    s.bezierCurveTo(.06,h*.62,a-f-.07,h*.8,a-f-.05,h*.55);s.bezierCurveTo(a-f-.03,h*.3,a-f-.004,h*.45,a-f,0);s.lineTo(a,0);s.lineTo(a,h);s.lineTo(-a,h);s.closePath();return k.extrude(s,.02,.003,8);};
  [-1,1].forEach(s=>{B.put(deep,apron(W-.012,.075),0,0,s*(bd/2-.002));B.put(deep,apron(D-.012,.075),s*(bw/2-.002),0,0,{ry:PI/2});});
  B.put(k.mat(LAC.gold,'lacquer'),k.box(W-.004,.01,D-.004,.004),0,.076,0);
  // the lid, with the fret along its edge
  const y1=y0+bh-.001,lh=.074;B.put(red,k.box(W,lh,D,.008),0,y1+lh/2,0);
  B.put(k.picture('avdar edge',1024,64,edging,o),new T.PlaneGeometry(W-.018,lh-.016),0,y1+lh/2,D/2+.001,{uv:false});
  [-1,1].forEach(s=>B.put(k.picture('avdar edge2',512,64,edging,o),new T.PlaneGeometry(D-.018,lh-.016),s*(W/2+.001),y1+lh/2,0,{uv:false,ry:s*PI/2}));
  B.put(pic('lid',1024,504,.9,faceLid),new T.PlaneGeometry(W-.02,D-.02),0,y1+lh+.001,0,{uv:false,rx:-PI/2});
  // brass: a pierced plate on every corner of the front and sides, held by studs
  const plate=(s,sy)=>{const q=new T.Shape(),a=.07,b=.02;q.moveTo(0,0);q.lineTo(a*s,0);q.quadraticCurveTo(a*s*.98,b*sy,a*.72*s,b*sy);q.bezierCurveTo(a*.5*s,b*sy,a*.52*s,a*.42*sy,a*.4*s,a*.4*sy);q.bezierCurveTo(a*.42*s,a*.52*sy,b*s,a*.5*sy,b*s,a*.72*sy);q.quadraticCurveTo(b*s,a*.98*sy,0,a*sy);q.closePath();return k.extrude(q,.003,0,5);};
  const stud=(x,y,z)=>B.put(brass,k.ball(.0042,8),x,y,z);
  [-1,1].forEach(sx=>[-1,1].forEach(sy=>{const y=sy>0?y0+.008:y0+bh-.004;B.put(brass,plate(-sx,sy),sx*(bw/2+.002),y,bd/2+.0025);
    [-1,1].forEach(e=>B.put(brass,plate(e*sx,sy),e*(bw/2+.0025),y,sx*(bd/2+.002),{ry:e*PI/2}));
    [[.011,.011],[.05,.0105],[.0105,.05]].forEach(p=>stud(sx*(bw/2-p[0]),y+sy*p[1],bd/2+.004));}));
  [-1,1].forEach(sx=>{B.put(brass,k.box(.05,lh+.003,.05,.009),sx*(W/2-.0236),y1+lh/2,D/2-.0236);B.put(brass,k.box(.05,lh+.003,.05,.009),sx*(W/2-.0236),y1+lh/2,-D/2+.0236);});
  // clasp: a round plate on the case, a hasp from the lid, and a barrel lock through its eye
  const z=bd/2+.004,yc=y0+bh-.052,rose=new T.Shape();for(let i=0;i<=64;i++){const a=i/64*PI*2,r=.043+.0032*Math.cos(a*8);i?rose.lineTo(Math.sin(a)*r,Math.cos(a)*r):rose.moveTo(Math.sin(a)*r,Math.cos(a)*r);}
  B.put(brass,k.extrude(rose,.004,.001,4),0,yc,z);B.put(brass,k.torus(.031,.0016,36),0,yc,z+.003);for(let i=0;i<4;i++){const a=(i+.5)/4*PI*2;stud(Math.sin(a)*.036,yc+Math.cos(a)*.036,z+.002);}
  B.put(brass,k.extrude(k.rounded(.03,.1,.013),.004,.001,6),0,y1+.012,D/2+.003);B.put(brass,k.box(.03,.012,.012,.003),0,y1+.056,D/2+.003);
  B.put(brass,k.torus(.0095,.0028,18),0,yc-.004,z+.012,{ry:PI/2});
  B.put(brass,k.cyl(.0105,.0105,.066,20),0,yc-.018,z+.016,{rz:PI/2});[-1,1].forEach(s=>B.put(brass,k.drum(.0125,.007,.002,20),s*.033,yc-.018,z+.016,{rz:PI/2}));B.put(brass,k.tube([[-.029,-.018,.016],[-.029,-.002,.016],[-.024,.002,.016],[.024,.002,.016],[.029,-.002,.016],[.029,-.018,.016]],.0024,{seg:24,sides:6}),0,yc,z);
  // drop handles on the sides
  [-1,1].forEach(s=>{const x=s*(bw/2+.004),y=y0+bh*.8;[-1,1].forEach(e=>{B.put(brass,k.drum(.014,.004,.0015,18),x,y,e*.042,{rz:PI/2});B.put(brass,k.ball(.0062,10),x+s*.006,y,e*.042);});
    B.put(brass,k.tube([[0,0,-.042],[.002,-.022,-.045],[.003,-.036,-.026],[.003,-.039,0],[.003,-.036,.026],[.002,-.022,.045],[0,0,.042]].map(p=>[p[0]*s,p[1],p[2]]),.0042,{seg:28,sides:8}),x+s*.008,y,0);});
  B.done();}});
})();
