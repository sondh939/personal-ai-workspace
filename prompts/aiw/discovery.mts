import { accessSync, constants, lstatSync, readFileSync, readdirSync, realpathSync, statSync } from 'node:fs'
import { homedir } from 'node:os'
import { delimiter, join } from 'node:path'

type Client = { names: string[]; extensions?: string[]; app?: string }
const clients: Record<string, Client> = {
  codex: { names: ['codex'], extensions: ['openai.chatgpt'], app: 'Codex' },
  claude: { names: ['claude'], extensions: ['anthropic.claude-code'], app: 'Claude' },
  copilot: { names: ['copilot'], extensions: ['github.copilot', 'github.copilot-chat'], app: 'GitHub Copilot' },
  cursor: { names: ['cursor-agent', 'cursor'], app: 'Cursor' },
  gemini: { names: ['gemini'], extensions: ['google.geminicodeassist'] },
  opencode: { names: ['opencode'], app: 'OpenCode' },
  aider: { names: ['aider'] },
  windsurf: { names: ['windsurf'], app: 'Windsurf' },
  antigravity: { names: ['antigravity'], app: 'Antigravity' },
}

type Probe = { status: 'available' | 'installed' | 'missing' | 'unverified'; path?: string }

function executable(paths: string[]): Probe {
  let status: Probe['status'] = 'missing'
  for (const path of paths) {
    try {
      if (!lstatSync(path, { throwIfNoEntry: false })) continue
      status = 'unverified'
      if (!statSync(path).isFile()) continue
      accessSync(path, constants.X_OK)
      return { status: 'available', path }
    } catch {
      status = 'unverified'
    }
  }
  return { status }
}

function metadata(file: string) {
  const info = lstatSync(file)
  if (!info.isFile() || info.size > 4 * 1024 * 1024) throw new Error('Invalid metadata file')
  return JSON.parse(readFileSync(file, 'utf8'))
}

// Prefer the installed extension index over leftover folders from older versions.
function extensionIndex(directory: string) {
  const index = new Map<string, string[]>()
  try {
    if (!lstatSync(directory, { throwIfNoEntry: false })) return index
    const registry = join(directory, 'extensions.json')
    const records = lstatSync(registry, { throwIfNoEntry: false }) ? metadata(registry) :
      readdirSync(directory).map(relativeLocation => ({
        identifier: { id: relativeLocation.split(/-\d+\./)[0] }, relativeLocation,
      }))
    if (!Array.isArray(records)) return undefined
    for (const record of records) {
      const id = record?.identifier?.id
      const folder = record?.relativeLocation
      if (typeof id !== 'string' || typeof folder !== 'string') continue
      const key = id.toLowerCase()
      if (folder.toLowerCase().startsWith(key + '-') && !/[/\\]/.test(folder)) {
        index.set(key, [...(index.get(key) ?? []), folder])
      }
    }
    return index
  } catch {
    return undefined
  }
}

function vscode(directory: string, index: Map<string, string[]> | undefined, ids: string[] = []): Probe {
  if (!ids.length) return { status: 'missing' }
  if (!index) return { status: 'unverified' }
  let status: Probe['status'] = 'missing'
  for (const id of ids) {
    const valid: string[] = []
    for (const folder of index.get(id) ?? []) {
      const path = join(directory, folder)
      status = 'unverified'
      try {
        if (!lstatSync(path).isDirectory()) continue
        const pkg = metadata(join(path, 'package.json'))
        const suffix = folder.slice(id.length + 1)
        if (typeof pkg.publisher === 'string' && typeof pkg.name === 'string' &&
            (pkg.publisher + '.' + pkg.name).toLowerCase() === id &&
            typeof pkg.version === 'string' && /^\d+\./.test(pkg.version) &&
            (suffix === pkg.version || suffix.startsWith(pkg.version + '-'))) valid.push(path)
      } catch { /* An unreadable candidate cannot establish installation. */ }
    }
    if (valid.length === 1) return { status: 'installed', path: valid[0] }
    if (valid.length > 1) return { status: 'unverified' }
  }
  return { status }
}

