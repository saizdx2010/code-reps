import { difficultyLabels, isDifficulty } from './attempt-labels.ts'
import type { Difficulty } from './attempt-labels.ts'
import { byCompletedAt, DAY_MS } from './dates.ts'
import { mistakeTags, normalizeMistakes } from './mistakes.ts'
import type { PortableRecord } from './portability.ts'
import { repTitle } from './rep-index.ts'
import { personalBests } from './personal-best.ts'
import { formatDate, plural } from './ui-copy.ts'

// A look back over the last seven days, built only from completed attempts. It summarizes self-reported answers and
// practice volume; it is not a measure of skill, and saving it writes an ordinary Notebook note.

export const retroQuestions = [
  'What went well this week?',
  'Where did you get stuck, and what helped?',
  'What will you practice next week?',
] as const

/** An unfinished review belongs to the current tab and profile. Only saving creates a Notebook entry. */
export function reviewAnswers(raw: string): string[] {
  try {
    const answers = JSON.parse(raw)
    if (Array.isArray(answers) && answers.length === retroQuestions.length && answers.every(answer => typeof answer === 'string'))
      return answers
  } catch {
    // A damaged session draft must not block the plan.
  }
  return retroQuestions.map(() => '')
}

/** Show up to three distinct reps, newest first. Earlier evidence can predate the review window. */
function weekHighlights(week: PortableRecord[], history: PortableRecord[], now: number) {
  if (!week.length) return []
  const bests = personalBests(history, now)
  const highlights = new Map<string, string>()
  for (const record of [...week].sort((a, b) => byCompletedAt(b, a))) {
    if (highlights.has(record.repId)) continue
    const best = bests.get(record.id)
    if (!best) continue
    const detail =
      best.kind === 'recall'
        ? `You solved the recall without hints ${best.days} days after your independent rep.`
        : best.kind === 'no-hints'
          ? `You used no hints after using ${best.previousHints} ${plural(best.previousHints, 'hint')} on your previous attempt at this ${best.scope}.`
          : `You used ${best.hints} ${plural(best.hints, 'hint')}, down from ${best.previousHints} on your previous attempt at this rep.`
    highlights.set(record.repId, `${repTitle(record.repId)} · ${formatDate(record.completedAt)}. ${detail}`)
    if (highlights.size === 3) break
  }
  return [...highlights.values()]
}

const top = <T extends string>(values: T[]) => {
  const counts = new Map<T, number>()
  for (const value of values) counts.set(value, (counts.get(value) ?? 0) + 1)
  return [...counts].sort((a, b) => b[1] - a[1])[0]
}

export function weeklyRetro(history: PortableRecord[], now: number) {
  const start = now - 7 * DAY_MS
  const inRange = (record: PortableRecord, from: number, to: number) => {
    const time = Date.parse(record.completedAt)
    return Number.isFinite(time) && time > from && time <= to
  }
  const week = history.filter(record => inRange(record, start, now))
  const previous = history.filter(record => inRange(record, start - 7 * DAY_MS, start))
  const days = new Set(week.map(record => new Date(record.completedAt).toDateString()))
  const mistake = top(week.flatMap(record => normalizeMistakes(record.mistakes) ?? []))
  const stuck = top(
    week.map(record => record.difficulty).filter((value): value is Exclude<Difficulty, 'none'> => isDifficulty(value) && value !== 'none'),
  )
  return {
    from: new Date(start).toISOString(),
    attempts: week.length,
    highlights: weekHighlights(week, history, now),
    previousAttempts: previous.length,
    reps: [...new Set(week.map(record => record.repId))],
    practiceDays: days.size,
    unhinted: week.filter(record => record.hintCount === 0).length,
    hints: week.reduce((sum, record) => sum + record.hintCount, 0),
    topMistake: mistake && { label: mistakeTags.find(tag => tag.id === mistake[0])!.label, count: mistake[1] },
    topStuck: stuck && { label: difficultyLabels[stuck[0]], count: stuck[1] },
  }
}

export type WeeklyRetro = ReturnType<typeof weeklyRetro>

/** The facts line saved with a retro note, so the note still makes sense when read later. */
export function retroFacts(retro: WeeklyRetro) {
  const parts = [
    `${retro.attempts} completed ${retro.attempts === 1 ? 'attempt' : 'attempts'} on ${retro.practiceDays} ${retro.practiceDays === 1 ? 'day' : 'days'}`,
    `${retro.unhinted} without hints`,
    ...(retro.topMistake ? [`most tagged mistake: ${retro.topMistake.label}`] : []),
    ...(retro.topStuck ? [`hardest most often: ${retro.topStuck.label}`] : []),
  ]
  const reps = retro.reps.length ? ` Reps: ${retro.reps.map(repTitle).join(', ')}.` : ''
  return `Week from ${formatDate(retro.from)}: ${parts.join('; ')}.${reps}`
}

/** Builds the Notebook note body from the answers, keeping each question with its answer. Blank answers are left out. */
export function retroNoteBody(retro: WeeklyRetro, answers: readonly string[]) {
  const written = retroQuestions
    .map((question, index) => [question, answers[index]?.trim() ?? ''] as const)
    .filter(([, answer]) => answer)
    .map(([question, answer]) => `${question}\n${answer}`)
  const highlights = retro.highlights.length ? ['Personal bests\n' + retro.highlights.join('\n')] : []
  return [retroFacts(retro), ...highlights, ...written].join('\n\n')
}
