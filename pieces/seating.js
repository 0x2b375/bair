/* Sofas and chairs. The first part is what soft things need beyond the kit: stuffed cushions with piped seams, shapes drawn
   through a row of outlines, bent wire, throws that hang. The pieces follow. See kit.js for how a piece is described. */
(function(){
'use strict';
const T=window.THREE,PI=Math.PI,sgn=Math.sign,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),mix=(a,b,t)=>a+(b-a)*t,ease=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
// a slow wobble, the same every time: the lumps and slack in anything stuffed
const wob=(x,y,z,s)=>(Math.sin(x*1.7+s*1.3+1.9*Math.sin(y*1.1+s))+Math.sin(y*2.3-s*2.1+1.7*Math.sin(z*1.3+s*.7))+Math.sin(z*1.9+s*.9+1.3*Math.sin(x*1.5-s)))/3;
// the kit does not say whether it builds for a phone, but its lathes have fewer sides when it does
const isLite=k=>k.lathe([[.1,0],[.1,.1]],10).parameters.segments<10;

/* ---------- shapes ---------- */
function geometry(P,I,uv){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));if(uv)g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(I);return g;}
// a closed shape's faces must look outward: if its volume comes out negative, turn them all round
function outward(P,I){let v=0;for(let t=0;t<I.length;t+=3){const a=I[t]*3,b=I[t+1]*3,c=I[t+2]*3;
    v+=P[a]*(P[b+1]*P[c+2]-P[b+2]*P[c+1])+P[a+1]*(P[b+2]*P[c]-P[b]*P[c+2])+P[a+2]*(P[b]*P[c+1]-P[b+1]*P[c]);}
  if(v<0)for(let t=0;t<I.length;t+=3){const s=I[t+1];I[t+1]=I[t+2];I[t+2]=s;}}
// a skin through a row of rings, each a list of the same number of [x,y,z]; the two ends are closed, unless they have shut themselves by folding flat
function loft(k,rings,shut){const n=rings[0].length,m=rings.length,P=[],I=[];rings.forEach(r=>r.forEach(q=>P.push(q[0],q[1],q[2])));
  for(let j=0;j<m-1;j++)for(let i=0;i<n;i++){const a=j*n+i,b=j*n+(i+1)%n;I.push(a,b,a+n,b,b+n,a+n);}
  if(!shut)[0,m-1].forEach(j=>{const c=[0,0,0],at=P.length/3;rings[j].forEach(q=>q.forEach((v,x)=>{c[x]+=v/n;}));P.push(c[0],c[1],c[2]);
    for(let i=0;i<n;i++){const a=j*n+i,b=j*n+(i+1)%n;if(j)I.push(at,a,b);else I.push(at,b,a);}});
  outward(P,I);return k.smooth(geometry(P,I));}
// a closed skin over u (all the way round) and v (one end to the other), with its own texture coordinates
function skin(k,nu,nv,f){const P=[],I=[],U=[];for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){const q=f(i/nu,j/nv);P.push(q[0],q[1],q[2]);U.push(i/nu,j/nv);}
  for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=j*(nu+1)+i,c=a+nu+1;I.push(a,a+1,c,a+1,c+1,c);}
  outward(P,I);return k.smooth(geometry(P,I,U));}
// a smooth closed outline through a few points, as n points
function outline(pts,n){return new T.CatmullRomCurve3(pts.map(q=>new T.Vector3(q[0],q[1],0)),true,'centripetal').getSpacedPoints(n).slice(0,n).map(v=>[v.x,v.y]);}
const oval=(a,b,n,pow)=>Array.from({length:n},(_,i)=>{const t=i/n*2*PI,c=Math.cos(t),s=Math.sin(t),e=2/(pow||2);return[a*sgn(c)*Math.pow(Math.abs(c),e),b*sgn(s)*Math.pow(Math.abs(s),e)];});
function inset(out,e){const n=out.length;let area=0;out.forEach((p,i)=>{const q=out[(i+1)%n];area+=p[0]*q[1]-q[0]*p[1];});const w=area>0?1:-1;
  return out.map((p,i)=>{const a=out[(i+n-1)%n],b=out[(i+1)%n],x=b[0]-a[0],y=b[1]-a[1],l=Math.hypot(x,y)||1;return[p[0]-w*y/l*e,p[1]+w*x/l*e];});}
// an outline in x-y given length along z. e: how far its ends are rounded, puff: how much they swell, mid: steps along the length,
// f([x,y,z]) can move every point (a sag, a button's dimple), spine: the middle line the ends close toward (made up from the outline unless given)
function prism(k,out,len,o){o=Object.assign({e:.02,puff:0,mid:1,round:4},o);const lite=isLite(k);if(lite)o.round=Math.min(o.round,2);const h=len/2,mid=o.mid,end=[],lo=[0,1].map(x=>Math.min.apply(null,out.map(p=>p[x]))),hi=[0,1].map(x=>Math.max.apply(null,out.map(p=>p[x]))),a=(hi[0]-lo[0])/2,q=(hi[1]-lo[1])/2,cx=(lo[0]+hi[0])/2,cy=(lo[1]+hi[1])/2,sx=Math.max(0,a-q),sy=Math.max(0,q-a),
    spine=o.spine||(p=>[clamp(p[0],cx-sx,cx+sx),clamp(p[1],cy-sy,cy+sy)]);
  const e=Math.min(o.e,h*.999),last=inset(out,e);
  for(let j=0;j<=o.round;j++){const a=j/o.round*PI/2;end.push([inset(out,e*(1-Math.cos(a))),h-e+e*Math.sin(a)]);}
  (!o.puff?[.6,0]:lite?[.8,.4,0]:[.9,.76,.56,.3,0]).forEach(s=>end.push([last.map(p=>{const t=spine(p);return[t[0]+(p[0]-t[0])*s,t[1]+(p[1]-t[1])*s];}),h+o.puff*(1-Math.pow(s,3))]));
  const rings=[];end.slice().reverse().forEach(q=>rings.push([q[0],-q[1]]));for(let j=1;j<mid;j++)rings.push([out,-h+e+(2*h-2*e)*j/mid]);end.forEach(q=>rings.push(q));
  return loft(k,rings.map(q=>q[0].map(p=>{const v=[p[0],p[1],q[1]];return o.f?o.f(v)||v:v;})),true);}
// round wire through points, one ring at each: piping, frames, fringe
function wire(pts,r,o){o=o||{};const S=o.sides||6,n=pts.length,V=pts.map(p=>new T.Vector3(p[0],p[1],p[2])),P=[],N=[],I=[],q=new T.Quaternion();
  const tan=V.map((v,i)=>{const a=V[o.closed?(i+n-1)%n:Math.max(0,i-1)],b=V[o.closed?(i+1)%n:Math.min(n-1,i+1)];return b.clone().sub(a).normalize();});
  let nor=new T.Vector3(Math.abs(tan[0].y)<.9?0:1,Math.abs(tan[0].y)<.9?1:0,0);nor.addScaledVector(tan[0],-nor.dot(tan[0])).normalize();const first=nor.clone();
  for(let i=0;i<n;i++){if(i){q.setFromUnitVectors(tan[i-1],tan[i]);nor.applyQuaternion(q);}const bi=tan[i].clone().cross(nor),R=typeof r==='function'?r(i/(n-1)):r;
    for(let j=0;j<S;j++){const a=j/S*2*PI,d=nor.clone().multiplyScalar(Math.cos(a)).addScaledVector(bi,Math.sin(a));N.push(d.x,d.y,d.z);d.multiplyScalar(R).add(V[i]);P.push(d.x,d.y,d.z);}}
  let turn=0;if(o.closed){q.setFromUnitVectors(tan[n-1],tan[0]);nor.applyQuaternion(q);turn=Math.round(Math.atan2(first.clone().cross(nor).dot(tan[0]),first.dot(nor))/(2*PI)*S);}
  for(let i=0;i<(o.closed?n:n-1);i++)for(let j=0;j<S;j++){const b=(i+1)%n,t=b?0:turn,m=x=>((x%S)+S)%S,a=i*S+j,a2=i*S+(j+1)%S,c=b*S+m(j+t),c2=b*S+m(j+1+t);I.push(a,a2,c,a2,c2,c);}
  if(!o.closed)[0,n-1].forEach(i=>{for(let j=1;j<S-1;j++){if(i)I.push(i*S,i*S+j,i*S+j+1);else I.push(0,j+1,j);}});
  const g=geometry(P,I);g.setAttribute('normal',new T.Float32BufferAttribute(N,3));return g;}
