import { realpathSync } from 'node:fs'
import { DuplicateActiveTitle, numberOf } from '../tasks.mts'
import { registry, type Permission } from './registry.mts'

export type Call = { id: string; name: string; args: unknown }
export type Reply = { id: string; result: unknown } | { id: string; error: string }

export function executor(root: string, permissions: Permission[], entries = registry()) {
  const base = realpathSync(root)
  const allowed = new Map([...entries].filter(([, tool]) => permissions.includes(tool.permission)))
  const definitions = [...allowed.values()].map(({ name, description, inputSchema }) =>
    ({ name, description, inputSchema }))
  async function execute({ id, name, args }: Call): Promise<Reply> {
    const tool = allowed.get(name)
    if (!tool) return { id, error: 'tool_unavailable' }
    if (!tool.input(args)) return { id, error: 'invalid_arguments' }
    if (name === 'get_task_status') {
      try { numberOf(String(args.id)) } catch { return { id, error: 'invalid_arguments' } }
    }
    try {
      const result = await tool.handle(base, args)
      if (!tool.result(result) || (name === 'get_task_status' && (result as { id: string }).id !== args.id)) {
        return { id, error: 'invalid_result' }
      }
      return { id, result }
    } catch (error) {
      if (error instanceof DuplicateActiveTitle) return { id, error: 'duplicate_active_title' }
      return { id, error: 'task_unavailable' }
    }
  }
  return { definitions, execute, isRead: (name: string) => allowed.get(name)?.permission === 'read' }
}
