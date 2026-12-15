/* The shared viewer. It draws the flat named by ?flat= in window.FLATS: dollhouse, walk mode, guided tour and things to use. */
(function(){
// only the flat's own keys count, so ?flat=constructor and the like fall back instead of crashing
const QS=new URLSearchParams(location.search),FKEY=(QS.get('flat')||'c').toLowerCase(),FOUND=Object.prototype.hasOwnProperty.call(window.FLATS,FKEY);
if(!FOUND)console.warn('No flat called "'+FKEY+'", showing unit C.');
const FLAT=FOUND?window.FLATS[FKEY]:window.FLATS.c,{w:W,d:D,h:H}=FLAT.size,[CX,CZ]=FLAT.center;
// language: ?lang= first, then the one saved under localStorage 'bair.lang' (set here, or by any page that shares the key). A flat only switches if it has its own words in
// that language (i18n.<lang> in its file), so a half-translated page never appears; unit C, for one, stays in English.
const store=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v);}catch(e){}return null;};
// Only languages that really exist count (own keys, as with ?flat=), so ?lang=constructor or a typo neither wins nor gets saved.
// The visitor's choice is kept even on a flat that has to stay in English, so their way back and onward keeps it.
const own=(o,k)=>!!o&&Object.prototype.hasOwnProperty.call(o,k),known=k=>k==='en'||own(window.I18N,k);
const QL=(QS.get('lang')||'').toLowerCase(),SL=(store('bair.lang')||'').toLowerCase();
const ASKED=known(QL)?QL:known(SL)?SL:'en',PACK=own(window.I18N,ASKED)?window.I18N[ASKED]:null,LOC=own(FLAT.i18n,ASKED)?FLAT.i18n[ASKED]:null;
const LANG=ASKED!=='en'&&PACK&&LOC?ASKED:'en',L=LANG==='en'?{}:LOC;
if(QL&&QL===ASKED)store('bair.lang',ASKED);
const WORDS=Object.assign({},PACK&&LANG!=='en'?PACK.words:{},L.words);
// English text in, this page's language out; text with no translation stays English
function tr(s,vars){if(typeof s!=='string')return s;
  let o=Object.prototype.hasOwnProperty.call(WORDS,s)?WORDS[s]:LANG!=='en'&&PACK.fix?PACK.fix(s):s;
  return vars?o.replace(/\{(\w+)\}/g,(m,k)=>vars[k]):o;}
document.documentElement.lang=LANG;
document.title=L.title||FLAT.title;
document.querySelector('aside').innerHTML=L.panel||FLAT.panel;
// links to other flats carry the visitor's language, which matters when the browser keeps no storage
document.querySelectorAll('aside a[href^="?flat="]').forEach(a=>{const p=new URLSearchParams(a.getAttribute('href'));if(!p.has('lang'))p.set('lang',ASKED);a.setAttribute('href','?'+p);});
const CARD=Object.assign({},FLAT.card,L.card);
// a line with an icon keeps it: the text goes in its span
Object.keys(CARD).forEach(k=>{const e=document.querySelector('#welcome .'+k);(e.querySelector('span')||e).textContent=CARD[k];});
// the page's own labels carry data-t; only their first run of text is swapped, so a count or key cap inside stays
document.querySelectorAll('[data-t]').forEach(e=>{const n=[...e.childNodes].find(c=>c.nodeType===3&&c.nodeValue.trim());
  if(n)n.nodeValue=n.nodeValue.replace(n.nodeValue.trim(),tr(n.nodeValue.trim()));});
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]);
const ic=k=>'<svg class="i" aria-hidden="true"><use href="#i-'+k+'"/></svg>';
/* the panel: the flat's own words, set out as the controls redesign draws them. The flat files stay as they are;
   only the order and the decoration change here, so every word in them shows as written. */
const aside=document.querySelector('aside');
(()=>{
  // top row: the languages this flat has, as a two-part switch, and the button that folds the panel away
  const top=document.createElement('div');top.className='ptop';
  const langs=Object.keys(FLAT.i18n||{}).filter(k=>own(window.I18N,k)).concat('en');
  if(langs.length>1){const nav=document.createElement('nav'),q=k=>{const p=new URLSearchParams(location.search);p.set('lang',k);return '?'+p;};
    nav.className='langs';nav.setAttribute('aria-label',tr('Language'));
    nav.innerHTML=langs.map(k=>'<a href="'+q(k)+'" hreflang="'+k+'" lang="'+k+'"'+(k===LANG?' aria-current="true"':'')+'>'+(k==='en'?'English':esc(window.I18N[k].name))+'</a>').join('');
    top.appendChild(nav);}
  top.insertAdjacentHTML('beforeend','<button id="bHide" class="ib" data-ui aria-pressed="false" aria-controls="panel" aria-label="'+esc(tr('Hide panel'))+'" title="'+esc(tr('Hide panel'))+'">'+ic('right')+'</button>');
  aside.prepend(top);
  // on phones the panel is a sheet: a handle to pull it up, named for the rooms it lists
  const roomsH=[...aside.querySelectorAll('section')].find(s=>s.querySelector('table'));
  aside.insertAdjacentHTML('afterbegin','<button class="grab" id="grab" data-ui aria-expanded="false" aria-controls="panel" aria-label="'+esc((roomsH&&roomsH.querySelector('h2')||aside.querySelector('h1')).textContent.trim())+'"></button>');
  // a link to another flat becomes a quiet row with an arrow
  aside.querySelectorAll('.sub>a[href^="?flat="]').forEach(a=>{a.classList.add('go');a.insertAdjacentHTML('beforeend',ic('arrow'));a.parentNode.classList.add('gop');});
  const head=aside.querySelector('header');
  // where the time of day goes on a phone, under the flat's name (empty, and hidden, on a computer)
  head.querySelector('h1').insertAdjacentHTML('afterend','<div id="todSlot"></div>');
  // things to try, filled in with the goals further down; shown while walking
  head.insertAdjacentHTML('afterend','<section id="try"><h2 tabindex="-1"><span>'+esc(tr('Things to try'))+'</span><span class="n"></span></h2><div class="prog"><i></i></div><ul class="goals"></ul></section>');
  // view: two buttons with icons, and the labels as a switch
  const vb=aside.querySelectorAll('#views button');if(vb[0])vb[0].insertAdjacentHTML('afterbegin',ic('over'));if(vb[1])vb[1].insertAdjacentHTML('afterbegin',ic('top'));
  const bl=el('bLabels');if(bl){bl.className='swrow';bl.innerHTML='<span>'+ic('tag')+'<span>'+bl.innerHTML+'</span></span><i class="knob"></i>';}
  // rooms: a list with a bar for each room's size against the biggest, and their total
  aside.querySelectorAll('table').forEach(t=>{const rows=[...t.rows].filter(r=>r.cells.length===2);if(!rows.length)return;
    const data=rows.map(r=>({name:r.cells[0].textContent.trim(),area:r.cells[1].textContent.trim(),n:parseFloat(r.cells[1].textContent)||0}));
    const max=Math.max.apply(null,data.map(d=>d.n))||1,unit=(data[0].area.match(/[^\d.,\s][^\d]*$/)||[''])[0].trim();
    const ul=document.createElement('ul');ul.className='rooms';
    ul.innerHTML=data.map(d=>'<li data-room="'+esc(d.name)+'"><b>'+esc(d.name)+'</b><span class="a">'+esc(d.area)+'</span><i aria-hidden="true" style="--w:'+(d.n/max*100).toFixed(1)+'%"></i></li>').join('');
    const tot=document.createElement('p');tot.className='tot';
    tot.innerHTML='<span>'+esc(tr('Total'))+'</span><span>'+data.reduce((s,d)=>s+d.n,0).toFixed(2)+(unit?' '+esc(unit):'')+'</span>';
    t.replaceWith(ul);ul.after(tot);});
  aside.querySelectorAll('.note').forEach(n=>n.insertAdjacentHTML('afterbegin',ic('info')));
  function el(id){return document.getElementById(id);}
})();
// without a 3D view the welcome card's buttons would do nothing, so put the message in its place
function fail(msg){const e=document.getElementById('err');if(msg)e.textContent=msg;e.style.display='grid';document.getElementById('welcome').hidden=true;document.body.classList.add('no3d');}
if(!window.THREE){fail(tr('The 3D library could not be loaded. Check your connection and reload the page.'));return;}
const canvas=document.getElementById('c'), stage=document.getElementById('stage');
const calm=!!(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches);
// phones and small laptops get a lighter renderer: lower resolution, no multisampling at high density, smaller shadow map
const DPR=window.devicePixelRatio||1,LOWQ=!!(window.matchMedia&&matchMedia('(pointer:coarse)').matches)||(navigator.hardwareConcurrency||8)<=4;
let renderer;
const AA=!(LOWQ&&DPR>=1.5);
try{renderer=new THREE.WebGLRenderer({canvas,antialias:AA});}catch(e){fail();return;}
let pixelRatio=Math.min(DPR,LOWQ?1.5:2);renderer.setPixelRatio(pixelRatio);
const ANISO=Math.min(LOWQ?2:8,renderer.capabilities.getMaxAnisotropy());
// the shadow map is redrawn only when something that casts or receives a shadow changes (see shadowsChanged)
renderer.shadowMap.enabled=true; renderer.shadowMap.type=THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate=false;
renderer.outputEncoding=THREE.sRGBEncoding;
// After the GPU drops and restores the context, everything that was drawn into a GPU texture is gone: the shadow map
// and the realistic-lighting environment map. Build them again and draw a frame. (Meshes and images re-upload by themselves.)
canvas.addEventListener('webglcontextrestored',()=>{
  if(envRT){envRT=null;if(realActive){makeEnv();scene.environment=envRT.texture;}}
  if(photo)photo.reset();else if(realActive)makePhoto();   // one turned on while the context was gone starts now
  shadowsChanged();});
