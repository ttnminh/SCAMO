import assert from 'node:assert/strict';
import { test } from 'node:test';
import model from '../artifacts/screening-model.json' with { type: 'json' };
import replay from '../data/public-replay.json' with { type: 'json' };
import demos from '../data/demo-scenarios-dec03.json' with { type: 'json' };
import { score } from '../training/inference.mjs';
import { redact, Review, windowMs } from './review.mjs';

function clock(context) {
  context.mock.timers.enable({ apis: ['setTimeout', 'Date'], now: 10000000 });
}

test('both public fixtures offer review without accessing fixture labels', context => {
  clock(context);
  for (const fixture of replay.fixtures) {
    const review = new Review(model, async () => {});
    review.replace(fixture.turns.map(({ id, role, text }) => ({ id, role, text })));
    context.mock.timers.tick(2000);
    assert.equal(review.state.status, 'preview');
    assert.ok(review.state.request.turns.every(turn => Object.keys(turn).length === 3));
    review.clear();
  }
});

test('gift and urgent-loan demo scripts qualify through the real local screener', context => {
  clock(context);
  for (const fixture of demos.fixtures) {
    const review = new Review(model);
    review.replace(fixture.turns);
    context.mock.timers.tick(2000);
    assert.equal(review.state.status, 'preview', fixture.id);
    assert.ok(review.state.request.turns.some(turn => /MoMo/.test(turn.text)));
    review.clear();
  }
});

test('earlier pressure enables a later MoMo action below the model threshold', context => {
  clock(context);
  const tuned = {
    ...model, ngramRange: [1, 1], vocabulary: ['x'], weights: [10], intercept: -5
  };
  const review = new Review(tuned);
  const action = 'Nạp vào MoMo.';
  assert.ok(score(tuned, action) < model.trigger.weak);
  review.add({ id: 'pressure', role: 'incoming', text: 'xxxxx' });
  context.mock.timers.tick(2000);
  assert.equal(review.state.status, 'idle');
  review.add({ id: 'action', role: 'incoming', text: action });
  context.mock.timers.tick(2000);
  assert.equal(review.state.status, 'preview');
  review.dismiss();
  review.add({ id: 'pressure-2', role: 'incoming', text: 'xxxxx' });
  context.mock.timers.tick(59000);
  assert.equal(review.state.status, 'idle');
  context.mock.timers.tick(1000);
  assert.equal(review.state.status, 'preview');
  review.clear();
});

test('approval sends the fixed redacted payload and rejects stale results after edits and clears', async context => {
  clock(context);
  for (const change of ['replace', 'clear']) {
    let complete;
    let body;
    const review = new Review(model, payload => {
      body = payload;
      return new Promise(resolve => { complete = resolve; });
    });
    review.add({ id: 'abc', role: 'incoming', text: 'Gọi 0912345678, xem example.org hoặc mail a@b.com.' });
    review.preview();
    const { body: preview, request } = review.state;
    assert.equal(request.turns[0].text, 'Gọi [NUMBER], xem [URL] hoặc mail [EMAIL].');
    review.add({ id: 'later', role: 'outgoing', text: 'Later' });
    const approval = review.approve();
    assert.equal(body, preview);
    review[change]([]);
    complete({
      schemaVersion: '1.0', requestId: request.requestId, verdict: 'possible_risk',
      action: 'payment', tactic: 'urgency', actionEvidenceIds: ['t1'], tacticEvidenceIds: ['t1']
    });
    await approval;
    assert.equal(review.state.status, 'idle');
  }
});

test('retention excludes expired turns and caps context', context => {
  clock(context);
  const review = new Review(model);
  review.add({ id: 'expired', role: 'outgoing', text: 'expired', at: Date.now() - windowMs });
  for (let i = 0; i < 25; i++) review.add({ id: String(i), role: 'outgoing', text: 'test' });
  review.preview();
  assert.equal(review.state.request.turns.length, 20);
  assert.equal(review.turns[0].id, '5');
  context.mock.timers.tick(windowMs);
  assert.equal(review.state.status, 'idle');
  assert.deepEqual(review.turns, []);
  assert.equal(redact('https://example.org 123456'), '[URL] [NUMBER]');
});

test('risk evidence must reference the approved request', async context => {
  clock(context);
  const assess = async body => ({
    schemaVersion: '1.0', requestId: JSON.parse(body).requestId, verdict: 'possible_risk',
    action: 'transfer', tactic: 'urgency', actionEvidenceIds: ['unknown'], tacticEvidenceIds: ['t1']
  });
  const review = new Review(model, assess);
  review.add({ id: 'visible', role: 'incoming', text: 'test' });
  review.preview();
  await review.approve();
  assert.equal(review.state.status, 'unavailable');
  review.clear();
});

test('incoming payment QR offers review without a keyword or pressure override verdict', context => {
  clock(context);
  const review = new Review(model);
  review.add({ id: 'qr', role: 'incoming', text: '[Ảnh: QR thanh toán ngân hàng]', visualAction: 'bank_transfer' });
  context.mock.timers.tick(2000);
  assert.equal(review.state.status, 'preview');
  assert.equal(review.state.request.turns[0].visualAction, undefined);
  assert.equal(review.state.result, undefined);
  review.clear();
});

test('outgoing QR and unrecognized visual flags never trigger', context => {
  clock(context);
  const review = new Review(model);
  review.add({ id: 'out', role: 'outgoing', text: 'QR', visualAction: 'momo_transfer' });
  review.add({ id: 'invalid', role: 'incoming', text: 'QR', visualAction: 'arbitrary' });
  context.mock.timers.tick(2000);
  assert.equal(review.state.status, 'idle');
  review.availableAt = Date.now() + 60000;
  review.clear();
  assert.equal(review.availableAt, 0);
});

