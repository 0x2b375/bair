/* Rugs. Each is a thin slab with its own drawing on top, made from the palette's colours: first the pattern in flat colour,
   then a second pass that turns it into yarn (knots or ribs, uneven dye, edges that wander by a knot or so).
   In a drawing the top edge is the far side of the rug (-z). Fringes are real threads. */
(function(){
'use strict';

/* ---------- colour and chance ---------- */
const rgb=c=>{const n=parseInt(c.slice(1),16);return [n>>16&255,n>>8&255,n&255];};
const mix=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
const css=(c,a)=>'rgba('+Math.round(c[0])+','+Math.round(c[1])+','+Math.round(c[2])+','+(a==null?1:a)+')';
const lum=c=>c[0]*.3+c[1]*.59+c[2]*.11;
// wool never takes dye as cleanly as paint: a little greyer and warmer than the palette's colour
const wool=c=>{const q=rgb(c),l=lum(q);return mix(mix(q,[l,l,l],.12),[150,120,90],.05);};
// how different two colours look, 0..1
const apart=(a,b)=>(Math.abs(lum(a)-lum(b))*1.4+Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])*.4)/255;
// the first of the colours that can be told from the ground; a rug in the visitor's own colour must not swallow its pattern
const seen=(ground,min,...list)=>list.find(c=>apart(c,ground)>=min)||(lum(ground)>120?[52,44,38]:[232,222,202]);
function rng(s){return()=>{s=(s+0x6D2B79F5)|0;let t=Math.imul(s^(s>>>15),1|s);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296;};}
const clamp=(v,a,b)=>v<a?a:v>b?b:v,step=(a,b,v)=>{v=clamp((v-a)/(b-a),0,1);return v*v*(3-2*v);};

// a tile of soft noise and a tile of plain random bytes, made once and read by every drawing
let NOISE=null,BYTES=null;
function tiles(){if(NOISE)return;const r=rng(7);NOISE=new Float32Array(65536);BYTES=new Uint8Array(65536);for(let i=0;i<65536;i++)BYTES[i]=r()*256;
  [[4,.36],[8,.27],[16,.18],[32,.12],[64,.07]].forEach(([p,a])=>{const l=new Float32Array(p*p);for(let i=0;i<l.length;i++)l[i]=r();const s=256/p;
    for(let y=0;y<256;y++){const Y=y/s,yi=Math.floor(Y),fy=Y-yi,v=fy*fy*(3-2*fy),r0=yi*p,r1=((yi+1)%p)*p;
      for(let x=0;x<256;x++){const X=x/s,xi=Math.floor(X),fx=X-xi,u=fx*fx*(3-2*fx),x1=(xi+1)%p,A=l[r0+xi],B=l[r0+x1],C=l[r1+xi],D=l[r1+x1];NOISE[y*256+x]+=a*(A+(B-A)*u+(C-A)*v+(A-B-C+D)*u*v);}}});}
// the noise tile between its points, x and y in tile pixels
function noise(x,y){const xi=Math.floor(x),yi=Math.floor(y),u=x-xi,v=y-yi,x0=xi&255,x1=xi+1&255,y0=(yi&255)<<8,y1=(yi+1&255)<<8,a=NOISE[y0|x0],b=NOISE[y0|x1],c=NOISE[y1|x0],d=NOISE[y1|x1];return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v;}
// a working canvas. Plain fills are quickest on the processor, where they are read back; a drawing of many long strokes (busy) on the graphics card
function sheet(w,h,busy){const c=document.createElement('canvas');c.width=w;c.height=h;return c.getContext('2d',busy?{}:{willReadFrequently:true});}

/* ---------- from a flat pattern to yarn ---------- */
/* s: the pattern (a 2d context as big as g). o: kx,ky one knot in pixels; jx,jy how far a knot may stray; grain: knot to knot; patch: soft light and dark areas;
   abrash: bands where a new lot of wool began (along x, or along y with turn); inner: light within one knot, kx*ky numbers */
function yarn(g,W,H,s,o){tiles();const a=s.getImageData(0,0,W,H).data,im=g.createImageData(W,H),d=im.data,kx=o.kx||3,ky=o.ky||3,jx=o.jx==null?2:o.jx,jy=o.jy==null?2:o.jy,
    grain=(o.grain==null?.16:o.grain)/255,patch=o.patch==null?.16:o.patch,ab=o.abrash==null?.07:o.abrash,turn=!!o.turn,salt=(o.seed||1)*53,inner=o.inner,line=new Float32Array(turn?W:H);
  for(let i=0;i<line.length;i++)line[i]=(noise(i*.23+salt,salt)-.5)*2*ab+(BYTES[(i/(turn?kx:ky)|0)*7+salt&65535]/255-.5)*ab*.5;
  for(let y=0,i=0;y<H;y++){const ry=y/ky|0,iy=(y%ky)*kx,off=(ry&1)*(kx>>1),row=((ry+salt)&255)<<8,row2=((ry+salt+91)&255)<<8,n1=((y>>1)+salt&255)<<8,n2=((y>>2)+salt*3&255)<<8;
    for(let x=0;x<W;x++,i+=4){const X=x+off,rx=X/kx|0,h=BYTES[row|(rx&255)],h2=BYTES[row2|((rx+37)&255)];
      let sx=x+((h*(2*jx+1))>>8)-jx,sy=y+((h2*(2*jy+1))>>8)-jy;if(sx<0)sx=0;else if(sx>=W)sx=W-1;if(sy<0)sy=0;else if(sy>=H)sy=H-1;
      const q=(sy*W+sx)*4,big=NOISE[n2|((x>>2)+salt&255)]-.5,v=DEPTH*(1+(turn?line[x]:line[y])+(h2-128)*grain+(NOISE[n1|((x>>1)&255)]-.5)*patch+big*patch*.8)*(inner?inner[iy+X%kx]:1),w=1+big*.05;
      d[i]=a[q]*v*w;d[i+1]=a[q+1]*v;d[i+2]=a[q+2]*v/w;d[i+3]=255;}}
  g.putImageData(im,0,0);}
