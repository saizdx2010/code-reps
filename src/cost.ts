export const growths = ['1', 'log', 'n', 'nlog', 'n2', '2n'] as const
export type Growth = (typeof growths)[number]

export const growthInfo: Record<Growth, { label: string; spoken: string; meaning: string }> = {
  '1': { label: 'O(1)', spoken: 'constant', meaning: 'The same amount however big n gets, such as reading one item by its index.' },
  log: { label: 'O(log n)', spoken: 'logarithmic', meaning: 'Each step halves what is left, so doubling n adds one step.' },
  n: { label: 'O(n)', spoken: 'linear', meaning: 'One visit per item, or a fixed number of visits. Doubling n doubles the work.' },
  nlog: { label: 'O(n log n)', spoken: 'n log n', meaning: 'A halving search for every item. Comparison sorts usually cost this.' },
  n2: { label: 'O(n²)', spoken: 'quadratic', meaning: 'Every item paired with every other item. Doubling n makes four times the work.' },
  '2n': { label: 'O(2ⁿ)', spoken: 'exponential', meaning: 'Adding one item doubles the work, such as trying every combination.' },
}

export type CostApproach = { name: string; time: Growth; space: Growth; why: string }
export type RepCost = { size: string; approaches: CostApproach[] }

export const sampleSizes = [10, 100, 1000] as const

export function stepsFor(growth: Growth, n: number): number {
  const halvings = Math.ceil(Math.log2(n))
  return { '1': 1, log: halvings, n, nlog: n * halvings, n2: n * n, '2n': 2 ** n }[growth]
}

const superscript = (value: number) => [...String(value)].map(digit => '⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(digit)]).join('')

export function formatSteps(steps: number): string {
  return steps < 1e9 ? steps.toLocaleString('en-US') : `about 10${superscript(Math.round(Math.log10(steps)))}`
}

export type CostVerdict = { kind: 'match' | 'space-differs' | 'time-differs'; approaches: CostApproach[] }

export function judgeCost(cost: RepCost, time: Growth, space: Growth): CostVerdict {
  const sameTime = cost.approaches.filter(approach => approach.time === time)
  const exact = sameTime.filter(approach => approach.space === space)
  if (exact.length) return { kind: 'match', approaches: exact }
  return sameTime.length ? { kind: 'space-differs', approaches: sameTime } : { kind: 'time-differs', approaches: [] }
}

export function timeRows(cost: RepCost): Growth[] {
  return growths.filter(time => cost.approaches.some(approach => approach.time === time))
}
