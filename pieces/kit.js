/* What every piece of furniture is made from: shapes, materials, and the list of pieces itself.

   A piece is added with  piece('key', {...}):
     name    what it is called (English; the Mongolian is in i18n.js)
     cat     its category, one of PIECE_CATS
     w,d,h   its size in metres: w along x, d along z, h up. The footprint is centred on the origin.
     on      'floor' (the default), 'rug' (lies flat, others stand on it, you can walk over it), 'wall' (hangs: the wall is the
             plane z=0, y=0 is the middle of the piece, and it sticks out toward +z), or 'ceiling' (hangs: y=0 is the ceiling)
     tint    which role its colour button repaints ('main' unless given; null: no colour buttons)
     build   function(k,g){...} adds meshes to the group g with the kit k. The front faces +z; the floor is y=0.
     solid   what blocks your way when walking, as rectangles [x0,z0,x1,z1]; the whole footprint unless given, [] for nothing
     seat    where you can sit: {at:[[x,y,z],...] points to aim at, eye:[x,y,z], pit} ; lie:true for a bed
     screen  true if it has a TV picture on it (k.screen), so it can be switched off
     light   for lamps: [x,y,z] of the bulb, which lights the room in the evening (from the ceiling, y is negative). Shades made
             with k.glow on other pieces are found by themselves
     raise   for wall pieces: the usual height of the middle above the floor (1.5 unless given)
   Colours are asked for by role (see palettes.js), so one change of palette repaints the whole home:
     k.mat('main','linen')   k.mat('wood','wood')   k.mat('#8a5a3c','leather')
   Everything is code: no models or images are loaded. */
