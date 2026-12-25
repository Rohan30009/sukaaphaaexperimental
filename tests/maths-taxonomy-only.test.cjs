'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { execFileSync } = require('node:child_process');
const root = path.resolve(__dirname, '..');
const sourcePath = 'data/taxonomy-v2/mathematics.json';
const raw = JSON.parse(fs.readFileSync(path.join(root, sourcePath), 'utf8'));
const compiled = fs.mkdtempSync(path.join(os.tmpdir(), 'parishram-taxonomy-'));
try {
  execFileSync('tsc', [
    '--target', 'ES2022', '--module', 'commonjs', '--moduleResolution', 'node',
    '--skipLibCheck', '--outDir', compiled,
    'engine/types.ts', 'engine/maths-taxonomy-adapter.ts'
  ], {cwd: root, stdio: 'pipe'});
} catch (error) {
  fs.rmSync(compiled, {recursive: true, force: true});
  throw new Error('Taxonomy adapter TypeScript compilation failed: ' +
    String(error.stderr || error.message));
}
const { mathsTaxonomyAdapter, loadMathsTaxonomy, resolveMathsNode } =
  require(path.join(compiled, 'maths-taxonomy-adapter.js'));
test.after(() => fs.rmSync(compiled, {recursive: true, force: true}));

test('loads the actual Mathematics v2 checkpoint through the read-only loader', async () => {
  const paths = [];
  const loaded = await loadMathsTaxonomy(async (requestedPath) => {
    paths.push(requestedPath);
    return JSON.parse(fs.readFileSync(path.join(root, requestedPath), 'utf8'));
  });
  assert.deepEqual(paths, [sourcePath]);
  assert.equal(loaded.ok, true, JSON.stringify(loaded.ok ? [] : loaded.issues.slice(0, 3)));
  assert.equal(loaded.value.taxonomy.topics.length, raw.topics.length);
  assert.equal(loaded.value.taxonomy.version, raw.release);
});

test('resolves actual topic, microtopic and competency IDs', () => {
  const normalized = mathsTaxonomyAdapter.normalize(raw, sourcePath);
  assert.equal(normalized.ok, true, JSON.stringify(normalized.ok ? [] : normalized.issues.slice(0, 3)));
  const taxonomy = normalized.value.taxonomy;
  const topic = raw.topics[0];
  const microtopic = topic.microtopics[0];
  const competency = raw.tier2_competencies.find(c =>
    taxonomy.topics.some(t => t.microtopics.some(m =>
      m.competencies.some(x => x.id === c.competency_id))));
  assert.ok(competency, 'Expected an actual linked competency');
  assert.equal(resolveMathsNode(taxonomy, topic.topic_id).id, topic.topic_id);
  assert.equal(resolveMathsNode(taxonomy, microtopic.microtopic_id).id, microtopic.microtopic_id);
  assert.equal(resolveMathsNode(taxonomy, competency.competency_id).id, competency.competency_id);
  assert.equal(resolveMathsNode(taxonomy, '__unknown_id__'), undefined);
});

test('lists normalized topics, microtopics and competencies without altering the source', () => {
  const before = JSON.stringify(raw);
  const result = mathsTaxonomyAdapter.normalize(raw, sourcePath);
  assert.equal(result.ok, true);
  const topics = result.value.taxonomy.topics;
  const microtopics = topics.flatMap(topic => topic.microtopics);
  const competencies = microtopics.flatMap(microtopic => microtopic.competencies);
  assert.equal(topics.length, raw.topics.length);
  assert.equal(microtopics.length, raw.topics.reduce((n, t) => n + t.microtopics.length, 0));
  assert.ok(competencies.length > 0);
  assert.equal(JSON.stringify(raw), before);
});
