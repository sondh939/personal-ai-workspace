import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { configV1, defaults, eventV1, projectV1, recordEvent, type Adapter } from './core/contracts.mts'
import { projectPaths, toolkitRoot } from './core/paths.mts'
import { run } from './tasks.mts'

test('versioned boundaries, explicit tracking and project isolation', async () => {
  const adapter: Adapter = {
    id: 'fixture',
    async discover() { return 'unverified' },
    async invoke() { throw new Error('Unexpected invocation') },
  }
  const config = configV1({ ...defaults(), adapters: [adapter.id], tracking: true })
  const project = projectV1({ version: 1, id: 'a', root: tmpdir(), tracking: true })
  assert.equal(await adapter.discover(project.root), 'unverified')
  const event = eventV1({
    version: 1, id: 'e1', requestId: 'r1', projectId: 'a', adapter: adapter.id,
    skill: 'task-management', occurredAt: '2026-12-28T00:00:00.000Z', outcome: 'unknown',
  })
  assert.equal(configV1(defaults()).storage, 'external')
  assert.throws(() => configV1({ ...config, version: 2 }))
  assert.throws(() => configV1({ ...config, adapters: ['a', 'a'] }))
  assert.throws(() => projectV1({ ...project, root: './data' }))
  assert.throws(() => projectV1({ ...project, version: 0 }))
  const seen: unknown[] = []
  const send = (value: unknown) => seen.push(value)
  recordEvent(defaults(), project, event, send)
  recordEvent(config, { ...project, tracking: false }, event, send)
  for (const patch of [
    { version: 2 }, { projectId: 'b' }, { adapter: 'other' }, { prompt: 'private' },
    { id: '' }, { occurredAt: '2026-02-29T00:00:00.000Z' },
  ]) assert.throws(() => recordEvent(config, project, { ...event, ...patch }, send))
  assert.deepEqual(seen, [])
  recordEvent(config, project, event, send)
  assert.deepEqual(seen, [event])
})

test('task-management uses toolkit templates and independent project records', (t) => {
  const cli = join(toolkitRoot, 'prompts/cli.mts')
  const template = readFileSync(join(toolkitRoot, 'templates/task.md'), 'utf8')
  const roots = ['alpha', 'beta'].map((name) => {
    const root = mkdtempSync(join(tmpdir(), 'aiw-' + name + '-'))
    t.after(() => rmSync(root, { recursive: true, force: true }))
    mkdirSync(join(root, 'templates'))
    writeFileSync(join(root, 'templates/task.md'), 'decoy')
    const invoke = (op: string, data?: unknown) => JSON.parse(execFileSync(process.execPath, [cli, op], {
      cwd: root, input: JSON.stringify(data), encoding: 'utf8',
    }))
    const date = '2026-12-28'
    const { prompt } = invoke('render', { date, context: '', request: name })
    assert.ok(prompt.includes(template) && !prompt.includes('decoy'))
    const after = '- [ ] T001 | ' + name + ' | P2 | open | created ' + date
    const batch = { status: 'ok', changes: [{ before: null, after }] }
    assert.equal(invoke('preview', batch).tasks, 1)
    assert.deepEqual(readdirSync(root), ['templates'])
    assert.equal(invoke('apply', batch).tasks, 1)
    assert.equal(invoke('check').tasks, 1)
    return { root, after }
  })
  for (const { root, after } of roots) {
    assert.deepEqual(readdirSync(root).sort(), ['tasks', 'templates'])
    assert.deepEqual(readdirSync(join(root, 'tasks')), ['backlog.md'])
    assert.equal(readFileSync(join(root, 'tasks/backlog.md'), 'utf8'), '# Backlog\n\n' + after + '\n')
    assert.equal(readFileSync(join(root, 'templates/task.md'), 'utf8'), 'decoy')
    assert.throws(() => projectPaths(root)('reports', '..', 'outside'))
  }
  symlinkSync(join(roots[0].root, 'tasks/backlog.md'), join(roots[1].root, 'tasks/completed.md'))
  assert.throws(() => run(roots[1].root, 'check'), /Redirected/)
})