(function(){
'use strict';
window.PIECES={};
window.PIECE_CATS=[['sofas','Sofas'],['chairs','Chairs'],['coffee','Coffee tables'],['dining','Dining'],['beds','Beds'],['bedside','Bedside'],
  ['storage','Storage'],['desks','Desks'],['tv','TV'],['lighting','Lighting'],['greenery','Greenery'],['rugs','Rugs'],['mirrors','Mirrors'],['art','Art']];
window.piece=(key,def)=>{window.PIECES[key]=Object.assign({key,on:'floor',tint:'main',w:1,d:1,h:1},def);return window.PIECES[key];};

/* ---------- noise ---------- */
// a repeatable run of random numbers; each run keeps its own place, so a texture drawn halfway through a piece does not change the piece
function run(s){let n=s||1;return()=>(n=(n*16807)%2147483647)/2147483647;}
const hash=(x,y,s)=>{let n=Math.imul(x*374761393+y*668265263+s*1442695041|0,1274126177);n=(n^(n>>>13))*1274126177|0;return ((n^(n>>>16))>>>0)/4294967295;};
// smooth noise that repeats every `per` cells across and `pery` down (the same if left out): give the number of cells the texture covers and it tiles
function vnoise(x,y,per,s,pery){const xi=Math.floor(x),yi=Math.floor(y),fx=x-xi,fy=y-yi,u=fx*fx*(3-2*fx),v=fy*fy*(3-2*fy),py=pery||per,m=a=>((a%per)+per)%per,q=a=>((a%py)+py)%py;
  const a=hash(m(xi),q(yi),s),b=hash(m(xi+1),q(yi),s),c=hash(m(xi),q(yi+1),s),d=hash(m(xi+1),q(yi+1),s);return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v;}
function fbm(x,y,per,oct,s,pery){let a=.5,t=0,n=0,py=pery||per;for(let i=0;i<oct;i++){t+=a*vnoise(x,y,per,s+i,py);n+=a;a*=.5;x*=2;y*=2;per*=2;py*=2;}return t/n;}

window.PieceKit=function(env){
const T=window.THREE,aniso=env.aniso||4,LITE=!!env.lite;   // lite: fewer triangles, for phones
const DEFAULTS={stone:'#f1eee8',white:'#f4f2ed',black:'#17181b',leaf:'#3c6a3a',leaf2:'#5f8d4e',leaf3:'#2f5233',clay:'#c4886a',brass:'#c49a52',steel:'#b4b8be',soil:'#2e231b',cane:'#cfa873',paper:'#fbf3e2'};
let roles=Object.assign({},DEFAULTS,env.palette);
const colour=c=>new T.Color(c).convertSRGBToLinear();   // hex colours are what the eye sees; the renderer works in linear light

/* ---------- textures: drawn once, in grey, and multiplied by the colour ---------- */
// drawn by the processor, not the graphics card: daylight.js reads the average colour back, which would wait for the card
function canvas(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d',{willReadFrequently:true}),w,h);
  const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;t.anisotropy=aniso;return t;}
// f(u,v) in 0..1 gives a grey in 0..1; the texture covers w by h metres and repeats
function field(px,mw,mh,f){const t=canvas(px,px,(g)=>{const im=g.createImageData(px,px),d=im.data;
    for(let y=0;y<px;y++)for(let x=0;x<px;x++){const v=Math.max(0,Math.min(1,f(x/px,y/px)))*255,i=(y*px+x)*4;d[i]=d[i+1]=d[i+2]=v;d[i+3]=255;}g.putImageData(im,0,0);});
  t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(1/mw,1/mh);return t;}
function drawn(px,mw,mh,draw){const t=canvas(px,px,draw);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(1/mw,1/mh);return t;}
const grey=(v,a)=>'rgba('+v+','+v+','+v+','+(a==null?1:a)+')';
const TEX={
  // plain weave with slubs
  linen:()=>field(256,.16,.16,(u,v)=>{const n=40,a=Math.sin(u*n*Math.PI*2),b=Math.sin(v*n*Math.PI*2),over=(Math.floor(u*n*2)+Math.floor(v*n*2))%2;
    return .8+.1*(over?Math.abs(a):Math.abs(b))+.1*fbm(u*6,v*48,6,2,3,48)*fbm(u*48,v*6,48,2,5,6)*2-.03;}),
  // looped yarn
  boucle:()=>drawn(512,.22,.22,g=>{g.fillStyle=grey(188);g.fillRect(0,0,512,512);const rnd=run(77);
    for(let i=0;i<5200;i++){const x=rnd()*512,y=rnd()*512,r=4+rnd()*7,a=rnd()*6.28,v=200+rnd()*55;
      [0,512,-512].forEach(ox=>[0,512,-512].forEach(oy=>{const X=x+ox,Y=y+oy;if(X<-14||X>526||Y<-14||Y>526)return;
        g.lineWidth=3.6;g.strokeStyle=grey(120,.35);g.beginPath();g.arc(X+1.2,Y+1.6,r,a,a+4.2);g.stroke();
        g.lineWidth=2.6;g.strokeStyle=grey(v);g.beginPath();g.arc(X,Y,r,a,a+4.2);g.stroke();}));}}),
  // short pile that catches the light in patches
  velvet:()=>field(256,.5,.5,(u,v)=>.86+.12*fbm(u*5,v*5,5,3,9)+.04*hash(Math.floor(u*256),Math.floor(v*256),4)),
  leather:()=>field(512,.3,.3,(u,v)=>{let best=9,sec=9;const n=34,x=u*n,y=v*n,xi=Math.floor(x),yi=Math.floor(y),m=a=>((a%n)+n)%n;
    for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){const cx=xi+i+hash(m(xi+i),m(yi+j),1),cy=yi+j+hash(m(xi+i),m(yi+j),2),q=(cx-x)*(cx-x)+(cy-y)*(cy-y);if(q<best){sec=best;best=q;}else if(q<sec)sec=q;}
    return .82+.13*Math.min(1,(Math.sqrt(sec)-Math.sqrt(best))*3)+.05*fbm(u*4,v*4,4,2,6);}),
  knit:()=>field(256,.12,.12,(u,v)=>{const c=8,x=(u*c)%1,y=(v*c+Math.abs(x-.5)*.9)%1;return .66+.34*Math.pow(Math.sin(y*Math.PI),.6)*Math.pow(Math.sin(((x*2)%1)*Math.PI),.4);}),
  // grain runs along u
  wood:()=>field(512,1.5,.3,(u,v)=>{const w=fbm(u*2,v*4,2,3,11,4),ring=v*13+w*3.2+.5*fbm(u*4,v*20,4,2,17,20),s=ring-Math.floor(ring);
    return .74+.16*Math.pow(s,1.6)+.07*fbm(u*8,v*128,8,2,21,128)-.05*(hash(Math.floor(u*60),Math.floor(v*512),8)>.93?1:0)+.04;}),
  marble:()=>field(512,1.1,1.1,(u,v)=>{const w=fbm(u*3,v*3,3,5,31),q=fbm(u*2+w*1.4,v*2+w*1.4,2,4,33),a=Math.abs(q-.5)*2,b=Math.abs(fbm(u*6+w,v*6+w,6,3,41)-.5)*2;
    return .985-.34*Math.pow(1-Math.min(1,a*5),3)-.12*Math.pow(1-Math.min(1,b*7),3)-.05*w;}),
  terrazzo:()=>drawn(512,.7,.7,g=>{g.fillStyle=grey(238);g.fillRect(0,0,512,512);const rnd=run(5);for(let i=0;i<520;i++){g.save();g.translate(rnd()*512,rnd()*512);g.rotate(rnd()*6);g.fillStyle=grey(120+rnd()*110);
    g.beginPath();const r=3+rnd()*11;for(let k=0;k<6;k++)g.lineTo(Math.cos(k)*r*(.6+rnd()*.5),Math.sin(k)*r*(.6+rnd()*.5));g.fill();g.restore();}}),
  cane:()=>drawn(256,.09,.09,g=>{g.fillStyle=grey(96);g.fillRect(0,0,256,256);const s=(w,c)=>{g.lineWidth=w;g.strokeStyle=c;};
    [[13,grey(236)]].forEach(q=>{s(q[0],q[1]);for(let i=0;i<=4;i++){const p=i*64;g.beginPath();g.moveTo(p-10,0);g.lineTo(p-10,256);g.moveTo(p+10,0);g.lineTo(p+10,256);g.moveTo(0,p-10);g.lineTo(256,p-10);g.moveTo(0,p+10);g.lineTo(256,p+10);g.stroke();}});
    s(9,grey(206));for(let i=-4;i<=8;i++){g.beginPath();g.moveTo(i*64+32,0);g.lineTo(i*64+288,256);g.moveTo(i*64+32,0);g.lineTo(i*64-224,256);g.stroke();}}),
  wicker:()=>field(256,.1,.1,(u,v)=>{const n=8,cx=Math.floor(u*n),y=v*n*2+(cx%2)*.5*2,r=y-Math.floor(y),x=u*n-cx;return .42+.58*Math.pow(Math.sin(r*Math.PI),.6)*Math.pow(Math.sin(x*Math.PI),.35);}),
  pile:()=>field(256,.3,.3,(u,v)=>.82+.18*fbm(u*90,v*90,90,2,14)),
  plaster:()=>field(256,.6,.6,(u,v)=>.93+.07*fbm(u*12,v*12,12,4,51)),
  // one leaf: a pale midrib with side veins; u runs from stem to tip, v across
  leaf:()=>canvas(256,128,g=>{g.fillStyle=grey(208);g.fillRect(0,0,256,128);const sh=g.createLinearGradient(0,0,0,128);sh.addColorStop(0,grey(255,.25));sh.addColorStop(.5,grey(120,.25));sh.addColorStop(1,grey(255,.25));g.fillStyle=sh;g.fillRect(0,0,256,128);
    g.strokeStyle=grey(250,.7);g.lineWidth=3;g.beginPath();g.moveTo(0,64);g.lineTo(256,64);g.stroke();g.lineWidth=1.3;g.strokeStyle=grey(250,.4);for(let x=14;x<250;x+=22){g.beginPath();g.moveTo(x,64);g.quadraticCurveTo(x+16,40,x+34,8);g.moveTo(x,64);g.quadraticCurveTo(x+16,88,x+34,120);g.stroke();}})
};
const texs={};const tex=n=>texs[n]||(texs[n]=TEX[n]());

/* ---------- materials: k.mat(role or '#hex', finish) ---------- */
// finish: [texture, roughness, metalness, bump, more]
const FIN={
  linen:['linen',.92,0,.0035],boucle:['boucle',.96,0,.012],velvet:['velvet',.62,0,0,{sheen:.55}],leather:['leather',.46,0,.0022],knit:['knit',.95,0,.012],
  wood:['wood',.52,0,.0012],lacquer:[null,.32,0,0],paint:[null,.62,0,0],plaster:['plaster',.88,0,.004],
  gloss:[null,.16,0,0],ceramic:[null,.24,0,0,{side:2}],marble:['marble',.16,0,0],terrazzo:['terrazzo',.3,0,0],
  brass:[null,.27,.92,0],metal:[null,.34,.85,0],powder:[null,.55,.25,0],
  cane:['cane',.7,0,.004,{side:2}],wicker:['wicker',.8,0,.012,{side:2}],pile:['pile',.98,0,.01],
  leaf:['leaf',.5,0,0,{side:2}],matte:[null,.9,0,0]
};
const mats=new Map(),made=[];
let tint=null;   // while a piece with its own colour is built: {role,color}
function mat(role,finish){
  finish=finish||'paint';const own=tint&&role===tint.role?tint.color:null,key=(own||role)+'|'+finish;
  let m=mats.get(key);if(m)return m;
  const f=FIN[finish];if(!f)throw new Error('no finish called '+finish);
  const c=own||(role[0]==='#'?role:roles[role]);if(!c)throw new Error('no colour called '+role);
  const o={color:colour(c),roughness:f[1],metalness:f[2]};
  if(f[0]){o.map=tex(f[0]);if(f[3]){o.bumpMap=o.map;o.bumpScale=f[3];}}
  const x=f[4]||{};if(x.side)o.side=T.DoubleSide;
  m=x.sheen?new T.MeshPhysicalMaterial(o):new T.MeshStandardMaterial(o);
  if(x.sheen){m.userData.sheen=x.sheen;m.sheen=new T.Color(m.color).lerp(new T.Color(1,1,1),.12).multiplyScalar(x.sheen);}
  m.userData.role=own||role[0]==='#'?null:role;
  mats.set(key,m);made.push(m);if(env.onMaterial)env.onMaterial(m);return m;}
// a new palette repaints what is already there, in place
function setPalette(p){roles=Object.assign({},DEFAULTS,p);
  made.forEach(m=>{const r=m.userData.role;if(!r||!roles[r])return;m.color.copy(colour(roles[r]));
    if(m.sheen)m.sheen.copy(m.color).lerp(new T.Color(1,1,1),.12).multiplyScalar(m.userData.sheen);});}
// a drawing of the piece's own (a rug, a print): draw(g,w,h) paints it in full colour. Pass a key to share it between copies.
const pics=new Map();
function picture(key,w,h,draw,o){let m=pics.get(key);if(m)return m;
  m=new T.MeshStandardMaterial(Object.assign({map:canvas(w,h,draw),roughness:.9},o||{}));m.userData.own=true;pics.set(key,m);if(env.onMaterial)env.onMaterial(m);return m;}
// drawings that use the palette are done again when it changes: draw(g,w,h,c) gets c(role) -> '#hex'. Those on
// show are done over the next frames (repaint), one that nothing shows when a piece asks for it again (pictureOf, fresh)
const live=new Map();let queue=[];
function fresh(m){const l=live.get(m);if(l&&l.old)l.again();return m;}
// a drawing made for one colour that is no longer worn. Drawn again if it is asked for
function drop(m){const l=live.get(m);if(!l||!l.own)return;live.delete(m);pics.delete(l.key);if(m.map)m.map.dispose();m.dispose();}
// goes on for about ms milliseconds; true while something was done
function repaint(ms){if(!queue.length)return false;const t=performance.now();while(queue.length&&performance.now()-t<ms){const l=queue.shift();if(l.old)l.again();}return true;}
function pictureOf(key,w,h,draw,o){const own=tint?tint.role+tint.color:'',k2=key+'|'+own,was=tint;let m=pics.get(k2);if(m)return fresh(m);
  const c=r=>was&&r===was.role?was.color:r[0]==='#'?r:roles[r];
  m=picture(k2,w,h,(g,W,H)=>draw(g,W,H,c),o);const l={old:false,own,key:k2,again(){l.old=false;const cv=m.map.image,g=cv.getContext('2d');g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.clearRect(0,0,cv.width,cv.height);draw(g,cv.width,cv.height,c);m.map.needsUpdate=true;}};live.set(m,l);return m;}

/* ---------- shapes: each returns a geometry centred on the origin, in metres ---------- */
// one-dimensional grid for a side of half-length a with a rounded rim r: k steps in each rim, m across the middle
function line(a,r,k,m){const out=[];for(let j=0;j<=k;j++)out.push(-a+r-r*Math.tan((k-j)/k*Math.PI/4));for(let j=1;j<=m;j++)out.push(-a+r+(2*a-2*r)*j/m);for(let j=1;j<=k;j++)out.push(a-r+r*Math.tan(j/k*Math.PI/4));return out;}
// a box with rounded edges. puff>0 swells the faces like a cushion (in metres at the middle of each face)
function box(w,h,d,r,puff){
  const a=[w/2,h/2,d/2],thin=Math.min(w,h,d);r=r==null?Math.min(.008,thin*.3):r;r=Math.min(r,thin/2*.999);
  if(r<.0015&&!puff)return new T.BoxGeometry(w,h,d);
  const k=r<.012?1:r<.03||LITE?2:4,L=a.map((q,i)=>line(q,r,k,puff?(LITE?4:6):1)),n=L.map(l=>l.length-1);
  const g=new T.BoxGeometry(2,2,2,n[0],n[1],n[2]),p=g.attributes.position,nor=g.attributes.normal,v=new T.Vector3(),c=new T.Vector3();
  for(let i=0;i<p.count;i++){const q=[p.getX(i),p.getY(i),p.getZ(i)].map((t,x)=>L[x][Math.round((t+1)/2*n[x])]);
    v.fromArray(q);c.fromArray(q.map((t,x)=>Math.max(r-a[x],Math.min(a[x]-r,t))));v.sub(c);if(v.lengthSq()<1e-12)v.fromBufferAttribute(nor,i);v.normalize();nor.setXYZ(i,v.x,v.y,v.z);c.addScaledVector(v,r);
    if(puff){const e=[c.x/a[0],c.y/a[1],c.z/a[2]].map(t=>1-t*t*t*t),big=Math.max(w,h,d);   // each face swells in proportion to how wide it is
      c.x+=v.x*puff*Math.min(1,Math.min(h,d)/big*1.2)*e[1]*e[2];c.y+=v.y*puff*Math.min(1,Math.min(w,d)/big*1.6)*e[0]*e[2];c.z+=v.z*puff*Math.min(1,Math.min(w,h)/big*1.2)*e[0]*e[1];}
    p.setXYZ(i,c.x,c.y,c.z);}
  if(puff)smooth(g);return g;}
// normals from the faces, shared by points in the same place, so seams do not show
function smooth(g){g.computeVertexNormals();const p=g.attributes.position,n=g.attributes.normal,m=new Map(),key=i=>Math.round(p.getX(i)*2e4)+','+Math.round(p.getY(i)*2e4)+','+Math.round(p.getZ(i)*2e4);
  for(let i=0;i<p.count;i++){const k=key(i),s=m.get(k)||[0,0,0];s[0]+=n.getX(i);s[1]+=n.getY(i);s[2]+=n.getZ(i);m.set(k,s);}
  // where opposite faces meet in a point their sum is nothing: such a point keeps its own side's direction
  for(let i=0;i<p.count;i++){const s=m.get(key(i)),l=Math.hypot(s[0],s[1],s[2]);if(l>.05)n.setXYZ(i,s[0]/l,s[1]/l,s[2]/l);else if(Math.hypot(n.getX(i),n.getY(i),n.getZ(i))<.5)n.setXYZ(i,0,0,1);}return g;}
// a throw cushion standing in the x-y plane: full in the middle, pinched at the corners
function pillow(w,h,t,s){const N=LITE?10:14,pos=[],uv=[],idx=[];s=s||1;
  [1,-1].forEach((f,fi)=>{for(let j=0;j<=N;j++)for(let i=0;i<=N;i++){const u=i/N*2-1,v=j/N*2-1,rim=(i===0||j===0||i===N||j===N);
      const x=u*w/2*(1-.09*(1-v*v)*u*u),y=v*h/2*(1-.09*(1-u*u)*v*v),full=Math.pow(Math.max(0,(1-u*u*u*u)*(1-v*v*v*v)),.55);
      const wr=rim?0:.006*(vnoise(u*3+s*7,v*3+fi*5,97,s)-.5)*2;pos.push(x,y,f*(t/2*full+wr));uv.push(x,y);}
    const o=fi*(N+1)*(N+1);for(let j=0;j<N;j++)for(let i=0;i<N;i++){const a=o+j*(N+1)+i,b=a+1,c=a+N+1,d=c+1;if(f>0)idx.push(a,b,d,a,d,c);else idx.push(a,d,b,a,c,d);}});
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);return smooth(g);}
// a cloth laid over something: f(u,v) -> [x,y,z] for u,v in 0..1; thickness gives it a second side
function cloth(f,nu,nv,thick){nu=nu||20;nv=nv||20;const pos=[],idx=[];for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++)pos.push.apply(pos,f(i/nu,j/nv));
  for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=j*(nu+1)+i,b=a+1,c=a+nu+1,d=c+1;idx.push(a,c,b,b,c,d);}
  let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);smooth(g);
  if(thick){const n=g.attributes.normal,q=pos.length/3,p2=pos.slice(),i2=idx.slice();for(let i=0;i<q;i++)p2.push(pos[i*3]-n.getX(i)*thick,pos[i*3+1]-n.getY(i)*thick,pos[i*3+2]-n.getZ(i)*thick);
    for(let i=0;i<idx.length;i+=3)i2.push(idx[i]+q,idx[i+2]+q,idx[i+1]+q);
    const edge=[];for(let i=0;i<nu;i++)edge.push([i,i+1]);for(let j=0;j<nv;j++)edge.push([j*(nu+1)+nu,(j+1)*(nu+1)+nu]);for(let i=nu;i>0;i--)edge.push([nv*(nu+1)+i,nv*(nu+1)+i-1]);for(let j=nv;j>0;j--)edge.push([j*(nu+1),(j-1)*(nu+1)]);
    edge.forEach(e=>i2.push(e[0],e[1],e[1]+q,e[0],e[1]+q,e[0]+q));
    g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p2,3));g.setIndex(i2);smooth(g);}
  return g;}
