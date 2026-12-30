import { spawnSync } from 'node:child_process'
import { mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { isAbsolute, join, relative, sep } from 'node:path'
import type { Adapter } from '../core/contracts.mts'
import { evidenceMatches, evidenceResponseSchema, matches, render, renderEvidence, requireValid, taskSchema } from '../contract.mts'
import { run } from '../tasks.mts'
import { tools } from './discovery.mts'
import { config, status } from './state.mts'

function client() {
  return tools().find(tool => tool.id === 'codex')
}

// Send the strict object shape. Conditional rules remain in the local v1 validators.
function wireSchema(route: string) {
  const { type, required, additionalProperties, properties } =
    (route === 'task' ? taskSchema() : evidenceResponseSchema()) as {
      type: string; required: string[]; additionalProperties: boolean; properties: { status: object }
    }
  return { type, required, additionalProperties,
    properties: { ...properties, status: { ...properties.status, type: 'string' } } }
}

function send(root: string, path: string, route: string, prompt: string): unknown {
  requireValid(isAbsolute(path), 'Codex requires an absolute PATH entry')
  const temp = realpathSync(tmpdir())
  const rel = relative(root, temp)
  requireValid(rel === '..' || rel.startsWith('..' + sep) || isAbsolute(rel),
    'Choose a temporary directory outside the project')
  const cwd = mkdtempSync(join(temp, 'aiw-codex-'))
  try {
    const schema = join(cwd, 'schema.json')
    const output = join(cwd, 'answer.json')
    writeFileSync(schema, JSON.stringify(wireSchema(route)), { flag: 'wx' })
    const result = spawnSync(path, [
      'exec', '--ephemeral', '--sandbox', 'read-only', '--skip-git-repo-check',
      '--ignore-user-config', '--no-read-memories', '--no-subagents', '--web-search', 'disabled',
      '--output-schema', schema, '--output-last-message', output, '-',
    ], { cwd, timeout: 120000, killSignal: 'SIGKILL', stdio: ['pipe', 'ignore', 'ignore'],
      input: 'Only transform the supplied data. Do not use tools or skills.\n' + prompt })
    requireValid(!result.error && result.status === 0, 'Codex execution failed or timed out')
    try {
      return JSON.parse(readFileSync(output, 'utf8'))
    } catch {
      throw new Error('Missing or invalid Codex JSON')
    }
  } finally {
    rmSync(cwd, { recursive: true, force: true })
  }
}

export const codex: Adapter = {
  id: 'codex',
  async discover() {
    const state = client()?.status
    return state === 'available' || state === 'missing' ? state : 'unverified'
  },
  async invoke(project, route, input) {
    requireValid(config(project.root).adapters.includes('codex'), 'Codex is not selected')
    const current = status(project.root)
    requireValid(current.status === 'registered' && 'id' in current && current.id === project.id,
      'Run aiw init for this project')
    const path = client()?.path
    requireValid(path, 'Codex unavailable')
    if (route === 'task') {
      const result = send(project.root, path, route, render(input).prompt)
      requireValid(matches(result) && result.status === 'ok', 'Invalid or non-actionable task response')
      run(project.root, 'preview', result)
      return result
    }
    requireValid(route === 'evidence', 'Unsupported Codex route')
    const { context, request } = evidenceInput(input)
    const result = send(project.root, path, route, renderEvidence(context, request).prompt)
    requireValid(evidenceMatches(result) && result.status === 'ok' &&
      'answer' in result && typeof result.answer === 'string' && context.includes(result.answer),
      'Invalid or unsupported evidence response')
    return result
  },
}

function evidenceInput(input: unknown) {
  requireValid(input && typeof input === 'object' && Object.keys(input).length === 2 &&
    'context' in input && typeof input.context === 'string' &&
    'request' in input && typeof input.request === 'string', 'Expected context and request')
  return { context: input.context, request: input.request }
}
