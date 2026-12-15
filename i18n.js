/* The shared viewer's words in other languages. English is the source: each table maps the English text to its translation,
   and anything missing stays in English. A flat adds its own words, room names, tour and panel under i18n.<lang> in its file,
   and the viewer only switches language for a flat that has them. {room} is filled in by the viewer from the flat's room names;
   in Mongolian those are in the genitive and capitalised (Коридорын), because they open the light-switch prompt. */
window.I18N={
  mn:{
    name:'Монгол',
    // numbers stay as they are; only the unit changes script
    fix:s=>s.replace(/m²/g,'м²'),
    words:{
      // the page
      'Drag to rotate · scroll or pinch to zoom · right-drag or two fingers to move':'Чирж эргүүлнэ · гүйлгэж эсвэл чимхэж томруулна · баруун товчоор эсвэл хоёр хуруугаар чирж зөөнө',
      'This 3D view needs WebGL, which this browser has turned off.':'Энэ 3D харагдацад WebGL хэрэгтэй, гэтэл энэ хөтөч үүнийг унтраасан байна.',
      'The 3D library could not be loaded. Check your connection and reload the page.':'3D харагдацыг ачаалж чадсангүй. Интернэт холболтоо шалгаад хуудсаа дахин ачаална уу.',
      'Dollhouse':'3D загвар',
      'Walk inside':'Дотор нь алхах',
      'Start tour':'Аялал эхлүүлэх',
      'Stop tour':'Аялал зогсоох',
      'Sound on':'Дуутай',
      'Sound off':'Дуугүй',
      'Realistic lighting':'Бодит гэрэлтүүлэг',
      'Basic lighting':'Энгийн гэрэлтүүлэг',
      'Time of day':'Өдрийн цаг',
      'Pause':'Түр зогсоох',
      'Play':'Үргэлжлүүлэх',
      'Things to try':'Туршиж үзэх зүйлс',
      'Start the guided tour':'Хөтөчтэй аялал эхлүүлэх',
      'Walk around yourself':'Өөрөө алхаж үзэх',
      'Dollhouse view':'3D загвараар харах',
      'Language':'Хэл',
      // the controls redesign: the tour's short name as a mode, the rooms' total, and the button that folds the panel away
      'Tour':'Аялал','Total':'Нийт','Hide panel':'Самбар нуух',
      // time of day
      'Night':'Шөнө','Sunrise':'Нар мандах','Morning':'Өглөө','Midday':'Үд','Afternoon':'Үдээс хойш','Sunset':'Нар жаргах','Dusk':'Бүрэнхий',
      // walking
      'Click or drag to look · W A S D move · E use · Shift run · Esc frees the mouse':'Дарж эсвэл чирж харна · W A S D алхана · E ашиглана · Shift гүйнэ · Esc хулганыг чөлөөлнө',
      'Left stick to move · drag to look · tap the button to use':'Зүүн жойстикоор алхана · чирж харна · товчийг дарж ашиглана',
      'Close a door':'Хаалга хаах','Flip a light switch':'Гэрлийн унтраалга дарах','Turn off a screen':'Дэлгэц унтраах','Draw the curtains':'Хөшиг татах',
      'Run a tap':'Цорго нээх','Boil the kettle':'Ус буцалгах','Sit on the sofa':'Буйдан дээр суух','Lie on the bed':'Орон дээр хэвтэх',
      'You have tried everything. Welcome home!':'Бүгдийг туршиж үзлээ. Гэртээ тавтай морил!',
      'The kettle has boiled':'Ус буцаллаа',
      'Step out of the doorway first':'Эхлээд хаалганы үүднээс холдоорой',
      'Open the door':'Хаалга онгойлгох','Close the door':'Хаалга хаах',
      'Open the curtains':'Хөшиг нээх',
      'Turn on the tap':'Цорго нээх','Turn off the tap':'Цорго хаах',
      'Stand up':'Босох',
      'Turn on the {room} light':'{room} гэрэл асаах','Turn off the {room} light':'{room} гэрэл унтраах'
    }
  }
};