// corners of a wire path bent to a radius
function bent(pts,r,closed){const n=pts.length,out=[];pts.forEach((p,i)=>{if(!closed&&(i===0||i===n-1)){out.push(p);return;}
    const v=new T.Vector3().fromArray(p),a=new T.Vector3().fromArray(pts[(i+n-1)%n]).sub(v),b=new T.Vector3().fromArray(pts[(i+1)%n]).sub(v),R=Math.min(r,a.length()*.48,b.length()*.48);
    a.setLength(R).add(v);b.setLength(R).add(v);for(let j=0;j<=5;j++){const t=j/5,u=1-t;out.push([0,1,2].map(x=>u*u*a.getComponent(x)+2*u*t*v.getComponent(x)+t*t*b.getComponent(x)));}});return out;}
function flipX(g){g=g.clone();const p=g.attributes.position,n=g.attributes.normal,I=g.index;for(let i=0;i<p.count;i++){p.setX(i,-p.getX(i));n.setX(i,-n.getX(i));}
  for(let t=0;t<I.count;t+=3){const s=I.getX(t+1);I.setX(t+1,I.getX(t+2));I.setX(t+2,s);}return g;}

/* a stuffed cushion, w by d and h thick. The seam stays put and the middle swells: up is the crown, out the swell of its sides.
   slump: fuller toward +z (the bottom of a back cushion); dents: [x,z,depth,radius] for buttons and where people sit; pipe: 0 for none, seams: which edges are piped, 1 the upper and -1 the lower */
function cushion(k,w,h,d,o){o=Object.assign({r:.032,up:.03,out:.012,lump:.0035,s:1,pipe:.0052,step:.08,slump:0,under:.06},o);const lite=isLite(k);
  const a=[w/2,h/2,d/2],r=Math.min(o.r,h/2*.98),K=lite?1:2,st=lite?o.step*1.6:o.step,
    L=a.map(q=>{const m=Math.max(2,Math.round((2*q-2*r)/st)),l=[];for(let j=0;j<=K;j++)l.push(-q+r-r*Math.tan((K-j)/K*PI/4));for(let j=1;j<=m;j++)l.push(-q+r+(2*q-2*r)*j/m);for(let j=1;j<=K;j++)l.push(q-r+r*Math.tan(j/K*PI/4));return l;}),n=L.map(l=>l.length-1);
  const stuff=p=>{const x=p[0]/a[0],y=p[1]/a[1],z=p[2]/a[2],fx=Math.max(0,1-x*x*x*x),fz=Math.max(0,1-z*z*z*z),fy=Math.max(0,1-y*y),corner=Math.pow(x*z,6),q=o.s*3.1;
    let X=p[0]*(1-.02*corner)+x*o.out*fy*fz,Z=p[2]*(1-.02*corner)+z*o.out*fy*fx,Y=p[1]+y*(y<0?o.under:1)*o.up*Math.pow(fx*fz,.75);
    if(y>0)Y-=corner*h*.09;if(o.slump)Y*=1+o.slump*z*(1-.3*x*x);
    const l=o.lump*wob(p[0]*9,p[1]*7,p[2]*9,q);const low=y<0?o.under*2:1;Y+=low*(l*y*1.6+o.lump*.8*wob(p[0]*4,0,p[2]*4,q+2));X+=l*x;Z+=l*z+o.lump*wob(p[0]*5,p[1]*4,0,q+5)*sgn(z)*Math.abs(z);
    if(o.dents&&y>0)o.dents.forEach(e=>{const g=((p[0]-e[0])*(p[0]-e[0])+(p[2]-e[1])*(p[2]-e[1]))/(e[3]*e[3]);if(g<9)Y-=e[2]*Math.exp(-g)*y;});
    return[X,Y,Z];};
  const g=new T.BoxGeometry(2,2,2,n[0],n[1],n[2]),p=g.attributes.position,v=[0,0,0],c=[0,0,0];
  for(let i=0;i<p.count;i++){[p.getX(i),p.getY(i),p.getZ(i)].forEach((t,x)=>{v[x]=L[x][Math.round((t+1)/2*n[x])];c[x]=clamp(v[x],r-a[x],a[x]-r);});
    const l=Math.hypot(v[0]-c[0],v[1]-c[1],v[2]-c[2])||1;const q=stuff([0,1,2].map(x=>c[x]+(v[x]-c[x])/l*r));p.setXYZ(i,q[0],q[1],q[2]);}
  k.smooth(g);const list=[[g]];
  if(o.pipe){const f=r*(1-Math.SQRT1_2),e=o.pipe*.6,X=a[0]-r,Z=a[2]-r,R=r-f+e,mx=lite?4:9,mz=lite?3:8;
    (o.seams||[1,-1]).forEach(s=>{const path=[];const side=(x0,z0,x1,z1,m)=>{for(let j=0;j<m;j++)path.push([mix(x0,x1,j/m),z0+(z1-z0)*j/m]);},bend=(cx,cz,t0)=>{for(let j=0;j<3;j++){const t=t0+j/3*PI/2;path.push([cx+Math.cos(t)*R,cz+Math.sin(t)*R]);}};
      side(-X,-Z-R,X,-Z-R,mx);bend(X,-Z,-PI/2);side(X+R,-Z,X+R,Z,mz);bend(X,Z,0);side(X,Z+R,-X,Z+R,mx);bend(-X,Z,PI/2);side(-X-R,Z,-X-R,-Z,mz);bend(-X,-Z,PI);
      list.push([wire(path.map(q=>stuff([q[0],s*(a[1]-f+e),q[1]])),o.pipe,{closed:true,sides:4})]);});}
  (o.buttons||[]).forEach(q=>{const at=stuff([q[0],a[1],q[1]]);list.push([k.ball(o.button||.012,10),at[0],at[1]+(o.lift||.001),at[2],0,0,0,[1,.5,1]]);});
  const all=list.length>1?k.merge(list):g;all.userData.flat=2.2;return all;}
// a loose knife-edged pillow standing in x-y. chop: the dent a stylist puts in the top; slump: how much it has settled to the bottom
function pillow(k,w,h,t,s,o){o=Object.assign({chop:0,slump:.18,pipe:0,bend:0},o);const g=k.pillow(w,h,t,s),p=g.attributes.position;
  const f=q=>{const x=q[0]/w*2,y=q[1]/h*2,up=ease((y+.2)/1.2);
    const ear=1-.065*Math.pow(Math.abs(x*y),6);let X=q[0]*(1+.03*(1-y)-.02*up)*ear*(1+.05*(1-y*y)*x*x),Y=q[1]*ear*(1+.05*(1-x*x)*y*y),Z=q[2]*(1-o.slump*y)*(1+.1*Math.pow(Math.abs(x*y),2));Y-=o.chop*h*Math.exp(-x*x*5)*up;Z*=1-o.chop*2*Math.exp(-x*x*8)*up;
    if(y<0)Y+=.035*h*y*y*Math.min(1,x*x);Z+=o.bend*x*x+.12*Math.abs(q[2])*wob(x*2,y*2,sgn(q[2])*2,s);X+=.008*wob(y*3,x,s,s);return[X,Y,Z];};
  for(let i=0;i<p.count;i++){const q=f([p.getX(i),p.getY(i),p.getZ(i)]);p.setXYZ(i,q[0],q[1],q[2]);}k.smooth(g);if(!o.pipe)return g;
  const rim=[],N=isLite(k)?10:14;[[-1,-1,1,0],[1,-1,0,1],[1,1,-1,0],[-1,1,0,-1]].forEach(q=>{for(let j=0;j<N;j++){const u=q[0]+q[2]*2*j/N,v=q[1]+q[3]*2*j/N;rim.push(f([u*w/2*(1-.09*(1-v*v)*u*u),v*h/2*(1-.09*(1-u*u)*v*v),0]));}});
  return k.merge([[g],[wire(rim,o.pipe,{closed:true,sides:4})]]);}

