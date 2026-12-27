/* Plants, lamps, mirrors, and two things for an empty corner: a basket with a throw and a tall vase.
   Every leaf of a plant is its own shape. All leaves and stems of one plant go into a single mesh, painted from one sheet
   of eight leaf pictures (old, young, tired), so a plant costs one draw call and still no two leaves look the same. */
(function(){
'use strict';
let T,lite=false;   // three.js and the phone setting, looked up when a piece is built
const PI=Math.PI,V=(x,y,z)=>new T.Vector3(x,y,z),mixn=(a,b,t)=>a+(b-a)*t,clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
// random numbers of this file's own: the kit has one run for everybody, and drawing a texture half way through a plant would restart it
const rand=s=>{let q=s*7919%2147483647+13;const f=()=>(q=q*16807%2147483647)/2147483647;f();f();return f;};
function piece(key,def){const build=def.build;def.build=(k,g)=>{T=window.THREE;lite=k.lathe([[0,0],[.1,0]],10).parameters.segments<10;build(k,g);};window.piece(key,def);}
// '#hex' colours mixed as the eye sees them
const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
const mix=(a,b,t)=>'#'+rgb(a).map((v,i)=>Math.round(mixn(v,rgb(b)[i],t)).toString(16).padStart(2,'0')).join('');
const fade=(h,a)=>'rgba('+rgb(h).join(',')+','+a+')';

/* ---------- leaves ---------- */
// a smooth line through points, sampled at even steps: at(t) gives [x,z] for t in 0..1
function outline(pts){const c=pts.map(q=>[q[0],q[1]]),fine=[];
  for(let i=0;i<c.length-1;i++){const p0=c[Math.max(0,i-1)],p1=c[i],p2=c[i+1],p3=c[Math.min(c.length-1,i+2)];
    for(let j=0;j<8;j++){const t=j/8,f=x=>.5*(2*p1[x]+(p2[x]-p0[x])*t+(2*p0[x]-5*p1[x]+4*p2[x]-p3[x])*t*t+(3*p1[x]-p0[x]-3*p2[x]+p3[x])*t*t*t);fine.push([f(0),f(1)]);}}
  fine.push(c[c.length-1]);const len=[0];for(let i=1;i<fine.length;i++)len.push(len[i-1]+Math.hypot(fine[i][0]-fine[i-1][0],fine[i][1]-fine[i-1][1]));
  const all=len[len.length-1];return t=>{const s=clamp(t,0,1)*all;let i=1;while(i<len.length-1&&len[i]<s)i++;const f=(s-len[i-1])/((len[i]-len[i-1])||1);
    return [mixn(fine[i-1][0],fine[i][0],f),mixn(fine[i-1][1],fine[i][1],f)];};}
// half outlines of a leaf one unit long: the stem joins at 0,0 and the tip is at 1,0; the lobes reach back past the stem
const SPLIT=outline([[0,0],[-.1,.05],[-.21,.17],[-.2,.35],[-.03,.48],[.22,.52],[.48,.45],[.72,.29],[.9,.11],[1,0]]);
const HEART=outline([[0,0],[-.09,.07],[-.13,.19],[-.06,.32],[.12,.39],[.34,.36],[.58,.25],[.8,.1],[1,0]]);
const EDGES=[0,.24,.37,.485,.595,.7,.81,1];   // where the cuts of a split leaf sit along its outline, and its fingers on the sheet
// where a point of the leaf lands on the sheet: cell 0..7, t from stem to tip, v across
const spot=(cell,t,v)=>[(cell%2+.012+.976*t)/2,1-((cell>>1)+.03+.94*v)/4];
// the bend of a leaf: x along it, y above its face, z across; it curls down by `bend` radians over its length l
function curl(x,y,z,bend,l){const a=bend/l,q=a*x;return Math.abs(a)<1e-3?[x,y,z]:[Math.sin(q)/a+y*Math.sin(q),-(1-Math.cos(q))/a+y*Math.cos(q),z];}
function normals(l){const n=new Float32Array(l.p.length),p=l.p,I=l.i;
  for(let t=0;t<I.length;t+=3){const a=I[t]*3,b=I[t+1]*3,c=I[t+2]*3,ux=p[b]-p[a],uy=p[b+1]-p[a+1],uz=p[b+2]-p[a+2],vx=p[c]-p[a],vy=p[c+1]-p[a+1],vz=p[c+2]-p[a+2],
    x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx;[a,b,c].forEach(q=>{n[q]+=x;n[q+1]+=y;n[q+2]+=z;});}
  for(let i=0;i<n.length;i+=3){const s=Math.hypot(n[i],n[i+1],n[i+2])||1;n[i]/=s;n[i+1]/=s;n[i+2]/=s;}l.n=n;return l;}
/* a heart-shaped leaf, cut between its side veins when `cut` is given. Each half is a row of fingers that share their edge up to the cut.
   o: {l length, w width factor, bend, fold, droop of the sides, cell, cut 0..1, form, na, ns} */
function heartLeaf(o,rnd){const l={p:[],u:[],i:[]},form=o.form||HEART,L=o.l,W=o.w||1,ns=o.ns||(lite?4:5),cut=o.cut||0,E=cut?EDGES:[0,1],na=o.na||(cut?(lite?2:3):(lite?5:8));
  [1,-1].forEach(side=>{const te=E.map((e,i)=>i&&i<E.length-1?e+(rnd()-.5)*.035:e);
    // each cut starts at its own depth; a young leaf has only a few
    const deep=E.map((e,i)=>!cut||i===0||i===E.length-1||rnd()>cut*1.25?99:2+Math.floor(rnd()*1.7+(i===1?1:0)+(1-cut)*1.6)),open=E.map(()=>.07+rnd()*.075);
    let last=null;for(let f=0;f<te.length-1;f++){const wide=te[f+1]-te[f],hang=(rnd()-.35)*.16*(cut?1:0),lift=(rnd()-.5)*.05*(cut?1:0);let prev=null;
      const gap=(e,j)=>{const d=deep[e];if(j<=d)return 0;const q=(j-d)/(ns-d);return open[e]*wide*(q<.5?1+q*.7:1.6-q*.6);};
      for(let a=0;a<=na;a++){const col=[];for(let j=0;j<=ns;j++){const g0=gap(f,j),g1=gap(f+1,j);
          if(a===0&&last&&g0===0){col.push(last[j]);continue;}
          const q=a/na,t=mixn(te[f]+g0,te[f+1]-g1,q),corner=Math.pow(Math.abs(q*2-1),2.5)*(q<.5?(g0?1:0):(g1?1:0));
          const s=j/ns*(1-.09*corner*(j/ns)),O=form(t),mx=.015+.93*Math.pow(clamp((t-.1)/.9,0,1),1.2);
          const x=(mixn(mx,O[0],s)-.045*Math.sin(PI*s)*clamp(t*3,0,1))*L,z=O[1]*s*L*W;
          const y=(o.fold==null?.22:o.fold)*z-(o.droop==null?.9:o.droop)*z*z/L+L*(s*s*(hang*(q-.2)+lift)+.012*Math.sin(t*23+side)*s*s*(o.wave==null?1:o.wave));
          const P=curl(x,y,z*side,o.bend||0,L);col.push(l.p.length/3);l.p.push(P[0],P[1],P[2]);
          const te0=mixn(E[f],E[f+1],(t-te[f])/wide);const u=spot(o.cell||0,te0,.5+side*.5*s);l.u.push(u[0],u[1]);}
        if(prev)for(let j=0;j<ns;j++){const A=prev[j],B=prev[j+1],C=col[j],D=col[j+1];if(side>0)l.i.push(A,B,C,C,B,D);else l.i.push(A,C,B,C,D,B);}
        prev=col;}
      last=prev;}});
  return normals(l);}
// a plain long leaf on a grid. wide(t) is the half-width 0..1 along it; wave ruffles the margin, twist turns the tip
function longLeaf(o,rnd){const l={p:[],u:[],i:[]},N=o.n||10,M=o.m||6,L=o.l,W=o.w/2,ph=rnd()*6,ph2=rnd()*6;
  for(let i=0;i<=N;i++){const t=o.even?i/N:Math.pow(i/N,.92),hw=W*o.wide(t),tw=(o.twist||0)*t,c=Math.cos(tw),s=Math.sin(tw);
    for(let j=0;j<=M;j++){const v=j/M*2-1,z=v*hw,av=Math.abs(v),y=(o.fold||0)*Math.abs(z)-(o.droop||0)*z*z/L+(o.wave||0)*L*av*av*Math.sin(t*(o.waves||13)+(v>0?ph:ph2));
      const P=curl(t*L,y*c+z*s,z*c-y*s,o.bend||0,L);l.p.push(P[0],P[1],P[2]+(o.lean||0)*L*t*t);const u=spot(o.cell||0,t,j/M);l.u.push(u[0],u[1]);}}
  const dot=t=>o.wide(t)<1e-4;for(let i=0;i<N;i++)for(let j=0;j<M;j++){const p=i*(M+1)+j,q=p+M+1;if(i||!dot(0))l.i.push(p,p+1,q);if(i<N-1||!dot(1))l.i.push(q,p+1,q+1);}return normals(l);}
// a round leaf held from below near its middle
function coinLeaf(o,rnd){const l={p:[0,0,0],u:[],i:[]},R=o.l/2,n=lite?12:22,m=3,a0=rnd()*6,off=.22;let c=spot(o.cell,.5,.5);l.u.push(c[0],c[1]);
  for(let r=1;r<=m;r++)for(let a=0;a<n;a++){const q=a/n*PI*2,s=r/m,x=Math.cos(q)*s,z=Math.sin(q)*s;
    l.p.push((x+off*s)*R,R*(-.24*s*s+.08*s*s*Math.sin(q*2+a0)+.045*s*s*Math.sin(q*3+a0*2)),z*R*.96);c=spot(o.cell,.5+x*.49,.5+z*.49);l.u.push(c[0],c[1]);}
  for(let a=0;a<n;a++){const b=(a+1)%n;l.i.push(0,1+b,1+a);for(let r=1;r<m;r++){const p=1+(r-1)*n,q=p+n;l.i.push(p+a,p+b,q+a,q+a,p+b,q+b);}}return normals(l);}
// a stem that gets thinner: points [[x,y,z],...], radius r0 to r1. It is painted from the last cell of the sheet
function stalk(points,r0,r1,o){o=o||{};const c=new T.CatmullRomCurve3(points.map(q=>q.isVector3?q:V(q[0],q[1],q[2])),false,'centripetal'),n=o.seg||(lite?6:10),m=o.sides||(lite?4:6),F=c.computeFrenetFrames(n,false),l={p:[],n:[],u:[],i:[]};
  for(let i=0;i<=n;i++){const p=c.getPointAt(i/n),r=mixn(r0,r1,i/n)*(o.rough?1+o.rough*Math.sin(i*2.3):1);for(let j=0;j<=m;j++){const a=j/m*PI*2,x=Math.cos(a),y=Math.sin(a),N=F.normals[i],B=F.binormals[i];
      const d=[N.x*x+B.x*y,N.y*x+B.y*y,N.z*x+B.z*y];l.p.push(p.x+d[0]*r,p.y+d[1]*r,p.z+d[2]*r);l.n.push(d[0],d[1],d[2]);const u=spot(o.cell==null?7:o.cell,i/n,j/m);l.u.push(u[0],u[1]);}}
  for(let i=0;i<n;i++)for(let j=0;j<m;j++){const p=i*(m+1)+j,q=p+m+1;l.i.push(p,q,p+1,q,q+1,p+1);}l.curve=c;return l;}
// gathers leaves and stems into one geometry
function bag(){const P=[],N=[],U=[],I=[];return{   // put(leaf, where) adds one, geo() is the mesh of them all
  put(l,m){const v0=P.length/3,v=V(),nm=m&&new T.Matrix3().getNormalMatrix(m);for(let i=0;i<l.p.length;i+=3){v.fromArray(l.p,i);if(m)v.applyMatrix4(m);P.push(v.x,v.y,v.z);v.fromArray(l.n,i);if(m)v.applyMatrix3(nm).normalize();N.push(v.x,v.y,v.z);}
    for(let i=0;i<l.u.length;i++)U.push(l.u[i]);for(let i=0;i<l.i.length;i++)I.push(l.i[i]+v0);return l;},
  // random growth never fills its space exactly: ease each side to the size the piece says it has, so it also stands in the middle.
  // y0 is the soil; it stays put, and so does the middle, where the stems are. `ease` does the same to other points, such as the branches
  fit(y0,w,h,d){const lo=[0,0],hi=[0,0];let y=y0;for(let i=0;i<P.length;i+=3){y=Math.max(y,P[i+1]);[0,2].forEach((c,n)=>{lo[n]=Math.min(lo[n],P[i+c]);hi[n]=Math.max(hi[n],P[i+c]);});}
    const f=(v,n,s)=>v*clamp(v<0?-s/2/lo[n]:s/2/hi[n],.8,1.3),up=(h-y0)/(y-y0),core=w*.06;
    this.ease=A=>{for(let i=0;i<A.length;i+=3){const k=clamp((Math.hypot(A[i],A[i+2])-core)/core/2,0,1);A[i]=mixn(A[i],f(A[i],0,w),k);if(A[i+1]>y0)A[i+1]=y0+(A[i+1]-y0)*up;A[i+2]=mixn(A[i+2],f(A[i+2],1,d),k);}};this.ease(P);return this;},
  geo(){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setIndex(I);return g;}};}
// sets a leaf at a point: it runs along dir, its face looks up as far as it can, then rolls by `roll`
function aim(at,dir,roll,face){const x=dir.clone().normalize(),z=x.clone().cross(face||V(0,1,0));if(z.lengthSq()<1e-6)z.set(0,0,1);z.normalize();const y=z.clone().cross(x);
  if(roll){const c=Math.cos(roll),s=Math.sin(roll),z2=z.clone().multiplyScalar(c).addScaledVector(y,s);y.multiplyScalar(c).addScaledVector(z,-s);z.copy(z2);}
  return new T.Matrix4().makeBasis(x,y,z).setPosition(at);}
const round=(a,y)=>V(Math.cos(a),y||0,Math.sin(a)),LIGHT=()=>V(-.12,1,.5);   // leaves turn toward the light, which is up and in front of the plant

/* ---------- the sheets the leaves are painted from ---------- */
// looks: seven [face, margin, vein] colours and one stem colour; draw(g,w,h,look,rnd) adds what is particular to the plant
function sheet(k,key,looks,stem,draw,o){const n=lite?512:1024,m=k.picture('decor-'+key,n,n,(g,W,H)=>{const w=W/2,h=H/4,rnd=rand(41);
    for(let i=0;i<8;i++){g.save();g.beginPath();g.rect(i%2*w,(i>>1)*h,w,h);g.clip();g.translate(i%2*w,(i>>1)*h);const c=i<7?looks[i%looks.length]:[stem,stem,stem];
      let q=g.createLinearGradient(0,0,0,h);q.addColorStop(0,c[1]);q.addColorStop(.3,c[0]);q.addColorStop(.5,mix(c[0],'#000000',.1));q.addColorStop(.7,c[0]);q.addColorStop(1,c[1]);g.fillStyle=q;g.fillRect(0,0,w,h);
      if(i<7){q=g.createLinearGradient(0,0,w,0);q.addColorStop(0,fade(c[2],.35));q.addColorStop(.25,fade(c[2],0));q.addColorStop(.85,fade(c[1],0));q.addColorStop(1,fade(c[1],.4));g.fillStyle=q;g.fillRect(0,0,w,h);}
      // uneven colour, as on anything that grew
      for(let b=0;b<46;b++){const x=rnd()*w,y=rnd()*h,r=(.06+rnd()*.2)*h,d=rnd()<.5?'#10200c':c[1];q=g.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,fade(d,.11));q.addColorStop(1,fade(d,0));g.fillStyle=q;g.fillRect(x-r,y-r,r*2,r*2);}
      if(i<7)draw(g,w,h,c,rnd,i);g.restore();}},{side:T.DoubleSide,roughness:(o&&o.roughness)||.42});
  // light comes through a leaf: a trace of its own colour keeps the shaded side green instead of black
  if(!m.userData.lit){m.userData.lit=true;m.emissiveMap=m.map;m.emissive=new T.Color(1,1,1);m.emissiveIntensity=(o&&o.through)||.07;m.bumpMap=m.map;m.bumpScale=(o&&o.bump)||.0015;}
  return m;}
const line=(g,c,w,a,pts)=>{g.strokeStyle=fade(c,a);g.lineWidth=w;g.lineCap='round';g.beginPath();g.moveTo(pts[0],pts[1]);if(pts.length>4)g.quadraticCurveTo(pts[2],pts[3],pts[4],pts[5]);else g.lineTo(pts[2],pts[3]);g.stroke();};
const rib=(g,w,h,c,a,t)=>{g.fillStyle=fade(c,a);g.beginPath();g.moveTo(0,h/2-t);g.lineTo(w,h/2-t*.15);g.lineTo(w,h/2+t*.15);g.lineTo(0,h/2+t);g.fill();};
// a side vein lies in a soft furrow
const vein=(g,w,c,a,pts)=>{line(g,'#0c1a0a',w*4,a*.16,pts);line(g,c,w,a,pts);};
function greens(k){const a=k.role('leaf'),b=k.role('leaf2'),c=k.role('leaf3');return{a,b,c};}

/* ---------- pots and soil ---------- */
// unglazed clay or cast concrete: fine grit, faint rings from the wheel, and pinholes if it was cast
function earth(k,role,holes){const m=k.pictureOf('decor-earth-'+role,512,512,(g,w,h,c)=>{const b=c(role),r=rand(15);g.fillStyle=b;g.fillRect(0,0,w,h);
    if(!holes)for(let i=0;i<22;i++){const y=r()*h,t=5+r()*40;[0,h,-h].forEach(o=>{const G=g.createLinearGradient(0,y+o-t,0,y+o+t),d=i%2?'#ffffff':'#2a160c';G.addColorStop(0,fade(d,0));G.addColorStop(.5,fade(d,.045));G.addColorStop(1,fade(d,0));g.fillStyle=G;g.fillRect(0,y+o-t,w,t*2);});}
    for(let i=0;i<9000;i++){g.fillStyle=fade(r()<.5?'#fff4e6':'#2a160c',.05+r()*.13);g.fillRect(r()*w,r()*h,1+r()*1.6,1+r());}
    if(holes)for(let i=0;i<70;i++){g.fillStyle=fade('#2b2723',.25+r()*.35);g.beginPath();g.arc(r()*w,r()*h,.8+r()*r()*3.4,0,7);g.fill();}},{roughness:.88});
  if(!m.bumpMap){const t=m.map;t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(1/.3,1/.3);m.bumpMap=t;m.bumpScale=.0009;}return m;}
// a pot with a wall: the outside profile [[r,y],...] from the bottom up, then over the rim and down to the soil
function turned(k,pr,seg){const g=k.lathe(pr,seg),u=g.attributes.uv,n=pr.length,R=Math.max.apply(0,pr.map(q=>q[0])),round=Math.max(1,Math.round(PI*2*R/.3))*.3,len=[0];for(let i=1;i<n;i++)len.push(len[i-1]+Math.hypot(pr[i][0]-pr[i-1][0],pr[i][1]-pr[i-1][1]));
  for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i)*round,len[i%n]);return g;}
