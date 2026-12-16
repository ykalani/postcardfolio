// Run against the local dev server. PLAYWRIGHT_MODULE may point to an existing Playwright installation.
const sharp=require('sharp');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const manifest='assets/yosemite-live-brush3.json';

// Both full and branch-only bakes finish with the same editable paint layer.
async function bakeBough(metadata,atlases){
  const matches=metadata.foreground.flatMap(group=>group.canopy
    .filter(patch=>patch.upper).map(patch=>({name:group.atlas,patch})));
  assert.equal(matches.length,1,'Expected one upper branch');
  const [{name,patch}]=matches;
  const [x,y,w,h]=patch.rect;
  const file=path.join('assets',name);
  const source=atlases ? Buffer.from(atlases[name].split(',')[1],'base64') : fs.readFileSync(file);
  const {data,info:{width,height,channels}}=await sharp(source).ensureAlpha().raw().toBuffer({resolveWithObject:true});
  assert(x>=0 && y>=0 && x+w<=width && y+h<=height);
  const sprite=await sharp('assets/yosemite-pine-bough-brush3.svg')
    .resize(w,h,{fit:'fill'}).ensureAlpha().raw().toBuffer();
  // Replace entire rows of the sprite, including holes and pixels erased by edits.
  for(let row=0;row<h;row++){
    sprite.copy(data,((y+row)*width+x)*4,row*w*4,(row+1)*w*4);
  }
  // Mirror the ten-pixel occlusion grid in scenes/yosemite.js.
  assert.equal(patch.cols*10,w);
  patch.mask=Array.from({length:patch.cols*(h/10)},(_,i)=>{
    const sx=(i%patch.cols)*10+5,sy=Math.floor(i/patch.cols)*10+5;
    return sprite[(sy*w+sx)*4+3]>120 ? 1 : 0;
  });
  assert(patch.mask.some(Boolean),'Empty branch');
  const output=await sharp(data,{raw:{width,height,channels}}).webp({lossless:true,exact:true}).toBuffer();
  assert((await sharp(output).raw().toBuffer()).equals(data),'Atlas did not round-trip exactly');
  fs.writeFileSync(file,output);
  fs.writeFileSync(manifest,JSON.stringify(metadata));
  console.log('Updated',name,patch.rect);
  return name;
}

(async()=>{
  if(process.argv.includes('--bough-only'))return bakeBough(JSON.parse(fs.readFileSync(manifest)));
  const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
  const browser=await chromium.launch({executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE||undefined});
  try{
    const page=await browser.newPage({viewport:{width:1600,height:1000}});
    await page.goto((process.env.SCENE_URL||'http://localhost:5173/')+'?bake=1',{waitUntil:'networkidle'});
    await page.waitForFunction(()=>document.documentElement.dataset.sceneReady==='true',null,{timeout:90000});
    if(!process.argv.includes('--foreground-only'))await page.evaluate(()=>window.paintLandscape());
    if(!process.argv.includes('--foreground-only'))fs.writeFileSync(path.join('assets','yosemite-terrain-brush3.webp'),Buffer.from((await page.evaluate(()=>window.exportPainting())).split(',')[1],'base64'));
    const assets=await page.evaluate(()=>window.exportSceneAssets());
    const curtain=await page.evaluate(()=>window.exportCloudCurtain());
    const write=(name,data)=>fs.writeFileSync(path.join('assets',name),Buffer.from(data.split(',')[1],'base64'));
    write('yosemite-display-brush3.webp',assets.display);
    const boughAtlas=await bakeBough(assets.metadata,assets.atlases);
    for(const [name,data] of Object.entries(assets.atlases)){
      if(name!==boughAtlas)write(name,data);
    }
    write('cloud-curtain-p1.webp',curtain);
    console.log(JSON.stringify({canopy:assets.metadata.foreground.reduce((sum,group)=>sum+group.canopy.length,0),looseLeaves:assets.metadata.looseLeaves.length,
      files:['yosemite-display-brush3.webp',...Object.keys(assets.atlases),'cloud-curtain-p1.webp','yosemite-live-brush3.json'].map(name=>({name,bytes:fs.statSync('assets/'+name).size}))}));
  }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
