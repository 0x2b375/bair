/* Furniture any flat can place. A piece stands at (x,z), is built facing +z and then turned by ry:
   0 faces south, Math.PI north, Math.PI/2 east, -Math.PI/2 west. Wall pieces have their back at (x,z). */
window.FURNITURE=function(kit){
const {M,mat,root,box,cyl,mesh,tap,lathe,mirror}=kit;
mat('chairBrown',{color:'#6b4a35',roughness:.9}); mat('rugDark',{color:'#34495a',roughness:.98});
mat('walnutDark',{color:'#4a3024',roughness:.6}); mat('door',{color:'#ecebe6',roughness:.55});
mat('wicker',{color:'#5a3f2c',roughness:.95,side:THREE.DoubleSide});

function at(x,z,ry){const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=ry||0;root.add(g);return g;}
// a point given in a piece's own coordinates, as [x,y,z] in the flat
function spot(g,x,y,z){g.updateMatrix();const v=new THREE.Vector3(x,y,z).applyMatrix4(g.matrix);return[v.x,v.y,v.z];}
function seatPose(g,x,y,z,ry,pit){const p=spot(g,x,y,z);return{x:p[0],y:p[1],z:p[2],yaw:ry,pit:pit};}
const corners=(g,x0,z0,x1,z1,h,m,t)=>[[x0,z0],[x1-t,z0],[x0,z1-t],[x1-t,z1-t]].forEach(p=>box(p[0],p[1],p[0]+t,p[1]+t,0,h,m,g));

/* ---------- living room ---------- */
function sofa(x,z,ry,len){const g=at(x,z,ry),h=len/2,cw=(len-.36)/3;
  box(-h,0,h,1,.1,.42,'sofa',g);box(-h,0,h,.22,.3,.82,'sofa',g);
  [-1,1].forEach(u=>box(u*h,0,u*(h-.18),1,.3,.6,'sofa',g));
  for(let i=0;i<3;i++){const x0=-h+.18+i*cw;box(x0+.005,.22,x0+cw-.005,.99,.42,.54,'sofa',g,false,.055);box(x0+.005,.16,x0+cw-.005,.4,.52,.86,'sofa',g,false,.09);}
  corners(g,-h+.03,.03,h-.03,.97,.1,'black',.04);
  box(-h+.22,.34,-h+.64,.52,.54,.9,'accent',g,false,.07);box(h-.64,.34,h-.22,.52,.54,.9,'throw',g,false,.07);
  return{anchors:[spot(g,-len/4,.55,.65),spot(g,0,.55,.65),spot(g,len/4,.55,.65)],pose:seatPose(g,0,1.08,.55,ry,-.06)};}
function coffeeTable(x,z,ry,w,d){const g=at(x,z,ry);
  box(-w/2,-d/2,w/2,d/2,.33,.38,'kWalnut',g);corners(g,-w/2+.04,-d/2+.04,w/2-.04,d/2-.04,.33,'black',.035);
  box(-.2,-.14,.08,.08,.38,.41,'accent',g);box(-.18,-.12,.06,.06,.41,.43,'white',g);
  return g;}
// low console with a wall-mounted TV above it
function tvUnit(x,z,ry,len){const g=at(x,z,ry),h=len/2;
  box(-h,0,h,.4,.14,.46,'black',g);corners(g,-h+.05,.04,h-.05,.36,.14,'black',.04);
  [-len/6,len/6].forEach(u=>box(u-.004,.4,u+.004,.402,.16,.44,'metal',g,true));
  box(-.68,0,.68,.035,.95,1.73,'black',g);box(-.65,.035,.65,.04,.98,1.7,'tv',g,true);
  return{group:g,anchors:[spot(g,-.45,1.34,.06),spot(g,0,1.34,.06),spot(g,.45,1.34,.06)]};}

/* ---------- bedrooms ---------- */
function bed(x,z,ry,w,len){const g=at(x,z,ry),h=w/2;
  box(-h-.06,0,h+.06,.09,0,1.08,'fabric',g,false,.04);
  box(-h,.09,h,len,.1,.32,'white',g);corners(g,-h+.04,.12,h-.04,len-.04,.1,'black',.05);
  box(-h+.02,.1,h-.02,len-.02,.32,.52,'white',g,false,.07);
  box(-h,.72,h,len,.5,.59,'fabric',g);box(-h-.005,len-.55,h+.005,len-.25,.585,.605,'throw',g);
  [[-h+.12,-.05],[.05,h-.12]].forEach(p=>box(p[0],.15,p[1],.58,.52,.67,'white',g,false,.06));
  return{anchors:[spot(g,0,.62,len*.6),spot(g,-w/4,.66,len*.3),spot(g,w/4,.66,len*.3)],pose:seatPose(g,0,.98,.4,ry,.12)};}
function nightstand(x,z,ry){const g=at(x,z,ry);
  box(-.22,0,.22,.4,.08,.48,'kOak',g);corners(g,-.19,.03,.19,.37,.08,'black',.03);box(-.08,.4,.08,.405,.34,.36,'metal',g,true);
  cyl(0,.2,.05,.48,.5,'black',g);cyl(0,.2,.012,.5,.64,'metal',g);cyl(0,.2,.1,.64,.8,'lamp',g,.07);}
function dresser(x,z,ry,len,h,m){const g=at(x,z,ry),l=len/2,n=Math.round(len/.6),w=len/n;
  box(-l,0,l,.43,.08,h,m,g);corners(g,-l+.04,.04,l-.04,.39,.08,'black',.04);
  const rows=Math.round((h-.08)/.26),rh=(h-.08)/rows;
  for(let i=0;i<n;i++)for(let j=0;j<rows;j++){const cx=-l+(i+.5)*w,y=.08+j*rh;
    if(j)box(cx-w/2+.01,.43,cx+w/2-.01,.432,y-.004,y+.004,'black',g,true);
    box(cx-.06,.43,cx+.06,.445,y+rh*.62,y+rh*.62+.014,'metal',g,true);}
  for(let i=1;i<n;i++)box(-l+i*w-.004,.43,-l+i*w+.004,.432,.1,h-.02,'black',g,true);
  return g;}
function vase(x,y,z,h,m){lathe([[0,0],[h*.13,0],[h*.17,h*.3],[h*.09,h*.72],[h*.07,h],[h*.05,h]],M[m],x,y,z,root);}
// full-height closet with two sliding doors
function wardrobe(x,z,ry,len,depth){const g=at(x,z,ry),l=len/2;
  box(-l,0,l,depth-.06,0,2.4,'walnutDark',g);
  box(-l,depth-.06,.03,depth-.035,.02,2.38,'walnutDark',g);box(-.03,depth-.03,l,depth-.005,.02,2.38,'walnutDark',g);
  [-.08,.08].forEach(u=>box(u-.008,depth-.005,u+.008,depth+.012,.9,1.3,'metal',g));}

/* ---------- dining ---------- */
function diningChair(g,x,z,ry){const c=new THREE.Group();c.position.set(x,0,z);c.rotation.y=ry;g.add(c);
  box(-.22,-.21,.22,.21,.42,.48,'chairBrown',c,false,.025);box(-.22,-.23,.22,-.17,.5,.86,'chairBrown',c,false,.025);
  corners(c,-.2,-.19,.2,.19,.42,'black',.03);}
// table with three chairs along each long side; the long side runs along the piece's x
function diningSet(x,z,ry,len,wid){const g=at(x,z,ry),l=len/2,w=wid/2;
  box(-l,-w,l,w,.72,.76,'kTop',g,false,.018);corners(g,-l+.1,-w+.1,l-.1,w-.1,.72,'black',.05);
  [-1,0,1].forEach(i=>{diningChair(g,i*len/3.2,-w-.17,0);diningChair(g,i*len/3.2,w+.17,Math.PI);});
  cyl(0,0,.11,.76,.8,'kOak',g,.16);
  return{anchors:[-1,0,1].map(i=>spot(g,i*len/3.2,.62,w+.2)),pose:seatPose(g,0,1.18,w+.17,ry+Math.PI,-.3)};}

/* ---------- kitchen ---------- */
function fronts(g,l,z,y0,y1){const n=Math.max(1,Math.round(l*2/.6)),w=l*2/n;
  for(let i=0;i<n;i++){const x=-l+i*w;if(i)box(x-.004,z,x+.004,z+.002,y0+.02,y1-.02,'black',g,true);
    box(x+w/2-.07,z,x+w/2+.07,z+.02,y1-.09,y1-.076,'black',g,true);}}
function counter(x,z,ry,len){const g=at(x,z,ry),l=len/2;
  box(-l,0,l,.56,0,.08,'black',g);box(-l,0,l,.58,.08,.86,'kOak',g);box(-l,0,l,.62,.86,.9,'kTop',g);
  box(-l,0,l,.012,.9,1.45,'kSplash',g);fronts(g,l,.58,.08,.86);}
function cupboard(x,z,ry,len,m){const g=at(x,z,ry),l=len/2;box(-l,0,l,.35,1.45,2.15,m,g);fronts(g,l,.35,1.45,1.9);}
function shelves(x,z,ry,len){const g=at(x,z,ry),l=len/2;
  [1.5,1.84,2.15].forEach(y=>box(-l,0,l,.3,y-.03,y,'kOak',g));[-l,l-.03].forEach(x0=>box(x0,0,x0+.03,.3,1.47,2.15,'kOak',g));
  [[-.6,1.5,'metal'],[-.15,1.5,'white'],[.45,1.5,'accent'],[-.4,1.84,'white'],[.25,1.84,'metal']].forEach(j=>cyl(j[0]*l,.15,.055,j[1],j[1]+.16,j[2],g));}
function hob(x,z,ry){const g=at(x,z,ry);box(-.29,.08,.29,.55,.9,.908,'black',g);
  [[-.14,.2],[.14,.2],[-.14,.43],[.14,.43]].forEach(p=>{const r=mesh(new THREE.TorusGeometry(.075,.006,8,28),'metal',p[0],.91,p[1],g);r.rotation.x=Math.PI/2;});}
function sink(x,z,ry){const g=at(x,z,ry);box(-.42,.13,.42,.53,.9,.906,'metal',g);
  [[-.38,-.02],[.02,.38]].forEach(p=>box(p[0],.17,p[1],.49,.906,.908,'slab',g,true));tap(0,.9,.08,0,g,'metal');}
function fridge(x,z,ry){const g=at(x,z,ry);box(-.34,0,.34,.64,0,1.92,'metal',g);box(-.34,.64,.34,.642,.72,.73,'black',g,true);
  [[.82,1.5],[.2,.66]].forEach(y=>box(.24,.64,.27,.68,y[0],y[1],'black',g));}
function washer(x,z,ry){const g=at(x,z,ry);box(-.29,0,.29,.58,0,.85,'white',g);box(-.3,0,.3,.62,.86,.9,'kTop',g);
  const ring=mesh(new THREE.TorusGeometry(.17,.028,10,32),'metal',0,.42,.59,g);ring.castShadow=false;
  mesh(new THREE.CircleGeometry(.15,32),'black',0,.42,.583,g);box(-.26,.58,.26,.582,.72,.8,'metal',g,true);}
function kettle(x,y,z){lathe([[0,0],[.085,0],[.1,.05],[.085,.17],[.045,.2],[0,.205]],M.metal,x,y,z,root);
  mesh(new THREE.TorusGeometry(.065,.01,8,20,Math.PI),'black',x,y+.19,z,root);}

/* ---------- bathroom ---------- */
function bathtub(x,z,ry,len){const g=at(x,z,ry),l=len/2;
  box(-l,0,l,.74,0,.18,'white',g);
  [[-l,0,l,.08],[-l,.66,l,.74],[-l,.08,-l+.09,.66],[l-.09,.08,l,.66]].forEach(r=>box(r[0],r[1],r[2],r[3],.18,.55,'white',g,false,.025));
  box(l-.16,.01,l-.1,.09,.56,.66,'metal',g);box(l-.3,.01,l-.27,.04,1,2.05,'metal',g);box(l-.38,.01,l-.19,.18,2.02,2.05,'metal',g);}
function basin(x,z,ry){const g=at(x,z,ry);
  box(-.3,0,.3,.42,.34,.82,'kOak',g);box(-.32,0,.32,.44,.82,.86,'white',g);box(-.004,.42,.004,.422,.36,.8,'black',g,true);
  lathe([[0,.012],[.1,.012],[.16,.09],[.17,.11],[.152,.11],[.13,.04],[0,.028]],M.ceramic,0,.86,.26,g);tap(0,.86,.06,0,g,'metal');
  box(-.3,0,.3,.02,1.14,1.86,'white',g);mirror(.54,.66,0,1.5,.022,0,g);}

/* ---------- decor ---------- */
// framed picture on a wall; y is the bottom of the picture
function picture(x,y,z,ry,w,h,art){const g=at(x,z,ry);
  box(-w/2-.025,0,w/2+.025,.02,y-.025,y+h+.025,'black',g);box(-w/2,.02,w/2,.023,y,y+h,art,g,true);}
// hanging egg chair on its stand
function eggChair(x,z,ry){const g=at(x,z,ry);
  cyl(0,0,.34,0,.05,'black',g);
  const arm=new THREE.CatmullRomCurve3([[0,.03,-.34],[0,.9,-.48],[0,1.7,-.36],[0,1.9,-.1],[0,1.8,0]].map(q=>new THREE.Vector3(q[0],q[1],q[2])));
  mesh(new THREE.TubeGeometry(arm,40,.022,10,false),'black',0,0,0,g);
  box(-.005,-.005,.005,.005,1.56,1.8,'black',g);
  const shell=mesh(new THREE.SphereGeometry(.38,28,20,Math.PI/2+.95,Math.PI*2-1.9),'wicker',0,1.08,0,g);shell.scale.y=1.3;
  box(-.24,-.2,.24,.26,.66,.8,'fabric',g,false,.06);box(-.18,-.24,.18,-.1,.8,1.14,'accent',g,false,.06);}
// an interior door hinged at (x,z); turned by ry, the leaf runs from the hinge along that direction
function leaf(x,z,ry,len){const g=at(x,z,ry);
  box(0,-.02,len,.02,.01,2.05,'door',g);
  [[.22,.86],[1.0,1.86]].forEach(y=>[-.023,.02].forEach(f=>box(.14,f,len-.14,f+.003,y[0],y[1],'trim',g,true)));
  [-.055,.03].forEach(f=>box(len-.14,f,len-.05,f+.025,1,1.03,'metal',g));
  return g;}

return{sofa,coffeeTable,tvUnit,bed,nightstand,dresser,vase,wardrobe,diningSet,counter,cupboard,shelves,hob,sink,fridge,washer,kettle,bathtub,basin,picture,eggChair,leaf};
};