const DEPTH=.88;   // the kit's cloths darken their colour by about as much, so a rug and a sofa of one colour match
const PILE3=[1.05,1.08,1,1.06,1.03,.93,.97,.92,.84];   // tufts, lit from the top left
const RIB=[1.06,1.08,1.05,1.02,1.0,1.01,.84,.8,.85],WARP=[1.06,1.02,.82,1.08,1.0,.8,1.05,1.01,.84];   // threads lying along x, or along y
// a pattern worked out knot by knot: f(i,j) gives the number of a colour in cols
function chart(W,H,nx,ny,cols,f){const c=sheet(nx,ny),im=c.createImageData(nx,ny),d=im.data;for(let j=0,i=0;j<ny;j++)for(let x=0;x<nx;x++,i+=4){const q=cols[f(x,j)];d[i]=q[0];d[i+1]=q[1];d[i+2]=q[2];d[i+3]=255;}
  c.putImageData(im,0,0);const s=sheet(W,H);s.imageSmoothingEnabled=false;s.drawImage(c.canvas,0,0,W,H);return s;}

/* ---------- the slab and its threads ---------- */
// t thick with a rounded rim; the outline strays inward by up to wob, as nothing woven is quite straight. round: a disc
function slab(w,d,o){o=o||{};tiles();const t=o.t||.012,wob=o.wob==null?.004:o.wob,r=o.r||.012,pts=[],T=window.THREE;
  if(o.round){const n=112;for(let i=0;i<n;i++){const a=i/n*Math.PI*2;pts.push([Math.cos(a)*w/2,Math.sin(a)*d/2,Math.cos(a),Math.sin(a)]);}}
  else{const X=w/2-r,Z=d/2-r;[[X,Z,0],[-X,Z,1],[-X,-Z,2],[X,-Z,3]].forEach(q=>{for(let i=0;i<=4;i++){const a=(q[2]+i/4)*Math.PI/2;pts.push([q[0]+Math.cos(a)*r,q[1]+Math.sin(a)*r,Math.cos(a),Math.sin(a)]);}
      const a=(q[2]+1)*Math.PI/2,long=q[2]%2?2*Z:2*X,m=Math.round(long/.1);for(let i=1;i<m;i++)pts.push([q[0]+Math.cos(a)*r-Math.sin(a)*long*i/m,q[1]+Math.sin(a)*r+Math.cos(a)*long*i/m,Math.cos(a),Math.sin(a)]);});}
  const n=pts.length,P=[],N=[],U=[],I=[],put=(x,y,z,a,b,c)=>{P.push(x,y,z);N.push(a,b,c);U.push(x/w+.5,.5-z/d);};
  pts.forEach((p,i)=>{const e=noise(p[0]*70+90,p[1]*70+90)*wob;p[0]-=p[2]*e;p[1]-=p[3]*e;});
  const rim=[[.002,.0004,.9,-.44],[0,.35*t,1,0],[.0012,.75*t,.8,.6],[.0045,t,.3,.954]];
  rim.forEach(q=>pts.forEach(p=>put(p[0]-p[2]*q[0],q[1],p[1]-p[3]*q[0],p[2]*q[2],q[3],p[3]*q[2])));
  for(let j=0;j<3;j++)for(let i=0;i<n;i++){const a=j*n+i,b=j*n+(i+1)%n,c=a+n,e=b+n;I.push(a,c,b,b,c,e);}
  const c0=P.length/3;put(0,t,0,0,1,0);pts.forEach(p=>put(p[0]-p[2]*.0045,t,p[1]-p[3]*.0045,0,1,0));
  const c1=P.length/3;put(0,.0004,0,0,-1,0);pts.forEach(p=>put(p[0]-p[2]*.002,.0004,p[1]-p[3]*.002,0,-1,0));   // the underside, so that it throws a shadow
  for(let i=0;i<n;i++){const j=(i+1)%n;I.push(c0,c0+1+j,c0+1+i,c1,c1+1+i,c1+1+j);}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setIndex(I);return g;}
// warp threads left loose along a side of length len, running toward +z from z=0; tied in bunches of `tie`, `gap` apart
function threads(len,out,o){const T=window.THREE,r=rng(o.seed||3),tie=o.tie||1,gap=o.gap||.008,n=Math.floor(len/gap),P=[],N=[],I=[],rows=3;
  for(let i=0;i<n;i++){const x0=-len/2+(i+.5)*len/n,bend=(r()-.5)*.012;
    for(let s=0;s<tie;s++){const side=tie>1?s/(tie-1)-.5:0,w=(o.w||.0021)*(.8+r()*.5),l=out*(.8+r()*.2),lean=side*gap*(.45+r()*.35)+bend+(r()-.5)*.004,v=P.length/3,y0=.0072+r()*.0014;
      for(let j=0;j<=rows;j++){const t=j/rows,x=x0+side*gap*.35+lean*t*t+Math.sin(t*3+i)*.0012,z=-.004+(l+.004)*t,y=y0*(1-t)+.0022*t,W=w*(j===rows?.45:1);
        P.push(x-W,y-.0014,z,x,y+.0012,z,x+W,y-.0014,z);N.push(-.6,.8,0,0,1,0,.6,.8,0);}
      for(let j=0;j<rows;j++)for(let c=0;c<2;c++){const a=v+j*3+c,b=a+3;I.push(a,b,a+1,a+1,b,b+1);}}
    if(o.knot){const v=P.length/3,k=.0042,zc=o.knot,y=.006;[[k,0],[0,k*1.3],[-k,0],[0,-k*1.3]].forEach(q=>{P.push(x0+q[0],y-.002,zc+q[1]);N.push(q[0]*160,.5,q[1]*130);});P.push(x0,y+.0035,zc);N.push(0,1,0);for(let c=0;c<4;c++)I.push(v+4,v+(c+1)%4,v+c);}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(P.length/3*2),2));g.setIndex(I);return g;}
