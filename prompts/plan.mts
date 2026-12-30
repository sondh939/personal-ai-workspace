import { readFileSync } from 'node:fs'
import { plan, publicQuery } from './planning.mts'

try {
  const [, , mode, ...args] = process.argv
  if (mode === 'query' && args.length) {
    console.log(publicQuery(readFileSync(0, 'utf8').trim(), args))
  } else {
    if (args.length) throw new Error('Unexpected arguments')
    console.log(JSON.stringify(plan(process.cwd(), mode, JSON.parse(readFileSync(0, 'utf8'))), null, 2))
  }
} catch (error) {
  console.error(error instanceof Error ? error.message : 'Plan failed')
  process.exitCode = 1
}
