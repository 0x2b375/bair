/* The studio: every button, card and drawer around the 3D view. The view itself is viewer.js and the design is design.js;
   this file only shows them and passes on what is asked. Words go through t(): English here, other languages in i18n.js. */
(function(){
'use strict';
const B=window.Bair;if(!B||!B.design)return;
const D=B.design,t=B.tr,esc=B.esc,$=id=>document.getElementById(id),body=document.body,stage=$('stage'),drawer=$('drawer'),BUYER=!!window.BAIR_TOUR;
const ic=n=>'<svg class="i" aria-hidden="true"><use href="#i-'+n+'"/></svg>';
const each=(sel,fn,root)=>(root||document).querySelectorAll(sel).forEach(fn);
// words in the page's own markup: data-t is its text, data-label its name for tooltips and screen readers
function words(root){each('[data-t]',e=>{const s=e.querySelector('span')||e,w=t(e.dataset.t);s.textContent=w;if(e.tagName==='BUTTON'&&s!==e){e.setAttribute('aria-label',w);e.title=w;}},root);
  each('[data-label]',e=>{const w=t(e.dataset.label);e.setAttribute('aria-label',w);if(e.tagName==='BUTTON')e.title=w;},root);}
words();
B.canvas.setAttribute('role','img');B.canvas.setAttribute('aria-label',t('3D view of the flat'));
const PLACES=B.places,placeOf=k=>PLACES.find(p=>p.key===k)||PLACES[0],coarse=!!(window.matchMedia&&matchMedia('(pointer:coarse)').matches);
const ICON={living:'sofa',kitchen:'pot',bedroom:'bed',second:'bed',bathroom:'bath',hall:'door',balcony:'leaf'};
const m2=v=>v.toFixed(2),dims=(w,d)=>m2(w)+' × '+m2(d)+' '+t('m');
const roomDims=p=>{const r=p.rects[0];return dims(r[2]-r[0],r[3]-r[1]);};
const CATS=['sofas','chairs','coffee','tv','beds','bedside','storage','dining','desks','rugs','lighting','greenery','mirrors'],CATNAME=Object.fromEntries(window.PIECE_CATS);
const pointer=(el,fn)=>el.addEventListener('click',fn);

/* ---------- pictures of pieces ---------- */
function pic(type,color,photo){const i=new Image();i.alt='';i.decoding='async';const cb=u=>{if(u)i.src=u;};cb.alive=()=>i.isConnected;requestAnimationFrame(()=>D.thumb(type,color,photo,cb));return i;}
// every .im[data-type] inside root gets its picture
function pics(root){each('.im[data-type]',e=>{e.appendChild(pic(e.dataset.type,e.dataset.color||null,e.dataset.photo||null));},root);}

/* ---------- cards that open next to a button ---------- */
let open=null;
function pop(id,by,where){if(open&&open.el.id===id){shut();return;}shut();freeMouse();const el=$(id),r=by.getBoundingClientRect(),W=innerWidth,H=innerHeight;el.hidden=false;el.style.left=el.style.top='0';
  const w=el.offsetWidth,h=el.offsetHeight;let x,y;
  if(where==='left'){x=r.left-w-10;y=r.top;}else if(where==='up'){x=r.left+r.width/2-w/2;y=r.top-h-12;}else if(where==='right'){x=r.right-w;y=r.bottom+8;}else{x=r.left;y=r.bottom+8;}
  el.style.left=Math.max(12,Math.min(W-w-12,x))+'px';el.style.top=Math.max(12,Math.min(H-h-12,y))+'px';by.setAttribute('aria-expanded','true');open={el,by};
  const f=el.querySelector('[aria-current=true]>button,[aria-pressed=true],button,a,input');if(f)f.focus({preventScroll:true});}
function shut(back){if(!open)return;open.el.hidden=true;open.by.setAttribute('aria-expanded','false');if(back)open.by.focus({preventScroll:true});open=null;}
addEventListener('pointerdown',e=>{if(open&&!open.el.contains(e.target)&&!open.by.contains(e.target)){shut();B.hook.spent=e;}if(!$('bubble').hidden&&!$('bubble').contains(e.target))$('bubble').hidden=true;},true);
// menus, cards and the drawer need the cursor
const freeMouse=()=>{if(document.pointerLockElement)document.exitPointerLock();};
addEventListener('resize',()=>shut());
// arrow keys go through the menu
$('popMenu').addEventListener('keydown',e=>{if(e.key!=='ArrowDown'&&e.key!=='ArrowUp')return;const l=[...$('popMenu').querySelectorAll('button,a')],i=l.indexOf(document.activeElement);l[(i+(e.key==='ArrowDown'?1:-1)+l.length)%l.length].focus();e.preventDefault();e.stopPropagation();});
each('dialog',d=>{d.addEventListener('click',e=>{if(e.target===d||e.target.closest('[data-close]'))d.close();});});
const show=d=>{shut();freeMouse();if(!d.open)d.showModal();};

/* ---------- top: rooms, views, menu ---------- */
// The address becomes that of the flat's own page, because a shared link shows the picture and the words of the page it names, and
// this page is the same for every flat. That page leads back here. The room was only where to start.
if(!BUYER&&/^http/.test(location.protocol))try{const u=new URL(location.href);if(B.FLAT.page)u.pathname=u.pathname.replace(/[^/]*$/,B.FLAT.page);u.searchParams.delete('room');history.replaceState(history.state,'',u.href);}catch(e){}
const flatName=(()=>{const h=document.querySelector('#flatwords h1');return h?h.firstChild.textContent.trim():B.FLAT.title;})();
$('bRooms').querySelector('b').textContent=flatName;
document.querySelector('#loading b').textContent=flatName;
const other=document.querySelector('#flatwords a[href^="?flat="]');
let shownRoom='';
function here(){const p=B.view==='plan'?null:B.place,s=p?t(p.name):t('All rooms');if(s!==shownRoom){shownRoom=s;$('bRooms').querySelector('i').textContent=s;}}
pointer($('bRooms'),e=>{const el=$('popRooms'),now=B.view==='plan'?null:B.place;
  el.innerHTML='<h3>'+esc(t('Go to a room'))+'</h3>'+PLACES.map(p=>'<div class="room"'+(now&&now.key===p.key?' aria-current="true"':'')+'><button type="button" data-go="'+p.key+'">'+ic(ICON[p.key]||'door')+'<span><b>'+esc(t(p.name))+'</b><small>'+esc(t(p.area))+' · '+esc(roomDims(p))+'</small></span></button>'+
    (B.view==='first'||B.view==='third'?'<button type="button" class="walk" data-walk="'+p.key+'" aria-label="'+esc(t('Walk there'))+': '+esc(t(p.name))+'" title="'+esc(t('Walk there'))+'">'+ic('steps')+'</button>':'')+'</div>').join('')+
    (BUYER?'':'<div class="foot"><a href="index.html?lang='+B.ASKED+'">'+esc(t('All flats'))+'</a>'+(other?'<a href="'+esc(other.getAttribute('href'))+'">'+esc(other.textContent)+'</a>':'')+'</div>');
  pop('popRooms',$('bRooms'));});
pointer($('popRooms'),e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.go)B.goPlace(b.dataset.go);else if(b.dataset.walk)B.goPlace(b.dataset.walk,true);shut();B.canvas.focus({preventScroll:true});});
each('#modes button',b=>pointer(b,q=>{B.setView(b.dataset.view);if(q.detail)b.blur();}));

const MENU=[['versions','save','Saved versions'],['compare','compare','Compare layouts'],['about','info','About this flat'],0,
  ['hide','hide','Hide controls','H'],['full','full','Full screen'],0,
  ['link','link','Copy a link to this design'],['photo','image','Save a photo','C'],['tour','download','Download the tour for a buyer'],['model','cube','Download the 3D model'],['export','file','Export this layout'],['import','folder','Open a layout'],0,
  ['reset','reset','Reset this layout'],['keys','keys','Controls','?']];