// draw only when something changed; walking, the tour and camera flights draw every frame
let needsRender=true,shadowsDirty=true,bakeDirty=true;   // bakeDirty: the merged meshes are stale (see rebake)
function invalidate(){needsRender=true;}
function shadowsChanged(){shadowsDirty=true;needsRender=true;}

const scene=new THREE.Scene();
const camera=new THREE.PerspectiveCamera(40,1,0.1,100);

/* ---------- styles ---------- */
const STYLES={
  mono:{name:'Black & White',tag:'White walls, black accents, your oak floor',desc:'White walls and furniture with matte black desk, shelves and fixtures. The laminate floor already laid is warm oak, so it stays as the one warm tone. Figures on black shelves with white light stand out.',
    bg:'#e3e5e8',floor:'#b48650',tile:'#e7e9ec',wall:'#ffffff',wood:'#1f2024',woodDark:'#0e0f12',sofa:'#d9dbdf',rug:'#f3f3f4',fabric:'#ffffff',accent:'#26272b',counter:'#ffffff',cabinet:'#f4f4f5',led:'#ffffff',sun:.8},
  japandi:{name:'Warm Japandi',tag:'Oak, linen, sage green',desc:'Calm and uncluttered. Light oak, off-white walls and low furniture make 40 m² feel larger. Figures become the only strong colour in the room.',
    bg:'#d9d3c8',floor:'#c9a67a',tile:'#cfcac0',wall:'#f2ede4',wood:'#b98b5e',woodDark:'#5b4636',sofa:'#b3ab9b',rug:'#e6dccb',fabric:'#d8cdb9',accent:'#7a8c6e',counter:'#ece7df',cabinet:'#dccbb2',led:'#ffd08a',sun:.7},
  dark:{name:'Night Setup',tag:'Charcoal, walnut, purple light',desc:'Built around the gaming desk. Dark walls and walnut cut screen reflections, and purple LED strips light the desk and the figure cabinets.',
    bg:'#191b22',floor:'#6a5444',tile:'#4a4d55',wall:'#565a65',wood:'#4a382f',woodDark:'#232326',sofa:'#2e3139',rug:'#4c4f58',fabric:'#3d4250',accent:'#8a5cf6',counter:'#26262b',cabinet:'#363940',led:'#a06bff',sun:.6},
  scandi:{name:'Bright Scandi',tag:'White, pale birch, dusty blue',desc:'The brightest option, good for long Ulaanbaatar winters. White walls and pale wood bounce daylight deep into the plan, with a blue sofa and mustard accents.',
    bg:'#e6ecf2',floor:'#e0c9a6',tile:'#dfe4e8',wall:'#ffffff',wood:'#e1cba8',woodDark:'#a98c68',sofa:'#8399b0',rug:'#f1eee8',fabric:'#f3f2ee',accent:'#e2ad3b',counter:'#ffffff',cabinet:'#f1f1ee',led:'#cfe9ff',sun:.7}
};
const M={};
function mat(k,o){M[k]=new THREE.MeshStandardMaterial(Object.assign({roughness:.85,metalness:0},o||{}));return M[k];}
['floor','tile','wall','wood','woodDark','sofa','rug','fabric','accent','counter','cabinet'].forEach(k=>mat(k));
mat('white',{color:'#f6f6f4',roughness:.6}); mat('black',{color:'#15161a',roughness:.5});
mat('metal',{color:'#b9bec6',roughness:.35,metalness:.6}); mat('plant',{color:'#4f7d4a'});
mat('pot',{color:'#8d8478'}); mat('slab',{color:'#bfc3c8'});
mat('glass',{color:'#bfe0ee',transparent:true,opacity:.22,roughness:.1,depthWrite:false});
mat('trim',{color:'#d6d8dc',roughness:.55});
function canvasTex(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);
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
  if(!noShadow){b.castShadow=true;b.receiveShadow=true;}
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
function mirror(w,h,x,y,z,ry,par){if(!THREE.Reflector)return;
  const m=new THREE.Reflector(new THREE.PlaneGeometry(w,h),{textureWidth:512,textureHeight:768,color:0x7f7f7f,clipBias:.003});
  m.getRenderTarget().texture.encoding=THREE.sRGBEncoding;m.position.set(x,y,z);m.rotation.y=ry;m.visible=false;m.userData.mirror=true;par.add(m);mirrors.push(m);}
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
function chair(cx,cz,rot,m){const g=new THREE.Group();g.position.set(cx,0,cz);g.rotation.y=rot;root.add(g);
  box(-.2,-.2,.2,.2,.42,.46,m,g);box(-.2,.17,.2,.2,.46,.85,m,g);
  [[-.19,-.19],[.16,-.19],[-.19,.16],[.16,.16]].forEach(p=>box(p[0],p[1],p[0]+.03,p[1]+.03,0,.42,'black',g));}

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
const sc=sun.shadow.camera;sc.left=-7;sc.right=7;sc.top=7;sc.bottom=-7;sc.near=1;sc.far=40;sun.shadow.bias=-.0006;sun.shadow.radius=3;
scene.add(sun,sun.target);
const fill=new THREE.DirectionalLight(0xdfe8ff,.15);fill.position.set(9,6,-5);scene.add(fill);

/* ---------- room labels ---------- */
const labelG=new THREE.Group();root.add(labelG);
const labels=[],LABEL_FONTS=['600 54px "IBM Plex Sans"','500 42px "IBM Plex Sans"'];
function drawLabel(l){const g=l.g;g.clearRect(0,0,512,160);
  g.fillStyle='rgba(15,26,43,.86)';const r=28;g.beginPath();g.moveTo(r,8);g.arcTo(504,8,504,152,r);g.arcTo(504,152,8,152,r);g.arcTo(8,152,8,8,r);g.arcTo(8,8,504,8,r);g.fill();
  g.textAlign='center';g.fillStyle='#fff';g.font=LABEL_FONTS[0]+',sans-serif';g.fillText(l.t1,256,72);
  g.fillStyle='#f39a1f';g.font=LABEL_FONTS[1]+',sans-serif';g.fillText(l.t2,256,128);}
function label(t1,t2,x,z,y){t1=tr(t1);t2=tr(t2);const c=document.createElement('canvas');c.width=512;c.height=160;
  const l={g:c.getContext('2d'),t1,t2,tex:new THREE.CanvasTexture(c)};drawLabel(l);labels.push(l);
  const s=new THREE.Sprite(new THREE.SpriteMaterial({map:l.tex,depthTest:false,transparent:true,toneMapped:false}));
  s.scale.set(1.15,.36,1);s.position.set(x,y||2.05,z);s.renderOrder=10;labelG.add(s);}
// the labels are drawn before the web font arrives, so draw them again once it has
if(document.fonts&&document.fonts.load)Promise.all(LABEL_FONTS.map(f=>document.fonts.load(f,'Aa1²АаӨөҮү')))
  .then(()=>{labels.forEach(l=>{drawLabel(l);l.tex.needsUpdate=true;});invalidate();}).catch(()=>{});

/* ---------- camera control ---------- */
const VIEWS=FLAT.views,o=VIEWS.over;
const cam={az:o.az,el:o.el,d:o.d,t:new THREE.Vector3().fromArray(o.t)};
let tween=null;
function go(v){if(mode&&mode!=='orbit'){enterOrbit(v);return;}const a=VIEWS[v];tween={t0:performance.now(),from:{az:cam.az,el:cam.el,d:cam.d,t:cam.t.clone()},to:a};
  // take the short way round
  let da=a.az-cam.az;while(da>Math.PI)da-=2*Math.PI;while(da<-Math.PI)da+=2*Math.PI;tween.daz=da;}
function place(){
  const ce=Math.cos(cam.el);
  camera.position.set(cam.t.x+cam.d*ce*Math.sin(cam.az),cam.t.y+cam.d*Math.sin(cam.el),cam.t.z+cam.d*ce*Math.cos(cam.az));
  camera.lookAt(cam.t);
}
const ptrs=new Map();let lastPinch=0,lastMid=null;
function pan(dx,dy){const k=cam.d*.0012;const r=new THREE.Vector3(Math.cos(cam.az),0,-Math.sin(cam.az));const f=new THREE.Vector3(Math.sin(cam.az),0,Math.cos(cam.az));
  cam.t.addScaledVector(r,-dx*k).addScaledVector(f,-dy*k);cam.t.x=Math.max(-2,Math.min(W+2,cam.t.x));cam.t.z=Math.max(-2,Math.min(D+3.25,cam.t.z));}