function bundledCodex(extension: Probe): Probe {
  if (!extension.path) return { status: 'missing' }
  const os = { darwin: 'macos', linux: 'linux', win32: 'windows' }[process.platform as string]
  const cpu = { arm64: 'aarch64', x64: 'x86_64' }[process.arch as string]
  if (!os || !cpu) return { status: 'unverified' }
  const name = process.platform === 'win32' ? 'codex.exe' : 'codex'
  return executable([join(extension.path, 'bin', os + '-' + cpu, name)])
}

function desktop(app?: string): Probe {
  if (!app || process.platform !== 'darwin') return { status: 'missing' }
  let status: Probe['status'] = 'missing'
  for (const directory of [join(homedir(), 'Applications'), '/Applications']) {
    const path = join(directory, app + '.app')
    try {
      if (!lstatSync(path, { throwIfNoEntry: false })) continue
      if (statSync(join(path, 'Contents/Info.plist')).isFile()) return { status: 'installed', path }
    } catch {
      status = 'unverified'
    }
  }
  return { status }
}

export function tools() {
  const directories = (process.env.PATH ?? '').split(delimiter).filter(Boolean)
  const extensions = join(homedir(), '.vscode', 'extensions')
  const index = extensionIndex(extensions)
  return Object.entries(clients).map(([id, client]) => {
    const cli = executable(client.names.flatMap(name => directories.map(dir => join(dir, name))))
    const editor = vscode(extensions, index, client.extensions)
    const bundle: Probe = id === 'codex' ? bundledCodex(editor) : { status: 'missing' }
    const app = desktop(client.app)
    const sources = { cli: cli.status, vscode: editor.status, bundledCli: bundle.status, desktop: app.status }
    const path = cli.path ?? bundle.path
    const status = path ? 'available' : Object.values(sources).every(s => s === 'missing') ? 'missing' : 'unverified'
    return { id, status, path, sources, invocation: 'unverified' }
  })
}

const locations = [
  '.agents', '.codex', '.claude', '.cursor', '.gemini', '.copilot', '.github',
  '.config/opencode', '.windsurf',
]

// Inventory only. Do not follow links, execute scripts or print instruction text.
function scan(directory: string, system = false) {
  const entries: { name: string; status: string }[] = []
  try {
    const root = lstatSync(directory, { throwIfNoEntry: false })
    if (!root) return { status: 'missing', entries }
    if (!root.isDirectory() || realpathSync(directory) !== directory) return { status: 'unverified', entries }
    for (const name of readdirSync(directory).sort()) {
      if (name.startsWith('.') && (system || name !== '.system')) continue
      const child = join(directory, name)
      let status = 'unverified'
      try {
        const folder = lstatSync(child)
        if (folder.isFile()) continue
        if (folder.isDirectory()) {
          if (name === '.system') {
            const nested = scan(child, true)
            for (const entry of nested.entries) entries.push({ ...entry, name: '.system/' + entry.name })
            if (nested.status === 'available') continue
          } else {
            const file = join(child, 'SKILL.md')
            const stat = lstatSync(file, { throwIfNoEntry: false })
            if (!stat) status = 'missing'
            else if (stat.isFile() && stat.size <= 256 * 1024) {
              const header = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/.exec(readFileSync(file, 'utf8'))?.[1]
              if (header && /^name:[ \t]+([^\s]+)[ \t]*$/m.exec(header)?.[1] === name &&
                  /^description:[ \t]+\S/m.test(header)) status = 'available'
            }
          }
        }
      } catch { /* Keep inaccessible entries unverified. */ }
      entries.push({ name, status })
    }
    return { status: 'available', entries }
  } catch {
    return { status: 'unverified', entries }
  }
}

export function skills(project: string) {
  return [['user', homedir()], ['project', project]].flatMap(([scope, base]) =>
    locations.map(location => {
      const directory = join(base, location, 'skills')
      return { scope, directory, ...scan(directory) }
    }),
  )
}
