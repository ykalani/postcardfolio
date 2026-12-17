import test from "node:test";
import assert from "node:assert/strict";
import {createServer} from "node:http";
import forge from "../../api/forge.js";
import {generate, frameSource} from "../live.js";

test("built-ins skip the network and previews restrict network access", async t => {
  const network = t.mock.method(globalThis, "fetch", () => { throw Error(); });
  for (const name of ["Notes","Calculator","Paint","Snake"]) {
    const result = await generate(name, 0, () => {});
    assert.ok(result);
    if (result.html) assert.match(frameSource(result), /connect-src 'none'/);
  }
  assert.equal(network.mock.callCount(), 0);
});

test("stream through API, render compact and custom apps, cache, limit and fall back", async t => {
  const server = createServer(forge);
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  const url = "http://127.0.0.1:" + server.address().port;
  const original = process.env.GEMINI_API_KEY;
  delete process.env.GEMINI_API_KEY;
  t.after(() => {
    server.close();
    if (original === undefined) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = original;
  });
  const fetchLocal = fetch;
  let calls = 0;
  t.mock.method(globalThis, "fetch", (path, init) => {
    if (path === "/api/forge") return fetchLocal(url + path, init);
    calls++;
    assert.equal(init.headers["x-goog-api-key"], "fixture");
    const raw = JSON.stringify(calls === 1
      ? {title:"Space",items:[{text:"<Planet>",answer:"Mars"}]}
      : {title:"Dice",html:"<button>Roll</button>",css:"",js:"document.title='Ready'"});
    return new Response([raw.slice(0,10),raw.slice(10)].map(text =>
      "data: " + JSON.stringify({candidates:[{content:{parts:[{text}]}}]}) + "\n\n").join(""));
  });
  const messages = [];
  const ask = q => generate(q, 0, m => messages.push(m));
  assert.equal(await ask("space quiz"), null);
  process.env.GEMINI_API_KEY = "fixture";
  assert.match((await ask("space quiz")).html, /&lt;Planet&gt;/);
  assert.match((await ask("dice roller")).html, /Roll/);
  await ask("dice roller");
  assert.equal(calls, 2);
  await ask("coin toss");
  assert.equal(await ask("unique quiz"), null);
  assert.match(messages.at(-1), /limit/);
});
