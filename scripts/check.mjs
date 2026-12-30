import assert from 'node:assert/strict';
import {readFile, access, readdir} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';

const pageScenes = {
  'index.html': 'yosemite',
  'experiences.html': 'hawaii-volcanoes',
  'projects.html': 'great-sand-dunes',
  'writing.html': 'sleeping-bear',
  'tech-blog.html': 'beaumont',
  'life.html': 'banff'
};
const scenes = [['great-sand-dunes','guide.webp',12],['hawaii-volcanoes','guide.jpg',5],['banff','guide.webp',7],['sleeping-bear','guide.webp',12],['beaumont','guide.webp',9]];
const root = new URL('../', import.meta.url);
const scripts = [];
for (const dir of ['scenes', 'ui', 'scripts', 'research']) {
  for (const file of await readdir(new URL(dir + '/', root), {recursive:true})) {
    if (/\.[cm]?js$/.test(file)) scripts.push(dir + '/' + file);
  }
}
for (const script of scripts) {
  const result = spawnSync(process.execPath,['--check',script],{cwd:root,encoding:'utf8'});
  assert.equal(result.status,0,`${script}: ${result.stderr}`);
}
for (const [scene,guide,version] of scenes) for (const file of [guide,`painting${version===1?'':'-v'+version}.webp`,`fallback${version===1?'':'-v'+version}.webp`,`live-v${version}.json`,`live-v${version}.webp`,'CREDITS.md']) {
  await access(new URL(`assets/${scene}/${file}`,root));
}
const assets = new URL('assets/', root);
for (const file of await readdir(assets, {recursive:true})) {
  if (!/\.svg$/i.test(file)) continue;
  const svg = (await readFile(new URL(file, assets), 'utf8')).replace(/<!--[\s\S]*?-->/g, '');
  assert.match(svg, /<svg\b[^>]*>[\s\S]*<\/svg>/, file + ': missing SVG root');
  assert.match(svg, /<path\b[^>]*?\sd\s*=\s*["']\s*[Mm]\s*[-+]?(?:\d|\.\d)/, file + ': missing vector path data');
  assert.doesNotMatch(svg, /<(?:[\w.-]+:)?(?:image|feImage|foreignObject)\b|data:\s*image\/|;base64\s*,|url\([^)]*\.(?:png|jpe?g|webp|gif|avif|bmp)\b/i, file + ': embedded or linked raster');
}
await access(new URL('assets/banff/lake-lousie.avif',root));
await access(new URL('assets/yosemite-guide.jpg',root));
await access(new URL('assets/yosemite-pine-bough.png',root));
await access(new URL('assets/yosemite-terrain-brush3.webp',root));
await access(new URL('assets/yosemite-display-brush3.webp',root));
const live = JSON.parse(await readFile(new URL('assets/yosemite-live-brush3.json',root),'utf8'));
assert.equal(live.version,2,'Yosemite live atlas schema');
assert.equal(live.skyline.length,1600,'Yosemite skyline length');
const upper=live.foreground.flatMap(group=>group.canopy).filter(patch=>patch.upper);
assert.equal(upper.length,1,'One painted upper branch');
assert.equal(upper[0].mask.length,upper[0].cols*26,'Upper branch visibility mask');
assert.ok(upper[0].mask.some(Boolean),'Upper branch has visible needles');
assert.ok(live.looseLeaves.length<=8&&live.looseLeaves.every(leaf=>leaf.x<190),'Only the pine sheds loose leaves');
for (const name of [live.atlas,...live.foreground.map(group=>group.atlas),'cloud-curtain-p1.webp']) {
  await access(new URL('assets/'+name,root));
}
for (const page of [...Object.keys(pageScenes),'credits.html','research.html']) {
  const html = await readFile(new URL(page,root),'utf8');
  if (page === 'life.html') {
    const images = html.replace(/<!--[\s\S]*?-->/g, '').match(/<img\b[^>]*>/g) ?? [];
    for (const part of ['trail-post', 'trail-pika-body', 'trail-pika-head']) {
      const image = images.find(tag => tag.includes('class="' + part + '"'));
      const name = part === 'trail-post' ? 'post-source-brush-v6' : 'pika-source-brush-v7';
      assert.equal(image?.match(/\ssrc="([^"]+)"/)?.[1], 'assets/banff/' + name + '.svg', part + ': expected bookshelf SVG');
    }
  }
  const ids = [...html.matchAll(/id="([^"]+)"/g)].map(match=>match[1]);
  assert.equal(new Set(ids).size,ids.length,`${page}: unique IDs`);
  const scene = pageScenes[page];
  if (scene) {
    assert.ok(html.includes(`src="scenes/${scene}.js"`),`${page}: correct scene`);
    assert.deepEqual([...html.matchAll(/data-cloud-link[^>]*>([^<]+)</g)].map(match=>match[1]),['home','experience','projects','yashstack','tech blog','life'],`${page}: destination order`);
    assert.equal([...html.matchAll(/data-cloud-link/g)].length,6,`${page}: six destinations`);
    assert.equal([...html.matchAll(/aria-current="page"/g)].length,1,`${page}: one current destination`);
  }
  for (const [,reference] of html.matchAll(/(?:src|href)="([^"]+)"/g)) {
    if (/^(?:https?:|mailto:|#)/.test(reference)) continue;
    let target = reference.split(/[?#]/)[0];
    if (target==='yashOS/' || target==='/yashOS/') continue;
    if (target==='./') target='index.html';
    if (/^(projects|experiences|writing|tech-blog|life)$/.test(target)) target+='.html';
    await access(new URL(target.replace(/^\//,''),root));
  }
}
const researchHTML = await readFile(new URL('research.html', root), 'utf8');
const rendererPaths = researchHTML.match(/renderer\.src = location\.protocol === "file:" \? "\.\/([^"]+)" : "\/([^"]+)";/);
assert.ok(rendererPaths, 'Research renderer paths are declared');
assert.equal(rendererPaths[1], rendererPaths[2], 'Local and deployed research renderer paths match');
await access(new URL(rendererPaths[1], root));
const routing = JSON.parse(await readFile(new URL('vercel.json', root), 'utf8'));
const unknownPageRedirect = routing.redirects.find(rule => rule.destination === 'https://yash.kalani.name/');
assert.equal(unknownPageRedirect.permanent, false, 'Unknown-page redirect is temporary');
const unknownPage = new RegExp('^' + unknownPageRedirect.source + '$');
for (const url of ['/not-a-real-page', '/random/nested/path', '/missing.html', '/life/missing']) {
  assert.ok(unknownPage.test(url), url + ': returns to homepage');
}
for (const url of ['/', '/index.html', '/about', '/links', '/life/', '/research', '/research.html', '/vault', '/yashOS/', '/yashOS/apps/example', '/api/forge', '/api/now-playing', '/assets/missing.png', '/ui/base.css', '/scenes/research-ocean.js', '/postcardfolio/writing', '/.well-known/security.txt', '/favicon.ico']) {
  assert.ok(!unknownPage.test(url), url + ': preserved or ordinary 404');
}
console.log('Passed: script syntax, six landscape pages, credits, guides/caches, Yosemite atlases, navigation and local resources.');
