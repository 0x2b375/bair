/* Coffee and side tables, dining tables with their chairs, and desks with a chair: the pieces of the categories coffee, dining and desks.
   First the shapes and the small things that dress a table (books, cups, flowers, fruit), then the chairs, then the pieces.
   A chair is built once for each set and copied to its places, and everything of one material ends up in one mesh. */
(function(){
'use strict';
const PI=Math.PI,abs=Math.abs,sgn=Math.sign,cos=Math.cos,sin=Math.sin;
// numbers that come out the same every time; the kit's own run is restarted when it draws a texture, so it cannot be used halfway a build
const dice=s=>{s=(s*7919+13)%2147483647||1;return()=>(s=(s*16807)%2147483647)/2147483647;};
const mix=(a,b,t)=>a+(b-a)*t;
let fine=1;   // less on phones: how many points a curve gets
const many=(n,min)=>Math.max(min||3,Math.round(n*fine));

/* ---------- shapes ---------- */
const own=g=>{g.userData.uv=true;return g;};   // this shape has texture coordinates to keep
function geo(pos,idx,uv,nor){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  if(uv)g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));if(nor)g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));g.setIndex(idx);return g;}
// texture coordinates in metres with the grain along the longest side, as k.add does; done for each part before parts are merged, or a whole chair would get one grain.
// The wood picture is 1.5 m long and does not quite meet itself at the ends, so every part is kept inside one length of it
function metric(g,n){if(!g.index)g.setIndex(Array.from({length:g.attributes.position.count},(q,i)=>i));g.computeBoundingBox();
  const b=g.boundingBox,size=[b.max.x-b.min.x,b.max.y-b.min.y,b.max.z-b.min.z],P=g.attributes.position.array,N=g.attributes.normal.array,I=g.index.array,seen=new Map(),pos=[],nor=[],uv=[],idx=[],mn=[b.min.x,b.min.y,b.min.z],sc=size.map(l=>Math.min(1,1.46/l)),of=size.map(l=>.02+((n*.377)%1)*Math.max(0,1.46-l)),oy=(n*.231)%1.1;
  for(let t=0;t<I.length;t+=3){const a=I[t]*3,p=I[t+1]*3,q=I[t+2]*3,ux=P[p]-P[a],uy=P[p+1]-P[a+1],uz=P[p+2]-P[a+2],vx=P[q]-P[a],vy=P[q+1]-P[a+1],vz=P[q+2]-P[a+2];
    const nx=abs(uy*vz-uz*vy),ny=abs(uz*vx-ux*vz),nz=abs(ux*vy-uy*vx),ax=nx>=ny&&nx>=nz?0:ny>=nz?1:2;let u=(ax+1)%3,v=(ax+2)%3;if(size[v]>size[u]){const s=u;u=v;v=s;}
    for(let c=0;c<3;c++){const i=I[t+c],key=i*3+ax;let j=seen.get(key);
      if(j===undefined){j=pos.length/3;seen.set(key,j);pos.push(P[i*3],P[i*3+1],P[i*3+2]);nor.push(N[i*3],N[i*3+1],N[i*3+2]);uv.push((P[i*3+u]-mn[u])*sc[u]+of[u],P[i*3+v]+oy);}idx.push(j);}}
  return geo(pos,idx,uv,nor);}
// a round marble top, up to 1.1 m: the middle of the picture on the middle of the top, so its edge never shows
function veined(g){const p=g.attributes.position,uv=[];for(let i=0;i<p.count;i++)uv.push(p.getX(i)+.55,p.getZ(i)+.55+p.getY(i));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));return own(g);}
// turned the right way out (by its volume), with smooth normals
function solid(k,g){const P=g.attributes.position.array,I=g.index.array;let v=0;
  for(let t=0;t<I.length;t+=3){const a=I[t]*3,b=I[t+1]*3,c=I[t+2]*3;v+=P[a]*(P[b+1]*P[c+2]-P[b+2]*P[c+1])+P[a+1]*(P[b+2]*P[c]-P[b]*P[c+2])+P[a+2]*(P[b]*P[c+1]-P[b+1]*P[c]);}
  if(v<0)for(let t=0;t<I.length;t+=3){const s=I[t+1];I[t+1]=I[t+2];I[t+2]=s;}return k.smooth(g);}
// skin over a row of rings with the same number of points; the first and last ring should close to a point.
// uv(ring number, point) gives texture coordinates in metres, for a cover that goes round a bend in one piece
function loft(k,rings,uv){const m=rings[0].length,pos=[],idx=[];rings.forEach(r=>r.forEach(p=>pos.push(p[0],p[1],p[2])));
  for(let j=0;j<rings.length-1;j++)for(let i=0;i<m;i++){const a=j*m+i,b=j*m+(i+1)%m,c=a+m,d=b+m;idx.push(a,c,b,b,c,d);}
  if(!uv)return solid(k,geo(pos,idx));const w=[];rings.forEach((r,j)=>r.forEach(p=>w.push.apply(w,uv(j,p))));return own(solid(k,geo(pos,idx,w)));}
// a closed cross-section: e=1 a circle, smaller is squarer
const sect=(n,e)=>Array.from({length:n=many(n,8)},(q,i)=>{const a=(i+.5)/n*PI*2,c=cos(a),s=sin(a);return[sgn(c)*Math.pow(abs(c),e),sgn(s)*Math.pow(abs(s),e)];});
// how full a soft edge is on its way along a part, t from -1 to 1
const full=(t,p)=>Math.pow(Math.max(0,1-Math.pow(abs(t),p||16)),.4);
// a bent, tapering rod: r is a radius or t -> [half size across, half size toward `up`]. floor cuts the foot level
function limb(k,pts,r,o){o=o||{};const c=new THREE.CatmullRomCurve3(pts.map(p=>new THREE.Vector3(p[0],p[1],p[2])),!!o.loop,'centripetal'),n=many(o.seg||12),m=many(o.sides||8,5),up=new THREE.Vector3().fromArray(o.up||[0,0,1]),L=c.getLength();
  const pos=[],uv=[],idx=[],S=new THREE.Vector3(),N=new THREE.Vector3(),row=[],e=o.sq||1;for(let i=0;i<=n;i++)row.push([i/n,1,0]);if(!o.loop){row.unshift([0,0,-1],[0,.72,-.7]);row.push([1,.72,.7],[1,0,1]);}
  row.forEach(q=>{const t=q[0],p=c.getPointAt(t),d=c.getTangentAt(t),z=typeof r==='function'?r(t):[r,r],out=q[2]*Math.min(z[0],z[1])*(o.cap==null?.6:o.cap);S.crossVectors(d,up).normalize();N.crossVectors(S,d);p.addScaledVector(d,out);
    for(let i=0;i<=m;i++){const a=i/m*PI*2,x=sgn(cos(a))*Math.pow(abs(cos(a)),e)*z[0]*q[1],y=sgn(sin(a))*Math.pow(abs(sin(a)),e)*z[1]*q[1];
      pos.push(p.x+S.x*x+N.x*y,Math.max(o.floor==null?-9:o.floor,p.y+S.y*x+N.y*y),p.z+S.z*x+N.z*y);uv.push(t*L+out,i/m*PI*(z[0]+z[1]));}});
  for(let j=0;j<row.length-1;j++)for(let i=0;i<m;i++){const a=j*(m+1)+i,b=a+1,f=a+m+1,g=f+1;if(row[j][1])idx.push(a,f,b);if(row[j+1][1])idx.push(b,f,g);}return own(solid(k,geo(pos,idx,uv)));}
// closed outlines on the floor plane: [x, z, and the way outward]. A rectangle with round corners, m steps along each straight side
function ring(w,d,r,n,m){const out=[],x=w/2-r,z=d/2-r,C=[[1,1],[-1,1],[-1,-1],[1,-1]];n=n||5;m=m||1;
  C.forEach((c,q)=>{for(let i=0;i<=n;i++){const a=(q+i/n)*PI/2,u=cos(a),v=sin(a);out.push([c[0]*x+r*u,c[1]*z+r*v,u,v]);}
    const e=C[(q+1)%4],l=out[out.length-1];for(let i=1;i<m;i++)out.push([l[0]+(e[0]-c[0])*x*i/m,l[1]+(e[1]-c[1])*z*i/m,l[2],l[3]]);});return out;}
// between an ellipse (p=2) and a rectangle
const oval=(w,d,p,n)=>Array.from({length:n=many(n,16)},(q,i)=>{const a=i/n*PI*2,c=cos(a),s=sin(a),x=sgn(c)*Math.pow(abs(c),2/p),z=sgn(s)*Math.pow(abs(s),2/p);let u=sgn(x)*Math.pow(abs(x),p-1)/w,v=sgn(z)*Math.pow(abs(z),p-1)/d;const l=Math.hypot(u,v);return[x*w/2,z*d/2,u/l,v/l];});
// a circle of n half-round reeds
function reeds(r,n,depth,m){const out=[];m=many(m||4,2);for(let i=0;i<n;i++)for(let j=0;j<=m;j++){const s=j/m*2-1,mid=(i+.5)/n*PI*2,a=mid+s*PI/n,q=r+depth*Math.sqrt(1-s*s*.96),b=mid+s*1.15;out.push([cos(a)*q,sin(a)*q,cos(b),sin(b)]);}return out;}
// a solid from an outline and a profile [inset, y, scale] going from the middle of the underside round to the middle of the top; repeat a point for a sharp corner.
// up: the grain runs up the sides, for reeds and staves
function turn(o,p,up){const n=o.length,pos=[],nor=[],idx=[],uv=up?[]:null,far=[0],S=q=>q[2]==null?1:q[2],same=(a,b)=>a&&b&&a[0]===b[0]&&a[1]===b[1]&&S(a)===S(b);
  if(up)o.forEach((e,i)=>{if(i)far.push(far[i-1]+Math.hypot(e[0]-o[i-1][0],e[1]-o[i-1][1]));});
  p.forEach((q,j)=>o.forEach((e,i)=>{if(up)uv.push(q[1]+.1,far[i]);const R=e[0]*e[2]+e[1]*e[3],r=z=>R*S(z)-z[0];let dr=0,dy=0;
    [[p[j-1],q],[q,p[j+1]]].forEach(t=>{if(!t[0]||!t[1]||same(t[0],t[1]))return;const a=r(t[1])-r(t[0]),b=t[1][1]-t[0][1],l=Math.hypot(a,b)||1;dr+=a/l;dy+=b/l;});
    const l=Math.hypot(dr,dy)||1;pos.push(e[0]*S(q)-e[2]*q[0],q[1],e[1]*S(q)-e[3]*q[0]);nor.push(e[2]*dy/l,-dr/l,e[3]*dy/l);}));
  for(let j=0;j<p.length-1;j++){if(same(p[j],p[j+1]))continue;const a0=S(p[j])===0,b0=S(p[j+1])===0;
    for(let i=0;i<n;i++){const a=j*n+i,b=j*n+(i+1)%n,c=a+n,d=b+n;if(!a0)idx.push(a,c,b);if(!b0)idx.push(b,c,d);}}
  const g=geo(pos,idx,uv,nor);return up?own(g):g;}
