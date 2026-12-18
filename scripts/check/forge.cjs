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
  let repairs = 0;
  page.on('pageerror', error => errors.push(error.name));
  page.setDefaultTimeout(8000);
  if (!live) await page.route('**/api/forge', async route => {
    const {query,previous,viewport} = route.request().postDataJSON();
    assert.deepEqual(viewport,width === 1280 ? {width:876,height:595} : {width:372,height:557});
    if (query === 'Timeout') return;
    if (!previous) await new Promise(resolve => setTimeout(resolve, 850));
    const title = previous ? 'Updated' : query;
    let content = '<html data-icon="calculator"><title>' + title + '</title><body><button onclick="this.textContent++">0</button>' +
      '<script>const c=document.createElement("canvas");c.width=innerWidth;c.height=innerHeight;c.getContext("2d").getImageData(0,0,c.width,c.height);' +
      'localStorage.setItem("step",1);document.onkeydown=e=>{if(e.key==="ArrowUp")document.querySelector("button").click()}</script></body></html>';
    if (query.startsWith('Fix the ReferenceError')) repairs++;
    if (query === 'Broken' || query === 'Bad edit' || previous.includes('<title>Bad edit</title>')) {
      content = '<html><title>' + query + '</title><body><script>missingFunction()</script></body></html>';
    }
    return route.fulfill({contentType:'text/event-stream',body:'data: '+JSON.stringify({choices:[{delta:{content}}]})+'\n\ndata: [DONE]\n\n'});
  });
  await page.goto(base + '/yashOS/');
  const dock = page.locator('footer button');
  const frame = page.frameLocator('iframe:visible');
  await page.locator('#build input').waitFor();
  await page.waitForTimeout(320);
  await shot('start');
  assert.equal(await dock.count(),1);
  if (!live) {
    const field = page.getByRole('combobox');
    const options = page.getByRole('option');
    await field.fill('ca');
    assert.equal(await options.count(),4);
    await field.press('ArrowDown');
    await shot('autocomplete');
    await field.press('Tab');
    assert.equal(await field.inputValue(),'Calculator');
    await field.fill('fru');
    assert.equal(await options.first().innerText(),'Fruit slicing game');
    await field.press('Escape');
    assert.equal(await field.inputValue(),'fru');
    assert.equal(await field.getAttribute('aria-expanded'),'false');
    await field.fill('an unmatched custom idea');
    assert.equal(await options.count(),0);
  }
  async function generate(prompt, edit = false) {
    await page.locator('#build input').fill(prompt);
    const response = page.waitForResponse(r => r.url().endsWith('/api/forge') && r.request().method()==='POST',{timeout:60000});
    const start = Date.now();
    await page.locator('#build input').press('Enter');
    if (!live && !edit) {
      await page.locator('#finding').waitFor();
      await shot('finding');
      await page.waitForTimeout(280);
      await shot('moving');
    }
    assert.equal((await response).status(),200);
    await page.waitForFunction(()=>!document.querySelector('#build input').readOnly,null,{timeout:60000});
    if (live) console.log('Search took',Date.now()-start,'ms');
    assert.equal(await page.locator('main output').innerText(),'');
    if (!edit) {
      await page.locator('#library button:visible').waitFor();
      await page.waitForTimeout(320);
      if (!live) assert.equal(await page.locator('#library button:visible .app-icon').innerText(),'🧮');
      await shot('result');
      if (width === 390) await page.locator('#library button:visible').click();
      else await page.keyboard.press('Enter');
      await page.locator('main').evaluate(el => Promise.all(el.getAnimations().map(a=>a.finished.catch(()=>{}))));
    }
  }
  await generate(live ? 'Create a counter with exactly one button. Its label is 0 initially. Each click increments the numeric button label by one. Title it Counter.' : 'Counter');
  const button = frame.getByRole('button').first();
  await button.waitFor();
  if (live) await button.click();
  else {
    const child = await (await page.locator('iframe:visible').elementHandle()).contentFrame();
    await child.waitForFunction(()=>document.hasFocus(),null,{timeout:3000});
    await page.keyboard.press('ArrowUp');
    assert.equal(await button.innerText(),'1');
  }
  await button.click();
  await shot('counter');
  assert.equal(await button.innerText(),'2');
  if (!live) {
    await generate('Counter');
    assert.equal(await dock.count(),3);
    await page.locator('summary').first().click();
    await page.locator('#edit').click();
    await generate('Edit',true);
    assert.equal(await dock.count(),3);
    await page.locator('summary').first().click();
    await page.locator('#pin').click();
    assert.equal(await page.locator('footer button:visible').count(),2);
    await page.locator('summary').first().click();
    await page.locator('#pin').click();
    assert.equal(await page.locator('footer button:visible').count(),3);
    await dock.nth(1).click();
    assert.equal(await button.innerText(),'2');
    await dock.first().click();
    await shot('library');
    await page.locator('#view').click();
    assert.equal(await page.locator('#library.list button').count(),2);
    await page.locator('[title="Minimize"]').click();
    await page.waitForTimeout(140);
    await shot('minimizing');
    await page.locator('main').waitFor({state:'hidden'});
    await dock.nth(2).click();
    assert.equal(await button.innerText(),'0');
    assert.deepEqual(errors,[]);
    await generate('Broken');
    assert.equal(repairs,1);
    assert.equal(await dock.count(),4);
    await button.click();
    assert.equal(await button.innerText(),'1');
    await page.locator('summary').first().click();
    await page.locator('#edit').click();
    await page.locator('#build input').fill('Bad edit');
    await page.locator('#build input').press('Enter');
    await page.getByText(/still failed to start/).waitFor();
    assert.equal(repairs,2);
    assert.equal(await button.innerText(),'1');
    assert.equal(await page.locator('iframe').count(),3);
    assert.deepEqual(errors.splice(0),['ReferenceError','ReferenceError','ReferenceError']);
    if (width === 1280) {
      await page.locator('#build input').fill('Timeout');
      await page.evaluate(() => {
        const field = document.querySelector('#build input');
        const observer = new MutationObserver(() => {
          if (field.readOnly) performance.mark('search-start');
          else {
            performance.measure('search-wait','search-start');
            observer.disconnect();
          }
        });
        observer.observe(field,{attributeFilter:['readonly']});
      });
      await page.locator('#build input').press('Enter');
      await page.getByText(/Search took too long/).waitFor({timeout:10500});
      const elapsed = await page.evaluate(() => performance.getEntriesByName('search-wait')[0].duration);
      console.log('Stalled search stopped after',elapsed,'ms');
      assert.ok(elapsed <= 10000);
      assert.equal(await dock.count(),4);
      assert.equal(await page.locator('#build input').isEditable(),true);
    }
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

