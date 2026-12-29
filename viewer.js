/* The engine. It draws the flat named by ?flat= in window.FLATS and moves you through it: first person, third person, the floor
   plan (flat or as a dollhouse) and the guided tour. What stands in the flat is kept by design.js; every button is in studio.js.
   Both work through window.Bair, put together at the end of this file. */
(function(){
// only the flat's own keys count, so ?flat=constructor and the like fall back instead of crashing
const QS=new URLSearchParams(location.search),FKEY=(window.BAIR_FLAT||QS.get('flat')||'c').toLowerCase(),FOUND=Object.prototype.hasOwnProperty.call(window.FLATS,FKEY);
if(!FOUND)console.warn('No flat called "'+FKEY+'", showing unit C.');
const FLATKEY=FOUND?FKEY:'c',FLAT=window.FLATS[FLATKEY],{w:W,d:D,h:H}=FLAT.size,[CX,CZ]=FLAT.center;
// language: ?lang= first, then the one saved under localStorage 'bair.lang' (set here and on the front page), then FIRST_LANG of i18n.js. A flat only switches if it has its own words in
// that language (i18n.<lang> in its file), so a half-translated page never appears.
const store=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v);}catch(e){}return null;};
// Only languages that really exist count (own keys, as with ?flat=), so ?lang=constructor or a typo neither wins nor gets saved.
// The visitor's choice is kept even on a flat that is in English only, so their way back and onward keeps it.
const own=(o,k)=>!!o&&Object.prototype.hasOwnProperty.call(o,k),known=k=>k==='en'||own(window.I18N,k);
const QL=(window.BAIR_LANG||QS.get('lang')||'').toLowerCase(),SL=(store('bair.lang')||'').toLowerCase();
const ASKED=known(QL)?QL:known(SL)?SL:window.FIRST_LANG||'en',PACK=own(window.I18N,ASKED)?window.I18N[ASKED]:null,LOC=own(FLAT.i18n,ASKED)?FLAT.i18n[ASKED]:null;
const LANG=ASKED!=='en'&&PACK&&LOC?ASKED:'en',L=LANG==='en'?{}:LOC;
if(QL&&QL===ASKED)store('bair.lang',ASKED);
const WORDS=Object.assign({},PACK&&LANG!=='en'?PACK.words:{},L.words);
// English text in, this page's language out; text with no translation stays English
function tr(s,vars){if(typeof s!=='string')return s;
  let o=Object.prototype.hasOwnProperty.call(WORDS,s)?WORDS[s]:LANG!=='en'&&PACK.fix?PACK.fix(s):s;
  return vars?o.replace(/\{(\w+)\}/g,(m,k)=>vars[k]):o;}
document.documentElement.lang=LANG;
document.title=L.title||FLAT.title;
// the flat's own words go into the page before it is built: unit C's options look for their buttons in them
document.getElementById('flatwords').innerHTML=(L.panel||FLAT.panel)+(FLAT.parked||'');
// what studio.js and design.js listen to: Bair.on('view',fn)
const ears={};const on=(name,fn)=>{(ears[name]=ears[name]||[]).push(fn);},emit=(name,...a)=>(ears[name]||[]).forEach(f=>f(...a));
// without a 3D view the controls would do nothing, so the message takes their place
function fail(msg){const e=document.getElementById('err');e.textContent=msg||tr('This 3D view needs WebGL, which this browser has turned off.');e.hidden=false;document.body.classList.add('no3d');
  const to=LANG!=='en'?'en':Object.keys(FLAT.i18n||{}).find(k=>known(k));if(to){const a=document.createElement('a'),u=new URL(location.href);u.searchParams.set('lang',to);a.href=u.href;a.lang=to;a.textContent=to==='en'?'English':window.I18N[to].name;e.append(' ',a);}
  const l=document.getElementById('loading');if(l)l.hidden=true;}
if(!window.THREE){fail(tr('The 3D library could not be loaded. Check your connection and reload the page.'));return;}
const canvas=document.getElementById('c'), stage=document.getElementById('stage');
const calm=!!(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches);
// phones and small laptops get a lighter renderer: lower resolution, no multisampling at high density, smaller shadow map
const DPR=window.devicePixelRatio||1,LOWQ=!!(window.matchMedia&&matchMedia('(pointer:coarse)').matches)||(navigator.hardwareConcurrency||8)<=4;
let renderer;
const AA=!(LOWQ&&DPR>=1.5);
try{renderer=new THREE.WebGLRenderer({canvas,antialias:AA});}catch(e){fail();return;}
/* The graphics card makes a program for every kind of material: about twenty, on a first visit up to a third of a second each.
   three.js asks about a program as soon as it has started it, and that question waits for the answer, so they were made one after
   the other. prepare() puts the question off: the card works on all of them at once, while the flat is still being built.
   prepared() asks it when they are done or, with now, before anything is drawn. (Written for r128, which the page asks for by number.) */
const GL=renderer.getContext(),DONE=(GL.getExtension('KHR_parallel_shader_compile')||{}).COMPLETION_STATUS_KHR;let making=[];const unasked=new Set();
function prepare(each){
  const s=Object.create(scene),had=new Set(renderer.info.programs);s.traverse=each;
  if(!DONE)return renderer.compile(s,camera);
  s.traverse=f=>each(o=>{if(o.material)[].concat(o.material).forEach(m=>unasked.add(m));f(o);});
  const check=renderer.debug.checkShaderErrors;renderer.debug.checkShaderErrors=false;GL.getProgramParameter=()=>0;
  try{renderer.compile(s,camera);}finally{delete GL.getProgramParameter;renderer.debug.checkShaderErrors=check;}
  renderer.info.programs.forEach(p=>{if(!had.has(p))making.push(p);});}
function prepared(now){
  making=making.filter(p=>p.program);   // without those that were thrown away meanwhile
  if(!now&&!making.every(p=>GL.getProgramParameter(p.program,DONE)!==false))return false;
  if(making.length){making.forEach(p=>{
      if(!GL.getProgramParameter(p.program,GL.LINK_STATUS)&&!GL.isContextLost())console.error('Shader error in '+p.name,GL.getProgramInfoLog(p.program),(GL.getAttachedShaders(p.program)||[]).map(x=>GL.getShaderInfoLog(x)).join(''));
      const u=p.getUniforms(),real=new u.constructor(GL,p.program);u.seq=real.seq;u.map=real.map;});
    unasked.forEach(m=>{renderer.properties.get(m).currentProgram=undefined;m.needsUpdate=true;});}
  making=[];unasked.clear();return true;}
{const draw=renderer.render;renderer.render=function(s,c){if(making.length)prepared(true);draw.call(this,s,c);};}
let pixelRatio=Math.min(DPR,LOWQ?1.5:2);renderer.setPixelRatio(pixelRatio);
const ANISO=Math.min(LOWQ?2:8,renderer.capabilities.getMaxAnisotropy());
// the shadow map is redrawn only when something that casts or receives a shadow changes (see shadowsChanged)
renderer.shadowMap.enabled=true; renderer.shadowMap.type=THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate=false;
renderer.outputEncoding=THREE.sRGBEncoding;
// After the GPU drops and restores the context, everything that was drawn into a GPU texture is gone: the shadow map, the
// reflections and the light volume. Build them again and draw a frame. (Meshes and images re-upload by themselves.)
canvas.addEventListener('webglcontextrestored',()=>{
  making=[];unasked.clear();GL.getExtension('KHR_parallel_shader_compile');
  if(envRT){envRT=null;if(realActive){makeEnv();scene.environment=envRT.texture;}}
  if(photo)photo.reset();else if(realActive)makePhoto();   // one turned on while the context was gone starts now
  if(daylight&&daylight.reset)daylight.reset();
  shadowsChanged();});
// draw only when something changed; walking, the tour and camera flights draw every frame
let needsRender=true,shadowsDirty=true,bakeDirty=true,colDirty=true;   // bakeDirty: the merged meshes are stale (see rebake)
function invalidate(){needsRender=true;}
function shadowsChanged(){shadowsDirty=colDirty=true;needsRender=true;}
// something was added, taken away, moved or repainted
function changed(){bakeDirty=true;shadowsChanged();}

const scene=new THREE.Scene();
const camera=new THREE.PerspectiveCamera(40,1,0.1,100);

/* ---------- materials ---------- */
// Hex colours are what the eye sees; the renderer works in linear light. The flats give plain hex colours, so once a flat is
// built every material is converted, once (see toLinear). The colours that follow the palette are set already converted.
const lin=c=>new THREE.Color(c).convertSRGBToLinear();
const linDone=new WeakSet();
const M={};
function mat(k,o){M[k]=new THREE.MeshStandardMaterial(Object.assign({roughness:.85,metalness:0},o||{}));return M[k];}
['floor','tile','wall','wood','woodDark','sofa','rug','fabric','accent','counter','cabinet'].forEach(k=>mat(k));
mat('white',{color:'#f6f6f4',roughness:.6}); mat('black',{color:'#15161a',roughness:.5});
mat('metal',{color:'#b9bec6',roughness:.35,metalness:.6}); mat('plant',{color:'#4f7d4a'});
mat('pot',{color:'#8d8478'}); mat('slab',{color:'#bfc3c8'});
mat('glass',{color:'#bfe0ee',transparent:true,opacity:.22,roughness:.1,depthWrite:false});
mat('trim',{color:'#d6d8dc',roughness:.55});
function canvasTex(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d',{willReadFrequently:true}),w,h);
  const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;return t;}
// pictures on the screens: a landscape on the TVs, a desktop with two windows on the monitors
const tvPicture=canvasTex(512,288,g=>{
  const sky=g.createLinearGradient(0,0,0,220);sky.addColorStop(0,'#1d2b57');sky.addColorStop(.65,'#b8648a');sky.addColorStop(1,'#f4a261');
  g.fillStyle=sky;g.fillRect(0,0,512,288);g.fillStyle='#ffe1a8';g.beginPath();g.arc(340,170,34,0,Math.PI*2);g.fill();
  [['#6b4c7a',190,30,1.7],['#3f3560',220,26,2.6],['#1f2140',252,18,3.9]].forEach(h=>{g.fillStyle=h[0];g.beginPath();g.moveTo(0,288);
    for(let x=0;x<=512;x+=8)g.lineTo(x,h[1]-h[2]*Math.sin(x/512*Math.PI*h[3]+h[3]));g.lineTo(512,288);g.fill();});});
const desktopPicture=canvasTex(512,288,g=>{
  const bg=g.createLinearGradient(0,0,512,288);bg.addColorStop(0,'#1b2a4a');bg.addColorStop(1,'#3a2a5c');g.fillStyle=bg;g.fillRect(0,0,512,288);
  [[28,24,280,220],[324,52,160,170]].forEach(win=>{const [x,y,w,h]=win;g.fillStyle='#12151f';g.fillRect(x,y,w,h);g.fillStyle='#2a2f40';g.fillRect(x,y,w,18);
    ['#ff6b6b','#ffd166','#3ddc97'].forEach((c,i)=>{g.fillStyle=c;g.fillRect(x+8+i*13,y+6,7,7);});
    for(let i=0;y+30+i*13<y+h-10;i++){g.fillStyle=['#7aa2f7','#9ece6a','#e0af68','#8b93a7'][i%4];g.fillRect(x+12+(i%3)*12,y+30+i*13,((i*47)%90)+w*.25,5);}});
  g.fillStyle='rgba(10,12,20,.85)';g.fillRect(0,266,512,22);for(let i=0;i<8;i++){g.fillStyle=i?'#5b647d':'#f39a1f';g.fillRect(12+i*24,270,14,14);}});
[['screen',desktopPicture],['tv',tvPicture]].forEach(s=>{mat(s[0],{color:'#000000',emissive:'#ffffff',emissiveMap:s[1],emissiveIntensity:.95,roughness:.25,toneMapped:false});});
mat('led',{color:'#ffffff',emissive:'#ffffff',emissiveIntensity:1.4});
mat('lamp',{color:'#fff3d6',emissive:'#ffe2a8',emissiveIntensity:.9});
mat('kWhite',{color:'#f1f1ee',roughness:.6}); mat('kWalnut',{color:'#8c5a34',roughness:.75}); mat('kButcher',{color:'#c68b4a',roughness:.6});
mat('kBlack',{color:'#1a1b1f',roughness:.72}); mat('kOak',{color:'#c79d6a',roughness:.7}); mat('kTop',{color:'#f6f4ee',roughness:.45}); mat('kSplash',{color:'#f4f4f2',roughness:.35});

/* surface textures, drawn in code; box() maps them in metres so the grain keeps one size on every piece */
mat('ceramic',{color:'#f6f6f4',roughness:.18,side:THREE.DoubleSide}); mat('bathTile',{color:'#eef0f2',roughness:.25}); mat('curtain',{color:'#c9c5bd',roughness:.95,side:THREE.DoubleSide}); mat('throw',{color:'#8d8478',roughness:.98});
let noise=11;const rnd=()=>(noise=(noise*16807)%2147483647)/2147483647;
function surface(size,metres,draw){const t=canvasTex(size,size,draw);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(1/metres,1/metres);t.anisotropy=ANISO;return t;}
const grey=(v,a)=>'rgba('+v+','+v+','+v+','+(a==null?1:a)+')';
function streaks(g,x0,y0,w,h,n){for(let i=0;i<n;i++){const y=y0+2+rnd()*(h-4),len=w*(.3+rnd()*.7),x=x0+rnd()*(w-len);
  g.strokeStyle=grey(90,.08+rnd()*.14);g.lineWidth=.6+rnd()*1.6;g.beginPath();g.moveTo(x,y);g.bezierCurveTo(x+len*.3,y+rnd()*5-2.5,x+len*.7,y+rnd()*5-2.5,x+len,y);g.stroke();}}
const planks=surface(512,1.2,g=>{for(let r=0;r<8;r++){const y=r*64,joint=Math.floor(rnd()*512);
  [[joint,256],[(joint+256)%512,256]].forEach(b=>{const v=Math.floor(222+rnd()*33);[0,-512].forEach(o=>{g.fillStyle=grey(v);g.fillRect(b[0]+o,y,b[1],64);});});
  streaks(g,0,y,512,64,26);g.fillStyle=grey(60,.45);g.fillRect(0,y,512,2);g.fillRect(joint,y,2,64);g.fillRect((joint+256)%512,y,2,64);}});
const grain=surface(256,.7,g=>{g.fillStyle=grey(244);g.fillRect(0,0,256,256);streaks(g,0,0,256,256,150);});
function weaveDraw(g){g.fillStyle=grey(240);g.fillRect(0,0,128,128);
  for(let y=0;y<128;y+=4)for(let x=0;x<128;x+=4){g.fillStyle=grey(((x+y)/4)%2?255:196,.55);g.fillRect(x+rnd()*1.5,y+rnd()*1.5,3,3);}}
const weave=surface(128,.14,weaveDraw),rugWeave=surface(128,.3,weaveDraw);
const stone=surface(512,1,g=>{g.fillStyle=grey(246);g.fillRect(0,0,512,512);
  for(let i=0;i<2600;i++){g.fillStyle=grey(rnd()<.5?150:255,.25+rnd()*.35);g.fillRect(rnd()*512,rnd()*512,1+rnd()*2,1+rnd()*2);}
  for(let i=0;i<7;i++){let x=rnd()*512,y=rnd()*512;g.strokeStyle=grey(140,.22);g.lineWidth=.8+rnd();g.beginPath();g.moveTo(x,y);
    for(let k=0;k<6;k++){x+=20+rnd()*30;y+=rnd()*44-22;g.lineTo(x,y);}g.stroke();}});
const tiles=surface(256,.6,g=>{for(let i=0;i<2;i++)for(let j=0;j<2;j++){g.fillStyle=grey(Math.floor(240+rnd()*15));g.fillRect(i*128,j*128,128,128);}
  g.fillStyle=grey(170);[0,128].forEach(v=>{g.fillRect(v,0,3,256);g.fillRect(0,v,256,3);});});
[['floor',planks],['wood',grain],['kOak',grain],['kWalnut',grain],['kButcher',grain],['sofa',weave],['fabric',weave],['curtain',weave],['throw',weave],['rug',rugWeave],
 ['counter',stone],['kTop',stone],['tile',tiles],['bathTile',tiles]].forEach(t=>{M[t[0]].map=t[1];});

/* ---------- helpers ---------- */
const root=new THREE.Group();scene.add(root);
// groups that move or change on their own (walls, curtains, doors) are never merged for drawing (see rebake)
const LIVE=new Set();
// edge radius in metres by material; walls, floors, rugs and the abutting worktop pieces stay sharp
const ROUND={sofa:.07,fabric:.05,accent:.025,white:.02,black:.01,metal:.012,wood:.008,woodDark:.008,cabinet:.008,kBlack:.008};
function roundedBox(w,h,d,r){
  const k=3,n=2*k+1,g=new THREE.BoxGeometry(2,2,2,n,n,n),pos=g.attributes.position,nor=g.attributes.normal;
  const half=[w/2,h/2,d/2],v=new THREE.Vector3(),core=new THREE.Vector3();
  for(let i=0;i<pos.count;i++){
    // crowd the grid lines into the rounded rim, then push each point out from an inner box
    const q=[pos.getX(i),pos.getY(i),pos.getZ(i)].map((t,a)=>{const j=Math.round((t+1)/2*n),low=j<=k;
      return (low?-1:1)*(half[a]-r+r*Math.tan((low?k-j:j-k-1)/k*Math.PI/4));});
    v.fromArray(q);core.fromArray(q.map((t,a)=>Math.max(r-half[a],Math.min(half[a]-r,t))));
    v.sub(core).normalize();nor.setXYZ(i,v.x,v.y,v.z);
    core.addScaledVector(v,r);pos.setXYZ(i,core.x,core.y,core.z);
  }
  return g;
}
// texture coordinates in metres, one plane per box face (BoxGeometry lists its faces +x -x +y -y +z -z)
function metreUV(g,cx,cy,cz){const p=g.attributes.position,uv=g.attributes.uv,n=p.count/6;
  for(let i=0;i<p.count;i++){const f=Math.floor(i/n),x=p.getX(i)+cx,y=p.getY(i)+cy,z=p.getZ(i)+cz;uv.setXY(i,f<2?z:x,f<2||f>3?y:z);}}