// a round pillow, its cloth pleated into a button on each side; it stands in x-y like the others
function roundPillow(k,r,t,pleats){return k.merge([[prism(k,oval(r,r,pleats*4),t,{e:t*.42,round:4,puff:t*.2,f:v=>{const d=Math.hypot(v[0],v[1])/r,a=Math.atan2(v[1],v[0]);v[2]*=1+.05*Math.cos(a*pleats)*Math.min(1,d*3)*(1-d*d*.7)-.5*Math.exp(-d*d*22);}})],
  [k.ball(.014,12),0,0,t*.41,0,0,0,[1,1,.5]],[k.ball(.014,12),0,0,-t*.41,0,0,0,[1,1,.5]],[wire(oval(r*.998,r*.998,40).map(p=>[p[0],p[1],0]),.0045,{closed:true,sides:5})]]);}

/* a throw hung over something. path: the line it follows, seen from the side, as [z,y]; wide: across x. It gathers into folds where it hangs.
   gives [the cloth, its fringe] */
function throwOver(k,path,wide,o){o=Object.assign({fold:.02,folds:3.2,skew:0,s:1,thick:.007,fringe:.042,narrow:.1},o);const lite=isLite(k),nv=lite?14:23,nu=lite?12:22;
  const c=new T.CatmullRomCurve3(path.map(q=>new T.Vector3(0,q[1],q[0])),false,'centripetal'),at=c.getSpacedPoints(nv),tan=at.map((_,i)=>c.getTangentAt(i/nv));
  let up=0;tan.forEach(t=>{up+=t.z;});const w=up<0?-1:1;
  const f=(u,v)=>{const j=clamp(Math.round(v*nv),0,nv),p=at[j],t=tan[j],hang=Math.pow(Math.abs(t.y),1.5),end=Math.abs(v-.5)*2,x=(u-.5)*wide;
    const wave=.5+.5*Math.sin(u*o.folds*2*PI+o.s*2.3+1.1*Math.sin(v*3+o.s)),small=.5+.5*Math.sin(u*o.folds*4.6*PI+o.s+v*4),off=o.thick+o.fold*(.16+.84*hang*end)*(wave*.75+small*.25);
    return[x*(1-o.narrow*hang*end)+o.skew*(v-.5)+.006*Math.sin(v*9+u*4),p.y+t.z*w*off+.004*Math.sin(u*7+o.s)*end*hang,p.z-t.y*w*off];};
  const cloth=k.cloth(f,nu,nv,o.thick);if(!o.fringe)return[cloth,null];const bits=[],m=lite?12:Math.round(wide/.0125);
  [0,1].forEach(v=>{const t=tan[v?nv:0].clone().multiplyScalar(v?1:-1);for(let i=0;i<=m;i++){const u=clamp(i/m,.004,.996),p=f(u,v),l=o.fringe*(.85+.3*Math.abs(Math.sin(i*7.3))),dx=.006*Math.sin(i*3.1),dz=.004*Math.sin(i*5.7);
      bits.push([wire([p,[p[0]+dx*.4,p[1]+t.y*l*.5,p[2]+t.z*l*.5+dz],[p[0]+dx,p[1]+t.y*l,p[2]+t.z*l]],q=>.0024-.0008*q,{sides:3})]);}});
  return[cloth,k.merge(bits)];}

/* ---------- putting parts together ---------- */
// texture coordinates in metres for one part, in the part's own directions: grain and weave stay true on a tilted leg or cushion
let count=0;
function mapped(g,size,grain){const flat=g.userData.flat||1;   // flat>1: y counts for more, so a cushion's crown stays one piece of cloth up to its seam
  if(!g.index)g.setIndex(Array.from({length:g.attributes.position.count},(_,i)=>i));g.computeBoundingBox();const b=g.boundingBox,L=[b.max.x-b.min.x,b.max.y-b.min.y,b.max.z-b.min.z],P=g.attributes.position.array,N=g.attributes.normal.array,I=g.index.array;
  const at=new Map(),pos=[],nor=[],uv=[],idx=[],oy=(count*.231)%1.1,long=Math.max(L[0],L[1],L[2]),su=grain?Math.min(size,1.44/long):size;let ox=(count*.377)%1.5;count++;
  // the kit's wood does not repeat along the grain without a visible joint, so a board is kept inside one run of it
  const run=grain?.03+(ox/1.5)*Math.max(0,1.44-long*su):0;
  for(let t=0;t<I.length;t+=3){let n=[0,0,0];for(let q=0;q<3;q++)for(let x=0;x<3;x++)n[x]+=N[I[t+q]*3+x];n=n.map(Math.abs);n[1]*=flat;const ax=n[0]>=n[1]&&n[0]>=n[2]?0:n[1]>=n[2]?1:2;
    let a=(ax+1)%3,c=(ax+2)%3;if(L[c]>L[a]){const s=a;a=c;c=s;}
    for(let q=0;q<3;q++){const i=I[t+q],key=i*3+ax;let j=at.get(key);if(j===undefined){j=pos.length/3;at.set(key,j);for(let x=0;x<3;x++){pos.push(P[i*3+x]);nor.push(N[i*3+x]);}uv.push(grain?(P[i*3+a]-[b.min.x,b.min.y,b.min.z][a])*su+run:P[i*3+a]*size+ox,P[i*3+c]*size+oy);}idx.push(j);}}
  const r=geometry(pos,idx,uv);r.setAttribute('normal',new T.Float32BufferAttribute(nor,3));return r;}
// parts of one material become one mesh, so a sofa costs the renderer a handful of draws. size<1 makes the weave coarser
// a throw with its fringe; the fringe is plain yarn, as the knit pattern would break up on it
function hang(b,k,role,th,x,y,z,o){b.put(th[0],k.mat(role,'knit'),x,y,z,o);b.put(th[1],k.mat(role,'linen'),x,y,z,o);}
function parts(k){count=0;const all=new Map(),timber=m=>m.map.repeat.y>m.map.repeat.x*2;return{   // only the wood texture is longer one way than the other
  put(geo,m,x,y,z,o){o=o||{};if(!all.has(m))all.set(m,[]);all.get(m).push([m.map&&!m.userData.own&&!geo.userData.own?mapped(geo,o.size||1,timber(m)):geo,x||0,y||0,z||0,o.rx,o.ry,o.rz,o.s]);},
  done(){all.forEach((list,m)=>k.add(k.merge(list),m,0,0,0,{uv:false}));}};}
const LEFTRIGHT=[-1,1];

/* ---------- sofas ---------- */
piece('sofaLinen',{name:'Linen sofa',cat:'sofas',w:2.3,d:.98,h:.92,seat:{at:[[-.6,.6,.1],[0,.6,.1],[.6,.6,.1]],eye:[0,1.1,.05],pit:-.06},build(k){
  const b=parts(k),m=k.mat('main','linen'),wood=k.mat('wood','wood');
  b.put(k.box(1.8,.17,.84,.025),m,0,.185,.025);
  b.put(cushion(k,1.82,.19,.6,{r:.05,up:.012,seams:[-1],under:1,step:.18,lump:.002,s:4}),m,0,.4,-.375,{rx:PI/2});
  LEFTRIGHT.forEach(s=>b.put(cushion(k,.25,.92,.5,{r:.055,up:.012,out:.014,s:3+s,step:.12,seams:[1],under:1}),m,s*1.0,.35,0,{rx:PI/2}));
  // three deep seats, none of them quite like its neighbour
  [-1,0,1].forEach((i,n)=>b.put(cushion(k,.586,.19,.79,{r:.045,up:.04,out:.012,lump:.007,s:n+1.4,dents:[[.05*(1-n),-.05,.016,.19]]}),m,i*.588,.36,.085,{ry:.006*(n-1)}));
  [[-.59,.03,.025],[-.005,-.03,-.02],[.59,.03,-.035]].forEach((q,n)=>b.put(pillow(k,.64,.49,.32,n+2,{chop:.02+.012*n,slump:.3,pipe:.005}),m,q[0],.66,-.16,{rx:-.2,ry:q[1],rz:q[2]}));
  LEFTRIGHT.forEach(s=>[-.37,.37].forEach(z=>b.put(k.box(.07,.115,.07,.008),wood,s*.97,.0575,z)));
  b.put(pillow(k,.48,.48,.2,7,{chop:.07}),k.mat('accent','velvet'),-.7,.69,.075,{rx:-.32,ry:.32,rz:.05});
  b.put(pillow(k,.5,.31,.16,8,{chop:.02,pipe:.004}),k.mat('soft','boucle'),-.4,.61,.165,{rx:-.38,ry:.06,rz:-.04});
  const th=throwOver(k,[[.56,.492],[.7,.5],[.81,.515],[.862,.57],[.895,.618],[.965,.632],[1.05,.628],[1.108,.598],[1.133,.53],[1.136,.4],[1.136,.24]],.44,{fold:.02,s:2,skew:.05,folds:2.6});hang(b,k,'accent2',th,0,0,.14,{ry:PI/2});b.done();}});