// a round, turned shape: profile is [radius, y] from bottom to top; sharp corners are kept when you repeat a point
const lathe=(profile,seg)=>new T.LatheGeometry(profile.map(q=>new T.Vector2(Math.max(0,q[0]),q[1])),Math.round((seg||40)*(LITE?.6:1)));
// a disc or drum with its edges eased: r radius, h height, e the edge
const drum=(r,h,e,seg)=>{e=Math.min(e==null?.006:e,h/2,r/2);const q=[[0,-h/2],[r-e,-h/2],[r-e,-h/2]];for(let i=1;i<=3;i++){const a=i/3*Math.PI/2;q.push([r-e+e*Math.sin(a),-h/2+e-e*Math.cos(a)]);}
  for(let i=0;i<=3;i++){const a=i/3*Math.PI/2;q.push([r-e+e*Math.cos(a),h/2-e+e*Math.sin(a)]);}q.push([r-e,h/2],[0,h/2]);return lathe(q,seg||48);};
const cyl=(r0,r1,h,seg)=>new T.CylinderGeometry(r1,r0,h,seg||24);   // r0 at the bottom
const ball=(r,seg)=>new T.SphereGeometry(r,seg||24,Math.round((seg||24)*.7));
const torus=(r,t,seg,arc)=>new T.TorusGeometry(r,t,12,seg||40,arc||Math.PI*2);
// a bent rod through points
function tube(points,r,o){o=o||{};const c=new T.CatmullRomCurve3(points.map(q=>new T.Vector3(q[0],q[1],q[2])),!!o.closed,o.type||'centripetal');return new T.TubeGeometry(c,o.seg||Math.max(12,points.length*8),r,o.sides||10,!!o.closed);}
// a straight leg from a to b, r0 thick at a and r1 at b
function rod(a,b,r0,r1,seg){const A=new T.Vector3().fromArray(a),B=new T.Vector3().fromArray(b),len=A.distanceTo(B),g=new T.CylinderGeometry(r1==null?r0:r1,r0,len,seg||14);
  g.applyMatrix4(new T.Matrix4().makeRotationFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),B.clone().sub(A).normalize())));g.translate((A.x+B.x)/2,(A.y+B.y)/2,(A.z+B.z)/2);return g;}
