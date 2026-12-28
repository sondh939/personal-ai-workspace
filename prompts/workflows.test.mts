// Scripted decisions for the Markdown workflows. Only the path and task layers are executable.
import assert from 'node:assert/strict'
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import test, { type TestContext } from 'node:test'
import { projectPaths, readAsset, toolkitRoot } from './core/paths.mts'
import { run } from './tasks.mts'

function fixture(t: TestContext) {
  const root = mkdtempSync(join(tmpdir(), 'aiw-replay-'))
  t.after(() => rmSync(root, { recursive: true, force: true }))
  return { root, file: projectPaths(root) }
}
const read = (path: string) => readFileSync(path, 'utf8')
function save(path: string, text: string) {
  if (existsSync(path) && read(path) === text) return
  mkdirSync(dirname(path), { recursive: true })
  writeFileSync(path, text)
  assert.equal(read(path), text)
}
function apply(root: string, changes: { before: string | null; after: string }[]) {
  const batch = { status: 'ok', changes }
  const count = run(root, 'preview', batch)
  assert.equal(run(root, 'apply', batch), count)
  assert.equal(run(root, 'check'), count)
}

test('morning, day close and partial week on the December fixture', (t) => {
  const { root, file } = fixture(t)
  cpSync(join(toolkitRoot, 'examples/week'), root, { recursive: true })
  const today = file('tasks', 'today.md')
  const archive = file('reports', 'daily', '2026-12-23-plan.md')
  const prior = read(today)
  const backlog = file('tasks', 'backlog.md')
  const completed = file('tasks', 'completed.md')
  const rows = read(backlog).split('\n')
  const focus = ['T002', 'T005'].map(id => rows.find(row => row.startsWith('- [ ] ' + id))!)
  assert.equal(focus.reduce((n, row) => n + Number(row.match(/estimate (\d+)m/)![1]), 0), 35)
  assert.match(read(file('memory', 'goals.md')), /G001/)
  assert.match(read(file('reports', 'daily', '2026-12-23.md')), /T002/)
  for (let pass = 0; pass < 2; pass++) {
    if (read(today).includes('2026-12-23')) save(archive, read(today))
    const notes = read(today).startsWith('# Daily plan — 2026-12-24') ? read(today).split('## Notes')[1] : '\n'
    save(today, readAsset('templates', 'day.md')
      .replace('YYYY-MM-DD', '2026-12-24')
      .replace('1. Tnnn — next action, reason and known estimate',
        '1. T002 — Build the overdue demo image for G001, 25m\n2. T005 — Record the command scheduled today, 10m')
      .replace('- Tnnn — blocker, capacity limit or later date',
        '- T003 — Due today, waiting for review\n- T004 — Scheduled tomorrow')
      .replace('## Notes\n', '## Notes' + notes))
    if (!pass) save(today, read(today) + 'Save output.\n')
  }
  assert.equal(read(archive), prior)
  assert.match(read(today), /Save output/)
  assert.deepEqual(read(today).split('## Deferred')[0].match(/T\d+/g), ['T002', 'T005'])

  const day = file('reports', 'daily', '2026-12-24.md')
  const week = file('reports', 'weekly', '2026-W52.md')
  for (let pass = 0; pass < 2; pass++) {
    if (read(backlog).includes(focus[0])) {
      apply(root, [{ before: focus[0], after: focus[0].replace('[ ]', '[x]')
        .replace(' | doing |', ' | done |') + ' | completed 2026-12-24' }])
      save(today, read(today).replace('T002 —', 'T002 (done) —'))
    }
    const ids = (start: string) => read(completed).split('\n').flatMap(row => {
      const date = row.match(/completed (\d{4}-\d\d-\d\d)/)?.[1]
      return date && date >= start && date <= '2026-12-24' ? [row.split(' ')[2]] : []
    })
    const daily = ids('2026-12-24')
    const weekly = ids('2026-12-21')
    assert.deepEqual(daily, ['T002'])
    assert.deepEqual(weekly, ['T001', 'T002'])
    save(day, readAsset('templates', 'daily-review.md').replace('YYYY-MM-DD', '2026-12-24')
      .replace('## Completed', '## Completed\n\n' + daily.join(', ') + ' — image built.')
      .replace('next actions', 'next actions\n\nT005 — record the build command.')
      .replace('and evidence', 'and evidence\n\nReported lesson — keep build logs.')
      .replace('## Tomorrow', '## Tomorrow\n\nCheck review status for T003.'))
    const note = existsSync(week) ? read(week).split('## Notes')[1] : '\n'
    save(week, readAsset('templates', 'week.md')
      .replace('YYYY-Www — start through end', '2026-W52 — 2026-12-21 through 2026-12-27')
      .replace('YYYY-MM-DD', '2026-12-24 (partial)')
      .replace('and evidence', 'and evidence\n\n' + weekly.join(', ') + ' — Dockerfile and build.')
      .replace('and learning', 'and learning\n\nG001 — repeatability still unverified.')
      .replace('and blockers', 'and blockers\n\nT005 open, T003 awaiting review. T004 scheduled Dec 25.')
      .replace('## Next week', '## Next week\n\nPropose replaying the build.')
      + '\nKeep build logs with the command.\n\n## Notes' + note)
    if (!pass) save(week, read(week) + 'Keep this note.\n')
  }
  assert.match(read(week), /Keep this note/)
  assert.match(read(day), /T005/)
  assert.equal(run(root, 'check'), 6)
})

