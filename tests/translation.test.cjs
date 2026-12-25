const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
require('../js/translation-core.js');
const T=globalThis.PaarText;
test('Paar is pinned to English→Assamese; sentence boundaries and token limits',()=>{
  assert.equal(T.MODEL,'udgamlabs/Paar-en-as');
  assert.deepEqual(T.sentences('First. Second?\nThird!'),['First.','Second?','Third!']);
  assert.deepEqual(T.fit('one two three four',s=>s.split(' ').length,2),['one two','three four']);
  assert.equal(T.fit('unsplittable',()=>128),null);
});
test('Numerals, percentages and dates are guarded and formulas retain English',()=>{
  assert.equal(T.safeResult('Article 21','অনুচ্ছেদ ২১'),true);
  assert.equal(T.safeResult('Article 21','অনুচ্ছেদ ২২'),false);
  assert.equal(T.safeResult('5%','৫'),false);
  assert.equal(T.safeResult('x=4','x=৪'),false);
  assert.equal(T.safeResult('river','river'),false);
});
test('Both entry pages load shared UI; no model is requested until translation',()=>{
  for(const page of ['index.html','diagnostic.html'])assert.match(fs.readFileSync(path.join(__dirname,'..',page),'utf8'),/js\/translation-ui\.js/);
  const ui=fs.readFileSync(path.join(__dirname,'../js/translation-ui.js'),'utf8');
  assert.match(ui,/new Worker\(workerURL/);
  assert.match(ui,/button\.onclick=async/);
  assert.match(ui,/\.fc-study-front, \.fc-study-back/);
  assert.match(ui,/\.qf-option/);
  assert.match(ui,/\[data-ppanel\]/);
});
