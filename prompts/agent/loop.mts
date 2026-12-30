import type { Call, Reply, executor } from '../tools/executor.mts'

type Host = ReturnType<typeof executor>
export type Step = { answer: string } | { calls: Call[] }
export type Client = (definitions: Host['definitions'], replies: Reply[], signal: AbortSignal) => Promise<Step>

export async function loop(host: Host, client: Client, maxCalls = 8, timeoutMs = 30000) {
  if (!Number.isInteger(maxCalls) || maxCalls < 1 || maxCalls > 32 ||
      !Number.isInteger(timeoutMs) || timeoutMs < 1 || timeoutMs > 120000) throw new Error('Invalid limits')
  const controller = new AbortController()
  const seen = new Set<string>()
  const trace: Reply[] = []
  async function drive() {
    let replies: Reply[] = []
    while (true) {
      const step = await client(host.definitions, replies, controller.signal)
      controller.signal.throwIfAborted()
      if ('answer' in step) {
        if (typeof step.answer !== 'string' || !step.answer.trim() || 'calls' in step) throw new Error('Invalid answer')
        return { answer: step.answer, trace }
      }
      if (!Array.isArray(step.calls) || !step.calls.length || seen.size + step.calls.length > maxCalls) {
        throw new Error('Call limit or empty batch')
      }
      for (const { id, name } of step.calls) {
        if (typeof id !== 'string' || !id.trim() || seen.has(id)) throw new Error('Invalid or repeated call ID')
        if (step.calls.length > 1 && !host.isRead(name)) throw new Error('Only batch independent reads')
        seen.add(id)
      }
      replies = await Promise.all(step.calls.map(call => host.execute(call)))
      controller.signal.throwIfAborted()
      trace.push(...replies)
    }
  }
  let timer: ReturnType<typeof setTimeout>
  const deadline = new Promise<never>((_, reject) => {
    timer = setTimeout(() => { reject(new Error('Tool timeout')); controller.abort() }, timeoutMs)
  })
  try { return await Promise.race([drive(), deadline]) }
  finally { clearTimeout(timer!); controller.abort() }
}
