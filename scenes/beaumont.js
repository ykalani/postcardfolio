import {startScene} from './scene-painter.js';
const clamp = (value, low = 0, high = 1) => Math.max(low, Math.min(high, value));
const blossom = (r, g, b) => clamp((r - g - 3) / 19) * clamp((b - g + 7) / 17) * clamp((r - 90) / 70) * clamp((b - r * .65) / 28);
const needle = (r, g, b) => clamp((g - r * .99 - 1) / 18) * clamp((g - b * 1.03) / 16) * clamp((205 - g) / 55);

function paintedFoliage(painting, pixels, W, region) {
  const layer = document.createElement('canvas'); layer.width = region.w; layer.height = region.h;
  const c = layer.getContext('2d');
  c.drawImage(painting, region.x, region.y, region.w, region.h, 0, 0, region.w, region.h);
  const image = c.getImageData(0, 0, region.w, region.h);
  const stemX=region.x+region.w*.5-region.anchorX,stemY=region.y+region.h*.65-region.anchorY;
  for (let y = 0; y < region.h; y++) for (let x = 0; x < region.w; x++) {
    const local = (y * region.w + x) * 4;
    const at = ((region.y + y) * W + region.x + x) * 4;
    const r = pixels[at], g = pixels[at + 1], b = pixels[at + 2];
    const edge = Math.min(x, y, region.w - x - 1, region.h - y - 1);
    let material = needle(r, g, b);
    if(region.kind === 'blossom') {
      const localX=region.x+x-region.anchorX,localY=region.y+y-region.anchorY;
      const along=clamp((localX*stemX+localY*stemY)/(stemX*stemX+stemY*stemY));
      const stemDistance=Math.hypot(localX-along*stemX,localY-along*stemY);
      const woody=Math.max(r,g,b)<145&&Math.abs(r-g)<24&&b<g*1.15&&stemDistance<14;
      material=blossom(r,g,b)>.045||woody?1:0;
    }
    image.data[local + 3] *= material * clamp(edge / 8);
  }
  c.putImageData(image, 0, 0);
  if(region.kind === 'blossom') {
    // Include the broad painted edges around the source petals and attached twigs.
    const mask=document.createElement('canvas');mask.width=region.w;mask.height=region.h;
    const m=mask.getContext('2d');m.filter='blur(3px)';m.drawImage(layer,0,0);
    const coverage=m.getImageData(0,0,region.w,region.h);
    c.drawImage(painting,region.x,region.y,region.w,region.h,0,0,region.w,region.h);
    const pigment=c.getImageData(0,0,region.w,region.h);
    for(let at=3;at<pigment.data.length;at+=4)pigment.data[at]=clamp((coverage.data[at]-8)/28)*255;
    c.putImageData(pigment,0,0);
  }
  return {...region, layer};
}

function branchBackground(painting, foliage, W, H) {
  const background=document.createElement('canvas');background.width=W;background.height=H;
  const c=background.getContext('2d');
  for(const branch of foliage)if(branch.kind==='blossom')c.drawImage(branch.layer,branch.x,branch.y);
  const mask=c.getImageData(0,0,W,H).data;
  c.clearRect(0,0,W,H);c.drawImage(painting,0,0);
  const pigment=c.getImageData(0,0,W,H),original=new Uint8ClampedArray(pigment.data);
  const nearest=new Int32Array(W*H).fill(-1),queue=new Int32Array(W*H);
  let head=0,tail=0;
  // Propagate nearby background pigment into the resting silhouettes, once at bake time.
  for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){
    const at=y*W+x;
    if(mask[at*4+3])continue;
    if([at-1,at+1,at-W,at+W].some(p=>mask[p*4+3])){nearest[at]=at;queue[tail++]=at;}
  }
  while(head<tail){
    const at=queue[head++],x=at%W;
    for(const next of [x?at-1:-1,x<W-1?at+1:-1,at-W,at+W]){
      if(next<0||next>=W*H||!mask[next*4+3]||nearest[next]>=0)continue;
      nearest[next]=nearest[at];queue[tail++]=next;
    }
  }
  for(let at=0;at<W*H;at++)if(mask[at*4+3]&&nearest[at]>=0){
    const alpha=mask[at*4+3]/255;
    for(let channel=0;channel<3;channel++)pigment.data[at*4+channel]=original[at*4+channel]*(1-alpha)+original[nearest[at]*4+channel]*alpha;
  }
  c.putImageData(pigment,0,0);return background;
}

