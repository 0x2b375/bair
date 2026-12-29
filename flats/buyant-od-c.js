/* Buyant-Od, unit C, 40.52 m². Everything that belongs to this one flat; viewer.js draws and plays it.
   Metres, x 0..w runs west to east and z 0..d runs north to south. */
(window.FLATS=window.FLATS||{}).c={
  title:'Buyant-Od 40.52 m² Interior',
  page:'buyant-od-c.html',               // its own address, with the words and the picture that a shared link shows
  card:{                                 // for the front page
    name:'Unit C',
    area:'40.52 m²',
    go:'Walk through unit C',
    wk:'Buyant-Od · unit C',
    wt:'Your 40.52 m² home, before it is built',
    wd:'One bedroom, handover late 2027. Black and white, a two-monitor gaming desk, shelves for the figures and a long kitchen bar.',
    wnote:'Sizes are estimated from the brochure drawing, so measure on site before buying furniture.'
  },
  size:{w:6,d:6.75,h:2.6},
  center:[3,3.4],                        // the sun and the view from the windows turn about this point
  bounds:[-.2,-.2,6.2,8.35],             // the outline with the balcony: what the floor plan has to show
  home:'living',                         // where a visit starts
  // the rooms: rects are [x0,z0,x1,z1]; cam is where you stand when you go there, and which way you look
  places:[
    {key:'living',name:'Living room',area:'12.90 m²',rects:[[3,2.45,6,6.75]],cam:{x:5.55,z:2.75,yaw:-.62,pit:-.14}},
    {key:'bedroom',name:'Bedroom',area:'12.43 m²',rects:[[0,2.5,2.9,6.75]],cam:{x:2.5,z:2.85,yaw:-.52,pit:-.14}},
    {key:'kitchen',name:'Kitchen',area:'5.88 m²',rects:[[3.85,0,6,2.45]],cam:{x:4.3,z:3.12,yaw:2.62,pit:-.14}},
    {key:'bathroom',name:'Bathroom',area:'4.35 m²',rects:[[0,0,1.9,2.4]],cam:{x:1.05,z:1.73,yaw:3.08,pit:-.32}},
    {key:'hall',name:'Hall',area:'3.37 m²',rects:[[2,0,3.75,2.45]],cam:{x:2.9,z:.4,yaw:0,pit:-.3}},
    {key:'balcony',name:'Balcony',area:'1.15 m² counted',rects:[[2.9,6.95,6.2,8.3]],cam:{x:3.95,z:6.42,yaw:0,pit:-.27},out:true}
  ],
  rooms:['hall','kitchen','living room','bedroom','bathroom'],
  lamps:[[2.9,1.2],[4.9,1.2],[4.5,4.4],[1.4,4.5],[.95,1.2]],   // one light per room, in the order above
  ceilingDiscs:[[2.9,1.2,0],[4.9,1.2,1],[4.5,3.5,2],[4.5,5.6,2],[1.4,3.6,3],[1.4,5.5,3],[.95,1.2,4]],   // x, z, room
  views:{
    over:{az:.62,el:.92,d:14.5,t:[3,.4,3.6]},
    top:{az:0,el:1.555,d:15.5,t:[3,0,3.9]},
    living:{az:.35,el:.72,d:8,t:[4.5,.6,4.6]},
    bed:{az:-.35,el:.78,d:8,t:[1.5,.6,4.7]},
    desk:{az:-1.15,el:.5,d:4.2,t:[2.5,1,5.95]},
    deskC:{az:.95,el:.3,d:4.6,t:[.7,.95,3.35]},
    bath:{az:.35,el:1.2,d:7,t:[1.3,.4,1.3]},
    kitchen:{az:.25,el:.85,d:6.5,t:[4.9,.5,1.5]},
    corner:{az:2.6,el:.7,d:5,t:[.7,.5,6.1]},
    fig:{az:-1.0,el:.3,d:3.4,t:[2.8,1.35,6.0]}
  },
  tour:{
    // film second, camera x y z, point looked at x y z
    keys:[
   [0,2.85,1.55,.30,2.9,1.2,3.0],[3,2.95,1.55,1.0,3.6,1.1,3.0],[5,3.2,1.55,1.9,4.9,1.0,1.0],[7.2,3.4,1.55,3.0,4.9,1.0,1.4],
   [9.2,4.4,1.55,3.6,4.9,.9,.7],[12,4.85,1.55,3.55,5.0,.9,.5],[15,4.45,1.55,3.8,5.3,.9,6.1],[19.6,4.0,1.55,5.0,5.4,.9,6.0],
   [21.2,3.9,1.55,5.3,4.6,.8,3.2],[23.2,3.45,1.55,3.8,3.2,1.3,1.5],[25,3.0,1.55,2.1,2.4,1.2,2.9],[26.4,2.55,1.55,2.55,2.0,1.1,4.0],
   [28.6,2.45,1.55,2.85,1.2,.9,5.0],[31,1.3,1.55,4.5,2.0,1.0,6.0],[33,1.5,1.55,4.7,1.2,.7,2.8],[35,2.4,1.55,3.3,2.3,1.3,.8],
   [37,2.45,1.55,1.6,1.2,1.1,1.2],[38.6,2.15,1.55,1.35,.6,.9,1.0],[41,1.95,1.55,1.30,.55,.9,.7],[43.5,1.85,1.55,1.30,.5,.95,.5]
    ],
  pauses:[[3.0,2.8],[9.2,3.2],[15.0,3.2],[28.6,3.2],[41.0,3.2]],   // film second, seconds of pause
  chapters:[
   {f:0,name:'Hall',area:'3.37 m²',txt:'Straight ahead you see the bar and the living room, so the flat feels open the moment you step in.'},
   {f:5,name:'Kitchen',area:'5.88 m²',txt:'A 2.1 m bar runs to the fridge wall with the sink and tap built in, and three stools along it.'},
   {f:15,name:'Living room',area:'12.90 m²',txt:'One sofa faces the 55 inch TV on its rolling stand at the east wall. The folding table waits at the end of the sofa and opens to the full length of the sofa for guests.',any:'Open to the kitchen, with a glass door to the balcony on the south side.'},
   {f:24,name:'Bedroom',area:'12.43 m²',txt:'A storage bed instead of a wardrobe leaves room for the two-monitor desk and the figure shelves.',any:'Quiet, at the end of the flat, with a wide window on the south side.'},
   {f:36,name:'Bathroom',area:'4.35 m²',txt:'A quarter-round corner shower with sliding glass doors, and the toilet tucked in the pocket out of sight from the door.'}
  ]
  },

  /* Mongolian, laid out as in flat A: rooms are in the genitive for the light switches, and words are the English text used below. */
  i18n:{mn:{
    title:'Буянт-Од, 40.52 м² орон сууц',
    card:{
      name:'С төрөл',
      go:'С төрлийг 3D-ээр үзэх',
      wk:'Буянт-Од · С төрөл',
      wt:'40.52 м² байраа баригдахаас нь өмнө үзээрэй',
      wd:'Нэг унтлагын өрөөтэй, 2027 оны сүүлээр ашиглалтад орно. Хар, цагаан өнгөөр тохижуулсан. Хоёр дэлгэцтэй компьютер тоглоомын ширээ, цуглуулгын тавиур, гал тогооны урт бартай.',
      wnote:'Хэмжээг барилгын танилцуулга дахь зургаас ойролцоогоор тооцсон тул тавилга авахаасаа өмнө газар дээр нь хэмжээрэй.'
    },
    rooms:['Коридорын','Гал тогооны','Зочны өрөөний','Унтлагын өрөөний','Угаалгын өрөөний'],
    chapters:[
      {name:'Коридор',txt:'Орж ирмэгц бар, зочны өрөө эгц урд харагдах тул байр уужим санагдана.'},
      {name:'Гал тогоо',txt:'Хөргөгчтэй хана хүртэл 2.1 м урт бар. Дээр нь угаалтуур, цорго, дагуу нь гурван сандал.'},
      {name:'Зочны өрөө',txt:'Буйдан нь зүүн ханын дэргэдэх дугуйт суурьтай 55 инчийн зурагтын өөдөөс харсан. Захад нь эвхдэг ширээ бий. Зочин ирэхэд дэлгэвэл буйдантай ижил урттай болно.',any:'Гал тогоотой нийлсэн. Урд талдаа тагт руу гарах шилэн хаалгатай.'},
      {name:'Унтлагын өрөө',txt:'Хувцасны шүүгээний оронд шургуулгатай ор тавьсан тул хоёр дэлгэцтэй ширээ, цуглуулгын тавиур багтана.',any:'Байрны цаад захад, нам гүм. Урд талдаа өргөн цонхтой.'},
      {name:'Угаалгын өрөө',txt:'Буланд нуман хэлбэртэй, гүйдэг шилэн хаалгатай шүршүүр. Суултуурыг хаалганаас харагдахгүй газар байрлуулсан.'}
    ],
    words:{
      'Two-seat sofa':'Хоёр хүний буйдан',
      'Coffee table':'Журналын ширээ',
      'White rug':'Цагаан хивс',
      '55-inch TV on a rolling stand':'Дугуйт суурьтай 55 инчийн зурагт',
      'Folding table':'Эвхдэг ширээ',
      'Folded':'Эвхсэн',
      'The folding table closed: a small cabinet about 80 × 50 cm with the chairs stored inside, on casters. It stands at the south end of the TV sofa, where the plant used to be. When guests come, roll it in front of the sofa and open it.':'Эвхэхэд 80 × 50 см орчим, дугуйтай жижиг шүүгээ болно. Сандлууд дотор нь багтана. Зурагтын өөдөөс харсан буйдангийн тагт талын захад, урьд нь ургамал байсан газар байрлана. Зочин ирэхэд буйдангийн урд түлхэж аваачаад дэлгэнэ.',
      'Open, for five':'Дэлгэсэн, таван хүний',
      'Opened to 2.1 × 0.8 m, the same length as the sofa, in the place of the coffee table. Three people sit on the sofa side, two more at the ends. The TV stand leaves about 35 cm on the east side, so no chairs fit there. Fold it away and the floor is free again. The coffee table is put away while it is open.':'Дэлгэхэд 2.1 × 0.8 м, буйдантай ижил урттай. Журналын ширээний оронд тавина. Буйдан талд нь гурав, хоёр үзүүрт нь нэг нэг хүн сууна. Зүүн талд нь зурагтын суурь хүртэл 35 см орчим зай үлдэх тул сандал багтахгүй. Буцааж эвхвэл шал чөлөөтэй болно. Дэлгэсэн үед журналын ширээг хурааж тавина.',
      'Pouf':'Пуфик',
      'Storage bed':'Шургуулгатай ор',
      'Gaming desk':'Компьютер тоглоомын ширээ',
      'Gaming chair':'Компьютерын сандал',
      'Figure shelves':'Цуглуулгын тавиур',
      'Corner by the window':'Цонхны дэргэдэх булан',
      'A second seat beside the desk. It moves anywhere, so the corner is still free floor when you want it.':'Ширээний дэргэдэх нэмэлт суудал. Хааш нь ч зөөж болох тул хүссэн үедээ буланг чөлөөтэй болгоно.',
      'Empty':'Хоосон',
      'Nothing. The most open floor, and room for guests to stand.':'Энд юу ч тавихгүй. Шал хамгийн чөлөөтэй, зочид зогсох зайтай.',
      'Figure cabinet':'Цуглуулгын шүүгээ',
      'Tall lit glass cabinet. It is next to the window, so add UV film or keep blinds down to protect the paint.':'Гэрэлтүүлэгтэй, өндөр шилэн шүүгээ. Цонхны дэргэд байрлах тул цуглуулгынхаа будгийг хамгаалж, цонхонд UV хальс наагаарай, эсвэл хөшгөө татаж байгаарай.',
      'Console corner':'Консол тоглоомын булан',
      'Small wall TV with a bean bag in front, for console or handheld play away from the desk.':'Ханын жижиг зурагт, өмнө нь уутан сандал. Ширээнээсээ өөр газар сууж, суурин эсвэл зөөврийн консолоор тоглоход тохиромжтой.',
      'Exercise':'Дасгалын булан',
      'Fold-away mat in front of the mirror, with dumbbells in the corner.':'Толины өмнө эвхдэг дэвсгэр, буланд нь гантель.',
      'Big plant':'Том ургамал',
      'One large floor plant in the best light in the room.':'Өрөөний хамгийн гэрэлтэй газар шалан дээр тавих нэг том ургамал.',
      'Corner bench':'Булангийн вандан сандал',
      'A short storage bench in the corner, beside the radiator and never in front of it. About 70 cm wide: one seat and a little storage.':'Дотроо юм хадгалдаг, богино вандан сандал. Буланд, радиаторын хажууд тавина, харин урд нь тавьж болохгүй. Өргөн нь 70 см орчим: нэг хүний суудал, бага зэрэг хадгалах зайтай.',
      '3D printer':'3D принтер',
      'A sturdy 53 × 57 cm table with an enclosed printer and a filament shelf on the wall. Print PLA only in a room you sleep in, use the enclosure, and keep it away from the head of the bed: long prints are audible and need a steady surface.':'53 × 57 см бат бөх ширээ, дээр нь битүү хайрцагтай принтер, хананд нь хэвлэх материалын тавиур. Унтдаг өрөөндөө зөвхөн PLA материалаар хэвлэж, хайрцгийг нь хааж, орны толгой талаас хол байлгаарай. Олон цагаар хэвлэхэд чимээ нь сонсогдоно, бас тогтвортой ширээ хэрэгтэй.',
      'Sim racing':'Уралдааны симулятор',
      'A fold-away wheel stand with pedals against the west wall and a monitor on the wall in front. Your gaming chair rolls over from the desk. A full cockpit needs about 0.6 × 1.5 m plus a screen, which would use up the open floor, so a stand that folds away is the realistic version.':'Баруун ханын дэргэд жолоо, дөрөөний эвхдэг суурь, яг урд нь хананд дэлгэц. Компьютерын сандлаа ширээнээсээ түлхээд авчирна. Бүтэн кабинд 0.6 × 1.5 м орчим зай, бас дэлгэц хэрэгтэй тул шалны сул зай үлдэхгүй. Тиймээс эвхдэг суурь нь илүү тохиромжтой.',
      'Mirror and hooks':'Толь, өлгүүр',
      'Sun print':'Нартай зураг',
      'Blocks print':'Дөрвөлжинтэй зураг',
      'Arches print':'Нуман хаалгатай зураг',
      'Balcony chair':'Тагтны сандал',
      'Balcony table':'Тагтны ширээ',
      'Balcony plant':'Тагтны ургамал',
      'Wake the computer':'Компьютер асаах',
      'Sleep the computer':'Компьютер унтраах',
      'Flush':'Ус татах',
      'Sit at the bar':'Барын сандалд суух',
      '1.15 m² counted':'1.15 м²-аар тооцсон',
      'Night setup':'Шөнийн',
      'Sit at the desk':'Ширээнд суух'
    },
    panel:`
  <header>
    <h1>Буянт-Од, С&nbsp;төрөл <span>40.52 м²</span></h1>
    <p class="sub">Нэг хүнд зориулсан, нэг унтлагын өрөөтэй тохижилт. Хосоороо байх, найзуудаа урих зай бий.</p>
    <p class="sub"><a href="?flat=a">А төрлийг үзэх, 57.38 м²</a></p>
  </header>

  <section>
    <h2>Таны тохижилт</h2>
    <ul>
      <li class="asbuilt"><b>Унтлагын өрөө.</b> Шургуулгатай ортой, хувцасны шүүгээгүй. Хувцсаа орны доорх шургуулгад хийнэ.</li>
      <li><b>Гал тогоо.</b> Коридор, зочны өрөөтэй нийлсэн. Хөргөгч хүртэл урт бартай, хар шүүгээг царс модтой хослуулсан.</li>
      <li class="asbuilt"><b>Зочны өрөө.</b> Буйдан нь зүүн ханын дэргэдэх дугуйт суурьтай 55 инчийн зурагтын өөдөөс харсан. Эвхдэг ширээ буйдангийн тагт талын захад эвхээстэй байна.</li>
      <li><b>Угаалгын өрөө.</b> Буланд нуман хэлбэртэй, гүйдэг хаалгатай шүршүүр.</li>
      <li class="asbuilt"><b>Өнгө төрх.</b> Хар, цагаан өнгөтэй, хана нь тааз хүртэл бүтэн.</li>
    </ul>
  </section>

  <section>
    <h2>Зайг хэрхэн хэмнэсэн</h2>
    <ul>
      <li class="asbuilt"><b>Унтлагын өрөөнд хувцасны шүүгээ байхгүй.</b> Орны шургуулга, коридорын хувцасны шүүгээ түүнийг орлоно.</li>
      <li class="asbuilt"><b>Ширээ, ор тус тусын зайтай.</b> 27 инчийн хоёр дэлгэцтэй, 150 × 68 см компьютер тоглоомын ширээ орноос хөндий байрлана.</li>
      <li class="asbuilt"><b>Цуглуулга шалан дээр биш, хананд.</b> Тавиур нь ширээний дээд талд, тагтны нарнаас хол. Зочны өрөөнд цуглуулгын шүүгээ байхгүй тул зурагтын хажуугийн хана чөлөөтэй.</li>
      <li><b>Хоолны ширээний оронд бар.</b> Барын сандлыг доогуур нь бүрэн шургуулна. <span class="asbuilt">Зочин ирэхэд эвхдэг ширээг дэлгэнэ.</span></li>
      <li class="asbuilt"><b>Дугуйт суурьтай зурагт.</b> 55 инчийн зурагтын өргөн ердөө 122 см орчим. Дугуйт суурийг нь хажуу тийш түлхэж, эргүүлж болно.</li>
      <li><b>Ванны оронд шүршүүр.</b> Угаалгын өрөөний хана хэвээрээ, харин дотор нь ашиглах зай илүү.</li>
    </ul>
  </section>

  <section>
    <h2>Өрөөнүүд</h2>
    <table>
      <tr><td>Зочны өрөө</td><td>12.90 м²</td></tr>
      <tr><td>Унтлагын өрөө</td><td>12.43 м²</td></tr>
      <tr><td>Гал тогоо</td><td>5.88 м²</td></tr>
      <tr><td>Угаалгын өрөө</td><td>4.35 м²</td></tr>
      <tr><td>Коридор</td><td>3.37 м²</td></tr>
      <tr><td>Тагт (талбайд тооцсон)</td><td>1.15 м²</td></tr>
      <tr><td>Хувцасны шүүгээ</td><td>0.44 м²</td></tr>
    </table>
  </section>

  <p class="note">Ханын уртыг барилгын танилцуулга дахь зураг, өрөөний талбайгаас ойролцоогоор тооцсон тул хэмжээ ±15 см орчим зөрж болно. Радиаторын байрлалыг барилгын компанийн видеоноос ойролцоогоор авсан. Тавилга авахаасаа өмнө газар дээр нь хэмжээрэй.</p>
`
  }},

  // buttons of options that are not offered any more. build() still looks for them, so they are in the page, out of sight
  parked:`
  <div id="parked" hidden>
  <section>
    <h2>Folding table</h2>
    <div class="row" id="ktable">
      <button data-d="folded" aria-pressed="true">Folded, beside the sofa</button>
      <button data-d="o21" aria-pressed="false">Open, as long as the sofa</button>
    </div>
    <p id="ktableDesc"></p>
  </section>

  <section id="cornerSec">
    <h2>Bedroom corner by the window</h2>
    <div id="cornerBox" hidden>
      <div class="row" id="corner">
        <button data-c="lounge">Bean bag</button><button data-c="empty">Empty</button><button data-c="figures">Figure cabinet</button>
        <button data-c="console">Console corner</button><button data-c="exercise">Exercise</button><button data-c="plant">Big plant</button><button data-c="bench">Corner bench</button><button data-c="printer">3D printer</button><button data-c="sim">Sim racing</button>
      </div>
      <p id="cornerDesc"></p>
    </div>
  </section>
    <button id="bParty" aria-pressed="false">Party for 10</button>
  <section>
    <h2>Bedroom version</h2>
    <div class="row" id="beds">
      <button data-b="A" aria-pressed="true">Wall bed</button>
      <button data-b="B" aria-pressed="false">Storage bed</button>
      <button data-b="C" aria-pressed="false">Loft bed</button>
      <button data-b="D" aria-pressed="false">No wardrobe</button>
      <button id="bBed" aria-pressed="false">Bed folded down</button>
    </div>
    <p id="bedDesc"></p>
  </section>

  <section>
    <h2>Kitchen</h2>
    <div class="row" id="kitchen">
      <button data-k="open" aria-pressed="true">Open (as planned)</button>
      <button data-k="closed" aria-pressed="false">Closed, glass</button>
    </div>
    <p id="kitchenDesc"></p>
    <p class="mini">Bar layout</p>
    <div class="row" id="kbar">
      <button data-b="long" aria-pressed="true">Long bar to the fridge</button>
      <button data-b="short" aria-pressed="false">Short bar</button>
    </div>
    <p id="kbarDesc"></p>
    <p class="mini">Kitchen style</p>
    <div class="row" id="kstyle">
      <button data-o="oak" aria-pressed="true">Black + oak</button>
      <button data-o="wood" aria-pressed="false">White + wood top</button>
      <button data-o="plain" aria-pressed="false">House style</button>
    </div>
    <p id="kstyleDesc"></p>
    <p class="mini">Sofa</p>
    <div class="row" id="ksofa">
      <button data-f="both" aria-pressed="true">Two sofas</button>
      <button data-f="bar" aria-pressed="false">Sofa at the bar only</button>
      <button data-f="tv" aria-pressed="false">Sofa by the TV only</button>
      <button data-f="none" aria-pressed="false">No sofa</button>
    </div>
    <p id="ksofaDesc"></p>
  </section>

  <section>
    <h2>TV and dining table</h2>
    <p class="mini">TV, 55 inch</p>
    <div class="row" id="ktv">
      <button data-t="stand" aria-pressed="true">Rolling stand</button>
      <button data-t="wall" aria-pressed="false">Wall mount</button>
    </div>
    <p id="ktvDesc"></p>
    <p class="mini">TV position</p>
    <div class="row" id="ktvpos">
      <button data-p="living" aria-pressed="true">East wall, middle</button>
      <button data-p="corner" aria-pressed="false">Living-room corner</button>
    </div>
    <p id="ktvposDesc"></p>
  </section>

  <section>
    <h2>Bathroom and doors</h2>
    <div class="row" id="baths">
      <button data-w="tub" aria-pressed="false">Bath (planned)</button>
      <button data-w="shower" aria-pressed="false">Compact shower</button>
      <button data-w="split" aria-pressed="false">Tiled wall + bifold door</button>
      <button data-w="neo" aria-pressed="true">Corner shower, diagonal door</button>
      <button data-w="round" aria-pressed="false">Corner shower, round</button>
      <button data-w="wide" aria-pressed="false">Wide shower</button>
      <button data-d="slide" aria-pressed="true">Sliding doors</button>
      <button data-d="swing" aria-pressed="false">Swing doors</button>
    </div>
    <p id="bathDesc"></p>
  </section>

    <p id="partyDesc" hidden>Ten people: three on the sofa, two on bar stools, one on the pouf, one on a floor cushion, one standing in the kitchen and two in the bedroom. Keep two or three folding stools in the hall closet for nights like this.</p>
  </div>
`,

panel:`
  <header>
    <h1>Buyant-Od, unit C <span>40.52 m²</span></h1>
    <p class="sub">One-bedroom layout for one person, with room for a partner and friends.</p>
    <p class="sub"><a href="?flat=a">See flat A, 57.38 m²</a></p>
  </header>

  <section>
    <h2>Your plan</h2>
    <ul>
      <li class="asbuilt"><b>Bedroom.</b> Storage bed with drawers, no wardrobe. Clothes go under the bed.</li>
      <li><b>Kitchen.</b> Open to the hall and living room, with a long bar running to the fridge, black cabinets and oak.</li>
      <li class="asbuilt"><b>Living room.</b> One sofa facing a 55 inch TV on a rolling stand against the east wall. The folding table waits, folded, at the sofa's south end.</li>
      <li><b>Bathroom.</b> Corner shower with a quarter-round sliding door.</li>
      <li class="asbuilt"><b>Look.</b> Black and white, full-height walls.</li>
    </ul>
  </section>

  <section>
    <h2>How the space is saved</h2>
    <ul>
      <li class="asbuilt"><b>Storage without a wardrobe.</b> Bed drawers and the hall closet replace it. </li>
      <li class="asbuilt"><b>Desk outside the bed's footprint.</b> 150 × 68 cm gaming desk with two 27" monitors. It sits clear of the bed.</li>
      <li class="asbuilt"><b>Figures on walls, not floor.</b> Shelves above the desk, away from the balcony sun. The living room has no figure cabinets, so the wall by the TV stays open.</li>
      <li><b>Breakfast bar, not a dining table.</b> The stools tuck fully under. <span class="asbuilt">For guests, open the folding table.</span></li>
      <li class="asbuilt"><b>TV on a rolling stand.</b> A 55-inch TV is only about 122 cm wide, and the stand lets you roll it aside or turn it.</li>
      <li><b>Shower, not bath.</b> Same bathroom walls, more usable room inside them.</li>
    </ul>
  </section>

  <section>
    <h2>Rooms</h2>
    <table>
      <tr><td>Living room</td><td>12.90 m²</td></tr>
      <tr><td>Bedroom</td><td>12.43 m²</td></tr>
      <tr><td>Kitchen</td><td>5.88 m²</td></tr>
      <tr><td>Bathroom</td><td>4.35 m²</td></tr>
      <tr><td>Hall</td><td>3.37 m²</td></tr>
      <tr><td>Balcony (counted)</td><td>1.15 m²</td></tr>
      <tr><td>Closet</td><td>0.44 m²</td></tr>
    </table>
  </section>

  <p class="note">Wall lengths are estimated from the brochure drawing and the room areas, so treat sizes as about ±15 cm. Radiator positions are approximate, taken from the developer's video. Measure on site before buying furniture.</p>
`,
  build(kit){
const {M,mat,root,box,cyl,legs,figure,mesh,paint,plant,mirror,gamingChair,wc,tap,chair,fit,plate,buildWalls,dressG,curtain,rod,book,cup,lathe,bowl,artwork,framed}=kit;
const {w:W,d:D,h:H}=this.size;
let kitchenClosed=false,wet='round';

/* ---------- floors ---------- */
box(-.2,-.2,6.2,6.95,-.12,-.001,'slab',null,true);
box(0,2.5,2.9,D,-.001,0,'floor').castShadow=false;      // bedroom
box(2,0,W,2.5,-.001,0,'floor').castShadow=false;        // hall + kitchen
box(2.9,2.4,W,D,-.001,0,'floor').castShadow=false;      // living
box(0,0,2,2.4,-.001,.002,'tile').castShadow=false;      // bathroom
box(2.9,6.95,6.2,8.3,-.12,0,'tile');                    // balcony slab

/* ---------- walls ---------- */
const WALLS=[
 // outer north, with the entry door
 [-.2,-.2,2.35,0,0,H,'wall','N'],[3.25,-.2,6.2,0,0,H,'wall','N'],[2.35,-.2,3.25,0,2.1,H,'wall','N'],[2.35,-.13,3.25,-.08,0,2.1,'woodDark','N'],
 // outer south: bedroom window and balcony glass door
 [-.2,D,.6,D+.2,0,H,'wall','S'],[.6,D,2.3,D+.2,0,.9,'wall','S'],[.6,D,2.3,D+.2,2.2,H,'wall','S'],[.6,D+.08,2.3,D+.12,.9,2.2,'glass','S'],
 [2.3,D,3.4,D+.2,0,H,'wall','S'],[3.4,D,5.6,D+.2,2.2,H,'wall','S'],[3.4,D+.08,5.6,D+.12,0,2.2,'glass','S'],[5.6,D,6.2,D+.2,0,H,'wall','S'],
 [-.2,0,0,D,0,H,'wall','W'],[6,0,6.2,D,0,H,'wall','E'],
 // bathroom wall with door
 [1.9,0,2,.95,0,H,'wall'],[1.9,1.75,2,2.4,0,H,'wall'],[1.9,.95,2,1.75,2.1,H,'wall'],
 // wall between top zone and bedroom, with door
 [0,2.4,2.05,2.5,0,H,'wall'],[2.85,2.4,3,2.5,0,H,'wall'],[2.05,2.4,2.85,2.5,2.1,H,'wall'],
 // bedroom / living partition, kitchen stub
 [2.9,2.5,3,D,0,H,'wall'],[3.75,0,3.85,1,0,H,'wall'],
 [3.75,1,3.85,1.3,0,H,'wall',null,'k'],[3.75,2.2,3.85,2.4,0,H,'wall',null,'k'],[3.75,1.3,3.85,2.2,2.1,H,'wall',null,'k'],
 [.02,.92,.92,1.08,0,H,'tile',null,'sp'],[.02,.92,.7,1.08,0,H,'tile',null,'wd']
];
// door casings, outside the openings so they do not narrow them
[[.95,.9],[1.75,1.8]].forEach(z=>fit(1.885,z[0],2.015,z[1],0,2.15,'trim'));fit(1.885,.9,2.015,1.8,2.1,2.15,'trim');          // bathroom
[[2,2.05],[2.85,2.9]].forEach(x=>fit(x[0],2.385,x[1],2.515,0,2.15,'trim'));fit(2,2.385,2.9,2.515,2.1,2.15,'trim');           // bedroom
[[2.3,2.35],[3.25,3.3]].forEach(x=>fit(x[0],-.02,x[1],.015,0,2.15,'trim','N'));fit(2.3,-.02,3.3,.015,2.1,2.15,'trim','N');   // entry
fit(3.05,-.08,3.17,-.04,1.02,1.05,'metal','N');                                                                             // entry door lever
// bedroom window and balcony door frames, sill and handles
[[.6,.65],[1.4,1.45],[2.25,2.3]].forEach(x=>fit(x[0],D+.06,x[1],D+.14,.9,2.2,'black','S'));
[[.9,.95],[2.15,2.2]].forEach(y=>fit(.6,D+.06,2.3,D+.14,y[0],y[1],'black','S'));
fit(.56,D-.05,2.34,D+.08,.87,.9,'trim','S');fit(1.41,D+.03,1.44,D+.06,1.45,1.6,'metal','S');
[[3.4,3.46],[4.47,4.53],[5.54,5.6]].forEach(x=>fit(x[0],D+.06,x[1],D+.14,0,2.2,'black','S'));
[[0,.06],[2.14,2.2]].forEach(y=>fit(3.4,D+.06,5.6,D+.14,y[0],y[1],'black','S'));
fit(4.38,D+.02,4.41,D+.06,.95,1.15,'metal','S');
plate(3.75,.85,1.1,-1,0,false);plate(3,2.62,1.1,1,0,false);                                   // kitchen, living room
plate(2.21,0,1.1,0,1,false,'N');plate(2,1.9,1.1,1,0,false);plate(2.9,2.68,1.1,-1,0,false);            // hall, bathroom, bedroom switches
plate(6,4.25,.3,-1,0,true,'E');plate(6,3,.3,-1,0,true,'E');plate(3,6.3,.3,1,0,true);                  // living room
plate(0,4.3,.55,1,0,true,'W');plate(2.9,4.95,.9,-1,0,true);                                            // bedroom
plate(5.2,.02,1.15,0,1,true,'N');plate(5.34,.02,1.15,0,1,true,'N');                                    // kitchen worktop
fit(0,0,.006,2.4,0,H,'bathTile','W');fit(0,0,1.9,.006,0,H,'bathTile','N');fit(0,2.394,1.9,2.4,0,H,'bathTile');
fit(1.894,0,1.9,.95,0,H,'bathTile');fit(1.894,1.75,1.9,2.4,0,H,'bathTile');fit(1.894,.95,1.9,1.75,2.1,H,'bathTile');
kit.walls(WALLS,w=>!((w[8]==='k'&&!kitchenClosed)||(w[8]==='sp'&&wet!=='split')||(w[8]==='wd'&&wet!=='wide')));

/* ---------- bathroom ---------- */
const gTub=new THREE.Group(),gShower=new THREE.Group(),gSplit=new THREE.Group(),gWide=new THREE.Group();root.add(gTub,gShower,gSplit,gWide);
function toilet(g,zc){wc(g,.03,zc,Math.PI/2);}
function vanity(g,x1,z0){box(.02,z0,x1,2.38,0,.82,'wood',g);box(.02,z0-.02,x1+.02,2.38,.82,.86,'white',g);box(.1,2.375,x1-.1,2.39,1.1,1.8,'metal',g);mirror(x1-.22,.68,(.02+x1)/2,1.45,2.36,Math.PI,g);
  lathe([[0,.012],[.11,.012],[.17,.09],[.18,.11],[.162,.11],[.14,.04],[0,.028]],M.ceramic,(.02+x1)/2,.86,2.13,g);tap((.02+x1)/2,.86,2.33,Math.PI,g,'metal');}
function glassFrame(g,x0,z0,x1,z1,h){box(x0,z0,x1,z1,.04,h,'glass',g,true);
  const hz=Math.abs(x1-x0)>Math.abs(z1-z0);
  if(hz){box(x0,z0-.01,x1,z1+.01,h-.04,h,'black',g);box(x0,z0-.01,x1,z1+.01,.04,.07,'black',g);box(x0,z0-.01,x0+.03,z1+.01,.04,h,'black',g);box(x1-.03,z0-.01,x1,z1+.01,.04,h,'black',g);}
  else{box(x0-.01,z0,x1+.01,z1,h-.04,h,'black',g);box(x0-.01,z0,x1+.01,z1,.04,.07,'black',g);box(x0-.01,z0,x1+.01,z0+.03,.04,h,'black',g);box(x0-.01,z1-.03,x1+.01,z1,.04,h,'black',g);}}
// as planned by the developer: bath, toilet beside it, small vanity, washer in the corner
box(.05,.05,1.75,.8,0,.55,'white',gTub);box(.12,.12,1.68,.73,.5,.56,'tile',gTub);toilet(gTub,1.2);
box(.05,1.65,.5,2.3,0,.82,'wood',gTub);box(.04,1.63,.52,2.32,.82,.86,'white',gTub);box(.01,1.7,.03,2.25,1.1,1.8,'metal',gTub);
box(1.28,1.82,1.88,2.38,0,.85,'white',gTub);box(1.27,1.95,1.28,2.25,.25,.6,'black',gTub);
// compact shower: 90 x 90, toilet next to it, washer and dryer stacked
box(.02,.02,.92,.92,0,.04,'white',gShower);toilet(gShower,1.2);
glassFrame(gShower,.92,.02,.94,.92,2);glassFrame(gShower,.02,.92,.58,.94,2);
box(.04,.44,.07,.5,1,2.05,'metal',gShower);box(.04,.36,.32,.58,2.05,2.07,'metal',gShower);
box(1.26,.03,1.88,.65,0,.85,'white',gShower);box(1.26,.03,1.88,.65,.87,1.72,'white',gShower);
box(1.42,.65,1.72,.656,.28,.58,'black',gShower,true);box(1.42,.65,1.72,.656,1.15,1.45,'black',gShower,true);
box(.96,.03,1.24,.5,0,2,'cabinet',gShower);vanity(gShower,1.2,1.86);
// split: tiled wall between shower and toilet, shower door toward the room, washer stays in its corner
function wdSE(g){box(1.3,1.8,1.88,2.38,0,.85,'white',g);box(1.3,1.8,1.88,2.38,.87,1.72,'white',g);
  box(1.42,1.794,1.76,1.8,.28,.58,'black',g,true);box(1.42,1.794,1.76,1.8,1.15,1.45,'black',g,true);}
box(.02,.02,.92,.92,0,.04,'white',gSplit);glassFrame(gSplit,.92,.02,.94,.92,2);
box(.945,.55,.96,.8,.9,1.3,'black',gSplit,true);
box(.04,.44,.07,.5,1,2.05,'metal',gSplit);box(.04,.36,.32,.58,2.05,2.07,'metal',gSplit);
toilet(gSplit,1.42);vanity(gSplit,1.25,1.95);wdSE(gSplit);box(1.45,.03,1.88,.5,0,2,'cabinet',gSplit);
// wide: 190 x 90 shower across the north wall
box(.02,.02,1.88,.92,0,.04,'white',gWide);glassFrame(gWide,.7,.92,1.88,.94,2);
box(.9,.03,.97,.07,1,2.05,'metal',gWide);box(.8,.03,1.1,.3,2.05,2.07,'metal',gWide);
toilet(gWide,1.42);vanity(gWide,1.25,1.95);wdSE(gWide);

/* corner shower enclosures, after the reference photos */
const gNeo=new THREE.Group(),gRound=new THREE.Group();root.add(gNeo,gRound);
function shapeTray(g,shape){const m=new THREE.Mesh(new THREE.ExtrudeGeometry(shape,{depth:.04,bevelEnabled:false}),M.white);m.rotation.x=Math.PI/2;m.position.y=.04;m.castShadow=true;m.receiveShadow=true;g.add(m);}
function diagGlass(g,xa,za,xb,zb,h){const dx=xb-xa,dz=zb-za,len=Math.hypot(dx,dz),ang=-Math.atan2(dz,dx),cx=(xa+xb)/2,cz=(za+zb)/2;
  const mk=(w,y0,y1,m,t)=>{const b=new THREE.Mesh(new THREE.BoxGeometry(w,y1-y0,t),m);b.position.set(cx,(y0+y1)/2,cz);b.rotation.y=ang;g.add(b);return b;};
  mk(len,.04,h,M.glass,.02);mk(len,h-.04,h,M.black,.03);mk(len,.04,.07,M.black,.03);
  const hd=new THREE.Mesh(new THREE.BoxGeometry(.02,.4,.04),M.black);hd.position.set(cx+dx/len*.2,1.0,cz+dz/len*.2);hd.rotation.y=ang;g.add(hd);
  box(xa-.015,za-.015,xa+.015,za+.015,.04,h,'black',g);box(xb-.015,zb-.015,xb+.015,zb+.015,.04,h,'black',g);}
/* toilet to the right of the shower, tucked in the north-east pocket behind the wall beside the bathroom door */
function neoFit(g){
  wc(g,1.4,.03,0);                                                                    // toilet, tank on the north wall
  box(1.12,.03,1.68,.3,1.4,2.05,'cabinet',g);                                        // wall cabinet above the toilet
  vanity(g,1.25,1.95);wdSE(g);
  box(.02,1.0,.32,1.88,0,2.0,'cabinet',g);                                           // shallow tall cabinet on the freed west wall
}
(function(g){const sh=new THREE.Shape();sh.moveTo(.02,.02);sh.lineTo(.92,.02);sh.lineTo(.92,.47);sh.lineTo(.47,.92);sh.lineTo(.02,.92);sh.lineTo(.02,.02);shapeTray(g,sh);
  glassFrame(g,.92,.02,.94,.47,2);glassFrame(g,.02,.92,.47,.94,2);diagGlass(g,.92,.47,.47,.92,2);
  box(.04,.44,.07,.5,1,2.05,'metal',g);box(.04,.36,.32,.58,2.05,2.07,'metal',g);
  neoFit(g);
})(gNeo);
(function(g){const sh=new THREE.Shape();sh.moveTo(.02,.02);sh.lineTo(.92,.02);sh.absarc(.02,.02,.9,0,Math.PI/2,false);sh.lineTo(.02,.02);shapeTray(g,sh);
  const gl=new THREE.Mesh(new THREE.CylinderGeometry(.9,.9,1.96,28,1,true,0,Math.PI/2),M.glass);gl.position.set(.02,1.02,.02);g.add(gl);
  [2,.06].forEach(y=>{const t=new THREE.Mesh(new THREE.TorusGeometry(.9,.014,8,28,Math.PI/2),M.black);t.rotation.x=Math.PI/2;t.position.set(.02,y,.02);g.add(t);});
  box(.91,.01,.93,.03,.04,2,'black',g);box(.01,.91,.03,.93,.04,2,'black',g);box(.65,.65,.67,.67,.04,2,'black',g);
  box(.04,.44,.07,.5,1,2.05,'metal',g);box(.04,.36,.32,.58,2.05,2.07,'metal',g);
  neoFit(g);
})(gRound);

/* ---------- hall ---------- */
box(3.35,.02,3.75,1,0,2.3,'cabinet');box(3.34,.5,3.35,.51,0,2.3,'black');

/* ---------- interior doors ---------- */
const gSwing=new THREE.Group(),gSlide=new THREE.Group();root.add(gSwing,gSlide);
const sweepM=new THREE.MeshBasicMaterial({color:'#f39a1f',transparent:true,opacity:.4,depthWrite:false});
function sweep(x,z,t0){const m=new THREE.Mesh(new THREE.CircleGeometry(.8,24,t0,Math.PI/2),sweepM);m.rotation.x=-Math.PI/2;m.position.set(x,.014,z);gSwing.add(m);}
box(2.81,2.5,2.85,3.3,0,2.05,'woodDark',gSwing);sweep(2.85,2.5,Math.PI);          // bedroom door, opens inward
box(2,1.71,2.8,1.75,0,2.05,'woodDark',gSwing);sweep(2,1.75,0);                    // bathroom door, opens into the hall
box(2.02,.1,2.3,.85,0,.45,'wood',gSwing);box(2.02,.1,2.3,.85,.45,.5,'accent',gSwing);   // shoe bench fits only with a swing door
const doorBed=new THREE.Group(),doorBath=new THREE.Group();gSlide.add(doorBed,doorBath);   // shown slid open; each moves to close
box(1.23,2.5,2.04,2.535,0,2.05,'woodDark',doorBed);box(1.2,2.5,2.85,2.53,2.07,2.11,'black',gSlide);
box(2,.13,2.035,.94,0,2.05,'woodDark',doorBath);box(2,.13,2.03,1.75,2.07,2.11,'black',gSlide);
gSwing.visible=false;
box(1.94,2.535,1.965,2.56,.88,1.22,'metal',doorBed);box(2.035,.2,2.06,.225,.88,1.22,'metal',doorBath);   // pull handles

/* ---------- kitchen ---------- */
box(3.87,.02,4.47,.67,0,1.9,'metal');
const kLow=[],kTop=[],kUp=[],kSplash=[],kOakParts=[],kPlainParts=[];
kLow.push(box(4.47,0,6,.6,0,.86,'cabinet'));kTop.push(box(4.47,0,6,.62,.86,.9,'counter'));
kLow.push(box(5.4,.6,6,1.9,0,.86,'cabinet'));kTop.push(box(5.38,.6,6,1.92,.86,.9,'counter'));
kUp.push(box(4.47,0,6,.35,1.45,2.15,'cabinet'));
const sinkBack=box(4.8,.1,5.3,.5,.9,.908,'metal');box(5.46,.95,5.94,1.55,.9,.91,'black');
kSplash.push(box(4.47,.01,6,.02,.9,1.45,'accent'));                        // backsplash
// breakfast bar instead of a dining table: the stools tuck fully underneath
const gBar=new THREE.Group();root.add(gBar);
kTop.push(box(4.75,1.9,6,2.4,.86,.9,'counter',gBar));kLow.push(box(4.77,1.95,4.83,2.35,0,.86,'cabinet',gBar));
const stoolG=new THREE.Group();gBar.add(stoolG);
[5.08,5.52].forEach(x=>{kOakParts.push(cyl(x,2.18,.16,.6,.64,'accent',stoolG));cyl(x,2.18,.02,0,.6,'black',stoolG);cyl(x,2.18,.14,0,.02,'black',stoolG);});
kPlainParts.push(cyl(5.3,2.15,.13,1.75,1.92,'lamp',null,.05),box(5.295,2.145,5.305,2.155,1.92,2.6,'black'));
/* kitchen extras, after the reference photos */
const gKOak=new THREE.Group(),gLinS=new THREE.Group(),gLinL=new THREE.Group(),gPendS=new THREE.Group(),gPendL=new THREE.Group(),gTapBack=new THREE.Group();
root.add(gKOak,gLinS,gLinL,gPendS,gPendL,gTapBack);
box(3.87,.02,4.47,.67,1.9,2.35,'kBlack',gKOak);box(3.83,.02,3.87,.67,0,2.35,'kBlack',gKOak);box(4.47,.02,4.51,.67,0,2.35,'kBlack',gKOak);   // black tower around the fridge
box(4.62,2.12,5.88,2.17,1.78,1.82,'lamp',gLinS);box(4.7,2.13,4.72,2.16,1.82,2.6,'black',gLinS);box(5.78,2.13,5.8,2.16,1.82,2.6,'black',gLinS);   // linear pendant, short bar
box(4.15,1.98,5.75,2.03,1.78,1.82,'lamp',gLinL);box(4.25,1.99,4.27,2.02,1.82,2.6,'black',gLinL);box(5.63,1.99,5.65,2.02,1.82,2.6,'black',gLinL);   // linear pendant, long bar
function cone(x,z,g){cyl(x,z,.17,1.62,1.86,'black',g,.05);box(x-.006,z-.006,x+.006,z+.006,1.86,2.6,'black',g);}
cone(5.05,2.14,gPendS);cone(5.6,2.14,gPendS);cone(4.5,2.0,gPendL);cone(5.25,2.0,gPendL);                                                   // black pendants (white + wood style)
tap(5.05,.9,.09,0,gTapBack);                                                                                                             // black arc tap on the back counter
/* long bar: runs from the fridge wall to the east wall, the sink sits in it */
const gLong=new THREE.Group();root.add(gLong);
kTop.push(box(3.9,1.55,5.38,2.4,.86,.9,'counter',gLong),box(5.38,1.92,6,2.4,.86,.9,'counter',gLong));
kLow.push(box(3.9,1.55,5.4,2.1,0,.86,'cabinet',gLong),box(5.4,1.9,6,2.1,0,.86,'cabinet',gLong));
box(4.3,1.64,4.82,2.0,.9,.908,'metal',gLong);
tap(4.56,.9,1.62,0,gLong);
const stoolL=new THREE.Group();gLong.add(stoolL);
[4.3,4.85,5.4].forEach(x=>{kOakParts.push(cyl(x,2.28,.16,.6,.64,'accent',stoolL));cyl(x,2.28,.02,0,.6,'black',stoolL);cyl(x,2.28,.14,0,.02,'black',stoolL);});

/* ---------- closed kitchen: glass wall toward the living room, sliding glass door toward the hall ---------- */
const gKitchen=new THREE.Group();gKitchen.visible=false;root.add(gKitchen);
box(3.85,2.38,6,2.42,0,2.4,'glass',gKitchen,true);
box(3.85,2.37,6,2.43,2.35,2.4,'black',gKitchen);box(3.85,2.37,6,2.43,0,.05,'black',gKitchen);
[3.85,4.57,5.29,5.96].forEach(x=>box(x,2.37,x+.04,2.43,0,2.4,'black',gKitchen));
box(3.77,1.32,3.83,2.18,0,2.1,'glass',gKitchen,true);box(3.76,1.3,3.84,1.34,0,2.1,'black',gKitchen);box(3.76,2.16,3.84,2.2,0,2.1,'black',gKitchen);box(3.76,1.3,3.84,2.2,2.06,2.1,'black',gKitchen);
kLow.push(box(5.4,1.9,6,2.38,0,2,'cabinet',gKitchen));
box(4.0,2.0,5.3,2.38,.88,.92,'wood',gKitchen);box(4.05,2.3,4.09,2.38,0,.88,'black',gKitchen);box(5.2,2.3,5.24,2.38,0,.88,'black',gKitchen);
[4.45,4.95].forEach(x=>{cyl(x,1.78,.16,.6,.64,'accent',gKitchen);cyl(x,1.78,.02,0,.6,'black',gKitchen);cyl(x,1.78,.14,0,.02,'black',gKitchen);});
box(5.4,.9,6,1.6,1.5,1.62,'metal',gKitchen);box(5.75,1,6,1.5,1.62,2.5,'metal',gKitchen);

/* ---------- living room ---------- */
const gSofaOld=new THREE.Group();root.add(gSofaOld);
const rugOld=box(3.75,3.95,5.45,5.75,0,.015,'rug');rugOld.castShadow=false;
box(3.02,3.8,3.92,5.9,.1,.42,'sofa',gSofaOld);box(3.02,3.8,3.24,5.9,.3,.8,'sofa',gSofaOld);
box(3.02,3.8,3.92,3.96,.3,.6,'sofa',gSofaOld);box(3.02,5.74,3.92,5.9,.3,.6,'sofa',gSofaOld);
[[3.97,4.84],[4.86,5.73]].forEach(c=>{box(3.26,c[0],3.93,c[1],.4,.52,'sofa',gSofaOld,false,.055);box(3.18,c[0],3.42,c[1],.5,.84,'sofa',gSofaOld,false,.09);});
[[3.05,3.83],[3.85,3.83],[3.05,5.83],[3.85,5.83]].forEach(q=>box(q[0],q[1],q[0]+.04,q[1]+.04,0,.1,'black',gSofaOld));
box(3.36,4.02,3.54,4.46,.52,.86,'accent',gSofaOld,false,.07);box(3.36,5.24,3.54,5.68,.52,.86,'fabric',gSofaOld,false,.07);
box(3.42,5.72,3.8,5.925,.6,.63,'throw',gSofaOld,false,.012);box(3.42,5.9,3.8,5.93,.24,.62,'throw',gSofaOld);
const gTableOld=new THREE.Group();gSofaOld.add(gTableOld);
box(4.3,4.4,4.9,5.3,.33,.37,'wood',gTableOld);legs(4.33,4.43,4.87,5.27,.33,'black',.03,gTableOld);
/* sofa at the bar, after the second photo: its back stands against the bar and the glass wall */
const gSofaBar=new THREE.Group();gSofaBar.visible=false;root.add(gSofaBar);
const gTableBar=new THREE.Group(),rugBar=box(3.7,2.95,5.9,4.7,0,.015,'rug',gSofaBar,true),rugBoth=box(3.7,2.95,5.5,5.75,0,.015,'rug',null,true);
gSofaBar.add(gTableBar);
box(3.9,2.5,5.98,3.4,.1,.42,'sofa',gSofaBar);box(3.9,2.5,5.98,2.72,.3,.8,'sofa',gSofaBar);
box(3.9,2.5,4.06,3.4,.3,.6,'sofa',gSofaBar);box(5.82,2.5,5.98,3.4,.3,.6,'sofa',gSofaBar);
box(4.12,2.72,4.58,2.9,.44,.8,'accent',gSofaBar,false,.07);box(5.3,2.72,5.76,2.9,.44,.8,'fabric',gSofaBar,false,.07);
box(4.2,3.8,5.1,4.4,.33,.37,'wood',gTableBar);legs(4.23,3.83,5.07,4.37,.33,'black',.03,gTableBar);
/* 55-inch TV (122 x 69 cm): wall-mounted with a floating shelf, or on a rolling stand that can also stand in the south-east corner of the living room, where the pouf is now */
const gTO21=new THREE.Group(),gTvWall=new THREE.Group(),gTvStand=new THREE.Group(),gTvCorner=new THREE.Group(),gTableClosed=new THREE.Group(),gTO12=new THREE.Group(),gTO14=new THREE.Group(),gTO17=new THREE.Group();
root.add(gTvWall,gTvStand,gTvCorner,gTableClosed,gTO12,gTO14,gTO17,gTO21);gTO21.visible=false;
box(5.93,4.48,5.97,5.72,1.0,1.69,'black',gTvWall);box(5.925,4.51,5.93,5.69,1.03,1.66,'tv',gTvWall,true);
box(5.68,4.55,5.98,5.65,.5,.55,'wood',gTvWall);
function mkStand(g){
  box(5.84,4.48,5.89,5.72,.8,1.49,'black',g);box(5.835,4.51,5.84,5.69,.83,1.46,'tv',g,true);
  [4.65,5.55].forEach(z=>{box(5.89,z-.02,5.93,z+.02,.08,1.4,'black',g);box(5.42,z-.02,5.93,z+.02,.04,.09,'black',g);
    [5.46,5.89].forEach(x=>cyl(x,z,.03,0,.04,'black',g));});
  box(5.55,4.63,5.92,5.57,.46,.5,'woodDark',g);box(5.6,4.68,5.88,5.52,.38,.46,'wood',g);}
mkStand(gTvStand);mkStand(gTvCorner);{const th=-Math.PI/4,c=Math.cos(th),sn=Math.sin(th),px=5.93,pz=5.1,Px=5.33,Pz=6.08;   // turned 45 degrees across the corner, screen facing the middle of the room
gTvCorner.rotation.y=th;gTvCorner.position.set(Px-(px*c+pz*sn),0,Pz-(-px*sn+pz*c));gTvCorner.visible=false;}
const pouf=cyl(5.72,6.2,.24,0,.4,'accent');                  // pouf (moves out when the TV takes the corner)

/* ---------- balcony ---------- */
box(2.9,8.28,6.2,8.3,0,1.1,'glass',null,true);box(2.9,6.95,2.92,8.3,0,1.1,'glass',null,true);box(6.18,6.95,6.2,8.3,0,1.1,'glass',null,true);
box(2.9,8.27,6.2,8.31,1.1,1.14,'metal');
const balconyChair=chair(3.5,7.6,-Math.PI/2,'wood'),balconyTable=cyl(4.1,7.6,.2,0,.5,'woodDark'),balconyPlant=new THREE.Group();root.add(balconyPlant);plant(5.8,7.9,.8,balconyPlant);

/* ---------- bedroom ---------- */
const gA=new THREE.Group(),gB=new THREE.Group(),gC=new THREE.Group(),gStore=new THREE.Group(),deskG=new THREE.Group();
root.add(gA,gB,gC,gStore,deskG);
// version A: storage wall on the west wall with a fold-down bed in the middle
box(.02,2.52,.6,3.5,0,2.5,'cabinet',gA);box(.6,3,.606,3.01,0,2.5,'black',gA,true);
box(.02,5.2,.6,6.73,0,2.5,'cabinet',gA);[5.71,6.22].forEach(z=>box(.6,z,.606,z+.01,0,2.5,'black',gA,true));
box(.02,3.5,.6,5.2,2.1,2.5,'cabinet',gA);
const bedDay=new THREE.Group(),bedNight=new THREE.Group();gA.add(bedDay,bedNight);
box(.02,3.52,.5,5.18,0,2.1,'wood',bedDay);box(.5,3.9,.52,4.8,1,1.03,'black',bedDay);
box(.02,3.52,.1,5.18,0,2.1,'woodDark',bedNight);
box(.1,3.55,2.2,5.15,.27,.33,'wood',bedNight);box(2.12,3.6,2.17,5.1,0,.27,'black',bedNight);
box(.12,3.57,2.18,5.13,.33,.5,'white',bedNight);box(.8,3.55,2.2,5.15,.5,.57,'fabric',bedNight);
box(.18,3.65,.62,4.25,.5,.62,'white',bedNight);box(.18,4.45,.62,5.05,.5,.62,'white',bedNight);
box(.8,3.55,1.05,5.15,.57,.59,'accent',bedNight);
box(.1,3.55,.115,5.15,1,1.03,'led',bedNight,true);
bedNight.visible=false;
// versions B and C share a storage wall toward the window
box(.02,4.2,.6,6.73,0,2.5,'cabinet',gStore);[4.83,5.46,6.09].forEach(z=>box(.6,z,.606,z+.01,0,2.5,'black',gStore,true));
// version D: no wardrobe at all; the free corner becomes a second seat, with a mirror and hooks on the wall
const gSlim=new THREE.Group();root.add(gSlim);
const CORNER={};['lounge','empty','figures','console','exercise','plant','bench','printer','sim'].forEach(k=>{CORNER[k]=new THREE.Group();CORNER[k].visible=k==='lounge';gSlim.add(CORNER[k]);});
cyl(.62,6.12,.42,0,.34,'accent',CORNER.lounge,.3);
var tvPos='living';
(function(g){box(.02,5.95,.42,6.7,0,.06,'woodDark',g);box(.02,5.95,.42,6.7,1.66,1.7,'woodDark',g);box(.02,5.95,.04,6.7,.06,1.66,'woodDark',g);
  box(.04,5.95,.42,6.7,.06,1.66,'glass',g,true);
  for(let i=0;i<4;i++){const y=.06+i*.4;if(i>0)box(.04,5.96,.4,6.69,y-.012,y,'white',g,true);box(.045,5.97,.06,6.68,y+.34,y+.35,'led',g,true);
    for(let k=0;k<4;k++)figure(.2+((k%2)*.1),y,6.05+k*.18,1.5,Math.PI/2,g);}})(CORNER.figures);
(function(g){box(.02,5.9,.06,6.66,.85,1.3,'black',g);box(.06,5.93,.066,6.63,.88,1.27,'tv',g,true);box(.02,5.9,.3,6.66,.32,.36,'wood',g);
  cyl(1.05,6.25,.42,0,.34,'accent',g,.3);})(CORNER.console);
(function(g){box(.12,4.9,.74,6.6,0,.015,'accent',g);box(.85,6.45,1.1,6.53,0,.1,'black',g);box(.85,6.58,1.1,6.66,0,.1,'black',g);cyl(1.27,6.58,.09,0,.16,'black',g);})(CORNER.exercise);
plant(.45,6.3,1.4,CORNER.plant);
(function(g){box(.05,6.2,.78,6.72,0,.42,'wood',g);box(.05,6.2,.78,6.72,.42,.48,'fabric',g);box(.08,6.62,.7,6.72,.48,.8,'accent',g);})(CORNER.bench);
(function(g){box(.02,6.15,.55,6.72,.7,.74,'woodDark',g);
  [[.04,6.17],[.5,6.17],[.04,6.67],[.5,6.67]].forEach(q=>box(q[0],q[1],q[0]+.04,q[1]+.04,0,.7,'black',g));
  box(.08,6.22,.48,6.64,.74,1.04,'black',g);box(.1,6.24,.46,6.26,.76,1.02,'glass',g,true);box(.12,6.28,.44,6.6,1.04,1.06,'metal',g);
  box(.02,6.15,.3,6.72,1.35,1.38,'woodDark',g);
  ['#e84a5f','#3fa7d6','#f9c80e','#ffffff','#2fbf71'].forEach((c,i)=>{const sp=new THREE.Mesh(new THREE.CylinderGeometry(.07,.07,.06,16),new THREE.MeshStandardMaterial({color:c,roughness:.6}));sp.position.set(.16,1.41+i*.065,6.45);sp.castShadow=true;g.add(sp);});
})(CORNER.printer);
(function(g){box(.05,5.85,.9,6.55,.02,.05,'black',g);box(.1,5.95,.38,6.45,.05,.09,'metal',g);
  [5.97,6.1,6.23].forEach(z=>box(.3,z,.36,z+.06,.09,.3,'black',g));
  box(.58,5.9,.62,5.94,.05,.8,'black',g);box(.58,6.46,.62,6.5,.05,.8,'black',g);box(.58,5.9,.62,6.5,.78,.82,'black',g);
  const wh=new THREE.Mesh(new THREE.TorusGeometry(.14,.017,10,24),M.black);wh.position.set(.55,.95,6.2);wh.rotation.y=Math.PI/2;wh.castShadow=true;g.add(wh);
  box(.46,6.15,.58,6.25,.9,1.0,'metal',g);
  box(.02,5.85,.06,6.55,1.05,1.5,'black',g);box(.06,5.88,.066,6.52,1.08,1.47,'screen',g,true);
  const c=new THREE.Group();c.position.set(1.25,0,6.2);c.rotation.y=Math.PI/2;g.add(c);
  gamingChair(c);
})(CORNER.sim);
box(.02,4.45,.045,5.05,.25,2,'metal',gSlim);box(.02,4.43,.05,5.07,.23,.25,'woodDark',gSlim);box(.02,4.43,.05,5.07,2,2.02,'woodDark',gSlim);box(.02,5.25,.05,5.85,1.7,1.74,'woodDark',gSlim);[5.32,5.47,5.62,5.77].forEach(z=>box(.05,z,.11,z+.025,1.705,1.73,'black',gSlim));gSlim.visible=false;
mirror(.56,1.71,.062,1.125,4.75,Math.PI/2,gSlim);
// versions B and D: storage bed with drawers in the corner by the door wall
box(.02,2.57,.1,4.17,0,1,'woodDark',gB);
box(.1,2.57,2.07,4.17,0,.38,'wood',gB);
box(.3,4.17,2,4.176,.18,.19,'black',gB,true);box(1.15,4.17,1.16,4.176,.03,.35,'black',gB,true);
box(.12,2.59,2.05,4.15,.38,.58,'white',gB,false,.07);box(.8,2.57,2.07,4.17,.58,.65,'fabric',gB);
box(.18,2.67,.62,3.27,.56,.7,'white',gB,false,.06);box(.18,3.47,.62,4.07,.56,.7,'white',gB,false,.06);
box(.8,2.57,1.05,4.17,.65,.67,'accent',gB);
// version C: loft bed in the same corner, gaming desk underneath
[[.02,2.57],[2.01,2.57],[.02,4.11],[2.01,4.11]].forEach(q=>box(q[0],q[1],q[0]+.06,q[1]+.06,0,2.2,'woodDark',gC));
box(.02,2.57,2.07,4.17,1.72,1.8,'wood',gC);
box(.1,2.62,2.02,4.12,1.8,1.96,'white',gC);box(.8,2.62,2.02,4.12,1.96,2.02,'fabric',gC);
box(.16,2.72,.6,3.3,1.96,2.07,'white',gC);box(.16,3.45,.6,4.03,1.96,2.07,'white',gC);
box(.08,4.13,1.45,4.17,2.14,2.2,'woodDark',gC);box(.08,4.13,1.45,4.17,1.95,1.99,'woodDark',gC);
box(2.03,2.63,2.07,4.11,2.14,2.2,'woodDark',gC);box(2.03,2.63,2.07,4.11,1.95,1.99,'woodDark',gC);
box(1.5,4.17,1.54,4.22,0,2.2,'woodDark',gC);box(1.96,4.17,2,4.22,0,2.2,'woodDark',gC);
for(let i=0;i<6;i++)box(1.54,4.18,1.96,4.21,.28+i*.28,.31+i*.28,'woodDark',gC);
box(.08,2.6,.1,4.1,1.66,1.72,'led',gC,true);
cyl(1.6,5.6,.42,0,.32,'accent',gC,.3);                                         // bean bag in the freed floor
// gaming desk on the inner wall, south of the bed's footprint (versions A and B)
box(1,5.4,2.15,6.65,0,.012,'rug',deskG).castShadow=false;                       // the mat goes where the desk goes
box(2.2,5.2,2.88,6.7,.72,.75,'wood',deskG);
[[2.22,5.22],[2.82,5.22],[2.22,6.64],[2.82,6.64]].forEach(q=>box(q[0],q[1],q[0]+.04,q[1]+.04,0,.72,'black',deskG));
box(2.875,5.2,2.895,6.7,.76,.78,'led',deskG,true);
function monitor(cz,ang){const g=new THREE.Group();g.position.set(2.72,0,cz);g.rotation.y=ang;deskG.add(g);
  box(-.015,-.305,.015,.305,.86,1.22,'black',g);box(-.02,-.29,-.015,.29,.875,1.205,'screen',g,true);
  box(-.01,-.02,.03,.02,.75,.9,'black',g);box(-.06,-.1,.08,.1,.75,.76,'black',g);}
monitor(5.76,.2);monitor(6.37,-.2);
box(2.36,5.84,2.5,6.29,.75,.77,'black',deskG);box(2.3,5.78,2.56,6.6,.75,.754,'accent',deskG);box(2.4,6.42,2.46,6.48,.754,.78,'black',deskG);
box(2.42,5.23,2.84,5.41,.75,1.2,'black',deskG);box(2.415,5.25,2.42,5.39,.8,1.15,'led',deskG,true);
const deskChair=(function(){const g=new THREE.Group();g.position.set(1.78,0,6.05);g.rotation.y=-Math.PI/2+.2;deskG.add(g);
  gamingChair(g);return g;})();
// the same desk set, turned round and tucked under the loft
(function(){const d=deskG.clone();d.rotation.y=Math.PI;d.position.set(2.9,0,9.3);gC.add(d);})();
gB.visible=gC.visible=gStore.visible=false;
// figure shelves on the inner wall, in every version
const gFigs=new THREE.Group();root.add(gFigs);
[1.45,1.8].forEach(y=>{box(2.68,5.25,2.9,6.65,y,y+.025,'wood',gFigs);box(2.88,5.25,2.895,6.65,y-.012,y,'led',gFigs,true);
  for(let k=0;k<6;k++)figure(2.78,y+.025,5.37+k*.23,1.4,-Math.PI/2,gFigs);});

/* ---------- radiators, placed from the developer's video ---------- */
box(.85,6.64,2.05,6.74,.15,.62,'white');box(4.9,6.64,5.55,6.74,.15,.62,'white');

/* folding dining table, after the listing: closed it is a cabinet with the chairs inside; open it sits in front of the bar sofa, 1.2 / 1.4 / 1.7 m */
function fchair(x,z,rot,par){const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=rot;par.add(g);
  box(-.2,-.2,.2,.2,.43,.46,'black',g);[[-.2,-.2],[.17,-.2],[-.2,.17],[.17,.17]].forEach(q=>box(q[0],q[1],q[0]+.03,q[1]+.03,0,.43,'black',g));
  box(-.2,.17,.2,.2,.46,.9,'black',g);return g;}
box(3.02,4.55,3.5,5.35,0,.76,'kBlack',gTableClosed);box(3.5,4.62,3.51,5.28,.12,.7,'accent',gTableClosed,true);
const TBL={};
function mkOpen(g,L,key){const cx=4.94,x0=cx-L/2,x1=cx+L/2,z0=3.7,z1=4.45;
  box(x0,z0,x1,z1,.73,.76,'kBlack',g);
  box(x0+.04,z0+.06,x0+.54,z1-.06,0,.73,'kBlack',g);box(x0+.54,z0+.1,x0+.55,z1-.1,.12,.7,'accent',g,true);   // the storage cabinet under the west end
  [[x1-.07,z0+.03],[x1-.07,z1-.06]].forEach(q=>box(q[0],q[1],q[0]+.04,q[1]+.04,0,.73,'black',g));
  const n=L>1.5?3:2,t={south:n,north:[],west:null,third:null,L:L};
  for(let i=0;i<n;i++){const c=fchair(x0+(i+.5)*L/n,4.78,0,g);if(L>1.5&&i===2)t.third=c;
    t.north.push(fchair(x0+(i+.5)*L/n,3.37,Math.PI,g));}                                  // north side, used when there is no bar sofa
  if(L>1.3)t.west=fchair(x0-.3,4.08,-Math.PI/2,g);
  TBL[key]=t;}
// opened along the TV sofa, 2.1 m like the sofa, in the coffee table's place; chairs at both ends
{const x0=4.25,x1=5.05,z0=3.8,z1=5.9,g=gTO21;
  box(x0,z0,x1,z1,.73,.76,'kBlack',g);
  box(x0+.06,z1-.54,x1-.06,z1-.04,0,.73,'kBlack',g);box(x0+.1,z1-.545,x1-.1,z1-.54,.12,.7,'accent',g,true);
  [[x0+.03,z0+.03],[x1-.07,z0+.03]].forEach(q=>box(q[0],q[1],q[0]+.04,q[1]+.04,0,.73,'black',g));
  fchair(4.65,3.42,Math.PI,g);fchair(4.65,6.3,0,g);}
mkOpen(gTO12,1.2,'o12');mkOpen(gTO14,1.4,'o14');mkOpen(gTO17,1.7,'o17');

/* ---------- lived-in things ---------- */
// curtains hang in folds, drawn open at both sides of each south window
const curtainsBed=[curtain(.36,.68,6.69),curtain(2.22,2.46,6.71)],curtainsLiving=[curtain(3.08,3.44,6.67),curtain(5.56,5.92,6.67)];
rod(.32,2.5,6.7);rod(3.04,5.96,6.67);
// a border woven into the rug
[[-.76,-.82,.76,-.79],[-.76,.79,.76,.82],[-.76,-.79,-.73,.79],[.73,-.79,.76,.79]].forEach(q=>box(q[0],q[1],q[2],q[3],.0075,.009,'throw',rugOld,true));
// coffee table
book(4.38,4.5,4.64,4.7,.37,'#2c3e57',gTableOld);book(4.4,4.52,4.62,4.68,.398,'#c46b4a',gTableOld);
cup(4.72,.37,5.02,'#e9e7e2',gTableOld);bowl(4.66,.37,4.82,.085,'#d8d2c6',gTableOld);
// desk
cup(2.42,.75,5.52,'#26272b',deskG);
// back counter: kettle, chopping board, jars
lathe([[0,0],[.085,0],[.1,.05],[.085,.17],[.045,.2],[0,.205]],M.metal,5.75,.9,.28);
mesh(new THREE.TorusGeometry(.065,.01,8,20,Math.PI),'black',5.75,1.09,.28);
box(4.55,.09,4.76,.4,.9,.918,'wood');
[[5.42,.14],[5.55,.14]].forEach((q,i)=>{cyl(q[0],q[1],.052,.9,1.06,'glass');cyl(q[0],q[1],.046,.9,i?.98:1.02,'kOak');cyl(q[0],q[1],.055,1.06,1.085,'woodDark');});
// long bar: fruit bowl and two cups
bowl(5.12,.9,1.86,.15,'#e9e7e2',gLong);
[['#e8a33d',-.05,.02],['#c8463a',.05,.03],['#e8a33d',.01,-.05],['#9bb04a',0,.01]].forEach((f,i)=>mesh(new THREE.SphereGeometry(.042,16,12),paint(f[0],.5),5.12+f[1],.96+(i===3?.045:0),1.86+f[2],gLong));
cup(4.3,.9,2.24,'#e9e7e2',gLong);cup(4.86,.9,2.22,'#26272b',gLong);
// framed prints above the sofa and the bed
[['artA',.52,.66,0],['artB',.36,.46,1],['artC',.7,.45,2]].forEach(a=>mat(a[0],{map:artwork(a[1],a[2],a[3]),roughness:.7}));
const printA=new THREE.Group(),printB=new THREE.Group(),printC=new THREE.Group();root.add(printA,printB,printC);
framed(3,4.3,.52,1.3,.66,'artA',printA);framed(3,4.96,.36,1.4,.46,'artB',printB);framed(.02,3.0,.7,1.3,.45,'artC',printC);

/* ---------- party for ten ---------- */
const gParty=new THREE.Group();gParty.visible=false;root.add(gParty);
const PC=['#c96f53','#5b7fa6','#d9a441','#6f9a6b','#8b6fb0','#c9728f','#4f8f95','#a5764e','#7a7f8c','#b85c5c'];let pn=0;
function person(x,z,y0,stand,par){par=par||gParty;const m=new THREE.MeshStandardMaterial({color:PC[pn++%10],roughness:.8});const h=stand?1.3:.55;
  const b=new THREE.Mesh(new THREE.CylinderGeometry(.13,.17,h,14),m);b.position.set(x,y0+h/2,z);b.castShadow=true;par.add(b);
  const hd=new THREE.Mesh(new THREE.SphereGeometry(.11,14,12),m);hd.position.set(x,y0+h+.12,z);hd.castShadow=true;par.add(hd);}
const gPOld=new THREE.Group(),gPNew=new THREE.Group();gPNew.visible=false;gParty.add(gPOld,gPNew);
[4.2,4.85,5.5].forEach(z=>person(3.62,z,.42,false,gPOld));   // sofa by the TV wall
[4.3,4.95,5.6].forEach(x=>person(x,3.0,.42,false,gPNew));    // sofa at the bar
const gPPouf=new THREE.Group();gParty.add(gPPouf);person(5.72,6.2,.4,false,gPPouf);   // pouf
const gBarSit=new THREE.Group(),gBarStand=new THREE.Group();gParty.add(gBarSit,gBarStand);gBarStand.visible=false;
person(5.08,2.63,.64,false,gBarSit);person(5.52,2.63,.64,false,gBarSit);   // bar stools, pulled out
const gBarSitL=new THREE.Group();gParty.add(gBarSitL);[4.3,4.85,5.4].forEach(x=>person(x,2.63,.64,false,gBarSitL));   // long bar, three stools
person(5.05,2.85,0,true,gBarStand);person(5.55,2.9,0,true,gBarStand);       // standing at the glass when the kitchen is closed
cyl(4.6,5.72,.24,0,.1,'accent',gParty);person(4.6,5.72,.1); // floor cushion
person(4.9,1.25,0,true);                                    // standing in the kitchen
person(1.25,4.75,0,true);person(.95,5.5,0,true);            // standing in the bedroom

/* ---------- panel ---------- */
const bB=document.getElementById('bBed');
function setBed(n){bedNight.visible=n;bedDay.visible=!n;bB.setAttribute('aria-pressed',n);}
bB.addEventListener('click',()=>setBed(!bedNight.visible));
const BED={
  A:'The 160 × 200 cm bed folds up into the storage wall. About 9 m² of open floor by day and 6 m² with the bed down. Costs more, needs a custom maker and a solid wall, and you fold it daily.',
  B:'A normal 160 × 200 cm bed with a lift-up storage box, pushed into the corner away from the window. About 6.5 m² of open floor all the time. Cheaper and no daily folding, but the person on the wall side climbs over.',
  C:'A 160 × 200 cm loft with the gaming desk underneath. About 7.5 m² of open floor all the time, and the inner wall is free. It needs a ceiling near 2.8 m. I assumed 2.6 m, which leaves about 65 cm above the mattress: too low to sit up.',
  D:'Storage bed with drawers and no wardrobe. Folded clothes go in the bed and coats in the hall closet. A mirror and hooks go on the wall, and the corner by the window is yours to fill. About 8 m² of open floor all the time.'};
let layout='A';
function setLayout(v){layout=v;gA.visible=v==='A';gB.visible=v==='B'||v==='D';gC.visible=v==='C';gStore.visible=v==='B'||v==='C';gSlim.visible=v==='D';deskG.visible=v!=='C';bB.hidden=v!=='A';document.getElementById('cornerBox').hidden=v!=='D';
  document.getElementById('bedDesc').textContent=BED[v];
  document.querySelectorAll('#beds [data-b]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.b===v));}
document.getElementById('beds').addEventListener('click',e=>{const b=e.target.closest('[data-b]');if(b)setLayout(b.dataset.b);});
let door='slide';
const BATH={tub:"The developer's plan: a 170 cm bath, the toilet right beside it, a small vanity and the washer in the corner by the door.",
  shower:"A 90 × 90 cm shower. The toilet stays beside it, so the shower door opens toward the toilet. Washer and dryer stack on the freed wall.",
  split:"A tiled wall stands between the shower and the toilet, as in your photo, and the shower door faces the middle of the room. The toilet moves about 20 cm along the same wall and the washer stays where it was. Use a bifold or sliding shower door.",
  neo:"A 90 × 90 cm corner shower in the north-west corner with a diagonal glass door and a black frame, like your photos. The toilet sits to the right of the shower, in the pocket beside the bathroom door. The wall by the door hides it from the hall, and the diagonal door opens toward the middle of the room, not toward the toilet. A wall cabinet above the toilet and a shallow tall cabinet on the west wall hold towels and laundry. The washer stays in its corner.",
  round:"A quarter-round shower with sliding doors, so there is no door swing at all. It looks lighter than a square one, but curved glass and a curved tray usually cost more. The toilet, cabinets, vanity and washer are placed as in the diagonal version.",
  wide:"A wide 190 × 90 cm shower across the north wall with a tiled wall hiding the toilet. The biggest shower, but there is no dry corner and the shower door opens toward the bathroom door."};
function setBath(){gTub.visible=wet==='tub';gShower.visible=wet==='shower';gSplit.visible=wet==='split';gWide.visible=wet==='wide';gNeo.visible=wet==='neo';gRound.visible=wet==='round';buildWalls();
  gSlide.visible=door==='slide';gSwing.visible=door==='swing';
  document.getElementById('bathDesc').textContent=BATH[wet]+' '+(door==='slide'?'Sliding doors need no swing space, but the wall they slide over must stay empty, so the hall shoe bench goes.':'Each swing door sweeps about 0.5 m² of floor, shown in orange. The hall has room for a shoe bench.');
  document.querySelectorAll('#baths button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.w?b.dataset.w===wet:b.dataset.d===door));}
document.getElementById('baths').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.w)wet=b.dataset.w;else door=b.dataset.d;setBath();});
const CDESC={lounge:'A second seat beside the desk. It moves anywhere, so the corner is still free floor when you want it.',
  empty:'Nothing. The most open floor, and room for guests to stand.',
  figures:'Tall lit glass cabinet. It is next to the window, so add UV film or keep blinds down to protect the paint.',
  console:'Small wall TV with a bean bag in front, for console or handheld play away from the desk.',
  exercise:'Fold-away mat in front of the mirror, with dumbbells in the corner.',
  plant:'One large floor plant in the best light in the room.',
  bench:'A short storage bench in the corner, beside the radiator and never in front of it. About 70 cm wide: one seat and a little storage.',
  printer:'A sturdy 53 × 57 cm table with an enclosed printer and a filament shelf on the wall. Print PLA only in a room you sleep in, use the enclosure, and keep it away from the head of the bed: long prints are audible and need a steady surface.',
  sim:'A fold-away wheel stand with pedals against the west wall and a monitor on the wall in front. Your gaming chair rolls over from the desk. A full cockpit needs about 0.6 × 1.5 m plus a screen, which would use up the open floor, so a stand that folds away is the realistic version.'};
function setCorner(k){deskChair.visible=k!=='sim';Object.keys(CORNER).forEach(n=>CORNER[n].visible=n===k);document.getElementById('cornerDesc').textContent=CDESC[k];
  document.querySelectorAll('#corner button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.c===k));}
document.getElementById('corner').addEventListener('click',e=>{const b=e.target.closest('button');if(b)setCorner(b.dataset.c);});
const bP=document.getElementById('bParty');
function setParty(n){gParty.visible=n;stoolG.position.z=n?.45:0;if(n)setBed(false);bP.setAttribute('aria-pressed',n);document.getElementById('partyDesc').hidden=!n;}
bP.addEventListener('click',()=>setParty(!gParty.visible));
setCorner('exercise');
const KDESC={open:"The developer's plan: the kitchen is open to the hall and the living room. Bright and good for guests, with a breakfast bar for two, but steam and cooking smell reach the whole apartment.",
  closed:"A sliding glass door from the hall and a glass wall toward the living room. Light still passes through, the stools and fold-down table replace the bar, a tall pantry takes its place, and a hood sits over the hob. Slide the glass open for parties."};
let kStyleName='oak',kLong=true,sofaMode='tv',tvMode='stand',tableMode='folded';
const KSTYLE={oak:"Black and oak: matte black base cabinets and a black fridge tower, light oak wall cabinets, a white worktop and splashback, a black tap and a linear light over the bar. Oak stool seats repeat the oak of the floor.",
  wood:"White and wood, like your second photo: white base cabinets, a thick butcher-block worktop, white brick-style tile, a dark wood panel above the counter and two black pendant lamps. Warmer and softer than the black version.",
  plain:"House style: the kitchen follows the colours of the style you picked above."};
const KBAR={long:"A long peninsula runs from the fridge wall to the east wall, like your photo. The sink and tap move into it, so the back counter stays clear for the hob and prep, and three stools fit on the living-room side. The walkway behind it is about 0.9 m wide, enough for one person.",
  short:"The first plan: a short bar for two stools at the east end, with the sink on the back counter. More open floor in the kitchen, less seating."};
const KSOFA={none:"No sofa at all: the most open floor. Seating is the bar stools, the pouf and the floor cushion, plus the folding table if you choose one.",both:"Both sofas: one with its back to the bar, as wide as the kitchen, and one on the west side facing the TV across the coffee table. Five to six people sit comfortably and the stools are not needed. Keep about 1 m of floor between the two sofas, and the rug under them marks it as one living zone.",tv:"The sofa faces the TV on the east wall, with the coffee table in front.",
  bar:"Like your second photo: the sofa's back stands against the bar (or the glass wall, if the kitchen is closed). Kitchen and sofa become one zone and the west side of the living room opens up. The stools are removed because the sofa becomes the seating. The TV stays on the east wall, so you watch it a little turned to the side; a swivel TV bracket helps."};
const KTV={stand:"A 55-inch TV (about 122 × 69 cm) on a rolling stand like your photo. The stand takes about 50 cm of floor depth at the east wall, but you can see through it, and you can roll it to face the bar sofa or the west sofa. Both sofas are 2.2–2.5 m from the screen, which suits 55 inches.",
  wall:"A 55-inch TV on a wall mount with a floating shelf below. It uses almost no floor, so the room looks largest. A swivel arm lets you turn the screen toward the bar sofa."};
const KTVPOS={living:"The TV is in the middle of the east wall, between the kitchen and the corner.",
  corner:"The TV stand stands across the south-east corner of the living room, turned 45° so the screen faces the middle of the room, where the pouf stood. The pouf moves out into the room. The west sofa sees it almost head-on (about 13° off), and the bar sofa sees it from about 3 m at about 39° off, which is fine for a normal TV. The open table's third chair is no longer blocked. The stand's foot is about 20 cm from the balcony radiator and the screen's edge about 10 cm in front of it, so keep that gap and run the cables along the walls. A wall mount cannot turn like this, so choose the rolling stand or a swivel arm."};const KTABLE={none:"No dining table. Daily meals go at the bar, and the coffee table is the lap table.",
  folded:"The folding table closed: a small cabinet about 80 × 50 cm with the chairs stored inside, on casters. It stands at the south end of the TV sofa, where the plant used to be. When guests come, roll it in front of the sofa and open it.",
  o21:"Opened to 2.1 × 0.8 m, the same length as the sofa, in the place of the coffee table. Three people sit on the sofa side, two more at the ends. The TV stand leaves about 35 cm on the east side, so no chairs fit there. Fold it away and the floor is free again.",
  o12:"Opened to 1.2 × 0.8 m beside the bar. The easiest size to live with: about 1.3 m of free floor on its west side without the TV sofa.",
  o14:"Opened to 1.4 × 0.8 m beside the bar. The best balance of seats and floor: about 1.2 m free on its west side without the TV sofa.",
  o17:"Opened to 1.7 × 0.8 m beside the bar. It runs almost to the TV stand on the east wall, so with the stand there only two chairs fit on the south side; move the TV into the south-east corner or wall-mount it for the third. It is a lot of table for a 12.9 m² living room."};
function tableNote(){const t=TBL[tableMode];if(!t)return'';
  const sofaBar=sofaMode==='bar'||sofaMode==='both',sofaTv=sofaMode==='tv'||sofaMode==='both';
  const south=t.south-(t.third&&tvMode==='stand'&&tvPos==='living'?1:0),north=sofaBar?(t.L<1.3?2:3):t.north.length,west=(t.west&&!sofaTv)?1:0;
  const gap=(4.94-t.L/2-3.92).toFixed(2),extra=[];
  extra.push(sofaBar?"The bar sofa is the bench on the north side.":"With no bar sofa there are chairs on the north side too, and the stools are back at the bar.");
  extra.push(sofaTv?"The TV sofa stays on the west side, with only about "+Math.round(gap*100)+" cm between its arm and the table"+(gap<.3?", so you can hardly pass.":(gap<.4?", which is tight.":"."))+" The coffee table is put away.":"The west side is free"+(west?", with an end chair.":"."));
  return " Seats about "+(south+north+west)+". "+extra.join(' ');}
const KSTY={oak:{low:'kBlack',up:'kOak',top:'kTop',splash:'kSplash',seat:'kOak'},wood:{low:'kWhite',up:'kWalnut',top:'kButcher',splash:'kSplash',seat:'kOak'},plain:{low:'cabinet',up:'cabinet',top:'counter',splash:'accent',seat:'accent'}};
function refreshK(){const c=kitchenClosed,st=KSTY[kStyleName],sofaBar=sofaMode==='bar'||sofaMode==='both',sofaTv=sofaMode==='tv'||sofaMode==='both';
  kLow.forEach(m=>m.material=M[st.low]);kUp.forEach(m=>m.material=M[st.up]);kTop.forEach(m=>m.material=M[st.top]);
  kSplash.forEach(m=>m.material=M[st.splash]);kOakParts.forEach(m=>m.material=M[st.seat]);
  kPlainParts.forEach(m=>m.visible=kStyleName==='plain');
  gKOak.visible=kStyleName==='oak';
  gLinS.visible=kStyleName==='oak'&&(c||!kLong);gLinL.visible=kStyleName==='oak'&&!c&&kLong;
  gPendS.visible=kStyleName==='wood'&&(c||!kLong);gPendL.visible=kStyleName==='wood'&&!c&&kLong;
  gBar.visible=!c&&!kLong;gLong.visible=!c&&kLong;sinkBack.visible=c||!kLong;gTapBack.visible=c||!kLong;
  stoolG.visible=!sofaBar;stoolL.visible=!sofaBar;
  gKitchen.visible=c;gBarSit.visible=!c&&!kLong&&!sofaBar;gBarSitL.visible=!c&&kLong&&!sofaBar;gBarStand.visible=c&&!sofaBar;
  gTvWall.visible=tvMode==='wall';gTvStand.visible=tvMode==='stand'&&tvPos==='living';gTvCorner.visible=tvMode==='stand'&&tvPos==='corner';
  gTvWall.position.z=tvPos==='corner'?.97:0;pouf.position.x=tvPos==='corner'?4.2:5.72;pouf.position.z=tvPos==='corner'?6.25:6.2;gPPouf.position.set(tvPos==='corner'?-1.52:0,0,tvPos==='corner'?.05:0);
  gTableClosed.visible=tableMode==='folded';gTO12.visible=tableMode==='o12';gTO14.visible=tableMode==='o14';gTO17.visible=tableMode==='o17';gTO21.visible=tableMode==='o21';Object.keys(TBL).forEach(k=>{const t=TBL[k];t.north.forEach(c=>c.visible=!sofaBar);if(t.west)t.west.visible=!sofaTv;if(t.third)t.third.visible=!(tvMode==='stand'&&tvPos==='living');});
  gTableClosed.position.set(0,0,sofaTv?1.38:0);
  gSofaOld.visible=sofaTv;rugOld.visible=sofaMode==='tv';gSofaBar.visible=sofaBar;rugBar.visible=sofaMode==='bar';gTableBar.visible=sofaBar&&sofaMode==='bar'&&tableMode[0]!=='o';gTableOld.visible=tableMode[0]!=='o';rugBoth.visible=sofaMode==='both'||sofaMode==='none';gPOld.visible=sofaTv;gPNew.visible=sofaBar;
  document.getElementById('kstyleDesc').textContent=KSTYLE[kStyleName];
  document.getElementById('kbarDesc').textContent=KBAR[kLong?'long':'short'];
  document.getElementById('ksofaDesc').textContent=KSOFA[sofaMode];
  document.getElementById('ktvDesc').textContent=KTV[tvMode];document.getElementById('ktvposDesc').textContent=KTVPOS[tvPos];
  document.querySelectorAll('#ktvpos button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.p===tvPos));document.getElementById('ktableDesc').textContent=KTABLE[tableMode]+tableNote();
  document.querySelectorAll('#ktv button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.t===tvMode));
  document.querySelectorAll('#ktable button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.d===tableMode));
  document.querySelectorAll('#kstyle button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.o===kStyleName));
  document.querySelectorAll('#kbar button').forEach(b=>b.setAttribute('aria-pressed',(b.dataset.b==='long')===kLong));
  document.querySelectorAll('#ksofa button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.f===sofaMode));
  document.getElementById("kitchenDesc").textContent=c?KDESC.closed:KDESC.open;
  document.querySelectorAll("#kitchen button").forEach(x=>x.setAttribute("aria-pressed",(x.dataset.k==="closed")===c));}
function setKStyle(k){kStyleName=k;refreshK();}
function setKBar(l){kLong=l;refreshK();}
function setKSofa(m){sofaMode=m===true?'bar':m===false?'tv':m;refreshK();}
function setTV(m){tvMode=m;refreshK();}
function setTvPos(q){tvPos=q;refreshK();}
function setTable(m){tableMode=m;refreshK();}
document.getElementById('kstyle').addEventListener('click',e=>{const b=e.target.closest('button');if(b)setKStyle(b.dataset.o);});
document.getElementById('kbar').addEventListener('click',e=>{const b=e.target.closest('button');if(b)setKBar(b.dataset.b==='long');});
document.getElementById('ktvpos').addEventListener('click',e=>{const b=e.target.closest('button');if(b)setTvPos(b.dataset.p);});
document.getElementById('ktv').addEventListener('click',e=>{const b=e.target.closest('button');if(b)setTV(b.dataset.t);});
document.getElementById('ktable').addEventListener('click',e=>{const b=e.target.closest('button');if(b)setTable(b.dataset.d);});
document.getElementById('ksofa').addEventListener('click',e=>{const b=e.target.closest('button');if(b)setKSofa(b.dataset.f);});
function setKitchen(c){kitchenClosed=c;buildWalls();refreshK();}
document.getElementById("kitchen").addEventListener("click",e=>{const b=e.target.closest("button");if(b)setKitchen(b.dataset.k==="closed");});
setKitchen(false);
setBath();
setLayout('D');

/* ---------- pieces that can be moved, changed or taken away in Redesign (see design.js) ----------
   at: the middle of the piece as it stands, which it turns about; tint: the material its colour buttons repaint */
const {native}=kit;
native('sofa',{face:90,name:'Two-seat sofa',cat:'sofas',parts:[gSofaOld],at:[3.47,4.85],w:.93,d:2.13,h:.9,tint:'sofa'});
native('table',{face:90,name:'Coffee table',cat:'coffee',parts:[gTableOld],at:[4.6,4.85],w:.6,d:.9,h:.46,tint:'wood'});
native('rug',{face:90,name:'White rug',cat:'rugs',parts:[rugOld],at:[4.6,4.85],w:1.7,d:1.8,h:.02,on:'rug',tint:'rug'});
native('tv',{face:270,name:'55-inch TV on a rolling stand',cat:'tv',parts:[gTvStand,gTvWall,gTvCorner],at:[5.68,5.1],w:.55,d:1.24,h:1.49});
native('folding',{face:90,name:'Folding table',cat:'dining',parts:[gTableClosed,gTO21,gTO12,gTO14,gTO17],at:[3.27,6.33],w:.5,d:.8,h:.76,tint:'kBlack',
  options:[{key:'folded',name:'Folded',at:[3.27,6.33],w:.5,d:.8,note:KTABLE.folded},
    {key:'o21',name:'Open, for five',at:[4.65,4.86],w:.8,d:3.3,note:KTABLE.o21+' The coffee table is put away while it is open.'}],set:setTable});
native('pouf',{name:'Pouf',cat:'chairs',parts:[pouf],at:[5.72,6.2],w:.48,d:.48,h:.4,tint:'accent'});
native('bed',{face:90,name:'Storage bed',cat:'beds',parts:[gB],at:[1.045,3.37],w:2.05,d:1.6,h:1,tint:'wood'});
native('desk',{face:270,name:'Gaming desk',cat:'desks',parts:[deskG],at:[2.55,5.95],w:.7,d:1.5,h:1.22,tint:'wood'});
native('deskChair',{face:90,name:'Gaming chair',cat:'chairs',parts:[deskChair],at:[1.78,6.05],w:.66,d:.66,h:1.27,tint:'black'});
native('figures',{face:270,name:'Figure shelves',cat:'storage',parts:[gFigs],at:[2.79,5.95],w:.22,d:1.4,h:2,on:'fixed',tint:'wood'});
native('corner',{name:'Corner by the window',cat:'chairs',parts:Object.values(CORNER),at:[.6,6],w:1.1,d:1.4,h:1,
  options:Object.keys(CORNER).map(k=>({key:k,name:{lounge:'Bean bag',empty:'Empty',figures:'Figure cabinet',console:'Console corner',exercise:'Exercise',plant:'Big plant',bench:'Corner bench',printer:'3D printer',sim:'Sim racing'}[k],note:CDESC[k]})),set:setCorner});
native('mirror',{face:90,name:'Mirror and hooks',cat:'mirrors',parts:[gSlim],at:[.06,5.15],w:.1,d:1.45,h:2,on:'fixed'});
native('printA',{face:90,name:'Sun print',cat:'art',parts:[printA],at:[3.01,4.56],w:.03,d:.58,h:.72,y:1.63,on:'fixed'});
native('printB',{face:90,name:'Blocks print',cat:'art',parts:[printB],at:[3.01,5.14],w:.03,d:.42,h:.52,y:1.63,on:'fixed'});
native('printC',{face:90,name:'Arches print',cat:'art',parts:[printC],at:[.03,3.35],w:.03,d:.76,h:.51,y:1.52,on:'fixed'});
native('balconyChair',{face:90,name:'Balcony chair',cat:'chairs',parts:[balconyChair],at:[3.5,7.6],w:.4,d:.4,h:.85,tint:'wood'});
native('balconyTable',{name:'Balcony table',cat:'coffee',parts:[balconyTable],at:[4.1,7.6],w:.4,d:.4,h:.5,tint:'woodDark'});
native('balconyPlant',{name:'Balcony plant',cat:'greenery',parts:[balconyPlant],at:[5.8,7.9],w:.4,d:.4,h:1.1});

return {
  api:{setTvPos,setKStyle,setKBar,setKSofa,setTV,setTable,setBed,setLayout,setParty,setCorner,setKitchen,set(w,d){wet=w;door=d;setBath();}},
  play(kit){
    const {thing,points,water,slidingDoor,lightSwitches,drapes,faucet,kettleAt,seatAt,screenAt,SOUND}=kit;
slidingDoor(doorBed,'x',.81,()=>gSlide.visible,[[1.95,1.05,2.55],[2.1,1.1,2.45]],[[2.45,1.1,2.52],[2.76,1.05,2.56]],[2.04,2.85,2.5,2.535]);
slidingDoor(doorBath,'z',.81,()=>gSlide.visible,[[2.05,1.05,.21],[1.97,1.1,1.02]],[[2.02,1.1,1.35],[2.06,1.05,1.01]],[2,2.035,.94,1.75]);
lightSwitches([[2.21,1.1,.03],[3.72,1.1,.85],[3.03,1.1,2.62],[2.87,1.1,2.68],[2.03,1.1,1.9]]);
screenAt(()=>points([[5.82,1.15,4.7],[5.82,1.15,5.1],[5.82,1.15,5.5]]),'tv');
thing('toggle',{goal:'screen',sound:'click',of:'desk',at:()=>points([[2.7,1.05,5.76],[2.7,1.05,6.37]]),
  label:on=>on?'Wake the computer':'Sleep the computer',apply:t=>{M.screen.emissiveIntensity=.95*(1-t);}});
drapes(curtainsBed,.4,2.46,[[.52,1.3,6.66],[1.45,1.4,6.68],[2.34,1.3,6.68]]);
drapes(curtainsLiving,3.1,5.9,[[3.26,1.3,6.63],[4.5,1.4,6.63],[5.74,1.3,6.63]]);
faucet([4.56,1.1,1.7],water(4.56,1.1,1.755,.91),()=>gLong.visible);
faucet([.635,1.02,2.22],water(.635,1.06,2.19,.9),()=>true);
kettleAt(5.75,.9,.28);
thing('once',{at:()=>points([[1.4,.82,.14],[1.4,.45,.45]]),when:()=>gRound.visible||gNeo.visible,label:()=>'Flush',run:()=>SOUND.flush()});
seatAt('sofa','Sit on the sofa',[[3.6,.55,4.35],[3.6,.55,4.95],[3.6,.55,5.45]],{x:3.55,y:1.08,z:4.85,yaw:Math.PI/2,pit:-.06},null,'sofa');
seatAt('bed','Lie on the bed',[[1.7,.62,3.37],[1.05,.64,3.37],[1.7,.62,3.95]],{x:.42,y:.98,z:3.37,yaw:Math.PI/2,pit:.12},null,'bed');
seatAt(null,'Sit at the desk',[[1.8,.75,6.05],[1.95,1.1,6.05]],{x:1.82,y:1.18,z:6.05,yaw:Math.PI/2,pit:-.16},()=>deskChair.visible,'deskChair');
seatAt(null,'Sit at the bar',[[4.3,.65,2.28],[4.85,.65,2.28],[5.4,.65,2.28]],{x:4.85,y:1.2,z:2.32,yaw:Math.PI,pit:-.25},()=>gLong.visible);
  }
};
  }
};