canvas.addEventListener('contextmenu',e=>e.preventDefault());
canvas.addEventListener('pointerdown',e=>{if(document.pointerLockElement===canvas)return;canvas.setPointerCapture(e.pointerId);ptrs.set(e.pointerId,{x:e.clientX,y:e.clientY,b:e.button,s:e.shiftKey});tween=null;lastPinch=0;lastMid=null;});
canvas.addEventListener('pointermove',e=>{const p=ptrs.get(e.pointerId);if(!p)return;invalidate();const dx=e.clientX-p.x,dy=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY;
  if(mode!=='orbit'){if(mode==='walk'){walk.yaw+=dx*.0045;walk.pit=Math.max(-1.2,Math.min(1.2,walk.pit+dy*.0035));}return;}
  if(ptrs.size===1){if(p.b===2||p.s)pan(dx,dy);else{cam.az-=dx*.006;cam.el=Math.max(.08,Math.min(1.555,cam.el+dy*.005));}}
  else if(ptrs.size===2){const a=[...ptrs.values()];const dist=Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y);const mid={x:(a[0].x+a[1].x)/2,y:(a[0].y+a[1].y)/2};
    if(lastPinch){cam.d=Math.max(2.5,Math.min(26,cam.d*lastPinch/dist));pan(mid.x-lastMid.x,mid.y-lastMid.y);}lastPinch=dist;lastMid=mid;}});
['pointerup','pointercancel'].forEach(n=>canvas.addEventListener(n,e=>{ptrs.delete(e.pointerId);lastPinch=0;}));
canvas.addEventListener('wheel',e=>{e.preventDefault();tween=null;cam.d=Math.max(2.5,Math.min(26,cam.d*Math.exp(e.deltaY*.001)));},{passive:false});

/* ---------- UI ---------- */
let current='mono';
const sEl=document.getElementById('styles');
Object.keys(STYLES).forEach(k=>{const s=STYLES[k];const b=document.createElement('button');b.dataset.s=k;
  b.innerHTML='<span class="sw">'+['wall','floor','sofa','accent'].map(c=>'<i style="background:'+s[c]+'"></i>').join('')+'</span><span>'+s.name+'<small>'+s.tag+'</small></span>';
  b.addEventListener('click',()=>setStyle(k));if(sEl)sEl.appendChild(b);});
function setStyle(k){current=k;const s=STYLES[k];
  ['floor','tile','wall','wood','woodDark','sofa','rug','fabric','accent','counter','cabinet'].forEach(n=>M[n].color.set(s[n]));
  M.led.emissive.set(s.led);M.led.color.set(s.led);
  scene.background=new THREE.Color(s.bg);sun.intensity=s.sun;hemi.intensity=k==='dark'?.5:.5;if(todReady)applyTod();invalidate();
  if(sEl){document.getElementById('desc').textContent=s.desc;
    sEl.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.s===k));}}
document.getElementById('views').addEventListener('click',e=>{const b=e.target.closest('button');if(b)go(b.dataset.v);});
const bW=document.getElementById('bWalls')||document.createElement('button'),bL=document.getElementById('bLabels');
bW.addEventListener('click',()=>{fullWalls=!fullWalls;bW.setAttribute('aria-pressed',fullWalls);buildWalls();});
bL.addEventListener('click',()=>{labelG.visible=!labelG.visible;bL.setAttribute('aria-pressed',labelG.visible);});

/* ---------- the flat ---------- */
const flat=FLAT.build({M,mat,canvasTex,root,box,cyl,legs,figure,mesh,paint,plant,mirror,gamingChair,wc,tap,chair,fit,plate,walls,buildWalls,label,dressG,curtain,rod,book,cup,lathe,bowl,artwork,framed});
setStyle(current);

/* ---------- walk inside, time of day, guided tour ---------- */
var mode='orbit',uiMode='orbit',todReady=false;
const el$=id=>document.getElementById(id);
const clamp01=v=>Math.max(0,Math.min(1,v));
const sstep=v=>{v=clamp01(v);return v*v*(3-2*v);};

// ceiling and lamps, only drawn while the camera is inside a room
const ceilG=new THREE.Group();ceilG.visible=false;scene.add(ceilG);
mat('ceil',{color:'#f6f6f4',roughness:.95});
mat('ceilLight',{color:'#fffaf0',emissive:'#ffe2a8',emissiveIntensity:.25,roughness:.5});
box(-.2,-.2,W+.2,D+.2,H,H+.1,'ceil',ceilG);
// ceiling discs, each belonging to a room
const discs=FLAT.ceilingDiscs.map(p=>{
  const d=cyl(p[0],p[1],.13,H-.035,H,'ceilLight',ceilG);d.castShadow=false;d.material=M.ceilLight.clone();return{mesh:d,room:p[2]};});
const LAMPS=FLAT.lamps.map(p=>{const l=new THREE.PointLight(0xffd9a0,0,6.5,1.4);l.position.set(p[0],2.2,p[1]);scene.add(l);return l;});
const ROOMS=FLAT.rooms,ROOM_NAMES=L.rooms||ROOMS;
const lights={switched:ROOMS.map(()=>null),night:0};   // null: the room follows the time of day
const lit=i=>lights.switched[i]===null?lights.night>.05:lights.switched[i];
function lightRooms(){const n=lights.night;
  LAMPS.forEach((l,i)=>{const sw=lights.switched[i];l.intensity=sw===null?.95*n:sw?.4+.55*n:0;});
  discs.forEach(d=>{d.mesh.material.emissiveIntensity=lit(d.room)?(lights.switched[d.room]?.9+1.8*n:.25+2.4*n):.06;});invalidate();}

/* view from the windows: an invented skyline with mountains behind it, only drawn while inside */
const viewG=new THREE.Group();viewG.visible=false;scene.add(viewG);
function layer(geo,map,order){
  const m=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({map:map,side:THREE.BackSide,transparent:true,depthWrite:false,toneMapped:false}));
  m.position.set(CX,1.5,CZ);m.renderOrder=order;viewG.add(m);return m;}
const ring=r=>new THREE.CylinderGeometry(r,r,32,64,1,true,Math.PI);   // the seam faces north, where there is no window
const skyCtx=document.createElement('canvas').getContext('2d');skyCtx.canvas.width=4;skyCtx.canvas.height=256;
const skyTex=new THREE.CanvasTexture(skyCtx.canvas);skyTex.encoding=THREE.sRGBEncoding;
let lightsCtx;
const cityTex=canvasTex(2048,1024,(g,W2,H2)=>{
  const lit=document.createElement('canvas');lit.width=W2;lit.height=H2;lightsCtx=lit.getContext('2d');
  let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
  const horizon=H2/2;
  [['#93a3ba',62,3,7],['#75879f',34,5,11]].forEach(m=>{g.fillStyle=m[0];g.beginPath();g.moveTo(0,H2);
    for(let x=0;x<=W2;x+=8){const a=x/W2*Math.PI*2;g.lineTo(x,horizon-m[1]-22*Math.sin(a*m[2]+1)-11*Math.sin(a*m[3]));}
    g.lineTo(W2,H2);g.fill();});
  const ground=g.createLinearGradient(0,horizon,0,H2);ground.addColorStop(0,'#a3a6a8');ground.addColorStop(1,'#6f7378');
  g.fillStyle=ground;g.fillRect(0,horizon,W2,H2-horizon);
  const walls=['#d8d3ca','#c3c8cf','#b8a899','#e3e1dc','#9aa6b4','#c99f86'];
  // far row first, then nearer and lower-standing blocks that look taller
  [[120,516,14,34,18,70],[70,556,22,48,40,120],[34,660,40,80,80,190]].forEach(row=>{
    const [n,base,w0,w1,h0,h1]=row;
    for(let i=0;i<n;i++){const w=w0+rnd()*(w1-w0),h=h0+rnd()*(h1-h0),x=(i+rnd()*.7)*W2/n,y=base+rnd()*24-h;
      g.fillStyle=walls[Math.floor(rnd()*walls.length)];g.fillRect(x,y,w,h);
      g.fillStyle='rgba(0,0,0,.16)';g.fillRect(x+w*.72,y,w*.28,h);g.fillRect(x,y,w,3);
      lightsCtx.clearRect(x,y,w,h);
      for(let wy=y+8;wy<y+h-8;wy+=11)for(let wx=x+4;wx<x+w-4;wx+=7){
        g.fillStyle='rgba(30,45,70,.5)';g.fillRect(wx,wy,3,6);
        if(rnd()<.3){lightsCtx.fillStyle=rnd()<.8?'#ffd58a':'#cfe4ff';lightsCtx.fillRect(wx,wy,3,6);}}}
  });
});
const lightsTex=new THREE.CanvasTexture(lightsCtx.canvas);lightsTex.encoding=THREE.sRGBEncoding;
layer(new THREE.SphereGeometry(45,32,24),skyTex,-4);
const city=layer(ring(30),cityTex,-3),cityLights=layer(ring(29.9),lightsTex,-2);
const streets=new THREE.Mesh(new THREE.CircleGeometry(30,48),new THREE.MeshBasicMaterial({toneMapped:false}));
streets.rotation.x=-Math.PI/2;streets.position.set(CX,-14.5,CZ);viewG.add(streets);
function paintView(dl,sunH,night){
  const warm=clamp01(sunH*3),mix=(dusk,day,dark)=>'#'+new THREE.Color(dusk).lerp(new THREE.Color(day),warm).lerp(new THREE.Color(dark),1-dl).getHexString();
  const gr=skyCtx.createLinearGradient(0,0,0,256),low=mix('#f2a877','#dbe9f5','#1c2542');
  gr.addColorStop(0,mix('#5d6fa6','#6d9fdc','#070b16'));gr.addColorStop(.5,low);gr.addColorStop(1,low);
  skyCtx.fillStyle=gr;skyCtx.fillRect(0,0,4,256);skyTex.needsUpdate=true;
  const b=.14+.86*dl;city.material.color.setRGB(b,b*(.85+.15*warm),b*(.75+.25*warm));
  streets.material.color.set('#6f7378').multiplyScalar(b);cityLights.material.opacity=night;
}

