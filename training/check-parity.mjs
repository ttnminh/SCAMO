import fs from 'node:fs';
import assert from 'node:assert/strict';
import {score} from './inference.mjs';
const model=JSON.parse(fs.readFileSync(new URL('../artifacts/screening-model.json',import.meta.url)));
const vectors=JSON.parse(fs.readFileSync(new URL('../artifacts/inference-vectors.json',import.meta.url)));
let maxError=0;
for (const v of vectors) {
  const actual=score(model,v.text);
  maxError=Math.max(maxError,Math.abs(actual-v.expectedScore));
  assert.ok(Math.abs(actual-v.expectedScore)<=1e-6, v.text);
  for (const threshold of [model.trigger.strong,model.trigger.weak]) {
    assert.equal(actual>=threshold,v.expectedScore>=threshold,'threshold parity');
  }
}
console.log(JSON.stringify({vectors:vectors.length,maxError,tolerance:1e-6,runtime:'Node JS; browser integration pending'}));