const focusX = .445, focusY = .47;
const towerOutline=[[647,69],[663,91],[672,151],[708,166],[716,186],[755,185],[770,225],[784,350],[804,470],[819,570],[840,755],[826,900],[568,900],[549,800],[550,477],[558,394],[580,349],[586,241],[607,196],[624,183],[629,116]];

// Match the painting's cover crop so only the masonry and camera accept taps.
const towerMap = document.querySelector('#tower-map');
if (towerMap) {
  const note = document.querySelector('#tower-note');
  const xs = towerOutline.map(([x])=>x), ys = towerOutline.map(([,y])=>y);
  const left = Math.min(...xs), top = Math.min(...ys);
  const span = Math.max(...xs)-left, rise = Math.max(...ys)-top;
  const points = towerOutline.map(([x,y])=>`${100*(x-left)/span}% ${100*(y-top)/rise}%`);
  towerMap.style.setProperty('--outline', `polygon(${points.join(',')})`);
  new ResizeObserver(([{contentRect: {width, height}}]) => {
    const scale = Math.max(width / 1600, height / 1000);
    const w = width / scale, h = height / scale;
    const x = clamp(1600 * focusX - w / 2, 0, 1600 - w);
    const y = clamp(1000 * focusY - h / 2, 0, 1000 - h);
    Object.assign(towerMap.style, {
      left: (left-x)*scale+'px', top: (top-y)*scale+'px',
      width: span*scale+'px', height: rise*scale+'px'
    });
    note.style.setProperty('--tower-right', (left+span-x)*scale+'px');
    note.style.setProperty('--tower-pin', (top+rise*.44-y)*scale+'px');
    towerMap.hidden = false;
  }).observe(towerMap.closest('main'));

  function toggleNote(open) {
    note.hidden = !open;
    towerMap.setAttribute('aria-expanded', String(open));
  }
  towerMap.addEventListener('click', ()=>toggleNote(note.hidden));
  function dismiss() {
    toggleNote(false);
    towerMap.focus({preventScroll:true});
  }
  note.querySelector('button').addEventListener('click', dismiss);
  document.addEventListener('keydown', event=>{
    if (!note.hidden && event.key==='Escape') dismiss();
  });
  function outside(event) {
    if (!note.hidden && !towerMap.contains(event.target) && !note.contains(event.target)) toggleNote(false);
  }
  document.addEventListener('click', outside);
  document.addEventListener('focusin', outside);
}