// loose threads on both ends: ends 'x' or 'z'
function fringe(k,ends,len,at,out,o){const a=threads(len,out,o),b=threads(len,out,Object.assign({},o,{seed:(o.seed||3)+9})),q=ends==='x'?Math.PI/2:0;
  k.add(k.merge(ends==='x'?[[a,at,0,0,0,q,0],[b,-at,0,0,0,-q,0]]:[[a,0,0,at],[b,0,0,-at,0,Math.PI,0]]),k.mat(o.colour||'#e2d6bd','matte'),0,0,0,{uv:false});}
// the rug itself; W and H are the drawing's pixels
function rug(k,key,w,d,W,H,draw,o){const m=k.pictureOf(key,W,H,draw,{roughness:.97});
  if(!m.bumpMap){m.bumpMap=m.map;m.bumpScale=(o&&o.bump)||.004;}   // the yarn's own light and dark also stands up a little
  return k.add(slab(w,d,o),m,0,0,0,{uv:false});}
// the bound edge: a few pixels of overcast stitching all round
function bind(s,W,H,c,px,o){o=o||{};s.save();s.strokeStyle=css(c);s.lineWidth=px*2;s.strokeRect(0,0,W,H);s.strokeStyle=css(mix(c,[0,0,0],.35),.6);s.lineWidth=px*2;s.setLineDash([1.6,3.4]);s.strokeRect(0,0,W,H);s.setLineDash([]);
  s.strokeStyle=css([0,0,0],.28);s.lineWidth=1.5;s.strokeRect(px,px,W-2*px,H-2*px);s.restore();}

/* ---------- storm: weather blown sideways across pale wool ---------- */
piece('rugStorm',{name:'Storm rug',cat:'rugs',on:'rug',w:2.6,d:1.8,h:.012,tint:'main',build(k){
  rug(k,'rugStorm',2.6,1.8,1024,709,(g,W,H,c)=>{tiles();
    const pale=mix(wool(c('soft')),[236,229,214],.3),dark=seen(pale,.35,wool(c('dark')),[238,230,214]),main=seen(pale,.24,wool(c('main')),mix(wool(c('main')),dark,.45)),warm=seen(pale,.1,wool(c('accent2')),dark),haze=mix(main,pale,.55),w=W/3|0,h=H/3|0,q=sheet(w,h),im=q.createImageData(w,h),d=im.data;
    const N=(x,y)=>clamp((noise(x,y)-.5)*1.9+.5,0,1);                                     // the soft noise, pulled apart to use the whole range
    for(let y=0,i=0;y<h;y++){const v=y/h;for(let x=0;x<w;x++,i+=4){const u=x/w;
      const bend=N(u*42+40,v*20)*26-u*16,Y=v*120+bend,X=u*150;                               // the wind: every streak leans a little and bends
      const sky=N(X*.32,Y*.55+17),long=N(X*.2+60,Y*1.7+31),thin=N(X*.55+9,Y*6.3),worn=N(X*3+33,Y*4.4+70);
      // two weather fronts, one low on the left and one high on the right, with calm between them
      const front=Math.exp(-Math.pow((v-.7+u*.18-(sky-.5)*.3)*4.2,2))*(1.05-u*.75)+Math.exp(-Math.pow((v-.22-(sky-.5)*.25)*5.2,2))*(.25+u*.85);
      const m=front*.62+long*.42+sky*.12,rag=(worn-.5)*.3+(thin-.5)*.34;
      let r=pale[0],e=pale[1],b=pale[2];const put=(p,t)=>{r+=(p[0]-r)*t;e+=(p[1]-e)*t;b+=(p[2]-b)*t;};
      put(haze,step(.36,.66,m+rag*.5)*.8);put(main,step(.56,.74,m+rag)*.92);put(dark,step(.76,.9,m+rag*.8+(thin-.5)*.12)*.94);
      put(warm,step(.62,.72,N(X*.24+120,Y*2.6+150)*.72+front*.12+rag*.35)*.85);
      put(pale,step(.6,.82,thin*.55+worn*.45)*(.35+.3*(1-front)));                            // threads worn back to the pale ground
      d[i]=r;d[i+1]=e;d[i+2]=b;d[i+3]=255;}}
    q.putImageData(im,0,0);const s=sheet(W,H);s.drawImage(q.canvas,0,0,W,H);
    yarn(g,W,H,s,{kx:3,ky:3,jx:4,jy:2,inner:PILE3,grain:.2,patch:.12,seed:4});});}});