// a flat outline given thickness: points [[x,y],...] or a THREE.Shape; lies in x-y, thick along z, edges eased by e
function extrude(shape,depth,e,seg){if(Array.isArray(shape))shape=new T.Shape(shape.map(q=>new T.Vector2(q[0],q[1])));e=e||0;
  const g=new T.ExtrudeGeometry(shape,{depth:Math.max(.0001,depth-2*e),bevelEnabled:e>0,bevelThickness:e,bevelSize:e,bevelOffset:-e,bevelSegments:3,curveSegments:seg||24});g.translate(0,0,-(depth-2*e)/2);return g;}
// a rounded rectangle or stadium outline, for extrude
function rounded(w,h,r){const s=new T.Shape(),x=w/2,y=h/2;r=Math.min(r,x,y);s.moveTo(-x+r,-y);s.lineTo(x-r,-y);s.absarc(x-r,-y+r,r,-Math.PI/2,0);s.lineTo(x,y-r);s.absarc(x-r,y-r,r,0,Math.PI/2);s.lineTo(-x+r,y);s.absarc(-x+r,y-r,r,Math.PI/2,Math.PI);s.lineTo(-x,-y+r);s.absarc(-x+r,-y+r,r,Math.PI,Math.PI*1.5);return s;}
// one leaf along +x from the origin: length l, width w, drooping by `bend` (radians at the tip), folded a little along the midrib. shape(t) gives the half-width 0..1
function leaf(l,w,bend,fold,shape){const N=10,M=4,pos=[],uv=[],idx=[];bend=bend||0;fold=fold==null?.25:fold;shape=shape||(t=>Math.pow(Math.sin(Math.PI*Math.pow(t,.75)),.8));
  let x=0,y=0,a=0;for(let i=0;i<=N;i++){const t=i/N;if(i){a=-bend*t;x+=l/N*Math.cos(a);y+=l/N*Math.sin(a);}const hw=w/2*shape(t);
    for(let j=0;j<=M;j++){const v=j/M*2-1;pos.push(x-Math.sin(a)*Math.abs(v)*hw*fold,y+Math.cos(a)*Math.abs(v)*hw*fold,v*hw);uv.push(t,j/M);}}
  for(let i=0;i<N;i++)for(let j=0;j<M;j++){const p=i*(M+1)+j,q=p+M+1;idx.push(p,p+1,q,q,p+1,q+1);}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();return g;}
