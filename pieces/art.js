/* Pictures for the walls, painted by code when they are first hung: an ink horse, the steppe, a lake, prints and paintings,
   a wall of small frames, and a frame for the visitor's own photograph. Frames and mats are real mouldings, with the picture set back behind them.
   Pictures that take the palette's colours use k.pictureOf; landscapes and the ink horse keep their own. */
(function(){
'use strict';

/* ---------- colour and chance ---------- */
const rgb=c=>{const n=parseInt(c.slice(1),16);return [n>>16&255,n>>8&255,n&255];};
const mix=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
const css=(c,a)=>'rgba('+Math.round(c[0])+','+Math.round(c[1])+','+Math.round(c[2])+','+(a==null?1:a)+')';
const lum=c=>c[0]*.3+c[1]*.59+c[2]*.11,WHITE=[255,252,244],BLACK=[18,14,12];
const apart=(a,b)=>(Math.abs(lum(a)-lum(b))*1.4+Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])*.4)/255;
function rng(s){return()=>{s=(s+0x6D2B79F5)|0;let t=Math.imul(s^(s>>>15),1|s);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296;};}
const clamp=(v,a,b)=>v<a?a:v>b?b:v,step=(a,b,v)=>{v=clamp((v-a)/(b-a),0,1);return v*v*(3-2*v);};
// a colour that runs through a list of [position, colour]
const ramp=(list,t)=>{let i=1;while(i<list.length-1&&t>list[i][0])i++;const a=list[i-1],b=list[i];return mix(a[1],b[1],clamp((t-a[0])/(b[0]-a[0]),0,1));};

// soft noise that repeats every 256 units, stretched to use the whole of 0..1
let NOISE=null;
function tiles(){if(NOISE)return;const r=rng(41);NOISE=new Float32Array(65536);
  [[4,.36],[8,.27],[16,.18],[32,.12],[64,.07]].forEach(([p,a])=>{const l=new Float32Array(p*p);for(let i=0;i<l.length;i++)l[i]=r();const s=256/p;
    for(let y=0;y<256;y++){const Y=y/s,yi=Math.floor(Y),fy=Y-yi,v=fy*fy*(3-2*fy),r0=yi*p,r1=((yi+1)%p)*p;
      for(let x=0;x<256;x++){const X=x/s,xi=Math.floor(X),fx=X-xi,u=fx*fx*(3-2*fx),x1=(xi+1)%p,A=l[r0+xi],B=l[r0+x1],C=l[r1+xi],D=l[r1+x1];NOISE[y*256+x]+=a*(A+(B-A)*u+(C-A)*v+(A-B-C+D)*u*v);}}});
  for(let i=0;i<65536;i++)NOISE[i]=clamp((NOISE[i]-.5)*1.9+.5,0,1);}
function noise(x,y){const xi=Math.floor(x),yi=Math.floor(y),u=x-xi,v=y-yi,x0=xi&255,x1=xi+1&255,y0=(yi&255)<<8,y1=(yi+1&255)<<8,a=NOISE[y0|x0],b=NOISE[y0|x1],c=NOISE[y1|x0],d=NOISE[y1|x1];return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v;}

/* ---------- the painter's tools ---------- */
function sheet(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c.getContext('2d');}
// a ground worked out point by point on a small sheet and spread over the picture; f(u,v,x) gives [r,g,b]; x is the column on the small sheet
function ground(g,W,H,k,f){tiles();const w=Math.round(W*k),h=Math.round(H*k),q=sheet(w,h),im=q.createImageData(w,h),d=im.data;
  for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i+=4){const c=f((x+.5)/w,(y+.5)/h,x);d[i]=c[0];d[i+1]=c[1];d[i+2]=c[2];d[i+3]=255;}q.putImageData(im,0,0);g.imageSmoothingQuality='high';g.drawImage(q.canvas,0,0,W,H);}
// the surface under the paint: paper tooth or canvas threads, laid over the finished picture
const SURF={};
function surface(g,W,H,kind,a){tiles();if(!SURF[kind]){const q=sheet(256,256),im=q.createImageData(256,256),d=im.data,r=rng(8),l=new Float32Array(16384).map(()=>r()-.5),at=(x,y)=>l[(y&127)<<7|(x&127)],
      soft=(x,y)=>{const a=x&1?.5:0,b=y&1?.5:0,X=x>>1,Y=y>>1;return (at(X,Y)*(1-a)+at(X+1,Y)*a)*(1-b)+(at(X,Y+1)*(1-a)+at(X+1,Y+1)*a)*b;};
    for(let y=0,i=0;y<256;y++)for(let x=0;x<256;x++,i+=4){let v;if(kind==='canvas'){const o=(x>>1)+(y>>1)&1;v=128+(o?1:-1)*20+((x&1)+(y&1)-1)*16+(r()-.5)*36+soft(x,y)*30;}else v=128+(r()-.5)*56+soft(x,y)*84;
      d[i]=d[i+1]=d[i+2]=v;d[i+3]=255;}q.putImageData(im,0,0);SURF[kind]=q.canvas;}
  g.save();g.globalCompositeOperation='soft-light';g.globalAlpha=a;g.fillStyle=g.createPattern(SURF[kind],'repeat');g.fillRect(0,0,W,H);g.restore();}
// a smooth curve through points, as a list of points about `gap` apart
function smoothly(pts,gap,closed){const out=[],n=pts.length,at=i=>closed?pts[(i+n)%n]:pts[clamp(i,0,n-1)];
  for(let i=0;i<(closed?n:n-1);i++){const a=at(i-1),b=at(i),c=at(i+1),d=at(i+2),m=Math.max(1,Math.round(Math.hypot(c[0]-b[0],c[1]-b[1])/gap));
    for(let j=0;j<m;j++){const t=j/m,t2=t*t,t3=t2*t;out.push(b.map((_,q)=>.5*(2*b[q]+(c[q]-a[q])*t+(2*a[q]-5*b[q]+4*c[q]-d[q])*t2+(3*b[q]-a[q]-3*c[q]+d[q])*t3)));}}
  if(!closed)out.push(pts[n-1].slice());return out;}
const trace=(g,pts,closed)=>{g.beginPath();pts.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));if(closed)g.closePath();};
const shape=(g,pts,fill,gap)=>{trace(g,smoothly(pts,gap||5,true),true);g.fillStyle=fill;g.fill();};
/* a loaded brush dragged through points: many hairs, each with its own tone, lifting off where the paint runs dry.
   o: r (random numbers), a (cover), vary (tone), hair (pixels a hair), wide(t), dry(t) 0..1 along the stroke */
function brush(g,pts,w,col,o){tiles();const r=o.r,p=smoothly(pts,o.gap||9),m=p.length,n=Math.max(3,Math.round(w/(o.hair||2.4))),vary=o.vary==null?.22:o.vary,nor=p.map((q,i)=>{const a=p[Math.max(0,i-1)],b=p[Math.min(m-1,i+1)],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1;return [-(b[1]-a[1])/l,(b[0]-a[0])/l];});
  g.lineCap='round';g.lineJoin='round';
  for(let i=0;i<n;i++){const u=(i+.2+r()*.6)/n-.5,s=r()*200,e=(r()-.5)*2*vary,from=Math.floor(r()*(o.ragged||0)*m),to=m-Math.floor(r()*(o.ragged||0)*m);g.strokeStyle=css(e>0?mix(col,WHITE,e):mix(col,o.shade||BLACK,-e),o.a==null?.9:o.a);g.lineWidth=w/n*(1.15+r()*.8);
    g.beginPath();let on=false;for(let j=from;j<to;j++){const t=j/(m-1||1),W=w*(o.wide?o.wide(t):1)*u;if(o.dry&&noise(j*2.6+s,s+u*30)<o.dry(t)){on=false;continue;}const x=p[j][0]+nor[j][0]*W,y=p[j][1]+nor[j][1]*W;if(on)g.lineTo(x,y);else{g.moveTo(x,y);on=true;}}g.stroke();}}
// watercolour: the same shape laid many times, thin, its edge wandering a little differently each time
function wash(g,pts,col,a,wander,r,n){n=n||9;const p=smoothly(pts,14,true);for(let i=0;i<n;i++){const s=r()*200;g.fillStyle=css(col,a/n*1.6);trace(g,p.map((q,j)=>[q[0]+(noise(q[0]*.16+s,q[1]*.16)-.5)*wander,q[1]+(noise(q[0]*.16,q[1]*.16+s)-.5)*wander]),true);g.fill();}
  g.strokeStyle=css(mix(col,BLACK,.25),a*.28);g.lineWidth=1.4;trace(g,p.map(q=>[q[0]+(noise(q[0]*.16+9,q[1]*.16)-.5)*wander,q[1]+(noise(q[0]*.16,q[1]*.16+9)-.5)*wander]),true);g.stroke();}
const dots=(g,n,r,f)=>{for(let i=0;i<n;i++)f(r(),r(),i);};

/* ---------- frames ---------- */
// a moulding swept round a rectangle with mitred corners. prof: [distance in from the outside edge, height off the wall], from the outside in.
// back: closed behind with a board, so that it throws the shadow of a picture and not of an empty frame
function moulding(w,h,prof,back){const T=window.THREE,P=[],N=[],U=[],I=[];
  [[1,0],[0,1],[-1,0],[0,-1]].forEach(d=>{const half=d[0]?w/2:h/2,len=d[0]?h/2:w/2;let run=.013*(d[0]+2*d[1]+4);
    for(let i=1;i<prof.length;i++){const a=prof[i-1],b=prof[i],di=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(di,dz)||1,n=[dz/l,di/l],v=P.length/3;
      [[a,-1],[a,1],[b,1],[b,-1]].forEach(q=>{const out=half-q[0][0],along=(len-q[0][0])*q[1];P.push(d[0]*out-d[1]*along,d[1]*out+d[0]*along,q[0][1]);N.push(d[0]*n[0],d[1]*n[0],n[1]);U.push(along+run*7,run+(q[0]===b?l:0));});
      I.push(v,v+1,v+2,v,v+2,v+3);run+=l;}});
  if(back){const v=P.length/3;[[-1,-1],[-1,1],[1,1],[1,-1]].forEach(q=>{P.push(q[0]*w/2,q[1]*h/2,.0005);N.push(0,0,-1);U.push(q[0]*w/2,q[1]*h/2);});I.push(v,v+1,v+2,v,v+2,v+3);}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setIndex(I);return g;}
const PROFILE={
  flat:(b,d)=>[[0,0],[0,d-.0025],[.0008,d-.0008],[.0025,d],[b-.002,d],[b-.0006,d-.0006],[b,d-.002],[b,.003]],
  round:(b,d)=>[[0,0],[0,d*.55],[b*.1,d*.8],[b*.27,d*.95],[b*.5,d],[b*.73,d*.95],[b*.9,d*.8],[b,d*.6],[b,.003]],
  // a gallery moulding: high at the outside, a hollow, then a small bead at the picture
  cove:(b,d)=>[[0,0],[0,d-.002],[.002,d],[b*.26,d],[b*.3,d-.002],[b*.38,d*.8],[b*.5,d*.64],[b*.66,d*.55],[b*.78,d*.53],[b*.8,d*.62],[b*.88,d*.66],[b*.96,d*.62],[b,d*.5],[b,.003]],
  // a tray that a canvas floats in
  tray:(b,d)=>[[0,0],[0,d-.0015],[.0015,d],[b*.45,d],[b*.45+.001,d-.001],[b*.45+.001,.004],[b*1.4,.004]]};
/* a framed picture. o: x,y its middle, w,h outside size, bar the frame's width, d its depth, role and finish of the frame, style,
   mat (or [sides, top, bottom]) the width of the mat, matColour, pic its material, uv its part of a shared sheet,
   parts a Map that collects the shapes by material instead of adding them, for a piece of many frames */
function framed(k,o){const x=o.x||0,y=o.y||0,b=o.bar||.018,d=o.d||.022,put=(g,m,x,y,z,shadow)=>{if(!o.parts)return k.add(g,m,x,y,z,{uv:false,shadow});if(!o.parts.has(m))o.parts.set(m,[]);o.parts.get(m).push([g,x,y,z]);};
  put(moulding(o.w,o.h,PROFILE[o.style||'flat'](b,d),true),k.mat(o.role||'wood',o.finish||'wood'),x,y,.001);
  let w=o.w-2*b,h=o.h-2*b,cy=y;
  if(o.mat){const m=Array.isArray(o.mat)?o.mat:[o.mat,o.mat,o.mat],z=o.pz||.008,c=.0022;   // a thick mat: its window is cut at a slant and shows the white core
    const W=w-2*m[0],H=h-m[1]-m[2];cy=y+(m[2]-m[1])/2;const T=window.THREE,s=new T.Shape(),hole=new T.Path();s.moveTo(-w/2,-h/2);s.lineTo(w/2,-h/2);s.lineTo(w/2,h/2);s.lineTo(-w/2,h/2);s.closePath();
    const dy=cy-y,X=W/2+c,Y=H/2+c;hole.moveTo(-X,-Y+dy);hole.lineTo(-X,Y+dy);hole.lineTo(X,Y+dy);hole.lineTo(X,-Y+dy);hole.closePath();s.holes.push(hole);
    put(new T.ShapeGeometry(s),k.mat(o.matColour||'#efe9dc','matte'),x,y,z+.0025);put(moulding(W+2*c,H+2*c,[[0,.0025],[c,0]]),k.mat('#fbf8f0','matte'),x,cy,z,false);w=W+.001;h=H+.001;
    put(plane(w,h,o.uv),o.pic,x,cy,z);return;}
  const e=o.style==='tray'?-.006:.001;put(plane(w+e,h+e,o.uv),o.pic,x,cy,o.pz||.012);}