const pot=(k,m,out,wall,deep,seg)=>{const e=out[out.length-1],r=e[0],y=e[1];k.add(turned(k,[[0,out[0][1]],[out[0][0]-.004,out[0][1]],[out[0][0]-.004,out[0][1]]].concat(out,[[r-wall*.15,y+wall*.3],[r-wall*.5,y+wall*.42],[r-wall*.85,y+wall*.3],[r-wall,y],[r-wall,y-deep]]),seg||44),m,0,0,0,{uv:false});};
function soil(k,r,y,s,chips){const rnd=rand(s),R=[0,.3,.6,.85,1],n=lite?14:22,l={p:[0,y+.022,0],u:[],i:[]},g=new T.BufferGeometry();
  for(let i=1;i<R.length;i++)for(let a=0;a<n;a++){const q=a/n*PI*2;l.p.push(Math.cos(q)*R[i]*r,y+.02*(1-R[i]*R[i])+(i<4?(rnd()-.5)*.009:0),Math.sin(q)*R[i]*r);}
  for(let a=0;a<n;a++){const b=(a+1)%n;l.i.push(0,1+b,1+a);for(let i=1;i<R.length-1;i++){const p=1+(i-1)*n,q=p+n;l.i.push(p+a,p+b,q+a,q+a,p+b,q+b);}}
  g.setAttribute('position',new T.Float32BufferAttribute(l.p,3));g.setIndex(l.i);g.computeVertexNormals();k.add(g,k.mat('soil','matte'),0,0,0);
  const bits=[],nb=chips==null?26:chips,z=clamp(r/.13,.5,1);for(let i=0;i<nb;i++){const a=rnd()*PI*2,q=Math.sqrt(rnd())*.9;bits.push([k.ball((.008+rnd()*.008)*z,6),Math.cos(a)*q*r,y+.021*(1-q*q)+.002,Math.sin(a)*q*r,rnd()*3,rnd()*3,rnd()*3,[1.5,.55,1]]);}
  if(nb)k.add(k.merge(bits),k.mat('#6d5441','matte'),0,0,0);}
