/* The visitor, as seen in third person: a grown woman of 1.68 m in a rust jumper, dark jeans and ankle boots, her dark
   hair up in a bun. Everything is code, like the furniture.
     const p=Person(kit);  scene.add(p.group);  each frame: p.update(dt,{speed,turn});
       group   stands at the origin with the soles on y=0 and faces +z: move and turn it yourself
       update  dt in seconds; speed in m/s along the way she faces (0 to 2.6); turn in rad/s, as group.rotation.y grows.
               Give it the speed and turn the group really moves with: a planted foot is held still against them, so it does not slide.
       height  1.68;  joints: the bones by name (hips, chest, head, armL, foreL, thighL, shinL, footL ...; L is her own left, +x)
   Each garment is one skin over the bones, so knees and elbows bend without gaps. The outline of each is a sum of simple
   volumes run softly into one another (the "field" functions, negative inside); a net of rings is laid on it, evened out,
   and then given its folds. */
(function(){
'use strict';
window.Person=function(kit){
const T=window.THREE,PI=Math.PI;
const mix=(a,b,t)=>a+(b-a)*t,clamp=(v,a,b)=>v<a?a:v>b?b:v,step=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);},bell=(x,w)=>Math.exp(-(x/w)*(x/w));
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],len=a=>Math.hypot(a[0],a[1],a[2]),dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],unit=a=>{const l=len(a)||1;return [a[0]/l,a[1]/l,a[2]/l];};
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],along=(a,b,t)=>[mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)];

/* ---------- the bones, where they are while the clothes are fitted: legs straight, arms held OUT from the body so the armpits come out clean ---------- */
const SHO=[.155,1.328,-.016],OUT=.49,ELB=[SHO[0]+.2856*Math.sin(OUT),SHO[1]-.2856*Math.cos(OUT),-.022],WRI=[ELB[0]+.0827,ELB[1]-.2100,.0265],HIP=[.088,.885,0],KNEE=.478,ANK=.085,TOE=[.022,.122];
const SPEC=[['hips',null,0,.90,0],['waist','hips',0,1.02,-.005],['chest','waist',0,1.16,-.012],['neck','chest',0,1.425,-.026],['head','neck',0,1.50,-.012]];
[['L',1],['R',-1]].forEach(([n,s])=>SPEC.push(['clav'+n,'chest',s*.035,1.372,-.005],['arm'+n,'clav'+n,s*SHO[0],SHO[1],SHO[2]],['fore'+n,'arm'+n,s*ELB[0],ELB[1],ELB[2]],['hand'+n,'fore'+n,s*WRI[0],WRI[1],WRI[2]],
  ['thigh'+n,null,s*HIP[0],HIP[1],0],['shin'+n,'thigh'+n,s*HIP[0],KNEE,0],['foot'+n,'shin'+n,s*HIP[0],ANK,0],['toe'+n,'foot'+n,s*HIP[0],TOE[0],TOE[1]]));
const group=new T.Group(),joints={},bones=[],B={};
SPEC.forEach((q,i)=>{const b=new T.Bone(),up=q[1]?SPEC[B[q[1]]]:[0,0,0,0,0];b.name=q[0];b.position.set(q[2]-up[2],q[3]-up[3],q[4]-up[4]);(q[1]?joints[q[1]]:group).add(b);joints[q[0]]=b;bones.push(b);B[q[0]]=i;});
group.updateMatrixWorld(true);const skeleton=new T.Skeleton(bones);

/* ---------- a net of points: rings joined by quads, with texture coordinates per corner and weights per point ---------- */
function net(){const P=[],F=[],near=[];
  const n={P,F,near,add(p,w){P.push(p);near.push([]);n.W.push(w||null);return P.length-1;},W:[],
    link(a,b){if(near[a].indexOf(b)<0){near[a].push(b);near[b].push(a);}},
    quad(a,b,c,d,ta,tb,tc,td,flip){n.link(a,b);n.link(b,c);n.link(c,d);n.link(d,a);if(flip)F.push([a,ta,c,tc,b,tb],[a,ta,d,td,c,tc]);else F.push([a,ta,b,tb,c,tc],[a,ta,c,tc,d,td]);},
    // the band between two rings with the same number of points; tex(i,row,cell) gives the texture coordinate, i runs one past the end
    band(A,D,tex,r,flip,skip){const N=A.length;for(let i=0;i<N;i++){if(skip&&skip(i))continue;const j=(i+1)%N;n.quad(A[i],A[j],D[j],D[i],tex(i,r,i),tex(i+1,r,i),tex(i+1,r+1,i),tex(i,r+1,i),flip);}},
    // closes a ring with a point in its middle
    cap(A,p,w,t,flip){const m=n.add(p,w);A.forEach((a,i)=>{const b=A[(i+1)%A.length];F.push(flip?[b,t,a,t,m,t]:[a,t,b,t,m,t]);});}};
  return n;}
// points of a net eased toward the middle of their neighbours and put back on the surface, so the quads come out even
function even(n,ids,field,times,hold){for(let t=0;t<times;t++)ids.forEach(i=>{const p=n.P[i],q=n.near[i];let x=0,y=0,z=0;q.forEach(j=>{x+=n.P[j][0];y+=n.P[j][1];z+=n.P[j][2];});const k=.5/q.length;
    p[0]=p[0]*.5+x*k;p[1]=p[1]*.5+y*k;p[2]=p[2]*.5+z*k;if(t%4===3||t>times-3)pull(field,p,1);if(hold)hold(p,i);});}
// moves p onto the surface of the field
function pull(field,p,times){const e=.0008;for(let t=0;t<times;t++){const v=field(p[0],p[1],p[2]),a=(field(p[0]+e,p[1],p[2])-field(p[0]-e,p[1],p[2]))/(2*e),b=(field(p[0],p[1]+e,p[2])-field(p[0],p[1]-e,p[2]))/(2*e),c=(field(p[0],p[1],p[2]+e)-field(p[0],p[1],p[2]-e))/(2*e),
    k=clamp(v/Math.max(.05,a*a+b*b+c*c),-.02,.02);p[0]-=a*k;p[1]-=b*k;p[2]-=c*k;}return p;}
function normals(n){const N=n.P.map(()=>[0,0,0]);n.F.forEach(f=>{const a=n.P[f[0]],b=n.P[f[2]],c=n.P[f[4]],q=cross(sub(b,a),sub(c,a));[f[0],f[2],f[4]].forEach(i=>{N[i][0]+=q[0];N[i][1]+=q[1];N[i][2]+=q[2];});});return N.map(unit);}
// folds: how far each point moves out along its normal
function press(n,ids,by){const N=normals(n);ids.map(i=>by(n.P[i],i)).forEach((d,k)=>{const i=ids[k];for(let c=0;c<3;c++)n.P[i][c]+=N[i][c]*d;});}
function dress(n,m){const N=normals(n),map=new Map(),pos=[],nor=[],uv=[],si=[],sw=[],idx=[];
  const put=(i,t)=>{const key=i+'|'+t[0].toFixed(4)+'|'+t[1].toFixed(4);let j=map.get(key);if(j!==undefined)return j;j=pos.length/3;map.set(key,j);pos.push(...n.P[i]);nor.push(...N[i]);uv.push(t[0],t[1]);
    const w=(n.W[i]||[['hips',1]]).filter(q=>q[1]>.002).sort((a,b)=>b[1]-a[1]).slice(0,4),sum=w.reduce((a,q)=>a+q[1],0);for(let k=0;k<4;k++){si.push(w[k]?B[w[k][0]]:0);sw.push(w[k]?w[k][1]/sum:0);}return j;};
  n.F.forEach(f=>idx.push(put(f[0],f[1]),put(f[2],f[3]),put(f[4],f[5])));
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setAttribute('skinIndex',new T.Uint16BufferAttribute(si,4));g.setAttribute('skinWeight',new T.Float32BufferAttribute(sw,4));g.setIndex(idx);
  g.boundingSphere=new T.Sphere(new T.Vector3(0,.85,0),1.25);   // room for a long stride, so she is not dropped at the edge of the view
  const s=new T.SkinnedMesh(g,m);group.add(s);s.bind(skeleton,new T.Matrix4());s.castShadow=s.receiveShadow=true;s.raycast=()=>{};   // clicks go through her to the furniture
  return s;}

/* ---------- volumes ---------- */
const blend=(a,b,k)=>{const h=Math.max(k-Math.abs(a-b),0)/k;return Math.min(a,b)-h*h*k*.25;},carve=(a,b,k)=>-blend(-a,b,k);
const egg=(x,y,z,cx,cy,cz,a,b,c)=>{x-=cx;y-=cy;z-=cz;const k=Math.hypot(x/a,y/b,z/c),q=Math.hypot(x/a/a,y/b/b,z/c/c);return q<1e-9?-Math.min(a,b,c):k*(k-1)/q;};
const limb=(x,y,z,a,b,r0,r1)=>{const u=b[0]-a[0],v=b[1]-a[1],w=b[2]-a[2],t=clamp(((x-a[0])*u+(y-a[1])*v+(z-a[2])*w)/(u*u+v*v+w*w),0,1);return Math.hypot(x-a[0]-u*t,y-a[1]-v*t,z-a[2]-w*t)-mix(r0,r1,t);};
// a table of numbers against its first column, read with a smooth curve; the answer is reused, so take what you need at once
function table(rows){const n=rows.length,m=rows[0].length-1,slope=rows.map((r,i)=>{const a=rows[Math.max(0,i-1)],b=rows[Math.min(n-1,i+1)];return r.map((v,c)=>c?(b[c]-a[c])/(b[0]-a[0]):0);}),out=new Array(m);
  return x=>{x=clamp(x,rows[0][0],rows[n-1][0]);let i=0;while(i<n-2&&x>rows[i+1][0])i++;const a=rows[i],b=rows[i+1],h=b[0]-a[0],t=(x-a[0])/h,t2=t*t,t3=t2*t;
    for(let c=1;c<=m;c++)out[c-1]=(2*t3-3*t2+1)*a[c]+(t3-2*t2+t)*h*slope[i][c]+(3*t2-2*t3)*b[c]+(t3-t2)*h*slope[i+1][c];return out;};}