// put many shapes into one: list of [geometry, x,y,z, rx,ry,rz, scale]; rotation order YXZ (turn, then tip, then roll)
const MX=new T.Matrix4(),QX=new T.Quaternion(),EX=new T.Euler(),NM=new T.Matrix3(),VX=new T.Vector3();
function merge(list){let nv=0,ni=0;const gs=list.map(q=>{const g=q[0];if(!g.index)index(g);nv+=g.attributes.position.count;ni+=g.index.count;return g;});
  const P=new Float32Array(nv*3),N=new Float32Array(nv*3),U=new Float32Array(nv*2),I=nv>65535?new Uint32Array(ni):new Uint16Array(ni);let v0=0,i0=0;
  list.forEach((q,n)=>{const g=gs[n],p=g.attributes.position,no=g.attributes.normal,u=g.attributes.uv,s=q[7]==null?1:q[7];
    EX.set(q[4]||0,q[5]||0,q[6]||0,'YXZ');QX.setFromEuler(EX);MX.compose(new T.Vector3(q[1]||0,q[2]||0,q[3]||0),QX,Array.isArray(s)?new T.Vector3(s[0],s[1],s[2]):new T.Vector3(s,s,s));NM.getNormalMatrix(MX);
    for(let i=0;i<p.count;i++){VX.fromBufferAttribute(p,i).applyMatrix4(MX).toArray(P,(v0+i)*3);VX.fromBufferAttribute(no,i).applyMatrix3(NM).normalize().toArray(N,(v0+i)*3);if(u){U[(v0+i)*2]=u.getX(i);U[(v0+i)*2+1]=u.getY(i);}}
    for(let i=0;i<g.index.count;i++)I[i0+i]=g.index.getX(i)+v0;v0+=p.count;i0+=g.index.count;});
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('normal',new T.BufferAttribute(N,3));g.setAttribute('uv',new T.BufferAttribute(U,2));g.setIndex(new T.BufferAttribute(I,1));return g;}
function index(g){const n=g.attributes.position.count,I=n>65535?new Uint32Array(n):new Uint16Array(n);for(let i=0;i<n;i++)I[i]=i;g.setIndex(new T.BufferAttribute(I,1));return g;}