const HIDE=BUYER?['versions','compare','link','tour','export','import','reset']:[];
pointer($('bMore'),()=>{const langs=$('bLang').hidden?'':'<a role="menuitem" href="'+esc((()=>{const v=new URL(location.href);v.searchParams.set('lang',$('bLang').lang);return v.href;})())+'">'+ic('info')+esc($('bLang').title)+'</a><hr>';let out='',line=false;
  MENU.forEach(m=>{if(!m){line=out!=='';return;}if(HIDE.includes(m[0])||m[0]==='full'&&!document.documentElement.requestFullscreen||m[0]==='reset'&&!D.touched)return;if(line)out+='<hr>';line=false;
    out+='<button type="button" role="menuitem" data-do="'+m[0]+'">'+ic(m[1])+esc(t(m[0]==='full'&&document.fullscreenElement?'Leave full screen':m[2]))+(m[3]&&!coarse?'<kbd>'+m[3]+'</kbd>':'')+'</button>';});
  $('popMenu').innerHTML=($('bLang').offsetWidth?'':langs)+out;pop('popMenu',$('bMore'),'right');});
pointer($('popMenu'),e=>{const b=e.target.closest('[data-do]');if(!b)return;shut(true);DO[b.dataset.do]();});
const DO={versions,compare:()=>compare(),about,hide(){clean(true);$('bShow').focus({preventScroll:true});},full,link:copyLink,photo:savePhoto,tour:buyerTour,model:saveModel,export:exportLayout,import:()=>$('fileLayout').click(),
  reset(){D.reset();B.toast(t('The layout is back as it was. Undo brings your changes back.'));},keys};

// language: only where the flat has its own words in another language, or where one is being used
(function(){const a=$('bLang'),langs=['en'].concat(Object.keys(window.I18N).filter(k=>B.FLAT.i18n&&B.FLAT.i18n[k]));if(langs.length<2||BUYER)return;const to=langs.find(k=>k!==B.LANG),u=new URL(location.href);u.searchParams.set('lang',to);
  a.hidden=false;a.href=u.href;a.lang=to;a.textContent=to==='en'?'EN':'МН';a.title=to==='en'?'English':window.I18N[to].name;a.setAttribute('aria-label',a.title);
  // the design in the address goes along, as it is at that moment
  a.addEventListener('click',()=>{const v=new URL(location.href);v.searchParams.set('lang',to);a.href=v.href;});})();

/* ---------- right: time of day, zoom, plan ---------- */
const PRE=[['Morning',10,'sun'],['Midday',13,'sun'],['Golden hour',18.2,'dusk'],['Night',21.5,'moon']];
$('popTime').innerHTML='<h3><span>'+esc(t('Time of day'))+'</span><output></output></h3><div class="presets">'+PRE.map(p=>'<button type="button" data-h="'+p[1]+'">'+ic(p[2])+esc(t(p[0]))+'</button>').join('')+'</div>'+
  '<input type="range" min="5" max="23" step="0.1" aria-label="'+esc(t('Time of day'))+'"><button type="button" class="toggle" aria-pressed="true">'+ic('sound')+'<span></span></button>';
const tRange=$('popTime').querySelector('input'),tOut=$('popTime').querySelector('output'),tSound=$('popTime').querySelector('.toggle');
let glide=0;
function timeUI(){const h=B.tod;tRange.value=h;tRange.style.setProperty('--v',(h-5)/18*100+'%');tOut.textContent=B.fmtTime(h)+' · '+B.phaseName(h);tRange.setAttribute('aria-valuetext',tOut.textContent);
  each('.presets button',b=>b.setAttribute('aria-pressed',Math.abs(b.dataset.h-h)<.05),$('popTime'));$('bTime').querySelector('use').setAttribute('href','#i-'+(h>19.5||h<6?'moon':h>17||h<8?'dusk':'sun'));}
function glideTo(h){cancelAnimationFrame(glide);if(B.calm){B.setTod(h);return;}const a=B.tod,t0=performance.now(),go=n=>{const u=Math.min(1,(n-t0)/900),k=u*u*(3-2*u);B.setTod(a+(h-a)*k);if(u<1)glide=requestAnimationFrame(go);};glide=requestAnimationFrame(go);}
tRange.addEventListener('input',()=>{cancelAnimationFrame(glide);B.setTod(+tRange.value);});
pointer($('popTime'),e=>{const b=e.target.closest('[data-h]');if(b)glideTo(+b.dataset.h);});
function soundUI(){tSound.setAttribute('aria-pressed',B.sound);tSound.querySelector('span').textContent=t('Sound');tSound.querySelector('use').setAttribute('href','#i-'+(B.sound?'sound':'mute'));}
pointer(tSound,()=>{B.setSound(!B.sound);B.store('bair.sound',B.sound?'on':'off');soundUI();});
if(B.store('bair.sound')==='off')B.setSound(false);soundUI();
B.on('tod',timeUI);timeUI();
pointer($('bTime'),()=>pop('popTime',$('bTime'),'left'));
pointer($('bIn'),()=>B.zoom(.8));pointer($('bOut'),()=>B.zoom(1.25));pointer($('bReset'),()=>B.resetView());
pointer($('bDim'),()=>B.setView(B.plan==='2d'?'plan3':'plan2'));

/* ---------- the tape measure (measure.js) ---------- */
// a click then sets a point, so redesigning and the film stop, and the cursor is free
const tape=window.Tape?window.Tape(B,{coarse,changed(on){body.classList.toggle('measuring',on);$('bTape').setAttribute('aria-pressed',on);if(on)B.canvas.focus({preventScroll:true});}}):null;
function measure(on){if(!tape||on===tape.on)return;if(!on){tape.stop();return;}shut();freeMouse();$('bubble').hidden=true;edit(false);if(B.view==='tour')B.setView('first');$('toast').classList.remove('show');tape.start();}
if(tape)pointer($('bTape'),()=>measure(!tape.on));else{$('bTape').hidden=true;}

/* ---------- the small plan ---------- */
const mini=$('mini').querySelector('canvas'),mg=mini.getContext('2d'),mbase=document.createElement('canvas'),bd=B.FLAT.bounds||[-.2,-.2,B.W+.2,B.D+.2],MK=Math.min(96/(bd[2]-bd[0]),104/(bd[3]-bd[1])),MR=Math.min(2,devicePixelRatio||1);
mini.width=mbase.width=Math.round((bd[2]-bd[0])*MK*MR);mini.height=mbase.height=Math.round((bd[3]-bd[1])*MK*MR);mini.style.width=mini.width/MR+'px';mini.style.height=mini.height/MR+'px';
let miniOld='',mAt='';
function miniBase(){const g=mbase.getContext('2d'),s=MK*MR;g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,mbase.width,mbase.height);g.setTransform(s,0,0,s,-bd[0]*s,-bd[1]*s);
  PLACES.forEach(p=>{g.fillStyle=p.out?'#ece8dd':'#efe9da';p.rects.forEach(r=>g.fillRect(r[0],r[1],r[2]-r[0],r[3]-r[1]));});
  D.now.items.forEach(i=>{const d=D.defOf(i);if(d.on!=='floor'&&d.on!=='rug')return;const z=D.sizeOf(i);g.save();g.translate(i.x,i.z);g.rotate(-i.ry*Math.PI/180);g.fillStyle=d.on==='rug'?'#dfd6c0':'#bfb294';if(d.solid&&!D.isNative(i.type)&&d.solid.length)d.solid.forEach(q=>g.fillRect(q[0],q[1],q[2]-q[0],q[3]-q[1]));else g.fillRect(-z[0]/2,-z[1]/2,z[0],z[1]);g.restore();});
  B.walls().forEach(w=>{if(w[4]>1.2||w[5]<1)return;g.fillStyle=w[6]==='glass'?'#9db6bd':'#3b3d42';g.fillRect(w[0],w[1],w[2]-w[0],w[3]-w[1]);});miniOld='';}
