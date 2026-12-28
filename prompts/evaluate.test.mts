import assert from 'node:assert/strict'
import test from 'node:test'
import { compare, cases } from './evaluate.mts'
const sample = {
  model: 'fixture',
  effort: 'low',
  observations: cases.map((c) => ({ id: c.id, output: c.expected })),
}

test('all reference answers conform and metrics distinguish correct abstention', () => {
  const results = compare([sample, { ...sample, effort: 'high' }])
  for (const result of results)
    for (const r of Object.values(result.routes)) {
      assert.equal(r.exactMatch.rate, 1)
      assert.equal(r.accuracy.d, 2)
      assert.equal(r.abstention.rate, 0.5)
      assert.equal(r.unsupportedClaims.rate, null)
      assert.equal(r.tokens.mean, null)
    }
})
test('partial coverage, invalid responses, claim labels and zero measurements', () => {
  const [
    {
      routes: { evidence: r, task },
    },
  ] = compare([
    {
      ...sample,
      observations: [
        { id: 'evidence-1', output: { status: 'ok', answer: 'Ruby' }, claims: 2, unsupported: 1, ms: 0 },
        { id: 'evidence-2', output: {} },
      ],
    },
  ])
  assert.equal(r.coverage.rate, 0.5)
  assert.equal(r.accuracy.rate, 0)
  assert.equal(r.unsupportedClaims.rate, 0.5)
  assert.equal(r.schemaValidity.rate, 0.5)
  assert.equal(r.ms.mean, 0)
  assert.equal(task.accuracy.rate, null)
})
test('invalid effort comparisons and claim counts fail', () => {
  for (const variant of [
    { model: 'other' },
    { effort: 'low' },
    { observations: sample.observations.slice(1) },
    { observations: [...sample.observations, sample.observations[0]] },
  ])
    assert.throws(() => compare([sample, { ...sample, effort: 'high', ...variant }]))
  assert.throws(() =>
    compare([{ ...sample, observations: [{ ...sample.observations[0], claims: 1, unsupported: 2 }] }]),
  )
})

import { sweep } from './sweep.mts'
test('sweep repeats the same inputs without answer keys on every effort', async () => {
  const prompts: string[] = []
  const results = await sweep('fixture', ['low', 'medium'], async (_model, _effort, route, prompt) => {
    assert.ok(!prompt.includes('"expected"'))
    prompts.push(prompt)
    return {
      output:
        route === 'task'
          ? { status: 'cannot_extract', changes: [] }
          : { status: 'insufficient_evidence', answer: null },
    }
  })
  assert.deepEqual(prompts.slice(0, cases.length), prompts.slice(cases.length))
  assert.equal(results[1].routes.task.abstention.rate, 1)
  assert.equal(results[0].routes.evidence.tokens.mean, null)
})