test('manual review bypasses trigger and cooldown but never sends until approval', context => {
  clock(context);
  let calls=0;
  const review=new Review(model,()=>{calls++;});
  review.add({id:'routine',role:'incoming',text:'Xin chào bạn.'});
  review.availableAt=Date.now()+60000;
  review.preview();
  assert.equal(review.state.status,'preview');
  assert.equal(calls,0);
  review.clear();
});


test('preview waits for image context and still requires explicit approval', async context => {
  clock(context);
  let finish;
  let calls = 0;
  const extracted = new Promise(resolve => { finish = resolve; });
  const review = new Review(model, () => { calls++; }, async () => {
    await extracted;
    review.add({ id: 'image', role: 'incoming', text: '[Ảnh] mo\nmo QR thanh toán VND', visualAction: 'bank_transfer' });
    return 'Image extraction complete';
  });
  review.add({ id: 'request', role: 'incoming', text: 'Chuyển tiền để nhận quà.' });
  const preparing = review.preview();
  await Promise.resolve();
  assert.equal(review.state.status, 'preparing');
  assert.equal(review.preview(), undefined);
  assert.equal(calls, 0);
  finish();
  await preparing;
  assert.equal(review.state.status, 'preview');
  assert.equal(review.state.request.turns.length, 2);
  assert.match(review.state.request.turns[1].text, /QR thanh toán/);
  assert.equal(calls, 0);
  review.clear();
});

test('clear during preview preparation suppresses a stale preview', async context => {
  clock(context);
  let finish;
  const review = new Review(model, () => {}, () => new Promise(resolve => { finish = resolve; }));
  review.add({ id: 'request', role: 'incoming', text: 'Xin chào.' });
  const preparing = review.preview();
  await Promise.resolve();
  review.clear();
  finish();
  await preparing;
  assert.equal(review.state.status, 'idle');
  assert.equal(review.turns.length, 0);
});


test('stalled image preparation fails visibly without sending', async context => {
  clock(context);
  let calls = 0;
  const review = new Review(model, () => { calls++; }, () => new Promise(() => {}));
  review.add({ id: 'request', role: 'incoming', text: 'Xin chào.' });
  const preparing = review.preview();
  await Promise.resolve();
  context.mock.timers.tick(30000);
  await preparing;
  assert.equal(review.state.status, 'unavailable');
  assert.equal(review.state.code, 'context_unavailable');
  assert.equal(calls, 0);
  review.clear();
});


function benignResponse(body) {
  return {schemaVersion:'1.0',requestId:JSON.parse(body).requestId,verdict:'no_relevant_risk_found',action:'none',tactic:'none',actionEvidenceIds:[],tacticEvidenceIds:[]};
}

test('session consent enables triggered redacted review, not sends on grant or duplicate triggers', async context => {
  clock(context);
  const sent=[];
  const review=new Review(model, async body=>{sent.push(JSON.parse(body));return benignResponse(body);});
  review.setAutomaticReview(true);
  assert.equal(sent.length,0);
  review.add({id:'qr',role:'incoming',text:'QR MoMo 0912345678',visualAction:'momo_transfer'});
  context.mock.timers.tick(2000);
  await Promise.resolve();
  assert.equal(sent.length,1);
  assert.match(sent[0].turns[0].text,/\[NUMBER\]/);
  assert.equal(review.state.status,'result');
  review.updateEvidence();
  context.mock.timers.tick(60000);
  assert.equal(sent.length,1);
  review.clear();
  assert.equal(review.automaticReview,false);
});

test('without session consent triggered reviews still wait for per-request approval', context=>{
  clock(context);
  let calls=0;
  const review=new Review(model,()=>{calls++;});
  review.add({id:'qr',role:'incoming',text:'QR MoMo',visualAction:'momo_transfer'});
  context.mock.timers.tick(2000);
  assert.equal(review.state.status,'preview');
  assert.equal(calls,0);
  review.clear();
});

test('manual review keeps its preview even when triggered automatic sending is allowed', context=>{
  clock(context);
  let calls=0;
  const review=new Review(model,()=>{calls++;});
  review.setAutomaticReview(true);
  review.add({id:'text',role:'incoming',text:'Xin chào.'});
  review.preview();
  assert.equal(review.state.status,'preview');
  assert.equal(calls,0);
  review.clear();
});

test('revoking session consent during image preparation prevents an automatic send', async context=>{
  clock(context);
  let finish;
  let calls=0;
  const review=new Review(model,()=>{calls++;},()=>new Promise(resolve=>{finish=resolve;}));
  review.setAutomaticReview(true);
  review.add({id:'qr',role:'incoming',text:'QR MoMo',visualAction:'momo_transfer'});
  const preparing=review.preview({automatic:true});
  await Promise.resolve();
  review.setAutomaticReview(false);
  finish();
  await preparing;
  assert.equal(review.state.status,'idle');
  assert.equal(calls,0);
  review.clear();
});

test('revoking consent aborts an in-flight review and suppresses its late result', async context=>{
  clock(context);
  let finish, signal;
  const review=new Review(model,(body,currentSignal)=>{signal=currentSignal;return new Promise(resolve=>{finish=()=>resolve(benignResponse(body));});});
  review.setAutomaticReview(true);
  review.add({id:'qr',role:'incoming',text:'QR MoMo',visualAction:'momo_transfer'});
  const assessment=review.preview({automatic:true});
  assert.equal(review.state.status,'loading');
  review.setAutomaticReview(false);
  assert.equal(signal.aborted,true);
  finish();
  await assessment;
  assert.equal(review.state.status,'idle');
  review.clear();
});