function box(x0,z0,x1,z1,y0,y1,m,parent,noShadow,radius){
  const w=Math.abs(x1-x0),h=y1-y0,d=Math.abs(z1-z0),thin=Math.min(w,h,d);
  const r=thin<.045?0:Math.min(radius||ROUND[m]||0,thin*.45);   // slats, frames and handles are too thin to round
  const g=r?roundedBox(w,h,d,r):new THREE.BoxGeometry(w,h,d);
  const b=new THREE.Mesh(g,typeof m==='string'?M[m]:m);
  b.position.set((x0+x1)/2,(y0+y1)/2,(z0+z1)/2);
  if(typeof m==='string'&&!/^(screen|tv|art)/.test(m))metreUV(g,b.position.x,b.position.y,b.position.z);
  b.castShadow=!noShadow;b.receiveShadow=true;   // everything receives, or the sun would shine on it through the walls
  (parent||root).add(b);return b;
}
function cyl(x,z,r,y0,y1,m,parent,r2){
  const c=new THREE.Mesh(new THREE.CylinderGeometry(r2==null?r:r2,r,y1-y0,20),M[m]);
  c.position.set(x,(y0+y1)/2,z);c.castShadow=true;c.receiveShadow=true;(parent||root).add(c);return c;
}
function legs(x0,z0,x1,z1,h,m,t,par){t=t||.04;[[x0,z0],[x1-t,z0],[x0,z1-t],[x1-t,z1-t]].forEach(p=>box(p[0],p[1],p[0]+t,p[1]+t,0,h,m,par));}
const FIG=['#e84a5f','#3fa7d6','#f9c80e','#7b5cd6','#f08a5d','#2fbf71','#ff7eb6','#ffffff','#2d3142'];
let fi=0;
// five small characters of our own: robot, cat, mushroom, ghost, astronaut
function figure(x,y,z,s,ry,par){
  const g=new THREE.Group(),kind=fi%5,col=paint(FIG[fi++%FIG.length],.45);g.position.set(x,y,z);g.scale.setScalar(s||1);
  g.rotation.y=ry;(par||root).add(g);
  const add=(geo,m,px,py,pz)=>mesh(geo,m,px,py,pz,g),cylG=(r0,r1,h)=>new THREE.CylinderGeometry(r0,r1,h,16),ball=(r,part)=>new THREE.SphereGeometry(r,16,12,0,Math.PI*2,0,part||Math.PI);
  const eyes=(py,pz,dx)=>[-dx,dx].forEach(u=>add(ball(.0045),'black',u,py,pz));
  add(cylG(.035,.035,.008),'black',0,.004,0);
  if(kind===0){[-.012,.012].forEach(u=>add(cylG(.007,.007,.03),'metal',u,.023,0));add(roundedBox(.048,.05,.034,.008),col,0,.063,0);
    add(roundedBox(.056,.042,.042,.01),col,0,.111,0);eyes(.114,.022,.012);add(cylG(.002,.002,.022),'metal',0,.143,0);add(ball(.006),col,0,.156,0);}
  else if(kind===1){add(ball(.031),col,0,.038,0).scale.y=1.15;add(ball(.028),col,0,.09,.004);eyes(.094,.03,.01);
    [-.017,.017].forEach(u=>add(new THREE.ConeGeometry(.011,.024,8),col,u,.118,.002).rotation.z=-u*12);}
  else if(kind===2){add(cylG(.014,.021,.064),'white',0,.04,0);add(ball(.044,Math.PI/2),col,0,.068,0).scale.y=.85;
    [[0,.105,0],[.026,.093,.018],[-.028,.09,.014]].forEach(q=>add(ball(.007),'white',q[0],q[1],q[2]));eyes(.052,.017,.007);}
  else if(kind===3){add(cylG(.028,.034,.07),col,0,.043,0);add(ball(.028,Math.PI/2),col,0,.078,0);eyes(.078,.029,.01);}
  else{[-.013,.013].forEach(u=>add(cylG(.009,.01,.032),'white',u,.024,0));add(cylG(.022,.026,.046),'white',0,.063,0);add(ball(.03),'white',0,.112,0);
    add(ball(.021),'black',0,.112,.014).scale.z=.8;add(roundedBox(.03,.036,.016,.005),col,0,.068,-.03);}
}
function mesh(geo,m,x,y,z,par){const o=new THREE.Mesh(geo,typeof m==='string'?M[m]:m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;(par||root).add(o);return o;}
const paint=(color,roughness)=>new THREE.MeshStandardMaterial({color:color,roughness:roughness==null?.6:roughness});
const leafGeo=new THREE.SphereGeometry(1,10,6),leafMats=['#4f7d4a','#3f6b3c','#66955a'].map(c=>paint(c,.7));
// leaves spiral up a few stems, wider at the bottom than at the top
function plant(x,z,h,par){cyl(x,z,.14,0,.3,'pot',par,.17);cyl(x,z,.155,.3,.305,'woodDark',par);cyl(x,z,.012,.3,.3+h*.75,'plant',par);
  const n=Math.round(26+h*20);
  for(let i=0;i<n;i++){const t=i/n,a=i*2.4,out=(.05+.13*(1-t*.7))*Math.min(1,h+.2),size=.55+.45*(1-t);
    const l=mesh(leafGeo,leafMats[i%3],x+Math.cos(a)*out,.34+h*(.12+.82*t),z+Math.sin(a)*out,par);
    l.scale.set(.095*size,.008,.045*size);l.rotation.set(0,-a,.55-t*.9,'YZX');}}
// real reflections, only while inside: each mirror draws the scene a second time
const mirrors=[];
let plainGlass=null;   // a stand-in where nothing is reflected: on the buttons' pictures, or when the reflector did not load
function mirrorOf(geo,x,y,z,par){if(!THREE.Reflector||window.Bair&&window.Bair.plainMirror){plainGlass=plainGlass||new THREE.MeshStandardMaterial({color:lin('#cfd8dc'),roughness:.12,metalness:.35});linDone.add(plainGlass);const s=mesh(geo,plainGlass,x,y,z,par);return s;}
  // clipBias below zero: a mirror does not show its own frame, which came out as a saw-tooth edge
  const m=new THREE.Reflector(geo,{textureWidth:LOWQ?384:640,textureHeight:LOWQ?576:960,color:0x7f7f7f,clipBias:-.01});
  geo.computeBoundingBox();const b=geo.boundingBox;m.userData.half=[(b.max.x-b.min.x)*.45,(b.max.y-b.min.y)*.45];m.userData.mid=[(b.max.x+b.min.x)/2,(b.max.y+b.min.y)/2];
  m.getRenderTarget().texture.encoding=THREE.sRGBEncoding;m.position.set(x,y,z);m.visible=false;m.userData.mirror=true;par.add(m);mirrors.push(m);return m;}
function mirror(w,h,x,y,z,ry,par){mirrorOf(new THREE.PlaneGeometry(w,h),x,y,z,par).rotation.y=ry;}
// a piece taken away gives its mirror's picture back
function dropMirrors(g){g.traverse(o=>{if(!o.userData.mirror)return;const i=mirrors.indexOf(o);if(i>=0)mirrors.splice(i,1);o.getRenderTarget().dispose();o.material.dispose();});}
// gaming chair facing -z: five-spoke base on casters, bolstered seat and back, headrest, arms
function gamingChair(g){
  for(let i=0;i<5;i++){const spoke=new THREE.Group();spoke.rotation.y=i*Math.PI*.4;g.add(spoke);
    box(-.022,0,.022,.29,.055,.085,'black',spoke);cyl(0,.28,.028,0,.055,'black',spoke);}
  cyl(0,0,.03,.08,.4,'metal',g);box(-.11,-.11,.11,.11,.38,.43,'black',g);
  box(-.21,-.25,.21,.23,.43,.51,'black',g,false,.035);[-1,1].forEach(u=>box(u*.17,-.25,u*.27,.21,.44,.55,'black',g,false,.045));
  const back=new THREE.Group();back.position.set(0,.5,.22);back.rotation.x=.12;g.add(back);
  box(-.19,-.035,.19,.04,.02,.76,'black',back,false,.035);
  [-1,1].forEach(u=>{box(u*.15,-.075,u*.25,.03,.04,.46,'black',back,false,.045);box(u*.06,-.042,u*.085,-.03,.08,.7,'accent',back);});
  box(-.11,-.08,.11,-.03,.58,.69,'fabric',back,false,.022);
  [-1,1].forEach(u=>{box(u*.27,-.02,u*.3,.04,.46,.66,'black',g);box(u*.25,-.16,u*.32,.12,.66,.7,'black',g,false,.018);});}
// toilet with its tank at the back, facing +z before rotation
function wc(par,x,z,ry){const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=ry;par.add(g);
  box(-.2,.02,.2,.21,.4,.8,'white',g,false,.045);box(-.21,.01,.21,.22,.8,.828,'white',g,false,.012);cyl(0,.115,.035,.828,.838,'metal',g);
  cyl(0,.34,.11,0,.2,'white',g,.13).scale.z=1.4;
  lathe([[0,.13],[.1,.15],[.15,.25],[.185,.38],[.19,.41],[.15,.412],[.12,.3],[0,.25]],M.ceramic,0,0,.4,g).scale.z=1.3;
  const seat=mesh(new THREE.TorusGeometry(.152,.022,10,36),'ceramic',0,.425,.4,g);seat.rotation.x=Math.PI/2;seat.scale.set(1,1.3,.7);}
// gooseneck tap, spout toward +z before rotation
function tap(x,y,z,ry,par,m){m=m||'black';const g=new THREE.Group();g.position.set(x,y,z);g.rotation.y=ry;par.add(g);
  const bend=new THREE.CatmullRomCurve3([[0,0,0],[0,.19,0],[0,.25,.035],[0,.245,.11],[0,.2,.14]].map(q=>new THREE.Vector3(q[0],q[1],q[2])));
  cyl(0,0,.022,0,.025,m,g);mesh(new THREE.TubeGeometry(bend,32,.011,10,false),m,0,0,0,g);box(.015,-.006,.07,.006,.06,.074,m,g);}
function chair(cx,cz,rot,m,par){const g=new THREE.Group();g.position.set(cx,0,cz);g.rotation.y=rot;(par||root).add(g);
  box(-.2,-.2,.2,.2,.42,.46,m,g);box(-.2,.17,.2,.2,.46,.85,m,g);
  [[-.19,-.19],[.16,-.19],[-.19,.16],[.16,.16]].forEach(p=>box(p[0],p[1],p[0]+.03,p[1]+.03,0,.42,'black',g));return g;}

/* ---------- walls (rebuilt when height changes) ---------- */
const LOW=1.15;let fullWalls=true;
const wallG=new THREE.Group();LIVE.add(wallG);
let WALLS=[],wallShown=()=>true;
/* trim and fittings: listed like walls, so they are cut down and hidden together with the walls */
const TRIM=[];
function fit(x0,z0,x1,z1,y0,y1,m,side){TRIM.push([x0,z0,x1,z1,y0,y1,m,side]);}
// sockets and light switches on a wall face at (x,z), facing (nx,nz)
function plate(x,z,y,nx,nz,socket,side){
  const part=(u,half,tall,out,m)=>fit(nx?x:x+u-half,nz?z:z+u-half,nx?x+nx*out:x+u+half,nz?z+nz*out:z+u+half,y-tall,y+tall,m,side);
  part(0,.042,.042,.008,'white');
  if(socket)[-.016,.016].forEach(u=>part(u,.006,.006,.01,'black'));else part(0,.022,.028,.013,'trim');
}
function buildWalls(){
  shadowsChanged();bakeDirty=true;
  while(wallG.children.length){const c=wallG.children.pop();c.geometry.dispose();}
  const top=fullWalls?H:LOW;
  const put=(x0,z0,x1,z1,y0,y1,m,side)=>{y1=Math.min(y1,top);if(y1-y0<.005)return;
    const b=box(x0,z0,x1,z1,y0,y1,m,wallG,m==='glass');b.userData.side=side;};
  WALLS.forEach(w=>{if(!wallShown(w))return;
    put(w[0],w[1],w[2],w[3],w[4],w[5],w[6],w[7]);
    if(w[6]==='wall'&&w[4]===0)put(w[0]-.012,w[1]-.012,w[2]+.012,w[3]+.012,0,.07,'trim',w[7]);   // skirting board
  });
  TRIM.forEach(t=>put.apply(null,t));
}
function walls(list,shown){WALLS=list;wallShown=shown;root.add(wallG);buildWalls();}

/* ---------- lived-in things ---------- */
// hangings on the south or east side, hidden along with that wall
const dressG=new THREE.Group(),dressE=new THREE.Group();LIVE.add(dressG);LIVE.add(dressE);
function curtain(x0,x1,at,side){const w=x1-x0,g0=side==='E'?dressE:dressG,g=new THREE.PlaneGeometry(w,2.3,40,1),p=g.attributes.position;
  for(let i=0;i<p.count;i++)p.setZ(i,.025*Math.sin((p.getX(i)/w+.5)*Math.PI*8));
  g.computeVertexNormals();const uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*w*1.8,uv.getY(i)*2.3);
  if(!g0.parent)root.add(g0);
  const m=mesh(g,'curtain',(x0+x1)/2,1.2,at,g0);m.castShadow=false;
  if(side==='E'){m.position.set(at,1.2,(x0+x1)/2);m.rotation.y=-Math.PI/2;}
  return m;}
function rod(x0,x1,at,side){if(side==='E')box(at-.012,x0,at+.012,x1,2.36,2.385,'black',dressE);else box(x0,at-.012,x1,at+.012,2.36,2.385,'black',dressG);}
function book(x0,z0,x1,z1,y,color,par){box(x0,z0,x1,z1,y,y+.028,paint(color),par);box(x0+.008,z0+.006,x1+.001,z1-.006,y+.004,y+.024,'white',par,true);}
function cup(x,y,z,color,par){const m=paint(color,.35);mesh(new THREE.CylinderGeometry(.04,.034,.09,18,1,true),m,x,y+.045,z,par).material.side=THREE.DoubleSide;
  mesh(new THREE.CircleGeometry(.036,18),paint('#3b2416',.3),x,y+.075,z,par).rotation.x=-Math.PI/2;
  mesh(new THREE.TorusGeometry(.024,.006,8,16,Math.PI),m,x+.04,y+.046,z,par).rotation.z=-Math.PI/2;}
function lathe(points,m,x,y,z,par){const o=mesh(new THREE.LatheGeometry(points.map(q=>new THREE.Vector2(q[0],q[1])),28),m,x,y,z,par);o.material.side=THREE.DoubleSide;return o;}
function bowl(x,y,z,r,color,par){return lathe([[0,0],[r*.5,0],[r*.85,r*.25],[r,r*.55],[r*.93,r*.56],[r*.75,r*.25],[0,r*.1]],paint(color,.3),x,y,z,par);}
// framed prints
function artwork(w,h,kind){return canvasTex(256,Math.round(256*h/w),(g,W2,H2)=>{g.fillStyle='#efebe3';g.fillRect(0,0,W2,H2);
  if(kind===0){g.fillStyle='#d9903d';g.beginPath();g.arc(W2*.62,H2*.36,W2*.2,0,Math.PI*2);g.fill();g.fillStyle='#22262f';g.beginPath();g.moveTo(0,H2);g.lineTo(W2*.38,H2*.5);g.lineTo(W2*.62,H2*.72);g.lineTo(W2*.78,H2*.6);g.lineTo(W2,H2*.78);g.lineTo(W2,H2);g.fill();}
  else if(kind===1){[['#22262f',.12,.16,.5,.46],['#b9b2a4',.4,.38,.48,.3],['#d9903d',.22,.62,.28,.22]].forEach(b=>{g.fillStyle=b[0];g.fillRect(W2*b[1],H2*b[2],W2*b[3],H2*b[4]);});}
  else{g.strokeStyle='#22262f';g.lineWidth=7;for(let i=1;i<6;i++){g.beginPath();g.arc(W2/2,H2*.92,W2*.08*i,Math.PI,0);g.stroke();}}});}
function framed(x,z,w,y,h,art,par){box(x,z-.03,x+.022,z+w+.03,y-.03,y+h+.03,'black',par);box(x+.022,z,x+.025,z+w,y,y+h,art,par,true);}

/* ---------- lights ---------- */
const hemi=new THREE.HemisphereLight(0xffffff,0x8a8378,.5);scene.add(hemi);
const sun=new THREE.DirectionalLight(0xfff4e2,1);sun.position.set(-2,11,13);sun.target.position.set(CX,0,CZ);
sun.castShadow=true;sun.shadow.mapSize.setScalar(LOWQ?1024:2048);
const sc=sun.shadow.camera;sc.left=-7;sc.right=7;sc.top=7;sc.bottom=-7;sc.near=1;sc.far=40;sun.shadow.bias=-.0006;sun.shadow.normalBias=.025;sun.shadow.radius=3;
scene.add(sun,sun.target);
const fill=new THREE.DirectionalLight(0xdfe8ff,.15);fill.position.set(9,6,-5);scene.add(fill);
// how bright everything is: tuned together, for colours in linear light
const SUN=2.6,HEMI=1.05,ENV=.55,TV_K=.95,AO_K=.55,EXPO=.92;
let daylight=null;   // see daylight.js

/* ---------- the pieces ---------- */
// what the furniture in pieces/ is made with: it asks for colours by their role in the palette
const PALS=window.PALETTES;let palette=PALS[0],paintHex=null;
/* The graphics card has to prepare a program for every mix of pictures a material has, and that is most of the wait at the start.
   A plain material therefore gets a white picture and a white glow picture: it looks the same and shares a program. */
const white=(()=>{const c=document.createElement('canvas');c.width=c.height=1;const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,1,1);const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;return t;})();
function even(m){if(!m||!m.isMeshStandardMaterial||m.isMeshPhysicalMaterial||m.toneMapped===false)return m;
  if(!m.map)m.map=white;if(!m.emissiveMap)m.emissiveMap=white;m.needsUpdate=true;return daylight?daylight.patch(m):m;}
const pieceKit=window.PieceKit({palette,aniso:ANISO,lite:LOWQ,screen:M.tv,monitor:M.screen,
  mirror:(geo,x,y,z,g)=>mirrorOf(geo,x,y,z,g),onMaterial:m=>{linDone.add(m);even(m);if(daylight)daylight.patch(m);if(realActive)m.envMapIntensity=envK();}});