// woven seagrass: rows of fat stitches, each row half a stitch along
function weave(k,key,cols){const m=k.picture('decor-weave-'+key,512,512,(g,W,H)=>{const rnd=rand(9),R=8,C=8,w=W/C,h=H/R;g.fillStyle=mix(cols[0],'#1c1008',.72);g.fillRect(0,0,W,H);
    for(let j=0;j<R;j++)for(let i=-1;i<=C;i++){const x=(i+(j%2)*.5)*w,y=j*h,id=(i+C)%C,t=((id*7+j*13)%11)/11,c=mix(cols[0],cols[1],t),q=g.createLinearGradient(0,y,0,y+h);
      q.addColorStop(0,mix(c,'#1c1008',.55));q.addColorStop(.3,mix(c,'#ffffff',.1));q.addColorStop(.55,c);q.addColorStop(1,mix(c,'#1c1008',.62));g.fillStyle=q;g.beginPath();g.ellipse(x+w/2,y+h/2,w*.56,h*.47,0,0,PI*2);g.fill();
      for(let f=0;f<5;f++){const v=y+h*(.2+f*.15);g.strokeStyle=f%2?fade(mix(c,'#1c1008',.5),.45):fade(mix(c,'#fff6e0',.45),.5);g.lineWidth=1.6;g.beginPath();g.moveTo(x-w*.02,y+h*.5+(v-y-h*.5)*.35);g.quadraticCurveTo(x+w/2,v+(v-y-h*.5)*.35,x+w*1.02,y+h*.5+(v-y-h*.5)*.35);g.stroke();}}
    },{roughness:.86,side:T.DoubleSide});
  if(!m.bumpMap){m.map.wrapS=m.map.wrapT=T.RepeatWrapping;m.bumpMap=m.map;m.bumpScale=.006;}return m;}
// two strands twisted round each other along a line
function rope(k,points,r,turns,closed){const c=new T.CatmullRomCurve3(points.map(q=>V(q[0],q[1],q[2])),!!closed,'centripetal'),n=Math.round(turns*(lite?4:6)),F=c.computeFrenetFrames(n,!!closed),out=[];
  [0,PI].forEach(a0=>{const p=[];for(let i=0;i<n+(closed?0:1);i++){const a=a0+i/n*turns*PI*2,q=c.getPointAt(i/n).addScaledVector(F.normals[i],Math.cos(a)*r*.55).addScaledVector(F.binormals[i],Math.sin(a)*r*.55);p.push([q.x,q.y,q.z]);}
    out.push([k.tube(p,r*.62,{seg:n,sides:lite?4:5,closed:!!closed})]);});return k.merge(out);}
/* a woven basket: base radius r0, belly r1, mouth r2, height h; the rim is a rope and so are the two handles */
function basket(k,r0,r1,r2,h,cols,key){const M=weave(k,key,cols),rows=Math.round(h/.021),pr=[],R=t=>{const a=mixn(r0,r1,Math.sin(Math.min(1,t*1.35)*PI/2));return t<.74?a:mixn(a,r2,Math.pow((t-.74)/.26,1.6));};
  for(let j=0;j<=rows*2;j++){const t=j/(rows*2);pr.push([R(t)+(j%2?.0035:-.001),.004+t*(h-.016)]);}
  const g=k.lathe([[0,.003],[r0-.004,.003]].concat(pr),48),u=g.attributes.uv,n=pr.length+1,around=Math.round(PI*2*r1/.05/8*2)/2;
  for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i)*around,Math.max(0,(u.getY(i)*n-1)/(n-1))*rows/8);k.add(g,M,0,0,0,{uv:false});
  const ring=[];for(let i=0;i<20;i++){const a=i/20*PI*2;ring.push([Math.cos(a)*r2,h-.011,Math.sin(a)*r2]);}const parts=[[rope(k,ring,.0115,30,true)]];
  [0,PI].forEach(a=>{const o=(x,y,z)=>[Math.cos(a)*x-Math.sin(a)*z,y,Math.sin(a)*x+Math.cos(a)*z];parts.push([rope(k,[o(r2+.004,h-.055,-.055),o(r2+.012,h-.01,-.056),o(r2+.016,h+.022,-.034),o(r2+.017,h+.03,0),o(r2+.016,h+.022,.034),o(r2+.012,h-.01,.056),o(r2+.004,h-.055,.055)],.0085,11)]);});
  k.add(k.merge(parts),k.mat(mix(cols[0],cols[1],.5),'matte'),0,0,0);return R;}

/* ---------- greenery ---------- */
piece('plantMonstera',{name:'Monstera',cat:'greenery',tint:'clay',w:.85,d:.85,h:1,solid:[[-.24,-.24,.24,.24]],build(k){
  const rnd=rand(2),c=greens(k),y0=.262,B=bag();
  const pr=[];for(let i=0;i<=24;i++){const t=i/24,r=.135+.055*Math.sin(Math.min(1,t*1.25)*PI/2)-.022*Math.pow(clamp((t-.7)/.3,0,1),1.5);pr.push([r+.0065*Math.abs(Math.sin(t*PI*8)),.012+t*.276]);}
  pot(k,earth(k,'clay'),pr,.02,.045,48);k.add(k.lathe([[0,0],[.15,0],[.158,.002],[.172,.016],[.1715,.019],[.168,.0185],[.155,.007],[0,.006]],48),k.mat('clay','matte'),0,0,0);
  soil(k,.158,y0-.006,3);
  const M=sheet(k,'monstera',[[c.c,mix(c.c,c.a,.6),'#a9c48a'],[mix(c.c,'#16321c',.35),c.c,'#9dbb84'],[mix(c.a,c.c,.5),c.a,'#b4cd92'],[c.a,mix(c.a,c.b,.5),'#bdd598'],[mix(c.a,c.b,.45),c.b,'#c9dfa0'],[mix(c.b,'#8fbf4a',.45),mix(c.b,'#a5cf5a',.6),'#e0efb0'],[mix(c.c,c.a,.4),mix(c.a,'#a89a3c',.35),'#b9c88a']],'#5c8345',(g,w,h,q,r,look)=>{
    for(let i=0;i<EDGES.length-1;i++){const u=(EDGES[i]+EDGES[i+1])/2*w,n=i?1:3;for(let e=0;e<n;e++){const x=n>1?(.3+e*.32)*EDGES[1]*w:u;[0,h].forEach(y=>vein(g,2.4,q[2],.4,[x-w*.02,h/2,x,h*.3+y*.4,x+w*.012,y]));}
      for(let e=0;e<5;e++){const x=mixn(EDGES[i],EDGES[i+1],r())*w;[0,h].forEach(y=>line(g,q[2],1,.07,[x,h/2,x+r()*9-4,h*.3+y*.4,x+r()*24-8,y]));}}
    rib(g,w,h,q[2],.8,4);
    // the oldest leaves have holes as well as cuts, close to the midrib
    if(look!==5&&look!==4){g.globalCompositeOperation='destination-out';for(let i=1;i<EDGES.length-2;i++)[-1,1].forEach(s=>{if(r()<.35)return;g.beginPath();g.ellipse(EDGES[i]*w+(r()-.5)*8,h/2+s*h*(.075+r()*.02),w*.0085+r()*3,h*(.026+r()*.014),0,0,7);g.fill();});g.globalCompositeOperation='source-over';}},{roughness:.46,bump:.0015});M.alphaTest=.5;
  const n=lite?10:13;for(let i=0;i<n;i++){const young=i/(n-1),a=i*2.4+(rnd()-.5)*.8+.6,H=mixn(.24,.62,Math.pow(young,.72))+(rnd()-.5)*.1,r=mixn(.22,.05,Math.pow(young,1.3))+(rnd()-.5)*.05,l=mixn(.31,.18,Math.pow(young,1.7))*(.84+rnd()*.28);
    const o=round(a),b=round(a+rnd()-.5).multiplyScalar(.012+rnd()*.03),E=V(o.x*r,y0+H,o.z*r),lean=(rnd()-.5)*.05;
    B.put(stalk([b.clone().setY(y0-.01),V(b.x*1.5+o.x*r*.16+lean,y0+H*.45,b.z*1.5+o.z*r*.16-lean),V(o.x*r*.62,y0+H*.9,o.z*r*.62),E],.0075,.0042,{seg:lite?7:12}));
    const dip=mixn(.5,.25,young)+(rnd()-.5)*.55,yaw=a+(rnd()-.5)*.9,d=round(yaw).multiplyScalar(Math.cos(dip));d.y=-Math.sin(dip);
    B.put(heartLeaf({l,na:lite?2:3,ns:lite?4:6,w:1.06+rnd()*.14,form:SPLIT,cut:young>.86?.2:mixn(1,.6,young),bend:.25+rnd()*.6,fold:.1+rnd()*.2,droop:.35+rnd()*.5,cell:young>.88?5:young>.7?4:[0,1,2,3,0,6,2][Math.floor(rnd()*7)]},rnd),aim(E,d,(rnd()-.5)*.6,LIGHT()));}
  // the newest leaf, still rolled up
  B.put(stalk([[.01,y0,-.01],[.022,y0+.2,-.012],[.034,y0+.36,-.006]],.005,.0045,{seg:7}));B.put(stalk([[.034,y0+.36,-.006],[.042,y0+.45,0],[.052,y0+.54,.012]],.0085,.0012,{seg:7,cell:5}));
  k.add(B.fit(y0,.85,1,.85).geo(),M,0,0,0,{uv:false});}});