// a board of thickness h with its edges eased by e. under cuts the edge away from below, so that a thick top looks light
function slab(o,h,e,under){e=e||.004;const p=[[0,0,0]],q=under||0,lip=h*.45;if(q)p.push([q,0],[q,0],[q*.45,(h-lip)*.42],[0,h-lip],[0,h-lip]);else{p.push([e,0],[e,0]);for(let i=1;i<=2;i++){const a=i/2*PI/2;p.push([e-e*sin(a),e-e*cos(a)]);}}
  for(let i=0;i<=3;i++){const a=i/3*PI/2;p.push([e-e*cos(a),h-e+e*sin(a)]);}p.push([e,h],[0,h,0]);return turn(o,p);}
// a cushion: round edge e, sides that bulge, a crown on top
function pad(o,h,e,crown,bulge){const p=[[0,0,0],[e,0]];for(let i=1;i<=3;i++){const a=i/3*PI/2;p.push([e-e*sin(a),e-e*cos(a)]);}if(h>2.2*e)p.push([-(bulge||0),h/2]);
  for(let i=0;i<=3;i++){const a=i/3*PI/2;p.push([e-e*cos(a),h-e+e*sin(a)]);}[.8,.55,.28,0].forEach(s=>p.push([e*s,h+crown*(1-Math.pow(s,2.4)),s]));return turn(o,p);}
// round shapes: a profile [radius, y] turned about the upright axis, with no triangles wasted on the axis or on sharp edges
const spin=(p,seg)=>turn(oval(2,2,2,seg||32),p.map(q=>[0,q[1],q[0]]));
const disc=(r,h,e,seg)=>spin([[0,-h/2],[r-e,-h/2],[r-e*.3,-h/2+e*.3],[r,-h/2+e],[r,h/2-e],[r-e*.3,h/2-e*.3],[r-e,h/2],[0,h/2]],seg);
const hoop=(k,r,t,y,x,z,seg)=>limb(k,oval(r*2,r*2,2,16).map(q=>[q[0]+x,y,q[1]+z]),t,{loop:true,seg:seg||32,sides:6,up:[0,1,0]});
// a turned shape whose outline runs smoothly through a few points; repeat a point for a sharp edge
function pot(k,p,seg){const runs=[[p[0]]],out=[];for(let i=1;i<p.length;i++){const a=p[i-1],b=p[i];if(a[0]===b[0]&&a[1]===b[1])runs.push([b]);else runs[runs.length-1].push(b);}
  runs.forEach(r=>{if(r.length<3){r.forEach(q=>out.push(q));return;}const c=new THREE.SplineCurve(r.map(q=>new THREE.Vector2(q[0],q[1])));
    for(let i=0;i<r.length-1;i++){const m=Math.max(1,Math.min(3,Math.ceil(Math.hypot(r[i+1][0]-r[i][0],r[i+1][1]-r[i][1])/.017*fine)));for(let j=0;j<m;j++){const v=c.getPoint((i+j/m)/(r.length-1));out.push([v.x,v.y]);}}out.push(r[r.length-1]);});return spin(out,seg||32);}
const knob=(k,r,h)=>spin([[0,-h/2],[r*.6,-h/2],[r,-h*.1],[r*.96,h*.3],[r*.7,h/2],[0,h/2]],14);
// a cord round an outline at height y
const cord=(k,o,y,r,inset)=>limb(k,o.filter((q,i)=>!i||Math.hypot(q[0]-o[i-1][0],q[1]-o[i-1][1])>.004).map(q=>[q[0]-q[2]*(inset||0),y,q[1]-q[3]*(inset||0)]),r,{loop:true,seg:Math.min(48,o.length),sides:5,up:[0,1,0]});
// a turned leg whose foot and top stay level although it leans: from foot [x,z] to top [x,y,z], r0 at the foot
function leg(k,foot,top,r0,r1,y0,seg){y0=y0||0;const h=top[1]-y0,g=spin([[0,0],[r0-.002,0],[r0-.002,0],[r0,.002],[mix(r0,r1,.62),h*.5],[r1,h]],seg||12),p=g.attributes.position;
  for(let i=0;i<p.count;i++){const t=p.getY(i)/h;p.setXYZ(i,p.getX(i)+mix(foot[0],top[0],t),p.getY(i)+y0,p.getZ(i)+mix(foot[1],top[2],t));}return g;}
function warp(k,g,f){const p=g.attributes.position;for(let i=0;i<p.count;i++){const q=f(p.getX(i),p.getY(i),p.getZ(i));p.setXYZ(i,q[0],q[1],q[2]);}return k.smooth(g);}
// a leaf or petal with few triangles: length l, width w, climbing at angle a0 where it starts and a1 at its tip, edges lifted by fold
function blade(l,w,a0,a1,fold,wide){const N=4,M=2,pos=[],uv=[],idx=[];let x=0,y=0;for(let i=0;i<=N;i++){const t=i/N,a=mix(a0,a1,t);if(i){x+=l/N*cos(a);y+=l/N*sin(a);}const hw=w/2*Math.pow(sin(PI*Math.min(1,Math.pow(t,wide||.8)*.97+.03)),wide?.55:.8);
    for(let j=0;j<=M;j++){const v=j-1;pos.push(x-sin(a)*abs(v)*hw*fold,y+cos(a)*abs(v)*hw*fold,v*hw);uv.push(t,j/M);}}
  for(let i=0;i<N;i++)for(let j=0;j<M;j++){const p=i*(M+1)+j,q=p+M+1;idx.push(p,p+1,q,q,p+1,q+1);}const g=geo(pos,idx,uv);g.computeVertexNormals();return own(g);}
// a petal: broad with a round tip, cupped by `cup`
function petal(l,w,a0,a1,cup){const N=3,M=4,W=[.34,.86,1,.78],pos=[],uv=[],idx=[];let x=0,y=0;for(let i=0;i<=N;i++){const t=i/N,a=mix(a0,a1,t);if(i){x+=l/N*cos(a);y+=l/N*sin(a);}
    for(let j=0;j<=M;j++){const v=j/M*2-1,hw=w/2*W[i],b=l*.24*v*v*t*t;pos.push(x-cos(a)*b-sin(a)*v*v*hw*cup,y-sin(a)*b+cos(a)*v*v*hw*cup,v*hw);uv.push(t*.9,j/M);}}
  for(let i=0;i<N;i++)for(let j=0;j<M;j++){const p=i*(M+1)+j,q=p+M+1;idx.push(p,p+1,q,q,p+1,q+1);}const g=geo(pos,idx,uv);g.computeVertexNormals();return own(g);}

/* a bag of parts, sorted by material. put() adds one shape, set() adds a whole other bag at each of its places [x,y,z, ry, scale, rx,rz], done() makes the meshes */
let grain=0;
function parts(k){const by=new Map(),row=m=>by.get(m)||(by.set(m,[]),by.get(m));
  const P={by,put(g,m,x,y,z,rx,ry,rz,s){if(!g.userData.uv&&m.map&&!m.userData.own)g=metric(g,grain++);row(m).push([g,x||0,y||0,z||0,rx||0,ry||0,rz||0,s]);return P;},
    set(Q,places){Q.by.forEach((list,m)=>{const g=k.merge(list);places.forEach(q=>row(m).push([g,q[0],q[1],q[2],q[5]||0,q[3]||0,q[6]||0,q[4]]));});return P;},
    done(){by.forEach((list,m)=>k.add(k.merge(list),m,0,0,0,{uv:false}));}};return P;}
// a kit for phones makes its round shapes with fewer sides, and so do we
const start=k=>{grain=0;fine=k.lathe([[0,0],[1,1]],10).parameters.segments<10?.62:1;return parts(k);};

/* ---------- things on the table: P the bag, then where ---------- */
// covers for the book on top of a pile: a sun over hills, arches, and stripes. The titles are Mongolian: home, steppe, colour
const COVERS=[
  (g,w,h,c)=>{g.fillStyle=c('soft');g.fillRect(0,0,w,h);g.fillStyle=c('accent2');g.beginPath();g.arc(w*.6,h*.42,w*.2,0,7);g.fill();[['main',.52,40],['accent',.64,26],['dark',.78,18]].forEach(q=>{g.fillStyle=c(q[0]);g.beginPath();g.moveTo(0,h);g.lineTo(0,h*q[1]);for(let x=0;x<=w;x+=8)g.lineTo(x,h*q[1]+Math.sin(x/w*5+q[1]*20)*q[2]);g.lineTo(w,h);g.fill();});
    g.fillStyle=c('dark');g.font='600 '+w*.15+'px Georgia,serif';g.fillText('Тал',w*.08,h*.15);},
  (g,w,h,c)=>{g.fillStyle=c('accent');g.fillRect(0,0,w,h);g.lineWidth=w*.075;[['soft',.36],['accent2',.24],['soft',.12]].forEach(q=>{g.strokeStyle=c(q[0]);g.beginPath();g.moveTo(w*(.5-q[1]),h*.94);g.lineTo(w*(.5-q[1]),h*.6);g.arc(w/2,h*.6,w*q[1],PI,0);g.lineTo(w*(.5+q[1]),h*.94);g.stroke();});
    g.fillStyle=c('soft');g.font='600 '+w*.13+'px Georgia,serif';g.fillText('Гэр',w*.08,h*.14);},
  (g,w,h,c)=>{g.fillStyle=c('soft');g.fillRect(0,0,w,h);['main','accent2','accent','wood','dark'].forEach((r,i)=>{g.fillStyle=c(r);g.fillRect(w*.1,h*(.3+i*.125),w*(.8-(i%3)*.17),h*.1);});g.fillStyle=c('dark');g.font='600 '+w*.13+'px sans-serif';g.fillText('Өнгө',w*.1,h*.18);}];
// a cloth-bound book lying flat with its spine to -x: w wide, d long, t thick. cover: one of COVERS for the front
function book(k,P,x,y,z,ry,w,d,t,role,cover){const B=parts(k),m=k.mat(role,'linen');
  B.put(k.box(w,.003,d,.001),m,0,.0015,0).put(k.box(w,.003,d,.001),m,0,t-.0015,0).put(k.box(.006,t,d,.0028),m,-w/2+.002,t/2,0).put(k.box(w-.009,t-.006,d-.008,.001),k.mat('paper','matte'),-.001,t/2,0);
  if(cover!=null){const f=new THREE.PlaneGeometry(w-.004,d-.003);B.put(own(f),k.pictureOf('tables-cover'+cover,288,400,COVERS[cover],{roughness:.55}),0,t+.0004,0,-PI/2);}
  P.set(B,[[x,y,z,ry||0]]);return y+t;}
// a book standing up with its spine to +z
function stood(k,P,x,y,z,w,h,t,role){const m=k.mat(role,'linen');[-1,1].forEach(s=>P.put(k.box(.003,h,w,.001),m,x+s*(t/2-.0015),y+h/2,z));P.put(k.box(t,h,.006,.0028),m,x,y+h/2,z+w/2-.002).put(k.box(t-.006,h-.01,w-.01,.001),k.mat('paper','matte'),x,y+h/2-.002,z)
  .put(k.box(t*.55,h*.2,.0008,0),k.mat(role==='soft'?'dark':'soft','paint'),x,y+h*.7,z+w/2+.0013);}