piece('sofaCorner',{name:'Corner sofa',cat:'sofas',w:2.7,d:1.6,h:.95,solid:[[-1.35,-.8,1.35,.2],[-1.35,.2,-.4,.8]],seat:{at:[[-.88,.55,.2],[0,.55,-.2],[.8,.55,-.2]],eye:[.4,1.1,-.28],pit:-.06},build(k){
  const b=parts(k),m=k.mat('main','linen'),leg=k.mat('dark','powder'),size=.62;
  const put=(g,x,y,z,o)=>b.put(g,m,x,y,z,Object.assign({size},o));
  put(k.box(1.78,.16,.95,.022),.44,.2,-.305);put(k.box(.925,.16,1.53,.022),-.88,.2,-.015);
  put(cushion(k,2.66,.17,.56,{r:.04,up:.006,step:.22,s:2,seams:[-1],under:1,lump:.0015}),-.01,.41,-.705,{rx:PI/2});
  put(cushion(k,.17,.95,.5,{r:.035,up:.006,out:.006,step:.15,s:5,seams:[1],under:1}),1.255,.375,-.3,{rx:PI/2});
  // the seats: one long cushion for the chaise, two for the sofa
  put(cushion(k,.92,.17,1.36,{r:.035,up:.034,s:1.2,lump:.006,step:.11,dents:[[0,.1,.012,.25]]}),-.88,.37,.075);
  put(cushion(k,.785,.17,.8,{r:.035,up:.032,s:2.3,lump:.006,step:.1,dents:[[.05,0,.014,.2]]}),-.022,.37,-.215);
  put(cushion(k,.785,.17,.8,{r:.035,up:.032,s:3.1,lump:.006,step:.1,dents:[[-.05,0,.016,.2]]}),.768,.37,-.215);
  [[-.88,.9],[-.022,.775],[.768,.775]].forEach((q,n)=>put(cushion(k,q[1],.17,.42,{r:.04,up:.04,out:.012,slump:.16,s:n+4.2,lump:.007,step:.1,seams:[1]}),q[0],.65,-.53,{rx:PI/2-.2,ry:(n-1)*.015,rz:.012*(1-n)}));
  [[-1.27,-.73],[1.27,-.73],[1.27,.1],[-.49,.1],[-1.27,.68],[-.49,.68]].forEach(q=>{b.put(k.box(.022,.125,.022,.003),leg,q[0],.0625,q[1]);});
  b.put(pillow(k,.5,.5,.2,3,{chop:.07}),k.mat('accent','velvet'),-1.05,.705,-.3,{rx:-.34,ry:.3,rz:.04});
  b.put(pillow(k,.44,.44,.18,5,{chop:.05,pipe:.004}),k.mat('soft','boucle'),-.73,.68,-.2,{rx:-.38,ry:-.05,rz:-.05});
  b.put(pillow(k,.5,.5,.2,9,{chop:.075}),k.mat('dark','linen'),.94,.705,-.285,{rx:-.34,ry:-.34,rz:-.05});
  b.put(pillow(k,.52,.31,.16,11,{chop:.02,pipe:.004}),k.mat('accent2','linen'),.68,.62,-.17,{rx:-.42,ry:-.12,rz:.03});
  const th=throwOver(k,[[.0,.493],[.2,.5],[.45,.503],[.62,.499],[.715,.482],[.765,.445],[.782,.38],[.782,.28],[.782,.17]],.58,{fold:.02,s:4,skew:.08,folds:2.7});hang(b,k,'soft',th,-.93,0,0);b.done();}});

piece('sofaVelvet',{name:'Velvet sofa',cat:'sofas',w:2.2,d:.95,h:.94,seat:{at:[[-.45,.6,.1],[.45,.6,.1]],eye:[.35,1.1,.05],pit:-.06},build(k){
  const b=parts(k),m=k.mat('main','velvet'),brass=k.mat('brass','brass'),wood=k.mat('wood2','wood');
  const arm=outline([[-.1,.16],[-.1,.17],[-.1,.35],[-.102,.5],[-.088,.6],[-.03,.655],[.045,.655],[.1,.61],[.112,.55],[.092,.49],[.05,.455],[.034,.4],[.036,.3],[.045,.17],[.045,.16]],38);
  const armG=prism(k,arm,.76,{e:.022,puff:.01,mid:3,round:3,spine:p=>[mix(-.03,.008,ease((p[1]-.4)/.16)),clamp(p[1],.16,.565)]}),seam=wire(inset(arm,.007).map(p=>[p[0],p[1],.375]),.005,{closed:true,sides:5});
  LEFTRIGHT.forEach(s=>{[armG,seam].forEach(g=>b.put(s>0?g:flipX(g),m,s*.985,0,.045));b.put(k.ball(.019,14),m,s*.995,.553,.434,{s:[1,1,.4]});});
  // the tight back: rolled over at the top, a little higher in the middle, drawn in by a row of buttons
  const L=2.02,back=outline([[-.16,.18],[-.165,.3],[-.185,.45],[-.225,.6],[-.255,.72],[-.285,.79],[-.34,.832],[-.405,.825],[-.45,.78],[-.455,.71],[-.43,.63],[-.425,.45],[-.43,.18],[-.43,.17],[-.3,.17],[-.17,.17]],34);
  const btn=[-.72,-.48,-.24,0,.24,.48,.72],by=.635;
  const crest=z=>.045*Math.pow(Math.cos(clamp(z/L,-.5,.5)*PI),2);
  b.put(prism(k,back,L,{e:.045,puff:.01,round:3,mid:isLite(k)?20:38,f:v=>{const t=ease((v[1]-.4)/.4);if(v[0]>-.33)btn.forEach(x=>{const y=by+crest(x)*.65,g=((v[2]-x)*(v[2]-x)*1.5+(v[1]-y)*(v[1]-y))/.0036;if(g<9)v[0]-=.04*Math.exp(-g);
      const c=Math.abs(v[2]-x);if(c<.05&&v[1]>y)v[0]-=.011*Math.exp(-c*c/.0005)*clamp(1-(v[1]-y)/.17,0,1);});v[1]+=crest(v[2])*t;}}),m,0,0,0,{ry:-PI/2});
  const rear=[];for(let i=0;i<=16;i++){const x=(i/8-1)*(L/2-.045);rear.push([x,.74+crest(x)*(1-Math.pow(Math.abs(i/8-1),8)*.2),-.459]);}
  b.put(wire(bent([[L/2-.045,.64,-.4385],[L/2-.045,.5,-.43],[L/2-.045,.19,-.4325],[-L/2+.045,.19,-.4325],[-L/2+.045,.5,-.43],[-L/2+.045,.64,-.4385]].concat(rear),.02,true),.0045,{closed:true,sides:4}),m);
  btn.forEach(x=>b.put(k.ball(.016,10),m,x,by+crest(x)*.65,-.262,{s:[1,1,.6]}));
  b.put(k.box(1.82,.16,.74,.02),m,0,.25,.05);b.put(k.box(1.8,.1,.02,.01),m,0,.245,.415);
  LEFTRIGHT.forEach((s,n)=>b.put(cushion(k,.878,.165,.68,{r:.04,up:.038,out:.014,s:n+2.6,lump:.005,step:.09,dents:[[s*.04,.02,.012,.2]]}),m,s*.441,.4,.118));
  const nails=[];const count=isLite(k)?0:46;for(let i=0;i<count;i++)nails.push([k.ball(.0075,6),-.87+i*1.74/(count-1),.186,.427,0,0,0,[1,1,.5]]);if(count)b.put(k.merge(nails),brass);
  // turned feet, on casters in front
  const foot=[[.018,.045],[.021,.05],[.021,.058],[.015,.064],[.02,.075],[.027,.095],[.03,.115],[.025,.135],[.019,.143],[.031,.15],[.031,.158],[.028,.17],[.028,.185]];
  LEFTRIGHT.forEach(s=>{b.put(k.lathe(foot,18),wood,s*.965,0,.36);b.put(k.lathe([[.0,.034],[.012,.034],[.02,.046],[.022,.062],[.019,.064],[0,.064]],16),brass,s*.965,0,.36);
    b.put(k.cyl(.0165,.0165,.013,16),brass,s*.965,.0165,.352,{rz:PI/2});b.put(k.box(.021,.026,.007,.002),brass,s*.965,.028,.365);
    b.put(k.rod([s*.93,0,-.4],[s*.93,.18,-.36],.015,.024),wood);});
  b.put(pillow(k,.48,.48,.2,4,{chop:.075}),k.mat('accent','linen'),-.68,.7,.0,{rx:-.32,ry:.34,rz:.05});
  b.put(pillow(k,.42,.42,.17,6,{chop:.05,pipe:.004}),k.mat('dark','velvet'),-.42,.665,.085,{rx:-.34,ry:.1,rz:-.06});
  b.put(pillow(k,.48,.48,.2,9,{chop:.07}),k.mat('soft','boucle'),.69,.7,.005,{rx:-.32,ry:-.36,rz:-.04});b.done();}});

