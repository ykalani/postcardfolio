import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import forge from '../../api/forge.js';
import {readApp,preview,symbols,requestGroq,fitPlayfield,controlHint} from '../live.js';

const html = '<html><body>✓</body></html>';
const event = text => 'data: ' + JSON.stringify({choices:[{delta:{content:text,reasoning:'ignored'}}]}) + '\r\n\r\n';

test('reassembles fragmented UTF-8 and ignores SSE comments', async () => {
  const source = new TextEncoder().encode(':keepalive\n' + event('```html\n') + event(html + '\n```'));
  const stream = new ReadableStream({start(c){for (const byte of source) c.enqueue(Uint8Array.of(byte)); c.close();}});
  assert.equal(await readApp(new Response(stream),()=>{}),html);
  assert.match(preview(html), /connect-src 'none'/);
});

test('rejects incomplete, blocked and over-quota responses', async () => {
  for (const response of [new Response(event('<html>')), new Response('data: {"choices":[{"finish_reason":"length"}]}'), new Response(null,{status:429})]) {
    await assert.rejects(readApp(response,()=>{}));
  }
});

test('hosted API protects credentials and passes previous app to Groq', async t => {
  const groq = process.env.GROQ_API_KEY;
  delete process.env.GROQ_API_KEY;
  const server = createServer(forge);
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  t.after(()=>{
    server.close();
    if (groq !== undefined) process.env.GROQ_API_KEY = groq;
    else delete process.env.GROQ_API_KEY;
  });
  const local = fetch, url = 'http://127.0.0.1:' + server.address().port;
  const post = (query,origin=url,viewport={width:876,height:625}) => local(url,{method:'POST',headers:{origin,'Content-Type':'application/json'},body:JSON.stringify({query,previous:html,viewport})});
  assert.deepEqual(await (await local(url)).json(),{configured:false,provider:null});
  assert.equal((await post('test')).status,503);
  process.env.GROQ_API_KEY = 'fixture\\n';
  assert.deepEqual(await (await local(url)).json(),{configured:true,provider:'GPT-OSS 120B'});
  assert.equal((await post('test','https://example.org')).status,403);
  assert.equal((await post('')).status,400);
  assert.equal((await post('test',url,{width:'invalid',height:625})).status,400);
  t.mock.method(globalThis,'fetch',(path,init)=>{
    assert.equal(path,'https://api.groq.com/openai/v1/chat/completions');
    assert.equal(init.headers.Authorization,'Bearer fixture');
    const body = JSON.parse(init.body);
    assert.equal(body.model,'openai/gpt-oss-120b');
    assert.equal(body.messages[2].content,html);
    assert.match(body.messages[0].content,/Revise/);
    assert.match(body.messages[0].content,/876 × 625/);
    return new Response(event(html)+'data: [DONE]\n\n');
  });
  for(let i=0;i<6;i++) assert.equal(await readApp(await post('edit'),()=>{}),html);
  assert.equal((await post('edit')).status,429);
});

test('short searches use one Groq call with the Finder icon set', async t => {
  const upstream = t.mock.method(globalThis,'fetch',(_,init)=>{
    const {messages,stream,include_reasoning} = JSON.parse(init.body);
    assert.equal(stream,true);
    assert.equal(include_reasoning,false);
    assert.equal(messages.length,2);
    assert.match(messages[0].content,/Finder search/);
    assert.doesNotMatch(messages[0].content,/swipe trail/);
    assert.ok(messages[0].content.includes(Object.keys(symbols).join(', ')));
    assert.deepEqual(messages[1],{role:'user',content:'moon'});
    return new Response(null,{status:429});
  });
  const result = await requestGroq('fixture','moon','');
  assert.equal(result.status,429);
  assert.equal(upstream.mock.callCount(),1);
});

test('fruit swipe searches get viewport and collision guidance in one request', async t => {
  const upstream = t.mock.method(globalThis,'fetch',(_,init)=>{
    const {messages} = JSON.parse(init.body);
    assert.match(messages[0].content,/372 × 557/);
    assert.match(messages[0].content,/segment from the previous point/);
    assert.match(messages[0].content,/1\.07-3\.45\*t\*\(1-t\)/);
    assert.match(messages[0].content,/pointer capture/);
    assert.match(messages[0].content,/three sliceable fruit/);
    return new Response();
  });
  await requestGroq('fixture','Fruit Ninja style swipe game','',undefined,{width:372,height:557});
  assert.equal(upstream.mock.callCount(),1);
});

test('flight and Pomodoro guidance stays scoped to the matching search', async t => {
  const prompts = [];
  t.mock.method(globalThis,'fetch',(_,init)=>{
    prompts.push(JSON.parse(init.body).messages[0].content);
    return new Response();
  });
  for (const query of ['Pomodoro timer','flappy bird','calendar']) await requestGroq('fixture',query,'');
  assert.match(prompts[0],/deadline-Date.now/);
  assert.doesNotMatch(prompts[0],/gate/);
  assert.match(prompts[1],/elapsedMs\/1000/);
  assert.match(prompts[1],/devicePixelRatio/);
  assert.doesNotMatch(prompts[2],/deadline-Date.now|elapsedMs/);
  assert.match(controlHint('tap-to-fly'),/Space/);
  assert.match(controlHint('fruit slicing'),/Drag/);
  assert.equal(controlHint('calendar'),'Application');
});

test('size fruit canvases before startup without changing other apps or duplicating styles', () => {
  const page = '<html><head></head><body><canvas></canvas><script></script></body></html>';
  const fitted = fitPlayfield(page,'fruit slicing');
  assert.match(fitted, /<head><style data-playfield>.*100vw.*100vh/);
  assert.equal(fitPlayfield(fitted,'fruit slicing'),fitted);
  assert.equal(fitPlayfield(page,'chart'),page);
});