function pile(k,P,x,y,z,ry,list){list.forEach((b,i)=>{y=book(k,P,x+(b[6]||0),y,z+(b[7]||0),ry+(b[5]||0),b[0],b[1],b[2],b[3],b[4]);});return y;}
function cup(k,P,x,y,z,ry,role){const B=parts(k),m=k.mat(role||'white','ceramic');
  B.put(spin([[0,.004],[.045,.004],[.07,.012],[.072,.0145],[.069,.0145],[.045,.0075],[0,.0065]],26),m).put(spin([[0,.007],[.02,.007],[.022,.011],[.034,.03],[.0385,.062],[.0375,.0635],[.0358,.062],[.031,.03],[.018,.014],[0,.013]],22),m);
  B.put(limb(k,[[.034,.054,0],[.055,.052,0],[.057,.034,0],[.033,.026,0]],t=>[.0045,.003],{seg:8,sides:6}),m).put(k.cyl(.0355,.0355,.001,20),k.mat('#3b2113','gloss'),0,.053,0);P.set(B,[[x,y,z,ry||0]]);}
// a stem with leaves: leaning out by `lean` toward az (0 = +z). The leaf shape and its material are the caller's. Returns a place for a flower on its tip, of size s
function sprig(k,P,x,y,z,az,len,lean,n,shape,m,r,bare){const q=t=>[x+sin(az)*lean*len*t*t,y+len*(t-.16*lean*t*t),z+cos(az)*lean*len*t*t];
  P.put(limb(k,[q(0),q(.35),q(.7),q(1)],t=>{const a=mix(.0028,.001,t);return[a,a];},{seg:7,sides:5,up:[1,0,.3]}),k.mat('#6b5a3c','matte'));
  for(let i=0;i<n;i++){const t=mix(bare||.3,1,(i+.6)/n),p=q(t),side=i%2?1:-1;P.put(shape,m,p[0],p[1],p[2],(r()-.5)*.8,az-PI/2+(i===n-1?0:side*(.75+r()*.6)),.35+r()*.5,mix(1.05,.7,t)*(.85+r()*.3));}
  return s=>{const p=q(1);return[p[0],p[1]-s*.1,p[2],az,s,.25+lean*.7];};}
// one open flower of radius about 1, made once and then scattered at different sizes
function bloom(k,role,heart){const B=parts(k),m=k.mat(role,'leaf');
  [[6,1.02,1.12,.0,.85,0],[5,.9,1.0,.55,1.55,.4],[4,.72,.9,.95,2.1,.1]].forEach((q,j)=>{const g=petal(q[1],q[2],q[3],q[4],.42);for(let i=0;i<q[0];i++)B.put(g,m,0,j*.04,0,0,(i+q[5]+(i%2)*.09)/q[0]*PI*2,0);});
  B.put(k.ball(.2,8),k.mat(heart,'matte'),0,.36,0);return B;}
// flowers and leaves in a low dome of radius R over the point x,y,z
function posy(k,P,x,y,z,R,n,seed,roles){const r=dice(seed),A=roles.map(q=>bloom(k,q[0],q[1])),at=roles.map(()=>[]),l=blade(.07,.03,.5,-.6,.25);
  P.put(k.ball(1,14),k.mat('leaf3','matte'),x,y,z,0,0,0,[R*.84,R*.26,R*.84]);
  for(let i=0;i<n;i++){const a=i*2.4,q=R*Math.sqrt((i+.35)/n),h=R*.46*(1-q*q/R/R*.8);at[i%roles.length].push([x+sin(a)*q,y+h-.012+r()*.01,z+cos(a)*q,a,.036+r()*.012,q/R*1.0]);}
  A.forEach((b,i)=>P.set(b,at[i]));for(let i=0;i<30;i++){const a=i*2.4+1,q=R*(.5+.4*r());P.put(l,k.mat(i%3?'leaf':'leaf2','leaf'),x+cos(a)*q,y+R*.3*(1-q/R*.7),z-sin(a)*q,(r()-.5)*.9,a+(r()-.5)*.8,.0+r()*.6,.75+r()*.45);}}
function candle(k,P,x,y,z,h,tall,m){P.put(spin([[0,0],[.036,0],[.037,.003],[.034,.006],[.01,.011],[.006,.02],[.006,h-.03],[.009,h-.026],[.006,h-.02],[.015,h-.006],[.0155,h],[.0115,h],[.011,h-.008],[0,h-.008]],18),m,x,y,z)
  .put(spin([[.0108,0],[.0085,tall-.004],[.006,tall],[0,tall+.001]],14),k.mat('#f6ecd9','paint'),x,y+h-.008,z).put(k.cyl(.0011,.0011,.01,5),k.mat('black','matte'),x,y+h+tall-.004,z);}
function fruit(k,P,x,y,z,seed){const r=dice(seed),lemon=spin([[0,-.041],[.006,-.039],[.011,-.034],[.024,-.022],[.029,0],[.024,.022],[.012,.034],[.006,.041],[0,.043]],16),orange=spin([[0,-.031],[.012,-.031],[.027,-.02],[.0345,0],[.028,.02],[.012,.031],[0,.028]],18),
    pear=spin([[0,-.034],[.012,-.034],[.029,-.02],[.034,0],[.028,.02],[.018,.036],[.014,.05],[.007,.057],[0,.057]],16);
  // lowest layer first, then two on top
  [[0,.036,.052,0],[1,.05,.0,.05],[0,-.02,.05,.045],[2,-.055,.052,-.012],[1,-.015,.052,-.05],[2,.045,.053,-.045],[1,.0,.092,.012],[0,.042,.095,-.004],[2,-.03,.097,-.012]].forEach((q,i)=>{if(i===1)q=[1,.062,.054,.028];
    P.put([lemon,orange,pear][q[0]],k.mat(['#e2b23a','#cf7434','#a3a251'][q[0]],'leather'),x+q[1],y+q[2],z+q[3],q[0]===0?1.4+r()*.3:(r()-.5)*.7,r()*6,q[0]===2?(r()-.5)*1.6:0);
    if(q[0]===2)return;P.put(k.ball(.0035,6),k.mat('#5b6b35','matte'),x+q[1],y+q[2]+(q[0]?.03:0),z+q[3]);});}
const bowl=(k,r,h,t,seg)=>pot(k,[[0,0],[r*.42,0],[r*.42,0],[r*.44,.004],[r*.72,h*.32],[r*.94,h*.75],[r,h-.002],[r-t*.4,h],[r-t,h-.003],[r*.92-t,h*.75],[r*.7-t,h*.36],[r*.36,t*1.4],[0,t*1.2]],seg||32);
// a strip of cloth across a table and down both ends, along x: half the table's length, its height, how far it hangs, its width
function runner(k,P,half,top,hang,wide,m,stripe){const path=[],y=top+.0013,c=.012;for(let i=0;i<=4;i++)path.push([-half-.004,y-hang+(hang-c)*i/4]);path.push([-half+.002,y-.003]);for(let i=0;i<=10;i++)path.push([mix(-half+c,half-c,i/10),y]);path.push([half-.002,y-.003]);for(let i=4;i>=0;i--)path.push([half+.004,y-hang+(hang-c)*i/4]);
  const lay=(a,b,off,mt,t)=>{const n=b-a;P.put(k.cloth((u,v)=>{const p=path[a+Math.round(u*n)],low=Math.max(0,y-c-p[1])/hang;return[p[0]+sgn(p[0])*(low*(.006+.006*sin(v*8+1))+(low?off:0)),p[1]+(low?0:off),(v-.5)*wide*(1-.03*low)+low*.006*sin(p[1]*30)];},n,10,t),mt);};
  lay(0,path.length-1,0,m,.0016);if(stripe)[[.03,.012],[.052,.005]].forEach(s=>[-1,1].forEach(e=>P.put(k.cloth((u,v)=>{const low=1-(s[0]+u*s[1])/hang;return[e*(half+.0062+low*(.006+.006*sin(v*8+1))),y-hang+s[0]+u*s[1],(e>0?.5-v:v-.5)*wide*(1-.03*low)];},1,10),stripe)));}

/* ---------- chairs: each faces +z, seat at about .46, centred on its seat ---------- */
// a low shell that wraps round the cushion
function hugChair(k,P){const m=k.mat('main','velvet'),w=k.mat('wood','wood'),s=sect(14,.5),rings=[],edge=[];
  for(let j=0;j<=24;j++){const t=sin((j/24*2-1)*PI/2),a=t*2.02,size=full(t),f=abs(t),top=.81-.195*f*f*(3-2*f),y0=.395,mid=(top+y0)/2,H=(top-y0)/2*(.35+.65*size);
    rings.push(s.map(q=>{const y=mid+q[1]*H,r=.243+q[0]*.024*size+(y-y0)*.075;return[sin(a)*r,y,-cos(a)*r];}));
    if(f<.97){const y=mid+H*.99-(f>.9?.014:0),r=.243+(y-y0)*.075+(f>.9?0:.011);edge.push([sin(a)*r,y+.0005,-cos(a)*r]);}}
  P.put(loft(k,rings,(j,p)=>[sin((j/24*2-1)*PI/2)*.55+1,p[1]]),m).put(limb(k,edge.filter((q,i)=>i%2===0||i===edge.length-1),.0042,{seg:26,sides:5,up:[0,1,0]}),m);
  const o=oval(.455,.5,3.1,24);P.put(slab(oval(.445,.49,3.1,22),.05,.012),m,0,.375,.015).put(pad(o,.062,.026,.012,.003),m,0,.422,.018).put(cord(k,o,0,.0034,-.0012),m,0,.43,.018);
  [[-1,1],[1,1],[-1,-1],[1,-1]].forEach(q=>P.put(leg(k,[q[0]*.205,q[1]*.2],[q[0]*.165,.378,q[1]*.16],.0105,.0185),w));}
