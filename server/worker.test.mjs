import { test } from 'node:test';
import assert from 'node:assert/strict';
import worker, { validRequest, hasMomoContext } from './worker.mjs';
const body = { schemaVersion:'1.0',requestId:'test',turns:[{id:'t1',role:'incoming',text:'Hội thoại MoMo giả lập'}] };
const env = { DEEPSEEK_API_KEY:'test-only',ASSETS:{fetch:()=>new Response('asset')} };
const req = (data=body, consent=true) => new Request('https://scamo.test/assess',{method:'POST',headers:{'content-type':'application/json',...(consent?{'x-scamo-consent':'deepseek'}:{})},body:JSON.stringify(data)});
test('no consent means no provider invocation',async()=>{
  assert.equal((await worker.fetch(req(body,false),env)).status,403);
});
test('reject duplicate IDs, excess payload fields and unknown roles',()=>{
  assert.equal(validRequest({...body,turns:[...body.turns,...body.turns]}),false);
  assert.equal(validRequest({...body,extra:true}),false);
  assert.equal(validRequest({...body,turns:[{...body.turns[0],role:'system'}]}),false);
});
test('valid result is returned; hallucinated evidence becomes failure',async context=>{
  let evidence='t1';
  context.mock.method(globalThis,'fetch',async()=>Response.json({choices:[{message:{content:JSON.stringify({schemaVersion:'1.0',requestId:'test',verdict:'possible_risk',action:'transfer',tactic:'urgency',actionEvidenceIds:[evidence],tacticEvidenceIds:['t1']})}}]}));
  assert.equal((await worker.fetch(req(),env)).status,200);
  evidence='missing';
  assert.equal((await worker.fetch(req(),env)).status,502);
});
test('rate limiting and foreign origins fail closed',async()=>{
  assert.equal((await worker.fetch(req(),{...env,ASSESS_LIMIT:{limit:async()=>({success:false})}})).status,429);
  const foreign=req();foreign.headers.set('origin','https://foreign.test');
  assert.equal((await worker.fetch(foreign,env)).status,403);
});


test('bank QR disclaimer is not positive MoMo context and cannot support a scoped warning', async context => {
  const payload = { ...body, turns: [{ id: 't1', role: 'incoming', text: 'Chuyển phí nhận quà. [Ảnh] QR thanh toán VND/ngân hàng; không xác nhận là tài khoản MoMo.' }] };
  assert.equal(hasMomoContext(payload), false);
  assert.equal(hasMomoContext({ ...payload, turns: [...payload.turns, {id:'t2',role:'incoming',text:'[Ảnh OCR] mo\nmo'}] }), true);
  context.mock.method(globalThis, 'fetch', async () => Response.json({choices:[{message:{content:JSON.stringify({schemaVersion:'1.0',requestId:'test',verdict:'possible_risk',action:'transfer',tactic:'reward',actionEvidenceIds:['t1'],tacticEvidenceIds:['t1']})}}]}));
  const response = await worker.fetch(req(payload), env);
  assert.equal(response.status, 200);
  assert.equal((await response.json()).verdict, 'insufficient_evidence');
});
