#!/usr/bin/env node
import { readFileSync } from 'node:fs'
import { skills, tools } from './aiw/discovery.mts'
import { checkRegistry, config, init, projectRoot, projects, setup, status, storage } from './aiw/state.mts'
import { readAsset } from './core/paths.mts'

const help = `Usage: aiw <command>
  tools [--all]             List available tools or show all discovery results
  skills [--all]            List available skills or show all scanned directories
  setup [--tools ID,ID]     Create external config (manual by default)
  init [--preview] [--relocate ID]  Register this project or update its path
  context [--storage external|repository]  Check saved project facts against sources
  memory get|preview|save project|personal|task [ID] [--storage external|repository]
  projects                  List registered projects
  status                    Show current project and configuration
  doctor                    Check local state, clients and prompt assets
  render task|evidence      Read one JSON input from stdin
  tool-demo codex auto|none open|doing status|batch   Live synthetic trial
  run codex task|evidence   Send stdin to Codex and validate the proposal`

function message(error: unknown) {
  if (error instanceof SyntaxError) return 'Invalid JSON'
  return error instanceof Error ? error.message : 'Check failed'
}

async function doctor(root: string) {
  const issues: string[] = []
  const clients = tools()
  const inventory = skills(root)
  try {
    const settings = config(root)
    for (const id of settings.adapters) {
      if (!clients.some(client => client.id === id && client.status === 'available')) {
        issues.push('Selected client unavailable: ' + id)
      }
    }
    if (settings.tracking) issues.push('Tracking requested but no database adapter is configured')
  } catch (error) {
    issues.push('Configuration or storage: ' + message(error))
  }
  try {
    for (const project of checkRegistry(root)) {
      if (project.status !== 'available') issues.push('Project ' + project.id + ' is ' + project.status)
    }
  } catch (error) {
    issues.push('Registry: ' + message(error))
  }
  try {
    await import('./contract.mts')
    for (const name of ['day', 'daily-review', 'week', 'note', 'roadmap']) {
      if (!readAsset('templates', name + '.md').trim()) throw new Error('Empty template ' + name)
    }
  } catch (error) {
    issues.push('Toolkit: ' + message(error))
  }
  if (issues.length) process.exitCode = 1
  return { ok: !issues.length, issues, tools: clients, skills: inventory }
}

async function main([command, ...args]: string[]) {
  if (!command || command === '--help' || command === 'help') return help
  const root = projectRoot(process.cwd())
  if (command === 'tool-demo' && args.length === 4 && args[0] === 'codex') {
    const { demo } = await import('./agent/codex.mts')
    return demo(args[1], args[2], args[3])
  }
  if (command === 'setup' && (!args.length || (args.length === 2 && args[0] === '--tools'))) {
    const clients = tools()
    const available = clients.filter(client => client.status === 'available').map(client => client.id)
    return { ...setup(root, args[1]?.split(',') ?? [], available), available, home: storage() }
  }
  if (command === 'context') {
    const { context } = await import('./aiw/memory.mts')
    return context(root, args)
  }
  if (command === 'memory') {
    const { memory } = await import('./aiw/memory.mts')
    return memory(root, args)
  }
  if (command === 'init') {
    const preview = args[0] === '--preview'
    if (preview) args.shift()
    if (args.length && !(args.length === 2 && args[0] === '--relocate' && args[1])) {
      throw new Error('Invalid init arguments')
    }
    config(root)
    return init(root, args[1], preview)
  }
  if (command === 'run' && args.length === 2 && args[0] === 'codex' && ['task', 'evidence'].includes(args[1])) {
    const { codex } = await import('./aiw/codex.mts')
    config(root)
    const project = status(root)
    if (!('id' in project) || project.status !== 'registered') throw new Error('Run aiw init for this project')
    return codex.invoke(project, args[1], JSON.parse(readFileSync(0, 'utf8')))
  }
  if (command === 'render' && args.length === 1 && ['task', 'evidence'].includes(args[0])) {
    const { render, renderEvidence } = await import('./contract.mts')
    const input = JSON.parse(readFileSync(0, 'utf8'))
    if (args[0] === 'task') return render(input)
    if (!input || Object.keys(input).length !== 2) throw new Error('Expected context and request')
    return renderEvidence(input.context, input.request)
  }
  if (!args.length || (args.length === 1 && args[0] === '--all')) {
    const all = args[0] === '--all'
    if (command === 'tools') {
      const clients = tools()
      if (all) return clients
      return clients.filter(client => client.status === 'available').map(client => ({
        ...client,
        sources: Object.fromEntries(Object.entries(client.sources)
          .filter(([, status]) => status === 'available' || status === 'installed')),
      }))
    }
    if (command === 'skills') {
      const inventory = skills(root)
      if (all) return inventory
      return inventory.map(group => ({
        ...group,
        entries: group.entries.filter(entry => entry.status === 'available'),
      })).filter(group => group.entries.length > 0)
    }
  }
  if (!args.length) {
    if (command === 'doctor') return doctor(root)
    if (command === 'status') return { config: config(root), project: status(root) }
    if (command === 'projects') {
      config(root)
      return projects()
    }
  }
  throw new Error('Invalid arguments. Run aiw --help')
}

try {
  const output = await main(process.argv.slice(2))
  console.log(typeof output === 'string' ? output : JSON.stringify(output, null, 2))
} catch (error) {
  console.error(message(error))
  process.exitCode = 1
}