// a new palette repaints the walls, the flat's own furniture and every piece, in place. paint: a wall colour of its own
let kitPal=null;
function setPalette(key,paint){palette=PALS.find(p=>p.key===key)||PALS[0];paintHex=paint||null;const p=palette;
  const c={wall:paintHex||p.wall,wood:p.wood,woodDark:p.wood2,sofa:p.main,rug:p.soft,fabric:p.soft,accent:p.accent,led:p.led};
  Object.keys(c).forEach(k=>M[k].color.copy(lin(c[k])));M.led.emissive.copy(lin(p.led));
  if(M.walnutDark)M.walnutDark.color.copy(lin(p.wall)).lerp(lin(p.wood),.12);
  // cupboards and worktops stay near white, except where the whole home is dark
  const dark=p.key==='night';M.counter.color.copy(lin(dark?'#26262b':'#fbfaf7'));M.cabinet.color.copy(lin(dark?'#363940':'#f3f2ee'));
  // only another palette touches the pieces, not a wall colour; and only drawings on show are done again at once
  if(kitPal!==p){kitPal=p;const shown=new Set();root.traverse(o=>{if(o.material)[].concat(o.material).forEach(m=>shown.add(m));});pieceKit.setPalette(p,shown);}
  applyTod();relight();changed();emit('palette');}

/* ---------- the flat ---------- */
// pieces the flat brings itself, instead of taking them from pieces/ (see design.js)
const natives={};
const flat=FLAT.build({M,mat,canvasTex,root,box,cyl,legs,figure,mesh,paint,plant,mirror,gamingChair,wc,tap,chair,fit,plate,walls,buildWalls,dressG,curtain,rod,book,cup,lathe,bowl,artwork,framed,
  native:(key,def)=>{natives[key]=Object.assign({key,on:'floor',tint:null},def);}});

const el$=id=>document.getElementById(id);
const clamp01=v=>Math.max(0,Math.min(1,v));
const sstep=v=>{v=clamp01(v);return v*v*(3-2*v);};
// the rooms, as the plan and the room list know them: {key,name,area,rects,cam}
const PLACES=FLAT.places.map(p=>Object.assign({},p,{label:tr(p.name),area:tr(p.area)}));
const inRect=(r,x,z)=>x>=r[0]&&x<=r[2]&&z>=r[1]&&z<=r[3];
function placeAt(x,z){let best=null,bd=1e9;
  for(const p of PLACES)for(const r of p.rects){const dx=Math.max(r[0]-x,0,x-r[2]),dz=Math.max(r[1]-z,0,z-r[3]),d=dx*dx+dz*dz;if(d<bd){bd=d;best=p;}}
  return best;}
// a ray against the walls as they stand: how far to the first one, which one, and the way its face looks
const wallTall=w=>wallShown(w);
function rayWalls(ox,oy,oz,dx,dy,dz,far){let best=null,bt=far==null?1e9:far;
  for(const w of WALLS){if(!wallTall(w))continue;let t0=-1e9,t1=1e9,ax=0,sg=0;
    for(const [o,d,a,b,i] of [[ox,dx,w[0],w[2],0],[oy,dy,w[4],w[5],1],[oz,dz,w[1],w[3],2]]){
      if(Math.abs(d)<1e-9){if(o<a||o>b){t0=1e9;break;}continue;}
      let u=(a-o)/d,v=(b-o)/d,s=-1;if(u>v){const q=u;u=v;v=q;s=1;}if(u>t0){t0=u;ax=i;sg=s;}t1=Math.min(t1,v);if(t0>t1){t0=1e9;break;}}
    if(t0>1e-4&&t0<bt){bt=t0;best={t:t0,wall:w,mat:w[6],nx:ax===0?sg:0,ny:ax===1?sg:0,nz:ax===2?sg:0};}}
  return best;}

/* ---------- light inside ---------- */
// ceiling and lamps, only drawn while the camera is inside a room
const ceilG=new THREE.Group();ceilG.visible=false;scene.add(ceilG);
mat('ceil',{color:'#f6f6f4',roughness:.95});
mat('ceilLight',{color:'#fffaf0',emissive:'#ffe2a8',emissiveIntensity:.25,roughness:.5});
M.ceil.shadowSide=THREE.FrontSide;   // its shadow starts at the top, so no sun slips in along the edge
box(-.2,-.2,W+.2,D+.2,H,H+.1,'ceil',ceilG);
// ceiling discs, each belonging to a room
const discs=FLAT.ceilingDiscs.map(p=>{
  const d=cyl(p[0],p[1],.13,H-.035,H,'ceilLight',ceilG);d.castShadow=false;d.material=M.ceilLight.clone();return{mesh:d,room:p[2]};});
const LAMPS=FLAT.lamps.map(p=>{const l=new THREE.PointLight(0xffd9a0,0,6.5,1.4);l.position.set(p[0],2.2,p[1]);scene.add(l);return l;});
const ROOMS=FLAT.rooms,ROOM_NAMES=L.rooms||ROOMS;
const lights={switched:ROOMS.map(()=>null),night:0};   // null: the room follows the time of day
const lit=i=>lights.switched[i]===null?lights.night>.05||!!(daylight&&daylight.ok&&DARK[i]):lights.switched[i];
// the lamps that stand and hang about (design.js). Where there are some, the light on the ceiling is dimmed in the evening
// unless someone turns it on
let ownLamps=[],dim=[];
function lampsNow(){ownLamps=hook.lamps?hook.lamps():[];const at=new Set(ownLamps.map(l=>placeAt(l.x,l.z)));dim=LAMPS.map(l=>at.has(placeAt(l.position.x,l.position.z))?(palette.key==='night'?K.cosyNight:K.cosy):1);}
function lightRooms(){const n=lights.night;
  LAMPS.forEach((l,i)=>{const sw=lights.switched[i];l.userData.k=sw===null?.95*n:sw?.4+.55*n:0;l.intensity=l.userData.k;});if(todReady){lightLamps();syncCeil();}
  discs.forEach(d=>{d.mesh.material.emissiveIntensity=lit(d.room)?(lights.switched[d.room]?.9+1.8*n:.25+2.4*n*(dim[d.room]||1)):.06;});invalidate();}

/* the view from the windows, only drawn while inside (outlook.js) */
const viewG=new THREE.Group();viewG.visible=false;scene.add(viewG);
let outlook=null;try{if(window.Outlook){outlook=window.Outlook({cx:CX,cz:CZ,lite:LOWQ,aniso:ANISO});viewG.add(outlook.group);}}catch(e){console.warn('The view from the windows could not be drawn.',e);}

/* daylight that comes in through the windows and bounces round the rooms (daylight.js) */
// the space it fills: the rooms, their outer walls and the balcony, from floor to ceiling
function reach(){const b=new THREE.Box3(),t=new THREE.Box3();root.updateMatrixWorld(true);root.traverse(o=>{if(o.isMesh&&(o.material===M.floor||o.material===M.tile)){t.setFromObject(o);if(t.max.y<.05)b.union(t);}});
  return[[b.min.x-.25,0,b.min.z-.25],[b.max.x+.25,H,b.max.z+.1]];}
// until the light volume is there (or where it cannot run) the rooms are lit evenly, by the hemisphere light and the reflections
try{if(window.Daylight){const e=reach();daylight=window.Daylight(renderer,{min:e[0],max:e[1],lite:LOWQ});if(!daylight.ok)daylight=null;}}catch(e){console.warn('Daylight could not start.',e);daylight=null;}
function lightBusy(){return !!(daylight&&daylight.busy);}
function lightStep(){if(!daylight||!daylight.busy)return false;daylight.step(LOWQ?4:7);return true;}
function lightFinish(){if(daylight&&daylight.busy)daylight.finish();}
let relightWait=0;
// walls, floor, ceiling and the big pieces as plain boxes: what the light volume bounces off
function relight(){if(!daylight||!todReady)return;clearTimeout(relightWait);relightWait=setTimeout(relightNow,0);}
const pale=(c,k)=>{const l=c[0]*.21+c[1]*.72+c[2]*.07;return c.map(v=>l+(v-l)*k);};
function relightNow(){clearTimeout(relightWait);relightWait=0;if(!daylight)return;
  // what light meets: the walls as they are listed, wall tiles, the ceiling, and everything else by its shape
  const list=[],panes=[],put=(w,m)=>list.push({x0:w[0],z0:w[1],x1:w[2],z1:w[3],y0:w[4],y1:w[5],color:pale(M[m].color.toArray(),K.tintW)});
  WALLS.forEach(w=>{if(!wallShown(w))return;if(w[6]==='glass')panes.push({x0:w[0],z0:w[1],x1:w[2],z1:w[3],y0:w[4],y1:w[5]});else put(w,w[6]);});
  TRIM.forEach(t=>{if(t[6]==='bathTile')put(t,t[6]);});put([-.2,-.2,W+.2,D+.2,H,H+.1],'ceil');
  if(hook.sides){hook.sides(()=>true);wallMask=-1;}
  const things=window.Daylight.boxes(root,{max:220,skip:o=>o===wallG||o.userData.mirror||o.userData.proxy||o.userData.lamp||o.material===pieceKit.glow});things.forEach(b=>{b.color=pale(b.color,K.tint);});
  daylight.setBoxes(list.concat(things),panes);lightLamps();invalidate();}
// the light for daylight.js, in linear red, green and blue. L: the sun low over the horizon, N: night
const K={exp:1.24,expN:.9,even:.3,evenN:.15,       // exposure, and how evenly lit the rooms are
  sun:4.4,sunHi:[1,.95,.87],sunLo:[1,.52,.22],sunK:1.7,lowK:1.7,
  zen:[2.7,3.3,4.1],hor:[3.8,4.1,4.5],gnd:[1.6,1.55,1.45],zenL:[1.7,1.7,2.2],horL:[5,2.7,1.4],gndL:[1.2,.75,.48],
  zenN:[.012,.018,.04],horN:[.05,.045,.05],gndN:[.03,.025,.02],
  lampN:.55,lampC:[1,.82,.58],dark:.5,lampD:[1,.92,.8],   // lamps at night; by day only in rooms without a window
  ownC:[1,.7,.4],ownK:.75,cosy:.45,cosyNight:.12,                // lamps among the furniture, and what they leave of the ceiling light
  tint:.4,tintW:.75,                               // how much of their colour furniture and walls pass on to what is near them
  ao:.5,aoR:.35};
let sunIn=0,expNow=1;
function lightTod(el,day,night){
  const low=1-clamp01(el*K.lowK),mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t),sky=(d,l,n)=>mix(mix(d,l,low),n,1-day);
  sunIn=K.sun*sstep(el*5);expNow=K.exp+(K.expN-K.exp)*night;if(!daylight)return;
  sun.color.fromArray(mix(K.sunLo,K.sunHi,clamp01(el*K.sunK)));daylight.even=K.even+(K.evenN-K.even)*night;
  daylight.setSky(sky(K.zen,K.zenL,K.zenN),sky(K.hor,K.horL,K.horN),sky(K.gnd,K.gndL,K.gndN));daylight.setSun(sunDir.toArray(),sun.color.toArray().map(v=>v*sunIn));lightLamps();}
// rooms without a window keep their light on by day, unless someone switched it off
const DARK=FLAT.rooms.map(n=>/bath|hall/.test(n));
function lightLamps(){if(!daylight)return;const n=lights.night,c=K.lampD.map((v,h)=>v+(K.lampC[h]-v)*n);
  if(todReady)lampsNow();
  daylight.setLamps(LAMPS.map((l,i)=>{const sw=lights.switched[i],k=sw===false?0:Math.max(K.lampN*(sw?.4+.6*n:n*(dim[i]||1)),DARK[i]?K.dark*(1-n):0);
    return{x:l.position.x,y:l.position.y,z:l.position.z,color:c.map(v=>v*k),range:l.distance,decay:l.decay};})
    .concat(ownLamps.map(l=>({x:l.x,y:l.y,z:l.z,color:K.ownC.map(v=>v*K.ownK*l.k*n),range:l.k<1?2.4:3.8,decay:1.7}))));}

/* time of day */
let tod=window.BAIR_TOD||10;const todBase={hemi:.5,sun:1,dl:1};
const C_NIGHT=new THREE.Color('#0a0f1c'),C_DUSK=new THREE.Color('#e8b592'),C_DAY=new THREE.Color('#e4e2dc'),C_SUNLO=lin('#ff9a52'),C_SUNHI=lin('#fff1dc');
const C_HEMI_D=lin('#ffffff'),C_HEMI_N=lin('#8fa0d4'),C_GR_D=lin('#b9ab97'),C_GR_N=lin('#2a2f45');
const C_FILL_D=lin('#dfe8ff'),C_FILL_N=lin('#6f86d0');
const tmpC=new THREE.Color(),sunDir=new THREE.Vector3();
function phaseName(h){return tr(h<5.8?'Night':h<8?'Sunrise':h<11?'Morning':h<14?'Midday':h<17.3?'Afternoon':h<19?'Sunset':h<20.5?'Dusk':'Night');}
function fmtTime(h){const m=Math.round(h*60),hh=Math.floor(m/60)%24,mm=m%60;return (hh<10?'0':'')+hh+':'+(mm<10?'0':'')+mm;}
function applyTod(){
  if(!todReady)return;shadowsChanged();
  const h=tod,RISE=6.5,SET=18.5;
  const el=(h>RISE&&h<SET)?Math.sin((h-RISE)/(SET-RISE)*Math.PI):0;          // 0..1 sun height
  const dl=sstep(Math.min((h-5.8)/1.4,(19.6-h)/1.4));                       // 0 night .. 1 full day
  const az=(h-12.5)/6*1.15,e=Math.max(.04,el*.95);
  sunDir.set(-Math.sin(az)*Math.cos(e),Math.sin(e),Math.cos(az)*Math.cos(e));
  sun.position.copy(sun.target.position).addScaledVector(sunDir,16);
  sun.color.copy(C_SUNLO).lerp(C_SUNHI,clamp01(el*2.5));
  todBase.sun=SUN*sstep(el*5);
  sun.visible=todBase.sun>.01;
  fill.intensity=.3*dl+.3*(1-dl);fill.color.copy(C_FILL_N).lerp(C_FILL_D,dl);
  todBase.hemi=HEMI*dl+.1*(1-dl);
  hemi.color.copy(C_HEMI_N).lerp(C_HEMI_D,dl);hemi.groundColor.copy(C_GR_N).lerp(C_GR_D,dl);
  tmpC.copy(C_DUSK).lerp(C_DAY,clamp01(el*3));
  scene.background=new THREE.Color().copy(C_NIGHT).lerp(tmpC,dl);
  const night=sstep((.7-dl)/.7);
  lights.night=night;lightRooms();pieceKit.setNight(night);
  todBase.dl=dl;todBase.el=el;if(realActive)envIntensity();
  lightTod(el,dl,night);if(outlook)outlook.paint(dl,el,night,h);
  M.lamp.emissiveIntensity=.9+1.4*night;
  syncCeil();emit('tod',h);
}
function setTod(h){tod=Math.max(0,Math.min(24,+h||0));applyTod();}

function syncCeil(){
  const p=camera.position;
  const inRoom=mode!=='orbit'&&p.y<H-.03&&p.x>-.1&&p.x<W+.1&&p.z>-.1&&p.z<D+.1;
  // the ceiling casts the sun's shadow, so the shadow map changes when it comes and goes
  if(ceilG.visible!==inRoom){ceilG.visible=viewG.visible=inRoom;shadowsChanged();gateMirrors(inRoom,true);}
  else if(inRoom)gateMirrors(true,false);
  // with the light volume on, it brings everything but the sun itself
  const DL=!!(inRoom&&realActive&&daylight&&daylight.ok);if(daylight){daylight.k=DL?1:0;fill.intensity=DL?0:.15*todBase.dl+.3*(1-todBase.dl);LAMPS.forEach(l=>{l.intensity=DL?0:l.userData.k||0;});}
  renderer.toneMappingExposure=DL?expNow:EXPO;
  const direct=DL?sunIn:todBase.sun*(inRoom?1.6:1);if(sun.intensity!==direct)sun.intensity=direct;
  const hi=todBase.hemi*(inRoom?.95:1);if(hemi.intensity!==hi)hemi.intensity=hi;
}
// each mirror draws the whole scene again, so draw only the ones you could see: near, facing you and not behind a wall.
// Checked every sixth frame at the mirror's middle and four corners, so a mirror seen past a door edge still shows.
const mPos=new THREE.Vector3(),mNor=new THREE.Vector3(),mTo=new THREE.Vector3(),mRay=new THREE.Raycaster();mRay.layers.enableAll();let mTick=0;const MIR_FAR=Math.hypot(W,D)+.5;   // seen through a doorway, a mirror can be anywhere in the flat   // walls merged for drawing sit on layer 1, so look at every layer
function gateMirrors(inRoom,now){
  if(!inRoom){mirrors.forEach(m=>{m.visible=false;});return;}
  mTick=(mTick+1)%6;if(mTick&&!now)return;
  const solid=wallG.children.filter(c=>c.material!==M.glass);
  mirrors.forEach(m=>{
    m.getWorldPosition(mPos);mNor.set(0,0,1).transformDirection(m.matrixWorld);mTo.subVectors(camera.position,mPos);
    let see=shownInScene(m.parent)&&mTo.length()<MIR_FAR&&mTo.dot(mNor)>0;
    if(see){const hw=m.userData.half[0],hh=m.userData.half[1],mx=m.userData.mid[0],my=m.userData.mid[1];see=false;
      for(const c of [[0,0],[-hw,-hh],[hw,-hh],[-hw,hh],[hw,hh]]){
        mPos.set(mx+c[0],my+c[1],0).applyMatrix4(m.matrixWorld);mTo.subVectors(mPos,camera.position);const d=mTo.length();
        mRay.set(camera.position,mTo.divideScalar(d));mRay.far=Math.max(0,d-.05);
        if(!mRay.intersectObjects(solid).length){see=true;break;}}}
    if(m.visible!==see){m.visible=see;invalidate();}});
}