/* ---------- kilim: worked out knot by knot, one square about a centimetre ---------- */
// a small eight-pointed star; returns 0 outside, 1 on its petals, 2 on the lines between them, 3 in the middle
const star=(x,y,r)=>{x=Math.abs(x);y=Math.abs(y);if(Math.max(x,y)>r&&x+y>r*1.42+.6)return 0;if(x+y<=1)return 3;return x===y||(x===0||y===0)&&x+y<r*1.42?2:1;};
// the nearest of n evenly spaced repeats along a border whose corner repeats sit at +-half: [distance from its middle, its number]
const beat=(q,half,n)=>{const p=2*half/n,i=Math.round((half-q)/p);return [Math.round(q-(half-i*p)),i];};
piece('rugKilim',{name:'Kilim rug',cat:'rugs',on:'rug',w:2.6,d:1.8,h:.012,tint:'accent',build(k){
  rug(k,'rugKilim',2.49,1.78,1024,732,(g,W,H,c)=>{
    const field=wool(c('accent')),cream=mix(wool(c('soft')),[242,232,208],.3),dark=wool(c('dark')),main=wool(c('main')),gold=wool(c('accent2')),line=seen(field,.2,dark,cream),
      cols=[field,cream,seen(field,.12,dark,mix(dark,[0,0,0],.4)),main,gold,line,mix(field,dark,.22)],F=0,C=1,D=2,M=3,G=4,L=5,S=6,nx=249,ny=179,cx=124,cy=89;
    const s=chart(W,H,nx,ny,cols,(i,j)=>{const X=Math.abs(i-cx),Y=Math.abs(j-cy),ex=cx-X,ey=cy-Y,e=Math.min(ex,ey),side=ey<ex,q=side?X:Y;   // q runs along the border, e across it
      if(e<2)return D;
      if(e<7){const t=e-2,p=((q+(side?0:3))%8+8)%8;return Math.abs(p-3.5)<4.4-t?C:F;}                       // sawtooth
      if(e<9)return D;
      if(e<27){const [u,n]=beat(q,side?cx-18:cy-18,side?10:7),v=e-18,a=Math.abs(u),z=star(u,v,5),corner=ex<27&&ey<27;
        if(z)return z===2?D:z===3?(n%3===1?C:F):[C,G,M][n%3]===M&&apart(cols[M],cols[D])<.12?F:[C,G,M][n%3];
        if(!corner){const t=10.6-a;if(t<1.2&&Math.abs(v)<7&&(v+20)%3!==0)return F;if(t<3.2&&Math.abs(v)<=1)return C;}
        return Math.abs(v)===8?((q+n)%2?D:C):D;}
      if(e<29)return C;
      if(e<34){const p=(q%6+6)%6,t=Math.abs(e-31);return Math.abs(p-3)+t<=2?(Math.floor(q/6)%2?F:D):G;}
      if(e<36)return D;
      // the field: three lozenges, edged with steps and hooks
      const Z=X>29?X-58:X,x=Math.abs(Z),t=Math.floor(x/2)*2*1.62+Y,m=X>29,ring=[G,M];
      if(t<=48){
        if(t>45)return D;if(t>41)return C;if(t>38)return (Y%4<2)?D:C;if(t>36)return D;
        if(t>22){if(t>32)return m?G:M;if(t>30)return D;return Y%8<4&&t>26?C:(m?M:G);}
        if(t>19)return D;if(t>16)return C;
        const z=star(Z,Y,5);if(z)return z===2?F:z===3?D:C;return F;}
      if(t<=55&&Y<46&&x>2&&(Y%7<2||t>52&&Y%7<4))return L;                                   // hooks
      const ux=Math.abs(X-29),uy=Math.abs(Y-46);                                                         // small stars between the lozenges
      const w=star(ux,uy,4);if(w&&Y<53)return w===2?S:w===3?D:C;
      if(ux===0&&Y<12&&Y%3===0)return C;
      if(X>74){const v=star(X-83,Y-46,4);if(v)return v===2?S:v===3?D:G;const e2=star(X-83,Y-27,3);if(e2)return e2===2?S:C;}
      return (i*3+j*5)%23===0?S:F;});
    yarn(g,W,H,s,{kx:3,ky:3,jx:1,jy:1,inner:RIB,grain:.17,patch:.1,abrash:.11,seed:2});},{r:.006,wob:.008});
  fringe(k,'x',1.76,1.241,.056,{tie:4,gap:.0205,knot:.01,seed:5});}});

/* ---------- arcs: long hooks that reach into one another ---------- */
piece('rugArcs',{name:'Arc rug',cat:'rugs',on:'rug',w:2.6,d:1.8,h:.012,tint:'soft',build(k){
  rug(k,'rugArcs',2.6,1.8,1024,709,(g,W,H,c)=>{
    const soft=wool(c('soft')),ground=mix(soft,wool(c('wood')),.1),C=['accent2','main','dark','accent'].map(r=>seen(ground,.13,wool(c(r)),mix(wool(c(r)),[0,0,0],.45))),camel=seen(ground,.13,mix(wool(c('wood')),soft,.25),mix(C[2],soft,.4)),cols=[C[0],C[1],C[2],camel,C[3]],s=sheet(W,H),
      u=W/2.6,P=.6*u,gap=.034*u,t=(P-4*gap)/4,r=t+1.5*gap,R=r+t,L=.372*u,per=L+P*.866+gap*.2,q=t+.5*gap;
    s.fillStyle=css(ground);s.fillRect(0,0,W,H);
    // one hook: the bend at (0,0), legs toward +x that end rounded around the neighbour's bend
    const hook=(x,y,f,col)=>{s.save();s.translate(x,y);s.scale(f,1);s.beginPath();s.moveTo(0,R);s.arc(0,0,R,Math.PI/2,Math.PI*1.5);s.lineTo(L,-R);
      s.arc(L,-R-.5*gap,q,Math.asin(.5*gap/q),Math.PI/2);s.lineTo(0,-r);s.arc(0,0,r,Math.PI*1.5,Math.PI/2,true);s.lineTo(L,r);s.arc(L,R+.5*gap,q,-Math.PI/2,-Math.asin(.5*gap/q));s.closePath();s.fillStyle=css(col);s.fill();
      s.lineWidth=1.2;s.strokeStyle=css(mix(col,[0,0,0],.4),.35);s.stroke();s.restore();};
    // colours go in an order that never puts two alike side by side
    const pick=(a,b)=>cols[(((a*2+b*3)%5)+5)%5];
    for(let a=-1;a<4;a++)for(let b=-1;b<5;b++){const x=(a+.32)*per-W*.02;hook(x,(b)*P,1,pick(a*2,b));hook(x+L,(b+.5)*P,-1,pick(a*2+1,b));}
    bind(s,W,H,mix(ground,wool(c('wood')),.35),5);
    yarn(g,W,H,s,{kx:3,ky:3,jx:1,jy:1,inner:PILE3,grain:.2,patch:.12,abrash:.05,seed:9});});}});

