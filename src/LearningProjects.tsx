import { formatDate, plural } from './ui-copy.ts'
import { Button } from './Button'
import { Icon } from './Icon'
import { ListRow } from './Layout'
import { ProjectListLoading } from './LoadingStates'
import { lazy, Suspense, useMemo } from 'react'
import { capstones } from './capstones'
import type { FluencyState, LearningNote } from './fluency'
import type { PortableRecord } from './portability'
import { ToyCards } from './ToyRewards'
import './projects.css'

const BrowserProjects = lazy(() =>
  import('./BrowserProjects')
    .then(module => ({ default: module.BrowserProjects }))
    .catch(() => ({
      default: () => (
        <section role="alert">
          <p>Projects could not load. Reload to try again; your saved work will be kept.</p>
          <Button onClick={() => window.location.reload()}>Reload projects</Button>
        </section>
      ),
    })),
)

// The Game of Life toy runs the learner's saved solutions; it loads only when Projects opens.
const LifeToy = lazy(() =>
  import('./LifeToy').catch(() => ({
    default: () => <p role="alert">The toy could not load. Reload to try again; your saved work will be kept.</p>,
  })),
)

type Props = {
  state: FluencyState
  update: (next: FluencyState) => boolean
  history: PortableRecord[]
  openRep: (id: string) => void
  openNotebook: () => void
}

/** Projects: the in-browser projects, then capstones as milestones with a final self-review. */
export function LearningProjects({ state, update, history, openRep, openNotebook }: Props) {
  // History is newest first, so the first record kept for a rep is its latest attempt.
  const latest = useMemo(() => {
    const byRep = new Map<string, PortableRecord>()
    for (const record of history) if (!byRep.has(record.repId)) byRep.set(record.repId, record)
    return byRep
  }, [history])
  // Browser projects file their notes under the frontend lesson; a project may name its own lesson.
  function recordReflection(title: string, body: string, skillId = 'frontend') {
    const note: LearningNote = {
      id: crypto.randomUUID(),
      title,
      body,
      skillId,
      repId: '',
      kind: 'note',
      updatedAt: new Date().toISOString(),
    }
    if (update({ ...state, notes: [note, ...state.notes] })) openNotebook()
  }
  return (
    <>
      <section className="project-section" aria-labelledby="capstone-heading">
        <h2 id="capstone-heading">Projects you can build here</h2>
        {capstones.map(project => {
          const done = project.milestones.filter(milestone => latest.has(milestone.repId)).length
          const next = project.milestones.find(milestone => !latest.has(milestone.repId))
          return (
            <article key={project.id} className="project-build" aria-labelledby={project.id}>
              <div className="project-build-about">
                <h3 id={project.id}>{project.title}</h3>
                <p>{project.brief}</p>
                <small>
                  {done} of {project.milestones.length} milestones completed
                </small>
              </div>
              <ol className="list-rows project-milestones" aria-label={`Milestones for ${project.title}`}>
                {project.milestones.map(milestone => {
                  const completed = latest.get(milestone.repId)
                  return (
                    <ListRow
                      key={milestone.repId}
                      title={milestone.title}
                      meta={
                        completed
                          ? `Completed ${formatDate(completed.completedAt)} · ${completed.hintCount ? `${completed.hintCount} ${plural(completed.hintCount, 'hint')} used` : 'No hints'}`
                          : undefined
                      }
                      marker={
                        <span className="today-mark" data-done={completed ? true : undefined}>
                          {completed && <Icon name="check" />}
                        </span>
                      }
                      status={
                        completed ? undefined : milestone === next ? (
                          <span className="project-next">Next</span>
                        ) : (
                          <span className="visually-hidden">Not completed yet</span>
                        )
                      }
                      onOpen={() => openRep(milestone.repId)}
                    />
                  )
                })}
              </ol>
              <details className="project-review">
                <summary>Final self-review</summary>
                <ul>
                  {project.review.map(point => (
                    <li key={point}>{point}</li>
                  ))}
                </ul>
                <Button variant="text" type="button" onClick={openNotebook}>
                  Record a project reflection
                </Button>
              </details>
            </article>
          )
        })}
      </section>
      <section className="project-section" aria-labelledby="toy-heading">
        <h2 id="toy-heading">Toys that run your code</h2>
        <div className="toy-grid">
          <ToyCards history={history} />
          <Suspense
            fallback={
              <p className="loading-status" role="status">
                Loading the toy…
              </p>
            }
          >
            <LifeToy history={history} openRep={openRep} />
          </Suspense>
        </div>
      </section>
      <Suspense fallback={<ProjectListLoading />}>
        <BrowserProjects openRep={openRep} recordReflection={recordReflection} />
      </Suspense>
    </>
  )
}