function miniDraw(){const w=B.walk,k=w.x.toFixed(2)+w.z.toFixed(2)+w.yaw.toFixed(2);if(k===miniOld)return;miniOld=k;const s=MK*MR;mg.setTransform(1,0,0,1,0,0);mg.clearRect(0,0,mini.width,mini.height);mg.drawImage(mbase,0,0);
  mg.setTransform(s,0,0,s,-bd[0]*s,-bd[1]*s);const a=Math.PI/2-w.yaw,q=mg.createRadialGradient(w.x,w.z,0,w.x,w.z,2.6);q.addColorStop(0,'rgba(243,154,31,.75)');q.addColorStop(1,'rgba(243,154,31,.05)');mg.fillStyle=q;mg.beginPath();mg.moveTo(w.x,w.z);mg.arc(w.x,w.z,2.6,a-.6,a+.6);mg.fill();
  mg.fillStyle='#fdfbf6';mg.beginPath();mg.arc(w.x,w.z,.3,0,7);mg.fill();mg.fillStyle='#e07f00';mg.beginPath();mg.arc(w.x,w.z,.21,0,7);mg.fill();}
pointer($('mini'),()=>B.setView('plan'));

/* ---------- rooms on the plan ---------- */
const pills=$('pills'),PILL=PLACES.map(p=>{const b=document.createElement('button');b.type='button';b.innerHTML='<b>'+esc(t(p.name))+'</b><span>'+esc(roomDims(p))+'</span>';b.title=t('Step inside');pointer(b,()=>B.goPlace(p.key));pills.appendChild(b);const r=p.rects[0];return{b,x:(r[0]+r[2])/2,z:(r[1]+r[3])/2,at:''};});
function pillStep(){const on=B.view==='plan'&&B.mode==='orbit';pills.classList.toggle('on',on);if(!on)return;
  const o=B.project(0,0,0),k=B.project(1,0,0),tight=Math.hypot(k.x-o.x,k.y-o.y)<32;if(tight!==pills.classList.contains('tight')){pills.classList.toggle('tight',tight);PILL.forEach(p=>{p.w=0;});}
  // on a small plan the names alone are left, and one that would lie on another moves down below it
  const at=PILL.map(p=>{const q=B.project(p.x,B.plan==='2d'?0:.4,p.z);if(!p.w){p.w=p.b.offsetWidth;p.h=p.b.offsetHeight;}return{p,x:q.x,y:q.y};}).sort((a,b)=>a.y-b.y);
  if(tight)at.forEach((b,i)=>{for(let n=0;n<i;n++){const a=at[n];if(Math.abs(a.x-b.x)<(a.p.w+b.p.w)/2+2&&Math.abs(a.y-b.y)<(a.p.h+b.p.h)/2+2)b.y=a.y+(a.p.h+b.p.h)/2+2;}});
  at.forEach(({p,x,y})=>{const s='translate(-50%,-50%) translate('+x.toFixed(1)+'px,'+y.toFixed(1)+'px)';if(s!==p.at){p.at=s;p.b.style.transform=s;}});}

/* ---------- looks ---------- */
const lookPic=k=>'flats/thumbs/'+B.FLATKEY+'-'+k+'.jpg';
const lookBtn=(l,on)=>'<button type="button" class="look" data-look="'+l.key+'" aria-pressed="'+on+'"><span class="im"><img src="'+lookPic(l.key)+'" alt="" loading="lazy"><span class="tick">'+ic('check')+'</span></span>'+esc(t(l.name))+(D.changedLook(l.key)?'<span class="dot" title="'+esc(t('Changed by you'))+'"></span>':'')+'</button>';
let looksSig='';
function looksUI(){const sig=D.now.look+D.LOOKS.map(l=>D.changedLook(l.key)?1:0).join('');if(sig===looksSig)return;looksSig=sig;const f=document.activeElement&&document.activeElement.dataset.look;$('lookList').innerHTML=D.LOOKS.map(l=>lookBtn(l,l.key===D.now.look)).join('');if(f){const b=$('lookList').querySelector('[data-look="'+f+'"]');if(b)b.focus();}}
// the button answers at once; the furniture follows as soon as that has been drawn
let wanted=null;
function setLook(k){if(k===(wanted||D.now.look))return;wanted=k;each('#lookList .look',b=>b.setAttribute('aria-pressed',b.dataset.look===k));
  requestAnimationFrame(()=>setTimeout(()=>{if(wanted!==k)return;wanted=null;if(k!==D.now.look)D.applyLook(k);else{looksSig='';looksUI();}},0));}
pointer($('lookList'),e=>{const b=e.target.closest('.look');if(b)setLook(b.dataset.look);});
const palRows=()=>'<div class="pals">'+window.PALETTES.map(p=>'<button type="button" data-pal="'+p.key+'" aria-pressed="'+(p.key===D.now.palette)+'"><span class="strip">'+[p.wall,p.main,p.soft,p.accent,p.wood].map(c=>'<i style="background:'+c+'"></i>').join('')+'</span>'+esc(t(p.name))+ic('check')+'</button>').join('')+'</div>';
function palUI(){$('popPalette').innerHTML='<h3>'+esc(t('Colour palette'))+'</h3>'+palRows();}
pointer($('bPalette'),()=>{palUI();pop('popPalette',$('bPalette'),'up');});
pointer($('popPalette'),e=>{const b=e.target.closest('[data-pal]');if(b){D.setColours(b.dataset.pal);each('[data-pal]',q=>q.setAttribute('aria-pressed',q===b),$('popPalette'));}});
pointer($('bCompare'),()=>compare());

/* ---------- the redesign drawer ---------- */
// how much of the picture the bars cover, so the plan fits between them
function pad(){const n=innerWidth<=760;B.PAD[0]=S.on?(n?66:74):n?134:74;B.PAD[1]=S.on?(n?30:16):BUYER?(n?170:20):n?178:118;}
let tab='room',room=B.FLAT.home,cat='sofas',follow=true;
const S={get on(){return !drawer.classList.contains('off');}};
function edit(on){on=!!on;if(on===S.on)return;if(on){freeMouse();measure(false);}if(on&&B.view==='tour')B.setView('first');drawer.classList.toggle('off',!on);body.classList.toggle('drawer',on);body.classList.toggle('editing',on);$('bRedesign').setAttribute('aria-pressed',on);$('bubble').hidden=true;
  if(on){follow=true;if(B.view!=='plan'&&B.place)room=B.place.key;}D.setEditing(on);pad();if(B.view==='plan')requestAnimationFrame(()=>requestAnimationFrame(()=>B.resetView()));if(on){draw();drawer.querySelector('h2').focus({preventScroll:true});}else $('bRedesign').focus({preventScroll:true});}
pointer($('bRedesign'),()=>edit(!S.on));
const roomSel=(id,all)=>'<select id="'+id+'" aria-label="'+esc(t('Room'))+'">'+(all?'<option value="">'+esc(t('All rooms'))+'</option>':'')+PLACES.map(p=>'<option value="'+p.key+'"'+(p.key===room?' selected':'')+'>'+esc(t(p.name))+'</option>').join('')+'</select>';
const sizeText=i=>{const z=D.sizeOf(i),d=D.defOf(i);return d.on==='wall'?dims(z[0],z[2]):d.on==='fixed'?dims(Math.max(z[0],z[1]),z[2]):dims(z[0],z[1]);};
const card=(k,on)=>{const d=D.isNative(k)?D.natives[k.slice(2)]:D.PIECES[k];return'<button type="button" class="pc" data-type="'+k+'" aria-pressed="'+!!on+'"><span class="im" data-type="'+k+'"><span class="tick">'+ic('check')+'</span></span>'+esc(t(d.name))+'<small>'+esc(d.on==='wall'?dims(d.w,d.h):dims(d.w,d.d))+'</small></button>';};
const bar=(title,back)=>'<header><div class="bar">'+(back?'<button type="button" class="ic" data-act="back" aria-label="'+esc(t('Back'))+'">'+ic('back')+'</button>':'')+'<h2 tabindex="-1">'+esc(t(title))+'</h2>'+
  '<button type="button" class="ic" data-act="undo" title="'+esc(t('Undo'))+'" aria-label="'+esc(t('Undo'))+'">'+ic('undo')+'</button><button type="button" class="ic" data-act="redo" title="'+esc(t('Redo'))+'" aria-label="'+esc(t('Redo'))+'">'+ic('redo')+'</button><button type="button" class="ic" data-act="close" title="'+esc(t('Close'))+'" aria-label="'+esc(t('Close'))+'">'+ic('x')+'</button></div>';
