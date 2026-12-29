/* What stands in the flat. A design is plain data, so it can be undone, saved, compared and shared:
     {v:1, look:'original', palette:'mono', paint:null or '#hex', items:[{id,type,x,z,ry,s,color,y,opt,photo}]}
   type is a key of window.PIECES (see pieces/kit.js), or 'n:<key>' for a piece the flat brings itself (native() in its file).
   x,z is the middle of the piece in metres, ry its turn in degrees (0 faces south), s its scale, y the middle of a wall piece,
   color its own colour instead of the palette's, opt the version of a native piece, photo an uploaded picture.
   A flat's looks are in FLATS.<key>.looks: [{key,name,palette,paint,items:[[type,x,z,ry,{s,color,y,opt}],...]}], the first one being
   the flat as it comes. Everything here is reached through Bair.design. */
(function(){
'use strict';
const B=window.Bair;if(!B)return;
const {FLAT,FLATKEY,tr,store,W,D,H,LIVE,M,root,overG,kit,natives,places,hook,lin}=B,P=window.PIECES,T=window.THREE,LOOKS=FLAT.looks,RAD=Math.PI/180;
const round=(v,n)=>{const k=Math.pow(10,n==null?2:n);return Math.round(v*k)/k;},turn=a=>((Math.round(a)%360)+360)%360,clone=o=>JSON.parse(JSON.stringify(o));
const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);

/* ---------- definitions ---------- */
const isNative=t=>t.slice(0,2)==='n:';
const known=t=>typeof t==='string'&&(isNative(t)?own(natives,t.slice(2)):own(P,t));
// what a piece is: its name, size and how it stands. A native piece with several versions takes the size of the one in use
const shapes=new Map();   // the frame round a visitor's own picture
function photoDef(id){const a=photos[id]&&photos[id].a||1,had=shapes.get(id);if(had&&had.a===a)return had.d;const p=P.artPhoto,q=Math.max(.3,Math.min(3.4,a)),edge=.16;let w=p.w-edge,h=w/q;if(h>p.h-edge){h=p.h-edge;w=h*q;}
  const d=Object.assign({},p,{w:round(w+edge),h:round(h+edge)});shapes.set(id,{a,d});return d;}
function defOf(it){if(!isNative(it.type))return it.photo?photoDef(it.photo):P[it.type];const n=natives[it.type.slice(2)];if(!n.options)return n;
  const o=n.options.find(q=>q.key===it.opt)||n.options[0];return Object.assign({},n,o,{key:n.key,name:n.name,version:o});}
const sizeOf=it=>{const d=defOf(it),s=it.s||1;return[d.w*s,d.d*s,d.h*s];};
const onWall=d=>d.on==='wall',stands=d=>d.on==='floor'||d.on==='rug';
// a point given in the piece's own coordinates, as [x,y,z] in the flat
function world(it,q){const d=defOf(it),s=it.s||1,a=it.ry*RAD,c=Math.cos(a),n=Math.sin(a),x=q[0]*s,z=q[2]*s,y0=onWall(d)?it.y:d.on==='ceiling'?H:0;return[it.x+x*c+z*n,y0+q[1]*s,it.z-x*n+z*c];}
// the room it belongs to: for a wall piece, the room it looks into
function roomOf(it){const d=defOf(it),o=onWall(d)?.2:0;return B.placeAt(it.x+Math.sin(it.ry*RAD)*o,it.z+Math.cos(it.ry*RAD)*o).key;}
let serial=1;const newId=()=>'p'+(serial++);
const item=(type,x,z,ry,o)=>{const it=Object.assign({id:newId(),type,x,z,ry:turn(ry||0),s:1,color:null},o);const d=defOf(it);if(onWall(d)&&it.y==null)it.y=d.raise||1.5;
  if(d.at&&x==null){it.x=d.at[0];it.z=d.at[1];}return it;};
function fromLook(k){const l=LOOKS.find(q=>q.key===k)||LOOKS[0];return{v:1,look:l.key,palette:l.palette||'mono',paint:l.paint||null,items:l.items.filter(q=>known(q[0])).map(q=>item(q[0],q[1],q[2],q[3],q[4]))};}
// the design without the ids, to tell whether a look has been changed
const bare=d=>JSON.stringify([d.palette,d.paint,d.items.map(i=>[i.type,round(i.x),round(i.z),i.ry,i.s||1,i.color||0,i.y==null?0:round(i.y),i.opt||0,i.photo||0].join()).sort()]);

/* ---------- pieces in the scene ---------- */
const held=new Map();   // id -> {it,g,inner,sig,nat}
const protos=new Map();  // one of each piece is built; the rest are copies that share its shapes
let photos={};           // uploaded pictures: id -> data URL
const photoTex=new Map();
function photoOf(id){if(!id||!photos[id])return null;let p=photoTex.get(id);if(p)return p;
  const img=new Image(),t=new T.Texture(img);t.encoding=T.sRGBEncoding;p={texture:t,aspect:photos[id].a||1};img.onload=()=>{t.needsUpdate=true;B.invalidate();};img.src=photos[id].u;photoTex.set(id,p);return p;}
const sigOf=it=>it.type+'|'+(it.color||'')+'|'+(it.photo||'');
function build(type,color,photo){const key=type+'|'+(color||'')+'|'+(photo||'');const p=protos.get(key);if(p){p.traverse(o=>{if(o.material)B.kit.fresh(o.material);});return p.clone();}
  const g=kit.make(P[type],color||null,photoOf(photo));let reflects=false;g.traverse(o=>{if(o.userData.mirror)reflects=true;});
  if(reflects)return g;protos.set(key,g);return g.clone();}
/* The pieces of the other looks are made ready one by one while nobody touches anything, or the first visit to a look would hold
   the picture up for a second. Phones leave it out, to save memory. */
function warm(){if(B.LOWQ||window.BAIR_TOUR)return;let last=performance.now();['pointerdown','pointermove','wheel','keydown','touchstart'].forEach(n=>addEventListener(n,()=>{last=performance.now();},{passive:true,capture:true}));
  const list=new Map();LOOKS.forEach(l=>l.items.forEach(i=>{const c=(i[4]&&i[4].color)||'',key=i[0]+'|'+c+'|';if(!isNative(i[0])&&known(i[0])&&!protos.has(key))list.set(key,[i[0],c]);}));
  const todo=[...list.values()],step=()=>{if(!todo.length)return B.makePerson();if(document.hidden||performance.now()-last<900||B.view==='tour')return setTimeout(step,350);
    const [k,c]=todo.shift();try{const g=build(k,c);B.ready(g);if(B.dropMirrors)B.dropMirrors(g);}catch(e){console.warn('Could not prepare '+k,e);}setTimeout(step,45);};
  setTimeout(step,2500);}
// the flat's own pieces are built once, with it; here each gets a holder that can be moved and turned
Object.keys(natives).forEach(k=>{const n=natives[k],g=new T.Group(),inner=new T.Group();n.parts.forEach(p=>inner.add(p));g.add(inner);g.visible=false;root.add(g);n.g=g;n.inner=inner;n.here=false;});
function tintNative(n,color){const slot=M[n.tint];if(!slot)return;if(!color&&!n.own)return;
  if(color){n.own=n.own||slot.clone();n.own.color.copy(lin(color));if(!n.ownSeen){n.ownSeen=true;if(B.patch)B.patch(n.own);}}
  n.inner.traverse(o=>{if(!o.isMesh)return;if(o.material===slot&&color){o.material=n.own;}else if(o.material===n.own&&!color)o.material=slot;});}
// a colour of its own that nothing wears any more: its copy gives its memory back
function forget(sig){const p=protos.get(sig);if(!p||!sig.split('|')[1]||[...held.values()].some(h=>h.sig===sig))return;protos.delete(sig);p.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material)kit.drop(o.material);});}
function put(it){let h=held.get(it.id);const d=defOf(it),nat=isNative(it.type)?natives[it.type.slice(2)]:null;
  if(h&&(nat?h.nat!==nat:h.nat||h.sig!==sigOf(it))){remove(h);if(!h.nat)forget(h.sig);h=null;}
  if(!h){if(nat)h={g:nat.g,inner:nat.inner,nat};
    else{const g=new T.Group(),inner=build(it.type,it.color,it.photo);g.add(inner);g.userData.boxed=true;root.add(g);h={g,inner};}
    held.set(it.id,h);h.g.userData.item=it.id;h.g.visible=true;}
  h.it=it;h.sig=sigOf(it);
  if(nat){nat.here=true;nat.item=it;tintNative(nat,it.color);if(nat.options&&nat.now!==(it.opt||nat.options[0].key)){nat.now=it.opt||nat.options[0].key;nat.set(nat.now);}h.inner.position.set(-d.at[0],0,-d.at[1]);nat.turn=it.ry*RAD;}
  pose(h);return h;}