// a timber frame with rear legs that run up into the back. o.back 'pad' is upholstered, 'board' is a bent timber rest
function frameChair(k,P,o){const w=k.mat(o.wood||'wood','wood'),u=k.mat('main',o.cloth||'linen');
  [-1,1].forEach(s=>{P.put(leg(k,[s*.196,.212],[s*.182,.437,.19],.0115,.0185,0,10),w);
    P.put(limb(k,[[s*.198,0,-.236],[s*.186,.24,-.196],[s*.18,.44,-.186],[s*.18,.62,-.208],[s*.178,o.back==='pad'?.79:.735,-.25]],t=>{const a=.0105+.0075*sin(PI*Math.min(1,.08+t*.92));return[a,a*1.12];},{seg:9,sides:8,floor:0,cap:.5}),w);
    P.put(k.box(.02,.042,.36,.001),w,s*.18,.415,.002);P.put(k.rod([s*.189,.2,.2],[s*.186,.2,-.198],.0075,.0075,8),w);});
  P.put(k.box(.35,.042,.02,.001),w,0,.415,.186).put(k.box(.35,.042,.02,.005),w,0,.415,-.184);
  const f=ring(.425,.42,.055,4,2);P.put(pad(f,.042,.017,.011,.002),u,0,.433,.012);
  const s=sect(12,o.back==='pad'?.6:.72),rings=[],n=12,hw=o.back==='pad'?.196:.226;
  for(let j=0;j<=n;j++){const t=sin((j/n*2-1)*PI/2),z=full(t,o.back==='pad'?14:8),bow=o.back==='pad'?.034:.062;
    // the rest leans back with the uprights and is hollow for the back that leans on it
    const y0=o.back==='pad'?.715:.725,H=(o.back==='pad'?.088:.05-.014*t*t)*(.45+.55*z),T=(o.back==='pad'?.017:.0085)*z;
    rings.push(s.map(q=>{const y=y0+q[1]*H;return[t*hw,y,-.222-bow*(1-t*t)-(y-.72)*.24+q[0]*T+(o.back==='pad'?.016:.012)];}));}
  P.put(loft(k,rings),o.back==='pad'?u:w);}
// a horseshoe of steam-bent timber on spindles, and a seat woven from paper cord
function bentChair(k,P){const w=k.mat('wood2','wood'),bow=[[-.262,.672,.085],[-.268,.684,-.02],[-.225,.708,-.15],[-.12,.73,-.232],[0,.736,-.256],[.12,.73,-.232],[.225,.708,-.15],[.268,.684,-.02],[.262,.672,.085]];
  const c=new THREE.CatmullRomCurve3(bow.map(p=>new THREE.Vector3().fromArray(p)),false,'centripetal');
  P.put(limb(k,bow,t=>{const m=Math.pow(sin(PI*t),2);return[mix(.0125,.0105,m),mix(.0105,.021,m)];},{seg:26,sides:10,up:[0,1,0]}),w);
  [-1,1].forEach(s=>{const q=c.getPointAt(.5+s*.27);
    P.put(leg(k,[s*.222,.206],[s*.212,.463,.19],.0125,.0175),w).put(spin([[.0175,0],[.0155,.004],[.009,.0065],[0,.007]],12),w,s*.212,.463,.19);
    P.put(limb(k,[[s*.212,0,-.226],[s*.196,.22,-.196],[s*.187,.44,-.188],[s*.204,.59,-.172],[q.x,q.y-.004,q.z]],t=>{const a=.0118+.0062*sin(PI*Math.min(1,.1+t*.8));return[a,a];},{seg:12,sides:8,floor:0}),w);
    P.put(k.rod([s*.217,.2,.2],[s*.198,.24,-.198],.0085,.0085,8),w);});
  P.put(k.rod([-.216,.27,.198],[.216,.27,.198],.0085,.0085,8),w).put(k.rod([-.195,.3,-.194],[.195,.3,-.194],.008,.008,8),w).put(k.box(.35,.026,.022,.005),w,0,.452,-.19);
  for(let i=-2;i<=2;i++){const q=c.getPointAt(.5+i*.068);P.put(k.rod([i*.058,.455,-.19],[q.x,q.y,q.z],.0068,.0058,8),w);}
  const o=ring(.44,.4,.02,2,3),g=pad(o,.034,.015,-.007),p=g.attributes.position,uv=[];
  for(let i=0;i<p.count;i++){uv.push(p.getX(i)/.445+.5,.5-p.getZ(i)/.405);p.setX(i,p.getX(i)*(1-.13*(.2-p.getZ(i))/.4));}g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));k.smooth(g);
  const m=k.picture('tables-cord',512,512,(d,W)=>{const n=40,a=W/n;
    // each side's cords run in from its rail and meet the neighbours' on the diagonal
    for(let q=0;q<4;q++){d.save();d.translate(W/2,W/2);d.rotate(q*PI/2);d.beginPath();d.moveTo(0,0);d.lineTo(-W/2-1,-W/2-1);d.lineTo(W/2+1,-W/2-1);d.clip();d.fillStyle='#7d6540';d.fillRect(-W/2,-W/2,W,W/2+2);
      for(let i=0;i<n;i++){const x=-W/2+i*a,l=d.createLinearGradient(x,0,x+a,0);l.addColorStop(0,'#8d7349');l.addColorStop(.35,i%3?'#e3cda0':'#dcc494');l.addColorStop(.7,'#cfb680');l.addColorStop(1,'#80673f');d.fillStyle=l;d.fillRect(x,-W/2,a-.8,W/2+2);
        d.strokeStyle='rgba(120,92,50,.25)';d.lineWidth=1;d.beginPath();for(let y=-W/2;y<2;y+=7){d.moveTo(x+2,y);d.lineTo(x+a-2,y+5);}d.stroke();}
      d.restore();}
    d.strokeStyle='rgba(70,50,25,.35)';d.lineWidth=2;d.beginPath();d.moveTo(0,0);d.lineTo(W,W);d.moveTo(W,0);d.lineTo(0,W);d.stroke();},{roughness:.85});
  m.bumpMap=m.map;m.bumpScale=.003;P.put(own(g),m,0,.427,0);}
// bent steel with a round seat, as in a cafe
function cafeChair(k,P){const f=k.mat('dark','powder'),u=k.mat('main','velvet'),o=oval(.4,.4,2.2,28);
  P.put(limb(k,[[-.2,0,-.225],[-.18,.25,-.178],[-.172,.45,-.165],[-.168,.66,-.2],[-.12,.81,-.236],[0,.86,-.25],[.12,.81,-.236],[.168,.66,-.2],[.172,.45,-.165],[.18,.25,-.178],[.2,0,-.225]],.0098,{seg:54,sides:7,floor:0}),f);
  P.put(limb(k,[[-.09,.44,-.168],[-.098,.6,-.186],[-.07,.72,-.214],[0,.765,-.228],[.07,.72,-.214],[.098,.6,-.186],[.09,.44,-.168]],.0072,{seg:30,sides:6}),f);
  [-1,1].forEach(s=>P.put(leg(k,[s*.18,.2],[s*.135,.44,.135],.0085,.0105),f).put(k.cyl(.0125,.0115,.008,10),f,s*.18,.004,.2).put(k.cyl(.0125,.0115,.008,10),f,s*.199,.004,-.223));
  P.put(hoop(k,.183,.0072,.434,0,0),f).put(hoop(k,.166,.0055,.2,0,0),f);
  P.put(k.cyl(.19,.19,.012,24),f,0,.443,0).put(pad(o,.05,.022,.012,.003),u,0,.447,0).put(cord(k,o,.47,.0034),u);}
function officeChair(k,P){const f=k.mat('dark','powder'),u=k.mat('main','linen'),b=k.mat('black','paint'),st=k.mat('steel','metal'),wheel=spin([[0,-.007],[.022,-.007],[.0265,-.0035],[.0265,.0035],[.022,.007],[0,.007]],18);
  for(let i=0;i<5;i++){const a=i/5*PI*2+.3,x=sin(a),z=cos(a),A=[z,0,-x];   // A: along the wheel's axle
    P.put(limb(k,[[x*.03,.118,z*.03],[x*.16,.104,z*.16],[x*.292,.074,z*.292]],t=>[mix(.022,.0125,t),mix(.017,.01,t)],{seg:6,sides:8,up:[0,1,0],sq:.75}),st);
    P.put(k.cyl(.006,.006,.03,8),st,x*.29,.06,z*.29).put(k.box(.03,.022,.042,.008),b,x*.292,.05,z*.292,0,a+PI/2);
    [-1,1].forEach(s=>P.put(wheel,b,x*.294+A[0]*s*.0125,.0265,z*.294+A[2]*s*.0125,PI/2,Math.atan2(A[0],A[2])));}
  P.put(spin([[0,.085],[.036,.085],[.04,.09],[.04,.125],[.034,.135],[.03,.135]],24),st).put(k.cyl(.027,.024,.15,20),b,0,.205,0).put(k.cyl(.014,.014,.14,16),st,0,.34,0);
  P.put(k.box(.2,.045,.27,.014),b,0,.415,-.02).put(k.rod([.1,.415,.05],[.2,.4,.06],.005,.005,8),b).put(k.box(.05,.008,.022,.003),b,.215,.399,.06);
  // the seat's front edge rolls down so it does not press behind the knees
  const roll=(x,y,z)=>[x,y-(z>.08?Math.pow((z-.08)/.17,2)*.026:0)+x*x*.12,z],o=ring(.5,.49,.13,6,4);
  P.put(warp(k,slab(ring(.45,.44,.12,5,3),.018,.006),roll),b,0,.434,.01).put(warp(k,pad(o,.068,.03,.006,.004),roll),u,0,.448,.012);
  // the back: hollow from side to side, forward at the waist
  const s=sect(20,.62),spine=y=>-.232+.03*Math.exp(-Math.pow((y-.66)/.1,2))-(y-.55)*.16,rings=[],hw=y=>.222-.03*Math.pow((y-.62)/.4,2);
  for(let j=0;j<=16;j++){const t=sin((j/16*2-1)*PI/2),z=full(t,10),y=.785+t*.235,w=hw(y)*(.62+.38*z);rings.push(s.map(q=>{const x=q[0]*w;return[x,y,spine(y)+q[1]*.024*z+.055*(x*x)/.05];}));}
  P.put(loft(k,rings),u);
  P.put(limb(k,[[0,.41,-.12],[0,.412,-.235],[0,.47,-.292],[0,.62,-.268],[0,.765,-.3]],t=>[mix(.034,.02,t),mix(.011,.009,t)],{seg:14,sides:8,up:[0,.3,1],sq:.7}),b);
  [-1,1].forEach(e=>{P.put(limb(k,[[0,.72,-.28],[e*.09,.755,-.284],[e*.165,.81,-.264]],t=>[.0075,mix(.016,.009,t)],{seg:7,sides:7,up:[0,1,0]}),b);
    P.put(limb(k,[[e*.1,.428,-.03],[e*.24,.43,-.03],[e*.287,.47,-.035],[e*.29,.655,-.045]],t=>[.0085,.017],{seg:12,sides:8,up:[0,0,1],sq:.75}),b);
    const a=sect(12,.7),r=[];for(let j=0;j<=10;j++){const t=sin((j/10*2-1)*PI/2),z=full(t,5);r.push(a.map(q=>[e*.29+q[0]*.034*(z?.2+.8*z:0),.666+q[1]*.012*z-t*t*.006,t*.128]));}P.put(loft(k,r),b);});}
function perch(k,P){const w=k.mat('wood','wood'),u=k.mat('main','velvet'),o=oval(.375,.31,2.6,36),dip=(x,y,z)=>[x,y+x*x*.5,z];
  P.put(warp(k,slab(oval(.35,.287,2.6,32),.022,.006),dip),w,0,.66,0).put(warp(k,pad(o,.046,.02,.004,.003),dip),u,0,.678,0);
  [[-1,1],[1,1],[-1,-1],[1,-1]].forEach(q=>P.put(leg(k,[q[0]*.185,q[1]*.17],[q[0]*.115,.672,q[1]*.095],.0125,.019),w));
  // the foot rail joins the legs a third of the way up
  P.put(limb(k,ring(.334,.298,.02,2).map(q=>[q[0],.24,q[1]]),.0078,{loop:true,seg:40,sides:7,up:[0,1,0]}),k.mat('metal','brass'));}

