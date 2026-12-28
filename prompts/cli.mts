import { readFileSync } from 'node:fs'
import { render } from './contract.mts'
import { run } from './tasks.mts'

try {
  const op = process.argv[2]
  const input = op === 'check' ? undefined : JSON.parse(readFileSync(0, 'utf8'))
  if (op === 'render') console.log(JSON.stringify(render(input)))
  else console.log(JSON.stringify({ operation: op, tasks: run(process.cwd(), op, input) }))
} catch (e) {
  console.error(
    e instanceof SyntaxError ? 'Invalid JSON' : e instanceof Error ? e.message : 'Check failed',
  )
  process.exitCode = 1
}