function pose(h){const it=h.it,d=defOf(it);
  h.g.position.set(it.x,h.nat?0:d.on==='rug'?.002+Math.min(h.n||0,20)*.0012:onWall(d)?it.y:d.on==='ceiling'?H:0,it.z);h.g.rotation.y=it.ry*RAD;h.g.scale.setScalar(it.s||1);
  h.g.userData.room=roomOf(it);h.g.userData.lamp=d.cat==='lighting';h.side=d.on==='wall'||d.on==='fixed'?sideOf(it):null;h.g.userData.side=h.side;}
/* where a piece gives light in the evening: its own `light`, or the middle of the shade that glows on it. Small ones, on a
   nightstand or a desk, light less of the room */
const bulbs=new Map();
function bulbOf(it){if(isNative(it.type))return null;const d=P[it.type];if(d.light)return{at:d.light,k:1};if(bulbs.has(it.type))return bulbs.get(it.type);
  let b=null;const g=held.get(it.id).inner,box=new T.Box3(),one=new T.Box3(),keep=g.parent;if(keep)keep.remove(g);g.updateMatrixWorld(true);
  g.traverse(o=>{if(o.isMesh&&o.material===kit.glow){one.setFromObject(o);const s=one.getSize(new T.Vector3());if(Math.max(s.x,s.y,s.z)>.05)box.union(one);}});if(keep)keep.add(g);
  if(!box.isEmpty()){const c=box.getCenter(new T.Vector3());b={at:[c.x,c.y,c.z],k:.5};}bulbs.set(it.type,b);return b;}
// asked for in the middle of a change too, when some pieces are not there yet; the change ends with asking again
hook.lamps=()=>cur.items.map(it=>{const b=held.has(it.id)&&bulbOf(it);if(!b)return null;const p=world(it,b.at);return{x:p[0],y:p[1],z:p[2],k:b.k};}).filter(Boolean);
// the outer wall a piece hangs on: it goes out of the way together with that wall
function sideOf(it){return it.x<.2?'W':it.x>W-.2?'E':it.z>D-.2?'S':outerNorth(it)?'N':null;}
function outerNorth(it){if(Math.cos(it.ry*RAD)<.9)return false;return B.walls().some(w=>w[7]==='N'&&it.x>w[0]&&it.x<w[2]&&Math.abs(it.z-w[3])<.08);}
function remove(h){if(h.nat){h.nat.here=false;h.nat.item=null;h.g.visible=false;}else{root.remove(h.g);B.dropMirrors(h.g);}LIVE.delete(h.g);held.delete(h.g.userData.item);}
Object.keys(natives).forEach(k=>{const n=natives[k];n.map=q=>{if(!n.item)return q;const at=defOf(n.item).at;return world(n.item,[q[0]-at[0],q[1],q[2]-at[1]]);};});
hook.sides=shows=>held.forEach(h=>{if(h.side)h.g.visible=!!shows(h.side);});
// what blocks the way: each piece's footprint, or the parts of it that are solid
const rects=it=>{const d=defOf(it),s=it.s||1,l=d.solid||[[-d.w/2,-d.d/2,d.w/2,d.d/2]];return l.map(r=>r.map(v=>v*s));};
hook.boxes=()=>{const out=[];held.forEach(h=>{const d=defOf(h.it);if(h.nat||d.on!=='floor')return;const r=rects(h.it);if(r.length)out.push({x:h.it.x,z:h.it.z,c:Math.cos(h.it.ry*RAD),s:Math.sin(h.it.ry*RAD),rects:r,h:d.h*(h.it.s||1),id:h.it.id});});return out;};

/* ---------- seats and screens ---------- */
const SIT={sofas:['sofa','Sit on the sofa'],beds:['bed','Lie on the bed'],dining:[null,'Sit at the table'],desks:[null,'Sit at the desk']};
// rugs lie on one another in the order they were laid
function stack(){let n=0;cur.items.forEach(it=>{const h=held.get(it.id);if(h&&!h.nat&&defOf(it).on==='rug'){h.n=n++;pose(h);}});}
function seats(){const list=[];held.forEach(h=>{const d=defOf(h.it),q=d.seat;if(h.nat||!q)return;const w=SIT[d.cat]||[null,'Sit down'],e=world(h.it,q.eye),at=q.at.map(p=>{const v=world(h.it,p);return B.V(v[0],v[1],v[2]);});
    list.push({kind:'seat',piece:h.it.id,goal:w[0],when:()=>true,at:()=>at,label:()=>tr(w[1]),pose:{x:e[0],y:e[1],z:e[2],yaw:h.it.ry*RAD+(q.yaw||0),pit:q.pit==null?-.06:q.pit}});});
  B.seats(list);}
B.screenAt(()=>{const out=[];held.forEach(h=>{const d=defOf(h.it);if(h.nat||!d.screen)return;const p=world(h.it,Array.isArray(d.screen)?d.screen:[0,d.h*.7,d.d/2]);out.push(B.V(p[0],p[1],p[2]));});return out;});