// the picture itself. part: [x,y,w,h] of a shared sheet in pixels; the middle of it is shown, cropped to the opening's shape
function plane(w,h,part){const g=new window.THREE.PlaneGeometry(w,h);if(!part)return g;let [px,py,pw,ph]=part;const a=w/h;if(pw/ph>a){const n=ph*a;px+=(pw-n)/2;pw=n;}else{const n=pw/a;py+=(ph-n)/2;ph=n;}
  const u=g.attributes.uv,W=SHEET[0],H=SHEET[1];for(let i=0;i<4;i++)u.setXY(i,(px+1+u.getX(i)*(pw-2))/W,1-(py+1+(1-u.getY(i))*(ph-2))/H);return g;}

/* ---------- steppe: layered hills in the last light, a small herd ---------- */
piece('artSteppe',{name:'Steppe',cat:'art',on:'wall',w:.55,d:.024,h:.75,tint:'wood',build(k){
  const pic=k.picture('artSteppe',540,800,(g,W,H)=>{tiles();const r=rng(3),sky=[[0,rgb('#4f7d99')],[.13,rgb('#86a5ad')],[.24,rgb('#d3bf9c')],[.33,rgb('#eab273')],[.4,rgb('#e08a55')]],glow=rgb('#fbe3a8'),cloud=rgb('#efb58a'),dust=rgb('#e5a876'),
      // each ridge: where it stands, how much it rises, how fine its shape is, its colour in light and in shade
      L=[[.36,.03,26,'#c08f92','#80779a'],[.4,.036,20,'#cf9376','#6d6a8a'],[.452,.05,15,'#dc9a5c','#5b6070'],[.515,.055,11,'#dfa24a','#535a43'],[.6,.055,8,'#c98f34','#434c2a'],[.71,.05,7,'#a87a2c','#333c20'],[.86,.05,5,'#6d5a22','#1f2a18']].map(q=>[q[0],q[1],q[2],rgb(q[3]),rgb(q[4])]),
      w=Math.round(W*.5),rows=[];
    for(let x=0;x<w;x++){const u=(x+.5)/w;rows.push(L.map((q,l)=>q[0]-(noise(u*q[2]*2+l*47,l*31+5)-.5)*2*q[1]-(noise(u*q[2]*9+l*13,l*17)-.5)*q[1]*.16));}
    const at=(l,u,v,t)=>{if(l<0){const c=ramp(sky,v),b=noise(u*26+v*30,v*170+20),sun=Math.exp(-((u-.16)*(u-.16)*9+(v-.33)*(v-.33)*60));return mix(mix(c,cloud,step(.5,.8,b)*.75*step(.02,.18,v)),glow,sun*.95);}
      // folds in the ground, lit from low on the left
      const q=L[l],f=q[2]*7,X=u*f+t*f*2.6,Y=t*f*(3.4-l*.25)+l*40,s=.46+(noise(X-3,Y)-noise(X+3,Y))*(1.5-l*.1)+(noise(u*f*2.6,t*f*7+l*9)-.5)*.2,c=mix(q[4],q[3],clamp(s-t*1.2+.25*(.6-u),0,1));
      return mix(mix(c,glow,Math.max(0,.3-t*16)*(1-l/9)*(1.1-u*.7)),dust,(6-l)*.035);};
    ground(g,W,H,.5,(u,v,x)=>{const row=rows[x];let l=-1;for(let i=L.length-1;i>=0;i--)if(v>row[i]){l=i;break;}
      const t=l<0?0:v-row[l],c=at(l,u,v,t),edge=t*H*.5;return l>=0&&edge<1?mix(at(l-1,u,v,l?Math.max(0,v-row[l-1]):0),c,edge):c;});
    // grass, longer toward us
    dots(g,2600,r,(a,b)=>{const v=.6+b*.42,u=a,s=v-.5,lit=noise(u*22+v*30,v*60)>.5;g.strokeStyle=css(lit?mix(rgb('#e8b04e'),rgb('#8d7228'),r()*.8):mix(rgb('#232d14'),rgb('#5f5220'),r()*.6),.3+r()*.35);g.lineWidth=.7+s*1.5;const l=(3+r()*9)*s*3.2;g.beginPath();g.moveTo(u*W,v*H);g.quadraticCurveTo(u*W+l*.1,v*H-l*.7,u*W+l*(.2+r()*.3),v*H-l);g.stroke();});
    // the herd, with long shadows to the right
    [[.60,.633,1],[.645,.641,-1],[.685,.632,1],[.735,.645,1],[.56,.647,-1]].forEach((q,i)=>{const x=q[0]*W,y=q[1]*H,s=.95+i*.05,c=['#3a2218','#5b3320','#241b18','#6e4022','#c9a679'][i];g.fillStyle='rgba(38,40,22,.55)';g.beginPath();g.ellipse(x+15*s,y+1,17*s,1.7,.03,0,7);g.fill();
      g.save();g.translate(x,y);g.scale(s*q[2],s);g.fillStyle=g.strokeStyle=c;g.beginPath();g.ellipse(0,-7.4,6,2.7,.05,0,7);g.fill();g.lineWidth=1.3;g.beginPath();[-4.4,-3,3.4,4.8].forEach(l=>{g.moveTo(l,-7);g.lineTo(l+(l>0?.4:-.3),0);});g.stroke();
      g.lineWidth=2.6;g.beginPath();g.moveTo(-5,-8.6);if(i%2)g.lineTo(-9,-3);else g.lineTo(-9,-12.6);g.stroke();g.lineWidth=1.9;g.beginPath();if(i%2){g.moveTo(-9,-3);g.lineTo(-10.6,-.8);}else{g.moveTo(-9,-12.6);g.lineTo(-11.8,-11);}g.stroke();g.lineWidth=1.4;g.beginPath();g.moveTo(5.6,-8.6);g.quadraticCurveTo(7.6,-7,7.2,-3);g.stroke();
      g.strokeStyle='rgba(255,206,136,.8)';g.lineWidth=1;g.beginPath();g.moveTo(-4.6,-9.6);g.lineTo(4.6,-9.7);g.stroke();g.restore();});
    surface(g,W,H,'paper',.5);},{roughness:.85});
  framed(k,{w:.55,h:.75,bar:.016,d:.024,mat:[.052,.052,.064],pic});}});

/* ---------- night camp: gers under the stars, one door open on the lamp light ---------- */
// one ger seen from the front, w wide, standing with its middle at (x,y). open: the door lets the light out
function ger(g,x,y,w,open,r){const R=w/2,h=w*.27,rise=w*.2,cr=w*.085,sag=w*.045;g.save();g.translate(x,y);g.lineJoin='round';
  const wall=()=>{g.beginPath();g.moveTo(-R,-sag*.4);g.quadraticCurveTo(-R*1.015,-h*.5,-R*.975,-h);g.quadraticCurveTo(0,-h+sag*1.1,R*.975,-h);g.quadraticCurveTo(R*1.015,-h*.5,R,-sag*.4);g.quadraticCurveTo(0,sag*1.5,-R,-sag*.4);g.closePath();},
    roof=()=>{g.beginPath();g.moveTo(-R*1.0,-h*.97);g.quadraticCurveTo(-R*.55,-h-rise*.72,-cr,-h-rise);g.lineTo(cr,-h-rise);g.quadraticCurveTo(R*.55,-h-rise*.72,R*1.0,-h*.97);g.quadraticCurveTo(0,-h+sag*1.5,-R*1.0,-h*.97);g.closePath();};
  // starlight from the left, deep blue on the far side
  let q=g.createLinearGradient(-R,0,R,0);[[0,'#8b9cc4'],[.25,'#b7c1d8'],[.55,'#7584ad'],[1,'#2c3866']].forEach(c=>q.addColorStop(c[0],c[1]));wall();g.fillStyle=q;g.fill();
  g.save();wall();g.clip();for(let i=0;i<34;i++){const X=(r()*2-1)*R;g.strokeStyle=css(r()<.5?[225,230,244]:[40,52,96],.1);g.lineWidth=w*.012*(1+r()*2);g.beginPath();g.moveTo(X,-h);g.quadraticCurveTo(X+(r()-.5)*w*.03,-h*.5,X+(r()-.5)*w*.02,sag);g.stroke();}
  [.2,.5,.8].forEach(t=>{const Y=-h*t;g.lineWidth=Math.max(1,w*.009);g.strokeStyle='rgba(30,36,72,.6)';g.beginPath();g.moveTo(-R*1.02,Y);g.quadraticCurveTo(0,Y+sag*(1.9-t*.8),R*1.02,Y);g.stroke();g.strokeStyle='rgba(226,214,190,.5)';g.lineWidth*=.5;g.beginPath();g.moveTo(-R*1.02,Y-w*.004);g.quadraticCurveTo(0,Y-w*.004+sag*(1.9-t*.8),R*1.02,Y-w*.004);g.stroke();});g.restore();
  q=g.createLinearGradient(-R,-h-rise,R*.9,-h*.6);[[0,'#a9b6d4'],[.35,'#d3d9e6'],[.62,'#8d9bc1'],[1,'#323f70']].forEach(c=>q.addColorStop(c[0],c[1]));roof();g.fillStyle=q;g.fill();
  g.save();roof();g.clip();for(let i=-7;i<=7;i++){const X=i/7*R*1.02;g.strokeStyle='rgba(36,46,90,'+(.16+r()*.14)+')';g.lineWidth=Math.max(.8,w*.007);g.beginPath();g.moveTo(X,-h*.86);g.quadraticCurveTo(X*.62,-h-rise*.62,X*.16,-h-rise);g.stroke();}
  g.strokeStyle='rgba(28,36,76,.5)';g.lineWidth=w*.02;g.beginPath();g.moveTo(-R,-h*.955);g.quadraticCurveTo(0,-h+sag*1.35,R,-h*.955);g.stroke();g.restore();
  // the toono, the crown that lets the light out, and the stove pipe
  g.fillStyle='#4a2a1e';g.beginPath();g.ellipse(0,-h-rise,cr*1.15,cr*.36,0,0,7);g.fill();g.fillStyle=open?'#ffb959':'#8d6a4c';g.beginPath();g.ellipse(0,-h-rise-cr*.05,cr*.92,cr*.24,0,0,7);g.fill();
  g.strokeStyle='#4a2a1e';g.lineWidth=Math.max(.8,w*.006);g.beginPath();for(let i=-1;i<=1;i++){g.moveTo(i*cr*.45,-h-rise-cr*.28);g.lineTo(i*cr*.45,-h-rise+cr*.2);}g.stroke();
  g.strokeStyle='#1c2140';g.lineWidth=w*.022;g.lineCap='butt';g.beginPath();g.moveTo(cr*.5,-h-rise);g.lineTo(cr*.5,-h-rise-w*.1);g.stroke();g.strokeStyle='rgba(170,184,220,.6)';g.lineWidth=w*.006;g.beginPath();g.moveTo(cr*.5-w*.007,-h-rise);g.lineTo(cr*.5-w*.007,-h-rise-w*.1);g.stroke();
  // the door, painted orange
  const dw=w*.15,dh=h*.94,b=sag*.95;g.fillStyle='#5a2418';g.fillRect(-dw/2-w*.014,b-dh-w*.014,dw+w*.028,dh+w*.014);
  if(open){q=g.createLinearGradient(0,b-dh,0,b);q.addColorStop(0,'#ffe2a0');q.addColorStop(.6,'#ffc05a');q.addColorStop(1,'#e88a34');g.fillStyle=q;g.fillRect(-dw/2,b-dh,dw,dh);g.fillStyle='rgba(120,56,24,.5)';g.fillRect(-dw/2,b-dh*.34,dw*.42,dh*.2);g.fillRect(dw*.1,b-dh*.4,dw*.3,dh*.3);
    g.fillStyle='#b4502a';g.beginPath();g.moveTo(dw/2,b-dh);g.lineTo(dw/2+dw*.5,b-dh*.95);g.lineTo(dw/2+dw*.5,b+dh*.05);g.lineTo(dw/2,b);g.fill();g.strokeStyle='#e9a04f';g.lineWidth=1;g.strokeRect(dw*.6,b-dh*.84,dw*.28,dh*.28);g.strokeRect(dw*.6,b-dh*.44,dw*.28,dh*.3);}
  else{g.fillStyle='#5f3030';g.fillRect(-dw/2,b-dh,dw,dh);g.strokeStyle='#8a5548';g.lineWidth=Math.max(.7,w*.006);g.strokeRect(-dw*.34,b-dh*.88,dw*.68,dh*.32);g.strokeRect(-dw*.34,b-dh*.48,dw*.68,dh*.36);}
  g.restore();}
