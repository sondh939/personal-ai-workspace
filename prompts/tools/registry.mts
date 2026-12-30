import { Ajv } from 'ajv'
import { taskSchema } from '../contract.mts'
import { DuplicateActiveTitle, readTasks, run, titleKey } from '../tasks.mts'
import statusInput from './schemas/get_task_status.v1.json' with { type: 'json' }

export type Permission = 'read' | 'preview'
export type Tool = {
  name: string
  description: string
  inputSchema: object
  resultSchema: object
  permission: Permission
  handle: (root: string, args: Record<string, unknown>) => unknown
}

function object(properties: Record<string, object>) {
  return { type: 'object', additionalProperties: false, required: Object.keys(properties), properties }
}
const state = { type: 'string', enum: ['open', 'doing', 'blocked', 'done'] }
const summary = object({ id: statusInput.properties.id, state })
const status: Tool = {
  name: 'get_task_status', description: 'Look up one task by ID. Return only its ID and state.',
  inputSchema: statusInput, resultSchema: summary, permission: 'read',
  handle(root, { id }) {
    const task = readTasks(root).get(String(id))
    if (!task) throw new Error('Task unavailable')
    return { id: task.id, state: task.state }
  },
}

const list: Tool = {
  name: 'list_tasks', description: 'Read a page ordered by numeric ID for one state. Offset starts at zero.',
  inputSchema: object({ state, limit: { type: 'integer', minimum: 1, maximum: 50 },
    offset: { type: 'integer', minimum: 0, maximum: Number.MAX_SAFE_INTEGER } }),
  resultSchema: { type: 'array', items: summary, maxItems: 50, uniqueItems: true }, permission: 'read',
  handle(root, { state, limit, offset }) {
    return [...readTasks(root).values()].filter(task => task.state === state)
      .sort((a, b) => a.n - b.n).slice(Number(offset), Number(offset) + Number(limit))
      .map(({ id, state }) => ({ id, state }))
  },
}

const create: Tool = {
  name: 'create_task', description: 'Preview one new task for review. Never saves a task. On duplicate_active_title, report the match and stop retrying.',
  permission: 'preview', resultSchema: taskSchema(),
  inputSchema: object({ title: { type: 'string', minLength: 1, maxLength: 240, pattern: '^[^|\\x00-\\x1f]+$' },
    priority: { type: 'string', enum: ['P1', 'P2', 'P3'] } }),
  handle(root, { title, priority }) {
    let highest = 0
    const key = titleKey(String(title))
    for (const task of readTasks(root).values()) {
      if (!task.completed && titleKey(task.title) === key) throw new DuplicateActiveTitle()
      highest = Math.max(highest, task.n)
    }
    const id = 'T' + String(highest + 1).padStart(3, '0')
    const date = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Ho_Chi_Minh' }).format(new Date())
    const after = ['- [ ] ' + id, title, priority, 'open', 'created ' + date].join(' | ')
    const proposal = { status: 'ok', changes: [{ before: null, after }] }
    run(root, 'preview', proposal)
    return proposal
  },
}

export const taskReads = [status, list] as const

export function registry(tools: Tool[] = [...taskReads, create]) {
  const ajv = new Ajv({ strict: true, ownProperties: true })
  function compile(tool: Tool) {
    return { ...tool, input: ajv.compile<Record<string, unknown>>(tool.inputSchema),
      result: ajv.compile(tool.resultSchema) }
  }
  const entries = new Map<string, ReturnType<typeof compile>>()
  for (const tool of tools) {
    if (entries.has(tool.name)) throw new Error('Duplicate tool')
    entries.set(tool.name, compile(tool))
  }
  return entries
}