/* ---------- the design in use ---------- */
let cur=fromLook(LOOKS[0].key),last='',past=[],next=[],sel=null,editing=false,trying=false;   // trying: a look is only being drawn for a picture
const bares={};const bareOf=k=>bares[k]||(bares[k]=bare(fromLook(k)));
const touched=()=>bare(cur)!==bareOf(cur.look);
function apply(){const ids=new Set(cur.items.map(i=>i.id));[...held.values()].forEach(h=>{if(!ids.has(h.g.userData.item))remove(h);});
  // the palette first, so that new pieces are made in its colours at once
  if(B.palette.key!==cur.palette||B.paint!==cur.paint)B.setPalette(cur.palette,cur.paint);
  // a native piece must let go of its old place before it takes a new one
  cur.items.forEach(it=>put(it));stack();
  if(sel&&!ids.has(sel))select(null);
  if(sel)LIVE.add(held.get(sel).g);
  if(!trying)seats();   // nobody has to stand up because a picture of another look is made
  marks();B.changed();B.relight();}
const KEY='bair.design.'+FLATKEY,VKEY='bair.versions.'+FLATKEY,PKEY='bair.photos.'+FLATKEY;
// each look keeps its own changes: leaving a look puts them here, and coming back to it brings them with it
let drafts={};
let saveTimer=0,linked=false,aside=null,told=false;   // linked: the address decides what is shown; aside: the visitor's own design of that same look
const write=(k,v)=>{try{localStorage.setItem(k,v);return true;}catch(e){return false;}};
function save(){if(window.BAIR_DESIGN)return;clearTimeout(saveTimer);saveTimer=setTimeout(keep,250);}
// a change made just before the page is left is kept too
addEventListener('pagehide',()=>{if(saveTimer){clearTimeout(saveTimer);keep();}});
function keep(){saveTimer=0;
  const all=()=>{if(aside){if(!write(VKEY,JSON.stringify([{id:Date.now().toString(36),name:tr('Before the link'),at:Date.now(),design:aside,thumb:''}].concat(versions()))))return false;aside=null;}
    return write(KEY,JSON.stringify({now:touched()?cur:{look:cur.look},drafts}));};
  if(!all()&&!(keepPhotos(null,true)&&all())){if(!told)B.toast(tr('This browser has no room left, so changes are not kept. Export the layout to keep it.'));told=true;return;}
  told=false;if(linked){linked=false;try{const u=new URL(location.href);u.hash='';u.searchParams.delete('look');history.replaceState(null,'',u.href);}catch(e){}}}
let joinTag='',joinAt=0;
function commit(tag){const s=JSON.stringify(cur);if(s===last)return;const n=performance.now();if(!(tag&&tag===joinTag&&n-joinAt<600)){past.push(last);if(past.length>80)past.shift();}joinTag=tag||'';joinAt=n;next=[];last=s;save();B.emit('design');}
function go(s){joinTag='';cur=JSON.parse(s);last=s;apply();if(cur.items.some(i=>i.photo))keepPhotos();save();B.emit('design');}
function undo(){if(!past.length)return;next.push(last);go(past.pop());}
function redo(){if(!next.length)return;past.push(last);go(next.pop());}

/* ---------- where things may stand ---------- */
const half=(it,ry)=>{const s=sizeOf(it),a=(ry==null?it.ry:ry)*RAD,c=Math.abs(Math.cos(a)),n=Math.abs(Math.sin(a));return[c*s[0]/2+n*s[1]/2,n*s[0]/2+c*s[1]/2];};
const inside=(r,x,z)=>x>=r[0]&&x<=r[2]&&z>=r[1]&&z<=r[3];
function rectAt(x,z,room){let best=null,bd=1e9;places.forEach(p=>{if(room&&p.key!==room)return;p.rects.forEach(r=>{const dx=Math.max(r[0]-x,0,x-r[2]),dz=Math.max(r[1]-z,0,z-r[3]),q=dx*dx+dz*dz;if(q<bd){bd=q;best=r;}});});return best;}
// keep a floor piece inside its room; close to a wall it settles against it
function settle(it,room,snap){const r=rectAt(it.x,it.z,room),e=half(it),fit=(v,a,b,h)=>{if(b-a<=2*h)return(a+b)/2;const lo=a+h,hi=b-h;v=Math.max(lo,Math.min(hi,v));if(snap){if(v-lo<.07)v=lo;else if(hi-v<.07)v=hi;}return v;};
  it.x=round(fit(it.x,r[0],r[2],e[0]),3);it.z=round(fit(it.z,r[1],r[3],e[1]),3);return it;}
// the free faces of the walls a piece w wide and h high can hang on with its middle at height y
function faces(y,w,h){const out=[];B.walls().forEach(q=>{if(q[6]!=='wall'||q[4]>y-h/2+.01||q[5]<y+h/2-.01)return;
    [[1,0,q[2],q[1],q[3]],[-1,0,q[0],q[1],q[3]],[0,1,q[3],q[0],q[2]],[0,-1,q[1],q[0],q[2]]].forEach(f=>{if(f[4]-f[3]>=w)out.push({nx:f[0],nz:f[1],at:f[2],a:f[3],b:f[4]});});});return out;}
function hang(f,t,w){t=Math.max(f.a+w/2,Math.min(f.b-w/2,t));return f.nx?{x:f.at+f.nx*.002,z:t,ry:f.nx>0?90:270}:{x:t,z:f.at+f.nz*.002,ry:f.nz>0?0:180};}
// is that stretch of wall inside a room, with no other wall standing in it?
function faceFree(p,f,y,w){const ox=p.x+f.nx*.05,oz=p.z+f.nz*.05,tx=f.nx?0:1,tz=f.nx?1:0;if(!places.some(q=>q.rects.some(r=>inside(r,p.x+f.nx*.1,p.z+f.nz*.1))))return false;
  if(B.walls().some(q=>q[4]<y&&q[5]>y&&[-1,1].some(k=>inside([q[0]+.001,q[1]+.001,q[2]-.001,q[3]-.001],ox+tx*k*(w/2-.01),oz+tz*k*(w/2-.01)))))return false;
  const hit=B.rayWalls(ox-tx*(w/2-.01),y,oz-tz*(w/2-.01),tx,0,tz,w-.02);return !hit;}
function nearestWall(it,x,z,test){const s=sizeOf(it);it.y=Math.max(s[2]/2+.04,Math.min(H-s[2]/2-.04,it.y));let best=null,bd=1e9;
  faces(it.y,s[0],s[2]).forEach(f=>{const p=hang(f,f.nx?z:x,s[0]),q=Math.hypot(p.x-x,p.z-z);if(q>=bd||!faceFree(p,f,it.y,s[0])||(test&&!test(p,f)))return;bd=q;best=p;});return best;}
