import test, { type TestContext } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, readdirSync, readFileSync, writeFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { registry } from './tools/registry.mts'
import { executor } from './tools/executor.mts'
import { prepare, run } from './tasks.mts'

const call = { name: 'get_task_status', id: 'lookup', args: { id: 'T013' } }
function fixture(t: TestContext) {
  const root = mkdtempSync(join(tmpdir(), 'tool-'))
  t.after(() => rmSync(root, { recursive: true, force: true }))
  mkdirSync(join(root, 'tasks'))
  const backlog = join(root, 'tasks/backlog.md')
  const completed = join(root, 'tasks/completed.md')
  const row = '- [ ] T013 | Private | P2 | open | created 2026-01-01'
  const change = (state: string) => writeFileSync(backlog, row.replace('open', state))
  change('open')
  writeFileSync(completed, '# Completed\n')
  const snapshot = () => [readdirSync(root, { recursive: true }), ...[backlog, completed].map(f => readFileSync(f, 'utf8'))]
  return { root, backlog, completed, row, change, snapshot, host: executor(root, ['read']) }
}

test('project-bound status validates both lists and returns only ID and state', async t => {
  const a = fixture(t), b = fixture(t)
  for (const state of ['open', 'doing', 'blocked', 'done']) {
    if (state === 'done') {
      writeFileSync(a.backlog, '')
      writeFileSync(a.completed, a.row.replace('[ ]', '[x]').replace('open', state) + ' | completed 2026-01-02')
    } else a.change(state)
    const before = a.snapshot()
    assert.deepEqual(await a.host.execute(call), { id: 'lookup', result: { id: 'T013', state } })
    assert.deepEqual(a.snapshot(), before)
  }
  assert.deepEqual(await b.host.execute(call), { id: 'lookup', result: { id: 'T013', state: 'open' } })
  a.change('open')
  for (const bad of [a.row, a.row.replace('open', 'malformed')]) {
    writeFileSync(a.backlog, bad)
    assert.deepEqual(await a.host.execute(call), { id: 'lookup', error: 'task_unavailable' })
  }
  assert.ok('error' in await b.host.execute({ ...call, args: { id: 'T014' } }))
})

test('denied and invalid calls never reach handlers, results are checked', async t => {
  const { root } = fixture(t)
  let count = 0
  const tool = { ...registry().get(call.name)!, handle() { count++; return { id: 'T014', state: 'open' } } }
  assert.throws(() => registry([tool, tool]), /Duplicate/)
  const entries = registry([tool])
  const denied = executor(root, [], entries)
  assert.deepEqual(denied.definitions, [])
  await denied.execute(call)
  const host = executor(root, ['read'], entries)
  for (const args of [{}, null, { id: 'T000' }, { id: 'T9999999999999999' }, { id: 'T013', root }]) {
    assert.deepEqual(await host.execute({ ...call, args }), { id: 'lookup', error: 'invalid_arguments' })
  }
  assert.equal(count, 0)
  assert.deepEqual(await host.execute(call), { id: 'lookup', error: 'invalid_result' })
  const bad = executor(root, ['read'], registry([{ ...tool, handle: () => ({ title: 'private' }) }]))
  assert.deepEqual(await bad.execute(call), { id: 'lookup', error: 'invalid_result' })
})

test('linked technical tasks reject incomplete, duplicate, missing or cyclic dependencies', () => {
  const row = '- [ ] T001 | First | P2 | open | created 2026-01-01 | plan reports/p.md | acceptance Tests pass'
  const next = row.replace('T001', 'T002') + ' | depends T001'
  const check = (a: string, b: string) => prepare({ backlog: '', completed: '' },
    { status: 'ok', changes: [a, b].map(after => ({ before: null, after })) })
  assert.ok(check(row, next).backlog.includes(next))
  for (const bad of [next + ',T001', next + ',T003', next.replace(' | acceptance Tests pass',''),
    next.replace(' | plan reports/p.md','')]) assert.throws(() => check(row, bad))
  assert.throws(() => check(row + ' | depends T002', next))
})

import { loop, type Client } from './agent/loop.mts'

test('the same question follows the tool result across a state change', async t => {
  const { host, change, snapshot } = fixture(t)
  const ask = (question: string): Client => async (definitions, replies) => {
    assert.ok(definitions.some(d => d.name === call.name))
    if (!replies.length) return { calls: [{ ...call, args: { id: question.match(/T\d+/)?.[0] } }] }
    const reply = replies[0]
    assert.equal(reply.id, call.id)
    assert.ok('result' in reply)
    return { answer: (reply.result as { state: string }).state }
  }
  for (const state of ['open','doing']) {
    change(state)
    const before = snapshot()
    assert.equal((await loop(host, ask('What is the status of T013?'))).answer, state)
    assert.deepEqual(snapshot(), before)
  }
})

test('direct answer, sanitized failure, timeout, duplicate ID and call budget', async t => {
  const { host } = fixture(t)
  assert.equal((await loop(host, async () => ({ answer: 'hello' }))).trace.length, 0)
  const unknown = await loop(host, async (_, replies) => replies.length
    ? { answer: JSON.stringify(replies) } : { calls: [{ ...call, name: 'unknown' }] })
  assert.deepEqual(JSON.parse(unknown.answer), [{ id: call.id, error: 'tool_unavailable' }])
  await assert.rejects(loop(host, async () => new Promise(() => {}), 1, 10), /timeout/)
  await assert.rejects(loop(host, async () => ({ calls: [call] })), /repeated/)
  let count = 0
  await assert.rejects(loop(host, async () => ({ calls: [{ ...call, id: String(count++) }] }), 2), /limit/)
})