/* ---------- camera ---------- */
// the plan's camera: turns about a point t, at distance d. A narrow field of view (fov) from far away makes the plan flat
const VIEWS=FLAT.views,FOV3=40,FOV2=7,tanH=f=>Math.tan(f*Math.PI/360);
const cam={az:VIEWS.over.az,el:VIEWS.over.el,d:VIEWS.over.d,t:new THREE.Vector3().fromArray(VIEWS.over.t),fov:FOV3};
let fitted=false,tween=null,plan='2d';   // plan: how the floor plan is drawn, '2d' or '3d'
// how far away the whole flat fits into the picture, seen from that side
let shell=null;   // the corners of the outer walls
function corners(){if(shell)return shell;shell=[];const b=new THREE.Box3();root.updateMatrixWorld(true);wallG.traverse(o=>{if(!o.isMesh)return;b.setFromObject(o);
    for(const x of [b.min.x,b.max.x])for(const y of [0,H])for(const z of [b.min.z,b.max.z])shell.push([x,y,z]);});
  if(!shell.length){const q=FLAT.bounds||[-.2,-.2,W+.2,D+.2];for(const x of [q[0],q[2]])for(const y of [0,H])for(const z of [q[1],q[3]])shell.push([x,y,z]);}
  return shell;}
// how far away the camera stands, and what it looks at, to have the whole flat in the free part of the picture
function fit3(az,el,fov){const v=new THREE.Vector3(),dir=new THREE.Vector3(Math.cos(el)*Math.sin(az),Math.sin(el),Math.cos(el)*Math.cos(az)),right=new THREE.Vector3(Math.cos(az),0,-Math.sin(az)),up=new THREE.Vector3().crossVectors(dir,right);
  const P=corners(),h=Math.max(1,stage.clientHeight),top=PAD[0]/h,bot=PAD[1]/h,ty=tanH(fov)*Math.max(.4,1-top-bot)*.97,tx=tanH(fov)*camera.aspect*.95,t=new THREE.Vector3(W/2,0,D/2);let d=10;
  for(let n=0;n<6;n++){let x0=9,x1=-9,y0=9,y1=-9;for(const p of P){v.set(p[0],p[1],p[2]).sub(t);const k=d-v.dot(dir),x=v.dot(right)/k,y=v.dot(up)/k;x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);}
    t.addScaledVector(right,(x0+x1)/2*d).addScaledVector(up,(y0+y1)/2*d);d*=Math.max((x1-x0)/2/tx,(y1-y0)/2/ty);}
  t.addScaledVector(up,(top-bot)*d*tanH(fov));return{t:[t.x,t.y,t.z],d};}
const PAD=[74,118];   // room kept free for the page's own bars, in px; studio.js sets it
function planView(kind){const b=FLAT.bounds||[-.2,-.2,W+.2,D+.2],mid=[(b[0]+b[2])/2,0,(b[1]+b[3])/2];
  // the plan stays clear of the bars above and below it
  if(kind==='2d'){const h=Math.max(1,stage.clientHeight),top=PAD[0]/h,bot=PAD[1]/h,free=Math.max(.4,1-top-bot),d=H+Math.max((b[2]-b[0])/2/(tanH(FOV2)*camera.aspect*.95),(b[3]-b[1])/2/(tanH(FOV2)*free));mid[2]+=(bot-top)*d*tanH(FOV2);return{az:0,el:1.5702,fov:FOV2,t:mid,d};}
  const a=VIEWS.over,f=fit3(a.az,a.el,FOV3);return{az:a.az,el:a.el,fov:FOV3,t:f.t,d:f.d};}
function tweenTo(a,ms){tween={t0:performance.now(),ms:calm?1:ms||700,from:{az:cam.az,el:cam.el,d:cam.d,fov:cam.fov,t:cam.t.clone()},to:a};
  // take the short way round
  let da=a.az-cam.az;while(da>Math.PI)da-=2*Math.PI;while(da<-Math.PI)da+=2*Math.PI;tween.daz=da;}
function tweenStep(now){let u=Math.min(1,(now-tween.t0)/tween.ms);u=u*u*(3-2*u);const f=tween.from,a=tween.to;
  cam.az=f.az+tween.daz*u;cam.el=f.el+(a.el-f.el)*u;
  // the size of the picture changes evenly, whatever the field of view does
  const s0=f.d*tanH(f.fov),s1=a.d*tanH(a.fov);cam.fov=f.fov+(a.fov-f.fov)*u;cam.d=(s0+(s1-s0)*u)/tanH(cam.fov);
  cam.t.set(f.t.x+(a.t[0]-f.t.x)*u,f.t.y+(a.t[1]-f.t.y)*u,f.t.z+(a.t[2]-f.t.z)*u);if(u>=1)tween=null;}
function lens(fov,near,far){if(camera.fov!==fov||camera.near!==near||camera.far!==far){camera.fov=fov;camera.near=near;camera.far=far;camera.updateProjectionMatrix();}}
function place(){
  const ce=Math.cos(cam.el);
  camera.position.set(cam.t.x+cam.d*ce*Math.sin(cam.az),cam.t.y+cam.d*Math.sin(cam.el),cam.t.z+cam.d*ce*Math.cos(cam.az));
  camera.lookAt(cam.t);lens(cam.fov,Math.max(.1,cam.d-18),cam.d+30);
}
// how near and how far the wheel may go: the same picture sizes under any field of view
const dLim=d=>Math.max(2.5*tanH(FOV3)/tanH(cam.fov),Math.min(30*tanH(FOV3)/tanH(cam.fov),d));
let zoomF=1,zoomT=1;   // the lens inside: 1 is the usual one, smaller is closer
const eyeFov=()=>(camera.aspect<.8?80:camera.aspect<1.1?74:68)*zoomF;
function zoom(k){if(mode==='orbit'){tween=null;fitted=false;cam.d=dLim(cam.d*k);}else zoomT=Math.max(.42,Math.min(1.12,zoomT*k));invalidate();}

const ptrs=new Map();let lastPinch=0,lastMid=null,press=null;   // press: the pointer that may still turn out to be a click
// design.js takes part in these: grab(e) says whether a press takes hold of a piece, then drag(e) and drop(cancelled);
// click(e) and tap(hit,e) say whether they used the click; hover(e)
const hook={};
function pan(dx,dy){const k=cam.d*tanH(cam.fov)*2/Math.max(1,stage.clientHeight),r=new THREE.Vector3(Math.cos(cam.az),0,-Math.sin(cam.az)),f=new THREE.Vector3(Math.sin(cam.az),0,Math.cos(cam.az)),up=1/Math.max(.35,Math.sin(cam.el));
  cam.t.addScaledVector(r,-dx*k).addScaledVector(f,-dy*k*up);cam.t.x=Math.max(-2,Math.min(W+2,cam.t.x));cam.t.z=Math.max(-2,Math.min(D+3.25,cam.t.z));}
canvas.addEventListener('contextmenu',e=>e.preventDefault());
/* Inside, a mouse looks round by itself, as in a game. A click on the view takes hold of it, and Esc, or anything that needs the
   cursor, lets it go. A click then goes to what the dot points at. Fingers drag the view, and so does the mouse
   while the flat is being redesigned or where the browser keeps its cursor. */
let looking=false,asked=null,freed=-1e9,downAt=0;   // asked: the press that asked for the mouse; freed: when it was let go
const LOOK=.0022,mayLook=()=>uiMode==='walk'&&!(hook.busy&&hook.busy());
// where the dot is: in the middle, or beside the figure in third person, who would stand in front of it (studio.css draws it)
const dot=()=>{const r=canvas.getBoundingClientRect();return{clientX:r.left+r.width*(third?.62:.5),clientY:r.top+r.height/2,button:0,pointerType:'mouse'};};
function takeMouse(p){if(looking||asked||!canvas.requestPointerLock||!mayLook())return;asked=p||{};
  // no: the press is an ordinary click after all, unless Esc was pressed just now, when a browser always says no
  try{const q=canvas.requestPointerLock();if(q&&q.catch)q.catch(refused);}catch(e){refused();}}
function refused(){const p=asked;asked=null;if(!p)return;p.spent=performance.now()-freed<1500;if(p.up&&!p.spent)clicked(p.up);}
function freeMouse(){if(document.pointerLockElement===canvas)document.exitPointerLock();}
document.addEventListener('pointerlockerror',refused);
document.addEventListener('pointerlockchange',()=>{const on=document.pointerLockElement===canvas;if(on===looking)return;
  looking=on;asked=null;press=null;downAt=0;ptrs.clear();pointer.on=false;if(hook.hover)hook.hover(null);document.body.classList.toggle('looking',on);
  if(!on)freed=performance.now();else if(!mayLook())freeMouse();invalidate();});
// a tap with a finger is followed by mouse events made up by the browser, which are not the mouse
let byMouse=true;['pointerdown','pointermove'].forEach(n=>document.addEventListener(n,e=>{byMouse=e.pointerType==='mouse';},{capture:true,passive:true}));
document.addEventListener('mousemove',e=>{if(!looking||!byMouse||mode!=='walk')return;
  // now and then a browser reports one huge step
  const lim=v=>Math.max(-300,Math.min(300,v||0)),dx=lim(e.movementX),dy=lim(e.movementY),k=LOOK*Math.min(1,zoomF);if(!dx&&!dy)return;
  walk.yaw-=dx*k;walk.pit=Math.max(-1.2,Math.min(1.2,walk.pit-dy*k));turnTo=null;if(auto){auto.turn=false;auto.look=null;}invalidate();});
document.addEventListener('mousedown',e=>{downAt=looking&&byMouse&&e.button===0?performance.now():0;});
document.addEventListener('mouseup',e=>{if(!looking||e.button!==0||!downAt)return;const t=performance.now()-downAt;downAt=0;if(t<700){clicked(dot());if(auto)auto.turn=false;}});
canvas.addEventListener('pointerdown',e=>{
  if(looking&&e.pointerType==='mouse')return;
  if(document.activeElement&&document.activeElement!==document.body&&document.activeElement.blur)document.activeElement.blur();   // so the keys walk again
  try{canvas.setPointerCapture(e.pointerId);}catch(err){}
  ptrs.set(e.pointerId,{x:e.clientX,y:e.clientY,b:e.button,s:e.shiftKey});tween=null;lastPinch=0;lastMid=null;
  if(ptrs.size===1)press={id:e.pointerId,x:e.clientX,y:e.clientY,t:performance.now(),far:false,held:e.button===0&&mode!=='fly'&&!!hook.grab&&hook.grab(e)};
  else{if(press&&press.held&&press.far)hook.drop(true);press=null;}
  // a click that only closes a menu does no more than that
  if(hook.spent===e){if(press)press.spent=true;}else if(press&&!press.held&&e.pointerType==='mouse'&&e.button===0)takeMouse(press);
});
canvas.addEventListener('pointermove',e=>{if(looking&&e.pointerType==='mouse')return;const p=ptrs.get(e.pointerId);if(!p){if(e.pointerType==='mouse'){pointer.x=e.clientX;pointer.y=e.clientY;pointer.on=true;if(hook.hover)hook.hover(e);}return;}
  // a press that has hardly moved may still be a click
  if(press&&!press.far){if(Math.hypot(e.clientX-press.x,e.clientY-press.y)<(e.pointerType==='mouse'?4:9))return;press.far=true;if(!press.held)stopAuto();}
  if(press&&press.held){hook.drag(e);invalidate();return;}
  invalidate();const dx=e.clientX-p.x,dy=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY;
  if(ptrs.size===2){const a=[...ptrs.values()],dist=Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y),mid={x:(a[0].x+a[1].x)/2,y:(a[0].y+a[1].y)/2};
    if(lastPinch){zoom(lastPinch/Math.max(1,dist));if(mode==='orbit')pan(mid.x-lastMid.x,mid.y-lastMid.y);}lastPinch=dist;lastMid=mid;return;}
  if(mode==='walk'){const k=.0045*Math.min(1,zoomF);walk.yaw+=dx*k;walk.pit=Math.max(-1.2,Math.min(1.2,walk.pit+dy*k*.8));turnTo=null;return;}
  if(mode==='tour'&&tourPaused){glance[0]+=dx*.0045;glance[1]+=dy*.0036;return;}
  if(mode!=='orbit')return;fitted=false;
  if(p.b===2||p.s||plan==='2d')pan(dx,dy);else{cam.az-=dx*.006;cam.el=Math.max(.08,Math.min(1.555,cam.el+dy*.005));}});
['pointerup','pointercancel'].forEach(n=>canvas.addEventListener(n,e=>{
  if(!ptrs.delete(e.pointerId))return;lastPinch=0;const p=press;if(!p||p.id!==e.pointerId)return;press=null;
  if(p.held)hook.drop(n==='pointercancel');
  if(!p.far&&n==='pointerup'&&e.button===0&&performance.now()-p.t<700){if(asked===p)p.up=e;else if(!p.spent)clicked(e);}}));
canvas.addEventListener('pointerleave',()=>{pointer.on=false;if(hook.hover)hook.hover(null);});
canvas.addEventListener('wheel',e=>{e.preventDefault();zoom(Math.exp(Math.max(-60,Math.min(60,e.deltaY))*(mode==='orbit'?.0016:.0012)));},{passive:false});
const pointer={x:0,y:0,on:false};
// the ray under a point of the page
const pRay=new THREE.Raycaster();pRay.layers.enableAll();   // see the pieces even when merged for drawing
function rayAt(e){const r=canvas.getBoundingClientRect();camera.updateMatrixWorld();pRay.setFromCamera({x:(e.clientX-r.left)/r.width*2-1,y:1-(e.clientY-r.top)/r.height*2},camera);pRay.far=mode==='orbit'?1e4:30;return pRay;}
// what is there: {point, item: the piece's id, floor}
function pick(e){const hits=rayAt(e).intersectObject(root,true);
  for(const h of hits){const o=h.object;if(!o.material||o.material===M.glass||!shownInScene(o))continue;
    // from above, the walls that are cut away do not count either
    let item=null;for(let p=o;p&&p!==root;p=p.parent)if(p.userData.item){item=p.userData.item;break;}
    if(o.userData.mirror&&!item)continue;
    return{point:h.point,face:h.face,item,object:o,floor:!item&&h.point.y<.03};}
  return null;}
// where the ray meets a level plane
function onPlane(e,y){const r=rayAt(e).ray;if(Math.abs(r.direction.y)<1e-6)return null;const t=((y||0)-r.origin.y)/r.direction.y;return t>0?r.at(t,new THREE.Vector3()):null;}
// a place in the flat on the page, in pixels from the stage's corner; z>1 is behind you
const vP=new THREE.Vector3();
function project(x,y,z){vP.set(x,y,z).project(camera);return{x:(vP.x+1)/2*stage.clientWidth,y:(1-vP.y)/2*stage.clientHeight,z:vP.z};}
function clicked(e){
  if(hook.click&&hook.click(e))return;
  if(mode!=='walk'&&mode!=='orbit')return;
  if(mode==='walk'){const t=thingOn(rayAt(e).ray);if(t){useThing(t);return;}}
  const h=pick(e);if(!h)return;
  if(h.item&&hook.tap&&hook.tap(h,e))return;
  if(mode==='walk'&&(h.floor||h.walk)){walkTo(h.point.x,h.point.z);mark(h.point.x,h.point.z);}}
// a ring on the floor where you are going
const markM=new THREE.Mesh(new THREE.RingGeometry(.11,.15,40),new THREE.MeshBasicMaterial({color:'#ffffff',transparent:true,opacity:0,depthWrite:false,toneMapped:false}));
markM.rotation.x=-Math.PI/2;markM.position.y=.016;markM.renderOrder=3;markM.visible=false;scene.add(markM);let markT=0;
function mark(x,z){markM.position.x=x;markM.position.z=z;markT=1;markM.visible=true;}

/* camera poses and flights */

function curPose(){const d=new THREE.Vector3();camera.getWorldDirection(d);return{x:camera.position.x,y:camera.position.y,z:camera.position.z,yaw:Math.atan2(d.x,d.z),pit:Math.asin(Math.max(-1,Math.min(1,d.y))),fov:camera.fov};}
function applyPose(p){
  camera.position.set(p.x,p.y,p.z);const cp=Math.cos(p.pit);
  camera.lookAt(p.x+Math.sin(p.yaw)*cp,p.y+Math.sin(p.pit),p.z+Math.cos(p.yaw)*cp);lens(p.fov,p.near||.1,p.far||100);
}
function orbitPose(a){const ce=Math.cos(a.el),px=a.t[0]+a.d*ce*Math.sin(a.az),py=a.t[1]+a.d*Math.sin(a.el),pz=a.t[2]+a.d*ce*Math.cos(a.az);
  const dx=a.t[0]-px,dy=a.t[1]-py,dz=a.t[2]-pz;return{x:px,y:py,z:pz,yaw:Math.hypot(dx,dz)<1e-3*a.d?a.az+Math.PI:Math.atan2(dx,dz),pit:Math.max(-1.5702,Math.atan2(dy,Math.hypot(dx,dz))),fov:a.fov};}
let fly=null,lastNow=0,inside=false;
// dur is in seconds; with reduced motion the camera cuts straight to the end
function flyTo(to,dur,done){const from=curPose();
  // out of the flat plan: step in close with an ordinary lens, which shows the same picture, and fly from there
  if(from.fov<20){const k=cam.d*(1-tanH(from.fov)/tanH(FOV3)),c=Math.cos(from.pit);from.x+=Math.sin(from.yaw)*c*k;from.y+=Math.sin(from.pit)*k;from.z+=Math.cos(from.yaw)*c*k;from.fov=FOV3;}
  fly={from,to,t0:performance.now(),dur:calm?1:Math.max(1,dur*1000),done};mode='fly';tween=null;}
function prepInside(){if(inside)return;inside=true;setReal();}
function restoreOutside(){if(!inside)return;inside=false;setReal();}

