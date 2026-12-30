const W = 1600, H = 1000;

function imageAt(url) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error(`Could not load ${url}`));
    image.src = url;
  });
}

export async function startScene(options) {
  const liveVersion = options.liveVersion ?? 1;
  const terrain = document.querySelector('#landscape');
  const motion = document.querySelector('#motion');
  const context = terrain.getContext('2d');
  const air = motion.getContext('2d');
  const painting = document.createElement('canvas');
  const source = document.createElement('canvas');
  painting.width = source.width = W;
  painting.height = source.height = H;
  const brush = painting.getContext('2d', {alpha: false});
  let displayImage;
  let state, pixels, ready = false, prepared = false, scale, ox, oy;
  let seed = 4176, elapsed = 0, previous = 0, lastDraw = 0;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const random = () => {
    seed |= 0; seed = seed + 0x6D2B79F5 | 0;
    let value = Math.imul(seed ^ seed >>> 15, 1 | seed);
    value = value + Math.imul(value ^ value >>> 7, 61 | value) ^ value;
    return ((value ^ value >>> 14) >>> 0) / 4294967296;
  };

  function draw() {
    const width = terrain.clientWidth, height = terrain.clientHeight;
    air.clearRect(0, 0, width, height);
    if (!prepared || !options.draw) return;
    air.save(); air.translate(ox, oy); air.scale(scale, scale);
    options.draw({ctx: air, t: elapsed, state, painting, W, H,
      wind: Math.sin(elapsed * .65) * .65 + Math.sin(elapsed * 1.7) * .18});
    air.restore();
  }

  function fit() {
    const width = innerWidth, height = document.querySelector('main').clientHeight;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    scale = Math.max(width / W, height / H);
    ox = Math.min(0, Math.max(width - W * scale, width * .5 - W * scale * (options.focusX ?? .5)));
    oy = Math.min(0, Math.max(height - H * scale, height * .5 - H * scale * (options.focusY ?? .5)));
    for (const canvas of [terrain, motion]) {
      canvas.width = Math.round(width * dpr); canvas.height = Math.round(height * dpr);
      canvas.getContext('2d').setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    if (displayImage) {
      terrain.parentElement.style.background = `url("${displayImage.src}") ${ox}px ${oy}px / ${W*scale}px ${H*scale}px no-repeat`;
    } else {
      context.fillStyle = options.background || '#38483f'; context.fillRect(0, 0, width, height);
      if (ready) context.drawImage(painting, ox, oy, W * scale, H * scale);
    }
    draw();
  }

  function prepare() {
    seed = 7921;
    state = options.prepare?.({painting, source, pixels, random, W, H});
    prepared = true;
    document.documentElement.dataset.sceneReady = 'true';
    document.documentElement.dataset.sceneLive = 'true';
    document.documentElement.dataset.sceneComplete = 'true';
    draw();
  }

  async function paint() {
    seed = 4176;
    const graded = new Uint8ClampedArray(pixels.length);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const at = (y * W + x) * 4;
      const r = pixels[at], g = pixels[at + 1], b = pixels[at + 2];
      const light = r * .3 + g * .55 + b * .15;
      const color = options.grade ? options.grade(r, g, b, x, y) :
        [r * .83 + light * .1 + 11, g * .83 + light * .1 + 10, b * .8 + light * .12 + 10];
      graded[at] = color[0]; graded[at + 1] = color[1]; graded[at + 2] = color[2];
    }
    const {paintBrushwork} = await import('./brush-painting.js');
    await paintBrushwork({ctx:brush,pixels:graded,width:W,height:H,random,
      angle:options.angle,background:options.background||'#c6c1ad'});
    const verifyDetail = new URLSearchParams(location.search).has('check-detail');
    const beforeDetail = verifyDetail && options.refine ? brush.getImageData(0,0,W,H).data : null;
    const detailMask = await options.refine?.({ctx:brush,pixels:graded,sourcePixels:pixels,random,W,H});
    if(beforeDetail && detailMask){
      const after=brush.getImageData(0,0,W,H).data,mask=detailMask.getContext('2d').getImageData(0,0,W,H).data;
      let changed=0,leaked=0;
      for(let at=0;at<after.length;at+=4)if(after[at]!==beforeDetail[at]||after[at+1]!==beforeDetail[at+1]||after[at+2]!==beforeDetail[at+2]){changed++;if(!mask[at+3])leaked++;}
      window.sceneDetailReport={changed,leaked};
    }
    ready=true;
    prepare(); fit();
    return painting;
  }

  async function loadGuide() {
    const guide = await imageAt(options.guide);
    const ratio = Math.max(W / guide.naturalWidth, H / guide.naturalHeight);
    source.getContext('2d', {willReadFrequently: true}).drawImage(guide,
      (W - guide.naturalWidth * ratio) / 2, (H - guide.naturalHeight * ratio) * (options.sourceY ?? .5),
      guide.naturalWidth * ratio, guide.naturalHeight * ratio);
    pixels = source.getContext('2d').getImageData(0, 0, W, H).data;
  }
  window.exportPainting = () => painting.toDataURL('image/webp', .9);
  window.paintLandscape = async () => {if (!pixels) await loadGuide(); return paint();};
  window.seekScene = seconds => {elapsed = seconds; draw();};
  window.pauseScene = paused => {window.scenePaused = paused;};
  window.exportSceneAssets = () => {
    if (!prepared) throw new Error('Prepare the authoring scene before exporting');
    const entries = [], seen = new Map();
    function encode(value, key) {
      if (value === painting) return {$painting:true};
      if (value instanceof HTMLCanvasElement) {
        if (key === 'water') return {$blank:[value.width,value.height]};
        if (seen.has(value)) return seen.get(value);
        const record = {$sprite:[], width:value.width, height:value.height};
        seen.set(value,record); entries.push({canvas:value,record}); return record;
      }
      if (Array.isArray(value)) return value.map(item=>encode(item));
      if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([name,item])=>[name,encode(item,name)]));
      return value;
    }
    const metadata = {version:1,id:options.id,state:encode(state)};
    let x=0,y=0,row=0;
    for (const {canvas,record} of entries) {
      if (x+canvas.width+4>2048) {x=0;y+=row+4;row=0;}
      record.$sprite=[x+2,y+2,canvas.width,canvas.height];
      x+=canvas.width+4;row=Math.max(row,canvas.height);
    }
    const atlas=document.createElement('canvas');atlas.width=2048;atlas.height=y+row+4;
    const ac=atlas.getContext('2d');
    for(const {canvas,record} of entries)ac.drawImage(canvas,record.$sprite[0],record.$sprite[1]);
    const fallback=document.createElement('canvas');fallback.width=800;fallback.height=500;
    fallback.getContext('2d').drawImage(painting,0,0,800,500);
    return {metadata,atlas:atlas.toDataURL('image/webp',.93),fallback:fallback.toDataURL('image/webp',.85)};
  };
  function hydrate(value, atlas) {
    if (value?.$painting) return painting;
    if (value?.$blank || value?.$sprite) {
      const canvas=document.createElement('canvas');
      [canvas.width,canvas.height]=value.$blank||[value.width,value.height];
      if(value.$sprite)canvas.getContext('2d').drawImage(atlas,...value.$sprite,0,0,canvas.width,canvas.height);
      return canvas;
    }
    if(Array.isArray(value))return value.map(item=>hydrate(item,atlas));
    if(value&&typeof value==='object')return Object.fromEntries(Object.entries(value).map(([key,item])=>[key,hydrate(item,atlas)]));
    return value;
  }
  fit();new ResizeObserver(fit).observe(document.querySelector('main'));
  const authoring = new URLSearchParams(location.search).has('repaint');
  try {
    if (authoring) {await loadGuide();await paint();}
    else {
      try {displayImage=await imageAt(options.cache);}
      catch {displayImage=await imageAt(new URL(liveVersion === 1 ? 'fallback.webp' : `fallback-v${liveVersion}.webp`,new URL(options.cache,location.href)).href);}
      brush.drawImage(displayImage,0,0,W,H);
      ready=true;fit();document.documentElement.dataset.sceneReady='true';
      // Show finished art before fetching its prebuilt masks and painted cutouts.
      await new Promise(requestAnimationFrame);
      try {
        const assetBase=new URL(options.cache,location.href);
        const [response,atlas]=await Promise.all([fetch(new URL(`live-v${liveVersion}.json`,assetBase)),imageAt(new URL(`live-v${liveVersion}.webp`,assetBase).href)]);
        if(!response.ok)throw new Error('Live metadata unavailable');
        const metadata=await response.json();
        if(metadata.version!==1||metadata.id!==options.id)throw new Error('Invalid live metadata');
        state=hydrate(metadata.state,atlas);prepared=true;draw();
        document.documentElement.dataset.sceneLive='true';document.documentElement.dataset.sceneComplete='true';
      } catch {prepared=false;draw();document.documentElement.dataset.sceneLive='static';}
    }
  } catch (error) {
    document.documentElement.dataset.sceneReady='error';
    const notice=document.createElement('p');notice.className='scene-error';
    notice.textContent='The painting could not load. Please try again.';
    document.querySelector('main').append(notice);console.error(error);
  }
  function tick(now) {
    if (!document.hidden && !reduced.matches && !window.scenePaused && prepared) {
      if (previous) elapsed += Math.min((now - previous) / 1000, .1);
      if (now - lastDraw > 32) { draw(); lastDraw = now; }
    }
    previous = now; requestAnimationFrame(tick);
  }
  reduced.addEventListener('change', draw);
  document.addEventListener('visibilitychange', () => { previous = 0; });
  requestAnimationFrame(tick);
}