// a timber arm seen from above: slim at the back, a wider palm at the front
const armBoard=(k,l,w0,w1,t)=>prism(k,outline([[-l/2,-w0/2],[-l/2+.004,-w0/2-.001],[-l*.2,-w0/2-.001],[l*.2,-w1*.44],[l*.4,-w1/2],[l/2-.012,-w1*.42],[l/2,0],[l/2-.012,w1*.42],[l*.4,w1/2],[l*.2,w1*.44],[-l*.2,w0/2+.001],[-l/2+.004,w0/2+.001],[-l/2,w0/2]],48),t,{e:t*.42,round:3}).rotateX(-PI/2).rotateY(-PI/2);

piece('sofaWood',{name:'Wood-frame sofa',cat:'sofas',w:2.05,d:.84,h:.9,seat:{at:[[-.62,.55,.05],[0,.55,.05],[.62,.55,.05]],eye:[0,1.1,.02],pit:-.06},build(k){
  const b=parts(k),m=k.mat('main','linen'),wood=k.mat('wood','wood'),lean=.24;
  LEFTRIGHT.forEach(s=>{const x=s*.975;
    b.put(k.rod([x,0,.355],[x,.582,.3],.0145,.022,16),wood);b.put(k.rod([x,0,-.385],[x,.565,-.27],.0145,.022,16),wood);
    b.put(armBoard(k,.74,.045,.09,.028),wood,x,.583,.005,{rx:-.05});
    b.put(k.box(.026,.062,.6,.008),wood,x,.262,.01,{rx:-.05});});
  b.put(k.box(1.95,.066,.026,.008),wood,0,.278,.318);b.put(k.box(1.95,.06,.026,.008),wood,0,.25,-.29);b.put(k.box(1.93,.012,.6,.004),k.mat('dark','linen'),0,.275,.01,{rx:-.05});
  // the back is open: two rails and slim uprights, to be seen from behind
  const zc=Math.sin(lean),yc=Math.cos(lean),at=t=>[.25+yc*t,-.3-zc*t+.03];
  [[.17,.05],[.54,.062]].forEach(q=>{const p=at(q[0]);b.put(k.box(1.95,q[1],.024,.009),wood,0,p[0],p[1],{rx:-lean});});
  for(let i=0;i<=14;i++){const p=at(.33),e=i===0||i===14;b.put(k.box(e?.034:.02,e?.56:.36,e?.026:.012,.005),wood,(i-7)/7*.958,p[0]-(e?.04*yc:0),p[1]+(e?.04*zc:0),{rx:-lean});}
  [-1,0,1].forEach((i,n)=>{b.put(cushion(k,.628,.13,.64,{r:.03,up:.026,s:n+1.7,lump:.005,step:.09,dents:[[0,0,.01,.2]]}),m,i*.632,.363,.045,{rx:-.05});
    b.put(cushion(k,.622,.12,.43,{r:.03,up:.032,slump:.1,s:n+6,lump:.005,step:.065,seams:[1],dents:[[0,-.02,.03,.055]],buttons:[[0,-.02]],button:.014}),m,i*.632,.608,-.243,{rx:PI/2-lean-.03,rz:.006*(n-1)});});
  b.put(pillow(k,.46,.46,.19,3,{chop:.07}),k.mat('accent','linen'),.69,.675,-.04,{rx:-.38,ry:-.3,rz:-.05});
  b.put(pillow(k,.48,.3,.15,8,{chop:.02,pipe:.004}),k.mat('accent2','velvet'),.44,.595,.055,{rx:-.42,ry:-.1,rz:.04});
  b.done();}});

// the curved sofa is drawn straight and then bent: x along it, s from its middle toward the front
const curve=(R,off)=>(x,s)=>{const a=x/R;return[(R-s)*Math.sin(a),R-(R-s)*Math.cos(a)+off];};
// a wall that follows a line on the floor: at(t) gives {p:[x,z], n:[x,z] outward, half: half its thickness, y0, y1}; its top is round
function wall(k,steps,at,o){o=o||{};const S=o.sides||5,rings=[];steps.forEach(t=>{const q=at(t),h=q.half,r=[],lean=q.lean||0,put=(a,y)=>{const l=lean*ease((y-q.y0)/(q.y1-q.y0));r.push([q.p[0]+q.n[0]*(a+l),y,q.p[1]+q.n[1]*(a+l)]);},cap=Math.min(h*(q.tall||1),(q.y1-q.y0)*.45),low=Math.min(h*.5,.04);
    for(let i=0;i<=S;i++)put(-h,mix(q.y0+low,q.y1-cap,i/S));for(let i=1;i<8;i++){const a=PI-i/8*PI;put(h*Math.cos(a),q.y1-cap+cap*Math.sin(a));}
    for(let i=S;i>=0;i--)put(h,mix(q.y0+low,q.y1-cap,i/S));put(h*.7,q.y0+low*.2);put(h*.3,q.y0);put(-h*.3,q.y0);put(-h*.7,q.y0+low*.2);rings.push(r);});
  // pinch both ends shut, then lay the cloth along the line and over the top without a join
  const shut=(r,t)=>{const p=at(t).p;return r.map(q=>[p[0],q[1],p[1]]);};rings.push(shut(rings[rings.length-1],steps[steps.length-1]));rings.unshift(shut(rings[0],steps[0]));
  const n=rings[0].length,P=[],U=[],I=[];let along=0;rings.forEach((r,j)=>{if(j){const p=rings[j-1],m=n>>2;along+=Math.hypot(r[m][0]-p[m][0],r[m][2]-p[m][2]);}let up=0;
    for(let i=0;i<=n;i++){const q=r[i%n],b=r[(i+n-1)%n];if(i)up+=Math.hypot(q[0]-b[0],q[1]-b[1],q[2]-b[2]);P.push(q[0],q[1],q[2]);U.push(along,up);if(j&&i<n){const a=(j-1)*(n+1)+i,c=a+n+1;I.push(a,a+1,c,a+1,c+1,c);}}});
  outward(P,I);const g=k.smooth(geometry(P,I,U));g.userData.own=true;return g;}