/* time of day */
let tod=13;const todBase={hemi:.5};
const C_NIGHT=new THREE.Color('#0a0f1c'),C_DUSK=new THREE.Color('#e8a77c'),C_SUNLO=new THREE.Color('#ff9a52'),C_SUNHI=new THREE.Color('#fff4e2');
const C_HEMI_D=new THREE.Color('#ffffff'),C_HEMI_N=new THREE.Color('#8fa0d4'),C_GR_D=new THREE.Color('#8a8378'),C_GR_N=new THREE.Color('#1a1d2b');
const C_FILL_D=new THREE.Color('#dfe8ff'),C_FILL_N=new THREE.Color('#6f86d0');
const tmpC=new THREE.Color(),sunDir=new THREE.Vector3();
function phaseName(h){return tr(h<5.8?'Night':h<8?'Sunrise':h<11?'Morning':h<14?'Midday':h<17.5?'Afternoon':h<19?'Sunset':h<20.5?'Dusk':'Night');}
function fmtTime(h){const m=Math.round(h*60),hh=Math.floor(m/60)%24,mm=m%60;return (hh<10?'0':'')+hh+':'+(mm<10?'0':'')+mm;}
function applyTod(){
  shadowsChanged();
  const h=tod,RISE=6.5,SET=18.5;
  const el=(h>RISE&&h<SET)?Math.sin((h-RISE)/(SET-RISE)*Math.PI):0;          // 0..1 sun height
  const dl=sstep(Math.min((h-5.8)/1.4,(19.6-h)/1.4));                       // 0 night .. 1 full day
  const az=(h-12.5)/6*1.15,e=Math.max(.04,el*.95);
  sunDir.set(-Math.sin(az)*Math.cos(e),Math.sin(e),Math.cos(az)*Math.cos(e));
  sun.position.copy(sun.target.position).addScaledVector(sunDir,16);
  sun.color.copy(C_SUNLO).lerp(C_SUNHI,clamp01(el*2.5));
  todBase.sun=(STYLES[current].sun+.1)*sstep(el*5);
  sun.visible=todBase.sun>.01;
  fill.intensity=.15*dl+.3*(1-dl);fill.color.copy(C_FILL_N).lerp(C_FILL_D,dl);
  todBase.hemi=.5*dl+.16*(1-dl);
  hemi.color.copy(C_HEMI_N).lerp(C_HEMI_D,dl);hemi.groundColor.copy(C_GR_N).lerp(C_GR_D,dl);
  tmpC.copy(C_DUSK).lerp(new THREE.Color(STYLES[current].bg),clamp01(el*3));
  scene.background=new THREE.Color().copy(C_NIGHT).lerp(tmpC,dl);
  const night=sstep((.7-dl)/.7);
  lights.night=night;lightRooms();
  todBase.dl=dl;if(realActive)envIntensity();
  paintView(dl,el,night);
  M.lamp.emissiveIntensity=.9+1.4*night;
  el$('todO').textContent=fmtTime(h)+' · '+phaseName(h);
  el$('todR').style.setProperty('--p',((h-5)/18*100).toFixed(1)+'%');   // the track is orange up to the thumb
  syncCeil();
}
function setTod(h){tod=h;el$('todR').value=h;applyTod();}
el$('todR').addEventListener('input',e=>{tod=parseFloat(e.target.value);applyTod();});
function syncCeil(){
  const p=camera.position;
  const inRoom=mode!=='orbit'&&p.y<H-.03&&p.x>-.1&&p.x<W+.1&&p.z>-.1&&p.z<D+.1;
  // the ceiling casts the sun's shadow, so the shadow map changes when it comes and goes
  if(ceilG.visible!==inRoom){ceilG.visible=viewG.visible=inRoom;shadowsChanged();gateMirrors(inRoom,true);}
  else if(inRoom)gateMirrors(true,false);
  const direct=todBase.sun*(inRoom&&realActive?1.9:1);if(sun.intensity!==direct)sun.intensity=direct;
  // the reflected room light adds to the hemisphere light, so turn the latter down
  const hi=todBase.hemi*(realActive?.5:inRoom?1.7:1);if(hemi.intensity!==hi)hemi.intensity=hi;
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
    let see=mTo.length()<MIR_FAR&&mTo.dot(mNor)>0;
    if(see){const hw=m.geometry.parameters.width*.45,hh=m.geometry.parameters.height*.45;see=false;
      for(const c of [[0,0],[-hw,-hh],[hw,-hh],[-hw,hh],[hw,hh]]){
        mPos.set(c[0],c[1],0).applyMatrix4(m.matrixWorld);mTo.subVectors(mPos,camera.position);const d=mTo.length();
        mRay.set(camera.position,mTo.divideScalar(d));mRay.far=Math.max(0,d-.05);
        if(!mRay.intersectObjects(solid).length){see=true;break;}}}
    if(m.visible!==see){m.visible=see;invalidate();}});
}

/* camera poses and flights */

function curPose(){const d=new THREE.Vector3();camera.getWorldDirection(d);return{x:camera.position.x,y:camera.position.y,z:camera.position.z,yaw:Math.atan2(d.x,d.z),pit:Math.asin(Math.max(-1,Math.min(1,d.y))),fov:camera.fov};}
function applyPose(p){
  camera.position.set(p.x,p.y,p.z);const cp=Math.cos(p.pit);
  camera.lookAt(p.x+Math.sin(p.yaw)*cp,p.y+Math.sin(p.pit),p.z+Math.cos(p.yaw)*cp);
  if(camera.fov!==p.fov){camera.fov=p.fov;camera.updateProjectionMatrix();}
}
function orbitPose(a){const ce=Math.cos(a.el);const px=a.t[0]+a.d*ce*Math.sin(a.az),py=a.t[1]+a.d*Math.sin(a.el),pz=a.t[2]+a.d*ce*Math.cos(a.az);
  const dx=a.t[0]-px,dy=a.t[1]-py,dz=a.t[2]-pz;return{x:px,y:py,z:pz,yaw:Math.atan2(dx,dz),pit:Math.atan2(dy,Math.hypot(dx,dz)),fov:40};}
let fly=null,lastNow=0,inside=false,savedFull=false,savedLab=true;
// dur is in seconds; with reduced motion the camera cuts straight to the end
function flyTo(to,dur,done){fly={from:curPose(),to:to,t0:performance.now(),dur:calm?1:Math.max(1,dur*1000),done:done};mode='fly';}
function prepInside(){if(inside)return;inside=true;savedFull=fullWalls;savedLab=labelG.visible;fullWalls=true;labelG.visible=false;buildWalls();bW.setAttribute('aria-pressed',true);bL.setAttribute('aria-pressed',false);setReal();}
function restoreOutside(){if(!inside)return;inside=false;fullWalls=savedFull;labelG.visible=savedLab;buildWalls();bW.setAttribute('aria-pressed',fullWalls);bL.setAttribute('aria-pressed',labelG.visible);camera.fov=40;camera.updateProjectionMatrix();setReal();}