// how far (x,z) is outside a rounded outline: half-width w, f in front of the middle and b behind it
const outline=(x,z,w,f,b,e)=>{const r=Math.hypot(x,z);if(r<1e-6)return -Math.min(w,f,b);const q=Math.pow(Math.pow(Math.abs(x)/w,e)+Math.pow(Math.abs(z)/(z>0?f:b),e),1/e);return r-r/q;};
// the same outline as n points at even distances in each quarter; 0 is the front, a quarter on is +x
function ring(n,w,f,b,e){const q=n/4,out=[],half=d=>{const S=48,p=[],L=[0];for(let i=0;i<=S;i++){const a=i/S*PI/2;p.push([w*Math.pow(Math.sin(a),2/e),d*Math.pow(Math.max(0,Math.cos(a)),2/e)]);if(i)L.push(L[i-1]+Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]));}
    const r=[];let j=0;for(let i=0;i<=q;i++){const t=i/q*L[S];while(j<S-1&&L[j+1]<t)j++;const k=(t-L[j])/(L[j+1]-L[j]);r.push([mix(p[j][0],p[j+1][0],k),mix(p[j][1],p[j+1][1],k)]);}return r;},F=half(f),K=half(b);
  for(let i=0;i<n;i++){const c=Math.floor(i/q),r=i%q;out.push(c===0?[F[r][0],F[r][1]]:c===1?[K[q-r][0],-K[q-r][1]]:c===2?[-K[r][0],-K[r][1]]:[-F[q-r][0],F[q-r][1]]);}return out;}
const toLine=(p,a,b)=>{const u=sub(b,a),w=sub(p,a),t=clamp(dot(w,u)/dot(u,u),0,1);return [len([w[0]-u[0]*t,w[1]-u[1]*t,w[2]-u[2]*t]),t];};
// one fold: a soft ridge from a to b that fades at both ends
const fold=(p,a,b,wide,high)=>{const q=toLine(p,a,b);return high*bell(q[0],wide)*Math.sin(PI*clamp(q[1]*.9+.05,0,1));};
let seed=1;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
const wave=(x,s)=>Math.sin(x*1.0+s)*.5+Math.sin(x*2.3+s*2.1)*.3+Math.sin(x*4.1+s*3.7)*.2;

/* ---------- the jumper ---------- */
// y, half-width, front, back, middle
const TORSO=table([[.85,.188,.117,.136,-.014],[.89,.186,.116,.131,-.013],[.94,.175,.113,.117,-.008],[1.00,.158,.109,.099,-.004],[1.06,.144,.111,.090,-.002],[1.11,.142,.117,.090,-.005],[1.16,.147,.123,.092,-.010],
  [1.205,.153,.119,.095,-.014],[1.25,.156,.114,.096,-.018],[1.30,.152,.097,.095,-.022],[1.34,.136,.080,.091,-.026],[1.375,.104,.067,.079,-.028],[1.405,.076,.060,.068,-.028],[1.43,.066,.058,.061,-.027]]);
const SLEEVE=table([[0,.0425],[.03,.0480],[.06,.0515],[.12,.0520],[.2,.0480],[.285,.0450],[.36,.0445],[.43,.0425],[.47,.039],[.53,.033]]);
const UP=len(sub(ELB,SHO)),LOW=len(sub(WRI,ELB)),CUFF=UP+LOW-.048;
// the middle line of the arm at distance s from the shoulder, with the frame around it: down the arm, to the front, outward
function armAt(s){const a=unit(sub(ELB,SHO)),b=unit(sub(WRI,ELB)),t=step(UP-.05,UP+.05,s),d=unit(along(a,b,t)),bow=.012*bell(s-UP,.05);
  const c=s<UP?[0,1,2].map(i=>SHO[i]+a[i]*s):[0,1,2].map(i=>ELB[i]+b[i]*(s-UP)),k=unit(sub(a,b));c[2]-=k[2]*bow*.35;
  const f=unit([-d[0]*d[2],-d[1]*d[2],1-d[2]*d[2]]);return {c,d,f,o:cross(f,d)};}
function jumperField(x,y,z){x=Math.abs(x);const q=TORSO(y),w=q[0],f=q[1],b=q[2],m=q[3];let v=outline(x,z-m,w,f,b,2.25);
  v=blend(v,egg(x,y,z,.064,1.198,.050,.062,.078,.054),.065);v=blend(v,egg(x,y,z,.075,1.28,-.076,.054,.080,.043),.045);
  let a=limb(x,y,z,[.05,1.372,-.024],[.136,1.341,-.018],.044,.0465);
  const s1=clamp(((x-SHO[0])*(ELB[0]-SHO[0])+(y-SHO[1])*(ELB[1]-SHO[1])+(z-SHO[2])*(ELB[2]-SHO[2]))/UP,0,UP);
  a=blend(a,Math.hypot(x-mix(SHO[0],ELB[0],s1/UP),y-mix(SHO[1],ELB[1],s1/UP),z-mix(SHO[2],ELB[2],s1/UP))-SLEEVE(s1)[0],.02);
  return blend(v,a,.004+.046*step(1.06,1.24,y));}
function torsoWeights(p,arm){const x=Math.abs(p[0]),y=p[1],n=p[0]>0?'L':'R',lift=mix(.35,.62,step(-.06,.04,p[2]))*step(.925,.80,y)*step(.96,.90,y)*(1-arm),l=step(-.05,.05,p[0]),out=[];
  const waist=step(.93,1.05,y),chest=step(1.08,1.22,y),neck=.55*step(1.385,1.45,y)*step(.11,.05,x),clav=step(.03,.13,x)*step(1.22,1.34,y)*.85,rest=(1-arm)*(1-lift);
  out.push(['thighL',lift*l],['thighR',lift*(1-l)],['hips',rest*(1-waist)],['waist',rest*waist*(1-chest)],['chest',rest*chest*(1-neck)*(1-clav)],['clav'+n,rest*chest*(1-neck)*clav],['neck',rest*chest*neck],['arm'+n,arm]);return out;}