async function refineTower({ctx,pixels,sourcePixels,random,W,H}){
  const mask=document.createElement('canvas');mask.width=W;mask.height=H;
  const m=mask.getContext('2d');
  m.beginPath();towerOutline.forEach(([x,y],i)=>i?m.lineTo(x,y):m.moveTo(x,y));m.closePath();m.fill();
  const alpha=m.getImageData(0,0,W,H);
  for(let y=60;y<905;y++)for(let x=540;x<850;x++){
    const at=(y*W+x)*4,r=sourcePixels[at],g=sourcePixels[at+1],b=sourcePixels[at+2];
    // Keep foreground needles/petals and sky openings in their original broad paint.
    const foliage=blossom(r,g,b)>.08||needle(r,g,b)>.08;
    const sky=b>r*1.04&&b>g*.98&&r+g+b>360;
    const inset=x>630&&x<765&&y>190&&y<425;
    if((foliage&&!inset)||sky)alpha.data[at+3]=0;
  }
  m.putImageData(alpha,0,0);
  const x=540,y=60,w=310,h=845,samples=new Uint8ClampedArray(w*h*4);
  for(let yy=0;yy<h;yy++)for(let xx=0;xx<w;xx++)samples.set(pixels.subarray(((y+yy)*W+x+xx)*4,((y+yy)*W+x+xx)*4+4),(yy*w+xx)*4);
  const detail=document.createElement('canvas');detail.width=w;detail.height=h;
  const {paintBrushwork}=await import('./brush-painting.js');
  await paintBrushwork({ctx:detail.getContext('2d'),pixels:samples,width:w,height:h,random,scale:.75,pigmentStep:12,angle:(xx,yy)=>yy+y<420?1.55:Math.abs(Math.sin((yy+y)*.17))>.75?.02:1.55,skip:(xx,yy)=>!alpha.data[((y+yy)*W+x+xx)*4+3]});
  const d=detail.getContext('2d');d.globalCompositeOperation='destination-in';d.drawImage(mask,x,y,w,h,0,0,w,h);
  ctx.drawImage(detail,x,y);
  const focus=document.createElement('canvas');focus.width=w;focus.height=h;
  const f=focus.getContext('2d');f.filter='blur(2px)';
  f.beginPath();f.ellipse(700-x,407-y,39,48,0,0,Math.PI*2);f.fill();
  f.beginPath();[[603,590],[718,610],[721,754],[604,733]].forEach(([xx,yy],i)=>i?f.lineTo(xx-x,yy-y):f.moveTo(xx-x,yy-y));f.closePath();f.fill();
  f.filter='none';f.globalCompositeOperation='destination-in';f.drawImage(mask,x,y,w,h,0,0,w,h);
  const coverage=f.getImageData(0,0,w,h).data;
  const verify=new URLSearchParams(location.search).has('check-detail');
  const before=verify?ctx.getImageData(x,y,w,h).data:null;
  const fine=document.createElement('canvas');fine.width=w;fine.height=h;
  const fc=fine.getContext('2d');
  // Finer marks belong only to the clock face and the carved stone panel.
  await paintBrushwork({ctx:fc,pixels:samples,width:w,height:h,random,scale:.25,pigmentStep:12,
    angle:(xx,yy)=>yy+y<500?Math.atan2(yy+y-407,xx+x-700)+Math.PI/2:1.55,
    skip:(xx,yy)=>!coverage[(yy*w+xx)*4+3]});
  fc.globalCompositeOperation='destination-in';fc.drawImage(focus,0,0);ctx.drawImage(fine,x,y);
  if(verify){
    const after=ctx.getImageData(x,y,w,h).data,report={clock:0,relief:0,leaked:0};
    for(let at=0;at<after.length;at+=4)if(after[at]!==before[at]||after[at+1]!==before[at+1]||after[at+2]!==before[at+2]){
      if(!coverage[at+3])report.leaked++;
      else report[Math.floor(at/4/w)+y<500?'clock':'relief']++;
    }
    window.beaumontDetailReport=report;
  }
  return mask;
}

function prepare({painting, pixels, W, H, random}) {
  const foliage = [
    {kind:'blossom',x:229,y:34,w:278,h:283,anchorX:345,anchorY:40,strength:.85,phase:.1},
    {kind:'blossom',x:411,y:139,w:194,h:271,anchorX:462,anchorY:138,strength:.65,phase:1.3},
    {kind:'blossom',x:18,y:155,w:250,h:354,anchorX:45,anchorY:174,strength:.85,phase:2.1},
    {kind:'blossom',x:969,y:0,w:380,h:297,anchorX:1319,anchorY:110,strength:.85,phase:1.1},
    {kind:'blossom',x:1079,y:270,w:366,h:348,anchorX:1402,anchorY:360,strength:1,phase:2.5},
    {kind:'blossom',x:1368,y:453,w:232,h:287,anchorX:1490,anchorY:467,strength:1.05,phase:3.3},
    {kind:'blossom',x:925,y:636,w:360,h:309,anchorX:1255,anchorY:711,strength:1.1,phase:4.3},
    {kind:'needle',x:65,y:362,w:298,h:349,anchorX:223,anchorY:434,strength:.72,phase:.4},
    {kind:'needle',x:286,y:466,w:325,h:310,anchorX:333,anchorY:579,strength:.8,phase:2.2},
    {kind:'needle',x:435,y:661,w:248,h:216,anchorX:522,anchorY:720,strength:.7,phase:3.8},
    {kind:'needle',x:824,y:89,w:270,h:329,anchorX:1007,anchorY:119,strength:.5,phase:4.8},
    {kind:'needle',x:1261,y:660,w:339,h:306,anchorX:1515,anchorY:799,strength:.7,phase:5.9},
  ].map(region => paintedFoliage(painting, pixels, W, region));
  const petals=[];
  for(let i=0;i<64;i++){
    const branch=foliage[i%7];let x,y;
    for(let attempt=0;attempt<80;attempt++){
      x=branch.x+random()*branch.w;y=branch.y+random()*branch.h;
      const at=((y|0)*W+(x|0))*4;
      if(blossom(pixels[at],pixels[at+1],pixels[at+2])>.38)break;
    }
    petals.push({x,y,phase:random(),duration:12+random()*10,fall:350+random()*450,
      drift:80+random()*170,size:3+random()*3,turn:random()*6.28,tone:i%3});
  }
  return {foliage,petals,background:branchBackground(painting,foliage,W,H)};
}

