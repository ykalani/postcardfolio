import test from 'node:test';
import assert from 'node:assert/strict';
import {createRefiner} from '../refine.js';

function fixture(t, build) {
  t.mock.timers.enable({apis:['setTimeout']});
  const app = {query:'timer',html:'A',frame:{remove(){}},version:1,pass:0,unattended:0};
  const loop = createRefiner({
    build, render(){},
    swap(app,next) { Object.assign(app,next); }
  });
  loop.start(app);
  t.after(loop.stop);
  return {app,loop,tick:async ms=>{t.mock.timers.tick(ms);await Promise.resolve();}};
}

test('successive passes improve the latest source and stop after three',async t=>{
  const sources=[];
  const {app,tick}=fixture(t,async (_,source)=>{
    sources.push(source);
    return {html:source+'+',frame:{remove(){}}};
  });
  await tick(6000);
  await tick(45000);
  await tick(45000);
  await tick(90000);
  assert.deepEqual(sources,['A','A+','A++']);
  assert.equal(app.html,'A+++');
  assert.equal(app.undo.html,'A++');
});

test('interaction during a build protects the running session through Apply and Undo',async t=>{
  let finish;
  const {app,tick,loop}=fixture(t,()=>new Promise(resolve=>{finish=resolve;}));
  const original=app.frame;
  await tick(6000);
  app.touched=true;
  finish({html:'B',frame:{remove(){}}});
  await tick(0);
  assert.equal(app.frame,original);
  assert.equal(app.pending.html,'B');
  loop.action('apply');
  assert.equal(app.html,'B');
  loop.action('undo');
  assert.equal(app.frame,original);
  assert.equal(app.paused,true);
});

test('leaving an app aborts a pending request and disposes late results',async t=>{
  let finish,signal,disposed=false;
  const {app,tick,loop}=fixture(t,(_p,_s,_q,s)=>{
    signal=s;
    return new Promise(resolve=>{finish=resolve;});
  });
  await tick(6000);
  loop.stop();
  assert.ok(signal.aborted);
  finish({html:'B',frame:{remove(){disposed=true;}}});
  await tick(0);
  assert.equal(app.html,'A');
  assert.ok(disposed);
});

test('failed refinements pause without replacing the last working app',async t=>{
  const {app,tick}=fixture(t,async()=>{throw Error('Quota reached');});
  await tick(6000);
  assert.equal(app.html,'A');
  assert.equal(app.error,'Quota reached');
  assert.ok(app.paused);
});
