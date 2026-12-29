/* The front page. Every flat in window.FLATS becomes a block with a photo, the list of its rooms and its furnished plan. The plans
   are all drawn to one scale, so a smaller flat looks smaller, and the orange mark shows where the photo was taken. Pressing a room,
   in the list or on the plan, changes the photo, and the tour then starts in that room.
   The pictures are in flats/photos/, made by flats/photos.js. The words are in i18n.js, and each flat's own under `card` in its file. */
(function(){
const $=id=>document.getElementById(id),FLATS=window.FLATS,own=(o,k)=>!!o&&Object.prototype.hasOwnProperty.call(o,k);
const store=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v);}catch(e){}return null;};
// the language is chosen as in viewer.js: ?lang= first, then the one saved, then the one for a first visit
const known=k=>k==='en'||own(window.I18N,k),ask=(new URLSearchParams(location.search).get('lang')||'').toLowerCase(),saved=(store('bair.lang')||'').toLowerCase();
const LANG=known(ask)?ask:known(saved)?saved:window.FIRST_LANG||'en',PACK=LANG==='en'?null:window.I18N[LANG];
if(ask===LANG)store('bair.lang',LANG);
const t=s=>PACK?own(PACK.words,s)?PACK.words[s]:PACK.fix(s):s,esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
document.documentElement.lang=LANG;document.title=t(document.title);
document.querySelectorAll('[data-t]').forEach(e=>{e.textContent=t(e.textContent);});
(()=>{const to=LANG==='en'?Object.keys(window.I18N)[0]:'en',a=$('lang');a.href='?lang='+to;a.lang=a.hreflang=to;a.textContent=to==='en'?'EN':'МН';a.title=to==='en'?'English':window.I18N[to].name;a.setAttribute('aria-label',a.title);a.hidden=false;})();

// a flat that has no page in this language still has its card in it, and says so
const cardOf=f=>Object.assign({},f.card,own(f.i18n,LANG)?f.i18n[LANG].card:own(f.card.i18n,LANG)?f.card.i18n[LANG]:null);
const EDGE=.3,wide=f=>f.bounds[2]-f.bounds[0]+EDGE*2,deep=f=>f.bounds[3]-f.bounds[1]+EDGE*2;   // the plan pictures reach 30 cm past the outline
const WIDEST=Math.max(...Object.values(FLATS).map(wide)),r2=v=>Math.round(v*100)/100;

function block(key,f,first){
  const c=cardOf(f),words=Object.assign({},c.words,own(f.i18n,LANG)?f.i18n[LANG].words:null),tf=s=>own(words,s)?words[s]:t(s),home=f.places.find(p=>p.key===f.home)||f.places[0],el=document.createElement('article');el.className='flat';el.setAttribute('aria-labelledby','h-'+key);
  const photo=p=>'flats/photos/'+key+'-'+p.key+'.jpg',W=wide(f),D=deep(f);
  el.innerHTML='<div class="head"><h2 id="h-'+key+'">'+esc(c.name)+' <span>'+esc(t(c.area))+'</span></h2><p>'+esc(c.wd)+'</p>'+
      '<a class="go">'+esc(c.go)+'</a>'+(LANG!=='en'&&!own(f.i18n,LANG)?'<small>'+esc(t('The tour of this flat is in English.'))+'</small>':'')+'</div>'+
    '<div class="inside"><a class="photo" tabindex="-1" aria-hidden="true"><img src="'+photo(home)+'" alt="" width="1400" height="1050"'+(first?' fetchpriority="high"':' loading="lazy"')+'></a>'+
    '<div class="rooms" role="group" aria-label="'+esc(t('Rooms'))+'">'+f.places.map(p=>'<button type="button" data-room="'+p.key+'"><b>'+esc(tf(p.name))+'</b> <span>'+esc(tf(p.area))+'</span></button>').join('')+'</div></div>'+
    '<div class="plan" style="--w:'+(W/WIDEST).toFixed(4)+'"><img src="flats/photos/'+key+'-plan.jpg" alt="'+esc(t('Floor plan'))+'" width="'+Math.round(W*100)+'" height="'+Math.round(D*100)+'"'+(first?'':' loading="lazy"')+'>'+
      '<svg viewBox="'+[f.bounds[0]-EDGE,f.bounds[1]-EDGE,W,D].map(r2).join(' ')+'" aria-hidden="true"><defs><radialGradient id="g-'+key+'" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="2.4"><stop offset="0" stop-color="#f39a1f" stop-opacity=".85"/><stop offset="1" stop-color="#f39a1f" stop-opacity="0"/></radialGradient></defs>'+
      f.places.map(p=>'<g data-room="'+p.key+'"><title>'+esc(tf(p.name))+'</title>'+p.rects.map(r=>'<rect x="'+r[0]+'" y="'+r[1]+'" width="'+r2(r[2]-r[0])+'" height="'+r2(r[3]-r[1])+'"/>').join('')+'</g>').join('')+
      '<g class="mark"><path d="M0 0L-1.36 1.98A2.4 2.4 0 0 0 1.36 1.98Z" fill="url(#g-'+key+')"/><circle r=".27" fill="#fdfbf6"/><circle r=".19" fill="#e07f00"/></g></svg></div>';
  const mark=el.querySelector('.mark'),box=el.querySelector('.photo');let turn=0,wanted=home;
  function show(p,now){wanted=p;
    el.querySelectorAll('.rooms button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.room===p.key));
    const to=-p.cam.yaw*180/Math.PI;turn+=((to-turn)%360+540)%360-180;   // the short way round
    mark.style.transform='translate('+p.cam.x+'px,'+p.cam.z+'px) rotate('+r2(turn)+'deg)';
    const href=(f.page||'studio.html')+'?flat='+key+'&lang='+LANG+(p===home?'':'&room='+p.key);el.querySelector('.go').href=box.href=href;
    if(now)return;
    // the new photo comes in over the old one, once it has arrived
    const img=new Image();img.alt='';img.className='in';img.onerror=()=>{if(wanted===p)wanted=null;};   // so the same room can be pressed again
    img.onload=()=>{if(wanted!==p)return;const old=[...box.children];box.append(img);img.getBoundingClientRect();img.classList.remove('in');setTimeout(()=>old.forEach(o=>o.remove()),350);};img.src=photo(p);}
  const pick=e=>{const b=e.target.closest('[data-room]'),p=b&&f.places.find(q=>q.key===b.dataset.room);if(p&&p!==wanted)show(p);};
  el.querySelector('.rooms').addEventListener('click',pick);el.querySelector('.plan').addEventListener('click',pick);
  show(home,true);return el;}
Object.keys(FLATS).forEach((k,i)=>$('flats').append(block(k,FLATS[k],i===0)));
$('note').textContent=t('Sizes are estimated from the developer’s drawings, so measure on site before buying furniture.');
})();
