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
  const groq = process.env.GROQ_API_KEY;
  delete process.env.GROQ_API_KEY;
  const original = process.env.GEMINI_API_KEY;
  const alias = process.env.app_forge;
  delete process.env.app_forge;
  const server = createServer(forge);
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  t.after(()=>{
    server.close();
    if (groq !== undefined) process.env.GROQ_API_KEY = groq;
    if (original === undefined) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = original;
    if (alias !== undefined) process.env.app_forge = alias;
  });
  const local = fetch, url = 'http://127.0.0.1:' + server.address().port;
  const post = (query,origin=url) => local(url,{method:'POST',headers:{origin,'Content-Type':'application/json'},body:JSON.stringify({query,previous:html})});
  delete process.env.GEMINI_API_KEY;
  assert.deepEqual(await (await local(url)).json(),{configured:false,provider:null});
  assert.equal((await post('test')).status,503);
  process.env.app_forge = 'fixture';
  assert.deepEqual(await (await local(url)).json(),{configured:true,provider:'Gemini'});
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

test('Groq streams only HTML, supports revisions and falls back on throttling', async t => {
  const original = {...process.env};
  process.env.GROQ_API_KEY = 'fixture\\n';
  process.env.GEMINI_API_KEY = 'backup';
  const server = createServer((req,res) => {
    req.headers['x-vercel-forwarded-for'] = 'groq-test';
    return forge(req,res);
  });
  t.after(()=>{
    server.close();
    for (const name of ['GROQ_API_KEY','GEMINI_API_KEY']) {
      if (original[name] === undefined) delete process.env[name];
      else process.env[name] = original[name];
    }
  });
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const local = fetch, url = 'http://127.0.0.1:' + server.address().port;
  assert.deepEqual(await (await local(url)).json(),{configured:true,provider:'GPT-OSS 120B'});
  const post = () => local(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({query:'edit',previous:html})});
  let calls = 0;
  t.mock.method(globalThis,'fetch',(path,init)=>{
    if (++calls === 3) {
      assert.equal(init.headers['x-goog-api-key'],'backup');
      return new Response(event(html));
    }
    assert.equal(path,'https://api.groq.com/openai/v1/chat/completions');
    assert.equal(init.headers.Authorization,'Bearer fixture');
    const body = JSON.parse(init.body);
    assert.equal(body.model,'openai/gpt-oss-120b');
    assert.equal(body.messages[2].content,html);
    if (calls === 2) return new Response(null,{status:429});
    return new Response('data: '+JSON.stringify({choices:[{delta:{content:html,reasoning:'ignore'}}]})+'\n\ndata: [DONE]\n\n');
  });
  for(let n=0;n<2;n++) assert.equal(await readApp(await post(),()=>{}),html);
  assert.equal(calls,3);
  await assert.rejects(readApp(new Response('data: {"choices":[{"finish_reason":"length"}]}'),()=>{}));
});