/* ---------- things on a desk ---------- */
function monitor(k,w,h){const B=parts(k),s=k.mat('steel','metal');B.put(k.box(w,h,.009,.004),k.mat('black','powder'),0,0,.0015).put(k.box(w-.002,h-.002,.01,.004),s,0,0,-.0035).put(k.box(w*.5,h*.52,.026,.012),s,0,-h*.02,-.012).put(own(new THREE.PlaneGeometry(w-.012,h-.014)),k.monitor,0,.001,.0064);return B;}
function keyboard(k,P,x,y,z,ry,w){const B=parts(k),m=k.mat('white','paint'),c=.0186,n=Math.round((w-.012)/c),key=new THREE.BoxGeometry(c-.003,.005,c-.003);
  B.put(slab(ring(w,.128,.01,3),.011,.003),k.mat('steel','metal'));
  for(let r=0;r<6;r++)for(let i=0;i<n;i++){const X=(i-(n-1)/2)*c,Z=(r-2.5)*c+.0;if(r===5&&i>3&&i<9){if(i===6)B.put(new THREE.BoxGeometry(c*5-.003,.005,c-.003),m,X,.0125,Z);continue;}B.put(key,r===0||i===n-1?k.mat('#c9c8c3','paint'):m,X,.0125,Z);}
  P.set(B,[[x,y,z,ry,1,.05]]);}
function mouse(k,P,x,y,z,ry){P.put(warp(k,pad(oval(.06,.108,2.6,20),.018,.008,.014),(a,b,c)=>[a,b*(1-c*2.2),c]),k.mat('white','gloss'),x,y,z,0,ry);}
// sheets with a flat's plan and some writing on them
function papers(k,P,x,y,z,ry){const plan=k.picture('tables-plan',360,508,(g,w,h)=>{g.fillStyle='#fbf9f3';g.fillRect(0,0,w,h);g.strokeStyle='#3b4350';g.lineWidth=5;g.strokeRect(50,50,260,250);g.beginPath();g.moveTo(50,170);g.lineTo(150,170);g.moveTo(190,170);g.lineTo(310,170);g.moveTo(190,50);g.lineTo(190,170);g.moveTo(170,300);g.lineTo(170,230);g.stroke();
      g.lineWidth=1.5;g.beginPath();g.arc(150,170,40,0,PI/2);g.moveTo(170,230);g.arc(170,230,36,PI,PI*1.5);g.stroke();g.strokeRect(66,66,70,48);g.strokeRect(210,190,80,34);g.strokeRect(220,240,60,40);g.fillStyle='#8b929c';for(let i=0;i<9;i++)g.fillRect(50,336+i*15,i%4===3?120:220+(i*37)%40,4);},{roughness:.95});
  [[0,0,.0,0],[.012,.006,.05,.001],[-.03,.02,-.13,.002]].forEach((q,i)=>P.put(k.box(.21,.0008,.297,0),k.mat('paper','matte'),x+q[0],y+.0004+q[3],z+q[1],0,ry+q[2]).put(own(new THREE.PlaneGeometry(.209,.296)),plan,x+q[0],y+.001+q[3],z+q[1],-PI/2,0,ry+q[2]));
  P.put(k.rod([x+.05,y+.0075,z-.06],[x-.02,y+.0075,z+.06],.0045,.0045,8),k.mat('accent','gloss')).put(k.rod([x-.02,y+.0075,z+.06],[x-.0265,y+.0065,z+.071],.0045,.001,8),k.mat('steel','metal'));}
// an arm lamp: the arms reach toward +x
function armLamp(k){const B=parts(k),m=k.mat('metal','brass'),s=k.mat('accent','ceramic'),A=[0,.028,0],E=[-.12,.3,0],H=[.17,.435,0];
  B.put(disc(.082,.018,.005,32),k.mat('dark','powder'),0,.009,0).put(k.cyl(.009,.009,.02,12),m,0,.024,0);
  [-1,1].forEach(z=>B.put(k.rod([A[0],A[1],z*.008],[E[0],E[1],z*.008],.0034,.0034,8),m).put(k.rod([E[0],E[1],z*.008],[H[0],H[1],z*.008],.0034,.0034,8),m));
  [A,E,H].forEach(q=>B.put(k.cyl(.0095,.0095,.026,14),m,q[0],q[1]+(q===A?.006:0),q[2],PI/2));
  const S=parts(k);S.put(spin([[.066,-.058],[.0675,-.056],[.058,-.03],[.04,.004],[.022,.018],[.018,.03],[0,.032]],32),s).put(spin([[0,.029],[.0155,.028],[.02,.016],[.038,.002],[.0565,-.031],[.0655,-.057]],32),k.mat('white','ceramic')).put(k.ball(.023,14),k.glow,0,-.018,0).put(k.cyl(.012,.012,.02,12),m,0,.038,0);
  B.set(S,[[H[0]+.014,H[1]-.034,0,0,1,0,.32]]);return B;}
function laptop(k,P,x,y,z,ry){const B=parts(k),m=k.mat('steel','metal'),o=ring(.312,.218,.012,4),a=.33;
  B.put(slab(o,.011,.003),m,0,.002,0);
  const keys=k.picture('tables-keys',512,360,(g,w,h)=>{g.fillStyle='#b9bbbf';g.fillRect(0,0,w,h);g.fillStyle='#17181b';g.fillRect(26,16,w-52,186);g.fillStyle='#2b2d31';for(let r=0;r<6;r++)for(let i=0;i<14;i++){const u=(w-60)/14;if(r===5&&i>3&&i<9){if(i===4)g.fillRect(30+i*u,20+r*30,u*5-4,26);continue;}g.fillRect(30+i*u,20+r*30,u-4,r?26:20);}
    g.fillStyle='#a9acb1';g.fillRect(w*.31,218,w*.38,126);},{roughness:.55,metalness:.2});
  B.put(own(new THREE.PlaneGeometry(.296,.205)),keys,0,.0133,.002,-PI/2);
  const L=parts(k);L.put(k.box(.312,.208,.006,.0028),m,0,.104,0).put(own(new THREE.PlaneGeometry(.306,.202)),k.mat('black','gloss'),0,.104,.0032).put(own(new THREE.PlaneGeometry(.294,.184)),k.monitor,0,.107,.0036);
  B.set(L,[[0,.011,-.109,0,1,-a]]);P.set(B,[[x,y,z,ry]]);}

/* ---------- coffee tables ---------- */
piece('coffeeDrum',{name:'Marble drum table',cat:'coffee',w:.9,d:.9,h:.72,tint:'metal',build(k){const P=start(k),H=.37;
  // brushed round the drum: fine streaks drawn over the metal's colour
  const brushed=k.pictureOf('tables-brushed',512,512,(g,w,h,c)=>{const r=dice(9);g.fillStyle=c('metal');g.fillRect(0,0,w,h);for(let i=0;i<3200;i++){const y=r()*h,x=r()*w,l=60+r()*260,v=r()>.45?255:0;g.fillStyle='rgba('+v+','+v+','+v+','+(.008+r()*.028)+')';g.fillRect(x,y,l,.7);g.fillRect(x-w,y,l,.7);}},{metalness:.92,roughness:.3});
  P.put(k.cyl(.285,.285,.022,48),k.mat('dark','powder'),0,.011,0);
  P.put(own(k.lathe([[.0,.018],[.318,.018],[.318,.018],[.322,.022],[.322,.03],[.3,.09],[.284,.17],[.284,.2],[.298,.27],[.318,.325],[.318,.332],[.314,.336],[.314,.336],[0,.336]],80)),brushed);
  const o=oval(.9,.9,2,96),m=[[0,0,0],[.022,0],[.022,0]];for(let i=1;i<=7;i++){const a=i/8*PI;m.push([.022-.022*sin(a)*1,.017-.017*cos(a)]);}m.push([.022,.034],[0,.034,0]);
  P.put(veined(turn(o,m)),k.mat('stone','marble'),0,H-.034,0);
  P.put(pot(k,[[0,0],[.05,0],[.05,0],[.052,.003],[.03,.012],[.028,.02],[.075,.036],[.118,.062],[.128,.082],[.126,.0845],[.122,.082],[.11,.064],[.07,.044],[0,.034]],36),k.mat('white','ceramic'),.13,H,-.07);
  posy(k,P,.13,H+.08,-.07,.125,16,4,[['white','#d9b44a'],['#e0a592','#d9b44a'],['white','#d9b44a'],['#a8584a','#6c2c28']]);
  const b=k.mat('metal','brass');candle(k,P,-.2,H,-.06,.15,.19,b);candle(k,P,-.255,H,.06,.09,.17,b);candle(k,P,-.145,H,.07,.055,.13,b);
  P.done();}});
piece('coffeeOval',{name:'Oval coffee table',cat:'coffee',w:1.2,d:.62,h:.67,tint:'wood',build(k){const P=start(k),H=.4,w=k.mat('wood','wood'),b=k.mat('metal','brass');
  P.put(slab(oval(1.2,.62,2.55,96),.036,.005,.034),w,0,H-.036,0);
  P.put(k.box(.74,.034,.05,.006),w,0,H-.052,0);[-1,1].forEach(s=>P.put(k.box(.05,.034,.38,.006),w,s*.36,H-.052,0));
  [[-1,1],[1,1],[-1,-1],[1,-1]].forEach(q=>{const f=[q[0]*.47,q[1]*.24],t=[q[0]*.36,H-.036,q[1]*.165],z=.045/t[1],m=[mix(f[0],t[0],z),mix(f[1],t[2],z)];
    P.put(leg(k,f,[m[0],.045,m[1]],.0115,.0128,0,16),b).put(leg(k,m,t,.0135,.024,.045,16),w);});
  // a cane shelf hung between the legs, for magazines
  const y=.165,t=y/(H-.036),fx=mix(.47,.36,t),fz=mix(.24,.165,t),o=ring(fx*2+.012,fz*2+.012,.045,5,2);
  P.put(limb(k,ring(fx*2-.016,fz*2-.016,.045,4,3).map(q=>[q[0],y,q[1]]),t=>[.011,.0125],{loop:true,seg:60,sides:8,up:[0,1,0],sq:.8}),w).put(slab(ring(fx*2-.02,fz*2-.02,.045,5),.004,.0018),k.mat('cane','cane'),0,y+.001,0);
  pile(k,P,-.12,y+.005,.01,PI/2+.1,[[.21,.28,.007,'soft'],[.21,.28,.006,'accent2',2,-.07]]);
  pile(k,P,-.27,H,.01,.12,[[.23,.31,.03,'dark'],[.21,.28,.026,'main',null,-.1],[.185,.25,.022,'accent',1,.12]]);
  // a loop with half a twist in it, on a block of stone
  const R=.088,s=sect(14,.85),rings=[],n=56;for(let i=0;i<=n;i++){const a=i/n*PI*2,tw=i/n*PI,c=cos(tw),d=sin(tw);rings.push(s.map(q=>{const u=q[0]*.036,v=q[1]*.0135,r=R+u*c-v*d,z=u*d+v*c;return[cos(a)*r,sin(a)*r*1.08,z];}));}
  const tile=k.mat('soft','plaster'),g=loft(k,rings);P.put(g,tile,.29,H+.036+R*1.08+.013,-.03,0,-.5);
  P.put(slab(ring(.13,.085,.004,2),.038,.003),k.mat('stone','marble'),.29,H,-.03,0,-.5);
  P.put(bowl(k,.055,.03,.004,30),k.mat('accent2','ceramic'),.1,H,.13);
  P.done();}});
