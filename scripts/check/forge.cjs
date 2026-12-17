const assert = require('node:assert/strict');
const path = require('node:path');
const os = require('node:os');
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const base = process.env.SCENE_URL || 'http://127.0.0.1:5173';
const live = process.argv.includes('--live');

async function check(browser, width) {
  const page = await browser.newPage({viewport:{width,height:820},deviceScaleFactor:1});
  const shot = name => page.screenshot({path:path.join(os.tmpdir(), 'forge-' + width + '-' + name + '.png')});
  const errors = [];
  page.on('pageerror', error => errors.push(error.name));
  page.setDefaultTimeout(8000);
  if (!live) await page.route('**/api/forge', route => {
    if (route.request().method() === 'GET') return route.fulfill({json:{configured:true,provider:'GPT-OSS 120B'}});
    const {query,previous} = route.request().postDataJSON();
    const title = previous ? 'Updated' : query;
    const content = '<html><title>' + title + '</title><body><button onclick="this.textContent++">0</button>' +
      '<script>localStorage.setItem("step",1);document.onkeydown=e=>{if(e.key==="ArrowUp")document.querySelector("button").click()}</script></body></html>';
    return route.fulfill({contentType:'text/event-stream',body:'data: '+JSON.stringify({choices:[{delta:{content}}]})+'\n\ndata: [DONE]\n\n'});
  });
  await page.goto(base + '/yashOS/');
  const dock = page.locator('footer button');
  const frame = page.frameLocator('iframe:visible');
  await page.locator('#connection.ready').waitFor();
  await shot('start');
  assert.equal(await dock.count(),1);
  async function generate(prompt) {
    await page.locator('textarea').fill(prompt);
    const response = page.waitForResponse(r => r.url().endsWith('/api/forge') && r.request().method()==='POST',{timeout:60000});
    await page.locator('#run').click();
    assert.equal((await response).status(),200);
    await page.waitForFunction(()=>!document.querySelector('textarea').readOnly,null,{timeout:60000});
    assert.equal(await page.locator('main output').innerText(),'');
  }
  await generate(live ? 'Create a counter with exactly one button. Its label is 0 initially. Each click increments the numeric button label by one. Title it Counter.' : 'Counter');
  const button = frame.getByRole('button').first();
  await button.waitFor();
  if (live) await button.click();
  else await page.keyboard.press('ArrowUp');
  await button.click();
  await shot('counter');
  assert.equal(await button.innerText(),'2');
  if (!live) {
    await dock.first().click();
    await generate('Notes');
    await generate('Edit');
    assert.equal(await dock.count(),3);
    await dock.nth(1).click();
    assert.equal(await button.innerText(),'2');
    await dock.first().click();
    await shot('library');
    await page.locator('[title="Minimize"]').click();
    await dock.nth(2).click();
    assert.equal(await button.innerText(),'0');
  }
  assert.deepEqual(errors,[]);
  console.log(width, 'counter incremented twice, Dock entries:', await dock.count());
  await page.close();
}

(async()=>{
  const browser=await chromium.launch({executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE});
  try { for(const width of live ? [1280] : [1280,390]) await check(browser,width); }
  finally { await browser.close(); }
})();

