/* The tape measure: click two points and read the distance between them. studio.js opens and closes it.
   A point lands on the nearest edge or corner of what was clicked, and a line that is almost level, upright or square to the
   walls is made exactly so: people want the gap between two walls, not a line a little askew. Lengths are in metres.
   In the flat plan only the distance across the floor counts, because heights cannot be seen there. */
window.Tape=function(B,opt){
'use strict';
const T=window.THREE,t=B.tr,hook=B.hook,cam=B.camera,H=B.H,AX=['x','y','z'],V=(x,y,z)=>new T.Vector3(x,y,z),$=id=>document.getElementById(id);
const layer=$('tape'),lines=[...layer.querySelectorAll('line')],pins=[...layer.querySelectorAll('.pin')],tag=layer.querySelector('output'),bar=$('tapeBar'),say=bar.querySelector('p'),clear=$('tapeClear');
let on=false,ends=[],ghost=null,finger=opt.coarse;   // ghost: where the mouse points now
const flat=()=>B.view==='plan'&&B.plan==='2d';

/* ---------- finding the point ---------- */
let walls=[];
const wallAt=(x,y,z)=>walls.find(w=>x>w[0]&&x<w[2]&&z>w[1]&&z<w[3]&&y>w[4]&&y<w[5]),solid=(x,y,z)=>y<0||y>H||!!wallAt(x,y,z);
// the surface under a place on the page: {p: the point, n: the way the surface faces, on: the mesh, if it is not a wall, the floor or the ceiling}
function surface(e){
  const ray=B.rayAt(e).ray,o=ray.origin,d=ray.direction,h=B.pick(e);let r=null;
  if(h){const n=h.face?h.face.normal.clone().transformDirection(h.object.matrixWorld):V(0,1,0);if(n.dot(d)>0)n.negate();r={p:h.point.clone(),n,on:h.object,face:h.face,item:h.item};}
  if(B.mode==='walk'){
    // the ceiling, and window panes with nothing behind them, are not among the things that can be picked
    const w=B.rayWalls(o.x,o.y,o.z,d.x,d.y,d.z,30),up=d.y>1e-4&&o.y<H?(H-o.y)/d.y:1e9;
    if(up<(r?r.p.distanceTo(o):1e9)&&up<(w?w.t:1e9)){const p=ray.at(up,V());if(p.x>0&&p.x<B.W&&p.z>0&&p.z<B.D)return{p,n:V(0,-1,0)};}
    if(!r&&w)return{p:ray.at(w.t,V()),n:V(w.nx,w.ny,w.nz)};}
  if(!r)return null;
  // skirting boards, tiles and the like lie on a wall: the wall itself is what counts
  if(!r.item)for(const deep of [.003,.015,.027]){const q=r.p.clone().addScaledVector(r.n,-deep);if(!solid(q.x,q.y,q.z))continue;
    const w=wallAt(q.x,q.y,q.z),i=AX.findIndex(x=>Math.abs(r.n[x])>.9),k=i<0?0:r.n[AX[i]],face=i===1&&!w?k>0?0:H:i>=0&&w?w[k>0?[2,5,3][i]:[0,4,1][i]]:null;
    // the frame of a window or a glass door is listed together with the glass, as one block: it keeps its own edges
    if(w&&w[6]==='glass')break;
    if(face!==null){if(Math.abs(r.p[AX[i]]-face)>.03)break;r.p[AX[i]]=face;}
    r.on=null;break;}
  return r;}
// an edge of the flat itself, across one axis: where a wall ends, or where another wall, the floor or the ceiling meets it
// (on the plan just under the ceiling, because the wall over a door or a window is what shows from above)
const inRoom=(x,z)=>B.places.some(p=>p.rects.some(q=>x>q[0]&&x<q[2]&&z>q[1]&&z<q[3]));
function wallEdge(r,i,tol,plan,from){const at=r.p[AX[i]],c=[r.p.x,plan?H-.05:r.p.y,r.p.z],n=[r.n.x,r.n.y,r.n.z],here=B.project(r.p.x,r.p.y,r.p.z),walk=B.mode==='walk';
  const u=plan?2-i:[0,1,2].find(j=>j!==i&&Math.abs(n[j])<.5);let best=null,least=1e9;   // u: the other way along the surface
  const near=(w,j)=>j===i||plan&&j===1||c[j]>[w[0],w[4],w[1]][j]-tol&&c[j]<[w[2],w[5],w[3]][j]+tol;
  const test=q=>{let g=Math.abs(q-at);if(g>=(walk?.3:tol))return;
    // along a wall that runs away from the eye a few pixels are many centimetres: there the reach is counted on the page
    if(g>=tol){const e=r.p.toArray();e[i]=q;const s=B.project(...e);if(s.z>1||Math.hypot(s.x-here.x,s.y-here.y)>=(finger?20:12))return;}
    const full=(side,off,by)=>{const v=c.map((x,j)=>x+(plan?0:n[j]*off)+(j===u?by:0));v[i]=q+side*.01;return solid(v[0],v[1],v[2]);};
    // where two lengths of wall only follow on from each other there is nothing to see, so nothing to hold on to.
    // Close to a corner the edge may begin a little to one side of the point
    const by=[0,tol,-tol].find(by=>plan?full(1,0,by)!==full(-1,0,by):full(1,.01,by)!==full(-1,.01,by)||full(1,-.01,by)!==full(-1,-.01,by));if(by===undefined)return;
    // a thin wall has two edges within reach. The one that faces a room, and the other end of the tape, is the likelier
    if(plan){const open=full(1,0,by)?-1:1,v=[c[0],0,c[2]];v[i]=q+open*.05;v[u]+=by;const less=Math.max(.06,tol*.6);if(!inRoom(v[0],v[2]))g+=less;if(from&&Math.abs(from[AX[i]]-q)>.5&&Math.sign(from[AX[i]]-q)!==open)g+=less;}
    if(g<least){best=q;least=g;}};
  walls.forEach(w=>{if(near(w,0)&&near(w,1)&&near(w,2)){const k=[0,4,1][i];test(w[k]);test(w[[2,5,3][i]]);}});if(i===1){test(0);test(H);}
  return best;}
// the outline of a piece, in its own directions, because it may stand at an angle. A round piece does not fill its outline:
// the point only moves to where the piece really is
const feel=new T.Raycaster();feel.layers.enableAll();
function pieceEdge(r,tol){const o=r.on,g=o.geometry;if(!g||o.isInstancedMesh)return;if(!g.boundingBox)g.computeBoundingBox();
  const b=g.boundingBox,q=o.worldToLocal(r.p.clone()),s=o.getWorldScale(V()),n=r.face?r.face.normal:null,was=r.p;
  const there=p=>{const back=was.clone().sub(p);feel.set(p.clone().add(back.setLength(Math.min(.012,back.length()))).addScaledVector(r.n,.05),r.n.clone().negate());feel.far=.2;return feel.intersectObject(o,false).length>0;};
  AX.map(x=>{const e=Math.abs(q[x]-b.min[x])<Math.abs(q[x]-b.max[x])?b.min[x]:b.max[x];return{x,e,gap:Math.abs(q[x]-e)*Math.abs(s[x])};})
    .filter(c=>c.gap<tol&&!(n&&Math.abs(n[c.x])>.9)).sort((a,c)=>a.gap-c.gap)
    .forEach(({x,e})=>{const k=q[x];q[x]=e;const p=o.localToWorld(q.clone());if(!r.item||there(p))r.p=p;else q[x]=k;});
  AX.forEach((x,i)=>{if(Math.abs(r.p[x]-was[x])>1e-4)r.held[i]=true;});}
// from: the other end, if there is one
function find(e,from){
  walls=B.walls();const plan=flat(),r=surface(e);if(!r)return null;r.held=[false,false,false];
  const depth=-r.p.clone().applyMatrix4(cam.matrixWorldInverse).z,px=layer.clientHeight/(2*Math.tan(cam.fov*Math.PI/360)*Math.max(.1,depth)),reach=(finger?20:12)/px,tol=Math.min(.15,reach);
  // on the plan a few pixels are many centimetres. Where the flat itself is pressed, not a piece, its walls may be that far off
  const wide=plan&&!r.on?Math.min(.35,reach):tol;
  // seen from above, a wall also counts under a piece that stands against it
  const at=r.p.clone(),got=r.on&&!plan?[null,null,null]:AX.map((x,i)=>i===1&&plan||!plan&&Math.abs(r.n[x])>.9?null:wallEdge(r,i,wide,plan,from));
  if(r.on)pieceEdge(r,tol);
  // from above, a curtain and its rail lie along the wall they hang on
  const hung=plan&&r.on&&!r.item&&(at.y>2.2||r.on.material===B.M.curtain);
  // straight across from the other end, if that is nearer to what was pressed than an edge is
  const d=from?at.distanceTo(from):0,k=Math.max(tol,Math.min(.3,d*.1)),level=x=>d>2*k&&Math.abs(at[x]-from[x])<k;
  got.forEach((q,i)=>{const x=AX[i];if(q!==null&&!(level(x)&&!r.held[i]&&Math.abs(at[x]-from[x])<Math.abs(q-at[x]))&&(!r.held[i]||hung||Math.abs(q-at[x])<Math.abs(r.p[x]-at[x])+.03)){r.p[x]=q;r.held[i]=true;}});
  if(plan)r.p.y=0;else if(r.p.y<.03&&r.n.y>.9)r.p.y=0;   // a rug counts as the floor
  if(from)AX.forEach((x,i)=>{if(!r.held[i]&&Math.abs(r.n[x])<.9&&level(x))r.p[x]=from[x];});
  return r.p;}

/* ---------- showing it ---------- */
const size=v=>v<.995?Math.round(v*100)+' '+t('cm'):v.toFixed(2)+' '+t('m');
const across=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),long=(a,b)=>flat()?across(a,b):a.distanceTo(b);
// the part of the line in front of the camera and on the page, in pixels: [x,y,x,y], or null
function seen(a,b){const p=a.clone().applyMatrix4(cam.matrixWorldInverse),q=b.clone().applyMatrix4(cam.matrixWorldInverse),z=-cam.near*1.01;
  if(p.z>z&&q.z>z)return null;if(p.z>z)p.lerp(q,(z-p.z)/(q.z-p.z));else if(q.z>z)q.lerp(p,(z-q.z)/(p.z-q.z));
  const w=layer.clientWidth,h=layer.clientHeight,s=v=>{v.applyMatrix4(cam.projectionMatrix);return[(v.x+1)/2*w,(1-v.y)/2*h];},A=s(p),C=s(q);
  let u=0,v=1;const dx=C[0]-A[0],dy=C[1]-A[1];for(const [k,m] of [[-dx,A[0]],[dx,w-A[0]],[-dy,A[1]],[dy,h-A[1]]]){if(Math.abs(k)<1e-9){if(m<0)return null;}else{const x=m/k;if(k<0)u=Math.max(u,x);else v=Math.min(v,x);}}
  return u>v?null:[A[0]+dx*u,A[1]+dy*u,A[0]+dx*v,A[1]+dy*v];}