const LYRE=[[0,0],[.03,.2],[.08,.36],[.2,.5],[.32,.5],[.45,.62],[.6,.88],[.74,1],[.86,.93],[.94,.68],[.985,.32],[1,0]];
const table=pts=>t=>{let i=1;while(i<pts.length-1&&pts[i][0]<t)i++;const a=pts[i-1],b=pts[i],f=clamp((t-a[0])/(b[0]-a[0]),0,1);return mixn(a[1],b[1],f);};
piece('plantFig',{name:'Fiddle-leaf fig',cat:'greenery',tint:null,w:.8,d:.8,h:1.8,solid:[[-.22,-.22,.22,.22]],build(k){
  const rnd=rand(58),c=greens(k),y0=.31,B=bag(),wood=bag(),wide=table(LYRE);
  basket(k,.145,.185,.178,.33,['#c79c66','#a87b48'],'fig');soil(k,.172,y0-.02,4,0);
  const M=sheet(k,'fig',[[mix(c.a,c.c,.45),c.a,'#c3d08d'],[c.c,mix(c.c,c.a,.7),'#b4c583'],[c.a,mix(c.a,c.b,.5),'#cddb98'],[mix(c.a,c.b,.4),mix(c.b,c.a,.25),'#d6e29f'],[mix(c.b,'#86b545',.4),mix(c.b,'#9cc957',.5),'#e6efb2'],[mix(c.a,'#86903c',.3),mix(c.a,'#a7923d',.45),'#d3cf8d'],[mix(c.c,'#1d3a20',.3),c.c,'#a8bd7c']],'#6f8a4a',(g,w,h,q,r)=>{
    // light patches between the veins make the leaf look quilted
    for(let i=0;i<8;i++){const x=(.03+i*.115)*w,e=(.13+.02*i)*w;[-1,1].forEach(s=>{const G=g.createRadialGradient(x+e*.75,h/2+s*h*.25,2,x+e*.75,h/2+s*h*.25,h*.24);G.addColorStop(0,fade(q[1],.5));G.addColorStop(1,fade(q[1],0));g.fillStyle=G;g.fillRect(0,0,w,h);});}
    for(let i=0;i<8;i++){const x=(.03+i*.115)*w,e=(.13+.02*i)*w;[-1,1].forEach(s=>vein(g,2.8,q[2],.5,[x,h/2,x+e*.55,h/2+s*h*.2,x+e,h/2+s*h*.5]));
      for(let j=0;j<7;j++){const s=r()<.5?-1:1,y=r()*.4,X=x+e*y*2;line(g,q[2],1,.2,[X,h/2+s*y*h,X+30,h/2+s*(y+.05)*h,X+56,h/2+s*(y+.02)*h]);}}
    rib(g,w,h,q[2],.8,5);},{roughness:.44,bump:.0025});
  const trunk=wood.put(stalk([[0,y0-.02,0],[.012,.6,-.008],[-.012,.86,.006],[.006,1.06,.012],[.02,1.22,.002],[.012,1.38,-.012],[.015,1.56,-.004]],.0135,.0055,{seg:lite?14:26,sides:8,rough:.05})).curve;
  const arm1=wood.put(stalk([[-.008,.9,.007],[-.05,1.0,.04],[-.1,1.14,.075],[-.115,1.3,.09],[-.11,1.42,.1]],.0085,.0045,{seg:14})).curve;
  const arm2=wood.put(stalk([[.008,1.08,.012],[.05,1.16,-.03],[.09,1.28,-.07],[.105,1.4,-.085]],.0075,.0042,{seg:12})).curve;
  [[trunk,.44,19,0],[arm1,.3,15,1.1],[arm2,.28,13,2.2]].forEach(q=>{for(let i=0;i<q[2];i++){const t=i/(q[2]-1),at=q[0].getPointAt(mixn(q[1],1,Math.pow(t,.85))),ax=q[0].getTangentAt(mixn(q[1],1,t)),a=q[3]+i*2.4+(rnd()-.5)*.7;
      const l=mixn(.285,.14,Math.pow(t,2.2))*(.78+rnd()*.36),up=mixn(-.05,1.7,Math.pow(t,1.5))+(rnd()-.5)*.35,d=round(a,up).normalize(),E=at.clone().addScaledVector(d,.028+rnd()*.018);
      B.put(stalk([at,at.clone().addScaledVector(d,.018).add(V(0,.002,0)),E],.0032,.0026,{seg:3,sides:5}));
      B.put(longLeaf({l,w:l*(.68+rnd()*.14),wide,n:lite?8:12,m:lite?4:6,bend:mixn(.95,.35,t)*(.6+rnd()*.7),fold:.12+rnd()*.24,droop:.3,wave:.022+rnd()*.022,waves:15,twist:(rnd()-.5)*.5,cell:t>.86?4:t>.65?3:[0,1,2,0,6,2,5,1][Math.floor(rnd()*8)]},rnd),aim(E,d,(rnd()-.5)*.8,LIGHT()));}});
  k.add(B.fit(y0,.8,1.8,.8).geo(),M,0,0,0,{uv:false});
  const wg=wood.geo();B.ease(wg.attributes.position.array);k.add(wg,k.mat('#86705a','matte'),0,0,0);}});

piece('plantSnake',{name:'Snake plant',cat:'greenery',tint:'clay',w:.35,d:.35,h:.85,build(k){
  const rnd=rand(12),c=greens(k),y0=.215,B=bag();
  pot(k,k.mat('clay','ceramic'),[[.1,.042],[.11,.046],[.118,.062],[.138,.2],[.14,.232]],.014,.04,48);
  const feet=[];for(let i=0;i<3;i++){const a=i/3*PI*2+.5;feet.push([k.rod([Math.cos(a)*.107,0,Math.sin(a)*.107],[Math.cos(a)*.092,.05,Math.sin(a)*.092],.0085,.0145)]);}k.add(k.merge(feet),k.mat('wood','wood'),0,0,0);
  soil(k,.125,y0-.012,8,18);
  const wide=table([[0,.5],[.1,.6],[.3,.82],[.55,1],[.75,.92],[.88,.66],[.96,.3],[1,.02]]);
  const M=sheet(k,'snake',[['#4f7a4c','#cfc56a','#a9bf94'],['#44703f','#d6cb74','#9db98a'],['#5d8757','#c3c26c','#b6cba0'],['#3c6540','#cabf62','#94b083']],'#4f7a4c',(g,w,h,q,r,i)=>{
    g.fillStyle=mix(q[0],'#a5bd92',.25);g.fillRect(0,0,w,h);
    // broken bands across the blade, darker than its ground
    for(let x=-10;x<w+10;x+=7+r()*8){const dark=r();g.strokeStyle=fade(dark<.7?'#1d3d26':'#c0d2ac',dark<.7?.35+r()*.5:.35);g.lineWidth=2+r()*6;g.beginPath();let y=r()*h*.2;const X=x+r()*8;g.moveTo(X,y);while(y<h*(.75+r()*.3)){y+=8+r()*12;g.lineTo(X+(r()-.5)*13,y);}g.stroke();}
    for(let y=0;y<h;y+=5)line(g,'#e4efd2',1,.07,[0,y,w,y]);
    [0,1].forEach(s=>{const e=h*.115,y=s?h-e:0,G=g.createLinearGradient(0,s?h:0,0,s?h-e:e);G.addColorStop(0,q[1]);G.addColorStop(.8,q[1]);G.addColorStop(1,fade(q[1],0));g.fillStyle=G;g.fillRect(0,y,w,e);});
  },{roughness:.4,bump:.001});
  const n=lite?11:15;for(let i=0;i<n;i++){const t=i/n,a=i*2.4+rnd()*.6,r=.075*Math.sqrt(t)+rnd()*.012,l=mixn(.62,.3,Math.pow(t,1.3))*(.84+rnd()*.26),lean=.03+t*.2+rnd()*.07,d=round(a+(rnd()-.5)*.8).multiplyScalar(Math.sin(lean));d.y=Math.cos(lean);
    B.put(longLeaf({l,w:.05+rnd()*.02+(l>.45?.008:0),wide,n:lite?9:14,m:4,even:true,bend:(rnd()-.55)*.4,fold:.42+rnd()*.3,twist:(rnd()-.5)*1.5,lean:(rnd()-.5)*.12,cell:Math.floor(rnd()*7)},rnd),aim(V(Math.cos(a)*r,y0-.012,Math.sin(a)*r),d,0,round(a+PI+(rnd()-.5)*2.2)));}
  k.add(B.fit(y0,.34,.85,.34).geo(),M,0,0,0,{uv:false});}});

piece('plantOlive',{name:'Olive tree',cat:'greenery',tint:null,w:.85,d:.85,h:1.75,solid:[[-.21,-.21,.21,.21]],build(k){
  const rnd=rand(3),y0=.315,B=bag(),wood=bag();
  pot(k,earth(k,'#b3ada2',true),[[.13,0],[.136,.004],[.148,.03],[.196,.27],[.2,.31],[.203,.325],[.203,.352]],.026,.05,48);soil(k,.178,y0,6,0);
  const stones=[];for(let i=0;i<(lite?36:64);i++){const a=rnd()*PI*2,q=Math.sqrt(rnd())*.165;stones.push([k.ball(.009+rnd()*.01,6),Math.cos(a)*q,y0+.018*(1-q*q/.03)+.004,Math.sin(a)*q,rnd()*3,rnd()*3,0,[1.2,.7,1]]);}k.add(k.merge(stones),k.mat('#d9d2c4','matte'),0,0,0);
  const M=sheet(k,'olive',[['#5f7257','#6f8266','#b6c2a4'],['#4d6249','#5d7156','#a3b192'],['#71836a','#84957c','#c3cdb4'],['#93a08c','#a4b09c','#cbd3c0'],['#a7b2a0','#b4beac','#d8decf'],['#7d9063','#90a374','#cbd6ae'],['#586b4b','#6a7d58','#aebc97']],'#8d8671',(g,w,h,q)=>rib(g,w,h,q[2],.8,9),{roughness:.55,through:.1,bump:.0006});
  const bark=(p,a,b,o)=>wood.put(stalk(p,a,b,o));
  // two stems wind round each other; the limbs leave them low, so the crown is open
  const s1=bark([[-.02,y0-.02,0],[.016,.5,.018],[-.016,.68,-.012],[.02,.88,-.018],[.004,1.04,.012],[.03,1.2,.01]],.02,.0085,{seg:lite?14:26,sides:8,rough:.1}).curve,s2=bark([[.024,y0-.02,-.008],[-.014,.5,-.02],[.02,.7,.016],[-.02,.86,.022],[-.055,1.02,-.004],[-.075,1.17,-.02]],.014,.007,{seg:lite?12:22,sides:7,rough:.1}).curve;
  const wide=t=>Math.pow(Math.sin(PI*Math.pow(clamp(t,0,1),.85)),.7),limbs=[],nl=lite?8:11;
  for(let i=0;i<nl;i++){const a=i*2.4+rnd()*.5,s=i%2?s2:s1,p=s.getPointAt(mixn(.68,1,i/(nl-1))),h=mixn(1.12,1.62,(i*5%nl)/(nl-1)),r=Math.sqrt(Math.max(.05,1-Math.pow((h-1.28)/.42,2)))*.25*(.8+rnd()*.4),e=V(Math.cos(a)*r,h,Math.sin(a)*r),m=p.clone().lerp(e,.5).add(V((rnd()-.5)*.05,.03+rnd()*.03,(rnd()-.5)*.05));
    limbs.push(bark([p,m,e],.0062,.0028,{seg:8,sides:5}).curve);}
  let count=0;limbs.forEach((c,li)=>{const nt=lite?5:6;for(let i=0;i<=nt;i++){const t=i===nt?1:.25+i/nt*.72,p=c.getPointAt(t),ax=c.getTangentAt(t),a=rnd()*6.28,o=p.clone().sub(V(0,1.18,0)).normalize(),d=o.multiplyScalar(.75).add(round(a,rnd()*.7-.1).multiplyScalar(i===nt?.25:.75)).addScaledVector(ax,.35).normalize();
      let l=.13+rnd()*.13;const far=Math.hypot(p.x+d.x*l,p.z+d.z*l);if(far>.36)l=Math.max(.06,l-(far-.36)*1.3);   // no twig sticks out of the crown
      const e=p.clone().addScaledVector(d,l).add(V(0,-.035-rnd()*.045,0)),m=p.clone().addScaledVector(d,l*.55).add(V(0,.008,0)),w=bark([p,m,e],.0022,.0009,{seg:5,sides:3}).curve,np=Math.round(l/(lite?.026:.0225));
      for(let j=1;j<=np;j++){const u=j/np,q=w.getPointAt(u),x=w.getTangentAt(u),turn=j*1.57+a;
        const side=x.clone().cross(Math.abs(x.y)>.9?V(1,0,0):V(0,1,0)).normalize(),up=side.clone().cross(x);
        (j===np?[0,1,2]:[0,1]).forEach(f=>{const b=turn+f*(j===np?2.1:PI)+(rnd()-.5)*.5,out=side.clone().multiplyScalar(Math.cos(b)).addScaledVector(up,Math.sin(b)),dir=x.clone().multiplyScalar(.5+rnd()*.7).add(out).add(V(0,.1-rnd()*.3,0)),ll=(.05+rnd()*.03)*(1-.35*u)*(lite?1.3:1);count++;
          B.put(longLeaf({l:ll,w:ll*(.22+rnd()*.06),wide,n:lite?2:3,m:2,bend:(rnd()-.3)*.9,fold:.3,cell:u>.8?[2,5,3][count%3]:[0,1,2,3,4,0,6,1][Math.floor(rnd()*8)]},rnd),aim(q,dir,(rnd()-.5)*1.6));});}}});
  B.fit(y0,.85,1.75,.85);const wg=wood.geo();B.ease(wg.attributes.position.array);k.add(wg,k.mat('#8b8172','matte'),0,0,0);
  k.add(B.geo(),M,0,0,0,{uv:false});
  }});