piece('artGers',{name:'Night camp',cat:'art',on:'wall',w:.55,d:.026,h:.75,tint:'dark',build(k){
  const pic=k.picture('artGers',540,800,(g,W,H)=>{tiles();const r=rng(19),sky=[[0,rgb('#0a1030')],[.3,rgb('#16235a')],[.52,rgb('#33508c')],[.63,rgb('#6f8fb0')],[.68,rgb('#a9b0a8')]],milk=rgb('#b9c3e6'),rose=rgb('#8a78b8'),[far0,far1,mid0,mid1,near0,near1,near2]=['#1d2c5a','#33477a','#121c44','#22315f','#243566','#0e1534','#3f5486'].map(rgb),hill=(u,l)=>.66-l*-.03-[.05,.035][l]*noise(u*[52,34][l]+l*80,l*40+11)-(l?0:.05*step(.55,.95,u));
    const w0=Math.round(W*.45),hills=[];for(let x=0;x<w0;x++)hills.push([hill((x+.5)/w0,0),hill((x+.5)/w0,1),.715+.012*noise((x+.5)/w0*30,3)]);
    ground(g,W,H,.45,(u,v,x)=>{const [h0,h1,h2]=hills[x];let q;
      if(v<h0+.004){q=ramp(sky,v);const d=(u-.12)*.82-(v-.06)*.62+(noise(u*40,v*60)-.5)*.13,b=Math.exp(-d*d*46)*step(.72,.2,v);if(b>.02){q=mix(q,rose,b*.3*noise(u*70+90,v*100+60));q=mix(q,milk,b*(.12+.62*noise(u*150+30,v*220)*noise(u*70+90,v*100+60)));}}
      if(v>h0&&v<h1+.004){const c=mix(far0,far1,noise(u*120+v*60,v*90)*.7);q=q?mix(q,c,clamp((v-h0)*W,0,1)):c;}
      if(v>h1&&v<=h2){const c=mix(mid0,mid1,noise(u*90,v*120)*.8);q=q?mix(q,c,clamp((v-h1)*W,0,1)):c;}
      if(v>h2){const t=(v-.71)/.29;q=mix(mix(near0,near1,t),near2,noise(u*60+v*90,v*330)*.4*(1-t*.6));}return q;});
    dots(g,760,r,(a,b)=>{const u=a,v=b*.6,d=(u-.12)*.82-(v-.06)*.62,near=Math.exp(-d*d*30);if(r()>.4+near*.7||v>hill(u,0))return;const s=Math.pow(r(),5)*1.7+.45;g.fillStyle=css(r()<.2?[255,220,180]:[232,238,255],(.35+r()*.65)*step(.62,.4,v));g.beginPath();g.arc(u*W,v*H,s,0,7);g.fill();
      if(s>1.75)for(let i=1;i<6;i++){g.fillStyle='rgba(200,216,255,.05)';g.beginPath();g.arc(u*W,v*H,s*(1+i*.6),0,7);g.fill();}});
    // smoke from the stove, leaning on the wind
    const smoke=(x,y,s)=>{for(let i=0;i<46;i++){const t=i/45,X=x+Math.pow(t,1.6)*110*s+Math.sin(t*9)*7*s*t,Y=y-t*170*s;g.fillStyle=css([188,198,226],.055*(1-t)+.006);g.beginPath();g.ellipse(X,Y,(3+t*21)*s,(4+t*15)*s,.5,0,7);g.fill();}};
    // a ger and the grass against the foot of its wall
    const stand=(x,y,w,open)=>{ger(g,x,y,w,open,r);for(let i=0;i<70;i++){const t=r()*2-1,u=x+t*w*.51,v=y+w*.045*(1-t*t)*.75+1.5,l=w*(.012+r()*.02);if(Math.abs(t)<.17)continue;g.strokeStyle=css(r()<.6?[20,30,68]:[58,76,126],.8);g.lineWidth=w*.005+.4;g.beginPath();g.moveTo(u,v);g.lineTo(u+(r()-.3)*l*.6,v-l);g.stroke();}};
    stand(W*.17,H*.735,W*.25,false);stand(W*.93,H*.752,W*.34,false);smoke(W*.965,H*.752-W*.21,.7);
    const X=W*.52,Y=H*.83,w=W*.6;
    g.save();g.globalCompositeOperation='screen';let q=g.createRadialGradient(X,Y-w*.1,4,X,Y-w*.1,w*.75);q.addColorStop(0,'rgba(255,170,80,.34)');q.addColorStop(1,'rgba(255,140,60,0)');g.fillStyle=q;g.fillRect(0,0,W,H);g.restore();
    smoke(X+w*.045,Y-w*.57,1);stand(X,Y,w,true);
    // light on the grass in front of the door
    g.save();g.globalCompositeOperation='screen';for(let i=0;i<9;i++){const s=1+i*.09;q=g.createLinearGradient(0,Y,0,Y+H*.16);q.addColorStop(0,'rgba(255,178,84,.13)');q.addColorStop(1,'rgba(220,110,40,0)');g.fillStyle=q;g.beginPath();g.moveTo(X-w*.07*s,Y+w*.035);g.lineTo(X+w*.08*s,Y+w*.035);g.lineTo(X+w*.3*s,H);g.lineTo(X-w*.24*s,H);g.fill();}g.restore();
    dots(g,1500,r,(a,b)=>{const u=a*W,v=(.735+b*.29)*H,s=(v/H-.7)*3.4,lit=Math.exp(-Math.pow((u-X)/(20+(v-Y)*1.6),2))*step(Y,Y+10,v),l=(3+r()*8)*s;if(v<Y+w*.03&&Math.abs(u-X)<w*.52||v<H*.76&&(u<W*.31||u>W*.75))return;g.strokeStyle=css(mix(r()<.5?rgb('#4a5f98'):rgb('#101a3e'),rgb('#ffb45e'),lit*.75),.3+lit*.25);g.lineWidth=.8+s*.5;g.beginPath();g.moveTo(u,v);g.quadraticCurveTo(u+l*.1,v-l*.6,u+l*(r()*.6-.1),v-l);g.stroke();});
    surface(g,W,H,'paper',.45);},{roughness:.8});
  framed(k,{w:.55,h:.75,bar:.018,d:.026,role:'dark',finish:'lacquer',mat:[.05,.05,.062],matColour:'#f0ece2',pic});}});

/* ---------- running horse: brush and ink ---------- */
piece('artHorse',{name:'Running horse',cat:'art',on:'wall',w:.55,d:.024,h:.75,tint:'dark',build(k){
  const pic=k.picture('artHorse',560,820,(g,W,H)=>{tiles();const r=rng(27),ink=rgb('#1b1715');
    const p0=rgb('#f1e8d6'),p1=rgb('#dccdb0');ground(g,W,H,.25,(u,v)=>mix(p0,p1,noise(u*40,v*60)*.45+.35*Math.pow(Math.abs(u-.5)*2,4)+.2*Math.pow(Math.abs(v-.5)*2,5)));
    // the horse is drawn on a sheet about 120 wide, then set on the paper
    const z=4.05,ox=W*.045,oy=H*.335,P=q=>[ox+q[0]*z,oy+q[1]*z],pts=l=>l.map(P),o=x=>Object.assign({r,vary:.1,hair:1.15,a:.7,ragged:.1,gap:7},x);
    // a stroke of ink: a wet core that thins out along the way, and the hairs of the brush round it
    const line=(l,w,x)=>{const c=o(x),p=smoothly(pts(l),7),m=p.length,L=[],R=[];p.forEach((q,i)=>{const t=i/(m-1),a=p[Math.max(0,i-1)],b=p[Math.min(m-1,i+1)],n=Math.hypot(b[0]-a[0],b[1]-a[1])||1,v=w*z*.42*(c.wide?c.wide(t):1)*(1-(c.dry?c.dry(t):0)*.9)*(1-Math.pow(Math.abs(t-.45)*1.75,8))+(r()-.5)*1.2;L.push([q[0]-(b[1]-a[1])/n*v,q[1]+(b[0]-a[0])/n*v]);R.push([q[0]+(b[1]-a[1])/n*v,q[1]-(b[0]-a[0])/n*v]);});
        g.fillStyle=css(ink,c.a*.8);trace(g,L.concat(R.reverse()),true);g.fill();brush(g,pts(l),w*z,ink,c);},
      pale=(l,a,wander)=>wash(g,pts(l),mix(ink,[92,84,80],.3),a,wander||13,r,8);
    horse(g,line,pale,pts,r,ink);
    // a red seal, cut with a simple knot
    const sx=W*.8,sy=H*.845,s=36;g.save();g.translate(sx,sy);g.rotate(-.03);g.fillStyle='rgba(176,42,32,.9)';trace(g,smoothly([[0,1],[s*.5,-1],[s,0],[s+1,s*.5],[s,s],[s*.5,s+1],[0,s],[-1,s*.5]],6,true),true);g.fill();g.strokeStyle='#f1e4cf';g.lineWidth=2.4;g.strokeRect(6,6,s-12,s-12);g.beginPath();g.moveTo(s/2,8);g.lineTo(s-8,s/2);g.lineTo(s/2,s-8);g.lineTo(8,s/2);g.closePath();g.moveTo(s*.34,s*.34);g.lineTo(s*.66,s*.66);g.moveTo(s*.66,s*.34);g.lineTo(s*.34,s*.66);g.stroke();g.restore();
    surface(g,W,H,'paper',.5);},{roughness:.92});
  framed(k,{w:.55,h:.75,bar:.013,d:.024,role:'dark',finish:'lacquer',mat:[.045,.045,.055],matColour:'#f3efe6',pic});}});
function horse(g,line,pale,pts,r,ink){
  // the two far legs, in thinner ink
  line([[42,44],[33,47],[22,43],[13,46],[5,50.5]],5.6,{a:.42,wide:t=>1-.72*Math.min(1,t*1.5)});line([[7,49.4],[3.6,52.2]],2.6,{a:.5,wide:t=>.7+.4*t});
  line([[75,42],[74,50],[82.5,57],[78,66],[73,72]],8,{a:.42,wide:t=>1-.76*Math.min(1,t*1.45)});line([[74,71],[71,74.2]],2.6,{a:.5,wide:t=>.7+.4*t});
  // the body in pale washes: light along the barrel, darker under it, at the shoulder and at the quarters
  pale([[26,14],[34,14],[46,21],[59,25],[71,23],[82,24.5],[89,33],[86,43],[77,45],[64,47],[50,49.5],[40,49],[33.5,41],[28,31],[25,24]],.17,12);
  pale([[43,40],[54,38],[66,36.5],[76,38],[80,44],[66,47.4],[52,49.6],[43,49]],.3,16);pale([[35,22],[45,22],[51,31],[49,45],[42,50],[35,41]],.34,12);pale([[70,24],[83,25],[90,34],[86,46],[77,47],[71,37]],.4,12);
  pale([[29,12.5],[25,12.4],[20.5,17.6],[14.4,25],[14.2,28.4],[17,29],[22.4,26.4],[26.6,25.6],[30,21]],.5,5);
  // head: brow and nose, the cheek, the muzzle and chin
  line([[27.5,12.8],[22.6,15.8],[17.8,21.4],[14.6,26]],3.6,{wide:t=>1.1-.4*t,dry:t=>.08+t*.3});line([[27.6,17],[27.4,22.6],[23,25.8],[18.4,26.8]],3.2,{a:.6,wide:t=>.5+Math.sin(t*3),dry:t=>.15+t*.35});line([[14.8,25],[13.8,27.6],[16.6,28.8]],2.7,{a:.75});
  // neck: the strong stroke under the mane and a lighter one along the throat
  line([[28,14],[36,17.5],[43,22],[50,28]],9,{wide:t=>.5+.8*t,dry:t=>.12+t*.42});line([[26,24],[30,31],[34.5,39],[41,46]],6.4,{a:.78,wide:t=>.5+.9*t,dry:t=>.1+.3*t});
  // shoulder, back, belly and quarters
  line([[48,22.6],[46,31],[41.5,41],[42,47.5]],7.4,{a:.6,wide:t=>.45+Math.sin(t*2.8)*.75,dry:t=>.3+.25*t});line([[47,22.6],[57,25.8],[68,23.4],[79,23.6],[87.5,29]],3.4,{wide:t=>.5+1.1*Math.sin(t*3),dry:t=>.18+.2*Math.sin(t*6)});
  line([[45,48.6],[56,49],[68,46],[77,42]],2.6,{a:.75,wide:t=>.5+Math.sin(t*3),dry:t=>.2+.2*t});
  line([[80,25],[88,31],[87,40],[80,47.5]],10.5,{wide:t=>.55+.8*Math.sin(t*2.9),dry:t=>.1+.42*t});line([[74,26],[72,34],[75,43]],5.5,{a:.5,dry:t=>.35});
  // near foreleg: lifted, the knee forward and the hoof tucked back
  line([[42,45],[37,49.5],[29.5,51.6]],7.6,{wide:t=>1.05-.56*t});line([[30,51],[32,57.5],[36.6,62.6]],3.3,{wide:t=>1-.25*t});line([[36,61.8],[39,65]],3.5,{a:.9,wide:t=>.75+.35*t});
  // near hind leg: driving off the ground
  line([[82,42],[83,49],[90.5,54]],8.6,{wide:t=>1.08-.62*t,dry:t=>.05});line([[89.6,53],[94.5,61.5],[98.5,67.4]],3.7,{wide:t=>1.05-.3*t});line([[97.8,66.6],[101.8,69.6]],3.6,{a:.9,wide:t=>.75+.35*t});
  // tail and mane: dry brush, pulled back by the wind
  [[[86.5,28],[96,22],[108,23],[119,31]],[[86.5,29],[97,26],[107,29],[115,38]],[[87,28.5],[95,24],[104,20],[114,21]]].forEach((l,i)=>line(l,[7,6,4][i],{ragged:.3,wide:t=>.4+1.2*Math.sin(Math.min(1,t*1.2)*2.5),dry:t=>.12+t*.62}));
  [[28,12.4],[31,13],[34.5,15],[38,17],[41.5,19],[45,21.4]].forEach((q,i)=>line([q,[q[0]+5,q[1]-6-i*.3],[q[0]+12,q[1]-7.4+i*.4],[q[0]+19+i,q[1]-3+i*.7]],3.6,{ragged:.35,wide:t=>1.1-.5*t,dry:t=>.1+t*.7}));
  line([[27.5,13],[23.5,13.6],[20,17.4]],2.6,{ragged:.3,dry:t=>t*.5});                                       // forelock
  line([[28.4,13.4],[28.6,8.6]],2.5,{wide:t=>1-.75*t});line([[26,13.4],[25,9.4]],2,{a:.7,wide:t=>1-.75*t});    // ears
  // the eye and the nostril are left as paper, with a touch of ink
  g.fillStyle='rgba(240,230,212,.9)';g.beginPath();const e=pts([[22.4,18.6],[14.9,26.4]]);g.ellipse(e[0][0],e[0][1],3.6,2.4,-.8,0,7);g.fill();g.fillStyle=css(ink);g.beginPath();g.arc(e[0][0]-.4,e[0][1],2.1,0,7);g.fill();g.fillStyle='rgba(240,230,212,.55)';g.beginPath();g.ellipse(e[1][0],e[1][1],2.4,1.2,-.8,0,7);g.fill();
  // dust under the hooves and a few drops of ink
  [[[60,77],[78,75.4],[100,76.4],[116,75]],[[2,58],[14,56.4],[24,58]],[[84,80],[99,79],[110,80]]].forEach((l,i)=>line(l,[4.4,2.6,2.6][i],{a:.13,ragged:.45,dry:t=>.62}));
  const d=pts([[108,72],[112,66],[106,64],[117,70],[63,72],[122,36],[58,8],[121,27]]);d.forEach((q,i)=>{g.fillStyle=css(ink,.5+r()*.4);g.beginPath();g.arc(q[0],q[1],.9+r()*2.4,0,7);g.fill();});
}