function jumper(){const n=net(),N=52,HEM=.872,BAND=3,PIT=18,TOP=26,END=31,rows=[],ARM=1.222,neckY=a=>1.419-.024*Math.cos(a);
  const xAt=ring(N,...(()=>{const q=TORSO(ARM);return [q[0],q[1],q[2]];})(),2.25).map(p=>Math.abs(p[0]));
  for(let j=0;j<=END;j++){const r=[];for(let i=0;i<N;i++){const a=i/N*2*PI,lift=.007*Math.cos(a);let y;
      if(j<=BAND)y=HEM+lift+(j===0?0:j===1?.004:.004+.040*(j-1)/(BAND-1));else if(j<=PIT)y=mix(HEM+lift+.044,ARM,(j-BAND)/(PIT-BAND));else y=mix(ARM,neckY(a),(j-PIT)/(END-PIT));
      const q=TORSO(y),m=q[3],p=ring(N,q[0],q[1],q[2],2.25)[i];r.push(n.add([p[0],y,p[1]+m]));}rows.push(r);}
  // the neckline is a slanted oval
  rows[END].forEach((id,i)=>{const a=i/N*2*PI;n.P[id]=[.067*Math.sin(a),neckY(a),-.024+.063*Math.cos(a)];});
  const Q=N/4,A0=Q-4,A1=Q+4,hole=(i,j)=>j>=PIT&&j<TOP&&((i>=A0&&i<A1)||(i>=N-A1&&i<N-A0));
  // ribs run straight up the front and the back and meet at the shoulder seam, as when it is knitted in two panels
  const RIB=20,high=rows.map(()=>0),tex=(i,j,cell)=>{const around=i/N*RIB;if(j<=PIT)return [around,high[j]];const p=n.P[rows[j][i%N]],q=Math.floor(cell/Q),k=step(PIT,PIT+6,j),flat=clamp(Math.abs(p[0])*RIB/.86,0,RIB/4);
    return [mix(around,[flat,RIB/2-flat,RIB/2+flat,RIB-flat][q],k),mix(high[j],high[PIT]+((p[1]-ARM)+(q===0||q===3?.075-p[2]:p[2]+.115)*.8)/.06,k)];};
  for(let j=0;j<END;j++)n.band(rows[j],rows[j+1],()=>[0,0],j,false,i=>hole(i,j));
  // the sleeves grow out of the holes
  const sleeves=[1,-1].map(s=>{const col=i=>s>0?i:(N-i)%N,loop=[],L=[];
    for(let i=Q;i>A0;i--)loop.push(rows[PIT][col(i)]);for(let j=PIT;j<TOP;j++)loop.push(rows[j][col(A0)]);for(let i=A0;i<A1;i++)loop.push(rows[TOP][col(i)]);for(let j=TOP;j>PIT;j--)loop.push(rows[j][col(A1)]);for(let i=A1;i>Q;i--)loop.push(rows[PIT][col(i)]);
    const at=[];for(let q=.125;q<.215;q+=.020)at.push(q);for(let q=.223;q<.35;q+=.0115)at.push(q);for(let q=.362;q<CUFF-.075;q+=.018)at.push(q);for(let q=CUFF-.07;q<CUFF-.001;q+=.0092)at.push(q);
    const cuff=[CUFF,CUFF+.004,CUFF+.024,CUFF+.046,CUFF+.050,CUFF+.047,CUFF+.02],R0=8;
    const pt=(q,k,r)=>{const a=armAt(q),an=-PI/2+k/32*2*PI,R=r;return [s*(a.c[0]+R*(Math.cos(an)*a.f[0]+Math.sin(an)*a.o[0])),a.c[1]+R*(Math.cos(an)*a.f[1]+Math.sin(an)*a.o[1]),a.c[2]+R*(Math.cos(an)*a.f[2]+Math.sin(an)*a.o[2])];};
    L.push(loop);for(let r=1;r<=R0;r++)L.push(loop.map((id,k)=>n.add(along(n.P[id],pt(at[0],k,SLEEVE(at[0])[0]),r/(R0+1)))));
    at.forEach(q=>L.push(loop.map((_,k)=>n.add(pt(q,k,SLEEVE(q)[0])))));
    cuff.forEach((q,c)=>L.push(loop.map((_,k)=>n.add(pt(q,k,[.0375,.0345,.0335,.0325,.0305,.0275,.027][c])))));
    for(let r=0;r<L.length-1;r++)n.band(L[r],L[r+1],()=>[0,0],r,s>0);
    return {s,L,at,R0,cuff,first:R0+1+at.length};});
  const loose=[];for(let j=PIT-2;j<END;j++)rows[j].forEach((id,i)=>{if(!n.near[id].length)return;loose.push(id);});
  sleeves.forEach(q=>{for(let r=1;r<=q.R0;r++)loose.push(...q.L[r]);});
  rows.slice(BAND+1,PIT-2).forEach(r=>r.forEach(id=>pull(jumperField,n.P[id],2)));even(n,loose,jumperField,40);
  // armness: how much a point goes with the upper arm rather than the body
  const armOf=new Map();sleeves.forEach(q=>{const loop=q.L[0];rows.forEach((r,j)=>{if(j>=PIT-5)r.forEach(id=>{const p=n.P[id];if(p[0]*q.s<=0||!n.near[id].length)return;let d=9;loop.forEach(l=>{d=Math.min(d,len(sub(p,n.P[l])));});armOf.set(id,.5*(1-step(-.02,.075,d)));});});
    const run=loop.map(()=>0);for(let r=1;r<q.L.length;r++)q.L[r].forEach((id,k)=>{run[k]+=len(sub(n.P[id],n.P[q.L[r-1][k]]));armOf.set(id,.5+.5*step(-.01,.10,run[k]));});loop.forEach(id=>armOf.set(id,.5*(1-step(-.02,.075,0))));});
  const body=[].concat(...rows).filter(id=>n.near[id].length);
  // folds: it hangs from the bust and the shoulder blades, pulls from the underarm, and bags over the ribbed band
  press(n,body.filter(id=>n.P[id][1]<1.40),p=>{const x=Math.abs(p[0]),y=p[1],fr=step(-.02,.05,p[2]),bk=step(.02,-.05,p[2]),a=Math.atan2(p[0],p[2]);let d=0;
    d+=.009*bell(y-.944,.026)*(1+.35*Math.sin(a*5+1.2)+.25*Math.sin(a*9))-.004*step(.925,.905,y);
    d+=.0035*bell(y-1.02,.05)*Math.sin(a*7+y*40);d-=.006*bk*bell(p[0],.03)*step(.98,1.06,y)*step(1.38,1.26,y);
    d+=bk*(fold(p,[s1(p)*.135,1.21,-.07],[s1(p)*.03,1.04,-.1],.016,.007)+fold(p,[s1(p)*.14,1.15,-.06],[s1(p)*.055,.99,-.1],.014,.006)+fold(p,[-.10,1.06,-.08],[.07,1.015,-.1],.012,.005)+fold(p,[.12,1.09,-.07],[-.02,1.055,-.1],.011,.004));
    d+=fr*(fold(p,[s1(p)*.14,1.23,.05],[s1(p)*.10,1.05,.08],.016,.006)+fold(p,[s1(p)*.07,1.15,.11],[s1(p)*.03,.99,.1],.016,.006)+fold(p,[.10,1.04,.08],[-.06,1.0,.1],.012,.004));
    return d;});
  sleeves.forEach(q=>{const ids=[],par=new Map();q.L.forEach((r,j)=>{if(j>0)r.forEach((id,k)=>{ids.push(id);par.set(id,[j<=q.R0?.12*j/(q.R0+1):j<q.first?q.at[j-q.R0-1]:9,-PI/2+k/32*2*PI]);});});
    press(n,ids,(p,id)=>{const [t,a]=par.get(id);if(t>8)return 0;const inner=.5+.5*Math.cos(a-.15),out=.5-.5*Math.cos(a-.15);let d=0;
      d+=.0050*bell(t-UP,.050)*inner*roll((t-UP)/.043+.30*Math.sin(a*1.3+.9*q.s)+.4,.6+.4*Math.sin(a*2+t*30));d+=.003*bell(t-UP+.01,.03)*out;                    // the elbow
      d+=.0052*step(CUFF-.10,CUFF-.04,t)*step(CUFF+.002,CUFF-.014,t)*roll((t-CUFF)/.037+.42*Math.sin(a+1.5*q.s)+.16*Math.sin(2*a+q.s),.55+.45*Math.sin(a*1.5+t*60+q.s));   // pushed up above the cuff
      d+=.004*bell(t-CUFF+.014,.014);d+=.0035*bell(t-.17,.06)*Math.sin(a*2+t*45+q.s);return d;});});
  // it lies over the jeans, never in them
  body.forEach(id=>{const p=n.P[id];if(p[1]>.985)return;for(let t=0;t<6;t++){const d=.006-jeansField(p[0],p[1],p[2]);if(d<=0)break;const a=unit([p[0],0,p[2]+.01]);p[0]+=a[0]*d;p[2]+=a[2]*d;}});
  // weights, texture coordinates, and the collar
  body.forEach(id=>{n.W[id]=torsoWeights(n.P[id],armOf.get(id)||0);});
  for(let j=1;j<=END;j++){let d=0;for(let i=0;i<N;i+=N/2)d+=Math.abs(len(sub(n.P[rows[j][i]],n.P[rows[j-1][i]])))/2;high[j]=high[j-1]+d/.06;}
  n.F.length=0;
  // the bands are knitted finer
  for(let j=0;j<END;j++)n.band(rows[j],rows[j+1],j<BAND?(i,r)=>[i/N*RIB*2,high[r]*.8]:tex,j,false,i=>hole(i,j));
  sleeves.forEach(q=>{const v=[0];for(let r=1;r<q.L.length;r++){let d=0;for(let k=0;k<32;k+=8)d+=len(sub(n.P[q.L[r][k]],n.P[q.L[r-1][k]]))/4;v.push(v[r-1]+d/.06);}
    q.L.forEach((r,j)=>{if(j)r.forEach(id=>{const p=n.P[id],a=armOf.get(id);if(a<.999){n.W[id]=torsoWeights(p,a);return;}
      const s=dot(sub([Math.abs(p[0]),p[1],p[2]],ELB),unit(sub(WRI,ELB))),e=step(-.042,.042,s),h=.35*step(CUFF-UP,LOW,s),k=q.s>0?'L':'R';n.W[id]=[['arm'+k,1-e],['fore'+k,e*(1-h)],['hand'+k,e*h]];});});
    for(let r=0;r<q.L.length-1;r++)n.band(q.L[r],q.L[r+1],r>=q.first-0?(k,j)=>[k/32*12,v[j]*.8]:(k,j)=>[k/32*8,v[j]],r,q.s>0);});
  let last=rows[END];[[.000,.010,.1],[-.0015,.022,.25],[-.004,.0285,.4],[-.0085,.027,.4],[-.011,.012,.3],[-.012,-.02,.2]].forEach((c,r)=>{const now=last.map((_,i)=>{const a=i/N*2*PI,k=c[0],up=c[1];
      return n.add([(.067+k)*Math.sin(a),neckY(a)+up*(1+.1*Math.cos(a)),-.024+up*.22+(.063+k)*Math.cos(a)],[['chest',1-c[2]-.25],['neck',c[2]+.25]]);});
    const w=last;n.band(w,now,(i,j)=>[i/N*RIB*1.0,j*.17],r,false);last=now;});
  // the hem turns in, so nobody sees through it from below
  let low=rows[0];[[-.005,.0005],[-.010,.010],[-.014,.030]].forEach((c,r)=>{const now=low.map((id,i)=>{const p=n.P[rows[0][i]],a=unit([p[0],0,p[2]]);return n.add([p[0]+a[0]*c[0],p[1]+c[1],p[2]+a[2]*c[0]],n.W[rows[0][i]]);});n.band(low,now,(i,j)=>[i/N*RIB*2,j*.1],r,true);low=now;});
  return n;}
const s1=p=>p[0]<0?-1:1;
// cloth pushed together: round rolls with sharp valleys between them, one per unit of x; much says how marked they are here
const roll=(x,much)=>(Math.pow(Math.abs(Math.sin(x*PI)),.7)*1.6-1)*clamp(much,.1,1);

/* ---------- the jeans ---------- */
const PELVIS=table([[.77,.176,.050,.100,-.010],[.80,.176,.074,.105,-.010],[.83,.175,.091,.108,-.010],[.86,.174,.098,.107,-.010],[.90,.168,.099,.100,-.008],[.95,.158,.097,.093,-.005],[1.00,.146,.094,.086,-.003]]);
// y, middle in x and z, half-width, front, back
const LEG=table([[.05,.089,-.004,.0465,.052,.055],[.10,.089,-.004,.0460,.050,.055],[.17,.089,-.004,.0475,.050,.057],[.26,.089,-.006,.0520,.051,.060],[.34,.089,-.007,.0550,.054,.062],[.42,.0885,-.005,.0545,.057,.059],[.478,.088,-.003,.0550,.059,.055],[.54,.088,-.003,.060,.064,.058],
  [.62,.0885,-.004,.069,.073,.068],[.70,.090,-.004,.080,.084,.080],[.77,.092,-.006,.086,.089,.089],[.84,.092,-.008,.086,.090,.096]]);
function jeansField(x,y,z){x=Math.abs(x);let q=PELVIS(y),v=Math.max(outline(x,z-q[3],q[0],q[1],q[2],2.3),.79-y);q=LEG(y);v=blend(v,Math.max(outline(x-q[0],z-q[1],q[2],q[3],q[4],2.1),y-.86),.03);
  return blend(v,egg(x,y,z,.076,.848,-.060,.084,.080,.066),.035);}
function jeansWeights(p,s){const x=p[0],y=p[1],t=step(.925,.80,y)*.96+.04*step(.80,.74,y),l=step(-.035,.035,x),k=step(KNEE+.062,KNEE-.062,y),f=(.10+.30*step(0,.05,p[2]))*step(.14,.07,y);
  if(y>.70)return [['hips',1-t],['thighL',t*(s?s>0?Math.max(l,step(.80,.74,y)):Math.min(l,1-step(.80,.74,y)):l)],['thighR',t*(1-(s?s>0?Math.max(l,step(.80,.74,y)):Math.min(l,1-step(.80,.74,y)):l))]];
  const n=s>0?'L':'R';return [['thigh'+n,1-k],['shin'+n,k*(1-f)],['foot'+n,k*f]];}
