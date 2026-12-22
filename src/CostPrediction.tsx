import { useId, useState } from 'react'
import type { CSSProperties } from 'react'
import { Button } from './Button'
import { formatSteps, growthInfo, growths, judgeCost, sampleSizes, stepsFor, timeRows } from './cost.ts'
import type { CostVerdict, Growth, RepCost } from './cost.ts'
import { InlineCode } from './InlineCode'
import { Input } from './Input'
import { InfoNote, StatusChip } from './Layout'
import { repCosts } from './rep-costs.ts'
import './cost-prediction.css'

export function CostPrediction({ repId }: { repId: string }) {
  const cost = Object.hasOwn(repCosts, repId) ? repCosts[repId] : undefined
  return cost ? <CostCard key={repId} cost={cost} /> : null
}

function CostCard({ cost }: { cost: RepCost }) {
  const [time, setTime] = useState<Growth>()
  const [space, setSpace] = useState<Growth>()
  const [verdict, setVerdict] = useState<CostVerdict>()
  const titleId = useId()
  function toggle() {
    if (verdict) {
      setVerdict(undefined)
      setTime(undefined)
      setSpace(undefined)
    } else if (time && space) setVerdict(judgeCost(cost, time, space))
  }
  return (
    <section className="cost-prediction" aria-labelledby={titleId}>
      <h3 id={titleId}>Predict the cost</h3>
      <p>How does the code you wrote grow in the worst case? Choose before you see the answer.</p>
      <p className="cost-size">{cost.size}</p>
      <GrowthChoice label="Time" help="how many steps it takes" value={time} onChange={setTime} locked={Boolean(verdict)} />
      <GrowthChoice
        label="Space"
        help="everything your code stores, including what it returns and recursive calls still waiting"
        value={space}
        onChange={setSpace}
        locked={Boolean(verdict)}
      />
      <InfoNote label="What these labels mean">
        <dl className="cost-meanings">
          {growths.map(growth => (
            <div key={growth}>
              <dt>
                {growthInfo[growth].label} <span>{growthInfo[growth].spoken}</span>
              </dt>
              <dd>{growthInfo[growth].meaning}</dd>
            </div>
          ))}
        </dl>
      </InfoNote>
      <Button disabled={!time || !space} onClick={toggle}>
        {verdict ? 'Predict again' : 'Check prediction'}
      </Button>
      <div role="status">{verdict && time && space && <Verdict verdict={verdict} time={time} space={space} />}</div>
      {verdict && <CostAnswer cost={cost} matched={verdict.kind === 'match' ? verdict.approaches[0].name : undefined} />}
    </section>
  )
}

function GrowthChoice(props: { label: string; help: string; value?: Growth; onChange: (growth: Growth) => void; locked: boolean }) {
  const name = useId()
  return (
    <fieldset className="cost-choice" disabled={props.locked}>
      <legend>
        {props.label} <span>{props.help}</span>
      </legend>
      <div className="cost-options">
        {growths.map(growth => (
          <label key={growth}>
            <Input type="radio" name={name} checked={props.value === growth} onChange={() => props.onChange(growth)} />
            {growthInfo[growth].label}
          </label>
        ))}
      </div>
    </fieldset>
  )
}

function Verdict({ verdict, time, space }: { verdict: CostVerdict; time: Growth; space: Growth }) {
  const label = (growth: Growth) => growthInfo[growth].label
  if (verdict.kind === 'match')
    return (
      <div className="cost-verdict">
        <StatusChip tone="success">Matches an approach</StatusChip>
        <p>
          {label(time)} time and {label(space)} space is the cost of “<InlineCode text={verdict.approaches[0].name} />
          ”. Check that this is what your code does.
        </p>
      </div>
    )
  if (verdict.kind === 'space-differs')
    return (
      <div className="cost-verdict">
        <StatusChip tone="attention">Time fits, space differs</StatusChip>
        <p>
          {label(time)} time fits an approach below, but none of those uses {label(space)} space. List what your code stores and compare.
        </p>
      </div>
    )
  return (
    <div className="cost-verdict">
      <StatusChip tone="attention">Time differs</StatusChip>
      <p>
        No approach below takes {label(time)} time. Count how often your innermost line runs, including scans hidden in calls such as{' '}
        <code>includes</code>. If you solved it another way, yours may still be right.
      </p>
    </div>
  )
}

function CostAnswer({ cost, matched }: { cost: RepCost; matched?: string }) {
  const rows = timeRows(cost)
  const largest = sampleSizes.map(n => Math.max(...rows.map(row => stepsFor(row, n))))
  return (
    <div className="cost-answer">
      <ul className="cost-approaches">
        {cost.approaches.map(approach => (
          <li key={approach.name}>
            <strong>
              <InlineCode text={approach.name} />
            </strong>
            {approach.name === matched && <span className="cost-tag">Your prediction</span>}
            <span className="cost-pair">
              {growthInfo[approach.time].label} time · {growthInfo[approach.space].label} space
            </span>
            <p>
              <InlineCode text={approach.why} />
            </p>
          </li>
        ))}
      </ul>
      <table className="cost-steps">
        <caption>Steps as n grows</caption>
        <thead>
          <tr>
            <th scope="col">Time</th>
            {sampleSizes.map(n => (
              <th scope="col" key={n}>
                n = {n.toLocaleString('en-US')}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(row => (
            <tr key={row}>
              <th scope="row">{growthInfo[row].label}</th>
              {sampleSizes.map((n, index) => {
                const steps = stepsFor(row, n)
                return (
                  <td key={n}>
                    {formatSteps(steps)}
                    <span className="cost-bar" style={{ '--cost-share': steps / largest[index] } as CSSProperties} aria-hidden="true" />
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="cost-note">
        Rounded growth, not a measurement of your code. Bars compare approaches at the same n. This prediction is not saved and does not
        change your skill progress.
      </p>
    </div>
  )
}