piece('plantStand',{name:'Plant on a stand',cat:'greenery',tint:'clay',w:.42,d:.42,h:1.15,build(k){
  const rnd=rand(2),c=greens(k),B=bag(),W=k.mat('wood','wood'),y0=.875;
  // four turned legs reach past a cross that carries the pot
  const legs=[];for(let i=0;i<4;i++){const a=i/4*PI*2+PI/4,x=Math.cos(a),z=Math.sin(a);legs.push([k.rod([x*.165,0,z*.165],[x*.139,.8,z*.139],.0095,.0135,14)],[k.ball(.0135,12),x*.139,.8,z*.139]);}k.add(k.merge(legs),W,0,0,0);
  [PI/4,-PI/4].forEach((a,i)=>k.add(k.box(.285,.026,.02,.004),W,0,.66+i*.0005,0,{ry:a}));
  pot(k,earth(k,'clay'),[[.075,.674],[.085,.677],[.105,.695],[.12,.735],[.126,.79],[.124,.86],[.122,.888]],.012,.035,48);
  // dipped in a pale glaze as far as the shoulder; the foot stays bare clay
  k.add(k.lathe([[.1205,.742],[.1222,.7425],[.1272,.79],[.1252,.86],[.1232,.8885],[.119,.8925],[.1125,.8925],[.1092,.888],[.1092,.862]],48),k.mat('white','ceramic'),0,0,0);soil(k,.11,y0-.014,5,10);
  const M=sheet(k,'pothos',[[c.a,mix(c.a,c.b,.5),'#d9dd8c'],[mix(c.a,c.c,.5),c.a,'#cdd584'],[mix(c.a,c.b,.5),c.b,'#e4e59c'],[mix(c.b,'#93bb48',.4),mix(c.b,'#a8cb5b',.5),'#eef0b4'],[c.b,mix(c.b,'#93bb48',.3),'#e9ebaa'],[c.c,mix(c.c,c.a,.6),'#bccb7c'],[mix(c.a,'#7e9a3c',.35),c.b,'#e2df92']],'#86a052',(g,w,h,q,r,i)=>{
    if(i%3!==1)for(let s=0;s<16;s++){const x=(.1+r()*.75)*w,y=h/2+(r()<.5?-1:1)*(.06+r()*.36)*h,l=14+r()*60;g.fillStyle=fade(q[2],.18+r()*.3);g.beginPath();g.ellipse(x,y,l,2+r()*8,(y>h/2?1:-1)*(.5+r()*.3),0,PI*2);g.fill();}   // cream splashes follow the veins
    for(let j=0;j<8;j++)[0,h].forEach(y=>vein(g,1.4,q[2],.3,[(.03+j*.11)*w,h/2,(.1+j*.11)*w,h*.3+y*.4,(.2+j*.11)*w,y]));rib(g,w,h,q[2],.6,3.5);},{roughness:.38});
  const leafAt=(at,dir,l,cell,face)=>B.put(heartLeaf({l,w:.88+rnd()*.2,na:lite?4:7,ns:lite?2:3,bend:.3+rnd()*.7,fold:.2+rnd()*.25,droop:.7,wave:1.6,cell},rnd),aim(at,dir,(rnd()-.5)*.7,face));
  // the crown: short stems leaning every way
  const nc=lite?22:32;for(let i=0;i<nc;i++){const t=i/(nc-1),a=i*2.4+rnd(),h=mixn(.03,.215,Math.pow(1-t,.7))*(.8+rnd()*.35),r=mixn(.02,.135,Math.pow(t,.7))+(rnd()-.5)*.03,o=round(a),E=V(o.x*r,y0+h,o.z*r),b=o.clone().multiplyScalar(.02+rnd()*.045).setY(y0-.004);
    B.put(stalk([b,V(mixn(b.x,E.x,.35),y0+h*.6,mixn(b.z,E.z,.35)),E],.0022,.0015,{seg:5,sides:4}));const d=round(a+(rnd()-.5)*1.1,mixn(.35,-.55,t)+(rnd()-.5)*.6);leafAt(E,d,(.065+rnd()*.045),[0,1,2,4,5,6,3,0][Math.floor(rnd()*8)],LIGHT());}
  // vines over the rim, each its own length
  const vines=[[.5,.6],[1.35,.33],[2.1,.47],[2.9,.24],[3.7,.52],[4.4,.3],[5.1,.42],[5.8,.2]];vines.forEach((q,vi)=>{const a=q[0],len=q[1],o=round(a),sw=(rnd()-.5)*.5,pts=[V(o.x*.06,y0,o.z*.06),V(o.x*.115,y0+.045,o.z*.115),V(o.x*.15,y0-.01,o.z*.15)],n=Math.max(2,Math.round(len/.12));
    for(let i=1;i<=n;i++){const w=round(a+sw*i/n+(rnd()-.5)*.14);pts.push(V(w.x*(.152+.012*Math.sin(i*2+vi)),y0-.02-len*i/n,w.z*(.152+.012*Math.sin(i*2+vi))));}
    const C=B.put(stalk(pts,.0024,.0012,{seg:lite?10:n*4+6,sides:4})).curve,nl=Math.round((len+.1)/(lite?.06:.043));
    for(let i=1;i<=nl;i++){const t=i/nl,p=C.getPointAt(t),x=C.getTangentAt(t),s=i%2?1:-1,out=V(p.x,0,p.z).normalize(),side=out.clone().cross(V(0,1,0)).multiplyScalar(s),d=side.multiplyScalar(.7+rnd()*.4).addScaledVector(out,.25+rnd()*.35).addScaledVector(x,t===1?1.4:.45+rnd()*.4),E=p.clone().addScaledVector(d.clone().normalize(),.014+rnd()*.012);
      B.put(stalk([p,p.clone().lerp(E,.5).add(V(0,.003,0)),E],.0012,.001,{seg:2,sides:3}));d.y-=.55+rnd()*.4;leafAt(E,d,mixn(.082,.036,Math.pow(t,1.5))*(.85+rnd()*.35),t>.85?3:t>.6?[2,4,6][i%3]:[0,1,5,2,6][Math.floor(rnd()*5)],out.clone().add(V(0,.35,0)));}});
  k.add(B.fit(y0,.42,1.15,.42).geo(),M,0,0,0,{uv:false});}});

piece('plantBowl',{name:'Table plant',cat:'greenery',tint:'clay',w:.3,d:.3,h:.32,solid:[],build(k){
  const rnd=rand(4),c=greens(k),B=bag(),y0=.098;
  pot(k,k.mat('clay','ceramic'),[[.04,0],[.044,.002],[.05,.008],[.062,.03],[.068,.062],[.067,.092],[.066,.106]],.007,.02,40);soil(k,.06,y0-.008,2,8);
  const M=sheet(k,'pilea',[[c.a,mix(c.a,c.b,.5),'#dbe8b4'],[mix(c.a,c.b,.35),c.b,'#e2edbb'],[mix(c.a,c.c,.45),c.a,'#cfdfa8'],[mix(c.b,'#8dbb4c',.35),mix(c.b,'#a0ca60',.5),'#eef5c8'],[c.b,mix(c.b,'#8dbb4c',.4),'#e8f1c0'],[mix(c.a,c.c,.2),c.a,'#d5e3ae'],[mix(c.a,c.b,.6),c.b,'#e2edbb']],'#8fa860',(g,w,h,q,r)=>{
    g.fillStyle=q[0];g.fillRect(0,0,w,h);const X=w*.39,Y=h/2;let G=g.createRadialGradient(0,0,0,0,0,1);for(let i=0;i<9;i++){const a=i/9*PI*2+.2;line(g,q[2],1.4,.15,[X,Y,X+Math.cos(a)*w*.25+6,Y+Math.sin(a)*h*.25,X+Math.cos(a)*w*.6,Y+Math.sin(a)*h*.56]);}
    g.save();g.translate(X,Y);g.scale(w/2,h/2);G=g.createRadialGradient(0,0,0,0,0,1.25);G.addColorStop(0,fade(q[2],.95));G.addColorStop(.06,fade(q[2],.8));G.addColorStop(.13,fade(q[2],0));G.addColorStop(.75,fade(q[1],0));G.addColorStop(1,fade(q[1],.8));g.fillStyle=G;g.fillRect(-2,-2,4,4);g.restore();},{roughness:.33,bump:.0008});
  B.put(stalk([[0,y0-.01,0],[.004,y0+.04,.003],[-.002,y0+.085,-.002]],.0055,.004,{seg:6}));
  const n=lite?20:30;for(let i=0;i<n;i++){const t=i/(n-1),a=i*2.4+(rnd()-.5)*.7,R=mixn(.118,.018,Math.pow(t,1.1))*(.72+rnd()*.42),h=mixn(.0,.19,Math.pow(t,.8))+(rnd()-.5)*.035+.015,o=round(a),b=V(0,y0+.02+t*.062,0),E=V(o.x*R,y0+h,o.z*R);
    B.put(stalk([b,V(o.x*R*.4,mixn(b.y,E.y,.62)+.012,o.z*R*.4),E],.0017,.0011,{seg:6,sides:4}));
    const up=round(a+(rnd()-.5)*.6,mixn(1.1,3.2,t)*(.6+rnd()*.7)).normalize(),l=mixn(.066,.03,Math.pow(t,1.8))*(.78+rnd()*.4),d=o.clone().addScaledVector(up,-o.dot(up));B.put(coinLeaf({l,cell:t>.85?3:t>.6?[4,1,6][i%3]:[0,1,2,5,6][Math.floor(rnd()*5)]},rnd),aim(E,d,0,up));}
  k.add(B.fit(y0,.3,.32,.3).geo(),M,0,0,0,{uv:false});}});

