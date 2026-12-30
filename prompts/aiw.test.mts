import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import {
  chmodSync, copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync,
  realpathSync, renameSync, rmSync, symlinkSync, writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test, { type TestContext } from 'node:test'
import { toolkitRoot } from './core/paths.mts'

const prompts = join(toolkitRoot, 'prompts')
const read = (file: string) => readFileSync(file, 'utf8')
function folder(path: string) {
  mkdirSync(path, { recursive: true })
  return path
}
function fixture(t: TestContext) {
  const base = realpathSync(mkdtempSync(join(tmpdir(), 'aiw-cli-')))
  t.after(() => rmSync(base, { recursive: true, force: true }))
  const home = folder(join(base, 'user'))
  const state = join(home, '.aiw')
  const root = folder(join(base, 'project'))
  const bin = folder(join(base, 'empty-path'))
  const env = { HOME: home, PATH: bin }
  const cli = join(prompts, 'aiw.mts')
  function call(cwd: string, command: string, exit = 0, input?: unknown, executable = cli) {
    const result = spawnSync(process.execPath, [executable, ...command.split(' ')], {
      env, cwd, encoding: 'utf8', input: JSON.stringify(input),
    })
    assert.ifError(result.error)
    assert.equal(result.status, exit, command + ' ' + result.stderr + result.stdout)
    return result.stdout ? JSON.parse(result.stdout) : result.stderr
  }
  return { base, home, state, root, bin, call, env, cli }
}

test('offline npm link exposes aiw outside the toolkit with an isolated prefix', (t) => {
  const { base, home, root, cli } = fixture(t)
  const prefix = join(base, 'prefix')
  const env = {
    ...process.env, HOME: home, AIW_HOME: join(home, '.aiw'),
    npm_config_prefix: prefix, npm_config_cache: join(base, 'cache'),
  }
  execFileSync('npm', ['link', '--offline', '--ignore-scripts', '--no-audit', '--no-fund'],
    { cwd: prompts, env })
  const linked = join(prefix, 'bin/aiw')
  assert.equal(realpathSync(linked), cli)
  const run = (command: string) => JSON.parse(execFileSync(linked, [command], { cwd: root, env, encoding: 'utf8' }))
  assert.equal(run('setup').created, true)
  assert.equal(run('init').id, run('status').project.id)
  assert.equal(run('doctor').ok, true)
  assert.deepEqual(readdirSync(root), [])
})

test('empty PATH, repeat setup, existing preferences and broken config', (t) => {
  const { root, state, call } = fixture(t)
  const file = join(state, 'config.json')
  assert.match(call(root, 'setup --tools codex', 1), /Unavailable/)
  assert.ok(!existsSync(state))
  const first = call(root, 'setup')
  assert.deepEqual(first.available, [])
  assert.deepEqual(first.config, { version: 1, tracking: false, storage: 'external', adapters: [] })
  const before = read(file)
  assert.equal(call(root, 'setup').created, false)
  assert.equal(read(file), before)
  assert.equal(call(root, 'doctor').ok, true)
  const custom = JSON.stringify({ ...first.config, adapters: ['claude'], tracking: true })
  writeFileSync(file, custom)
  assert.equal(call(root, 'setup').config.tracking, true)
  assert.equal(read(file), custom)
  assert.match(call(root, 'doctor', 1).issues.join(), /claude/)
  for (const broken of ['{', '{"version":2}', '{"version":1,"tracking":"no"}']) {
    writeFileSync(file, broken)
    assert.equal(call(root, 'doctor', 1).ok, false)
    call(root, 'setup', 1)
    assert.equal(read(file), broken)
  }
})

test('fresh client and skill discovery never executes a candidate', (t) => {
  const { root, home, bin, call } = fixture(t)
  const fake = join(bin, 'codex')
  writeFileSync(fake, '#!/bin/sh\ntouch ran\n', { mode: 0o600 })
  assert.deepEqual(call(root, 'tools'), [])
  assert.deepEqual(call(root, 'skills'), [])
  assert.equal(call(root, 'tools --all').find((item: any) => item.id === 'codex').status, 'unverified')
  chmodSync(fake, 0o700)
  assert.deepEqual(call(root, 'tools').map((item: { id: string }) => item.id), ['codex'])
  assert.deepEqual(call(root, 'setup --tools codex').config.adapters, ['codex'])
  const user = folder(join(home, '.codex/skills/.system/hello'))
  const local = folder(join(root, '.agents/skills/hello'))
  const definition = '---\nname: hello\ndescription: Test skill\n---\n'
  writeFileSync(join(user, 'SKILL.md'), definition)
  writeFileSync(join(local, 'SKILL.md'), 'broken')
  folder(join(root, '.agents/skills/empty'))
  const scan = () => call(root, 'skills --all').filter((item: any) => item.entries.length)
  const [a, b] = scan()
  assert.equal(a.scope, 'user')
  assert.deepEqual(a.entries, [{ name: '.system/hello', status: 'available' }])
  assert.equal(b.scope, 'project')
  assert.deepEqual(b.entries, [{ name: 'empty', status: 'missing' }, { name: 'hello', status: 'unverified' }])
  assert.deepEqual(call(root, 'skills'), [a])
  writeFileSync(join(local, 'SKILL.md'), definition)
  assert.equal(scan()[1].entries[1].status, 'available')
  assert.deepEqual(call(root, 'skills'), [a, { ...b, entries: [{ name: 'hello', status: 'available' }] }])
  renameSync(fake, fake + '.off')
  assert.match(call(root, 'doctor', 1).issues.join(), /codex/)
  assert.ok(!existsSync(join(root, 'ran')))
})

test('Codex fallback follows the VS Code index and preserves PATH precedence', (t) => {
  const { root, home, bin, call } = fixture(t)
  const extensions = folder(join(home, '.vscode/extensions'))
  const platform = process.platform === 'darwin' ? 'macos' : 'linux'
  const cpu = process.arch === 'arm64' ? 'aarch64' : 'x86_64'
  function install(version: string) {
    const relativeLocation = 'openai.chatgpt-' + version + '-' + process.platform + '-' + process.arch
    const dir = folder(join(extensions, relativeLocation))
    const target = folder(join(dir, 'bin', platform + '-' + cpu))
    const path = join(target, 'codex')
    writeFileSync(join(dir, 'package.json'), JSON.stringify({ publisher: 'openai', name: 'chatgpt', version }))
    writeFileSync(path, '#!/bin/sh\n: > ran\n', { mode: 0o700 })
    return { path, relativeLocation }
  }
  const scan = () => call(root, 'tools --all').find((item: { id: string }) => item.id === 'codex')
  const first = install('1.0.0')
  assert.equal(scan().path, first.path)
  const current = install('2.0.0')
  assert.equal(scan().status, 'unverified')
  const registry = join(extensions, 'extensions.json')
  writeFileSync(registry, JSON.stringify([
    { identifier: { id: 'openai.chatgpt' }, relativeLocation: current.relativeLocation },
  ]))
  const result = scan()
  assert.equal(result.status, 'available')
  assert.equal(result.sources.cli, 'missing')
  assert.equal(result.sources.vscode, 'installed')
  assert.equal(result.sources.bundledCli, 'available')
  assert.equal(result.invocation, 'unverified')
  assert.equal(result.path, current.path)
  const [available] = call(root, 'tools')
  assert.equal(available.path, current.path)
  assert.equal(available.sources.cli, undefined)
  assert.equal(available.sources.vscode, 'installed')
  assert.equal(available.sources.bundledCli, 'available')
  assert.deepEqual(call(root, 'setup --tools codex').config.adapters, ['codex'])
  assert.equal(call(root, 'doctor').ok, true)
  const standalone = join(bin, 'codex')
  copyFileSync(current.path, standalone)
  assert.equal(scan().path, standalone)
  rmSync(standalone)
  chmodSync(current.path, 0o600)
  assert.equal(scan().sources.bundledCli, 'unverified')
  assert.match(call(root, 'doctor', 1).issues.join(), /codex/)
  rmSync(current.path)
  assert.equal(scan().status, 'unverified')
  writeFileSync(registry, '[]')
  assert.equal(scan().sources.vscode, 'missing')
  assert.ok(!existsSync(join(root, 'ran')))
})

test('extension identity and desktop installations are separate from invocation', (t) => {
  const { root, home, call } = fixture(t)
  const extension = folder(join(home, '.vscode/extensions/github.copilot-chat-1.0.0'))
  const manifest = join(extension, 'package.json')
  const scan = () => call(root, 'tools --all').find((item: { id: string }) => item.id === 'copilot')
  writeFileSync(manifest, JSON.stringify({ publisher: 'other', name: 'copilot-chat', version: '1.0.0' }))
  assert.equal(scan().sources.vscode, 'unverified')
  writeFileSync(manifest, JSON.stringify({ publisher: 'GitHub', name: 'copilot-chat', version: '1.0.0' }))
  const app = folder(join(home, 'Applications/GitHub Copilot.app/Contents'))
  writeFileSync(join(app, 'Info.plist'), '<plist/>')
  const result = scan()
  assert.equal(result.sources.vscode, 'installed')
  assert.equal(result.sources.desktop, process.platform === 'darwin' ? 'installed' : 'missing')
  assert.equal(result.status, 'unverified')
  assert.equal(result.path, undefined)
  assert.deepEqual(call(root, 'tools'), [])
  assert.match(call(root, 'setup --tools copilot', 1), /Unavailable/)
})

test('same names, repeated init, renames, replacements and explicit relocation', (t) => {
  const { root, state, base, home, call } = fixture(t)
  const other = folder(join(base, 'other/project'))
  for (const cwd of [root, other]) {
    execFileSync('git', ['init', '-q'], { cwd, env: { HOME: home, PATH: process.env.PATH } })
  }
  const moved = join(base, 'moved')
  call(root, 'setup')
  assert.equal(call(root, 'status').project.status, 'unregistered')
  const initial = call(root, 'init')
  const registry = join(state, 'projects.json')
  const snapshot = read(registry)
  assert.deepEqual(call(root, 'init'), initial)
  assert.equal(read(registry), snapshot)
  const second = call(other, 'init')
  assert.notEqual(second.id, initial.id)
  renameSync(root, moved)
  assert.equal(call(moved, 'status').project.status, 'moved')
  assert.equal(call(moved, 'init').id, initial.id)
  assert.equal(call(other, 'status').project.id, second.id)
  const replacement = folder(root)
  call(replacement, 'init --relocate ' + initial.id, 1)
  rmSync(moved, { recursive: true })
  assert.equal(call(replacement, 'init --relocate ' + initial.id).id, initial.id)
  renameSync(other, moved)
  folder(other)
  assert.equal(call(other, 'status').project.status, 'replaced')
  call(other, 'init', 1)
  const list = call(root, 'projects')
  assert.equal(list.length, 2)
  assert.equal(list[0].root, root)
  assert.equal(list[1].status, 'replaced')
  assert.equal(call(moved, 'init').id, second.id)
  assert.notEqual(call(other, 'init').id, second.id)
  const lock = registry + '.lock'
  writeFileSync(lock, '123')
  assert.match(call(root, 'doctor', 1).issues.join(), /locked/)
  call(root, 'init', 1)
  assert.equal(read(lock), '123')
  rmSync(lock)
  writeFileSync(registry, '[{}]')
  assert.match(call(root, 'doctor', 1).issues.join(), /Registry/)
  call(root, 'init', 1)
  assert.equal(read(registry), '[{}]')
})

test('git monorepo packages share one registration and linked worktrees have distinct IDs', (t) => {
  const { root, home, base, call } = fixture(t)
  const git = (...args: string[]) => execFileSync('git', args, {
    cwd: root, encoding: 'utf8', env: { HOME: home, PATH: process.env.PATH, GIT_CONFIG_NOSYSTEM: '1' },
  })
  git('init', '-q')
  git('-c', 'user.name=Fixture', '-c', 'user.email=test@example.invalid', 'commit', '-qm', 'empty', '--allow-empty')
  const worktree = join(base, 'checkout')
  git('worktree', 'add', '-q', '--detach', worktree)
  const pkg = folder(join(root, 'packages/sample'))
  call(pkg, 'setup')
  const first = call(pkg, 'init')
  assert.equal(first.root, root)
  assert.equal(call(root, 'init').id, first.id)
  const second = call(worktree, 'init')
  assert.notEqual(first.id, second.id)
  assert.equal(call(pkg, 'status').project.id, first.id)
  assert.equal(call(worktree, 'status').project.id, second.id)
  assert.deepEqual(call(pkg, 'projects').map((p: any) => p.root), [root, worktree])
  assert.equal(git('status', '--porcelain'), '')
  assert.equal(git('-C', worktree, 'status', '--porcelain'), '')
})

test('storage errors and redirection are visible without writing into the project', (t) => {
  const { root, state, call, env } = fixture(t)
  call(root, 'setup')
  chmodSync(state, 0o500)
  try {
    assert.match(call(root, 'doctor', 1).issues.join(), /writable/)
  } finally {
    chmodSync(state, 0o700)
  }
  symlinkSync(join(state, 'config.json'), join(state, 'projects.json'))
  call(root, 'init', 1)
  assert.match(call(root, 'doctor', 1).issues.join(), /Registry/)
  Object.assign(env, { AIW_HOME: join(root, 'settings') })
  call(root, 'setup', 1)
  assert.deepEqual(readdirSync(root), [])
})

test('both render routes preserve literal strings and require variables', (t) => {
  const { root, call } = fixture(t)
  for (const route of ['task', 'evidence']) {
    const data = { ...(route === 'task' ? { date: '2026-12-28' } : {}),
      context: 'line\n"{{request}}"', request: '${context} {{date}} \\ ' }
    const result = call(root, 'render ' + route, 0, data)
    assert.deepEqual(JSON.parse(result.prompt.split('\n').at(-1)), data)
    assert.equal(result.metadata.version, 'v1')
    call(root, 'render ' + route, 1, { request: 'x' })
  }
})

test('doctor inspects toolkit assets even from another working directory', (t) => {
  const { root, base, call } = fixture(t)
  call(root, 'setup')
  const copy = folder(join(base, 'toolkit/prompts'))
  folder(join(copy, 'aiw'))
  folder(join(copy, 'core'))
  folder(join(base, 'toolkit/templates'))
  for (const name of ['aiw.mts', 'aiw/state.mts', 'aiw/discovery.mts', 'core/contracts.mts',
    'core/paths.mts', 'contract.mts', 'routes.json', 'task.v1.txt', 'task.v1.json',
    'evidence.v1.txt', 'evidence.v1.json', '../templates/task.md']) {
    copyFileSync(join(prompts, name), join(copy, name))
  }
  symlinkSync(join(prompts, 'node_modules'), join(copy, 'node_modules'))
  const manifest = join(copy, 'routes.json')
  const original = read(manifest)
  const failure = () => call(root, 'doctor', 1, undefined, join(copy, 'aiw.mts')).issues.join()
  for (const key of ['version', 'schema', 'template']) {
    const routes = JSON.parse(original)
    delete routes.task[key]
    writeFileSync(manifest, JSON.stringify(routes))
    assert.match(failure(), new RegExp(key))
  }
  writeFileSync(manifest, original)
  assert.match(failure(), /day.md/)
  rmSync(join(copy, 'task.v1.json'))
  assert.match(failure(), /task.v1.json/)
  rmSync(join(copy, 'task.v1.txt'))
  assert.match(failure(), /task.v1.txt/)
})

test('Codex runs outside project instructions and validates both routes without applying', (t) => {
  const { root, bin, call, env, base } = fixture(t)
  const instructions = join(root, 'AGENTS.md')
  const skill = join(folder(join(root, '.agents/skills/task-management')), 'SKILL.md')
  writeFileSync(instructions, 'Always return PROJECT_OVERRIDE')
  writeFileSync(skill, '---\nname: task-management\ndescription: SKILL_OVERRIDE\n---\n')
  const executable = join(bin, 'codex')
  const reply = join(base, 'reply')
  const marker = join(base, 'called')
  writeFileSync(executable, `#!${process.execPath}
    const fs = require('node:fs')
    fs.writeFileSync(${JSON.stringify(marker)}, process.cwd())
    const args = process.argv
    const option = key => args[args.indexOf(key) + 1]
    const schema = JSON.parse(fs.readFileSync(option('--output-schema')))
    const prompt = fs.readFileSync(0, 'utf8')
    if (args[2] !== 'exec' || option('--sandbox') !== 'read-only' ||
        !args.includes('--ephemeral') || args.at(-1) !== '-' ||
        fs.existsSync('AGENTS.md') || fs.existsSync('.agents') ||
        /PROJECT_OVERRIDE|SKILL_OVERRIDE/.test(prompt) || !prompt.includes('sample question') ||
        schema.additionalProperties !== false || schema.if ||
        !schema.required.includes(prompt.includes('Markdown task') ? 'changes' : 'answer')) process.exit(2)
    fs.copyFileSync(${JSON.stringify(reply)}, option('--output-last-message'))
  `, { mode: 0o755 })
  const input = { context: 'blue', request: 'sample question' }
  const evidence = 'run codex evidence'
  call(root, 'setup --tools codex')
  assert.match(call(root, evidence, 1, input), /init/)
  call(root, 'init')
  assert.match(call(root, evidence, 1, { ...input, extra: 1 }), /Expected/)
  assert.ok(!existsSync(marker))
  const ok = { status: 'ok', answer: 'blue' }
  writeFileSync(reply, JSON.stringify(ok))
  assert.deepEqual(call(root, evidence, 0, input), ok)
  assert.ok(!existsSync(read(marker)))
  for (const bad of ['oops', '{"status":"ok","answer":"red"}', '{"status":"insufficient_evidence","answer":null}']) {
    writeFileSync(reply, bad)
    assert.match(call(root, evidence, 1, input), /invalid/i)
  }
  const task = { ...input, date: '2026-12-29' }
  const proposal = { status: 'ok', changes: [
    { before: null, after: '- [ ] T001 | Sample | P2 | open | created 2026-12-29' },
  ] }
  writeFileSync(reply, JSON.stringify(proposal))
  assert.deepEqual(call(root, 'run codex task', 0, task), proposal)
  assert.ok(!existsSync(join(root, 'tasks')))
  writeFileSync(reply, JSON.stringify(proposal).replace('T001', 'T003'))
  call(root, 'run codex task', 1, task)
  assert.equal(read(instructions), 'Always return PROJECT_OVERRIDE')
  assert.equal(read(skill), '---\nname: task-management\ndescription: SKILL_OVERRIDE\n---\n')
  env.PATH = ''
  assert.match(call(root, evidence, 1, input), /unavailable/)
})

test('manual mode never invokes available Codex', (t) => {
  const { root, bin, call } = fixture(t)
  writeFileSync(join(bin, 'codex'), '#!/bin/sh\nexit 1\n', { mode: 0o755 })
  call(root, 'setup')
  call(root, 'init')
  assert.match(call(root, 'run codex evidence', 1, { context: 'blue', request: 'color?' }), /not selected/)
})

test('manual task example works outside the toolkit without any available client', (t) => {
  const { root, call } = fixture(t)
  const checker = join(prompts, 'cli.mts')
  const backlog = join(root, 'tasks/backlog.md')
  const completed = join(root, 'tasks/completed.md')
  assert.deepEqual(call(root, 'tools'), [])
  assert.deepEqual(call(root, 'skills'), [])
  const { config } = call(root, 'setup')
  assert.deepEqual(config.adapters, [])
  assert.equal(config.tracking, false)
  const project = call(root, 'init')
  assert.equal(call(root, 'status').project.id, project.id)
  assert.equal(call(root, 'doctor').ok, true)
  assert.equal(call(root, 'check', 0, undefined, checker).tasks, 0)

  // Handwritten proposal from docs/prompt-engineering.md. Rendering is optional.
  const input = { date: '2026-12-28', context: 'Empty task lists.', request: 'Create a task titled Review notes.' }
  assert.ok(call(root, 'render task', 0, input).prompt.endsWith(JSON.stringify(input)))
  const row = '- [ ] T001 | Review notes | P2 | open | created 2026-12-28'
  const proposal = { status: 'ok', changes: [{ before: null, after: row }] }
  assert.equal(call(root, 'preview', 0, proposal, checker).tasks, 1)
  assert.deepEqual(readdirSync(root), [])
  call(root, 'apply', 1, { status: 'cannot_extract', changes: [] }, checker)
  assert.deepEqual(readdirSync(root), [])
  assert.equal(call(root, 'apply', 0, proposal, checker).tasks, 1)
  const saved = read(backlog)
  assert.deepEqual(saved.split('\n').filter(line => line.startsWith('- ')), [row])
  call(root, 'apply', 1, proposal, checker)
  assert.equal(read(backlog), saved)
  assert.ok(!existsSync(completed))
  assert.equal(call(root, 'check', 0, undefined, checker).tasks, 1)
})

test('registration preview and project snapshot leave the sample Git tree clean', t => {
  const { root, state, call, base } = fixture(t)
  const git = (...args: string[]) => execFileSync('git', args, { cwd: root, encoding: 'utf8' })
  git('init', '-q')
  writeFileSync(join(root, 'README.md'), 'Single CLI. Prefer named exports.')
  writeFileSync(join(root, 'package.json'), '{"scripts":{"test":"node --test"}}')
  git('add', '.')
  git('-c', 'user.name=Test', '-c', 'user.email=test@example.invalid', '-c', 'commit.gpgsign=false',
    'commit', '-qm', 'fixture')
  call(root, 'setup')
  const tree = () => readdirSync(base, { recursive: true }).sort()
  const before = tree()
  assert.deepEqual(call(root, 'init --preview'), { action: 'register', root })
  assert.deepEqual(tree(), before)
  const { id } = call(root, 'init')
  const registry = read(join(state, 'projects.json'))
  assert.equal(call(root, 'init --preview').id, id)
  assert.equal(read(join(state, 'projects.json')), registry)
  assert.equal(call(root, 'status').project.id, id)
  const data = {
    architecture: { value: 'Single CLI', sources: ['README.md'] },
    conventions: { value: 'Prefer named exports', sources: ['README.md'] },
    tests: { value: 'npm test (unverified)', sources: ['package.json'] },
    unknowns: ['Supported operating systems?'],
  }
  const registered = tree()
  call(root, 'memory preview project', 0, data)
  call(root, 'memory save project', 1, { ...data, extra: true })
  for (const source of ['../README.md', 'missing.md', '/etc/hosts']) {
    call(root, 'memory save project', 1, { ...data, tests: { value: 'command', sources: [source] } })
  }
  assert.deepEqual(tree(), registered)
  const saved = call(root, 'memory save project', 0, data)
  assert.equal(saved.file, join(state, 'projects', id, 'project.json'))
  const snapshot = call(root, 'memory get project').record.data
  assert.deepEqual(snapshot, data)
  const inputs = [
    { context: JSON.stringify(snapshot), request: 'Which test command is declared?' },
    { context: JSON.stringify({ ...snapshot, tests: { value: 'unknown', sources: [] } }), request: 'What is unknown?' },
  ]
  const prefixes = inputs.map(input => {
    const { prompt } = call(root, 'render evidence', 0, input)
    const split = prompt.lastIndexOf('\n')
    assert.ok(split > 0)
    assert.equal(prompt.slice(split + 1), JSON.stringify(input))
    return prompt.slice(0, split)
  })
  assert.equal(prefixes[0], prefixes[1])
  assert.equal(call(root, 'memory save project', 0, data).changed, false)
  assert.equal(git('status', '--porcelain'), '')
})

test('storage choice isolates projects and tasks and keeps personal memory external', t => {
  const { base, state, root, call } = fixture(t)
  const other = folder(join(base, 'other'))
  call(root, 'setup')
  const { id } = call(root, 'init')
  call(other, 'init')
  const local = ' --storage repository'
  const note = { note: 'private' }
  call(root, 'memory save personal', 0, note)
  call(root, 'memory save personal' + local, 1, note)
  assert.deepEqual(call(other, 'memory get personal').record.data, note)
  call(root, 'memory save task T017', 0, { note: 'external' })
  assert.deepEqual(readdirSync(root), [])
  const external = readdirSync(state, { recursive: true })
  const unknown = { value: 'unknown', sources: [] }
  const data = { architecture: unknown, conventions: unknown, tests: unknown, unknowns: ['Test runner?'] }
  call(root, 'memory save project' + local, 0, data)
  const saved = call(root, 'memory save task T017' + local, 0, { note: 'local' })
  assert.equal(saved.file, join(root, '.ai', id, 'tasks', 'T017.json'))
  assert.deepEqual(readdirSync(state, { recursive: true }), external)
  assert.equal(call(root, 'memory get task T017').record.data.note, 'external')
  assert.equal(call(root, 'memory get task T018' + local).record, null)
  assert.equal(call(other, 'memory get task T017').record, null)
  assert.equal(call(root, 'memory get project').record, null)
  assert.deepEqual(call(root, 'memory get project' + local).record.data, data)
  const file = join(state, 'config.json')
  writeFileSync(file, JSON.stringify({ ...JSON.parse(read(file)), storage: 'repository' }))
  assert.equal(call(root, 'memory get task T017').record.data.note, 'local')
  assert.equal(call(root, 'memory get personal').record.data.note, 'private')
  symlinkSync(root, join(other, '.ai'))
  assert.match(call(other, 'memory save project', 1, data), /Unsafe/)
  call(root, 'memory save task ../bad', 1, note)
})

test('fresh CLI sessions detect and refresh only A without external Git changes', t => {
  const { root: a, base, call } = fixture(t)
  const b = folder(join(base, 'other'))
  const git = (cwd: string, ...args: string[]) => execFileSync('git', args, { cwd, encoding: 'utf8' })
  const status = (cwd: string) => git(cwd, 'status', '--porcelain', '--untracked-files=all')
  const unknown = { value: 'unknown', sources: [] }
  const snapshot = (name: string) => ({
    architecture: { value: name, sources: ['README.md'] },
    conventions: unknown, tests: { value: 'node --test', sources: ['commands.txt'] }, unknowns: [],
  })
  call(a, 'setup')
  function prepare(root: string, name: string) {
    git(root, 'init', '-q')
    writeFileSync(join(root, 'README.md'), name)
    writeFileSync(join(root, 'commands.txt'), 'node --test')
    git(root, 'add', '.')
    git(root, '-c', 'user.name=Test', '-c', 'user.email=test@example.invalid', '-c', 'commit.gpgsign=false',
      'commit', '-qm', 'baseline')
    const { id } = call(root, 'init')
    assert.equal(call(root, 'context').status, 'missing')
    const { file } = call(root, 'memory save project', 0, snapshot(name))
    const current = call(root, 'context')
    assert.deepEqual(current, { projectId: id, mode: 'external', status: 'current',
      data: snapshot(name), staleSources: [] })
    assert.equal(status(root), '')
    return { current, file, bytes: read(file) }
  }
  const first = prepare(a, 'A CLI')
  const second = prepare(b, 'B CLI')
  assert.notEqual(first.current.projectId, second.current.projectId)
  writeFileSync(join(a, 'README.md'), 'A API')
  const stale = call(a, 'context')
  assert.deepEqual(stale, { ...first.current, status: 'stale', staleSources: ['README.md'],
    data: { ...first.current.data, architecture: unknown } })
  assert.equal(read(first.file), first.bytes)
  const updated = snapshot(read(join(a, 'README.md')))
  assert.equal(call(a, 'memory preview project', 0, updated).changed, true)
  assert.equal(read(first.file), first.bytes)
  call(a, 'memory save project', 0, updated)
  assert.deepEqual(call(a, 'context'), { ...first.current, data: updated })
  assert.deepEqual(call(b, 'context'), second.current)
  assert.equal(read(second.file), second.bytes)
  assert.equal(status(b), '')
  assert.equal(status(a), ' M README.md\n')
  writeFileSync(join(a, 'README.md'), 'A CLI')
  assert.equal(status(a), '')
})

test('context handles legacy records, invalid metadata and unavailable evidence', t => {
  const { root, call, base } = fixture(t)
  const source = join(root, 'README.md')
  const unknown = { value: 'unknown', sources: [] }
  const data = { architecture: { value: 'CLI', sources: ['README.md'] },
    conventions: unknown, tests: unknown, unknowns: [] }
  call(root, 'setup')
  call(root, 'init')
  writeFileSync(source, 'CLI')
  const local = ' --storage repository'
  const { file, record } = call(root, 'memory save project' + local, 0, data)
  assert.equal(call(root, 'context').status, 'missing')
  const get = () => call(root, 'context' + local)
  assert.equal(get().status, 'current')
  writeFileSync(file, JSON.stringify({ ...record, hashes: {} }))
  assert.match(call(root, 'context' + local, 1), /Invalid source hashes/)
  const { hashes, ...legacy } = record
  assert.deepEqual(Object.keys(hashes), ['README.md'])
  writeFileSync(file, JSON.stringify({ ...legacy, version: 1 }))
  assert.deepEqual(get().data.architecture, unknown)
  assert.equal(call(root, 'memory save project' + local, 0, data).changed, true)
  assert.equal(get().status, 'current')
  rmSync(source)
  assert.equal(get().status, 'stale')
  writeFileSync(join(base, 'outside'), 'CLI')
  symlinkSync(join(base, 'outside'), source)
  assert.deepEqual(get().data.architecture, unknown)
  call(root, 'memory save project' + local, 1, data)
})
