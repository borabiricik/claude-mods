import type { ClientSurface } from 'claude-code'

import type { Kind } from '../types'
import { sceneAt, toLines } from './scenes'

export type WorkerProps = { kind: Kind; order: number }

const TICK_MS = 170

export default function Worker(props: WorkerProps, surface: ClientSurface<number>) {
  const { Box, Text } = surface.elements

  if (surface.state === undefined) {
    surface.setState(0)
    surface.every(TICK_MS, () => {
      if (surface.isWindowFocused && !surface.isMotionReduced) {
        surface.setState((surface.state ?? 0) + 1)
      }
    })
  }

  return (
    <Box flexDirection="column">
      {toLines(sceneAt(props.kind, props.order, surface.state ?? 0)).map(line => (
        <Text wrap="clip">
          {line.map(({ text, ...paint }) => (
            <Text {...paint}>{text}</Text>
          ))}
        </Text>
      ))}
    </Box>
  )
}
