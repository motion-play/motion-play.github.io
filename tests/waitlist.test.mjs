import test from 'node:test';
import assert from 'node:assert/strict';
import {joinWaitlist} from '../src/lib/waitlist.ts';
const signal=new AbortController().signal;
test('Web3Forms receives the submitted address and MotionPlay subject',async t=>{
  const mock=t.mock.method(globalThis,'fetch',async()=>Response.json({success:true}));
  assert.equal(await joinWaitlist('visitor@example.org','',signal),'sent');
  const [url,options]=mock.mock.calls[0].arguments;
  assert.equal(url,'https://api.web3forms.com/submit');
  assert.equal(options.method,'POST');
  const body=JSON.parse(options.body);
  assert.equal(body.email,'visitor@example.org');
  assert.match(body.access_key,/^[a-f0-9-]{36}$/);
  assert.match(body.subject,/MotionPlay/);
});
test('no false confirmations for spam, limits, or provider errors',async t=>{
  const mock=t.mock.method(globalThis,'fetch',async()=>Response.json({success:false}));
  const send=(trap='')=>joinWaitlist('visitor@example.org',trap,signal);
  assert.equal(await send('spam'),'invalid');
  assert.equal(mock.mock.callCount(),0);
  await assert.rejects(send());
  mock.mock.mockImplementation(async()=>new Response(null,{status:429}));
  assert.equal(await send(),'limited');
  mock.mock.mockImplementation(async()=>new Response(null,{status:500}));
  await assert.rejects(send());
});