// two footprints, each {x,z,hx,hz,c,s}: do they overlap?
const obb=(it,grow)=>{const s=sizeOf(it),a=it.ry*RAD;return{x:it.x,z:it.z,hx:s[0]/2+(grow||0),hz:s[1]/2+(grow||0),c:Math.cos(a),s:Math.sin(a)};};
function overlap(a,b){const dx=b.x-a.x,dz=b.z-a.z;for(const [ux,uz] of [[a.c,-a.s],[a.s,a.c],[b.c,-b.s],[b.s,b.c]]){
    const r=q=>q.hx*Math.abs(q.c*ux-q.s*uz)+q.hz*Math.abs(q.s*ux+q.c*uz);if(Math.abs(dx*ux+dz*uz)>r(a)+r(b)-.005)return false;}return true;}
function clashes(it,skip){const a=obb(it);
  for(const h of held.values()){const d=defOf(h.it);if(h.it.id===it.id||h.it.id===skip||d.on!=='floor')continue;if(overlap(a,obb(h.it)))return true;}
  const [ex,ez]=half(it);return B.colliders.some(c=>it.x-ex<c[1]-.01&&it.x+ex>c[0]+.01&&it.z-ez<c[3]-.01&&it.z+ez>c[2]+.01);}
const AGAINST=/^(sofas|beds|bedside|storage|desks|tv)$/;   // these like their back to a wall
const path=FLAT.tour.keys.map(k=>[k[1],k[3]]);              // the way through the flat, which is best left open
// a good free place for a new piece in a room, near (x,z)
function findSpot(it,room,x,z){const d=defOf(it),pl=places.find(p=>p.key===room)||places[0];let best=null,bs=1e9;
  if(onWall(d)){const others=cur.items.filter(o=>onWall(defOf(o))),ray=new T.Raycaster();ray.layers.enableAll();
    const cand=[];const s=sizeOf(it);faces(it.y,s[0],s[2]).forEach(f=>{for(let t=f.a+s[0]/2;t<=f.b-s[0]/2+.001;t+=.12){const p=hang(f,t,s[0]);if(pl.rects.some(r=>inside(r,p.x+f.nx*.12,p.z+f.nz*.12)))cand.push([Math.hypot(p.x-x,p.z-z),p,f]);}});
    cand.sort((a,b)=>a[0]-b[0]);
    for(const [,p,f] of cand){if(!faceFree(p,f,it.y,s[0]))continue;
      if(others.some(o=>{const q=sizeOf(o);return Math.hypot(o.x-p.x,o.z-p.z)<(q[0]+s[0])/2+.06&&Math.abs(o.y-it.y)<(q[2]+s[2])/2+.04&&o.ry===p.ry;}))continue;
      // nothing tall in front of it: a wardrobe, a cupboard, a curtain
      let clear=true;for(const u of [-.4,0,.4]){ray.set(new T.Vector3(p.x+f.nx*.7+(f.nx?0:u*s[0]),it.y,p.z+f.nz*.7+(f.nx?u*s[0]:0)),new T.Vector3(-f.nx,0,-f.nz));ray.far=.66;if(ray.intersectObject(root,true).some(h=>h.object.visible&&!h.object.userData.proxy)){clear=false;break;}}
      if(clear){Object.assign(it,p);return true;}}
    const p=nearestWall(it,x,z);if(p)Object.assign(it,p);return false;}
  const flat=!stands(d)||d.on==='rug',try1=(px,pz,ry,cost)=>{const t=Object.assign({},it,{x:px,z:pz,ry});settle(t,room);if(Math.hypot(t.x-px,t.z-pz)>.03||cost>=bs)return;if(!flat&&clashes(t))return;
    // leave the way through free, if it can be
    if(!flat){const o=obb(t,.22);for(const q of path)if(overlap(o,{x:q[0],z:q[1],hx:.01,hz:.01,c:1,s:0}))cost+=.6;}
    if(cost<bs){bs=cost;best=t;}};
  pl.rects.forEach(r=>{
    if(AGAINST.test(d.cat)){[[0,r[1],0],[180,r[3],0],[90,r[0],1],[270,r[2],1]].forEach(([ry,at,side])=>{const e=half(it,ry),lo=side?r[1]+e[1]:r[0]+e[0],hi=side?r[3]-e[1]:r[2]-e[0];
        for(let t=lo;t<=hi+.001;t+=.12){const px=side?at+(ry===90?e[0]:-e[0]):t,pz=side?t:at+(ry===0?e[1]:-e[1]);try1(px,pz,ry,Math.hypot(px-x,pz-z));}});}
    for(let px=r[0]+.1;px<r[2];px+=.15)for(let pz=r[1]+.1;pz<r[3];pz+=.15)try1(px,pz,it.ry,Math.hypot(px-x,pz-z)+(AGAINST.test(d.cat)?2:0));});
  if(best){it.x=best.x;it.z=best.z;it.ry=best.ry;return true;}
  it.x=x;it.z=z;settle(it,room);return false;}
// the spot a new piece is wanted at: in front of you, when you stand in that room, or else its middle
function aim(room){const p=places.find(q=>q.key===room)||places[0],r=p.rects[0],w=B.walk;if(B.mode==='walk'&&B.place&&B.place.key===p.key){const x=w.x+Math.sin(w.yaw)*1.9,z=w.z+Math.cos(w.yaw)*1.9;if(p.rects.some(q=>inside(q,x,z)))return[x,z];}return[(r[0]+r[2])/2,(r[1]+r[3])/2];}

/* ---------- changes ---------- */
const find=id=>cur.items.find(i=>i.id===id)||null;
function add(type,room,o){if(!known(type))return null;const d=isNative(type)?natives[type.slice(2)]:P[type],a=aim(room);let it;
  if(isNative(type)){if(natives[type.slice(2)].here)return null;it=item(type,null,null,0,o);}   // the flat's own piece goes back to its own place
  else{it=item(type,a[0],a[1],faceYou(a),o);const free=findSpot(it,room,a[0],a[1]);if(!free&&d.on!=='rug'&&d.on!=='ceiling')B.toast(tr('No free spot, so it stands in the way. Drag it where you want it.'));}
  cur.items.push(it);put(it);done();return it;}
