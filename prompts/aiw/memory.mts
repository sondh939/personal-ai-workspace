import { Ajv } from 'ajv'
import { createHash, randomUUID } from 'node:crypto'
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
const fields = ['architecture', 'conventions', 'tests'] as const
type Project = Record<typeof fields[number], { value: string; sources: string[] }> & { unknowns: string[] }
const projectData = ajv.compile<Project>(object({
  architecture: fact, conventions: fact, tests: fact, unknowns: list,
}))
const note = ajv.compile(object({ note: text }))

function projectSources(data: Project) {
  return [...new Set(fields.flatMap(field => data[field].sources))]
}

function validate(scope: string, data: unknown) {
  if (scope !== 'project') {
    if (!note(data)) throw new Error('Expected a nonempty note')
    return []
  }
  if (!projectData(data)) throw new Error('Invalid project context')
  for (const field of fields) {
    const { value, sources } = data[field]
    if ((value.trim() === 'unknown') !== (sources.length === 0)) throw new Error('Check evidence for ' + field)
    for (const source of sources) {
      if (isAbsolute(source) || /[\\:]/.test(source) || [...source].some(char => char.charCodeAt(0) < 32) ||
          source.split('/').some(part => !part || ['.', '..', '.git', '.ai'].includes(part))) {
        throw new Error('Expected relative project evidence')
      }
    }
  }
  return projectSources(data)
}

function digest(root: string, source: string) {
  const parts = source.split('/')
  const name = parts.pop()!
  const path = join(directory(root, parts, false), name)
  if (!lstatSync(path, { throwIfNoEntry: false })?.isFile()) throw new Error('Missing or unsafe source')
  return createHash('sha256').update(readFileSync(path)).digest('hex')
}

function checkHashes(value: unknown, sources: string[]): asserts value is Record<string, string> {
  if (!value || typeof value !== 'object' || Array.isArray(value) ||
      !isDeepStrictEqual(Object.keys(value).sort(), [...sources].sort()) ||
      Object.values(value).some(hash => typeof hash !== 'string' || !/^[a-f0-9]{64}$/.test(hash))) {
    throw new Error('Invalid source hashes')
  }
}

export function context(root: string, args: string[]) {
  const { projectId, mode, record } = memory(root, ['get', 'project', ...args])
  const target = { projectId, mode }
  if (!record) return { ...target, status: 'missing', data: null, staleSources: [] }
  const { data } = record
  if (!projectData(data)) throw new Error('Invalid project context')
  const sources = projectSources(data)
  const hashes = 'hashes' in record ? record.hashes : undefined
  const staleSources = sources.filter(source => {
    try {
      return !hashes || digest(root, source) !== hashes[source]
    } catch {
      // A removed, redirected or unreadable source cannot support a fact.
      return true
    }
  })
  for (const field of fields) {
    if (data[field].sources.some(source => staleSources.includes(source))) {
      data[field] = { value: 'unknown', sources: [] }
    }
  }
  return { ...target, status: staleSources.length ? 'stale' : 'current', data, staleSources }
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
  let saved: (typeof key & { data: unknown; hashes?: Record<string, string> }) | undefined
  if (previous !== undefined) {
    if (!previous || typeof previous !== 'object' || !('data' in previous)) throw new Error('Invalid memory')
    const sources = validate(scope, previous.data)
    const baseRecord = { ...key, data: previous.data }
    if (scope === 'project' && 'hashes' in previous) {
      checkHashes(previous.hashes, sources)
      saved = { ...baseRecord, version: 2, hashes: previous.hashes }
    } else {
      saved = baseRecord
    }
    if (!isDeepStrictEqual(previous, saved)) throw new Error('Memory identity mismatch')
  }
  if (action === 'get') return { ...target, record: saved ?? null }
  const data: unknown = JSON.parse(readFileSync(0, 'utf8'))
  const sources = validate(scope, data)
  const record = scope === 'project'
    ? { ...key, version: 2, data, hashes: Object.fromEntries(sources.map(path => [path, digest(root, path)])) }
    : { ...key, data }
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