/* texture coordinates in metres: each triangle takes the plane it faces, and the grain (u) runs along the longer side of the part */
let part=0;
function metres(g){if(!g.index)index(g);g.computeBoundingBox();const b=g.boundingBox,size=[b.max.x-b.min.x,b.max.y-b.min.y,b.max.z-b.min.z];
  const P=g.attributes.position,N=g.attributes.normal,I=g.index,map=new Map(),pos=[],nor=[],uv=[],idx=[],ox=(part*.377)%1.5,oy=(part*.231)%1.1;part++;
  const e1=[0,0,0],e2=[0,0,0],q=[P.array,N.array];
  for(let t=0;t<I.count;t+=3){const v=[I.getX(t),I.getX(t+1),I.getX(t+2)];for(let c=0;c<3;c++){e1[c]=q[0][v[1]*3+c]-q[0][v[0]*3+c];e2[c]=q[0][v[2]*3+c]-q[0][v[0]*3+c];}
    const n=[Math.abs(e1[1]*e2[2]-e1[2]*e2[1]),Math.abs(e1[2]*e2[0]-e1[0]*e2[2]),Math.abs(e1[0]*e2[1]-e1[1]*e2[0])],ax=n[0]>=n[1]&&n[0]>=n[2]?0:n[1]>=n[2]?1:2;
    let a=(ax+1)%3,c=(ax+2)%3;if(size[c]>size[a]){const s=a;a=c;c=s;}
    for(const i of v){const k=i*3+ax;let j=map.get(k);if(j===undefined){j=pos.length/3;map.set(k,j);for(let x=0;x<3;x++){pos.push(q[0][i*3+x]);nor.push(q[1][i*3+x]);}uv.push(q[0][i*3+a]+ox,q[0][i*3+c]+oy);}idx.push(j);}}
  const r=new T.BufferGeometry();r.setAttribute('position',new T.Float32BufferAttribute(pos,3));r.setAttribute('normal',new T.Float32BufferAttribute(nor,3));r.setAttribute('uv',new T.Float32BufferAttribute(uv,2));r.setIndex(idx);return r;}

