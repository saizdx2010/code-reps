import { reducedMotion } from './ui-motion'
import { Button } from './Button'
import { useRef } from 'react'
import type { CSSProperties } from 'react'
import { Icon } from './Icon'
import { foundationsPathId, trackBuildsOn, trackParent } from './curriculum'
import { InfoNote, PageHeader, StatusChip } from './Layout'
import { PathIntroduction } from './PathIntroduction'
import { TrackMarks, Trail } from './Trail'
import type { buildTrail } from './trail-map'
import { paths } from './path'
import { pathIntroductions } from './path-introductions'
import { goToView } from './ui-navigation'
import { stageTexts, trackDescriptions } from './path-text'
import type { LearnerStart } from './learning'
import type { PortableRecord } from './portability'
import { StageRewardLine } from './ToyRewards'
import './track-map.css'

type PathId = (typeof paths)[number]['id']
type Props = {
  goalPathId: string
  /** The rep Your trail puts first, marked on the goal's row. */
  leadRepId?: string
  setGoalPath: (id: PathId) => void
  goalError: string
  pathId: PathId
  setPathId: (id: PathId) => void
  learnerStart: LearnerStart | null
  /** Chooses where the learner starts; the choice shows in a disclosure above the tracks. */
  onLearnerStart?: (value: LearnerStart) => void
  completedPathIds: Set<string>
  history: PortableRecord[]
  trail: ReturnType<typeof buildTrail>
  evidence: (repId: string) => string
  openRep: (id: string) => void
  openLesson: (skillId: string) => void
}

const childrenOf = (id: PathId) => paths.filter(path => trackParent(path.id) === id).map(path => path.id)
const titleOf = (id: PathId) => paths.find(path => path.id === id)!.title