/* ---------- ulzii: a Mongolian shirdeg, quilted white felt with darker felt sewn on and every edge corded ---------- */
// a horn of the ever ugalz (horn scroll): grows from (x,y) toward `dir`, then curls to `side` and ends in a bead. Returns its outline
function horn(x,y,dir,side,len,w0,w1,turn){const n=46,mid=[],L=[],R=[];let a=dir,X=x,Y=y;
  for(let i=0;i<=n;i++){const t=i/n;mid.push([X,Y,a,t]);a=dir+side*turn*Math.pow(t,1.55);const s=len/n*(1.45-1.02*t);X+=Math.cos(a)*s;Y+=Math.sin(a)*s;}
  mid.forEach(q=>{const t=q[3],w=(w0+(w1-w0)*t)*(1+.18*Math.sin(t*Math.PI))/2;L.push([q[0]-Math.sin(q[2])*w,q[1]+Math.cos(q[2])*w]);R.push([q[0]+Math.sin(q[2])*w,q[1]-Math.cos(q[2])*w]);});
  const p=new Path2D();L.concat(R.reverse()).forEach((q,i)=>i?p.lineTo(q[0],q[1]):p.moveTo(q[0],q[1]));p.closePath();const e=mid[n],b=new Path2D();b.arc(e[0],e[1],w1*.95,0,7);return [p,b];}
