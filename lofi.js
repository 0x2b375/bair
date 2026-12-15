/* A lofi beat for the guided tour, made with Web Audio; nothing is sampled.
   An electric piano plays jazz chords (FM: the tine barks, then rings), a round bass walks into each chord, a swung boom-bap
   kit lays back behind the beat, and vinyl crackle and a slow tape wobble sit under it all, through a dark filter, a little
   saturation and a soft room. The piano dips under each kick, like a sidechain.
   const m=Lofi(ctx,out): m.play(t) starts at time t, m.pump(until) schedules the notes up to that time (call it every few
   hundred ms, a second or two ahead), m.end(t) lands on the home chord and lets it ring out, m.stop(t) fades out quickly;
   both free the nodes once silent, and a beat plays once. m.parts holds each part's gain, for mixing.
   It runs in an OfflineAudioContext too, which is how a preview is rendered. Lofi.note() plays one piano note on its own. */
(function(){
const BPM=74,BEAT=60/BPM,S16=BEAT/4,SWING=.2,LATE=.016;   // off 16ths fall this share of a 16th late (a 60% swing); the snare lags behind
const mtof=m=>440*Math.pow(2,(m-69)/12),rnd=(a,b)=>a+Math.random()*(b-a);
// eight bars in D minor. The piano plays rootless voicings that move by step, the bass the roots.
const FORM=[[38,[53,57,60,64]],[43,[53,57,59,64]],[36,[52,55,59,62]],[45,[55,58,61,65]],   // Dm9, G13, Cmaj9, A7(b9 b13)
            [38,[53,57,60,64]],[43,[53,57,59,64]],[40,[52,55,59,62]],[45,[55,58,61,65]]];  // Dm9, G13, Em7, A7(b9 b13)
// where the piano hits in a bar: [16th, length in 16ths, velocity]
const COMP=[[[0,15,1]],[[0,6,.95],[6,9,.7]],[[0,10,1],[10,6,.62]],[[0,3,.9],[3,12,.75]]];
// the bass: the root, an octave push on the swung a of 2, the root again, and in odd bars a half step into the next chord
const BASS_EVEN=[[0,8,1,0],[10,5,.8,0]],BASS_ODD=[[0,6,1,0],[7,2,.55,12],[10,3,.8,0],[14,2,.62,null]];
// a short tune from the second time round: [bar, 16th, note, length in 16ths]
const TUNE=[[4,6,69,4],[4,10,67,2],[4,12,65,4],[5,0,64,6],[5,8,62,8],
            [6,6,71,4],[6,10,69,2],[6,12,67,4],[7,0,73,4],[7,6,70,2],[7,8,69,8]];

// buffers are made once per audio context
const cache=new WeakMap();
function assets(ac){
  let a=cache.get(ac);if(a)return a;
  const sr=ac.sampleRate;a={};let d;
  // white noise for the drums
  a.noise=ac.createBuffer(1,sr,sr);d=a.noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
  // vinyl: soft hiss and fine crackle, different in each ear, looping every 7 s. The loud pops are placed live (pop()), so they never repeat
  a.vinyl=ac.createBuffer(2,sr*7,sr);
  for(let ch=0;ch<2;ch++){d=a.vinyl.getChannelData(ch);let lp=0;
    for(let i=0;i<d.length;i++){lp+=(Math.random()*2-1-lp)*.2;d[i]=lp*.05;}
    for(let k=0;k<7*16;k++){const at=Math.floor(Math.random()*(d.length-400)),amp=rnd(.05,.2),len=Math.floor(rnd(6,40));
      for(let j=0;j<len;j++)d[at+j]+=amp*Math.exp(-4*j/len)*(Math.random()*2-1);}}
  // a small dark room: decaying stereo noise that loses its top end as it fades
  a.room=ac.createBuffer(2,Math.floor(sr*1.8),sr);
  for(let ch=0;ch<2;ch++){d=a.room.getChannelData(ch);let lp=0;const pre=Math.floor(sr*.012);
    for(let i=pre;i<d.length;i++){const u=(i-pre)/sr;lp+=(Math.random()*2-1-lp)*(.06+.5*Math.exp(-u/.25));d[i]=lp*Math.exp(-u/.42);}}
  // gentle tape saturation
  a.curve=new Float32Array(1024);for(let i=0;i<1024;i++){const x=i/511.5-1;a.curve[i]=Math.tanh(1.8*x)/Math.tanh(1.8);}
  cache.set(ac,a);return a;
}

// sends a sound to dest from a spot between left (-1) and right (1)
function place(ac,node,pan,dest){if(pan&&ac.createStereoPanner){const p=ac.createStereoPanner();p.pan.value=pan;node.connect(p);p.connect(dest);}else node.connect(dest);}

// one electric piano note: FM at 1:1, bright at the start and mellowing as it fades, with a faint ping of the tine
function epiano(ac,dest,t,midi,dur,vel,pan){
  const f=mtof(midi),det=rnd(-5,5),c=ac.createOscillator(),m=ac.createOscillator(),mg=ac.createGain(),p=ac.createOscillator(),pg=ac.createGain(),g=ac.createGain();
  c.frequency.value=m.frequency.value=f;p.frequency.value=f*4;c.detune.value=m.detune.value=p.detune.value=det;
  mg.gain.setValueAtTime(f*(.8+1.2*vel),t);mg.gain.setTargetAtTime(f*.5,t,.14);   // keeps some bark as it rings, as a real one does
  pg.gain.setValueAtTime(0,t);pg.gain.linearRampToValueAtTime(.05*vel,t+.003);pg.gain.setTargetAtTime(0,t+.003,.04);
  // the bark falls away fast, then the tine keeps fading for as long as the key is held; low notes ring longer than high ones
  const peak=.11*vel,tau=Math.min(2.6,Math.max(.9,500/f));
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(peak,t+.005);g.gain.setTargetAtTime(peak*.5,t+.005,.12);
  g.gain.setTargetAtTime(0,t+Math.min(.25,dur),tau);g.gain.setTargetAtTime(0,t+dur,.12);
  m.connect(mg);mg.connect(c.frequency);c.connect(g);p.connect(pg);pg.connect(g);place(ac,g,pan,dest);
  const end=t+dur+.9;[c,m,p].forEach(o=>{o.start(t);o.stop(end);});
  return [c,m,p];
}

window.Lofi=function(ac,out){
  const A=assets(ac),held=[],keep=n=>(held.push(n),n),osc=(f,depth,param)=>{const o=keep(ac.createOscillator()),g=keep(ac.createGain());
    o.frequency.value=f;g.gain.value=depth;o.connect(g);g.connect(param);return o;};
  // the chain: every part → tape (a delay line that sways in length, so the pitch wobbles) → dark filter → drive → saturation → glue → out.
  // The saturator flattens anything past full scale, so drive keeps the loudest hits just under it, where tanh only rounds them.
  const bus=keep(ac.createGain()),drive=keep(ac.createGain()),vol=keep(ac.createGain()),tape=keep(ac.createDelay(.05));tape.delayTime.value=.012;
  const lfos=[osc(.55,.0011,tape.delayTime),osc(5.7,.00005,tape.delayTime)];
  const hp=keep(ac.createBiquadFilter()),lp=keep(ac.createBiquadFilter()),sat=keep(ac.createWaveShaper()),glue=keep(ac.createDynamicsCompressor());
  hp.type='highpass';hp.frequency.value=32;lp.type='lowpass';lp.frequency.value=4800;lp.Q.value=.4;sat.curve=A.curve;sat.oversample='none';
  glue.threshold.value=-16;glue.ratio.value=3;glue.knee.value=8;glue.attack.value=.012;glue.release.value=.18;
  drive.gain.value=.6;vol.gain.value=.62;
  bus.connect(tape);tape.connect(hp);hp.connect(lp);lp.connect(drive);drive.connect(sat);sat.connect(glue);glue.connect(vol);vol.connect(out);
  // a soft room for the piano and the snare, about 14 dB under the dry piano
  const room=keep(ac.createConvolver()),roomOut=keep(ac.createGain());room.buffer=A.room;roomOut.gain.value=1.2;room.connect(roomOut);roomOut.connect(bus);
  // piano: wavers in level (tremolo), dips under each kick, drifts a little left and right
  const keys=keep(ac.createGain()),trem=keep(ac.createGain()),duck=keep(ac.createGain()),keySend=keep(ac.createGain());
  keys.gain.value=3.1;trem.gain.value=.9;lfos.push(osc(4.4,.1,trem.gain));keySend.gain.value=.24;
  keys.connect(trem);trem.connect(duck);duck.connect(keySend);keySend.connect(room);
  if(ac.createStereoPanner){const pan=keep(ac.createStereoPanner());lfos.push(osc(.13,.12,pan.pan));duck.connect(pan);pan.connect(bus);}else duck.connect(bus);
  const bass=keep(ac.createGain()),bassLp=keep(ac.createBiquadFilter());bassLp.type='lowpass';bassLp.frequency.value=700;bass.connect(bassLp);bassLp.connect(bus);
  const drums=keep(ac.createGain()),hats=keep(ac.createGain()),snareSend=keep(ac.createGain());drums.connect(bus);
  place(ac,hats,.22,drums);   // the hats sit a little to the right, as on a kit seen from the stool
  hats.gain.value=4.8;snareSend.gain.value=.22;snareSend.connect(room);
  const vinyl=keep(ac.createBufferSource()),vinylG=keep(ac.createGain());vinyl.buffer=A.vinyl;vinyl.loop=true;vinylG.gain.value=.75;vinyl.connect(vinylG);vinylG.connect(hp);

  function noise(t,type,freq,amp,tau,dest,q){const s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();
    s.buffer=A.noise;f.type=type;f.frequency.value=freq;if(q)f.Q.value=q;g.gain.setValueAtTime(amp,t);g.gain.setTargetAtTime(0,t,tau);
    s.connect(f);f.connect(g);g.connect(dest);s.start(t,Math.random()*.5);s.stop(t+tau*7+.02);return g;}
  function kick(t,vel){const o=ac.createOscillator(),g=ac.createGain();
    o.frequency.setValueAtTime(140,t);o.frequency.exponentialRampToValueAtTime(55,t+.1);
    g.gain.setValueAtTime(.6*vel,t);g.gain.setTargetAtTime(0,t+.02,.11);o.connect(g);g.connect(drums);o.start(t);o.stop(t+.7);
    noise(t,'highpass',1800,.08*vel,.006,drums);
    duck.gain.setTargetAtTime(.68,t,.008);duck.gain.setTargetAtTime(1,t+.045,.13);}
  function snare(t,vel){noise(t,'bandpass',1900,.55*vel,.05,drums,.7).connect(snareSend);noise(t,'highpass',5000,.12*vel,.03,drums);
    const o=ac.createOscillator(),g=ac.createGain();o.type='triangle';o.frequency.setValueAtTime(210,t);o.frequency.exponentialRampToValueAtTime(160,t+.06);
    g.gain.setValueAtTime(.3*vel,t);g.gain.setTargetAtTime(0,t,.035);o.connect(g);g.connect(drums);o.start(t);o.stop(t+.3);}
  function hat(t,vel,open){noise(t,'highpass',open?5500:6000,(open?.1:.14)*vel,open?.11:.022,hats);}
  // a vinyl pop: a click of a millisecond or two, somewhere in the stereo field
  function pop(t){const s=ac.createBufferSource(),g=ac.createGain();s.buffer=A.noise;s.playbackRate.value=rnd(.6,1.4);
    g.gain.setValueAtTime(rnd(.2,.38),t);g.gain.setTargetAtTime(0,t,rnd(.0006,.002));s.connect(g);place(ac,g,rnd(-.7,.7),vinylG);s.start(t,rnd(0,.9));s.stop(t+.02);}
  function low(t,midi,dur,vel,chord,dest){const f=mtof(midi),o=ac.createOscillator(),o2=ac.createOscillator(),g2=ac.createGain(),g=ac.createGain();
    // the octave above lets phone speakers hear the line; it is kept low where it would rub a half step under a chord note (A3 under Bb3)
    o.frequency.value=f;o2.type='triangle';o2.frequency.value=f*2;g2.gain.value=chord&&chord.includes(midi+13)?.2:.5;
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.2*vel,t+.012);g.gain.setTargetAtTime(.115*vel,t+.012,.25);g.gain.setTargetAtTime(0,t+dur,.06);
    o.connect(g);o2.connect(g2);g2.connect(g);g.connect(dest||bass);o.start(t);o2.start(t);o.stop(t+dur+.5);o2.stop(t+dur+.5);}

  // started: play() ran; on: notes are still being scheduled; freeTimer: when the long-lived nodes are let go
  let t0=0,step=0,on=false,started=false,freeTimer=0;
  function free(ms){clearTimeout(freeTimer);freeTimer=setTimeout(()=>{held.forEach(n=>{try{if(n.stop)n.stop();}catch(e){}try{n.disconnect();}catch(e){}});held.length=0;},ms);}
  // jit loosens the timing by a few ms either way, never before the start
  const when=s=>t0+s*S16+(s%2?SWING*S16:0),jit=(x,by=.006)=>Math.max(t0,x+rnd(-by,by));
  function play16(s){
    const t=when(s),bar=Math.floor(s/16),pos=s%16,b8=bar%8,[root,chord]=FORM[b8],next=FORM[(b8+1)%8][0];
    // piano, rolled from the bottom like a hand would, the top note a touch louder; where the tune sings E4 then D4, the chord
    // leaves its top E4 to the tune
    const voicing=bar>=8&&b8===5?chord.slice(0,3):chord;
    COMP[b8%4].forEach(([at,len,v])=>{if(at===pos)voicing.forEach((n,i)=>epiano(ac,keys,jit(t+i*rnd(.009,.016)),n,len*S16,v*rnd(.82,1)*(i===3?1.08:1),-.3+.2*i));});
    if(Math.random()<.2)pop(t+rnd(0,S16));   // about one vinyl pop a second
    if(bar===0)return;   // the first bar is the piano alone
    // on A7(b9 b13), whose Bb3 sits a half step over A3, the push goes to the fifth instead of the octave
    (b8%2?BASS_ODD:BASS_EVEN).forEach(([at,len,v,up])=>{if(at===pos)low(jit(t),up===null?next+(next>root?-1:1):root+(up&&chord.includes(root+13)?7:up),len*S16,v,chord);});
    const kicks=b8%2?{0:1,7:.6,10:.82}:{0:1,10:.82};
    if(pos in kicks)kick(jit(t,.003),kicks[pos]);
    if(pos===4||pos===12)snare(jit(t+LATE),1);
    if(b8===7&&(pos===13||pos===15))snare(jit(t+LATE*.5),pos===13?.22:.35);   // a ghost fill back to the top
    if(!(b8%4===3&&pos===15))hat(jit(t),[.55,.32,.85,.45][pos%4]*rnd(.8,1.1),b8%4===3&&pos===14);   // 16ths, the e and the a ghosted
    if(bar>=8)TUNE.forEach(([b,at,n,len])=>{if(b===b8&&at===pos)epiano(ac,keys,jit(t+.01),n,len*S16,.75,.15);});
  }
  return{
    parts:{keys,bass,drums,hats,vinyl:vinylG,room:roomOut,drive,sat,out:vol},
    play(t){if(started||!held.length)return;started=on=true;t0=t;step=0;lfos.forEach(o=>o.start(t));vinyl.start(t);},
    // if the page's timers were held up, the 16ths already missed are skipped rather than played all at once
    pump(until){if(!on)return;const late=ac.currentTime-.05;while(when(step)<late)step++;while(when(step)<until)play16(step++);},
    // a quick fade, for a restart; it also cuts an ending short. Notes already scheduled end on their own into the freed parts
    stop(t){if(!started||!held.length)return;on=false;vol.gain.cancelScheduledValues(t);vol.gain.setValueAtTime(vol.gain.value,t);vol.gain.setTargetAtTime(0,t,.3);free(2500);},
    // an ending: on the next beat what was scheduled goes quiet, and the beat lands on the home chord (Dm9) and rings out over ~3 s
    end(t){if(!on)return;on=false;
      const tb=Math.max(t,t0+Math.ceil((t-t0)/BEAT-.05)*BEAT);
      [keys,bass,drums].forEach(p=>p.gain.setTargetAtTime(0,tb-.012,.01));
      duck.gain.cancelScheduledValues(tb-.012);duck.gain.setTargetAtTime(1,tb-.012,.02);   // kicks already scheduled must not dip the last chord
      const lk=keep(ac.createGain()),lb=keep(ac.createGain());lk.gain.value=keys.gain.value;lk.connect(trem);lb.connect(bassLp);
      FORM[0][1].forEach((n,i)=>epiano(ac,lk,tb+i*.03,n,2.6,.85,-.3+.2*i));low(tb,FORM[0][0],1.8,.9,null,lb);
      vol.gain.setTargetAtTime(0,tb+2.2,.5);
      free((tb-ac.currentTime+5)*1000);}
  };
};
window.Lofi.note=(ac,dest,t,midi,dur,vel,pan)=>epiano(ac,dest,t,midi,dur,vel,pan);
})();
