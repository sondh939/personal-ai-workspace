import {
  accessSync, constants, lstatSync, mkdirSync, readFileSync, realpathSync, renameSync,
  statSync, unlinkSync, writeFileSync,
} from 'node:fs'
import { randomUUID } from 'node:crypto'
import { homedir } from 'node:os'
import { dirname, isAbsolute, join, relative, resolve, sep } from 'node:path'
import { configV1, defaults, projectV1, type Project } from '../core/contracts.mts'

export function projectRoot(cwd: string) {
  const start = realpathSync(cwd)
  for (let dir = start; ; dir = dirname(dir)) {
    const git = lstatSync(join(dir, '.git'), { throwIfNoEntry: false })
    if (git?.isDirectory() || git?.isFile()) return dir
    if (dir === dirname(dir)) return start
  }
}

export function storage() {
  const home = process.env.AIW_HOME ?? join(homedir(), '.aiw')
  if (!isAbsolute(home)) throw new Error('AIW_HOME must be absolute')
  return resolve(home)
}

function checkHome(root: string, create = false, registering = false) {
  const home = storage()
  // Resolve existing ancestors before creating anything under a configured path.
  let ancestor = home
  while (!lstatSync(ancestor, { throwIfNoEntry: false })) ancestor = dirname(ancestor)
  const target = resolve(realpathSync(ancestor), relative(ancestor, home))
  const rel = relative(root, target)
  const outside = rel === '..' || rel.startsWith('..' + sep)
  if (!outside && (registering || root !== realpathSync(homedir()) ||
      lstatSync(join(root, '.git'), { throwIfNoEntry: false }))) {
    throw new Error('Choose AIW_HOME outside the project')
  }
  if (create) mkdirSync(home, { recursive: true, mode: 0o700 })
  const info = lstatSync(home, { throwIfNoEntry: false })
  if (!info?.isDirectory()) throw new Error('Expected AIW_HOME directory. Run aiw setup')
  if (!(info.mode & 0o222)) throw new Error('AIW_HOME is not writable')
  accessSync(home, constants.R_OK | constants.W_OK | constants.X_OK)
  return home
}

export function read(file: string): unknown {
  const info = lstatSync(file, { throwIfNoEntry: false })
  if (!info) return undefined
  if (!info.isFile() || info.nlink !== 1) throw new Error('Expected local state file')
  try {
    return JSON.parse(readFileSync(file, 'utf8'))
  } catch {
    throw new Error('Unreadable or invalid JSON in ' + file)
  }
}

export function writeNew(path: string, value: unknown) {
  writeFileSync(path, JSON.stringify(value, null, 2) + '\n', { flag: 'wx', mode: 0o600, flush: true })
}

export function setup(root: string, requested: string[], available: string[]) {
  const file = join(storage(), 'config.json')
  if (lstatSync(file, { throwIfNoEntry: false })) return { created: false, config: config(root) }
  if (requested.some(id => !available.includes(id))) throw new Error('Unavailable client. See aiw tools')
  const next = configV1({ ...defaults(), adapters: requested })
  checkHome(root, true)
  writeNew(file, next)
  return { created: true, config: config(root) }
}

export function config(root: string) {
  const value = read(join(checkHome(root), 'config.json'))
  if (value === undefined) throw new Error('Missing config.json. Run aiw setup')
  return configV1(value)
}

// A physical directory can move without changing its filesystem identity.
// Birth time distinguishes recycled inode numbers on filesystems that expose it.
function identity(root: string) {
  const info = statSync(root, { bigint: true, throwIfNoEntry: false })
  if (!info?.isDirectory()) return undefined
  if (info.ino <= 0n || info.birthtimeNs < 0n) throw new Error('Unsupported directory identity')
  return [info.dev, info.ino, info.birthtimeNs].join(':')
}

type Entry = { project: Project; key: string }
function validateRegistry(value: unknown): Entry[] {
  if (!Array.isArray(value)) throw new Error('Invalid project registry')
  const ids = new Set<string>()
  const keys = new Set<string>()
  const paths = new Set<string>()
  for (const row of value) {
    if (!row || typeof row.key !== 'string' || !/^-?\d+:\d+:\d+$/.test(row.key) ||
        Object.keys(row).length !== 2) throw new Error('Invalid project entry')
    const { id, root } = projectV1(row.project)
    if (ids.has(id) || keys.has(row.key) || paths.has(root) || root !== resolve(root)) {
      throw new Error('Duplicate or ambiguous project entry')
    }
    ids.add(id)
    keys.add(row.key)
    paths.add(root)
  }
  return value
}

function registry(): Entry[] {
  const value = read(join(storage(), 'projects.json'))
  return value === undefined ? [] : validateRegistry(value)
}

export function checkRegistry(root: string) {
  const home = checkHome(root)
  if (lstatSync(join(home, 'projects.json.lock'), { throwIfNoEntry: false })) {
    throw new Error('Project registry locked. Check for an active init')
  }
  return projects()
}

export function projects() {
  return registry().map(({ project, key }) => {
    const found = identity(project.root)
    return { ...project, status: !found ? 'missing' : found === key ? 'available' : 'replaced' }
  })
}

export function status(root: string) {
  const key = identity(root)
  const rows = registry()
  const match = rows.find(row => row.key === key)
  if (match) return { ...match.project, root, status: match.project.root === root ? 'registered' : 'moved' }
  return { root, status: rows.some(row => row.project.root === root) ? 'replaced' : 'unregistered' }
}

export function init(root: string, relocate?: string, preview = false) {
  const home = checkHome(root, false, true)
  const file = join(home, 'projects.json')
  const lock = file + '.lock'
  if (preview) checkRegistry(root)
  else writeNew(lock, process.pid)
  try {
    const rows = registry()
    const key = identity(root)
    if (!key) throw new Error('Missing project root')
    const same = rows.find(row => row.key === key)
    const prior = relocate ? rows.find(row => row.project.id === relocate) : same
    if (relocate && (!prior || (same && same !== prior))) throw new Error('Invalid relocation target')
    if (rows.some(row => row.project.root === root && row !== prior)) {
      throw new Error('Registered path reused. Reconcile the previous project first')
    }
    if (prior) {
      if (prior.project.root === root && prior.key === key) {
        return preview ? { action: 'reuse', ...prior.project } : prior.project
      }
      if (identity(prior.project.root) === prior.key ||
          (!same && lstatSync(prior.project.root, { throwIfNoEntry: false }))) {
        throw new Error('Previous project path still exists')
      }
      if (preview) return { action: 'move', root, id: prior.project.id }
      prior.key = key
      prior.project = projectV1({ ...prior.project, root })
    } else {
      if (preview) return { action: 'register', root }
      rows.push({ project: projectV1({ version: 1, id: randomUUID(), root, tracking: false }), key })
    }
    const temp = join(home, randomUUID() + '.tmp')
    writeNew(temp, validateRegistry(rows))
    renameSync(temp, file)
    return registry().find(row => row.key === key)!.project
  } finally {
    if (!preview) unlinkSync(lock)
  }
}
