import { useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { repSummaryById as repById } from './rep-index.ts'
import { catalogTopic } from './catalog-labels.ts'
import { confidenceLabels, difficultyLabels } from './attempt-labels.ts'
import type { Confidence, Difficulty } from './attempt-labels.ts'
import { DateInput } from './DateInput'
import { Input, Select } from './Input'
import { Button } from './Button'
import { EmptyState, PageHeader } from './Layout'
import { formatDate, plural } from './ui-copy.ts'
import { useSessionPreference } from './useSessionPreference'
import './history.css'

type AttemptRecord = {
  id: string
  repId: string
  completedAt: string
  plan: string
  code: string
  explanation: string
  hintCount: number
  difficulty?: Difficulty
  confidence?: Confidence
}
type Props = { history: AttemptRecord[]; categories: string[]; journalTabs: ReactNode; openRep: (id: string) => void }

export function HistoryPage({ history, categories, journalTabs, openRep }: Props) {
  const [historyQuery, setHistoryQuery] = useSessionPreference<string>('historyQuery', '')
  const [historySkill, setHistorySkill] = useSessionPreference<string>('historySkill', '')
  const [historyDifficulty, setHistoryDifficulty] = useSessionPreference<string>('historyDifficulty', '')
  const [historyDate, setHistoryDate] = useSessionPreference<string>('historyDate', '')
  // Each attempt's previous attempt at the same rep, found in one sorted pass instead of per row.
  const previousAttempts = useMemo(() => {
    const previous = new Map<string, AttemptRecord>()
    const lastByRep = new Map<string, AttemptRecord>()
    for (const record of [...history].sort((a, b) => Date.parse(a.completedAt) - Date.parse(b.completedAt))) {
      const last = lastByRep.get(record.repId)
      if (last && Date.parse(last.completedAt) < Date.parse(record.completedAt)) previous.set(record.id, last)
      else if (last) {
        const before = previous.get(last.id)
        if (before) previous.set(record.id, before)
      }
      if (!last || Date.parse(last.completedAt) < Date.parse(record.completedAt)) lastByRep.set(record.repId, record)
    }
    return previous
  }, [history])
  // Newest first: the latest work is what a learner comes back to compare.
  const query = historyQuery.trim().toLowerCase()
  const visibleHistory = useMemo(
    () =>
      [...history]
        .sort((a, b) => Date.parse(b.completedAt) - Date.parse(a.completedAt))
        .filter(record => {
          const item = repById.get(record.repId)
          const day = (value: string) => new Date(value).toLocaleDateString('en-CA')
          return (
            (!query ||
              [item?.title, item?.category, item && catalogTopic(item), record.plan, record.explanation, record.code].some(field =>
                field?.toLowerCase().includes(query),
              )) &&
            (!historySkill || Boolean(item && catalogTopic(item) === historySkill)) &&
            (!historyDifficulty || record.difficulty === historyDifficulty) &&
            (!historyDate || day(record.completedAt) === day(`${historyDate}T12:00:00`))
          )
        }),
    [history, query, historySkill, historyDifficulty, historyDate],
  )
  // The filters start folded at every width: search covers most needs, and the attempts come first.
  const [filterPanel, setFilterPanel] = useSessionPreference<'open' | 'closed'>('history-filters', 'closed')
  const activeFilters = [historySkill, historyDifficulty, historyDate].filter(Boolean).length
  function clearFilters() {
    setHistoryQuery('')
    setHistorySkill('')
    setHistoryDifficulty('')
    setHistoryDate('')
  }
  return (
    <main className="history-main">
      <PageHeader
        title="Attempt history"
        description="Completed reps stay here so you can compare your thinking over time."
        actions={journalTabs}
      />
      {/* Before the first completed rep there is nothing to search or filter, so only the empty state shows. */}
      {history.length === 0 ? (
        <EmptyState title="No completed attempts yet.">Finish a rep to save your first one here.</EmptyState>
      ) : (
        <>
          <label className="history-search">
            Find an attempt
            <Input
              type="search"
              value={historyQuery}
              onChange={event => setHistoryQuery(event.target.value)}
              placeholder="Rep, skill, plan, explanation or code…"
            />
          </label>
          {/* Like the Library, the filters fold away on narrow screens so the attempts come first. */}
          <details
            className="catalog-filters history-filters"
            open={filterPanel === 'open'}
            onToggle={event => setFilterPanel(event.currentTarget.open ? 'open' : 'closed')}
          >
            <summary>Filters{activeFilters > 0 && <span>{activeFilters} active</span>}</summary>
            <div className="filter-bar" aria-label="History filters">
              <label>
                Skill
                <Select aria-label="Skill" value={historySkill} onChange={event => setHistorySkill(event.target.value)}>
                  <option value="">All skills</option>
                  {categories.map(category => (
                    <option key={category}>{category}</option>
                  ))}
                </Select>
              </label>
              <label>
                Difficulty
                <Select aria-label="Difficulty" value={historyDifficulty} onChange={event => setHistoryDifficulty(event.target.value)}>
                  <option value="">Any difficulty</option>
                  {Object.entries(difficultyLabels).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </Select>
              </label>
              <label>
                Date
                <DateInput value={historyDate} onValueChange={setHistoryDate} />
              </label>
              <Button variant="text" onClick={clearFilters}>
                Clear filters
              </Button>
            </div>
          </details>
          <p className="utility-note" aria-live="polite">
            {visibleHistory.length} matching {plural(visibleHistory.length, 'attempt')}
          </p>
          <ol className="history-list">
            {visibleHistory.map(record => (
              <AttemptRow key={record.id} record={record} previous={previousAttempts.get(record.id)} openRep={openRep} />
            ))}
          </ol>
          {!visibleHistory.length && (
            <EmptyState
              title="No attempts match these filters."
              action={
                <Button variant="text" onClick={clearFilters}>
                  Clear filters
                </Button>
              }
            >
              Try another search or date.
            </EmptyState>
          )}
        </>
      )}
    </main>
  )
}

const openAttempts = new Set<string>()

function AttemptRow({ record, previous, openRep }: { record: AttemptRecord; previous?: AttemptRecord; openRep: (id: string) => void }) {
  const item = repById.get(record.repId)
  const [showWork, setShowWork] = useState(() => openAttempts.has(record.id))
  function toggle(open: boolean) {
    if (open) {
      openAttempts.add(record.id)
      setShowWork(true)
    } else openAttempts.delete(record.id)
  }
  return (
    // One line per attempt: the rep and when are the disclosure that reviews it; Open rep sits at the line's end.
    <li data-attempt-id={record.id}>
      <details className="attempt-review" onToggle={event => toggle(event.currentTarget.open)}>
        <summary onClick={() => setShowWork(true)}>
          <strong>{item?.title ?? 'Unknown rep'}</strong>
          <span>
            {formatDate(record.completedAt, true)} · {record.hintCount} {plural(record.hintCount, 'hint')} used
          </span>
        </summary>
        {showWork && (
          <>
            {record.difficulty && <p className="reflection-detail">Difficulty: {difficultyLabels[record.difficulty]}</p>}
            {record.confidence && <p className="reflection-detail">Confidence: {confidenceLabels[record.confidence]}</p>}
            {previous ? (
              <section className="attempt-compare">
                <h3>Since your previous attempt</h3>
                <p>Compare your work below. You judge the quality of your reasoning.</p>
                <div className="attempt-comparison">
                  <AttemptWork heading="Previous" record={previous} />
                  <AttemptWork heading="This attempt" record={record} />
                </div>
              </section>
            ) : (
              <AttemptWork record={record} />
            )}
          </>
        )}
      </details>
      {item && (
        <Button variant="text" className="attempt-open" onClick={() => openRep(item.id)}>
          Open rep
        </Button>
      )}
    </li>
  )
}

function AttemptWork({ heading, record }: { heading?: string; record: AttemptRecord }) {
  const Heading = heading ? 'h5' : 'h3'
  return (
    <div>
      {heading && (
        <>
          <h4>
            {heading} · {formatDate(record.completedAt, true)}
          </h4>
          <p>
            {record.hintCount} {plural(record.hintCount, 'hint')} used
          </p>
        </>
      )}
      {record.plan.trim() && (
        <>
          <Heading>Plan</Heading>
          <p>{record.plan}</p>
        </>
      )}
      <Heading>Code</Heading>
      <pre>
        <code>{record.code}</code>
      </pre>
      {record.explanation.trim() && (
        <>
          <Heading>Explanation</Heading>
          <p>{record.explanation}</p>
        </>
      )}
    </div>
  )
}
