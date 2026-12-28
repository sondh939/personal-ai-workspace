import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { render, matches } from './contract.mts'
import { run, prepare, callTask } from './tasks.mts'

const input = { date: '2026-12-28', context: '"\n{{request}}', request: 'What next?' }
const row = '- [ ] T001 | Learn | P2 | open | created 2026-12-28 | note Keep this'
const done = row.replace('[ ]', '[x]').replace(' open ', ' done ') + ' | completed 2026-12-29'
const files = { backlog: '# Backlog\n' + row + '\n', completed: '# Done\n' }
const add = row.replace('T001', 'T002') + ' | parent T001'
const edit = (after: string, before: string | null = null) => ({
  status: 'ok',
  changes: [{ before, after }],
})

test('render preserves the stable prefix and treats untrusted values as literal JSON', () => {
  const a = render(input)
  const b = render({ ...input, request: 'second', context: 'another document' })
  assert.deepEqual(a.metadata, b.metadata)
  assert.equal(
    a.prompt.slice(0, a.prompt.lastIndexOf('\n')),
    b.prompt.slice(0, b.prompt.lastIndexOf('\n')),
  )
  assert.deepEqual(JSON.parse(a.prompt.split('\n').at(-1)!), input)
  assert.throws(() => render({ request: 'x' }))
  assert.throws(() => render({ ...input, date: '2026-02-29' }))
  assert.throws(() => render({ ...input, extra: 1 }))
})
test('model boundary tracks only fixed metadata and rejects malformed output', async () => {
  const events: unknown[] = []
  const unavailable = { status: 'cannot_extract', changes: [] }
  assert.deepEqual(await callTask(input, files, async () => unavailable), unavailable)
  await assert.rejects(callTask(input, files, async () => edit(add + ' | estimate -30m')))
  await assert.rejects(
    callTask(
      input,
      files,
      async () => ({ ...unavailable, extra: 1 }),
      (e) => events.push(e),
    ),
  )
  assert.deepEqual(events, [render(input).metadata])
  assert.deepEqual(Object.keys(events[0] as object).sort(), ['hash', 'id', 'version'])
})
test('non-actionable answers stay distinct from empty successes', () => {
  for (const status of ['cannot_extract', 'insufficient_evidence']) {
    assert.ok(matches({ status, changes: [] }))
    assert.throws(() => prepare(files, { status, changes: [] }))
    assert.equal(matches({ ...edit(add), status }), false)
  }
  assert.equal(matches({ status: 'ok', changes: [] }), false)
})
test('valid creation, editing and completion preserve previous data', () => {
  assert.equal(prepare(files, edit(add)).backlog, files.backlog + add + '\n')
  assert.equal(
    prepare(files, edit(row + ' | scheduled 2027-01-01', row)).backlog,
    files.backlog.trimEnd() + ' | scheduled 2027-01-01\n',
  )
  assert.deepEqual(prepare(files, edit(done, row)), {
    backlog: '# Backlog\n',
    completed: '# Done\n' + done + '\n',
  })
})
test('reject invalid IDs, dates, estimates, parents, history loss and stale edits', () => {
  for (const bad of [
    row,
    add.replace('T002', 'T003'),
    add + ' | due 2027-02-29',
    add + ' | estimate -30m',
    add + ' | estimate 0m',
    add.replace('P2', 'P9'),
    add + ' | scheduled 2026-04-31',
    add.replace('T001', 'T009'),
    add.replace('T001', 'T002'),
    add.replace('open', 'done'),
    add.replace('[ ]', '[x]'),
    add + '\n' + row,
  ]) {
    assert.throws(() => prepare(files, edit(bad)))
  }
  assert.throws(() => prepare(files, edit(row.replace(' | note Keep this', ''), row)))
  assert.throws(() => prepare(files, edit(done.replace(' | note Keep this', ''), row)))
  assert.throws(() => prepare(files, edit(done, row + ' | stale')))
  assert.throws(() => prepare({ ...files, completed: done }, edit(add)))
  assert.throws(() => prepare(files, edit(row + ' | parent T001', row)))
})
test('isolated files are unchanged after preview or failed batch, then accept a valid batch', (t) => {
  const root = mkdtempSync(join(tmpdir(), 'aiw-tasks-'))
  t.after(() => rmSync(root, { recursive: true, force: true }))
  mkdirSync(join(root, 'tasks'))
  const path = (key: string) => join(root, 'tasks', key + '.md')
  for (const [k, v] of Object.entries(files)) writeFileSync(path(k), v)
  const batch = { status: 'ok', changes: [...edit(add).changes, ...edit(done, row).changes] }
  assert.equal(run(root, 'preview', batch), 2)
  assert.throws(() =>
    run(root, 'apply', { ...batch, changes: [...batch.changes, ...edit(add).changes] }),
  )
  for (const [k, v] of Object.entries(files)) assert.equal(readFileSync(path(k), 'utf8'), v)
  assert.equal(run(root, 'apply', batch), 2)
  assert.throws(() => run(root, 'apply', batch))
  assert.equal(run(root, 'check'), 2)
  assert.equal(readFileSync(path('completed'), 'utf8'), files.completed + done + '\n')
})
test('first task creates only the active list and preview stays read-only', (t) => {
  const root = mkdtempSync(join(tmpdir(), 'aiw-first-'))
  t.after(() => rmSync(root, { recursive: true, force: true }))
  assert.equal(run(root, 'preview', edit(row)), 1)
  assert.throws(() => readFileSync(join(root, 'tasks/backlog.md')), { code: 'ENOENT' })
  assert.equal(run(root, 'apply', edit(row)), 1)
  assert.throws(() => readFileSync(join(root, 'tasks/completed.md')), { code: 'ENOENT' })
  assert.equal(run(root, 'apply', edit(done, row)), 1)
  assert.equal(run(root, 'check'), 1)
})
