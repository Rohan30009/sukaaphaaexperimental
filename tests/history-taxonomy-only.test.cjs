'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { execFileSync } = require('node:child_process');
const root = path.resolve(__dirname, '..');
const sourcePath = 'data/taxonomy-v2/history.json';
const sourceBytes = fs.readFileSync(path.join(root, sourcePath));
const raw = JSON.parse(sourceBytes.toString('utf8'));
const compiled = fs.mkdtempSync(path.join(os.tmpdir(), 'parishram-history-taxonomy-'));
try {
  execFileSync('tsc', [
    '--target', 'ES2022', '--module', 'commonjs', '--moduleResolution', 'node',
    '--skipLibCheck', '--outDir', compiled,
    'engine/types.ts', 'engine/history-taxonomy-adapter.ts'
  ], {cwd: root, stdio: 'pipe'});
} catch (error) {
  fs.rmSync(compiled, {recursive: true, force: true});
  throw new Error('History taxonomy adapter TypeScript compilation failed: ' +
    String(error.stderr || error.message));
}
const { historyTaxonomyAdapter, loadHistoryTaxonomy, resolveHistoryNode,
  listHistoryTopics, listHistoryMicrotopics, listHistoryCompetencies } =
  require(path.join(compiled, 'history-taxonomy-adapter.js'));
test.after(() => fs.rmSync(compiled, {recursive: true, force: true}));

test('loads the mounted History v2 taxonomy without modifying its JSON', async () => {
  const paths = [];
  const loaded = await loadHistoryTaxonomy(async (requestedPath) => {
    paths.push(requestedPath);
    return JSON.parse(fs.readFileSync(path.join(root, requestedPath), 'utf8'));
  });
  assert.deepEqual(paths, [sourcePath]);
  assert.equal(loaded.ok, true, JSON.stringify(loaded.ok ? [] : loaded.issues.slice(0, 3)));
  assert.equal(loaded.value.taxonomy.version, raw.release);
  assert.equal(loaded.value.taxonomy.topics.length, raw.topics.length);
  assert.deepEqual(fs.readFileSync(path.join(root, sourcePath)), sourceBytes);
});

test('resolves real topic, microtopic and competency IDs and lists normalized nodes', () => {
  const normalized = historyTaxonomyAdapter.normalize(raw, sourcePath);
  assert.equal(normalized.ok, true, JSON.stringify(normalized.ok ? [] : normalized.issues.slice(0, 3)));
  const taxonomy = normalized.value.taxonomy;
  const topic = raw.topics[0];
  const microtopic = topic.microtopics[0];
  const competencyId = microtopic.tier2_competency_ids[0];
  assert.equal(resolveHistoryNode(taxonomy, topic.topic_id).id, topic.topic_id);
  assert.equal(resolveHistoryNode(taxonomy, microtopic.microtopic_id).id, microtopic.microtopic_id);
  assert.equal(resolveHistoryNode(taxonomy, competencyId).id, competencyId);
  assert.equal(resolveHistoryNode(taxonomy, '__unknown_id__'), undefined);
  assert.equal(listHistoryTopics(taxonomy).length, raw.topics.length);
  assert.equal(listHistoryMicrotopics(taxonomy).length, raw.topics.reduce((n,t)=>n+t.microtopics.length,0));
  assert.equal(listHistoryCompetencies(taxonomy).length,
    raw.topics.reduce((n,t)=>n+t.microtopics.reduce((s,m)=>s+m.tier2_competency_ids.length,0),0));
});
