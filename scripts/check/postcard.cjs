const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const base = process.env.SCENE_URL || 'http://127.0.0.1:5178';
const output = process.env.QA_OUTPUT || path.join(require('node:os').tmpdir(), 'postcardfolio-card-qa');
fs.mkdirSync(output, {recursive:true});
(async () => {
  const browser = await chromium.launch();
  try {
    for (const width of [1600,390]) {
      const page = await browser.newPage({viewport:{width,height:width===390?844:1000}});
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      for (const route of ['', 'about']) {
        await page.goto(`${base}/${route}`);
        await page.waitForFunction(() => document.documentElement.dataset.postcardReady === 'true' && document.documentElement.dataset.cloudPhase === 'idle');
        const card = page.locator('.postcard');
        await card.evaluate(async el => {await Promise.all(el.getAnimations().map(a=>a.finished));});
        assert.equal(await card.isVisible(),true,`${route || 'home'}: postcard opens in front`);
        assert.equal(await card.locator('h2').innerText(),'Yash Kalani');
        assert.equal(await card.locator('.postcard-stamp img').count(),1);
        assert.equal(await card.locator('.about-bio').count(),0);
        assert.equal(await page.locator('.content-slip').count(),0);
        if (route === 'about') assert.equal(await card.locator('.about-links a').count(),15);
        else assert.equal(await card.locator('p').count(),0,'Home has no biography');
        assert.equal(await page.isVisible('#profiles'),route === 'about');
        assert.equal(await page.isVisible('#memory'),width===390);
        assert.equal(await page.isVisible('#falls'),width!==390);
        const viewer = page.locator('#photo-viewer');
        assert.ok(!await viewer.isVisible());
        if(width===390) {
          assert.ok(await page.isVisible('#memory img'));
          await page.screenshot({path:path.join(output,`stamp-${route || 'home'}.png`)});
        } else {
          const falls = page.locator('#falls');
          assert.equal(await falls.innerText(),'feel the falls!');
          for(const action of ['close','escape','outside']) {
            if(action==='escape') await falls.press('Enter');
            else await falls.click();
            assert.ok(await viewer.evaluate(el=>el.matches(':modal')));
            const image = viewer.locator('img');
            await image.evaluate(el=>el.decode());
            const rect = await image.boundingBox();
            assert.ok(rect.height>600 && Math.abs(rect.x+rect.width/2-width/2)<2 && Math.abs(rect.y+rect.height/2-500)<2);
            if(action==='close') {
              await page.screenshot({path:path.join(output,`photo-${route || 'home'}.png`)});
              await image.click();
              await viewer.getByRole('button',{name:'Close photo'}).click();
            } else if(action==='escape') await page.keyboard.press('Escape');
            else await page.mouse.click(20,20);
            await page.waitForSelector('#falls:focus');
            assert.ok(!await viewer.isVisible());
          }
        }
        await page.click('#flip');
        await card.evaluate(async el=>Promise.all(el.getAnimations().map(a=>a.finished)));
        assert.equal(await page.isVisible('#profiles'),route !== 'about');
        if(width===390) continue;
        const box = await card.boundingBox();
        assert.ok(box.x>=0&&box.x+box.width<=width&&box.y>=0&&box.y+box.height<page.viewportSize().height,'Card fits the viewport');
        assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
        assert.equal(await page.locator('#put-away').evaluate(el=>{const r=el.getBoundingClientRect();return document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.closest('button')===el;}),true,'Close control is in front');
        await page.evaluate(()=>{window.pauseScene(true);window.seekScene(0);});
        await page.screenshot({path:path.join(output,`${route || 'home'}-${width}-t0.png`)});
        await page.evaluate(()=>window.seekScene(6));
        await page.screenshot({path:path.join(output,`${route || 'home'}-${width}-t6.png`)});
        await page.locator('#put-away').click();
        assert.equal(await card.isVisible(),false);
        assert.equal(await page.locator('#show-postcard').evaluate(el=>el===document.activeElement),true);
        await page.locator('#show-postcard').press('Enter');
        assert.equal(await card.isVisible(),true);
        assert.equal(await page.locator('#put-away').evaluate(el=>el===document.activeElement),true);
      }
      await page.goto(base+'/bookshelf');
      const shelf = page.locator('.books');
      const exit = shelf.getByRole('button',{name:/^Exit, Voice, and Loyalty by /});
      const brains = shelf.getByRole('button',{name:/^A Thousand Brains by /});
      const exitHash = '#exit-voice-and-loyalty';
      const brainsHash = '#a-thousand-brains';
      const note = page.locator('#book-note');
      async function checkSelection(hash) {
        await page.waitForURL(base+'/bookshelf'+hash);
        const selected = shelf.locator('[aria-pressed=true]');
        assert.equal(await selected.count(),hash ? 1 : 0);
        assert.equal(await note.isVisible(),Boolean(hash));
        if (!hash) return;
        assert.equal(await selected.getAttribute('data-slug'),hash.slice(1));
        const title = await note.locator('#book-title').innerText();
        const details = await note.locator('.book-details').innerText();
        if (hash === exitHash) {
          assert.equal(title,'Exit, Voice, and Loyalty');
          assert.equal(details,'By: Alberto Hirschman - Read: December 29, 2025 - Rating: 7/10');
          assert.match(await note.locator('#book-notes').innerText(),/^Useful commentary/);
        } else {
          assert.equal(title,'A Thousand Brains');
          assert.equal(details,'By: Jeff Hawkins');
          assert.equal(await note.locator('#book-notes').textContent(),'');
          assert.equal(await note.locator('#book-sample').isVisible(),false);
        }
      }
      async function captureShelf(name) {
        await page.mouse.move(0,0);
        await page.waitForFunction(()=>document.querySelector('.books').getAnimations({subtree:true}).length===0);
        await page.screenshot({path:path.join(output,name+'-'+width+'.png'),fullPage:true});
      }
      assert.equal(await exit.evaluate(el=>el===el.parentElement.firstElementChild),true);
      await exit.click();
      await checkSelection(exitHash);
      await captureShelf('books-note');
      await brains.click();
      await checkSelection(brainsHash);
      await captureShelf('books');
      await brains.click();
      await checkSelection('');
      await page.goBack();
      await checkSelection(brainsHash);
      await page.goBack();
      await checkSelection(exitHash);
      await exit.click();
      await checkSelection('');
      await page.goto('about:blank');
      await page.goto(base+'/bookshelf'+exitHash);
      await checkSelection(exitHash);
      if(width===390) {
        assert.deepEqual(errors,[]);
        await page.close();
        continue;
      }
      await page.getByRole('link',{name:'home',exact:true}).click();
      await page.waitForURL(`${base}/`);
      await page.waitForFunction(()=>document.documentElement.dataset.postcardReady==='true');
      assert.equal(await page.locator('.postcard').isVisible(),true,'Navigation home restores its postcard');
      assert.deepEqual(errors,[]);
      await page.close();
    }
    console.log(JSON.stringify({passed:true,output,checks:'Home and About postcards, 15 profiles without biography, foreground controls, desktop/mobile fit, motion screenshots, hide/show, focus, bookshelf notes, history, deep links and navigation'}));
  } finally {await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