/* ---------- light ---------- */
/* a shade with its own pattern. It follows the same night setting as k.glow: by day the paper or linen is barely lit, after dark the light sits
   round the bulb and thins toward the ends, and a dark cloth still lets some warm light through. draw(g,w,h,c) paints the cloth; lit(g,w,h) lays the light over it, white where it is strongest */
function shade(k,key,draw,lit,o,day,dark){const m=k.pictureOf('decor-'+key,1024,512,draw,Object.assign({side:T.DoubleSide,roughness:.85},o||{}));
  if(!m.userData.lit){m.userData.lit=true;m.emissiveMap=k.pictureOf('decor-'+key+'-lit',512,256,(g,w,h,c)=>{draw(g,w,h,c);g.fillStyle='rgba(255,230,190,.45)';g.fillRect(0,0,w,h);g.globalCompositeOperation='multiply';lit(g,w,h);g.globalCompositeOperation='source-over';}).map;m.emissive=k.colour('#ffd2a0');
    Object.defineProperty(m,'emissiveIntensity',{get:()=>mixn(day==null?.18:day,dark==null?2.1:dark,(k.glow.emissiveIntensity-.35)/1.5),set(){},enumerable:true,configurable:true});}
  return m;}
const bulbs=(...at)=>(g,w,h)=>{const G=g.createLinearGradient(0,0,0,h);for(let i=0;i<=16;i++){const y=i/16;let v=.3;at.forEach(q=>{const d=(y-q[0])/q[1];v+=.7*Math.exp(-d*d);});v=Math.min(1,v);G.addColorStop(y,'rgb('+[255,248-26*(1-v),236-66*(1-v)].map(c=>Math.round(c*v)).join(',')+')');}g.fillStyle=G;g.fillRect(0,0,w,h);};
const linen=role=>(g,w,h,c)=>{const b=c(role);g.fillStyle=b;g.fillRect(0,0,w,h);let s=5;const r=()=>(s=s*16807%2147483647)/2147483647;
  for(let x=0;x<w;x+=2){g.fillStyle=fade(r()<.5?'#ffffff':'#3a2c1c',.04+r()*.08);g.fillRect(x,0,1.3,h);}for(let y=0;y<h;y+=2){g.fillStyle=fade(r()<.5?'#ffffff':'#3a2c1c',.05+r()*.1);g.fillRect(0,y,w,1.3);}
  for(let i=0;i<90;i++){g.fillStyle=fade('#fffaf0',.2);g.fillRect(r()*w,r()*h,20+r()*70,1.6);}};
// opal glass, a little brighter at its heart
function opal(k){return shade(k,'opal',(g,w,h)=>{g.fillStyle='#fffaf0';g.fillRect(0,0,w,h);},(g,w,h)=>{const G=g.createLinearGradient(0,0,0,h);G.addColorStop(0,'#d8c8b0');G.addColorStop(.5,'#ffffff');G.addColorStop(1,'#cdb898');g.fillStyle=G;g.fillRect(0,0,w,h);},{roughness:.14},.3,2);}
/* rice paper over thin ribs: profile R(t) from bottom to top; the paper sags between the ribs, and no two ribs are quite alike */
function lantern(k,key,R,y0,h,ribs,lit){const rnd=rand(27),pr=[];for(let i=0;i<=ribs;i++){const t=i/ribs,r=R(t)+(rnd()-.5)*.002;pr.push([r+.0015,y0+t*h]);if(i<ribs){const q=(i+.5)/ribs;pr.push([(R(q)+Math.min(R(t),R((i+1)/ribs)))/2-.0028,y0+q*h]);}}
  const m=shade(k,key,(g,w,H,c)=>{g.fillStyle=c('paper');g.fillRect(0,0,w,H);const r=rand(6);for(let i=0;i<260;i++){g.strokeStyle=fade(r()<.6?'#fffdf6':'#c9b48e',.3);g.lineWidth=.8+r();const x=r()*w,y=r()*H,a=r()*6.3,l=8+r()*26;g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+Math.cos(a)*l,y+Math.sin(a)*l,x+Math.cos(a+.7)*l*1.7,y+Math.sin(a+.7)*l*1.7);g.stroke();}
    for(let i=0;i<=ribs;i++){g.fillStyle=fade('#8f7448',.5);g.fillRect(0,H*(1-i/ribs)-H*.0022,w,Math.max(1.4,H*.0044));}
    for(let i=0;i<8;i++){g.fillStyle=fade('#b59b6c',.22);g.fillRect(i/8*w,0,w*.006,H);}},lit,{roughness:.92},.16,2.1);
  return k.add(k.lathe(pr,42),m,0,0,0,{uv:false});}
// the white inside of a metal shade: the light lies on it, strongest by the bulb
const inside=k=>shade(k,'inside',(g,w,h)=>{g.fillStyle='#f6f3ec';g.fillRect(0,0,w,h);},(g,w,h)=>{const G=g.createLinearGradient(0,h,0,0);G.addColorStop(0,'#ffffff');G.addColorStop(.5,'#e8d3b4');G.addColorStop(1,'#8d7456');g.fillStyle=G;g.fillRect(0,0,w,h);},{roughness:.6},.12,1.5);
const foot=(k,r,h,m,x,z)=>k.add(k.lathe([[0,0],[r,0],[r,0],[r+.001,.002],[r,h*.55],[r-.004,h*.8],[r*.8,h],[.02,h+.006],[0,h+.006]],56),m,x||0,0,z||0);

piece('lampArc',{name:'Arc lamp',cat:'lighting',tint:'soft',w:1.15,d:.4,h:2,solid:[[-.575,-.17,-.235,.17]],light:[.405,1.5,0],build(k){
  const B=k.mat('metal','brass'),S=k.mat('soft','lacquer'),x=.405;
  // the veins run through the block: one slanting projection for top and sides
  const block=k.drum(.17,.078,.012,60),bp=block.attributes.position,bu=block.attributes.uv;for(let i=0;i<bp.count;i++)bu.setXY(i,bp.getX(i)*1.4+bp.getY(i)*1.1+.35,bp.getZ(i)*1.4-bp.getY(i)*1.3+.6);k.add(block,k.mat('stone','marble'),-x,.039,0,{uv:false});k.add(k.lathe([[0,0],[.034,0],[.034,0],[.034,.006],[.02,.012],[.0175,.03],[.0175,.05],[.0105,.056]],28),B,-x,.078,0);
  k.add(k.tube([[-x,.1,0],[-x,.6,0],[-x,1.0,0],[-.396,1.25,0],[-.345,1.52,0],[-.235,1.76,0],[-.07,1.925,0],[.115,1.984,0],[.275,1.93,0],[.375,1.81,0],[x,1.67,0]],.0105,{seg:lite?50:90,sides:12}),B,0,0,0);
  k.add(k.lathe([[.0105,-.03],[.0145,-.028],[.0145,-.028],[.0145,.028],[.0145,.028],[.0105,.03]],20),B,-x,1.0,0);   // where the two lengths of stem meet
  // the shade: a shell with a white inside and a disc of light set up in it
  const o=[];for(let i=0;i<=14;i++){const a=i/14*PI/2;o.push([.165*Math.cos(a)+.018*Math.sin(a),.125*Math.sin(a)]);}
  k.add(k.lathe([[.1625,.004],[.1635,0],[.165,0]].concat(o),52),S,x,1.515,0);k.add(k.lathe([[.0,.112],[.05,.108]].concat(o.slice(0,12).reverse().map(q=>[q[0]-.003,q[1]*.97])),44),inside(k),x,1.515,0,{uv:false});
  k.add(k.drum(.138,.006,.002,40),k.glow,x,1.538,0,{shadow:false});k.add(k.lathe([[.026,0],[.026,0],[.024,.012],[.014,.02],[.012,.04],[.0105,.045]],24),B,x,1.638,0);}});

piece('lampGlobe',{name:'Globe lamp',cat:'lighting',tint:null,w:.55,d:.5,h:1.65,solid:[[-.17,-.17,.17,.17]],light:[0,1.35,0],build(k){
  const B=k.mat('metal','brass'),O=opal(k);foot(k,.14,.018,B);
  k.add(k.tube([[0,.02,0],[0,.45,0],[.004,.85,-.004],[.03,1.1,-.03],[.075,1.27,-.07],[.09,1.36,-.085],[.092,1.41,-.09]],.0085,{seg:lite?26:44}),B,0,0,0);
  k.add(k.tube([[.0,.76,0],[-.018,.88,.012],[-.075,1.03,.04],[-.13,1.12,.055],[-.15,1.19,.06],[-.152,1.225,.06]],.0065,{seg:26}),B,0,0,0);
  k.add(k.tube([[.002,.6,.0],[.02,.69,.02],[.08,.8,.07],[.145,.87,.105],[.166,.93,.118],[.168,.965,.12]],.0065,{seg:26}),B,0,0,0);
  k.add(k.merge([[k.lathe([[.0085,-.022],[.0135,-.02],[.0135,-.02],[.0135,.02],[.0135,.02],[.0085,.022]],18),0,.6,0],[k.lathe([[.0085,-.022],[.0135,-.02],[.0135,-.02],[.0135,.02],[.0135,.02],[.0085,.022]],18),0,.76,0]]),B,0,0,0);
  const cup=()=>k.lathe([[0,-.004],[.009,-.004],[.012,.004],[.034,.012],[.041,.02],[.041,.026],[.036,.027]],28);
  [[.092,1.522,-.09,.125],[-.152,1.323,.06,.108],[.168,1.05,.12,.094]].forEach(q=>{k.add(k.ball(q[3],lite?22:34),O,q[0],q[1],q[2],{uv:false});k.add(cup(),B,q[0],q[1]-q[3]-.008,q[2]);});}});

