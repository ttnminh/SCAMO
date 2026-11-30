// Dependency-free browser-compatible inference; no Node imports in this module.
export function normalize(text) {
  return text.normalize('NFC').toLowerCase().replace(/[\u0009-\u000d\u0020\u0085\u00a0\u1680\u2000-\u200a\u2028\u2029\u202f\u205f\u3000\ufeff]+/gu, ' ').replace(/^ +| +$/gu, '');
}
export function score(model, text) {
  const chars = Array.from(normalize(text));
  const grams = new Set();
  for (let n=model.ngramRange[0]; n<=model.ngramRange[1]; n++) {
    for (let i=0; i+n<=chars.length; i++) grams.add(chars.slice(i,i+n).join(''));
  }
  let z=model.intercept;
  model.vocabulary.forEach((gram,i)=>{ if (grams.has(gram)) z+=model.weights[i]; });
  return 1/(1+Math.exp(-Math.max(-700,Math.min(700,z))));
}