piece('rugFelt',{name:'Ulzii felt rug',cat:'rugs',on:'rug',w:2.4,d:1.7,h:.012,tint:'soft',build(k){
  rug(k,'rugFelt',2.4,1.7,1024,725,(g,W,H,c)=>{tiles();
    const felt=mix(wool(c('soft')),[238,229,210],.25),dark=seen(felt,.22,mix(wool(c('dark')),wool(c('wood2')),.15),[74,54,40],[236,226,204]),camel=seen(felt,.12,mix([176,132,84],felt,.12),mix(dark,felt,.4)),
      cord=mix(felt,[255,250,238],lum(felt)>110?.55:.35),s=sheet(W,H,true),groove=mix(felt,[40,28,18],.55),cx=W/2,cy=H/2;
    s.lineCap='round';s.lineJoin='round';s.fillStyle=css(felt);s.fillRect(0,0,W,H);
    // a line of quilting: the felt sinks along it, and the thread shows as short stitches
    const quilt=p=>{s.setLineDash([]);[[15,.07],[8,.1],[3.6,.17]].forEach(q=>{s.lineWidth=q[0];s.strokeStyle=css(groove,q[1]);s.stroke(p);});s.save();s.translate(1.6,1.8);s.lineWidth=2;s.strokeStyle=css([255,252,244],.3);s.stroke(p);s.restore();
      s.lineCap='butt';s.lineWidth=1.9;s.strokeStyle=css(camel);s.setLineDash([5.5,3.2]);s.stroke(p);s.setLineDash([]);s.lineCap='round';};
    // two-ply cord laid along a path
    const lay=(p,w)=>{s.setLineDash([]);s.lineWidth=w+1.6;s.strokeStyle=css(groove,.55);s.stroke(p);s.lineWidth=w;s.strokeStyle=css(cord);s.stroke(p);s.lineCap='butt';s.lineWidth=w-1.2;s.setLineDash([1.7,2.9]);s.strokeStyle=css(camel);s.stroke(p);s.setLineDash([]);s.lineCap='round';};
    // felt sewn on: a soft shadow, the cord round its edge, then the dark felt
    const sew=list=>{s.save();s.translate(2,2.6);s.lineWidth=8;s.strokeStyle=css(groove,.22);list.forEach(p=>s.stroke(p));s.restore();list.forEach(p=>lay(p,5.4));s.fillStyle=css(dark);list.forEach(p=>s.fill(p));};
    const E=62,F=E+16,rect=(e,r)=>{const p=new Path2D();const w=W-2*e,h=H-2*e;p.moveTo(e+r,e);p.arcTo(e+w,e,e+w,e+h,r);p.arcTo(e+w,e+h,e,e+h,r);p.arcTo(e,e+h,e,e,r);p.arcTo(e,e,e+w,e,r);p.closePath();return p;};
    // the field, quilted in lozenges; the middle and the corners are left for the ornaments
    s.save();{const m=new Path2D();m.rect(F,F,W-2*F,H-2*F);m.arc(cx,cy,186,0,7);s.clip(m,'evenodd');const p=new Path2D(),a=46,b=34.5;for(let i=-20;i<=20;i++){p.moveTo(cx+i*a*2-W,cy-W*b/a);p.lineTo(cx+i*a*2+W,cy+W*b/a);p.moveTo(cx+i*a*2+W,cy-W*b/a);p.lineTo(cx+i*a*2-W,cy+W*b/a);}quilt(p);}s.restore();
    // ornaments sit on smooth felt with quilting that follows their outline
    const plain=(p,w)=>{s.lineWidth=w;s.strokeStyle=css(felt);s.stroke(p);s.fillStyle=css(felt);s.fill(p);};
    const corners=[[F,F,1,1],[W-F,F,-1,1],[W-F,H-F,-1,-1],[F,H-F,1,-1]];
    // the horn scroll itself: two horns with a bud between them, growing toward +x
    const scroll=()=>{const tip=new Path2D();tip.moveTo(34,0);tip.bezierCurveTo(48,-15,66,-10,88,0);tip.bezierCurveTo(66,10,48,15,34,0);return [...horn(0,-7,-.3,-1,178,17,7.5,5.7),...horn(0,7,.3,1,178,17,7.5,5.7),tip];};
    corners.forEach(q=>{s.save();s.translate(q[0],q[1]);s.scale(q[2],q[3]);
      const z=new Path2D();z.moveTo(0,0);z.lineTo(244,0);z.bezierCurveTo(232,60,196,66,146,146);z.bezierCurveTo(66,196,60,232,0,244);z.closePath();s.fillStyle=css(felt);s.fill(z);const z2=new Path2D();z2.moveTo(244,6);z2.bezierCurveTo(232,60,196,66,146,146);z2.bezierCurveTo(66,196,60,232,6,244);quilt(z2);
      s.translate(57,57);s.rotate(Math.PI/4);const stem=new Path2D();stem.moveTo(5,-14);stem.bezierCurveTo(-16,-11,-26,-20,-26,-52);stem.lineTo(-69,0);stem.lineTo(-26,52);stem.bezierCurveTo(-26,20,-16,11,5,14);stem.closePath();sew([...scroll(),stem]);s.restore();});
    // the middle: a ring, the endless knot inside it and a pair of horns on each side
    {const o=new Path2D();o.arc(cx,cy,186,0,7);plain(o,6);quilt(o);}
    [0,1,2,3].forEach(i=>{s.save();s.translate(cx,cy);s.rotate(i*Math.PI/2);const up=i%2;s.translate(up?168:172,0);const f=up?.6:1.12;s.scale(f,f);
      const z=new Path2D();z.ellipse(64,0,86,86,0,0,7);plain(z,4);quilt(z);
      sew(scroll());s.restore();});
    {const o=new Path2D();o.arc(cx,cy,158,0,7);plain(o,30);const ring=new Path2D();ring.arc(cx,cy,164,0,7);ring.closePath();ring.arc(cx,cy,146,0,7,true);ring.closePath();
      const a=new Path2D(),b=new Path2D();a.arc(cx,cy,165,0,7);b.arc(cx,cy,145,0,7);s.lineWidth=22;s.strokeStyle=css(dark);const m=new Path2D();m.arc(cx,cy,155,0,7);s.stroke(m);lay(a,5.4);lay(b,5.4);const q=new Path2D();q.arc(cx,cy,131,0,7);quilt(q);}
    /* the ulzii: three lines each way, woven over and under, joined outside into one endless strand:
       two loops on each side and a point at the top and the bottom, standing on its corner */
    {const u=43,w=17,e=u+31,p=new Path2D(),q=[[-e,-u],[e,-u],[e,-e],[u,-e],[u,e],[0,e],[0,-e],[-u,-e],[-u,e],[-e,e],[-e,u],[e,u],[e,0],[-e,0]];
      p.moveTo(0,-u);for(let i=1;i<=q.length;i++){const a=q[i%q.length],b=q[(i+1)%q.length];p.arcTo(a[0],a[1],b[0],b[1],9);}p.closePath();
      const strand=(p,b,q)=>{s.lineCap='butt';s.lineWidth=w+9;s.strokeStyle=css(groove,b);s.stroke(p);s.lineWidth=w+6.4;s.strokeStyle=css(cord);s.stroke(p);s.setLineDash([1.7,2.9]);s.strokeStyle=css(camel);s.stroke(p);s.setLineDash([]);s.lineWidth=w;s.strokeStyle=css(dark);s.stroke(q||p);};
      s.save();s.translate(cx,cy);s.rotate(-Math.PI/4);strand(p,.4);
      for(let i=0;i<3;i++)for(let j=0;j<3;j++){const x=(j-1)*u,y=(i-1)*u,l=w/2+5.5,m=(i+j)%2,bar=n=>{const o=new Path2D();o.moveTo(x-(m?0:n),y-(m?n:0));o.lineTo(x+(m?0:n),y+(m?n:0));return o;};strand(bar(l),.5,bar(l+3));}
      s.restore();}
    // the border: dark felt with the hammer pattern (alkhan khee) let into it in white, between two cords
    s.lineCap='butt';s.lineJoin='miter';s.strokeStyle=css(dark);s.lineWidth=E-14;s.strokeRect((E-14)/2+10,(E-14)/2+10,W-E-6,H-E-6);
    {const y0=17,A=60;[[W,0,0,0],[H,W,0,1],[W,W,H,2],[H,0,H,3]].forEach(q=>{s.save();s.translate(q[1],q[2]);s.rotate(q[3]*Math.PI/2);const n=Math.round((q[0]-2*A)/32),v=(q[0]-2*A)/n/4,u=7.6,p=new Path2D();p.moveTo(A,y0+4*u);
        for(let i=0;i<n;i++)[[1.5,4],[1.5,2],[.5,2],[.5,0],[3.5,0],[3.5,2],[2.5,2],[2.5,4],[4,4]].forEach(z=>p.lineTo(A+(i*4+z[0])*v,y0+z[1]*u));s.lineWidth=3.7;s.strokeStyle=css(cord);s.stroke(p);
        const b=new Path2D();b.rect(y0,y0,4*u,4*u);b.moveTo(y0+2*u,y0+u*.7);b.lineTo(y0+3.3*u,y0+2*u);b.lineTo(y0+2*u,y0+3.3*u);b.lineTo(y0+u*.7,y0+2*u);b.closePath();s.lineWidth=3.2;s.stroke(b);s.restore();});}
    lay(rect(E-3,8),5.6);lay(rect(9,10),5.6);
    yarnFelt(g,W,H,s);},{r:.03,wob:.007,bump:.006});}});


