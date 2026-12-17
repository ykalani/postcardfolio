import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import forge from '../../api/forge.js';
import {readApp,preview} from '../live.js';

const html = '<html><body>✓</body></html>';
const event = text => 'data: ' + JSON.stringify({candidates:[{content:{parts:[{text}]}}]}) + '\r\n\r\n';

test('reassembles fragmented UTF-8 and ignores SSE comments', async () => {
  const source = new TextEncoder().encode(':keepalive\n' + event('```html\n') + event(html + '\n```'));
  const stream = new ReadableStream({start(c){for (const byte of source) c.enqueue(Uint8Array.of(byte)); c.close();}});
  assert.equal(await readApp(new Response(stream),()=>{}),html);
  assert.match(preview(html), /connect-src 'none'/);
});

test('rejects incomplete, blocked and over-quota responses', async () => {
  for (const response of [new Response(event('<html>')), new Response('data: {"promptFeedback":{"blockReason":"SAFETY"}}'), new Response(null,{status:429})]) {
    await assert.rejects(readApp(response,()=>{}));
  }
});

test('hosted API protects credentials and passes previous app to Gemini', async t => {
  const original = process.env.GEMINI_API_KEY;
  const alias = process.env.app_forge;
  delete process.env.app_forge;
  const server = createServer(forge);
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  t.after(()=>{
    server.close();
    if (original === undefined) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = original;
    if (alias !== undefined) process.env.app_forge = alias;
  });
  const local = fetch, url = 'http://127.0.0.1:' + server.address().port;
  const post = (query,origin=url) => local(url,{method:'POST',headers:{origin,'Content-Type':'application/json'},body:JSON.stringify({query,previous:html})});
  delete process.env.GEMINI_API_KEY;
  assert.deepEqual(await (await local(url)).json(),{configured:false});
  assert.equal((await post('test')).status,503);
  process.env.app_forge = 'fixture';
  assert.deepEqual(await (await local(url)).json(),{configured:true});
  assert.equal((await post('test','https://example.org')).status,403);
  assert.equal((await post('')).status,400);
  t.mock.method(globalThis,'fetch',(path,init)=>{
    assert.equal(init.headers['x-goog-api-key'],'fixture');
    assert.equal(JSON.parse(init.body).contents[1].parts[0].text,html);
    return new Response(event(html));
  });
  for(let i=0;i<3;i++) assert.equal(await readApp(await post('edit'),()=>{}),html);
  assert.equal((await post('edit')).status,429);
});