piece('sofaTwo',{name:'Curved two-seater',cat:'sofas',w:1.65,d:.92,h:.84,seat:{at:[[-.35,.55,.05],[.35,.55,.05]],eye:[0,1.08,.05],pit:-.06},build(k){
  const b=parts(k),m=k.mat('main','boucle'),B=curve(1.9,-.01),lite=isLite(k),plan=(hl,hd,s,n)=>oval(hl,hd,n||64,3).map(p=>{const q=B(p[0],p[1]+s);return[q[0],-q[1]];});
  const flat={rx:-PI/2},spine=(l,s)=>p=>{const q=B(clamp(p[0],-l,l),s);return[q[0],-q[1]];};
  b.put(prism(k,plan(.6,.27,0),.08,{e:.006,spine:spine(.35,0)}),k.mat('wood2','wood'),0,.04,0,flat);
  b.put(prism(k,plan(.74,.385,-.005),.23,{e:.06,mid:2,spine:spine(.36,0)}),m,0,.185,0,flat);
  b.put(prism(k,plan(.69,.36,.045),.19,{e:.08,puff:.032,mid:2,round:5,spine:spine(.33,.045),f:v=>{v[2]+=.004*wob(v[0]*7,v[1]*7,0,2)*sgn(v[2]);}}),m,0,.378,0,flat);
  // the back: one fat roll that starts as an arm, climbs, and comes down as the other
  const run=[];for(let i=0;i<=40;i++){const a=mix(-.42,PI+.42,i/40),c=Math.cos(a),s=Math.sin(a),e=2/2.6;run.push(new T.Vector3(-.695*sgn(c)*Math.pow(Math.abs(c),e),0,-.315*sgn(s)*Math.pow(Math.abs(s),e)));}
  const line=new T.CatmullRomCurve3(run,false,'centripetal'),n=lite?28:68,len=line.getLength(),steps=[];for(let i=0;i<=n;i++)steps.push(i/n);[.2,.45,.7].forEach(q=>{steps.push(q/n,1-q/n);});steps.sort((x,y)=>x-y);
  b.put(wall(k,steps,t=>{t=clamp(t,.0012,.9988);const v=line.getPointAt(t),d=line.getTangentAt(t),p=B(v.x,v.z),q=B(v.x+d.x*.01,v.z+d.z*.01),tx=q[0]-p[0],tz=q[1]-p[1],l=Math.hypot(tx,tz),end=Math.min(t,1-t)*len,cap=.115,r=end<cap?Math.sqrt(Math.max(.001,1-(1-end/cap)*(1-end/cap))):1;
    const up=ease((Math.min(t,1-t)-.02)/.42);return{p,n:[tz/l,-tx/l],half:(.1+.014*up+.002*wob(t*30,0,0,1))*r,y0:.085+.03*(1-r),y1:mix(.565,.765,up)-.09*(1-r),lean:.025,tall:1.15};},{sides:5}),m);
  b.put(roundPillow(k,.19,.13,20),k.mat('accent','velvet'),-.4,.655,-.075,{rx:-.34,ry:.2});
  b.put(pillow(k,.48,.33,.17,6,{chop:.03,pipe:.004}),k.mat('soft','linen'),.36,.635,-.06,{rx:-.32,ry:-.16,rz:-.04});b.done();}});

piece('daybed',{name:'Daybed',cat:'sofas',w:2,d:.85,h:.8,seat:{at:[[-.3,.5,.1],[.4,.5,.1]],eye:[0,1.08,.05],pit:-.06},build(k){
  const b=parts(k),m=k.mat('main','linen'),wood=k.mat('wood','wood');
  [.395,-.395].forEach(z=>b.put(k.box(1.93,.065,.026,.008),wood,0,.24,z));b.put(k.box(.026,.065,.8,.008),wood,.955,.24,0);
  b.put(k.box(1.9,.014,.77,.003),wood,0,.262,0);
  LEFTRIGHT.forEach(s=>b.put(k.rod([.975,0,s*.4],[.945,.27,s*.385],.013,.022,16),wood));
  // the head end: a caned frame
  LEFTRIGHT.forEach(s=>b.put(k.rod([-.985,0,s*.4],[-.96,.68,s*.4],.015,.018,16),wood));
  b.put(prism(k,outline([[-.41,.0],[-.4,.001],[-.2,.018],[0,.024],[.2,.018],[.4,.001],[.41,0],[.41,-.02],[.4,-.028],[-.4,-.028],[-.41,-.02]],50),.026,{e:.009,round:3}),wood,-.96,.676,0,{ry:PI/2});b.put(k.box(.022,.04,.78,.006),wood,-.968,.36,0);
  b.put(new T.BoxGeometry(.004,.3,.78),k.mat('cane','cane'),-.963,.515,0);
  const tufts=[];[-.17,.17].forEach(z=>{for(let i=0;i<6;i++)tufts.push([(i-2.5)*.315,z]);});
  b.put(cushion(k,1.89,.15,.78,{r:.03,up:.022,s:1.3,step:.05,dents:tufts.map(q=>[q[0],q[1],.042,.06]),buttons:tufts,button:.016,lift:.008,pipe:.005}),m,.01,.355,0);
  // the bolster lies across the head end, its ends gathered to a button
  b.put(prism(k,oval(.105,.105,30),.74,{e:.03,puff:.012,mid:12,f:v=>{const a=Math.atan2(v[1],v[0]),q=Math.abs(v[2])/.37;const w=1+.02*wob(Math.sin(a)*2,v[2]*8,Math.cos(a)*2,3)+(q>.93?.02*Math.sin(a*14):0);v[0]*=w;v[1]*=w*(v[1]<0?.93:1);}}),k.mat('accent','velvet'),-.815,.548,0);
  LEFTRIGHT.forEach(s=>{b.put(wire(oval(.1,.1,26).map(p=>[p[0],p[1]*(p[1]<0?.93:1),s*.363]),.0045,{closed:true,sides:5}),k.mat('accent','velvet'),-.815,.548,0);b.put(k.ball(.014,10),k.mat('accent','velvet'),-.815,.548,s*.383,{s:[1,1,.5]});});
  b.put(pillow(k,.52,.36,.17,5,{chop:.03,pipe:.004}),k.mat('soft','boucle'),-.655,.6,-.07,{ry:PI/2-.1,rx:-.5,rz:.03});
  const th=throwOver(k,[[-.3,.453],[-.12,.458],[.05,.46],[.25,.457],[.355,.447],[.402,.415],[.413,.34],[.413,.2]],.46,{fold:.018,s:3,skew:.07,folds:2.5});
  hang(b,k,'accent2',th,.58,0,0);b.done();}});

/* ---------- chairs ---------- */
piece('chairSlim',{name:'Slim armchair',cat:'chairs',w:.72,d:.76,h:.8,tint:'accent2',seat:{at:[[0,.55,.05]],eye:[0,1.08,.02],pit:-.05},build(k){
  const b=parts(k),m=k.mat('accent2','boucle'),steel=k.mat('dark','powder'),wood=k.mat('wood','wood'),r=.0085;
  // each side is one bent bar: along the floor, up, and back under the arm
  LEFTRIGHT.forEach(s=>{const x=s*.335;b.put(wire(bent([[x,r,.33],[x,.555,.345],[x,.555,-.22],[x,r,-.345]],.05,true),r,{closed:true,sides:10}),steel);
    b.put(prism(k,oval(.0235,.2,28,3.4),.022,{e:.008,round:3}),wood,x,.574,.075,{rx:-PI/2});
    b.put(k.rod([x,.31,.338],[s*.29,.31,.3],.006,.006,8),steel);});
  b.put(wire([[-.335,.3,.337],[.335,.3,.337]],r,{sides:10}),steel);b.put(wire([[-.335,.225,-.293],[.335,.225,-.293]],r,{sides:10}),steel);
  // the seat hangs in a second loop that runs up behind the back
  const lean=.3,top=[-.225-Math.sin(lean)*.5,.27+Math.cos(lean)*.5];
  b.put(wire(bent([[-.27,.3,.33],[-.27,.25,-.225],[-.27,top[1],top[0]],[.27,top[1],top[0]],[.27,.25,-.225],[.27,.3,.33]],.05),r,{sides:10}),steel);
  LEFTRIGHT.forEach(s=>b.put(k.rod([s*.27,.5,-.3],[s*.335,.5,-.236],.006,.006,8),steel));
  b.put(cushion(k,.575,.115,.6,{r:.035,up:.03,s:2.2,step:.07,dents:[[0,0,.012,.17]]}),m,0,.352,.055,{rx:-.09});
  b.put(cushion(k,.575,.11,.44,{r:.035,up:.034,slump:.12,s:5.2,step:.07}),m,0,.575,-.232,{rx:PI/2-lean});
  b.put(pillow(k,.42,.28,.13,3,{chop:.04,pipe:.0035}),k.mat('dark','linen'),.01,.53,-.105,{rx:-.42,ry:.05,rz:.05});b.done();}});

