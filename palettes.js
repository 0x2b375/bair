/* The colours of the home. A palette sets the walls and every role a piece of furniture can ask for (see pieces/kit.js):
     main    the big upholstery: sofas, beds, dining chairs      soft    light textiles: throws, bedding, rugs' ground
     accent  the first strong colour: cushions, an armchair       accent2 the second one
     dark    the darkest tone: a dark cushion, a frame            wood    the usual timber    wood2  the darker timber
     metal   legs, lamps and handles
   The floor is not here: the oak laminate is what the developer lays, so it stays the same under every palette.
   `sw` is the strip of six colours shown on the palette's button. `led` tints the light strips in unit C. */
window.PALETTES=[
  {key:'mono',name:'Black & white',wall:'#f4f3f0',main:'#d6d5d2',soft:'#efeeeb',accent:'#26272b',accent2:'#8b8d92',dark:'#16171a',wood:'#26272b',wood2:'#141518',metal:'#9a9da3',led:'#ffffff'},
  {key:'birch',name:'Birch',wall:'#f3f3ef',main:'#7f97b0',soft:'#efe9dc',accent:'#dca32f',accent2:'#b3c3cd',dark:'#34404c',wood:'#d8bc92',wood2:'#a98c68',metal:'#b9bec6',led:'#cfe9ff'},
  {key:'felt',name:'Felt',wall:'#efe8db',main:'#b9ae9a',soft:'#e8dfcf',accent:'#73886a',accent2:'#c08f62',dark:'#4a3b30',wood:'#b98b5e',wood2:'#6a4c36',metal:'#b59a63',led:'#ffd08a'},
  {key:'juniper',name:'Juniper',wall:'#eadfc8',main:'#125c4f',soft:'#f0e3c8',accent:'#b02a3c',accent2:'#e3a525',dark:'#1f3347',wood:'#5a3322',wood2:'#3a2018',metal:'#c39a4a',led:'#ffd08a'},
  {key:'steppe',name:'Steppe',wall:'#ece2cf',main:'#c4572a',soft:'#e9dcc0',accent:'#55683a',accent2:'#dd9c2c',dark:'#2f2a26',wood:'#8a5230',wood2:'#4f2d1b',metal:'#b98f45',led:'#ffd08a'},
  {key:'khovsgol',name:'Khövsgöl',wall:'#e9efee',main:'#3f6a8c',soft:'#d9d3be',accent:'#dd8460',accent2:'#7aa393',dark:'#1c3345',wood:'#c29a6b',wood2:'#6d4c34',metal:'#b7bcc2',led:'#cfe9ff'},
  {key:'gobi',name:'Gobi',wall:'#f0dccb',main:'#c06a4e',soft:'#f1dfb9',accent:'#6f6191',accent2:'#e48b52',dark:'#5e2b2e',wood:'#a66a42',wood2:'#5b3422',metal:'#c0985a',led:'#ffd08a'},
  {key:'night',name:'Night',wall:'#5a5e69',main:'#3a3e49',soft:'#6a6f7d',accent:'#8a5cf6',accent2:'#c9528f',dark:'#1b1c22',wood:'#5a4031',wood2:'#2b2321',metal:'#7b808c',led:'#a06bff'}
];
window.PALETTES.forEach(p=>{p.sw=[p.wall,p.main,p.soft,p.accent,p.accent2,p.dark];});
/* wall paint on its own, over whatever palette is in use */
window.PAINTS=[['Chalk','#f6f5f1'],['Oat','#e6dcc9'],['Clay','#d6ab93'],['Sage','#b9c4a6'],['Lake','#97adb0'],['Pewter','#8f938f'],['Slate','#454b58']];
/* colours a single piece can take */
window.TINTS=[['Ivory','#f2ebdd'],['Sand','#d3b592'],['Rose','#c48a82'],['Cinnamon','#a3482c'],['Lake','#34587a'],['Forest','#24564a'],['Charcoal','#37383b']];