function place(el,p){const q=p&&p.clone().applyMatrix4(cam.matrixWorldInverse),ok=!!q&&q.z<-cam.near;el.hidden=!ok;if(!ok)return;const s=B.project(p.x,p.y,p.z);el.style.transform='translate('+s.x.toFixed(1)+'px,'+s.y.toFixed(1)+'px)';}
function draw(){if(!on)return;cam.updateMatrixWorld();
  const a=ends[0],b=ends[1]||a&&ghost;place(pins[0],a);place(pins[1],ends[1]);place(pins[2],ends.length<2?ghost:null);
  const l=a&&b&&seen(a,b);lines.forEach(n=>{n.style.display=l?'':'none';if(l)['x1','y1','x2','y2'].forEach((k,i)=>n.setAttribute(k,l[i].toFixed(1)));});
  tag.hidden=!l;if(l){tag.textContent=size(long(a,b));const w=layer.clientWidth,h=layer.clientHeight,x=(l[0]+l[2])/2,short=Math.hypot(l[2]-l[0],l[3]-l[1])<tag.offsetWidth+36,y=short?Math.min(l[1],l[3])-34:(l[1]+l[3])/2;   // above a short line, or it would hide the ends
    tag.style.transform='translate(-50%,-50%) translate('+Math.max(48,Math.min(w-48,x)).toFixed(1)+'px,'+Math.max(24,Math.min(h-24,y)).toFixed(1)+'px)';}}