/* ---------- walking ---------- */
const START=(PLACES.find(p=>p.key===QS.get('room'))||PLACES.find(p=>p.key===FLAT.home)||PLACES[0]).cam;   // ?room= from the front page, or the flat's usual start
const walk={x:START.x,z:START.z,yaw:START.yaw,pit:START.pit};const kd={w:0,a:0,s:0,d:0,l:0,r:0,run:0};const joy={x:0,y:0};
let colliders=[],colT=0,pieceBoxes=[];   // pieceBoxes: the pieces' footprints, which may stand at any angle (design.js fills them in)
// outer walls are hidden only to show the rooms from outside, so they still count
function isVis(o){for(;o;o=o.parent)if(!o.visible&&o.parent!==wallG)return false;return true;}
function buildColliders(){
  colliders=[];colDirty=false;const b=new THREE.Box3();scene.updateMatrixWorld();
  (function look(o){if(!o.visible&&o.parent!==wallG)return;if(o.userData.boxed)return;   // a piece from pieces/ counts as its footprint
    if(o.isMesh&&!o.userData.proxy&&!o.userData.mirror){
      // anything you could bump into between ankle and chest height; rugs, skirting and wall cupboards stay out
      b.setFromObject(o);
      if(b.max.y>=.1&&b.min.y<=1.3&&b.max.x-b.min.x<=W+.5&&b.max.z-b.min.z<=D+.75)
        // the sixth value marks a full-height wall piece, which unstick() will not move you through; the seventh is its top
        colliders.push([b.min.x,b.max.x,b.min.z,b.max.z,b.min.y,o.parent===wallG&&b.max.y-b.min.y>1.5?1:0,b.max.y]);}
    o.children.forEach(look);})(root);
  pieceBoxes=hook.boxes?hook.boxes():[];
  if(realActive)buildAO();
}
// is (x,z), with r of room round it, inside a piece?
function inPiece(x,z,r,tall){for(const p of pieceBoxes){if(tall&&p.h<tall)continue;const dx=x-p.x,dz=z-p.z,lx=dx*p.c-dz*p.s,lz=dx*p.s+dz*p.c;
  for(const q of p.rects)if(lx>q[0]-r&&lx<q[2]+r&&lz>q[1]-r&&lz<q[3]+r)return true;}return false;}
function blocked(x,z){const r=.2;if(x<.25||x>W-.25||z<.25||z>D-.25)return true;for(let i=0;i<colliders.length;i++){const c=colliders[i];if(x>c[0]-r&&x<c[1]+r&&z>c[2]-r&&z<c[3]+r)return true;}return inPiece(x,z,r);}
// does the straight line from (x0,z0) to (x1,z1) cross a full-height wall? (slab test on each wall's footprint)
function crossesWall(x0,z0,x1,z1){const dx=x1-x0,dz=z1-z0;
  for(let i=0;i<colliders.length;i++){const c=colliders[i];if(!c[5])continue;let t0=0,t1=1;
    for(const [p,d,lo,hi] of [[x0,dx,c[0],c[1]],[z0,dz,c[2],c[3]]]){
      if(Math.abs(d)<1e-9){if(p<lo||p>hi){t0=2;break;}continue;}
      let u=(lo-p)/d,v=(hi-p)/d;if(u>v){const s=u;u=v;v=s;}t0=Math.max(t0,u);t1=Math.min(t1,v);if(t0>t1)break;}
    if(t0<=t1)return true;}
  return false;}
// a layout change, an opened door or the tour can leave you inside furniture: step to the nearest free spot you could
// walk to without going through a wall; only if there is none within 4 m, take the nearest free spot within 2.5 m
function unstick(){if(!blocked(walk.x,walk.z))return;let fx=null,fz=0;
  for(let r=.05;r<=4;r+=.05)for(let a=0;a<6.283;a+=.15){const x=walk.x+Math.cos(a)*r,z=walk.z+Math.sin(a)*r;if(blocked(x,z))continue;
    if(!crossesWall(walk.x,walk.z,x,z)){walk.x=x;walk.z=z;return;}
    if(fx===null&&r<=2.5){fx=x;fz=z;}}
  if(fx!==null){walk.x=fx;walk.z=fz;}}

/* tap the floor to walk there: the shortest way over a 10 cm grid, then pulled straight where nothing is in between */
const CELL=.1,GX=Math.ceil(W/CELL),GZ=Math.ceil(D/CELL);
function clearLine(x0,z0,x1,z1){const n=Math.ceil(Math.hypot(x1-x0,z1-z0)/.05);for(let i=1;i<=n;i++)if(blocked(x0+(x1-x0)*i/n,z0+(z1-z0)*i/n))return false;return true;}
function route(x,z){const n=GX*GZ,cost=new Int32Array(n).fill(1e9),from=new Int32Array(n).fill(-1),free=new Uint8Array(n),cx=i=>(i%GX+.5)*CELL,cz=i=>(Math.floor(i/GX)+.5)*CELL;
  let s=-1,sd=1e9;for(let i=0;i<n;i++){free[i]=blocked(cx(i),cz(i))?0:1;if(free[i]){const d=Math.hypot(cx(i)-walk.x,cz(i)-walk.z);if(d<sd){sd=d;s=i;}}}
  if(s<0)return null;
  const Q=[[s]];cost[s]=0;
  for(let c=0;c<Q.length;c++){const q=Q[c];if(!q)continue;for(let k=0;k<q.length;k++){const i=q[k];if(cost[i]!==c)continue;const ix=i%GX,iz=(i-ix)/GX;
    for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){if(!a&&!b)continue;const jx=ix+a,jz=iz+b;if(jx<0||jz<0||jx>=GX||jz>=GZ)continue;const j=jz*GX+jx;if(!free[j])continue;
      if(a&&b&&(!free[iz*GX+jx]||!free[jz*GX+ix]))continue;const nc=c+(a&&b?14:10);if(nc<cost[j]){cost[j]=nc;from[j]=i;(Q[nc]||(Q[nc]=[])).push(j);}}}}
  let t=-1,td=1e9;for(let i=0;i<n;i++)if(cost[i]<1e9){const d=Math.hypot(cx(i)-x,cz(i)-z);if(d<td){td=d;t=i;}}
  const pts=[];for(let i=t;i>=0;i=from[i])pts.unshift([cx(i),cz(i)]);
  if(!blocked(x,z)&&td<.12)pts[pts.length-1]=[x,z];
  const out=[];let at=[walk.x,walk.z],i=0;while(i<pts.length){let j=pts.length-1;while(j>i&&!clearLine(at[0],at[1],pts[j][0],pts[j][1]))j--;out.push(pts[j]);at=pts[j];i=j+1;}
  return{pts:out,off:td};}
let auto=null,turnTo=null;   // auto: the way being walked by itself; turnTo: a direction being turned to
function stopAuto(){auto=null;}
// walk to a place; look: the way to face there; then: what to do on arrival
// gives back false when there is nowhere to walk: no way there, or already as near as one can get
function walkTo(x,z,look,then){if(uiMode!=='walk')return false;if(seat.thing)stand();if(colDirty)buildColliders();const r=route(x,z);if(!r||!r.pts.length)return false;
  let len=0,p=[walk.x,walk.z];r.pts.forEach(q=>{len+=Math.hypot(q[0]-p[0],q[1]-p[1]);p=q;});
  // a short step is taken without turning round
  auto={pts:r.pts,i:0,look:look||null,then:then||null,turn:len>1.1||!!look,slow:0};turnTo=null;invalidate();return true;}
const wrap=a=>{while(a>Math.PI)a-=2*Math.PI;while(a<-Math.PI)a+=2*Math.PI;return a;};
function turnBy(target,dt,rate){const d=wrap(target-walk.yaw);walk.yaw+=Math.sign(d)*Math.min(Math.abs(d),rate*dt*Math.min(1,Math.abs(d)*2.2+.08));return Math.abs(d);}

/* third person: a figure walks and the camera follows behind it, never through a wall */
let third=false,thirdK=0,boom=2.4,person=null,bodyYaw=START.yaw,backTo=false;
// she is made the first time she is needed, or in a quiet moment after the start
let noPerson=!window.Person;
function makePerson(){if(person||noPerson)return;noPerson=true;try{person=window.Person(pieceKit);person.group.visible=false;if(LOWQ)person.group.traverse(o=>{o.castShadow=false;});scene.add(person.group);person.group.traverse(o=>{if(o.isMesh&&o.material)[].concat(o.material).forEach(m=>{if(m.isMeshStandardMaterial){if(daylight)daylight.patch(m);m.envMapIntensity=envK();}});});}catch(e){console.warn('The figure could not be drawn.',e);person=null;}}
function clearBack(o,dx,dy,dz,far){const h=rayWalls(o.x,o.y,o.z,dx,dy,dz,far);let d=h?h.t:far;
  if(dy>0)d=Math.min(d,(H-.12-o.y)/dy);else if(dy<0)d=Math.min(d,(o.y-.2)/-dy);
  // tall furniture counts too
  for(let t=.25;t<d;t+=.08){const x=o.x+dx*t,z=o.z+dz*t,y=o.y+dy*t;if(y<2.1&&(inPiece(x,z,.05,1.5)||colliders.some(c=>c[6]>1.6&&!c[5]&&x>c[0]-.05&&x<c[1]+.05&&z>c[2]-.05&&z<c[3]+.05))){d=t;break;}}
  return Math.max(.05,d-.14);}
function camPose(dt){const e=eyePose();e.fov=eyeFov();if(thirdK===0)return e;
  const k=sstep(thirdK),pit=Math.max(-1.1,Math.min(.75,walk.pit-.16)),cp=Math.cos(pit),dx=-Math.sin(walk.yaw)*cp,dy=-Math.sin(pit),dz=-Math.cos(walk.yaw)*cp;
  const o={x:e.x,y:1.5,z:e.z},want=Math.min(2.5*Math.max(.6,zoomF)*k,clearBack(o,dx,dy,dz,2.6));
  boom=want<boom?want:Math.min(want,boom+dt*2.2);   // quick to come in, slow to go out
  return{x:o.x+dx*boom,y:e.y+(o.y-e.y)*k+dy*boom,z:o.z+dz*boom,yaw:walk.yaw,pit:walk.pit+(pit-walk.pit)*k,fov:e.fov+(58-e.fov)*k*.6};}
let settle=0;   // how long her pose still moves after a stop
function showPerson(speed,dt){const seen=(uiMode==='walk'&&mode==='walk'&&thirdK>.3&&boom>.55&&!seat.thing)||(mode==='orbit'&&uiMode==='orbit');if(seen||third)makePerson();if(!person)return;const g=person.group,was=g.visible;
  g.visible=seen;
  if(g.visible){const mv=g.position.x!==walk.x||g.position.z!==walk.z||g.rotation.y!==bodyYaw;g.position.set(walk.x,0,walk.z);const t=wrap(bodyYaw-g.rotation.y);g.rotation.y=bodyYaw;
    person.update(dt,{speed,turn:dt?t/dt:0});settle=mv||speed>0?.7:Math.max(0,settle-dt);if(mv||settle>0){if(!LOWQ)shadowsDirty=true;invalidate();}}
  if(was!==g.visible){if(!LOWQ)shadowsDirty=true;invalidate();}}

let lastPlace=null;
function walkStep(dt){
  colT+=dt;if(colT>.6&&colDirty){colT=0;buildColliders();}
  if(!seat.thing&&seat.k===0)unstick();
  walk.yaw+=(kd.l-kd.r)*1.8*dt;
  let f=kd.w-kd.s-joy.y,s=kd.d-kd.a+joy.x;const m=Math.hypot(f,s);if(m>1){f/=m;s/=m;}
  const v=(kd.run?2.9:1.6)*dt,sy=Math.sin(walk.yaw),cy=Math.cos(walk.yaw);
  let dx=(sy*f-cy*s)*v,dz=(cy*f+sy*s)*v;
  if((f||s||kd.l||kd.r)){auto=null;turnTo=null;}
  if((f||s)&&seat.thing)stand();
  const px=walk.x,pz=walk.z;
  if(!seat.thing&&seat.k===0){
    if(auto){const t=auto.pts[auto.i],ax=t[0]-walk.x,az=t[1]-walk.z,l=Math.hypot(ax,az),go=Math.min(l,(calm?6:1.9)*dt*(auto.turn&&!third?Math.max(.25,1-Math.abs(wrap(Math.atan2(ax,az)-walk.yaw))*.45):1));
      // the last centimetres of a stretch are taken whole, so a narrow gap is entered exactly in its middle
      if(l>.001){const k=l-go<.02?1:go/l;dx=ax*k;dz=az*k;if(auto.turn&&l>.12)turnBy(Math.atan2(ax,az),dt,third?2.4:3.4);}
      if(blocked(walk.x+dx,walk.z+dz)&&++auto.slow>20)auto=null;   // a door closed on the way
      if(auto&&l-go<.02&&++auto.i>=auto.pts.length){const a=auto;auto=null;if(a.look)turnTo={yaw:a.look.yaw,pit:a.look.pit==null?walk.pit:a.look.pit};if(a.then)a.then();}}
    if(dx&&!blocked(walk.x+dx,walk.z))walk.x+=dx;
    if(dz&&!blocked(walk.x,walk.z+dz))walk.z+=dz;
  }
  if(turnTo){const l=turnBy(turnTo.yaw,dt,3.2),dp=turnTo.pit-walk.pit;walk.pit+=Math.sign(dp)*Math.min(Math.abs(dp),dt);if(l<.004&&Math.abs(dp)<.004)turnTo=null;}
  const moved=Math.hypot(walk.x-px,walk.z-pz);
  if(moved>.0005){const t=Math.atan2(walk.x-px,walk.z-pz),d=wrap(t-bodyYaw);bodyYaw=wrap(bodyYaw+Math.sign(d)*Math.min(Math.abs(d),9*dt));}
  else if(!third)bodyYaw=walk.yaw;
  thirdK=clamp01(thirdK+(third?dt:-dt)/(calm?.001:.45));
  playStep(dt,moved);
  if(Math.abs(zoomT-zoomF)>.001)zoomF+=(zoomT-zoomF)*Math.min(1,dt*10);else zoomF=zoomT;
  applyPose(camPose(dt));showPerson(dt?moved/dt:0,dt);
}
const KM={KeyW:'w',ArrowUp:'w',KeyS:'s',ArrowDown:'s',KeyA:'a',KeyD:'d',ArrowLeft:'l',ArrowRight:'r'};
const typing=e=>e.target&&/^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName);
window.addEventListener('keydown',e=>{
  if(mode!=='walk'||typing(e)||e.ctrlKey||e.metaKey||e.altKey||e.defaultPrevented||document.querySelector('dialog[open],#compare:not([hidden])'))return;
  if(e.code==='KeyE'){if(!e.repeat)use();e.preventDefault();return;}
  const k=KM[e.code];if(!k)return;
  if(e.code.indexOf('Arrow')===0&&e.target!==document.body)return;   // arrows inside a menu or a grid move there
  kd[k]=1;kd.run=e.shiftKey?1:0;e.preventDefault();});
window.addEventListener('keyup',e=>{const k=KM[e.code];if(k)kd[k]=0;kd.run=e.shiftKey?1:0;});
window.addEventListener('blur',()=>{for(const k in kd)kd[k]=0;joy.x=joy.y=0;});
(function(){const j=el$('joy'),knob=j.firstElementChild;let id=null;
  function set(e){const r=j.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;let dx=e.clientX-cx,dy=e.clientY-cy;const R=40,m=Math.hypot(dx,dy);if(m>R){dx*=R/m;dy*=R/m;}
    joy.x=dx/R;joy.y=dy/R;knob.style.transform='translate('+dx+'px,'+dy+'px)';}
  j.addEventListener('pointerdown',e=>{id=e.pointerId;j.setPointerCapture(id);set(e);});
  j.addEventListener('pointermove',e=>{if(e.pointerId===id)set(e);});
  ['pointerup','pointercancel'].forEach(n=>j.addEventListener(n,e=>{if(e.pointerId!==id)return;id=null;joy.x=joy.y=0;knob.style.transform='';}));})();

/* ---------- guided tour: the path of the walkthrough film, with a pause in every room ---------- */
const PATHS=[0,3].map(o=>{const TK=FLAT.tour.keys.map(k=>{const a=k.length>7?o:0,dx=k[4+a]-k[1],dy=k[5+a]-k[2],dz=k[6+a]-k[3];return{t:k[0],v:[k[1],k[2],k[3],Math.atan2(dx,dz),Math.atan2(dy,Math.hypot(dx,dz))]};});
for(let i=1;i<TK.length;i++){let d=TK[i].v[3]-TK[i-1].v[3];while(d>Math.PI)d-=2*Math.PI;while(d<-Math.PI)d+=2*Math.PI;TK[i].v[3]=TK[i-1].v[3]+d;}
TK.forEach((k,i)=>{const a=TK[Math.max(0,i-1)],b=TK[Math.min(TK.length-1,i+1)],dt=b.t-a.t||1;k.m=k.v.map((_,j)=>(b.v[j]-a.v[j])/dt);});return TK;});
const T_END=PATHS[0][PATHS[0].length-1].t;
// an upright screen sees little to the sides, so a key can carry a second point to look at for it
function tourPose(f){const TK=PATHS[stage.clientWidth<stage.clientHeight*.8?1:0];f=Math.max(0,Math.min(T_END,f));let i=0;while(i<TK.length-2&&f>=TK[i+1].t)i++;
  const a=TK[i],b=TK[i+1],h=b.t-a.t,u=(f-a.t)/h,u2=u*u,u3=u2*u,h00=2*u3-3*u2+1,h10=u3-2*u2+u,h01=-2*u3+3*u2,h11=u3-u2;
  const o=a.v.map((_,j)=>h00*a.v[j]+h10*h*a.m[j]+h01*b.v[j]+h11*h*b.m[j]);return{x:o[0],y:o[1],z:o[2],yaw:o[3],pit:o[4],fov:72};}
const DW=FLAT.tour.pauses,CR=.04;
function realToFilm(r){let f=0,t=0;for(const d of DW){const run=d[0]-f;if(r<=t+run)return f+(r-t);t+=run;f=d[0];if(r<=t+d[1])return f+(r-t)*CR;t+=d[1];f+=d[1]*CR;}return f+(r-t);}
function filmToReal(F){let f=0,t=0;for(const d of DW){if(F<=d[0])return t+(F-f);t+=d[0]-f;f=d[0];t+=d[1];f+=d[1]*CR;}return t+(F-f);}
const CHAP=FLAT.tour.chapters.map((c,i)=>Object.assign({},c,(L.chapters||[])[i],{area:tr(c.area)}));
const capName=el$('capName'),capArea=el$('capArea'),capText=el$('capText'),capCount=el$('capCount'),chipsEl=el$('capChips'),bPause=el$('bPause');
// a step for each room: the ones seen are orange, the current one fills as the tour goes through it, and a click goes there
chipsEl.style.setProperty('--n',CHAP.length);
CHAP.forEach((c,i)=>{const li=document.createElement('li'),b=document.createElement('button');b.innerHTML='<i></i>';
  b.setAttribute('aria-label',c.name);b.title=c.name;b.addEventListener('click',()=>{tourR=filmToReal(c.f);tourPaused=false;pauseUI();});
  li.appendChild(b);chipsEl.appendChild(li);});
