const clips = {
 monster: {swing:1880, launch:1630, travel:810, hit:2100, tone:'ember', rgb:'236,138,87'},
 curse: {swing:1980, launch:1700, travel:1060, tail:420},
 treasure: {swing:1920, launch:1760, travel:1010, tone:'glint', rgb:'255,194,107'},
 dungeon: {swing:2110, launch:1840, travel:915, tone:'wisp', rgb:'139,190,181'},
 find: {swing:1900, launch:1640, travel:760, tone:'dust', rgb:'205,178,143'},
 empty: {swing:1860, launch:0, travel:1960, tone:'dust', rgb:'158,134,113'},
 loot: {swing:1970, launch:1660, travel:820, tone:'dust', rgb:'177,158,202'},
 trouble: {swing:1870, launch:0, emerge:1880, travel:2920, hit:2440, tone:'ember', rgb:'241,102,74'}
};

export function doorSceneDuration(kind) {
 const clip=clips[kind];
 return clip ? clip.launch+clip.travel+(clip.tail??0)+80 : 0;
}

// The table supplies outcome and card data. This layer only plays the reveal.
export function createCinematicScene(stage) {
 const camera = stage.querySelector('.corridor-camera');
 const threshold = stage.querySelector('.door-threshold');
 const leaf = stage.querySelector('.door-leaf');
 const face = stage.querySelector('.door-panel-front');
 const outline = [
  [0,100],[0,26],[.7,22.5],[2.7,18.9],[5.8,15.5],[10,12],[16,8.3],
  [23,5.6],[31,3.1],[40,1],[49,0],[57,.5],[66,2.1],[74,4.2],
  [82,7.4],[89,11.2],[94,15.3],[97.6,19.8],[99.4,23.4],[100,26],[100,100]
 ];
 threshold.style.setProperty('--gate-shape',`polygon(${outline.map(([x,y])=>`${x}% ${y}%`).join(',')})`);
 const openAngle = Number.parseFloat(getComputedStyle(threshold).getPropertyValue('--door-open-angle'));
 const edges = outline.map(([x,y]) => {
  const edge = document.createElement('span');
  edge.className='door-edge';
  edge.style.left=`${x}%`;
  edge.style.top=`${y}%`;
  return edge;
 });
 leaf.append(...edges);
 function fitEdges({width,height}) {
  edges.forEach((edge,i) => {
   const [x,y]=outline[i];
   const [nextX,nextY]=outline[(i+1)%outline.length];
   const dx=(nextX-x)*width/100;
   const dy=(nextY-y)*height/100;
   edge.style.height=`${Math.hypot(dx,dy)+.3}px`;
   edge.style.setProperty('--edge-angle',`${Math.atan2(-dx,dy)}rad`);
  });
 }
 fitEdges(threshold.getBoundingClientRect());
 const resizeObserver = new ResizeObserver(([entry])=>fitEdges(entry.contentRect));
 resizeObserver.observe(threshold);
 const canvas = stage.querySelector('.corridor-effects');
 const ink = canvas.getContext('2d');
 const smokeCanvas = stage.querySelector('.curse-smoke');
 const smokeInk = smokeCanvas.getContext('2d');
 let smokeTextures;
 const running = [];
 let raf = 0;
 let completion = 0;

 const settle = 'cubic-bezier(.19,.73,.24,1)';
 const accelerate = 'cubic-bezier(.57,.06,.78,.31)';
 const linear = 'linear';

 function animate(element,frames,duration,delay=0) {
  const animation = element.animate(frames,{duration,delay,fill:'both'});
  running.push(animation);
 }
 function clear() {
  window.clearTimeout(completion);
  window.cancelAnimationFrame(raf);
  running.splice(0).forEach(animation => animation.cancel());
  ink.clearRect(0,0,canvas.width,canvas.height);
  smokeInk.clearRect(0,0,smokeCanvas.width,smokeCanvas.height);
 }
 function point(bounds,box,x=.5,y=.5) {
  return {x:bounds.left-box.left+bounds.width*x,y:bounds.top-box.top+bounds.height*y};
 }
 function turnDoor(kind,swing) {
  const turn = (offset,angle,easing='ease-in-out') =>
   ({offset,transform:`rotateY(${angle}deg)`,easing});
  const frames = kind==='trouble'
   ? [turn(0,0),turn(.13,-4),turn(.23,-2,accelerate),turn(.7,-59,settle),turn(1,openAngle)]
   : [turn(0,0,accelerate),turn(.25,-11,linear),turn(.73,-61,settle),turn(1,openAngle)];
  const delay=kind==='trouble' ? 420 : 90;
  animate(leaf,frames,swing,delay);
  animate(face,[{filter:'brightness(1)'},{filter:'brightness(.86)'}],swing,delay);
 }
 function moveCamera(clip,span) {
  if(!clip.hit) return;
  const frame=(offset,x,y,zoom)=>({offset,transform:`translate(${x}px,${y}px) scale(${zoom})`,easing:settle});
  const cut=clip.hit/span;
  animate(camera,[
   frame(0,0,0,1),frame(cut,0,0,1),frame(cut+.016,-2,2,1.014),
   frame(cut+.037,1,-1,1.009),frame(1,0,0,1)
  ],span);
 }
 function moveCard(kind,card,clip,origin,landing,box,handCard) {
  const x=origin.x-landing.x, y=origin.y-landing.y;
  const width = box.width;
  const frame=(offset,dx,dy,scale,z=0,ry=0,rx=0,opacity=1,easing=settle)=>
   ({offset,opacity,transform:`perspective(700px) translate(${dx}px,${dy}px) rotateZ(${z}deg) rotateY(${ry}deg) rotateX(${rx}deg) scale(${scale})`,easing});
  const end=frame(1,0,0,1);
  const inDark=frame(0,x,y,.23,0,-17,9,0,accelerate);
  const arc=Math.min(width*.095,76);
  const flights={
   monster:[inDark,frame(.18,x*.82,y-6,.43,-7,-14,-5,.85,accelerate),frame(.58,5,7,1.11,4,5,0,1,linear),frame(.75,-2,-4,.975,-2),end],
   curse:[inDark,frame(.26,x-arc*.56,y-arc*.51,.56,-25,42,-5,.92),frame(.56,-arc*.45,-arc*.8,.78,12,-32,4),frame(.84,9,-11,1.027,-7,9,0),end],
   treasure:[inDark,frame(.22,x*.69,y-arc*.55,.55,14,61,-8,.9),frame(.52,arc*.29,-Math.min(63,arc*.91),.88,-15,-26,4),frame(.79,2,5,1.035,3,4,0),end],
   find:[inDark,frame(.42,x*.55,-25,.67,-9,30,4,1),frame(.77,5,0,1.022,3),end],
   dungeon:[inDark,frame(.45,x*.63,y+1,.57,0,-23,9,1),frame(.82,-2,-15,1.016,0,2,-3,1),end],
   loot:[inDark,frame(.33,x*.72,-22,.79,17,-24,3),frame(.63,6,24,.85,-11,10,13),frame(1,Math.min(35,width*.09),box.height*.48,.43,12,18,28,0)],
   trouble:[
    frame(0,-Math.min(119,width*.29),box.height*.46,.44,16,11,35,0),
    frame(.11,x-16,y+8,.52,-18,-29,9,.89),
    frame(.19,x,y,.22,-4,-20,0,0),
    frame(.59,x,y,.22,-4,-20,0,0,accelerate),
    frame(.68,x*.82,y-19,.31,-16,15,-9,.8,accelerate),
    frame(.83,8,9,1.15,10,-8,0,1,linear),
    frame(.9,-3,-6,.97,-4,1,0),end
   ]
  };
  animate(card,flights[kind],clip.travel,clip.launch);
  if (handCard) {
   animate(handCard,[
    {transform:'translateY(0)',opacity:1},
    {transform:'translateY(-13px) rotate(-6deg)',opacity:1,offset:.49},
    {transform:'translateY(-38px) rotate(10deg) scale(.79)',opacity:0}
   ],360);
  }
 }
 function particlesAt(tone,rgb,at,point,count,spread) {
  return Array.from({length:count},(_,i)=>{
   const angle=i*2.39996;
   const size=tone==='fog'?15+(i*11)%39:tone==='glint'?1+(i*7)%5:1+(i*11)%4;
   return {
    tone,rgb,at:at+(i*23)%147,
    x:point.x+Math.cos(angle)*spread*.13,y:point.y+Math.sin(angle)*spread*.07,
    vx:Math.cos(angle)*spread*(.45+(i%11)/15),
    vy:Math.sin(angle)*spread*(tone==='fog'?.17:.42)-(tone==='glint'?46:20),
    size,life:tone==='fog'?690+(i*111)%330:380+(i*127)%480
   };
  });
 }
 function drawMote(particle,elapsed) {
  const age=elapsed-particle.at;
  if (age<0 || age>=particle.life) return;
  const t=age/particle.life;
  const speed=1-(1-t)**2;
  const x=particle.x+particle.vx*speed;
  const y=particle.y+particle.vy*speed+(particle.tone==='ember'?t*t*54:0);
  const alpha=Math.min(1,t*9)*(1-t)**1.7;
  const radius=particle.size*(particle.tone==='fog'?.58+t*1.35:1-t*.64);
  if (particle.tone==='fog' || particle.tone==='wisp') {
   const glow=ink.createRadialGradient(x,y,0,x,y,Math.max(.25,radius*2.8));
   glow.addColorStop(0,`rgba(${particle.rgb},${alpha*(particle.tone==='fog'?.10:.2)})`);
   glow.addColorStop(1,`rgba(${particle.rgb},0)`);
   ink.fillStyle=glow;
   ink.fillRect(x-radius*2.8,y-radius*2.8,radius*5.6,radius*5.6);
  } else {
   ink.strokeStyle=`rgba(${particle.rgb},${alpha*(particle.tone==='dust'?.45:.76)})`;
   ink.lineWidth=particle.tone==='glint'?1:radius;
   ink.beginPath();
   if (particle.tone==='glint') {
    ink.moveTo(x-radius*1.8,y);
    ink.lineTo(x+radius*1.8,y);
    ink.moveTo(x,y-radius*2.7);
    ink.lineTo(x,y+radius*2.7);
   } else {
    ink.moveTo(x,y);
    ink.lineTo(x-particle.vx*(1-t)*.065,y-particle.vy*(1-t)*.065);
   }
   ink.stroke();
  }
 }
 function drawTreasureRibbon(rgb,origin,landing,elapsed,launch,box) {
  const age=elapsed-launch-85;
  const time=610;
  if (age<=0 || age>=time+320) return;
  const head=Math.min(age/time,1);
  const tail=Math.max(0,Math.min(head,(age-310)/time));
  const width=box.width;
  for(let strand=0;strand<3;strand++) {
   ink.beginPath();
   for(let i=0;i<=24;i++) {
    const t=tail+(head-tail)*i/24;
    const swell=Math.sin(Math.PI*t);
    const sway=-Math.min(21,width*.05);
    const x=origin.x+(landing.x-origin.x)*t+sway*swell+strand*4*swell;
    const y=origin.y+(landing.y-origin.y)*t-swell*75+strand*7*swell;
    if(i===0) ink.moveTo(x,y);
    else ink.lineTo(x,y);
   }
   ink.strokeStyle=`rgba(${rgb},${(1-strand*.21)*.51*(1-Math.max(0,age-time)/320)})`;
   ink.lineWidth=(3-strand)*1.45;
   ink.shadowColor=`rgb(${rgb})`;
   ink.shadowBlur=9;
   ink.stroke();
  }
  ink.shadowBlur=0;
 }
 const limit = value => Math.max(0,Math.min(1,value));
 const mix = (a,b,t) => a+(b-a)*t;
 const smooth = value => value*value*(3-2*value);

 function smokeTexture(seed) {
  const texture=document.createElement('canvas');
  const size=108;
  texture.width=texture.height=size;
  const ctx=texture.getContext('2d');
  const image=ctx.createImageData(size,size);
  function noise(x,y) {
   const i=Math.floor(x),j=Math.floor(y);
   const u=smooth(x-i),v=smooth(y-j);
   const hash=(x,y)=>{
    let n=Math.imul(x,374761393)+Math.imul(y,668265263)+seed;
    n=Math.imul(n^(n>>>13),1274126177);
    return ((n^(n>>>16))>>>0)/4294967295;
   };
   return mix(mix(hash(i,j),hash(i+1,j),u),mix(hash(i,j+1),hash(i+1,j+1),u),v);
  }
  for(let y=0;y<size;y++) for(let x=0;x<size;x++) {
   const u=x/(size-1),v=y/(size-1),p=(y*size+x)*4;
   const coarse=noise(u*4,v*4);
   const grain=coarse*.52+noise(u*9,v*9)*.32+noise(u*20,v*20)*.16;
   const radius=Math.hypot(u-.5,(v-.5)*1.04)*2;
   const edge=limit((.95-radius+(coarse-.5)*.44)*1.8)*limit((1-radius)*8);
   const shade=Math.round(7+grain*28+(1-edge)*12);
   image.data[p]=shade;
   image.data[p+1]=Math.round(shade*.94);
   image.data[p+2]=Math.round(shade*1.17+6);
   image.data[p+3]=Math.round(edge*(.57+grain*.43)*255);
  }
  ctx.putImageData(image,0,0);
  return texture;
 }

 function drawCurseGas(card,origin,age) {
  if(age<=0) return;
  const fade=1-smooth(limit((age-760)/770));
  if(fade<=0) return;
  const rect=card.getBoundingClientRect();
  const center=point(rect,stage.getBoundingClientRect());
  const puffScale=Math.max(34,rect.width*.58);
  ink.globalCompositeOperation='source-over';

  function puff(context,index,x,y,size,rotation,alpha) {
   context.save();
   context.globalAlpha=limit(alpha*fade);
   context.translate(x,y);
   context.rotate(rotation);
   context.drawImage(smokeTextures[index%smokeTextures.length],-size*.5,-size*.49,size,size*.98);
   context.restore();
  }
  for(let i=0;i<9;i++) {
   const t=limit((age-i*37)/640);
   if(t===0||t===1) continue;
   const spread=Math.min(47,puffScale*.72);
   const travel=t*.68;
   puff(ink,i,mix(origin.x,center.x,travel)+Math.sin(i*2.4)*spread*t,
    mix(origin.y,center.y,travel)-spread*t+Math.cos(i*2.4)*spread*.37,
    puffScale*(.68+t*1.13),i*.8+t,.8*smooth(limit(t*5))*(1-t));
  }
  for(let i=0;i<28;i++) {
   const t=limit((age-40-(i*53)%515)/(760+(i*97)%610));
   if(t===0||t===1) continue;
   const angle=i*2.39996+t*(i%2?1.55:2.36);
   const front=Math.sin(angle)>0;
   const radius=.86+t*.42;
   const x=center.x+Math.cos(angle)*rect.width*.55*radius;
   const height=(i*37%100-50)/100;
   const y=center.y+height*rect.height*(.88+t*.24)+Math.sin(angle)*puffScale*.24-t*15;
   const size=puffScale*(.67+(i%5)*.145+t*.67);
   const fill=smooth(limit(t*7))*(1-smooth(limit((t-.59)/.41)));
   puff(front?smokeInk:ink,i,x,y,size,angle*.43+i,fill*(front?.72:.97));
  }
 }

 function renderEffects(kind,clip,origin,landing,box,span,card) {
  const dpr=Math.min(1.7,window.devicePixelRatio||1);
  canvas.width=Math.ceil(box.width*dpr);
  canvas.height=Math.ceil(box.height*dpr);
  ink.setTransform(dpr,0,0,dpr,0,0);
  if(kind==='curse') {
   smokeTextures??=[17,239,953].map(smokeTexture);
   smokeCanvas.width=canvas.width;
   smokeCanvas.height=canvas.height;
   smokeInk.setTransform(dpr,0,0,dpr,0,0);
  }
  const at=clip.emerge??clip.launch;
  const spread=Math.min(145,box.width*.25);
  const floor={x:origin.x,y:origin.y+25};
  const dust=particlesAt('fog','158,134,113',clip.emerge?750:470,floor,12,spread*.75);
  const release=kind==='curse'?[]:particlesAt(clip.tone,clip.rgb,at,origin,kind==='treasure'?37:28,spread);
  const impact=clip.hit ? [
   ...particlesAt('fog',clip.rgb,clip.hit-38,landing,10,spread*.69),
   ...particlesAt('ember',clip.rgb,clip.hit,landing,kind==='trouble'?31:20,spread*.79)
  ] : [];
  const arrival=kind==='treasure'
   ? particlesAt('glint',clip.rgb,clip.launch+clip.travel*.63,landing,19,spread*.7)
   : [];
  const all=[...dust,...release,...impact,...arrival];
  const start=performance.now();
  function draw(now) {
   const elapsed=now-start;
   ink.clearRect(0,0,box.width,box.height);
   ink.globalCompositeOperation='screen';
   if(kind==='treasure') drawTreasureRibbon(clip.rgb,origin,landing,elapsed,clip.launch,box);
   all.forEach(particle=>drawMote(particle,elapsed));
   if(kind==='curse') {
    smokeInk.clearRect(0,0,box.width,box.height);
    drawCurseGas(card,origin,elapsed-clip.launch+75);
   }
   if(elapsed<span) raf=window.requestAnimationFrame(draw);
  }
  raf=window.requestAnimationFrame(draw);
 }
 function play(kind,card,handCard,done) {
  const clip=clips[kind];
  const span=doorSceneDuration(kind);
  const box=stage.getBoundingClientRect();
  const origin=point(threshold.getBoundingClientRect(),box,.57,.65);
  const landing=card ? point(card.getBoundingClientRect(),box) : origin;
  turnDoor(kind,clip.swing);
  moveCamera(clip,span);
  if(card) moveCard(kind,card,clip,origin,landing,box,handCard);
  renderEffects(kind,clip,origin,landing,box,span,card);
  completion=window.setTimeout(()=>{done();clear();},span);
 }
 return {play,dispose(){resizeObserver.disconnect();clear()}};
}