/* ---------- plain wool with a border ---------- */
piece('rugPlain',{name:'Bordered wool rug',cat:'rugs',on:'rug',w:2.4,d:1.7,h:.012,tint:'soft',build(k){
  rug(k,'rugPlain',2.4,1.7,1024,725,(g,W,H,c)=>{tiles();
    const soft=wool(c('soft')),field=mix(soft,[214,198,172],.12),edge=seen(field,.36,mix(wool(c('main')),wool(c('dark')),.18),wool(c('dark')),[238,230,212]),thin=seen(field,.1,wool(c('accent2')),edge),s=sheet(W,H);
    s.fillStyle=css(field);s.fillRect(0,0,W,H);
    // broken twill: short diagonal floats that turn back every few centimetres
    s.lineWidth=1.5;const m=30;for(let i=-H/m-1;i<W/m+1;i++){const x=i*m;for(let y=-m;y<H+m;y+=6){s.strokeStyle=css(mix(field,[70,55,40],.5),.2);s.beginPath();s.moveTo(x,y);s.lineTo(x+m/2,y+m/2);s.lineTo(x+m,y);s.stroke();}}
    const band=(e,w,col)=>{s.lineWidth=w;s.strokeStyle=css(col);s.strokeRect(e+w/2,e+w/2,W-2*e-w,H-2*e-w);};
    band(0,46,mix(field,edge,.1));band(46,20,edge);band(76,5,thin);
    [[46,.3],[66,.35],[76,.2],[81,.2]].forEach(q=>{s.lineWidth=2;s.strokeStyle=css([0,0,0],q[1]);s.strokeRect(q[0],q[0],W-2*q[0],H-2*q[0]);});   // the pile is clipped lower along the lines
    bind(s,W,H,mix(field,edge,.55),5);
    yarn(g,W,H,s,{kx:3,ky:3,jx:1,jy:1,inner:PILE3,grain:.24,patch:.13,abrash:.05,seed:6});},{wob:.005});}});

/* ---------- stripes: a flat-woven cotton and wool dhurrie ---------- */
piece('rugStripe',{name:'Striped rug',cat:'rugs',on:'rug',w:2.4,d:1.7,h:.012,tint:'main',build(k){
  rug(k,'rugStripe',2.29,1.68,1024,751,(g,W,H,c)=>{
    const base=mix(wool(c('soft')),[243,235,216],.3),main=seen(base,.12,wool(c('main')),mix(wool(c('main')),[0,0,0],.35)),dark=seen(base,.2,wool(c('dark'))),gold=seen(base,.1,wool(c('accent2')),dark),pale=mix(base,main,.3),s=sheet(W,H),r=rng(31);
    s.fillStyle=css(base);s.fillRect(0,0,W,H);
    // half of the stripes, in centimetres from the middle out: [colour, width, 1 if two threads take turns]
    const run=[[main,17],[base,2],[dark,1.4],[base,1.2],[dark,.7,1],[base,8],[gold,2.6],[base,.9],[gold,.7,1],[base,7],[pale,9],[dark,1.6],[base,1.2],[main,.8,1],[base,6.5],[main,12],[base,1.4],[gold,1.4],[base,1.4],[dark,.8,1],[base,8.5],[dark,3.2],[base,30]],u=W/229;
    [1,-1].forEach(f=>{let x=0;run.forEach((q,i)=>{const w=q[1]*u*(i?1:.5);s.fillStyle=css(mix(q[0],[90,70,50],r()*.07));
      if(q[2])for(let y=0;y<H;y+=9)s.fillRect(W/2+(f>0?x:-x-w),y+(f>0?0:4),w,5);else{s.beginPath();const X=t=>W/2+f*t,e=()=>(r()-.5)*1.6;s.moveTo(X(x),0);for(let y=40;y<=H+40;y+=40)s.lineTo(X(x+(i?e():-1)),y);for(let y=H+40;y>=0;y-=40)s.lineTo(X(x+w+.6+e()),y);s.lineTo(X(x+w),0);s.fill();}x+=w;});});
    s.strokeStyle=css(mix(base,dark,.3),.8);s.lineWidth=5;s.beginPath();s.moveTo(0,0);s.lineTo(W,0);s.moveTo(0,H);s.lineTo(W,H);s.stroke();
    yarn(g,W,H,s,{kx:3,ky:3,jx:1,jy:2,inner:WARP,grain:.18,patch:.1,abrash:.08,turn:true,seed:11});},{r:.006,wob:.009});
  fringe(k,'x',1.66,1.141,.056,{tie:5,gap:.026,knot:.012,seed:8});}});

/* ---------- jute: a plait laid in rings and sewn ---------- */
piece('rugRound',{name:'Round jute rug',cat:'rugs',on:'rug',w:1.8,d:1.8,h:.012,tint:'cane',build(k){
  rug(k,'rugRound',1.8,1.8,1024,1024,(g,W,H,c)=>{tiles();
    const jute=mix(rgb(c('cane')),[184,142,92],.16),ring=seen(jute,.14,mix(wool(c('dark')),jute,.12),[60,46,34],[240,228,204]),im=g.createImageData(W,H),d=im.data,R=W/2,n=36,cw=R/n;
    // light across a strand, worked out once
    const lit=new Float32Array(256);for(let i=0;i<256;i++)lit[i]=.54+.5*Math.pow(Math.sin(Math.PI*Math.min(1,i/246)),.55);
    for(let y=0,i=0;y<H;y++){const Y=y+.5-R;for(let x=0;x<W;x++,i+=4){const X=x+.5-R,l=Math.sqrt(X*X+Y*Y);if(l>R+3){d[i]=jute[0];d[i+1]=jute[1];d[i+2]=jute[2];d[i+3]=255;continue;}
        const a=Math.atan2(Y,X)*.15915494+.5,q=l/cw,j=q|0,f=q-j,m=Math.abs(f-.5)*2;   // the j-th ring of the plait, f across it, m from its middle
        // strands lean in from both sides and meet in the middle, a half step apart
        const up=f<.5?0:1,N=Math.max(4,Math.round((j+.5)*cw*.5463)),p=a*N+m*.62+up*.5,P=p|0,s=p-P,id=(P%N)*2+up+j*37,h=BYTES[(id&255)<<8|(j&255)]/255,
          fib=BYTES[((s*9|0)+id*5&255)<<8|(a*N*4+m*7&255)]/255,big=NOISE[(y>>2)<<8|(x>>2)]-.5,dye=j===n-6||j===n-5||j===n-2,C=dye?ring:jute,t=1+(h-.5)*.09,
          v=lit[s*255|0]*(m>.8?1-(m-.8)*2.4:.99+.05*m)*(.9+h*.2)*(.93+fib*.14)*(1+big*.14);
        d[i]=C[0]*v*t;d[i+1]=C[1]*v;d[i+2]=C[2]*v/t;d[i+3]=255;}}
    g.putImageData(im,0,0);},{round:true,wob:.006,bump:.008});}});