function tell(){const [a,b]=ends,tap=finger;clear.hidden=!a;bar.classList.toggle('got',!!b);
  if(!b){say.textContent=t(a?tap?'Tap the second point':'Click the second point':tap?'Tap the first point':'Click the first point');return;}
  const w=size(across(a,b)),u=size(Math.abs(a.y-b.y)),l=size(long(a,b));say.innerHTML='<b></b><span></span>';say.firstChild.textContent=l;
  say.lastChild.textContent=!flat()&&w!==l&&u!==l?t('{a} across, {u} up',{a:w,u}):t('Drag an end to move it');}

/* ---------- using it ---------- */
function tap(e){if(B.mode==='fly')return;finger=e.pointerType?e.pointerType!=='mouse':finger;const again=ends.length===2,p=find(e,ends.length===1?ends[0]:null);
  if(!p){B.toast(t('Choose a wall, the floor or a piece of furniture'));return;}
  if(again)ends=[];if(!ends.length||p.distanceTo(ends[0])>.01){ends.push(p);set=performance.now();}ghost=null;tell();draw();}
let next=null,wait=0,set=0;   // set: when the last end was put down
function trace(e){next=e;if(wait)return;wait=requestAnimationFrame(()=>{wait=0;if(!on)return;finger=false;ghost=next&&ends.length<2&&B.mode!=='fly'?find(next,ends[0]):null;draw();});}
const was={click:hook.click,hover:hook.hover,busy:hook.busy,grab:hook.grab};
hook.click=e=>{if(!on)return !!was.click&&was.click(e);tap(e);return true;};
hook.hover=e=>{if(!on){if(was.hover)was.hover(e);}else trace(e);};
hook.busy=()=>on||!!was.busy&&was.busy();
hook.grab=e=>!on&&!!was.grab&&was.grab(e);
// either end can be taken hold of and moved: what is under the finger stays under it. A press that does not move is a click:
// it sets the second end or, when the measurement is done, starts the next one from there (but not as the second half of a double click)
pins.slice(0,2).forEach((pin,i)=>{let hold=null,at=null,due=0;
  pin.addEventListener('pointerdown',e=>{if(e.button||hook.spent===e)return;const r=pin.getBoundingClientRect();hold={x:r.left+r.width/2-e.clientX,y:r.top+r.height/2-e.clientY,sx:e.clientX,sy:e.clientY,far:false};finger=e.pointerType!=='mouse';pin.setPointerCapture(e.pointerId);pin.classList.add('held');e.preventDefault();e.stopPropagation();});
  pin.addEventListener('pointermove',e=>{if(!hold||!hold.far&&Math.hypot(e.clientX-hold.sx,e.clientY-hold.sy)<(ends.length<2?finger?9:4:finger?3:2))return;hold.far=true;at={clientX:e.clientX+hold.x,clientY:e.clientY+hold.y};if(due)return;due=requestAnimationFrame(()=>{due=0;if(!hold||!ends[i])return;const p=find(at,ends[1-i]);if(p&&(!ends[1-i]||p.distanceTo(ends[1-i])>.01)){ends[i]=p;tell();draw();}});});
  ['pointerup','pointercancel'].forEach(n=>pin.addEventListener(n,e=>{const h=hold;hold=null;pin.classList.remove('held');if(!h||h.far||n!=='pointerup')return;if(ends.length<2)tap(e);else if(performance.now()-set>600){ends=[ends[i]];ghost=null;tell();draw();}}));});
layer.addEventListener('wheel',e=>{e.preventDefault();B.canvas.dispatchEvent(new WheelEvent('wheel',e));},{passive:false});   // over an end too
function start(){if(on)return;on=true;ends=[];ghost=null;finger=opt.coarse;layer.hidden=bar.hidden=false;B.canvas.style.cursor='';tell();draw();opt.changed(true);}
function stop(){if(!on)return;on=false;ends=[];ghost=null;layer.hidden=bar.hidden=true;opt.changed(false);}
clear.addEventListener('click',()=>{ends=[];tell();draw();});
$('tapeDone').addEventListener('click',stop);
B.on('frame',draw);B.on('view',v=>{ghost=null;if(v==='tour')stop();else if(on){tell();draw();}});
B.on('design',()=>{if(!on||!ends.length)return;ends=[];ghost=null;tell();draw();});   // what was measured may be gone
return{start,stop,
  // Esc takes back a first point, then puts the tape away
  back(){if(ends.length===1){ends=[];tell();draw();}else stop();},
  get on(){return on;},get ends(){return ends.map(p=>p.toArray());},get length(){return ends.length===2?long(ends[0],ends[1]):null;},find};
};
