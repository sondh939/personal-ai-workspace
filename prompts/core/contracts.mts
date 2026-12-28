import { Ajv, type JSONSchemaType } from 'ajv'
import { isAbsolute } from 'node:path'

export type Config = {
  version: 1
  adapters: string[]
  storage: 'external' | 'repository'
  tracking: boolean
}
export type Project = { version: 1; id: string; root: string; tracking: boolean }
export type AIEvent = {
  version: 1
  id: string
  requestId: string
  projectId: string
  adapter: string
  skill: string
  occurredAt: string
  outcome: 'pass' | 'fail' | 'unknown'
}

export interface Adapter {
  readonly id: string
  discover(root: string): Promise<'available' | 'missing' | 'unverified'>
  invoke(project: Project, skill: string, input: unknown): Promise<unknown>
}

export function defaults(): Config {
  return { version: 1, adapters: [], storage: 'external', tracking: false }
}

const ajv = new Ajv({ strict: true, ownProperties: true })
ajv.addFormat('absolute', (value: string) => isAbsolute(value) && !value.includes('\0'))
ajv.addFormat('utc', (value: string) =>
  /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(value) &&
  Number.isFinite(Date.parse(value)) && new Date(value).toISOString() === value,
)

function decoder<T>(schema: JSONSchemaType<T>) {
  const valid = ajv.compile<T>(schema)
  return (input: unknown): T => {
    if (!valid(input)) throw new Error('Invalid ' + schema.$id)
    return input
  }
}

const version = { type: 'integer', const: 1 } as const
const id = { type: 'string', pattern: '^[a-zA-Z0-9][a-zA-Z0-9_-]{0,63}$' } as const
const tracking = { type: 'boolean' } as const
export const configV1 = decoder<Config>({
  $id: 'config.v1', type: 'object', additionalProperties: false,
  required: ['version', 'adapters', 'storage', 'tracking'],
  properties: {
    version, tracking,
    adapters: { type: 'array', items: id, uniqueItems: true },
    storage: { type: 'string', enum: ['external', 'repository'] },
  },
})
export const projectV1 = decoder<Project>({
  $id: 'project.v1', type: 'object', additionalProperties: false,
  required: ['version', 'id', 'root', 'tracking'],
  properties: { version, id, tracking, root: { type: 'string', format: 'absolute' } },
})
export const eventV1 = decoder<AIEvent>({
  $id: 'event.v1', type: 'object', additionalProperties: false,
  required: ['version', 'id', 'requestId', 'projectId', 'adapter', 'skill', 'occurredAt', 'outcome'],
  properties: {
    version, id, requestId: id, projectId: id, adapter: id, skill: id,
    occurredAt: { type: 'string', format: 'utc' },
    outcome: { type: 'string', enum: ['pass', 'fail', 'unknown'] },
  },
})

export function recordEvent(config: Config, project: Project, input: unknown, write: (e: AIEvent) => void) {
  if (!configV1(config).tracking || !projectV1(project).tracking) return
  const event = eventV1(input)
  if (event.projectId !== project.id || !config.adapters.includes(event.adapter)) {
    throw new Error('Event outside selected project or adapter')
  }
  write(event)
}