function jeans(){const n=net(),N=48,M=7,K=9,rows=[];
  for(let j=0;j<=K;j++){const y=mix(.955,.800,j/K),q=PELVIS(y),m=q[3];rows.push(ring(N,q[0],q[1],q[2],2.3).map(p=>n.add([p[0],y,p[1]+m])));}
  const last=rows[K],fr=n.P[last[0]],bk=n.P[last[N/2]],fork=[];for(let i=1;i<=M;i++){const t=i/(M+1);fork.push(n.add([0,.800-.024*Math.sin(PI*t),mix(fr[2],bk[2],t)]));}
  for(let j=0;j<K;j++)n.band(rows[j],rows[j+1],()=>[0,0],j,true);
  const tie=[last[0],...fork,last[N/2]];for(let i=0;i<=M;i++)n.link(tie[i],tie[i+1]);
  const ys=[];for(let y=.735;y>.60;y-=.026)ys.push(y);for(let y=.585;y>.385;y-=.0165)ys.push(y);for(let y=.365;y>.175;y-=.027)ys.push(y);for(let y=.165;y>.071;y-=.0130)ys.push(y);
  const legs=[1,-1].map(s=>{const top=[];for(let i=0;i<=N/2;i++)top.push(last[s>0?i:(N-i)%N]);for(let i=M-1;i>=0;i--)top.push(fork[i]);const C=top.length,L=[top];
    const pt=(y,k,inset)=>{const q=LEG(y),a=(k<=24?-48+k*276/24:228+(k-24)*84/8)*PI/180,x=Math.sin(a),z=Math.cos(a),e=outlineR(x,z,q[2],q[3],q[4],2.1)-(inset||0);return [s*(q[0]+x*e),y+.016*(z>0?z:z*.5)*step(.13,.07,y),q[1]+z*e];};
    for(let r=1;r<=3;r++)L.push(top.map((id,k)=>n.add(along(n.P[id],pt(ys[0],k),r/4))));
    ys.forEach(y=>L.push(top.map((_,k)=>n.add(pt(y,k)))));const turn=L.length;
    [[ys[ys.length-1]-.004,.0035],[ys[ys.length-1]-.001,.006],[ys[ys.length-1]+.035,.007]].forEach(q=>L.push(top.map((_,k)=>n.add(pt(q[0],k,q[1])))));
    for(let r=0;r<L.length-1;r++)n.band(L[r],L[r+1],()=>[0,0],r,s>0);return {s,L,C,turn};});
  const loose=[];for(let j=K-4;j<=K;j++)loose.push(...rows[j]);loose.push(...fork);legs.forEach(q=>{for(let r=1;r<=6;r++)loose.push(...q.L[r]);});
  const mid=new Set([...fork,...rows.map(r=>r[0]),...rows.map(r=>r[N/2])]),side=new Map();legs.forEach(q=>q.L.forEach((r,j)=>{if(j)r.forEach(id=>side.set(id,q.s));}));
  even(n,loose,jeansField,36,(p,i)=>{if(mid.has(i))p[0]=0;else if(side.has(i)&&p[0]*side.get(i)<.0015)p[0]=.0015*side.get(i);});
  // the ends lie around the boots, not in them
  legs.forEach(q=>q.L.forEach((r,j)=>{if(j)r.forEach(id=>{const p=n.P[id];if(p[1]>.14)return;for(let t=0;t<5;t++){const d=(j<q.turn?.006:.002)-bootField(p[0]*q.s-HIP[0],p[1],p[2]);if(d<=0)break;const a=unit([p[0]-q.s*.089,0,p[2]+.004]);p[0]+=a[0]*d;p[2]+=a[2]*d;}});}));
  // folds: whiskers at the hips, creases under the seat and behind the knees, and a break over the boot
  const own=[];legs.forEach(q=>q.L.forEach((r,j)=>{if(j&&j<q.turn)own.push(...r);}));
  press(n,[].concat(...rows).concat(own),(p,i)=>{const s=side.get(i)||s1(p),y=p[1],x=p[0]*s,q=LEG(y),a=Math.atan2(x-q[0],p[2]-q[1]),f=.5+.5*Math.cos(a),b=1-f;let d=0;
    if(y>.66){const g=[p[0]*s,y,p[2]];d+=.0035*fold(g,[.03,.80,.09],[.15,.845,.06],.010,1)+.0035*fold(g,[.025,.775,.09],[.15,.80,.05],.010,1)+.003*fold(g,[.03,.75,.085],[.13,.755,.05],.010,1);
      d-=.0065*fold(g,[.02,.785,-.10],[.14,.80,-.085],.013,1);d+=.003*fold(g,[.03,.755,-.09],[.13,.765,-.07],.010,1);d-=.006*bell(x,.012)*step(-.04,-.09,p[2])*step(.80,.86,y);}
    if(y<.70){const k=y-KNEE;d+=.0040*b*bell(k+.005,.055)*roll(k/.046+.35*Math.sin(a+.8*s)+.4,.6+.4*Math.sin(a*2+k*30));d+=.0020*f*bell(k-.02,.05)*Math.sin(k*2*PI/.060+s+a*1.5);
      d+=.0042*step(.185,.12,y)*step(.068,.088,y)*roll((y-.07)/.042+.45*Math.sin(a+.9*s)+.14*Math.sin(2*a),.5+.5*Math.sin(a*1.5+y*50+s));d+=.0024*wave(a*1.2+y*17,s*1.7)*step(.70,.62,y)*step(.10,.2,y);d-=.0018*bell(Math.abs(a)-PI/2,.10);}
    return d;});
  [].concat(...rows,fork).forEach(id=>{n.W[id]=jeansWeights(n.P[id],0);});legs.forEach(q=>q.L.forEach((r,j)=>{if(j)r.forEach(id=>{n.W[id]=jeansWeights(n.P[id],q.s);});}));
  // the drawing: the seat fills the top strip, the left leg the left half below it and the right leg the right half
  n.F.length=0;const V=y=>1-(1-y)/.96;
  for(let j=0;j<K;j++)n.band(rows[j],rows[j+1],(i,r)=>[i/N,V(mix(.955,.800,r/K))],j,true);
  legs.forEach(q=>{for(let r=0;r<q.L.length-1;r++)n.band(q.L[r],q.L[r+1],(k,j)=>{const y=j===0?.774:j<4?mix(.774,ys[0],j/4):j<q.turn?ys[j-4]:.07;return [q.s>0?k/32*.5:1-k/32*.5,V(Math.min(.774,y))];},r,q.s>0);});
  return n;}
const outlineR=(x,z,w,f,b,e)=>1/Math.pow(Math.pow(Math.abs(x)/w,e)+Math.pow(Math.abs(z)/(z>0?f:b),e),1/e);

/* ---------- head, neck, ears and hands ---------- */
const HC=[0,1.565,-.004],HD=unit([0,-.185,-.026]),HF=unit(sub([0,0,1],HD.map(v=>v*HD[2])));   // the middle of the head, the way down the neck, the way the face looks
const skull=(x,y,z)=>blend(egg(x,y,z,0,1.585,-.018,.0735,.083,.0925),egg(x,y,z,0,1.545,.018,.060,.080,.066),.03);
function headField(x,y,z){x=Math.abs(x);let v=skull(x,y,z);
  v=blend(v,limb(x,y,z,[.047,1.503,-.004],[.013,1.471,.062],.013,.0135),.034);v=blend(v,egg(x,y,z,0,1.492,.028,.043,.032,.05),.03);
  v=blend(v,egg(x,y,z,.041,1.538,.046,.023,.019,.024),.03);v=blend(v,limb(x,y,z,[.010,1.583,.0765],[.042,1.582,.058],.0065,.005),.016);
  v=carve(v,Math.hypot(x-.031,y-1.563,z-.100)-.021,.020);v=blend(v,egg(x,y,z,.0305,1.562,.0675,.0165,.0115,.0125),.007);
  v=blend(v,limb(x,y,z,[0,1.572,.0795],[0,1.530,.0985],.0055,.0092),.010);v=blend(v,Math.hypot(x-.0100,y-1.5260,z-.0895)-.0070,.012);
  v=blend(v,egg(x,y,z,0,1.499,.071,.027,.019,.0145),.014);v=blend(v,egg(x,y,z,0,1.5025,.0845,.0195,.0045,.0050),.004);v=blend(v,egg(x,y,z,0,1.4935,.0830,.0165,.0050,.0052),.004);
  v=blend(v,egg(x,y,z,0,1.470,.071,.017,.013,.012),.018);
  return blend(v,limb(x,y,z,[0,1.35,-.032],[0,1.51,-.014],.052,.049),.014);}
const headDir=(a,t)=>{const s=Math.sin(a),c=Math.cos(a);return [s*Math.sin(t),HD[1]*c+HF[1]*s*Math.cos(t),HD[2]*c+HF[2]*s*Math.cos(t)];};
// where a ray from o leaves the field
function cast(field,o,d,from,most){let r=from||.03;for(let i=0;i<70;i++){const v=field(o[0]+d[0]*r,o[1]+d[1]*r,o[2]+d[2]*r);if(Math.abs(v)<5e-5)break;r+=-v*.85;if(r>most)return most;}return r;}
// the hairline: its height by the angle around the head (0 the forehead, 180 the nape), and how far above it a point of the skull is
const LINE=table([[0,1.630],[22,1.631],[42,1.622],[56,1.597],[68,1.566],[80,1.565],[92,1.573],[106,1.563],[122,1.525],[145,1.497],[180,1.490]]);
const scalp=(x,y,z)=>blend(skull(x,y,z),limb(x,y,z,[0,1.35,-.032],[0,1.51,-.014],.052,.049),.03);
const above=p=>p[1]-LINE(Math.atan2(Math.abs(p[0]),p[2]+.012)*180/PI)[0];
const headTex=p=>{const d=unit(sub(p,HC));return [.5+Math.atan2(d[0],dot(d,HF))/(2*PI),1-Math.acos(clamp(dot(d,HD),-1,1))/PI];};
const headWeights=p=>{const h=step(1.455,1.515,p[1]+(p[2]+.02)*.35),c=.5*step(1.425,1.385,p[1]);return [['head',h],['neck',(1-h)*(1-c)],['chest',(1-h)*c]];};
function head(n){const N=48,R=[],around=i=>{const u=i/N;return 2*PI*(u-.55*Math.sin(2*PI*u)/(2*PI));};
  // rows lie closer on the face than on the neck and the crown
  const S=400,a0=.30,run=[0];let was=null;for(let i=0;i<=S;i++){const a=mix(a0,PI-.02,i/S),d=headDir(a,.25),r=cast(headField,HC,d,.03,.25),p=[d[0]*r,HC[1]+d[1]*r,d[2]*r];if(was)run.push(run[i-1]+len(sub(p,was))*(p[1]>1.46&&p[1]<1.60?1.9:1));was=p;}
  const J=40;let k=0;for(let j=0;j<=J;j++){const t=j/J*run[S];while(k<S-1&&run[k+1]<t)k++;const a=mix(a0,PI-.02,(k+(t-run[k])/Math.max(1e-9,run[k+1]-run[k]))/S);
    R.push([...Array(N).keys()].map(i=>{const d=headDir(a,around(i)),r=cast(headField,HC,d,.03,.24),p=[HC[0]+d[0]*r,HC[1]+d[1]*r,HC[2]+d[2]*r];return n.add(p,headWeights(p));}));}
  for(let j=0;j<J;j++)for(let i=0;i<N;i++){const q=[R[j][i],R[j][(i+1)%N],R[j+1][(i+1)%N],R[j+1][i]];if(q.every(id=>above(n.P[id])>.022))continue;   // under the hair
    const t=q.map(id=>headTex(n.P[id]));if(Math.max(...t.map(v=>v[0]))-Math.min(...t.map(v=>v[0]))>.5)t.forEach(v=>{if(v[0]>.5)v[0]=0;});n.quad(...q,...t,false);}
  // ears: a rim, a hollow, and a lobe; grown on the side of the head and turned a little outward
  [1,-1].forEach(s=>{const o=[.0705,1.5575,-.010],A=16,prof=[[.0,-.0035],[.28,-.004],[.42,-.001],[.56,.0035],[.70,.0020],[.82,.0045],[.93,.0062],[1,.0035],[.95,-.0015],[.72,-.010]];
    const out=a=>{const y=Math.sin(a),z=Math.cos(a);return [z*(y>0?.0168:.0125)*(1-.12*y),y*(y>0?.031:.030)];};let last=null,mid=null;
    prof.forEach((q,r)=>{const now=[];for(let i=0;i<(r?A:1);i++){const a=i/A*2*PI,e=out(a),lobe=step(-.5,-.95,Math.sin(a)),front=step(.5,.95,Math.cos(a)),z=e[0]*q[0],y=e[1]*q[0],h=q[1]*(1-.6*lobe)*(1-.55*front);
        const zz=z*.97-y*.20,yy=y*.98+z*.20,x=o[0]+h+.0045-zz*.40+(y>0?y*.10:0);const p=[s*x,o[1]+yy,o[2]+zz];now.push(n.add(p,[['head',1]]));}
      const t=[.035,.42];if(r===1)now.forEach((a,i)=>n.F.push(s>0?[a,t,mid[0],t,now[(i+1)%A],t]:[a,t,now[(i+1)%A],t,mid[0],t]));else if(r>1)n.band(last,now,()=>t,0,s<0);if(r===0)mid=now;last=now;});});}