piece('coffeePair',{name:'Nesting tables',cat:'coffee',w:1.15,d:.8,h:.85,tint:'wood',solid:[[-.57,-.4,.16,.34],[.04,-.14,.57,.4]],build(k){const P=start(k),b=k.mat('metal','brass'),w=k.mat('wood','wood'),A=[-.205,-.03,.37,.43],B=[.305,.13,.27,.335],r=dice(3);
  // the tall one: marble let into a metal rim on three thin legs, set so the low one slides in between two of them
  P.put(spin([[A[2]-.004,-.026],[A[2]-.001,-.024],[A[2],-.02],[A[2],0],[A[2]-.001,.003],[A[2]-.004,.004],[A[2]-.007,.002],[A[2]-.007,-.004]],64),b,A[0],A[3],A[1]).put(k.cyl(A[2]-.004,A[2]-.004,.004,60),b,A[0],A[3]-.024,A[1]).put(veined(k.cyl(A[2]-.006,A[2]-.006,.02,72)),k.mat('stone','marble'),A[0],A[3]-.012,A[1]);
  for(let i=0;i<3;i++){const a=1.344+i*PI*2/3,x=cos(a),z=sin(a);P.put(leg(k,[A[0]+x*.318,A[1]+z*.318],[A[0]+x*.24,A[3]-.024,A[1]+z*.24],.0085,.0115,0,14),b);}
  P.put(hoop(k,.274,.0055,.19,A[0],A[1],44),b);
  // the low one: a reeded drum
  P.put(turn(reeds(B[2]-.028,44,.012,4),[[0,.012,0],[0,.012,1],[0,.012,1],[0,B[3]-.03,1]],true),w,B[0],0,B[1]).put(k.cyl(B[2]-.04,B[2]-.04,.014,36),k.mat('dark','powder'),B[0],.007,B[1]).put(slab(oval(B[2]*2,B[2]*2,2,72),.032,.008),w,B[0],B[3]-.032,B[1]);
  // dressing
  const v=pot(k,[[0,0],[.045,0],[.045,0],[.05,.004],[.074,.04],[.08,.075],[.066,.115],[.032,.142],[.024,.16],[.029,.178],[.026,.18],[.02,.162],[.026,.142],[0,.13]],36);P.put(v,k.mat('dark','ceramic'),A[0]-.1,A[3],A[1]-.09);
  const lf=blade(.058,.017,.15,-.35,.3),m=[k.mat('leaf','leaf'),k.mat('leaf2','leaf')];[[.3,.27,.35],[1.7,.25,.6],[2.9,.24,.5],[4.1,.27,.75],[5.2,.22,.5],[.9,.17,.9]].forEach((q,i)=>sprig(k,P,A[0]-.1,A[3]+.15,A[1]-.09,q[0],q[1],q[2],15,lf,m[i%2],r,.12));
  pile(k,P,A[0]+.09,A[3],A[1]+.13,-.35,[[.2,.27,.026,'main'],[.18,.24,.02,'soft',0,.14]]);
  cup(k,P,B[0]+.06,B[3],B[1]+.09,-.6,'white');P.put(bowl(k,.075,.04,.004,36),k.mat('accent2','ceramic'),B[0]+.085,B[3],B[1]-.1);
  P.done();}});
piece('coffeeBlock',{name:'Oak coffee table',cat:'coffee',w:1.2,d:.6,h:.56,tint:'wood',build(k){const P=start(k),H=.365,w=k.mat('wood','wood'),e=k.mat('wood2','wood'),r=dice(6);
  P.put(slab(ring(1.2,.6,.055,8),.046,.009),w,0,H-.046,0);
  [[-1,1],[1,1],[-1,-1],[1,-1]].forEach(q=>{P.put(slab(ring(.088,.088,.03,6),H-.046,.004),w,q[0]*.535,0,q[1]*.235);
    P.put(k.box(.05,.0024,.034,0),e,q[0]*.535,H-.0004,q[1]*.235);});   // the legs' tenons come through the top
  // the shelf: two rails and slats
  [-1,1].forEach(s=>P.put(k.box(.99,.034,.022,.005),w,0,.112,s*.235));P.put(k.box(.022,.034,.39,.005),w,-.535,.112,0).put(k.box(.022,.034,.39,.005),w,.535,.112,0);
  for(let i=0;i<18;i++)P.put(k.box(.036,.014,.49,.004),w,(i-8.5)*.056,.134,0);
  const y=.142;
  // a basket with a folded throw in it
  const wk=k.mat('cane','wicker');P.put(turn(ring(.34,.3,.06,6,2),[[0,0,.0],[.02,0],[.02,0],[.006,.02],[0,.06],[-.004,.115],[-.004,.115],[.006,.12],[.008,.115],[.012,.02],[.02,.01,0]]),wk,.27,y,0).put(cord(k,ring(.345,.305,.06,6,2),y+.118,.0065),wk,.27,0,0);
  [[0,.06,.0],[.004,.092,.05],[-.004,.12,-.04]].forEach((q,i)=>P.put(k.box(.3,.034,.25,.0165,.006),k.mat(i===1?'accent':'soft','knit'),.27+q[0],y+q[1],0,0,q[2]));
  pile(k,P,-.24,y,.0,PI/2+.05,[[.23,.3,.022,'main'],[.22,.29,.026,'soft',null,.06],[.2,.27,.02,'dark',null,-.05]]);
  // the tray and what is on it
  P.put(turn(ring(.42,.28,.05,7,1),[[0,0,0],[.004,0],[.004,0],[0,.004],[0,.026],[.002,.028],[.006,.028],[.008,.026],[.008,.01],[.012,.008],[0,.008,0]]),k.mat('dark','lacquer'),.27,H,-.02);
  P.put(pot(k,[[0,0],[.036,0],[.036,0],[.04,.004],[.055,.04],[.052,.078],[.042,.092],[.0385,.092],[.045,.078],[.0,.07]],32),k.mat('clay','plaster'),.35,H+.008,-.055);
  const lf=blade(.046,.03,.5,-.5,.25),lm=[k.mat('leaf2','leaf'),k.mat('leaf','leaf')];for(let i=0;i<8;i++)sprig(k,P,.35,H+.085,-.055,i*.83,.07+r()*.05,.5+r()*.7,6,lf,lm[i%2],r,.35);
  P.put(spin([[0,0],[.032,0],[.034,.003],[.034,.07],[.032,.072],[.03,.07],[.03,.052],[0,.052]],28),k.mat('soft','ceramic'),.2,H+.008,.03).put(k.cyl(.0012,.0012,.012,5),k.mat('black','matte'),.2,H+.066,.03).put(k.box(.052,.014,.034,.0016),k.mat('accent2','paint'),.29,H+.015,.06,0,.5);
  pile(k,P,-.3,H,.03,PI/2-.12,[[.24,.32,.032,'soft'],[.2,.27,.026,'accent',0,.1]]);
  // a string of wooden beads left on the books
  const bd=[];for(let i=0;i<22;i++){const a=i/22*PI*2,q=.062+.012*sin(a*3);bd.push([-.3+cos(a)*q*1.25,H+.058+.0085,.03+sin(a)*q]);}const bl=k.ball(.0088,8);bd.forEach(q=>P.put(bl,k.mat('wood','lacquer'),q[0],q[1],q[2]));
  P.done();}});
piece('sideTable',{name:'Side table',cat:'coffee',w:.42,d:.42,h:.61,tint:'accent',build(k){const P=start(k),H=.52,m=k.mat('accent','lacquer');
  P.put(pot(k,[[0,0],[.142,0],[.142,0],[.148,.004],[.149,.012],[.143,.02],[.11,.03],[.062,.05],[.04,.078],[.034,.098],[.034,.098],[.041,.103],[.0415,.11],[.036,.116],[.036,.116],[.062,.138],[.076,.172],[.077,.2],[.066,.234],[.038,.258],[.038,.258],[.043,.263],[.043,.27],[.036,.276],[.036,.276],[.036,.33],[.046,.4],[.07,.452],[.11,.482],[.15,.494],[.15,.494],[0,.494]],48),m);
  P.put(spin([[0,0],[.19,0],[.203,.004],[.2095,.013],[.2075,.0215],[.202,.026],[.202,.026],[.198,.0245],[.194,.021],[0,.021]],64),m,0,H-.026,0);
  const y=pile(k,P,-.055,H-.005,-.035,.35,[[.15,.215,.024,'soft'],[.14,.2,.018,'main',2,-.12]]);cup(k,P,.108,H-.005,.062,-.5,'white');
  // reading glasses on the book
  const g=k.mat('black','gloss');[-1,1].forEach(s=>P.put(k.torus(.021,.0016,22),g,-.05+s*.025,y+.021,-.035+.0,0,0,0).put(limb(k,[[-.05+s*.046,y+.026,-.035],[-.05+s*.047,y+.027,-.09],[-.05+s*.045,y+.004,-.14]],.0014,{seg:8,sides:5,up:[1,0,0]}),g));P.put(limb(k,[[-.054,y+.024,-.035],[-.05,y+.027,-.034],[-.046,y+.024,-.035]],.0014,{seg:4,sides:5}),g);
  P.done();}});

