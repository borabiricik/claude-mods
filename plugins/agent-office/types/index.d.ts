export type Kind = 'reading' | 'writing' | 'running' | 'searching' | 'thinking'

// What an agent does now; `step` counts its tool calls.
export type Work = { kind: Kind; detail: string; step: number }

declare module 'claude-code' {
  interface PluginState {
    'agent-office': { work: StateFamily<Work> }
  }
}