function faceYou(a){const w=B.walk;return turn(Math.round(Math.atan2(w.x-a[0],w.z-a[1])/RAD/90)*90);}
function done(tag){stack();seats();marks();B.changed();B.relight();commit(tag);}
function drop(id){const it=find(id);if(!it||it.id===undefined)return;if(sel===id)select(null);cur.items.splice(cur.items.indexOf(it),1);remove(held.get(id));done();}
// change some of a piece's values. quiet: a drag or a slider still moving; commit() comes when it ends
function update(id,patch,quiet,tag){const it=find(id);if(!it)return;const was=defOf(it),wasType=it.type,s0=it.s||1;Object.assign(it,patch);
  if(it.ry!=null)it.ry=quiet?((it.ry%360)+360)%360:turn(it.ry);
  if(patch.type&&patch.type!==wasType){delete it.opt;delete it.photo;it.color=null;const d=defOf(it);
    if(isNative(wasType)){it.ry=turn(it.ry+(natives[wasType.slice(2)].face||0));}
    if(isNative(it.type)){it.x=d.at[0];it.z=d.at[1];it.ry=0;it.s=1;}
    if(onWall(d)){if(it.y==null)it.y=d.raise||1.5;const p=nearestWall(it,it.x,it.z);if(p)Object.assign(it,p);}else{delete it.y;if(stands(d)&&!isNative(it.type)){
      // a wider or deeper piece keeps its back where the old one had it
      const back=(was.d-d.d)/2*(it.s||1);if(AGAINST.test(d.cat)&&!isNative(wasType)){it.x-=Math.sin(it.ry*RAD)*back;it.z-=Math.cos(it.ry*RAD)*back;}settle(it,roomOf(it));}}}
  if(patch.opt){const d=defOf(it);if(d.version&&d.version.at&&!patch.x){it.x=d.at[0];it.z=d.at[1];it.ry=0;}}
  if(patch.s||patch.ry!=null){const d=defOf(it);if(onWall(d)){if(patch.s){const p=nearestWall(it,it.x,it.z);if(p&&Math.hypot(p.x-it.x,p.z-it.z)<1)Object.assign(it,p);}}else if(d.on!=='fixed'){if(patch.s&&AGAINST.test(d.cat)){const k=(it.s-s0)*d.d/2;it.x+=Math.sin(it.ry*RAD)*k;it.z+=Math.cos(it.ry*RAD)*k;}settle(it,roomOf(it));}}
  put(it);if(sel===id)LIVE.add(held.get(id).g);
  if(quiet){marks();if(sel===id)B.shadowsChanged();else B.changed();B.emit('moved',it);}else done(tag||(Object.keys(patch).join()==='ry'?'turn '+id:''));}
// a step to the side, as seen: right and down are the page's own in the plan, yours when you stand in the room
function nudge(id,right,down){const it=find(id);if(!it)return;const d=defOf(it),k=.05;
  if(onWall(d)){const a=it.ry*RAD,s=sizeOf(it);const t={x:it.x+Math.cos(a)*right*k,z:it.z-Math.sin(a)*right*k,y:Math.max(s[2]/2+.04,Math.min(H-s[2]/2-.04,it.y-down*k))};const p=nearestWall(Object.assign({},it,t),t.x,t.z);if(p&&p.ry===it.ry)Object.assign(it,p,{y:t.y});update(id,{},false,'move '+id);return;}
  if(d.on==='fixed')return;
  const yaw=B.mode==='orbit'?B.cam.az+Math.PI:Math.round(B.walk.yaw/(Math.PI/2))*Math.PI/2,sy=Math.sin(yaw),cy=Math.cos(yaw);
  it.x+=(-cy*right-sy*down)*k;it.z+=(sy*right-cy*down)*k;settle(it,roomOf(it));update(id,{},false,'move '+id);}
function duplicate(id){const it=find(id);if(!it||isNative(it.type))return null;const c=Object.assign(clone(it),{id:newId()}),room=roomOf(it),free=findSpot(c,room,it.x,it.z),wall=onWall(defOf(it)),far=q=>Math.hypot(q.x-it.x,q.z-it.z)>.2;
  // no other place for it: a step aside, or it would lie unseen on the first one
  if(!far(c))for(const [a,b] of [[1,1],[-1,1],[1,-1],[-1,-1]]){const q=Object.assign({},c,{x:it.x+a*.3,z:it.z+b*.3});if(wall){const p=nearestWall(q,q.x,q.z);if(p)Object.assign(q,p);}else settle(q,room);if(far(q)){Object.assign(c,q);break;}}
  if(!free)B.toast(tr('No free spot, so it stands in the way. Drag it where you want it.'));cur.items.push(c);put(c);done();return c;}
function clearRoom(room){return takeOut(i=>(!room||roomOf(i)===room)&&defOf(i).on!=='fixed'||(room&&roomOf(i)===room));}
function takeOut(test){const go=cur.items.filter(test);go.forEach(i=>{cur.items.splice(cur.items.indexOf(i),1);remove(held.get(i.id));});if(sel&&!find(sel))select(null);done();return go.length;}
// a whole look, or only one room of it
function applyLook(k,room,fresh){if(!room){if(fresh)delete drafts[k];else if(k===cur.look)return;else{if(touched())drafts[cur.look]=clone(cur);else delete drafts[cur.look];}cur=drafts[k]?clone(drafts[k]):fromLook(k);}else{const l=fromLook(k);cur.items=cur.items.filter(i=>roomOf(i)!==room);const have=new Set(cur.items.map(i=>i.type));
    const from=window.PALETTES.find(p=>p.key===l.palette);
    l.items.filter(i=>roomOf(i)===room&&!(isNative(i.type)&&have.has(i.type))).forEach(i=>{
      // the flat keeps its own palette, so the pieces bring theirs
      const r=!isNative(i.type)&&P[i.type].tint;if(r&&!i.color&&l.palette!==cur.palette&&HEX.test(from&&from[r]))i.color=from[r];cur.items.push(i);});}
  select(null);apply();commit();}
function setColours(p,paint){if(p)cur.palette=p;if(paint!==undefined)cur.paint=paint;B.setPalette(cur.palette,cur.paint);commit();}

/* ---------- choosing and dragging ---------- */
let mk=null;const markMat=new T.MeshBasicMaterial({color:lin('#f39a1f'),depthTest:false,transparent:true,opacity:.95,toneMapped:false,side:T.DoubleSide}),fillMat=new T.MeshBasicMaterial({color:lin('#f39a1f'),depthTest:false,transparent:true,opacity:.07,toneMapped:false,side:T.DoubleSide});
// an outline round the chosen piece, with a notch on the side it faces
function marks(){if(mk){overG.remove(mk);mk.traverse(o=>{if(o.geometry)o.geometry.dispose();});mk=null;}const it=sel&&find(sel);if(!it||!editing){B.invalidate();return;}
  const d=defOf(it),[w,dd,h]=sizeOf(it),wall=onWall(d)||(d.on==='fixed'&&d.cat==='art'),a=(wall?(isNative(it.type)?dd:w):w)+.07,b=(wall?h:dd)+.07,t=.016,ring=kit.rounded(a,b,.05);ring.holes.push(kit.rounded(a-2*t,b-2*t,.035));
  mk=new T.Group();mk.add(new T.Mesh(new T.ShapeGeometry(ring,6),markMat),new T.Mesh(new T.ShapeGeometry(kit.rounded(a,b,.05),6),fillMat));
  if(!wall&&d.on!=='rug'&&!isNative(it.type)){const s=new T.Shape();s.moveTo(-.055,-b/2-.03);s.lineTo(.055,-b/2-.03);s.lineTo(0,-b/2-.1);mk.add(new T.Mesh(new T.ShapeGeometry(s),markMat));}
  const g=new T.Group();if(wall){g.position.set(it.x,it.y||1.5,it.z);if(isNative(it.type))mk.rotation.y=Math.PI/2;}else{g.position.set(it.x,d.on==='ceiling'?H-.01:.02,it.z);mk.rotation.x=-Math.PI/2;}
  g.rotation.y=it.ry*RAD;g.add(mk);overG.add(g);mk=g;B.invalidate();}
