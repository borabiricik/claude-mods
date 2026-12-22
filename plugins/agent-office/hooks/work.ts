import type { Kind } from '../types'

const MOST_DETAIL = 80

const KINDS: Record<string, Kind> = {
  Read: 'reading',
  WebFetch: 'reading',
  Skill: 'reading',
  LSP: 'reading',
  ReadMcpResourceTool: 'reading',
  Edit: 'writing',
  Write: 'writing',
  NotebookEdit: 'writing',
  TodoWrite: 'writing',
  TaskCreate: 'writing',
  TaskUpdate: 'writing',
  Bash: 'running',
  Grep: 'searching',
  Glob: 'searching',
  WebSearch: 'searching',
  ToolSearch: 'searching',
}

const kindOfCommand = (command: string): Kind => {
  // What follows a leading `cd somewhere &&` is the work.
  const work = command.trim().replace(/^cd\s+\S+\s*(&&|;)\s*/, '')

  if (/^(cat|tee|echo|printf)\b[^|]*(>|<<)/.test(work)) {
    return 'writing'
  }

  if (/^(rg|grep|find|fd|ls|tree|git (grep|log|status|branch))\b/.test(work)) {
    return 'searching'
  }

  return /^(cat|head|tail|less|wc|jq|sed -n|git (diff|show))\b/.test(work)
    ? 'reading'
    : 'running'
}

const textOf = (input: unknown, ...keys: string[]): string => {
  if (typeof input !== 'object' || input === null) {
    return ''
  }

  for (const key of keys) {
    const value = (input as Record<string, unknown>)[key]

    if (typeof value === 'string' && value !== '') {
      return value
    }
  }

  return ''
}

// One plain line: a Text holds no control characters.
export const oneLine = (text: string): string =>
  text.replace(/[\s\u0000-\u001f\u007f-\u009f]+/g, ' ').trim()

export const workOf = (tool: string, input: unknown): { kind: Kind; detail: string } => {
  const command = tool === 'Bash' ? textOf(input, 'command') : ''
  const path = textOf(input, 'file_path', 'notebook_path')
  const kind =
    command !== ''
      ? kindOfCommand(command)
      : (KINDS[tool] ?? (/search|find|list|query/i.test(tool) ? 'searching' : 'running'))
  const detail =
    command ||
    path.split('/').at(-1) ||
    textOf(input, 'pattern', 'query', 'url', 'skill') ||
    (tool.split('__').at(-1) ?? tool)

  return { kind, detail: oneLine(detail).slice(0, MOST_DETAIL) }
}
