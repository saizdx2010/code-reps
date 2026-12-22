import { encodeFiles } from '../../src/project-files.ts'
export const sqliteSolution = `function transferStock(db, amount) {
  db.run('BEGIN')
  try {
    db.run('UPDATE warehouses SET units = units - ? WHERE id = 1', [amount])
    db.run('UPDATE warehouses SET units = units + ? WHERE id = 2', [amount])
    db.run('INSERT INTO transfers (id, amount) VALUES (1, ?)', [amount])
    db.run('COMMIT')
    return true
  } catch {
    db.run('ROLLBACK')
    return false
  }
}`

export const sqliteCustomerTotalsSolution = `function customerTotals(db, minimumCents) {
  return db.query(
    'SELECT c.name, COUNT(o.id), COALESCE(SUM(o.cents), 0) AS total FROM customers c LEFT JOIN orders o ON o.customer_id = c.id GROUP BY c.id HAVING total >= ? ORDER BY total DESC, c.name ASC',
    [minimumCents],
  )
}`

export const sqliteRestockSolution = `function restock(db, deliveries) {
  db.run('BEGIN')
  try {
    for (const delivery of deliveries) {
      const existing = db.query('SELECT units FROM inventory WHERE sku = ?', [delivery.sku])
      if (existing.length) db.run('UPDATE inventory SET units = units + ? WHERE sku = ?', [delivery.units, delivery.sku])
      else db.run('INSERT INTO inventory (sku, units) VALUES (?, ?)', [delivery.sku, delivery.units])
    }
    db.run('COMMIT')
    return true
  } catch {
    db.run('ROLLBACK')
    return false
  }
}`

// An independent reference that groups in TypeScript instead of SQL, so the checks do not encode one query.
export const spendReportSolution = `function spendReport(db, minimumCents) {
  const totals = new Map(db.query('SELECT id, name FROM customers').map(([id, name]) => [id, [name, 0, 0]]))
  for (const [customer, cents] of db.query("SELECT customer_id, cents FROM orders WHERE status = ?", ['paid'])) {
    const row = totals.get(customer)
    row[1] += 1
    row[2] += cents
  }
  return [...totals.values()]
    .filter(row => row[2] >= minimumCents)
    .sort((a, b) => b[2] - a[2] || (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0))
}`

export const seatApiSolution = encodeFiles({
  entry: 'handler.ts',
  files: {
    'handler.ts': `import { book } from './store'
import type { Database, Booking, Reply } from './store'

export function reserve(db: Database, request: Booking): Reply {
  const { seats } = request
  if (!Number.isInteger(seats) || seats < 1 || seats > 6) return { status: 400 }
  return book(db, request)
}`,
    'store.ts': `type SqlValue = number | string | null
export type Database = {
  run(sql: string, parameters?: SqlValue[]): void
  query(sql: string, parameters?: SqlValue[]): SqlValue[][]
}
export type Booking = { token: string; eventId: number; seats: number }
export type Reply = { status: 200 | 201; eventId: number; seats: number }
  | { status: 400 | 404 | 409 | 503 }

export function book(db: Database, {token, eventId, seats}: Booking): Reply {
  const [prior] = db.query('SELECT event_id, seats FROM bookings WHERE token = ?', [token])
  if (prior) {
    if (prior[0] !== eventId || prior[1] !== seats) return {status: 409}
    return {status: 200, eventId, seats}
  }
  const [event] = db.query('SELECT available FROM events WHERE id = ?', [eventId])
  if (!event) return {status: 404}
  if (Number(event[0]) < seats) return {status: 409}
  db.run('BEGIN')
  try {
    db.run('UPDATE events SET available = available - ? WHERE id = ?', [seats,eventId])
    db.run('INSERT INTO bookings(token,event_id,seats) VALUES (?,?,?)', [token,eventId,seats])
    db.run('COMMIT')
    return {status: 201,eventId,seats}
  } catch {
    db.run('ROLLBACK')
    return {status: 503}
  }
}`,
  },
})
