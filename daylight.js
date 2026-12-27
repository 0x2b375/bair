/* Soft daylight inside the flat. A grid of points about 25 cm apart fills the rooms, and for each point this works out how
   much light arrives from each of the six directions: from the sky and the ground through the windows, and from walls,
   floor, ceiling and furniture lit by the sun, by lamps and by each other. The materials then read that grid where
   three.js would add the same flat grey to every surface.

   const dl=Daylight(renderer,{min:[x,y,z],max:[x,y,z],lite})   the space the grid fills, in metres
     dl.ok            false where it cannot run (WebGL 1, or something went wrong): the picture is then as without it
     dl.patch(m)      makes a standard or physical material read the grid; safe to call again, before or after first use
     dl.setBoxes(boxes,panes)  what blocks and reflects light: [{x0,y0,z0,x1,y1,z1,color:[r,g,b] linear,glow:[r,g,b]?}].
                      Leave glass out of boxes. panes: the window glass, [{x0,...,z1}]: light through it is then aimed
                      for instead of met by chance, which is both faster and smoother. The same list again costs nothing
     dl.setSun([x,y,z] toward the sun,[r,g,b])   as strong as the scene's directional light: its colour times intensity
     dl.setSky([r,g,b] overhead,[r,g,b] at the horizon,[r,g,b] ground)
     dl.setLamps([{x,y,z,color:[r,g,b],range,decay}])   lamps, with the fall-off of a three.js PointLight. The grid holds
                      their direct light too, and they do not shine through walls, so the PointLights can be off
     dl.step(ms)      works for about that long; true when a new picture went to the GPU, so draw a frame then
     dl.busy          there is more to do; dl.finish() does it all at once
     dl.k             how much of it shows: 0 is exactly as without it, for the flat seen from outside
     dl.dispose()
   Daylight.boxes(group,{skip,max}) makes such a list from meshes: furniture, by its bounding boxes.

   How it works. Rays go out from every open point and remember what they met: a patch of some box, or the sky. That is
   the slow part, and it depends only on the shapes. Light is then passed round by adding up over the remembered rays, so
   a change of sun, sky, lamps or colours is quick, and so is every further bounce. */