function select(id){if(id===sel)return;if(sel){const h=held.get(sel);if(h)LIVE.delete(h.g);}
  sel=id&&find(id)?id:null;if(sel)LIVE.add(held.get(sel).g);marks();B.changed();B.emit('select',sel);}
function setEditing(v){if(editing===!!v)return;editing=!!v;if(!editing)select(null);marks();}
let drag=null;
hook.grab=e=>{if(!editing||!sel)return false;const it=find(sel),d=defOf(it);if(!it||d.on==='fixed')return false;
  const h=B.pick(e),y=d.on==='ceiling'?H:0,p=onWall(d)?null:B.onPlane(e,y);let mine=h&&h.item===sel;
  if(!mine&&p){const o=obb(it,.04),dx=p.x-it.x,dz=p.z-it.z;mine=Math.abs(dx*o.c-dz*o.s)<o.hx&&Math.abs(dx*o.s+dz*o.c)<o.hz&&(!h||h.floor||!h.item);}
  if(!mine)return false;drag={id:sel,was:clone(it),dx:p?it.x-p.x:0,dz:p?it.z-p.z:0,dy:onWall(d)&&h?it.y-h.point.y:0,moved:false};return true;};
hook.drag=e=>{const it=drag&&find(drag.id);if(!it)return;const d=defOf(it);
  if(onWall(d)){const r=B.rayAt(e).ray;
    if(B.mode==='orbit'){const p=B.onPlane(e,it.y);if(!p)return;const q=nearestWall(it,p.x,p.z);if(q)Object.assign(it,q);}
    else{const o=r.origin,v=r.direction,h=B.rayWalls(o.x,o.y,o.z,v.x,v.y,v.z,12);if(!h||h.mat!=='wall'||h.ny)return;const s=sizeOf(it);it.y=round(Math.max(s[2]/2+.04,Math.min(H-s[2]/2-.04,o.y+v.y*h.t+drag.dy)),3);
      const q=nearestWall(it,o.x+v.x*h.t,o.z+v.z*h.t,(p,f)=>f.nx===h.nx&&f.nz===h.nz);if(q)Object.assign(it,q);}
  }else{const p=B.onPlane(e,d.on==='ceiling'?H:0);if(!p)return;let x=p.x+drag.dx,z=p.z+drag.dz,room=null;
    if(B.mode!=='orbit'){// not through a wall, and not to the horizon
      const c=B.camera.position,l=Math.hypot(x-c.x,z-c.z);if(l>7){x=c.x+(x-c.x)*7/l;z=c.z+(z-c.z)*7/l;}
      const w=B.rayWalls(c.x,1,c.z,(x-c.x)/l,0,(z-c.z)/l,Math.min(l,7));if(w&&w.mat!=='glass')room=roomOf(it);}
    it.x=x;it.z=z;settle(it,room,true);}
  drag.moved=true;pose(held.get(it.id));marks();B.shadowsChanged();B.emit('moved',it);};
hook.drop=cancel=>{const g=drag;drag=null;if(!g)return;const it=find(g.id);if(!it||!g.moved)return;if(cancel){Object.assign(it,g.was);put(it);}
  it.x=round(it.x,3);it.z=round(it.z,3);done();};
hook.click=e=>{if(!editing)return false;const h=B.pick(e);if(h&&h.item){select(h.item);return true;}if(sel){select(null);return true;}return false;};
hook.tap=(h,e)=>{const it=find(h.item);if(!it)return false;if(defOf(it).on==='rug'&&B.mode==='walk'){h.walk=true;return false;}B.emit('tap',it,e);return true;};
let hoverT=0,hoverE=null;
hook.hover=e=>{hoverE=e;if(hoverT)return;hoverT=setTimeout(()=>{hoverT=0;const q=hoverE;if(!q||B.mode==='fly'){B.canvas.style.cursor='';return;}
    const h=B.pick(q);B.canvas.style.cursor=h&&h.item&&(editing||defOf(find(h.item)||{type:'n:'}).on!=='rug')?(editing&&h.item===sel?'move':'pointer'):'';},70);};
hook.busy=()=>editing;
hook.plain=()=>cur.look!==LOOKS[0].key||touched();

/* ---------- pictures of the pieces, for the buttons ---------- */
const TL=[.5,.95,.9];   // light from all round, from the side, and the exposure
const TW=232,TH=176,thumbs=new Map(),queue=[];let thumbScene=null,thumbCam,thumbRT,thumbBase,thumbTimer=0;
function thumbKey(type,color,photo){return type+'|'+(color||'')+'|'+(photo||'')+'|'+B.palette.key;}
function thumb(type,color,photo,cb){const k=thumbKey(type,color,photo),t=thumbs.get(k);if(t){cb(t);return;}queue.push({k,type,color,photo,cb});if(!thumbTimer)thumbTimer=setTimeout(work,30);}
function work(){thumbTimer=0;const t0=performance.now();while(queue.length&&performance.now()-t0<14){const q=queue.shift();if(q.cb.alive&&!q.cb.alive())continue;let u=thumbs.get(q.k);if(!u){try{u=draw(q);}catch(e){console.warn('No picture of '+q.type,e);u='';}thumbs.set(q.k,u);}q.cb(u);}
  if(queue.length)thumbTimer=setTimeout(work,16);}
