(() => {
  const canvas = document.getElementById("jellyfish");
  const button = document.getElementById("motion");
  const ctx = canvas.getContext("2d");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const { sin, cos, PI, sqrt } = Math;
  const texture = (x, y) => { const n = sin(x * 127.1 + y * 311.7) * 43758.5453123; return n - Math.floor(n); };
  const bands = new Map();
  let width, height, size;
  let travel = 0;
  let time = 0;
  let last = null;
  let frame;
  let playing = !reduced.matches;

  // Reserve space for the contours first. Fade the passing strand as it
  // approaches another glyph, without snapping the motion to a text grid.
  function mark(x, y, char, ink) {
    const row = Math.floor(y / size);
    for (let r = row - 1; r <= row + 1; r++) {
      const band = bands.get(r);
      if (!band) continue;
      for (const other of band) {
        const gap = Math.max(Math.abs(x - other.x) / 0.64, Math.abs(y - other.y)) / size;
        if (gap < .72) ink *= 1 - Math.min(.85, (.72 - gap) * 3.2, other.ink * 2);
      }
    }
    if (ink < 0.06) return;
    if (!bands.has(row)) bands.set(row, []);
    bands.get(row).push({ x, y, ink });
    ctx.globalAlpha = Math.min(1, ink * 1.22);
    ctx.fillStyle = ink > .85 ? "#f5e0ac" : ink > .48 ? "#d5bd88" : "#a5b596";
    ctx.fillText(char, x, y);
  }

  function bell(radius, height, pulse) {
    // The front folds read as a continuous scalloped edge. A paler row
    // behind them shows through the dome.
    const half = Math.round(178 / (size * 0.61));
    for (const side of [1, -1]) {
      for (let i = -half; i <= half; i++) {
        const u = i / half;
        const a = side * Math.acos(u);
        const fold = sin(13 * a + 0.45 * pulse);
        const y = 28 * sin(a) + 6 * fold;
        mark(radius * u, y, fold > 0.45 ? "o" : fold < -0.45 ? "*" : "+",
          side === 1 ? 0.98 : 0.48);
        if (side === 1) mark(radius * u, y - size, i % 2 ? "=" : "~", 0.68);
      }
    }

    const arc = Math.round(PI * 145 / size);
    for (let i = 1; i < arc; i++) {
      const a = PI * i / arc;
      const edge = Math.abs(cos(a)) < 0.38 ? "-" : cos(a) > 0 ? "\\" : "/";
      mark(radius * cos(a), -height * sin(a), i % 3 ? edge : "*", 0.95);
    }

    // Each row follows a latitude on the dome. Its letters stay attached
    // to the same patch of tissue as the rim contracts.
    const rows = Math.round(205 / size);
    for (let row = 1; row < rows; row++) {
      const v = row / rows;
      const spread = sqrt(1 - (1 - v) ** 2);
      const count = Math.round(half * spread);
      for (let i = 1 - count; i < count; i++) {
        const u = i / count;
        const depth = sqrt(1 - u * u);
        const rib = cos(15 * Math.asin(u) + v * 1.6);
        const grain = sin(row * 84 + i * 73) * cos(row * 41 - i * 7);
        const x = radius * spread * u;
        const y = (v - 1) * height + 28 * v * depth + 4 * v * rib;
        const tone = 0.42 * (1 - v) ** 2 + 0.63 * rib ** 10 + 0.32 * u ** 6 + 0.15 * grain + 0.14 * sin(v * 35 + u * 9);
        if (tone < 0) continue;
        mark(x, y, ".:;~+*oO#%@"[Math.min(10, Math.floor(tone * 10))], Math.min(0.94, 0.42 + tone));
      }
    }
  }

  function trails(radius, phase) {
    for (let i = 0; i < 29; i++) {
      const root = (i - 14) / 15;
      const ribbon = i > 7 && i < 21 && i % 3 === 0;
      const length = 380 - 110 * root ** 2 + 49 * cos(i * 3.6) - (ribbon ? 58 : 0);
      const seed = i * 2.4;
      let previousX = radius * root;
      for (let step = 0; step * size < length; step++) {
        const d = step * size;
        const f = d / length;
        // The stroke travels down each strand, lagging behind the bell.
        const wave = phase - d / 59 + seed;
        const current = 40 * sin(d / 74 - time * 0.64) + 21 * cos(wave);
        const x = root * (radius - 42 * f) + current * sin(f * 2.1)
          + 8 * sin(2 * wave) + 6 * sin(seed + d / 17 - time * 0.9);
        const y = d + 12 * sin(seed) + 4 * sin(wave);
        const ink = (1 - f ** 6) * (0.75 + 0.18 * cos(wave));
        if (ribbon) {
          const twist = wave * 2 + 0.4 * sin(d / 13);
          const width = 24 * (1 - f) * cos(twist);
          mark(x + width, y + 8 * sin(twist), "*", ink);
          mark(x - width, y - 8 * sin(twist), "o", ink);
          mark(x, y, step % 3 ? ":" : "#", ink * 0.9);
        } else {
          const dx = (x - previousX) / size;
          const stroke = dx > 0.28 ? "\\" : dx < -0.28 ? "/" : "|";
          mark(x, y, (step + i) % 2 ? ":" : stroke, ink);
          previousX = x;
        }
      }
    }
  }

  function jelly() {
    const phase = time * 1.62;
    const pulse = ((1 - cos(phase + 0.46 * sin(phase))) / 2) ** 2;
    const radius = 178 - 32 * pulse;
    ctx.translate(22 + 10 * sin(time * 0.56), -111 + 12 * cos(phase - 0.6));
    ctx.rotate(0.18 + 0.08 * sin(time * 0.57));
    bell(radius, 145 + 14 * pulse, pulse);
    trails(radius, phase);
  }

  function ray() {
    // A travelling wave along each fin lifts the tips after the shoulders.
    const beat = time * 1.15;
    ctx.rotate(-0.18 + 0.07 * sin(beat / 2));
    const steps = Math.round(215 / (size * 0.61));
    for (const side of [-1, 1]) {
      for (let i = 0; i <= steps; i++) {
        const u = i / steps;
        const sweep = sin(beat - 2.4 * u + side * 0.27);
        const x = side * 218 * u * (0.94 - 0.06 * sweep);
        const lift = (48 * sweep + 16) * u ** 2;
        const front = -87 + 57 * u - 48 * sin(PI * u) + lift;
        const back = front + (161 + 52 * sin(PI * u * 2)) * (1 - u) ** 1.2;
        const eye = Math.abs(i - steps * 0.16) < 0.5;
        mark(x, front, eye ? "@" : i % 3 ? "=" : "+", 0.98);
        mark(x, back, side < 0 ? "\\" : "/", 0.82);
        for (let j = 1; front + j * size < back; j++) {
          const y = front + j * size;
          const stripe = cos(u * 25 + j * 0.8 + side * 0.4);
          const spot = texture(i, j) > 0.86 && u > 0.15;
          mark(x, y, spot ? "o" : stripe > 0.7 ? "%" : stripe > 0.25 ? "+" : stripe < -0.4 ? "." : ":",
            spot ? 0.93 : 0.64 + stripe * 0.25);
        }
      }
      // Paired cephalic fins.
      const tips = Math.round(46 / size);
      for (let i = 1; i <= tips; i++) {
        mark(side * (23 - i), -94 - size * i, side < 0 ? "(" : ")", 0.96);
      }
    }
    for (let d = 0; d < 1; d += size / 185) {
      const x = 129 * d ** 2 + 29 * d * sin(beat - 4 * d);
      const y = 59 + 91 * sin(d * 1.8);
      mark(x, y, d < 0.3 ? "|" : d < 0.57 ? "\\" : "~", 0.9 - 0.52 * d);
    }
  }

  // Articulated shoal: curved silhouettes, scale rows, eyes and forked tails.
  const fish = [
    [-140,-74,.62], [12,-80,1], [153,-45,.72], [-82,-11,.88],
    [83,8,.84], [-160,70,.65], [-26,70,1], [166,83,.54],
    [-177,-12,.38], [122,-97,.36], [31,122,.47], [195,-2,.4]
  ];

  function school() {
    for (let i = 0; i < fish.length; i++) {
      const [cx, cy, depth] = fish[i];
      const phase = time * 3.3 + i * 4;
      const x = cx + 12 * sin(phase * .36), y = cy + 9 * cos(phase * .45);
      const length = 83 * depth, half = 22 * depth;
      for (let a = -length / 2; a <= length / 2; a += size * .64) {
        const u = a / (length / 2);
        const body = half * sqrt(Math.max(0,1-u*u)) * (1+.24*u);
        const bend = 5 * sin(phase + u*3) * (1-u)*.5;
        for (let b = -body; b <= body; b += size * .88) {
          const v = body ? b/body : 0;
          const eye = u > .47 && u < .8 && Math.abs(b+half*.25) < size*.65;
          const edge = Math.abs(v) > .75;
          const grain = texture(Math.round(a/size),Math.round(b/size));
          mark(x+a,y+b+bend,eye?"@":edge?(v>0?"_":"-"):grain>.66?")":grain>.3?":":".",
            eye?.99:edge?.88:.52+.36*grain);
        }
      }
      for(let a=0;a<22*depth;a+=size*.65) {
        const b=a*.65+3*sin(phase-a*.15);
        mark(x-length/2-a,y-b,">",.84);
        mark(x-length/2-a,y+b,"<",.84);
      }
      for(let a=0;a<half;a+=size*.8) {
        mark(x-a,y-half-a*.48,"/",.76);
        mark(x+a*.5,y+half+a*.35,"\\",.68);
      }
    }
  }
  // Give each animal a separate stretch of water, with room to drift and
  // a strip below the drawing for the corresponding HTML button's label.
  const creatures = [
    { id: "ray", paint: ray, w: 480, h: 330, share: 0.28, speed: 0.29, phase: 1 },
    { id: "jelly", paint: jelly, w: 500, h: 625, share: 0.47, speed: 0.19, phase: -1.35 },
    { id: "school", paint: school, w: 460, h: 305, share: 0.25, speed: 0.39, phase: 2.4 },
  ];
  for (const animal of creatures) {
    animal.target = document.querySelector('[data-creature="' + animal.id + '"]');
  }

  function place() {
    const portrait = width < height * 1.04;
    const margin = Math.min(64, height * 0.11);
    const water = height - 2 * margin;
    const lanes = portrait ? [width,width,width] : [width*.30,width*.40,width*.30];
    const label = 26;
    const available = water - 3 * label;
    let top = margin;
    for (const [i, animal] of creatures.entries()) {
      const { w, h, target } = animal;
      const lane = lanes[i];
      const span = portrait ? available * animal.share + label : water;
      const scale = Math.min(lane * 0.98 / w, (span - label) * (portrait ? 0.95 : 0.95) / h);
      const drift = travel * animal.speed + animal.phase;
      const bw = Math.min(lane - 4, Math.max(164, w * scale));
      const bh = h * scale + label;
      const x = (portrait ? 0 : lanes.slice(0,i).reduce((a,b)=>a+b,0)) + (lane - bw) *
        (0.5 + 0.38 * sin(drift));
      const y = top + (span - bh) * (0.5 + 0.35 * sin(drift - 1.8)) - (animal.id === "school" ? Math.min(25, height * .028) : 0);
      Object.assign(animal, { x, y, bw, bh, scale });
      if (target) {
        target.style.left = x + "px";
        target.style.top = y + "px";
        target.style.width = bw + "px";
        target.style.height = bh + "px";
      }
      if (portrait) top += span;
    }
  }

  // A deep, engraved seascape. Stippled water and reef stay behind the
  // specimens, with independent near and distant current motion.
  const reef = document.createElement("canvas");
  const rc = reef.getContext("2d");

  function makeReef() {
    reef.width = Math.round(width);
    reef.height = Math.round(height);
    rc.textAlign = "center";
    rc.textBaseline = "middle";
    const step = width < 600 ? 7 : 8;
    rc.font = (step+2) + "px monospace";
    for(let y=step; y<height; y+=step) {
      for(let x=step*.5; x<width; x+=step*.77) {
        const u=x/width, v=y/height;
        const edge = Math.abs(u-.5)*2;
        const floor = (width<600?.93:.88) + .035*sin(u*18) + .025*cos(u*37) - .13*edge**4;
        const grain=texture(x,y);
        const slope=v-floor;
        const shaft = Math.max(0,cos(u*16+v*4.6))**9 * Math.max(0,1-v*1.2);
        const ridge = .5+.5*cos(slope*103 + sin(u*58)*1.8);
        let opacity=0, glyph=".";
        if(slope>0) {
          opacity=.19+.25*grain+.22*ridge;
          glyph=".:;,~+*#"[Math.floor((grain*.58+ridge*.4)*8)];
        } else if(grain<.105+shaft*.18) {
          opacity=.09+.40*shaft+.18*grain+edge*.05;
          glyph=grain<.025?"*":grain<.07?":":".";
        }
        if(opacity) {
          rc.fillStyle=slope>0?"#a38962":"#829b98";
          rc.globalAlpha=opacity;
          rc.fillText(glyph,x,y);
        }
      }
    }
  }

  function currents() {
    ctx.globalAlpha=1;
    ctx.drawImage(reef,0,0,width,height);
    ctx.font = '10px monospace';
    ctx.fillStyle = "#728f80";
    // Undulating striations open into loops instead of regular straight rows.
    const count = Math.ceil(height / 46);
    for (let row = 0; row <= count; row++) {
      const depth = .5+.5*sin(row*17);
      const spacing=9+depth*5;
      const steps=Math.ceil(width/spacing)+3;
      for(let i=0;i<steps;i++){
        const x=(i*spacing+time*(3+depth*10))%(steps*spacing)-spacing;
        const a=x/145+row*1.3-time*.14;
        const y=row*height/count+sin(a)*46+cos(x/63-row*.18)*17;
        const grain=texture(i,row);
        if(grain<.3) continue;
        let ink=(.15+.2*depth)*(.65+.35*cos(a+row));
        for(const animal of creatures) {
          const dx=Math.abs(x-animal.x-animal.bw/2)-animal.bw/2;
          const dy=Math.abs(y-animal.y-animal.bh/2)-animal.bh/2;
          ink*=Math.max(.2,Math.min(1,(Math.max(dx,dy)+30)/65));
        }
        if(ink<.035)continue;
        ctx.globalAlpha=ink;
        ctx.fillText(grain>.96?"o":grain>.79?"~":grain>.55?"-":".",x,y);
      }
    }

    // Surface caustics: fractured arches taper into the water like
    // the reflected ceiling of a submerged grotto.
    ctx.font='10px monospace';
    ctx.fillStyle="#a0b9ac";
    for(let row=0;row<7;row++){
      for(let x=0;x<=width;x+=8){
        const u=x/width;
        const side=Math.abs(u-.5)*2;
        const a=u*PI*7+row*.62-time*.12;
        const y=height*(.078+row*.02)+sin(a)*36+cos(a*2.1)*12+side*row*4;
        const grain=texture(x,row);
        if(grain<.22 || y<65)continue;
        ctx.globalAlpha=(.12+.22*side)*(1-row/9)*(.55+.45*grain);
        ctx.fillText(grain>.85?"*":grain>.63?"~":cos(a)>.5?"/":"-",x,y);
      }
    }
    // Fine rising bubble threads, spaced irregularly across the water.
    for(let i=0;i<(width<600?7:15);i++){
      const base=texture(i,56)*width;
      for(let j=0;j<12;j++){
        const y=height*(.14+.64*texture(i,57))-(time*(4+i%3)+j*19)%220;
        if(y<72)continue;
        const x=base+10*sin(j*.65+time*.4+i);
        ctx.globalAlpha=.11+.17*texture(i,j+60);
        ctx.fillText(j%5===0?"O":j%3===0?"o":".",x,y);
      }
    }
    // Branching gorgonians and ribbons of kelp frame the foreground.
    const stems=width<600?16:35;
    for(let i=0;i<stems;i++){
      const side=i%2?1:-1;
      const spread=texture(i,7);
      const rootX=width*(.5+side*(.5-.46*spread));
      const edge=Math.abs(rootX/width-.5)*2;
      const rootY=height*((width<600?1.02:.96)-.08*edge+.045*texture(i,4));
      const length=height*(.04+.19*edge**3+.16*texture(i,8))*(width<600?.7:1);
      const lean=(texture(i,3)-.5)*length*.7;
      ctx.fillStyle=i%3?"#8b9c7d":"#b49a6e";
      const branch=i%4===0;
      for(let d=0;d<length;d+=7){
        const f=d/length;
        const px=rootX+lean*f+18*f*sin(f*5-time*.55+i);
        const py=rootY-d;
        const alpha=(.35+.35*edge)*(1-f*.5);
        ctx.globalAlpha=alpha;
        ctx.fillText(branch?"|":f>.6?"/":")",px,py);
        if(branch&&d%21===0){
          const wing=24*(1-f)*(.5+texture(i,d));
          for(let b=5;b<wing;b+=6){
            ctx.globalAlpha=alpha*.8;
            ctx.fillText("/",px+b,py-b*.83);
            ctx.fillText("\\",px-b,py-b*.83);
            if(b>10){ctx.fillText(".",px+b+3,py-b*1.4);ctx.fillText(".",px-b-3,py-b*1.4);}
          }
        }else if(!branch&&d%14===0){
          const side=sin(f*9+i)>0?1:-1;
          for(let b=5;b<(1-f)*23;b+=6)
            ctx.fillText(side===1?")":"(",px+side*b,py-b*.42);
        }
      }
    }

    // A pair of sea fans in the foreground. Radial paths fork into a delicate
    // lattice of punctuation, rather than drawing a solid vector silhouette.
    for(const side of [-1,1]) {
      const ox=width*(side===-1?.075:.93), oy=height*(width<600?.99:.91);
      const scale=Math.min(width/6,height*.15)/120;
      ctx.fillStyle=side===-1?"#bc9b72":"#839d88";
      for(let arm=0;arm<17;arm++){
        const angle=(arm-8)*.135;
        const length=108+23*cos(angle*3)+9*sin(arm*8);
        for(let d=0;d<length;d+=6){
          const f=d/length;
          const a=angle+sin(time*.5+f*3)*.055*f;
          const x=ox+sin(a)*d*scale, y=oy-cos(a)*d*scale;
          ctx.globalAlpha=(.25+.21*f)*(1-.35*Math.abs(angle));
          ctx.fillText(arm%2?":":"+",
            x,y);
          if(d>22&&d%18===0)for(let k=-1;k<=1;k+=2)for(let b=5;b<24*(1.1-f);b+=7){
            ctx.globalAlpha=.26+.14*(1-f);
            ctx.fillText(k===1?"/":"\\",x+k*b*scale,y-b*.62*scale);
          }
        }
      }
    }

    // Shell whorls etched into the sand; their ribs catch the pale light.
    for(let i=0;i<(width<600?2:5);i++){
      const ox=width*(.11+.79*texture(i,87)), oy=height*(.91+.063*texture(i,88));
      const radius=(12+24*texture(i,89))*Math.min(1,width/650);
      ctx.font='9px monospace';
      ctx.fillStyle="#d4b181";
      for(let a=0;a<PI*4.5;a+=.15){
        const r=radius*Math.exp((a-PI*4.5)*.17);
        const x=ox+cos(a)*r, y=oy+sin(a)*r*.66;
        ctx.globalAlpha=.35+.21*cos(a);
        ctx.fillText(a%1.2>.6?":":")",x,y);
      }
    }
    // Tiny distant medusae; each glows gently at a different depth.
    const drifters=width<600?7:14;
    ctx.font='9px monospace';
    ctx.fillStyle="#acaf87";
    for(let i=0;i<drifters;i++){
      const x=(texture(i,21)*width+time*(2+texture(i,22)*3))%width;
      const y=height*(.15+.63*texture(i,23))+11*sin(time*.45+i*3);
      const opacity=.18+.21*texture(i,24);
      ctx.globalAlpha=opacity;
      ctx.fillText(".-^-.",x,y);
      ctx.fillText("'~:'",x,y+7);
      for(let j=0;j<3;j++)for(let k=1;k<5;k++)
        ctx.fillText(k%2?":":";",x+(j-1)*8+3*sin(time*.7-k+i),y+7+k*7);
    }
    ctx.globalAlpha=1;
  }
  function draw() {
    if (width < 100 || height < 180) return;
    ctx.clearRect(0, 0, width, height);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#dece99";
    place();
    currents();
    for (const animal of creatures) {
      const { x, y, bw, scale, h, paint } = animal;
      bands.clear();
      // Limit the number of letters, not just their pixel size, on phones.
      size = paint === school
        ? Math.min(19, Math.max(8, 7.9 / scale))
        : Math.min(26, Math.max(9, 8.2 / scale));
      ctx.save();
      ctx.translate(x + bw / 2, y + h * scale / 2);
      ctx.scale(scale, scale);
      ctx.font = `${size}px "DejaVu Sans Mono", monospace`;
      paint();
      ctx.restore();
    }
  }

  function resize() {
    ({ width, height } = canvas.getBoundingClientRect());
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    makeReef();
    draw();
  }

  function tick(now) {
    const delta = last === null ? 0 : Math.min(0.1, (now - last) / 1000);
    time += delta;
    if (!document.body.dataset.inspect) travel += delta;
    last = now;
    draw();
    frame = requestAnimationFrame(tick);
  }

  function sync() {
    cancelAnimationFrame(frame);
    last = null;
    button.textContent = playing ? "Pause motion" : "Play motion";
    if (playing && !document.hidden) frame = requestAnimationFrame(tick);
  }

  button.addEventListener("click", () => {
    playing = !playing;
    sync();
  });
  reduced.addEventListener("change", () => {
    playing = !reduced.matches;
    sync();
  });
  document.addEventListener("visibilitychange", sync);
  window.addEventListener("resize", resize);
  new ResizeObserver(resize).observe(canvas);
  resize();
  sync();
})();
