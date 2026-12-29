/* Takes a flat's pictures for the front page and for link previews. Take them again after changing the flat or its first look.
   In a large window, open the flat in its first look (studio.html?flat=a&look=original), paste this into the browser's console, press Enter,
     document.head.append(Object.assign(document.createElement('script'),{src:'flats/photos.js'}))
   and move the files it saves to flats/photos/. The browser may ask once whether the page may save several files.
   <flat>-<room>.jpg is each room from the spot you stand at when you go there, <flat>-plan.jpg the furnished plan at 100 pixels a
   metre with 30 cm of ground round it (home.js counts on both), and <flat>-share.jpg the picture of a shared link.
   share.jpg, for links to the front page, is not made here: it is put together by hand, 1200 by 630, from the 3D plan view of the
   flats, both at one scale. */
window.flatPhotos=async function(){
  const B=window.Bair,k=B.FLATKEY,out={},wait=ms=>new Promise(r=>setTimeout(r,ms)),pose=p=>({x:p.cam.x,z:p.cam.z,yaw:p.cam.yaw,pit:p.cam.pit});
  B.setTod(14);await wait(500);
  for(const p of B.places){out[k+'-'+p.key]=B.shotFrom(pose(p),1400,1050,24);await wait(30);}
  out[k+'-share']=B.shotFrom(pose(B.places.find(p=>p.key===B.FLAT.home)),1200,630,24);
  B.setView('plan2');await wait(2600);
  const who=window.__apt.person&&window.__apt.person.group;
  if(who){Object.defineProperty(who,'visible',{configurable:true,enumerable:true,get:()=>false,set(){}});B.shadowsChanged();}   // nobody stands in the plan
  await wait(300);
  const b=B.FLAT.bounds,m=.3,w=b[2]-b[0]+m*2,h=b[3]-b[1]+m*2,S=1700,big=B.shot(S,S,24),c=B.camera,r=B.renderer.domElement,
    s=r.height/(2*c.position.y*Math.tan(c.fov*Math.PI/360))*Math.max(S/r.width,S/r.height);   // pixels a metre on the floor
  const plan=out[k+'-plan']=document.createElement('canvas');plan.width=Math.round(w*100);plan.height=Math.round(h*100);
  const g=plan.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(big,S/2+(b[0]-m-c.position.x)*s,S/2+(b[1]-m-c.position.z)*s,w*s,h*s,0,0,plan.width,plan.height);
  if(who)Object.defineProperty(who,'visible',{configurable:true,enumerable:true,writable:true,value:true});
  return out;
};
if(!window.KEEP_PHOTOS)window.flatPhotos().then(async out=>{for(const n in out){const a=document.createElement('a');a.href=out[n].toDataURL('image/jpeg',.82);a.download=n+'.jpg';a.click();await new Promise(r=>setTimeout(r,400));}});