/* walking */
const walk=Object.assign({},FLAT.start);const kd={w:0,a:0,s:0,d:0,l:0,r:0,run:0};const joy={x:0,y:0};
let colliders=[],colT=0;
// outer walls are hidden only to show the rooms from outside, so they still count
function isVis(o){for(;o;o=o.parent)if(!o.visible&&o.parent!==wallG)return false;return true;}
function buildColliders(){
  colliders=[];const b=new THREE.Box3();scene.updateMatrixWorld();
  scene.traverse(o=>{if(!o.isMesh||o.userData.proxy||o.userData.mirror)return;for(let p=o;p;p=p.parent)if(p===ceilG)return;if(!isVis(o))return;
    // anything you could bump into between ankle and chest height; rugs, skirting and wall cupboards stay out
    b.setFromObject(o);if(b.max.y<.1||b.min.y>1.3)return;if(b.max.x-b.min.x>W+.5||b.max.z-b.min.z>D+.75)return;
    // the sixth value marks a full-height wall piece, which unstick() will not move you through
    colliders.push([b.min.x,b.max.x,b.min.z,b.max.z,b.min.y,o.parent===wallG&&b.max.y-b.min.y>1.5?1:0]);});
  if(realActive)buildAO();
}
function blocked(x,z){const r=.2;if(x<.25||x>W-.25||z<.25||z>D-.25)return true;for(let i=0;i<colliders.length;i++){const c=colliders[i];if(x>c[0]-r&&x<c[1]+r&&z>c[2]-r&&z<c[3]+r)return true;}return false;}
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
function walkStep(dt){
  colT+=dt;if(colT>1){colT=0;buildColliders();}
  if(!seat.thing&&seat.k===0)unstick();
  walk.yaw+=(kd.l-kd.r)*1.8*dt;
  let f=kd.w-kd.s-joy.y,s=kd.d-kd.a+joy.x;const m=Math.hypot(f,s);if(m>1){f/=m;s/=m;}
  const v=(kd.run?2.6:1.5)*dt,sy=Math.sin(walk.yaw),cy=Math.cos(walk.yaw);
  const dx=(sy*f-cy*s)*v,dz=(cy*f+sy*s)*v;
  if((f||s)&&seat.thing)stand();
  const px=walk.x,pz=walk.z;
  if(!seat.thing&&seat.k===0){
    if(dx&&!blocked(walk.x+dx,walk.z))walk.x+=dx;
    if(dz&&!blocked(walk.x,walk.z+dz))walk.z+=dz;
  }
  playStep(dt,Math.hypot(walk.x-px,walk.z-pz));
  applyPose(eyePose());
  drawMini(walk.x,walk.z,walk.yaw);
}
const KM={KeyW:'w',ArrowUp:'w',KeyS:'s',ArrowDown:'s',KeyA:'a',KeyD:'d',ArrowLeft:'l',ArrowRight:'r'};
window.addEventListener('keydown',e=>{
  if(e.code==='Escape'&&uiMode!=='orbit'){if(document.pointerLockElement===canvas)document.exitPointerLock();else enterOrbit();return;}
  if(mode!=='walk')return;
  if(e.code==='KeyE'){if(!e.repeat)use();e.preventDefault();return;}
  const k=KM[e.code];if(!k)return;
  if(e.target&&e.target.tagName==='INPUT'&&e.code.indexOf('Arrow')===0)return;
  kd[k]=1;kd.run=e.shiftKey?1:0;e.preventDefault();});
window.addEventListener('keyup',e=>{const k=KM[e.code];if(k)kd[k]=0;kd.run=e.shiftKey?1:0;});
window.addEventListener('blur',()=>{for(const k in kd)kd[k]=0;joy.x=joy.y=0;});
(function(){const j=el$('joy'),knob=j.firstElementChild;let id=null;
  function set(e){const r=j.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;let dx=e.clientX-cx,dy=e.clientY-cy;const R=40,m=Math.hypot(dx,dy);if(m>R){dx*=R/m;dy*=R/m;}
    joy.x=dx/R;joy.y=dy/R;knob.style.transform='translate('+dx+'px,'+dy+'px)';}
  j.addEventListener('pointerdown',e=>{id=e.pointerId;j.setPointerCapture(id);set(e);});
  j.addEventListener('pointermove',e=>{if(e.pointerId===id)set(e);});
  ['pointerup','pointercancel'].forEach(n=>j.addEventListener(n,e=>{if(e.pointerId!==id)return;id=null;joy.x=joy.y=0;knob.style.transform='';}));})();

/* mini plan */
const mini=el$('mini'),mg=mini.getContext('2d');
const MINI=Math.min(18,140/Math.max(W,D));   // pixels per metre
mini.width=Math.ceil(W*MINI+16);mini.height=Math.ceil(D*MINI+16);
mini.style.width=mini.width+'px';mini.style.height=mini.height+'px';
document.documentElement.style.setProperty('--mini-h',mini.height+'px');   // a touch screen's use button sits above it
function drawMini(px,pz,yaw){
  const S=MINI,ox=8,oz=8;mg.clearRect(0,0,mini.width,mini.height);
  mg.fillStyle='rgba(15,26,43,.84)';mg.fillRect(0,0,mini.width,mini.height);
  mg.fillStyle='#2b3f5e';mg.fillRect(ox,oz,W*S,D*S);
  WALLS.forEach(w=>{if(!wallShown(w))return;
    const glass=w[6]==='glass',door=w[6]==='woodDark';if(!glass&&!door&&!(w[4]<.5&&w[5]>=H-.01))return;
    mg.fillStyle=glass?'#7fb4d8':door?'#c9a67a':'#e9eef6';
    const x=ox+Math.min(w[0],w[2])*S,z=oz+Math.min(w[1],w[3])*S,ww=Math.max(2,Math.abs(w[2]-w[0])*S),hh=Math.max(2,Math.abs(w[3]-w[1])*S);mg.fillRect(x,z,ww,hh);});
  const cx=ox+px*S,cz=oz+pz*S,sy=Math.sin(yaw),cy=Math.cos(yaw);
  mg.fillStyle='rgba(243,154,31,.35)';mg.beginPath();mg.moveTo(cx,cz);
  mg.lineTo(cx+(sy*Math.cos(.6)-cy*Math.sin(.6))*30,cz+(cy*Math.cos(.6)+sy*Math.sin(.6))*30);
  mg.lineTo(cx+(sy*Math.cos(.6)+cy*Math.sin(.6))*30,cz+(cy*Math.cos(.6)-sy*Math.sin(.6))*30);mg.closePath();mg.fill();
  mg.fillStyle='#f39a1f';mg.beginPath();mg.arc(cx,cz,4,0,Math.PI*2);mg.fill();
}

