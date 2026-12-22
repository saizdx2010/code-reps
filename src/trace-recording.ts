export const stepLimit = 160
export const variableLimit = 16
export const valueLimit = 240
export type RecordedStep = { line: number; column: number; end: number; vars: Record<string, string> }
export type Recording = { steps: RecordedStep[]; truncated: boolean; outcome: string }

/** Validate the worker reply before rendering any learner-provided data. */
export function isRecording(value: unknown, lines: string[]): value is Recording {
  if (!value || typeof value !== 'object') return false
  const recording = value as Recording
  return (
    typeof recording.truncated === 'boolean' &&
    typeof recording.outcome === 'string' &&
    recording.outcome.length <= valueLimit + 20 &&
    Array.isArray(recording.steps) &&
    recording.steps.length <= stepLimit &&
    Array.from(recording.steps).every(
      step =>
        step &&
        Number.isInteger(step.line) &&
        lines[step.line] !== undefined &&
        Number.isInteger(step.column) &&
        step.column >= 0 &&
        step.column <= lines[step.line].length &&
        Number.isInteger(step.end) &&
        step.end >= step.column &&
        step.end <= lines[step.line].length &&
        step.vars &&
        typeof step.vars === 'object' &&
        !Array.isArray(step.vars) &&
        Object.keys(step.vars).length <= variableLimit &&
        Object.entries(step.vars).every(([key, text]) => key.length <= 100 && typeof text === 'string' && text.length <= valueLimit),
    )
  )
}
