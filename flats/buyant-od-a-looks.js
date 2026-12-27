/* The five designs of Buyant-Od unit A. The format is explained in design.js; the pieces are in pieces/*.js.
   Doors swing over x 5.59-6.55, z 5.16-6.04 (bedroom) and x 5.60-6.53, z 3.86-4.73 (second bedroom): both stay clear in every design. */
window.FLATS.a.looks=[
  // as the developer drew it: sofa opposite the TV, a table for six, a double bed in each bedroom; greys, black and pale oak
  {key:'original',name:'Original',palette:'mono',paint:'#d9dce0',items:[
    // living room
    ['rugPlain',4.8,7.5,90],['sofaLinen',3.77,7.5,90,{color:'#969aa1'}],['coffeeBlock',5.0,7.5,90,{color:'#d2bb98'}],['tvLow',6.2,7.5,270,{color:'#d2bb98'}],['plantStand',6.14,8.76,0],
    ['lampSlim',3.52,8.86,90],['artHorse',3.262,8.38,90,{y:1.62,s:1.1}],
    // kitchen
    ['diningOak',1.86,6.56,90],['pendantDome',1.86,6.56,0],
    // hall
    ['console',3.42,4.74,90,{color:'#d2bb98'}],['mirrorRound',3.262,4.74,90,{y:1.72}],['rugRunner',4.0,3.95,0,{s:.9}],['artLine',5.608,3.42,270,{y:1.5}],
    // bedroom
    ['rugPlain',7.75,7.54,90],['bedLinen',8.24,7.54,270],['sideWood',9.12,8.7,270,{color:'#d2bb98'}],['sideWood',9.12,6.38,270,{color:'#d2bb98'}],['artSet',9.318,7.54,270,{y:1.8}],
    ['dresser',8.25,5.23,0],['mirrorRound',8.25,5.002,0,{y:1.75}],['plantSnake',6.72,8.78,0],['artGrid',6.512,7.55,90,{y:1.55}],
    // second bedroom
    ['rugPlain',8.0,3.5,0],['bedWood',8.02,3.93,180,{s:.9}],['sideCube',7.02,4.725,180,{s:.9,color:'#d2bb98'}],['sideCube',9.02,4.725,180,{s:.9,color:'#d2bb98'}],['artHorizon',8.02,4.898,180,{y:1.5}],
    ['dresser',6.51,2.5,0,{s:.93}],['artCut',6.51,2.292,0,{y:1.65}],['artArch',8.3,2.292,0,{y:1.55}],
    // bathroom and balcony
    ['basket',4.89,.32,0,{s:.8}],['chairPod',.85,8.83,90],['plantOlive',2.35,8.85,0]
  ]},
  {key:'minimalist',name:'Minimalist',palette:'felt',paint:'#f6f5f1',items:[
    ['rugPlain',5.0,7.3,90],['sofaCorner',4.08,7.52,90,{color:'#dcd3c3'}],['coffeeDrum',5.12,7.02,0],['tvWall',6.408,7.45,270],['plantOlive',6.0,8.68,0],['artLine',3.262,8.45,90,{y:1.6,s:1.3}],
    ['diningRound',1.85,6.6,0,{s:.92}],['pendantPaper',1.85,6.6,0],
    ['bench',3.5,4.74,90,{s:.95}],['mirrorPill',3.262,4.74,90,{y:1.5}],
    ['bedLow',8.24,7.54,270],['lampPaper',9.06,8.8,0],['sideRound',9.08,6.33,270],['artHorizon',9.318,7.54,270,{y:1.4}],['dresser',8.25,5.23,0],['artArch',6.512,7.55,90,{y:1.55,s:1.3}],
    ['daybed',7.85,4.47,180],['rugRound',7.6,3.5,0],['artArch',7.85,4.898,180,{y:1.5}],['plantSnake',7.25,2.47,0],['console',6.5,2.46,0],
    ['chairShell',8.45,3.05,300,{color:'#d8cdb9'}],['lampSlim',9.05,2.55,270],['vaseFloor',4.88,.3,0],['chairSlim',.9,8.84,60],['plantStand',2.45,8.95,0]
  ]},
  {key:'maximalist',name:'Maximalist',palette:'juniper',paint:'#e8cfc2',items:[
    ['rugKilim',4.85,7.35,90],['sofaVelvet',3.76,7.3,90],['coffeeDrum',5.0,7.2,0],['chairShell',5.2,8.45,195,{color:'#d99a2b'}],['tvWall',6.408,7.05,270],['ladder',6.19,8.3,270],
    ['plantFig',3.7,8.7,0],['artBloom',3.262,8.25,90,{y:1.7}],['lampGlobe',4.4,8.68,0],['artGers',2.965,7.928,180,{y:1.62,s:.85}],
    ['rugStripe',1.86,6.56,90],['diningOak',1.86,6.56,90],['pendantDome',1.86,6.56,0],
    ['chest',3.52,4.74,90],['mirrorArch',3.262,4.74,90,{y:1.6}],['rugRunner',4.0,3.95,0,{s:.9}],['artSteppe',5.608,3.42,270,{y:1.5}],
    ['rugArcs',7.75,7.54,90],['bedChannel',8.24,7.54,270],['sideRound',9.09,8.72,270],['sideRound',9.09,6.36,270],['artSet',9.318,7.54,270,{y:1.95}],['artLine',6.512,7.2,90,{y:1.6}],['artHorse',6.512,7.9,90,{y:1.6}],['dresser',8.25,5.23,0],['mirrorRound',8.25,5.002,0,{y:1.75}],
    ['rugFelt',7.95,3.5,0],['bedLinen',8.02,3.93,180,{s:.9,color:'#d99a2b'}],['sideRound',7.03,4.68,180,{s:.85}],['sideCube',9.02,4.725,180,{s:.9}],['artLake',8.02,4.898,180,{y:1.6}],['bookcase',6.35,2.46,0],
    ['artCut',7.65,2.292,0,{y:1.6}],['artArch',8.3,2.292,0,{y:1.6}],['artGrid',8.9,2.292,0,{y:1.6,s:.75}],['artHorizon',5.722,3.21,90,{y:1.6,s:.74}],
    ['basket',4.89,.32,0,{s:.8}],['chairPod',.85,8.83,90],['plantMonstera',2.35,8.85,0],['rugRunner',1.4,8.85,90]
  ]},
  {key:'midcentury',name:'Mid-century',palette:'steppe',items:[
    ['rugArcs',4.6,7.4,0],['sofaWood',4.6,8.4,180,{color:'#b0603a'}],['coffeeOval',4.6,7.45,0],['chairWood',3.78,6.75,40],['chairWood',4.82,6.55,350],['sideboard',6.2,7.6,270],['artHorizon',6.408,7.6,270,{y:1.7}],['artGrid',3.262,8.42,90,{y:1.65}],
    ['diningWish',1.85,6.6,90],['pendantDome',1.85,6.6,0],
    ['console',3.42,4.74,90],['mirrorRound',3.262,4.74,90,{y:1.75}],
    ['rugStripe',7.75,7.54,90,{color:'#b0603a'}],['bedWood',8.24,7.54,270,{color:'#b0603a'}],['sideWood',9.12,8.7,270],['sideWood',9.12,6.38,270],['artSteppe',9.318,7.1,270,{y:1.62,s:1.3}],['artCut',9.318,7.98,270,{y:1.62,s:1.3}],['dresser',8.25,5.23,0],
    ['rugRound',7.75,3.3,0],['bedWood',8.02,3.93,180,{s:.9,color:'#6d7a4c'}],['sideCube',7.02,4.725,180,{s:.9}],['sideCube',9.02,4.725,180,{s:.9}],['artLake',8.02,4.898,180,{y:1.5,s:1.3}],['bookcase',6.4,2.45,0],
    ['plantSnake',4.89,.3,0],['chairWood',.8,8.84,60],['sideTable',1.58,9.1,0],['plantSnake',2.45,8.9,0]
  ]},
  {key:'livework',name:'Live & work',palette:'khovsgol',items:[
    ['rugStorm',4.8,6.95,90],['sofaTwo',3.75,7.0,90],['deskStand',4.75,8.3,180],['tvWall',6.408,7.1,270],['plantFig',6.0,8.7,0],['coffeePair',4.95,6.65,90,{s:.8}],['lampSlim',3.5,8.0,90],['artCut',3.262,8.6,90,{y:1.6}],
    ['diningTwo',1.9,6.6,90],['pendantDome',1.9,6.6,0],
    ['console',3.42,4.74,90],['mirrorPill',3.262,4.74,90,{y:1.7}],
    ['rugStripe',7.9,7.55,90],['bedLinen',7.587,7.55,90],['sideCube',6.7,8.67,90],['sideCube',6.68,6.5,90,{s:.8}],['artLake',6.512,7.55,90,{y:1.65,s:1.3}],['dresser',8.25,5.23,0],['mirrorRound',8.25,5.002,0,{y:1.75}],['artCut',9.318,7.15,270,{y:1.6,s:1.2}],['artLine',9.318,7.95,270,{y:1.6,s:1.2}],
    ['deskWork',8.2,2.96,0],['daybed',7.85,4.47,180],['bookcase',6.35,2.46,0],['artGrid',8.1,2.292,0,{y:1.7}],['artHorizon',7.85,4.898,180,{y:1.45}],
    ['plantSnake',4.89,.3,0],['chairSlim',.9,8.84,60],['plantOlive',2.4,8.85,0]
  ]}
];