const steps=[...chipsEl.querySelectorAll('button')];
let tourR=0,tourPaused=false,curCh=-1,chP=-1;
const glance=[0,0];   // where you have turned your head while it is paused; it comes back by itself
function pauseUI(){bPause.lastChild.textContent=tr(tourPaused?'Play':'Pause');bPause.classList.toggle('paused',tourPaused);}
function setChapter(i){if(i===curCh)return;curCh=i;chP=-1;const c=CHAP[i];capName.textContent=c.name;capArea.textContent=c.area;
  // txt describes the flat as it comes; once it is furnished differently `any`, about the room alone, stands in for it
  capText.textContent=hook.plain&&hook.plain()?c.any||c.txt:c.txt;
  capCount.textContent=(i+1)+'/'+CHAP.length;
  steps.forEach((b,j)=>{b.className=j<i?'done':j===i?'now':'';if(j===i)b.setAttribute('aria-current','step');else b.removeAttribute('aria-current');});
  chipsEl.style.setProperty('--p','0%');}
function chapterAt(f){let i=0;CHAP.forEach((c,j)=>{if(f>=c.f)i=j;});return i;}
function tourStep(dt){
  if(!tourPaused)tourR+=dt;const f=realToFilm(tourR);
  if(f>=T_END-.01){Object.assign(walk,START);enterWalk();return;}
  const tp=tourPose(f);if(!tourPaused){const k=Math.exp(-dt*3.5);glance[0]*=k;glance[1]*=k;}tp.yaw+=glance[0];tp.pit=Math.max(-1.2,Math.min(1.2,tp.pit+glance[1]));applyPose(tp);walk.x=tp.x;walk.z=tp.z;walk.yaw=bodyYaw=tp.yaw;setChapter(chapterAt(f));
  // how far into this room, in whole percent, so the step's fill only restyles when it moves
  const c=CHAP[curCh],end=curCh+1<CHAP.length?CHAP[curCh+1].f:T_END,p=Math.round(clamp01((f-c.f)/(end-c.f))*100);
  if(p!==chP){chP=p;chipsEl.style.setProperty('--p',p+'%');}
}
function tourSeek(F){if(uiMode!=='tour'){startTour(true);}mode='tour';fly=null;tourR=filmToReal(F);tourPaused=true;pauseUI();tourStep(0);}
bPause.addEventListener('click',()=>{tourPaused=!tourPaused;pauseUI();});

/* the tour's music: a lofi beat, made with code in lofi.js */
// master carries the music, sfx the sounds of things; the Sound button mutes both
let AC=null,master=null,sfx=null,musicTimer=null,musicOn=true,idleTimer=0,beat=null,ending=null;   // ending: a beat still ringing out
// the beat's level under the tour: -25.7 LUFS, about the old music's -26.3; on a phone speaker about -34.5, the old music's median
// -34.4. Above about .35 it drowns the sounds of things in walk mode, which were set against the old music
const MUSIC=.3;
// notes are scheduled 1.5 s ahead, so a background tab, whose timers run once a second, still plays without gaps
function sched(){if(AC&&beat)beat.pump(AC.currentTime+1.5);}
function audioReady(){
  if(!AC){const C=window.AudioContext||window.webkitAudioContext;if(!C)return false;AC=new C();master=AC.createGain();master.gain.value=0;
    master.connect(AC.destination);
    sfx=AC.createGain();sfx.gain.value=musicOn?1:0;sfx.connect(AC.destination);}
  clearTimeout(idleTimer);
  // a muted context stays suspended, so nothing plays and the audio device can sleep
  // iOS can leave it 'interrupted' after a call or an app switch, so anything not running is resumed
  if(AC.state!=='running'&&AC.state!=='closed'&&musicOn)AC.resume().catch(()=>{});else if(AC.state==='running'&&!musicOn)AC.suspend();
  return true;}
// after leaving walk mode or the tour, let the audio device sleep once the last sounds have faded
function idleAudio(){clearTimeout(idleTimer);idleTimer=setTimeout(()=>{try{if(AC&&(uiMode==='orbit'||!musicOn)&&AC.state==='running')AC.suspend();}catch(e){}},4500);}
function musicStart(){try{
  if(!audioReady())return;
  if(!window.Lofi)return;   // lofi.js did not load: the tour runs without music
  // each tour gets a fresh beat from the top; one still playing or ringing out is cut
  if(beat)beat.stop(AC.currentTime);if(ending)ending.stop(AC.currentTime);ending=null;
  // up fast: the beat opens with a struck chord 0.1 s from now, which a slow fade would turn into a swell
  master.gain.cancelScheduledValues(AC.currentTime);master.gain.setTargetAtTime(musicOn?MUSIC:0,AC.currentTime,.03);
  beat=window.Lofi(AC,master);beat.play(AC.currentTime+.1);clearInterval(musicTimer);musicTimer=setInterval(sched,300);sched();}catch(e){}}
// the beat lands on its home chord and rings out for about 3 s; the master follows it down after that
function musicStop(){try{if(!AC)return;master.gain.cancelScheduledValues(AC.currentTime);master.gain.setTargetAtTime(0,AC.currentTime+3.5,.4);
  clearInterval(musicTimer);musicTimer=null;if(beat){beat.end(AC.currentTime);ending=beat;beat=null;}}catch(e){}}
function setSound(v){musicOn=!!v;
  try{if(!AC)return;clearTimeout(idleTimer);
    if(musicOn){AC.resume();master.gain.setTargetAtTime(musicTimer?MUSIC:0,AC.currentTime,.3);sfx.gain.setTargetAtTime(1,AC.currentTime,.05);}
    else{master.gain.setTargetAtTime(0,AC.currentTime,.1);sfx.gain.setTargetAtTime(0,AC.currentTime,.01);
      // a suspended context freezes one-off sounds part way; end them so they do not play, out of date, on unmute
      // (60 ms after the 10 ms fade above, so they are already silent and do not click)
      shots.forEach(s=>{try{s.stop(AC.state==='running'?AC.currentTime+.06:0);}catch(e){}});shots.clear();idleTimer=setTimeout(()=>{if(!musicOn)AC.suspend();},500);}}catch(e){}}

/* ---------- views: first person, third person, floor plan, tour ---------- */
// mode is what the camera is doing (walk, orbit, tour, fly); uiMode is where you are or are going (walk, orbit, tour)
var mode='walk',uiMode='walk',todReady=false;
const viewName=()=>uiMode==='walk'?(third?'third':'first'):uiMode==='orbit'?'plan':'tour';
function ui(){stage.dataset.mode=document.body.dataset.mode=uiMode;document.body.dataset.view=viewName();document.body.dataset.plan=plan;if(uiMode!=='walk')freeMouse();emit('view',viewName());}
function stopTour(){musicStop();curCh=-1;tourPaused=false;pauseUI();}
function calmKeys(){joy.x=joy.y=0;for(const k in kd)kd[k]=0;auto=null;turnTo=null;}
function enterPlan(kind){
  const was=plan;plan=kind||plan;
  if(uiMode==='orbit'&&mode==='orbit'){ui();fitted=true;tweenTo(planView(plan),was===plan?500:900);return;}
  leavePlay();stopTour();uiMode='orbit';ui();idleAudio();calmKeys();
  const a=planView('3d'),b=planView(plan),top=plan==='2d'?{az:0,el:1.5702,fov:FOV3,t:b.t,d:b.d*tanH(FOV2)/tanH(FOV3)}:a;
  flyTo(orbitPose(top),1.3,()=>{cam.az=top.az;cam.el=top.el;cam.d=top.d;cam.fov=top.fov;cam.t.fromArray(top.t);mode='orbit';fitted=true;restoreOutside();place();
    if(plan==='2d')tweenTo(b,450);
    prCap=PR_MAX;prClimb=null;   // back at full resolution after every walk or tour, and a fresh try at climbing
    if(pixelRatio<PR_MAX){pixelRatio=PR_MAX;slowFrames=fastFrames=0;renderer.setPixelRatio(pixelRatio);resize();}});
}
function enterWalk(as){
  if(as)third=as==='third';
  if(uiMode==='walk'){if(third&&seat.thing)stand();
    if(third&&thirdK===0){boom=.05;
      // with a wall close behind there is no room for the camera, so the person walks out in front of it instead
      const f=V(Math.sin(walk.yaw),0,Math.cos(walk.yaw)),b=rayWalls(walk.x,1.3,walk.z,-f.x,0,-f.z,2.6),room=b?b.t-.25:2.4;let go=0;while(room+go<2&&go<2&&!blocked(walk.x+f.x*(go+.1),walk.z+f.z*(go+.1)))go+=.1;
      if(go>.15)walkTo(walk.x+f.x*go,walk.z+f.z*go);}
    ui();return;}
  const fromTour=uiMode==='tour'&&mode==='tour';stopTour();prepInside();uiMode='walk';ui();colT=0;calmKeys();buildColliders();unstick();
  if(fromTour){walk.pit=Math.max(-.5,Math.min(.3,curPose().pit));boom=.05;mode='walk';return;}
  thirdK=third?1:0;boom=2.5;
  flyTo(camPose(0),1.1,()=>{mode='walk';});
}
// go to a room: on foot when already inside, or straight there
let chosen=null;   // the room asked for keeps its name until you walk on, even where it is looked at from the next one
function goPlace(key,onFoot){const p=PLACES.find(q=>q.key===key);if(!p)return;chosen=p;if(onFoot&&uiMode==='walk'){walkTo(p.cam.x,p.cam.z,p.cam);return;}standAt(p.cam);}
// c: {x,z,yaw,pit}
function standAt(c){
  if(uiMode!=='walk'){Object.assign(walk,{x:c.x,z:c.z,yaw:c.yaw,pit:c.pit});bodyYaw=c.yaw;zoomF=zoomT=1;enterWalk();return;}
  auto=null;turnTo=null;leavePlay();Object.assign(walk,{x:c.x,z:c.z,yaw:c.yaw,pit:c.pit});bodyYaw=c.yaw;zoomF=zoomT=1;if(colDirty)buildColliders();unstick();boom=2.5;
  flyTo(camPose(0),.8,()=>{mode='walk';});}
function resetView(){zoomT=1;if(uiMode==='orbit'){if(mode==='orbit'){fitted=true;tweenTo(planView(plan));}return;}if(uiMode==='tour')return;goPlace((placeAt(walk.x,walk.z)||PLACES[0]).key);}
function startTour(quick){
  if(uiMode==='tour'&&!quick)return;
  leavePlay();if(person)person.group.visible=false;resetPlay();prepInside();buildColliders();calmKeys();zoomF=zoomT=1;uiMode='tour';ui();glance[0]=glance[1]=0;tourR=0;tourPaused=false;curCh=-1;pauseUI();setChapter(0);musicStart();
  flyTo(tourPose(0),1.5,()=>{mode='tour';});
}
// the plan fits the window again after its size changed, unless the visitor has moved it
function refit(){if(mode==='orbit'&&fitted){const a=planView(plan);tween=null;cam.az=a.az;cam.el=a.el;cam.d=a.d;cam.fov=a.fov;cam.t.fromArray(a.t);invalidate();}}
function setView(v,kind){if(v==='plan'||v==='plan2'||v==='plan3')enterPlan(v==='plan2'?'2d':v==='plan3'?'3d':kind);else if(v==='tour')startTour();else enterWalk(v);}
function stepMode(now){
  const dt=Math.min(.05,Math.max(0,(now-lastNow)/1000));lastNow=now;
  if(mode==='fly'){let u=Math.min(1,(performance.now()-fly.t0)/fly.dur);u=sstep(u);const a=fly.from,b=fly.to;
    let dy=b.yaw-a.yaw;while(dy>Math.PI)dy-=2*Math.PI;while(dy<-Math.PI)dy+=2*Math.PI;
    applyPose({x:a.x+(b.x-a.x)*u,y:a.y+(b.y-a.y)*u,z:a.z+(b.z-a.z)*u,yaw:a.yaw+dy*u,pit:a.pit+(b.pit-a.pit)*u,fov:a.fov+(b.fov-a.fov)*u});
    if(u>=1){const d=fly.done;fly=null;if(d)d();}}
  else if(mode==='walk')walkStep(dt);
  else if(mode==='tour')tourStep(dt);
}

/* ---------- realistic lighting: reflections from a lit room, filmic colour, soft contact shadows ---------- */
var realActive=false;let realOn=true,envRT=null,aoMesh=null,aoCtx=null,aoTex=null,aoSig='';
// and the photo look on top (photo.js): shading where surfaces meet, glow, a colour grade, a sharper picture when still
let photo=null,photoMore=false;
// the photo look in each view (see adapt): the level it settled at, the level it must not climb back to, having failed
// to hold there, and the last climb
let photoLevel={},photoFloor={in:0,out:0},photoClimbed=null,lastView='out';
todBase.dl=1;
const REAL={metal:{metalness:.9,roughness:.22},glass:{roughness:.03},counter:{roughness:.3},kTop:{roughness:.22},kSplash:{roughness:.2},floor:{roughness:.42},kBlack:{roughness:.38},black:{roughness:.3},white:{roughness:.45},kWhite:{roughness:.45}};
const ORIG={};Object.keys(REAL).forEach(k=>{ORIG[k]={};Object.keys(REAL[k]).forEach(p=>{ORIG[k][p]=M[k][p];});});
if(!LOWQ){M.floor.bumpMap=M.floor.map;M.floor.bumpScale=.004;}
// the floor is the developer's oak under every palette
M.floor.color.copy(lin('#d8bb98'));linDone.add(M.floor);
['wall','wood','woodDark','sofa','rug','fabric','accent','led','counter','cabinet'].forEach(k=>linDone.add(M[k]));
// plain hex colours to linear light, once per material (see lin)
// a wall throws its shadow from its lit side: from the back of it, the sun came in along the inside corners
M.wall.shadowSide=THREE.FrontSide;
function toLinear(){const go=m=>{if(!m||linDone.has(m))return;linDone.add(m);if(m.isShaderMaterial||m.toneMapped===false&&m.isMeshBasicMaterial)return;if(m.color)m.color.convertSRGBToLinear();if(m.emissive)m.emissive.convertSRGBToLinear();};
  Object.values(M).forEach(go);leafMats.forEach(go);scene.traverse(o=>{if(!o.material)return;let p=o;for(;p;p=p.parent)if(p===viewG)return;(Array.isArray(o.material)?o.material:[o.material]).forEach(go);});
  Object.values(M).forEach(even);eachMat(even);}
function makeEnv(){
  const pm=new THREE.PMREMGenerator(renderer),es=new THREE.Scene();
  const c=document.createElement('canvas');c.width=8;c.height=256;const g=c.getContext('2d'),gr=g.createLinearGradient(0,0,0,256);
  gr.addColorStop(0,'#fff6e8');gr.addColorStop(.45,'#d7dce4');gr.addColorStop(.52,'#aeb4bd');gr.addColorStop(1,'#8a6f54');g.fillStyle=gr;g.fillRect(0,0,8,256);
  const tex=new THREE.CanvasTexture(c);tex.encoding=THREE.sRGBEncoding;
  es.add(new THREE.Mesh(new THREE.SphereGeometry(50,32,16),new THREE.MeshBasicMaterial({map:tex,side:THREE.BackSide})));
  function panel(w,h,x,y,z,col,k){const m=new THREE.MeshBasicMaterial({color:new THREE.Color(col).multiplyScalar(k),side:THREE.DoubleSide});const p=new THREE.Mesh(new THREE.PlaneGeometry(w,h),m);p.position.set(x,y,z);p.lookAt(0,0,0);es.add(p);}
  panel(30,14,0,8,40,'#e8f1ff',5);panel(14,10,-35,6,-5,'#fff2dc',2.2);panel(25,25,0,45,0,'#fff0d8',2);
  envRT=pm.fromScene(es,.03);pm.dispose();
}
function eachMat(fn){const seen=new Set();scene.traverse(o=>{const m=o.material;if(!m)return;(Array.isArray(m)?m:[m]).forEach(x=>{if(!seen.has(x)){seen.add(x);fn(x);}});});}
const envK=()=>ENV*(.12+.88*todBase.dl);
function envIntensity(){const k=envK();eachMat(m=>{if(m.isMeshStandardMaterial)m.envMapIntensity=k;});Object.values(M).forEach(m=>{m.envMapIntensity=k;});pieceKit.materials.forEach(m=>{m.envMapIntensity=k;});}
function buildAO(){
  const PX=LOWQ?60:100,cw=Math.round((W+.4)*PX),ch=Math.round((D+.4)*PX);
  if(!aoMesh){const c=document.createElement('canvas');c.width=cw;c.height=ch;aoCtx=c.getContext('2d');aoTex=new THREE.CanvasTexture(c);
    aoMesh=new THREE.Mesh(new THREE.PlaneGeometry(W+.4,D+.4),new THREE.MeshBasicMaterial({map:aoTex,transparent:true,depthWrite:false,opacity:AO_K}));
    aoMesh.rotation.x=-Math.PI/2;aoMesh.position.set(W/2,.004,D/2);aoMesh.renderOrder=1;aoMesh.visible=false;scene.add(aoMesh);}
  let sig=colliders.length+':'+pieceBoxes.length+':';let sum=0;colliders.forEach(c=>{sum+=c[0]*3+c[1]*5+c[2]*7+c[3]*11;});pieceBoxes.forEach(p=>{sum+=p.x*3+p.z*7+p.c*5+p.s*11+p.rects.length;});sig+=Math.round(sum*50);
  if(sig===aoSig)return;aoSig=sig;
  const g=aoCtx;g.clearRect(0,0,cw,ch);g.save();g.fillStyle='#000';g.shadowOffsetX=3000;
  colliders.forEach(c=>{if(c[4]>.25)return;const w=c[1]-c[0],d=c[3]-c[2],wall=Math.min(w,d)<=.26&&Math.max(w,d)>.7;
    g.shadowColor='rgba(0,0,0,'+(wall?.5:.62)+')';g.shadowBlur=(wall?26:14)*PX/100;g.fillRect((c[0]+.2)*PX-3000,(c[2]+.2)*PX,w*PX,d*PX);});
  pieceBoxes.forEach(p=>{g.shadowColor='rgba(0,0,0,.5)';g.shadowBlur=16*PX/100;g.save();g.transform(p.c,-p.s,p.s,p.c,(p.x+.2)*PX-3000,(p.z+.2)*PX);
    p.rects.forEach(q=>g.fillRect(q[0]*PX,q[1]*PX,(q[2]-q[0])*PX,(q[3]-q[1])*PX));g.restore();});
  g.restore();aoTex.needsUpdate=true;invalidate();
}
function setReal(){
  const on=realOn;if(on===realActive)return;realActive=on;
  if(on&&!envRT)makeEnv();
  scene.environment=on?envRT.texture:null;
  renderer.toneMapping=on?THREE.ACESFilmicToneMapping:THREE.NoToneMapping;
  Object.keys(REAL).forEach(k=>Object.assign(M[k],on?REAL[k]:ORIG[k]));
  if(on){buildColliders();buildAO();envIntensity();}
  if(aoMesh)aoMesh.visible=on;
  if(on)makePhoto();
  else if(photo){photo.dispose();photo=null;photoMore=false;}
  eachMat(m=>{m.needsUpdate=true;});
  stage.dataset.real=on?'1':'0';syncCeil();invalidate();
}
// drawn on top of the finished picture: the marks round a chosen piece (design.js)
const overG=new THREE.Group();scene.add(overG);hook.hidden=[dressG,dressE];
function makePhoto(){if(photo||!window.PhotoLook||renderer.getContext().isContextLost())return;
  const ca=renderer.getContext().getContextAttributes();   // what the canvas got: a browser may refuse multisampling
  try{const p=window.PhotoLook(renderer,scene,camera,{lite:LOWQ,antialias:ca?!!ca.antialias:AA,overlay:overG});photo=p.ok?p:null;}catch(e){photo=null;}
  photoLevel={};photoFloor={in:0,out:0};photoClimbed=null;}

