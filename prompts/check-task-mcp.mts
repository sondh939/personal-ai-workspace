import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js'
import { numberOf } from './tasks.mts'

const id = process.argv[2] ?? 'T070'
try {
  numberOf(id)
  const client = new Client({ name: 'aiw-check', version: '1.0.0' })
  try {
    await client.connect(new StdioClientTransport({
      command: process.execPath, args: ['prompts/task-mcp.mts'], stderr: 'ignore',
    }))
    const { tools } = await client.listTools()
    const names = tools.map(tool => tool.name).sort()
    if (names.join() !== 'get_task_status,list_tasks,search_tasks' ||
        !tools.every(tool => tool.annotations?.readOnlyHint)) throw new Error()
    console.log('Connected to AIW Tasks · ' + names.join(', '))
    const reply = await client.callTool({ name: 'get_task_status', arguments: { id } })
    const result = reply.structuredContent
    if (reply.isError || !result || typeof result !== 'object' ||
        !('id' in result) || result.id !== id || !('state' in result) ||
        typeof result.state !== 'string' || !['open', 'doing', 'blocked', 'done'].includes(result.state)) {
      throw new Error()
    }
    console.log(id + ' · ' + result.state)
  } finally {
    await client.close()
  }
} catch {
  console.error('Check the task ID, run from the workspace root and verify both lists with node prompts/cli.mts check.')
  process.exitCode = 1
}
