/* Buyant-Od, unit A, 57.38 m², furnished as the developer drew it.
   Wall positions are scaled off the developer's floor plan (about 6.9 mm a pixel) until the room areas match, so they are estimates.
   Metres, x 0..w and z 0..d; the plan is turned half round so its windows face south (+z). */
(window.FLATS=window.FLATS||{}).a={
  title:'Buyant-Od 57.38 m² Interior',
  card:{
    wk:'Buyant-Od · unit A',
    wt:'57.38 m², three rooms',
    wd:'Two bedrooms, an open kitchen with a dining table and a balcony, furnished as the developer drew it.',
    wnote:'Sizes are estimated from the developer’s drawing, so measure on site before buying furniture.'
  },
  size:{w:9.32,d:9.11,h:2.6},
  center:[4.66,4.75],
  start:{x:3.85,z:2.75,yaw:0,pit:-.04},
  rooms:['hall','kitchen','living room','bedroom','second bedroom','bathroom'],
  lamps:[[4.4,3.6],[1.6,6.4],[4.8,7.2],[7.9,7.1],[7.5,3.6],[5.7,1.1]],
  ceilingDiscs:[[4.4,3.6,0],[1.6,6.4,1],[4.8,6.4,2],[4.8,8.2,2],[7.9,7.1,3],[7.5,3.6,4],[5.7,1.1,5]],
  views:{
    over:{az:.62,el:.95,d:19.5,t:[4.6,.2,5]},
    top:{az:0,el:1.555,d:21,t:[4.66,0,4.8]}
  },
  tour:{
    keys:[
      [0,3.85,1.55,2.6,4.0,1.2,5.5],[3,4.1,1.55,3.5,3.0,1.1,3.2],[5.5,4.25,1.55,4.9,2.0,1.0,6.2],[8,3.7,1.55,5.7,1.0,.9,6.4],
      [11,2.9,1.55,5.65,.3,1.0,6.6],[14,2.95,1.55,5.65,1.4,.7,7.2],[17,3.7,1.55,5.7,5.4,1.0,8.0],[20,4.55,1.55,6.2,6.4,1.1,8.0],
      [23,4.55,1.55,7.0,3.5,.7,8.4],[26,5.0,1.55,5.65,7.0,1.1,5.6],[28.5,6.45,1.55,5.62,8.5,.9,6.8],[30.5,6.9,1.55,5.9,9.0,.7,7.6],
      [33,6.85,1.55,6.3,8.2,1.0,8.8],[35.5,6.7,1.55,5.65,5.2,1.1,5.3],[37,5.5,1.55,5.4,5.0,1.2,3.6],[39,4.95,1.55,4.35,7.0,1.0,4.25],
      [41,5.9,1.55,4.3,8.0,.8,4.0],[43,6.45,1.55,3.9,8.2,.7,4.5],[46,6.45,1.55,3.6,9.3,1.2,3.7],[48,5.9,1.55,4.25,4.5,1.1,3.6],
      [50,5.1,1.55,3.6,5.2,1.0,1.8],[52,5.17,1.55,2.7,5.7,.9,.5],[54.5,5.17,1.55,1.9,6.5,.8,.6],[57,5.1,1.55,1.55,6.6,.8,.95]
    ],
    pauses:[[11,3],[20,3.2],[30.5,3.2],[43,3.2],[54.5,3.2]],
    chapters:[
      {f:0,name:'Hall',area:'6.56 m²',txt:'The sliding-door closet is on one side, the second bedroom and bathroom on the other.'},
      {f:5.5,name:'Kitchen',area:'10.11 m²',txt:'An L-shaped counter with a washer under it, and a dining table for six by the balcony door.'},
      {f:17,name:'Living room',area:'12.96 m²',txt:'The kitchen opens straight into it. The sofa faces a wall-mounted TV.'},
      {f:26,name:'Bedroom',area:'11.52 m²',txt:'A double bed under a wall of frames, with a long chest of drawers opposite the window.'},
      {f:39,name:'Second bedroom',area:'9.40 m²',txt:'A second double bed, a chest of drawers by the door and a window on the side wall.'},
      {f:50,name:'Bathroom',area:'4.13 m²',txt:'A full bath, basin and toilet.'}
    ]
  },
panel:`
  <header>
    <h1>Buyant-Od, unit A <span>57.38 m²</span></h1>
    <p class="sub">Three rooms, furnished as the developer drew it.</p>
    <p class="sub"><a href="?flat=c">See unit C, 40.52 m²</a></p>
  </header>

  <section>
    <h2>View</h2>
    <div class="row" id="views">
      <button data-v="over">Overview</button>
      <button data-v="top">Top</button>
    </div>
    <div class="row" style="margin-top:8px">
      <button id="bLabels" aria-pressed="true">Room labels</button>
    </div>
  </section>

  <section>
    <h2>Rooms</h2>
    <table>
      <tr><td>Living room</td><td>12.96 m²</td></tr>
      <tr><td>Bedroom</td><td>11.52 m²</td></tr>
      <tr><td>Kitchen</td><td>10.11 m²</td></tr>
      <tr><td>Second bedroom</td><td>9.40 m²</td></tr>
      <tr><td>Hall</td><td>6.56 m²</td></tr>
      <tr><td>Bathroom</td><td>4.13 m²</td></tr>
      <tr><td>Closet</td><td>1.70 m²</td></tr>
      <tr><td>Balcony (counted)</td><td>1.00 m²</td></tr>
    </table>
  </section>

  <p class="note">Room areas are the developer’s. Wall lengths are scaled from their drawing, so treat every size as an estimate. Measure on site before buying furniture.</p>
`,
  /* Mongolian. Chapters follow tour.chapters in order (areas come from there); rooms follow `rooms`, in the genitive and
     capitalised, because they open the light-switch prompt ('{room} гэрэл асаах');
     words are the English text used in build() and play() below. Shared viewer words are in i18n.js. */
  i18n:{mn:{
    title:'Буянт-Од, 57.38 м² орон сууц',
    card:{
      wk:'Буянт-Од · А төрөл',
      wt:'57.38 м², гурван өрөө',
      wd:'Хоёр унтлагын өрөө, хоолны ширээ, тагттай нээлттэй гал тогоо. Барилгын компанийн зураг дээрх шиг тавилгатай.',
      wnote:'Хэмжээг барилгын компанийн зургаас ойролцоогоор тооцсон тул тавилга авахаасаа өмнө газар дээр нь хэмжээрэй.'
    },
    rooms:['Коридорын','Гал тогооны','Зочны өрөөний','Унтлагын өрөөний','2-р унтлагын өрөөний','Угаалгын өрөөний'],
    chapters:[
      {name:'Коридор',txt:'Нэг талд нь гүйдэг хаалгатай хувцасны шүүгээ, нөгөө талд нь унтлагын өрөө 2 болон угаалгын өрөө.'},
      {name:'Гал тогоо',txt:'Г хэлбэрийн тавцан, доор нь угаалгын машин. Тагтны хаалганы дэргэд зургаан хүний хоолны ширээ.'},
      {name:'Зочны өрөө',txt:'Гал тогооноос шууд орно. Буйдан ханан дээрх зурагтын яг өөдөөс харсан.'},
      {name:'Унтлагын өрөө',txt:'Жаазтай зургуудын доор хоёр хүний ор, цонхны эсрэг талд шургуулгатай урт шүүгээ.'},
      {name:'Унтлагын өрөө 2',txt:'Энд бас хоёр хүний ор, хаалганы дэргэд шургуулгатай шүүгээ, хажуу хананд цонх.'},
      {name:'Угаалгын өрөө',txt:'Ванн, угаалтуур, суултуур.'}
    ],
    words:{
      'Living room':'Зочны өрөө','Kitchen':'Гал тогоо','Bedroom':'Унтлагын өрөө','Second bedroom':'Унтлагын өрөө 2',
      'Bathroom':'Угаалгын өрөө','Hall':'Коридор','Closet':'Хувцасны шүүгээ','Balcony':'Тагт','1.00 m² counted':'1.00 м² (тооцсон)',
      'Turn on the TV':'Зурагт асаах','Turn off the TV':'Зурагт унтраах','Flush':'Ус татах','Sit at the table':'Ширээнд суух'
    },
    panel:`
  <header>
    <h1>Буянт-Од, А төрөл <span>57.38 м²</span></h1>
    <p class="sub">Гурван өрөө, барилгын компанийн зураг дээрх шиг тавилгатай.</p>
    <p class="sub"><a href="?flat=c">С төрлийг үзэх, 40.52 м² (англиар)</a></p>
  </header>

  <section>
    <h2>Харах</h2>
    <div class="row" id="views">
      <button data-v="over">Ерөнхий</button>
      <button data-v="top">Дээрээс</button>
    </div>
    <div class="row" style="margin-top:8px">
      <button id="bLabels" aria-pressed="true">Өрөөний нэр</button>
    </div>
  </section>

  <section>
    <h2>Өрөөнүүд</h2>
    <table>
      <tr><td>Зочны өрөө</td><td>12.96 м²</td></tr>
      <tr><td>Унтлагын өрөө</td><td>11.52 м²</td></tr>
      <tr><td>Гал тогоо</td><td>10.11 м²</td></tr>
      <tr><td>Унтлагын өрөө 2</td><td>9.40 м²</td></tr>
      <tr><td>Коридор</td><td>6.56 м²</td></tr>
      <tr><td>Угаалгын өрөө</td><td>4.13 м²</td></tr>
      <tr><td>Хувцасны шүүгээ</td><td>1.70 м²</td></tr>
      <tr><td>Тагт (талбайд тооцсон)</td><td>1.00 м²</td></tr>
    </table>
  </section>

  <p class="note">Өрөөний талбайг барилгын компанийн зургаас авсан. Ханын уртыг тэр зургаас масштабаар тооцсон тул бүх хэмжээ ойролцоо. Тавилга авахаасаа өмнө газар дээр нь хэмжээрэй.</p>
`
  }},
  build(kit){
const {M,mat,canvasTex,root,box,cyl,plant,wc,fit,plate,label,curtain,rod,bowl}=kit;
const {w:W,d:D,h:H}=this.size,F=window.FURNITURE(kit);
const north=Math.PI,east=Math.PI/2,west=-Math.PI/2,always=()=>true;
M.curtain.color.set('#b08a68');M.bathTile.color.set('#8d939c');

/* ---------- floors ---------- */
[[3.26,2.29,5.61,5,'floor'],[3.38,2.14,4.33,2.29,'floor'],[3.26,5,6.41,D,'floor'],[6.41,5,W,D,'floor'],[5.61,2.29,W,5,'floor'],
 [2.09,2.29,3.26,4.13,'floor'],[0,4.73,3.26,7.93,'floor'],[4.7,0,6.7,2.29,'tile']].forEach(r=>{
  box(r[0]-.2,r[1]-.2,r[2]+.2,r[3]+.2,-.12,-.002,'slab',null,true);box(r[0],r[1],r[2],r[3],-.002,0,r[4]).castShadow=false;});
box(-.05,7.93,2.84,9.4,-.12,-.002,'slab',null,true);box(0,7.93,2.84,9.38,-.002,0,'tile').castShadow=false;

/* ---------- walls ---------- */
const WALLS=[
 // living room and bedroom windows, south
 [3.26,D,3.81,D+.2,0,H,'wall','S'],[3.81,D,5.72,D+.2,0,.5,'wall','S'],[3.81,D,5.72,D+.2,2.2,H,'wall','S'],[3.81,D+.08,5.72,D+.12,.5,2.2,'glass','S'],
 [5.72,D,7.07,D+.2,0,H,'wall','S'],[7.07,D,8.77,D+.2,0,.9,'wall','S'],[7.07,D,8.77,D+.2,2.2,H,'wall','S'],[7.07,D+.08,8.77,D+.12,.9,2.2,'glass','S'],
 [8.77,D,W+.2,D+.2,0,H,'wall','S'],
 [2.84,7.93,3.26,D+.2,0,H,'wall'],                                                     // between living room and balcony
 // kitchen window and balcony door
 [-.2,7.93,.75,8.31,0,H,'wall','S'],[.75,7.93,1.75,8.31,0,.9,'wall','S'],[.75,7.93,2.45,8.31,2.2,H,'wall','S'],[2.45,7.93,2.84,8.31,0,H,'wall','S'],
 [.75,8.1,1.75,8.14,.9,2.2,'glass','S'],[1.75,8.1,2.45,8.14,0,2.2,'glass','S'],
 [-.2,4.54,0,7.93,0,H,'wall','W'],[0,4.54,3.26,4.73,0,H,'wall','N'],
 [1.88,2.29,2.09,4.54,0,H,'wall','W'],[2.09,4.13,3.26,4.54,0,H,'wall'],                // behind the closet, and the air shaft
 [3.05,4.73,3.26,5.36,0,H,'wall'],                                                     // stub beside the washer
 // north: entry door and bathroom door
 [1.88,2.09,3.38,2.29,0,H,'wall','N'],[3.38,2.09,4.33,2.29,2.1,H,'wall','N'],[3.38,2.14,4.33,2.19,0,2.1,'woodDark','N'],
 [4.33,2.09,4.8,2.29,0,H,'wall','N'],[4.8,2.09,5.54,2.29,2.1,H,'wall','N'],[5.54,2.09,W+.2,2.29,0,H,'wall','N'],
 // east, with the second bedroom window
 [W,2.29,W+.2,3.07,0,H,'wall','E'],[W,3.07,W+.2,4.52,0,.9,'wall','E'],[W,3.07,W+.2,4.52,2.2,H,'wall','E'],[W+.08,3.07,W+.12,4.52,.9,2.2,'glass','E'],
 [W,4.52,W+.2,D,0,H,'wall','E'],
 [5.61,2.29,5.72,3.87,0,H,'wall'],[5.61,4.72,5.72,4.9,0,H,'wall'],[5.61,3.87,5.72,4.72,2.1,H,'wall'],   // second bedroom door wall
 [5.61,4.9,W,5,0,H,'wall'],                                                            // between the bedrooms
 [6.41,5,6.51,5.17,0,H,'wall'],[6.41,6.03,6.51,D,0,H,'wall'],[6.41,5.17,6.51,6.03,2.1,H,'wall'],         // bedroom door wall
 [4.48,-.2,4.7,2.09,0,H,'wall'],[6.7,-.2,7.22,2.09,0,H,'wall'],[4.7,-.2,6.7,0,0,H,'wall','N']           // bathroom
];
// door casings
[[5.12,5.17],[6.03,6.08]].forEach(z=>fit(6.395,z[0],6.525,z[1],0,2.15,'trim'));fit(6.395,5.12,6.525,6.08,2.1,2.15,'trim');
[[3.82,3.87],[4.72,4.77]].forEach(z=>fit(5.595,z[0],5.735,z[1],0,2.15,'trim'));fit(5.595,3.82,5.735,4.77,2.1,2.15,'trim');
[[4.75,4.8],[5.54,5.59]].forEach(x=>fit(x[0],2.075,x[1],2.305,0,2.15,'trim','N'));fit(4.75,2.075,5.59,2.305,2.1,2.15,'trim','N');
[[3.33,3.38],[4.33,4.38]].forEach(x=>fit(x[0],2.175,x[1],2.305,0,2.15,'trim','N'));fit(3.33,2.175,4.38,2.305,2.1,2.15,'trim','N');
fit(4.12,2.19,4.24,2.23,1.02,1.05,'metal','N');                                        // entry door lever
// window frames and sills: south windows run along x, the east one along z
function southWindow(x0,x1,sill,z){[x0,(x0+x1)/2-.025,x1-.05].forEach(x=>fit(x,z+.06,x+.05,z+.14,sill,2.2,'black','S'));
  [sill,2.15].forEach(y=>fit(x0,z+.06,x1,z+.14,y,y+.05,'black','S'));if(sill)fit(x0-.04,z-.05,x1+.04,z+.08,sill-.03,sill,'trim','S');}
southWindow(3.81,5.72,.5,D);southWindow(7.07,8.77,.9,D);southWindow(.75,1.75,.9,8.02);southWindow(1.75,2.45,0,8.02);
fit(1.83,8.04,1.86,8.08,.95,1.15,'metal','S');
[3.07,3.77,4.47].forEach(z=>fit(W+.06,z,W+.14,z+.05,.9,2.2,'black','E'));[.9,2.15].forEach(y=>fit(W+.06,3.07,W+.14,4.52,y,y+.05,'black','E'));
fit(W-.05,3.03,W+.08,4.56,.87,.9,'trim','E');
// switches and sockets
plate(4.48,2.29,1.1,0,1,false,'N');plate(4.66,2.29,1.1,0,1,false,'N');plate(2.65,7.93,1.1,0,-1,false,'S');plate(6.41,6.25,1.1,-1,0,false);plate(6.51,6.25,1.1,1,0,false);
plate(5.95,4.9,1.1,0,-1,false);
plate(6.41,8.95,.3,-1,0,true);plate(W,6.05,.55,-1,0,true,'E');plate(3.05,4.9,1.15,-1,0,true);
// bathroom wall tiles
fit(4.7,0,4.706,2.09,0,H,'bathTile');fit(6.694,0,6.7,2.09,0,H,'bathTile');fit(4.7,0,6.7,.006,0,H,'bathTile','N');
fit(4.7,2.084,4.8,2.09,0,H,'bathTile','N');fit(5.54,2.084,6.7,2.09,0,H,'bathTile','N');fit(4.8,2.084,5.54,2.09,2.1,H,'bathTile','N');
kit.walls(WALLS,always);

/* ---------- hall ---------- */
F.wardrobe(2.09,3.21,east,1.84,1.05);
box(3.45,2.32,4.25,2.75,0,.012,'rugDark').castShadow=false;

/* ---------- doors, drawn open ---------- */
const bedDoor=F.leaf(6.43,5.18,-north,.84),secondDoor=F.leaf(5.7,4.71,0,.83),bathDoor=F.leaf(5.53,2.27,north*1.5,.72);

/* ---------- kitchen ---------- */
F.counter(0,6.255,east,1.81);F.counter(1.23,4.73,0,2.46);
F.washer(2.755,4.73,0);F.fridge(0,7.5,east);F.hob(0,6.7,east);F.sink(1.4,4.73,0);
F.cupboard(.65,4.73,0,1.3,'slab');F.shelves(1.75,4.73,0,.85);F.cupboard(2.6,4.73,0,.85,'kBlack');F.cupboard(0,5.73,east,.75,'slab');
box(0,6.41,.4,6.99,1.6,1.72,'metal');box(0,6.55,.22,6.85,1.72,H,'metal');               // hood
F.kettle(.3,.9,5.75);
box(.45,4.86,.75,5.2,.9,.918,'kWalnut');cyl(2.15,4.95,.052,.9,1.08,'glass');cyl(2.15,4.95,.046,.9,1.02,'kOak');cyl(2.15,4.95,.055,1.08,1.105,'walnutDark');
const dining=F.diningSet(1.85,6.6,0,1.5,.85);
bowl(1.85,.8,6.6,.13,'#e9e7e2',root);

/* ---------- living room ---------- */
box(3.95,6.4,6,8.75,0,.01,'rugDark').castShadow=false;box(4.2,7.7,5.4,8.75,.01,.012,'rug').castShadow=false;
const sofa=F.sofa(3.29,7.54,east,2.5);
F.coffeeTable(5.1,7.55,east,1.3,.65);
const tv=F.tvUnit(6.41,7.78,west,2.2);
plant(6.2,6.45,.55);
const livingCurtains=[curtain(3.62,3.98,D-.07),curtain(5.56,5.92,D-.07)];rod(3.56,5.98,D-.07);
box(4.15,D-.12,5.4,D-.02,.1,.42,'white');                                               // radiator

/* ---------- bedroom ---------- */
const bed=F.bed(W,7.54,west,1.8,2.15);
F.nightstand(W,8.74,west);F.nightstand(W,6.34,west);
F.dresser(8.25,5,0,1.9,.85,'white');
F.vase(7.45,.85,5.2,.45,'black');F.vase(9.05,.85,5.2,.45,'black');[8.05,8.25,8.45].forEach(x=>F.vase(x,.85,5.2,.2,'metal'));
const bedCurtains=[curtain(6.88,7.24,D-.07),curtain(8.6,8.96,D-.07)];rod(6.82,9.02,D-.07);
box(7.3,D-.12,8.55,D-.02,.15,.62,'white');
// black and white prints over the headboard
const print=(name,draw)=>mat(name,{map:canvasTex(256,320,g=>{g.fillStyle='#e9e7e2';g.fillRect(0,0,256,320);g.strokeStyle=g.fillStyle='#22242a';draw(g);}),roughness:.7});
print('artRings',g=>{g.lineWidth=9;for(let r=20;r<150;r+=24){g.beginPath();g.arc(128,190,r,0,Math.PI*2);g.stroke();}});
print('artHills',g=>{[[240,60],[200,110],[150,80]].forEach((h,i)=>{g.globalAlpha=.4+i*.3;g.beginPath();g.moveTo(0,320);g.lineTo(60+i*50,h[0]-h[1]);g.lineTo(256,h[0]);g.lineTo(256,320);g.fill();});});
print('artLines',g=>{g.lineWidth=7;for(let x=30;x<240;x+=22){g.beginPath();g.moveTo(x,40);g.bezierCurveTo(x+40,120,x-40,200,x,280);g.stroke();}});
print('artBlocks',g=>{[[30,40,110,150],[150,70,76,90],[60,200,166,80]].forEach(r=>g.fillRect(r[0],r[1],r[2],r[3]));});
[[7,1.32,.3,.38,'artRings'],[7.36,1.4,.34,.46,'artHills'],[7.76,1.48,.34,.34,'artLines'],[8.12,1.3,.3,.4,'artBlocks'],
 [7.2,1.92,.3,.3,'artBlocks'],[7.62,1.9,.36,.4,'artHills'],[8.08,1.8,.28,.36,'artRings']].forEach(p=>F.picture(W,p[1],p[0],west,p[2],p[3],p[4]));

/* ---------- second bedroom ---------- */
const secondBed=F.bed(7.97,4.9,north,1.5,2);
F.nightstand(9,4.9,north);F.nightstand(6.92,4.9,north);
F.dresser(5.72,3.03,east,1.45,1.1,'kOak');
mat('artStripes',{map:canvasTex(256,192,g=>{g.fillStyle='#f1eee8';g.fillRect(0,0,256,192);
  ['#7a8c6e','#c46b4a','#3f5d8a','#d9a441','#8b6fb0','#4f8f95','#b85c5c'].forEach((c,i)=>{g.fillStyle=c;g.fillRect(24+i*30,30+(i*37)%40,22,120-(i*23)%50);});}),roughness:.7});
F.picture(7.97,1.35,4.9,north,.8,.6,'artStripes');
const secondCurtains=[curtain(2.9,3.22,W-.07,'E'),curtain(4.38,4.7,W-.07,'E')];rod(2.86,4.74,W-.07,'E');
box(W-.1,3.3,W-.01,4.3,.15,.62,'white');

/* ---------- bathroom ---------- */
F.bathtub(5.86,0,0,1.6);F.basin(6.7,1.1,west);wc(root,6.7,1.72,west);
box(4.706,.9,4.86,1.5,1.2,1.9,'kOak');box(5.15,.85,5.85,1.3,0,.012,'throw').castShadow=false;

/* ---------- balcony ---------- */
box(-.02,8.31,0,9.38,0,1.1,'glass',null,true);box(0,9.36,2.84,9.38,0,1.1,'glass',null,true);
box(-.03,9.35,2.84,9.39,1.1,1.14,'metal');box(-.03,8.31,.01,9.38,1.1,1.14,'metal');
F.eggChair(2.15,8.86,north);plant(.3,9.05,.6);plant(.72,9.1,.4);

/* ---------- room labels ---------- */
label('Living room','12.96 m²',4.8,7.4);label('Kitchen','10.11 m²',1.6,6.4);label('Bedroom','11.52 m²',7.9,7.2);
label('Second bedroom','9.40 m²',7.5,3.5);label('Bathroom','4.13 m²',5.7,1.1);label('Hall','6.56 m²',4.4,3.6);
label('Closet','1.70 m²',2.6,3.2,2.7);label('Balcony','1.00 m² counted',1.4,8.9,1.5);

return {
  api:{},
  play(kit){
    const {thing,points,water,swingDoor,lightSwitches,drapes,faucet,kettleAt,seatAt,SOUND}=kit;
swingDoor(bedDoor,-north,-east,[5.59,6.55,5.16,6.04],[[5.9,1.1,5.2],[6.46,1.1,5.6]],[[6.44,1.1,5.6],[6.44,1.05,5.9]]);
swingDoor(secondDoor,0,east,[5.6,6.53,3.86,4.73],[[6.15,1.1,4.71],[5.66,1.1,4.3]],[[5.69,1.1,4.3],[5.69,1.05,4]]);
swingDoor(bathDoor,north*1.5,north,[4.81,5.55,2.12,2.99],[[5.53,1.1,2.65],[5.17,1.1,2.2]],[[5.17,1.1,2.25],[4.95,1.05,2.25]]);
lightSwitches([[4.48,1.1,2.31],[2.65,1.1,7.91],[6.39,1.1,6.25],[6.53,1.1,6.25],[5.95,1.1,4.88],[4.66,1.1,2.31]]);
thing('toggle',{goal:'screen',sound:'click',at:()=>points(tv.anchors),label:on=>on?'Turn on the TV':'Turn off the TV',apply:t=>{M.tv.emissiveIntensity=.95*(1-t);}});
drapes(livingCurtains,3.62,5.92,[[3.8,1.3,9.02],[4.76,1.4,9.02],[5.74,1.3,9.02]]);
drapes(bedCurtains,6.88,8.96,[[7.06,1.3,9.02],[7.92,1.4,9.02],[8.78,1.3,9.02]]);
drapes(secondCurtains,2.9,4.7,[[9.22,1.3,3.06],[9.22,1.4,3.8],[9.22,1.3,4.54]],'z');
faucet([1.4,1.1,4.85],water(1.4,1.1,4.95,.91),always);
faucet([6.6,1.02,1.1],water(6.5,1.06,1.1,.9),always);
kettleAt(.3,.9,5.75);
thing('once',{at:()=>points([[6.66,.84,1.72],[6.35,.45,1.72]]),label:()=>'Flush',run:()=>SOUND.flush()});
seatAt('sofa','Sit on the sofa',sofa.anchors,sofa.pose,always);
seatAt('bed','Lie on the bed',bed.anchors,bed.pose,always);
seatAt('bed','Lie on the bed',secondBed.anchors,secondBed.pose,always);
seatAt(null,'Sit at the table',dining.anchors,dining.pose,always);
  }
};
  }
};