/* ---------- play: things you can use while walking ---------- */
const V=(x,y,z)=>new THREE.Vector3(x,y,z),points=list=>list.map(p=>V(p[0],p[1],p[2]));

// sounds, made with code; the Sound button mutes them along with the music
let hiss=null;const shots=new Set();   // one-off sounds still playing
// a one-off sound is skipped while muted; a running one (dur 0, a tap) starts anyway, silent until sound is back on
function rush(filter,freq,dur,gain,endFreq){
  if((dur&&!musicOn)||!audioReady())return null;
  if(!hiss){hiss=AC.createBuffer(1,AC.sampleRate,AC.sampleRate);const d=hiss.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;}
  const src=AC.createBufferSource(),f=AC.createBiquadFilter(),g=AC.createGain(),t=AC.currentTime;src.buffer=hiss;src.loop=true;
  f.type=filter;f.frequency.setValueAtTime(freq,t);if(endFreq)f.frequency.exponentialRampToValueAtTime(endFreq,t+dur);
  g.gain.setValueAtTime(gain,t);src.connect(f);f.connect(g);g.connect(sfx);src.start(t);
  if(dur){g.gain.exponentialRampToValueAtTime(.001,t+dur);src.stop(t+dur+.05);shots.add(src);src.onended=()=>shots.delete(src);}
  return{src:src,gain:g};
}
function beep(freq,dur,gain,delay){
  if(!musicOn||!audioReady())return;const o=AC.createOscillator(),g=AC.createGain(),t=AC.currentTime+(delay||0);
  o.frequency.value=freq;g.gain.setValueAtTime(gain,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);o.connect(g);g.connect(sfx);o.start(t);o.stop(t+dur);shots.add(o);o.onended=()=>shots.delete(o);
}
// a note on the beat's electric piano, through the sounds' channel, so a goal sounds like part of the music
function chime(midi,delay,vel){
  if(!musicOn||!audioReady())return;if(!window.Lofi){beep(440*Math.pow(2,(midi-69)/12),.3,.08,delay);return;}
  window.Lofi.note(AC,sfx,AC.currentTime+delay,midi,.45,vel).forEach(o=>{shots.add(o);o.onended=()=>shots.delete(o);});
}
// click: a light switch, a short tick with a soft thump under it; done: D and A, in the beat's key
const SOUND={click:()=>{rush('bandpass',3000,.03,.2);beep(160,.035,.07);},slide:()=>rush('bandpass',600,.4,.16),swish:()=>rush('highpass',2500,.45,.06),
  step:()=>rush('lowpass',260,.09,.22),flush:()=>rush('lowpass',1800,2.6,.3,180),done:()=>{chime(74,0,1);chime(81,.11,.9);}};

// running water and steam
function water(x,top,z,bottom){const m=new THREE.Mesh(new THREE.CylinderGeometry(.009,.012,top-bottom,8),
  new THREE.MeshBasicMaterial({color:'#a6d8ff',transparent:true,opacity:.85,depthWrite:false}));m.position.set(x,(top+bottom)/2,z);m.visible=false;root.add(m);return m;}
const steam=[0,1,2,3,4].map(()=>{const m=new THREE.Mesh(new THREE.SphereGeometry(.03,10,8),new THREE.MeshBasicMaterial({color:'#ffffff',transparent:true,opacity:0,depthWrite:false}));m.visible=false;root.add(m);return m;});
const kettle={left:0,sound:null,at:null};

const GOALS=[['door','Close a door'],['light','Flip a light switch'],['screen','Turn off a screen'],['curtain','Draw the curtains'],
  ['tap','Run a tap'],['kettle','Boil the kettle'],['sofa','Sit on the sofa'],['bed','Lie on the bed']];
const done=new Set();
// without what nothing in the present layout can fulfil, such as turning off a screen where there is none
const goals=()=>GOALS.filter(([k])=>done.has(k)||!['screen','sofa','bed'].includes(k)||usable().some(t=>t.goal===k&&t.when()&&t.at().length));
let toastTimer=0;
function toast(text){const t=el$('toast');t.textContent=text;t.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.classList.remove('show'),Math.max(2600,text.length*60));}
function achieve(key){if(!key||done.has(key))return;done.add(key);SOUND.done();emit('goal',key);
  if(goals().every(q=>done.has(q[0])))toast(tr('You have tried everything. Welcome home!'));}

/* everything usable, in one table. toggle: flips and eases between two states. once: does something. seat: sit or lie down.
   of: the flat's own piece it belongs to, so it moves and goes away with that piece. */
const THINGS=[];
const moveTo=(nat,q)=>nat&&nat.map?nat.map(q):q;
const thing=(kind,o)=>{if(o.label){const say=o.label;o.label=function(on){return tr(say.call(this,on));};}
  if(o.of){const nat=()=>natives[o.of],when=o.when,at=o.at,pose=o.pose;o.when=()=>!!nat()&&nat().here!==false&&(!when||when());
    o.at=function(){return at.call(this).map(q=>{const m=moveTo(nat(),[q.x,q.y,q.z]);return V(m[0],m[1],m[2]);});};
    if(pose)Object.defineProperty(o,'pose',{enumerable:true,get(){const m=moveTo(nat(),[pose.x,pose.y,pose.z]);return{x:m[0],y:m[1],z:m[2],yaw:pose.yaw+((nat().turn)||0),pit:pose.pit};}});}
  const t={kind:kind,on:false,t:0,when:()=>true};Object.defineProperties(t,Object.getOwnPropertyDescriptors(o));THINGS.push(t);return t;};
function slidingDoor(group,axis,travel,when,openAt,shutAt,shut){LIVE.add(group);
  thing('toggle',{goal:'door',sound:'slide',shut:shut,when:when,at:function(){return points(this.on?shutAt:openAt.concat(shutAt));},   // looking into the open doorway closes it too
    label:on=>on?'Open the door':'Close the door',apply:t=>{group.position[axis]=travel*t;}});
}
// a hinged door swings through `square` [x0,x1,z0,z1], so nobody may stand there while it moves either way
function swingDoor(group,open,shut,square,openAt,shutAt){LIVE.add(group);
  thing('toggle',{goal:'door',sound:'click',shut:square,swings:true,at:function(){return points(this.on?shutAt:openAt.concat(shutAt));},
    label:on=>on?'Open the door':'Close the door',apply:t=>{group.rotation.y=open+(shut-open)*t;}});
}
function lightSwitches(list){list.forEach((at,i)=>thing('once',{goal:'light',at:()=>points([at]),
  label:()=>tr(lit(i)?'Turn off the {room} light':'Turn on the {room} light',{room:ROOM_NAMES[i]}),run:()=>{lights.switched[i]=!lit(i);lightRooms();SOUND.click();}}));}
// curtains start gathered at the sides; drawn, the two halves meet in the middle
function drapes(pair,left,right,anchors,axis='x'){
  const home=pair.map(m=>({x:m.position[axis],w:m.geometry.parameters.width})),mid=(left+right)/2,shut=[[left,mid+.03],[mid-.03,right]];
  thing('toggle',{goal:'curtain',sound:'swish',at:()=>points(anchors),label:on=>on?'Open the curtains':'Draw the curtains',
    apply:t=>pair.forEach((m,i)=>{const w=shut[i][1]-shut[i][0];m.scale.x=1+(w/home[i].w-1)*t;m.position[axis]=home[i].x+((shut[i][0]+shut[i][1])/2-home[i].x)*t;m.castShadow=t>.5;})});
}
function faucet(at,stream,when){thing('toggle',{goal:'tap',sound:'click',when:when,at:()=>points([at]),label:on=>on?'Turn off the tap':'Turn on the tap',
  apply:t=>{stream.visible=t>.3;},flip:function(on){if(this.flow){this.flow.src.stop();this.flow=null;}if(on)this.flow=rush('highpass',1400,0,.05);}});}
function kettleAt(x,top,z){kettle.at=[x,top,z];
  thing('once',{goal:'kettle',at:()=>points([[x,top+.12,z]]),when:()=>kettle.left<=0,label:()=>'Boil the kettle',
    run:()=>{kettle.left=7;SOUND.click();kettle.sound=rush('lowpass',500,7,.02,900);
      if(kettle.sound)kettle.sound.gain.gain.linearRampToValueAtTime(.16,AC.currentTime+6.5);}});
}
function seatAt(goal,label,anchors,pose,when,of){thing('seat',{goal:goal,when:when,of:of,at:()=>points(anchors),label:()=>label,pose:pose});}
// every TV shows the same picture, so they share one switch: at() gives the middle of each screen that is there now
const screens=[];
function screenAt(at,of){screens.push(()=>{const n=of&&natives[of];if(of&&(!n||n.here===false))return[];const q=at();return n?q.map(p=>{const m=moveTo(n,[p.x,p.y,p.z]);return V(m[0],m[1],m[2]);}):q;});}
thing('toggle',{goal:'screen',sound:'click',at:()=>[].concat(...screens.map(f=>f())),label:on=>on?'Turn on the TV':'Turn off the TV',apply:t=>{M.tv.emissiveIntensity=TV_K*(1-t);}});
flat.play({thing,points,water,slidingDoor,swingDoor,lightSwitches,drapes,faucet,kettleAt,seatAt,screenAt,SOUND});
// seats that come and go with the pieces (design.js)
let pieceSeats=[];

// standing or sitting: walk.x and walk.z stay where you stood, so getting up returns you there
const seat={thing:null,last:null,k:0};
function sit(t){auto=null;turnTo=null;if(third){third=false;backTo=true;ui();}seat.thing=seat.last=t;walk.yaw=t.pose.yaw;walk.pit=t.pose.pit;achieve(t.goal);SOUND.swish();}
function stand(){seat.thing=null;walk.pit=-.05;if(backTo){backTo=false;third=true;boom=.05;ui();}}
let bob=0;
function eyePose(){
  const k=sstep(seat.k),to=seat.last?seat.last.pose:walk,rise=calm||third?0:.018*Math.abs(Math.sin(bob));
  return{x:walk.x+((seat.last?to.x:walk.x)-walk.x)*k,y:1.55+rise+((seat.last?to.y:1.55)-1.55-rise)*k,z:walk.z+((seat.last?to.z:walk.z)-walk.z)*k,yaw:walk.yaw,pit:walk.pit,fov:72};
}

// what can be used from here: near enough, and not behind a wall
const dir=new THREE.Vector3(),eye=new THREE.Vector3(),look=new THREE.Vector3();
const usable=()=>THINGS.concat(pieceSeats);
function seen(p){dir.subVectors(p,eye);const d=dir.length();dir.divideScalar(d);const h=rayWalls(eye.x,eye.y,eye.z,dir.x,dir.y,dir.z,Math.max(0,d-.1));return !(h&&h.mat!=='glass');}
// under the pointer
function thingOn(ray){if(mode!=='walk')return null;eye.copy(ray.origin);const from=third?V(walk.x,1.4,walk.z):eye,q=new THREE.Vector3();let best=null,bs=1e9;
  for(const t of usable()){if(t===seat.thing||!t.when())continue;const reach=t.kind==='seat'?0:seat.thing?3.6:2.4,r=.2;if(!reach)continue;
    for(const p of t.at()){if(p.distanceTo(from)>reach)continue;ray.closestPointToPoint(p,q);const off=q.distanceTo(p);if(off>r)continue;const s=off+eye.distanceTo(p)*.05;if(s<bs&&seen(p)){bs=s;best=t;}}}
  return best;}
// ahead of you: for the E key, and the button on a phone
function aimed(){
  if(mode!=='walk'||auto)return null;
  if(third){eye.set(walk.x,1.5,walk.z);look.set(Math.sin(bodyYaw),-.18,Math.cos(bodyYaw)).normalize();}
  else{eye.copy(camera.position);camera.getWorldDirection(look);}
  const reach=seat.thing?3.6:third?1.5:1.9,narrow=third?.74:.94;
  let best=null,bestScore=0;
  for(const t of usable()){if(t===seat.thing||!t.when())continue;
    for(const p of t.at()){
      dir.subVectors(p,eye);const d=dir.length();if(d>reach)continue;dir.divideScalar(d);
      const aim=dir.dot(look),sc=aim-d*.02;if(aim<narrow||sc<=bestScore||!seen(p))continue;
      best=t;bestScore=sc;}}
  return best;
}
function use(){
  if(mode!=='walk')return;const t=aimed();
  if(!t){if(seat.thing)stand();return;}
  useThing(t);
}
function useThing(t){
  if(t.kind==='seat'){const p=t.at()[0];if(third||Math.hypot(p.x-walk.x,p.z-walk.z)<1.9||!walkTo(p.x,p.z,null,()=>sit(t)))sit(t);return;}
  invalidate();   // whatever it does changes the picture
  if(t.kind==='once'){t.run();achieve(t.goal);return;}
  const c=t.shut;
  if(c&&(t.swings||!t.on)&&walk.x>c[0]-.22&&walk.x<c[1]+.22&&walk.z>c[2]-.22&&walk.z<c[3]+.22){toast(tr('Step out of the doorway first'));return;}
  t.on=!t.on;if(t.flip)t.flip(t.on);SOUND[t.sound]();
  if(t.on)achieve(t.goal);
}
function playStep(dt,moved){
  seat.k=clamp01(seat.k+(seat.thing?dt:-dt)/.5);if(!seat.thing&&seat.k===0)seat.last=null;
  if(moved>0){const before=Math.floor(bob/Math.PI);bob+=moved*Math.PI/.7;if(Math.floor(bob/Math.PI)!==before)SOUND.step();}else bob=0;
  for(const t of THINGS){if(t.kind!=='toggle')continue;const goal=t.on?1:0;if(t.t===goal)continue;
    t.t=goal>t.t?Math.min(goal,t.t+dt/.4):Math.max(goal,t.t-dt/.4);t.apply(sstep(t.t));shadowsChanged();if(t.t===goal)buildColliders();}
  if(kettle.left>0){kettle.left-=dt;
    steam.forEach((m,i)=>{const u=((7-kettle.left)*.7+i/steam.length)%1;m.visible=kettle.left>0&&kettle.left<5;m.position.set(kettle.at[0]+Math.sin(i*2.1+u*4)*.03,kettle.at[1]+.2+u*.35,kettle.at[2]);m.scale.setScalar(.5+u);m.material.opacity=.45*(1-u);});
    if(kettle.left<=0){SOUND.click();toast(tr('The kettle has boiled'));invalidate();}}   // the frame that clears the last steam
  const t=hook.busy&&hook.busy()?null:aimed(),button=el$('use'),text=t?t.label(t.on):seat.thing?tr('Stand up'):'';
  if(button.lastChild.textContent!==text)button.lastChild.textContent=text;
  button.classList.toggle('show',!!text);
}
// leaving walk mode: stand up, finish anything half-moved, stop what makes noise
function leavePlay(){
  el$('use').classList.remove('show');
  seat.thing=seat.last=null;seat.k=0;if(backTo){backTo=false;third=true;ui();}shadowsChanged();
  THINGS.forEach(t=>{if(t.kind!=='toggle')return;if(t.flip&&t.on){t.on=false;t.flip(false);}t.t=t.on?1:0;t.apply(t.t);});
  kettle.left=0;steam.forEach(m=>{m.visible=false;});if(kettle.sound){kettle.sound.src.stop();kettle.sound=null;}
  if(realActive)buildColliders();   // doors and curtains were just snapped to their end state: redo the contact shadows
}
// the tour walks through the doorways, so it starts from an untouched flat
function resetPlay(){THINGS.forEach(t=>{if(t.kind==='toggle'){t.on=false;t.t=0;t.apply(0);}});lights.switched.fill(null);lightRooms();shadowsChanged();}
el$('use').addEventListener('click',e=>{use();e.currentTarget.blur();});