function draw({ctx, t, state, wind}) {
  ctx.drawImage(state.background,0,0);
  for (const branch of state.foliage) {
    const delayed = t - branch.x * .0013;
    const gust = Math.sin(delayed * .73) * .47 + wind * .5;
    const rustle = Math.sin(t * 2.6 + branch.phase) * .085 + Math.sin(t * 4.1 + branch.phase * 2) * .035;
    const flowering = branch.kind === 'blossom';
    const strength = branch.strength * (flowering && branch.anchorX < 600 ? 1.8 : 1);
    const bend = (flowering ? Math.sin(t*.95-branch.x*.001+branch.phase*.2)*.75+Math.sin(t*1.8+branch.phase)*.15 : gust+rustle) * strength;
    ctx.save(); ctx.translate(branch.anchorX, branch.anchorY);
    // A shear pivots the photographed cluster around its fixed woody attachment.
    ctx.transform(1, 0, bend * (flowering ? .01 : .016), 1, 0, 0);
    ctx.rotate(bend * (flowering ? .065 : .0025));
    ctx.globalAlpha = flowering ? 1 : .93;
    ctx.drawImage(branch.layer, branch.x - branch.anchorX, branch.y - branch.anchorY);
    ctx.restore();
  }
  for(const petal of state.petals){
    const age=(t/petal.duration+petal.phase)%1,flutter=Math.sin(t*2.3+petal.turn);
    const x=petal.x+age*petal.drift+Math.sin(age*10+petal.turn)*24*age;
    const y=petal.y+age*petal.fall;
    ctx.save();ctx.globalAlpha=clamp(age/.07)*clamp((1-age)/.18)*.94;
    ctx.translate(x,y);ctx.rotate(age*7+petal.turn+flutter*.5);
    ctx.scale(.4+Math.abs(Math.cos(t*1.7+petal.turn))*.6,1);
    ctx.fillStyle=['#f1a7c3','#ffd0db','#d77ca9'][petal.tone];
    ctx.beginPath();ctx.moveTo(-petal.size,0);ctx.quadraticCurveTo(-petal.size,-petal.size,0,-petal.size*.7);
    ctx.quadraticCurveTo(petal.size*1.5,-petal.size*.2,petal.size*.6,petal.size*.5);
    ctx.quadraticCurveTo(0,petal.size, -petal.size,0);ctx.fill();
    ctx.strokeStyle='rgba(255,226,231,.65)';ctx.lineWidth=.7;ctx.beginPath();ctx.moveTo(-petal.size*.6,0);ctx.lineTo(petal.size*.5,-petal.size*.3);ctx.stroke();ctx.restore();
  }
}

startScene({
  liveVersion:9,
  id:'beaumont', guide:'assets/beaumont/guide.webp', cache:'assets/beaumont/painting-v9.webp',
  background:'#7b8d72', focusX, focusY, initialScroll:.25,
  grade:(r, g, b, x, y) => {
    const light = r * .3 + g * .55 + b * .15;
    const flower=blossom(r,g,b),pine=needle(r,g,b);
    const front=Math.max(flower,pine);
    const architecture=x>545&&x<850?clamp((r-g+16)/42)*clamp((r-b+20)/50):0;
    return [r*(.87+front*.15-architecture*.08)+light*.06+12-front*8+architecture*10,
      g*(.87+front*.13-architecture*.08)+light*.06+12-front*9+architecture*13,
      b*(.84+front*.1-architecture*.08)+light*.08+12-front*11+architecture*19];
  },
  angle:(x, y) => x > 545 && x < 850 && y > 70 && y < 920 ? 1.56 : -.7 + Math.sin(x * .015 + y * .008) * .55,
  prepare, draw, refine:refineTower,
});
