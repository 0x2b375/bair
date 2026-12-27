window.FLATS.c.looks=[
  {key:'original',name:'Original',palette:'mono',items:['sofa','table','rug','tv','folding','pouf','bed','desk','deskChair','figures','corner','mirror','printA','printB','printC','balconyChair','balconyTable','balconyPlant'].map(k=>['n:'+k])},

  // no television: a curved sofa floats in the middle of the room and looks out over the balcony
  {key:'minimalist',name:'Minimalist',palette:'birch',paint:'#cfdadd',items:[
    ['rugPlain',4.82,4.95,0,{s:.95}],['sofaTwo',5,4.3,0],['coffeeOval',5,5.45,0],
    ['sideboard',3.225,4.55,90,{s:.95}],['artHorizon',3.002,4.55,90,{y:1.6}],['lampPaper',3.32,6.12,0],['plantOlive',5.56,6.14,0,{s:.95}],
    ['artArch',5.998,2.25,270,{y:1.55,s:.9}],
    ['rugPlain',1.6,3.9,90,{s:1.1}],['bedLow',1.1,3.9,90],['sideCube',.21,2.72,90],['sideCube',.21,5.08,90],['artLine',.002,3.9,90,{y:1.5,s:1.15}],
    ['dresser',.23,6,90,{s:.9}],['deskWrite',2.3,6.05,270],['mirrorArch',2.898,4.53,270,{s:.85,y:.785}],
    ['rugPlain',2.72,1.3,90,{s:.7}],['mirrorPill',2.002,2.1,90,{y:1.45,s:.8}],
    ['plantSnake',1.75,.3,0,{s:.8}],
    ['chairWood',3.5,7.62,30],['chairWood',4.95,7.62,330],['sideTable',4.22,7.75,0]]},

  // the west wall is a library with the television in it, and the pictures run on round it
  {key:'maximalist',name:'Maximalist',palette:'juniper',paint:'#e2c4b2',items:[
    ['rugKilim',4.35,4.65,90],['sofaVelvet',5.5,4.25,270],['coffeeDrum',4.36,4.4,0,{s:.8}],['tvLow',3.23,4.7,90,{s:.9}],['bookcase',3.18,6.14,90],
    ['artSet',3.002,4.65,90,{y:1.75}],['artBloom',3.002,3.47,90,{y:1.62}],['plantStand',3.2,3.58,0,{s:.85}],['chairPod',5.35,6,240],['pendantDome',4.4,4.45,0],
    ['artLake',5.998,4.5,270,{y:1.55,s:1.25}],['artHorse',5.998,3.6,270,{y:1.55}],
    ['artCut',5.998,2.25,270,{y:1.55,s:.9}],
    ['rugArcs',1.5,4.1,90],['bedChannel',1,4.2,90,{s:.87,color:'#1f5a46'}],['sideRound',.26,3.1,90],['sideRound',.26,5.3,90],
    ['artGers',.002,3.85,90,{y:1.75,s:.95}],['artArch',.002,4.55,90,{y:1.75,s:.95}],['chest',.27,6.1,90],['n:printA',.01,6.05,0],
    ['rugFelt',1.57,6.03,0,{s:.74,color:'#d99a2b'}],['deskWrite',2.3,6.05,270],['n:printC',2.88,5.97,180],['mirrorPill',2.898,4.55,270],
    ['rugRunner',2.8,1.25,0],['artSteppe',2.002,2.1,90,{y:1.55,s:.85}],['pendantDome',2.9,1.2,0,{s:.75}],
    ['plantStand',1.75,.32,0,{s:.7}],
    ['rugStripe',4.2,7.62,0,{s:.7}],['beanbag',4.1,7.6,0],['sideTable',4.75,7.7,0],['plantFig',5.4,7.75,0],['plantMonstera',3.2,7.9,0]]},

  // walnut, leather and burnt orange, with an arc lamp over the end of the sofa
  {key:'midcentury',name:'Mid-century',palette:'steppe',items:[
    ['rugArcs',4.4,4.95,90],['sofaWood',3.45,5.24,90],['coffeeOval',4.55,5.1,90],['tvLow',5.77,4.7,270],
    ['artGrid',3.002,4.87,90,{y:1.62,s:1.25}],['artLine',3.002,5.73,90,{y:1.62,s:1.17}],['artSteppe',3.002,3.55,90,{y:1.6}],['lampArc',3.57,4.06,350,{s:.92}],['chairWood',5.35,6.08,205],
    ['artHorse',5.998,2.25,270,{y:1.55,s:.9}],
    ['rugStripe',1.7,4.05,90,{s:1.05}],['bedWood',1.1,4.05,90,{color:'#c08a34'}],['sideWood',.22,2.91,90],['sideWood',.22,5.19,90],['artCut',.002,4.05,90,{y:1.66,s:1.3}],
    ['rugPlain',1.57,6.03,0,{s:.75,color:'#6b7a45'}],['dresser',2.67,5.95,270,{s:.9}],['mirrorRound',2.898,6.05,270,{y:1.58}],['chairWood',.72,6.02,140],['lampSlim',.3,6.4,110],
    ['rugStripe',2.75,1.3,90,{s:.7}],['mirrorPill',2.002,2.1,90,{y:1.5,s:.72}],['pendantDome',2.9,1.2,0,{s:.75}],
    ['basket',1.75,.32,0,{s:.7}],
    ['diningTwo',4.2,7.62,90],['plantSnake',3.17,7.95,0],['plantOlive',5.35,7.75,0,{s:.9}]]},

  // for films, games and code: a corner sofa in front of the screen, and pools of lamplight
  {key:'night',name:'Night setup',palette:'night',paint:'#747886',items:[
    ['rugStorm',4.3,4.85,90],['sofaCorner',5.18,4.82,270,{color:'#96623a'}],['tvLow',3.23,5,90,{s:.95}],['coffeePair',4.25,5.25,90,{s:.8}],['lampGlobe',5.62,6.36,0],['lampPaper',3.3,6.25,0],
    ['artGers',3.002,3.75,90,{y:1.55,s:1.1}],['sideRound',3.24,3.75,90],['artHorizon',5.998,4.9,270,{y:1.5}],['artBloom',5.998,2.25,270,{y:1.55,s:.9}],
    ['n:desk'],['n:deskChair'],['n:figures'],
    ['rugFelt',1.5,3.9,90],['bedLinen',1.1,3.9,90,{color:'#96623a'}],['sideWood',.22,2.76,90],['sideWood',.22,5.04,90],['artGrid',.002,3.9,90,{y:1.68,s:1.3}],['bookcase',.18,6.08,90],['pendantPaper',.34,5.04,0],['mirrorPill',2.898,4.5,270],
    ['rugRunner',2.8,1.25,0],['mirrorRound',2.002,2.1,90,{y:1.6,s:.68}],['pendantPaper',2.9,1.2,0,{s:.8}],
    ['vaseFloor',1.75,.3,0,{s:.9}],
    ['chairWood',4.4,7.65,20,{color:'#96623a'}],['sideTable',3.7,7.75,0],['plantMonstera',5.65,7.7,0]]}
];