/* ---------- merged drawing ---------- */
// Nearly every box, leg and leaf is its own mesh, which costs one draw call each. The scene graph stays as it is: it is what
// colliders, panel toggles and the flat files work with. For drawing, the visible static meshes that share a material are
// copied into one merged mesh per material, and the originals move to layer 1, which the cameras skip. A panel change marks
// the merge stale (bakeDirty) and it is redone before the next frame. Live groups, see-through materials and one-off
// materials are drawn as they are. ?bake=0 turns merging off, to compare.
const BAKE=QS.get('bake')!=='0',proxies=[],bakeM=new THREE.Matrix3(),bakeV=new THREE.Vector3();
function bakeable(o){
  if(!o.isMesh||o.userData.proxy||o.renderOrder||!o.geometry||!o.geometry.index)return false;
  const m=o.material;if(!m||Array.isArray(m)||!m.isMeshStandardMaterial||m.transparent)return false;
  const a=o.geometry.attributes;if(!a.position||!a.normal||!a.uv||Object.keys(a).length!==3||Object.keys(o.geometry.morphAttributes).length)return false;
  // walls are merged too, one mesh per side and material, and shown or hidden by side like the walls themselves
  for(let p=o;p;p=p.parent){if(p===wallG)return true;if(LIVE.has(p))return false;if(p===root)return true;}
  return false;}
function shownInScene(o){for(;o;o=o.parent)if(!o.visible)return false;return true;}
// pieces are merged room by room, so a room out of sight is not drawn
const sideOn=o=>{for(let p=o;p&&p!==root;p=p.parent)if(p.userData.item)return p.userData.side||null;return null;};
const roomOf=o=>{for(let p=o;p&&p!==root;p=p.parent)if(p.userData.room!=null)return p.userData.room;return'';};
function rebake(){
  bakeDirty=false;
  if(hook.sides)hook.sides(()=>true);   // everything on the outer walls takes part; the frame then hides what is in the way
  proxies.forEach(p=>{scene.remove(p);p.geometry.dispose();});proxies.length=0;
  scene.updateMatrixWorld();
  const buckets=new Map();
  root.traverse(o=>{if(!o.isMesh)return;o.layers.set(0);if(!bakeable(o))return;   // a piece that has been picked up is drawn by itself again
    // a wall piece's own visibility follows the camera every frame, so only its parents decide whether it is merged
    const wall=o.parent===wallG;
    if(!shownInScene(wall?wallG:o)||o.matrixWorld.determinant()<=0)return;   // hidden pieces wait for the next merge; mirrored ones are drawn as they are
    const side=wall?o.userData.side:sideOn(o),k=(wall?'wall'+(side||'')+':':roomOf(o)+'/'+(side||'')+':')+o.material.uuid+(o.castShadow?'+c':'')+(o.receiveShadow?'+r':'');
    let list=buckets.get(k);if(!list)buckets.set(k,list=[]);list.push(o);});
  buckets.forEach(list=>{if(list.length<2)return;
    let nv=0,ni=0;list.forEach(o=>{nv+=o.geometry.attributes.position.count;ni+=o.geometry.index.count;});
    const pos=new Float32Array(nv*3),nor=new Float32Array(nv*3),uv=new Float32Array(nv*2),idx=nv>65535?new Uint32Array(ni):new Uint16Array(ni);
    let v0=0,i0=0;
    list.forEach(o=>{const g=o.geometry,P=g.attributes.position,N=g.attributes.normal,U=g.attributes.uv,I=g.index,mw=o.matrixWorld;bakeM.getNormalMatrix(mw);
      for(let i=0;i<P.count;i++){const j=v0+i;
        bakeV.fromBufferAttribute(P,i).applyMatrix4(mw).toArray(pos,j*3);
        bakeV.fromBufferAttribute(N,i).applyMatrix3(bakeM).normalize().toArray(nor,j*3);
        uv[j*2]=U.getX(i);uv[j*2+1]=U.getY(i);}
      for(let i=0;i<I.count;i++)idx[i0+i]=I.getX(i)+v0;
      v0+=P.count;i0+=I.count;o.layers.set(1);});
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.BufferAttribute(pos,3));geo.setAttribute('normal',new THREE.BufferAttribute(nor,3));
    geo.setAttribute('uv',new THREE.BufferAttribute(uv,2));geo.setIndex(new THREE.BufferAttribute(idx,1));geo.computeBoundingSphere();
    const m=new THREE.Mesh(geo,list[0].material);m.castShadow=list[0].castShadow;m.receiveShadow=list[0].receiveShadow;
    m.userData.proxy=true;m.userData.side=list[0].parent===wallG?list[0].userData.side:sideOn(list[0]);
    m.matrixAutoUpdate=false;scene.add(m);proxies.push(m);});
  wallMask=-1;shadowsChanged();   // the frame then shows or hides the new wall meshes by side
}

/* ---------- loop ---------- */
function resize(){const w=stage.clientWidth,h=stage.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();invalidate();}
window.addEventListener('resize',resize);if(window.ResizeObserver)new ResizeObserver(resize).observe(stage);resize();
// any input earns at least one frame. Clicks and form changes run the controls, so they count as a change to the picture;
// presses, keys and the wheel only ask for a frame (a camera they move shows up by itself), so tabbing through the panel
// or holding a key does not throw away the finished still picture of the photo look
let wantFrame=false;
['click','input','change'].forEach(n=>document.addEventListener(n,invalidate,{capture:true,passive:true}));
['pointerdown','pointerup','keydown','keyup','wheel'].forEach(n=>document.addEventListener(n,()=>{wantFrame=true;},{capture:true,passive:true}));
document.addEventListener('visibilitychange',invalidate);
// a hidden page freezes the tour, so its music sleeps too, and an ending still ringing out is silenced rather than kept for later
document.addEventListener('visibilitychange',()=>{if(!AC)return;try{
  if(document.hidden){clearTimeout(idleTimer);if(!musicTimer){master.gain.cancelScheduledValues(AC.currentTime);master.gain.setValueAtTime(0,AC.currentTime);}
    if(AC.state==='running')AC.suspend();}
  else if(musicOn&&uiMode!=='orbit'&&AC.state!=='running'&&AC.state!=='closed')AC.resume().catch(()=>{});}catch(e){}});
// iOS can interrupt the audio for a call or another app and keep it stopped until a gesture: the next tap or key brings it back
['pointerup','keydown'].forEach(n=>addEventListener(n,()=>{if(AC&&musicOn&&uiMode!=='orbit'&&!document.hidden&&AC.state!=='running'&&AC.state!=='closed')AC.resume().catch(()=>{});},{passive:true}));
// If moving frames keep coming late, the photo look drops a step first (from about 45 frames a second), and only past
// 40 ms a frame does the picture get coarser, down to one pixel per CSS pixel. Lateness is judged against the screen's
// own pace (vsync), learnt from frames that cost nothing: a battery saver's 30 fps or a 50 Hz screen is not a slow GPU.
let lastFrame=0,frameAvg=16,slowFrames=0,fastFrames=0,wallMask=-1;const PR_MAX=pixelRatio;
let vsync=16.7,vsyncN=0,lastTick=0,idleTick=false;const idleGaps=[];
// moved: moving frames so far. A climb back up followed by a step down within 600 of them did not hold, so it is not
// tried again: prCap for the resolution (until the next walk or tour), photoFloor per view for the photo look (its cost
// differs inside, where it glows, and over the dollhouse)
let moved=0,prCap=PR_MAX,prClimb=null;
function adapt(now){
  // each view keeps the level the photo look settled at there: it costs more inside, where it glows
  const view=inside?'in':'out';
  if(view!==lastView){
    if(photo){photoLevel[lastView]=photo.parts.level;if(photoLevel[view]!==undefined)photo.level=photoLevel[view];}
    lastView=view;photoClimbed=null;slowFrames=fastFrames=0;}
  const gap=lastFrame?now-lastFrame:0;lastFrame=now;
  if(!gap||gap>250||document.visibilityState!=='visible')return;
  moved++;frameAvg+=(gap-frameAvg)*.05;
  if(prClimb&&moved-prClimb.at>600)prClimb=null;   // held
  if(photoClimbed&&moved-photoClimbed.at>600)photoClimbed=null;
  const slow=Math.max(22,vsync*1.35),verySlow=Math.max(40,vsync*1.35),fast=Math.max(20,vsync*1.2);
  const photoUp=photo?photo.heavierLevel:-1,canUp=photoUp>=0&&photoUp>=photoFloor[view];
  // the photo look is judged only once the screen's pace is known
  if(frameAvg>slow&&vsyncN>=6&&photo&&photo.canLighten){fastFrames=0;if(++slowFrames>90){slowFrames=0;frameAvg=vsync;
    if(photoClimbed&&photoClimbed.view===view)photoFloor[view]=photoClimbed.level+1;
    photoClimbed=null;photo.lighter();}}
  else if(frameAvg>verySlow&&pixelRatio>1){fastFrames=0;if(++slowFrames>90){slowFrames=0;frameAvg=vsync;
    if(prClimb)prCap=prClimb.from;prClimb=null;
    pixelRatio=Math.max(1,pixelRatio-.25);renderer.setPixelRatio(pixelRatio);resize();}}
  // and back up a step after a long spell of keeping up easily, in the reverse order, so one heavy moment does not spoil the view for good
  else if(frameAvg<fast&&(pixelRatio<prCap||canUp)){slowFrames=0;if(++fastFrames>300){fastFrames=0;
    if(pixelRatio<prCap){prClimb={from:pixelRatio,at:moved};pixelRatio=Math.min(prCap,pixelRatio+.25);renderer.setPixelRatio(pixelRatio);resize();}
    else{photoClimbed={view,level:photoUp,at:moved};photo.heavier();}}}
  else slowFrames=fastFrames=0;}
let live=false;
function frame(now){
  requestAnimationFrame(frame);
  // behind the loading screen nothing is drawn until everything stands and is ready; the light uses the time
  if(!live){if(!window.Studio||!prepared()){if(daylight&&daylight.busy)daylight.step(25);return;}live=true;lightFinish();}
  // the gap after a frame that drew nothing is the screen's own pace: six gaps in a row that agree (within 10%) set it;
  // otherwise it is quick to learn a shorter one and slow to believe a longer one
  if(idleTick&&lastTick&&now-lastTick<100){const g=now-lastTick;vsyncN++;idleGaps.push(g);if(idleGaps.length>6)idleGaps.shift();
    const s=idleGaps.slice().sort((a,b)=>a-b),med=s[3];
    if(s.length===6&&s[5]-s[0]<med*.2)vsync=med;else vsync+=(g-vsync)*(g<vsync?.3:.03);}
  lastTick=now;idleTick=true;
  // at rest nothing is drawn; camera moves, tweens and the light settling in ask for frames themselves
  if(!tween&&mode==='orbit'&&!needsRender&&!wantFrame&&!bakeDirty&&!photoMore&&!lightBusy()){lastFrame=0;return;}
  idleTick=false;
  if(pieceKit.repaint(LOWQ?6:10)){needsRender=true;if(!pieceKit.repaint(0))relight();}   // rugs and prints in a new palette's colours, then the light that comes off them
  if(lightStep())needsRender=true;
  const asked=needsRender||bakeDirty;needsRender=wantFrame=false;
  if(tween)tweenStep(now);
  if(mode==='orbit'){place();lastNow=now;showPerson(0,0);if(colDirty&&!(press&&press.held))buildColliders();}else stepMode(now);
  if(markT>0){markT=auto?1:Math.max(0,markT-.04);markM.material.opacity=.75*markT;markM.visible=markT>0;needsRender=true;}
  if(chosen&&!auto&&mode==='walk'&&Math.hypot(walk.x-chosen.cam.x,walk.z-chosen.cam.z)>.35)chosen=null;
  const at=chosen&&!auto?chosen:placeAt(walk.x,walk.z);if(at!==lastPlace){lastPlace=at;emit('place',at);}
  syncCeil();
  adapt(now);drawFrame(asked);
  if(photo&&photo.drew!==1)lastFrame=0;   // only moving frames count: one that drew nothing, or refined the still picture, says nothing about speed
  idleTick=!!photo&&photo.drew===0;
  emit('frame');
}
// everything between a settled camera and the picture on the screen
function drawFrame(asked){
  if(bakeDirty){if(BAKE)rebake();else bakeDirty=false;}
  // hide outer walls that stand between the camera and the rooms; hidden walls cast no shadow, so a change redraws the shadow map
  const p=camera.position,out=mode==='orbit'?cam.el<1.5:p.y>H,hideN=out&&p.z<0,hideS=out&&p.z>D,hideW=out&&p.x<0,hideE=out&&p.x>W;
  const shows=s=>!s||!((s==='N'&&hideN)||(s==='S'&&hideS)||(s==='W'&&hideW)||(s==='E'&&hideE));
  const mask=(hideN?1:0)|(hideS?2:0)|(hideW?4:0)|(hideE?8:0);
  if(mask!==wallMask){wallMask=mask;shadowsChanged();proxies.forEach(m=>{if(m.userData.side)m.visible=shows(m.userData.side);});if(hook.sides)hook.sides(shows);}
  dressG.visible=!hideS;dressE.visible=!hideE;
  wallG.children.forEach(w=>{w.visible=shows(w.userData.side);});
  let shade=false;if(shadowsDirty){renderer.shadowMap.needsUpdate=true;shadowsDirty=false;shade=true;}
  if(!photo){photoMore=false;renderer.setRenderTarget(null);renderer.render(scene,camera);return;}
  // the photo look averages still frames, so it is told about anything that changes the picture other than the camera
  photo.glow=inside;{const f=photo.u.final,a=photo.u.ao,on=daylight&&inside;f.aoK.value=on?K.ao:.85;a.radius.value=on?K.aoR:.45;}
  photoMore=photo.render(asked||needsRender||shade||!!tween||mode==='fly'||kettle.left>0);
}
// the picture as it is now, finished, as a canvas of w by h (cut to shape round the middle). fine: how many still frames to average
function shot(w,h,fine){const marks=overG.visible;overG.visible=false;if(photo)photo.fit();if(pieceKit.repaint(1e9)||relightWait)relightNow();if(colDirty)buildColliders();lightFinish();syncCeil();drawFrame(true);if(photo)for(let i=0;i<(fine||0)&&photoMore;i++)photoMore=photo.render(false);
  const c=document.createElement('canvas'),s=renderer.domElement;c.width=w;c.height=h;const k=Math.max(w/s.width,h/s.height),sw=w/k,sh=h/k,g=c.getContext('2d');g.imageSmoothingQuality='high';
  g.drawImage(s,(s.width-sw)/2,(s.height-sh)/2,sw,sh,0,0,w,h);photoMore=!!photo;overG.visible=marks;if(marks)invalidate();return c;}
// a picture from somewhere else in the flat, without moving anyone
function shotFrom(pose,w,h,fine){const keep={mode,inside,third:thirdK,pv:person&&person.group.visible,fov:camera.fov,near:camera.near,far:camera.far,p:camera.position.clone(),q:camera.quaternion.clone(),a:camera.aspect,o:overG.visible};
  if(person)person.group.visible=false;overG.visible=false;mode='shot';inside=true;applyPose(Object.assign({y:1.55,fov:68},pose));const c=shot(w,h,fine);
  mode=keep.mode;inside=keep.inside;if(person)person.group.visible=keep.pv;overG.visible=keep.o;camera.position.copy(keep.p);camera.quaternion.copy(keep.q);lens(keep.fov,keep.near,keep.far);syncCeil();invalidate();return c;}

/* ---------- start ---------- */
toLinear();
todReady=true;prepInside();setReal();setPalette(PALS[0].key);buildColliders();ui();
// flat changes made from outside (unit C's own options, tests, the console) also redo the merge
const api={};Object.keys(flat.api).forEach(k=>{const f=flat.api[k];api[k]=function(){const r=f.apply(flat.api,arguments);changed();return r;};});
window.Bair={on,emit,tr,esc:s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]),store,LANG,L,WORDS,FLAT,FLATKEY,QS,ASKED,LOWQ,calm,W,D,H,K,applyTod,
  scene,camera,renderer,root,overG,LIVE,M,lin,kit:pieceKit,natives,api,canvas,stage,places:PLACES,placeAt,walls:()=>WALLS.filter(wallShown),rayWalls,hook,
  // has the graphics card prepare a piece's materials before it is shown, under the lights of the flat
  makePerson,ready(g){prepare(f=>g.traverse(f));},
  changed,shadowsChanged,invalidate,relight,patch(m){if(daylight)daylight.patch(m);},bare(v){if(!daylight)return;if(v){daylight.was=daylight.k;daylight.k=0;}else daylight.k=daylight.was;},plainMirror:false,dropMirrors,mirrors,blocked,buildColliders,get colliders(){if(colDirty)buildColliders();return colliders;},inPiece,
  pick,onPlane,rayAt,project,shot,shotFrom,toast,screenAt,V,
  seats(list){pieceSeats=list;if(seat.thing&&seat.thing.piece&&!list.includes(seat.thing)){const s=list.find(x=>x.piece===seat.thing.piece);if(s){seat.thing=seat.last=s;}else stand();}else if(seat.thing&&!seat.thing.when())stand();},
  setPalette,get palette(){return palette;},get paint(){return paintHex;},
  get view(){return viewName();},get plan(){return plan;},setView,goPlace,resetView,refit,standAt,zoom,walk,cam,takeMouse,freeMouse,get looking(){return looking;},get mode(){return mode;},get place(){return lastPlace;},
  PAD,use,useThing,sitOn(piece){const s=pieceSeats.find(x=>x.piece===piece)||THINGS.find(x=>x.of&&'n:'+x.of===piece&&x.kind==='seat'&&x.when());if(s)useThing(s);return !!s;},
  get tod(){return tod;},setTod,phaseName,fmtTime,
  get sound(){return musicOn;},setSound,get GOALS(){return goals();},done,
  tour:{chapters:CHAP,seek:tourSeek}};
window.__apt=Object.assign({THINGS,seat,aimed,use,kd,cam,walk,scene,camera,renderer,tourSeek,rebake,route,walkTo,setReal,get real(){return realActive;},get photo(){return photo;},get daylight(){return daylight;},get proxies(){return proxies;},
  get person(){return person;},get pixelRatio(){return pixelRatio;},get third(){return third;},get auto(){return auto;},get pieceBoxes(){return pieceBoxes;},get tourT(){return realToFilm(tourR);},tourPose,T_END},api);
resize();prepare(f=>scene.traverseVisible(f));requestAnimationFrame(frame);
})();