const foot='<footer><button type="button" class="out" data-act="reset" title="'+esc(t('Reset this layout'))+'" aria-label="'+esc(t('Reset this layout'))+'">'+ic('reset')+'</button><button type="button" class="primary" data-act="save">'+ic('save')+'<span>'+esc(t('Save version'))+'</span></button></footer>';
const TABS=[['room','In room'],['furniture','Furniture'],['art','Art'],['colours','Colours']];
let drawn='';
function draw(keep){if(!S.on)return;const it=D.selected&&D.find(D.selected),what=it?'edit:'+it.id:tab,old=$('dbody'),y=keep&&old&&drawn===what?old.scrollTop:0,strip=drawer.querySelector('.cats'),sx=strip?strip.scrollLeft:0;
  const af=document.activeElement&&drawer.contains(document.activeElement)?key(document.activeElement):'';drawn=what;
  drawer.innerHTML=(it?bar('Edit piece',true)+'</header>':bar('Redesign')+'<div class="tabs" role="tablist">'+TABS.map(q=>'<button type="button" role="tab" id="tab-'+q[0]+'" data-tab="'+q[0]+'" aria-selected="'+(q[0]===tab)+'" aria-controls="dbody">'+esc(t(q[1]))+'</button>').join('')+'</div></header>')+
    '<div id="dbody"'+(it?'':' role="tabpanel" aria-labelledby="tab-'+tab+'"')+'>'+(it?editHTML(it):PAGE[tab]())+'</div>'+foot;
  pics(drawer);histUI();$('dbody').scrollTop=y;const s2=drawer.querySelector('.cats');if(s2){s2.scrollLeft=sx;const c=s2.querySelector('[aria-pressed=true]');if(c&&(c.offsetLeft<s2.scrollLeft||c.offsetLeft+c.offsetWidth>s2.scrollLeft+s2.clientWidth))s2.scrollLeft=c.offsetLeft-40;}
  if(af){const e=[...drawer.querySelectorAll('button,select,input')].find(q=>key(q)===af);(e&&!e.disabled?e:drawer.querySelector('h2')).focus({preventScroll:true});}}
const key=e=>[e.id,e.className.split(' ')[0],JSON.stringify(e.dataset)].join('|');
function histUI(){if(!S.on)return;const u=drawer.querySelector('[data-act=undo]'),r=drawer.querySelector('[data-act=redo]'),z=drawer.querySelector('[data-act=reset]');if(u){u.disabled=!D.canUndo;r.disabled=!D.canRedo;z.disabled=!D.touched;}}
const PAGE={
  room(){const p=placeOf(room),l=D.items(room).slice().sort((a,b)=>rank(a)-rank(b));
    return '<div class="line">'+roomSel('selRoom')+'<button type="button" class="out" data-act="goroom">'+esc(t('Go there'))+'</button></div>'+
      '<div class="line" style="margin-top:10px"><button type="button" class="soft" style="flex:1" data-act="restyle" aria-haspopup="dialog" aria-expanded="false">'+ic('palette')+esc(t('Restyle this room'))+'</button></div>'+
      (l.length?'<div class="list">'+l.map(i=>'<div class="it"><button type="button" data-item="'+i.id+'"><span class="im" data-type="'+i.type+'" data-color="'+(i.color||'')+'" data-photo="'+(i.photo||'')+'"></span><span><b>'+esc(D.name(i))+'</b><span class="sub">'+esc(sizeText(i))+'</span></span></button><button type="button" class="ic" data-del="'+i.id+'" title="'+esc(t('Remove'))+'" aria-label="'+esc(t('Remove'))+': '+esc(D.name(i))+'">'+ic('trash')+'</button></div>').join('')+'</div>'
        :'<p class="empty">'+esc(t('Nothing here yet. Add furniture or art, or restyle the room.'))+'</p>')+
      '<div class="adds"><button type="button" class="out" data-act="addf">'+ic('plus')+esc(t('Furniture'))+'</button><button type="button" class="out" data-act="adda">'+ic('plus')+esc(t('Art'))+'</button></div>'+
      (l.length?'<div style="text-align:center;margin-top:12px"><button type="button" class="lk bad" data-act="clear">'+esc(t('Clear the room'))+'</button></div>':'');},
  furniture(){return '<div class="line">'+roomSel('selRoom')+'</div><div class="cats" role="group" aria-label="'+esc(t('Kinds of furniture'))+'">'+CATS.map(c=>'<button type="button" data-cat="'+c+'" aria-pressed="'+(c===cat)+'">'+esc(t(CATNAME[c]))+'</button>').join('')+'</div><div class="grid">'+D.catalogue(cat).map(k=>card(k)).join('')+'</div>';},
  art(){const l=D.items(room).filter(i=>D.defOf(i).cat==='art');
    return '<div class="line">'+roomSel('selRoom')+'<button type="button" class="out" data-act="upload">'+ic('upload')+esc(t('Your picture'))+'</button></div>'+
      (l.length?'<div class="sec"><div class="line"><h3>'+esc(t('On the walls'))+'</h3><button type="button" class="lk bad" data-act="noart">'+esc(t('Remove all'))+'</button></div><div class="list" style="margin-top:0">'+l.map(i=>'<div class="it"><button type="button" data-item="'+i.id+'"><span class="im" data-type="'+i.type+'" data-color="'+(i.color||'')+'" data-photo="'+(i.photo||'')+'"></span><span><b>'+esc(D.name(i))+'</b><span class="sub">'+esc(t(placeOf(D.roomOf(i)).name))+'</span></span></button><button type="button" class="ic" data-del="'+i.id+'" aria-label="'+esc(t('Remove'))+': '+esc(D.name(i))+'">'+ic('trash')+'</button></div>').join('')+'</div></div>':'')+
      '<div class="sec"><div class="line"><h3>'+esc(t('Add art'))+'</h3></div><div class="grid">'+D.catalogue('art').filter(k=>k!=='artPhoto').map(k=>card(k)).join('')+'</div></div>';},
  colours(){const p=D.now.paint;return '<h3 style="margin-bottom:6px">'+esc(t('Palette'))+'</h3><div style="margin:0 -8px">'+palRows()+'</div><div class="sec"><div class="line"><h3>'+esc(t('Wall paint'))+'</h3>'+(p?'<button type="button" class="lk" data-act="nopaint">'+esc(t('From the palette'))+'</button>':'')+'</div>'+
      sws(window.PAINTS,p,'paint')+'</div>';}
};
const ORDER=['sofas','beds','tv','coffee','dining','desks','chairs','bedside','storage','rugs','lighting','greenery','mirrors','art'],rank=i=>ORDER.indexOf(D.defOf(i).cat);
function sws(list,now,kind){const own=now&&!list.some(c=>c[1].toLowerCase()===now.toLowerCase());return '<div class="sws">'+list.map(c=>'<button type="button" class="sw" data-'+kind+'="'+c[1]+'" style="background:'+c[1]+'" title="'+esc(t(c[0]))+'" aria-label="'+esc(t(c[0]))+'" aria-pressed="'+(!!now&&c[1].toLowerCase()===now.toLowerCase())+'"></button>').join('')+
  '<label class="sw any" title="'+esc(t('Any colour'))+'" aria-pressed="'+!!own+'"'+(own?' style="--c:'+now+'"':'')+'><input type="color" data-any="'+kind+'" value="'+(now||'#b7a58c')+'" aria-label="'+esc(t('Any colour'))+'"></label></div>';}
