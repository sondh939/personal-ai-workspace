import { Ajv } from 'ajv'
import { randomUUID } from 'node:crypto'
import { isDeepStrictEqual } from 'node:util'
import { lstatSync, mkdirSync, readFileSync, renameSync, unlinkSync } from 'node:fs'
import { isAbsolute, join } from 'node:path'
import { config, read, status, storage, writeNew } from './state.mts'

const ajv = new Ajv({ strict: true, ownProperties: true })
const text = { type: 'string', pattern: '\\S' }
const list = { type: 'array', items: text, uniqueItems: true }
function object(properties: Record<string, unknown>) {
  return { type: 'object', properties, required: Object.keys(properties), additionalProperties: false }
}
const fact = object({ value: text, sources: list })
const projectData = ajv.compile(object({
  architecture: fact, conventions: fact, tests: fact, unknowns: list,
}))
const note = ajv.compile(object({ note: text }))

function validate(scope: string, data: unknown, root?: string) {
  if (scope !== 'project') {
    if (!note(data)) throw new Error('Expected a nonempty note')
    return
  }
  if (!projectData(data)) throw new Error('Invalid project context')
  for (const field of ['architecture', 'conventions', 'tests']) {
    const { value, sources } = (data as Record<string, { value: string; sources: string[] }>)[field]
    if ((value.trim() === 'unknown') !== (sources.length === 0)) throw new Error('Check evidence for ' + field)
    for (const source of sources) {
      if (isAbsolute(source) || /[\\:\x00-\x1f]/.test(source) ||
          source.split('/').some(part => !part || ['.', '..', '.git', '.ai'].includes(part))) {
        throw new Error('Expected relative project evidence')
      }
      if (root) {
        const parts = source.split('/')
        const name = parts.pop()!
        const path = join(directory(root, parts, false), name)
        if (!lstatSync(path, { throwIfNoEntry: false })?.isFile()) throw new Error('Missing or unsafe source')
      }
    }
  }
}

// Check every component before descending, even when previewing an absent file.
function directory(base: string, parts: string[], create: boolean) {
  let dir = base
  for (const part of parts) {
    dir = join(dir, part)
    const info = lstatSync(dir, { throwIfNoEntry: false })
    if (info && !info.isDirectory()) throw new Error('Unsafe memory directory')
    if (!info && create) mkdirSync(dir, { mode: 0o700 })
  }
  return dir
}

export function memory(root: string, args: string[]) {
  const [action, scope, ...rest] = args
  if (!['get', 'preview', 'save'].includes(action) || !['personal', 'project', 'task'].includes(scope)) {
    throw new Error('Invalid memory command')
  }
  const taskId = scope === 'task' ? rest.shift() : null
  if (scope === 'task' && (!taskId || !/^T[0-9]{3,}$/.test(taskId))) throw new Error('Expected task ID')
  const personal = scope === 'personal'
  const settings = config(root)
  let mode = personal ? 'external' : settings.storage
  if (rest.length) {
    const [flag, choice] = rest
    if (rest.length !== 2 || flag !== '--storage' || (choice !== 'external' && choice !== 'repository')) {
      throw new Error('Invalid storage option')
    }
    mode = choice
  }
  if (personal && mode !== 'external') throw new Error('Personal memory is external only')
  let projectId: string | null = null
  if (!personal) {
    const current = status(root)
    if (current.status !== 'registered' || !('id' in current)) throw new Error('Run aiw init first')
    projectId = current.id
  }
  const base = mode === 'external' ? storage() : root
  const parts = personal ? ['personal'] : [
    ...(mode === 'external' ? ['projects'] : ['.ai']), projectId!,
    ...(taskId ? ['tasks'] : []),
  ]
  const dir = directory(base, parts, false)
  const file = join(dir, (taskId ?? scope) + '.json')
  const key = { version: 1, scope, projectId, taskId }
  const target = { ...key, mode, file }
  const previous = read(file)
  if (previous !== undefined) {
    if (!previous || typeof previous !== 'object' || !('data' in previous) ||
        !isDeepStrictEqual(previous, { ...key, data: previous.data })) throw new Error('Memory identity mismatch')
    validate(scope, previous.data)
  }
  if (action === 'get') return { ...target, record: previous ?? null }
  const data: unknown = JSON.parse(readFileSync(0, 'utf8'))
  validate(scope, data, root)
  const record = { ...key, data }
  const result = { ...target, record, changed: !isDeepStrictEqual(previous, record) }
  if (action === 'preview' || !result.changed) return result

  directory(base, parts, true)
  const lock = file + '.lock'
  writeNew(lock, process.pid)
  try {
    if (!isDeepStrictEqual(previous, read(file))) throw new Error('Memory changed during save')
    const temp = join(dir, randomUUID() + '.tmp')
    writeNew(temp, record)
    renameSync(temp, file)
    if (!isDeepStrictEqual(read(file), record)) throw new Error('Check saved memory')
    return result
  } finally {
    unlinkSync(lock)
  }
}
