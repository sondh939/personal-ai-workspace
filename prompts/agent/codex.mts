import { spawn } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { isAbsolute, join } from 'node:path'
import { createInterface } from 'node:readline'
import { tools } from '../aiw/discovery.mts'
import { executor } from '../tools/executor.mts'
import type { Call } from '../tools/executor.mts'
import { loop, type Client } from './loop.mts'

export function choice(mode: string) {
  if (mode !== 'auto' && mode !== 'none') throw new Error('Unsupported tool_choice. Use auto or none')
  return mode
}

// Only the host creates data and selects the executable. Never read the caller's task files.
export async function demo(mode: string, state: string, query: string) {
  choice(mode)
  if (!['open', 'doing'].includes(state) || !['status', 'batch'].includes(query)) throw new Error('Invalid demo')
  const path = tools().find(tool => tool.id === 'codex' && tool.status === 'available')?.path
  if (!path || !isAbsolute(path)) throw new Error('Codex unavailable')
  const base = mkdtempSync(join(tmpdir(), 'aiw-demo-'))
  const cwd = join(base, 'client')
  try {
    mkdirSync(cwd)
    mkdirSync(join(base, 'tasks'))
    const file = join(base, 'tasks/backlog.md')
    const row = '- [ ] T013 | Sample | P2 | ' + state + ' | created 2026-01-01'
    writeFileSync(file, row)
    const host = executor(base, mode === 'auto' ? ['read'] : [])
    const child = spawn(path, ['app-server'], { cwd, stdio: ['pipe', 'pipe', 'ignore'] })
    const lines = createInterface({ input: child.stdout })
    const stream = lines[Symbol.asyncIterator]()
    child.on('error', () => lines.close())
    child.stdin.on('error', () => lines.close())
    const send = (message: object) => child.stdin.write(JSON.stringify(message) + '\n')
    let threadId = '', turnId = '', answer = '', model = ''
    const pending = new Map<string, string | number>()
    const rpcIds = new Set<string | number>()
    let nextLine: ReturnType<typeof stream.next> | undefined
    let peak = 0
    const client: Client = async (definitions, replies) => {
      if (!pending.size) {
        send({ id: 1, method: 'initialize', params: { clientInfo: { name: 'aiw', version: '1.0' },
          capabilities: { experimentalApi: true } } })
      } else {
        if (replies.length !== pending.size) throw new Error('Mismatched batch')
        for (const reply of replies) {
          if (!pending.has(reply.id)) throw new Error('Mismatched result')
          send({ id: pending.get(reply.id), result: { success: 'result' in reply,
            contentItems: [{ type: 'inputText', text: JSON.stringify(reply) }] } })
          pending.delete(reply.id)
        }
      }
      const calls: Call[] = []
      let deadline = 0
      while (true) {
        nextLine ??= stream.next()
        // Hold the first batch request briefly to observe overlapping RPCs.
        // Keep an outstanding read across a timeout so no event gets dropped.
        const line = calls.length ? await Promise.race([nextLine,
          new Promise<null>(resolve => setTimeout(() => resolve(null), Math.max(0, deadline - Date.now())))]) : await nextLine
        if (!line) return { calls }
        nextLine = undefined
        if (line.done) throw new Error('Codex disconnected')
        const msg = JSON.parse(line.value)
        if (msg.error) throw new Error('Codex rejected request ' + Number(msg.id) + ' (' + Number(msg.error.code) + ')')
        const p = msg.params
        if (msg.method === 'item/tool/call') {
          if (mode === 'none' || !turnId || p.threadId !== threadId || p.turnId !== turnId || p.namespace ||
              !['string', 'number'].includes(typeof msg.id)) throw new Error('Unexpected tool request')
          if (rpcIds.has(msg.id)) throw new Error('Repeated request ID')
          rpcIds.add(msg.id)
          pending.set(p.callId, msg.id)
          calls.push({ id: p.callId, name: p.tool, args: p.arguments })
          peak = Math.max(peak, pending.size)
          if (query !== 'batch' || calls.length === 2) return { calls }
          deadline = Date.now() + 250
          continue
        }
        if (msg.method && msg.id !== undefined) throw new Error('Unexpected server request')
        if (msg.id === 1) {
          send({ method: 'initialized' })
          send({ id: 2, method: 'thread/start', params: { cwd, ephemeral: true, isolatedDynamicTools: true,
            baseInstructions: 'Answer the task lookup using only supplied tools.',
            developerInstructions: 'Use only returned facts. If unavailable, answer unknown.',
            sandbox: 'read-only', approvalPolicy: 'never', environments: [],
            dynamicTools: definitions.map(d => ({ type: 'function', ...d, deferLoading: false })) } })
        } else if (msg.id === 2) {
          if (msg.result?.isolatedDynamicTools !== true) throw new Error('Codex isolation unavailable')
          threadId = msg.result.thread.id
          model = msg.result.model
          const text = mode === 'none' ? 'Return only unknown.' :
            'What is the state of T013? Use get_task_status. ' +
            (query === 'batch' ? 'Also independently call list_tasks for open tasks with offset 0 and limit 5 in parallel. ' : '') +
            'Return only the exact state, without punctuation.'
          send({ id: 3, method: 'turn/start', params: { threadId, input: [{ type: 'text', text, text_elements: [] }] } })
        } else if (msg.id === 3) turnId = msg.result.turn.id
        else if (msg.method === 'item/completed' && p.threadId === threadId && p.turnId === turnId &&
                 p.item.type === 'agentMessage') answer = p.item.text.trim()
        else if (msg.method === 'turn/completed' && p.threadId === threadId && p.turn.id === turnId) {
          if (pending.size || p.turn.status !== 'completed') throw new Error('Codex turn failed or interrupted')
          return { answer }
        }
      }
    }
    try {
      const { answer: final, trace } = await loop(host, client, 5, 90000)
      const results = trace.map(reply => 'result' in reply ? reply.result : null)
      const expected = { id: 'T013', state }
      const has = (data: unknown) => results.some(value => JSON.stringify(value) === JSON.stringify(data))
      if (mode === 'none' ? trace.length || final !== 'unknown' :
          final !== state || !has(expected) || results.includes(null) ||
          (query === 'batch' && !has(state === 'open' ? [expected] : []))) throw new Error('Ungrounded demo answer')
      if (readFileSync(file, 'utf8') !== row || readdirSync(join(base, 'tasks')).length !== 1) {
        throw new Error('Fixture changed')
      }
      return { model, mode, query, answer: final, correlated: trace.length, peak }
    } finally {
      lines.close()
      child.stdin.end()
      child.kill()
    }
  } finally { rmSync(base, { recursive: true, force: true }) }
}
