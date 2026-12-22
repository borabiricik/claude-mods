import { read, update } from 'claude-code'
import type { AgentInfo, Register } from 'claude-code'

import type { Work } from '../types'
import { personAt, SCENE_COLUMNS, SCENE_ROWS } from './scenes'
import { oneLine, workOf } from './work'

// Past this many agents at work the rows go back to one line each.
const MOST_WORKERS = 4
// A tool is often done in a blink: its scene stays this long after the result.
const LINGER_MS = 4000

const isAtWork = (agent: AgentInfo): boolean =>
  agent.hasRow && (agent.taskStatus === 'running' || agent.taskStatus === 'pending')

// "claude-haiku-5-5-20260101" -> "Haiku 5.5"
const modelName = (id: string): string => {
  const [family = '', ...rest] = id.replace(/^claude-/, '').split('-')
  const end = rest.findIndex(part => !/^\d{1,2}$/.test(part))
  const version = rest.slice(0, end === -1 ? undefined : end).join('.')

  return `${family.charAt(0).toUpperCase()}${family.slice(1)} ${version}`.trim()
}

const elapsedSince = (startTime: number, now: number): string => {
  const seconds = Math.max(0, Math.floor((now - startTime) / 1000))
  const minutes = Math.floor(seconds / 60)
  const pad = (value: number): string => String(value % 60).padStart(2, '0')

  if (minutes === 0) {
    return `${seconds}s`
  }

  return minutes < 60
    ? `${minutes}m${pad(seconds)}s`
    : `${Math.floor(minutes / 60)}h${pad(minutes)}m`
}

export const register: Register = on => {
  // Arrival order: picks who an agent is drawn as, and keeps it.
  const orders = new Map<string, number>()
  // Tool calls an agent has made, and those still without a result.
  const steps = new Map<string, number>()
  const pending = new Map<string, number>()

  // Only watches: the row goes on untouched, and nothing here is waited for.
  on('session.append', { door: ['response', 'tool-result'] }, ($, e, next) => {
    const id = e.agentId

    if (id === undefined) {
      return next(e)
    }

    if (e.door === 'response') {
      for (const block of e.message.content) {
        if (block.type !== 'tool_use') {
          continue
        }

        const step = (steps.get(id) ?? 0) + 1
        steps.set(id, step)
        pending.set(id, (pending.get(id) ?? 0) + 1)
        const work: Work = { ...workOf(String(block.name), block.input), step }
        void update($, { plugin: 'agent-office', key: 'work', id }, () => work).catch(
          () => undefined,
        )
      }

      return next(e)
    }

    const left = Math.max(0, (pending.get(id) ?? 0) - 1)
    pending.set(id, left)

    if (left === 0) {
      const step = steps.get(id) ?? 0

      // Back to thinking, unless the agent has taken up something else by then.
      $.clock.after(LINGER_MS, () => {
        if (steps.get(id) === step && pending.get(id) === 0) {
          void update($, { plugin: 'agent-office', key: 'work', id }, () => ({
            kind: 'thinking' as const,
            detail: '',
            step,
          })).catch(() => undefined)
        }
      })
    }

    return next(e)
  })

  on('ui.render', { component: 'AgentRow' }, async ($, e, next) => {
    const agent = e.props

    if (e.surface !== 'terminal' || agent.isHidden) {
      return next(e)
    }

    const [agents, now, work] = await Promise.all([
      $.agent.list(),
      $.clock.now(),
      read($, { plugin: 'agent-office', key: 'work', id: agent.id }),
    ])

    if (agents.filter(isAtWork).length > MOST_WORKERS) {
      return next(e)
    }

    const order = orders.get(agent.id) ?? orders.size
    orders.set(agent.id, order)

    const { Box, Client, Text } = $.ui.resolve(e)
    const isActive = agent.status === 'running'
    const kind = isActive ? (work?.kind ?? 'thinking') : 'thinking'
    const doing = isActive ? `${kind} ${work?.detail ?? ''}`.trim() : agent.status
    const title = oneLine(agent.name || agent.description || agent.type)
    const summary = oneLine(agent.label)
    const share = agent.contextWindowSize
      ? Math.round((agent.tokenCount / agent.contextWindowSize) * 100)
      : undefined
    const facts = [
      agent.model ? modelName(agent.model) : '',
      agent.effort === undefined ? '' : String(agent.effort),
      elapsedSince(agent.startTime, now),
      `${Math.round(agent.tokenCount / 1000)}k tok`,
    ].filter(Boolean)

    return (
      <Box flexDirection="row" gap={2}>
        <Client
          key="worker"
          module="./worker.tsx"
          props={{ kind, order }}
          width={SCENE_COLUMNS}
          height={SCENE_ROWS / 2}
        />
        <Box flexDirection="column" flexShrink={1}>
          <Text wrap="truncate-end">
            <Text color={personAt(order).palette.T} weight="bold">
              {title}
            </Text>
            {summary !== '' && summary !== title && <Text dimColor>{`  ${summary}`}</Text>}
          </Text>
          <Text wrap="truncate-end">{doing}</Text>
          <Text dimColor wrap="truncate-end">
            {facts.join(' · ')}
            {share !== undefined && (
              <Text color={share >= 80 ? 'error' : share >= 60 ? 'warning' : undefined}>
                {` (${share}%)`}
              </Text>
            )}
          </Text>
        </Box>
      </Box>
    )
  })
}
