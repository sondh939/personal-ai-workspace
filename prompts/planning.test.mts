import test, { type TestContext } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync, symlinkSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { plan, publicQuery } from './planning.mts'
import { readTasks } from './tasks.mts'
import input from './fixtures/plan.v1.json' with { type: 'json' }

function fixture(t: TestContext) {
  const root = mkdtempSync(join(tmpdir(), 'plan-'))
  t.after(() => rmSync(root, { recursive: true, force: true }))
  const secret = 'PrivateFixture-326'
  const source = join(root, 'package.json')
  writeFileSync(source, JSON.stringify({ name: secret, scripts: { test: 'node --test' } }, null, 2)
    .replace('"scripts": {\n    ', '"scripts": { '))
  const tree = () => readdirSync(root, { recursive: true, withFileTypes: true }).map(entry => {
    const path = join(entry.parentPath, entry.name)
    return [path, entry.isFile() ? readFileSync(path, 'hex') : entry.isDirectory() ? 'dir' : 'link']
  }).sort()
  return { root, tree, source, secret }
}

test('preview leaves the full tree intact and search receives only approved public terms', t => {
  const { root, secret, tree } = fixture(t)
  const before = tree()
  const topics = ['Node.js test runner node --test']
  const queries: string[] = []
  const search = (topic: string) => queries.push(publicQuery(topic, topics))
  search(topics[0])
  assert.throws(() => search(topics[0] + ' ' + secret))
  assert.deepEqual(queries, topics)
  const result = plan(root, 'preview', input)
  assert.ok(!JSON.stringify([result, queries]).includes(secret))
  assert.match(result.docs['brief.md'], /package.json#L3/)
  assert.ok(result.docs['brief.md'].includes(input.public.url))
  assert.equal(result.rows.length, 2)
  assert.deepEqual(tree(), before)
})

test('resume after first task reuses documents and IDs, preserves source and rejects drift', t => {
  const { root, source, tree } = fixture(t)
  const original = readFileSync(source)
  const stop = () => { throw new Error('Interrupted') }
  assert.throws(() => plan(root, 'apply', input, stop), /Interrupted/)
  assert.deepEqual([...readTasks(root).keys()], ['T001'])
  const partial = tree()
  assert.throws(() => plan(root, 'apply', { ...input, reason: 'Different' }), /Conflicting/)
  assert.deepEqual(tree(), partial)
  const resumed = plan(root, 'apply', input)
  assert.equal(resumed.pending, 1)
  assert.deepEqual(resumed.missing, [])
  const tasks = readTasks(root)
  assert.deepEqual([...tasks.keys()], ['T001', 'T002'])
  assert.deepEqual(tasks.get('T002')?.depends, ['T001'])
  assert.match(tasks.get('T002')!.line, /plan reports\/plans\/runner-check\/plan.md#t002/)
  assert.deepEqual(readdirSync(join(root, resumed.dir)).sort(), ['brief.md', 'decision.md', 'plan.md', 'resume.json'])
  assert.deepEqual(readFileSync(source), original)
  const after = tree()
  assert.equal(plan(root, 'apply', input).pending, 0)
  assert.deepEqual(tree(), after)
  writeFileSync(join(root, resumed.dir, 'plan.md'), 'User edit')
  const edited = tree()
  assert.throws(() => plan(root, 'apply', input), /Conflicting/)
  assert.deepEqual(tree(), edited)
})

test('invalid or unsupported proposals stop before any downstream writes', t => {
  const { root, tree } = fixture(t)
  const before = tree()
  for (const bad of [{ status: 'cannot_extract' }, { status: 'insufficient_evidence' }, { extra: 1 },
    { local: { ...input.local, excerpt: 'absent' } }, { public: { ...input.public, finding: 'unknown' } },
    { steps: [{ ...input.steps[0], depends: [1] }] }, { firstId: 'T009' }, { steps: [] },
    { date: '2026-02-30' }, { selected: 3 }, { slug: '../escape' }]) {
    assert.throws(() => plan(root, 'apply', { ...input, ...bad }))
    assert.deepEqual(tree(), before)
  }
  symlinkSync(root, join(root, 'reports'))
  assert.throws(() => plan(root, 'apply', input), /Redirected/)
})