test('bounded state pages and parallel reads correlate reversed replies including failure', async t => {
  const { host, root } = fixture(t)
  const page = { name: 'list_tasks', id: 'page', args: { state: 'open', limit: 1, offset: 0 } }
  assert.deepEqual(await host.execute(page), { id: 'page', result: [{ id: 'T013', state: 'open' }] })
  for (const args of [{ limit: 0 }, { limit: 51 }, { offset: -1 }, { state: 'bad' }]) {
    assert.ok('error' in await host.execute({ ...page, args: { ...page.args, ...args } }))
  }
  for (const args of [{ offset: 1 }, { state: 'done' }]) {
    assert.deepEqual(await host.execute({ ...page, args: { ...page.args, ...args } }), { id: 'page', result: [] })
  }
  const order: string[] = []
  let release!: () => void
  const ready = new Promise<void>(resolve => { release = resolve })
  const tools = registry()
  const first = tools.get(call.name)!
  const second = tools.get(page.name)!
  const mixed = executor(root, ['read'], registry([
    { ...first, async handle(root, args) { await ready; order.push('lookup'); return first.handle(root, args) } },
    { ...second, handle() { order.push('page'); release(); throw new Error('secret') } },
  ]))
  const { trace } = await loop(mixed, async (_, replies) => replies.length
    ? { answer: 'done' } : { calls: [call, page] }, 2, 1000)
  assert.deepEqual(order, ['page', 'lookup'])
  assert.deepEqual(trace, [{ id: 'lookup', result: { id: 'T013', state: 'open' } },
    { id: 'page', error: 'task_unavailable' }])
})

test('creation is preview only and separate reviewed apply rejects stale and replayed IDs', async t => {
  const { root, host, snapshot, backlog, row } = fixture(t)
  const create = { id: 'proposal', name: 'create_task', args: { title: 'Review', priority: 'P2' } }
  const before = snapshot()
  assert.ok('error' in await host.execute(create))
  const preview = executor(root, ['read', 'preview'])
  await assert.rejects(loop(preview, async () => ({ calls: [call, create] })), /independent/)
  for (const title of ['bad | state', ' ', 'bad\nrow']) {
    assert.ok('error' in await preview.execute({ ...create, args: { ...create.args, title } }))
  }
  const { trace } = await loop(preview, async (_, replies) => replies.length
    ? { answer: 'Review the preview' } : { calls: [create] })
  const [reply] = trace
  assert.ok('result' in reply)
  assert.deepEqual(snapshot(), before)
  writeFileSync(backlog, row + '\n' + row.replace('T013', 'T014'))
  const changed = snapshot()
  assert.throws(() => run(root, 'apply', reply.result), /next active/)
  assert.deepEqual(snapshot(), changed)
  const fresh = await preview.execute(create)
  assert.ok('result' in fresh)
  assert.match(JSON.stringify(fresh.result), /T015 \| Review \| P2/)
  assert.equal(run(root, 'apply', fresh.result), 3)
  const saved = snapshot()
  assert.deepEqual(await preview.execute(create), { id: create.id, error: 'duplicate_active_title' })
  assert.throws(() => run(root, 'apply', fresh.result))
  assert.equal(run(root, 'check'), 3)
  assert.deepEqual(snapshot(), saved)
  assert.equal(saved[2], before[2])
})

import { choice } from './agent/codex.mts'

test('Codex dynamic tool choices fail closed for unsupported modes', () => {
  assert.equal(choice('auto'), 'auto')
  assert.equal(choice('none'), 'none')
  for (const mode of ['required', 'named', 'get_task_status', '']) assert.throws(() => choice(mode), /Unsupported/)
})

test('create checks normalized active titles, regardless of priority, before proposing an ID', async t => {
  const { root, backlog, completed, row, snapshot } = fixture(t)
  const host = executor(root, ['preview'])
  const request = (title: string) => host.execute({ id: 'dup', name: 'create_task', args: { title, priority: 'P1' } })
  for (const state of ['open', 'doing', 'blocked']) {
    writeFileSync(backlog, row.replace('Private', 'Học SQL').replace('open', state))
    const before = snapshot()
    for (const title of ['Học SQL', '  HỌC   sql  '.normalize('NFD')]) {
      assert.deepEqual(await request(title), { id: 'dup', error: 'duplicate_active_title' })
    }
    assert.ok('result' in await request('Học SQL nâng cao'))
    assert.deepEqual(snapshot(), before)
  }
  writeFileSync(backlog, '')
  writeFileSync(completed, row.replace('[ ]', '[x]').replace('open', 'done') + ' | completed 2026-01-02')
  assert.ok('result' in await request('Private'))
})

test('apply rejects stale title conflicts and duplicate titles in a single batch before writing', t => {
  const { root, row, backlog, snapshot } = fixture(t)
  const add = (id: string, title: string) => ({ before: null, after: row.replace('T013', id).replace('Private', title) })
  const proposal = { status: 'ok', changes: [add('T014', 'Review')] }
  assert.equal(run(root, 'preview', proposal), 2)
  writeFileSync(backlog, row.replace('Private', 'REVIEW'))
  const before = snapshot()
  assert.throws(() => run(root, 'apply', proposal), /Duplicate active title/)
  assert.throws(() => run(root, 'apply', { status: 'ok', changes: [add('T014', 'SQL'), add('T015', 'sql')] }), /Duplicate active title/)
  assert.deepEqual(snapshot(), before)
})

test('a batch can complete an active task and create its next occurrence', t => {
  const { root, row } = fixture(t)
  const done = row.replace('[ ]', '[x]').replace('open', 'done') + ' | completed 2026-01-02'
  const changes = [{ before: null, after: row.replace('T013', 'T014') }, { before: row, after: done }]
  assert.equal(run(root, 'apply', { status: 'ok', changes }), 2)
})