/* guided tour: the path of the walkthrough film, with a pause in every room */
const TK=FLAT.tour.keys.map(k=>{const dx=k[4]-k[1],dy=k[5]-k[2],dz=k[6]-k[3];return{t:k[0],v:[k[1],k[2],k[3],Math.atan2(dx,dz),Math.atan2(dy,Math.hypot(dx,dz))]};});
for(let i=1;i<TK.length;i++){let d=TK[i].v[3]-TK[i-1].v[3];while(d>Math.PI)d-=2*Math.PI;while(d<-Math.PI)d+=2*Math.PI;TK[i].v[3]=TK[i-1].v[3]+d;}
TK.forEach((k,i)=>{const a=TK[Math.max(0,i-1)],b=TK[Math.min(TK.length-1,i+1)],dt=b.t-a.t||1;k.m=k.v.map((_,j)=>(b.v[j]-a.v[j])/dt);});
const T_END=TK[TK.length-1].t;
function tourPose(f){f=Math.max(0,Math.min(T_END,f));let i=0;while(i<TK.length-2&&f>=TK[i+1].t)i++;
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
function pauseUI(){bPause.lastChild.textContent=tr(tourPaused?'Play':'Pause');bPause.classList.toggle('paused',tourPaused);}
// the room the tour is in is marked in the panel's list too; the tour's chapters are named as the list names its rooms
function markRoom(name){aside.querySelectorAll('.rooms li').forEach(li=>{const on=name!=null&&li.dataset.room===name;li.classList.toggle('now',on);
  if(on)li.setAttribute('aria-current','true');else li.removeAttribute('aria-current');});}
function setChapter(i){if(i===curCh)return;curCh=i;chP=-1;const c=CHAP[i];capName.textContent=c.name;capArea.textContent=c.area;capText.textContent=c.txt;
  capCount.textContent=(i+1)+'/'+CHAP.length;
  steps.forEach((b,j)=>{b.className=j<i?'done':j===i?'now':'';if(j===i)b.setAttribute('aria-current','step');else b.removeAttribute('aria-current');});
  chipsEl.style.setProperty('--p','0%');markRoom(c.name);}
function chapterAt(f){let i=0;CHAP.forEach((c,j)=>{if(f>=c.f)i=j;});return i;}
function tourStep(dt){
  if(!tourPaused)tourR+=dt;const f=realToFilm(tourR);
  if(f>=T_END-.01){enterOrbit();return;}
  applyPose(tourPose(f));setChapter(chapterAt(f));drawMini(camera.position.x,camera.position.z,tourPose(f).yaw);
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
el$('bSound').addEventListener('click',()=>{musicOn=!musicOn;el$('bSound').setAttribute('aria-pressed',musicOn);el$('bSound').querySelector('span').textContent=tr(musicOn?'Sound on':'Sound off');
  try{if(!AC)return;clearTimeout(idleTimer);
    if(musicOn){AC.resume();master.gain.setTargetAtTime(musicTimer?MUSIC:0,AC.currentTime,.3);sfx.gain.setTargetAtTime(1,AC.currentTime,.05);}
    else{master.gain.setTargetAtTime(0,AC.currentTime,.1);sfx.gain.setTargetAtTime(0,AC.currentTime,.01);
      // a suspended context freezes one-off sounds part way; end them so they do not play, out of date, on unmute
      // (60 ms after the 10 ms fade above, so they are already silent and do not click)
      shots.forEach(s=>{try{s.stop(AC.state==='running'?AC.currentTime+.06:0);}catch(e){}});shots.clear();idleTimer=setTimeout(()=>{if(!musicOn)AC.suspend();},500);}}catch(e){}});

/* mode switching */
const hintEl=el$('hint'),HINT_ORBIT=hintEl.textContent,coarse=window.matchMedia&&matchMedia('(pointer:coarse)').matches;
// the how-to line, one piece per clause: a clause that opens with keys (W A S D, E, Shift, Esc) shows them as key caps
function setHint(s){hintEl.textContent='';s.split(' · ').forEach((part,i)=>{const sp=document.createElement('span'),m=part.match(/^(Shift|Esc|[A-Z](?: [A-Z])*) (.+)$/);
  if(m){m[1].split(' ').forEach(k=>{const kb=document.createElement('kbd');kb.textContent=k;sp.appendChild(kb);});
    const t=document.createElement('span');t.className='m';t.textContent=m[2];sp.appendChild(t);}
  else{sp.textContent=part;if(i)sp.className='m';}
  hintEl.appendChild(sp);});}
function ui(){stage.dataset.mode=document.body.dataset.mode=uiMode;
  // the modes are one switch: the orange marker slides to the one in use
  el$('modes').style.setProperty('--i',['orbit','walk','tour'].indexOf(uiMode));
  el$('bDoll').setAttribute('aria-pressed',uiMode==='orbit');el$('bWalk').setAttribute('aria-pressed',uiMode==='walk');
  el$('bTour').setAttribute('aria-pressed',uiMode==='tour');
  setHint(uiMode==='walk'?tr(coarse?'Left stick to move · drag to look · tap the button to use':'Click or drag to look · W A S D move · E use · Shift run · Esc frees the mouse'):HINT_ORBIT);
  if(uiMode!=='tour')markRoom(null);
  layout();}
function hideWelcome(){el$('welcome').hidden=true;layout();}
function stopTour(){musicStop();curCh=-1;tourPaused=false;pauseUI();}
function enterOrbit(v){
  v=v||'over';leavePlay();stopTour();uiMode='orbit';ui();idleAudio();joy.x=joy.y=0;for(const k in kd)kd[k]=0;
  const a=VIEWS[v];flyTo(orbitPose(a),1.5,()=>{cam.az=a.az;cam.el=a.el;cam.d=a.d;cam.t.set(a.t[0],a.t[1],a.t[2]);tween=null;mode='orbit';restoreOutside();place();
    // back at full resolution after every walk or tour, so a slow moment in one does not soften the next
    prCap=PR_MAX;prClimb=null;   // and a fresh try at climbing
    if(pixelRatio<PR_MAX){pixelRatio=PR_MAX;slowFrames=fastFrames=0;renderer.setPixelRatio(pixelRatio);resize();}});
}
function enterWalk(){
  hideWelcome();if(uiMode==='walk'){enterOrbit();return;}
  const fromTour=uiMode==='tour'&&mode==='tour';stopTour();prepInside();uiMode='walk';ui();colT=0;
  if(fromTour){const p=curPose();walk.x=p.x;walk.z=p.z;walk.yaw=p.yaw;walk.pit=Math.max(-.5,p.pit);buildColliders();mode='walk';return;}
  Object.assign(walk,FLAT.start);
  flyTo({x:walk.x,y:1.55,z:walk.z,yaw:walk.yaw,pit:walk.pit,fov:72},1.3,()=>{buildColliders();mode='walk';});
}
function startTour(quick){
  hideWelcome();if(uiMode==='tour'&&!quick){enterOrbit();return;}
  leavePlay();resetPlay();prepInside();buildColliders();uiMode='tour';ui();tourR=0;tourPaused=false;curCh=-1;pauseUI();setChapter(0);musicStart();
  flyTo(tourPose(0),1.5,()=>{mode='tour';});
}
function stepMode(now){
  const dt=Math.min(.05,Math.max(0,(now-lastNow)/1000));lastNow=now;
  if(mode==='fly'){let u=Math.min(1,(performance.now()-fly.t0)/fly.dur);u=sstep(u);const a=fly.from,b=fly.to;
    let dy=b.yaw-a.yaw;while(dy>Math.PI)dy-=2*Math.PI;while(dy<-Math.PI)dy+=2*Math.PI;
    applyPose({x:a.x+(b.x-a.x)*u,y:a.y+(b.y-a.y)*u,z:a.z+(b.z-a.z)*u,yaw:a.yaw+dy*u,pit:a.pit+(b.pit-a.pit)*u,fov:a.fov+(b.fov-a.fov)*u});
    if(u>=1){const d=fly.done;fly=null;if(d)d();}}
  else if(mode==='walk')walkStep(dt);
  else if(mode==='tour')tourStep(dt);
}
el$('bDoll').addEventListener('click',()=>{hideWelcome();if(uiMode==='orbit')go('over');else enterOrbit();});
// a mode already in use stays as it is, as in any switch; the dollhouse's own button still brings its view back
el$('bWalk').addEventListener('click',()=>{if(uiMode!=='walk')enterWalk();});
el$('bTour').addEventListener('click',()=>{if(uiMode!=='tour')startTour();});
el$('wTour').addEventListener('click',()=>startTour());
el$('wWalk').addEventListener('click',enterWalk);
el$('wDoll').addEventListener('click',()=>{hideWelcome();go('over');});

/* realistic lighting: reflections from a lit room, filmic colour, soft contact shadows */
var realActive=false;let realOn=true,envRT=null,aoMesh=null,aoCtx=null,aoTex=null,aoSig='';
// and the photo look on top (photo.js): shading where surfaces meet, glow, a colour grade, a sharper picture when still
let photo=null,photoMore=false;
// the photo look in each view (see adapt): the level it settled at, the level it must not climb back to, having failed
// to hold there, and the last climb
let photoLevel={},photoFloor={in:0,out:0},photoClimbed=null,lastView='out';
todBase.dl=1;
const REAL={metal:{metalness:.9,roughness:.22},glass:{roughness:.03},counter:{roughness:.3},kTop:{roughness:.22},kSplash:{roughness:.2},floor:{roughness:.5},kBlack:{roughness:.38},black:{roughness:.3},white:{roughness:.45},kWhite:{roughness:.45}};
const ORIG={};Object.keys(REAL).forEach(k=>{ORIG[k]={};Object.keys(REAL[k]).forEach(p=>{ORIG[k][p]=M[k][p];});});
if(!LOWQ){M.floor.bumpMap=M.floor.map;M.floor.bumpScale=.12;}
function makeEnv(){
  const pm=new THREE.PMREMGenerator(renderer),es=new THREE.Scene();
  const c=document.createElement('canvas');c.width=8;c.height=256;const g=c.getContext('2d'),gr=g.createLinearGradient(0,0,0,256);
  gr.addColorStop(0,'#fff6e8');gr.addColorStop(.45,'#d7dce4');gr.addColorStop(.52,'#aeb4bd');gr.addColorStop(1,'#6b5238');g.fillStyle=gr;g.fillRect(0,0,8,256);
  const tex=new THREE.CanvasTexture(c);tex.encoding=THREE.sRGBEncoding;
  es.add(new THREE.Mesh(new THREE.SphereGeometry(50,32,16),new THREE.MeshBasicMaterial({map:tex,side:THREE.BackSide})));
  function panel(w,h,x,y,z,col,k){const m=new THREE.MeshBasicMaterial({color:new THREE.Color(col).multiplyScalar(k),side:THREE.DoubleSide});const p=new THREE.Mesh(new THREE.PlaneGeometry(w,h),m);p.position.set(x,y,z);p.lookAt(0,0,0);es.add(p);}
  panel(30,14,0,8,40,'#e8f1ff',5);panel(14,10,-35,6,-5,'#fff2dc',2.2);panel(25,25,0,45,0,'#fff0d8',2);
  envRT=pm.fromScene(es,.03);pm.dispose();
}
function eachMat(fn){const seen=new Set();scene.traverse(o=>{const m=o.material;if(!m)return;(Array.isArray(m)?m:[m]).forEach(x=>{if(!seen.has(x)){seen.add(x);fn(x);}});});}
function envIntensity(){const k=.4*(.1+.9*todBase.dl);eachMat(m=>{if(m.isMeshStandardMaterial)m.envMapIntensity=k;});}
function buildAO(){
  const PX=100,cw=Math.round((W+.4)*PX),ch=Math.round((D+.4)*PX);
  if(!aoMesh){const c=document.createElement('canvas');c.width=cw;c.height=ch;aoCtx=c.getContext('2d');aoTex=new THREE.CanvasTexture(c);
    aoMesh=new THREE.Mesh(new THREE.PlaneGeometry(W+.4,D+.4),new THREE.MeshBasicMaterial({map:aoTex,transparent:true,depthWrite:false,opacity:1}));
    aoMesh.rotation.x=-Math.PI/2;aoMesh.position.set(W/2,.004,D/2);aoMesh.renderOrder=1;aoMesh.visible=false;scene.add(aoMesh);}
  let sig=colliders.length+':';let sum=0;colliders.forEach(c=>{sum+=c[0]*3+c[1]*5+c[2]*7+c[3]*11;});sig+=Math.round(sum*50);
  if(sig===aoSig)return;aoSig=sig;
  const g=aoCtx;g.clearRect(0,0,cw,ch);g.save();g.fillStyle='#000';g.shadowOffsetX=3000;
  colliders.forEach(c=>{if(c[4]>.25)return;const w=c[1]-c[0],d=c[3]-c[2],wall=Math.min(w,d)<=.26&&Math.max(w,d)>.7;
    g.shadowColor='rgba(0,0,0,'+(wall?.5:.62)+')';g.shadowBlur=wall?26:14;g.fillRect((c[0]+.2)*PX-3000,(c[2]+.2)*PX,w*PX,d*PX);});
  g.restore();aoTex.needsUpdate=true;invalidate();
}
function setReal(){
  const on=realOn;if(on===realActive)return;realActive=on;
  if(on&&!envRT)makeEnv();
  scene.environment=on?envRT.texture:null;
  renderer.toneMapping=on?THREE.ACESFilmicToneMapping:THREE.NoToneMapping;renderer.toneMappingExposure=1.0;
  Object.keys(REAL).forEach(k=>Object.assign(M[k],on?REAL[k]:ORIG[k]));
  if(on){buildColliders();buildAO();envIntensity();}
  if(aoMesh)aoMesh.visible=on;
  if(on)makePhoto();
  else if(photo){photo.dispose();photo=null;photoMore=false;}
  eachMat(m=>{m.needsUpdate=true;});
  stage.dataset.real=on?'1':'0';syncCeil();invalidate();
}
// the photo look (photo.js), with the room labels kept out of it; if it cannot start, realistic lighting draws without it
function makePhoto(){if(photo||!window.PhotoLook||renderer.getContext().isContextLost())return;
  const ca=renderer.getContext().getContextAttributes();   // what the canvas got: a browser may refuse multisampling
  try{const p=window.PhotoLook(renderer,scene,camera,{lite:LOWQ,antialias:ca?!!ca.antialias:AA,overlay:labelG});photo=p.ok?p:null;}catch(e){photo=null;}
  photoLevel={};photoFloor={in:0,out:0};photoClimbed=null;}
el$('bReal').addEventListener('click',()=>{realOn=!realOn;el$('bReal').setAttribute('aria-pressed',realOn);el$('bReal').querySelector('span').textContent=tr(realOn?'Realistic lighting':'Basic lighting');setReal();stage.dataset.real=realOn?'1':'0';});
/* the panel: folded away on a computer, a sheet pulled up from the bottom on a phone */
const PHONE=window.matchMedia?matchMedia('(max-width:820px)'):{matches:false},rootStyle=document.documentElement.style;
const bHide=el$('bHide'),grab=el$('grab');
bHide.addEventListener('click',()=>{const slim=!document.body.classList.contains('slim');document.body.classList.toggle('slim',slim);bHide.setAttribute('aria-pressed',slim);});
// on a phone the time of day moves under the flat's name in the sheet; on a computer it sits under the modes
function layout(){
  const slot=el$('todSlot'),tod=el$('tod'),island=document.querySelector('.island'),want=PHONE.matches?slot:island;
  if(tod.parentNode!==want){const f=document.activeElement===el$('todR');want.appendChild(tod);if(f)el$('todR').focus();}
  if(!PHONE.matches&&document.body.classList.contains('open'))sheet(false);
  peek();}
// how much of the sheet shows: its handle and the flat's name (with the language switch beside it), and the time of day
// while in the dollhouse; under the welcome card only the name, so the card keeps its room
function peek(){
  if(!PHONE.matches){rootStyle.setProperty('--peek','0px');return;}
  const orbit=uiMode==='orbit'&&el$('welcome').hidden,last=orbit?el$('todSlot'):aside.querySelector('h1');
  rootStyle.setProperty('--peek',Math.ceil(last.offsetTop+last.offsetHeight+(orbit?4:16))+'px');}
// the open sheet covers the 3D, so the controls under it leave the tab order until it folds
function sheet(open){
  if(!PHONE.matches)open=false;
  document.body.classList.toggle('open',open);grab.setAttribute('aria-expanded',open);stage.inert=open;
  if(!open)aside.scrollTop=0;}
grab.addEventListener('click',()=>{if(dragged)return;sheet(!document.body.classList.contains('open'));});
el$('scrim').addEventListener('click',()=>sheet(false));
// tabbing into the folded sheet past its visible top opens it, so the focus is never out of sight
aside.addEventListener('focusin',e=>{if(PHONE.matches&&!document.body.classList.contains('open')&&!e.target.closest('.grab,.ptop,#todSlot'))sheet(true);});
// a tap on the folded sheet, anywhere but a link or a control, opens it
aside.addEventListener('click',e=>{if(dragged||!PHONE.matches||document.body.classList.contains('open')||e.target.closest('a,button,input'))return;sheet(true);});
// the sheet follows a finger: drag the handle (or, while folded, any of it) up to open and down to fold
let drag=null,dragged=false;
aside.addEventListener('pointerdown',e=>{
  if(!PHONE.matches)return;const open=document.body.classList.contains('open');
  if(open?!e.target.closest('.grab'):e.target.closest('a,input,button:not(.grab)'))return;
  dragged=false;drag={y:e.clientY,id:e.pointerId,open:open,h:aside.offsetHeight,p:parseFloat(rootStyle.getPropertyValue('--peek'))||0};});
addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag.id)return;const dy=e.clientY-drag.y;
  if(!dragged&&Math.abs(dy)<6)return;dragged=true;aside.style.transition='none';
  aside.style.transform='translateY('+Math.max(0,Math.min(drag.h-drag.p,(drag.open?0:drag.h-drag.p)+dy))+'px)';});