// a tube of cross-sections: each {c middle, u and v the two half-axes with their lengths}; the ends close with a rounded tip
function loft(n,secs,C,e,weights,tex){let last=null;const f=dot(cross(secs[0].u,secs[0].v),sub(secs[secs.length-1].c,secs[0].c))<0;
  secs.forEach((q,r)=>{const now=[];for(let i=0;i<C;i++){const a=i/C*2*PI,x=Math.cos(a),y=Math.sin(a),k=outlineR(x,y,1,1,1,e),p=[0,1,2].map(c=>q.c[c]+q.u[c]*x*k+q.v[c]*y*k);now.push(n.add(p,weights(p)));}if(last)n.band(last,now,(i,j)=>tex(i/C,j/(secs.length-1)),r-1,f);last=now;});
  const e1=secs[secs.length-1];n.cap(last,e1.c.slice(),weights(e1.c),tex(0,1),f);}
function hands(n){[1,-1].forEach(s=>{const k=s>0?'L':'R',a=armAt(UP+LOW),W=WRI,dn=a.d,fw=a.f,ou=a.o;   // down the hand, toward the thumb, toward its back
    const at=(d,f,o)=>[s*(W[0]+dn[0]*d+fw[0]*f+ou[0]*o),W[1]+dn[1]*d+fw[1]*f+ou[1]*o,W[2]+dn[2]*d+fw[2]*f+ou[2]*o],ax=(f,o,l)=>[s*(fw[0]*f+ou[0]*o)*l,(fw[1]*f+ou[1]*o)*l,(fw[2]*f+ou[2]*o)*l];
    const wt=p=>{const t=dot(sub([Math.abs(p[0]),p[1],p[2]],W),dn),h=step(-.03,.012,t);return [['fore'+k,1-h],['hand'+k,h]];},plain=(u,v)=>[.02+.05*Math.abs(u*2-1),.36+.02*v];
    // the palm is slightly cupped: its middle drifts toward the thigh
    loft(n,[[-.05,0,0,.0230,.0180],[-.02,0,0,.0235,.0170],[.0,.0,0,.0245,.0158],[.016,.0015,-.0005,.0275,.0152],[.034,.002,-.002,.0330,.0150],[.052,.0015,-.004,.0360,.0138],[.067,.0005,-.0065,.0360,.0118],[.078,.0,-.0085,.0345,.0098],[.085,-.0005,-.0098,.030,.0066]].map(q=>({c:at(q[0],q[1],q[2]),u:ax(1,0,q[3]),v:ax(0,1,q[4])})),16,2.4,wt,plain);
    const digit=(d,f,o,L,r0,r1,bend,lean,yaw,slot)=>{let D=d,F=f,O=o,b=bend[0];const secs=[],M=8;for(let i=0;i<=M+1;i++){const t=Math.min(1,i/M),q=t<.42?0:t<.74?1:2;if(i&&i<=M){b=bend[q];D+=Math.cos(b)*L/M;O-=Math.sin(b)*Math.cos(yaw)*L/M;F+=(lean+Math.sin(b)*Math.sin(yaw))*L/M;}
        const r=(mix(r0,r1,t)*(1+.07*bell(t-.42,.07)+.05*bell(t-.74,.06)))*(i===M?.62:i===M+1?.25:1),e=i===M+1?.0016:0;
        // across the finger, and through it from palm to back
        const cr=[0,0,0],B0=Math.cos(b),B1=Math.sin(b);secs.push({c:at(D+B0*e,F,O-B1*e),u:ax(Math.cos(yaw),Math.sin(yaw),r),v:(()=>{const g=[0,1,2].map(c=>dn[c]*B1+(ou[c]*Math.cos(yaw)-fw[c]*Math.sin(yaw))*B0);return [s*g[0]*r*.92,g[1]*r*.92,g[2]*r*.92];})()});}
      loft(n,secs,6,2,wt,(u,v)=>[.012+.022*u+.026*slot,.42+.10*v]);};
    digit(.070,.0250,-.0075,.080,.0090,.0066,[.34,.66,.80],.02,0,0);digit(.074,.0086,-.0080,.090,.0092,.0068,[.42,.78,.92],.0,0,1);digit(.072,-.0078,-.0085,.084,.0088,.0065,[.50,.86,.98],-.01,0,2);digit(.066,-.0230,-.0090,.067,.0078,.0058,[.58,.90,1.0],-.02,0,3);
    digit(-.004,.0100,-.0040,.086,.0128,.0080,[.42,.30,.34],.20,.62,4);});}

/* ---------- hair ---------- */
const BUN=unit([0,.36,-.93]),BX=[1,0,0],BY=unit(cross(BUN,BX));   // the way from the middle of the head to the bun; BY points up over the crown
function hairDepth(p,a){const s=above(p),crown=step(1.60,1.66,p[1]),side=step(.045,.07,Math.abs(p[0]))*step(1.64,1.60,p[1]);
  return mix(-.0025,.0085+.006*crown-.0025*side+.0035*step(1.52,1.58,p[1])*step(-.05,-.09,p[2]),Math.pow(clamp((s+.003)/.028,0,1),.55))+step(.004,.026,s)*(.0011*Math.sin(a*17+Math.sin(a*5)*1.6)+.0009*Math.sin(a*31+1.3*Math.sin(a*7)));}
function hair(){const n=net(),N=66,J=17,R=[],from=.16,reach=[],ends=[];   // where each strand ends is evened out along the hairline, or the edge would show the steps of the net
  for(let j=0;j<=J;j++)R.push([]);
  for(let i=0;i<N;i++){const a=i/N*2*PI,dir=b=>{const s=Math.sin(b),c=Math.cos(b);return [0,1,2].map(k=>BUN[k]*c+(BY[k]*Math.cos(a)+BX[k]*Math.sin(a))*s);},hit=b=>{const d=dir(b),r=cast(scalp,HC,d,.03,.2);return [HC[0]+d[0]*r,HC[1]+d[1]*r,HC[2]+d[2]*r];};
    ends[i]=[dir,hit];let b=from;while(b<2.8&&above(hit(b))>-.003)b+=.01;reach.push(b);}
  for(let i=0;i<N;i++){const a=i/N*2*PI,[dir,hit]=ends[i],b=[-3,-2,-1,0,1,2,3].reduce((q,k)=>q+reach[(i+k+N)%N]*[.06,.12,.2,.24][3-Math.abs(k)],0);
    for(let j=0;j<=J;j++){const t=j/J,w=mix(from,b,1-Math.pow(1-t,1.4)),p=hit(w),d=dir(w),h=hairDepth(p,a);R[j].push(n.add([p[0]+d[0]*h,p[1]+d[1]*h,p[2]+d[2]*h],[['head',1]]));}}
  for(let j=0;j<J;j++)n.band(R[j],R[j+1],(i,r)=>[i/N*6,r/J*.9],j,false);
  // the bun: one thick rope wound into itself, from the outside in and up
  const base=[0,1,2].map(k=>HC[k]+BUN[k]*.098),turns=2.4,S=54,secs=[];seed=11;
  const path=t=>{const a=t*turns*2*PI+.6,r=mix(.0365,.005,Math.pow(t,.85))+.0022*Math.sin(a*2.3),h=mix(.006,.040,Math.pow(t,.8))+.0016*Math.sin(a*1.7+1);return [0,1,2].map(k=>base[k]+(BY[k]*Math.cos(a)+BX[k]*Math.sin(a))*r+BUN[k]*h);};
  for(let i=0;i<=S;i++){const t=i/S,c=path(t),d=unit(sub(path(Math.min(1,t+.004)),path(Math.max(0,t-.004)))),o=unit(sub(c,base)),v=unit(cross(d,o)),u=unit(cross(v,d)),r=mix(.0195,.0125,t)*(1+.06*Math.sin(t*37)),fat=i===0?.5:i===S?.55:1;secs.push({c,u:u.map(q=>q*r*.92*fat),v:v.map(q=>q*r*1.12*fat)});}
  loft(n,secs,10,2,()=>[['head',1]],(u,v)=>[u*2+v*1.5,v*6]);
  // filling under the rope, so no light shows through
  loft(n,[-.004,.008,.020,.030].map((h,i)=>({c:[0,1,2].map(k=>base[k]+BUN[k]*h),u:BX.map(q=>q*[.040,.040,.030,.013][i]),v:BY.map(q=>q*[.040,.040,.030,.013][i])})),16,2,()=>[['head',1]],(u,v)=>[u*2,v]);
  return n;}