/** All tracks: a map that grows from Foundations, with the selected track's details beside it and its trail below. */
export function PathsPage(props: Props) {
  const { goalPathId, setGoalPath, goalError, pathId, setPathId, learnerStart, onLearnerStart } = props
  const { completedPathIds, leadRepId, trail, evidence, openRep, openLesson } = props
  const goalLine = useRef<HTMLParagraphElement>(null)
  const selectedPath = paths.find(path => path.id === pathId) ?? paths[0]
  const refresher = learnerStart === 'returning' && selectedPath.id === foundationsPathId
  // The goal's trail is already drawn on Your trail, so this page links there instead of drawing it twice.
  const isGoal = goalPathId === selectedPath.id
  const pathIntroduction = refresher
    ? {
        ...pathIntroductions[selectedPath.id],
        title: 'A quick TypeScript refresher',
        next:
          'You can revisit the language basics above whenever you need them. ' +
          'Start with a guided array rep, then solve a related task on your own.',
      }
    : pathIntroductions[selectedPath.id]
  const firstRepId = trail.stages
    .flatMap(stage => stage.nodes)
    .find(node => node.kind === 'rep')
    ?.id.slice(4)
  // A rep listed in two stages of a track counts once, where it first appears.
  const marksOf = (id: PathId) => {
    const seen = new Set<string>()
    return paths
      .find(path => path.id === id)!
      .stages.map(stage =>
        stage.repIds
          .filter(repId => !seen.has(repId) && seen.add(repId))
          .map(repId => ({
            id: repId,
            done: completedPathIds.has(repId),
            state: id === goalPathId && repId === leadRepId ? 'lead' : completedPathIds.has(repId) ? 'done' : 'open',
          })),
      )
      .filter(stage => stage.length)
  }
  const tally = (id: PathId) => {
    const reps = marksOf(id).flat()
    return { done: reps.filter(rep => rep.done).length, total: reps.length }
  }
  const longest = Math.max(...paths.map(path => tally(path.id).total))
  const selected = tally(selectedPath.id)
  const parent = trackParent(selectedPath.id)
  const scrollTo = (element: Element | null, block: ScrollLogicalPosition) =>
    element?.scrollIntoView({ block, behavior: reducedMotion() ? 'instant' : 'smooth' })
  // The details sit beside the map, so choosing a row keeps focus on it; on a phone they follow the map and scroll into view.
  function choose(id: PathId) {
    setPathId(id)
    requestAnimationFrame(() => scrollTo(document.querySelector('.track-panel'), 'nearest'))
  }
  // A link inside the trail leaves with its trail, so focus moves to the track it opened, back at the top of the map.
  function follow(id: PathId) {
    setPathId(id)
    requestAnimationFrame(() => {
      scrollTo(document.querySelector('.paths-main'), 'start')
      document.getElementById('path-title')?.focus({ preventScroll: true })
    })
  }
  const branch = (id: PathId) => {
    const { done, total } = tally(id)
    const next = childrenOf(id)
    return (
      <li key={id}>
        <button type="button" aria-pressed={pathId === id} onClick={() => choose(id)}>
          <span className="track-dot" aria-hidden="true">
            {done === total && <Icon name="check" />}
          </span>
          <strong>{titleOf(id)}</strong>
          {goalPathId === id && <StatusChip tone="progress">Your goal</StatusChip>}
          <span className="track-count">
            {done}/{total}
            <span className="visually-hidden"> reps completed{trackBuildsOn[id] ? `. Builds on ${titleOf(trackBuildsOn[id])}` : ''}.</span>
          </span>
          <small>{trackDescriptions[id]}</small>
          {/* Every track is drawn at one scale, so a longer track is a longer line. */}
          <span className="track-marks" aria-hidden="true" style={{ '--share': total / longest } as CSSProperties}>
            <TrackMarks stages={marksOf(id)} />
          </span>
        </button>
        {next.length > 0 && <ul>{next.map(branch)}</ul>}
      </li>
    )
  }
  return (
    <main className="paths-main">
      <PageHeader title="Choose a track" description="Every track grows from Foundations. Pick one to look inside." />
      <div className="track-layout">
        <ul className="track-map" aria-label="Learning tracks">
          {branch(foundationsPathId)}
        </ul>
        <aside className="track-aside" aria-label="Selected track">
          <section className="track-panel" aria-labelledby="path-title">
            {/* Keyed so the details settle in when another track is chosen. */}
            <div key={selectedPath.id} className="track-panel-body">
              <span className="home-label">{parent ? `Builds on ${titleOf(parent)}` : 'Start here'}</span>
              <h2 id="path-title" tabIndex={-1}>
                {refresher ? 'Return to problem solving' : selectedPath.title}
              </h2>
              <p>
                {refresher
                  ? 'Start with guided problems, then revisit skills without hints after a break.'
                  : trackDescriptions[selectedPath.id]}
              </p>
              <span className="track-facts">
                {selected.done} of {selected.total} reps completed · {selectedPath.stages.length} stages
              </span>
            </div>
            {trail.nextRepId && (
              <Button variant="primary" onClick={() => openRep(trail.nextRepId!)}>
                {trail.done === 0 ? 'Start track' : 'Continue track'}
                <Icon name="arrow" />
              </Button>
            )}
            <div className="path-goal">
              <p ref={goalLine} tabIndex={-1} role="status">
                {/* Keyed so a newly chosen goal settles in; the live region itself stays mounted and announces it. */}
                <span key={isGoal ? 'goal' : 'browsing'}>
                  {isGoal ? 'Your learning goal.' : 'Browsing this track does not change your learning goal.'}
                </span>
              </p>
              {isGoal ? (
                <Button variant="text" onClick={() => goToView('home')}>
                  Open Your trail
                  <Icon name="arrow" />
                </Button>
              ) : (
                <Button
                  variant="text"
                  onClick={() => {
                    setGoalPath(selectedPath.id)
                    // The button leaves once the goal is saved; keep keyboard focus on the line that confirms it.
                    requestAnimationFrame(() => {
                      if (document.activeElement === document.body) goalLine.current?.focus()
                    })
                  }}
                >
                  Use this as my learning goal
                </Button>
              )}
              {goalError && <p role="alert">{goalError}</p>}
            </div>
          </section>
          {onLearnerStart && (
            <details className="starting-point-settings">
              <summary>
                Starting as:{' '}
                <strong>
                  {learnerStart === 'new' ? 'New to coding' : learnerStart === 'returning' ? 'Returning to coding' : 'Not chosen yet'}
                </strong>{' '}
                · {learnerStart ? 'Change' : 'Choose'}
              </summary>
              <StartingPoint learnerStart={learnerStart} onChoose={onLearnerStart} />
            </details>
          )}
          <InfoNote label="What track progress counts">
            <p>
              Track completion records finished reps, including hinted work. Independence and retention use separate skill evidence: a
              guided rep, a related rep without hints, then a fresh recall after a break.
            </p>
          </InfoNote>
        </aside>
        <div className="track-detail">
          <details className="path-intro-details">
            <summary>Introduction: {pathIntroduction.title}</summary>
            <PathIntroduction introduction={pathIntroduction} onStart={() => firstRepId && openRep(firstRepId)} />
          </details>
          {/* The goal's trail is drawn on Your trail; its panel links there. */}
          {!isGoal && (
            <Trail
              stages={trail.stages}
              text={stageTexts[selectedPath.id]}
              reward={stage => <StageRewardLine trackId={selectedPath.id} stage={stage} history={props.history} />}
              evidence={evidence}
              onOpenRep={openRep}
              onOpenLesson={openLesson}
              onOpenTrack={id => follow(id as PathId)}
            />
          )}
        </div>
      </div>
    </main>
  )
}

/** The starting question: new to coding or returning. It only changes the suggested next rep. */
function StartingPoint({ learnerStart, onChoose }: { learnerStart: LearnerStart | null; onChoose: (value: LearnerStart) => void }) {
  return (
    <section className="starting-point" aria-labelledby="starting-point-title">
      <div>
        <span className="home-label">Your starting point</span>
        <h2 id="starting-point-title">Where are you starting?</h2>
        <p>This only changes your next suggested rep. You can open any rep at any time.</p>
      </div>
      <div className="starting-options">
        <button type="button" aria-pressed={learnerStart === 'new'} onClick={() => onChoose('new')}>
          <strong>New to coding</strong>
          <span>Start with TypeScript building blocks.</span>
        </button>
        <button type="button" aria-pressed={learnerStart === 'returning'} onClick={() => onChoose('returning')}>
          <strong>Returning to coding</strong>
          <span>Start with guided problem solving.</span>
        </button>
      </div>
    </section>
  )
}