['pointerup','pointercancel'].forEach(n=>addEventListener(n,e=>{if(!drag||e.pointerId!==drag.id)return;const dy=e.clientY-drag.y,was=drag.open;drag=null;
  aside.style.transition=aside.style.transform='';
  if(dragged){sheet(was?dy<40:dy<-40);setTimeout(()=>{dragged=false;},0);}}));
addEventListener('keydown',e=>{if(e.code==='Escape'&&document.body.classList.contains('open')){sheet(false);grab.focus();e.stopImmediatePropagation();}},true);
// on a phone, things to try is a chip over the 3D that opens the sheet at the list
el$('tryChip').addEventListener('click',()=>{sheet(true);aside.scrollTop=el$('try').offsetTop-grab.offsetHeight-8;el$('try').querySelector('h2').focus({preventScroll:true});});
if(PHONE.addEventListener)PHONE.addEventListener('change',layout);else if(PHONE.addListener)PHONE.addListener(layout);
addEventListener('resize',peek);if(document.fonts&&document.fonts.ready)document.fonts.ready.then(peek);
todReady=true;setTod(13);ui();setReal();
// walking rebuilds the contact shadows every second; the dollhouse rebuilds them after a panel change.
// A panel change can show, hide, move or recolour anything, so the merged meshes and the shadow map are redone too.
// Only buttons change the flat; the view buttons, the labels toggle, the panel's own buttons (data-ui) and clicks on text change nothing that is merged.
document.querySelector('aside').addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.closest('#views,[data-ui]')||b===bL)return;
  if(realActive)buildColliders();bakeDirty=true;shadowsChanged();});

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
const goalEls={};
// the list is in the panel while walking; on a phone a chip over the 3D shows the count and opens it
GOALS.forEach(g=>{const li=document.createElement('li');li.innerHTML=ic('todo').replace('class="i"','class="i no"')+ic('check').replace('class="i" aria-hidden="true"','class="i yes" role="img" aria-label="✓"')+'<span></span>';
  li.lastChild.textContent=tr(g[1]);el$('try').querySelector('ul').appendChild(li);goalEls[g[0]]=li;});
function score(){const n=done.size+'/'+GOALS.length;el$('try').querySelector('.n').textContent=n;el$('tryChip').querySelector('b').textContent=n;
  el$('try').querySelector('.prog i').style.width=(done.size/GOALS.length*100)+'%';}
let toastTimer=0;
function toast(text){const t=el$('toast');t.textContent=text;t.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.classList.remove('show'),2600);}
function achieve(key){if(!key||done.has(key))return;done.add(key);goalEls[key].className='done';score();SOUND.done();
  if(done.size===GOALS.length)toast(tr('You have tried everything. Welcome home!'));}

/* everything usable, in one table. toggle: flips and eases between two states. once: does something. seat: sit or lie down. */
const THINGS=[];
const thing=(kind,o)=>{if(o.label){const say=o.label;o.label=function(on){return tr(say.call(this,on));};}
  return THINGS.push(Object.assign({kind:kind,on:false,t:0,when:()=>true},o));};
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
function seatAt(goal,label,anchors,pose,when){thing('seat',{goal:goal,when:when,at:()=>points(anchors),label:()=>label,pose:pose});}
flat.play({thing,points,water,slidingDoor,swingDoor,lightSwitches,drapes,faucet,kettleAt,seatAt,SOUND});

