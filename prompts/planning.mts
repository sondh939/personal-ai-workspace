import { Ajv } from 'ajv'
import { createHash } from 'node:crypto'
import { lstatSync, mkdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { projectPaths } from './core/paths.mts'
import { requireValid as check, validDate } from './contract.mts'
import { numberOf, readTasks, run } from './tasks.mts'

type Plan = {
  version: 1; status: 'ok'; slug: string; date: string; firstId: string
  local: { path: string; line: number; excerpt: string; finding: string }
  public: { url: string; finding: string }
  scope: string; options: string[]; selected: number; reason: string; impact: string; tests: string; rollback: string
  steps: { title: string; acceptance: string; depends: number[] }[]
}
const text = { type: 'string', minLength: 1, maxLength: 1000, pattern: '^[^|\\x00-\\x1f]+$' }
const integer = { type: 'integer', minimum: 1, maximum: 50 }
function object(properties: Record<string, object>) {
  return { type: 'object', properties, required: Object.keys(properties), additionalProperties: false }
}
const valid = new Ajv({ strict: true, ownProperties: true }).compile<Plan>(object({
  version: { const: 1 }, status: { const: 'ok' }, slug: { type: 'string', pattern: '^[a-z][a-z0-9-]{0,63}$' },
  date: text, firstId: text, local: object({ path: text, line: { type: 'integer', minimum: 1 }, excerpt: text, finding: text }),
  public: object({ url: text, finding: text }), scope: text,
  options: { type: 'array', minItems: 2, maxItems: 50, uniqueItems: true, items: text },
  selected: integer, reason: text, impact: text, tests: text, rollback: text,
  steps: { type: 'array', minItems: 1, maxItems: 50, items: object({ title: text, acceptance: text,
    depends: { type: 'array', uniqueItems: true, items: integer } }) },
}))

// Only pass a separately reviewed public topic to search. Never interpolate the project bundle.
export function publicQuery(topic: string, approvedTopics: readonly string[]) {
  check(approvedTopics.includes(topic) && /^[a-zA-Z0-9 +#.-]{2,80}$/.test(topic), 'Unapproved topic')
  return topic
}

function digest(text: string) {
  return createHash('sha256').update(text).digest('hex')
}

export function plan(root: string, mode: string, input: unknown, afterTask?: () => void) {
  check(mode === 'preview' || mode === 'apply', 'Invalid plan operation')
  check(valid(input), 'Invalid or non-actionable plan')
  const p = input
  const { local, steps } = p
  for (const value of [p.scope, ...p.options, p.reason, p.impact, p.tests, p.rollback,
    local.finding, local.excerpt, p.public.finding, ...steps.flatMap(s => [s.title, s.acceptance])]) {
    check(value.trim() === value && !/^(unknown|cannot_extract|insufficient_evidence)$/i.test(value), 'Missing evidence')
  }
  check(validDate(p.date) && p.selected <= p.options.length, 'Invalid decision')
  const url = new URL(p.public.url)
  check(url.protocol === 'https:' && !url.username && !url.password && !/\s/.test(p.public.url), 'Invalid citation')
  let source = realpathSync(root)
  for (const part of local.path.split('/')) {
    check(/^[a-zA-Z0-9_][a-zA-Z0-9_.-]*$/.test(part), 'Invalid source')
    source = join(source, part)
    check(!lstatSync(source).isSymbolicLink(), 'Redirected source')
  }
  const info = lstatSync(source)
  check(info.isFile() && info.nlink === 1, 'Invalid source')
  const body = readFileSync(source, 'utf8')
  check(body.split(/\r?\n/)[local.line - 1]?.includes(local.excerpt), 'Stale evidence')
  const first = numberOf(p.firstId)
  const id = (n: number) => 'T' + String(first + n - 1).padStart(3, '0')
  const dir = 'reports/plans/' + p.slug
  const rows = steps.map((step, i) => {
    check(step.depends.every(n => n <= i), 'Expected preceding dependency')
    const deps = step.depends.length ? ' | depends ' + step.depends.map(id).join(',') : ''
    return '- [ ] ' + id(i + 1) + ' | ' + step.title + ' | P2 | open | created ' + p.date +
      ' | plan ' + dir + '/plan.md#' + id(i + 1).toLowerCase() + deps + ' | acceptance ' + step.acceptance
  })
  const docs = {
    'brief.md': ['# Research brief', local.finding + ' [Local source](../../../' + local.path + '#L' + local.line + ')',
      p.public.finding + ' [Public source](' + url.href + ')'].join('\n\n'),
    'decision.md': ['# Technical decision', p.scope, '[Evidence](brief.md)',
      ...p.options.map((o, i) => (i + 1) + '. ' + o), '## Selected option', p.options[p.selected - 1],
      p.reason, '## Impact', p.impact, '## Tests', p.tests, '## Rollback', p.rollback].join('\n\n'),
    'plan.md': ['# Implementation plan', p.scope, '[Decision](decision.md)',
      ...steps.map((s, i) => ['## ' + id(i + 1), s.title, 'Dependencies — ' + (s.depends.map(id).join(', ') || 'none'),
        'Acceptance — ' + s.acceptance].join('\n\n')), '## Tests', p.tests, '## Rollback', p.rollback].join('\n\n'),
  }
  const path = projectPaths(root)
  const file = (name: string) => path('reports', 'plans', p.slug, name)
  const manifest = JSON.stringify({ version: 1, firstId: p.firstId, count: rows.length,
    fingerprint: digest(JSON.stringify([docs, rows, digest(body)])) }) + '\n'
  const files = Object.entries({ 'resume.json': manifest, ...docs })
  const missing = files.filter(([name, content]) => {
    const target = file(name)
    if (!lstatSync(target, { throwIfNoEntry: false })) return true
    check(readFileSync(target, 'utf8') === content, 'Conflicting plan or evidence')
    return false
  })
  const fresh = missing.some(([name]) => name === 'resume.json')
  const tasks = readTasks(root)
  const pending = rows.filter((row, i) => {
    const task = tasks.get(id(i + 1))
    if (!task) return true
    check(!fresh && task.line === row, 'Conflicting task')
    return false
  })
  if (fresh) {
    check(missing.length === files.length && ![...tasks.values()].some(t => t.line.includes(' | plan ' + dir + '/')),
      'Missing resume record')
  }
  const batch = (lines: string[]) => ({ status: 'ok', changes: lines.map(after => ({ before: null, after })) })
  if (pending.length) run(root, 'preview', batch(pending))
  if (mode === 'apply') {
    mkdirSync(path('reports', 'plans', p.slug), { recursive: true })
    for (const [name, content] of missing) {
      writeFileSync(file(name), content, { flag: 'wx', mode: 0o600, flush: true })
    }
    for (const row of pending) {
      run(root, 'apply', batch([row]))
      afterTask?.()
    }
    const saved = readTasks(root)
    check(rows.every((row, i) => saved.get(id(i + 1))?.line === row), 'Verify saved tasks')
    check(files.every(([name, content]) => readFileSync(file(name), 'utf8') === content), 'Verify documents')
  }
  return { mode, dir, docs, rows, pending: pending.length, missing: missing.map(([name]) => name) }
}