function editHTML(i){const d=D.defOf(i),fixed=d.on==='fixed',nat=D.isNative(i.type),o=nat&&d.options;const same=D.catalogue(d.cat).filter(k=>k!==i.type&&k!=='artPhoto');
  return '<div class="what"><span class="im" data-type="'+i.type+'" data-color="'+(i.color||'')+'" data-photo="'+(i.photo||'')+'"></span><div><h3>'+esc(D.name(i))+'</h3><span class="sub">'+esc(t(placeOf(D.roomOf(i)).name))+'<br><span id="eSize">≈ '+esc(sizeText(i))+'</span></span></div></div>'+
    '<div class="'+(nat?'line':'two')+'">'+(nat?'':'<button type="button" class="soft" data-act="dup">'+ic('copy')+esc(t('Duplicate'))+'</button>')+'<button type="button" class="soft bad"'+(nat?' style="flex:1"':'')+' data-del="'+i.id+'">'+ic('trash')+esc(t('Remove'))+'</button></div>'+
    (o?'<div class="sec"><div class="line"><h3>'+esc(t('Version'))+'</h3></div><div class="opts">'+o.map(q=>'<button type="button" data-opt="'+q.key+'" aria-pressed="'+(q.key===(i.opt||o[0].key))+'">'+esc(t(q.name))+(q.key===(i.opt||o[0].key)&&q.note?'<small>'+esc(t(q.note))+'</small>':'')+'</button>').join('')+'</div></div>':'')+
    (d.tint&&!i.photo?'<div class="sec"><div class="line"><h3>'+esc(t('Colour'))+'</h3>'+(i.color?'<button type="button" class="lk" data-act="nocolour">'+esc(t('From the palette'))+'</button>':'')+'</div>'+sws(window.TINTS,i.color,'tint')+'</div>':'')+
    (fixed?'<p class="note sec">'+esc(t('This one is fixed to the wall. It can be repainted or taken away.'))+'</p>':
    '<div class="sec"><div class="line"><h3>'+esc(t('Position'))+'</h3><button type="button" class="lk" data-act="where">'+esc(t(B.view==='plan'?'See it in the room':'Move on the plan'))+'</button></div>'+
    (d.on==='wall'?'':'<div class="four"><button type="button" class="out" data-turn="15" title="'+esc(t('Turn left'))+'" aria-label="'+esc(t('Turn left'))+'">'+ic('ccw')+'</button><output id="eAng">'+Math.round(i.ry)+'°</output><button type="button" class="out" data-turn="-15" title="'+esc(t('Turn right'))+'" aria-label="'+esc(t('Turn right'))+'">'+ic('cw')+'</button><button type="button" class="out" data-turn="-90">'+esc(t('Turn 90°'))+'</button></div>')+
    '<div class="four">'+[['-1,0','left','Move left'],['0,-1','up',d.on==='wall'?'Move up':'Move away'],['0,1','dn',d.on==='wall'?'Move down':'Move closer'],['1,0','right','Move right']].map(q=>'<button type="button" class="out" data-nudge="'+q[0]+'" title="'+esc(t(q[2]))+'" aria-label="'+esc(t(q[2]))+'">'+ic(q[1])+'</button>').join('')+'</div>'+
    (nat?'':'<div class="scale"><label for="eScale">'+esc(t('Size'))+'</label><input id="eScale" type="range" min="70" max="130" step="5" value="'+Math.round((i.s||1)*100)+'" style="--v:'+((i.s||1)*100-70)/.6+'%"><output>'+Math.round((i.s||1)*100)+'%</output></div>')+'</div>')+
    (same.length&&!o?'<div class="sec"><div class="line"><h3>'+esc(t('Swap for'))+'</h3></div><div class="grid">'+same.map(k=>card(k)).join('')+'</div></div>':'');}
// what the drawer's buttons do
const ACT={undo:()=>D.undo(),redo:()=>D.redo(),close:()=>edit(false),back(){D.select(null);},reset:()=>DO.reset(),save:saveVersion,
  goroom(){follow=true;B.goPlace(room);},addf(){tab='furniture';D.select(null);draw();},adda(){tab='art';D.select(null);draw();},upload:()=>$('filePhoto').click(),
  restyle(b){$('popRestyle').innerHTML='<h3>'+esc(t(placeOf(room).name))+'</h3><div class="grid">'+D.LOOKS.map(l=>lookBtn(l,false)).join('')+'</div>';pop('popRestyle',b);},
  clear(){const n=D.clearRoom(room);B.toast(t('{n} pieces taken away. Undo brings them back.',{n}));},
  noart(){const n=D.takeOut(i=>D.defOf(i).cat==='art'&&D.roomOf(i)===room);B.toast(t('{n} pieces taken away. Undo brings them back.',{n}));},
  nopaint:()=>D.setColours(null,null),nocolour:()=>D.update(D.selected,{color:null}),
  dup(){const c=D.duplicate(D.selected);if(c)D.select(c.id);},
  where(){if(B.view==='plan'){look(D.find(D.selected));}else B.setView('plan2');}};
pointer($('popRestyle'),e=>{const b=e.target.closest('.look');if(b){D.applyLook(b.dataset.look,room);shut();const r=drawer.querySelector('[data-act=restyle]');if(r)r.focus({preventScroll:true});}});
pointer(drawer,e=>{const b=e.target.closest('button');if(!b||b.disabled)return;const q=b.dataset;
  if(q.act)ACT[q.act](b);else if(q.tab){tab=q.tab;draw();}else if(q.cat){cat=q.cat;draw();}
  else if(q.del)D.drop(q.del);else if(q.item){D.select(q.item);const i=D.find(q.item);if(i&&B.view!=='plan'&&!seen(i))look(i);}
  else if(q.pal)D.setColours(q.pal);else if(q.paint)D.setColours(null,q.paint);else if(q.tint)D.update(D.selected,{color:D.find(D.selected).color===q.tint?null:q.tint});
  else if(q.turn)D.update(D.selected,{ry:D.find(D.selected).ry+ +q.turn});else if(q.nudge){const v=q.nudge.split(',');D.nudge(D.selected,+v[0],+v[1]);}
  else if(q.opt)D.update(D.selected,{opt:q.opt});
  else if(q.type){if(D.selected)D.update(D.selected,{type:q.type});else{const i=D.add(q.type,room);if(i){D.select(i.id);if(B.view!=='plan'&&!seen(i))look(i);}}}});
drawer.addEventListener('keydown',e=>{if(e.target.getAttribute('role')!=='tab'||!/^Arrow(Left|Right)$/.test(e.key))return;const i=TABS.findIndex(q=>q[0]===tab),n=TABS[(i+(e.key==='ArrowRight'?1:-1)+TABS.length)%TABS.length][0];tab=n;draw();$('tab-'+n).focus();e.preventDefault();e.stopPropagation();});
drawer.addEventListener('change',e=>{const el=e.target;if(el.id==='selRoom'){room=el.value;follow=false;draw();if(B.view!=='plan')B.goPlace(room);}
  else if(el.id==='eScale')D.update(D.selected,{s:el.value/100});else if(el.dataset.any){if(el.dataset.any==='paint')D.setColours(null,el.value);else D.update(D.selected,{color:el.value});}});
let anyTimer=0;
drawer.addEventListener('input',e=>{const el=e.target;if(el.id==='eScale'){el.style.setProperty('--v',(el.value-70)/.6+'%');el.nextElementSibling.textContent=el.value+'%';D.update(D.selected,{s:el.value/100},true);}
  else if(el.dataset.any){clearTimeout(anyTimer);const v=el.value,k=el.dataset.any;anyTimer=setTimeout(()=>{el.parentNode.style.setProperty('--c',v);if(k==='paint')B.setPalette(D.now.palette,v===el.defaultValue?D.now.paint:v);},60);}});
