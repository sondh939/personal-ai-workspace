import { readFileSync } from 'node:fs'
import { isDeepStrictEqual } from 'node:util'
import { pathToFileURL } from 'node:url'
import { Ajv } from 'ajv'
import { matches, requireValid as check } from './contract.mts'
import { prepare } from './tasks.mts'

type Case = {
  id: string
  route: 'task' | 'evidence'
  request: string
  context?: string
  expected: unknown
}
type Observation = {
  id: string
  output: unknown
  tokens?: number
  ms?: number
  claims?: number
  unsupported?: number
}
type Run = { model: string; effort: string; observations: Observation[] }
const ajv = new Ajv({ strict: true, ownProperties: true })
const count = { type: 'integer', minimum: 0, maximum: Number.MAX_SAFE_INTEGER }
const label = { type: 'string', pattern: '\\S', maxLength: 100 }
const validRun = ajv.compile<Run>({
  type: 'object',
  additionalProperties: false,
  required: ['model', 'effort', 'observations'],
  properties: {
    model: label,
    effort: label,
    observations: {
      type: 'array',
      minItems: 1,
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['id', 'output'],
        dependencies: { claims: ['unsupported'], unsupported: ['claims'] },
        properties: {
          id: label,
          output: {},
          tokens: count,
          ms: { type: 'number', minimum: 0 },
          claims: count,
          unsupported: count,
        },
      },
    },
  },
})
const evidence = ajv.compile<{ status: string }>({
  type: 'object',
  additionalProperties: false,
  required: ['status', 'answer'],
  properties: {
    status: { enum: ['ok', 'insufficient_evidence'] },
    answer: { type: ['string', 'null'] },
  },
  if: { properties: { status: { const: 'ok' } } },
  then: { properties: { answer: { type: 'string', pattern: '\\S' } } },
  else: { properties: { answer: { type: 'null' } } },
})
export const cases: Case[] = JSON.parse(
  readFileSync(new URL('../evaluations/cases.json', import.meta.url), 'utf8'),
)
const byId = new Map(cases.map((c) => [c.id, c]))
check(byId.size === cases.length, 'Duplicate case')
const rate = (n: number, d: number) => ({ n, d, rate: d ? n / d : null })
function summarize(rows: Observation[], total: number) {
  let valid = 0,
    answered = 0,
    correct = 0,
    exact = 0,
    abstained = 0,
    claims = 0,
    unsupported = 0,
    reviewed = 0
  for (const r of rows) {
    const c = byId.get(r.id)!
    const out = r.output
    let status: string
    if (c.route === 'task') {
      if (!matches(out)) continue
      valid++
      status = out.status
      if (status === 'ok') {
        try {
          prepare({ backlog: '# Backlog\n', completed: '# Completed\n' }, out)
        } catch {
          continue
        }
      }
    } else {
      if (!evidence(out)) continue
      valid++
      status = out.status
    }
    const equal = isDeepStrictEqual(out, c.expected)
    if (equal) exact++
    if (status !== 'ok') {
      abstained++
      continue
    }
    answered++
    if (equal) correct++
    if (r.claims !== undefined) {
      reviewed++
      claims += r.claims
      unsupported += r.unsupported!
    }
  }
  const mean = (key: 'ms' | 'tokens') => {
    const values = rows.flatMap((r) => (r[key] === undefined ? [] : [r[key]]))
    return {
      n: values.length,
      mean: values.length ? values.reduce((a, b) => a + b, 0) / values.length : null,
    }
  }
  return {
    coverage: rate(rows.length, total),
    schemaValidity: rate(valid, rows.length),
    exactMatch: rate(exact, rows.length),
    accuracy: rate(correct, answered),
    abstention: rate(abstained, rows.length),
    claimCoverage: rate(reviewed, answered),
    unsupportedClaims: rate(unsupported, claims),
    ms: mean('ms'),
    tokens: mean('tokens'),
  }
}

export function compare(input: unknown) {
  check(Array.isArray(input) && input.length, 'Supply an array of runs')
  const efforts = new Set<string>()
  let model: string | undefined, sample: string | undefined
  return input.map((run: unknown) => {
    check(validRun(run), 'Invalid observation fields')
    const ids = run.observations.map((o) => o.id)
    check(
      new Set(ids).size === ids.length && ids.every((id) => byId.has(id)),
      'Duplicate or unknown case',
    )
    for (const r of run.observations)
      check((r.unsupported ?? 0) <= (r.claims ?? 0), 'Inconsistent claim counts')
    const key = JSON.stringify(ids.sort())
    model ??= run.model
    sample ??= key
    check(
      model === run.model && sample === key && !efforts.has(run.effort),
      'Use one model, equal cases and unique effort levels',
    )
    efforts.add(run.effort)
    const routes = [...new Set(cases.map((c) => c.route))]
    return {
      model,
      effort: run.effort,
      routes: Object.fromEntries(
        routes.map((route) => [
          route,
          summarize(
            run.observations.filter((r) => byId.get(r.id)!.route === route),
            cases.filter((c) => c.route === route).length,
          ),
        ]),
      ),
    }
  })
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    console.log(JSON.stringify(compare(JSON.parse(readFileSync(0, 'utf8'))), null, 2))
  } catch (e) {
    console.error(e instanceof SyntaxError ? 'Invalid JSON' : (e as Error).message)
    process.exitCode = 1
  }
}
