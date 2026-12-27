/* What you see through the windows: Buyant-Od, Ulaanbaatar, from the eighth floor. South is the forested ridge of Bogd Khan
   mountain behind the Tuul river plain and new housing, east is more city, and straight down is the courtyard.
   const o=Outlook({cx,cz,lite,aniso}); scene.add(o.group); o.paint(day,sunHeight,night,hour) at every change of the hour.
   A small town is laid out in metres around the flat (x east, z south, the eye at 0,0 and EYE above the ground) and painted
   once, on 2D canvases, as seen from that point: on a ring for everything from 30 m out, on a disc for the ground below.
   Each picture is painted three times over, so that the hour can change without painting again:
     A  the colours in flat light, clear where the sky shows;
     B  red: how much air lies in between, green: light from the morning sun, blue: light from the evening sun;
     N  red: lamps and lit windows, green: their hue (from red over warm to white), blue: light from the midday sun.
   A few lines added to MeshBasicMaterial mix them, so paint() only sets some colours.
   o.pictures.textures lists the seven textures (renderer.initTexture(t) hands them over ahead of time); o.built is the time it took in ms. */
(function(){
'use strict';
const TAU=Math.PI*2,DEG=Math.PI/180,EYE=24,R=30,TOP=.4,LOW=-EYE/R;   // the ring shows slopes from LOW to TOP; its foot is the rim of the disc
const clamp=(v,a,b)=>v<a?a:v>b?b:v,mix=(a,b,t)=>a+(b-a)*t,ss=(a,b,v)=>{v=clamp((v-a)/(b-a),0,1);return v*v*(3-2*v);};
let seed=1;const rnd=()=>{seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;},rr=(a,b)=>a+(b-a)*rnd(),pick=a=>a[Math.floor(rnd()*a.length)];

/* ---------- noise ---------- */
const NT=new Float32Array(65536);seed=91;for(let i=0;i<65536;i++)NT[i]=rnd();
function vn(x,y){const X=Math.floor(x),Y=Math.floor(y);let u=x-X,v=y-Y;u=u*u*(3-2*u);v=v*v*(3-2*v);
  const a=X&255,b=(X+1)&255,c=(Y&255)<<8,d=((Y+1)&255)<<8,p=NT[c|a],q=NT[d|a],s=p+(NT[c|b]-p)*u;return s+(q+(NT[d|b]-q)*u-s)*v;}
const fbm=(x,y,n)=>{let s=0,a=.5,t=0;for(let i=0;i<n;i++){s+=a*vn(x,y);t+=a;a*=.5;x=x*2.03+17.3;y=y*2.03+5.1;}return s/t;};

/* ---------- light ---------- */
// the three suns the scene is painted for: about 8:30, noon and 17:30, as the viewer moves its sun
const SM=[.64,.39,.66],SN=[0,.81,.585],SE=[-.76,.3,.58];
const lit3=(x,y,z)=>[Math.max(0,x*SM[0]+y*SM[1]+z*SM[2]),Math.max(0,x*SN[0]+y*SN[1]+z*SN[2]),Math.max(0,x*SE[0]+y*SE[1]+z*SE[2])];
const UP=lit3(0,1,0),air=d=>1-Math.exp(-d/6000);
const css=(c,k,a)=>{k=k===undefined?1:k;return 'rgba('+Math.round(clamp(c[0]*k,0,255))+','+Math.round(clamp(c[1]*k,0,255))+','+Math.round(clamp(c[2]*k,0,255))+','+(a===undefined?1:a)+')';};
const hex=h=>[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)];

// Drawn by the processor, not the graphics card: tens of thousands of small marks are quicker that way, and so is handing over the result.
function canvas(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;c.getContext('2d',{willReadFrequently:true});return c;}
function image(w,h,fn){const c=canvas(w,h),g=c.getContext('2d'),d=g.createImageData(w,h);fn(d.data);g.putImageData(d,0,0);return c;}
function halves(c,n){const a=[c];for(let i=1;i<n&&c.width>3;i++){const s=canvas(Math.max(1,c.width>>1),Math.max(1,c.height>>1));s.getContext('2d').drawImage(c,0,0,s.width,s.height);a.push(s);c=s;}return a;}

/* ---------- where things land on the pictures ---------- */
// Ring: 300 degrees that a south or an east window can show get nearly all the width; the north-west, where there is no
// window, is squeezed into the two ends. Left to right the picture runs as you see it: from the north over east, south, west.
const PX=4096,PY=1024,SQ=48,KD=(PX-2*SQ)/300,KR=KD/DEG,SY=PY/(TOP-LOW);
const X=a=>{a/=DEG;return a>195?SQ-(a-195)*SQ/30:a<-105?PX-SQ+(-105-a)*SQ/30:SQ+(195-a)*KD;};
const angOf=x=>(x<SQ?195+(SQ-x)*30/SQ:x>PX-SQ?-105-(x-PX+SQ)*30/SQ:195-(x-SQ)/KD)*DEG;
const Y=t=>(TOP-t)*SY,home=a=>a<-135*DEG?a+TAU:a;
const DP=2048,DK=DP/(2*R);   // the disc: pixels a metre on the ground

function view(disc,q){
  const w=disc?DP:PX,h=disc?DP:PY,mk=k=>{const c=canvas(w*k,h*k),g=c.getContext('2d');g.scale(k,k);return g;};
  return {disc,w,h,A:mk(q),B:mk(q/2),N:mk(q/2)};}
// a 3D polygon as a path; long edges are bent as the ring bends them
function trace(v,p){const s=new Path2D(),n=p.length;
  if(v.disc){for(let i=0;i<n;i++){const k=DK*EYE/(EYE-Math.min(p[i][1],EYE-2)),x=DP/2+p[i][0]*k,y=DP/2+p[i][2]*k;i?s.lineTo(x,y):s.moveTo(x,y);}s.closePath();return s;}
  let a0=0;
  for(let i=0;i<n;i++){const a=p[i],b=p[(i+1)%n];let a1=Math.atan2(a[0],a[2]);a1=i?a1+Math.round((a0-a1)/TAU)*TAU:home(a1);
    let da=Math.atan2(b[0],b[2])-a1;da-=Math.round(da/TAU)*TAU;const m=Math.min(24,Math.ceil(Math.abs(da)/.05))||1;
    for(let j=0;j<m;j++){const t=j/m,x=a[0]+(b[0]-a[0])*t,y=a[1]+(b[1]-a[1])*t,z=a[2]+(b[2]-a[2])*t;let g=a1;
      if(j){g=Math.atan2(x,z);g+=Math.round((a0-g)/TAU)*TAU;}a0=g;const d=Math.max(.5,Math.sqrt(x*x+z*z));
      i||j?s.lineTo(X(g),Y((y-EYE)/d)):s.moveTo(X(g),Y((y-EYE)/d));}}
  s.closePath();return s;}
const dist=(x,z)=>Math.sqrt(x*x+z*z);
// fills it on the three pictures; l: [morning, noon, evening], none for paint on a surface that is already there
function poly(v,p,col,l,line){const s=trace(v,p);if(col){v.A.fillStyle=col;v.A.fill(s);}if(line){v.A.strokeStyle=col;v.A.lineWidth=line;v.A.stroke(s);}
  if(l){const c=p[0],r=Math.round(255*air(dist(c[0],c[2])));
    v.B.fillStyle='rgb('+r+','+Math.round(l[0]*255)+','+Math.round(l[2]*255)+')';v.B.fill(s);
    v.N.fillStyle='rgb(0,0,'+Math.round(l[1]*255)+')';v.N.fill(s);}}
const flat=(q,y)=>q.map(p=>[p[0],y,p[1]]);
const box2=(x,z,w,d,a)=>{const c=Math.cos(a||0),s=Math.sin(a||0);return [[-w/2,-d/2],[w/2,-d/2],[w/2,d/2],[-w/2,d/2]].map(p=>[x+p[0]*c+p[1]*s,z-p[0]*s+p[1]*c]);};
// a solid from footprint a at height y0 to footprint b at y1 (the same number of corners); draws the sides you see, then the top
function solid(v,a,y0,b,y1,col,top,o){o=o||{};const n=a.length;let mx=0,mz=0;a.forEach(p=>{mx+=p[0]/n;mz+=p[1]/n;});
  for(let i=0;i<n;i++){const j=(i+1)%n,ux=a[j][0]-a[i][0],uz=a[j][1]-a[i][1],wx=b[i][0]-a[i][0],wy=y1-y0,wz=b[i][1]-a[i][1];
    let nx=-uz*wy,ny=uz*wx-ux*wz,nz=ux*wy;const l=Math.sqrt(nx*nx+ny*ny+nz*nz)||1,f=(nx*(a[i][0]-mx)+nz*(a[i][1]-mz)<0?-1:1)/l;nx*=f;ny*=f;nz*=f;
    if(nx*-a[i][0]+ny*(EYE-y0)+nz*-a[i][1]<=0)continue;
    poly(v,[[a[i][0],y0,a[i][1]],[a[j][0],y0,a[j][1]],[b[j][0],y1,b[j][1]],[b[i][0],y1,b[i][1]]],o.light?null:css(col,.84+.16*ny+(o.vary?.05*o.vary*nx:0)),o.dull?null:lit3(nx,ny,nz),o.line);}
  if(top&&y1<EYE)poly(v,flat(b,y1),css(top),o.dull?null:UP,o.line);}

/* ---------- the shader that mixes the pictures ---------- */
const AIR=`
uniform vec3 uHor,uHorS,uSunD,uEye;varying vec3 vP;
vec3 airCol(vec3 d){float c=.5+.5*dot(normalize(vec3(d.x,1e-4,d.z)),normalize(vec3(uSunD.x,0.,uSunD.z)));return mix(uHor,uHorS,c*c*c);}
`;
const GRAIN=`
float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float grain(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);}`;
const SKY=`
vec3 d=normalize(vP);float e=max(d.y,0.);
vec3 c=mix(airCol(d),uMid,smoothstep(0.,.3,e));c=mix(c,uZen,smoothstep(.12,.85,e));
float g=max(dot(d,uSunD),0.);c+=uGlow*(pow(g,6.)*.22+pow(g,40.)*.4+pow(g,700.)*2.);
float az=atan(d.x,d.z);az+=az<-2.3561945?6.2831853:0.;   // the seam is north-west, as on the ring
vec4 k=texture2D(map,vec2((3.9269908-az)/6.2831853,1.-pow(asin(clamp(d.y,0.,1.))/1.309,.6)));
vec3 cl=mix(uCloudS,uCloudL,k.g)+uGlow*pow(g,10.)*.5;
c=mix(c,cl,k.r*uCloud*smoothstep(0.,.05,e));
diffuseColor=vec4(c,1.);`;
const LAND=`
#ifdef SOFT
vec4 a=texture2D(map,vUv)*.4+(texture2D(map,vUv+uPx)+texture2D(map,vUv-uPx)+texture2D(map,vUv+vec2(uPx.x,-uPx.y))+texture2D(map,vUv+vec2(-uPx.x,uPx.y)))*.15;
#else
vec4 a=texture2D(map,vUv);
#endif
vec3 c=pow(a.rgb/max(a.a,.004),vec3(2.2));   // the canvas holds colour times alpha
vec2 w=vUv/uPx;c*=.9+.12*grain(w*.45)+.08*grain(w*.17+9.);   // a fine grain, so flat paint does not look flat
#ifdef SOFT
vec2 e=uPx*uSoft,g=vec2(e.x,-e.y);
vec3 b=texture2D(tB,vUv).rgb*.28+(texture2D(tB,vUv+e).rgb+texture2D(tB,vUv-e).rgb+texture2D(tB,vUv+g).rgb+texture2D(tB,vUv-g).rgb)*.18;
vec3 n=texture2D(tN,vUv).rgb;n.b=n.b*.28+(texture2D(tN,vUv+e).b+texture2D(tN,vUv-e).b+texture2D(tN,vUv+g).b+texture2D(tN,vUv-g).b)*.18;
#else
vec3 b=texture2D(tB,vUv).rgb,n=texture2D(tN,vUv).rgb;
#endif
vec3 l=c*(uAmb+uSun*(b.g*uWhen.x+n.b*uWhen.y+b.b*uWhen.z));
// lamps: a faint one lights the surface it falls on, a strong one shines itself; the brightest come on first
float f=max(0.,n.r-(1.-uNight)*.75)*uNight,h=clamp(n.g/max(n.r,.02),0.,1.);
vec3 q=h<.5?mix(vec3(1.,.07,.03),vec3(1.,.6,.24),h*2.):mix(vec3(1.,.6,.24),vec3(.8,.92,1.),h*2.-1.);
l+=q*(c*f*1.5+f*f*f*1.15);
float t=pow(1.-b.r,uHaze);
l=mix(mix(uHor,airCol(vP),.65)*uAir,l,t);
diffuseColor=vec4(l,a.a);`;

window.Outlook=function(o){
  o=o||{};const lite=!!o.lite,Q=lite?.5:1,group=new THREE.Group(),t0=performance.now();
  const ring=view(false,Q),disc=view(true,Q),both=[ring,disc];
  /* ---------- the land ---------- */
  // height of the land in metres above the plain: spurs run north from a crest about 5 km south, low bare hills stand all round
  const height=(x,z,r)=>{let h=0;const u=(z+vn(x/2300+3,z/3000)*1500-750-1950)/3500;
    if(u>0){const k=Math.min(u,1.25),q=vn(x/820+7+vn(x/700,z/900)*.8,z/3000),sp=1-Math.abs(2*q-1),s2=1-Math.abs(2*vn(x/310+2,z/800)-1);
      h=ss(0,1.05,k)*(370+430*vn(x/2700+9,1.4))+Math.sqrt(k)*(1.25-k)*(290*sp*sp+140*s2)+(vn(x/170,z/170)+.5*vn(x/70,z/70)-.75)*70*Math.min(1,k*4);}
    if(r>6000)h=Math.max(h,ss(6000,12000,r)*(170+430*vn(x/3600+4,z/3600+8)+110*vn(x/900,z/900)));
    return h;};
  const PINE=[34,52,44],LARCH=[80,92,50],STEPPE=[160,151,108],MEADOW=[112,118,72],ROCK=[134,126,116];
  // walked outwards from the eye, one ring of points at a time; whatever rises above what is already there gets painted
  {const T1=.22,T0=-.05,nc=768*Q,sub=3,w=nc*sub,h=Math.round((T1-T0)*SY*Q),A=new ImageData(w,h),B=new ImageData(w,h),N=new ImageData(w,h),a=A.data,b=B.data,n=N.data;
   const sn=new Float32Array(nc+1),cs=new Float32Array(nc+1),top=new Float32Array(w).fill(h);let was=new Float32Array(nc+1),now=new Float32Array(nc+1);const q=new Float32Array(9);
   for(let i=0;i<=nc;i++){const g=angOf(i*PX/nc);sn[i]=Math.sin(g);cs[i]=Math.cos(g);}
   const da=4096/nc/KR,step=1.019;let first=true;
   for(let r=1150;r<15500;r*=step){const ar=Math.round(255*air(r)),dr=r*(1-1/step);for(let i=0;i<=nc;i++)now[i]=height(sn[i]*r,cs[i]*r,r);
    if(first){first=false;const t=was;was=now;now=t;continue;}
    const yOf=H=>(T1-(H-EYE)/r)*SY*Q;
    for(let i=0;i<nc;i++){const y0=yOf(now[i]),y1=yOf(now[i+1]);if(Math.min(y0,y1)>=Math.max(top[i*sub],top[i*sub+1],top[i*sub+2])-.02)continue;
      const H=now[i],x=sn[i]*r,z=cs[i]*r,gr=(H-was[i])/dr,gt=(now[i+1]-now[i>0?i-1:0])/(r*da*2),dx=gr*sn[i]-gt*cs[i],dz=gr*cs[i]+gt*sn[i],l=1/Math.sqrt(dx*dx+dz*dz+1),lt=lit3(-dx*l,l,-dz*l);
      // forest keeps to the shaded north slopes; crests, sunny sides and the foot are steppe
      const p=vn(x/480,z/480),p2=vn(x/110,z/140);
      const f=ss(.24,.42,.2+dz*1.25-Math.abs(dx)*.42+(p-.5)*.72+(p2-.5)*.4+ss(50,270,H)*.42)*ss(1500,3000,z),la=ss(.48,.76,vn(x/700+5,z/400+2)*.7+p2*.4),far=ss(200,10,H)*(1-f)*.7,ro=ss(.76,.88,p2*.8+ss(400,800,H)*.24)*.6,occ=.76+.42*ss(.55,1,l)*(.7+.5*p2);
      for(let c=0;c<3;c++){q[c]=mix(mix(STEPPE[c],MEADOW[c],far),ROCK[c],ro)*occ;q[c+3]=PINE[c]*occ;q[c+6]=mix(PINE[c],LARCH[c],la)*occ;}
      const l0=255*lt[0]*(1-.2*f),l1=255*lt[1]*(1-.2*f),l2=255*lt[2]*(1-.2*f);
      for(let e=0;e<sub;e++){const c0=i*sub+e,yf=y0+(y1-y0)*(e+.5)/sub,hi=Math.min(h,Math.ceil(top[c0])),lo=Math.max(0,Math.floor(yf));if(yf>=top[c0]-.02)continue;
        for(let y=lo;y<hi;y++){const j=(y*w+c0)*4,s=rnd(),sf=f*(s<.08?.35:1),tr=(.62+.66*s)*sf,st=(.93+.14*s)*(1-sf),m=s>.45?6:3,k=.75+.45*s;   // each mark is a tree or two
          a[j]=q[0]*st+q[m]*tr;a[j+1]=q[1]*st+q[m+1]*tr;a[j+2]=q[2]*st+q[m+2]*tr;a[j+3]=255;b[j]=ar;b[j+1]=l0*k;b[j+2]=l2*k;b[j+3]=255;n[j+2]=l1*k;n[j+3]=255;}
        top[c0]=yf;}}
    const t=was;was=now;now=t;}
   // the crest ends part way through a pixel
   for(let i=0;i<w;i++){const y=Math.floor(top[i]);if(y>=0&&y<h)a[(y*w+i)*4+3]=255*(1-(top[i]-y));}
   const put=(g,d)=>{const c=canvas(w,h);c.getContext('2d').putImageData(d,0,0);g.drawImage(c,0,Y(T1),PX,(T1-T0)*SY);};
   ring.B.fillStyle='rgb(200,70,60)';ring.B.fillRect(0,0,PX,PY);ring.N.fillStyle='rgb(0,0,60)';ring.N.fillRect(0,0,PX,PY);
   put(ring.A,A);put(ring.B,B);put(ring.N,N);}

  /* ---------- the plain and the town's own ground ---------- */
  const riverZ=x=>690+120*Math.sin(x/430+1.1)+55*Math.sin(x/150+.4),TOWN=430;
  const LAWN=[103,112,72],DRY=[146,138,98],BARE=[150,142,128];let cr=0,cg=0,cb=0;
  function soil(x,z){const a=vn(x/34,z/34),b=vn(x/8+9,z/8),c=vn(x/150,z/110+3);
    let d=ss(.35,.75,a*.6+b*.4),e=ss(.62,.8,vn(x/21+40,z/19)*.7+b*.3)*.8;const v=ss(TOWN-40,TOWN+60,z);
    if(v>0){d=mix(d,ss(.4,.75,c)*.75,v);e*=1-v;e=Math.max(e,v*ss(70,20,Math.abs(z-riverZ(x)))*.8);}
    const k=.88+.24*b;cr=mix(mix(LAWN[0],DRY[0],d),BARE[0],e)*k;cg=mix(mix(LAWN[1],DRY[1],d),BARE[1],e)*k;cb=mix(mix(LAWN[2],DRY[2],d),BARE[2],e)*k;}
  {const T0=-.032,y0=Y(T0),w=704*Q,h=Math.round((PY-y0)/2.6*Q),im=new ImageData(w,h),bm=new ImageData(1,h),d=im.data,b=bm.data;
   const ang=[];for(let i=0;i<w;i++){const g=angOf((i+.5)*PX/w);ang.push(Math.sin(g),Math.cos(g));}
   for(let y=0;y<h;y++){const r=EYE/-(TOP-(y0+(y+.5)*(PY-y0)/h)/SY);
     b[y*4]=255*air(r);b[y*4+1]=255*UP[0];b[y*4+2]=255*UP[2];b[y*4+3]=255;
     for(let i=0;i<w;i++){soil(ang[i*2]*r,ang[i*2+1]*r);const j=(y*w+i)*4;d[j]=cr;d[j+1]=cg;d[j+2]=cb;d[j+3]=255;}}
   const c=canvas(w,h);c.getContext('2d').putImageData(im,0,0);ring.A.drawImage(c,0,y0,PX,PY-y0);
   const c2=canvas(1,h);c2.getContext('2d').putImageData(bm,0,0);ring.B.drawImage(c2,0,y0,PX,PY-y0);
   ring.N.fillStyle='rgb(0,0,'+Math.round(255*UP[1])+')';ring.N.fillRect(0,y0,PX,PY-y0);
   const s=320*Q,m=2*R/s;disc.A.drawImage(image(s,s,q=>{for(let y=0;y<s;y++)for(let i=0;i<s;i++){const x=(i+.5)*m-R,z=(y+.5)*m-R;soil(x,z);
     const k=.88+.14*vn(x*2.6,z*2.6)+.1*rnd(),j=(y*s+i)*4;q[j]=cr*k;q[j+1]=cg*k;q[j+2]=cb*k;q[j+3]=255;}}),0,0,DP,DP);
   disc.B.fillStyle='rgb(1,'+Math.round(255*UP[0])+','+Math.round(255*UP[2])+')';disc.B.fillRect(0,0,DP,DP);
   disc.N.fillStyle='rgb(0,0,'+Math.round(255*UP[1])+')';disc.N.fillRect(0,0,DP,DP);}

  // a straight band on the ground, cut into pieces short enough to bend with the ring
  function strip(x0,z0,x1,z1,w,col){const L=dist(x1-x0,z1-z0),ux=(x1-x0)/L,uz=(z1-z0)/L,nx=-uz*w/2,nz=ux*w/2;
    for(let s=0;s<L;){const d=dist(x0+ux*s,z0+uz*s),e=Math.min(L,s+Math.max(7,d*.5)),f=Math.min(L,e+.15),d1=dist(x0+ux*f,z0+uz*f),q=[[x0+ux*s-nx,z0+uz*s-nz],[x0+ux*f-nx,z0+uz*f-nz],[x0+ux*f+nx,z0+uz*f+nz],[x0+ux*s+nx,z0+uz*s+nz]];
      if(Math.min(d,d1)<48)poly(disc,flat(q,0),col);if(Math.max(d,d1)>24)poly(ring,flat(q,0),col);s=e;}}
  function patch(q,col){both.forEach(v=>{const d=Math.min.apply(0,q.map(p=>dist(p[0],p[1])));if(!v.disc||d<44)poly(v,flat(q,0),col);});}
  function blob(x,z,r,col,s){const q=[];for(let i=0;i<54;i++){const a=i/54*TAU,k=r*(.76+.48*vn(3+Math.cos(a)*1.3+(s||0),7+Math.sin(a)*1.3));q.push([x+Math.cos(a)*k,z+Math.sin(a)*k]);}patch(q,col);}
  // the Tuul between its gravel banks: far off it is only a few bright slivers
  [[74,'rgba(158,150,130,.8)'],[40,'#a9b8c0']].forEach(k=>{for(let x=-1500;x<1900;x+=26){const z=riverZ(x),z2=riverZ(x+27),w=k[0]*(.35+.4*vn(x/90,2));poly(ring,flat([[x,z-w],[x+27,z2-w],[x+27,z2+w],[x,z+w]],0),k[1]);}});
  const ASPH='#75767a',PAVE='#b3aa9c',KERB='#c6c1b6',MARK='rgba(226,222,210,.75)';
  // streets, wide first
  const ROADS=[[-900,58,1500,58,15],[66,-900,66,TOWN,14],[-900,215,1500,215,12],[260,-900,260,TOWN,12],[-160,31,-160,TOWN,11],[540,-900,540,TOWN,12],[-400,-140,1500,-140,12],[-700,392,1400,392,11],[900,-900,900,TOWN,12]];
  ROADS.forEach(r=>strip(r[0],r[1],r[2],r[3],r[4]+7.4,PAVE));
  ROADS.forEach(r=>strip(r[0],r[1],r[2],r[3],r[4]+.7,KERB));ROADS.forEach(r=>strip(r[0],r[1],r[2],r[3],r[4],ASPH));
  strip(-900,1650,2500,1650,14,'rgba(140,138,132,.8)');
  [[-158,31,62,31,6.4],[13,-138,13,31,6.2],[13,29,13,54,6.2]].forEach(r=>strip(r[0],r[1],r[2],r[3],r[4]+.7,KERB));
  [[-158,31,62,31,6.4],[13,-138,13,31,6.2],[13,29,13,54,6.2]].forEach(r=>strip(r[0],r[1],r[2],r[3],r[4],ASPH));
  strip(-64,37.2,9,37.2,5.6,'#7d7d80');strip(17,37.2,60,37.2,5.6,'#7d7d80');strip(19.2,-70,19.2,27,5.8,'#7d7d80');
  for(let x=-64;x<9;x+=2.7)strip(x,34.8,x,39.8,.13,MARK);for(let x=17;x<60;x+=2.7)strip(x,34.8,x,39.8,.13,MARK);for(let z=-70;z<27;z+=2.7)strip(16.8,z,21.8,z,.13,MARK);
  for(let x=-240;x<260;x+=9)if(Math.abs(x-66)>13){strip(x,54.4,x+4,54.4,.18,MARK);strip(x,61.6,x+4,61.6,.18,MARK);}
  strip(-300,57.85,57,57.85,.2,MARK);strip(-300,58.3,57,58.3,.2,MARK);for(let z=-200;z<200;z+=9)if(Math.abs(z-58)>13)strip(66,z,66,z+4,.18,MARK);
  for(let i=0;i<8;i++){strip(-9.5+i*1.1,51,-9.5+i*1.1,65,.55,'rgba(232,228,216,.8)');strip(59.5,37+i*1.1,72.5,37+i*1.1,.55,'rgba(232,228,216,.8)');}
  // the courtyard: a paved walk along the house, a winding path, the playground
  strip(-150,8.6,8.6,8.6,2.4,PAVE);strip(8.4,-130,8.4,28,2.2,PAVE);strip(-154,27.2,9.4,27.2,1.6,PAVE);strip(-64,8.6,-64,27.2,2,PAVE);
  {const q=[];for(let i=0;i<=40;i++)q.push([-19.4+3*Math.sin(i*.16),9+i*.45]);for(let i=40;i>=0;i--)q.push([-17.6+3*Math.sin(i*.16),9+i*.45]);patch(q,'#a89f90');}
  const PG=[-6.5,18.2];blob(PG[0],PG[1],7.8,'#a9a08e',3);blob(PG[0],PG[1],7.1,'#94695a',3);blob(PG[0]-1.6,PG[1]+.8,4.2,'#74868a',8);blob(PG[0]+3.4,PG[1]-2.2,2.2,'#ad9566',5);
  patch(box2(3.4,20.6,3.4,3.4,.2),'#b7a27a');patch(box2(3.4,20.6,2.9,2.9,.2),'#b9a988');
  patch(box2(30,8,11,20,0),'#6d7f77');patch(box2(30,8,10.4,19.4,0),'#866a5e');patch(box2(30,8,.14,19,0),MARK);   // a ball court on the east side

  /* ---------- façades ---------- */
  // bays: W a window, D a wide window, L a glazed loggia, O an open balcony, S the stairs, X blank wall, G a glass front
  const BAY={W:3.2,D:3.8,L:3.7,O:3.7,S:2.8,X:3,G:3};
  // a few ready-made shades of glass: making a colour for each pane would take longer than painting it
  const SHADES=[.7,.8,.9,.98,1.06,1.15,1.25],GLASS=SHADES.map(k=>[css([92,106,118],k),css([140,156,168],k,.55),css([196,188,174],k*.8,.75)]);
  function facade(bays,wall,acc,base,o2){o2=o2||{};const q=12*Q,FL=o2.fl||16,wm=bays.split('').reduce((s,b)=>s+BAY[b],0),c=canvas(Math.round(wm*q),FL*3*q),g=c.getContext('2d'),e=canvas(Math.round(wm*q/2),FL*1.5*q),l=e.getContext('2d');
    g.scale(q,q);l.scale(q/2,q/2);const H=FL*3,W=hex(wall),C=hex(acc),F=css(hex(o2.frame||'#dcd9d2'));g.fillStyle=wall;g.fillRect(0,0,wm,H);
    const on=(x,y,w,h,k)=>{const h2=rnd()<.8?rr(.44,.6):rr(.75,1),v=k*rr(.42,1);l.fillStyle='rgb('+Math.round(v*255)+','+Math.round(v*h2*255)+',0)';l.fillRect(x,y,w,h);};
    // a pane shows sky near its top, dark rooms and pale curtains below
    const pane=(x,y,w,h,lit)=>{const k=pick(GLASS);g.fillStyle=k[0];g.fillRect(x,y,w,h);g.fillStyle=k[1];g.fillRect(x,y,w,h*rr(.2,.5));
      if(rnd()<.45){g.fillStyle=pick(GLASS)[2];const s=rr(.25,.6)*w;g.fillRect(rnd()<.5?x:x+w-s,y,s,h);}if(lit)on(x,y,w,h,lit);};
    let x=0;
    bays.split('').forEach(b=>{const w=BAY[b],light=b==='L'||b==='O';
      if(light||b==='S'){g.fillStyle=css(C,b==='S'?.96:1);g.fillRect(x+(light?.12:.3),0,w-(light?.24:.6),H);}
      for(let i=0;i<FL;i++){const y=H-(i+1)*3,lit=rnd()<.4?1:0;
        if(i===0&&!o2.plain){g.fillStyle=base;g.fillRect(x,y,w,3);if(b!=='X'){pane(x+.35,y+.5,w-.7,2.1,rnd()<.5?.8:0);g.fillStyle=F;g.fillRect(x+w/2-.05,y+.5,.1,2.1);}g.fillStyle='rgba(30,28,30,.3)';g.fillRect(x,y,w,.22);continue;}
        if(b==='W'||b==='D'){const a=b==='W'?1.45:2.3,u=x+(w-a)/2,t=y+.72;g.fillStyle='rgba(40,36,36,.28)';g.fillRect(u-.08,t-.12,a+.16,.14);g.fillStyle=F;g.fillRect(u,t,a,1.5);
          const n=b==='W'?2:3,pw=(a-.12)/n;for(let j=0;j<n;j++)pane(u+.06+j*pw+.04,t+.08,pw-.08,1.32,lit&&.85);
          g.fillStyle='rgba(235,232,224,.7)';g.fillRect(u-.08,t+1.5,a+.16,.08);g.fillStyle='rgba(60,54,50,.14)';g.fillRect(u,t+1.58,a,.5);
          if(rnd()<.13){g.fillStyle='#c4c2bc';g.fillRect(u+a+.08,t+.75,.62,.48);g.fillStyle='rgba(40,40,44,.45)';g.fillRect(u+a+.16,t+.85,.34,.3);}}
        else if(b==='L'){const u=x+.3,a=w-.6;g.fillStyle='rgba(30,28,32,.32)';g.fillRect(u,y+.14,a,.2);g.fillStyle=F;g.fillRect(u,y+.3,a,1.55);
          for(let j=0;j<4;j++)pane(u+.05+j*a/4,y+.36,a/4-.1,1.42,lit&&(j%2?.7:.45));g.fillStyle=css(W,.93);g.fillRect(u,y+1.88,a,1.02);g.fillStyle='rgba(50,46,46,.2)';g.fillRect(u,y+2.8,a,.14);}
        else if(b==='O'){const u=x+.3,a=w-.6;g.fillStyle=css([84,78,76],rr(.85,1.2));g.fillRect(u,y+.12,a,1.9);pane(u+.4,y+.5,1.1,1.5,lit&&.8);pane(u+1.7,y+.5,.8,1.5,0);
          g.fillStyle=css(W,rr(.86,.98));g.fillRect(u-.05,y+1.95,a+.1,.98);if(rnd()<.4){g.fillStyle=css(pick([[170,150,130],[130,140,150],[190,186,176]]),1,.8);g.fillRect(u+.2,y+1.1,rr(.6,1.8),.84);}}
        else if(b==='S'){pane(x+w/2-.5,y+1.9,1,1.6,rnd()<.75?.5:0);g.fillStyle=F;g.fillRect(x+w/2-.03,y+1.9,.06,1.6);}
        else if(b==='G'){pane(x+.06,y+.08,w/2-.1,2.1,lit&&.6);pane(x+w/2+.04,y+.08,w/2-.1,2.1,lit&&.6);g.fillStyle=css(C,rr(.85,1.05));g.fillRect(x,y+2.25,w,.7);}
      }
      x+=w;});
    // rain marks and joints, the ground's own shade at the foot
    for(let i=0;i<FL;i++){g.fillStyle='rgba(40,36,34,.07)';g.fillRect(0,i*3,wm,.09);}
    for(let i=0;i<60;i++){g.fillStyle='rgba(54,48,44,'+rr(.015,.05)+')';g.fillRect(rr(0,wm),rr(0,H*.8),rr(.1,1.6),rr(2,14));}
    const f=g.createLinearGradient(0,H-9,0,H);f.addColorStop(0,'rgba(40,38,40,0)');f.addColorStop(1,'rgba(40,38,40,.3)');g.fillStyle=f;g.fillRect(0,H-9,wm,9);
    const px=c=>{const d=c.getContext('2d').getImageData(0,0,c.width,c.height);return {w:c.width,h:c.height,d:d.data};};
    return {a:halves(c,4).map(px),n:halves(e,3).map(px),q,W:wm,H,wall:W,acc:C};}
  seed=4243;
  const STYLES=[['WLWDSWLWW','#d9d5cb','#a0786a','#857c76'],['DLWSWLDW','#cdb999','#8f735c','#6f655e'],['LWWLSLWWL','#c9ccce','#b9935a','#77787c'],['WDWSWDW','#96705f','#d5cdbf','#6e625c',{frame:'#e4dfd4'}],
    ['WOWOSOWOW','#cfc8b8','#bdb4a2','#a39a8a'],['DLDSDLD','#dcdcd8','#5f666e','#50555b',{frame:'#5d6266'}],['GGGGGGGG','#94999c','#747c82','#5a6066',{frame:'#8d959c'}],['LLWSWLL','#d6c9ae','#b58a5c','#8a7c6c'],['WWDWWDW','#cdb888','#b89a68','#978468',{plain:1}]]
    .map(s=>{const f=facade(s[0],s[1],s[2],s[3],s[4]);f.end=facade(s[0][0]==='G'?'GGGGG':'XWXW',s[1],s[2],s[3],s[4]);return f;});
  // One wall. Vertical lines stay vertical on the ring, so each column of the picture is a scaled column of the façade.
  function wallOn(v,ax,az,bx,bz,fl,f,off){const vx=bx-ax,vz=bz-az,L=dist(vx,vz);let a0=home(Math.atan2(ax,az)),a1=Math.atan2(bx,bz);a1+=Math.round((a0-a1)/TAU)*TAU;
    let x0=X(a0),x1=X(a1);if(x0>x1){const t=x0;x0=x1;x1=t;}x0=Math.max(0,x0);x1=Math.min(PX,x1);if(x1-x0<.1)return;
    const near=Math.min(dist(ax,az),dist(bx,bz)),h=fl*3,yt=Math.min(Y((h-EYE)/dist(ax,az)),Y((h-EYE)/dist(bx,bz)),Y((h-EYE)/near)),yb=Math.min(PY,Y(-EYE/near)+1);
    const put=(g,m,q,k)=>{const f0=m[Math.min(m.length-1,Math.max(0,Math.round(Math.log2(q/(KR/near*k)))))],qq=q*f0.w/m[0].w,X0=Math.floor(x0*k),Y0=Math.floor(yt*k),w=Math.ceil(x1*k)-X0,H=Math.ceil(yb*k)-Y0;if(w<1||H<1)return;
      const im=new ImageData(w,H),o=im.data,t=f0.d,tw=f0.w,th=f0.h,base=th-h*qq;
      for(let i=0;i<w;i++){const l=Math.max(x0*k,X0+i),e=Math.min(x1*k,X0+i+1),g1=angOf((l+e)/2/k),sn=Math.sin(g1),cs=Math.cos(g1),s=clamp(-(ax*cs-az*sn)/(vx*cs-vz*sn),0,1),d=(ax+vx*s)*sn+(az+vz*s)*cs;
        const y0=Y((h-EYE)/d)*k-Y0,y1=Y(-EYE/d)*k-Y0,u=((s*L+off)%f.W)*qq-.5,c0=Math.max(0,Math.floor(u)),c1=Math.min(tw-1,c0+1),fu=clamp(u-c0,0,1),dv=h*qq/(y1-y0),cov=255*(e-l);
        for(let y=Math.max(0,Math.floor(y0)),n=Math.min(H,Math.ceil(y1));y<n;y++){const p=base+(y+.5-y0)*dv-.5,r0=clamp(Math.floor(p),0,th-1),r1=Math.min(th-1,r0+1),fv=clamp(p-r0,0,1),j=(y*w+i)*4,A0=(r0*tw+c0)*4,A1=(r0*tw+c1)*4,B0=(r1*tw+c0)*4,B1=(r1*tw+c1)*4;
          for(let c=0;c<3;c++){const a=t[A0+c]+(t[A1+c]-t[A0+c])*fu,b=t[B0+c]+(t[B1+c]-t[B0+c])*fu;o[j+c]=a+(b-a)*fv;}
          o[j+3]=y<y0?cov*(y+1-y0):cov;}}
      const c=canvas(w,H);c.getContext('2d').putImageData(im,0,0);g.drawImage(c,X0/k,Y0/k,w/k,H/k);};
    put(v.A,f.a,f.q,Q);if(near<1400){v.N.globalCompositeOperation='lighter';put(v.N,f.n,f.q/2,Q/2);v.N.globalCompositeOperation='source-over';}}

  /* ---------- the town plan ---------- */
  seed=77;
  const things=[],keep=[];   // everything that stands up, and the places trees keep clear of
  const nearest=q=>{let m=1e9;for(let i=0;i<q.length;i++){const a=q[i],b=q[(i+1)%q.length],x=b[0]-a[0],z=b[1]-a[1],t=clamp(-(a[0]*x+a[1]*z)/(x*x+z*z),0,1);m=Math.min(m,dist(a[0]+x*t,a[1]+z*t));}return m;};
  const blocks=[];
  const block=(x,z,w,d,a,fl,st,o2)=>{const q=box2(x,z,w,d,a);blocks.push(Object.assign({x,z,w,d,a,fl,f:STYLES[st],q,h:fl*3,r:nearest(q),off:rr(0,20)},o2));};
  block(-14,90,40,13,0,2,8,{roof:'#8d8a86'});block(-3,101,18,14,0,2,8,{roof:'#94908a'});
  block(48,95,34,15,0,10,0);block(-82,97,42,15,.1,12,1);block(-136,152,15,44,0,9,2);block(98,152,21,21,.1,16,5);block(-48,186,38,14,.05,10,7);
  block(-52,262,20,20,.2,16,0);block(150,96,16,42,0,9,3);block(50,285,44,15,0,12,2);
  block(104,-34,15,46,0,9,4);block(106,30,15,38,0,12,0);block(50,-74,38,15,0,9,2);block(158,-8,22,22,.16,17,5);block(112,-108,44,15,.05,12,7);block(196,-66,16,50,0,10,1);block(170,40,14,30,0,5,3,{roof:'#8a8580'});
  block(30,-42,9,5,0,1,8,{roof:'#8f8c88'});
  for(let gx=-840;gx<1900;gx+=74)for(let gz=-880;gz<TOWN-30;gz+=60){const x=gx+rr(-13,13),z=gz+rr(-11,11),d=dist(x,z);
    if(d<205||x<-330&&z<-60||z<-90&&x<40||rnd()<.2||ROADS.some(r=>r[0]===r[2]?Math.abs(x-r[0])<34:Math.abs(z-r[1])<30))continue;
    const tw=rnd()<.2,ew=rnd()<.55,L=rr(30,50),q=rnd();
    block(x,z,tw?rr(19,24):ew?L:15,tw?21:ew?15:L,rr(-.05,.05)+(rnd()<.15?.35:0),tw?Math.floor(rr(14,17)):q<.16?5:q<.5?9:q<.8?10:12,tw?pick([0,5,2,5]):pick([0,1,2,3,4,4,5,7]));}
  // the centre, five kilometres off to the north-east
  for(let i=0;i<46;i++){const a=rr(104,150)*DEG,d=rr(2600,5200);block(Math.sin(a)*d,Math.cos(a)*d,rr(24,46),rr(24,40),rr(0,.6),16,pick([6,5,6,2]),{h:rr(40,118)*(rnd()<.15?1.3:1),far:1});}
  // a block hidden behind nearer ones is not worth painting: walk outwards and remember how high the roofs already reach
  {const occ=new Float32Array(512).fill(-9);blocks.sort((a,b)=>a.r-b.r);
   for(const b of blocks){let lo=1e9,hi=-1e9;const a0=home(Math.atan2(b.x,b.z));b.q.forEach(p=>{let a=Math.atan2(p[0],p[1]);a+=Math.round((a0-a)/TAU)*TAU;const x=X(a);lo=Math.min(lo,x);hi=Math.max(hi,x);});
     const t=(b.h+3-EYE)/b.r;b.hidden=true;for(let i=Math.max(0,Math.floor(lo/8));i<=Math.min(511,hi/8);i++)if(t>occ[i]){b.hidden=false;break;}
     const t2=(b.h-EYE)/(b.r+b.d);for(let i=Math.max(0,Math.ceil(lo/8));i<Math.min(511,Math.floor(hi/8));i++)occ[i]=Math.max(occ[i],t2);}}
  // the same for trees, cars and lamps behind the nearest blocks
  const front=blocks.filter(b=>b.r<330&&!b.hidden&&b.fl>4).map(b=>{const g=home(Math.atan2(b.x,b.z));let lo=9,hi=-9,d=0;b.q.forEach(p=>{let a=Math.atan2(p[0],p[1]);a+=Math.round((g-a)/TAU)*TAU;lo=Math.min(lo,a);hi=Math.max(hi,a);d=Math.max(d,dist(p[0],p[1]));});return [lo,hi,d,(b.h-EYE)/d];});
  const hiddenAt=(x,z,h)=>{const d=dist(x,z),a=home(Math.atan2(x,z)),t=(h-EYE)/d,m=6/d;return front.some(b=>d>b[2]&&t<b[3]&&a-m>b[0]&&a+m<b[1]);};
  const near=(x,z,m)=>keep.some(k=>Math.abs(x-k[0])<k[2]+m&&Math.abs(z-k[1])<k[3]+m);
  blocks.forEach(b=>{const c=Math.abs(Math.cos(b.a)),s=Math.abs(Math.sin(b.a));keep.push([b.x,b.z,(b.w*c+b.d*s)/2,(b.w*s+b.d*c)/2]);if(!b.hidden)things.push({r:b.r,b});});
  ROADS.forEach(r=>keep.push([(r[0]+r[2])/2,(r[1]+r[3])/2,Math.max(r[4]/2,Math.abs(r[2]-r[0])/2),Math.max(r[4]/2,Math.abs(r[3]-r[1])/2)]));
  keep.push([-44,31,108,4],[13,-54,3.6,90],[13,42,4.6,14],[-27,37,37,3.4],[38,37,22,3.4],[19,-21,3.4,50],[-6.5,18.2,7.5,7],[3.4,20.6,2.2,2.2],[30,8,6,11],[-30,0,36,10.2],[-60,27.2,95,1],[8.4,-20,1.5,110],[-100,8.6,60,1.6]);

  /* ---------- cast shadows, on the ground only ---------- */
  function hull(p){p=p.slice().sort((a,b)=>a[0]-b[0]||a[1]-b[1]);const half=q=>{const s=[];q.forEach(c=>{while(s.length>1){const a=s[s.length-2],b=s[s.length-1];if((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])>0)break;s.pop();}s.push(c);});s.pop();return s;};return half(p).concat(half(p.reverse()));}
  const CAST=[['B','rgb(255,70,255)',-SM[0]/SM[1]*.8,-SM[2]/SM[1]*.8],['B','rgb(255,255,60)',-SE[0]/SE[1]*.62,-SE[2]/SE[1]*.62],['N','rgb(255,255,80)',0,-SN[2]/SN[1]]];
  function shade(q,h,v){CAST.forEach(c=>{const g=v[c[0]];g.globalCompositeOperation='multiply';g.fillStyle=c[1];g.fill(trace(v,flat(hull(q.concat(q.map(p=>[p[0]+c[2]*h,p[1]+c[3]*h]))),0)));g.globalCompositeOperation='source-over';});}
  // blocks stand on paving, with a darker edge where they meet it
  blocks.forEach(b=>{if(b.r>1500)return;if(b.r>60)poly(ring,flat(box2(b.x,b.z,b.w+15,b.d+17,b.a),0),b.r<200?'#99958b':'rgba(140,137,130,.8)');});
  blocks.forEach(b=>{if(b.r>900||b.far)return;shade(b.q,Math.min(b.h,34),ring);[3.4,1.6].forEach(m=>poly(ring,flat(box2(b.x,b.z,b.w+m,b.d+m,b.a),0),'rgba(36,36,44,.22)'));});

  /* ---------- trees ---------- */
  // A crown is a heap of round lumps broken up by noise. Its colours are one sprite; how the three suns fall on it depends on
  // which way you look, so those sprites are made when first needed, for four directions and a few distances.
  seed=515;
  const KINDS=[],crown=(asp,cols,lumps,wild)=>{const w=Math.round(128*Math.min(1,Math.max(asp,.6))*Math.max(.5,Q)),h=Math.round(w/asp),nx=new Float32Array(w*h),ny=new Float32Array(w*h),al=new Float32Array(w*h),sh=rr(0,90);
    const c=image(w,h,d=>{for(let y=0;y<h;y++)for(let x=0;x<w;x++){const u=((x+.5)/w-.5)*2.24,v=((y+.5)/h-.5)*2.24,n1=vn(x*.62*128/w+sh,y*.62*128/w),n2=vn(x*.2*128/w,y*.2*128/w+sh),n3=vn(x*.085*128/w+7,y*.085*128/w+sh);
      let z=-1,ax=0,ay=0;for(const l of lumps){const dx=u-l[0],dy=v-l[1],r=l[3]*(.8+wild*(n2-.5)+wild*.7*(n1-.5)+.25*n3),e=r*r-dx*dx-dy*dy;if(e>0){const q=l[2]+Math.sqrt(e);if(q>z){z=q;ax=dx/r;ay=dy/r;}}}
      if(z<=-1)continue;const j=y*w+x,deep=clamp((z+.15)/1.05,0,1);
      nx[j]=ax+(n1-.5)*1.1;ny[j]=-ay+(n2-.5)*.8+(n1-.5)*.5;al[j]=1;
      const k=(.42+.62*deep)*(.8+.42*n1)*(.92-.22*ay),m=clamp(n3*.9+(n1-.5)*.5+.12-ay*.2,0,1);
      d[j*4]=mix(cols[0][0],cols[1][0],m)*k;d[j*4+1]=mix(cols[0][1],cols[1][1],m)*k;d[j*4+2]=mix(cols[0][2],cols[1][2],m)*k;d[j*4+3]=255*ss(0,.16,z+1-n1*.1);}});
    KINDS.push({a:halves(c,5),w,h,nx,ny,al,asp,lit:{}});};
  const heap=(n,sx,sy,r0,r1)=>{const l=[[0,.02,0,.72*sx]];for(let i=0;i<n;i++){const a=i/n*TAU+rr(-.3,.3),k=rr(.35,.66);l.push([Math.cos(a)*k*sx,Math.sin(a)*k*sy,rr(-.1,.45),rr(r0,r1)]);}return l;};
  const ELM=[[58,72,38],[112,120,58]],MAPLE=[[64,74,40],[124,124,62]],WILLOW=[[80,92,62],[140,146,98]],POPLAR=[[62,80,42],[122,130,66]],FIR=[[36,50,38],[74,86,56]],GOLD=[[86,88,44],[150,138,68]];
  crown(1.08,ELM,heap(8,1,1,.34,.52),.55);crown(1,MAPLE,heap(9,1,1,.3,.5),.6);crown(1.2,ELM,heap(11,1,1,.26,.44),.65);
  crown(1.3,WILLOW,heap(10,1,1,.3,.48),.6);crown(1.15,WILLOW,heap(8,1,1,.32,.5),.7);
  const tall=n=>{const l=[];for(let i=0;i<n;i++){const y=1-2*(i+.5)/n;l.push([rr(-.2,.2),y*.8,rr(0,.3),.62*(1-.55*Math.max(0,-y))]);}return l;};
  crown(.36,POPLAR,tall(8),.5);crown(.42,POPLAR,tall(7),.6);
  const cone=n=>{const l=[];for(let i=0;i<n;i++){const y=1-2*(i+.5)/n;l.push([rr(-.12,.12),y*.88,rr(0,.3),.16+.62*(y+1)/2]);}return l;};
  crown(.5,FIR,cone(9),.7);crown(1.05,GOLD,heap(9,1,1,.3,.48),.6);
  const LEV=[0,300,700,1500];
  function litCrown(k,dir,lev){const id=dir*10+lev;if(k.lit[id])return k.lit[id];const s=lev?4:2,w=Math.ceil(k.w/s),h=Math.ceil(k.h/s),g=(dir*62-62)*DEG,sn=Math.sin(g),cs=Math.cos(g),r=255*air(LEV[lev]*1.15),b=new ImageData(w,h),n=new ImageData(w,h);
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){const j=Math.min(k.h-1,y*s+1)*k.w+Math.min(k.w-1,x*s+1),i=(y*w+x)*4;if(!k.al[j])continue;
      const u=k.nx[j]*.9,q=k.ny[j]*.75+.38,t=Math.sqrt(Math.max(.04,1-u*u-q*q)),f=1/Math.sqrt(u*u+q*q+t*t);   // right, up and towards you
      const l=lit3((-cs*u-sn*t)*f,q*f,(sn*u-cs*t)*f);b.data[i]=r;b.data[i+1]=255*l[0];b.data[i+2]=255*l[2];n.data[i+2]=235*l[1];b.data[i+3]=n.data[i+3]=255;}
    const cv=d=>{const c=canvas(w,h);c.getContext('2d').putImageData(d,0,0);return halves(c,lev?1:3);};return k.lit[id]={b:cv(b),n:cv(n)};}
  const trees=[],tree=(x,z,r,h,k)=>{const d=dist(x,z);trees.push({x,z,r,h,k,d,flip:rnd()<.5});};
  const TREE=(x,z,s)=>{const k=pick([0,0,0,1,1,1,2,2,2,3,3,7,7,8]),r=rr(2,3.5)*(s||1);tree(x,z,k===7?r*.62:r,k===7?r*2.4:r*rr(1.7,2.2),k);};
  for(let x=-420;x<560;x+=7.5)[48.9,67.6].forEach((z,i)=>{if(rnd()<.85&&Math.abs(x-66)>13&&Math.abs(x-13)>6)i?tree(x+rr(-1,1),z+rr(-.4,.4),rr(1.2,1.7),rr(5.5,8.5),pick([5,6])):TREE(x+rr(-1.4,1.4),z+rr(-.4,.4),.95);});
  for(let z=-420;z<TOWN;z+=8)[57.6,74.6].forEach(x=>{if(rnd()<.8&&Math.abs(z-58)>13)TREE(x+rr(-.4,.4),z+rr(-1.4,1.4),.95);});
  for(let i=0;i<5000&&trees.length<1150;i++){const g=rr(-104,190)*DEG,d=11+Math.pow(rnd(),1.35)*420,x=Math.sin(g)*d,z=Math.cos(g)*d;if(z<TOWN&&vn(x/26,z/26+50)>(d<48?.42:.5)&&!near(x,z,d<40?2:2.6))TREE(x,z,d<48?.95:1.15);}
  // willows and poplars along the river, thinning out over the plain
  for(let i=0;i<620;i++){const x=rr(-1500,2000),k=rnd(),z=riverZ(x)+(rnd()<.55?-1:1)*(34+Math.pow(rnd(),2)*260);if(z<TOWN+20)continue;const p=vn(x/120,z/120);if(p<.42)continue;tree(x,z,rr(3.4,6.5),rr(7,11),k<.75?pick([3,4]):k<.9?0:5);}
  for(let i=0;i<260;i++){const g=rr(-70,70)*DEG,d=rr(900,2300),x=Math.sin(g)*d,z=Math.cos(g)*d;if(z<TOWN+300||vn(x/220,z/160+4)<.5)continue;tree(x,z,rr(5,10),rr(9,14),pick([3,4,0,6]));}
  for(let x=-900;x<1500;x+=11)if(rnd()<.8&&vn(x/200,9)>.4)tree(x,472+rr(-3,3),rr(1.8,2.6),rr(12,17),pick([5,6]));
  // low bushes by the walks
  for(let x=-34;x<7;x+=1.05)tree(x+rr(-.2,.2),6.8+rr(-.12,.12),rr(.55,.8),rr(.9,1.2),pick([0,2]));for(let z=-34;z<5;z+=1.05)tree(6.6,z,rr(.55,.8),rr(.9,1.2),pick([0,2]));
  for(let i=0;i<46;i++){const x=rr(-34,34),z=rr(9,46);if(!near(x,z,.9))tree(x,z,rr(.6,1.1),rr(1,1.6),pick([0,1,2,4,8]));}
  trees.forEach(t=>{if(!hiddenAt(t.x,t.z,t.h))things.push({r:t.d,t});});
  // the shadow of a crown is the crown itself in one colour, laid on the ground away from the sun
  const dark=(()=>{const c=canvas(48,48),g=c.getContext('2d'),q=g.createRadialGradient(24,24,0,24,24,24);q.addColorStop(0,'rgba(32,36,40,.55)');q.addColorStop(.55,'rgba(32,36,40,.34)');q.addColorStop(1,'rgba(32,36,40,0)');g.fillStyle=q;g.fillRect(0,0,48,48);return c;})();
  const TINT=CAST.map(c=>c[1]).concat('rgb(255,128,0)');
  function shadowOf(k,i){k.sh=k.sh||[];if(k.sh[i])return k.sh[i];const c=canvas(48,Math.round(48/Math.max(.6,k.asp))),g=c.getContext('2d');g.drawImage(k.a[0],0,0,c.width,c.height);g.globalCompositeOperation='source-in';g.fillStyle=TINT[i];g.fillRect(0,0,c.width,c.height);return k.sh[i]=c;}
  // a picture laid on the ground about x,z: half as long as l along the direction ux,uz and half as wide as w across it
  function lay(v,g,im,x,z,l,w,ux,uz){if(v.disc){g.save();g.transform(-uz,ux,-ux,-uz,DP/2+x*DK,DP/2+z*DK);g.drawImage(im,-w*DK,-l*DK,2*w*DK,2*l*DK);g.restore();return;}
    const d=dist(x,z),c=(x*ux+z*uz)/d,s=Math.sqrt(Math.max(0,1-c*c)),a=Math.sqrt(l*c*l*c+w*s*w*s),b=Math.sqrt(l*s*l*s+w*c*w*c);if(d-a<3)return;
    // in slices from far to near, each at its own scale, so that it meets its other half on the disc
    const n=d-a<34?8:d-a<60?3:1,m=X(home(Math.atan2(x,z))),h=im.height/n;for(let i=0;i<n;i++){const e0=d+a-2*a*i/n,e1=e0-2*a/n,y0=Y(-EYE/e0),r=b/(e0+e1)*2*KR;g.drawImage(im,0,i*h,im.width,h,m-r,y0,2*r,Y(-EYE/e1)-y0);}}
  trees.forEach(t=>{if(t.d>230||hiddenAt(t.x,t.z,t.h))return;const k=KINDS[t.k],hh=t.r/k.asp,yc=Math.max(hh*.9,t.h-hh);both.forEach(v=>{if(v.disc?t.d>46:t.d<22)return;lay(v,v.A,dark,t.x,t.z,t.r*1.25,t.r*1.25,0,1);
    CAST.forEach((c,i)=>{if(t.d>150&&i===1)return;const m=dist(c[2],c[3]),g=v[c[0]];g.globalCompositeOperation='multiply';lay(v,g,shadowOf(k,i),t.x+c[2]*yc,t.z+c[3]*yc,(hh*m+t.r*.4)*1.05,t.r*1.12,c[2]/m,c[3]/m);g.globalCompositeOperation='source-over';});});});
  function drawTree(v,t){const k=KINDS[t.k],r=t.r,hh=r/k.asp,yc=Math.max(hh*.9,t.h-hh),far=t.d>220,dir=clamp(Math.round((home(Math.atan2(t.x,t.z))/DEG+62)/62),0,4),lev=t.d<200?0:t.d<480?1:t.d<1050?2:3,l=litCrown(k,dir,lev);
    if(!far&&t.h>3){v.A.strokeStyle='#5d5247';v.A.lineCap='round';line(v,[t.x,0,t.z],[t.x,yc,t.z],.22);}
    // a crown next to a street lamp catches some of its light
    let near=9;if(t.d<150&&t.h>3)LAMPS.forEach(q=>{near=Math.min(near,dist(q[0]+q[3]-t.x,q[1]+q[4]-t.z));});const warm=.34*(1-near/9),lamplit=f=>{if(warm<.02)return;v.N.globalCompositeOperation='lighter';v.N.globalAlpha=warm;f(shadowOf(k,3));v.N.globalAlpha=1;v.N.globalCompositeOperation='source-over';};
    if(v.disc){const s=DK*EYE/(EYE-Math.min(yc,14)),cx=DP/2+t.x*s,cy=DP/2+t.z*s,ux=t.x/t.d,uz=t.z/t.d,sx=r*1.12*s,sy=hh*1.12*s*Math.min(2.1,Math.sqrt(t.d*t.d+(EYE-yc)*(EYE-yc))/(EYE-yc));
      [[v.A,k.a[0]],[v.B,l.b[0]],[v.N,l.n[0]]].forEach(p=>{p[0].save();p[0].transform(-uz*(t.flip&&p[0]===v.A?-1:1),ux*(t.flip&&p[0]===v.A?-1:1),-ux,-uz,cx,cy);p[0].drawImage(p[1],-sx,-sy,2*sx,2*sy);if(p[0]===v.N)lamplit(q=>v.N.drawImage(q,-sx,-sy,2*sx,2*sy));p[0].restore();});return;}
    const s=(yc-EYE)/t.d,x=X(home(Math.atan2(t.x,t.z))),y=Y(s),w=r*1.12/t.d*KR,h=hh*1.12/t.d*SY*Math.sqrt(1+s*s);if(x<-w||x>PX+w)return;
    const lv=(m,px)=>m[Math.min(m.length-1,Math.max(0,Math.floor(Math.log2(m[0].width/Math.max(1,px))+.3)))];
    v.A.drawImage(lv(k.a,2*w*Q),x-w,y-h,2*w,2*h);if(lev>2)return;   // too far off for its light and shade to show
    v.B.drawImage(lv(l.b,w*Q),x-w,y-h,2*w,2*h);v.N.drawImage(lv(l.n,w*Q),x-w,y-h,2*w,2*h);lamplit(q=>v.N.drawImage(q,x-w,y-h,2*w,2*h));}
  // a thin round thing between two points, wd metres thick
  function line(v,a,b,wd,g){g=g||v.A;const p=c=>{if(v.disc){const k=DK*EYE/(EYE-c[1]);return [DP/2+c[0]*k,DP/2+c[2]*k];}const d=dist(c[0],c[2]);return [X(home(Math.atan2(c[0],c[2]))),Y((c[1]-EYE)/d)];},q=p(a),s=p(b);
    if(!v.disc&&Math.abs(q[0]-s[0])>900)return;g.lineWidth=v.disc?wd*DK:Math.max(.7,wd/dist(a[0],a[2])*KR);g.beginPath();g.moveTo(q[0],q[1]);g.lineTo(s[0],s[1]);g.stroke();}

  /* ---------- cars, lamps, cranes and what stands in the courtyard ---------- */
  seed=909;
  const PAINT=['#dcdcda','#dcdcda','#c9cbcc','#b4b7ba','#8f9396','#5b5f64','#33363b','#2c3038','#3d4a5e','#6e4340','#b9ac94','#66706a'];
  const car=(x,z,a,on,s)=>{const d=dist(x,z);if(!hiddenAt(x,z,2))things.push({r:d,car:[x,z,a,hex(pick(PAINT)),on,s||1]});};
  for(let x=-62.6;x<8;x+=2.7)if(rnd()<.74)car(x,37.2+rr(-.3,.3),Math.PI/2+rr(-.04,.04)+(rnd()<.3?Math.PI:0));for(let x=18.4;x<59;x+=2.7)if(rnd()<.7)car(x,37.2+rr(-.3,.3),Math.PI/2+rr(-.04,.04));
  for(let z=-68.6;z<26;z+=2.7)if(rnd()<.72)car(19.3+rr(-.3,.3),z,rr(-.04,.04)+(rnd()<.3?Math.PI:0));
  for(let x=-330;x<430;x+=rr(9,34))car(x,56,0,-1);for(let x=-330;x<430;x+=rr(9,34))car(x,60.2,Math.PI,1);
  for(let z=-330;z<400;z+=rr(10,36))if(Math.abs(z-58)>10){car(63.6,z,Math.PI/2,1);if(rnd()<.8)car(68.6,z+rr(4,9),-Math.PI/2,-1);}
  car(-36,31.9,0,-1);car(11.4,-14,Math.PI/2,1);
  // rows of cars at the feet of the blocks further out
  blocks.forEach(b=>{if(b.r<62||b.r>430||b.hidden)return;const c=Math.cos(b.a),s=Math.sin(b.a),lx=b.w>b.d,n=Math.max(b.w,b.d)/2;[-1,1].forEach(e=>{for(let u=-n;u<n;u+=2.8)if(rnd()<.45){const p=lx?[u,e*(b.d/2+6)]:[e*(b.w/2+6),u];car(b.x+p[0]*c+p[1]*s,b.z-p[0]*s+p[1]*c,b.a+(lx?Math.PI/2:0));}});});
  const oct=(at,l,w,k)=>[[-l/2+k,-w/2],[l/2-k,-w/2],[l/2,-w/2+k],[l/2,w/2-k],[l/2-k,w/2],[-l/2+k,w/2],[-l/2,w/2-k],[-l/2,-w/2+k]].map(at);
  function drawCar(v,c,r){const [x,z,a,col]=c,cs=Math.cos(a),sn=Math.sin(a),at=p=>[x+p[0]*cs+p[1]*sn,z-p[0]*sn+p[1]*cs];
    if(r>150){poly(v,flat([[-2.2,-.9],[2.2,-.9],[2.2,.9],[-2.2,.9]].map(at),0),'rgba(30,30,36,.45)');const far={dull:1};solid(v,box2(x,z,4.3,1.75,a),.3,box2(x,z,4.2,1.65,a),.95,col,col,far);if(r<260)solid(v,box2(x,z,2.3,1.5,a),.95,box2(x,z,1.8,1.3,a),1.45,[70,78,86],col,far);return;}
    poly(v,flat(oct(at,5,2.4,.7),0),'rgba(26,26,32,.3)');poly(v,flat(oct(at,4.6,1.95,.4),0),'rgba(18,18,24,.62)',[.06,.1,.05]);
    const low=oct(at,4.42,1.8,.36),lid=oct(at,4.26,1.62,.42),flatly={line:.5,dull:1};
    if(r<70)solid(v,low,.2,low,.6,[0,0,0],null,{light:1});poly(v,flat(lid,1),null,UP);
    solid(v,oct(at,4.3,1.7,.35),.22,low,.58,col.map(q=>q*.86),null,flatly);solid(v,low,.58,lid,.95,col,col.map(q=>q*1.04+4),flatly);
    // wheels on the side that shows, then lights, glass and roof
    const side=x*sn+z*cs>0?-1:1;[-1.36,1.36].forEach(u=>{const q=[];for(let i=0;i<9;i++){const g=i/9*TAU,p=at([u+.33*Math.cos(g),side*.9]);q.push([p[0],.33+.33*Math.sin(g),p[1]]);}poly(v,q,'#1f2024');});
    const cab=(p,k)=>[[-1.92*k+p,-.74],[.98*k+p,-.74],[.98*k+p,.74],[-1.92*k+p,.74]].map(at),roof=[[-1.42,-.6],[.22,-.6],[.22,.6],[-1.42,.6]].map(at);
    solid(v,cab(0,1),.94,roof,1.43,[74,86,98],null,{line:.4,vary:4,dull:1});
    poly(v,flat(roof,1.44),css(col,1.04),UP,.6);poly(v,flat([[-1.1,-.5],[-.1,-.5],[-.1,.1],[-1.1,.1]].map(at),1.45),'rgba(255,255,255,.12)');}
  const LAMPS=[];const lamp=(x,z,h,ax,az,p)=>{if(!hiddenAt(x,z,h+2))LAMPS.push([x,z,h,ax,az,p]);things.push({r:dist(x,z),lamp:[x,z,h,ax,az,p]});};
  for(let x=-364;x<480;x+=28){if(Math.abs(x-66)>12){lamp(x,49.6,9,0,1.8,11);lamp(x+14,66.6,9,0,-1.8,11);}}
  for(let z=-364;z<420;z+=28)if(Math.abs(z-58)>14)lamp(58.2,z,9,1.8,0,11);
  [[-26,26],[-13.5,11],[2,12],[7.2,24.5],[23,13],[23,-8],[23,-30],[36,20],[-40,41],[-12,41],[28,41.6],[-48,26]].forEach(p=>lamp(p[0],p[1],4.2,0,0,7.5));
  blocks.forEach(b=>{if(b.r<75||b.r>700||b.hidden||b.far)return;for(let i=0;i<2;i++)lamp(b.x+rr(-1,1)*(b.w/2+8),b.z-b.d/2-rr(5,9),6,0,0,9);});
  // glows: warm lamps, cool lamps, red lights
  const glow=(h,soft)=>{const c=canvas(64,64),g=c.getContext('2d'),q=g.createRadialGradient(32,32,0,32,32,32),s=a=>'rgba(255,'+Math.round(255*h)+',0,'+a+')';(soft?[[0,.62],[.2,.5],[.45,.27],[.7,.1],[1,0]]:[[0,1],[.12,.72],[.3,.32],[.6,.09],[1,0]]).forEach(k=>q.addColorStop(k[0],s(k[1])));g.fillStyle=q;g.fillRect(0,0,64,64);return c;},WARM=glow(.5),COOL=glow(.8),RED=glow(0),SPOT=glow(.5,1),SPOTC=glow(.8,1);
  function shine(v,sp,x,y,z,r,k){const g=v.N;g.globalCompositeOperation='lighter';g.globalAlpha=k;
    if(v.disc){const s=DK*EYE/(EYE-y);g.drawImage(sp,DP/2+x*s-r*s,DP/2+z*s-r*s,2*r*s,2*r*s);}
    else{const d=dist(x,z),w=Math.max(3,r/d*KR);g.drawImage(sp,X(home(Math.atan2(x,z)))-w,Y((y-EYE)/d)-w,2*w,2*w);}g.globalAlpha=1;g.globalCompositeOperation='source-over';}
  function pool(v,sp,x,z,r,k){const g=v.N;g.globalCompositeOperation='lighter';g.globalAlpha=k;lay(v,g,sp,x,z,r,r,0,1);g.globalAlpha=1;g.globalCompositeOperation='source-over';}
  LAMPS.forEach(l=>{const d=dist(l[0]+l[3],l[1]+l[4]);if(d>380)return;both.forEach(v=>{if(v.disc?d<42:d>21)pool(v,l[2]>5?SPOT:SPOTC,l[0]+l[3],l[1]+l[4],l[5]*1.35,1);});});
  function drawLamp(v,l,r){const [x,z,h,ax,az]=l,tall=h>5;v.A.strokeStyle='#8b8e90';line(v,[x,0,z],[x,h,z],tall?.16:.11);if(tall&&ax+az)line(v,[x,h,z],[x+ax,h+.25,z+az],.12);
    if(r<60){v.A.strokeStyle='#d8d6ce';line(v,[x+ax*.7,h+.2,z+az*.7],[x+ax-(ax?0:.25),h+.22,z+az],.3);}
    shine(v,tall?WARM:COOL,x+ax,h+.15,z+az,r<60?1.1:1.8,1);shine(v,tall?WARM:COOL,x+ax,h+.15,z+az,r<60?.45:.8,1);}
  function drawBlock(v,b){const q=b.q,far=b.r>1400,c=air(b.r);
    for(let i=0;i<4;i++){const a=q[i],p=q[(i+1)%4],nx=-(p[1]-a[1]),nz=p[0]-a[0],l=dist(nx,nz),s=(nx*(a[0]-b.x)+nz*(a[1]-b.z)<0?-1:1)/l,ux=nx*s,uz=nz*s;if(-ux*a[0]-uz*a[1]<=0)continue;
      const w=[[a[0],0,a[1]],[p[0],0,p[1]],[p[0],b.h,p[1]],[a[0],b.h,a[1]]],end=l<b.w-1&&l<b.d+1&&b.w!==b.d&&l<18,f=end?b.f.end:b.f;
      poly(v,w,far?css(b.f.wall,.8+.1*uz):null,lit3(ux,0,uz));
      if(!far)wallOn(v,a[0],a[1],p[0],p[1],b.fl,f,b.off);
      else{for(let k=0;k<5;k++)poly(v,[[mix(a[0],p[0],k/5+.03),0,mix(a[1],p[1],k/5+.03)],[mix(a[0],p[0],k/5+.13),0,mix(a[1],p[1],k/5+.13)],[mix(a[0],p[0],k/5+.13),b.h*.97,mix(a[1],p[1],k/5+.13)],[mix(a[0],p[0],k/5+.03),b.h*.97,mix(a[1],p[1],k/5+.03)]],'rgba(84,96,110,.45)');continue;}
      // the parapet, with the shadow line under it
      poly(v,[[a[0],b.h-.1,a[1]],[p[0],b.h-.1,p[1]],[p[0],b.h+.95,p[1]],[a[0],b.h+.95,a[1]]],css(b.f.wall,.9),lit3(ux,0,uz));
      poly(v,[[a[0],b.h-.45,a[1]],[p[0],b.h-.45,p[1]],[p[0],b.h-.1,p[1]],[a[0],b.h-.1,a[1]]],'rgba(38,34,38,.3)');}
    if(far)return;
    if(b.h<EYE-1){poly(v,flat(q,b.h+.95),'#a9a59c',UP);poly(v,flat(box2(b.x,b.z,b.w-.8,b.d-.8,b.a),b.h+.5),b.roof||'#8d8a86',UP);}
    // lift housings, vents and tanks on the roof
    if(b.fl<2)return;const cs=Math.cos(b.a),sn=Math.sin(b.a),lx=b.w>b.d,L=Math.max(b.w,b.d),n=b.fl<4?5:L>30?2:1,W=b.f.wall;
    for(let i=0;i<n;i++){const u=((i+.5)/n-.5)*L*.8,p=lx?[u,b.fl<4?2.5*(i%2):0]:[0,u],k=b.fl<4?1.4:4.6;solid(v,box2(b.x+p[0]*cs+p[1]*sn,b.z-p[0]*sn+p[1]*cs,k,k*.9,b.a),b.h+.5,box2(b.x+p[0]*cs+p[1]*sn,b.z-p[0]*sn+p[1]*cs,k,k*.9,b.a),b.h+(b.fl<4?1.5:3.3),b.fl<4?[134,132,127]:W.map(q=>q*.86),b.fl<4?[160,158,152]:null);}
    if(b.r<420){v.A.strokeStyle='rgba(110,112,116,.8)';line(v,[b.x+L*.2*cs,b.h+.9,b.z-L*.2*sn],[b.x+L*.2*cs,b.h+rr(4,7),b.z-L*.2*sn],.12);}
    if(b.fl>15&&b.r>80)shine(v,RED,b.x,b.h+4,b.z,1.4,.9);}
  // tower cranes, far off
  const cranes=[[-215,430,52,.5],[-168,470,46,2.2],[205,520,58,1.2],[520,330,54,2.9],[760,60,60,.4],[620,-210,56,1.9]];cranes.forEach(c=>things.push({r:dist(c[0],c[1]),crane:c}));
  function drawCrane(v,c){const [x,z,h,a]=c,cs=Math.cos(a),sn=Math.sin(a),p=(u,y)=>[x+u*cs,y,z+u*sn];v.A.strokeStyle='#b99a4e';line(v,p(0,0),p(0,h+6),1.1);line(v,p(-13,h),p(42,h),.9);v.A.strokeStyle='rgba(120,110,90,.8)';line(v,p(0,h+6),p(30,h+.4),.3);line(v,p(0,h+6),p(-11,h+.4),.3);line(v,p(22,h),p(22,h-17),.25);
    v.A.strokeStyle='#8b8b88';line(v,p(-12.6,h-1.2),p(-9.6,h-1.2),2.2);shine(v,RED,x,h+6,z,2.4,1);shine(v,RED,x+42*cs,h,z+42*sn,2,.8);}
  // an unfinished block under the cranes: bare slabs and columns
  things.push({r:438,fn:v=>{[[-192,452],[232,505],[548,352]].forEach(p=>{const q=box2(p[0],p[1],34,16,.1);for(let i=0;i<9;i++){solid(v,box2(p[0],p[1],32,14,.1),i*3,box2(p[0],p[1],32,14,.1),i*3+2.7,[98,94,90],null);solid(v,q,i*3+2.7,q,i*3+3.05,[176,172,164],null);}});}});
  // the playground: a slide tower, swings, a climbing arch, benches; and people
  things.push({r:dist(PG[0]-2,PG[1]+1),fn:v=>{const [x,z]=PG,L=(a,b,w,c)=>{v.A.strokeStyle=c;line(v,a,b,w);};v.A.lineCap='round';
    const tx=x-2.4,tz=z+1.6;[[-.8,-.8],[.8,-.8],[.8,.8],[-.8,.8]].forEach(p=>L([tx+p[0],0,tz+p[1]],[tx+p[0],2.9,tz+p[1]],.12,'#8c8577'));solid(v,box2(tx,tz,1.7,1.7),1.25,box2(tx,tz,1.7,1.7),1.42,[150,120,84],[176,146,104]);
    poly(v,[[tx+.85,1.4,tz-.4],[tx+.85,1.4,tz+.4],[tx+3.3,.25,tz+.4],[tx+3.3,.25,tz-.4]],'#b7bcbc',UP);L([tx+.85,1.65,tz-.42],[tx+3.3,.5,tz-.42],.09,'#c98f3f');L([tx+.85,1.65,tz+.42],[tx+3.3,.5,tz+.42],.09,'#c98f3f');
    solid(v,box2(tx,tz,2.3,2.3),2.8,box2(tx,tz,.1,.1),4,[142,78,66],null);
    const sx=x+2.6,sz=z+3;[[-1.9],[1.9]].forEach(p=>{L([sx+p[0],2.3,sz],[sx+p[0],0,sz-.9],.1,'#4f7078');L([sx+p[0],2.3,sz],[sx+p[0],0,sz+.9],.1,'#4f7078');});L([sx-1.9,2.3,sz],[sx+1.9,2.3,sz],.12,'#4f7078');
    [-.9,.7].forEach(u=>{L([sx+u-.2,2.3,sz],[sx+u-.2,.55,sz+.3],.04,'#5c5a56');L([sx+u+.2,2.3,sz],[sx+u+.2,.55,sz+.3],.04,'#5c5a56');L([sx+u-.24,.55,sz+.3],[sx+u+.24,.55,sz+.3],.2,'#2f3034');});
    for(let k=0;k<3;k++){let p=null;for(let i=0;i<=8;i++){const a=i/8*Math.PI,q=[x+2.2+1.5*Math.cos(a),1.7*Math.sin(a),z-3.4+k*.7];if(p)L(p,q,.08,k%2?'#c98f3f':'#a2513f');p=q;}}
    [[x-6.4,z-4.4,.5],[x+6.6,z+.6,1.5],[x-1,z-7.2,0]].forEach(b=>solid(v,box2(b[0],b[1],1.7,.5,b[2]),.36,box2(b[0],b[1],1.7,.5,b[2]),.48,[134,100,70],[156,120,84]));}});
  [[4.6,8.4,0],[-22,8.8,1],[-21.2,8.5,3],[-9.5,14.8,2,.65],[-4,22,4,.6],[-5.3,21.4,1,.62],[8.2,17,5],[2,27.3,0],[-31,27,2],[-14,47.6,3],[-13.2,47.8,4],[-7,62.8,1],[-3.6,55,5],[31,47.4,2],[-42,47.7,0],[-60,68.8,1],[26,68.4,3],[56,20,4],[56.6,-9,1],[24,12,2],[25,-20,5]].forEach(p=>things.push({r:dist(p[0],p[1]),fn:v=>{const s=p[3]||1,T=[[92,60,54],[62,74,96],[178,172,160],[52,54,58],[126,112,84],[84,100,84]][p[2]],[x,z]=p;
    CAST.forEach(c=>{const g=v[c[0]];g.globalCompositeOperation='multiply';g.fillStyle=c[1];g.fill(trace(v,flat(hull([[x-.2,z],[x+.2,z],[x+c[2]*1.7*s,z+c[3]*1.7*s],[x+.2+c[2]*1.7*s,z+c[3]*1.7*s]]),0)));g.globalCompositeOperation='source-over';});
v.A.lineCap='round';const L=(y0,y1,w,c)=>{v.A.strokeStyle=css(c);line(v,[x,y0*s,z],[x,y1*s,z],w*s);};L(.1,.8,.26,[52,54,62]);L(.9,1.3,.4,T);L(1.55,1.62,.22,[78,60,50]);}}));

  // the far town at night: lamps too small to paint one by one
  ring.N.globalCompositeOperation='lighter';for(let i=0;i<900;i++){const a=rr(20,195)*DEG,d=rr(700,5200),x=Math.sin(a)*d,z=Math.cos(a)*d;if(z>TOWN&&rnd()<.93)continue;const k=rr(.35,.9);ring.N.fillStyle='rgba(255,'+Math.round(255*rr(.42,.75))+',0,'+k+')';ring.N.fillRect(X(a),Y((rr(4,20)-EYE)/d),2,2);}
  for(let i=0;i<110;i++){const x=rr(-900,1500),z=1650+rr(-60,520)*rnd(),d=dist(x,z);ring.N.fillStyle='rgba(255,130,0,'+rr(.4,.9)+')';ring.N.fillRect(X(Math.atan2(x,z)),Y((rr(4,12)-EYE)/d),2,2);}
  ring.N.globalCompositeOperation='source-over';
  // everything that stands, the farthest first
  things.sort((a,b)=>b.r-a.r);
  things.forEach(t=>both.forEach(v=>{if(v.disc?t.r>(t.b?0:46):t.r<21)return;
    if(t.b)drawBlock(v,t.b);else if(t.t)drawTree(v,t.t);else if(t.car){const c=t.car;drawCar(v,c,t.r);if(c[4]){const s=Math.sin(c[2]),k=Math.cos(c[2]);
      // front and tail lamps, whichever end shows
      const e=-(c[0]*k-c[1]*s)>0?1:-1;[-.6,.6].forEach(w=>shine(v,e>0?COOL:RED,c[0]+2.2*e*k+w*s,.65,c[1]-2.2*e*s+w*k,.75,.95));if(e>0&&t.r<200)pool(v,SPOTC,c[0]+6*k,c[1]-6*s,4,.6);}}
    else if(t.lamp)drawLamp(v,t.lamp,t.r);else if(t.crane)drawCrane(v,t.crane);else t.fn(v);}));
  /* ---------- the sky ---------- */
  // red: how thick the cloud is, green: how much light it catches. Height above the horizon is squeezed so low clouds get most rows.
  // Each row of heaped clouds: height of the flat bases in degrees, how tall they grow, noise steps a degree, offset, density
  const ROWS=[[3.6,2.6,.42,11,.7],[8.2,5,.2,40,.85],[14.5,9,.105,71,.92]];
  const sky=image(832*Q,208*Q,d=>{const w=832*Q,h=208*Q,puff=(u,v)=>.5*vn(u,v)+.3*vn(u*2.2+5,v*2.2)+.2*vn(u*4.7,v*4.7+9);
    for(let x=0;x<w;x++){const az=225-(x+.5)/w*360,a=az*DEG,sn=Math.sin(a),cs=Math.cos(a);if(az<-115||az>205)continue;   // never seen from a window
      const tops=ROWS.map(q=>ss(.5,.82,vn(az*q[2]*.34+q[3],q[3])*.75+vn(az*q[2]*.9+q[3],3)*.25));
      for(let y=0;y<h;y++){const e=75*DEG*Math.pow(1-(y+.5)/h,1/.6),deg=e/DEG;let A=0,L=.85;const put=(al,l)=>{L=mix(L,l,al/(A+al-A*al+1e-4));A=A+al-A*al;};
        // high thin cloud on a flat ceiling, drawn out by the wind and broken into soft patches
        if(deg>5){const ct=1.6/(Math.tan(e)+.12),px=sn*ct,pz=cs*ct,v=fbm(px*.9+pz*.35+30,pz*1.7-px*.5+30,4),v2=vn(px*.45+3,pz*.45+8),c=ss(.42,.86,v*.72+v2*.36)*ss(5,14,deg);put(c*.62,.95-.35*c);}
        for(let i=0;i<3;i++){const q=ROWS[i],up=(deg-q[0])/q[1],T=tops[i];if(T<=0||up<-.25||up>1.45)continue;const u=az*q[2]+q[3],v=deg*q[2]*1.25,n=puff(u,v),c=ss(0,.34,T*1.1-Math.max(0,up)*.95-(n-.42)*1.5)*ss(-.16,.1,up+(vn(u*1.7,3+i)-.5)*.25)*ss(0,.12,T);if(c<=0)continue;
          put(c*q[4],clamp(.3+.62*up/(T+.2)+(puff(u-.1,v-.3)-n)*1.1+(1-c)*.3,0,1));}
        const j=(y*w+x)*4;d[j]=A*255;d[j+1]=L*255;d[j+3]=255;}}});

  /* ---------- the three things to look at, and the hour ---------- */
  const C=[o.cx||0,1.5,o.cz||0],col=()=>({value:new THREE.Color()}),num=v=>({value:v});
  const U={uHor:col(),uHorS:col(),uSunD:{value:new THREE.Vector3(0,1,0)},uEye:{value:new THREE.Vector3(C[0],C[1],C[2])},uMid:col(),uZen:col(),uGlow:col(),uCloudL:col(),uCloudS:col(),uCloud:num(1),uAmb:col(),uSun:col(),uWhen:{value:new THREE.Vector3()},uNight:num(0),uHaze:num(1),uAir:num(1)};
  const textures=[];
  // canvases are kept top row first and premultiplied, as the browser holds them, so handing them over is a plain copy
  function tex(c,mip){const t=new THREE.CanvasTexture(c);t.flipY=false;t.premultiplyAlpha=true;t.generateMipmaps=mip;t.minFilter=mip?THREE.LinearMipmapLinearFilter:THREE.LinearFilter;if(mip)t.anisotropy=o.aniso||1;textures.push(t);return t;}
  function layer(geo,map,order,code,more){const m=new THREE.MeshBasicMaterial({map,side:order===-3?THREE.FrontSide:THREE.BackSide,transparent:true,depthWrite:false,toneMapped:false,dithering:true}),own=Object.assign({},U,more);
    const head=(code===SKY?'uniform vec3 uMid,uZen,uGlow,uCloudL,uCloudS;uniform float uCloud;':'uniform sampler2D tB,tN;uniform vec3 uAmb,uSun,uWhen;uniform float uNight,uHaze,uAir;uniform vec2 uPx;uniform float uSoft;'+GRAIN)+AIR;
    m.onBeforeCompile=s=>{Object.assign(s.uniforms,own);
      s.vertexShader='uniform vec3 uEye;varying vec3 vP;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvP=(modelMatrix*vec4(position,1.)).xyz-uEye;');
      s.fragmentShader=head+s.fragmentShader.replace('#include <map_fragment>',code);};
    m.customProgramCacheKey=()=>'outlook'+(code===SKY?'sky':'land');if(code===LAND&&!lite)m.defines={SOFT:''};
    const b=new THREE.Mesh(geo,m);b.renderOrder=order;b.position.set(C[0],C[1],C[2]);b.frustumCulled=false;group.add(b);return b;}
  layer(new THREE.SphereGeometry(60,32,24),tex(sky),-4,SKY);
  const n=72,rg=new THREE.CylinderGeometry(R,R,R*(TOP-LOW),n,1,true,-135*DEG),uv=rg.attributes.uv;   // a vertex every 5 degrees, so the squeezed ends start at one
  for(let i=0;i<uv.count;i++){const k=i%(n+1);uv.setXY(i,X((-135+k*5)*DEG)/PX,1-uv.getY(i));}
  const land=(v,g,order,p)=>layer(g,tex(v.A.canvas,true),order,LAND,{tB:{value:tex(v.B.canvas,true)},tN:{value:tex(v.N.canvas,true)},uPx:{value:new THREE.Vector2(p/v.w,p/v.h)},uSoft:num(v.disc?8:2.2)});
  land(ring,rg,-2,1.15).position.y+=R*(TOP+LOW)/2;
  const dg=new THREE.CircleGeometry(R,n),dv=dg.attributes.uv;for(let i=0;i<dv.count;i++)dv.setY(i,1-dv.getY(i));
  const dm=land(disc,dg,-3,1);dm.rotation.x=-Math.PI/2;dm.position.y-=EYE;

  // the light at five moments; linear colours, so that they mix as light does
  const lin=a=>a.map(c=>typeof c==='string'?hex(c).map(v=>Math.pow(v/255,2.2)):c);
  const KEYS=['uZen','uMid','uHor','uHorS','uGlow','uCloudL','uCloudS','uAmb','uSun'];
  const T={
    noon:lin(['#5792d2','#97c2e8','#d3e3ee','#dfe9ef',[.12,.12,.10],'#ffffff','#b9c6d5',[.68,.74,.84],[1.22,1.16,1.02]]),
    morning:lin(['#69a1d3','#abcbe5','#dbe6ed','#f5eee0',[.55,.43,.26],'#fff5e6','#b1bfd0',[.55,.64,.78],[1.3,1.10,.80]]),
    evening:lin(['#6a8cb6','#b9bcc4','#e9cdbd','#ffce96',[1.0,.52,.18],'#ffd6a4','#a48f9a',[.45,.44,.53],[1.85,1.04,.47]]),
    dusk:lin(['#22365f','#525f8c','#8c7c98','#e29a7c',[.42,.14,.05],'#c88a8a','#474a69',[.115,.135,.22],[0,0,0]]),
    night:lin(['#070c19','#0d1526','#20263a','#262a3a',[0,0,0],'#20283a','#0d1423',[.014,.019,.036],[0,0,0]])};
  const HAZE={noon:.6,morning:.95,evening:1.25,dusk:.95,night:1},SHADE={noon:.9,morning:.98,evening:.94,dusk:.5,night:.8},tmp=KEYS.map(()=>[0,0,0]);
  function paint(day,sunHeight,night,hour){
    hour=hour===undefined?13:hour;const early=hour<12.5,low=early?T.morning:T.evening,hi=ss(.3,.88,sunHeight),d=ss(.3,.97,day),k=ss(0,.3,day);
    KEYS.forEach((key,i)=>{const c=tmp[i];for(let j=0;j<3;j++)c[j]=mix(T.night[i][j],mix(T.dusk[i][j],mix(low[i][j],T.noon[i][j],hi),d),k);U[key].value.setRGB(c[0],c[1],c[2]);});
    U.uSun.value.multiplyScalar(ss(0,.2,sunHeight));
    const m=q=>mix(q.night,mix(q.dusk,mix(early?q.morning:q.evening,q.noon,hi),d),k);U.uHaze.value=m(HAZE);U.uAir.value=m(SHADE);
    U.uWhen.value.set(early?1-hi:0,hi,early?0:1-hi);U.uNight.value=night;U.uCloud.value=mix(.55,.92,day);
    // the glow follows the viewer's sun
    const a=(hour-12.5)/6*1.15,e=Math.max(.03,sunHeight*.95);U.uSunD.value.set(-Math.sin(a)*Math.cos(e),Math.sin(e),Math.cos(a)*Math.cos(e));}
  paint(1,1,0,13);
  [things,trees,blocks,KINDS,STYLES,keep,front,LAMPS].forEach(a=>{a.length=0;});   // the town is painted: let go of the plan
  return {group,paint,built:Math.round(performance.now()-t0),pictures:{ring,disc,sky,textures}};
};
})();
