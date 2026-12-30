const assert = require('node:assert/strict');
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const base = process.env.SCENE_URL || 'http://127.0.0.1:5178';

(async () => {
  const browser = await chromium.launch({executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE || undefined});
  try {
    const page = await browser.newPage({viewport:{width:2274,height:1170}, reducedMotion:'reduce'});
    // Simulate missing base canvas copies and lost full-frame ocean uploads.
    await page.addInitScript(() => {
      const proto = CanvasRenderingContext2D.prototype;
      const {drawImage,putImageData} = proto;
      proto.drawImage = function(...args) {
        if (this.canvas.id !== 'landscape') return drawImage.apply(this,args);
      };
      proto.putImageData = function(...args) {
        if (this.canvas.id !== 'jellyfish') return putImageData.apply(this,args);
      };
    });
    for (const route of ['', 'experiences', 'projects', 'writing', 'tech-blog', 'life']) {
      await page.goto(base+'/'+route);
      await page.waitForFunction(() => document.documentElement.dataset.sceneReady === 'true');
      assert.match(await page.locator('main').evaluate(el => getComputedStyle(el).backgroundImage), /\.webp/, route);
      assert.equal(await page.locator('#landscape').evaluate(el => el.getContext('2d').getImageData(100,100,1,1).data[3]),0,route);
    }
    await page.goto(base+'/research');
    await page.waitForFunction(() => {
      const c = document.querySelector('#jellyfish');
      const data = c.getContext('2d').getImageData(0,0,c.width,c.height).data;
      let bright = 0;
      for (let i=0;i<data.length;i+=4) if (data[i+1]>160) bright++;
      return bright > 500;
    });
    console.log('Passed: six base paintings and bright ocean glyphs without canvas copies.');
  } finally { await browser.close(); }
})().catch(error => {console.error(error); process.exitCode=1;});