/* ---------- the boots ---------- */
// one boot, about the ankle's foot point; the shaft runs up inside the jeans
const bootField=(x,y,z)=>{let v=limb(x,y,z,[0,.17,-.003],[0,.080,-.008],.0425,.0415);v=blend(v,egg(x,y,z,0,.046,-.020,.0335,.046,.0425),.025);v=blend(v,limb(x,y,z,[0,.070,.018],[-.001,.043,.095],.034,.0265),.03);
  return blend(v,egg(x,y,z,-.002,.030,.115,.0425,.0275,.0655),.032);};
function boots(up,sole){[1,-1].forEach(s=>{const k=s>0?'L':'R',N=24,o=[0,.045,.035],R=[],W=(x,y,z)=>{const h=step(.075,.150,y),t=step(.098,.138,z-y*.25);return [['shin'+k,h],['foot'+k,(1-h)*(1-t)],['toe'+k,(1-h)*t]];};
    const put=(n,x,y,z)=>n.add([s*(HIP[0]+x),y,z],W(x,y,z));
    [-.7,-.35,0,.3,.58,.82,1.02,1.18,1.3,1.38].forEach(e=>R.push([...Array(N).keys()].map(i=>{const a=i/N*2*PI,d=unit([Math.sin(a)*Math.cos(e)*.045,Math.sin(e)*.055,Math.cos(a)*Math.cos(e)*.12]),r=cast(bootField,o,d,.01,.3);return put(up,d[0]*r,Math.max(.013,o[1]+d[1]*r),o[2]+d[2]*r);})));
    for(let j=0;j<R.length-1;j++)up.band(R[j],R[j+1],(i,r)=>[i/N*3,r*.22],j,s<0);
    const M=32,ys=z=>z<-.004?0:z<.006?mix(0,.008,(z+.004)/.01):z<.05?mix(.008,.0,step(.022,.05,z)):.009*step(.135,.19,z),rim=[...Array(M).keys()].map(i=>{const a=i/M*2*PI,d=unit([Math.sin(a)*.045,0,Math.cos(a)*.13]),r=cast(bootField,[0,.026,.035],d,.01,.3)+.0028;return [d[0]*r,.035+d[2]*r];});
    const rows=[q=>[q[0]*.5,ys(.035+(q[1]-.035)*.9),.035+(q[1]-.035)*.86],q=>[q[0]*.955,ys(q[1]),.035+(q[1]-.035)*.985],q=>[q[0]*.97,ys(q[1])+.0005,.035+(q[1]-.035)*.992],q=>[q[0],ys(q[1])+.003,q[1]],q=>[q[0],.0195,q[1]],q=>[q[0]*.985,.0215,.035+(q[1]-.035)*.992],q=>[q[0]*.86,.0218,.035+(q[1]-.035)*.93]].map(f=>rim.map(q=>put(sole,...f(q))));
    for(let j=0;j<rows.length-1;j++)sole.band(rows[j],rows[j+1],(i,r)=>[i/M*4,r*.1],j,s<0);
    const m=sole.add([s*HIP[0],.004,.05],W(0,.004,.05));rows[0].forEach((a,i)=>{const b=rows[0][(i+1)%M];sole.F.push(s>0?[b,[0,0],a,[0,0],m,[0,0]]:[a,[0,0],b,[0,0],m,[0,0]]);});});}

/* ---------- cloth, skin and hair, drawn once and shared ---------- */
function stuff(key,w,h,draw,rough,bump,more){const m=kit.picture('person-'+key,w,h,draw,Object.assign({roughness:rough,skinning:true},more||{}));if(!m.userData.person){m.userData.person=true;m.map.wrapS=m.map.wrapT=T.RepeatWrapping;m.map.needsUpdate=true;if(bump){m.bumpMap=m.map;m.bumpScale=bump;}m.needsUpdate=true;}return m;}
const pixels=(g,w,h,f)=>{const im=g.createImageData(w,h),d=im.data,c=[0,0,0];for(let y=0;y<h;y++)for(let x=0;x<w;x++){f(x/w,y/h,c,x,y);const i=(y*w+x)*4;d[i]=clamp(c[0],0,255);d[i+1]=clamp(c[1],0,255);d[i+2]=clamp(c[2],0,255);d[i+3]=255;}g.putImageData(im,0,0);};
const speck=(x,y)=>{let n=Math.imul(x*374761393+y*668265263|0,1274126177);n=(n^(n>>>13))*1274126177|0;return ((n^(n>>>16))>>>0)/4294967295;};
// ribbed knit: four ribs across, each two columns of V stitches, with a furrow between them
const knit=()=>stuff('knit',256,256,(g,w,h)=>pixels(g,w,h,(u,v,c,x,y)=>{const r=(u*4)%1,l=(r*2.5)%1,rib=r<.8,V=(v*14+(rib?Math.abs(l-.5)*1.1:0))%1,st=rib?(.66+.34*Math.pow(Math.sin(V*PI),.7))*(.74+.26*Math.pow(Math.sin(l*PI),.6)):.52+.10*Math.sin(((v*14)%1)*PI);
    const e=rib?.80+.20*Math.sin(r/.8*PI):1,k=st*e*(.93+.14*speck(x,y));c[0]=196*Math.pow(k,.92);c[1]=98*Math.pow(k,1.15);c[2]=56*Math.pow(k,1.2);}),.93,.0045);
const denim=()=>stuff('denim',1024,1024,(g,w,h)=>{pixels(g,w,h,(u,v,c,x,y)=>{const n=speck(x,y),t=speck(x,y>>4),k=.86+.16*n+.12*t+(((x+y)>>1)%2?.05:0);c[0]=38*k;c[1]=50*k;c[2]=73*k;});
    const Y=y=>(1-y)/.96*h,glow=(x,y,rx,ry,col,a)=>{g.save();g.translate(x,y);g.scale(rx,ry);const q=g.createRadialGradient(0,0,0,0,0,1);q.addColorStop(0,'rgba('+col+','+a+')');q.addColorStop(1,'rgba('+col+',0)');g.fillStyle=q;g.fillRect(-1,-1,2,2);g.restore();};
    const fade='112,132,164',dark='10,14,24';
    // worn paler on the seat, the thighs and the knees; darker in the creases
    [.30,.70].forEach(u=>glow(u*w,Y(.86),70,55,fade,.20));[0,1].forEach(s=>{const X=k=>(s?1-k/32*.5:k/32*.5)*w;glow(X(4),Y(.62),75,190,fade,.24);glow(X(4.5),Y(.47),58,60,fade,.20);glow(X(18),Y(.60),62,170,fade,.13);glow(X(19),Y(.30),58,130,fade,.12);glow(X(28),Y(.62),46,170,dark,.30);glow(X(20),Y(.478),60,22,dark,.28);glow(X(18),Y(.775),110,16,dark,.35);});
    const seam=(pts,o)=>{const p=()=>{g.beginPath();pts.forEach((q,i)=>i?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1]));};g.lineJoin='round';g.setLineDash([]);g.strokeStyle='rgba(150,168,198,.16)';g.lineWidth=9;p();g.stroke();g.strokeStyle='rgba(6,9,16,.75)';g.lineWidth=2.2;p();g.stroke();
      if(o!==0){g.strokeStyle='rgba(196,140,84,.62)';g.lineWidth=1.5;g.setLineDash([5,2.5]);g.save();g.translate(o||5,o||5);p();g.stroke();g.restore();g.setLineDash([]);}};
    [0,1].forEach(s=>{const X=k=>(s?1-k/32*.5:k/32*.5)*w;seam([[X(12),Y(.774)],[X(12),h]],0);seam([[X(28),Y(.774)],[X(28),h]],s?-4:4);
      // the hem: a doubled edge, stitched, worn pale
      g.fillStyle='rgba(120,140,172,.22)';g.fillRect(s?w/2:0,Y(.094),w/2,h);g.strokeStyle='rgba(6,9,16,.6)';g.lineWidth=2;g.beginPath();g.moveTo(s?w/2:0,Y(.094));g.lineTo(s?w:w/2,Y(.094));g.stroke();g.strokeStyle='rgba(196,140,84,.6)';g.lineWidth=1.5;g.setLineDash([5,2.5]);g.beginPath();g.moveTo(s?w/2:0,Y(.091));g.lineTo(s?w:w/2,Y(.091));g.stroke();g.setLineDash([]);});
    seam([[w*.25,Y(.99)],[w*.25,Y(.776)]],0);seam([[w*.75,Y(.99)],[w*.75,Y(.776)]],0);seam([[w*.5,Y(.99)],[w*.5,Y(.776)]],5);
    // the yoke and the back pockets
    seam([[w*.25,Y(.918)],[w*.38,Y(.905)],[w*.5,Y(.888)]],4);seam([[w*.75,Y(.918)],[w*.62,Y(.905)],[w*.5,Y(.888)]],4);
    [-1,1].forEach(s=>{const q=(a,y)=>[w*(.5+s*a),Y(y)],p=[q(.060,.884),q(.195,.894),q(.190,.812),q(.122,.790),q(.066,.804)];g.beginPath();p.forEach((c,i)=>i?g.lineTo(c[0],c[1]):g.moveTo(c[0],c[1]));g.closePath();g.fillStyle='rgba(96,116,150,.17)';g.fill();
      g.strokeStyle='rgba(6,9,16,.8)';g.lineWidth=2.6;g.stroke();const mid=q(.127,.845);g.save();g.translate(mid[0],mid[1]);g.scale(.93,.92);g.translate(-mid[0],-mid[1]);g.strokeStyle='rgba(196,140,84,.72)';g.lineWidth=1.6;g.setLineDash([5,2.5]);g.stroke();g.restore();g.setLineDash([]);});
  },.86,.0012);
const strands=()=>stuff('hair',256,256,(g,w,h)=>{g.fillStyle='#251812';g.fillRect(0,0,w,h);seed=23;for(let i=0;i<620;i++){const x=rnd()*w,l=rnd(),d=(rnd()-.5)*7,a=.10+.30*rnd();g.strokeStyle=l>.80?'rgba(132,90,62,'+a+')':l>.45?'rgba(84,56,41,'+a+')':'rgba(8,5,4,'+a*1.6+')';g.lineWidth=.6+rnd()*1.7;const f=Math.round(rnd());
      [-w,0,w].forEach(o=>{g.beginPath();g.moveTo(x+o,-4);g.bezierCurveTo(x+o+d,h*.3,x+o-d,h*.7,x+o,h+4);g.stroke();});}},.6,.0016,{envMapIntensity:.6});