// standing or sitting: walk.x and walk.z stay where you stood, so getting up returns you there
const seat={thing:null,last:null,k:0};
function sit(t){seat.thing=seat.last=t;walk.yaw=t.pose.yaw;walk.pit=t.pose.pit;achieve(t.goal);SOUND.swish();}
function stand(){seat.thing=null;walk.pit=-.05;}
let bob=0;
function eyePose(){
  const k=sstep(seat.k),to=seat.last?seat.last.pose:walk,rise=calm?0:.022*Math.abs(Math.sin(bob));
  return{x:walk.x+((seat.last?to.x:walk.x)-walk.x)*k,y:1.55+rise+((seat.last?to.y:1.55)-1.55-rise)*k,z:walk.z+((seat.last?to.z:walk.z)-walk.z)*k,yaw:walk.yaw,pit:walk.pit,fov:72};
}

// the thing under the crosshair: close enough, near the middle of the view, and not behind a wall
const ray=new THREE.Raycaster(),look=new THREE.Vector3(),dir=new THREE.Vector3();ray.layers.enableAll();   // see the walls even when merged for drawing
function aimed(){
  if(mode!=='walk')return null;
  camera.getWorldDirection(look);
  const reach=seat.thing?3.6:1.9,solid=wallG.children.filter(c=>c.material!==M.glass);
  let best=null,bestScore=0;
  for(const t of THINGS){if(t===seat.thing||!t.when())continue;
    for(const p of t.at()){
      dir.subVectors(p,camera.position);const d=dir.length();if(d>reach)continue;dir.divideScalar(d);
      const aim=dir.dot(look),sc=aim-d*.02;if(aim<.94||sc<=bestScore)continue;
      ray.set(camera.position,dir);ray.far=Math.max(0,d-.08);if(ray.intersectObjects(solid).length)continue;
      best=t;bestScore=sc;}}
  return best;
}
function use(){
  if(mode!=='walk')return;const t=aimed();
  if(!t){if(seat.thing)stand();return;}
  if(t.kind==='seat'){sit(t);return;}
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
  const t=aimed(),button=el$('use'),text=t?t.label(t.on):seat.thing?tr('Stand up'):'';
  if(button.lastChild.textContent!==text)button.lastChild.textContent=text;
  button.classList.toggle('show',!!text);el$('aim').classList.toggle('hot',!!t);
}
// leaving walk mode: stand up, finish anything half-moved, stop what makes noise
function leavePlay(){
  seat.thing=seat.last=null;seat.k=0;shadowsChanged();
  THINGS.forEach(t=>{if(t.kind!=='toggle')return;if(t.flip&&t.on){t.on=false;t.flip(false);}t.t=t.on?1:0;t.apply(t.t);});
  kettle.left=0;steam.forEach(m=>{m.visible=false;});if(kettle.sound){kettle.sound.src.stop();kettle.sound=null;}
  if(document.pointerLockElement===canvas)document.exitPointerLock();
  if(realActive)buildColliders();   // doors and curtains were just snapped to their end state: redo the contact shadows
}
// the tour walks through the doorways, so it starts from an untouched flat
function resetPlay(){THINGS.forEach(t=>{if(t.kind==='toggle'){t.on=false;t.t=0;t.apply(0);}});lights.switched.fill(null);lightRooms();shadowsChanged();}
score();

// mouse look, as in a game: click to take the mouse, click again to use
canvas.addEventListener('pointerdown',e=>{
  if(mode!=='walk'||e.pointerType!=='mouse'||e.button!==0)return;
  if(document.pointerLockElement===canvas){use();return;}
  try{const r=canvas.requestPointerLock();if(r&&r.catch)r.catch(()=>{});}catch(err){}
});
document.addEventListener('mousemove',e=>{
  if(mode!=='walk'||document.pointerLockElement!==canvas)return;
  walk.yaw-=e.movementX*.0023;walk.pit=Math.max(-1.2,Math.min(1.2,walk.pit-e.movementY*.0023));
});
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
function rebake(){
  bakeDirty=false;
  proxies.forEach(p=>{scene.remove(p);p.geometry.dispose();});proxies.length=0;
  scene.updateMatrixWorld();
  const buckets=new Map();
  root.traverse(o=>{if(!bakeable(o))return;o.layers.set(0);
    // a wall piece's own visibility follows the camera every frame, so only its parents decide whether it is merged
    const wall=o.parent===wallG;
    if(!shownInScene(wall?wallG:o)||o.matrixWorld.determinant()<=0)return;   // hidden pieces wait for the next merge; mirrored ones are drawn as they are
    const k=(wall?'wall'+(o.userData.side||'')+':':'')+o.material.uuid+(o.castShadow?'+c':'')+(o.receiveShadow?'+r':'');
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
    m.userData.proxy=true;m.userData.side=list[0].parent===wallG?list[0].userData.side:undefined;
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
function frame(now){
  requestAnimationFrame(frame);
  // the gap after a frame that drew nothing is the screen's own pace: six gaps in a row that agree (within 10%) set it;
  // otherwise it is quick to learn a shorter one and slow to believe a longer one
  if(idleTick&&lastTick&&now-lastTick<100){const g=now-lastTick;vsyncN++;idleGaps.push(g);if(idleGaps.length>6)idleGaps.shift();
    const s=idleGaps.slice().sort((a,b)=>a-b),med=s[3];
    if(s.length===6&&s[5]-s[0]<med*.2)vsync=med;else vsync+=(g-vsync)*(g<vsync?.3:.03);}
  lastTick=now;idleTick=true;
  // the dollhouse at rest draws nothing; walking, the tour, camera flights and tweens draw every frame
  if(!tween&&mode==='orbit'&&!needsRender&&!wantFrame&&!bakeDirty&&!photoMore){lastFrame=0;return;}
  idleTick=false;
  const asked=needsRender||bakeDirty;needsRender=wantFrame=false;
  if(tween){let u=Math.min(1,(now-tween.t0)/700);u=u*u*(3-2*u);const f=tween.from,a=tween.to;
    cam.az=f.az+tween.daz*u;cam.el=f.el+(a.el-f.el)*u;cam.d=f.d+(a.d-f.d)*u;
    cam.t.set(f.t.x+(a.t[0]-f.t.x)*u,f.t.y+(a.t[1]-f.t.y)*u,f.t.z+(a.t[2]-f.t.z)*u);if(u>=1)tween=null;}
  if(mode==='orbit')place();else stepMode(now);
  syncCeil();
  // hide outer walls that stand between the camera and the rooms; hidden walls cast no shadow, so a change redraws the shadow map
  if(bakeDirty){if(BAKE)rebake();else bakeDirty=false;}
  const p=camera.position,hideN=fullWalls&&p.z<0,hideS=fullWalls&&p.z>D,hideW=fullWalls&&p.x<0,hideE=fullWalls&&p.x>W;
  const shows=s=>!s||!((s==='N'&&hideN)||(s==='S'&&hideS)||(s==='W'&&hideW)||(s==='E'&&hideE));
  const mask=(hideN?1:0)|(hideS?2:0)|(hideW?4:0)|(hideE?8:0);
  if(mask!==wallMask){wallMask=mask;shadowsChanged();proxies.forEach(m=>{if(m.userData.side)m.visible=shows(m.userData.side);});}
  dressG.visible=!hideS;dressE.visible=!hideE;
  wallG.children.forEach(w=>{w.visible=shows(w.userData.side);});
  let shade=false;if(shadowsDirty){renderer.shadowMap.needsUpdate=true;shadowsDirty=false;shade=true;}
  adapt(now);
  if(!photo){photoMore=false;renderer.render(scene,camera);return;}
  // the photo look averages still frames, so it is told about anything that changes the picture other than the camera
  photo.glow=inside;
  photoMore=photo.render(asked||needsRender||shade||!!tween||mode==='fly'||kettle.left>0);
  if(photo.drew!==1)lastFrame=0;   // only moving frames count: one that drew nothing, or refined the still picture, says nothing about speed
  idleTick=photo.drew===0;
}
requestAnimationFrame(frame);
// flat changes made from outside the panel (tests, the console) also redo the merge
const api={};Object.keys(flat.api).forEach(k=>{const f=flat.api[k];api[k]=function(){const r=f.apply(flat.api,arguments);bakeDirty=true;shadowsChanged();return r;};});
window.__apt={use,aimed,done,seat,THINGS,go,setStyle,cam,VIEWS,setReal,get real(){return realActive;},get photo(){return photo;},get mode(){return mode;},setTod,enterWalk,startTour,enterOrbit,tourSeek,walk,kd,scene,camera,get colliders(){return colliders;},buildColliders,renderer,
  get proxies(){return proxies;},rebake,get pixelRatio(){return pixelRatio;},
  invalidate,shadowsChanged};   // scripts that change cam, THINGS or the scene directly ask for a frame (and a shadow redraw) with these
Object.assign(window.__apt,api);
})();