piece('chairShell',{name:'Barrel chair',cat:'chairs',w:.82,d:.8,h:.77,tint:'accent',seat:{at:[[0,.55,.05]],eye:[0,1.08,.04],pit:-.05},build(k){
  const b=parts(k),m=k.mat('accent','velvet'),lite=isLite(k),flat={rx:-PI/2},N=15,half=118*PI/180,R=.318;
  b.put(k.drum(.29,.07,.004,48),k.mat('wood2','wood'),0,.035,.0);b.put(k.drum(.296,.012,.003,48),k.mat('brass','brass'),0,.066,.0);
  b.put(prism(k,oval(.345,.345,48),.2,{e:.03}),m,0,.17,.018,flat);
  b.put(prism(k,oval(.272,.29,48,2.3),.155,{e:.05,puff:.032,mid:2,f:v=>{v[2]+=.003*wob(v[0]*8,v[1]*8,0,4);}}),m,0,.352,.07,flat);
  b.put(wire(inset(oval(.272,.29,40,2.3),.012).map(p=>[p[0],p[1],.0605]),.0045,{closed:true,sides:5}),m,0,.352,.07,flat);
  // the back: fifteen stuffed channels side by side, tallest behind you and lower where they become arms
  const per=lite?4:8,steps=[];for(let i=0;i<=N*per;i++)steps.push(i/(N*per));[.015,.035,.06,.09,.18,.3].forEach(q=>steps.push(q/N,1-q/N));steps.sort((x,y)=>x-y);
  b.put(wall(k,steps,t=>{const a=(t*2-1)*half,c=t*N,f=c-Math.floor(c+1e-9),ch=Math.pow(Math.max(0,Math.sin(PI*clamp(f,0,1))),.55),up=ease((Math.cos(a)+.25)/1.15),first=Math.min(c,N-c),r=first<.5?Math.sqrt(Math.max(.004,1-(1-first*2)*(1-first*2))):1;
    const half2=first<.5?.074*r:.046+.028*ch;return{p:[Math.sin(a)*R,-Math.cos(a)*R],n:[Math.sin(a),-Math.cos(a)],half:half2,y0:.075,y1:mix(.565,.745,up)+(first<.5?.014*r:.014*ch)-.014,lean:.012*up,tall:1.05};},{sides:6}),m);
  b.put(pillow(k,.4,.28,.14,4,{chop:.05,pipe:.0035}),k.mat('soft','linen'),.02,.545,-.1,{rx:-.3,ry:.06,rz:-.05});b.done();}});

piece('chairWood',{name:'Wood armchair',cat:'chairs',w:.72,d:.78,h:.85,tint:'accent',seat:{at:[[0,.52,.05]],eye:[0,1.08,.02],pit:-.05},build(k){
  const b=parts(k),m=k.mat('accent','leather'),wood=k.mat('wood','wood'),lean=.32;
  LEFTRIGHT.forEach(s=>{const x=s*.31;
    b.put(k.rod([x+s*.012,0,.345],[x,.565,.285],.0135,.021,16),wood);b.put(k.rod([x+s*.012,0,-.365],[x,.528,-.22],.0135,.021,16),wood);
    b.put(armBoard(k,.68,.042,.085,.026),wood,x,.556,.02,{rx:-.075});b.put(k.box(.024,.055,.52,.008),wood,x,.262,.03,{rx:-.09});});
  b.put(k.box(.62,.06,.024,.008),wood,0,.29,.303);b.put(k.box(.62,.055,.024,.008),wood,0,.24,-.24);
  const at=t=>[.24+Math.cos(lean)*t,-.215-Math.sin(lean)*t];
  LEFTRIGHT.forEach(s=>{const p=at(.29);b.put(k.box(.03,.6,.026,.009),wood,s*.262,p[0]-.012,p[1]+.004,{rx:-lean});});
  [[.13,.036],[.235,.036],[.34,.036],[.445,.036],[.565,.06]].forEach(q=>{const p=at(q[0]);b.put(k.box(.51,q[1],.016,.006),wood,0,p[0],p[1],{rx:-lean});});
  b.put(cushion(k,.55,.115,.57,{r:.03,up:.03,s:1.9,lump:.004,step:.06,dents:[[0,0,.012,.17]]}),m,0,.37,.055,{rx:-.09,size:1.6});
  b.put(cushion(k,.52,.1,.47,{r:.03,up:.03,slump:.08,s:3.3,lump:.004,step:.05,dents:[[-.12,-.05,.026,.05],[.12,-.05,.026,.05]],buttons:[[-.12,-.05],[.12,-.05]]}),m,0,.594,-.25,{rx:PI/2-lean,size:1.6});
  b.done();}});

piece('chairPod',{name:'Hanging pod chair',cat:'chairs',w:.95,d:.95,h:1.95,tint:'soft',seat:{at:[[0,.85,.05]],eye:[0,1.15,.08],pit:-.05},build(k){
  const b=parts(k),lite=isLite(k),steel=k.mat('dark','powder'),cane=k.mat('cane','matte'),wrap=k.mat('cane','wicker'),yc=.97,H=.6;
  // the stand: a ring on the floor and a mast that bows over the chair
  b.put(k.torus(.455,.0165,56),steel,0,.0165,0,{rx:PI/2});LEFTRIGHT.forEach(s=>b.put(k.tube([[0,.0165,-.43],[s*.05,.0165,-.2],[s*.2,.0165,.1],[s*.27,.0165,.365]],.013,{seg:20,sides:10}),steel));b.put(k.cyl(.034,.03,.05,20),steel,0,.026,-.418);
  b.put(k.tube([[0,.02,-.41],[0,.3,-.432],[0,.9,-.447],[0,1.4,-.42],[0,1.74,-.32],[0,1.9,-.15],[0,1.925,0]],.0215,{seg:36,sides:12}),steel);b.put(k.ball(.024,14),steel,0,1.925,.004);
  b.put(k.torus(.018,.005,16),steel,0,1.888,0);b.put(wire(Array.from({length:lite?40:110},(_,i)=>{const n=lite?40:110,t=i/(n-1)*2*PI*8;return[Math.cos(t)*.015,1.66+i/(n-1)*.2,Math.sin(t)*.015];}),.0034,{sides:5}),k.mat('metal','metal'));b.put(k.torus(.018,.005,16),steel,0,1.64,0,{ry:PI/2});
  // the egg: a point at height y (-1..1) and angle a (0 = front); the front is cut away along a slanting plane
  const egg=(y,a,s)=>{const r=Math.sqrt(Math.max(0,1-y*y))*(1-.13*y)*(s||1);return[Math.sin(a)*r*.44,yc+y*H*(s||1),Math.cos(a)*r*.4+.005];},cut=p=>p[2]-.115+.1*(p[1]-yc);
  const canes=[],n=lite?20:31,M=lite?22:31;LEFTRIGHT.forEach(w=>{for(let i=0;i<n;i++){let run=[];const end=()=>{if(run.length>2)canes.push([wire(run,.0054,{sides:3})]);run=[];};
      for(let j=0;j<=M;j++){const v=j/M,y=-Math.cos(v*PI)*.985,p=egg(y,i/n*2*PI+w*v*2.5,1+w*.006);if(cut(p)<0)run.push(p);else end();}end();}});
  b.put(k.merge(canes),cane);
  // the rim follows the cut: from the middle of the opening, go out in its plane until the egg ends
  const inside=(x,y,z)=>{const h=(y-yc)/H;return Math.abs(h)<1&&Math.hypot(x/.44,(z-.005)/.4)<Math.sqrt(1-h*h)*(1-.13*h);},rim=[];
  for(let i=0;i<60;i++){const t=i/60*2*PI,x=Math.cos(t),y=Math.sin(t);let lo=0,hi=.9;for(let q=0;q<16;q++){const m=(lo+hi)/2;if(inside(x*m,yc+y*m,.115-.1*y*m))lo=m;else hi=m;}rim.push([x*lo,yc+y*lo,.115-.1*y*lo]);}
  b.put(wire(rim,.0165,{closed:true,sides:9}),wrap);b.put(k.lathe([[0,1.6],[.05,1.585],[.075,1.555],[.07,1.548],[0,1.56]],20),wrap);b.put(k.lathe([[0,.352],[.05,.356],[.095,.376],[.1,.388],[.05,.38],[0,.378]],24),wrap);
  b.put(wire(rim,.0165,{closed:true,sides:9}),wrap);b.put(k.lathe([[0,1.6],[.05,1.585],[.075,1.555],[.07,1.548],[0,1.56]],20),wrap);
  // cushions: a deep round seat, a big soft back, one small pillow
  b.put(prism(k,oval(.33,.3,40,2.3),.15,{e:.07,puff:.035,mid:2,round:5,f:v=>{const q=(v[0]*v[0]+v[1]*v[1])/.11;if(v[2]<0){v[0]*=.86;v[1]*=.86;}v[2]+=.03*q+.004*wob(v[0]*8,v[1]*8,0,3);}}),k.mat('soft','linen'),0,.665,.0,{rx:-PI/2});
  b.put(pillow(k,.62,.6,.18,6,{chop:.03,bend:.13,pipe:.0045}),k.mat('soft','linen'),0,1.015,-.2,{rx:-.16});
  b.put(pillow(k,.37,.37,.16,8,{chop:.06}),k.mat('accent','velvet'),-.07,.93,-.07,{rx:-.34,ry:.16,rz:.09});b.done();}});

