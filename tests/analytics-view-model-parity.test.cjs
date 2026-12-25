'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { pathToFileURL } = require('node:url');

const source = fs.readFileSync(path.join(__dirname, '../js/analytics-ui-functions.js'), 'utf8');
const modelUrl = pathToFileURL(path.join(__dirname, '../engine/analytics-view-model.ts')).href;
const modelPromise = import(modelUrl);

function legacy(questions, scope) {
  const ctx = { PRELIMS_MCQS: questions, _freqCache: new Map() };
  vm.createContext(ctx);
  vm.runInContext(source, ctx, { filename: 'analytics-ui-functions.js' });
  return JSON.parse(JSON.stringify(vm.runInContext(`computeFrequencyStats(${JSON.stringify(scope)})`, ctx)));
}
function normalize(x) { return JSON.parse(JSON.stringify(x)); }
function compare(questions, scope = {}) {
  return modelPromise.then(({ computeQuestionFrequency }) => {
    const expected = legacy(questions, scope);
    const actual = normalize(computeQuestionFrequency(questions, scope));
    for (const key of ['totalQuestions','totalPapers','subjectCounts','topicStats','microStats','insufficientScope']) {
      assert.deepEqual(actual[key], expected[key], `mismatch in ${key}`);
    }
  });
}
const questions = [
  { examGroup:'upsc', exam:'CSE', year:'2023', paperKey:'CSE-2023', topic:'i', stdTopic:'Governance', microtopic:'Policy' },
  { examGroup:'upsc', exam:'CSE', year:'2023', paperKey:'CSE-2023', topic:'i', stdTopic:'Governance', microtopic:'Policy' },
  { examGroup:'upsc', exam:'CSE', year:'2024', paperKey:'CSE-2024', topic:'ii', stdTopic:'History', microtopic:'Modern' },
  { examGroup:'cce', exam:'APSC', year:'2024', paperKey:'APSC-2024', topic:'ii', stdTopic:'History', microtopic:'Modern', assam:true },
  { examGroup:'cds', exam:'CDS', year:'2022', paperKey:'CDS-2022', topic:'v', stdTopic:'Economy', microtopic:'Unclassified / Metadata', isUnclassified:true },
];

test('empty question bank: exact legacy numerical parity', () => compare([]));
test('populated questions: duplicate questions share canonical paper', () => compare(questions));
test('subject breakdown totals: exact legacy parity', () => compare(questions, {qb:'entire_qb'}));
test('UPSC question-bank scope: exact legacy parity', () => compare(questions, {qb:'upsc_qb'}));
test('year and exam source filters: exact legacy parity', () => compare(questions, {examSource:'group:upsc',yearRange:'2023-2024'}));
test('missing question collection never fabricates frequency metrics', async () => {
  const { createAnalyticsViewModel } = await modelPromise;
  const snapshot = {questionCount:5,topicCount:2,preQuizAttempts:{q1:{picked:'A'}}};
  const result = createAnalyticsViewModel(snapshot);
  assert.equal(result.frequencyAvailable,false);
  assert.equal(result.totalQuestions,null);
  assert.equal(result.totalPapers,null);
  assert.equal(result.questionCount,5);
});