function draw(q){const R=B.renderer;
  if(!thumbScene){thumbScene=new T.Scene();thumbScene.add(new T.HemisphereLight(0xffffff,0xd8cbb8,TL[0]));const s=new T.DirectionalLight(0xfff3e2,TL[1]);s.position.set(-2,4,3.2);thumbScene.add(s);
    thumbCam=new T.PerspectiveCamera(24,TW/TH,.1,60);thumbCam.layers.enableAll();thumbRT=new T.WebGLRenderTarget(TW*2,TH*2);thumbRT.texture.encoding=T.sRGBEncoding;
    const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d'),r=g.createRadialGradient(64,64,8,64,64,64);r.addColorStop(0,'rgba(70,55,40,.42)');r.addColorStop(.6,'rgba(70,55,40,.16)');r.addColorStop(1,'rgba(70,55,40,0)');g.fillStyle=r;g.fillRect(0,0,128,128);
    thumbBase=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:new T.CanvasTexture(c),transparent:true,depthWrite:false,toneMapped:false}));thumbBase.rotation.x=-Math.PI/2;thumbScene.add(thumbBase);}
  const nat=isNative(q.type)?natives[q.type.slice(2)]:null,d=nat||P[q.type];let g,home=null;
  if(nat){g=nat.inner;home=g.parent;}else{B.plainMirror=true;try{g=d.cat==='mirrors'?kit.make(d,q.color||null,photoOf(q.photo)):build(q.type,q.color,q.photo);}finally{B.plainMirror=false;}}
  const holder=new T.Group();holder.add(g);thumbScene.add(holder);if(nat)holder.rotation.y=-(nat.face||0)*RAD;
  const seen=[];if(nat)g.traverse(o=>{if(o.userData.mirror&&o.visible){seen.push(o);o.visible=false;}});
  const box=new T.Box3();holder.updateMatrixWorld(true);holder.traverse(o=>{if(!o.isMesh)return;let v=true;for(let p=o;p&&p!==holder;p=p.parent)if(!p.visible)v=false;if(v)box.expandByObject(o);});if(box.isEmpty())box.set(new T.Vector3(-.2,0,-.2),new T.Vector3(.2,.4,.2));
  const mid=box.getCenter(new T.Vector3()),size=box.getSize(new T.Vector3()),flat=d.on==='rug',wall=onWall(d)||d.cat==='art',az=wall?.28:.62,el=flat?.95:wall?.06:d.on==='ceiling'?-.1:.3;
  thumbBase.visible=!wall&&!flat&&d.on!=='ceiling';thumbBase.position.set(mid.x,box.min.y+.002,mid.z);thumbBase.scale.set(size.x*1.35+.12,size.z*1.45+.12,1);
  // step back until every corner is in the picture
  const dir=new T.Vector3(Math.cos(el)*Math.sin(az),Math.sin(el),Math.cos(el)*Math.cos(az)),right=new T.Vector3(Math.cos(az),0,-Math.sin(az)),up=new T.Vector3().crossVectors(dir,right),ty=Math.tan(12*RAD)*.86,tx=ty*TW/TH,v=new T.Vector3();let dist=.3;
  for(let i=0;i<8;i++){v.set(i&1?box.max.x:box.min.x,i&2?box.max.y:box.min.y,i&4?box.max.z:box.min.z).sub(mid);const k=v.dot(dir);dist=Math.max(dist,k+Math.abs(v.dot(right))/tx,k+Math.abs(v.dot(up))/ty);}
  thumbCam.position.copy(mid).addScaledVector(dir,dist);thumbCam.lookAt(mid);thumbScene.environment=B.scene.environment;
  const cc=R.getClearColor(new T.Color()),ca=R.getClearAlpha(),rt=R.getRenderTarget(),ex=R.toneMappingExposure,px=new Uint8Array(TW*TH*16);if(B.bare)B.bare(true);
  R.toneMappingExposure=TL[2];R.setRenderTarget(thumbRT);R.setClearColor(0,0);R.clear();R.render(thumbScene,thumbCam);R.readRenderTargetPixels(thumbRT,0,0,TW*2,TH*2,px);R.setRenderTarget(rt);R.setClearColor(cc,ca);R.toneMappingExposure=ex;if(B.bare)B.bare(false);
  thumbScene.remove(holder);if(nat){home.add(g);seen.forEach(o=>{o.visible=true;});}
  const c=document.createElement('canvas'),o=document.createElement('canvas');c.width=TW*2;c.height=TH*2;o.width=TW;o.height=TH;const cg=c.getContext('2d'),im=cg.createImageData(TW*2,TH*2),row=TW*8;
  for(let y=0;y<TH*2;y++)im.data.set(px.subarray((TH*2-1-y)*row,(TH*2-y)*row),y*row);cg.putImageData(im,0,0);const og=o.getContext('2d');og.imageSmoothingQuality='high';og.drawImage(c,0,0,TW,TH);B.invalidate();return o.toDataURL('image/webp',.86);}

/* ---------- pictures of whole looks ---------- */
// draws the flat in another look (null: as it is now) without changing the design, and gives the picture back
function picture(k,w,h,pose,fine){if(k==null)return pose?B.shotFrom(pose,w,h,fine):B.shot(w,h,fine);
  const keep=cur,wasSel=sel;select(null);trying=true;let c;try{cur=k.items?clean(k)||keep:fromLook(k);apply();c=pose?B.shotFrom(pose,w,h,fine):B.shot(w,h,fine);}finally{cur=keep;trying=false;apply();if(wasSel)select(wasSel);}return c;}

/* ---------- saving, sharing, opening ---------- */
const HEX=/^#[0-9a-f]{6}$/i,hex=v=>typeof v==='string'&&HEX.test(v)?v:null,num=(v,a,b,o)=>typeof v==='number'&&isFinite(v)?Math.max(a,Math.min(b,v)):o;
// anything that comes from outside is checked value by value; pieces that are not known are left out
function clean(o){if(!o||typeof o!=='object'||!Array.isArray(o.items))return null;let lost=0;const used=new Set(),items=[];
  o.items.slice(0,250).forEach(i=>{if(!i||!known(i.type)||(isNative(i.type)&&used.has(i.type))){lost++;return;}used.add(i.type);
    const t=item(i.type,num(i.x,-1,W+1,W/2),num(i.z,-1,D+1.5,D/2),num(i.ry,-3600,3600,0),{s:num(i.s,.6,1.5,1),color:hex(i.color)});const d=defOf(t);
    if(onWall(d))t.y=num(i.y,.1,H-.1,d.raise||1.5);if(d.opts||natives[i.type.slice(2)]&&natives[i.type.slice(2)].options){const op=natives[i.type.slice(2)].options;if(op.some(q=>q.key===i.opt))t.opt=i.opt;}
    if(typeof i.photo==='string'){if(own(photos,i.photo))t.photo=i.photo;else{lost++;return;}}items.push(t);});
  const d={v:1,look:LOOKS.some(l=>l.key===o.look)?o.look:LOOKS[0].key,palette:window.PALETTES.some(p=>p.key===o.palette)?o.palette:'mono',paint:hex(o.paint),items};
  Object.defineProperty(d,'lost',{value:lost});return d;}
function open(o){const d=clean(o);if(!d)return null;
  // the layout you are in keeps its changes, and those of the layout that is opened stay one undo away
  if(d.look!==cur.look){if(touched())drafts[cur.look]=clone(cur);else delete drafts[cur.look];if(drafts[d.look]){cur=clone(drafts[d.look]);commit();}}
  cur=d;select(null);apply();commit();return d;}