test('research and learn with a supplied local source and two practice days', (t) => {
  const { root, file } = fixture(t)
  const source = file('knowledge', 'source.md')
  save(source, readAsset('templates', 'task.md'))
  assert.match(read(source), /scheduled 2026-12-22 \| due 2026-12-24/)
  save(file('memory', 'preferences.md'), '# Preferences\n\nEvening practice, 15 minutes per day.\n')
  const brief = file('knowledge', 'task-dates-research.md')
  const note = file('knowledge', 'task-dates.md')
  const plan = file('knowledge', 'task-dates-roadmap.md')
  const steps = ['Label the two example dates', 'Write a new row with separate dates']
  const rows = steps.map((action, i) =>
    `- [ ] T00${i+1} | ${action} | P2 | open | created 2026-12-26 | scheduled 2026-12-${26+i} | estimate 15m | plan knowledge/task-dates-roadmap.md`)
  for (let pass = 0; pass < 2; pass++) {
    const topic = readAsset('templates', 'note.md').split('## Details')[0]
      .replace('Topic', 'Task dates').replace('YYYY-MM-DD', '2026-12-26')
    save(brief, topic + 'The [format](source.md) shows work scheduled Dec 22 and due Dec 24.\n' +
      'Automatic reminders are unknown. Try changing only the scheduled date.\n')
    save(note, topic + 'Plan work separately from its deadline. [Example](task-dates-research.md)\n')
    const preference = read(file('memory', 'preferences.md')).split('\n')[2]
    const table = steps.map((step, i) =>
      `| 2026-12-${26+i} | ${step} | ${i ? 'Valid row' : 'Two correct labels'} | T00${i+1} |`).join('\n')
    save(plan, readAsset('templates', 'roadmap.md').replace('— topic', '— Task dates')
      .replace('Goal, starting level, start date and time assumptions', 'Distinguish dates. Beginner exercise. ' + preference)
      .replace('\n## Resources', table + '\n\n## Resources\n\n[Task dates](task-dates.md)')
      .replace('YYYY-MM-DD', '2026-12-26').trimEnd() + ' 0/2 completed.\n')
    assert.ok(read(plan).includes('| --- | --- | --- | --- |\n' + table))
    const backlog = file('tasks', 'backlog.md')
    const missing = rows.filter(row => !existsSync(backlog) || !read(backlog).split('\n').includes(row))
    if (missing.length) apply(root, missing.map(after => ({ before: null, after })))
    assert.equal(run(root, 'check'), 2)
    assert.deepEqual(read(backlog).trim().split('\n').slice(2), rows)
    for (const path of [plan, note, brief]) {
      const link = read(path).match(/\]\(([^)]+)\)/)![1]
      assert.ok(existsSync(join(dirname(path), link)))
    }
  }
})
