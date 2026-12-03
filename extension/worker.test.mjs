import { test } from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';

test('worker handles extension sample pages without sender.tab and Zalo sender URL fallback', async context => {
  let listener;
  const root='chrome-extension://'+'a'.repeat(32)+'/';
  const previousChrome=globalThis.chrome;
  context.after(()=>{ if(previousChrome===undefined) delete globalThis.chrome; else globalThis.chrome=previousChrome; });
  globalThis.chrome={
    runtime:{getURL:p=>root+p,onMessage:{addListener:fn=>{listener=fn;}}},
    storage:{session:{}},tabs:{onRemoved:{addListener(){}}},
    alarms:{get:async()=>({}),onAlarm:{addListener(){}}}
  };
  let failure=false;
  context.mock.method(globalThis,'fetch',async()=>failure
    ? Response.json({error:'rate_limited'},{status:429})
    : Response.json({connected:true}));
  const bundled=await build({entryPoints:['extension/worker.mjs'],bundle:true,write:false,format:'esm',define:{__SCAMO_ENDPOINT__:JSON.stringify('https://example.test/assess')}});
  await import('data:text/javascript;base64,'+Buffer.from(bundled.outputFiles[0].text).toString('base64'));
  for (const sender of [{url:root+'sample.html',documentId:'sample'}, {url:'https://chat.zalo.me/',frameId:0,tab:{id:1}}]) {
    const response=await new Promise(resolve=>listener({type:'assess',body:'{}',token:crypto.randomUUID()},sender,resolve));
    assert.deepEqual(response,{result:{connected:true}});
  }
  failure=true;
  const response=await new Promise(resolve=>listener({type:'assess',body:'{}',token:'rate'}, {url:root+'sample.html',documentId:'sample'},resolve));
  assert.equal(response.error,'rate_limited');
});