// is a piece in the picture as you stand now?
function seen(i){const p=B.camera.position,x=i.x-p.x,z=i.z-p.z,l=Math.hypot(x,z)||1,d=D.defOf(i),h2=D.sizeOf(i)[2],out=y=>{const q=B.project(i.x,y,i.z);return q.z>1||q.x<30||q.y<30||q.x>stage.clientWidth-30||q.y>stage.clientHeight*.9;};if(out(d.on==='wall'?i.y:d.on==='ceiling'?B.H-h2:h2/2)||(d.on!=='wall'&&d.on!=='ceiling'&&h2<.8&&out(.02)))return false;const h=B.rayWalls(p.x,1.3,p.z,x/l,0,z/l,l);return !h||h.mat==='glass'||h.t>l-.5;}
// stand where a piece can be seen: the freest spot in its room, two to three metres away
function look(i){if(!i)return;const p=placeOf(D.roomOf(i)),z=D.sizeOf(i),want=Math.max(1.7,Math.min(3,Math.max(z[0],z[2])*1.35)),wall=D.defOf(i).on==='wall',a=i.ry*Math.PI/180;let best=null,bs=1e9;
  p.rects.concat(...PLACES.filter(q=>!q.out&&q!==p&&p.key!=='bathroom'&&q.key!=='bathroom').map(q=>q.rects)).forEach((r,n)=>{for(let x=r[0]+.3;x<r[2]-.2;x+=.2)for(let y=r[1]+.3;y<r[3]-.2;y+=.2){if(B.blocked(x,y))continue;const dx=i.x-x,dz=i.z-y,l=Math.hypot(dx,dz);if(l<.8||l>4.5)continue;const h=B.rayWalls(x,1.4,y,dx/l,0,dz/l,l-.12);if(h)continue;
      const face=-(dx*Math.sin(a)+dz*Math.cos(a))/l,c=Math.abs(l-want)+(1-face)*(wall?2:.45)+(n<p.rects.length?0:2.5);if(c<bs){bs=c;best={x,z:y,yaw:Math.atan2(dx,dz),pit:Math.max(-.6,Math.min(.2,Math.atan2((wall?i.y:Math.min(.8,z[2]*.5))-1.5,l)))};}}});
  if(best)B.standAt(best);else B.goPlace(p.key);}

/* ---------- a click on a piece while just looking round ---------- */
const bubble=$('bubble');
B.on('tap',(it,e)=>{if(BUYER){B.sitOn(it.type.slice(0,2)==='n:'?it.type:it.id);return;}const held=B.looking;freeMouse();const r=stage.getBoundingClientRect(),d=D.defOf(it),s=d.seat||D.isNative(it.type)&&/^(sofa|bed|deskChair)$/.test(it.type.slice(2));
  bubble.innerHTML='<b>'+esc(D.name(it))+'</b>'+(s&&B.view!=='plan'?'<button type="button" data-b="sit">'+esc(t(d.cat==='beds'?'Lie down':'Sit'))+'</button>':'')+'<button type="button" class="go" data-b="edit">'+esc(t('Change'))+'</button>';
  bubble.hidden=false;const w=bubble.offsetWidth/2+8;bubble.style.left=Math.max(w,Math.min(r.width-w,e.clientX-r.left))+'px';bubble.style.top=Math.max(130,e.clientY-r.top)+'px';
  bubble.onclick=q=>{const b=q.target.closest('button');if(!b)return;bubble.hidden=true;if(b.dataset.b==='sit'){B.sitOn(D.isNative(it.type)?it.type:it.id);if(held)B.takeMouse();}else{edit(true);D.select(it.id);}};});

/* ---------- dialogs ---------- */
function keys(){const T=coarse?[['Move','Left stick, or tap the floor'],['Look round','Drag'],['Zoom','Pinch'],['Use a door, tap or light','The button that appears'],['Change a piece','Tap it'],['Measure','The ruler, then tap two points']]
    :[['Walk','W A S D, or click the floor'],['Walk faster','Shift'],['Look round','Click, then move the mouse'],['Free the mouse','Esc'],['Look round while redesigning','Drag, or ← →'],['Use a door, tap or light','E'],['Zoom','Wheel, or + −'],['First or third person','V'],['Floor plan','P'],['3D plan','T'],['Measure','M, then click two points'],['Layouts','1 – '+D.LOOKS.length],['Redesign','R'],['Choose a piece, then move it','Click, then drag'],['Move or turn the chosen piece','← ↑ ↓ →, [ ]'],['Remove the chosen piece','Delete'],['Undo, redo','Ctrl Z, Ctrl Shift Z'],['Save a photo','C'],['Hide controls','H'],['Go back','Esc']];
  const no=BUYER?['Layouts','Redesign','Look round while redesigning','Choose a piece, then move it','Move or turn the chosen piece','Remove the chosen piece','Undo, redo','Change a piece']:[];
  $('dlgKeys').innerHTML='<header><h2>'+esc(t('Controls'))+'</h2><button class="x" type="button" data-close aria-label="'+esc(t('Close'))+'">'+ic('x')+'</button></header><div class="body"><dl class="keys">'+T.filter(k=>!no.includes(k[0])).map(k=>'<dt>'+esc(t(k[0]))+'</dt><dd>'+esc(t(k[1]))+'</dd>').join('')+'</dl></div>';show($('dlgKeys'));}