/* ---------- arches: a courtyard at noon, one opening behind another ---------- */
// paint an area by hand: the flat colour, then broad strokes of it a little lighter and darker, kept inside the outline
function gouache(g,path,col,r,o){o=o||{};g.save();path();g.clip();g.fillStyle=css(col);g.fillRect(0,0,o.W,o.H);const b=o.box||[0,0,o.W,o.H],n=o.n||18,w=o.w||34;
  for(let i=0;i<n;i++){const t=r(),v=(r()-.5)*(o.vary||.16),c=v>0?mix(col,WHITE,v):mix(col,o.shade||[40,26,40],-v),s=(r()-.5)*(o.tilt||24);if(o.up){const x=b[0]+t*b[2];brush(g,[[x,b[1]-10],[x+s,b[1]+b[3]*.5],[x+s*.6,b[1]+b[3]+10]],w,c,{r,a:.34,hair:3.4,vary:.07,gap:30,dry:()=>.42,ragged:.25});}
    else{const y=b[1]+t*b[3];brush(g,[[b[0]-10,y],[b[0]+b[2]*.5,y+s],[b[0]+b[2]+10,y+s*.6]],w,c,{r,a:.34,hair:3.4,vary:.07,gap:30,dry:()=>.42,ragged:.25});}}
  g.restore();}
piece('artArch',{name:'Arches',cat:'art',on:'wall',w:.55,d:.024,h:.75,tint:null,build(k){
  const pic=k.pictureOf('artArch',540,800,(g,W,H,c)=>{const r=rng(61),near=rgb(c('main')),mid=rgb(c('accent2')),far=rgb(c('accent')),pale=mix(rgb(c('soft')),WHITE,.35),dark=rgb(c('dark')),light=mix(pale,[255,226,176],.3),shade=mix(dark,[50,40,70],.35),
      wall=lum(near)>205&&lum(mid)>150?mix(near,dark,.12):near,O=x=>Object.assign({W,H,shade},x);
    // an arched opening: middle x, the floor, half width, height to the crown; wobble as if cut by eye
    const arch=(x,y,a,h)=>()=>{const s=y-h+a;g.beginPath();g.moveTo(x-a,y);g.lineTo(x-a-1,s+(y-s)*.5);g.lineTo(x-a,s);g.bezierCurveTo(x-a,s-a*.56,x-a*.55,s-a*1.005,x,s-a);g.bezierCurveTo(x+a*.56,s-a*1.0,x+a*1.005,s-a*.55,x+a,s);g.lineTo(x+a+1,s+(y-s)*.6);g.lineTo(x+a,y);g.closePath();},
      quad=(...p)=>()=>{trace(g,p,true);};
    const F=H*.79;                                                               // where the near wall meets the ground
    gouache(g,quad([0,0],[W,0],[W,H],[0,H]),wall,r,O({n:26,w:60,up:true,vary:.2}));
    // through the first arch: a sunlit court with a second wall
    const A=arch(W*.47,F,W*.3,H*.62),x2=W*.53,F2=H*.7;
    g.save();A();g.clip();
    gouache(g,quad([0,0],[W,0],[W,F2],[0,F2]),mix(mid,pale,.12),r,O({n:20,w:46,up:true}));
    // the shadow of the near wall climbs the second one on a slant
    gouache(g,quad([0,0],[W*.36,0],[W*.36,H*.3],[W*.29,H*.42],[W*.29,F2],[0,F2]),mix(mid,shade,.42),r,O({n:10,w:40,up:true}));
    const B=arch(x2,F2,W*.135,H*.36);
    g.save();B();g.clip();
    // through the second: evening sky, a far wall and the last small arch
    const sky=g.createLinearGradient(0,H*.32,0,H*.62);sky.addColorStop(0,css(mix(mix(pale,rgb('#7fa6bd'),.62),mid,.1)));sky.addColorStop(1,css(mix(light,rgb('#f2c79c'),.5)));g.fillStyle=sky;g.fillRect(0,0,W,H);
    gouache(g,quad([0,H*.5],[W,H*.5],[W,H*.69],[0,H*.69]),far,r,O({n:8,w:26}));gouache(g,quad([0,H*.5],[W,H*.5],[W,H*.507],[0,H*.507]),mix(far,WHITE,.35),r,O({n:1}));
    const C=arch(W*.565,H*.67,W*.042,H*.115);C();g.fillStyle=css(mix(far,shade,.72));g.fill();
    gouache(g,quad([0,H*.665],[W,H*.665],[W,H],[0,H]),mix(light,mid,.18),r,O({n:6,w:20}));
    g.restore();
    // the thickness of the second wall, seen on the right side of its opening
    g.save();B();g.clip();gouache(g,()=>{const a=W*.135,s=F2-H*.36+a;g.beginPath();g.moveTo(x2+a-15,F2);g.lineTo(x2+a-15,s);g.bezierCurveTo(x2+a-15,s-a*.5,x2+a*.5,s-a*.93,x2,s-a+6);g.lineTo(x2+a*2,s-a*2);g.lineTo(x2+a*2,F2);g.closePath();},mix(mid,WHITE,.42),r,O({n:4,w:18,up:true}));g.restore();
    // the floor of the court: warm light, with a long shadow lying across it
    gouache(g,quad([0,F2],[W,F2],[W,H],[0,H]),mix(light,mid,.1),r,O({n:14,w:22,box:[0,F2,W,H-F2]}));
    gouache(g,quad([0,F2],[W*.29,F2],[W*.6,H*.8],[0,H*.8]),mix(mix(light,mid,.25),shade,.5),r,O({n:5,w:20,box:[0,F2,W,H*.1]}));
    g.restore();
    // the thickness of the near arch: lit on the right, dark under the crown on the left
    {const a=W*.3,s=F-H*.62+a,x=W*.47;g.save();A();g.clip();
      gouache(g,()=>{g.beginPath();g.moveTo(x+a-40,F2+16);g.lineTo(x+a-40,s);g.bezierCurveTo(x+a-40,s-a*.46,x+a*.5,s-a*.86,x+6,s-a+20);g.lineTo(x,s-a*1.3);g.lineTo(x+a*1.4,s-a*1.3);g.lineTo(x+a*1.4,F);g.lineTo(x+a,F);g.closePath();},mix(wall,WHITE,lum(wall)>150?.55:.4),r,O({n:9,w:26,up:true}));
      gouache(g,()=>{g.beginPath();g.moveTo(x+6,s-a+20);g.bezierCurveTo(x-a*.5,s-a*.9,x-a+14,s-a*.5,x-a+14,s);g.lineTo(x-a+14,F);g.lineTo(x-a*1.4,F);g.lineTo(x-a*1.4,s-a*1.4);g.lineTo(x+6,s-a*1.4);g.closePath();},mix(wall,shade,.55),r,O({n:5,w:20,up:true}));g.restore();}
    // the ground in front, two steps up to the arch, light falling out through it
    gouache(g,quad([0,F],[W,F],[W,H],[0,H]),mix(wall,pale,.5),r,O({n:14,w:30,box:[0,F,W,H-F]}));
    [[.13,.86,0,.035],[.07,.92,.035,.04]].forEach((q,i)=>{const y=F+q[2]*H,h=q[3]*H;gouache(g,quad([W*q[0],y],[W*(q[1]-.04),y],[W*(q[1]-.04),y+h*.42],[W*q[0],y+h*.42]),mix(pale,light,.6),r,O({n:3,w:14,box:[0,y,W,h]}));gouache(g,quad([W*q[0],y+h*.42],[W*(q[1]-.04),y+h*.42],[W*(q[1]-.04),y+h],[W*q[0],y+h]),mix(mix(wall,pale,.35),shade,.38),r,O({n:3,w:12,box:[0,y,W,h]}));});
    gouache(g,quad([0,F],[W*.13,F],[W*.07,F+.075*H],[W*.2,H],[0,H]),mix(mix(wall,pale,.4),shade,.42),r,O({n:5,w:22,box:[0,F,W*.3,H-F]}));
    gouache(g,quad([W*.88,F+.075*H],[W,F+.055*H],[W,H],[W*.94,H]),mix(mix(wall,pale,.4),shade,.36),r,O({n:4,w:20,box:[W*.8,F,W*.2,H-F]}));
    // a pot with a small tree by the wall
    {const x=W*.885,y=F+.072*H;g.fillStyle=css(shade,.4);g.beginPath();g.ellipse(x+16,y,36,6,0,0,7);g.fill();shape(g,[[x-19,y-40],[x+19,y-40],[x+22,y-30],[x+13,y],[x-13,y],[x-22,y-30]],css(mix(far,dark,.15)));shape(g,[[x-19,y-40],[x-6,y-40],[x-6,y-2],[x-13,y],[x-22,y-30]],css(mix(far,WHITE,.25),.7));
      brush(g,[[x,y-40],[x-3,y-80],[x+2,y-118]],4,mix(dark,[90,60,40],.4),{r,hair:1.4});for(let i=0;i<110;i++){const a=r()*6.3,q=Math.sqrt(r()),lx=x+Math.cos(a)*q*31,ly=y-150+Math.sin(a)*q*44,l=mix(mix([52,84,58],dark,.25),r()<.45?[164,176,104]:[34,58,46],r()*.7*(lx<x?1:.5));g.fillStyle=css(l,.92);g.beginPath();g.ellipse(lx,ly,7+r()*4,3+r()*2,r()*3,0,7);g.fill();}}
    surface(g,W,H,'paper',.42);},{roughness:.88});
  framed(k,{w:.55,h:.75,bar:.02,d:.024,mat:[.045,.045,.055],pic});}});

/* ---------- cut paper: painted sheets, scissors and paste ---------- */
// a frond with rounded lobes on both sides of a bent stem, as scissors cut it: facets rather than true curves. Returns its outline
function frond(x,y,len,w,a,n,bend,r){const L=[],R=[],at=t=>{const b=a+bend*t*t;return [x+Math.cos(a+bend*t*.4)*len*t,y+Math.sin(a+bend*t*.4)*len*t,b];};
  const side=(s,out)=>{for(let i=0;i<n;i++){const t=(i+.5)/(n+.7),q=at(t),q0=at(i/(n+.7)),W=w*Math.pow(Math.sin(Math.PI*Math.min(1,.2+t*.74)),.7)*(.85+r()*.3),d=q[2]+s*(1.12-.28*t),nx=Math.cos(d),ny=Math.sin(d),half=len/n*(.4+r()*.05)*(i===n-1?.8:1),stem=w*(.13-.05*t);
      out.push([q0[0]-Math.sin(q0[2])*s*stem,q0[1]+Math.cos(q0[2])*s*stem]);[[.3,.42],[.72,.88],[.98,.62],[1.04,-.05],[.92,-.72],[.6,-.86],[.28,-.4]].forEach(e=>out.push([q[0]+nx*W*e[0]-ny*half*e[1]*s,q[1]+ny*W*e[0]+nx*half*e[1]*s]));}};
  side(1,L);side(-1,R);const e=at((n+.15)/(n+.7)),q=w*.17,tip=[[-.4,.45],[.7,.95],[1.55,.6],[1.8,0],[1.55,-.6],[.7,-.95],[-.4,-.45]].map(p=>[e[0]+Math.cos(e[2])*q*p[0]-Math.sin(e[2])*q*p[1],e[1]+Math.sin(e[2])*q*p[0]+Math.cos(e[2])*q*p[1]]);return smoothly(L.concat(tip,R.reverse()),7,true).map(p=>[p[0]+(r()-.5)*1.4,p[1]+(r()-.5)*1.4]);}