const leather=()=>stuff('boot',128,128,(g,w,h)=>pixels(g,w,h,(u,v,c,x,y)=>{const k=.9+.12*speck(x>>1,y>>1)+.06*Math.sin(u*2*PI*3+Math.sin(v*2*PI)*2);c[0]=48*k;c[1]=35*k;c[2]=29*k;}),.44,.0006);
const rubber=()=>stuff('sole',32,32,(g,w,h)=>pixels(g,w,h,(u,v,c,x,y)=>{const k=.94+.1*speck(x,y);c[0]=30*k;c[1]=25*k;c[2]=23*k;}),.72,0);
const skin=()=>stuff('skin',1024,512,(g,w,h)=>{
    pixels(g,w,h,(u,v,c,x,y)=>{const k=.985+.03*speck(x>>1,y>>1);c[0]=206*k;c[1]=152*k;c[2]=122*k;});
    const at=(x,y)=>{let z=.14;for(let i=0;i<60;i++){const v=headField(x,y,z);if(v<4e-5)break;z-=v*.9;}const t=headTex([x,y,z]);return [t[0]*w,(1-t[1])*h];};
    const path=(pts,close)=>{g.beginPath();pts.forEach((q,i)=>{const p=at(q[0],q[1]);if(i)g.lineTo(p[0],p[1]);else g.moveTo(p[0],p[1]);});if(close)g.closePath();};
    const blot=(x,y,r,col,a,sy)=>{const p=at(x,y),k=r*w/.52;g.save();g.translate(p[0],p[1]);g.scale(k,k*(sy||1));const q=g.createRadialGradient(0,0,0,0,0,1);q.addColorStop(0,'rgba('+col+','+a+')');q.addColorStop(1,'rgba('+col+',0)');g.fillStyle=q;g.fillRect(-1,-1,2,2);g.restore();};
    [1,-1].forEach(s=>{blot(s*.045,1.532,.034,'206,104,84',.16);blot(s*.031,1.566,.026,'120,66,50',.26,.7);blot(s*.0085,1.5215,.006,'90,38,28',.6,.7);});blot(0,1.528,.017,'206,104,84',.20);blot(0,1.4865,.018,'130,70,54',.28,.35);
    const steps=(a,b,f)=>{const o=[];for(let i=0;i<=14;i++)o.push(f(mix(a,b,i/14)));return o;};
    [1,-1].forEach(s=>{const X=t=>s*(.0305+t*.0135),top=t=>1.5615+.0052*(1-Math.pow(Math.abs(t+.12*(1-t*t)),2.2))+.0008*t,low=t=>1.5615-.0040*(1-t*t)+.0008*t;
      const lid=steps(-1,1,t=>[X(t),top(t)]),under=steps(1,-1,t=>[X(t),low(t)]);
      g.save();path(lid.concat(under),true);g.fillStyle='#e6dcd4';g.fill();g.clip();const i=at(s*.0300,1.5628),r=.0058*w/.52;g.fillStyle='#2b1a12';g.beginPath();g.arc(i[0],i[1],r,0,7);g.fill();g.fillStyle='#070505';g.beginPath();g.arc(i[0],i[1],r*.48,0,7);g.fill();g.fillStyle='rgba(255,255,255,.85)';g.beginPath();g.arc(i[0]-r*.35,i[1]-r*.4,r*.2,0,7);g.fill();
      path(steps(-1,1,t=>[X(t),top(t)-.0006]));g.strokeStyle='rgba(30,16,12,.45)';g.lineWidth=4;g.stroke();g.restore();
      g.lineCap='round';path(steps(-1,1.10,t=>[X(t),top(Math.min(1,t))+(t>1?(t-1)*.012:0)]));g.strokeStyle='#1a0f0c';g.lineWidth=2.6;g.stroke();path(steps(-.9,1,t=>[X(t),top(t)+.0032-.0008*t]));g.strokeStyle='rgba(110,58,44,.55)';g.lineWidth=1.6;g.stroke();path(steps(-.7,1,t=>[X(t),low(t)]));g.strokeStyle='rgba(80,40,32,.45)';g.lineWidth=1.3;g.stroke();
      // brows: a soft stroke, and short hairs over it
      for(let q=0;q<16;q++)blot(s*(.0155+q*.0021),1.5797+.0055*Math.sin(Math.min(1,q/16*1.25)*PI*.62)-.0085*Math.pow(Math.max(0,q/16-.62),1.4)*1.6,.0036*(1-q/16*.55),'44,27,20',.30);
      seed=s>0?5:9;for(let n=0;n<95;n++){const t=rnd(),x=.0135+t*.037,y=1.5795+.0055*Math.sin(Math.min(1,t*1.25)*PI*.62)-.0085*Math.pow(Math.max(0,t-.62),1.4)*1.6,d=(rnd()-.5)*.0052*(1-t*.75);path([[s*x,y+d],[s*(x+.0042),y+d+.0022*(1-t*1.5)]]);g.strokeStyle='rgba(34,21,16,'+(.35+.4*rnd())+')';g.lineWidth=1.2;g.stroke();}});
    const M=(t,k)=>[t*.0212,1.4984+k],up=steps(-1,1,t=>M(t,.0072*Math.pow(1-t*t,.8)*(1-.22*bell(t,.16)))),dn=steps(1,-1,t=>M(t,-.0092*Math.pow(1-t*t,.7)));path(up.concat(dn),true);g.fillStyle='rgba(172,82,76,.72)';g.fill();path(steps(-.96,.96,t=>M(t,.0010*Math.cos(t*6)-.0006)));g.strokeStyle='rgba(84,28,28,.8)';g.lineWidth=1.8;g.stroke();blot(.004,1.4925,.008,'255,214,200',.28,.4);
    // the skin darkens where the hair starts, so the hairline is soft
    for(let i=0;i<=720;i++){const o=(i/720*2-1)*180,W=o*PI/180,y=LINE(Math.abs(o))[0],d=unit([Math.sin(W),0,Math.cos(W)]);let r=.06;for(let q=0;q<30;q++)r-=headField(d[0]*r,y,-.012+d[2]*r)*.8;const t=headTex([d[0]*r,y,-.012+d[2]*r]),px=t[0]*w,py=(1-t[1])*h,q=g.createRadialGradient(px,py,0,px,py,10);q.addColorStop(0,'rgba(48,29,21,.17)');q.addColorStop(1,'rgba(48,29,21,0)');g.fillStyle=q;g.fillRect(px-10,py-10,20,20);
      // and short fine hairs grow over the edge, longest at the temples and the nape
      for(let q=0;q<2;q++){const l=6+rnd()*(Math.abs(Math.abs(o)-62)<14?24:Math.abs(o)>135?20:9),e=(rnd()-.5)*8;g.strokeStyle='rgba(44,27,20,'+(.12+.3*rnd())+')';g.lineWidth=.8+rnd()*.6;g.beginPath();g.moveTo(px+rnd()*3,py-4);g.quadraticCurveTo(px+e*.2,py+l*.5,px+e,py+l);g.stroke();}}
    // the corner that the back of the head never shows holds the fingers (nails on the back of each) and the plain skin of the hands
    g.fillStyle='rgb(204,148,118)';g.fillRect(0,h*.44,w*.15,h*.22);for(let s=0;s<5;s++){const X=(.012+.026*s+.022*.25)*w,Y=q=>(1-(.42+.10*q))*h;g.fillStyle='rgba(160,84,66,.30)';[.42,.74].forEach(q=>g.fillRect(X-5,Y(q)-1.5,10,3));g.fillStyle='rgba(236,190,174,.95)';g.beginPath();g.ellipse(X,Y(.90),3.6,4.2,0,0,7);g.fill();}
  },.58,0);

const flesh=net(),upper=net(),soles=net();head(flesh);hands(flesh);boots(upper,soles);
dress(jumper(),knit());dress(jeans(),denim());dress(flesh,skin());dress(hair(),strands());dress(upper,leather());dress(soles,rubber());
/* ---------- moving ---------- */
/* The feet lead: each is either planted (held still on the floor against the speed and the turn of the group) or on its way
   to the next spot. The hips take whatever height lets both legs reach, the knees follow from that, and the back, arms and
   head swing against the legs. Nothing is created here while running. */
const stride=v=>.48+.84*v-.15*v*v;                    // the length of two steps at speed v
const REST=[[.100,.030,.24],[-.080,-.014,-.10]];        // where the feet stand when idle: x, z of the ankle, turned out by; her weight is on the right leg
const foot=s=>({s,x:REST[s>0?0:1][0],z:REST[s>0?0:1][1],yaw:REST[s>0?0:1][2],x0:0,z0:0,yaw0:0,p0:0,pitch:0,pitch0:0,lift:0,lift0:0,toe:0,toe0:0,mode:0,wait:0,t:0,far:0,ax:0,ay:0,az:0}),PLANTED=0,SWING=1,SETTLE=2;
const feet=[foot(1),foot(-1)],L1=HIP[1]-KNEE,L2=KNEE-ANK,LEG0=L1+L2;
const V=()=>new T.Vector3(),vh=V(),vd=V(),vk=V(),vx=V(),vy=V(),vz=V(),M4=new T.Matrix4(),Qa=new T.Quaternion(),Qb=new T.Quaternion(),Eu=new T.Euler(0,0,0,'YXZ');
const HANG=.20-OUT;                                     // brings the arms down to her sides
let time=0,phase=0,gait=0,pace=0,veer=0,walking=false;
bones.forEach(b=>{b.rotation.order='YXZ';});
function lift(f){f.x0=f.x;f.z0=f.z;f.yaw0=f.yaw;f.pitch0=f.pitch;f.lift0=f.lift;f.toe0=f.toe;}
function setOff(turn,duty){let f=feet[0],g=feet[1];
  if(g.mode===SETTLE&&g.t>g.wait||f.mode!==SETTLE&&(Math.abs(turn)>.25?turn<0:g.z<f.z-.02)){f=feet[1];g=feet[0];}
  const at=duty+.4*(1-duty);phase=f===feet[0]?at:at+.5;phase-=Math.floor(phase);lift(f);f.p0=at;f.mode=SWING;g.mode=PLANTED;}