// a link carries the design itself, after the #: nothing is stored anywhere
const b64=s=>btoa(unescape(encodeURIComponent(s))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,''),unb64=s=>decodeURIComponent(escape(atob(s.replace(/-/g,'+').replace(/_/g,'/'))));
function pack(d){return b64(JSON.stringify([1,d.look,d.palette,d.paint||0,d.items.filter(i=>!i.photo).map(i=>[i.type,round(i.x),round(i.z),i.ry,i.s===1?0:round(i.s||1),i.color||0,i.y==null?0:round(i.y),i.opt||0])]));}
function unpack(s){try{const a=JSON.parse(unb64(s));if(a[0]!==1)return null;return clean({look:a[1],palette:a[2],paint:a[3],items:a[4].map(q=>({type:q[0],x:q[1],z:q[2],ry:q[3],s:q[4]||1,color:q[5],y:q[6]||undefined,opt:q[7]||undefined}))});}catch(e){return null;}}
function link(){const u=new URL(location.href);u.searchParams.set('flat',FLATKEY);u.searchParams.set('lang',B.ASKED);u.searchParams.delete('look');u.hash=touched()?'d='+pack(cur):'';if(!touched())u.searchParams.set('look',cur.look);return u.href;}
const read=k=>{try{return JSON.parse(store(k)||'null');}catch(e){return null;}};
function versions(){const v=read(VKEY);return Array.isArray(v)?v.filter(x=>x&&x.design):[];}
function keepPhotos(id,tidy){const p=read(PKEY),all=Object.assign({},p&&typeof p==='object'?p:{},photos);if(!tidy&&write(PKEY,JSON.stringify(all)))return true;
  // no room: only pictures that a design or a version uses are kept; the others stay in memory, for undo
  const used=[JSON.stringify([cur,drafts,aside]),store(KEY),store(VKEY)].join();Object.keys(all).forEach(k=>{if(k!==id&&!used.includes('"photo":"'+k+'"'))delete all[k];});return write(PKEY,JSON.stringify(all));}
function saveVersion(name){const c=B.shot(320,200,4),list=versions(),v={id:Date.now().toString(36),name:String(name||'').slice(0,60),at:Date.now(),design:cur,thumb:c.toDataURL('image/jpeg',.72)};list.unshift(v);
  try{localStorage.setItem(VKEY,JSON.stringify(list));return v;}catch(e){return null;}}
function dropVersion(id){store(VKEY,JSON.stringify(versions().filter(v=>v.id!==id)));}
function renameVersion(id,name){store(VKEY,JSON.stringify(versions().map(v=>v.id===id?Object.assign(v,{name:String(name).slice(0,60)}):v)));}
// an uploaded picture, made small enough to keep
function addPhoto(file){return new Promise((ok,no)=>{if(!file||!/^image\//.test(file.type))return no(new Error('type'));const u=URL.createObjectURL(file),img=new Image();img.onerror=()=>{URL.revokeObjectURL(u);no(new Error('read'));};
  img.onload=()=>{URL.revokeObjectURL(u);const k=Math.min(1,1000/Math.max(img.width,img.height)),c=document.createElement('canvas');c.width=Math.max(1,Math.round(img.width*k));c.height=Math.max(1,Math.round(img.height*k));const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.drawImage(img,0,0,c.width,c.height);
    const id='u'+Date.now().toString(36);photos[id]={u:c.toDataURL('image/jpeg',.85),a:c.width/c.height};const kept=keepPhotos(id);ok({id,kept});};img.src=u;});}
function exportJSON(){const used={};cur.items.forEach(i=>{if(i.photo&&photos[i.photo])used[i.photo]=photos[i.photo];});return JSON.stringify({bair:1,flat:FLATKEY,design:cur,photos:used},null,1);}
function importJSON(text){let o;try{o=JSON.parse(text);}catch(e){return{error:'read'};}if(!o||!o.design)return{error:'read'};if(o.flat&&o.flat!==FLATKEY)return{error:'flat',flat:o.flat};
  if(o.photos&&typeof o.photos==='object')Object.keys(o.photos).slice(0,40).forEach(k=>{const p=o.photos[k];if(/^u[a-z0-9]+$/.test(k)&&p&&typeof p.u==='string'&&/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(p.u))photos[k]={u:p.u,a:num(p.a,.1,10,1)};});
  const d=open(o.design);if(!d)return{error:'read'};return{lost:d.lost,kept:!d.items.some(i=>i.photo)||keepPhotos()};}

/* ---------- start ---------- */
photos=window.BAIR_PHOTOS||(()=>{const p=read(PKEY);return p&&typeof p==='object'?p:{};})();
let lost=0;
// a link that was cut short on its way, or that took a full stop with it
const linkOf=()=>{const h=location.hash.match(/^#d=([\w-]+)[^\w-]*$/);return h&&unpack(h[1]);};let broken=false;
(()=>{const shared=linkOf(),ask=B.QS.get('look'),mine=window.BAIR_DESIGN||null;
  if(mine){cur=clean(mine)||cur;return;}
  broken=!shared&&location.hash.slice(0,3)==='#d=';
  const s=read(KEY)||{},n=s.now&&(s.now.items?clean(s.now):LOOKS.some(l=>l.key===s.now.look)?fromLook(s.now.look):null);
  if(n&&s.drafts)LOOKS.forEach(l=>{const q=own(s.drafts,l.key)&&clean(s.drafts[l.key]);if(q)drafts[l.key]=q;});
  if(shared){cur=shared;lost=shared.lost;}else if(ask&&LOOKS.some(l=>l.key===ask))cur=fromLook(ask);else{if(n)cur=n;return;}
  // what the visitor had here stays: as the changes of its look, or as a saved version when the link shows that same look
  linked=true;if(n){if(bare(n)!==bareOf(n.look))drafts[n.look]=n;else delete drafts[n.look];}if(drafts[cur.look]){aside=drafts[cur.look];delete drafts[cur.look];}})();
// another link pasted into the same tab changes only the part after the #, and the page is not loaded again
if(!window.BAIR_DESIGN)addEventListener('hashchange',()=>{const d=linkOf();if(!d){if(location.hash.slice(0,3)==='#d=')B.toast(tr('That link is not complete. Ask for it again.'));return;}linked=true;open(d);if(d.lost)B.toast(tr('{n} pieces in that link were not recognised and were left out.',{n:d.lost}));});
last=JSON.stringify(cur);apply();B.buildColliders();B.ready({traverse:f=>root.traverseVisible(f)});warm();

B.design={get now(){return cur;},LOOKS,PIECES:P,find,defOf,sizeOf,roomOf,isNative,natives,
  items:room=>cur.items.filter(i=>!room||roomOf(i)===room),name:it=>tr(defOf(it).name),
  // what can be added in a category: the flat's own pieces that were taken away, then the catalogue
  catalogue(cat){return Object.keys(natives).filter(k=>natives[k].cat===cat&&!natives[k].here).map(k=>'n:'+k).concat(Object.keys(P).filter(k=>P[k].cat===cat&&!P[k].photoOnly));},
  add,drop,takeOut,update,commit,nudge,duplicate,clearRoom,applyLook,setColours,undo,redo,get canUndo(){return past.length>0;},get canRedo(){return next.length>0;},
  reset(){applyLook(cur.look,null,true);},get touched(){return touched();},changedLook(k){return k===cur.look?touched():!!drafts[k];},
  select,get selected(){return sel;},setEditing,get editing(){return editing;},get dragging(){return !!drag;},
  thumb,picture,fromLook,versions,saveVersion,dropVersion,renameVersion,open,link,addPhoto,exportJSON,importJSON,get photos(){return photos;},get lost(){return lost;},get broken(){return broken;},
  clashes,findSpot,held,settle,world,bare};
})();