piece('beanbag',{name:'Bean bag',cat:'chairs',w:.85,d:.9,h:.8,tint:'accent2',seat:{at:[[0,.45,.1]],eye:[0,1.02,.05],pit:-.04},build(k){
  const b=parts(k),m=k.mat('accent2','linen'),lite=isLite(k);
  const side=new T.CatmullRomCurve3([[.004,.004],[.2,.003],[.33,.006],[.4,.05],[.418,.14],[.41,.25],[.38,.37],[.325,.49],[.245,.6],[.15,.685],[.075,.725],[.03,.745],[.004,.75]].map(q=>new T.Vector3(q[0],q[1],0)),false,'centripetal');
  // slouched: the top falls to the back, the front is sat in, and the cloth creases where it folds
  const f=(u,v,o)=>{const q=side.getPointAt(v),a=u*2*PI,up=clamp(q.y/.75,0,1),z0=Math.cos(a),x0=Math.sin(a),mid=ease((up-.12)*4);let r=q.x+(o||0),y=q.y;
    r*=1+.018*wob(x0*2.6,v*5,z0*2.6,2)*Math.min(1,v*3)+.045*Math.pow(up,3)*Math.sin(a*9+2*Math.sin(v*6));
    let x=x0*r,z=z0*r*1.03-.19*Math.pow(up,1.5);
    // the hollow you sit in, and the roll of filling it pushes to the front and sides
    const d=x*x/.06+(z-.13)*(z-.13)/.05,dip=Math.exp(-d*d*.55)*ease((up-.3)*2.6);y-=.2*dip;z-=.05*dip;const rise=Math.exp(-Math.pow(Math.sqrt(d)-1.55,2)*5)*ease((up-.25)*3);y+=.022*rise;
    const crease=.006*Math.sin(d*7+x*14+2*wob(x*8,y*8,z*8,1))*mid*Math.exp(-Math.pow(d-1.7,2)*.35)+.005*Math.sin(y*46+3*Math.sin(a*2+1))*mid*(1-up)*(.6+.4*Math.sin(a*3+2));
    return[x*(1+crease/.4),Math.max(.002,y+crease*.8+(o&&y>.02?o*.6:0)),z*(1+crease/.4)+.026];};
  const nv=lite?22:44;b.put(skin(k,lite?36:78,nv,(u,v)=>f(u,v)),m);
  for(let i=0;i<6;i++)b.put(wire(Array.from({length:nv-(lite?5:9)},(_,j)=>f((i+.5)/6,(j+(lite?5:9))/nv,.0015)),.0045,{sides:5}),m);
  const top=f(0,1);b.put(k.drum(.032,.014,.005,20),m,top[0],top[1]+.001,top[2],{rx:-.3});b.put(wire(bent([[-.045,top[1]-.02,top[2]+.01],[-.04,top[1]+.04,top[2]-.015],[.04,top[1]+.04,top[2]-.015],[.045,top[1]-.02,top[2]+.01]],.03),.008,{sides:7}),m);b.done();}});

// chunky yarn: columns of V stitches. The same drawing gives the colour and, in grey, the relief
function knitting(g,W,H,base,cols,rows,flat){const cw=W/cols,rh=H/rows,c=new T.Color(base),shade=s=>'#'+c.clone().multiplyScalar(s).getHexString();g.fillStyle=flat?'#1c1c1c':shade(.5);g.fillRect(0,0,W,H);
  for(let j=-1;j<=rows;j++)for(let i=0;i<cols;i++)LEFTRIGHT.forEach(s=>{const x=(i+.5+s*.235)*cw,y=(j+.5)*rh;g.save();g.translate(x,y);g.rotate(s*.5);
    const e=g.createLinearGradient(-cw*.24,0,cw*.24,0);(flat?['#3a3a3a','#ffffff','#3a3a3a']:[shade(.66),shade(1.04),shade(.7)]).forEach((q,n)=>e.addColorStop(n/2,q));g.fillStyle=e;g.beginPath();g.ellipse(0,0,cw*.235,rh*.74,0,0,2*PI);g.fill();
    g.lineWidth=1;g.strokeStyle=flat?'rgba(0,0,0,.25)':'rgba(0,0,0,.1)';for(let q=-1;q<=1;q++){g.beginPath();g.moveTo(cw*(.09*q-.07),-rh*.55);g.quadraticCurveTo(cw*(.09*q+.1),0,cw*(.09*q-.02),rh*.55);g.stroke();}g.restore();});}
piece('pouf',{name:'Knitted pouf',cat:'chairs',w:.55,d:.55,h:.38,tint:'accent2',seat:{at:[[0,.4,0]],eye:[0,.95,0],pit:-.04},build(k){
  const cols=26,rows=22,lite=isLite(k),relief=k.canvas(1024,512,(g,W,H)=>knitting(g,W,H,'#fff',cols,rows,true));
  const m=k.pictureOf('seating-knit',1024,512,(g,W,H,c)=>knitting(g,W,H,c('accent2'),cols,rows),{bumpMap:relief,bumpScale:.012,roughness:.96});
  const side=new T.CatmullRomCurve3([[.012,.006],[.12,.003],[.2,.008],[.252,.06],[.268,.15],[.264,.24],[.232,.32],[.16,.362],[.075,.366],[.012,.352]].map(q=>new T.Vector3(q[0],q[1],0)),false,'centripetal');
  k.add(skin(k,cols*(lite?4:6),lite?18:30,(u,v)=>{const q=side.getPointAt(v),a=u*2*PI,rib=Math.pow(Math.abs(Math.sin(u*cols*PI)),.7),r=q.x-(1-rib)*.009*Math.min(1,q.x/.1)+.004*wob(Math.sin(a)*2,v*4,Math.cos(a)*2,3);
    return[Math.sin(a)*r,q.y+(q.y>.2?.004*wob(Math.sin(a)*2,v*3,Math.cos(a)*2,5)*Math.min(1,q.x*8):0),Math.cos(a)*r];}),m,0,0,0,{uv:false});
  k.add(k.drum(.02,.012,.005,16),k.mat('accent2','knit'),0,.355,0);}});

piece('bench',{name:'Upholstered bench',cat:'chairs',w:1.2,d:.45,h:.5,seat:{at:[[-.3,.48,0],[.3,.48,0]],eye:[0,1.08,0],pit:-.04},build(k){
  const b=parts(k),m=k.mat('main','velvet'),wood=k.mat('wood','wood'),brass=k.mat('metal','brass'),flat={rx:-PI/2},plan=(w,d,n)=>{const p=[];const r=d/2,l=w/2-r;for(let i=0;i<n/2;i++){const a=-PI/2+i/(n/2-1)*PI;p.push([l+Math.cos(a)*r,Math.sin(a)*r]);}for(let i=0;i<n/2;i++){const a=PI/2+i/(n/2-1)*PI;p.push([-l+Math.cos(a)*r,Math.sin(a)*r]);}return p;};
  b.put(prism(k,plan(1.17,.39,52),.05,{e:.006,round:2}),wood,0,.318,0,flat);
  b.put(prism(k,plan(1.19,.41,52),.12,{e:.04,puff:.022,mid:2}),m,0,.402,0,flat);
  b.put(wire(inset(plan(1.19,.41,52),.008).map(p=>[p[0],p[1],.05]),.0045,{closed:true,sides:5}),m,0,.402,0,flat);
  LEFTRIGHT.forEach(s=>LEFTRIGHT.forEach(t=>{b.put(k.rod([s*.47,.0,t*.165],[s*.42,.3,t*.125],.012,.02,16),wood);b.put(k.rod([s*.47,.0,t*.165],[s*.4635,.04,t*.16],.0128,.0142,16),brass);}));
  const th=throwOver(k,[[-.212,.27],[-.214,.38],[-.206,.448],[-.15,.482],[0,.49],[.15,.482],[.206,.448],[.214,.38],[.214,.2]],.32,{fold:.012,s:2,skew:.03,narrow:.06,folds:2.2});
  hang(b,k,'soft',th,.3,0,0);b.done();}});
})();