piece('artCut',{name:'Cut paper',cat:'art',on:'wall',w:.55,d:.022,h:.75,tint:null,build(k){
  const pic=k.pictureOf('artCut',600,840,(g,W,H,c)=>{const r=rng(23),soft=mix(rgb(c('soft')),WHITE,.45),main=rgb(c('main')),a1=rgb(c('accent')),a2=rgb(c('accent2')),dark=rgb(c('dark')),pale2=mix(a2,soft,.55),pale1=mix(main,soft,.6);
    g.fillStyle=css(soft);g.fillRect(0,0,W,H);
    // one sheet, pasted down: a thin shadow under it, brushed paint on it, a pale cut edge on the lit side
    const paste=(p,col,o)=>{o=o||{};let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;p.forEach(q=>{x0=Math.min(x0,q[0]);x1=Math.max(x1,q[0]);y0=Math.min(y0,q[1]);y1=Math.max(y1,q[1]);});
      g.save();g.shadowColor='rgba(40,28,30,.38)';g.shadowBlur=5;g.shadowOffsetX=2.2;g.shadowOffsetY=3;trace(g,p,true);g.fillStyle=css(col);g.fill();g.restore();
      gouache(g,()=>trace(g,p,true),col,r,{W,H,box:[x0,y0,x1-x0,y1-y0],n:o.n||Math.round(5+(x1-x0)*(y1-y0)/9000),w:o.w||30,up:o.up,vary:.2,shade:dark});
      g.save();trace(g,p,true);g.clip();g.strokeStyle=css(WHITE,.35);g.lineWidth=2;g.translate(1.2,1.4);trace(g,p,true);g.stroke();g.restore();},
      sheet4=(x,y,w,h)=>{const j=()=>(r()-.5)*7;return [[x+j(),y+j()],[x+w*.5,y+j()*.5],[x+w+j(),y+j()],[x+w+j()*.4,y+h*.5],[x+w+j(),y+h+j()],[x+w*.4,y+h+j()*.5],[x+j(),y+h+j()],[x+j()*.4,y+h*.6]];};
    // the sheets underneath
    paste(sheet4(26,26,286,372),pale2);paste(sheet4(306,22,270,254),main,{up:true});paste(sheet4(24,392,214,424),pale1,{up:true});paste(sheet4(232,470,344,346),a2);paste(sheet4(300,270,276,206),mix(soft,dark,lum(soft)>120?.06:.2));
    // the cut shapes
    const inkOn=(bg,l)=>l.reduce((b,q)=>apart(q,bg)>apart(b,bg)?q:b);
    paste(frond(176,372,330,96,-1.62,6,.28,r),inkOn(pale2,[a1,main]));
    paste(frond(520,262,212,62,-2.32,5,-.5,r),inkOn(main,[soft,a2]));
    paste(frond(120,800,372,78,-1.5,7,-.34,r),inkOn(pale1,[dark,a1]));
    paste(frond(300,770,300,92,-.62,6,-.5,r),inkOn(a2,[soft,dark,main]));
    const pebble=(x,y,a,b,t,n)=>smoothly(Array.from({length:n||7},(_,i)=>{const q=i/(n||7)*6.283,e=.86+r()*.3,X=Math.cos(q)*a*e,Y=Math.sin(q)*b*e;return [x+X*Math.cos(t)-Y*Math.sin(t),y+X*Math.sin(t)+Y*Math.cos(t)];}),9,true).map(p=>[p[0]+(r()-.5)*1.6,p[1]+(r()-.5)*1.6]);
    paste(pebble(438,372,56,52,.2),inkOn(soft,[a1,main,dark]),{w:22});paste(pebble(356,420,23,17,.7),a2,{w:14});paste(pebble(530,438,19,25,.3),dark,{w:14});paste(pebble(512,520,25,20,.1),mix(a1,dark,.1),{w:14});paste(pebble(270,74,21,26,.4),dark,{w:14});paste(pebble(60,446,17,21,-.3),a1,{w:14});paste(pebble(344,64,20,15,-.5),a2,{w:14});
    surface(g,W,H,'paper',.36);},{roughness:.93});
  framed(k,{w:.55,h:.75,bar:.014,d:.022,role:'dark',finish:'lacquer',mat:.03,matColour:'#f6f2e9',pic});}});

/* ---------- flowers: a full vase, laid on with a loaded brush ---------- */
piece('artBloom',{name:'Flowers',cat:'art',on:'wall',w:.55,d:.034,h:.75,tint:null,build(k){
  const pic=k.picture('artBloom',560,784,(g,W,H)=>{tiles();const r=rng(77);
    // the wall behind: broad scrubbed strokes, lighter on the left where the window is
    ground(g,W,H,.12,(u,v)=>mix(mix(rgb('#5c6152'),rgb('#23291f'),clamp(u*.75+v*.35-.1,0,1)),rgb('#8a8469'),noise(u*70,v*70)*.35*(1-u)));
    for(let i=0;i<90;i++){const x=r()*W,y=r()*H*.8,a=r()*6.3,l=60+r()*90,t=clamp(x/W*.8+y/H*.3,0,1);brush(g,[[x,y],[x+Math.cos(a)*l*.5+r()*14,y+Math.sin(a)*l*.5],[x+Math.cos(a)*l,y+Math.sin(a)*l]],40,mix(mix(rgb('#74765d'),rgb('#2a3026'),t),rgb('#6c5b45'),r()*.3),{r,a:.2,hair:2.6,dry:()=>.2,ragged:.35,gap:20,vary:.1});}
    // the table and its edge of light
    const ty=H*.815;fade(g,0,ty,W,H-ty,rgb('#a9764a'),rgb('#5b3522'));for(let i=0;i<34;i++){const y=ty+4+r()*(H-ty),x=r()*W*.8;brush(g,[[x-60,y],[x+80,y+(r()-.5)*6],[x+220,y+(r()-.5)*8]],13,mix(rgb('#c08d58'),rgb('#5f3a26'),clamp(x/W+r()*.4,0,1)),{r,a:.42,hair:2.4,dry:()=>.3,ragged:.3,gap:20});}
    const vx=W*.49,vb=H*.905;
    // shadow of the vase, lying to the right
    for(let i=0;i<7;i++){g.fillStyle='rgba(38,20,14,.13)';g.beginPath();g.ellipse(vx+60+i*8,vb-6,96+i*12,14+i*2.4,-.03,0,7);g.fill();}
    // the vase: stoneware, lit from the left
    const half=[[0,56],[.07,66],[.25,86],[.46,91],[.66,75],[.82,50],[.92,44],[1,52]],vh=H*.29,V=s=>half.map(q=>[vx+s*q[1],vb-q[0]*vh]),body=()=>{trace(g,smoothly(V(-1),6).concat(smoothly(V(1).reverse(),6)),true);};
    g.save();body();g.fillStyle='#7d8f97';g.fill();body();g.clip();for(let i=0;i<46;i++){const t=(i+.5)/46,q=t*2-1,c=ramp([[0,rgb('#7e8c90')],[.2,rgb('#c9d0cb')],[.36,rgb('#e9e6d8')],[.55,rgb('#9fb0b4')],[.8,rgb('#4f6470')],[1,rgb('#3c4b55')]],t+(r()-.5)*.08);brush(g,half.map(h=>[vx+q*h[1],vb-h[0]*vh]),9,c,{r,a:.55,hair:2.2,dry:()=>.18,vary:.1,gap:14});}
    for(let i=0;i<9;i++)brush(g,[[vx-90,vb-vh*(.36+i*.022)],[vx,vb-vh*(.33+i*.022)],[vx+90,vb-vh*(.36+i*.022)]],3,i%4===1?rgb('#3f5f78'):rgb('#8ca0a8'),{r,a:i%4===1?.75:.22,hair:1.3,dry:()=>.25});g.restore();
    // stems and leaves first, dark ones at the back
    const cx=W*.49,cy=H*.435,leaves=(n,tone,lo,hi)=>{for(let i=0;i<n;i++){const a=-Math.PI*(r()*1.06-.03),d=lo+r()*(hi-lo),x=cx+Math.cos(a)*d*1.02,y=cy+Math.sin(a)*d*.95+34,l=30+r()*46,b=a+(r()-.5)*1.1,c=mix(tone[0],tone[1],r());
        brush(g,[[x,y],[x+Math.cos(b)*l*.5+(r()-.5)*12,y+Math.sin(b)*l*.5],[x+Math.cos(b+.3)*l,y+Math.sin(b+.3)*l]],13+r()*10,c,{r,a:.9,hair:2.4,vary:.16,wide:t=>.12+1.05*Math.sin(Math.min(1,t*1.04)*Math.PI),dry:()=>.08,gap:10});}};
    for(let i=0;i<16;i++){const a=-Math.PI*(.1+i/15*.8),x=cx+Math.cos(a)*200,y=cy+Math.sin(a)*170+30;brush(g,[[vx+(i-7.5)*4,vb-vh+4],[mix([x],[vx],.45)[0],cy+60],[x,y]],3.4,mix(rgb('#2f3d25'),rgb('#6f7c44'),r()),{r,hair:1.3,a:.9});}
    leaves(42,[rgb('#1d2a1c'),rgb('#37482b')],60,232);leaves(30,[rgb('#4a5c33'),rgb('#7e8748')],70,216);
    // a flower with many petals: rings of short curved strokes, dark in the heart and light at the lip, brighter toward the window
    const bloom=(x,y,R,cols,tip,n)=>{tip=tip||0;g.fillStyle=css(mix(cols[0],[20,16,14],.45),.75);g.beginPath();g.ellipse(x+3,y+4,R*1.02,R*.95,0,0,7);g.fill();const rings=n||5;for(let j=0;j<rings;j++){const q=1-j/rings,m=Math.round(11-j*1.3);for(let i=0;i<m;i++){const a=(i+(j%2)*.5+r()*.3)/m*6.283,lit=clamp(.5-.42*Math.cos(a-.75)-(j/rings)*.12+(r()-.5)*.22,0,1),d=R*q*.72,px=x+Math.cos(a)*d,py=y+Math.sin(a)*d*(.92-tip*.3)-tip*R*.12*(1-q),w=R*(.36+.2*q),c=mix(mix(cols[0],cols[1],lit),cols[2],Math.pow(lit,2.2)*.8),ta=a+1.57;
          brush(g,[[px-Math.cos(ta)*w*.8,py-Math.sin(ta)*w*.72],[px+Math.cos(a)*w*.42,py+Math.sin(a)*w*.4],[px+Math.cos(ta)*w*.8,py+Math.sin(ta)*w*.72]],w*.82,c,{r,a:.94,hair:2.1,vary:.13,wide:t=>.35+.75*Math.sin(t*3.05),dry:()=>.05,gap:7});}}
      for(let i=0;i<7;i++){g.fillStyle=css(mix(cols[0],[60,20,20],.35),.8);g.beginPath();g.ellipse(x+(r()-.5)*R*.22,y+(r()-.5)*R*.2-tip*R*.1,R*.05,R*.03,r()*3,0,7);g.fill();}};
    const pink=['#8f3b46','#cf7f7c','#f1c3b2'].map(rgb),cream=['#a98a62','#e2cda3','#fbf1d9'].map(rgb),wine=['#3a0f1a','#7d2230','#bb4a4c'].map(rgb),gold=['#9a5a1c','#d99a37','#f6d27e'].map(rgb),coral=['#9b3a22','#d96b45','#f5ac7c'].map(rgb);
    const daisy=(x,y,R,c)=>{for(let i=0;i<13;i++){const a=i/13*6.283+r()*.2;brush(g,[[x+Math.cos(a)*R*.2,y+Math.sin(a)*R*.2],[x+Math.cos(a)*R,y+Math.sin(a)*R*.86]],R*.32,mix(c[1],c[2],clamp(.55-.45*Math.cos(a-.75)+r()*.2,0,1)),{r,hair:1.6,a:.95,vary:.08,wide:t=>.45+t*.6});}g.fillStyle=css(rgb('#7a4a16'));g.beginPath();g.arc(x+1,y+1,R*.24,0,7);g.fill();g.fillStyle=css(rgb('#e8ac3c'));g.beginPath();g.arc(x-.6,y-.8,R*.17,0,7);g.fill();};
    [[-118,-52,34,wine],[122,-66,36,wine],[8,-166,33,coral],[-66,-148,30,gold],[88,-150,28,cream],[-164,20,31,coral],[168,14,31,gold]].forEach(q=>bloom(cx+q[0],cy+q[1],q[2],q[3],.3,4));
    leaves(12,[rgb('#3c4f2c'),rgb('#93994f')],90,190);
    [[-72,-62,52,pink],[56,-84,50,cream],[-128,64,42,cream],[134,54,46,pink],[-8,-4,60,coral],[72,40,48,wine],[-62,72,46,wine],[14,96,40,cream]].forEach(q=>bloom(cx+q[0],cy+q[1],q[2],q[3],0,5));
    [[-20,-116,19,cream],[118,-10,17,cream],[-186,-40,16,cream],[-22,58,18,gold],[176,-60,15,cream],[104,104,17,gold],[-112,-108,14,gold]].forEach(q=>daisy(cx+q[0],cy+q[1],q[2],q[3]));
    // a leaf hanging over the lip, and two petals fallen on the table
    blade(g,r,[[vx-26,vb-vh+2],[vx-70,vb-vh+10],[vx-92,vb-vh+54]],rgb('#5f7038'));blade(g,r,[[vx+28,vb-vh+2],[vx+72,vb-vh+14],[vx+86,vb-vh+46]],rgb('#33442a'));
    [[-150,.93,.3,pink],[-120,.955,-.4,pink],[150,.945,.2,coral]].forEach(q=>{g.fillStyle='rgba(40,20,14,.35)';g.beginPath();g.ellipse(vx+q[0]+4,H*q[1]+4,14,5,q[2],0,7);g.fill();g.save();g.translate(vx+q[0],H*q[1]);g.rotate(q[2]);g.fillStyle=css(mix(q[3][0],q[3][1],.7));g.beginPath();g.ellipse(0,0,13,5.6,0,0,7);g.fill();g.fillStyle=css(mix(q[3][1],q[3][2],.65));g.beginPath();g.ellipse(-2,-1.4,10,3.4,0,0,7);g.fill();g.restore();});
    surface(g,W,H,'canvas',.42);},{roughness:.62});
  framed(k,{w:.55,h:.75,bar:.036,d:.034,role:'brass',finish:'brass',style:'cove',pic,pz:.014});}});
