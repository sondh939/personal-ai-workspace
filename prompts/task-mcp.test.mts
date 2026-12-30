import test, { type TestContext } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync, symlinkSync, renameSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js'

async function session(t: TestContext) {
  const cwd = mkdtempSync(join(tmpdir(), 'aiw-mcp-'))
  t.after(() => rmSync(cwd, { recursive: true, force: true }))
  mkdirSync(join(cwd, 'tasks'))
  const active = join(cwd, 'tasks/backlog.md')
  const done = join(cwd, 'tasks/completed.md')
  const rows = [
    '- [ ] T011 | Review MCP | P1 | doing | created 2026-01-02 | scheduled 2026-01-03 | plan private.md | acceptance private-note | depends T002',
    '- [ ] T003 | Đọc MCP | P2 | open | created 2026-01-01',
  ]
  writeFileSync(active, rows.join('\n'))
  writeFileSync(done, '- [x] T002 | Learn MCP | P2 | done | created 2026-01-01 | completed 2026-01-02\n')
  const snapshot = () => [active, done].map(file => readFileSync(file, 'utf8'))
  const before = snapshot()
  const client = new Client({ name: 'aiw-test', version: '1' })
  const transport = new StdioClientTransport({
    command: process.execPath, cwd, stderr: 'pipe',
    args: [fileURLToPath(new URL('task-mcp.mts', import.meta.url))],
  })
  let logs = ''
  transport.stderr!.on('data', chunk => { logs += chunk })
  await client.connect(transport)
  t.after(async () => {
    await client.close()
    assert.doesNotMatch(logs, /private|Review MCP|Learn MCP|secret-query/)
  })
  const call = (name: string, args: Record<string, unknown>) => client.callTool({ name, arguments: args })
  return { client, call, active, done, rows, unchanged: () => assert.deepEqual(snapshot(), before) }
}

test('stdio discovers three read tools and a resource template, serves fresh validated data', async t => {
  const { client, call, active, rows, unchanged } = await session(t)
  const { tools } = await client.listTools()
  assert.deepEqual(tools.map(tool => tool.name).sort(), ['get_task_status', 'list_tasks', 'search_tasks'])
  assert.ok(tools.every(tool => tool.annotations?.readOnlyHint))
  assert.deepEqual((await client.listResources()).resources, [])
  assert.equal((await client.listResourceTemplates()).resourceTemplates[0].uriTemplate, 'aiw://tasks/{id}')
  assert.deepEqual((await call('get_task_status', { id: 'T002' })).structuredContent, { id: 'T002', state: 'done' })
  assert.deepEqual((await call('list_tasks', { state: 'doing', offset: 0, limit: 10 })).structuredContent,
    { tasks: [{ id: 'T011', state: 'doing' }] })
  for (const args of [{ query: ' mCp ', offset: 1, limit: 1 }, { query: 't003' },
    { query: 'ĐỌC'.normalize('NFD') }, { query: 'mcp', state: 'open' }]) {
    assert.deepEqual((await call('search_tasks', args)).structuredContent,
      { tasks: [{ id: 'T003', title: 'Đọc MCP', priority: 'P2', state: 'open' }] })
  }
  assert.deepEqual((await call('search_tasks', { query: 'secret-query' })).structuredContent, { tasks: [] })
  const { contents } = await client.readResource({ uri: 'aiw://tasks/T011' })
  assert.ok('text' in contents[0])
  assert.deepEqual(JSON.parse(contents[0].text), { id: 'T011', title: 'Review MCP',
    state: 'doing', priority: 'P1', scheduled: '2026-01-03', depends: ['T002'] })
  unchanged()
  writeFileSync(active, rows.join('\n').replace('doing', 'blocked'))
  assert.deepEqual((await call('get_task_status', { id: 'T011' })).structuredContent, { id: 'T011', state: 'blocked' })
})

test('mutations, invalid inputs and arbitrary resources cannot access or change task files', async t => {
  const { client, call, unchanged } = await session(t)
  for (const name of ['create_task', 'complete_task', 'delete_task', 'apply']) {
    assert.equal((await call(name, { title: 'private', priority: 'P1' })).isError, true)
  }
  for (const args of [{ query: ' ' }, { query: 'a', limit: 51 }, { query: 'a', root: '..' },
    { query: 'a', offset: -1 }, { query: 'a', state: 'other' }]) {
    assert.equal((await call('search_tasks', args)).isError, true)
  }
  for (const uri of ['file:///private', 'aiw://tasks/T002?path=private', 'aiw://tasks/../T002',
    'aiw://tasks/T0002', 'aiw://tasks/T999']) {
    await assert.rejects(client.readResource({ uri }), /task_unavailable/)
  }
  unchanged()
})

test('a duplicate ID or redirected file fails closed across both task lists', async t => {
  const { client, call, active, done, rows } = await session(t)
  writeFileSync(active, rows[0].replace('T011', 'T002'))
  for (const redirect of [false, true]) {
    if (redirect) {
      writeFileSync(active, rows.join('\n'))
      renameSync(done, done + '.private')
      symlinkSync(done + '.private', done)
    }
    const result = await call('search_tasks', { query: 'mcp' })
    assert.equal(result.isError, true)
    assert.deepEqual(result.content, [{ type: 'text', text: 'task_unavailable' }])
    await assert.rejects(client.readResource({ uri: 'aiw://tasks/T002' }), /task_unavailable/)
  }
})