/* ---------- a runner for the hall, knotted, with a chain of medallions ---------- */
piece('rugRunner',{name:'Hall runner',cat:'rugs',on:'rug',w:.75,d:2.2,h:.012,tint:'dark',build(k){
  rug(k,'rugRunner',.74,2.13,356,1024,(g,W,H,c)=>{
    const field=wool(c('dark')),cream=seen(field,.2,mix(wool(c('soft')),[240,228,202],.35),[62,50,42]),red=seen(field,.08,wool(c('accent')),mix(wool(c('accent')),cream,.3)),gold=seen(field,.1,wool(c('accent2')),mix(wool(c('accent2')),cream,.35)),main=mix(wool(c('main')),field,.12),
      cols=[field,cream,red,gold,main,mix(field,cream,.2),mix(red,field,.45)],F=0,C=1,R=2,G=3,M=4,S=5,Q=6,nx=117,ny=337,cx=58,cy=168;
    const s=chart(W,H,nx,ny,cols,(i,j)=>{const X=Math.abs(i-cx),Y=Math.abs(j-cy),ex=cx-X,ey=cy-Y,e=Math.min(ex,ey),side=ey<ex,q=side?X:Y;
      if(e<3)return Q;if(e<4)return C;
      if(e<18){if(ex<18&&ey<18){const z=star(ex-11,ey-11,4);return z?z===2?R:z===3?F:C:R;}                // corners
        const [u,n]=beat(q,side?cx-18:cy-18,side?4:16),v=e-11,a=Math.abs(u),b=Math.abs(v);                        // a vine that swings from side to side, a flower in each bend
        const w=Math.round(3.6*Math.cos(q*Math.PI/((side?20:18.75))));if(Math.abs(v-w)<1)return M;
        const t=a+Math.abs(v+(n%2?-1:1)*2.4);if(t<1.2)return F;if(t<3.6)return n%2?G:C;return b>6?Q:R;}
      if(e<19)return C;if(e<21)return F;if(e<22)return G;
      // five medallions down the middle, eight-sided and stepped
      const p=58,m=Math.round((j-cy)/p),y=Math.abs(j-cy-m*p),st=Math.floor(y/3)*3,o=Math.max(X,y*1.02,(X+st)*.74),odd=(m%2+2)%2;
      if(Math.abs(m)<=2&&o<=26){if(o>25)return C;if(o>23)return odd?R:G;if(o>22)return F;
        if(o>15){const a=(Math.abs(X-y)<2)||X<1.5||y<1.5;return a?C:(odd?G:R);}if(o>14)return F;if(o>12)return C;
        const z=star(X,y,6);if(z)return z===2?F:z===3?R:(X+y>5?C:G);return odd?R:M;}
      // small flowers and stems between them
      const yy=Math.abs(Math.abs(j-cy-m*p)-29),z=star(X-27,yy,4);if(z)return z===2?F:z===3?R:G;const z2=star(X-13,yy,2);if(z2)return z2===3?F:C;if(X<=yy*.5&&yy<3)return R;if(X+yy<4)return M;
      return (i*5+j*3)%19===0?S:F;});
    yarn(g,W,H,s,{kx:3,ky:3,jx:1,jy:1,inner:PILE3,grain:.24,patch:.2,abrash:.14,seed:13});},{r:.006,wob:.007});
  fringe(k,'z',.725,1.062,.036,{gap:.0052,seed:4});}});

/* felt has no threads: matted fibres lying every way, soft lumps, and cut edges that are a little hairy */
let FIBRE=null;
function yarnFelt(g,W,H,s){tiles();if(!FIBRE){const f=sheet(256,256),r=rng(12);f.fillStyle='#808080';f.fillRect(0,0,256,256);f.lineWidth=.8;
    for(let i=0;i<2600;i++){const x=r()*256,y=r()*256,a=r()*6.3,l=6+r()*16,b=(r()-.5)*9;f.strokeStyle=r()<.5?'rgba(255,255,255,.2)':'rgba(0,0,0,.2)';for(const ox of [0,-256])for(const oy of [0,-256]){f.beginPath();f.moveTo(x+ox,y+oy);f.quadraticCurveTo(x+ox+Math.cos(a)*l/2-Math.sin(a)*b,y+oy+Math.sin(a)*l/2+Math.cos(a)*b,x+ox+Math.cos(a)*l,y+oy+Math.sin(a)*l);f.stroke();}}
    const q=f.getImageData(0,0,256,256).data;FIBRE=new Float32Array(65536);for(let i=0;i<65536;i++)FIBRE[i]=q[i*4]/128-1;}
  const a=s.getImageData(0,0,W,H).data,im=g.createImageData(W,H),d=im.data;
  for(let y=0,i=0;y<H;y++)for(let x=0;x<W;x++,i+=4){const f=FIBRE[(y&255)<<8|(x&255)],n=(y&255)<<8|(x+70&255),lump=NOISE[(y>>1&255)<<8|(x>>1)+31&255]-.5,big=NOISE[(y>>2&255)<<8|(x>>2&255)]-.5;
      let sx=x+Math.round(f*2),sy=y+Math.round((NOISE[n]-.5)*3);if(sx<0)sx=0;else if(sx>=W)sx=W-1;if(sy<0)sy=0;else if(sy>=H)sy=H-1;const q=(sy*W+sx)*4,v=.93+f*.2+lump*.16+big*.14+(BYTES[(y*57&255)<<8|(x*31+y*7&255)]-128)*.00028;d[i]=a[q]*v;d[i+1]=a[q+1]*v;d[i+2]=a[q+2]*v;d[i+3]=255;}
  g.putImageData(im,0,0);}
})();
