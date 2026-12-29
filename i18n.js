/* The interface's words in other languages. English is the source: each table maps the English text to its translation,
   and anything missing stays in English. A flat adds its own words, room names, tour and panel under i18n.<lang> in its file,
   and the page only switches language for a flat that has them. {room} is filled in by the viewer from the flat's room names;
   in Mongolian those are in the genitive and capitalised (Коридорын), because they open the light-switch prompt. {n} is a number
   and {name} a name the visitor gave; a Mongolian noun stays singular after a number.
   One term for one thing: a layout or design is тохижилт (and to redesign тохижуулах), a saved version хувилбар, a piece of
   furniture or art эд зүйл, the 3D model 3D загвар, the floor plan план зураг, the page's buttons as a whole удирдлага. */
window.I18N={
  mn:{
    name:'Монгол',
    // numbers stay as they are; only the unit changes script
    fix:s=>s.replace(/m²/g,'м²'),
    words:{
      'm':'м','cm':'см',
      // the tape measure
      'Measure':'Хэмжих','Stop measuring':'Хэмжихээ болих','Clear':'Арилгах',
      'Click the first point':'Эхний цэг дээр дарна уу','Tap the first point':'Эхний цэг дээр дарна уу',
      'Click the second point':'Хоёр дахь цэг дээр дарна уу','Tap the second point':'Хоёр дахь цэг дээр дарна уу',
      '{a} across, {u} up':'Хэвтээ зай {a}, өндрийн зөрүү {u}','Drag an end to move it':'Цэгийг чирж зөөж болно',
      'Choose a wall, the floor or a piece of furniture':'Хана, шал эсвэл тавилга дээр дарна уу',
      'Sizes are estimates. Measure on site before buying furniture.':'Хэмжээ ойролцоо. Тавилга авахаасаа өмнө газар дээр нь хэмжээрэй.',
      'M, then click two points':'M, дараа нь хоёр цэг дээр дарах','The ruler, then tap two points':'Шугам, дараа нь хоёр цэг дээр дарах',
      // the front page; the names of the rooms are here for it too
      'bair: walk through flats in 3D':'bair: байраар 3D-ээр алхаарай',
      'Walk through the flat before you buy it':'Байраа авахаасаа өмнө дотуур нь алхаж үзээрэй',
      'Flats in Buyant-Od, Ulaanbaatar. Go from room to room in 3D, open the doors and change the furniture. It opens in the browser, on a phone too.':'Буянт-Од дахь байрнуудын өрөө бүрээр 3D-ээр алхаж, хаалгыг нь онгойлгож, тавилгыг нь сольж үзээрэй. Хөтөч дээр шууд нээгдэнэ, утсаар ч болно.',
      'The tour of this flat is in English.':'Энэ байрны 3D аялал англи хэлээр.',
      'Sizes are estimated from the developer’s drawings, so measure on site before buying furniture.':'Хэмжээг барилгын компанийн зургаас ойролцоогоор тооцсон тул тавилга авахаасаа өмнө газар дээр нь хэмжээрэй.',
      'Living room':'Зочны өрөө','Kitchen':'Гал тогоо','Bedroom':'Унтлагын өрөө','Second bedroom':'Унтлагын өрөө 2',
      'Bathroom':'Угаалгын өрөө','Hall':'Коридор','Balcony':'Тагт',
      'All flats':'Бүх байр',
      // the page
      '3D view of the flat':'Байрны 3D харагдац',
      'This 3D view needs WebGL, which this browser has turned off.':'3D харагдацад WebGL хэрэгтэй боловч энэ хөтөч дээр унтраалттай байна.',
      'The 3D library could not be loaded. Check your connection and reload the page.':'3D харагдацыг ачаалж чадсангүй. Интернэт холболтоо шалгаад хуудсаа дахин ачаална уу.',
      'Drag to look round. Tap the floor to walk.':'Чирж эргэн тойрноо харна. Шалан дээр дарж алхана.',
      'Click the view, then move the mouse to look round. W A S D walks, Esc frees the mouse.':'Дэлгэц дээр дараад хулганаа хөдөлгөж эргэн тойрноо харна. W A S D товчоор алхаж, Esc товчоор хулганаа чөлөөлнө.',
      'Opening the flat':'Байрыг нээж байна',
      // the loading screen
      'Downloading the flat':'Байрыг ачаалж байна','Building the rooms':'Өрөөнүүдийг бүтээж байна','Bringing in the furniture':'Тавилгыг байрлуулж байна','Almost ready':'Бараг бэлэн боллоо',
      'The connection is slow, so this takes longer than usual.':'Интернэт удаан байгаа тул ердийнхөөс удаж байна.','Nothing is arriving. Check your connection.':'Файл ирэхгүй байна. Интернэт холболтоо шалгана уу.',
      'The flat could not be opened':'Байрыг нээж чадсангүй','Part of it did not arrive. Check your connection and try again.':'Зарим файл ирсэнгүй. Интернэт холболтоо шалгаад дахин оролдоно уу.',
      'Something went wrong while it was being built. Try again.':'Байрыг бэлдэх явцад алдаа гарлаа. Дахин оролдоно уу.','Try again':'Дахин оролдох',
      // rooms and ways to look
      'Rooms':'Өрөөнүүд','Room':'Өрөө','All rooms':'Бүх өрөө','Go to a room':'Өрөө рүү очих','Walk there':'Алхаж очих','Step inside':'Дотогш орох',
      'View':'Харах байдал','First person':'Өөрийн нүдээр','Third person':'Ар талаас','Floor plan':'План зураг','Tour':'Аялал',
      'Open the floor plan':'План зургийг нээх','3D plan':'3D план','Flat plan':'2D план',
      'View controls':'Харагдацын удирдлага','Zoom in':'Ойртуулах','Zoom out':'Холдуулах','Reset the view':'Харагдацыг сэргээх',
      'Pause':'Түр зогсоох','Play':'Үргэлжлүүлэх',
      // time of day
      'Time of day':'Цаг сонгох','Golden hour':'Орой',
      'Night':'Шөнө','Sunrise':'Нар мандах','Morning':'Өглөө','Midday':'Үд','Afternoon':'Үдээс хойш','Sunset':'Нар жаргах','Dusk':'Бүрэнхий',
      'Sound':'Дуу',
      // the menu, and what it says when done
      'More':'Бусад','Close':'Хаах','About this flat':'Энэ байрны тухай','Total':'Нийт',
      'Hide controls':'Удирдлагыг нуух','Show controls':'Удирдлагыг харуулах','Press H to bring the controls back':'Удирдлагыг буцааж гаргах бол H товчийг дарна уу',
      'Full screen':'Бүтэн дэлгэц','Leave full screen':'Бүтэн дэлгэцээс гарах',
      'Copy a link to this design':'Холбоос хуулах','Copy this link':'Энэ холбоосыг хуулж авна уу',
      'Link copied. It opens this design in any browser.':'Холбоосыг хууллаа. Ямар ч хөтчөөр нээхэд энэ тохижилт гарч ирнэ.',
      'Link copied. Your own pictures stay on this computer and are left out.':'Холбоосыг хууллаа. Таны оруулсан зураг зөвхөн энэ компьютерт үлдэх тул холбоосоор дамжихгүй.',
      'That link is not complete. Ask for it again.':'Холбоос дутуу байна. Дахин илгээхийг хүснэ үү.',
      'A link needs the page’s web address. Use “Export this layout” to send the design as a file.':'Холбоос үүсгэхийн тулд хуудсыг вэб хаягаар нь нээнэ. Файлаар илгээх бол «Тохижилтыг татах» товчийг дарна уу.',
      'Before the link':'Холбоос нээхийн өмнөх',
      'This browser has no room left, so changes are not kept. Export the layout to keep it.':'Хөтчийн санах ой дүүрсэн тул өөрчлөлт хадгалагдахгүй байна. Алдахгүйн тулд тохижилтоо татаж авна уу.',
      '{n} pieces in that link were not recognised and were left out.':'Холбоос дахь {n} эд зүйл танигдаагүй тул орхилоо.',
      'Save a photo':'Фото зураг хадгалах','Photo saved':'Фото зургийг хадгаллаа',
      'Download the tour for a buyer':'Аяллыг файлаар татах','Packing the tour into one file':'Аяллыг нэг файл болгож байна',
      'Tour saved. It is one file that opens in any browser.':'Аяллыг хадгаллаа. Энэ нэг файлыг ямар ч хөтчөөр нээж үзнэ.',
      'Open the page from its web address to download the tour.':'Аяллыг татахын тулд хуудсыг вэб хаягаар нь нээнэ үү.',
      'The tour could not be packed. Check your connection and try again.':'Аяллын файлыг бэлтгэж чадсангүй. Интернэт холболтоо шалгаад дахин оролдоно уу.',
      'Download the 3D model':'3D загварыг татах','Building the 3D model':'3D загварыг бэлтгэж байна','3D model saved':'3D загварыг хадгаллаа',
      'The 3D model could not be made. Check your connection and try again.':'3D загварыг бэлтгэж чадсангүй. Интернэт холболтоо шалгаад дахин оролдоно уу.',
      'Export this layout':'Тохижилтыг татах','Layout saved as a file':'Тохижилтыг файлаар хадгаллаа',
      'Open a layout':'Файлаас тохижилт нээх','Layout opened':'Тохижилтыг нээлээ',
      'Layout opened. {n} pieces were not recognised and were left out.':'Тохижилтыг нээлээ. Танигдаагүй {n} эд зүйлийг орхилоо.',
      'That file is not a layout from here.':'Энэ файлд эндээс хадгалсан тохижилт алга.',
      'That layout belongs to the other flat. Open that flat first.':'Энэ нь нөгөө байрны тохижилт байна. Эхлээд тэр байрыг нээнэ үү.',
      'Reset this layout':'Өөрчлөлтийг цуцлах','The layout is back as it was. Undo brings your changes back.':'Өөрчлөлтийг цуцаллаа. «Буцаах» товчоор сэргээж болно.',
      // looks, colours, comparing, saved versions
      'Layouts':'Бэлэн тохижилт','Original':'Үндсэн','Minimalist':'Минимал','Maximalist':'Максимал','Mid-century':'Ретро','Live & work':'Гэр оффис',
      'Changed by you':'Та өөрчилсөн','Current design':'Одоогийнх',
      'Compare layouts':'Тохижилт харьцуулах','Left side':'Зүүн тал','Right side':'Баруун тал','Done':'Болсон','Drawing both layouts':'Хоёр тохижилтыг бэлтгэж байна',
      'Saved versions':'Хадгалсан хувилбарууд','Save version':'Хувилбар хадгалах','Name':'Нэр','Open':'Нээх','Delete?':'Устгах уу?',
      'Saved as “{name}”. Find it under Saved versions.':'«{name}» нэрээр хадгаллаа. «Хадгалсан хувилбарууд» хэсгээс нээнэ.',
      'Nothing saved yet. “Save version” in Redesign keeps the design as it is, in this browser.':'Хадгалсан хувилбар алга. «Тохижуулах» хэсгийн «Хувилбар хадгалах» товч одоогийн тохижилтыг энэ хөтөч дээр хадгална.',
      'This browser has no room left to save. Delete an older version first.':'Хөтчийн санах ой дүүрсэн байна. Эхлээд хуучин хувилбараасаа устгана уу.',
      'Colour palette':'Өнгөний хослол','Palette':'Өнгөний хослол','From the palette':'Хослолоос авах','Wall paint':'Ханын будаг','Any colour':'Дурын өнгө',
      'Black & white':'Хар цагаан','Birch':'Хус','Felt':'Эсгий','Juniper':'Арц','Steppe':'Тал нутаг','Khövsgöl':'Хөвсгөл','Gobi':'Говь',
      'Chalk':'Шохой','Oat':'Овъёос','Clay':'Шавар','Sage':'Агь','Lake':'Нуур','Pewter':'Тугалга','Slate':'Занар',
      'Ivory':'Сүүн цагаан','Sand':'Элс','Rose':'Сарнай','Cinnamon':'Улаан хүрэн','Forest':'Ой','Charcoal':'Нүүрс',
      // the redesign drawer
      'Redesign':'Тохижуулах','In room':'Өрөөнд','Furniture':'Тавилга','Art':'Зураг','Colours':'Өнгө','Colour':'Өнгө',
      'Back':'Буцах','Undo':'Буцаах','Redo':'Дахин хийх','Go there':'Тийш очих','Restyle this room':'Өрөөний тохижилтыг солих',
      'Nothing here yet. Add furniture or art, or restyle the room.':'Энэ өрөө хоосон байна. Тавилга, зураг нэмээрэй, эсвэл өрөөний тохижилтыг солиорой.',
      'Clear the room':'Өрөөг хоослох','{n} pieces taken away. Undo brings them back.':'{n} эд зүйлийг хаслаа. «Буцаах» товчоор сэргээж болно.',
      'Kinds of furniture':'Тавилгын төрөл','Your picture':'Өөрийн зураг','On the walls':'Хананд өлгөсөн','Remove all':'Бүгдийг хасах','Add art':'Зураг нэмэх',
      'The picture is on the wall, but this browser has no room to keep it for next time.':'Зургийг хананд өлгөлөө. Гэхдээ хөтчийн санах ой дүүрсэн тул дараагийн удаа харагдахгүй.',
      'That picture could not be opened.':'Энэ зургийг нээж чадсангүй.',
      'No free spot, so it stands in the way. Drag it where you want it.':'Сул зай олдсонгүй тул түр энд тавилаа. Хүссэн газраа чирж байрлуулна уу.',
      // one piece
      'Edit piece':'Засах','Change':'Өөрчлөх','Sit':'Суух','Lie down':'Хэвтэх','Duplicate':'Хувилах','Remove':'Хасах','Version':'Хувилбар',
      'This one is fixed to the wall. It can be repainted or taken away.':'Энэ нь хананд бэхлээтэй. Өнгийг нь сольж эсвэл хасаж болно.',
      'Position':'Байрлал','See it in the room':'Өрөөнд нь харах','Move on the plan':'План дээр зөөх',
      'Turn left':'Зүүн тийш эргүүлэх','Turn right':'Баруун тийш эргүүлэх','Turn 90°':'90°-аар',
      'Move left':'Зүүн тийш зөөх','Move right':'Баруун тийш зөөх','Move up':'Дээш зөөх','Move down':'Доош зөөх','Move away':'Цааш зөөх','Move closer':'Нааш зөөх',
      'Size':'Хэмжээ','Swap for':'Оронд нь тавих',
      // kinds of pieces
      'Sofas':'Буйдан','Chairs':'Сандал','Coffee tables':'Журналын ширээ','Dining':'Хоолны ширээ','Beds':'Ор','Bedside':'Орны шүүгээ','Storage':'Шүүгээ, тавиур',
      'Desks':'Бичгийн ширээ','TV':'Зурагт','Lighting':'Гэрэлтүүлэг','Greenery':'Ургамал','Rugs':'Хивс','Mirrors':'Толь',
      // sofas and chairs
      'Linen sofa':'Маалинган буйдан','Corner sofa':'Булангийн буйдан','Velvet sofa':'Хилэн буйдан','Wood-frame sofa':'Модон хүрээтэй буйдан',
      'Curved two-seater':'Хоёр хүний нуман буйдан','Daybed':'Тахт',
      'Slim armchair':'Нарийхан буйдан сандал','Barrel chair':'Бөөрөнхий буйдан сандал','Wood armchair':'Модон буйдан сандал','Hanging pod chair':'Дүүжин сандал',
      'Bean bag':'Уутан сандал','Knitted pouf':'Сүлжмэл пуфик','Upholstered bench':'Зөөлөн вандан сандал',
      // tables
      'Marble drum table':'Дугуй гантиг ширээ','Oval coffee table':'Журналын зууван ширээ','Nesting tables':'Журналын хос ширээ','Oak coffee table':'Журналын царсан ширээ',
      'Side table':'Хажуугийн жижиг ширээ','Round table for four':'Дөрвөн хүний дугуй ширээ','Oak table for six':'Зургаан хүний царсан ширээ',
      'Timber table for four':'Дөрвөн хүний модон ширээ','Table for two':'Хоёр хүний ширээ',
      'Work desk':'Ажлын ширээ','Writing desk':'Бичгийн жижиг ширээ','Standing desk':'Зогсож ажиллах ширээ',
      // beds, nightstands, storage, TVs
      'Upholstered bed':'Зөөлөн бүрээстэй ор','Channel bed':'Ховилтой түшлэгтэй ор','Timber bed':'Модон ор','Low platform bed':'Намхан ор',
      'Round nightstand':'Орны дугуй шүүгээ','Timber nightstand':'Орны модон шүүгээ','Open nightstand':'Орны задгай шүүгээ',
      'Chest of drawers':'Шургуулгатай шүүгээ','Cane sideboard':'Сүлжмэл хаалгатай шүүгээ','Bookcase':'Номын тавиур','Ladder shelf':'Шатан тавиур',
      'Hall console':'Коридорын консол ширээ','Painted chest':'Хээтэй авдар','Woven basket':'Сүлжмэл сагс',
      'TV on a low unit':'Намхан шүүгээтэй зурагт','TV on a rolling stand':'Дугуйт суурьтай зурагт','Wall TV and shelf':'Ханын зурагт, тавиур',
      // plants, lamps, mirrors
      'Monstera':'Монстера','Fiddle-leaf fig':'Фикус лирата','Snake plant':'Сансевиериа','Olive tree':'Оливын мод','Plant on a stand':'Суурьтай ургамал',
      'Table plant':'Ширээний ургамал','Floor vase':'Шалны ваар',
      'Arc lamp':'Нуман босоо гэрэл','Globe lamp':'Бөмбөлөг босоо гэрэл','Tripod lamp':'Гурван хөлт гэрэл','Paper lantern':'Цаасан дэнлүү','Reading lamp':'Уншлагын гэрэл',
      'Paper pendant':'Цаасан дүүжин гэрэл','Dome pendant':'Бөмбөгөр дүүжин гэрэл',
      'Round mirror':'Дугуй толь','Tall rounded mirror':'Зууван өндөр толь','Arched floor mirror':'Нуман том толь',
      // rugs and art
      'Storm rug':'Шуурган хээтэй хивс','Kilim rug':'Килим хивс','Arc rug':'Нуман хээтэй хивс','Ulzii felt rug':'Өлзий хээтэй ширдэг',
      'Bordered wool rug':'Хөвөөтэй ноосон хивс','Striped rug':'Судалтай хивс','Round jute rug':'Дугуй сүлжмэл хивс','Hall runner':'Коридорын урт хивс',
      'Night camp':'Шөнийн хот айл','Running horse':'Давхиж яваа морь','Arches':'Нуман хаалга','Cut paper':'Цаасан эвлүүлэг','Flowers':'Цэцэгс','Line drawing':'Зураасан зураг',
      'Horizon':'Тэнгэрийн хаяа','Colour blocks':'Өнгөт дөрвөлжин','Gallery wall':'Жаазтай зургууд',
      // how to use it: the action on the left, the key or gesture on the right
      'Controls':'Удирдлага',
      'Walk':'Алхах','Move':'Алхах','Walk faster':'Хурдан алхах','Look round':'Эргэн тойрноо харах','Zoom':'Ойртуулах, холдуулах','Use a door, tap or light':'Хаалга, цорго, гэрэл ашиглах',
      'First or third person':'Өөрийн нүдээр эсвэл ар талаас','Change a piece':'Эд зүйл өөрчлөх','Choose a piece, then move it':'Эд зүйл сонгож зөөх',
      'Move or turn the chosen piece':'Сонгосон эд зүйлийг зөөх, эргүүлэх','Remove the chosen piece':'Сонгосон эд зүйлийг хасах','Undo, redo':'Буцаах, дахин хийх','Go back':'Буцах',
      'W A S D, or click the floor':'W A S D эсвэл шалан дээр дарах','Left stick, or tap the floor':'Жойстик эсвэл шал дарах',
      'Click, then move the mouse':'Дараад хулганаа хөдөлгөх','Free the mouse':'Хулганаа чөлөөлөх','Look round while redesigning':'Тохижуулж байхдаа эргэн тойрноо харах',
      'Drag':'Чирэх','Drag, or ← →':'Чирэх эсвэл ← →','Pinch':'Хоёр хуруугаар чимхэх','Wheel, or + −':'Хулганы дугуй эсвэл + −',
      'Tap it':'Дээр нь дарах','Click, then drag':'Дарж сонгоод чирэх','The button that appears':'Гарч ирэх товч',
      // things to try, and the prompts for them
      'Things to try':'Туршиж үзэх зүйлс',
      'Close a door':'Хаалга хаах','Flip a light switch':'Гэрлийн унтраалга дарах','Turn off a screen':'Дэлгэц унтраах','Draw the curtains':'Хөшиг татах',
      'Run a tap':'Цорго нээх','Boil the kettle':'Ус буцалгах','Sit on the sofa':'Буйдан дээр суух','Lie on the bed':'Орон дээр хэвтэх',
      'You have tried everything. Welcome home!':'Бүгдийг туршиж үзлээ. Гэртээ тавтай морил!',
      'The kettle has boiled':'Ус буцаллаа',
      'Step out of the doorway first':'Эхлээд хаалганы үүднээс холдоорой',
      'Open the door':'Хаалга онгойлгох','Close the door':'Хаалга хаах',
      'Open the curtains':'Хөшиг нээх',
      'Turn on the tap':'Цорго нээх','Turn off the tap':'Цорго хаах',
      'Turn on the TV':'Зурагт асаах','Turn off the TV':'Зурагт унтраах',
      'Sit at the table':'Ширээнд суух','Sit at the desk':'Бичгийн ширээнд суух','Sit down':'Суух','Stand up':'Босох',
      'Turn on the {room} light':'{room} гэрэл асаах','Turn off the {room} light':'{room} гэрэл унтраах'
    }
  }
};
// the language of a first visit: Mongolian in Mongolia and in a browser set to Mongolian, English anywhere else
window.FIRST_LANG=(function(){try{return (navigator.languages||[]).some(l=>/^mn\b/i.test(l))||/^Asia\/(Ulaanbaatar|Ulan_Bator|Hovd|Choibalsan)$/.test(Intl.DateTimeFormat().resolvedOptions().timeZone)?'mn':'en';}catch(e){return'en';}})();