/* put a shape into the piece. o: {rx,ry,rz (order YXZ), s: scale or [x,y,z], uv:false to keep the shape's own texture coordinates, shadow:false} */
let into=null;
function add(geo,m,x,y,z,o){o=o||{};let g=geo;if(!g.index)index(g);
  if(o.uv!==false&&m.map&&!m.userData.own)g=metres(g);
  Object.keys(g.attributes).forEach(a=>{if(a!=='position'&&a!=='normal'&&a!=='uv')g.deleteAttribute(a);});
  if(!g.attributes.uv)g.setAttribute('uv',new T.BufferAttribute(new Float32Array(g.attributes.position.count*2),2));
  const s=new T.Mesh(g,m);s.position.set(x||0,y||0,z||0);s.rotation.order='YXZ';s.rotation.set(o.rx||0,o.ry||0,o.rz||0);if(o.s!=null){if(Array.isArray(o.s))s.scale.fromArray(o.s);else s.scale.setScalar(o.s);}
  s.castShadow=s.receiveShadow=o.shadow!==false;(o.to||into).add(s);return s;}
function group(x,y,z,ry,to){const g=new T.Group();g.position.set(x||0,y||0,z||0);g.rotation.y=ry||0;(to||into).add(g);return g;}

/* light: lamp shades and bulbs glow after dark (setNight 0..1) */
const glow=new T.MeshStandardMaterial({color:colour('#fff4e0'),emissive:colour('#ffd9a0'),emissiveIntensity:.35,roughness:.7,side:T.DoubleSide});glow.userData.own=true;if(env.onMaterial)env.onMaterial(glow);
function setNight(n){glow.emissiveIntensity=.35+1.5*n;}
const glass=new T.MeshStandardMaterial({color:colour('#dfeef0'),transparent:true,opacity:.25,roughness:.05,metalness:0,depthWrite:false});glass.userData.own=true;if(env.onMaterial)env.onMaterial(glass);