piece('lampTripod',{name:'Tripod lamp',cat:'lighting',tint:'soft',w:.6,d:.6,h:1.55,solid:[[-.24,-.22,.24,.26]],light:[0,1.36,0],build(k){
  const W=k.mat('wood','wood'),B=k.mat('metal','brass'),legs=[],tips=[],y1=1.13;
  for(let i=0;i<3;i++){const a=PI/2+i*PI*2/3,x=Math.cos(a),z=Math.sin(a),p=t=>[x*mixn(.284,.03,t),mixn(0,y1,t),z*mixn(.284,.03,t)];
    legs.push([k.rod(p(.018),p(.55),.0105,.0155,16)],[k.rod(p(.55),p(1.02),.0155,.0125,16)]);tips.push([k.rod(p(0),p(.045),.0085,.0118,14)],[k.rod(p(.42),[0,y1*.42,0],.0035,.0035,8)],[k.rod([x*.012,y1-.02,z*.012],[x*.052,y1-.03,z*.052],.005,.005,10)],[k.ball(.0085,10),x*.054,y1-.0305,z*.054]);}
  k.add(k.merge(legs),W,0,0,0);k.add(k.merge(tips),B,0,0,0);
  k.add(k.merge([[k.drum(.017,.022,.004,24),0,y1*.42,0],[k.lathe([[0,-.05],[.018,-.05],[.026,-.04],[.026,.0],[.03,.004],[.03,.018],[.012,.03],[.008,.06],[.008,.12]],28),0,y1,0],[k.cyl(.003,.003,.29,8),0,1.385,0],[k.ball(.011,14),0,1.532,0]]),B,0,0,0);
  const g=new T.CylinderGeometry(.215,.26,.3,lite?36:64,1,true),ys=1.355;k.add(g,shade(k,'drum',linen('soft'),bulbs([.52,.42])),0,ys,0,{uv:false});
  const hem=k.mat('soft','linen');k.add(k.torus(.26,.0035,64),hem,0,ys-.149,0,{rx:PI/2});k.add(k.torus(.215,.0035,64),hem,0,ys+.149,0,{rx:PI/2});
  const w=[[k.torus(.018,.002,20),0,ys+.14,0,PI/2]];for(let i=0;i<3;i++){const a=i*PI*2/3+.4;w.push([k.rod([Math.cos(a)*.016,ys+.14,Math.sin(a)*.016],[Math.cos(a)*.214,ys+.145,Math.sin(a)*.214],.0016,.0016,6)]);}k.add(k.merge(w),B,0,0,0);
  k.add(k.ball(.045,20),k.glow,0,ys-.01,0,{shadow:false});}});

piece('lampPaper',{name:'Paper lantern',cat:'lighting',tint:'paper',w:.45,d:.45,h:1.3,light:[0,.75,0],build(k){
  const S=k.mat('dark','powder'),R=t=>.196*(1-.17*Math.pow(Math.abs(t*2-1),3.2))+.012*Math.sin(t*PI*2.6+.4)-.004;
  lantern(k,'column',R,.085,1.2,lite?24:36,bulbs([.3,.2],[.68,.2]));
  const w=[[k.torus(R(0)+.001,.0035,48),0,.086,0,PI/2],[k.torus(R(1)+.001,.0035,48),0,1.285,0,PI/2]];
  for(let i=0;i<3;i++){const a=PI/2+i*PI*2/3,x=Math.cos(a),z=Math.sin(a);w.push([k.tube([[x*.215,.004,z*.215],[x*.2,.03,z*.2],[x*(R(0)-.004),.087,z*(R(0)-.004)],[x*.09,.1,z*.09],[0,.1,0]],.0042,{seg:16,sides:8})],[k.ball(.0065,10),x*.216,.0062,z*.216]);}
  k.add(k.merge(w),S,0,0,0);k.add(k.cyl(.0045,.0045,1.1,8),S,0,.65,0);k.add(k.merge([[k.ball(.04,18),0,.45,0],[k.ball(.04,18),0,.92,0]]),k.glow,0,0,0,{shadow:false});}});

piece('lampSlim',{name:'Reading lamp',cat:'lighting',tint:'dark',w:.3,d:.5,h:1.4,solid:[[-.13,-.24,.13,.02]],light:[0,1.15,.18],build(k){
  const D=k.mat('dark','powder'),B=k.mat('metal','brass'),z=-.112;
  foot(k,.13,.018,D,0,z);k.add(k.tube([[0,.02,z],[0,.5,z],[0,1.12,z],[0,1.24,z+.012],[0,1.34,z+.062],[0,1.386,z+.14],[0,1.366,z+.215],[0,1.318,z+.252]],.0068,{seg:lite?36:64}),B,0,0,0);
  k.add(k.merge([[k.lathe([[.0068,-.03],[.0125,-.027],[.0125,-.027],[.0125,.027],[.0125,.027],[.0068,.03]],18),0,.72,z],[k.rod([0,.72,z],[.032,.72,z],.004,.004,10)],[k.ball(.0085,12),.034,.72,z],[k.ball(.0125,16),0,1.31,z+.257]]),B,0,0,0);
  // the head tips forward, over the page
  const h=k.group(0,1.3,z+.262);h.rotation.x=-.42;
  const line=outline([[.0695,-.137],[.067,-.105],[.058,-.062],[.04,-.027],[.023,-.012],[.0185,-.002],[.0165,.007]]),head=[];for(let i=0;i<=20;i++)head.push(line(i/20));
  k.add(k.lathe([[.0665,-.137],[.0675,-.139],[.069,-.139]].concat(head,[[.0145,.0095],[0,.01]]),44),D,0,0,0,{to:h});
  k.add(k.lathe([[0,-.031]].concat(head.slice(0,13).reverse().map(q=>[q[0]-.0024,q[1]])),40),inside(k),0,0,0,{to:h,uv:false});k.add(k.ball(.026,18),k.glow,0,-.085,0,{to:h,shadow:false});}});

const rose=(k,m,len)=>{k.add(k.lathe([[0,-.03],[.012,-.03],[.045,-.024],[.056,-.012],[.057,0],[0,0]],36),m,0,0,0);k.add(k.cyl(.0028,.0028,len,8),k.mat('black','matte'),0,-.028-len/2,0);};
piece('pendantPaper',{name:'Paper pendant',cat:'lighting',on:'ceiling',tint:'paper',w:.6,d:.6,h:.7,light:[0,-.45,0],build(k){
  const D=k.mat('dark','powder'),y=-.7,h=.49,R=t=>.297*Math.pow(Math.max(0,1-Math.pow(Math.abs(t*2-1)*.95,2.05)),.5)-.002;
  rose(k,D,.2);lantern(k,'globe',R,y,h,lite?18:26,bulbs([.45,.4]));
  const w=[[k.torus(R(0)+.001,.003,40),0,y,0,PI/2],[k.torus(R(1)+.001,.003,40),0,y+h,0,PI/2]];[0,PI/2].forEach(a=>w.push([k.tube([[-Math.cos(a)*R(1),y+h,-Math.sin(a)*R(1)],[-Math.cos(a)*.03,y+h-.02,-Math.sin(a)*.03],[Math.cos(a)*.03,y+h-.02,Math.sin(a)*.03],[Math.cos(a)*R(1),y+h,Math.sin(a)*R(1)]],.0018,{seg:18,sides:6})]));
  k.add(k.merge(w),D,0,0,0);k.add(k.lathe([[0,-.07],[.02,-.07],[.02,-.07],[.02,0],[.012,.012],[.004,.016]],20),D,0,y+h-.01,0);k.add(k.ball(.05,20),k.glow,0,y+h-.12,0,{shadow:false});}});

piece('pendantDome',{name:'Dome pendant',cat:'lighting',on:'ceiling',tint:'accent',w:.4,d:.4,h:.75,light:[0,-.72,0],build(k){
  const B=k.mat('metal','brass'),S=k.mat('accent','lacquer'),y=-.735,o=[];rose(k,B,.46);
  for(let i=0;i<=18;i++){const a=i/18*PI/2;o.push([.198*Math.pow(Math.cos(a),.92)+.03*Math.sin(a),.2*Math.pow(Math.sin(a),1.06)]);}
  k.add(k.lathe([[.1935,.004],[.1945,-.0015],[.1965,-.002]].concat(o),60),S,0,y,0);k.add(k.lathe([[0,.19]].concat(o.slice(0,16).reverse().map(q=>[q[0]-.0035,q[1]*.975])),52),inside(k),0,y,0,{uv:false});
  k.add(k.lathe([[.032,-.006],[.032,.0],[.03,.012],[.019,.02],[.017,.05],[.013,.058],[.006,.062],[.003,.075]],28),B,0,y+.2,0);k.add(k.torus(.1965,.0025,60),B,0,y,0,{rx:PI/2});
  k.add(k.cyl(.02,.02,.05,18),B,0,y+.15,0);k.add(k.ball(.052,24),k.glow,0,y+.075,0,{shadow:false});}});

/* ---------- mirrors: the glass is flat and set back a little inside its frame ---------- */
const flat=(s,seg)=>new T.ShapeGeometry(s,seg||48);
/* a moulding run round an outline, so the grain follows the curve and corners are mitred. pts: [[x,y],...] once round, anticlockwise.
   sec: the cut through it as [inward from the outline, height off the wall], from the back outside over the front to the back inside */