(function(){
'use strict';
const T=window.THREE;
const STEP=.25,        // metres between points
  RIM=.015,            // the outermost points of a room are this far from its walls, floor and ceiling
  LIFT=.09,            // surfaces read the grid this far out from themselves
  PATCH=.3,            // surfaces are lit in patches of about this size
  CHUNK=16,            // rays per point and round
  SETS=27,             // neighbouring points use different sets of directions; averaging 3x3x3 points then sees them all
  BINS=64,             // the sky by height
  LUT=2048;
const now=()=>performance.now();

/* ---------- the shader part ---------- */
const VERT_PARS='\nvarying vec3 vDlPos;\n';
const VERT=`
#ifdef USE_INSTANCING
  vDlPos=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;
#else
  vDlPos=(modelMatrix*vec4(transformed,1.)).xyz;
#endif
`;
const FRAG_PARS=`
precision highp sampler3D;
uniform sampler3D dlVol;uniform sampler2D dlLut;uniform vec3 dlMin,dlInv,dlNum;uniform float dlK;
varying vec3 vDlPos;
// place in the grid, 0 to 1 from the first point to the last. The points are not evenly spaced: there is one just off each
// face of every wall, and the table steps from one to the other inside the wall, so no light leaks through
vec3 dlAt(vec3 p){vec3 q=clamp((p-dlMin)*dlInv,0.,1.);
  return clamp(q+vec3(texture2D(dlLut,vec2(q.x,.5)).r,texture2D(dlLut,vec2(q.y,.5)).g,texture2D(dlLut,vec2(q.z,.5)).b),0.,1.);}
// the six directions are stacked along y
vec3 dlFace(vec3 u,float f){vec3 c=(u*(dlNum-1.)+.5)/dlNum;c.y=(c.y+f)/6.;return texture(dlVol,c).rgb;}
vec3 dlLight(vec3 u,vec3 n){vec3 w=n*n;
  return dlFace(u,n.x>0.?0.:1.)*w.x+dlFace(u,n.y>0.?2.:3.)*w.y+dlFace(u,n.z>0.?4.:5.)*w.z;}
`;
// after three.js has summed the hemisphere light (irradiance) and the environment map (iblIrradiance, radiance)
const FRAG=`
#if defined( RE_IndirectDiffuse )
{ vec3 dlOut=max(abs((vDlPos-dlMin)*dlInv-.5)-.5,0.)/dlInv;
  float dlW=dlK*clamp(1.-max(dlOut.x,max(dlOut.y,dlOut.z))*2.,0.,1.);
  if(dlW>0.){
    vec3 dlU=dlAt(vDlPos+inverseTransformDirection(geometryNormal,viewMatrix)*${LIFT.toFixed(3)});
    vec3 dlJ=dlLight(dlU,inverseTransformDirection(geometry.normal,viewMatrix));
    #if defined( USE_ENVMAP ) && defined( ENVMAP_TYPE_CUBE_UV ) && defined( RE_IndirectSpecular )
      // the environment map keeps the shape of a reflection; its brightness and tint come from the grid, looking that way
      #ifdef DL_LITE
        vec3 dlS=dlJ*PI/max(iblIrradiance,vec3(.02));
      #else
        vec3 dlR=inverseTransformDirection(normalize(mix(reflect(-geometry.viewDir,geometry.normal),geometry.normal,material.specularRoughness*material.specularRoughness)),viewMatrix);
        vec3 dlS=dlLight(dlU,dlR)/max(textureCubeUV(envMap,dlR,1.).rgb*envMapIntensity,vec3(.005));
      #endif
      dlS=mix(vec3(1.),dlS,dlW);radiance*=dlS;
      #ifdef CLEARCOAT
        clearcoatRadiance*=dlS;
      #endif
    #endif
    irradiance*=1.-dlW;iblIrradiance=mix(iblIrradiance,dlJ*PI,dlW);
  }
}
#endif
`;
// a grain of less than one step of an 8-bit picture, so slow fades across a white wall do not show as bands
const GRAIN='\nif(dlK>0.)gl_FragColor.rgb+=(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/255.;\n';
function inject(shader,lite){
  if(shader.fragmentShader.indexOf('dlVol')>=0)return;
  Object.assign(shader.uniforms,U);
  shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>'+VERT_PARS)
    .replace('#include <worldpos_vertex>','#include <worldpos_vertex>'+VERT);
  shader.fragmentShader=shader.fragmentShader.replace('#include <lights_physical_pars_fragment>','#include <lights_physical_pars_fragment>'+(lite?'\n#define DL_LITE':'')+FRAG_PARS)
    .replace('#include <lights_fragment_maps>','#include <lights_fragment_maps>'+FRAG)
    .replace('#include <dithering_fragment>','#include <dithering_fragment>'+GRAIN);
}

/* ---------- small numbers ---------- */
// 0..64000 to a 16-bit float; the grid holds no negative light
const f1=new Float32Array(1),u1=new Uint32Array(f1.buffer);
function toHalf(src,dst,n){   // src: Float32Array
  const u=new Uint32Array(src.buffer,src.byteOffset,n);
  for(let i=0;i<n;i++){const v=u[i];dst[i]=v<0x38800000||v>0x7f000000?0:v>0x477fe000?0x7bff:(v>>>13)-0x1c000;}}
function half(v){const s=v<0?0x8000:0;f1[0]=Math.abs(v);const u=u1[0];
  if(u>=0x38800000)return s|((u>>>13)-0x1c000);
  return s|Math.round(Math.abs(v)*16777216);}   // the small ones, below 2^-14

/* directions, spread evenly over the sphere (a golden-ratio sequence): any run of them is well spread too, so the first
   16 of each set give a fair first answer and all sets of neighbours together a fine one */
const ROUNDS=4,DIRN=SETS*CHUNK*ROUNDS,DIR=new Float32Array(DIRN*3);
for(let i=0;i<DIRN;i++){const u=(.5+i*.7548776662466927)%1,v=(.5+i*.5698402909980532)%1,y=1-2*u,r=Math.sqrt(1-y*y),a=v*Math.PI*2;
  DIR[i*3]=r*Math.cos(a);DIR[i*3+1]=y;DIR[i*3+2]=r*Math.sin(a);}
const dirAt=(set,j)=>((j>>4)*SETS+set)*CHUNK+(j&15);

/* the points along one axis, and the table from metres to points.
   planes: [position, +1 or -1]: faces of walls, open toward + or -. Each gets a point just off it on its open side. */
function layAxis(lo,hi,planes){
  const P=[];
  planes.slice().sort((a,b)=>a[0]-b[0]).forEach(q=>{const at=q[0]+q[1]*RIM;if(at<lo||at>hi)return;
    let l=null;for(let i=P.length-1;i>=0;i--)if(P[i][1]===q[1]){l=P[i];break;}
    if(l&&q[0]-l[0]<.09){if(q[1]>0)l[0]=q[0];return;}   // tiles on a wall, a door set into it: the outermost face counts
    P.push([q[0],q[1]]);});
  const S=P.map(q=>q[0]+q[1]*RIM).sort((a,b)=>a-b);
  if(!S.length||S[0]>lo+.15)S.unshift(lo+.02);if(S[S.length-1]<hi-.15)S.push(hi-.02);
  const M=[];S.forEach(s=>{const l=M.length-1;if(l>=0&&s-M[l]<.03)M[l]=(M[l]+s)/2;else M.push(s);});
  // within a gap: where a wall begins (its face looks back toward -) and where it ends
  const wall=(a,b)=>{let from=-1e9,to=1e9;P.forEach(q=>{if(q[0]<=a||q[0]>=b)return;if(q[1]<0)from=Math.max(from,q[0]);else to=Math.min(to,q[0]);});return[from,to];};
  const pts=[];
  for(let i=0;i<M.length;i++){pts.push(M[i]);if(i===M.length-1)break;
    const a=M[i],b=M[i+1],w=wall(a,b),n=w[0]>-1e8&&w[1]<1e8&&w[0]<w[1]&&w[1]-w[0]<.45?1:Math.ceil((b-a)/(STEP*1.18));
    for(let k=1;k<n;k++)pts.push(a+(b-a)*k/n);}
  const n=pts.length,table=new Float32Array(LUT);let i=0;
  for(let t=0;t<LUT;t++){const x=lo+(hi-lo)*(t+.5)/LUT;
    while(i<n-2&&x>pts[i+1])i++;
    let a=pts[i],b=pts[i+1];const w=wall(a,b);
    // a wall in the gap: keep to one side's light until well inside it, as part of the wall may stand back a few centimetres
    if(w[0]>-1e8&&w[1]<1e8){if(w[0]<w[1]){const e=Math.min(.05,(w[1]-w[0])*.42);a=w[0]+e;b=w[1]-e;}}
    else if(w[0]>-1e8)a=Math.min(w[0]+.05,b-.01);else if(w[1]<1e8)b=Math.max(w[1]-.05,a+.01);
    table[t]=i+Math.max(0,Math.min(1,(x-a)/(b-a)));}
  return{n,pts:Float32Array.from(pts),table,lo,k:LUT/(hi-lo)};}
// metres to points, as the shader does it
function onAxis(A,x){let t=(x-A.lo)*A.k-.5;if(t<=0)return A.table[0];if(t>=LUT-1)return A.table[LUT-1];const i=t|0;t-=i;return A.table[i]*(1-t)+A.table[i+1]*t;}

/* The materials hold on to these for good, so a new Daylight (realistic light off and on again) can take over from the
   old one without compiling anything again. That also means there is one at a time: making a new one ends the last. */
let U=null,blank=null,live=null;
const mine=new WeakMap();
function uniforms(){
  blank=new T.DataTexture3D(new Uint8Array(4),1,1,1);blank.format=T.RGBAFormat;blank.needsUpdate=true;
  const lut=new T.DataTexture(new Uint16Array(LUT*4),LUT,1,T.RGBAFormat,T.HalfFloatType);lut.minFilter=lut.magFilter=T.LinearFilter;lut.needsUpdate=true;
  U={dlVol:{value:blank},dlLut:{value:lut},dlMin:{value:new T.Vector3()},dlInv:{value:new T.Vector3()},dlNum:{value:new T.Vector3(1,1,1)},dlK:{value:0}};}

window.Daylight=function(renderer,o){
  o=o||{};
  if(!T||!renderer||!renderer.capabilities.isWebGL2||!T.DataTexture3D)
    return{ok:false,busy:false,k:0,patch(m){return m;},setBoxes(){},setSun(){},setSky(){},setLamps(){},step(){return false;},finish(){return false;},dispose(){}};
  const min=o.min,max=o.max,lite=!!o.lite,RAYS=lite?32:48;
  if(live)live.dispose();if(!U)uniforms();
  const lutTex=U.dlLut.value;U.dlMin.value.fromArray(min);U.dlInv.value.set(1/(max[0]-min[0]),1/(max[1]-min[1]),1/(max[2]-min[2]));
  let k=0,ready=false,ok=true,even=.3;
  const showK=()=>{U.dlK.value=ready&&ok?k:0;};

  /* what the caller said last, and what the work so far is based on */
  const light={sun:[0,1,0],sunC:[0,0,0],zen:[0,0,0],hor:[0,0,0],gnd:[0,0,0],lamps:[]};
  let boxes=[],panes=[],boxSig='',shapeSig='',newShapes=false,newColours=false,newLight=false;

  /* ---------- shapes, set up by build() ---------- */
  let G=null;      // everything that depends on the shapes
  let stamp=0,hitT=0,hitF=0;

  function build(){
    const n=boxes.length,B=new Float32Array(n*6),tall=[];
    // the space rays travel in: the grid and every box near it
    const lo=min.slice(),hi=max.slice();
    boxes.forEach((b,i)=>{B.set([b.x0,b.y0,b.z0,b.x1,b.y1,b.z1],i*6);
      for(let a=0;a<3;a++){lo[a]=Math.min(lo[a],Math.max(B[i*6+a],min[a]-3));hi[a]=Math.max(hi[a],Math.min(B[i*6+3+a],max[a]+3));}});
    for(let a=0;a<3;a++){lo[a]-=.05;hi[a]+=.05;}
    // walls, by their shape: the points keep clear of them
    const px=[],py=[],pz=[];
    for(let i=0;i<n;i++){const q=i*6,w=B[q+3]-B[q],h=B[q+4]-B[q+1],d=B[q+5]-B[q+2];
      if(h>1.7&&Math.min(w,d)<.75&&Math.max(w,d)>.3)tall.push(i);
      if(w*d>5&&h<.4)py.push([B[q+1],-1],[B[q+4],1]);}
    // the back of a wardrobe or of wall tiles stands against a wall: no light there, so no points for it
    const backed=(q,a,s)=>{const u=2-a,y=(B[q+1]+B[q+4])/2,p=B[q+(s>0?3:0)+a]+s*.03;let in_=0;
      for(let e=1;e<4;e++){const v=B[q+u]+(B[q+3+u]-B[q+u])*e/4;
        if(tall.some(i=>{const o=i*6;return o!==q&&p>B[o+a]&&p<B[o+3+a]&&v>B[o+u]&&v<B[o+3+u]&&y>B[o+1]&&y<B[o+4];}))in_++;}
      return in_>1;};
    tall.forEach(i=>{const q=i*6,h=B[q+4]-B[q+1];[0,2].forEach(a=>{
      if(h*(B[q+5-a]-B[q+2-a])>.9&&B[q+3+a]-B[q+a]<.75)[-1,1].forEach(s=>{if(!backed(q,a,s))(a?pz:px).push([B[q+(s>0?3:0)+a],s]);});});});
    const X=layAxis(min[0],max[0],px),Y=layAxis(min[1],max[1],py),Z=layAxis(min[2],max[2],pz);
    const nx=X.n,ny=Y.n,nz=Z.n,nc=nx*ny*nz;

    // a coarse grid of box lists, so a ray only tests the boxes along its way
    const gs=.4,gn=[0,1,2].map(a=>Math.max(1,Math.ceil((hi[a]-lo[a])/gs))),gt=gn[0]*gn[1]*gn[2],start=new Int32Array(gt+1);
    const span=(i,a)=>[Math.max(0,Math.floor((B[i*6+a]-lo[a])/gs-1e-4)),Math.min(gn[a]-1,Math.floor((B[i*6+3+a]-lo[a])/gs+1e-4))];
    const each=(i,f)=>{const x=span(i,0),y=span(i,1),z=span(i,2);for(let c=z[0];c<=z[1];c++)for(let b=y[0];b<=y[1];b++)for(let a=x[0];a<=x[1];a++)f(a+gn[0]*(b+gn[1]*c));};
    for(let i=0;i<n;i++)each(i,c=>{start[c+1]++;});
    for(let c=0;c<gt;c++)start[c+1]+=start[c];
    const list=new Int32Array(start[gt]),at=start.slice();for(let i=0;i<n;i++)each(i,c=>{list[at[c]++]=i;});
    const near=new Float32Array(list.length*6);for(let q=0;q<list.length;q++)for(let e=0;e<6;e++)near[q*6+e]=B[list[q]*6+e];   // the boxes themselves, in the order they are read

    // patches: every face of every box, cut into squares
    const base=new Int32Array(n*6),cu=new Uint8Array(n*6),cv=new Uint8Array(n*6);let np=0;
    for(let i=0;i<n;i++)for(let f=0;f<6;f++){const a=f>>1,ua=a===0?2:0,va=a===1?2:1,q=i*6;
      cu[q+f]=Math.max(1,Math.min(60,Math.round((B[q+3+ua]-B[q+ua])/PATCH)));cv[q+f]=Math.max(1,Math.min(60,Math.round((B[q+3+va]-B[q+va])/PATCH)));
      base[q+f]=np;np+=cu[q+f]*cv[q+f];}
    const pBox=new Int32Array(np),pFace=new Uint8Array(np);
    for(let i=0;i<n*6;i++)for(let e=0;e<cu[i]*cv[i];e++){pBox[base[i]+e]=i/6|0;pFace[base[i]+e]=i%6;}

    G={n,B,tall,lo,gs,gn,start,list,near,mail:new Int32Array(n),base,cu,cv,np,pBox,pFace,used:new Uint8Array(np),
      X,Y,Z,nx,ny,nz,nc,solid:new Uint8Array(nc),link:new Uint8Array(nc),wallLink:new Uint8Array(nc),src:new Int32Array(nc*6).fill(-1),out:new Uint8Array(nc),open:null,
      hit:null,rays:0,pStart:null,pId:null,pW:null,pF:null,pN:0,paneMask:null,
      sun:new Float32Array(np*3),lamp:new Float32Array(np*3),sunSig:'',lampSig:'',
      R:new Float32Array((np+BINS)*3),A:new Float32Array(nc*18),D:new Float32Array(nc*18),J:new Float32Array(nc*18),tmp:new Float32Array(nc*18)};
    stamp=0;}

  /* the first box a ray meets within `far`, or -1; sets hitT and hitF (the face: +x -x +y -y +z -z) */
  function cast(ox,oy,oz,dx,dy,dz,far){
    const g=G,B=g.near,lo=g.lo,gs=g.gs,nx=g.gn[0],ny=g.gn[1],nz=g.gn[2],start=g.start,list=g.list,mail=g.mail;
    const s=++stamp,ix=dx?1/dx:-1e30,iy=dy?1/dy:-1e30,iz=dz?1/dz:-1e30,X0=dx>0?0:3,Y0=dy>0?1:4,Z0=dz>0?2:5,X1=3-X0,Y1=5-Y0,Z1=7-Z0;
    let x=Math.floor((ox-lo[0])/gs),y=Math.floor((oy-lo[1])/gs),z=Math.floor((oz-lo[2])/gs);
    if(x<0||y<0||z<0||x>=nx||y>=ny||z>=nz)return -1;
    const sx=dx>0?1:-1,sy=dy>0?nx:-nx,sz=dz>0?nx*ny:-nx*ny,ax=gs*Math.abs(ix),ay=gs*Math.abs(iy),az=gs*Math.abs(iz);
    let tx=(lo[0]+(x+(dx>0?1:0))*gs-ox)*ix,ty=(lo[1]+(y+(dy>0?1:0))*gs-oy)*iy,tz=(lo[2]+(z+(dz>0?1:0))*gs-oz)*iz;
    // cells left before the ray is out of the grid
    let kx=dx>0?nx-1-x:x,ky=dy>0?ny-1-y:y,kz=dz>0?nz-1-z:z,c=x+nx*(y+ny*z),best=far,hit=-1,face=0;
    for(;;){
      for(let q=start[c],e=start[c+1];q<e;q++){const b=list[q];if(mail[b]===s)continue;mail[b]=s;
        const p=q*6,ax0=(B[p+X0]-ox)*ix,ay0=(B[p+Y0]-oy)*iy,az0=(B[p+Z0]-oz)*iz;
        let t=ax0,f=0;if(ay0>t){t=ay0;f=1;}if(az0>t){t=az0;f=2;}
        if(t>=best)continue;
        const ax1=(B[p+X1]-ox)*ix,ay1=(B[p+Y1]-oy)*iy,az1=(B[p+Z1]-oz)*iz;
        const u=ax1<ay1?(ax1<az1?ax1:az1):(ay1<az1?ay1:az1);
        if(t>u||u<=1e-5)continue;
        best=t>0?t:0;hit=b;face=f;}
      if(tx<ty){if(tx<tz){if(best<=tx||!kx--)break;c+=sx;tx+=ax;}else{if(best<=tz||!kz--)break;c+=sz;tz+=az;}}
      else if(ty<tz){if(best<=ty||!ky--)break;c+=sy;ty+=ay;}else{if(best<=tz||!kz--)break;c+=sz;tz+=az;}}
    hitT=best;hitF=face===0?(dx>0?1:0):face===1?(dy>0?3:2):(dz>0?5:4);
    return hit;}
  const clear=(ax,ay,az,bx,by,bz)=>cast(ax,ay,az,bx-ax,by-ay,bz-az,.9999)<0;
  // the same for many points asking about one place: what stood in the way last time usually still does, so try that first
  function clearOf(last,slot,ax,ay,az,bx,by,bz){
    const b=last[slot],dx=bx-ax,dy=by-ay,dz=bz-az;
    if(b>=0){const B=G.B,p=b*6,ix=1/(dx||1e-30),iy=1/(dy||1e-30),iz=1/(dz||1e-30);
      let u=(B[p]-ax)*ix,v=(B[p+3]-ax)*ix,t0=u<v?u:v,t1=u<v?v:u;
      u=(B[p+1]-ay)*iy;v=(B[p+4]-ay)*iy;if(u>v){const s=u;u=v;v=s;}if(u>t0)t0=u;if(v<t1)t1=v;
      u=(B[p+2]-az)*iz;v=(B[p+5]-az)*iz;if(u>v){const s=u;u=v;v=s;}if(u>t0)t0=u;if(v<t1)t1=v;
      if(t0<=t1&&t1>1e-5&&t0<.9999)return false;}
    const h=cast(ax,ay,az,dx,dy,dz,.9999);last[slot]=h;return h<0;}
  // the patch of box b's face f that holds the point
  function patchAt(b,f,x,y,z){const g=G,q=b*6,i=q+f,B=g.B,a=f>>1,ua=a===0?2:0,va=a===1?2:1,p=[x,y,z];
    let u=((p[ua]-B[q+ua])/(B[q+3+ua]-B[q+ua])*g.cu[i])|0,v=((p[va]-B[q+va])/(B[q+3+va]-B[q+va])*g.cv[i])|0;
    if(u<0)u=0;else if(u>=g.cu[i])u=g.cu[i]-1;if(v<0)v=0;else if(v>=g.cv[i])v=g.cv[i]-1;
    return g.base[i]+u+g.cu[i]*v;}
  // what a ray from an open point sees: a patch, or a slice of the sky
  function look(ox,oy,oz,dx,dy,dz){const b=cast(ox,oy,oz,dx,dy,dz,1e9);
    if(b<0)return G.np+Math.min(BINS-1,((dy*.5+.5)*BINS)|0);
    const t=hitT,p=patchAt(b,hitF,ox+dx*t,oy+dy*t,oz+dz*t);G.used[p]=1;return p;}
  // is there a wall between two points? Tests the walls only: the points may lie inside furniture
  function wallBetween(ax,ay,az,bx,by,bz){const B=G.B,W=G.tall,dx=bx-ax,dy=by-ay,dz=bz-az;
    for(let i=0;i<W.length;i++){const p=W[i]*6;let t0=0,t1=1;
      for(let a=0;a<3;a++){const o0=a===0?ax:a===1?ay:az,d=a===0?dx:a===1?dy:dz;
        if(Math.abs(d)<1e-9){if(o0<=B[p+a]||o0>=B[p+3+a]){t0=2;break;}continue;}
        let u=(B[p+a]-o0)/d,v=(B[p+3+a]-o0)/d;if(u>v){const s=u;u=v;v=s;}if(u>t0)t0=u;if(v<t1)t1=v;if(t0>=t1)break;}
      if(t0<t1)return true;}
    return false;}

  /* ---------- the work, in slices ---------- */
  let deadline=0,stats={};
  const late=()=>now()>deadline;

  // which points are inside something, which neighbours they can see, and where hidden ones borrow their light
  function* classify(){
    const g=G,{X,Y,Z,nx,ny,nz,nc,B,solid,link,wallLink,src}=g,sx=1,sy=nx,sz=nx*ny,E=.004;
    for(let i=0;i<g.n;i++){const q=i*6,a0=[0,0,0],a1=[0,0,0];
      [X,Y,Z].forEach((A,a)=>{let s=0;while(s<A.n&&A.pts[s]<=B[q+a]+E)s++;let e=s;while(e<A.n&&A.pts[e]<B[q+3+a]-E)e++;a0[a]=s;a1[a]=e;});
      for(let c=a0[2];c<a1[2];c++)for(let b=a0[1];b<a1[1];b++)for(let a=a0[0];a<a1[0];a++)solid[a+sy*b+sz*c]=1;}
    // a point in a slit between cushions or behind a box sees nothing but dark: it counts as inside them
    const hid=[];
    for(let c=0,z=0;z<nz;z++)for(let y=0;y<ny;y++)for(let x=0;x<nx;x++,c++){if(solid[c])continue;const ax=X.pts[x],ay=Y.pts[y],az=Z.pts[z];let shut=0;
      for(let f=0;f<6&&shut+6-f>3;f++){const v=f&1?-1:1,a=f>>1;if(cast(ax,ay,az,a===0?v:0,a===1?v:0,a===2?v:0,.1)>=0)shut++;}
      if(shut>3)hid.push(c);
      if(!(c&255)&&late())yield;}
    hid.forEach(c=>{solid[c]=1;});
    const open=[],air=[];   // air: outdoors and away from every surface, so only the sky lights it
    const nearBox=(x,y,z,d)=>{for(let q=0;q<B.length;q+=6)if(x>B[q]-d&&x<B[q+3]+d&&y>B[q+1]-d&&y<B[q+4]+d&&z>B[q+2]-d&&z<B[q+5]+d)return true;return false;};
    for(let c=0,z=0;z<nz;z++){for(let y=0;y<ny;y++)for(let x=0;x<nx;x++,c++){const ax=X.pts[x],ay=Y.pts[y],az=Z.pts[z];
      if(!solid[c]){open.push(c);
        if(x<nx-1&&!solid[c+sx]&&clear(ax,ay,az,X.pts[x+1],ay,az)){link[c]|=1;link[c+sx]|=2;}
        if(y<ny-1&&!solid[c+sy]&&clear(ax,ay,az,ax,Y.pts[y+1],az)){link[c]|=4;link[c+sy]|=8;}
        if(z<nz-1&&!solid[c+sz]&&clear(ax,ay,az,ax,ay,Z.pts[z+1])){link[c]|=16;link[c+sz]|=32;}
        // outdoors: nothing above, or nothing below
        g.out[c]=cast(ax,ay,az,1e-4,1,1e-4,1e9)<0||cast(ax,ay,az,1e-4,-1,1e-4,1e9)<0?1:0;
        if(g.out[c]&&!nearBox(ax,ay,az,.4))air.push(open.pop());}
      if(x<nx-1&&wallBetween(ax,ay,az,X.pts[x+1],ay,az)){wallLink[c]|=1;wallLink[c+sx]|=2;}
      if(z<nz-1&&wallBetween(ax,ay,az,ax,ay,Z.pts[z+1])){wallLink[c]|=16;wallLink[c+sz]|=32;}}
      if(late())yield;}
    g.open=Int32Array.from(open);g.air=Int32Array.from(air);
    /* A face pointing one way reads the light arriving at the point in front of it, but its reading also takes in the point
       behind that one, which may lie inside the furniture or beneath a thin table top. Such a point takes the light for
       that direction from the next open one along it. */
    const stride=[sx,-sx,sy,-sy,sz,-sz],dims=[nx,ny,nz],axes=[X,Y,Z];
    for(let c=0;c<nc;c++){const p=[c%nx,(c/nx|0)%ny,c/sz|0];
      for(let f=0;f<6;f++){const a=f>>1,s=f&1?-1:1,bit=1<<f;
        if(solid[c]){let q=c,m=p[a],found=-2;
          for(let t=0;t<5;t++){if(!inside(m+s,dims[a]))break;if(wallLink[q]&bit&&!inWall(q))break;q+=stride[f];m+=s;if(!solid[q]){found=q*3;break;}}
          src[c*6+f]=found<0?-2:q;}
        else if(!(link[c]&bit)&&!(wallLink[c]&bit)&&inside(p[a]+s,dims[a])&&(link[c]&(1<<(f^1)))){
          // what is in the way, and does its far side read this point at all?
          const A=axes[a],d=Math.abs(A.pts[p[a]+s]-A.pts[p[a]]),v=[0,0,0];v[a]=s;
          const b=cast(X.pts[p[0]],Y.pts[p[1]],Z.pts[p[2]],v[0],v[1],v[2],d);
          if(b>=0&&(s>0?A.pts[p[a]+1]-B[b*6+3+a]:B[b*6+a]-A.pts[p[a]-1])>LIFT){const q=c+stride[f];if(!solid[q])src[c*6+f]=q;}}}
      if(!(c&255)&&late())yield;}
    function inside(i,n){return i>=0&&i<n;}
    function inWall(c){const x=X.pts[c%nx],y=Y.pts[(c/nx|0)%ny],z=Z.pts[c/sz|0];return g.tall.some(i=>{const q=i*6;return x>B[q]&&x<B[q+3]&&y>B[q+1]&&y<B[q+4]&&z>B[q+2]&&z<B[q+5];});}
  }

  /* rays aimed at the window glass: each pane is cut into pieces that look about equally large from the point */
  function* aim(){
    const g=G,{X,Y,Z,nx,ny,open}=g,sz=nx*ny,P=panes.map(p=>{const s=[p.x1-p.x0,p.y1-p.y0,p.z1-p.z0],a=s[0]<s[2]?(s[0]<s[1]?0:1):(s[2]<s[1]?2:1);
      const ua=a===0?2:0,va=a===1?2:1,l=[p.x0,p.y0,p.z0],h=[p.x1,p.y1,p.z1];return{a,ua,va,at:(l[a]+h[a])/2,u0:l[ua],u1:h[ua],v0:l[va],v1:h[va]};}).slice(0,30);
    g.panes=P;g.paneMask=new Int32Array(open.length);g.pStart=new Int32Array(open.length+1);
    let cap=open.length*12,m=0;const last=new Int32Array(P.length*9).fill(-1);g.pId=new Int32Array(cap);g.pW=new Float32Array(cap*3);g.pF=new Uint8Array(cap);
    const pos=[0,0,0],q=[0,0,0];
    for(let i=0;i<open.length;i++){const c=open[i];pos[0]=X.pts[c%nx];pos[1]=Y.pts[(c/nx|0)%ny];pos[2]=Z.pts[c/sz|0];g.pStart[i]=m;
      if(!g.out[c]){const set=setOf(c);
        for(let w=0;w<P.length;w++){const p=P[w],h=p.at-pos[p.a],ah=Math.abs(h);if(ah<.02)continue;
          const du=Math.max(p.u0-pos[p.ua],0,pos[p.ua]-p.u1),dv=Math.max(p.v0-pos[p.va],0,pos[p.va]-p.v1),near=Math.max(.35,Math.hypot(ah,du,dv));
          // can it be seen at all? Its middle and near the corners
          let seen=false;for(let t=0;t<9&&!seen;t++){q[p.a]=p.at;q[p.ua]=p.u0+(p.u1-p.u0)*(.06+.44*(t%3));q[p.va]=p.v0+(p.v1-p.v0)*(.06+.44*(t/3|0));
            seen=clearOf(last,w*9+t,pos[0],pos[1],pos[2],q[0],q[1],q[2]);}
          if(!seen)continue;
          g.paneMask[i]|=1<<w;
          const nu=Math.max(2,Math.min(6,Math.ceil((p.u1-p.u0)/(near*.45)))),nv=Math.max(2,Math.min(6,Math.ceil((p.v1-p.v0)/(near*.45))));
          const ju=(.5+set*.7548776662466927)%1,jv=(.5+set*.5698402909980532)%1,area=(p.u1-p.u0)*(p.v1-p.v0)/(nu*nv);
          if(m+36>cap){cap*=2;const I=new Int32Array(cap),W=new Float32Array(cap*3),F=new Uint8Array(cap);I.set(g.pId);W.set(g.pW);F.set(g.pF);g.pId=I;g.pW=W;g.pF=F;}
          for(let a=0;a<nu;a++)for(let b=0;b<nv;b++){
            q[p.a]=h;q[p.ua]=p.u0+(p.u1-p.u0)*(a+ju)/nu-pos[p.ua];q[p.va]=p.v0+(p.v1-p.v0)*(b+jv)/nv-pos[p.va];
            const r2=q[0]*q[0]+q[1]*q[1]+q[2]*q[2],r=Math.sqrt(r2),dx=q[0]/r,dy=q[1]/r,dz=q[2]/r;
            const hit=cast(pos[0],pos[1],pos[2],dx,dy,dz,1e9);if(hit>=0&&hitT<r-.03)continue;   // something stands before the window
            // the solid angle of the piece over pi: light times this times the cosine adds up to the light on a surface
            const wt=area*ah/r/(r2+area*.32)/Math.PI;let id;
            if(hit<0)id=g.np+Math.min(BINS-1,((dy*.5+.5)*BINS)|0);else{id=patchAt(hit,hitF,pos[0]+dx*hitT,pos[1]+dy*hitT,pos[2]+dz*hitT);g.used[id]=1;}
            g.pId[m]=id;g.pW[m*3]=Math.abs(dx)*wt;g.pW[m*3+1]=Math.abs(dy)*wt;g.pW[m*3+2]=Math.abs(dz)*wt;g.pF[m]=(dx>0?0:1)|(dy>0?0:2)|(dz>0?0:4);m++;}}}
      if(!(i&15)&&late())yield;}
    g.pStart[open.length]=m;g.pN=m;}
  function setOf(c){const g=G,x=c%g.nx,y=(c/g.nx|0)%g.ny,z=c/(g.nx*g.ny)|0;return x%3+3*(y%3)+9*(z%3);}

  // one more round of rays all around every point
  function* spread(){
    const g=G,{X,Y,Z,nx,ny,open}=g,sz=nx*ny,j0=g.rays;
    if(!g.hit)g.hit=new Int32Array(open.length*RAYS);
    for(let i=0;i<open.length;i++){const c=open[i];if(j0&&g.out[c])continue;   // one round is enough outdoors
      const x=X.pts[c%nx],y=Y.pts[(c/nx|0)%ny],z=Z.pts[c/sz|0],set=setOf(c),mask=g.paneMask[i];
      for(let j=j0;j<j0+CHUNK;j++){const d=dirAt(set,j)*3,dx=DIR[d],dy=DIR[d+1],dz=DIR[d+2];let id=look(x,y,z,dx,dy,dz);
        // light through a pane was already counted by the rays aimed at it
        if(mask){const t0=id<g.np?hitT:1e9;for(let w=0;w<g.panes.length;w++){if(!(mask&(1<<w)))continue;const p=g.panes[w],da=p.a===0?dx:p.a===1?dy:dz,t=(p.at-(p.a===0?x:p.a===1?y:z))/da;
          if(!(t>0&&t<=t0))continue;const u=(p.ua===0?x+dx*t:z+dz*t),v=(p.va===1?y+dy*t:z+dz*t);
          if(u>p.u0&&u<p.u1&&v>p.v0&&v<p.v1){id=-1;break;}}}
        g.hit[i*RAYS+j]=id;}
      if(!(i&7)&&late())yield;}
    g.rays=j0+CHUNK;}

  // the sun on each patch, by shadow rays spread over it
  function* sunlight(){
    const g=G,[dx,dy,dz]=light.sun,C=light.sunC,on=C[0]+C[1]+C[2]>1e-4,sig=light.sun.join()+C.join()+g.rays;
    if(g.sunSig===sig)return;
    const dirSig=light.sun.join()+g.rays;if(!g.sunHit)g.sunHit=new Float32Array(g.np);
    if(on&&g.sunDir!==dirSig){const q=[0,0,0],B=g.B;
      for(let i=0;i<g.n*6;i++){const f=i%6,a=f>>1,s=f&1?-1:1,cos=s*(a===0?dx:a===1?dy:dz),b=(i/6|0)*6,ua=a===0?2:0,va=a===1?2:1,nu=g.cu[i],nv=g.cv[i];
        const du=(B[b+3+ua]-B[b+ua])/nu,dv=(B[b+3+va]-B[b+va])/nv,m=du*dv<.02?2:3;
        for(let p=0;p<nu*nv;p++){const id=g.base[i]+p;let lit=0;
          if(cos>.002&&g.used[id]){q[a]=(s>0?B[b+3+a]:B[b+a])+s*.004;
            for(let e=0;e<m*m;e++){q[ua]=B[b+ua]+du*(p%nu+(e%m+.5)/m);q[va]=B[b+va]+dv*((p/nu|0)+((e/m|0)+.5)/m);if(cast(q[0],q[1],q[2],dx,dy,dz,1e9)<0)lit++;}
            lit*=cos/(m*m);}
          g.sunHit[id]=lit;}
        if(!(i&3)&&late())yield;}
      g.sunDir=dirSig;}
    for(let p=0;p<g.np;p++){const v=on?g.sunHit[p]:0;g.sun[p*3]=v*C[0];g.sun[p*3+1]=v*C[1];g.sun[p*3+2]=v*C[2];}
    g.sunSig=sig;}

  // the lamps, on each patch and straight to each point, with their shadows
  function* lamplight(){
    const g=G,L=light.lamps,sig=JSON.stringify(L)+g.rays;if(g.lampSig===sig)return;
    const{X,Y,Z,nx,ny,open,B,D}=g,sz=nx*ny;
    const lp=new Float32Array(g.np*3),ld=new Float32Array(D.length);
    const fall=(l,d)=>Math.pow(Math.max(0,1-d/l.range),l.decay);
    // a lamp has a size: two points of it stand for the whole, for softer shadows
    const OFF=[[.09,.02,.05],[-.09,-.02,-.05]],last=new Int32Array(2);
    for(const l of L){if(l.color[0]+l.color[1]+l.color[2]<1e-4)continue;last.fill(-1);
      for(let p=0;p<g.np;p++){if(!g.used[p])continue;const b=g.pBox[p]*6,f=g.pFace[p],i=b+f,a=f>>1,s=f&1?-1:1,ua=a===0?2:0,va=a===1?2:1,e=p-g.base[i],q=[0,0,0];
        q[a]=(s>0?B[b+3+a]:B[b+a])+s*.004;q[ua]=B[b+ua]+(B[b+3+ua]-B[b+ua])*(e%g.cu[i]+.5)/g.cu[i];q[va]=B[b+va]+(B[b+3+va]-B[b+va])*((e/g.cu[i]|0)+.5)/g.cv[i];
        const v=[l.x-q[0],l.y-q[1],l.z-q[2]],d=Math.hypot(v[0],v[1],v[2]);if(d>=l.range||v[a]*s<=0)continue;
        let vis=0;for(let h=0;h<2;h++)if(clearOf(last,h,q[0],q[1],q[2],l.x+OFF[h][0],l.y+OFF[h][1],l.z+OFF[h][2]))vis+=.5;if(!vis)continue;
        const w=vis*fall(l,d)*v[a]*s/d;for(let h=0;h<3;h++)lp[p*3+h]+=l.color[h]*w;
        if(!(p&63)&&late())yield;}
      for(let i=0;i<open.length;i++){const c=open[i],x=X.pts[c%nx],y=Y.pts[(c/nx|0)%ny],z=Z.pts[c/sz|0],v=[l.x-x,l.y-y,l.z-z],d=Math.hypot(v[0],v[1],v[2]);if(d>=l.range)continue;
        let vis=0;for(let h=0;h<2;h++)if(clearOf(last,h,x,y,z,l.x+OFF[h][0],l.y+OFF[h][1],l.z+OFF[h][2]))vis+=.5;if(!vis)continue;
        const w=vis*fall(l,d)/Math.max(d,.05);
        for(let a=0;a<3;a++){const e=c*18+(a*2+(v[a]>0?0:1))*3,u=Math.abs(v[a])*w;for(let h=0;h<3;h++)ld[e+h]+=l.color[h]*u;}
        if(!(i&31)&&late())yield;}}
    g.lamp=lp;g.D=ld;g.lampSig=sig;}

  function sky(){const g=G,R=g.R,L=light;
    for(let i=0;i<BINS;i++){const y=(i+.5)/BINS*2-1,o=(g.np+i)*3;
      for(let h=0;h<3;h++)R[o+h]=y>0?L.hor[h]+(L.zen[h]-L.hor[h])*Math.pow(y,.6):L.gnd[h]+(L.hor[h]-L.gnd[h])*Math.max(0,1+y*8);}}

  // the light each patch sends out: its own glow, and its colour times what falls on it
  function shine(){
    const g=G,{X,Y,Z,nx,ny,nz,B,J,R}=g,sz=nx*ny,q=[0,0,0];
    for(let b=0;b<g.n;b++){const col=boxes[b].c,glow=boxes[b].glow;
      for(let f=0;f<6;f++){const i=b*6+f,a=f>>1,s=f&1?-1:1,ua=a===0?2:0,va=a===1?2:1,nu=g.cu[i],nv=g.cv[i],o=b*6;
        for(let e=0;e<nu*nv;e++){const p=g.base[i]+e;if(!g.used[p])continue;
          q[a]=(s>0?B[o+3+a]:B[o+a])+s*LIFT;q[ua]=B[o+ua]+(B[o+3+ua]-B[o+ua])*(e%nu+.5)/nu;q[va]=B[o+va]+(B[o+3+va]-B[o+va])*((e/nu|0)+.5)/nv;
          const x=onAxis(X,q[0]),y=onAxis(Y,q[1]),z=onAxis(Z,q[2]),x0=Math.min(nx-2,x|0),y0=Math.min(ny-2,y|0),z0=Math.min(nz-2,z|0),u=x-x0,v=y-y0,w=z-z0;
          let r0=0,r1=0,r2=0;
          for(let m=0;m<8;m++){const t=(m&1?u:1-u)*(m&2?v:1-v)*(m&4?w:1-w);if(t<=0)continue;
            const c=((x0+(m&1))+nx*(y0+(m>>1&1))+sz*(z0+(m>>2)))*18+f*3;r0+=J[c]*t;r1+=J[c+1]*t;r2+=J[c+2]*t;}
          const h=p*3;
          R[h]=col[0]*(r0+g.sun[h]+g.lamp[h])+(glow?glow[0]:0);R[h+1]=col[1]*(r1+g.sun[h+1]+g.lamp[h+1])+(glow?glow[1]:0);R[h+2]=col[2]*(r2+g.sun[h+2]+g.lamp[h+2])+(glow?glow[2]:0);}}}}

  // the light arriving at open points i0..i1 along their remembered rays, into A: all round, and through the glass
  const acc=new Float64Array(18),norms=[];
  function normOf(set,n){const key=set*8+n/CHUNK;let w=norms[key];if(w)return w;w=norms[key]=new Float32Array(6);
    for(let j=0;j<n;j++){const d=dirAt(set,j)*3;for(let a=0;a<3;a++){const v=DIR[d+a];w[a*2+(v>0?0:1)]+=Math.abs(v);}}
    for(let f=0;f<6;f++)w[f]=1/w[f];return w;}
  function gather(i0,i1,A,W){
    const g=G,R=g.R,hit=g.hit,open=g.open,pId=g.pId,pW=g.pW,pF=g.pF;
    for(let i=i0;i<i1;i++){const c=open[i],set=setOf(c),n=g.out[c]?CHUNK:g.rays,w=normOf(set,n),o=c*18;acc.fill(0);
      for(let j=0,h=i*RAYS;j<n;j++,h++){const id=hit[h]*3;if(id<0)continue;
        const d=dirAt(set,j)*3,r=R[id],gg=R[id+1],b=R[id+2];let x=DIR[d],y=DIR[d+1],z=DIR[d+2],e=0;
        if(x<0){x=-x;e=3;}acc[e]+=r*x;acc[e+1]+=gg*x;acc[e+2]+=b*x;
        e=6;if(y<0){y=-y;e=9;}acc[e]+=r*y;acc[e+1]+=gg*y;acc[e+2]+=b*y;
        e=12;if(z<0){z=-z;e=15;}acc[e]+=r*z;acc[e+1]+=gg*z;acc[e+2]+=b*z;}
      for(let f=0;f<6;f++){const s=w[f];A[o+f*3]=acc[f*3]*s;A[o+f*3+1]=acc[f*3+1]*s;A[o+f*3+2]=acc[f*3+2]*s;}
      acc.fill(0);
      for(let h=g.pStart[i],e1=g.pStart[i+1];h<e1;h++){const id=pId[h]*3,r=R[id],gg=R[id+1],b=R[id+2],m=pF[h],q=h*3,x=pW[q],y=pW[q+1],z=pW[q+2];
        let e=m&1?3:0;acc[e]+=r*x;acc[e+1]+=gg*x;acc[e+2]+=b*x;
        e=m&2?9:6;acc[e]+=r*y;acc[e+1]+=gg*y;acc[e+2]+=b*y;
        e=m&4?15:12;acc[e]+=r*z;acc[e+1]+=gg*z;acc[e+2]+=b*z;}
      for(let f=0;f<18;f++)W[o+f]=acc[f];}}

  // average each point with the neighbours it can see, along one axis; `mid` is the weight of the point itself
  function blur(src,dst,stride,bitUp,mid){const g=G,open=g.open,link=g.link,s18=stride*18;
    for(let i=0;i<open.length;i++){const c=open[i],o=c*18,l=link[c],up=l&bitUp,dn=l&(bitUp<<1);
      if(up&&dn){const w=1/(mid+2);for(let f=0;f<18;f++)dst[o+f]=(src[o+f]*mid+src[o+f+s18]+src[o+f-s18])*w;}
      else if(up){const w=1/(mid+1);for(let f=0;f<18;f++)dst[o+f]=(src[o+f]*mid+src[o+f+s18])*w;}
      else if(dn){const w=1/(mid+1);for(let f=0;f<18;f++)dst[o+f]=(src[o+f]*mid+src[o+f-s18])*w;}
      else for(let f=0;f<18;f++)dst[o+f]=src[o+f];}}

  // hidden points borrow (see classify)
  function borrow(J){const g=G,src=g.src,solid=g.solid,nc=g.nc;
    for(let c=0;c<nc;c++)for(let f=0;f<6;f++){let s=src[c*6+f];if(s<0)continue;
      for(let t=0;t<4&&src[s*6+f]>=0;t++)s=src[s*6+f];
      const a=(c*6+f)*3,b=(s*6+f)*3;J[a]=J[b];J[a+1]=J[b+1];J[a+2]=J[b+2];}
    for(let c=0;c<nc;c++){if(!solid[c])continue;let m0=0,m1=0,m2=0,n=0;
      for(let f=0;f<6;f++)if(src[c*6+f]>=0){const a=(c*6+f)*3;m0+=J[a];m1+=J[a+1];m2+=J[a+2];n++;}
      n=n?.7/n:0;for(let f=0;f<6;f++)if(src[c*6+f]<0){const a=(c*6+f)*3;J[a]=m0*n;J[a+1]=m1*n;J[a+2]=m2*n;}}}

  // one bounce: patches shine, points gather. Returns how much the light changed and how much there is
  let W=null,change=0,total=0;
  function* bounce(){
    const g=G,{nx,ny}=g,sz=nx*ny;shine();if(late())yield;
    if(!W||W.length!==g.J.length)W=new Float32Array(g.J.length);
    for(let i=0;i<g.open.length;i+=128){gather(i,Math.min(g.open.length,i+128),g.A,W);if(late())yield;}
    const t=g.tmp;
    blur(g.A,t,1,1,1);blur(t,g.A,nx,4,1);if(late())yield;blur(g.A,t,sz,16,1);   // t: the light from all round
    blur(W,g.A,1,1,2);blur(g.A,W,nx,4,2);if(late())yield;blur(W,g.A,sz,16,2);   // A: through the glass
    const J=g.J,D=g.D;let dif=0,sum=0;
    for(let i=0;i<g.open.length;i++){const o=g.open[i]*18,o1=o+18;for(let f=o;f<o1;f++){const v=t[f]+g.A[f]+D[f];dif+=v-J[f];sum+=v;J[f]=v;}}
    // the air sees sky all round: light from the slices, weighed by how squarely they face each direction
    if(g.air.length){const a=new Float32Array(18),R=g.R;
      for(let i=0;i<BINS;i++){const y=(i+.5)/BINS*2-1,o=(g.np+i)*3,side=Math.sqrt(1-y*y)*2/Math.PI/BINS*2,up=Math.abs(y)*4/BINS;
        for(let h=0;h<3;h++){a[h]+=R[o+h]*side;a[(y>0?6:9)+h]+=R[o+h]*up;}}
      for(let h=0;h<3;h++)a[3+h]=a[12+h]=a[15+h]=a[h];
      for(let i=0;i<g.air.length;i++)J.set(a,g.air[i]*18);}
    borrow(J);change=dif;total=sum;}

  // several bounces, then the rest of the series at once: each bounce adds about the same share of the one before
  function* bounces(n){let last=0;const g=G;
    for(let i=0;i<n;i++){let was=null;if(i===n-1&&n>2)was=g.J.slice();
      last=change;yield* bounce();
      if(was){const r=last?change/last:0;if(r>.05&&r<.9){const k=r/(1-r),J=g.J;for(let f=0;f<J.length;f++){const v=J[f]+(J[f]-was[f])*k;J[f]=v>0?v:0;}}}
      if(late())yield;}}

  /* ---------- pictures ---------- */
  // shown: what the GPU has. It eases toward the newest answer, so nothing jumps
  let vol=null,shown=null,easeT=0,easing=false,frame=null,tabled=null;
  function newVolume(){
    const g=G,old=frame,was=shown;frame={X:g.X,Y:g.Y,Z:g.Z};shown=new Float32Array(g.nc*18);
    if(old&&was){   // the last picture, read at the new points
      const{nx,ny,nz}=g,ox=old.X.n,oy=old.Y.n,oz=old.Z.n,U3=[0,1,2].map(a=>{const A=[g.X,g.Y,g.Z][a],O=[old.X,old.Y,old.Z][a];return Float32Array.from(A.pts,p=>onAxis(O,p));});
      for(let c=0,z=0;z<nz;z++)for(let y=0;y<ny;y++)for(let x=0;x<nx;x++,c++){const a=U3[0][x],b=U3[1][y],d=U3[2][z],x0=Math.min(ox-2,a|0),y0=Math.min(oy-2,b|0),z0=Math.min(oz-2,d|0),u=a-x0,v=b-y0,w=d-z0;
        for(let m=0;m<8;m++){const t=(m&1?u:1-u)*(m&2?v:1-v)*(m&4?w:1-w);if(t<=.001)continue;const q=((x0+(m&1))+ox*((y0+(m>>1&1))+oy*(z0+(m>>2))))*18;for(let f=0;f<18;f++)shown[c*18+f]+=was[q+f]*t;}}
      g.J.set(shown);}
  }
  function upload(){
    const g=frame,nx=g.X.n,ny=g.Y.n,nz=g.Z.n;
    if(!vol||vol.image.width!==nx||vol.image.height!==ny*6||vol.image.depth!==nz){
      if(vol)vol.dispose();vol=new T.DataTexture3D(new Uint16Array(nx*ny*nz*24),nx,ny*6,nz);
      vol.format=T.RGBAFormat;vol.type=T.HalfFloatType;vol.minFilter=vol.magFilter=T.LinearFilter;vol.generateMipmaps=false;vol.half=new Uint16Array(nx*ny*nz*18);vol.even=new Float32Array(nx*ny*nz*18);
      vol.unpackAlignment=8;U.dlVol.value=vol;U.dlNum.value.set(nx,ny,nz);}
    if(tabled!==g){tabled=g;   // the points may have moved without there being more of them
      const D=lutTex.image.data;[g.X,g.Y,g.Z].forEach((A,a)=>{for(let t=0;t<LUT;t++)D[t*4+a]=half(A.table[t]/(A.n-1)-(t+.5)/LUT);});lutTex.needsUpdate=true;}
    const h=vol.half,d=vol.image.data,E=vol.even;
    // a photographer opens up the dark end of a room: light below 1 is raised, above 1 lowered, by the same power
    if(even>0)for(let i=0;i<shown.length;i+=3){const r=shown[i],g=shown[i+1],b=shown[i+2],m=.3*r+.6*g+.1*b,s=m>1e-4?Math.pow(m,-even):0;E[i]=r*s;E[i+1]=g*s;E[i+2]=b*s;}
    toHalf(even>0?E:shown,h,h.length);
    for(let c=0,z=0;z<nz;z++)for(let y=0;y<ny;y++)for(let x=0;x<nx;x++,c++)for(let f=0;f<6;f++){const a=(x+nx*(f*ny+y+6*ny*z))*4,b=(c*6+f)*3;d[a]=h[b];d[a+1]=h[b+1];d[a+2]=h[b+2];}
    vol.needsUpdate=true;}
  function ease(all){
    const t=now(),J=G.J,w=all||!ready?1:Math.min(1,1-Math.exp(-Math.min(60,t-easeT)/90));easeT=t;
    let far=0;for(let i=0;i<shown.length;i++){const d=J[i]-shown[i];shown[i]+=d*w;const e=d<0?-d:d;if(e>far)far=e;}
    if(far*(1-w)<.004){shown.set(J);easing=false;}
    upload();ready=true;showK();}

  /* ---------- the order of work ---------- */
  let job=null,picture=false;
  function* work(){
    const t0=now();
    if(newShapes){newShapes=newColours=newLight=false;stats={};
      build();newVolume();yield* classify();stats.classify=now()-t0;
      yield* aim();stats.aim=now()-t0;
      for(let r=0;r<RAYS;r+=CHUNK){yield* spread();
        if(r===CHUNK&&RAYS>32)continue;   // pictures after the first, third and last rounds
        newLight=newColours=false;   // before the work, or a change in the middle of it would be lost
        sky();yield* sunlight();yield* lamplight();
        yield* bounces(r===0?(frame&&ready?2:3):r===RAYS-CHUNK?4:2);picture=true;stats['round'+r]=now()-t0;yield;}}
    // sun, sky, lamps or colours alone: the rays are kept
    while((newLight||newColours)&&!newShapes){newLight=newColours=false;const t1=now();
      sky();yield* sunlight();yield* lamplight();yield* bounces(3);picture=true;stats.light=now()-t1;yield;
      // from night to day the first picture still holds some of the old light
      for(let i=0;i<3&&Math.abs(change)>total*.004&&!newLight&&!newColours&&!newShapes;i++){yield* bounces(3);picture=true;yield;}}
  }
  function trouble(e){console.warn('Daylight stopped:',e);ok=false;job=null;easing=false;showK();}
  function run(ms){
    if(!ok)return false;let drew=false;
    try{
      deadline=now()+ms;
      if(newShapes&&job&&boxes.length)job=null;   // the old shapes no longer matter
      if(!job&&boxes.length&&(newShapes||((newLight||newColours)&&G)))job=work();
      while(job&&!late()){const r=job.next();if(r.done)job=null;if(picture){picture=false;easing=true;if(!ready)easeT=now();if(!ready){ease(true);drew=true;}}}
      if(easing&&ms!==Infinity){ease(false);drew=true;}
    }catch(e){trouble(e);}
    return drew;}

  /* ---------- materials ---------- */
  function patch(m){
    if(!m||!m.isMeshStandardMaterial||!ok||mine.get(m)===m.onBeforeCompile)return m;
    const before=m.onBeforeCompile,key=m.customProgramCacheKey?m.customProgramCacheKey.bind(m):()=>'',named=key();
    const hook=function(shader,r){if(before)before.call(m,shader,r);inject(shader,lite);};
    m.onBeforeCompile=hook;mine.set(m,hook);
    m.customProgramCacheKey=()=>(lite?'daylight-lite|':'daylight|')+named;
    m.needsUpdate=true;return m;}

  const num=v=>v.map(x=>+x||0),same=(a,b)=>a.length===b.length&&a.every((v,i)=>Math.abs(v-b[i])<1e-5);
  const dl={
    get ok(){return ok;},get busy(){return ok&&(!!job||easing||((newShapes||newColours)&&boxes.length>0)||(newLight&&!!G));},
    get k(){return k;},set k(v){k=Math.max(0,Math.min(1,+v||0));showK();},
    // 0 leaves the light as worked out; toward 1 the rooms get evenly lit, as in an interior photograph
    get even(){return even;},set even(v){even=Math.max(0,Math.min(1,+v||0));if(ready&&frame&&ok)upload();},
    patch,
    setBoxes(list,glass){
      const r3=v=>Math.round(v*1000)/1000,shape=[],col=[];
      const L=list.filter(b=>b.x1>b.x0&&b.y1>b.y0&&b.z1>b.z0&&b.x1>min[0]-2&&b.x0<max[0]+2&&b.z1>min[2]-2&&b.z0<max[2]+2).map(b=>{
        // no paint sends back everything: bright colours are held at 86%, or light would go round for ever
        const c=num(b.color||[.6,.6,.6]),t=Math.max(c[0],c[1],c[2]),s=t>.86?.86/t:1,q={x0:b.x0,y0:b.y0,z0:b.z0,x1:b.x1,y1:b.y1,z1:b.z1,c:c.map(v=>v*s),glow:b.glow?num(b.glow):null};
        shape.push(r3(b.x0),r3(b.y0),r3(b.z0),r3(b.x1),r3(b.y1),r3(b.z1));col.push(q.c.map(r3).join(),q.glow?q.glow.map(r3).join():'');return q;});
      const P=(glass||[]).map(p=>({x0:p.x0,y0:p.y0,z0:p.z0,x1:p.x1,y1:p.y1,z1:p.z1}));
      const sig=shape.join()+'|'+P.map(p=>[p.x0,p.y0,p.z0,p.x1,p.y1,p.z1].map(r3).join()).join(),cs=col.join();
      if(sig===shapeSig&&cs===boxSig)return false;
      boxes=L;panes=P;if(sig!==shapeSig)newShapes=true;else newColours=true;
      shapeSig=sig;boxSig=cs;return true;},
    setSun(d,c){d=num(d);c=num(c);const l=Math.hypot(d[0],d[1],d[2])||1;d=d.map(v=>v/l);if(same(d,light.sun)&&same(c,light.sunC))return;light.sun=d;light.sunC=d[1]>0?c:[0,0,0];newLight=true;},
    setSky(z,h,g){z=num(z);h=num(h);g=num(g);if(same(z,light.zen)&&same(h,light.hor)&&same(g,light.gnd))return;light.zen=z;light.hor=h;light.gnd=g;newLight=true;},
    setLamps(list){const L=(list||[]).map(l=>({x:+l.x,y:+l.y,z:+l.z,color:num(l.color),range:l.range||6.5,decay:l.decay||1.4}));
      if(JSON.stringify(L)===JSON.stringify(light.lamps))return;light.lamps=L;newLight=true;},
    step(ms){return run(ms===undefined?6:ms);},
    finish(){if(!ok)return false;if(!job&&!easing&&!newShapes&&!newColours&&!newLight)return false;
      run(Infinity);if(ok&&G&&shown){try{easing=true;ease(true);}catch(e){trouble(e);}}return ok;},
    // for tests: sizes and times
    get stats(){const g=G||{};return Object.assign({points:g.nc,open:g.open?g.open.length:0,grid:[g.nx,g.ny,g.nz],boxes:boxes.length,patches:g.np,aimed:g.pN,rays:g.rays},stats);},
    // the light at a place on a surface facing n, as the shader reads it
    probe(p,n){if(!frame)return null;const A=[frame.X,frame.Y,frame.Z],q=p.map((v,a)=>onAxis(A[a],v+n[a]*LIFT)),r=[0,0,0],nx=A[0].n,ny=A[1].n;
      for(let a=0;a<3;a++)for(let m=0;m<8;m++){let t=n[a]*n[a],c=0;[1,nx,nx*ny].forEach((s,b)=>{const i=Math.min(A[b].n-2,q[b]|0),u=q[b]-i;t*=m>>b&1?u:1-u;c+=(i+(m>>b&1))*s;});
        if(t>0)for(let h=0;h<3;h++)r[h]+=shown[(c*6+a*2+(n[a]>0?0:1))*3+h]*t;}
      return r;},
    dispose(){if(live!==dl)return;live=null;ok=false;job=null;easing=false;showK();if(vol)vol.dispose();vol=G=shown=W=frame=null;U.dlVol.value=blank;}
  };
  return live=dl;};

/* boxes from meshes: furniture, one box a mesh. A mesh that does not fill its own box (a table top with its legs, a round
   vase) gets a smaller one with the same outline seen from the side, from the front and from above, so that things cast
   about the shade they should. Small and spindly parts are left out.
   skip(mesh): true to leave one out; max: at most so many, the largest first. */
const shapes=new WeakMap(),means=new WeakMap();
// the average colour of a picture, linear
function mean(t){if(!t||!t.image)return[1,1,1];const had=means.get(t);if(had&&had.v===t.version)return had.m;   // a rug or print is drawn again in a new palette's colours
  let m=[1,1,1];
  try{const c=document.createElement('canvas');c.width=c.height=16;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(t.image,0,0,16,16);
    const d=g.getImageData(0,0,16,16).data,q=new T.Color();let r=0,s=0,b=0;
    for(let i=0;i<1024;i+=4){q.setRGB(d[i]/255,d[i+1]/255,d[i+2]/255).convertSRGBToLinear();r+=q.r;s+=q.g;b+=q.b;}m=[r/256,s/256,b/256];}catch(e){}
  means.set(t,{v:t.version,m});return m;}
function shapeOf(o){
  const e=o.matrixWorld.elements,key=[0,1,2,4,5,6,8,9,10].map(i=>e[i].toFixed(3)).join(),had=shapes.get(o.geometry);if(had&&had.key===key)return had;
  const p=o.geometry.attributes.position,ix=o.geometry.index,n=ix?ix.count:p.count,v=new T.Vector3(),q=new Float32Array(9),lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9],A=[0,0,0],m=[0,0,0];let all=0;
  for(let i=0;i<n;i+=3){for(let c=0;c<3;c++){const j=ix?ix.getX(i+c):i+c,x=p.getX(j),y=p.getY(j),z=p.getZ(j);
      for(let a=0;a<3;a++){const w=e[a]*x+e[4+a]*y+e[8+a]*z;q[c*3+a]=w;if(w<lo[a])lo[a]=w;if(w>hi[a])hi[a]=w;}}
    const ux=q[3]-q[0],uy=q[4]-q[1],uz=q[5]-q[2],vx=q[6]-q[0],vy=q[7]-q[1],vz=q[8]-q[2],nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx,s=Math.sqrt(nx*nx+ny*ny+nz*nz);
    A[0]+=Math.abs(nx)/4;A[1]+=Math.abs(ny)/4;A[2]+=Math.abs(nz)/4;all+=s;for(let a=0;a<3;a++)m[a]+=s*(q[a]+q[3+a]+q[6+a])/3;}
  const d=[0,1,2].map(a=>Math.max(1e-4,hi[a]-lo[a])),cov=[A[0]/(d[1]*d[2]),A[1]/(d[0]*d[2]),A[2]/(d[0]*d[1])].map(c=>Math.max(1e-3,Math.min(1,c)));
  const r={key,lo:[0,0,0],hi:[0,0,0]};
  for(let a=0;a<3;a++){const s=Math.min(1,Math.sqrt(cov[(a+1)%3]*cov[(a+2)%3]/cov[a])),h=d[a]*s/2,c=Math.max(lo[a]+h,Math.min(hi[a]-h,m[a]/(all||1)));r.lo[a]=c-h;r.hi[a]=c+h;}
  shapes.set(o.geometry,r);return r;}
window.Daylight.boxes=function(group,opt){
  opt=opt||{};const out=[];group.updateWorldMatrix(true,true);
  (function walk(o){if(!o.visible||(opt.skip&&opt.skip(o)))return;
    const m=o.material;
    if(o.isMesh&&m&&m.isMeshStandardMaterial&&!m.transparent&&o.geometry&&o.geometry.attributes.position){
      const s=shapeOf(o),e=o.matrixWorld.elements,d=[0,1,2].map(a=>s.hi[a]-s.lo[a]),t=d.slice().sort((a,b)=>a-b);
      if(t[1]>=.09&&t[1]*t[2]>=.03){
        const c=mean(m.map),b={x0:s.lo[0]+e[12],y0:s.lo[1]+e[13],z0:s.lo[2]+e[14],x1:s.hi[0]+e[12],y1:s.hi[1]+e[13],z1:s.hi[2]+e[14],color:[m.color.r*c[0],m.color.g*c[1],m.color.b*c[2]],size:t[1]*t[2]};
        if(t[0]<.004){const a=d.indexOf(t[0]),k=['x','y','z'][a];b[k+'0']-=.002;b[k+'1']+=.002;}   // flat things need some thickness
        const E=m.emissive,k=m.emissiveIntensity||0;
        // only large things light a room here (a TV): the rays would find small ones by chance, so those belong in setLamps
        if(E&&k*(E.r+E.g+E.b)>.02&&b.size>.25){const f=mean(m.emissiveMap);b.glow=[E.r*k*f[0],E.g*k*f[1],E.b*k*f[2]];}
        out.push(b);}}
    o.children.forEach(walk);})(group);
  if(opt.max&&out.length>opt.max){out.sort((a,b)=>b.size-a.size);out.length=opt.max;}
  return out;};
})();
