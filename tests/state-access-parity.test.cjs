'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');

const facadeSource = fs.readFileSync(path.join(__dirname, '../js/state-access.js'), 'utf8');

function fixture() {
  const ctx = { structuredClone, console };
  ctx.window = ctx;
  vm.createContext(ctx);
  vm.runInContext(`
    let currentView = "prelims";
    let activeThemeId = "default";
    let lastApscMainsPaper = "GS1";
    let state = { score: 3, nested: { mastered: true } };
    let preQuizAttempts = { q1: { picked: "A" } };
    const THEMES = [{ id: "default", label: "Default" }];
    const ALL_TOPICS = [{ id: "one" }, { id: "two" }];
    const PRELIMS_MCQS = [{ id: "q1" }];
    const PRELIMS_EXAMS = [{ id: "apsc" }];
  `, ctx);
  vm.runInContext(facadeSource, ctx, { filename: 'js/state-access.js' });
  return ctx;
}

test('facade returns exact primitive values and collection counts', () => {
  const ctx = fixture();
  const api = ctx.SukaphaStateAccess;
  assert.equal(api.getCurrentView(), vm.runInContext('currentView', ctx));
  assert.equal(api.getActiveThemeId(), vm.runInContext('activeThemeId', ctx));
  assert.equal(api.getLastApscMainsPaper(), vm.runInContext('lastApscMainsPaper', ctx));
  assert.equal(api.getTopicCount(), vm.runInContext('ALL_TOPICS.length', ctx));
  assert.equal(api.getQuestionCount(), vm.runInContext('PRELIMS_MCQS.length', ctx));
  vm.runInContext('currentView = "mains"; ALL_TOPICS.push({id:"three"})', ctx);
  assert.equal(api.getCurrentView(), 'mains');
  assert.equal(api.getTopicCount(), 3);
});

test('snapshots have value parity but are intentionally defensive copies', () => {
  const ctx = fixture();
  const api = ctx.SukaphaStateAccess;
  for (const [method, globalName] of [
    ['getProgressSnapshot', 'state'],
    ['getPreQuizAttemptsSnapshot', 'preQuizAttempts'],
    ['getThemeDefinitions', 'THEMES']
  ]) {
    const original = vm.runInContext(globalName, ctx);
    const snapshot = api[method]();
    assert.deepEqual(JSON.parse(JSON.stringify(snapshot)), JSON.parse(JSON.stringify(original)));
    assert.notStrictEqual(snapshot, original);
  }
  const copy = api.getProgressSnapshot();
  copy.nested.mastered = false;
  assert.equal(vm.runInContext('state.nested.mastered', ctx), true);
});

test('API is read-only, non-replaceable and rejects double registration', () => {
  const ctx = fixture();
  assert.equal(Object.isFrozen(ctx.SukaphaStateAccess), true);
  assert.equal(Object.getOwnPropertyDescriptor(ctx, 'SukaphaStateAccess').writable, false);
  assert.throws(() => vm.runInContext(facadeSource, ctx), /already registered/);
});

test('exam metadata is not yet exposed by the facade', () => {
  const ctx = fixture();
  assert.equal(typeof ctx.SukaphaStateAccess.getExamMetadata, 'undefined');
  assert.deepEqual(Object.keys(ctx.SukaphaStateAccess).sort(), [
    'getActiveThemeId', 'getCurrentView', 'getLastApscMainsPaper',
    'getPreQuizAttemptsSnapshot', 'getProgressSnapshot',
    'getQuestionCount', 'getThemeDefinitions', 'getTopicCount'
  ].sort());
});