pointer($('bHelp'),keys);
const when=ms=>{const d=new Date(ms),p=n=>(n<10?'0':'')+n;return d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate())+' '+p(d.getHours())+':'+p(d.getMinutes());};
const lookName=d=>t((D.LOOKS.find(l=>l.key===d.look)||D.LOOKS[0]).name);
function versions(){const l=D.versions(),el=$('dlgVersions');el.innerHTML='<header><h2>'+esc(t('Saved versions'))+'</h2><button class="x" type="button" data-close aria-label="'+esc(t('Close'))+'">'+ic('x')+'</button></header><div class="body">'+
    (l.length?'<div class="vers">'+l.map(v=>'<div class="ver" data-v="'+esc(v.id)+'"><img src="'+(/^data:image\//.test(v.thumb)?esc(v.thumb):'')+'" alt=""><input value="'+esc(v.name)+'" aria-label="'+esc(t('Name'))+'" maxlength="60"><span class="sub">'+esc(when(v.at))+'</span><div class="line"><button type="button" class="soft" style="flex:1;min-height:36px" data-v-do="open">'+esc(t('Open'))+'</button><button type="button" class="out" data-v-do="del" aria-label="'+esc(t('Remove'))+'">'+ic('trash')+'</button></div></div>').join('')+'</div>'
      :'<p class="empty">'+esc(t('Nothing saved yet. “Save version” in Redesign keeps the design as it is, in this browser.'))+'</p>')+'</div>';show(el);}
$('dlgVersions').addEventListener('click',e=>{const b=e.target.closest('[data-v-do]');if(!b)return;const id=b.closest('.ver').dataset.v,v=D.versions().find(x=>x.id===id);if(b.dataset.vDo==='open'){if(v)D.open(v.design);$('dlgVersions').close();}
  else if(b.dataset.sure){D.dropVersion(id);versions();$('dlgVersions').querySelector('[data-v-do],[data-close]').focus();}else{b.setAttribute('aria-label',t('Delete?'));b.dataset.sure=1;b.classList.add('bad');b.textContent=t('Delete?');}});
$('dlgVersions').addEventListener('change',e=>{if(e.target.tagName==='INPUT')D.renameVersion(e.target.closest('.ver').dataset.v,e.target.value);});
function saveVersion(){const n=D.versions().length+1,name=lookName(D.now)+' '+n;B.toast(D.saveVersion(name)?t('Saved as “{name}”. Find it under Saved versions.',{name}):t('This browser has no room left to save. Delete an older version first.'));}
function about(){each('#flatwords .asbuilt',e=>{e.hidden=B.hook.plain();});show($('dlgAbout'));}
// the flat's list of rooms gets bars, longest first as the file has it, and the total under it
(function(){const tb=document.querySelector('#flatwords table');if(tb){const rows=[...tb.rows].map(r=>({r,n:parseFloat(r.cells[1].textContent)})),max=Math.max(...rows.map(q=>q.n)),unit=rows[0].r.cells[1].textContent.replace(/[\d.\s]/g,'');rows.forEach(q=>{const i=document.createElement('i');i.style.width=q.n/max*100+'%';q.r.cells[0].appendChild(i);});
    const r=tb.insertRow();r.className='total';r.insertCell().textContent=t('Total');r.insertCell().textContent=rows.reduce((s,q)=>s+q.n,0).toFixed(2)+' '+unit;}
  const g=()=>{$('tries').innerHTML='<h2>'+esc(t('Things to try'))+'</h2><ul>'+B.GOALS.map(q=>'<li'+(B.done.has(q[0])?' class="ok"':'')+'>'+esc(t(q[1]))+'</li>').join('')+'</ul>';};g();B.on('goal',g);B.on('design',g);})();

/* ---------- compare ---------- */
function compare(){shut();freeMouse();edit(false);measure(false);const el=$('compare'),w=B.walk,pose=B.mode==='walk'?{x:w.x,z:w.z,yaw:w.yaw,pit:w.pit}:placeOf(B.FLAT.home).cam;let x=50,vers=D.versions(),pick=['now',(D.LOOKS.find(l=>l.key!==D.now.look)||D.LOOKS[0]).key];
  const opts=s=>'<option value="now">'+esc(t('Current design'))+'</option><optgroup label="'+esc(t('Layouts'))+'">'+D.LOOKS.map(l=>'<option value="'+l.key+'"'+(s===l.key?' selected':'')+'>'+esc(t(l.name))+'</option>').join('')+'</optgroup>'+(vers.length?'<optgroup label="'+esc(t('Saved versions'))+'">'+vers.map(v=>'<option value="v:'+esc(v.id)+'">'+esc(v.name)+'</option>').join('')+'</optgroup>':'');
  el.innerHTML='<span class="bar"><button type="button" role="slider" aria-label="'+esc(t('Compare layouts'))+'" aria-valuemin="0" aria-valuemax="100">'+ic('compare')+'</button></span><div class="side l"><select aria-label="'+esc(t('Left side'))+'">'+opts(pick[0])+'</select></div><div class="side r"><select aria-label="'+esc(t('Right side'))+'">'+opts(pick[1])+'</select></div><button type="button" class="primary">'+esc(t('Done'))+'</button><span class="wait card">'+esc(t('Drawing both layouts'))+'</span>';
  el.hidden=false;el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');el.setAttribute('aria-label',t('Compare layouts'));$('stage').inert=drawer.inert=true;const knob=el.querySelector('.bar button'),sel=el.querySelectorAll('select'),pics=[null,null];
  const put=v=>{x=Math.max(0,Math.min(100,v));el.style.setProperty('--x',x+'%');knob.setAttribute('aria-valuenow',Math.round(x));};put(50);
  const design=k=>k==='now'?null:k.slice(0,2)==='v:'?(vers.find(v=>v.id===k.slice(2))||{}).design:k;
  const paint=n=>{const r=Math.min(2,devicePixelRatio||1),W=Math.round(innerWidth*Math.min(r,1.5)),H=Math.round(innerHeight*Math.min(r,1.5));const c=D.picture(design(pick[n]),W,H,pose,10);if(n)c.className='cut';if(pics[n])pics[n].remove();pics[n]=c;if(n)el.insertBefore(c,el.querySelector('.bar'));else el.insertBefore(c,el.firstChild);};
  const busy=(fn)=>{const w=el.querySelector('.wait');w.hidden=false;requestAnimationFrame(()=>setTimeout(()=>{if(el.hidden)return;try{fn();}finally{w.hidden=true;}},30));};
  busy(()=>{paint(0);paint(1);});
  sel.forEach((s,n)=>s.addEventListener('change',()=>{pick[n]=s.value;busy(()=>paint(n));}));
  let on=false;const mv=e=>put(e.clientX/innerWidth*100);el.onpointerdown=e=>{if(e.target.closest('.side,.primary'))return;on=true;el.setPointerCapture(e.pointerId);mv(e);knob.focus({preventScroll:true});e.preventDefault();};el.onpointermove=e=>{if(on)mv(e);};el.onpointerup=el.onpointercancel=()=>{on=false;};
  knob.onkeydown=e=>{const d={ArrowLeft:-3,ArrowRight:3,Home:-100,End:100}[e.key];if(d){put(x+d);e.preventDefault();e.stopPropagation();}};
  let rs=0;const re=()=>{clearTimeout(rs);rs=setTimeout(()=>busy(()=>{paint(0);paint(1);}),250);};addEventListener('resize',re);
  closeCompare=()=>{removeEventListener('resize',re);el.hidden=true;el.innerHTML='';closeCompare=null;$('stage').inert=drawer.inert=false;$('bCompare').focus({preventScroll:true});};
  pointer(el.querySelector('.primary'),()=>closeCompare());knob.focus({preventScroll:true});}
let closeCompare=null;

/* ---------- files ---------- */
function save(blob,name){const a=document.createElement('a'),u=URL.createObjectURL(blob);a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),20000);}
const fileBase='buyant-od-'+B.FLATKEY;
function savePhoto(){const c=B.shot(stage.clientWidth*2,stage.clientHeight*2,12);c.toBlob(b=>{save(b,fileBase+'-'+(B.view==='plan'?'plan':(B.place||{key:'room'}).key)+'.jpg');B.toast(t('Photo saved'));},'image/jpeg',.93);}
function copyLink(){if(location.protocol==='file:'){B.toast(t('A link needs the page’s web address. Use “Export this layout” to send the design as a file.'));return;}const u=D.link(),had=D.now.items.some(i=>i.photo);const ok=()=>B.toast(t(had?'Link copied. Your own pictures stay on this computer and are left out.':'Link copied. It opens this design in any browser.'));
  if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(u).then(ok,()=>window.prompt(t('Copy this link'),u));else window.prompt(t('Copy this link'),u);}
function exportLayout(){save(new Blob([D.exportJSON()],{type:'application/json'}),fileBase+'-'+D.now.look+'.json');B.toast(t('Layout saved as a file'));}
$('fileLayout').addEventListener('change',e=>{const f=e.target.files[0];e.target.value='';if(!f)return;if(f.size>3e7){B.toast(t('That file is not a layout from here.'));return;}f.text().then(x=>{const r=D.importJSON(x);
  B.toast(r.error==='flat'?t('That layout belongs to the other flat. Open that flat first.'):r.error?t('That file is not a layout from here.'):r.lost?t('Layout opened. {n} pieces were not recognised and were left out.',{n:r.lost}):r.kept?t('Layout opened'):t('The picture is on the wall, but this browser has no room to keep it for next time.'));},()=>B.toast(t('That file is not a layout from here.')));});
$('filePhoto').addEventListener('change',e=>{const f=e.target.files[0];e.target.value='';if(!f)return;D.addPhoto(f).then(p=>{const i=D.add('artPhoto',room,{photo:p.id});if(i){D.select(i.id);if(B.view!=='plan'&&!seen(i))look(i);}if(!p.kept)B.toast(t('The picture is on the wall, but this browser has no room to keep it for next time.'));},()=>B.toast(t('That picture could not be opened.')));});
const script=u=>new Promise((ok,no)=>{const s=document.createElement('script');s.src=u;s.onload=ok;s.onerror=no;document.head.appendChild(s);});
function saveModel(){const T=window.THREE;B.toast(t('Building the 3D model'));(T.GLTFExporter?Promise.resolve():script('https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/exporters/GLTFExporter.js')).then(()=>{
    const out=new T.Scene();out.name=flatName;const names={};B.hook.hidden.forEach(g=>{g.visible=true;});B.root.updateMatrixWorld(true);
    B.root.traverse(o=>{if(!o.isMesh||!o.geometry||!o.material||o.material.isShaderMaterial||Array.isArray(o.material))return;let id=null;for(let p=o;p&&p!==B.root;p=p.parent){if(!p.visible&&!p.userData.side)return;if(p.userData.item)id=p.userData.item;}
      const m=new T.Mesh(o.geometry,o.material);m.matrix.copy(o.matrixWorld);m.matrix.decompose(m.position,m.quaternion,m.scale);if(id){let g=names[id];if(!g){const it=D.find(id);g=names[id]=new T.Group();g.name=it?D.defOf(it).name:id;out.add(g);}g.add(m);}else out.add(m);});
    new T.GLTFExporter().parse(out,r=>{save(new Blob([r],{type:'model/gltf-binary'}),fileBase+'.glb');B.toast(t('3D model saved'));},{binary:true,onlyVisible:false,maxTextureSize:1024});}).catch(e=>{console.warn(e);B.toast(t('The 3D model could not be made. Check your connection and try again.'));});}