function comeToRest(){const a=feet[0],b=feet[1],first=a.mode===SWING?a:b.mode===SWING?b:a.z<b.z?a:b;feet.forEach(f=>{lift(f);f.mode=SETTLE;f.t=0;f.wait=f===first?0:.20;f.far=-1;});}
function update(dt,o){
  dt=clamp(dt||0,0,.1);const speed=o&&o.speed||0,turn=o&&o.turn||0,fast=Math.abs(speed),way=speed<0?-1:1,go=fast>.05||Math.abs(turn)>.3,near=1-Math.exp(-dt/.085);
  time+=dt;pace+=(fast-pace)*near;veer+=(turn-veer)*near;gait+=((go?1:0)-gait)*near;
  const L=stride(pace),duty=mix(.60,.52,step(.6,2.4,pace)),rate=Math.max(fast/L,Math.min(1.9,Math.abs(turn)/1.0)),k=clamp(pace/1.3,0,1.7),kk=Math.min(1,k);
  if(go&&!walking){walking=true;setOff(turn,duty);}else if(!go&&walking){walking=false;comeToRest();}
  phase+=rate*dt;phase-=Math.floor(phase);
  const cs=Math.cos(turn*dt),sn=Math.sin(turn*dt),HEEL=.34*kk,PUSH=.86*Math.pow(kk,.8),ground=.012+.02*kk;
  for(let i=0;i<2;i++){const f=feet[i],w=(phase+i*.5)%1;
    if(walking&&f.mode===SWING&&w<duty)f.mode=PLANTED;else if(walking&&f.mode===SETTLE)f.mode=PLANTED;
    if(f.mode===SETTLE)f.t+=dt;
    if(f.mode===PLANTED||f.mode===SETTLE&&f.t<=f.wait){const x=f.x,z=f.z-speed*dt;f.x=x*cs-z*sn;f.z=x*sn+z*cs;f.yaw-=turn*dt;f.lift*=1-near;if(walking&&w>=duty){lift(f);f.p0=w;f.mode=SWING;}
      if(walking){const p=HEEL*(1-step(0,.10,w))-PUSH*step(.30,duty,w);f.pitch+=(p-f.pitch)*(gait>.98?1:near*1.6>1?1:near*1.6);f.toe=Math.min(0,f.pitch);}else if(!walking&&(f.pitch>0||f.mode===PLANTED)){f.pitch*=1-near;f.toe=Math.min(0,f.pitch);}}
    else if(f.mode===SWING){const s=clamp((w-f.p0)/(1-f.p0),0,1),t=s*s*(3-2*s),h=way*(duty*L/2)-.052*kk,T1=(1-f.p0)/Math.max(rate,.01),m=-speed*T1,
        yaw=clamp(turn*duty/Math.max(rate,.01)/2,-.45,.45),tx=f.s*(mix(.088,.060,kk)+.022*Math.min(1,Math.abs(veer))*(1-kk)),c=Math.cos(yaw),q=Math.sin(yaw),X=tx*c+h*q,Z=h*c-tx*q,s2=s*s,s3=s2*s,a=Math.sin(PI*s);
      f.x=mix(f.x0,X,t)+f.s*.010*a*a;f.z=(2*s3-3*s2+1)*f.z0+(s3-2*s2+s)*m+(3*s2-2*s3)*Z+(s3-s2)*m;f.yaw=mix(f.yaw0,yaw+f.s*.09,t);
      f.lift=f.lift0*(1-step(0,.5,s))+ground*a*a;f.pitch=f.pitch0*(1-step(0,.62,s))+HEEL*step(.42,1,s);f.toe=f.toe0*(1-step(0,.4,s));}
    else{if(f.far<0){f.x0=f.x;f.z0=f.z;f.yaw0=f.yaw;f.far=Math.min(1,Math.hypot(REST[i][0]-f.x,REST[i][1]-f.z)/.22+Math.abs(REST[i][2]-f.yaw)/.8);}
      const s=clamp((f.t-f.wait)/.26,0,1),t=s*s*(3-2*s),a=Math.sin(PI*s);f.x=mix(f.x0,REST[i][0],t);f.z=mix(f.z0,REST[i][1],t);f.yaw=mix(f.yaw0,REST[i][2],t);
      f.lift=f.lift0*(1-t)+.026*f.far*a*a;f.pitch=f.pitch0*(1-step(0,.8,s))-.22*f.far*a*a;f.toe=f.toe0*(1-step(0,.5,s));if(s>=1){f.mode=PLANTED;f.pitch=f.toe=f.lift=0;}}
    // the ankle: the foot rolls over the heel while the toes are up and over the ball while the heel is up
    const u=Math.abs(f.pitch),cu=Math.cos(u),su=Math.sin(u),fz=f.pitch>0?-.058+.058*cu-ANK*su:TOE[1]-TOE[1]*cu+(ANK-TOE[0])*su,fy=f.pitch>0?.058*su+ANK*cu:TOE[0]+TOE[1]*su+(ANK-TOE[0])*cu;
    f.ax=f.x+Math.sin(f.yaw)*fz;f.az=f.z+Math.cos(f.yaw)*fz;f.ay=fy+f.lift;}
  if(!walking&&feet[0].mode===PLANTED&&feet[1].mode===PLANTED)for(let i=0;i<2;i++)if(Math.abs(feet[i].x-REST[i][0])+Math.abs(feet[i].z-REST[i][1])>.09||Math.abs(feet[i].yaw-REST[i][2])>.35){comeToRest();break;}   // turned slowly on the spot: shuffle round
  /* hips */
  const w=phase*2*PI,g=gait,r=1-g,breath=Math.sin(time*1.45),slow=.6*Math.sin(time*.41)+.4*Math.sin(time*.23+1),twist=-.10*kk*Math.cos(w)*g,bank=-clamp(veer*pace*.028,-.07,.07),roll=g*.055*kk*Math.cos(w-.75)-r*(.034+.012*slow),sway=g*mix(.022,.013,step(.8,2.2,pace))*Math.cos(w-1.9)-r*(.020+.008*slow),lean=.018+g*.034*k;
  const h=joints.hips;h.rotation.set(lean*.5+.01*g*kk*Math.cos(2*w),twist,roll+bank*.5);
  h.position.set(sway-bank*.4,0,.004+r*(.010+.004*slow)-g*.012*kk);
  // as high as both legs allow, and a little lower while a knee takes her weight
  const REACH=LEG0*mix(.9995,.9975,g),beat=(phase*2)%1;let y=.90-g*(.001+.004*k);for(let i=0;i<2;i++){const f=feet[i];vh.set(f.s*HIP[0],HIP[1]-.90,0).applyEuler(h.rotation);f.hx=vh.x+h.position.x;f.hy=vh.y;f.hz=vh.z+h.position.z;const dx=f.ax-f.hx,dz=f.az-f.hz;y=blend(y,f.ay-f.hy+Math.sqrt(Math.max(.2,REACH*REACH-dx*dx-dz*dz)),.003+.013*g);}
  y-=g*.013*kk*bell(beat-.26,.15);h.position.y=y;
  /* legs */
  for(let i=0;i<2;i++){const f=feet[i],th=joints[thigh[i]],sh=joints[shin[i]],ft=joints[ankle[i]];th.position.set(f.hx,f.hy+y,f.hz);
    vd.set(f.ax,f.ay,f.az).sub(th.position);const l=Math.min(vd.length(),REACH);vd.normalize();
    const cosHip=clamp((L1*L1+l*l-L2*L2)/(2*L1*l),-1,1),sinHip=Math.sqrt(1-cosHip*cosHip),bend=PI-Math.acos(clamp((L1*L1+L2*L2-l*l)/(2*L1*L2),-1,1)),aim=f.yaw*.75+twist*.4+f.s*.03;
    vk.set(Math.sin(aim),0,Math.cos(aim));vk.addScaledVector(vd,-vk.dot(vd)).normalize();vx.crossVectors(vk,vd).normalize();
    vy.copy(vd).multiplyScalar(-cosHip).addScaledVector(vk,-sinHip);vz.crossVectors(vx,vy);M4.makeBasis(vx,vy,vz);th.quaternion.setFromRotationMatrix(M4);sh.rotation.set(bend,0,0);
    Qa.copy(th.quaternion).multiply(sh.quaternion).invert();Eu.set(-f.pitch,f.yaw,0);Qb.setFromEuler(Eu);ft.quaternion.copy(Qa).multiply(Qb);joints[toes[i]].rotation.set(f.toe,0,0);}
  /* back, shoulders and head: the shoulders turn against the hips, the head stays level and looks into the turn */
  const square=g*.085*k*Math.cos(w)+r*.02*Math.sin(time*.31),tilt=-roll*.25+r*.006*slow+bank,look=clamp(veer*.22,-.45,.45)*g+r*(.10*Math.sin(time*.27)+.05*Math.sin(time*.63+2));
  joints.waist.rotation.set(lean*.25,(square-twist)*.45,(tilt-roll-bank*.5)*.55);joints.chest.rotation.set(lean*.25-.011*breath*(1-.5*g)-.012*g*kk*Math.cos(2*w+.6),(square-twist)*.55,(tilt-roll-bank*.5)*.45);
  joints.neck.rotation.set(-lean*.35+.006*breath,(look-square)*.4,-tilt*.5);joints.head.rotation.set(-lean*.45+.03+.012*g*kk*Math.cos(2*w+.2)+r*.02*Math.sin(time*.36+1),(look-square)*.6,-tilt*.5+look*.06);
  for(let i=0;i<2;i++){const s=feet[i].s,c=Math.cos(w+i*PI),c2=Math.cos(w+i*PI-.45),rise=.016*breath*(1-.4*g)+.010*g*Math.cos(2*w),reach=mix(.27,.40,step(1.1,2.6,pace))*Math.min(1,.15+.85*k);   // the left arm goes forward with the right leg: at half a stride
    joints[clav[i]].rotation.set(0,s*g*.05*k*c*.5,s*rise);
    const a=joints[arm[i]],e=joints[fore[i]];a.rotation.set(g*(reach*c+.09)+r*(.035-s*.02+.012*slow*s)-lean*.4,s*(.05*g-.04*r),s*(HANG-rise+g*.025-r*.018)-tilt*.8);
    vk.set(.985*Math.cos(OUT),s*.985*Math.sin(OUT),s*.17);e.quaternion.setFromAxisAngle(vk,-(g*(.03+.07*k+(.10+.15*k)*(.5-.5*c2))+r*(.06+.02*s+.012*breath)));joints[hand[i]].rotation.set(g*.05*c2-r*.03,0,-s*.02);}}
const thigh=['thighL','thighR'],shin=['shinL','shinR'],ankle=['footL','footR'],toes=['toeL','toeR'],clav=['clavL','clavR'],arm=['armL','armR'],fore=['foreL','foreR'],hand=['handL','handR'];
feet.forEach(f=>{f.hx=f.hy=f.hz=0;});update(0,null);
return {group,update,height:1.68,joints,stride};
};
})();