const k={mat,add,group,picture,pictureOf,canvas,glow,glass,screen:env.screen||mat('black','gloss'),monitor:env.monitor||env.screen||mat('black','gloss'),mirror:env.mirror||(()=>{}),   // k.mirror(flat geometry facing +z, x,y,z, group): a real reflection
  
  box,pillow,cloth,lathe,drum,cyl,ball,torus,tube,rod,extrude,rounded,leaf,merge,smooth,
  rnd:s=>run((s*7919+13)%2147483647),   // k.rnd(5) starts a repeatable run of random numbers
  colour,role:r=>tint&&r===tint.role?tint.color:roles[r]||r,
  // shown: a Set of the materials on show, if known
  setPalette(p,shown){setPalette(p);queue=[];live.forEach((l,m)=>{l.old=true;if(!shown||shown.has(m))queue.push(l);});},repaint,fresh,drop,setNight,
  /* build one piece into a fresh group. color: its own colour, instead of the palette's */
  /* photo: {texture, aspect (width / height)} for a picture the visitor uploaded; the piece finds it in k.photo */
  make(def,color,photo){const g=new T.Group();into=g;tint=color&&def.tint?{role:def.tint,color}:null;part=0;k.photo=photo||null;
    try{def.build(k,g);}finally{tint=null;into=null;k.photo=null;}return g;},photo:null,
  get materials(){return made;}};
return k;};
})();