// one file with the flat and this design in it, to send to someone: they can walk round and take the tour, not change it
function buyerTour(){B.toast(t('Packing the tour into one file'));const get=u=>fetch(u).then(r=>{if(!r.ok)throw new Error(u);return r.text();});
  (async()=>{const d=new DOMParser().parseFromString(await get('studio.html'),'text/html');d.querySelectorAll('meta[property],meta[name^=twitter]').forEach(m=>m.remove());
    for(const l of d.querySelectorAll('link[rel=stylesheet]')){const h=l.getAttribute('href');if(/^https?:/.test(h))continue;const s=d.createElement('style');s.textContent=await get(h);l.replaceWith(s);}
    const used={};D.now.items.forEach(i=>{if(i.photo&&D.photos[i.photo])used[i.photo]=D.photos[i.photo];});
    d.getElementById('loadText').textContent=t('Opening the flat');d.querySelector('#loading b').textContent=flatName;
    const first=d.createElement('script');first.textContent=('window.BAIR_TOUR=1;window.BAIR_FLAT='+JSON.stringify(B.FLATKEY)+';window.BAIR_LANG='+JSON.stringify(B.LANG)+';window.BAIR_DESIGN='+JSON.stringify(D.now)+';window.BAIR_PHOTOS='+JSON.stringify(used)+';window.BAIR_TOD='+B.tod.toFixed(2)+';').replace(/</g,'\\u003c');
    d.querySelectorAll('script[src^="flats/"]').forEach(s=>{if(!new RegExp('-'+B.FLATKEY+'(-looks)?\\.js$').test(s.getAttribute('src')))s.remove();});
    const all=[...d.querySelectorAll('script[src]')];all[0].before(first);
    for(const s of all){const code=await get(s.getAttribute('src')),n=d.createElement('script');if(s.dataset.step){n.type=s.type;n.dataset.step=s.dataset.step;}n.textContent=code.replace(/<\/script/gi,'<\\/script').replace(/<!--/g,'<\\!--');s.replaceWith(n);}
    save(new Blob(['<!doctype html>\n'+d.documentElement.outerHTML],{type:'text/html'}),fileBase+'-tour.html');B.toast(t('Tour saved. It is one file that opens in any browser.'));})()
  .catch(e=>{console.warn(e);B.toast(t(location.protocol==='file:'?'Open the page from its web address to download the tour.':'The tour could not be packed. Check your connection and try again.'));});}

/* ---------- hiding the controls, full screen, keys ---------- */
function clean(v){shut();if(v)edit(false);body.classList.toggle('clean',v);if(v&&!coarse)B.toast(t('Press H to bring the controls back'));}
pointer($('bShow'),()=>clean(false));
function full(){if(document.fullscreenElement)document.exitFullscreen();else document.documentElement.requestFullscreen().catch(()=>{});}
addEventListener('keydown',e=>{const el=e.target,typing=el.matches&&el.matches('input:not([type=range]):not([type=color]),select,textarea');
  if(e.key==='Escape'){if(document.querySelector('dialog[open]'))return;if(closeCompare)closeCompare();else if(open)shut(true);else if(!bubble.hidden)bubble.hidden=true;else if(body.classList.contains('clean'))clean(false);else if(tape&&tape.on)tape.back();else if(S.on){if(D.selected)D.select(null);else edit(false);}else if(B.view==='plan'||B.view==='tour')B.setView('first');else return;e.preventDefault();e.stopPropagation();return;}
  if(typing||closeCompare||document.querySelector('dialog[open]'))return;
  if((e.ctrlKey||e.metaKey)&&!e.altKey){if(BUYER||e.code!=='KeyZ'&&e.code!=='KeyY')return;if(e.code==='KeyY'||e.shiftKey)D.redo();else D.undo();e.preventDefault();return;}
  if(e.ctrlKey||e.metaKey||e.altKey)return;
  if(S.on&&D.selected&&!(open&&open.el.contains(el))){const n={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];if(n&&el.type!=='range'&&el.getAttribute('role')!=='tab'){D.nudge(D.selected,n[0],n[1]);e.preventDefault();e.stopPropagation();return;}
    if(e.code==='BracketLeft'||e.code==='BracketRight'){D.update(D.selected,{ry:D.find(D.selected).ry+(e.code==='BracketLeft'?15:-15)});return;}
    if(e.key==='Delete'||e.key==='Backspace'){D.drop(D.selected);e.preventDefault();return;}}
  if(e.repeat)return;const c=e.code;
  if(c==='KeyV')B.setView(B.view==='third'?'first':'third');else if(c==='KeyP')B.setView(B.view==='plan'&&B.plan==='2d'?'first':'plan2');else if(c==='KeyT')B.setView(B.view==='plan'&&B.plan==='3d'?'first':'plan3');
  else if(c==='KeyM'&&tape)measure(!tape.on);else if(c==='KeyH')clean(!body.classList.contains('clean'));else if(c==='KeyC')savePhoto();else if(e.key==='?')keys();else if(e.key==='+'||e.key==='=')B.zoom(.85);else if(e.key==='-')B.zoom(1.18);
  else if(!BUYER&&c==='KeyR')edit(!S.on);else if(!BUYER&&/^Digit[1-9]$/.test(c)){const l=D.LOOKS[c.slice(5)-1];if(l)setLook(l.key);}
},true);

/* ---------- keeping up with the view and the design ---------- */
function viewUI(){const v=B.view;each('#modes button',b=>b.setAttribute('aria-pressed',b.dataset.view===v));$('bDim').querySelector('b').textContent=B.plan==='2d'?'3D':'2D';$('bDim').title=t(B.plan==='2d'?'3D plan':'Flat plan');$('bDim').setAttribute('aria-label',$('bDim').title);here();
  bubble.hidden=true;const w=drawer.querySelector('[data-act=where]');if(w)w.textContent=t(v==='plan'?'See it in the room':'Move on the plan');if(v==='tour')edit(false);}
B.on('view',viewUI);
B.on('place',p=>{here();if(S.on&&follow&&p&&!D.selected&&B.view!=='plan'&&p.key!==room){room=p.key;draw(true);}});
B.on('select',id=>{if(id){const i=D.find(id);if(i)room=D.roomOf(i);}draw();});
B.on('design',()=>{looksUI();miniBase();draw(true);if(!$('popPalette').hidden)each('[data-pal]',q=>q.setAttribute('aria-pressed',q.dataset.pal===D.now.palette),$('popPalette'));});
B.on('moved',i=>{const a=$('eAng');if(a)a.textContent=Math.round(i.ry)+'°';const s=$('eSize');if(s)s.textContent='≈ '+sizeText(i);});
B.on('frame',()=>{if(B.view!=='plan')miniDraw();pillStep();body.classList.toggle('holding',D.dragging);});
if(BUYER){body.classList.add('buyer');if(other)other.closest('p').remove();}
pad();addEventListener('resize',()=>{pad();B.refit();});looksUI();miniBase();viewUI();
if(window.BAIR_TOD)B.setTod(window.BAIR_TOD);
if(D.broken)B.toast(t('That link is not complete. Ask for it again.'));
if(D.lost)B.toast(t('{n} pieces in that link were not recognised and were left out.',{n:D.lost}));
// the loading screen goes once the first picture is up
let frames=0,firstUp=false;const since=Date.now();B.on('frame',()=>{firstUp=true;});const gone=()=>{if(!firstUp&&Date.now()-since<15000||++frames<3){requestAnimationFrame(gone);return;}$('loading').classList.add('gone');setTimeout(()=>{$('loading').hidden=true;},400);
  const drag=coarse||!B.canvas.requestPointerLock,seen=drag?'bair.seen':'bair.mouse';if(!B.store(seen)&&!D.lost&&!D.broken){B.store(seen,'1');B.toast(t(drag?'Drag to look round. Tap the floor to walk.':'Click the view, then move the mouse to look round. W A S D walks, Esc frees the mouse.'));}};requestAnimationFrame(gone);
window.Studio={tape,measure,edit,compare,clean,look,seen,keys,versions,about,savePhoto,saveModel,buyerTour,draw,get room(){return room;},set tab(v){tab=v;draw();},set cat(v){cat=v;draw();}};
})();