const blade=(g,r,l,c)=>brush(g,l,19,c,{r,hair:2.2,vary:.16,wide:t=>.15+Math.sin(Math.min(1,t*1.05)*3.1),gap:8});
function fade(g,x,y,w,h,a,b){const q=g.createLinearGradient(x,y,x+w,y+h);q.addColorStop(0,css(a));q.addColorStop(1,css(b));g.fillStyle=q;g.fillRect(x,y,w,h);}

/* ---------- line drawing: a head in profile, one line from the shoulder and back ---------- */
piece('artLine',{name:'Line drawing',cat:'art',on:'wall',w:.55,d:.022,h:.75,tint:null,build(k){
  const pic=k.pictureOf('artLine',560,820,(g,W,H,c)=>{tiles();const r=rng(5),paper=rgb('#f4eee2'),dark=mix(rgb(c('dark')),BLACK,.3),a=rgb(c('accent')),b=rgb(c('accent2')),line=lum(dark)>150?[40,34,32]:dark;
    g.fillStyle=css(paper);g.fillRect(0,0,W,H);
    // two quiet shapes of colour behind the line
    const s=5.1,ox=W*.045,oy=H*.09,P=l=>l.map(q=>[ox+q[0]*s,oy+q[1]*s]);
    wash(g,P([[62,12],[82,18],[93,36],[88,58],[72,70],[52,66],[41,48],[45,26]]),mix(b,paper,.18),.62,22,r,9);wash(g,P([[10,128],[30,112],[56,116],[80,108],[98,118],[98,140],[60,146],[14,146]]),mix(a,paper,.25),.5,26,r,8);
    // the pen: one speed, a little thicker where it turns
    const pen=(l,w,n)=>{const p=smoothly(P(l),4),m=p.length;g.lineCap='round';g.strokeStyle=css(line,.95);for(let i=1;i<m;i++){const A=p[i-1],B=p[i],C=p[Math.min(m-1,i+2)],turn=Math.abs(Math.atan2(C[1]-B[1],C[0]-B[0])-Math.atan2(B[1]-A[1],B[0]-A[0]))%6.283;g.lineWidth=w*(.82+.5*noise(i*.35+(n||0),7)+Math.min(.35,(turn>3.14?6.283-turn:turn)*.7));g.beginPath();g.moveTo(A[0],A[1]);g.lineTo(B[0],B[1]);g.stroke();}};
    LINES.forEach((l,i)=>pen(l,i&&i<11?2.5:3.4,i*40));
    surface(g,W,H,'paper',.42);},{roughness:.92});
  framed(k,{w:.55,h:.75,bar:.015,d:.022,mat:[.045,.045,.055],pic});}});
const LINES=[
  // shoulder, neck, chin, mouth, nose, brow, then over the hair into the knot, down the nape and out along the back
  [[4,139],[14,131],[26,127],[35,122],[39.5,114],[40.5,106],[39,100],[34.5,98.6],[29,98],[25.6,94.6],[26.4,90.4],[27.4,88],[25.2,86],[24,83.4],[26.6,81.4],[29.4,80.8],[26.4,79.6],[23.6,77.2],[24.8,74.4],[26,72.4],[22.6,71.6],[18.4,69.8],[18.6,67],[22.4,61],[25.6,54.6],[26.6,49.6],[25.6,44.6],[27,36],[32.6,27],[42,20.4],[54,18],[66,21],[75,29.4],[79.4,40],[79,51],[74.6,60],[70,66],[74,72.4],[82,74],[90,70],[92.4,61.6],[88,54],[80.4,53],[75.4,58.6],[75.8,66.6],[72,75.6],[67,84],[64.6,94],[66.4,104],[73,112.4],[84,118.6],[95,125],[101,136]],
  // the hair drawn back from the forehead, round the ear
  [[27,40],[36,41],[46,46],[52.6,54],[55,62],[52,67.6],[50.6,73],[53,78],[57,77],[59.4,71],[59.6,64],[56.6,60.6]],[[38,24.6],[50,28],[62,37],[70,49],[72.6,60]],
  // brow, closed eye with its lashes
  [[29,57.4],[34,54.6],[40.6,55.8]],[[29.6,63.6],[33,66.2],[37.4,66.2],[41.4,63.2]],[[31.4,65.4],[30.2,68]],[[34.8,66.6],[34.6,69.4]],[[38.4,65.8],[39.6,68.4]],
  // the corner of the mouth, and an earring
  [[29.4,80.8],[31.6,81.2],[33,80]],[[54,79],[52.6,83],[55,85.4],[57.2,82.6],[54.6,79.4]],
  // a sprig at the shoulder
  [[72,140],[74,128],[79,116],[87,104],[95,95]],[[79,116],[72,112],[70,105],[76,107],[79.4,115]],[[83.6,109],[91,111],[97,107],[90,104.4],[84,108.4]],[[88,102.6],[82,97],[82,90],[87.4,94],[88.4,102]],[[75.4,124],[83,127],[90,124],[83,120],[76,123.4]]];

/* ---------- horizon: thick paint, put on with a knife ---------- */
/* two sheets are painted at once, one with the colour and one with how thick the paint lies; the light then rakes across the second.
   strokes(put) calls put(x,y,length,width,colour,slope) */
function impasto(g,W,H,base,k,strokes,r){const c=sheet(W,H),t=sheet(W,H);c.fillStyle=css(base);c.fillRect(0,0,W,H);t.fillStyle='#606060';t.fillRect(0,0,W,H);
  strokes((x,y,l,w,col,slope)=>{const e=(slope||0)*l,b=(r()-.5)*w*.5,p=[[x-l/2,y-e/2],[x,y+b],[x+l/2,y+e/2]],s=rng(r()*1e6|0),q={hair:2.6,ragged:.3,gap:18,wide:t=>.86+.16*Math.sin(t*9+l),dry:t=>t>.72?(t-.72)*1.9:0};
    brush(c,p,w,col,Object.assign({r,a:.93,vary:.12},q));brush(t,p,w,[128,128,128],Object.assign({r:s,a:.8,vary:.62},q));
    [-.5,.5].forEach(f=>{t.strokeStyle='rgba(235,235,235,.75)';t.lineWidth=1.8;t.beginPath();t.moveTo(p[0][0]+l*.12,p[0][1]+e*.12+f*w);t.quadraticCurveTo(x,y+2*b+f*w,p[2][0]-l*(.12+s()*.2),p[2][1]+f*w);t.stroke();});});   // paint pushed up along both edges
  const A=c.getImageData(0,0,W,H),a=A.data,h=t.getImageData(0,0,W,H).data,n=W*4;
  for(let y=1;y<H-1;y++)for(let x=1,i=y*n+4;x<W-1;x++,i+=4){const s=(h[i+4]-h[i-4])*.35+(h[i+n]-h[i-n])*.75,v=1+s*.0021*k,l=s>40?(s-40)*.22*k:0;a[i]=a[i]*v+l;a[i+1]=a[i+1]*v+l;a[i+2]=a[i+2]*v+l;}
  g.putImageData(A,0,0);}
piece('artHorizon',{name:'Horizon',cat:'art',on:'wall',w:1.5,d:.036,h:.5,tint:null,build(k){
  const pic=k.pictureOf('artHorizon',1024,331,(g,W,H,c)=>{const r=rng(88),soft=mix(rgb(c('soft')),WHITE,.3),main=rgb(c('main')),a1=rgb(c('accent')),a2=rgb(c('accent2')),dark=rgb(c('dark')),wood=rgb(c('wood')),h=.6*H,
      sky=[[0,mix(mix(main,soft,.55),[120,150,175],.2)],[.35,mix(mix(a2,soft,.62),WHITE,.1)],[.75,mix(soft,WHITE,.35)],[1,mix(a2,WHITE,.45)]],deep=mix(dark,main,.3);
    impasto(g,W,H,mix(soft,dark,.2),1,put=>{
      // first a coat over everything, so that no canvas shows
      for(let y=8;y<H;y+=27)for(let x=0;x<W+120;x+=250)put(x+r()*60,y,390,44,y<h?ramp(sky,clamp(y/h+(r()-.5)*.1,0,1)):mix(mix(deep,main,r()*.5),wood,clamp((y-h)/(H-h),0,1)*r()),(r()-.5)*.03);
      for(let i=0;i<78;i++){const y=r()*.97*h,q=y/h;put(r()*W*1.1-W*.05,y,120+Math.pow(r(),2)*420,14+r()*30,mix(ramp(sky,clamp(q+(r()-.5)*.26,0,1)),r()<.14?a2:WHITE,r()*.24),(r()-.5)*.07);}
      // weather over the land, on the left
      for(let i=0;i<20;i++){const x=r();put(W*(.02+x*.4),h*(.24+x*.3+r()*.3),70+r()*190,10+r()*20,mix(mix(main,dark,.4),soft,.12+r()*.5),-.02+r()*.07);}
      for(let i=0;i<78;i++){const q=Math.pow(r(),.75),y=h+10+q*(H-h),n=noise(i*7,q*50);put(r()*W*1.1-W*.05,y,90+r()*300,12+q*30,mix(q<.28?deep:n>.62?wood:n>.3?main:mix(dark,main,.5),n>.5?soft:dark,r()*.3),(r()-.5)*.06);}
      // light caught on the ground, and the strong colour along the horizon
      for(let i=0;i<15;i++){const x=r();put(W*(.36+x*.62),h+22+r()*(H-h)*.7,50+r()*190,6+r()*14,mix(r()<.6?a2:soft,WHITE,r()*.35),(r()-.5)*.05);}
      for(let i=0;i<7;i++)put(W*(i/6)+(r()-.5)*40,h+5+(r()-.5)*4,220,15,deep,(r()-.5)*.02);
      put(W*.7,h-3,330,9,a1,0);put(W*.53,h+10,170,7,a1,.01);put(W*.87,h+18,130,11,mix(a1,WHITE,.2),0);put(W*.72,h-16,210,8,mix(a2,WHITE,.6),0);put(W*.2,h+34,140,10,mix(a1,dark,.2),.01);
    },r);},{roughness:.55});
  framed(k,{w:1.5,h:.5,bar:.014,d:.036,style:'tray',pic,pz:.027});
  // the canvas stands free inside its tray, so it needs sides of its own
  const w=1.5-.028-.012,h=.5-.028-.012;k.add(moulding(w+.0004,h+.0004,[[0,0],[0,.0265]]),k.mat('#d9d0bf','matte'),0,0,.001,{uv:false});}});

/* ---------- colour blocks ---------- */
piece('artGrid',{name:'Colour blocks',cat:'art',on:'wall',w:.7,d:.034,h:.7,tint:null,build(k){
  const pic=k.pictureOf('artGrid',640,640,(g,W,H,c)=>{const r=rng(14),q=n=>rgb(c(n)),soft=q('soft'),main=q('main'),a1=q('accent'),a2=q('accent2'),dark=q('dark'),wood=q('wood'),pale=mix(soft,WHITE,.4),u=W/6.24,m=u*.12;
    g.fillStyle=css(mix(rgb('#e6dcc8'),soft,.35));g.fillRect(0,0,W,H);
    [[0,0,2,2,main],[2,0,1,1,a2],[3,0,3,1,mix(soft,dark,.08)],[2,1,1,2,dark],[3,1,2,2,a1],[5,1,1,1,wood],[5,2,1,2,mix(main,pale,.5)],[0,2,1,1,mix(a1,pale,.45)],[1,2,1,1,pale],[0,3,1,2,a2],[1,3,2,1,mix(main,dark,.35)],[3,3,2,1,mix(a2,pale,.55)],[1,4,1,2,mix(wood,pale,.25)],[2,4,2,2,mix(soft,WHITE,.2)],[4,4,2,1,dark],[0,5,1,1,mix(dark,main,.45)],[4,5,1,1,mix(a1,dark,.22)],[5,5,1,1,a2]].forEach(b=>{
      const x=m+b[0]*u,y=m+b[1]*u,w=b[2]*u,h=b[3]*u,e=4,j=()=>(r()-.5)*4.5,q4=[[x+e+j(),y+e+j()],[x+w-e+j(),y+e+j()],[x+w-e+j(),y+h-e+j()],[x+e+j(),y+h-e+j()]],p=[].concat(...q4.map((A,i)=>{const B=q4[(i+1)%4],bx=j()*.8,by=j()*.8;return Array.from({length:12},(_,n)=>{const t=n/12,z=4*t*(1-t);return [A[0]+(B[0]-A[0])*t+(i%2?bx*z:0)+(r()-.5)*.8,A[1]+(B[1]-A[1])*t+(i%2?0:by*z)+(r()-.5)*.8];});})),up=r()<.5;
      gouache(g,()=>trace(g,p,true),b[4],r,{W,H,box:[x,y,w,h],n:Math.round(5+b[2]*b[3]*3),w:30,up,vary:.26,tilt:14,shade:dark});
      g.strokeStyle=css(mix(b[4],BLACK,.3),.3);g.lineWidth=1.5;trace(g,p,true);g.stroke();});
    surface(g,W,H,'canvas',.6);},{roughness:.8});
  framed(k,{w:.7,h:.7,bar:.014,d:.034,style:'tray',pic,pz:.025});const w=.7-.028-.012;k.add(moulding(w+.0004,w+.0004,[[0,0],[0,.0245]]),k.mat('#d9d0bf','matte'),0,0,.001,{uv:false});}});

