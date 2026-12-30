import { Ajv } from 'ajv'
import { createHash } from 'node:crypto'
import { readAsset } from './core/paths.mts'

function asset(group: 'prompts' | 'templates', name: string) {
  const text = readAsset(group, name)
  if (!text.trim()) throw new Error('Empty asset ' + name)
  return text
}
const routes = JSON.parse(asset('prompts', 'routes.json'))
function route(id: 'task' | 'evidence') {
  const entry = routes?.[id]
  if (entry?.version !== 'v1') throw new Error('Missing or unsupported version for ' + id)
  const base = id + '.' + entry.version
  if (entry.template !== base + '.txt') throw new Error('Invalid template reference for ' + id)
  if (entry.schema !== base + '.json') throw new Error('Invalid schema reference for ' + id)
  const template = asset('prompts', entry.template)
  const schema = asset('prompts', entry.schema)
  const definition = JSON.parse(schema)
  if (definition?.type !== 'object' || !definition.properties?.status ||
      definition.additionalProperties !== false) throw new Error('Invalid schema for ' + id)
  return { template, schema }
}
const { template: evidence, schema: evidenceSchema } = route('evidence')
const { template, schema } = route('task')
const format = asset('templates', 'task.md')
const prefix = [template, format, schema].join('\n')
function metadata(id: string, stable: string) {
  return { id, version: 'v1', hash: createHash('sha256').update(stable).digest('hex') }
}
const taskInfo = metadata('task', prefix)
const evidenceInfo = metadata('evidence', evidence)

export type Result = {
  status: 'ok' | 'cannot_extract' | 'insufficient_evidence'
  changes: { before: string | null; after: string }[]
}

const ajv = new Ajv({ strict: true, ownProperties: true })
export const matches = ajv.compile<Result>(JSON.parse(schema))
export const evidenceMatches = ajv.compile<{ status: string }>(JSON.parse(evidenceSchema))
export function requireValid(condition: unknown, reason: string): asserts condition {
  if (!condition) throw new Error(reason)
}

export function validDate(value: string) {
  return (
    /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    Number.isFinite(Date.parse(value)) &&
    new Date(value).toISOString().slice(0, 10) === value
  )
}

const validInput = ajv.compile<{ date: string; context: string; request: string }>({
  type: 'object',
  additionalProperties: false,
  required: ['date', 'context', 'request'],
  properties: {
    date: { type: 'string' },
    context: { type: 'string' },
    request: { type: 'string', pattern: '\\S' },
  },
})

export function render(input: unknown) {
  requireValid(validInput(input) && validDate(input.date), 'Expected date, context and request')
  const data = { date: input.date, context: input.context, request: input.request }
  return { prompt: prefix + '\n' + JSON.stringify(data), metadata: { ...taskInfo } }
}

export const taskSchema = (): object => JSON.parse(schema)
export const evidenceResponseSchema = (): object => JSON.parse(evidenceSchema)

export function renderEvidence(context: string, request: string) {
  requireValid(
    typeof context === 'string' && typeof request === 'string' && request.trim(),
    'Missing document or question',
  )
  return {
    prompt: evidence + '\n' + JSON.stringify({ context, request }),
    metadata: { ...evidenceInfo },
  }
}
