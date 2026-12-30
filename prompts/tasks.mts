import { lstatSync, mkdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs'
import { projectPaths } from './core/paths.mts'
import { matches, requireValid as check, validDate, render, taskSchema } from './contract.mts'

const idPattern = /^T\d{3,}$/
export function numberOf(id: string) {
  const n = Number(id.slice(1))
  check(
    idPattern.test(id) && Number.isSafeInteger(n) && n > 0 && id === 'T' + String(n).padStart(3, '0'),
    'Invalid task ID',
  )
  return n
}

function parse(line: string, completed: boolean) {
  check(!/[\r\n\0]/.test(line), 'Invalid task row')
  const fields = line.split(' | ')
  check(
    fields.length >= 5 && fields.every((s) => s && s.trim() === s && !s.includes('|')),
    'Invalid fields',
  )
  const [head, title, priority, state, created, ...extra] = fields
  check(head.startsWith(completed ? '- [x] ' : '- [ ] '), 'Checkbox mismatch')
  const id = head.slice(6)
  const n = numberOf(id)
  check(['P1', 'P2', 'P3'].includes(priority), 'Invalid priority')
  check(completed ? state === 'done' : ['open', 'doing', 'blocked'].includes(state), 'Invalid state')
  check(created.startsWith('created ') && validDate(created.slice(8)), 'Invalid creation date')
  const meta = new Map<string, string>()
  for (const field of extra) {
    const key = field.split(' ')[0]
    if (
      !['created', 'scheduled', 'due', 'completed', 'estimate', 'parent', 'goal', 'plan', 'depends', 'acceptance'].includes(key)
    )
      continue
    const value = field.slice(key.length + 1)
    check(key !== 'created' && value && !meta.has(key), 'Missing or duplicate field')
    if (['scheduled', 'due', 'completed'].includes(key)) check(validDate(value), 'Invalid date')
    if (key === 'estimate')
      check(
        /^[1-9]\d*[mh]$/.test(value) && Number.isSafeInteger(Number(value.slice(0, -1))),
        'Invalid estimate',
      )
    if (key === 'parent') numberOf(value)
    meta.set(key, value)
  }
  check(completed === meta.has('completed'), 'Completion date mismatch')
  if (completed) check(meta.get('completed')! >= created.slice(8), 'Completion before creation')
  const depends = meta.get('depends')?.split(',') ?? []
  depends.forEach(numberOf)
  check(new Set(depends).size === depends.length, 'Duplicate dependency')
  if (depends.length || meta.has('acceptance')) {
    check(meta.has('plan') && meta.has('acceptance'), 'Expected plan and acceptance')
  }
  const notes = extra.filter((v) => !meta.has(v.split(' ')[0]))
  return { line, id, n, state, depends, created, title, priority, scheduled: meta.get('scheduled'),
    due: meta.get('due'), extra, notes, parent: meta.get('parent'), completed }
}

type Files = { backlog: string; completed: string }
function index(files: Files) {
  const tasks = new Map<string, ReturnType<typeof parse>>()
  for (const key of ['backlog', 'completed'] as const) {
    for (const line of files[key].split(/\r?\n/)) {
      if (!/^\s*-\s*\[|^\s*-\s*T\d/.test(line)) continue
      const task = parse(line, key === 'completed')
      check(!tasks.has(task.id), 'Duplicate ID')
      tasks.set(task.id, task)
    }
  }
  for (const task of tasks.values()) {
    const seen = new Set([task.id])
    let parent = task.parent
    while (parent) {
      check(tasks.has(parent) && !seen.has(parent), 'Missing or cyclic parent')
      seen.add(parent)
      parent = tasks.get(parent)!.parent
    }
  }
  const visited = new Set<string>()
  const visiting = new Set<string>()
  function visit(id: string) {
    if (visited.has(id)) return
    const task = tasks.get(id)
    check(task && !visiting.has(id), 'Missing or cyclic dependency')
    visiting.add(id)
    task.depends.forEach(visit)
    visiting.delete(id)
    visited.add(id)
  }
  for (const id of tasks.keys()) visit(id)
  return tasks
}

function append(text: string, row: string) {
  const nl = text.includes('\r\n') ? '\r\n' : '\n'
  return text + (text && !text.endsWith('\n') ? nl : '') + row + nl
}

export function titleKey(title: string) {
  return title.normalize('NFC').trim().replace(/\s+/gu, ' ').toLowerCase()
}

export class DuplicateActiveTitle extends Error {
  constructor() { super('Duplicate active title') }
}

export function prepare(files: Files, output: unknown) {
  check(matches(output), 'Invalid task response schema')
  check(output.status === 'ok', 'No actionable result')
  const existing = index(files)
  let highest = 0
  for (const t of existing.values()) highest = Math.max(highest, t.n)
  const next = { ...files }
  const seen = new Set<string>()
  const newPlainTitles = new Map<string, string>()
  for (const { before, after } of output.changes) {
    const task = parse(after, after.startsWith('- [x] '))
    const prior = existing.get(task.id)
    check(!seen.has(task.id), 'Repeated change')
    seen.add(task.id)
    if (before === null) {
      check(!prior && task.n === ++highest && !task.completed, 'Expected next active ID')
      // Only plain creations have the same shape as create_task proposals.
      if (task.extra.length === 0) newPlainTitles.set(titleKey(task.title), task.id)
      next.backlog = append(next.backlog, after)
    } else {
      check(
        prior && !prior.completed && prior.line === before && prior.created === task.created,
        'Stale or mismatched task',
      )
      check(
        prior.notes.every((note) => task.notes.includes(note)),
        'Edit would lose task notes',
      )
      if (task.completed) {
        check(
          prior.title === task.title &&
            prior.extra.every((s) => task.extra.includes(s)) &&
            prior.line.split(' | ')[2] === after.split(' | ')[2],
          'Completion would lose history',
        )
      }
      const nl = next.backlog.includes('\r\n') ? '\r\n' : '\n'
      const lines = next.backlog.split(nl)
      const i = lines.indexOf(before)
      check(i >= 0, 'Missing exact row')
      if (task.completed) {
        lines.splice(i, 1)
        next.completed = append(next.completed, after)
      } else lines[i] = after
      next.backlog = lines.join(nl)
    }
  }
  const final = index(next)
  // The final batch may complete an old task or add another with the same title.
  if (newPlainTitles.size) {
    for (const task of final.values()) {
      if (task.completed) continue
      const proposedId = newPlainTitles.get(titleKey(task.title))
      if (proposedId && proposedId !== task.id) throw new DuplicateActiveTitle()
    }
  }
  return next
}

// The caller supplies the transport. Tracking receives no variable input or response.
export async function callTask(
  input: unknown,
  files: Files,
  send: (prompt: string, schema: object) => Promise<unknown>,
  track?: (event: ReturnType<typeof render>['metadata']) => void,
) {
  const rendered = render(input)
  track?.(rendered.metadata)
  const output = await send(rendered.prompt, taskSchema())
  check(matches(output), 'Invalid structured response')
  if (output.status === 'ok') prepare(files, output)
  return output
}

function load(root: string) {
  const project = projectPaths(root)
  const directory = project('tasks')
  const path = (key: keyof Files) => project('tasks', key + '.md')
  const read = (key: keyof Files) => {
    const parent = lstatSync(directory, { throwIfNoEntry: false })
    check(!parent || parent.isDirectory(), 'Redirected task directory')
    const stat = lstatSync(path(key), { throwIfNoEntry: false })
    if (!stat) return null
    check(
      stat.isFile() && stat.nlink === 1 && realpathSync(path(key)) === path(key),
      'Redirected task file',
    )
    return readFileSync(path(key), 'utf8')
  }
  const snapshot = { backlog: read('backlog'), completed: read('completed') }
  const original = {
    backlog: snapshot.backlog ?? '# Backlog\n\n',
    completed: snapshot.completed ?? '# Completed tasks\n\n',
  }
  return { directory, path, read, snapshot, original }
}

export function readTasks(root: string) {
  return index(load(root).original)
}

export function run(root: string, operation: string, output?: unknown) {
  const { directory, path, read, snapshot, original } = load(root)
  if (operation === 'check') return index(original).size
  check(operation === 'preview' || operation === 'apply', 'Expected check, preview or apply')
  const next = prepare(original, output)
  if (operation === 'apply') {
    const keys = ['completed', 'backlog'] as const
    for (const k of keys) check(read(k) === snapshot[k], 'Concurrent task edit')
    mkdirSync(directory, { recursive: true })
    for (const k of keys) {
      if (original[k] === next[k]) continue
      check(read(k) === snapshot[k], 'Reconcile task files before retry')
      writeFileSync(path(k), next[k], { flag: snapshot[k] === null ? 'wx' : 'w', flush: true })
      check(read(k) === next[k], 'Verify task file before retry')
    }
    for (const k of keys)
      check(
        read(k) === (next[k] === original[k] ? snapshot[k] : next[k]),
        'Reconcile task files before retry',
      )
  }
  return index(next).size
}