/* ---------- lake: Khovsgol in September, when the larches turn ---------- */
// a larch: thin trunk, short drooping branches, light needles you can see the sky through
function larch(g,x,y,h,r,lit){const tones=[[0,'#5e3717'],[.35,'#a9651c'],[.62,'#d8952b'],[.85,'#efbf4a'],[1,'#fbe391']].map(q=>[q[0],rgb(q[1])]),tint=Array.from({length:16},(_,i)=>css(ramp(tones,i/15),.9)),lean=(r()-.5)*h*.03,at=t=>x+lean*t+Math.sin(t*5+h)*h*.004;
  const stem=[0,.25,.5,.75,1].map(t=>[at(t),y-h*t]);brush(g,stem,h*.026,rgb('#4a3830'),{r,hair:1.4,a:.95,wide:t=>1.1-t});brush(g,stem.slice(0,3).map(q=>[q[0]-h*.005,q[1]]),h*.008,rgb('#b08c70'),{r,hair:1.3,a:.8,dry:()=>.35});
  const n=Math.round(h/6.2),gust=r()*90;for(let i=0;i<n;i++){const t=.13+.87*(i+r()*.6)/n,yy=y-h*t,full=.5+noise(t*90+gust,3)*.9;[-1,1].forEach(s=>{if(r()<.16)return;const len=h*.142*Math.pow(1-t*.97,.62)*full*(t<.3?.55+t*1.5:1)*(.75+r()*.45)+2,dr=len*(.12+r()*.3),x0=at(t);
      g.strokeStyle='rgba(74,52,40,.6)';g.lineWidth=.6+h*.0012;g.beginPath();g.moveTo(x0,yy);g.quadraticCurveTo(x0+s*len*.5,yy-len*.06,x0+s*len,yy+dr);g.stroke();
      const m=Math.round(3+len/3);for(let j=0;j<m;j++){const q=.12+.94*(j+r()*.5)/m,px=x0+s*len*q,py=yy+dr*q*q;for(let c=0;c<2;c++){const l=clamp(.56-s*(.08+q*.16)+(r()-.5)*.66-(c?0:.2)+(lit||0),0,1),e=1+r()*h*.0036;g.fillStyle=tint[l*15+.5|0];g.beginPath();g.ellipse(px+(r()-.5)*h*.011,py+r()*h*.02-(c?h*.004:-h*.003),e*1.25,e*.7,s*.5+(r()-.5)*1.2,0,7);g.fill();}}});}}
piece('artLake',{name:'Lake',cat:'art',on:'wall',w:.9,d:.032,h:.6,tint:'wood',build(k){
  const pic=k.picture('artLake',900,580,(g,W,H)=>{tiles();const r=rng(57),col=l=>l.map(q=>[q[0],rgb(q[1])]),sky=col([[0,'#4a82b2'],[.2,'#83b0cb'],[.42,'#dbe4da']]),water=col([[.46,'#74aab8'],[.52,'#3a85a6'],[.66,'#1d6590'],[.78,'#2f8fa3'],[.86,'#7cc0b4'],[.92,'#c3cfb2']]),
      snow=rgb('#f8f6ee'),rockL=rgb('#c2b4a8'),rockD=rgb('#48597c'),haze=rgb('#a8c0cc'),white=rgb('#ffffff'),[cloudD,snowD,spark,sandL,sandD,foam]=['#b9c6d9','#9fb4d2','#dff0ec','#b9ad93','#7d7564','#f4f5ec'].map(rgb),S=.462,tops=[[-.05,.3],[.07,.2],[.15,.26],[.24,.125],[.31,.2],[.37,.17],[.47,.275],[.57,.215],[.66,.29],[.76,.235],[.88,.31],[1.05,.26]],
      peak=u=>{let i=1;while(u>tops[i][0])i++;const a=tops[i-1],b=tops[i],t=(u-a[0])/(b[0]-a[0]);return a[1]+(b[1]-a[1])*t+(noise(u*260,70)-.5)*.024+(noise(u*900,20)-.5)*.007;},w=Math.round(W*.36),P=[],D=[];
    for(let x=0;x<w;x++)P.push(peak((x+.5)/w));for(let x=0;x<w;x++)D.push((P[Math.min(w-1,x+7)]-P[Math.max(0,x-7)])*18);      // the skyline and which way it leans: left sides are in the sun
    const land=(u,v)=>{const X=clamp(u*w|0,0,w-1),p=P[X],ab=clamp((v-p)*H*.36+.5,0,1);let c=null,q=null;
      if(ab<1){c=ramp(sky,v);const b=noise(u*52+20,v*120+40)*.62+noise(u*170,v*300)*.38;c=mix(c,mix(white,cloudD,step(.4,.85,noise(u*52+14,v*120+52))),step(.5,.66,b)*step(.02,.12,v)*.9);if(!ab)return c;}
      // each side of a mountain keeps its light, broken by gullies that run down from the ridge
      const t=v-p,g1=noise(u*300+t*260,t*160+30),g2=noise(u*620-t*300,t*420),X2=clamp(X+(g1-.5)*t*330|0,0,w-1),l=clamp(.5-D[X2]*1.15+(g1-.5)*.7+(g2-.5)*.45,0,1);q=mix(rockD,rockL,l);q=mix(q,mix(snowD,snow,l),step(.6,.38,t*5.4+g2*.5-g1*.15));q=mix(q,haze,clamp(t*3.1,.06,.62));return c?mix(c,q,ab):q;};
    ground(g,W,H,.36,(u,v)=>{if(v<S)return land(u,v);const d=v-S;
      let c=ramp(water,v+(noise(u*20,v*90)-.5)*.03);const rip=noise(u*46+v*30,v*430+7),seen=.46*step(.32,.02,d)*(.6+.8*rip);if(seen>.01)c=mix(c,land(clamp(u+(rip-.5)*.02,0,.999),Math.max(.02,S-d*1.05-(rip-.5)*.04)),seen);
      c=mix(c,spark,step(.78,.95,noise(u*70,v*620))*.4*step(0,.05,d));
      const sh=.885+.03*noise(u*30+60,5)-.05*step(.6,1,u);if(v>sh-.02){const n=noise(u*160,v*160);c=mix(c,mix(sandL,sandD,n),step(sh-.02,sh+.012,v));c=mix(c,foam,.7*step(.006,.002,Math.abs(v-sh)));}return c;});
    // the far shore: a thousand small trees, dark spruce and gold larch, and their broken reflection
    const shore=u=>S-.004-.05*noise(u*60+110,90)*(.6+.6*noise(u*17,33)),mixd=u=>noise(u*110+7,31)>.52;
    g.fillStyle='rgba(62,84,74,.96)';g.beginPath();g.moveTo(0,S*H+1);for(let x=0;x<=W;x+=6)g.lineTo(x,shore(x/W)*H+1);g.lineTo(W,S*H+1);g.fill();
    for(let i=0;i<1150;i++){const j=i/1150,u=r(),top=shore(u),y=(top+(S-top)*j*.98)*H+3,l=(5+r()*9)*(1-j*.2),gold=mixd(u+(r()-.5)*.04),c=gold?mix(rgb('#8a5f22'),rgb('#dba842'),r()):mix(rgb('#1f3a3a'),rgb('#4c6b56'),r()*.9);g.fillStyle=css(mix(c,haze,.3-j*.26),.95);const x=u*W,b=1.4+r()*1.7;g.beginPath();g.moveTo(x-b,y);g.lineTo(x+(r()-.5),y-l);g.lineTo(x+b,y);g.fill();
      if(i%3===0){g.fillStyle=css(mix(c,rgb('#2f7393'),.42),.42);g.fillRect(x-b*1.6,S*H+2+r()*5,b*3.2,4+(S-top)*H*(.5+r()*.9));}}
    g.fillStyle='rgba(232,240,232,.75)';for(let x=0;x<W;x+=14)g.fillRect(x,S*H+1+noise(x*.6,4)*1.4,15,1.3);
    // short strokes of light and shade on the water
    dots(g,420,r,(a,b)=>{const v=S+.012+b*.4,s=(v-S)*2.4;g.strokeStyle=css(r()<.5?rgb('#d6ebe8'):rgb('#17527c'),.16+r()*.22);g.lineWidth=.8+s*2;const l=8+s*48*r(),x=a*W,y=v*H;g.beginPath();g.moveTo(x-l,y);g.quadraticCurveTo(x,y+(r()-.5)*3,x+l,y);g.stroke();});
    // stones on the shore
    dots(g,520,r,(a,b)=>{const u=a,v=.9+.03*noise(u*30+60,5)-.05*step(.6,1,u)+b*.13,s=1.4+(v-.86)*34*(.3+r()*.8),q=mix(rgb('#6f6a62'),rgb('#d8cfb9'),r());g.fillStyle='rgba(50,44,40,.45)';g.beginPath();g.ellipse(u*W+s*.3,v*H+s*.35,s*1.1,s*.55,0,0,7);g.fill();g.fillStyle=css(mix(q,rgb('#9a6f58'),r()*.35));g.beginPath();g.ellipse(u*W,v*H,s,s*.6,(r()-.5)*.5,0,7);g.fill();g.fillStyle='rgba(255,250,235,.3)';g.beginPath();g.ellipse(u*W-s*.25,v*H-s*.2,s*.5,s*.22,0,0,7);g.fill();});
    larch(g,W*.985,H*.925,H*.62,r,-.12);larch(g,W*.735,H*.905,H*.44,r,-.03);larch(g,W*.865,H*.97,H*.92,r,.05);larch(g,W*.05,H*.96,H*.56,r,0);
    // grass and fallen needles at their feet
    dots(g,420,r,(a,b)=>{const left=r()<.25,u=left?a*.15:.68+a*.33,y=H*(.925+b*.085-(left?0:.02)),l=4+r()*11,x=u*W;g.strokeStyle=css(mix(rgb('#5c5a2c'),rgb('#dba944'),r()),.7);g.lineWidth=1;g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+1,y-l*.6,x+(r()-.4)*l*.7,y-l);g.stroke();});
    surface(g,W,H,'canvas',.4);},{roughness:.62});
  framed(k,{w:.9,h:.6,bar:.03,d:.032,style:'cove',pic,pz:.013});}});