function moulding(k,pts,sec,m){const n=pts.length,P=[],U=[],I=[],e=pts.map((a,i)=>{const b=pts[(i+1)%n],l=Math.hypot(b[0]-a[0],b[1]-a[1]);return [(b[0]-a[0])/l,(b[1]-a[1])/l,l];});let at=0;
  const w=sec.length;for(let i=0;i<n;i++){const a=pts[i],b=pts[(i+1)%n],p=e[(i+n-1)%n],c=e[i],x=e[(i+1)%n],mitre=(q,r)=>{const h=1/(1+q[0]*r[0]+q[1]*r[1]);return [-(q[1]+r[1])*h,(q[0]+r[0])*h];},A=mitre(p,c),B=mitre(c,x),v0=P.length/3;
    [[a,A,at],[b,B,at+c[2]]].forEach(q=>{let v=0;sec.forEach((s,j)=>{if(j)v+=Math.hypot(s[0]-sec[j-1][0],s[1]-sec[j-1][1]);P.push(q[0][0]+q[1][0]*s[0],q[0][1]+q[1][1]*s[0],s[1]);U.push(q[2],v);});});
    for(let j=0;j<w-1;j++)I.push(v0+j,v0+w+j,v0+j+1,v0+w+j,v0+w+j+1,v0+j+1);at+=c[2];}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setIndex(I);g.computeVertexNormals();
  // round the bends the shading runs on; at a mitre it breaks
  const N=g.attributes.normal;for(let i=0;i<n;i++){const j=(i+1)%n;if(e[i][0]*e[j][0]+e[i][1]*e[j][1]<.8)continue;for(let q=0;q<w;q++){const a=(i*2+1)*w+q,b=j*2*w+q,v=[N.getX(a)+N.getX(b),N.getY(a)+N.getY(b),N.getZ(a)+N.getZ(b)],l=Math.hypot(v[0],v[1],v[2]);N.setXYZ(a,v[0]/l,v[1]/l,v[2]/l);N.setXYZ(b,v[0]/l,v[1]/l,v[2]/l);}}
  return k.add(g,m,0,0,0,{uv:false});}
// the cut through a plain frame w wide and d deep, its edges eased by r
function cut(w,d,r,back){const s=[[0,0]];for(let i=0;i<=3;i++){const a=i/3*PI/2;s.push([r-r*Math.cos(a),d-r+r*Math.sin(a)]);}for(let i=0;i<=3;i++){const a=i/3*PI/2;s.push([w-r+r*Math.sin(a),d-r+r*Math.cos(a)]);}s.push([w,back]);return s;}
const ringOf=(s,seg)=>{const p=s.getPoints(seg).map(q=>[q.x,q.y]);return p.filter((q,i)=>{const o=p[(i+1)%p.length];return Math.hypot(q[0]-o[0],q[1]-o[1])>1e-5;});};
piece('mirrorRound',{name:'Round mirror',cat:'mirrors',on:'wall',tint:null,w:.8,d:.03,h:.8,build(k,g){
  // a turned rim: its face slopes in toward the glass
  k.add(k.lathe([[.38,0],[.4,0],[.4,0],[.4,.022],[.3985,.025],[.396,.026],[.3895,.0245],[.388,.0225],[.388,.0225],[.3875,.011]],96),k.mat('brass','brass'),0,0,0,{rx:PI/2});
  k.mirror(new T.CircleGeometry(.389,96),0,0,.012,g);}});
piece('mirrorPill',{name:'Tall rounded mirror',cat:'mirrors',on:'wall',tint:'wood',w:.6,d:.04,h:1.3,raise:1.35,build(k,g){
  moulding(k,ringOf(k.rounded(.6,1.3,.3),lite?16:28),cut(.021,.036,.006,.01),k.mat('wood','wood'));k.mirror(flat(k.rounded(.56,1.26,.28)),0,0,.018,g);}});
piece('mirrorArch',{name:'Arched floor mirror',cat:'mirrors',on:'wall',tint:'dark',w:.8,d:.05,h:1.8,raise:.92,build(k,g){
  const arch=(e)=>{const s=new T.Shape(),r=.4-e,top=.9-.4,b=-.9+e;s.moveTo(-r,b);s.lineTo(r,b);s.lineTo(r,top);s.absarc(0,top,r,0,PI);s.lineTo(-r,b);return s;},D=k.mat('dark','powder');
  moulding(k,ringOf(arch(0),lite?30:56),cut(.017,.042,.003,.01),D);k.mirror(flat(arch(.016)),0,0,.024,g);}});

/* ---------- for an empty corner ---------- */
piece('basket',{name:'Woven basket',cat:'storage',tint:'soft',w:.42,d:.42,h:.4,build(k){
  basket(k,.15,.19,.175,.3,['#c9a06b','#ad8250'],'big');
  const rnd=rand(4),S=k.mat('soft','knit');
  // the throw: folded in three, stood in the basket, one end over the front rim
  [[-.012,.255,-.02,.23],[.012,.275,-.082,.185]].forEach((q,i)=>k.add(k.box(q[3],.2,.055,.026,.016),i?k.mat('accent','linen'):S,q[0],q[1],q[2],{rx:-.1+i*.06,rz:(i?-.07:.06),ry:i*.14-.07}));
  const path=[[.26,.02],[.36,.045],[.385,.1],[.36,.155],[.315,.187],[.25,.203],[.17,.207],[.1,.205]],P=t=>{const s=t*(path.length-1),i=Math.min(path.length-2,Math.floor(s)),f=s-i,a=path[Math.max(0,i-1)],b=path[i],c=path[i+1],d=path[Math.min(path.length-1,i+2)],m=x=>.5*(2*b[x]+(c[x]-a[x])*f+(2*a[x]-5*b[x]+4*c[x]-d[x])*f*f+(3*b[x]-a[x]-3*c[x]+d[x])*f*f*f);return [m(0),m(1)];};
  const hang=(u,v)=>{const q=P(v),x=(u-.5)*.23,fall=clamp((v-.45)/.3,0,1),w=Math.sin(u*19+1)*.006+Math.sin(u*7.5)*.007;return [x*(1-.1*Math.sin(v*PI))+.01*Math.sin(v*5),q[0]+(1-fall)*w+.004*Math.sin(u*11+v*6),q[1]-x*x*1.6*fall+fall*(w+.006)];};
  const nu=lite?18:30,nv=lite?18:28,cl=k.cloth(hang,nu,nv,.006),uv=[];
  for(let f=0;f<2;f++)for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++)uv.push(i/nu*.24,j/nv*.45);cl.setAttribute('uv',new T.Float32BufferAttribute(uv,2));k.add(cl,S,0,0,0,{uv:false});
  const tas=[];for(let i=0;i<17;i++){const p=hang(.02+i*.06,1);tas.push([k.rod([0,0,0],[(rnd()-.5)*.008,-.04-rnd()*.008,(rnd()-.3)*.006],.0028,.0016,6),p[0],p[1]+.002,p[2]-.003]);}k.add(k.merge(tas),S,0,0,0);}});

piece('vaseFloor',{name:'Floor vase',cat:'greenery',tint:'clay',w:.3,d:.3,h:1.1,build(k){
  const rnd=rand(64),pr=[],pts=[[.07,0],[.082,.006],[.105,.05],[.132,.15],[.142,.25],[.13,.35],[.095,.43],[.056,.49],[.045,.53],[.047,.565],[.058,.592]],c=new T.CatmullRomCurve3(pts.map(q=>V(q[0],q[1],0)));
  for(let i=0;i<=(lite?26:44);i++){const p=c.getPoint(i/(lite?26:44));pr.push([p.x+(p.y<.4&&p.y>.02?.0012*Math.sin(p.y*260):0),Math.max(0,p.y)]);}   // the potter's fingers leave faint rings
  pot(k,earth(k,'clay'),pr,.017,.09,52);
  // dried grass: a soft body along the stalk, under a few hundred bent hairs that are lit as one with it
  const M=k.picture('decor-plume',64,64,(g,w,h)=>{const G=g.createLinearGradient(0,h,0,0);G.addColorStop(0,'#9c7a50');G.addColorStop(.35,'#c4a679');G.addColorStop(1,'#ead9b8');g.fillStyle=G;g.fillRect(0,0,w,h);},{roughness:1});
  if(!M.userData.lit){M.userData.lit=true;M.emissiveMap=M.map;M.emissive=new T.Color(1,1,1);M.emissiveIntensity=.08;}
  const l={p:[],n:[],u:[],i:[]},P=l.p,N=l.n,U=l.u,I=l.i,st=bag(),hair=(a,d,len,n,w,sag)=>{const side=d.clone().cross(n).normalize().multiplyScalar(w),v0=P.length/3,S=2;for(let i=0;i<=S;i++){const t=i/S,q=a.clone().addScaledVector(d,len*t).add(V(0,-sag*t*t,0));[-1,1].forEach(s=>{const e=(1-t*.8)*s;P.push(q.x+side.x*e,q.y+side.y*e,q.z+side.z*e);N.push(n.x,n.y,n.z);U.push(.5,.2+t*.75);});}
    for(let i=0;i<S;i++){const p=v0+i*2;I.push(p,p+1,p+2,p+2,p+1,p+3,p,p+2,p+1,p+2,p+3,p+1);}};
  [[.5,.115,1.1,.36],[1.75,.075,.97,.3],[2.9,.12,.99,.32],[4.1,.085,1.05,.33],[5.3,.125,.93,.3]].forEach(q=>{const o=round(q[0]),r=q[1],top=q[2],L=q[3],C=st.put(stalk([V(-o.x*.02,.3,-o.z*.02),V(o.x*.014,.58,o.z*.014),V(o.x*r*.4,mixn(.58,top,.55),o.z*r*.4),V(o.x*r,top-.035,o.z*r)],.0026,.0012,{seg:12,sides:5})).curve,n=lite?90:190;
    const len=C.getLength(),t0=1-L/len,fat=u=>Math.pow(Math.sin(PI*Math.pow(clamp(u*.95+.04,0,1),.62)),.75),F=[];
    for(let i=0;i<=10;i++){const u=i/10,p=C.getPointAt(mixn(t0,1,u)),x=C.getTangentAt(mixn(t0,1,u)),s=x.clone().cross(V(0,0,1)).normalize(),b=x.clone().cross(s),v0=P.length/3;for(let a=0;a<=8;a++){const g=a/8*PI*2,d=s.clone().multiplyScalar(Math.cos(g)).addScaledVector(b,Math.sin(g)),R=.0125*fat(u)*(i===0||i===10?.1:1);P.push(p.x+d.x*R,p.y+d.y*R,p.z+d.z*R);N.push(d.x,d.y,d.z);U.push(.5,.12);if(i&&a<8)I.push(v0+a-9,v0+a,v0+a-8,v0+a,v0+a+1,v0+a-8);}}
    for(let i=0;i<n;i++){const u=Math.pow(i/n,.9),p=C.getPointAt(mixn(t0,1,u)),x=C.getTangentAt(mixn(t0,1,u)),a=rnd()*6.28,s=x.clone().cross(V(Math.cos(a),0,Math.sin(a))).normalize(),f=fat(u),d=x.clone().addScaledVector(s,.32+rnd()*.42).normalize();
      hair(p.addScaledVector(s,.008*f),d,(.03+.055*f)*(.65+rnd()*.55),s.clone().addScaledVector(x,.3).normalize(),.0016+rnd()*.0016,.018*f+rnd()*.012);}});
  k.add(st.geo(),k.mat('#a98a5c','matte'),0,0,0);const B=bag();B.put(l);k.add(B.geo(),M,0,0,0,{uv:false});}});
})();
