'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { stripTypeScriptTypes } = require('node:module');

const root = path.resolve(__dirname, '..');
const facadeSource = fs.readFileSync(path.join(root, 'js/state-access.js'), 'utf8');
const storeSource = fs.readFileSync(path.join(root, 'js/store.js'), 'utf8');
const PROGRESS_KEY = 'apsc_mains_master_tracker_v1';
const QUIZ_KEY = 'apsc_pre_quiz_attempts_v2';

function fixture() {
  const entries = new Map();
  const events = new Map();
  const storage = {
    get length() { return entries.size; },
    key(i) { return [...entries.keys()][i] ?? null; },
    getItem(k) { return entries.has(k) ? entries.get(k) : null; },
    setItem(k, v) { entries.set(String(k), String(v)); },
    removeItem(k) { entries.delete(k); }
  };
  const ctx = {
    structuredClone, console, localStorage: storage,
    SukaphaSubjects: { list: [] },
    addEventListener(type, fn) { if (!events.has(type)) events.set(type, new Set()); events.get(type).add(fn); },
    removeEventListener(type, fn) { events.get(type)?.delete(fn); }
  };
  ctx.window = ctx;
  vm.createContext(ctx);
  vm.runInContext(`
    let currentView = 'prelims';
    let activeThemeId = 'default';
    let lastApscMainsPaper = 'GS1';
    let state = { score: 3, nested: { mastered: true } };
    let preQuizAttempts = { q1: { picked: 'A' } };
    const THEMES = [{ id: 'default', label: 'Default' }];
    const ALL_TOPICS = [{ id: 'one' }, { id: 'two' }];
    const PRELIMS_MCQS = [{ id: 'q1' }];
  `, ctx);
  vm.runInContext(facadeSource, ctx, { filename: 'js/state-access.js' });
  vm.runInContext(storeSource, ctx, { filename: 'js/store.js' });
  return { ctx, storage, events };
}

// Node 22's TypeScript stripping runs the real production source.
// No mock copy of the state-store implementation is maintained in tests.
test('state-store preserves facade snapshots, storage operations, notifications, and defensive reads', async () => {
  const { ctx, storage, events } = fixture();
  const previousWindow = globalThis.window;
  globalThis.window = ctx;
  try {
    const source = fs.readFileSync(path.join(root, 'engine/state-store.ts'), 'utf8');
    const js = stripTypeScriptTypes(source);
    const bridge = await import('data:text/javascript;base64,' + Buffer.from(js).toString('base64'));
    const api = ctx.SukaphaStateAccess;
    const first = bridge.getSnapshot();
    assert.equal(first.currentView, api.getCurrentView());
    assert.equal(first.activeThemeId, api.getActiveThemeId());
    assert.equal(first.lastApscMainsPaper, api.getLastApscMainsPaper());
    assert.equal(first.topicCount, api.getTopicCount());
    assert.equal(first.questionCount, api.getQuestionCount());
    assert.deepEqual(first.progress, api.getProgressSnapshot());
    assert.deepEqual(first.preQuizAttempts, api.getPreQuizAttemptsSnapshot());
    assert.deepEqual(first.themes, api.getThemeDefinitions());
    assert.strictEqual(bridge.getSnapshot(), first, 'unchanged snapshots must retain identity');
    assert.equal(Object.isFrozen(first.progress), true);
    assert.equal(Object.isFrozen(first.progress.nested), true);
    assert.throws(() => { first.progress.nested.mastered = false; }, TypeError);
    assert.equal(vm.runInContext('state.nested.mastered', ctx), true);

    let calls = 0;
    const unsubscribe = bridge.subscribe(() => { calls++; });
    assert.equal(events.get('storage')?.size, 1);
    bridge.setItem(PROGRESS_KEY, '{"score":4}');
    assert.equal(bridge.getItem(PROGRESS_KEY), ctx.SukaphaStore.getItem(PROGRESS_KEY));
    assert.equal(storage.getItem(PROGRESS_KEY), '{"score":4}');
    assert.equal(calls, 1);
    bridge.setItem(QUIZ_KEY, '{"q1":"B"}');
    assert.equal(calls, 2);
    bridge.removeItem(QUIZ_KEY);
    assert.equal(bridge.getItem(QUIZ_KEY), null);
    assert.equal(calls, 3);
    bridge.notify();
    assert.equal(calls, 4);
    // Cross-tab events notify subscribers but never overwrite lexical state.
    for (const fn of events.get('storage') ?? []) fn({ key: PROGRESS_KEY, storageArea: storage });
    assert.equal(calls, 5);
    assert.equal(vm.runInContext('state.score', ctx), 3);
    for (const fn of events.get('storage') ?? []) fn({ key: 'unrelated', storageArea: storage });
    assert.equal(calls, 5);

    vm.runInContext('currentView = "mains"; state.score = 9', ctx);
    bridge.notify();
    assert.equal(calls, 6);
    const second = bridge.getSnapshot();
    assert.notStrictEqual(second, first);
    assert.equal(second.currentView, 'mains');
    assert.equal(second.progress.score, 9);
    assert.equal(first.progress.score, 3);
    unsubscribe();
    assert.equal(events.get('storage')?.size, 0);
    bridge.notify();
    bridge.setItem(PROGRESS_KEY, '{"score":5}');
    assert.equal(calls, 6);
    assert.equal(bridge.getServerSnapshot(), bridge.getServerSnapshot());
  } finally {
    if (previousWindow === undefined) delete globalThis.window;
    else globalThis.window = previousWindow;
  }
});
