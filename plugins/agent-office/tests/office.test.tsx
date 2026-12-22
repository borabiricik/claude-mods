import type { AgentInfo } from 'claude-code'
import { expect, mock, test } from 'claude-code/testing'

import { HEAD_COLUMNS, HEAD_ROWS, PEOPLE } from '../hooks/people'
import { SCENE_COLUMNS, SCENE_ROWS, sceneAt, toLines } from '../hooks/scenes'
import { workOf } from '../hooks/work'

const agent = (id: string, more: Partial<AgentInfo> = {}): AgentInfo => ({
  id,
  description: `task ${id}`,
  type: 'Explore',
  status: 'running',
  kind: 'local_agent',
  taskStatus: 'running',
  label: `task ${id}`,
  startTime: 0,
  cwd: '/',
  model: 'claude-haiku-5-5',
  contextWindowSize: 200_000,
  tokenCount: 48_100,
  tokenSamples: [],
  hasRow: true,
  ...more,
})

const row = (props: AgentInfo) =>
  ({
    plugin: 'agent-office',
    surface: 'terminal',
    component: 'AgentRow',
    requestId: props.id,
    props: { ...props, rowIds: ['a', 'b'] as string[], columns: 100, isHidden: false },
  }) as const

test('every head is on its grid and every letter has a color', () => {
  for (const { head, palette } of PEOPLE) {
    expect(head.length).toBe(HEAD_ROWS)

    for (const line of head) {
      expect(line.length).toBe(HEAD_COLUMNS)
      expect([...line].every(letter => letter === '.' || letter in palette)).toBe(true)
    }
  }
})

test('every frame keeps its size and never touches the row below', () => {
  for (const kind of ['reading', 'writing', 'running', 'searching', 'thinking'] as const) {
    for (let order = 0; order < PEOPLE.length; order += 1) {
      for (let tick = 0; tick < 60; tick += 1) {
        const pixels = sceneAt(kind, order, tick)
        expect(pixels.at(-1)?.every(pixel => pixel === null)).toBe(true)
        const lines = toLines(pixels)
        expect(lines.length).toBe(SCENE_ROWS / 2)
        expect(
          lines.every(
            line => line.map(span => span.text).join('').length === SCENE_COLUMNS,
          ),
        ).toBe(true)
      }
    }
  }
})

test('a tool call is told by what it does', () => {
  const kind = (tool: string, input: unknown) => workOf(tool, input).kind

  expect(workOf('Read', { file_path: '/a/b/art.ts' })).toEqual({ kind: 'reading', detail: 'art.ts' })
  expect(kind('Edit', { file_path: '/a' })).toBe('writing')
  expect(workOf('Grep', { pattern: 'foo' })).toEqual({ kind: 'searching', detail: 'foo' })
  expect(kind('Bash', { command: 'npm test' })).toBe('running')
  expect(kind('Bash', { command: 'cd /x && rg foo' })).toBe('searching')
  expect(kind('Bash', { command: 'cat a.txt' })).toBe('reading')
  expect(kind('Bash', { command: "cat > a.txt <<'EOF'\nhi\nEOF" })).toBe('writing')
  expect(workOf('mcp__docs__search_docs', {})).toEqual({ kind: 'searching', detail: 'search_docs' })
  expect(workOf('Bash', { command: 'a\n\tb\u001b[0m' }).detail).toBe('a b [0m')
})

test('a row follows its own agent from tool to tool and back to thinking', async ($, on) => {
  const clock = mock.clock(on, { now: 95_000 })
  mock.session(on)
  const agents = [agent('a'), agent('b')]
  on('agent.list', () => ({ value: agents }))

  const call = (name: string, input: Record<string, unknown>, id: string) =>
    $.session.append({
      door: 'response',
      origin: { kind: 'model' },
      uuid: `use-${id}`,
      agentId: 'a',
      message: {
        type: 'assistant',
        role: 'assistant',
        content: [{ type: 'tool_use', id, name, input }],
      },
    } as never)
  const result = (id: string) =>
    $.session.append({
      door: 'tool-result',
      origin: { kind: 'tool', tool: 'Read' },
      uuid: `result-${id}`,
      agentId: 'a',
      message: {
        type: 'user',
        role: 'user',
        content: [{ type: 'tool_result', tool_use_id: id, content: 'ok' }],
      },
    } as never)

  const first = await $.ui.mount(row(agents[0]!))
  const second = await $.ui.mount(row(agents[1]!))
  expect(await first.find({ type: 'Text', text: /^thinking$/ })).toBeDefined()
  expect(
    await first.find({ type: 'Text', text: /^Haiku 5\.5 · 1m35s · 48k tok \(24%\)$/ }),
  ).toBeDefined()

  await call('Read', { file_path: '/x/art.ts' }, 't1')
  await clock.settle()
  expect(await first.find({ type: 'Text', text: /^reading art\.ts$/ })).toBeDefined()
  expect(await second.find({ type: 'Text', text: /^thinking$/ })).toBeDefined()

  // The scene outlives a quick result, and the next tool takes its place.
  await result('t1')
  await clock.advance(1000)
  expect(await first.find({ type: 'Text', text: /^reading art\.ts$/ })).toBeDefined()
  await call('Bash', { command: 'npm test' }, 't2')
  await clock.advance(10_000)
  expect(await first.find({ type: 'Text', text: /^running npm test$/ })).toBeDefined()

  await result('t2')
  await clock.advance(5000)
  expect(await first.find({ type: 'Text', text: /^thinking$/ })).toBeDefined()

  const worker = { in: 'worker' }
  const before = JSON.stringify(await first.drawn(worker))
  await first.advance(1700)
  expect(JSON.stringify(await first.drawn(worker)) === before).toBe(false)
  await first.unmount()
  await second.unmount()
})

test('past four agents at work the rows are the plain ones again', async ($, on) => {
  mock.clock(on)
  const agents = [...'abcde'].map(id => agent(id))
  on('agent.list', () => ({ value: agents }))

  const crowded = await $.ui.mount(row(agents[0]!))
  expect(await crowded.find({ type: 'Client' })).toBeUndefined()
  await crowded.unmount()
})