/* ---------- a gallery wall: seven small pictures hung together ---------- */
/* the pictures share one sheet: name -> [x,y,w,h] on it in pixels */
const SHEET=[1024,740],TILES={vase:[0,0,306,425],leaf:[310,0,255,357],moon:[569,0,212,340],round:[785,0,230,230],shore:[0,429,323,221],hills:[327,429,289,264],knot:[620,429,212,306]};
piece('artSet',{name:'Gallery wall',cat:'art',on:'wall',w:1.7,d:.03,h:1.05,tint:null,build(k){
  const pic=k.pictureOf('artSet',SHEET[0],SHEET[1],(g,W,H,c)=>{tiles();const r=rng(101),q=n=>rgb(c(n)),soft=q('soft'),main=q('main'),a1=q('accent'),a2=q('accent2'),dark=q('dark'),wood=q('wood'),paper=rgb('#f3ecde'),ink=lum(dark)>140?[40,34,32]:mix(dark,BLACK,.25);
    // each tile is drawn from its own corner and cannot run into the next
    const tile=(n,f)=>{const t=TILES[n];g.save();g.translate(t[0],t[1]);g.beginPath();g.rect(0,0,t[2],t[3]);g.clip();f(t[2],t[3]);g.restore();},flat=(w,h,col)=>{g.fillStyle=css(col);g.fillRect(-2,-2,w+4,h+4);},O=(w,h,x)=>Object.assign({W:w,H:h,shade:dark},x);
    g.fillStyle=css(paper);g.fillRect(0,0,W,H);
    // a jar with a branch on a table, in body colour
    tile('vase',(w,h)=>{const bg=mix(a2,paper,.45);gouache(g,()=>{g.beginPath();g.rect(0,0,w,h);},bg,r,O(w,h,{n:16,w:36,up:true}));gouache(g,()=>{g.beginPath();g.rect(0,h*.76,w,h*.24);},mix(main,dark,.12),r,O(w,h,{n:6,w:24,box:[0,h*.76,w,h*.24]}));
      const sun=()=>{g.beginPath();g.arc(w*.7,h*.27,w*.17,0,7);};gouache(g,sun,mix(paper,a2,.12),r,O(w,h,{n:4,w:20}));
      const br=(p,l)=>{brush(g,p,3.4,ink,{r,hair:1.3,a:.9});const s=smoothly(p,24);s.forEach((z,i)=>{if(i<2)return;const f=i%2?1:-1,x=z[0],y=z[1];shape(g,[[x,y],[x+f*l*.5,y-l*.52],[x+f*l*1.15,y-l*.5],[x+f*l*.7,y-l*.05]],css(mix(i%3?mix(a1,dark,.35):a1,paper,r()*.15)),4);});};
      br([[w*.44,h*.55],[w*.42,h*.4],[w*.32,h*.25],[w*.27,h*.1]],24);br([[w*.46,h*.55],[w*.52,h*.42],[w*.6,h*.33],[w*.76,h*.24]],20);
      const jar=[[w*.37,h*.52],[w*.53,h*.52],[w*.52,h*.57],[w*.64,h*.66],[w*.64,h*.78],[w*.55,h*.86],[w*.35,h*.86],[w*.26,h*.78],[w*.26,h*.66],[w*.38,h*.57]];g.fillStyle=css(dark,.35);g.beginPath();g.ellipse(w*.56,h*.86,w*.24,h*.018,0,0,7);g.fill();const J=()=>trace(g,smoothly(jar,5,true),true);gouache(g,J,mix(a1,paper,.06),r,O(w,h,{n:6,w:22,up:true,box:[w*.26,h*.5,w*.4,h*.37]}));
      g.save();J();g.clip();g.fillStyle=css(dark,.26);g.beginPath();g.ellipse(w*.67,h*.72,w*.16,h*.2,0,0,7);g.fill();g.fillStyle=css(WHITE,.4);g.beginPath();g.ellipse(w*.34,h*.68,w*.025,h*.05,.2,0,7);g.fill();g.restore();
      shape(g,[[w*.76,h*.835],[w*.83,h*.8],[w*.9,h*.835],[w*.88,h*.875],[w*.78,h*.875]],css(mix(wood,a2,.45)),4);});
    // a pressed leaf in green-grey ink
    tile('leaf',(w,h)=>{flat(w,h,paper);const st=[[w*.5,h*.93],[w*.49,h*.7],[w*.52,h*.4],[w*.47,h*.1]],col=mix(main,ink,lum(main)>150?.55:.18);brush(g,st,3,ink,{r,hair:1.2,a:.85});const s=smoothly(st,26);s.forEach((z,i)=>{if(i<2)return;[-1,1].forEach(f=>{const l=w*.36*Math.sin(Math.PI*clamp(i/s.length*.9+.12,0,1)),x=z[0],y=z[1];wash(g,[[x,y],[x+f*l*.4,y-l*.44],[x+f*l,y-l*.55],[x+f*l*.62,y-l*.1]],mix(col,r()<.4?a2:paper,r()*.35),.72,5,r,4);g.strokeStyle=css(ink,.35);g.lineWidth=.9;g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+f*l*.45,y-l*.28,x+f*l*.95,y-l*.53);g.stroke();});});});
    // the moon through a night
    tile('moon',(w,h)=>{gouache(g,()=>{g.beginPath();g.rect(0,0,w,h);},mix(dark,[14,18,34],.35),r,O(w,h,{n:10,w:30,vary:.12}));dots(g,70,r,(a,b)=>{g.fillStyle=css(paper,.25+r()*.5);g.beginPath();g.arc(a*w,b*h,.5+r()*.9,0,7);g.fill();});
      [-.92,-.5,0,.5,.92].forEach((p,i)=>{const x=w/2,y=h*(.14+i*.18),R=w*.118,m=mix(paper,a2,.22);g.fillStyle=css(m,.13);g.beginPath();g.arc(x,y,R,0,7);g.fill();g.save();g.beginPath();g.arc(x,y,R,0,7);g.clip();g.fillStyle=css(m);g.beginPath();if(p===0)g.arc(x,y,R,0,7);else{const f=p<0?1:-1,e=(Math.abs(p)-.5)*2;g.arc(x,y,R,f>0?-Math.PI/2:Math.PI/2,f>0?Math.PI/2:Math.PI*1.5);g.ellipse(x,y,R*Math.abs(e)+.01,R,0,f>0?Math.PI/2:Math.PI*1.5,f>0?-Math.PI/2:Math.PI/2,e>0===true);}g.fill();for(let n=0;n<8;n++){g.fillStyle=css(mix(m,dark,.35),.16);g.beginPath();g.arc(x+(r()-.5)*R*1.5,y+(r()-.5)*R*1.5,R*(.08+r()*.16),0,7);g.fill();}g.restore();});});
    // two half circles and a bar: a wood-block print
    tile('round',(w,h)=>{flat(w,h,mix(paper,soft,.4));const O2=x=>O(w,h,Object.assign({n:7,w:20},x));gouache(g,()=>{g.beginPath();g.arc(w*.5,h*.47,w*.31,Math.PI,0);g.closePath();},a1,r,O2({up:true}));gouache(g,()=>{g.beginPath();g.arc(w*.5,h*.53,w*.31,0,Math.PI);g.closePath();},lum(main)>200?a2:main,r,O2());gouache(g,()=>{g.beginPath();g.arc(w*.5,h*.53,w*.14,0,Math.PI);g.closePath();},mix(paper,a2,.3),r,O2());gouache(g,()=>{g.beginPath();g.arc(w*.5,h*.47,w*.14,Math.PI,0);g.closePath();},ink,r,O2());
      dots(g,260,r,(a,b)=>{g.fillStyle=css(paper,.5);g.fillRect(a*w,b*h,1+r()*1.6,.8);});});
    // water and a far shore, four or five strokes of a wide brush
    tile('shore',(w,h)=>{flat(w,h,mix(paper,a2,.12));for(let i=0;i<9;i++)brush(g,[[-10,h*(.07+i*.05)],[w*.5,h*(.06+i*.05)+(r()-.5)*6],[w+10,h*(.07+i*.05)]],19,mix(mix(a2,paper,.45+i*.05),main,.16*(1-i/9)),{r,a:.45,hair:2,dry:()=>.25});const L=[];for(let x=-10;x<=w+10;x+=9)L.push([x,h*.52-h*.12*noise(x*.35+20,6)*noise(x*.11,60)*1.8]);trace(g,L.concat([[w+10,h*.56],[-10,h*.56]]),true);g.fillStyle=css(mix(dark,main,.35));g.fill();
      for(let i=0;i<13;i++){const t=i/12,y=h*(.58+t*.42);brush(g,[[-10,y],[w*.5,y+(r()-.5)*5],[w+10,y]],17,mix(mix(main,dark,.25),t>.6?dark:paper,.12+r()*.22),{r,a:.7,hair:2,dry:()=>.18});}for(let i=0;i<7;i++){const y=h*(.6+r()*.3),x=w*(.45+r()*.35);brush(g,[[x-24,y],[x,y],[x+24+r()*20,y]],3.4,mix(paper,a2,.25),{r,a:.9,hair:1.4,ragged:.3});}});
    // hills one behind another, wet into wet, and a sun
    tile('hills',(w,h)=>{flat(w,h,paper);wash(g,[[w*.6,h*.14],[w*.76,h*.2],[w*.79,h*.35],[w*.66,h*.44],[w*.52,h*.37],[w*.49,h*.22]],a1,.85,5,r,6);for(let l=0;l<5;l++){const p=[[-20,h+20]];for(let x=-20;x<=w+20;x+=20)p.push([x,h*(.42+l*.12)-h*.2*(noise(x*.32+l*60,l*37+4)-.35)*(1-l*.1)]);p.push([w+20,h+20]);wash(g,p,mix(mix(main,paper,.72-l*.17),dark,.06+l*.13),.75,5,r,4);}});
    // the endless knot, printed from a carved block
    tile('knot',(w,h)=>{const col=apart(a1,paper)>.55?a1:ink;flat(w,h,mix(paper,soft,.25));g.save();g.translate(w/2,h*.5);const u=w*.105,e=u*1.72,b=w*.052,Q=[[-e,-u],[e,-u],[e,-e],[u,-e],[u,e],[0,e],[0,-e],[-u,-e],[-u,e],[-e,e],[-e,u],[e,u],[e,0],[-e,0]];g.rotate(-Math.PI/4);g.strokeStyle=css(col);g.lineJoin='round';g.lineCap='butt';g.lineWidth=b;g.beginPath();g.moveTo(0,-u);for(let i=1;i<=Q.length;i++){const A=Q[i%Q.length],B=Q[(i+1)%Q.length];g.arcTo(A[0],A[1],B[0],B[1],4);}g.closePath();g.stroke();
      const under=mix(paper,soft,.25);for(let i=0;i<3;i++)for(let j=0;j<3;j++){const x=(j-1)*u,y=(i-1)*u,m=(i+j)%2,bar=(n,W2,c2)=>{g.lineWidth=W2;g.strokeStyle=css(c2);g.beginPath();g.moveTo(x-(m?0:n),y-(m?n:0));g.lineTo(x+(m?0:n),y+(m?n:0));g.stroke();};bar(b*.8,b*1.62,under);bar(b*1.05,b,col);}
      g.restore();g.strokeStyle=css(col);g.lineWidth=2.6;g.strokeRect(w*.11,h*.11,w*.78,h*.78);g.lineWidth=1.2;g.strokeRect(w*.14,h*.13,w*.72,h*.74);[[.5,.2],[.5,.8]].forEach(p=>{[-1,1].forEach(f=>{g.lineWidth=3.2;g.lineCap='round';g.beginPath();g.moveTo(w*p[0],h*p[1]);g.bezierCurveTo(w*(p[0]+f*.06),h*(p[1]-(p[1]<.5?.03:-.03)),w*(p[0]+f*.2),h*(p[1]-(p[1]<.5?.025:-.025)),w*(p[0]+f*.17),h*(p[1]+(p[1]<.5?.012:-.012)));g.stroke();});});
      dots(g,420,r,(a,b2)=>{g.fillStyle=css(under,.55);g.fillRect(a*w,b2*h,1+r()*2,.9);});});
    surface(g,W,H,'paper',.4);},{roughness:.88});
  const parts=new Map(),hang=(n,x,y,w,h,o)=>framed(k,Object.assign({x,y,w,h,pic,parts,uv:TILES[n]},o));
  hang('leaf',-.64,.245,.42,.56,{mat:.052,bar:.013,d:.022});
  hang('shore',-.64,-.295,.42,.32,{mat:.036,bar:.012,d:.02,role:'dark',finish:'lacquer'});
  hang('round',-.205,.25,.35,.35,{mat:.044,bar:.012,d:.02,role:'dark',finish:'lacquer'});
  hang('knot',-.205,-.19,.33,.43,{mat:.044,bar:.014,d:.024,role:'brass',finish:'brass'});
  hang('hills',.235,.345,.43,.36,{mat:.038,bar:.014,d:.022});
  hang('vase',.235,-.175,.43,.58,{bar:.018,d:.028,role:'dark',finish:'lacquer'});
  hang('moon',.672,.02,.35,.53,{mat:.046,bar:.013,d:.024,role:'wood2'});
  parts.forEach((l,m)=>k.add(k.merge(l),m,0,0,0,{uv:false}));}});

/* ---------- the visitor's own picture ---------- */
piece('artPhoto',{name:'Your picture',cat:'art',on:'wall',w:.8,d:.028,h:.8,tint:'wood',build(k){
  const p=k.photo,asp=p&&p.aspect>0?clamp(p.aspect,.3,3.4):.8,bar=.018,m=.062,edge=2*(bar+m);
  // the longest side of the frame fills the .8 m, the mat is even all round and the picture keeps its own shape
  let w=.8-edge,h=w/asp;if(h>.8-edge){h=.8-edge;w=h*asp;}
  let pic;
  if(p&&p.texture){pic=k.picture('photo'+p.texture.uuid,4,4,()=>{},{roughness:.5});if(pic.map!==p.texture){pic.map.dispose();pic.map=p.texture;pic.needsUpdate=true;}}
  else pic=k.picture('artPhoto',480,600,(g,W,H)=>{const r=rng(2);g.fillStyle='#e9e3d6';g.fillRect(0,0,W,H);
    // nothing yet: a pencilled sun over two hills, between the corners a photograph would slip into
    const pen=(l,c,w)=>brush(g,l,w||2.6,rgb('#a59a88'),{r,hair:1.1,a:.6,dry:()=>.2,gap:5});
    pen([[150,372],[196,318],[232,290],[262,312],[300,356]]);pen([[262,352],[296,322],[322,312],[346,338],[368,372]]);pen([[132,372],[240,373],[352,371]]);const sun=[];for(let i=0;i<=14;i++){const a=i/14*6.4;sun.push([318+Math.cos(a)*21,254+Math.sin(a)*21]);}pen(sun);
    [[64,64,1,1],[W-64,64,-1,1],[W-64,H-64,-1,-1],[64,H-64,1,-1]].forEach(q=>{g.fillStyle='#d5ccba';g.beginPath();g.moveTo(q[0],q[1]);g.lineTo(q[0]+q[2]*44,q[1]);g.lineTo(q[0],q[1]+q[3]*44);g.fill();});
    surface(g,W,H,'paper',.4);},{roughness:.92});
  framed(k,{w:w+edge,h:h+edge,bar,d:.026,mat:m,matColour:'#f7f4ec',pic});}});
})();
