/* The photo look that "Realistic lighting" adds on top of the lighting itself. The view is drawn into an off-screen
   picture first, and then:
   - surfaces darken softly where they meet: in corners, under and behind furniture (screen-space ambient occlusion);
   - bright windows and lit lamps glow a little (bloom; computers only);
   - the colour gets a gentle grade: a touch more contrast and colour, warmer highlights, cooler shadows (the viewer's own
     vignette, #vig in studio.html, already darkens the edges while walking and on the tour);
   - while the view stands still, the picture is drawn again a few dozen times with the camera moved by a fraction of a
     pixel and the results averaged, so edges come out clean and the shading smooth (a dozen times on phones).
   const p=PhotoLook(renderer,scene,camera,{lite,antialias,overlay}):
     lite      for phones and small laptops: no glow, fewer shading samples, a shorter still refinement;
     antialias whether the canvas got multisampling (the off-screen picture matches it): what the context reports, not
               what was asked for, since a browser may refuse it;
     overlay   a group drawn on top of the finished picture and left out of the look (the room labels: they have no depth
               of their own, so the shading and the grade would treat them as whatever lies behind them).
   p.ok is false where it cannot run (WebGL 1); draw the scene directly then.
   p.render(changed) draws one frame (p.drew: 0 nothing, 1 a moving frame, 2 a frame of the still picture). changed:
   something other than the camera changed since the last frame (the camera itself is compared here). It returns true
   while there is more to draw (the still picture is not finished, or a new size is waiting to be set up): keep calling it
   each frame until it returns false; then it draws nothing, and the canvas keeps showing the finished picture.
   p.glow=false leaves out the glow (over the dollhouse). p.reset() starts the still picture again (after the GPU context
   comes back). For a slow device, p.lighter() drops a step (first the glow and half the shading samples, then the
   multisampling, then the shading) and p.heavier() takes one back; p.canLighten and p.canHeavier say whether a step is
   left, p.parts.level is the level now (0 to 3), p.heavierLevel the one p.heavier() would go to, and p.level=n sets it. p.dispose() frees the GPU memory. */