/* ---------- dining: chairs tucked in, each turned a little differently ---------- */
piece('diningRound',{name:'Round table for four',cat:'dining',w:1.93,d:1.93,h:1.2,solid:[[-.55,-.55,.55,.55],[-.3,-.98,.3,.98],[-.98,-.3,.98,.3]],
  seat:{at:[[0,.5,.66],[0,.5,-.66],[.66,.5,0],[-.66,.5,0]],eye:[0,1.14,-.66],pit:-.14},build(k){const P=start(k),C=parts(k),w=k.mat('wood','wood'),H=.745,r=dice(12);
  hugChair(k,C);P.set(C,[[0,0,-.668,.03],[.665,0,.0,-PI/2-.04],[0,0,.672,PI-.05],[-.67,0,0,PI/2+.03]]);
  P.put(slab(oval(1.1,1.1,2,72),.034,.005,.04),w,0,H-.034,0);
  // a reeded column that spreads toward the top and the floor
  const c=[[0,.03,0]];for(let i=0;i<=7;i++){const t=i/7;c.push([0,.03+t*(H-.07),1+.5*Math.pow(abs(t-.45)/.55,2.6)]);}P.put(turn(reeds(.105,24,.012,3),c,true),w).put(slab(oval(.58,.58,2,44),.03,.01),w).put(k.cyl(.235,.235,.018,40),w,0,H-.042,0);
  P.put(pot(k,[[0,0],[.05,0],[.05,0],[.054,.003],[.082,.05],[.088,.1],[.074,.16],[.044,.2],[.036,.225],[.044,.246],[.041,.248],[.031,.226],[.036,.2],[0,.19]],30),k.mat('soft','plaster'),.0,H,-.02);
  const lf=blade(.058,.042,.3,-.3,.18),m=[k.mat('leaf','leaf'),k.mat('leaf2','leaf')];[[.2,.2,.45],[1.3,.23,.75],[2.4,.19,.5],[3.5,.22,.85],[4.5,.23,.55],[5.5,.2,.8]].forEach((q,i)=>sprig(k,P,0,H+.225,-.02,q[0],q[1],q[2],10,lf,m[i%2],r,.2));
  P.set(bloom(k,'#e3a792','#d9b44a'),[[.9,.13,.8,.04],[-1.2,.16,.6,.036],[3,.17,.35,.034]].map(q=>sprig(k,P,0,H+.225,-.02,q[0],q[1],q[2],3,lf,m[0],r,.35)(q[3])));
  P.put(bowl(k,.085,.045,.005,30),k.mat('accent2','ceramic'),.23,H+.012,.12).put(slab(oval(.2,.2,2,40),.012,.004),k.mat('wood2','wood'),.23,H-.0,.12);
  P.done();}});
piece('diningOak',{name:'Oak table for six',cat:'dining',w:1.63,d:1.78,h:1.1,
  seat:{at:[[-.48,.5,.63],[0,.5,.63],[.48,.5,.63],[-.48,.5,-.63],[0,.5,-.63],[.48,.5,-.63]],eye:[0,1.15,-.64],pit:-.14},build(k){const P=start(k),C=parts(k),w=k.mat('wood','wood'),H=.75,r=dice(21);
  frameChair(k,C,{back:'pad'});const at=[];[-1,1].forEach(s=>[-.48,0,.48].forEach(x=>at.push([x+(r()-.5)*.02,0,s*(.612+r()*.008),(s>0?PI:0)+(r()-.5)*.07])));P.set(C,at);
  P.put(slab(ring(1.6,.86,.05,8),.04,.006,.024),w,0,H-.04,0);
  [[-1,1],[1,1],[-1,-1],[1,-1]].forEach(q=>P.put(leg(k,[q[0]*.742,q[1]*.375],[q[0]*.725,H-.038,q[1]*.36],.0215,.035,0,20),w));
  [-1,1].forEach(s=>P.put(k.box(1.4,.062,.022,.005),w,0,H-.07,s*.35).put(k.box(.022,.062,.66,.005),w,s*.715,H-.07,0));
  runner(k,P,.8,H,.17,.34,k.mat('soft','linen'),k.mat('accent2','linen'));
  P.put(bowl(k,.15,.075,.008,48),k.mat('wood2','wood'),.02,H+.004,0);fruit(k,P,.02,H+.012,0,3);
  const b=k.mat('metal','brass');candle(k,P,-.36,H+.004,.03,.13,.2,b);candle(k,P,-.45,H+.004,-.045,.08,.2,b);candle(k,P,.42,H+.004,.0,.105,.2,b);
  P.done();}});
piece('diningWish',{name:'Timber table for four',cat:'dining',w:1.45,d:1.7,h:1.1,tint:'wood2',
  seat:{at:[[-.35,.48,.58],[.35,.48,.58],[-.35,.48,-.58],[.35,.48,-.58]],eye:[-.35,1.13,-.6],pit:-.14,yaw:.12},build(k){const P=start(k),C=parts(k),w=k.mat('wood','wood'),H=.745,r=dice(17);
  bentChair(k,C);P.set(C,[[-.345,0,-.582,.05],[.35,0,-.578,-.04],[-.35,0,.58,PI+.04],[.342,0,.582,PI-.05]]);
  // two A-shaped frames and a long rail between them, held by wedges
  P.put(slab(oval(1.45,.84,5.5,96),.034,.005,.03),w,0,H-.034,0);
  [-1,1].forEach(s=>{P.put(k.box(.06,.034,.6,.01),w,s*.49,H-.05,0).put(k.box(.03,.05,.235,.006),w,s*.49,.42,0);[-1,1].forEach(z=>P.put(leg(k,[s*.52,z*.31],[s*.49,H-.045,z*.075],.014,.0235,0,16),w));
    P.put(k.box(.011,.075,.022,.003),k.mat('wood2','wood'),s*.522,.42,0,0,0,s*.06);});P.put(k.box(1.12,.044,.024,.006),w,0,.42,0);
  // a jug of eucalyptus, bowls and a folded cloth
  const j=k.mat('white','ceramic');P.put(pot(k,[[0,0],[.048,0],[.048,0],[.052,.004],[.07,.045],[.072,.085],[.054,.135],[.043,.165],[.05,.196],[.047,.197],[.039,.166],[.048,.135],[0,.12]],34),j,-.16,H,-.04).put(limb(k,[[-.11,H+.172,-.04],[-.066,H+.17,-.04],[-.055,H+.12,-.04],[-.095,H+.07,-.04]],t=>[.007,.0045],{seg:10,sides:7,up:[1,0,.01]}),j);
  const lf=blade(.05,.046,.2,-.1,.12),m=[k.mat('#7f9c86','leaf'),k.mat('leaf2','leaf')];[[.3,.17,.6],[1.5,.16,1],[2.6,.17,.7],[3.6,.16,.9],[4.7,.18,.6],[5.6,.14,1.1]].forEach((q,i)=>sprig(k,P,-.16,H+.17,-.04,q[0],q[1],q[2],11,lf,m[i%3?0:1],r,.15));
  const cl=k.mat('soft','linen');P.put(k.box(.23,.007,.31,.0034),cl,.22,H+.0036,.02,0,.25).put(k.box(.228,.007,.3,.0034),cl,.221,H+.0102,.022,0,.27);
  P.put(bowl(k,.105,.052,.005),k.mat('accent2','ceramic'),.22,H+.0138,.02).put(bowl(k,.1,.052,.005),j,.221,H+.0268,.02);
  P.done();}});
piece('diningTwo',{name:'Table for two',cat:'dining',w:.75,d:1.54,h:1.01,solid:[[-.37,-.37,.37,.37],[-.24,-.77,.24,.77]],
  seat:{at:[[0,.5,.52],[0,.5,-.52]],eye:[0,1.14,-.53],pit:-.14},build(k){const P=start(k),C=parts(k),H=.74,f=k.mat('dark','powder'),b=k.mat('metal','brass'),r=dice(5);
  cafeChair(k,C);P.set(C,[[0,0,-.507,.06],[.0,0,.507,PI-.05]]);
  P.put(veined(k.cyl(.37,.37,.022,80)),k.mat('stone','marble'),0,H-.0125,0).put(spin([[.366,-.026],[.374,-.026],[.375,-.024],[.375,-.0025],[.373,-.0008],[.3695,-.0012]],64),b,0,H,0);
  P.put(pot(k,[[0,0],[.215,0],[.215,0],[.222,.004],[.222,.012],[.21,.018],[.12,.028],[.06,.046],[.036,.075],[.03,.1],[.03,.1],[.04,.106],[.04,.116],[.028,.122],[.028,.122],[.023,.3],[.024,.58],[.036,.62],[.036,.62],[.044,.626],[.044,.638],[.036,.644],[.05,.68],[.11,.706],[.15,.712],[.15,.716],[0,.716]],44),f);
  cup(k,P,-.13,H,-.17,.7,'white');cup(k,P,.14,H,.17,3.7,'white');
  // croissants on a plate
  P.put(spin([[0,.002],[.06,.002],[.098,.012],[.1,.0145],[.097,.015],[.06,.007],[0,.006]],36),k.mat('soft','ceramic'),.15,H,-.08);
  const cr=k.mat('#b87a3c','plaster'),g=limb(k,[[-.055,.0,.03],[-.036,.004,-.004],[0,.006,-.018],[.036,.004,-.004],[.055,.0,.03]],t=>{const a=sin(PI*(.06+t*.88)),c=1.1-.2*((abs(t-.5)*6+.5)%1);return[.022*a*c,.019*a*c];},{seg:30,sides:8,up:[0,1,0]});P.put(g,cr,.135,H+.026,-.085,0,.6).put(g,cr,.178,H+.029,-.05,.0,3.9,.25);
  P.put(pot(k,[[0,0],[.026,0],[.026,0],[.029,.003],[.04,.03],[.036,.055],[.014,.082],[.0115,.12],[.015,.13],[.0125,.131],[.009,.12],[0,.09]],26),k.mat('accent','ceramic'),-.07,H,.08);
  const lf=blade(.055,.02,.4,-.4,.3);P.set(bloom(k,'#e3a792','#d9b44a'),[[.5,.12,.4,.03],[3.4,.095,.7,.026]].map(q=>sprig(k,P,-.07,H+.12,.08,q[0],q[1],q[2],5,lf,k.mat('leaf','leaf'),r,.2)(q[3])));
  P.done();}});

/* ---------- desks: the back edge at -z, the chair at +z ---------- */
piece('deskWork',{name:'Work desk',cat:'desks',w:1.4,d:1.32,h:1.25,solid:[[-.7,-.66,.7,0],[-.45,0,.21,.66]],seat:{at:[[-.12,.5,.3]],eye:[-.12,1.16,.22],pit:-.12,yaw:PI},build(k){const P=start(k),C=parts(k),w=k.mat('wood','wood'),f=k.mat('dark','powder'),H=.74,Z=-.33;
  officeChair(k,C);P.set(C,[[-.12,0,.325,PI+.22]]);
  P.put(slab(ring(1.4,.66,.03,6),.026,.005),w,0,H-.026,Z);
  // two steel frames under the top, and a pair of drawers on the right
  [-1,1].forEach(s=>P.put(limb(k,[[0,-.27],[H-.16,-.27],[H-.1,-.27],[H-.058,-.257],[H-.045,-.215],[H-.045,-.15],[H-.045,.15],[H-.045,.215],[H-.058,.257],[H-.1,.27],[H-.16,.27],[0,.27]].map(q=>[s*.62,q[0],Z+q[1]]),.0135,{seg:52,sides:8,sq:.7,up:[1,0,0],floor:0}),f));
  P.put(k.box(1.22,.03,.022,.004),f,0,H-.042,Z-.225).put(k.box(1.22,.03,.022,.004),f,0,H-.042,Z+.2);
  P.put(k.box(.36,.27,.5,.006),w,.415,H-.195,Z-.0).put(k.box(.35,.006,.49,0),k.mat('black','matte'),.415,H-.057,Z);
  [0,1].forEach(i=>{P.put(k.box(.35,.128,.016,.004),w,.415,H-.125-i*.133,Z+.256).put(k.box(.11,.007,.018,.003),k.mat('metal','brass'),.415,H-.073-i*.133,Z+.268);});
  // desk pad, screen, keyboard
  P.put(slab(ring(.78,.34,.02,5),.003,.0012),k.mat('soft','leather'),-.1,H,Z+.13);keyboard(k,P,-.15,H+.004,Z+.13,.0,.43);mouse(k,P,.17,H+.003,Z+.14,-.12);
  P.set(monitor(k,.62,.365),[[-.12,H+.315,Z-.12,0,1,-.04]]);
  const st=k.mat('steel','metal');P.put(slab(ring(.24,.19,.02,5),.008,.003),st,-.12,H,Z-.16).put(limb(k,[[-.12,H+.004,Z-.2],[-.12,H+.17,Z-.19],[-.12,H+.3,Z-.158]],t=>[.026,.0065],{seg:8,sides:10,sq:.6,cap:0}),st);
  P.set(armLamp(k),[[.57,H,Z-.2,PI-.35]]);
  papers(k,P,.45,H,Z+.12,-.14);cup(k,P,-.57,H,Z+.06,2.4,'accent2');
  pile(k,P,-.54,H,Z-.17,.06,[[.17,.24,.02,'main'],[.16,.23,.026,'soft',null,.05],[.14,.2,.016,'accent',1,-.12]]);
  P.done();}});
