import { cases, compare } from './evaluate.mts'
import { render, renderEvidence, requireValid as check } from './contract.mts'

// Only synthetic cases go to the adapter. Keep expected outputs out of model input.
export async function sweep(
  model: string,
  efforts: string[],
  invoke: (
    model: string,
    effort: string,
    route: string,
    prompt: string,
  ) => Promise<{ output: unknown; tokens?: number }>,
  track?: (event: ReturnType<typeof render>['metadata']) => void,
) {
  check(
    model.trim() &&
      efforts.length >= 2 &&
      efforts.every((e) => e.trim()) &&
      new Set(efforts).size === efforts.length,
    'Select a model and distinct supported efforts',
  )
  const inputs = cases.map(({ id, route, context = '', request }) => ({
    id,
    route,
    rendered:
      route === 'task'
        ? render({ date: '2026-12-28', context: 'Empty task lists.', request })
        : renderEvidence(context, request),
  }))
  const runs = []
  for (const effort of efforts) {
    const observations = []
    for (const { id, route, rendered } of inputs) {
      const { prompt, metadata } = rendered
      track?.({ ...metadata })
      const start = performance.now()
      const { output, tokens } = await invoke(model, effort, route, prompt)
      observations.push({ id, output, tokens, ms: performance.now() - start })
    }
    runs.push({ model, effort, observations })
  }
  return compare(runs)
}