(function(){
'use strict';
const VS='varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
// sRGB to linear and back; named so they do not clash with three.js's own encoding functions
const COLOUR=`
vec3 toLin(vec3 c){return mix(c/12.92,pow((c+.055)/1.055,vec3(2.4)),step(.04045,c));}
vec3 toSrgb(vec3 c){return mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));}
// a different value in each pixel that a small blur smooths out well (interleaved gradient noise)
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
`;
// distance from the camera in metres, from the depth picture
const DEPTH=`
#include <packing>
uniform sampler2D tDepth;uniform float near,far;
float dist(vec2 uv){return -perspectiveDepthToViewZ(tex(tDepth,uv).x,near,far);}
`;

/* how much open sky each point sees: samples round it, inside a fixed radius in the room, are tested against the
   surface's own normal (rebuilt from the depth picture). Drawn at half size. */
const AO_FS=`
uniform sampler2D tDepth;uniform vec2 texel;uniform mat4 proj,invProj;uniform float radius,strength,seed,maxR;
varying vec2 vUv;
// the place of the pixel that is read, not of the point asked for: on a wall seen at an angle the two differ in depth, and
// at half size the point lies right between two pixels, where rounding takes either one and leaves bands
vec3 vpos(vec2 uv){uv=(floor(uv/texel)+.5)*texel;float d=tex(tDepth,uv).x;vec4 p=invProj*vec4(vec3(uv,d)*2.-1.,1.);return p.xyz/p.w;}
${COLOUR}
void main(){
  vec2 c=vUv+.25*texel;
  if(tex(tDepth,c).x>=.99999){gl_FragColor=vec4(1.);return;}   // the sky and the background
  vec3 P=vpos(c);
  // the normal from the neighbour on the nearer side, so edges do not smear
  vec3 r=vpos(c+vec2(texel.x,0.)),l=vpos(c-vec2(texel.x,0.)),u=vpos(c+vec2(0.,texel.y)),b=vpos(c-vec2(0.,texel.y));
  vec3 dx=abs(r.z-P.z)<abs(P.z-l.z)?r-P:P-l,dy=abs(u.z-P.z)<abs(P.z-b.z)?u-P:P-b;
  vec3 N=normalize(cross(dx,dy));
  vec2 rad=vec2(proj[0][0],proj[1][1])*.5*radius/-P.z;
  float m=max(rad.x,rad.y);if(m>maxR)rad*=maxR/m;   // up close the circle would cover the screen: keep it local
  float n=ign(gl_FragCoord.xy)+seed,occ=0.;
  for(int i=0;i<SAMPLES;i++){
    float t=(float(i)+.5)/float(SAMPLES),a=float(i)*2.39996+n*6.28318;
    vec3 v=vpos(c+vec2(cos(a),sin(a))*rad*t)-P;float vv=dot(v,v);
    occ+=max(0.,dot(v,N)*inversesqrt(vv+1e-6)-.12)*clamp(1.-vv/(radius*radius),0.,1.);
  }
  float ao=clamp(1.-strength*occ/float(SAMPLES),0.,1.);
  gl_FragColor=vec4(ao,ao,ao,1.);
}`;
// a blur along one direction that does not cross from one surface to another at a different distance
const BLUR_FS=`
uniform sampler2D tAO;uniform vec2 dir;
${DEPTH}
varying vec2 vUv;
void main(){
  float z0=dist(vUv),s=0.,w=0.;
  for(int i=-4;i<=4;i++){
    vec2 uv=vUv+dir*float(i);
    float k=exp(-float(i*i)/9.)*max(0.,1.-abs(dist(uv)-z0)/(.03*z0+.01));
    s+=tex(tAO,uv).r*k;w+=k;
  }
  gl_FragColor=vec4(vec3(w>0.?s/w:1.),1.);
}`;
// the glow: the brightest parts are halved in size five times and then grown back, each level adding to the next
const DOWN_FS=`
uniform sampler2D tSrc;uniform vec2 texel;uniform float threshold;
varying vec2 vUv;
${COLOUR}
vec3 tap(vec2 uv){vec3 c=tex(tSrc,uv).rgb;
#ifdef FIRST
  c=toLin(c);float b=max(c.r,max(c.g,c.b)),k=.12,s=clamp(b-threshold+k,0.,2.*k);s=s*s/(4.*k+1e-5);
  c*=max(s,b-threshold)/max(b,1e-5);
#endif
  return c;}
void main(){
  vec3 s=tap(vUv)*4.+tap(vUv-texel)+tap(vUv+texel)+tap(vUv+vec2(texel.x,-texel.y))+tap(vUv-vec2(texel.x,-texel.y));
  gl_FragColor=vec4(s/8.,1.);
}`;
const UP_FS=`
uniform sampler2D tSrc;uniform vec2 texel;
varying vec2 vUv;
void main(){
  vec2 h=texel*.5;
  vec3 s=tex(tSrc,vUv+vec2(-2.*h.x,0.)).rgb+tex(tSrc,vUv+vec2(2.*h.x,0.)).rgb
        +tex(tSrc,vUv+vec2(0.,2.*h.y)).rgb+tex(tSrc,vUv+vec2(0.,-2.*h.y)).rgb
        +2.*(tex(tSrc,vUv+h).rgb+tex(tSrc,vUv-h).rgb+tex(tSrc,vUv+vec2(h.x,-h.y)).rgb+tex(tSrc,vUv+vec2(-h.x,h.y)).rgb);
  gl_FragColor=vec4(s/12.,1.);
}`;
// everything together, then the grade; alpha is the weight of this frame when averaging still frames
const FINAL_FS=`
uniform sampler2D tScene,tAO,tBloom;uniform vec2 aoTexel;
uniform float aoK,bloomK,contrast,sat,warm,alpha,dither;
${DEPTH}
${COLOUR}
varying vec2 vUv;
void main(){
  vec3 c=toLin(tex(tScene,vUv).rgb);
#ifdef AO
  // the half-size shading, taken from the neighbours at the same distance as this pixel
  float z0=dist(vUv),s=0.,w=0.;
  for(int i=0;i<4;i++){
    vec2 uv=vUv+aoTexel*(vec2(float(i-(i/2)*2),float(i/2))-.5);
    float k=max(.001,1.-abs(dist(uv)-z0)/(.03*z0+.01));
    s+=tex(tAO,uv).r*k;w+=k;
  }
  c*=mix(1.,s/w,aoK);
#endif
#ifdef BLOOM
  c+=tex(tBloom,vUv).rgb*bloomK;
#endif
  vec3 d=clamp(toSrgb(max(c,0.)),0.,1.),plain=d;
  d=mix(d,d*d*(3.-2.*d),contrast);                          // a gentle S-curve
  float y=dot(d,vec3(.2126,.7152,.0722));
  d=mix(vec3(y),d,sat);
  d*=mix(vec3(1.-warm*.4,1.-warm*.1,1.+warm*.6),vec3(1.+warm,1.,1.-warm),smoothstep(.2,.85,y));   // cool shadows, warm light
  d=mix(d,plain,step(.99999,tex(tDepth,vUv).x));            // the empty background keeps the style's own colour
  d+=(ign(gl_FragCoord.xy)-.5)/255.*dither;
  gl_FragColor=vec4(d,alpha);
}`;
const COPY_FS=`
uniform sampler2D tSrc;varying vec2 vUv;
${COLOUR}
void main(){gl_FragColor=vec4(tex(tSrc,vUv).rgb+(ign(gl_FragCoord.xy)-.5)/255.,1.);}`;

function halton(i,b){let f=1,r=0;while(i>0){f/=b;r+=f*(i%b);i=Math.floor(i/b);}return r;}

window.PhotoLook=function(renderer,scene,camera,o){
  o=o||{};
  const gl2=renderer.capabilities.isWebGL2;
  if(!gl2)return {ok:false};
  const lite=!!o.lite,floatOK=renderer.extensions.has('EXT_color_buffer_float');
  const STILL=!floatOK?0:lite?12:32;           // frames averaged while still
  // read from the context only when not given: the context answers null while it is lost
  const AA=o.antialias!==undefined?!!o.antialias:!!(renderer.getContext().getContextAttributes()||{}).antialias;
  const overlay=o.overlay||null;
  const quadCam=new THREE.OrthographicCamera(-1,1,1,-1,0,1),quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2));quad.frustumCulled=false;
  function shader(fs,uniforms,defines){
    // every texture here is one level, sampled without slopes, so loops compile cleanly everywhere
    return new THREE.ShaderMaterial({vertexShader:VS,fragmentShader:'#define tex(t,p) texture2DLodEXT(t,p,0.)\n'+fs,uniforms,defines:defines||{},depthTest:false,depthWrite:false,blending:THREE.NoBlending});}
  // passes never clear first: some add to what is already there
  function draw(mat,target){quad.material=mat;renderer.setRenderTarget(target);const ac=renderer.autoClear;renderer.autoClear=false;renderer.render(quad,quadCam);renderer.autoClear=ac;}
  // the overlay goes on top of what is on the canvas, as it is, from the unshifted camera
  function drawOverlay(){if(!overlay||!overlay.visible)return;renderer.setRenderTarget(null);const ac=renderer.autoClear;renderer.autoClear=false;renderer.render(overlay,camera);renderer.autoClear=ac;}
  const RTO={minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,format:THREE.RGBAFormat,depthBuffer:false,stencilBuffer:false};
  const glowType=floatOK?THREE.HalfFloatType:THREE.UnsignedByteType;

  // how much of the look a slow device keeps: level 0 all of it; 1 no glow and half the shading samples;
  // 2 no multisampling either; 3 no shading either. glow: wanted in this view (P.bloom: affordable here)
  let level=0,glow=true;
  function partsAt(l){return {bloom:!lite&&l<1,samples:lite||l>=1?8:16,msaa:AA&&l<2,ao:l<3};}
  function differs(a,b){return a.bloom!==b.bloom||a.samples!==b.samples||a.msaa!==b.msaa||a.ao!==b.ao;}
  let P=partsAt(0);
  // the nearest level in that direction that changes anything here (on a phone some levels change nothing), or -1
  function stepFrom(dir){for(let l=level+dir;l>=0&&l<=3;l+=dir)if(differs(partsAt(l),P))return l;return -1;}

  // the picture of the room, with its depth
  let sceneRT=null,aoRT=null,aoRT2=null,accRT=null,mips=[],W=0,H=0,rebuild=false,pend=null;
  function build(w,h){
    free();W=w;H=h;rebuild=false;pend=null;
    const opt={minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,format:THREE.RGBAFormat,depthBuffer:true,stencilBuffer:false};
    sceneRT=P.msaa?new THREE.WebGLMultisampleRenderTarget(w,h,opt):new THREE.WebGLRenderTarget(w,h,opt);
    // multisampled like the canvas would be; dense screens need fewer samples. Set by the screen, not the current
    // resolution, so a lower resolution for a slow device never raises the count
    if(P.msaa)sceneRT.samples=(window.devicePixelRatio||1)>=1.5?2:4;
    sceneRT.texture.encoding=THREE.sRGBEncoding;sceneRT.texture.generateMipmaps=false;
    sceneRT.depthTexture=new THREE.DepthTexture(w,h,THREE.UnsignedIntType);
    // the rest take GPU memory only once they are first drawn into
    const aw=Math.max(1,w>>1),ah=Math.max(1,h>>1);
    aoRT=new THREE.WebGLRenderTarget(aw,ah,RTO);aoRT2=new THREE.WebGLRenderTarget(aw,ah,RTO);
    mips=[];let mw=w,mh=h;
    for(let i=0;i<5;i++){mw=Math.max(1,mw>>1);mh=Math.max(1,mh>>1);mips.push(new THREE.WebGLRenderTarget(mw,mh,Object.assign({type:glowType},RTO)));}
    if(STILL)accRT=new THREE.WebGLRenderTarget(w,h,Object.assign({type:THREE.HalfFloatType},RTO));
    still=0;
  }
  function free(){[sceneRT,aoRT,aoRT2,accRT].concat(mips).forEach(t=>{if(t){if(t.depthTexture)t.depthTexture.dispose();t.dispose();}});sceneRT=aoRT=aoRT2=accRT=null;mips=[];}

  const ao=shader(AO_FS,{tDepth:{value:null},texel:{value:new THREE.Vector2()},proj:{value:new THREE.Matrix4()},invProj:{value:new THREE.Matrix4()},
    radius:{value:.45},strength:{value:3.6},maxR:{value:.07},seed:{value:0}},{SAMPLES:P.samples});
  const blur=shader(BLUR_FS,{tAO:{value:null},tDepth:{value:null},dir:{value:new THREE.Vector2()},near:{value:.1},far:{value:100}});
  const down0=shader(DOWN_FS,{tSrc:{value:null},texel:{value:new THREE.Vector2()},threshold:{value:.86}},{FIRST:1});
  const down=shader(DOWN_FS,{tSrc:{value:null},texel:{value:new THREE.Vector2()},threshold:{value:0}});
  const up=shader(UP_FS,{tSrc:{value:null},texel:{value:new THREE.Vector2()}});up.blending=THREE.AdditiveBlending;
  const finalU={tScene:{value:null},tAO:{value:null},tBloom:{value:null},tDepth:{value:null},near:{value:.1},far:{value:100},
    aoTexel:{value:new THREE.Vector2()},aoK:{value:.85},bloomK:{value:.22},
    contrast:{value:.14},sat:{value:1.08},warm:{value:.012},alpha:{value:1},dither:{value:1}};
  const finals={};   // one compiled version per set of parts in use
  function finalMat(){const b=P.bloom&&glow,key=(P.ao?'a':'')+(b?'b':'');
    if(!finals[key]){const d={};if(P.ao)d.AO=1;if(b)d.BLOOM=1;finals[key]=shader(FINAL_FS,finalU,d);}
    return finals[key];}
  const copy=shader(COPY_FS,{tSrc:{value:null}});

  const lastM=new Float64Array(16),lastP=new Float64Array(16),size=new THREE.Vector2();let still=0;
  function same(a,b){for(let i=0;i<16;i++)if(Math.abs(a[i]-b[i])>1e-7)return false;return true;}

  function setLevel(l){
    const next=partsAt(l);
    if(next.msaa!==P.msaa)rebuild=true;   // set up again, with or without multisampling, on the next frame
    if(next.samples!==P.samples){ao.defines.SAMPLES=next.samples;ao.needsUpdate=true;}
    // what is no longer used gives its GPU memory back (three sets a target up again if it is drawn into later)
    if(!next.bloom)mips.forEach(t=>t.dispose());
    if(!next.ao&&aoRT){aoRT.dispose();aoRT2.dispose();}
    P=next;level=l;still=0;lastM.fill(0);   // the next frame is drawn afresh with what is left
  }

  function pass(jx,jy){
    // the room, moved by a fraction of a pixel when averaging; the overlay is left out and drawn on top at the end
    if(jx||jy){camera.setViewOffset(W,W/camera.aspect,jx,jy,W,W/camera.aspect);}
    const ov=!!(overlay&&overlay.visible);if(ov)overlay.visible=false;
    renderer.setRenderTarget(sceneRT);renderer.render(scene,camera);
    if(ov)overlay.visible=true;
    const near=camera.near,far=camera.far;
    if(P.ao){
      const u=ao.uniforms;u.tDepth.value=sceneRT.depthTexture;u.texel.value.set(1/W,1/H);
      u.proj.value.copy(camera.projectionMatrix);u.invProj.value.copy(camera.projectionMatrixInverse);
      u.seed.value=still>1?halton(still,5):0;draw(ao,aoRT);
      const b=blur.uniforms;b.tDepth.value=sceneRT.depthTexture;b.near.value=near;b.far.value=far;
      b.tAO.value=aoRT.texture;b.dir.value.set(1/aoRT.width,0);draw(blur,aoRT2);
      b.tAO.value=aoRT2.texture;b.dir.value.set(0,1/aoRT.height);draw(blur,aoRT);
    }
    if(jx||jy)camera.clearViewOffset();
    if(P.bloom&&glow){
      let src=sceneRT;
      mips.forEach((t,i)=>{const m=i?down:down0;m.uniforms.tSrc.value=src.texture;m.uniforms.texel.value.set(1/src.width,1/src.height);draw(m,t);src=t;});
      for(let i=mips.length-1;i>0;i--){up.uniforms.tSrc.value=mips[i].texture;up.uniforms.texel.value.set(1/mips[i].width,1/mips[i].height);draw(up,mips[i-1]);}
    }
    const f=finalU;f.tScene.value=sceneRT.texture;f.tDepth.value=sceneRT.depthTexture;f.near.value=near;f.far.value=far;
    f.tAO.value=aoRT.texture;f.aoTexel.value.set(1/aoRT.width,1/aoRT.height);f.tBloom.value=mips[0].texture;
  }

  return {ok:true,
    drew:0,
    render(changed){
      this.drew=0;renderer.getDrawingBufferSize(size);
      const w=Math.max(1,size.x|0),h=Math.max(1,size.y|0);
      if(!sceneRT||rebuild){build(w,h);changed=true;}
      else if(w!==W||h!==H){
        // a new size: while it keeps changing (a panel sliding, a window being dragged) keep drawing into the old
        // pictures, a little soft for a moment, and set up new ones once the size has held for 150 ms
        const t=performance.now();
        if(!pend||pend.w!==w||pend.h!==h)pend={w,h,t};
        if(t-pend.t>=150)build(w,h);
        changed=true;}
      else pend=null;   // back at the size already set up
      camera.updateMatrixWorld();
      if(!same(camera.matrixWorld.elements,lastM)||!same(camera.projectionMatrix.elements,lastP))changed=true;
      lastM.set(camera.matrixWorld.elements);lastP.set(camera.projectionMatrix.elements);
      if(changed){
        // moving: one frame straight to the screen
        still=0;pass(0,0);const m=finalMat();finalU.alpha.value=1;finalU.dither.value=1;m.blending=THREE.NoBlending;draw(m,null);drawOverlay();
        this.drew=1;return STILL>0||!!pend;}
      if(still>=STILL)return false;   // nothing changed, or the still picture is finished: the canvas keeps what it shows
      still++;
      // still: average this frame into the others, each frame shifted by a different fraction of a pixel
      // within the middle 60% of a pixel: edges come out clean while textures stay as crisp as when moving
      const jx=still>1?(halton(still,2)-.5)*.6:0,jy=still>1?(halton(still,3)-.5)*.6:0;
      pass(jx,jy);
      const m=finalMat();finalU.alpha.value=1/still;finalU.dither.value=0;
      m.blending=THREE.CustomBlending;m.blendSrc=THREE.SrcAlphaFactor;m.blendDst=THREE.OneMinusSrcAlphaFactor;
      m.blendSrcAlpha=THREE.OneFactor;m.blendDstAlpha=THREE.ZeroFactor;
      draw(m,accRT);m.blending=THREE.NoBlending;
      copy.uniforms.tSrc.value=accRT.texture;draw(copy,null);drawOverlay();
      this.drew=2;return still<STILL;
    },
    // for a picture that is wanted now: the size the canvas has, without waiting for it to hold
    fit(){renderer.getDrawingBufferSize(size);const w=Math.max(1,size.x|0),h=Math.max(1,size.y|0);if(!sceneRT||w!==W||h!==H)build(w,h);},
    reset(){still=0;lastM.fill(0);},
    lighter(){const l=stepFrom(1);if(l<0)return false;setLevel(l);return true;},
    heavier(){const l=stepFrom(-1);if(l<0)return false;setLevel(l);return true;},
    get canLighten(){return stepFrom(1)>=0;},get canHeavier(){return stepFrom(-1)>=0;},
    get heavierLevel(){return stepFrom(-1);},   // the level p.heavier() would go to, or -1
    set level(l){l=Math.max(0,Math.min(3,l|0));if(l!==level)setLevel(l);},
    get parts(){return {level,ao:P.ao&&P.samples,bloom:P.bloom&&glow,msaa:P.msaa,still:STILL,frame:still};},
    // the glow is for windows and lamps seen from inside; over the dollhouse it would haze the bright background
    set glow(v){v=!!v;if(v!==glow){glow=v;still=0;lastM.fill(0);}},get glow(){return glow;},
    // for tuning and tests: the settings, and a look at the shading on its own
    u:{final:finalU,ao:ao.uniforms,glow:down0.uniforms},
    showShade(){if(!aoRT)return;copy.uniforms.tSrc.value=aoRT.texture;draw(copy,null);},
    dispose(){free();[ao,blur,down0,down,up,copy].concat(Object.values(finals)).forEach(m=>m.dispose());quad.geometry.dispose();}
  };
};
})();