piece('deskWrite',{name:'Writing desk',cat:'desks',w:1.15,d:1.17,h:1.1,solid:[[-.57,-.58,.57,0],[-.25,0,.25,.58]],seat:{at:[[0,.5,.29]],eye:[0,1.14,.2],pit:-.16,yaw:PI},build(k){const P=start(k),C=parts(k),w=k.mat('wood','wood'),b=k.mat('metal','brass'),H=.745,Z=-.295,r=dice(8);
  frameChair(k,C,{back:'board',cloth:'boucle'});P.set(C,[[0,0,.31,PI-.12]]);
  P.put(slab(ring(1.15,.57,.045,7),.026,.006,.014),w,0,H-.026,Z);
  // the box under the top: a drawer in the middle and one each side
  P.put(k.box(1.04,.1,.49,.008),w,0,H-.075,Z);[[-.352,.33],[0,.36],[.352,.33]].forEach(q=>P.put(k.box(q[1],.078,.012,.004),k.mat('wood2','wood'),q[0],H-.076,Z+.246).put(knob(k,.0105,.018),b,q[0],H-.076,Z+.26,PI/2));
  [[-1,1],[1,1],[-1,-1],[1,-1]].forEach(q=>{const f=[q[0]*.525,Z+q[1]*.245],t=[q[0]*.455,H-.12,Z+q[1]*.19],z=.05/t[1],m=[mix(f[0],t[0],z),mix(f[1],t[2],z)];P.put(leg(k,f,[m[0],.05,m[1]],.0105,.012,0,16),b).put(leg(k,m,t,.0125,.024,.05,16),w);});
  // a low shelf along the back for letters
  P.put(k.box(1.02,.012,.17,.004),w,0,H+.118,Z-.185).put(k.box(1.0,.112,.008,.002),w,0,H+.056,Z-.262);[-.5,-.2,.2,.5].forEach(x=>P.put(k.box(.012,.112,.165,.003),w,x,H+.056,Z-.185));
  [-1,1].forEach(s=>P.put(k.box(.284,.1,.012,.003),k.mat('wood2','wood'),s*.35,H+.056,Z-.108).put(knob(k,.009,.016),b,s*.35,H+.056,Z-.095,PI/2));
  P.put(k.box(.22,.004,.11,0),k.mat('paper','matte'),-.03,H+.004,Z-.2,0,.05).put(k.box(.16,.003,.1,0),k.mat('accent2','matte'),.03,H+.0078,Z-.19,0,-.1);
  laptop(k,P,-.02,H,Z+.05,.04);cup(k,P,.33,H,Z+.02,-.4,'white');
  book(k,P,-.36,H,Z+.08,.18,.13,.19,.013,'accent',null);P.put(k.rod([-.33,H+.0175,Z+.0],[-.37,H+.0175,Z+.14],.0042,.0042,8),b);
  // on the shelf: a small lamp, standing books, a vase
  const y=H+.124;P.put(spin([[0,0],[.05,0],[.052,.004],[.046,.01],[.012,.02],[.008,.04],[.008,.13],[0,.13]],28),b,-.4,y,Z-.185).put(pot(k,[[.086,.108],[.0885,.1085],[.0885,.1085],[.0885,.128],[.08,.16],[.06,.188],[.032,.205],[0,.21]],36),k.glow,-.4,y,Z-.185);
  let x=.2;[['main',.026,.2],['soft',.02,.19],['accent',.03,.21],['dark',.018,.18],['accent2',.024,.195]].forEach(q=>{stood(k,P,x+q[1]/2,y,Z-.185,q[2]*.66,q[2],q[1],q[0]);x+=q[1]+.0015;});
  P.put(pot(k,[[0,0],[.024,0],[.024,0],[.028,.003],[.044,.034],[.04,.06],[.018,.084],[.02,.1],[.017,.1],[.014,.084],[0,.07]],32),k.mat('clay','plaster'),.42,y,Z-.18);const lf=blade(.045,.014,.3,-.3,.3);[[.5,.13,.5],[2.2,.12,.6],[4.2,.14,.6]].forEach(q=>sprig(k,P,.42,y+.09,Z-.18,q[0],q[1],q[2],11,lf,k.mat('leaf2','leaf'),r,.1));
  P.done();}});
piece('deskStand',{name:'Standing desk',cat:'desks',w:1.5,d:1.3,h:1.52,solid:[[-.75,-.65,.75,.05],[-.17,.05,.27,.65]],seat:{at:[[0,.75,.4]],eye:[0,1.4,.3],pit:-.05,yaw:PI},build(k){const P=start(k),C=parts(k),w=k.mat('wood','wood'),f=k.mat('dark','powder'),bk=k.mat('black','matte'),H=1.04,Z=-.3,r=dice(14);
  perch(k,C);P.set(C,[[.05,0,.43,PI+.15]]);
  P.put(slab(ring(1.5,.7,.035,7),.026,.005),w,0,H-.026,Z);
  // two lifting columns: each a narrower tube standing in a wider one
  [-1,1].forEach(s=>{const x=s*.53;P.put(k.box(.07,.028,.62,.012),f,x,.022,Z).put(k.box(.075,.62,.055,.006),f,x,.345,Z-.04).put(k.box(.058,.36,.04,.004),k.mat('steel','metal'),x,.82,Z-.04).put(k.box(.06,.03,.56,.006),f,x,H-.042,Z);[-1,1].forEach(z=>P.put(k.cyl(.019,.019,.008,14),bk,x,.004,Z+z*.27));});
  P.put(k.box(1.0,.045,.03,.005),f,0,H-.05,Z-.04);
  // the cable tray under the back edge, open at the ends so the plugs show
  const tray=[[-.05,.0],[-.05,-.085],[.05,-.085],[.05,-.04]];for(let i=0;i<17;i++)P.put(limb(k,tray.map(q=>[-.36+i*.045,H-.032+q[1],Z-.24+q[0]]),.0022,{seg:9,sides:5,up:[1,0,0]}),f);
  [[-.05,-.03],[-.05,-.085],[0,-.085],[.05,-.085],[.05,-.04]].forEach(q=>P.put(k.rod([-.37,H-.032+q[0+1],Z-.24+q[0]],[.37,H-.032+q[1],Z-.24+q[0]],.0024,.0024,5),f));
  P.put(k.box(.42,.036,.05,.006),k.mat('white','paint'),-.05,H-.096,Z-.24);[0,1,2].forEach(i=>P.put(k.box(.036,.032,.034,.006),bk,-.2+i*.09,H-.066,Z-.24));
  P.put(limb(k,[[.25,H-.1,Z-.24],[.36,H-.1,Z-.25],[.42,H-.2,Z-.27],[.44,.5,Z-.29],[.43,.08,Z-.3],[.4,.007,Z-.31]],.0062,{seg:30,sides:6,up:[1,0,.2]}),bk).put(limb(k,[[-.2,H-.06,Z-.24],[-.25,H-.05,Z-.25],[-.15,H-.15,Z-.26],[.02,H-.13,Z-.27],[.1,H-.07,Z-.25]],.0035,{seg:22,sides:5,up:[0,0,1]}),bk);
  // two screens on one post
  const st=k.mat('steel','metal'),sy=H+.31;P.put(k.box(.09,.012,.09,.004),st,0,H+.006,Z-.28).put(k.cyl(.0165,.0165,.36,18),st,0,H+.18,Z-.28).put(disc(.02,.02,.004,18),st,0,H+.36,Z-.28);
  [-1,1].forEach(s=>{P.put(limb(k,[[0,sy-.005,Z-.28],[s*.14,sy-.005,Z-.305],[s*.29,sy-.005,Z-.215]],t=>[.0105,.017],{seg:10,sides:8,up:[0,1,0],sq:.7}),st);
    P.set(monitor(k,.565,.33),[[s*.288,sy,Z-.18+.0,-s*.2]]);});
  P.put(slab(ring(.86,.33,.02,5),.003,.0012),k.mat('main','leather'),0,H,Z+.16);keyboard(k,P,-.05,H+.004,Z+.17,0,.4);mouse(k,P,.27,H+.003,Z+.17,-.1);
  cup(k,P,-.56,H,Z+.14,2.6,'white');
  // headphones resting on a notebook, a plant in the corner
  const hx=.6,hz=Z+.05,hy=book(k,P,hx,H,hz,-.12,.16,.22,.014,'soft',null)+.0;P.put(limb(k,[[hx-.07,hy+.02,hz+.05],[hx-.074,hy+.02,hz-.02],[hx-.04,hy+.02,hz-.078],[hx,hy+.02,hz-.092],[hx+.04,hy+.02,hz-.078],[hx+.074,hy+.02,hz-.02],[hx+.07,hy+.02,hz+.05]],t=>[.0045,.012],{seg:24,sides:7,up:[0,1,0]}),bk);[-1,1].forEach(s=>P.put(disc(.036,.026,.01,20),bk,hx+s*.062,hy+.036,hz+.055,0,0,PI/2-.0).put(k.torus(.024,.0095,20),k.mat('dark','leather'),hx+s*.047,hy+.036,hz+.055,0,PI/2));
  P.put(spin([[0,0],[.045,0],[.047,.003],[.06,.085],[.058,.088],[.053,.084],[.05,.074],[0,.074]],36),k.mat('clay','plaster'),-.6,H,Z-.18).put(k.cyl(.05,.05,.004,20),k.mat('soil','matte'),-.6,H+.074,Z-.18);
  const lf=blade(.075,.045,.6,-.7,.2);for(let i=0;i<9;i++)sprig(k,P,-.6+(r()-.5)*.03,H+.07,Z-.18+(r()-.5)*.03,i*.72,.09+r()*.11,.4+r()*.35,4,lf,k.mat(i%2?'leaf':'leaf2','leaf'),r,.55);
  P.done();}});
})();
