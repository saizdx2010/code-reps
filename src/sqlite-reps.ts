import { encodeFiles } from './project-files.ts'
import type { Rep } from './rep-types.ts'

const reservationSummary = 'Implement reserve(db, request) in handler.ts and book in store.ts for a parsed seat reservation request.'
const reservationRules = [
  'Inputs are a case-sensitive token (1–40 printable ASCII characters, used exactly as given), a positive integer eventId up to 10000, and a finite number seats. Do not mutate the request.',
  'First reject seats unless it is an integer from 1 through 6. Return {status: 400}. All errors contain only status.',
  'For an existing token in bookings(token, event_id, seats), return {status: 200, eventId, seats} if both values match, otherwise 409. Do this even if the event is full.',
  'For a new token, look in events(id, available). Return 404 for a missing event or 409 for too few seats.',
  'Otherwise subtract the seats and insert one booking in a single transaction. Return {status: 201, eventId, seats}. If a write fails, roll back and return 503.',
  'Only a 201 may change data. Keep the schema intact. Bind values with ? and a parameter array. db.query returns rows as arrays and db.run executes statements synchronously.',
]
const unchangedSeats = {
  events: [
    [1, 3],
    [2, 0],
  ],
  bookings: [['old', 2, 2]],
}

export const sqliteReps: Rep[] = [
  {
    id: 'sqlite-stock-transfer',
    title: 'Transfer stock with SQLite',
    category: 'Backend',
    format: 'backend',
    functionName: 'transferStock',
    sql: {
      schema:
        'CREATE TABLE warehouses (id INTEGER PRIMARY KEY, units INTEGER NOT NULL CHECK(units >= 0)); CREATE TABLE transfers (id INTEGER PRIMARY KEY, amount INTEGER NOT NULL CHECK(amount > 0));',
      seeds: {
        standard: {
          about: 'warehouses (1, 10), (2, 3), (3, 0) and no transfers',
          sql: 'INSERT INTO warehouses VALUES (1,10),(2,3),(3,0);',
        },
        'existing-transfer': {
          about: 'warehouses (1, 10), (2, 3), (3, 0) and an existing transfer (1, 2)',
          sql: 'INSERT INTO warehouses VALUES (1,10),(2,3),(3,0); INSERT INTO transfers VALUES (1,2);',
        },
      },
      compare: 'state',
      returns: 'accepted',
      read: [
        { label: 'warehouses', sql: 'SELECT id, units FROM warehouses ORDER BY id' },
        { label: 'transfers', sql: 'SELECT id, amount FROM transfers ORDER BY id' },
      ],
    },
    prompt:
      'Write transferStock(db, amount). Use real SQL to move amount units from warehouse 1 to warehouse 2 as one transaction. Return true after committing, or false after rolling back a SQL failure. The runner supplies a fresh in-memory SQLite database for every check. warehouses has id INTEGER PRIMARY KEY and units INTEGER NOT NULL CHECK(units >= 0); rows start as (1, 10), (2, 3), (3, 0). transfers has id INTEGER PRIMARY KEY, amount INTEGER NOT NULL CHECK(amount > 0), and starts empty. Debit warehouse 1, credit warehouse 2, and insert a transfers row with id 1 and the amount, all inside the transaction. A check may already contain transfer id 1, so that final insert must fail and undo both updates. amount is an integer from 1 to 20; insufficient stock must also roll back. Do not change the schema, warehouse 3, or existing transfer rows. db.run(sql, parameters?) executes SQL and throws on failure; db.query(sql, parameters?) returns rows as arrays of numbers, strings, or null. Bind values with ? placeholders and an array. Return synchronously; do not close the database. Checks independently query all rows after your function returns, rather than trusting your return value.',
    brief: {
      summary:
        'Write transferStock(db, amount). Move units between two warehouses using real SQLite and one transaction. Return true on commit or false after rolling back a SQL failure.',
      rules: [
        'Each check gets a fresh in-memory database. warehouses(id INTEGER PRIMARY KEY, units INTEGER NOT NULL CHECK(units >= 0)) starts with rows (1,10), (2,3), (3,0). transfers(id INTEGER PRIMARY KEY, amount INTEGER NOT NULL CHECK(amount > 0)) starts empty unless the check seeds (1,2).',
        'Inside one transaction: debit amount from warehouse 1, credit amount to warehouse 2, then insert transfer (1, amount). Commit only after all three writes succeed. Roll back on any SQL failure.',
        'db.run(sql, parameters?) executes SQL and throws on failure. db.query(sql, parameters?) returns rows as arrays of numbers, strings, or null. Bind values with ? placeholders and a parameter array.',
        'amount is an integer from 1 to 20. Return synchronously. Do not close the database, change its schema, change warehouse 3, or change existing transfers.',
        'Checks query all stored rows after your return and reject an open transaction. SQL style, parameter binding, and schema preservation also need self-review.',
      ],
      edgeCases: [
        'An excessive debit violates the nonnegative-stock constraint: leave every row unchanged.',
        'An existing transfer id 1 makes the final insert fail after both stock updates. Undo both updates and preserve the existing transfer.',
      ],
    },
    example: {
      input: 'transferStock(db, 4), fresh rows (1,10), (2,3), (3,0)',
      output: 'true; warehouses [[1,6],[2,7],[3,0]]; transfers [[1,4]]',
    },
    note: 'Only this rep loads bundled SQLite WASM in the existing timed worker. Its temporary database never opens the learner progress database. Passing checks establishes the listed behavior; inspect SQL, parameter binding, and transaction boundaries yourself.',
    vocabulary: [
      { term: 'Transaction', meaning: 'A group of database changes that succeeds or is undone together.' },
      { term: 'Rollback', meaning: 'Undo the changes made since the transaction began.' },
      { term: 'Constraint', meaning: 'A database rule that rejects invalid stored values.' },
      { term: 'Parameter binding', meaning: 'Supply values separately from SQL text using placeholders.' },
    ],
    planPrompt: 'Name the three writes, the two possible failures, and what every table should contain after each outcome.',
    starter: `type SqlValue = number | string | null
type Database = {
  run(sql: string, parameters?: SqlValue[]): void
  query(sql: string, parameters?: SqlValue[]): SqlValue[][]
}

function transferStock(db: Database, amount: number): boolean {
  // Write your SQL and transaction handling here.
  return false
}
`,
    hints: [
      'Separate the return value from the stored rows: both must agree with the outcome.',
      'Begin before the first write. A failure in the last write must undo earlier successful writes.',
      'Use BEGIN, then parameterized UPDATE and INSERT statements in try. COMMIT on success; ROLLBACK and return false in catch.',
    ],
    checks: [
      {
        name: 'Ordinary transfer and recorded SQL rows',
        input: [4],
        sql: { seed: 'standard' },
        expected: {
          accepted: true,
          warehouses: [
            [1, 6],
            [2, 7],
            [3, 0],
          ],
          transfers: [[1, 4]],
        },
      },
      {
        name: 'One unit',
        input: [1],
        sql: { seed: 'standard' },
        expected: {
          accepted: true,
          warehouses: [
            [1, 9],
            [2, 4],
            [3, 0],
          ],
          transfers: [[1, 1]],
        },
      },
      {
        name: 'Exact available stock',
        input: [10],
        sql: { seed: 'standard' },
        expected: {
          accepted: true,
          warehouses: [
            [1, 0],
            [2, 13],
            [3, 0],
          ],
          transfers: [[1, 10]],
        },
      },
      {
        name: 'Insufficient stock rolls back',
        input: [11],
        sql: { seed: 'standard' },
        expected: {
          accepted: false,
          warehouses: [
            [1, 10],
            [2, 3],
            [3, 0],
          ],
          transfers: [],
        },
      },
      {
        name: 'Maximum amount rolls back',
        input: [20],
        sql: { seed: 'standard' },
        expected: {
          accepted: false,
          warehouses: [
            [1, 10],
            [2, 3],
            [3, 0],
          ],
          transfers: [],
        },
      },
      {
        name: 'Final insert failure undoes both updates',
        input: [4],
        sql: { seed: 'existing-transfer' },
        expected: {
          accepted: false,
          warehouses: [
            [1, 10],
            [2, 3],
            [3, 0],
          ],
          transfers: [[1, 2]],
        },
      },
      {
        name: 'Final failure at exact stock boundary',
        input: [10],
        sql: { seed: 'existing-transfer' },
        expected: {
          accepted: false,
          warehouses: [
            [1, 10],
            [2, 3],
            [3, 0],
          ],
          transfers: [[1, 2]],
        },
      },
    ],
  },

  {
    id: 'sqlite-customer-totals',
    title: 'Total orders per customer with a JOIN',
    category: 'Backend',
    format: 'backend',
    functionName: 'customerTotals',
    sql: {
      schema:
        'CREATE TABLE customers (id INTEGER PRIMARY KEY, name TEXT NOT NULL); CREATE TABLE orders (id INTEGER PRIMARY KEY, customer_id INTEGER NOT NULL REFERENCES customers(id), cents INTEGER NOT NULL CHECK(cents >= 0));',
      seeds: {
        standard: {
          about: 'Ada (orders 1200, 800), Bo (2000), Cy (none), and Di (150, 50, 300)',
          sql: "INSERT INTO customers VALUES (1,'Ada'),(2,'Bo'),(3,'Cy'),(4,'Di'); INSERT INTO orders VALUES (1,1,1200),(2,2,2000),(3,4,150),(4,1,800),(5,4,50),(6,4,300);",
        },
        'free-order': {
          about: 'Ada with one 0-cent order, and Bo with none',
          sql: "INSERT INTO customers VALUES (1,'Ada'),(2,'Bo'); INSERT INTO orders VALUES (1,1,0);",
        },
        'no-orders': { about: 'Zed and Amy, with no orders', sql: "INSERT INTO customers VALUES (1,'Zed'),(2,'Amy');" },
        empty: { about: 'no customers and no orders', sql: '' },
      },
      compare: 'state',
      returns: 'rows',
      unchanged: true,
    },
    context:
      'A support dashboard lists customers by how much they have spent, so the team can spot their biggest accounts. Customers who have never ordered must still appear when the minimum is zero.',
    prompt:
      'Write customerTotals(db, minimumCents). Use one SQL query to return a row [name, orderCount, totalCents] for every customer whose total order value is at least minimumCents, including customers with no orders, whose count and total are 0. Sort by totalCents from highest to lowest, then by name in ascending order. customers has id INTEGER PRIMARY KEY and name TEXT NOT NULL. orders has id INTEGER PRIMARY KEY, customer_id INTEGER NOT NULL referencing customers, and cents INTEGER NOT NULL CHECK(cents >= 0). Return the rows that db.query gives you, without changing them, and do not change any table. db.query(sql, parameters?) returns rows as arrays; bind minimumCents with a ? placeholder. Each check seeds a fresh in-memory database.',
    brief: {
      summary: 'Write customerTotals(db, minimumCents) and return one [name, orderCount, totalCents] row per qualifying customer.',
      rules: [
        'customers(id INTEGER PRIMARY KEY, name TEXT NOT NULL); orders(id INTEGER PRIMARY KEY, customer_id INTEGER NOT NULL, cents INTEGER NOT NULL CHECK(cents >= 0)).',
        'Include every customer whose total order value is at least minimumCents, including customers with no orders, whose count and total are 0.',
        'Sort by totalCents from highest to lowest, then by name in ascending order.',
        'Use one query through db.query(sql, parameters?), bind minimumCents with a ? placeholder, and return its rows unchanged.',
      ],
      edgeCases: ['Do not change any table. Each check seeds a fresh in-memory database.', 'An order of 0 cents still counts as an order.'],
    },
    example: {
      input: 'customerTotals(db, 600), where Ada has orders of 1200 and 800, Bo one of 2000, Cy none, and Di three totalling 500',
      output: "[['Ada', 2, 2000], ['Bo', 1, 2000]]",
    },
    note: 'minimumCents is an integer from 0 to 1000000. Checks compare your returned rows and confirm the tables are unchanged. They do not establish that you used one query, a JOIN, or parameter binding; review those yourself.',
    vocabulary: [
      { term: 'LEFT JOIN', meaning: 'a join that keeps every row of the first table even when the second has no match' },
      { term: 'Aggregate', meaning: 'a function such as COUNT or SUM that combines many rows into one value' },
      { term: 'HAVING', meaning: 'a filter applied to groups after aggregates are calculated' },
    ],
    planPrompt:
      'Write the result you expect for a customer with no orders, then name the clauses that produce it. Which filter runs before grouping, and which after?',
    starter: `type SqlValue = number | string | null
type Database = {
  run(sql: string, parameters?: SqlValue[]): void
  query(sql: string, parameters?: SqlValue[]): SqlValue[][]
}

function customerTotals(db: Database, minimumCents: number): SqlValue[][] {
  return db.query('SELECT name FROM customers')
}
`,
    hints: [
      'A plain JOIN drops customers who have no orders. Choose the join that keeps them.',
      'Over no matching rows, COUNT(*) still counts the customer’s own row and SUM returns null. Count a column from orders, and turn a null total into 0.',
      'GROUP BY the customer, filter totals with HAVING, and ORDER BY the total descending and then the name.',
    ],
    checks: [
      {
        name: 'Everyone, including a customer with no orders',
        input: [0],
        sql: { seed: 'standard' },
        expected: {
          rows: [
            ['Ada', 2, 2000],
            ['Bo', 1, 2000],
            ['Di', 3, 500],
            ['Cy', 0, 0],
          ],
          unchanged: true,
        },
      },
      {
        name: 'A minimum keeps only bigger accounts',
        input: [600],
        sql: { seed: 'standard' },
        expected: {
          rows: [
            ['Ada', 2, 2000],
            ['Bo', 1, 2000],
          ],
          unchanged: true,
        },
      },
      {
        name: 'The minimum is inclusive',
        input: [500],
        sql: { seed: 'standard' },
        expected: {
          rows: [
            ['Ada', 2, 2000],
            ['Bo', 1, 2000],
            ['Di', 3, 500],
          ],
          unchanged: true,
        },
      },
      { name: 'A minimum above every total', input: [2001], sql: { seed: 'standard' }, expected: { rows: [], unchanged: true } },
      {
        name: 'A free order still counts as an order',
        input: [0],
        sql: { seed: 'free-order' },
        expected: {
          rows: [
            ['Ada', 1, 0],
            ['Bo', 0, 0],
          ],
          unchanged: true,
        },
      },
      {
        name: 'No orders at all, ties sorted by name',
        input: [0],
        sql: { seed: 'no-orders' },
        expected: {
          rows: [
            ['Amy', 0, 0],
            ['Zed', 0, 0],
          ],
          unchanged: true,
        },
      },
      { name: 'No customers', input: [0], sql: { seed: 'empty' }, expected: { rows: [], unchanged: true } },
    ],
  },
  {
    id: 'sqlite-restock-upsert',
    title: 'Restock inventory without duplicate rows',
    category: 'Backend',
    format: 'backend',
    functionName: 'restock',
    sql: {
      schema: 'CREATE TABLE inventory (sku TEXT PRIMARY KEY, units INTEGER NOT NULL CHECK(units >= 0));',
      seeds: { standard: { about: 'inventory (A-1, 5) and (B-2, 0)', sql: "INSERT INTO inventory VALUES ('A-1',5),('B-2',0);" } },
      compare: 'state',
      returns: 'accepted',
      read: [{ label: 'inventory', sql: 'SELECT sku, units FROM inventory ORDER BY sku' }],
    },
    context:
      'A warehouse records deliveries and corrections. A delivery for a new product creates its row; a delivery for a known product adds to it. A batch is all or nothing: if one correction would push stock below zero, none of the batch is applied.',
    prompt:
      'Write restock(db, deliveries). inventory has sku TEXT PRIMARY KEY and units INTEGER NOT NULL CHECK(units >= 0), and starts with (A-1, 5) and (B-2, 0). Inside one transaction, apply each {sku, units} in order: insert a new row for an unknown sku, or add units to the existing row. units may be negative for a correction. Commit and return true when every delivery succeeds. If any statement fails, for example because stock would go below zero, roll back the whole batch and return false. Bind values with ? placeholders; SKUs may contain quotes. db.run(sql, parameters?) executes SQL and throws on failure. Return synchronously and do not close the database.',
    brief: {
      summary: 'Write restock(db, deliveries): insert or add to inventory rows inside one transaction, all or nothing.',
      rules: [
        'inventory(sku TEXT PRIMARY KEY, units INTEGER NOT NULL CHECK(units >= 0)) starts with (A-1, 5) and (B-2, 0).',
        'Inside one transaction, apply each {sku, units} in order: insert a new row for an unknown sku, or add units to the existing row. units may be negative for a correction.',
        'Commit and return true when every delivery succeeds. If any statement fails, roll back the whole batch and return false.',
        'Bind values with ? placeholders; SKUs may contain quotes. db.run(sql, parameters?) throws on failure. Return synchronously and do not close the database.',
      ],
      edgeCases: ['The same sku may appear twice in one batch.', 'An empty batch succeeds and changes nothing.'],
    },
    example: {
      input: "restock(db, [{sku: 'A-1', units: 3}, {sku: 'C-3', units: 4}])",
      output: "true; inventory [['A-1', 8], ['B-2', 0], ['C-3', 4]]",
    },
    note: 'deliveries has 0 to 50 entries; sku is a nonempty string of up to 20 printable ASCII characters; units is an integer from -50 to 50. Checks read every stored row after you return and reject an open transaction. Statement style and parameter binding remain self-reviewed.',
    vocabulary: [
      { term: 'Upsert', meaning: 'insert a row, or update it if a row with the same key already exists' },
      { term: 'Primary key', meaning: 'a column whose value identifies exactly one row' },
      { term: 'All or nothing', meaning: 'either every change in a group is kept or none are' },
    ],
    planPrompt:
      'Predict the stored rows after a batch that adds to A-1 and then corrects B-2 below zero. Which statement fails, and what undoes the first change?',
    starter: `type SqlValue = number | string | null
type Database = {
  run(sql: string, parameters?: SqlValue[]): void
  query(sql: string, parameters?: SqlValue[]): SqlValue[][]
}

function restock(db: Database, deliveries: { sku: string; units: number }[]): boolean {
  // Write your SQL and transaction handling here.
  return false
}
`,
    hints: [
      'Each delivery either changes an existing row or creates a new one, and a failure anywhere must undo the whole batch.',
      'INSERT … ON CONFLICT DO UPDATE looks ideal, but SQLite tests the CHECK constraint on the row you try to insert before it handles the conflict, so a negative correction to an existing product fails.',
      'BEGIN before the loop. For each delivery, UPDATE the row by sku and read SELECT changes(); when no row changed, INSERT a new one. COMMIT after the loop; ROLLBACK and return false in catch.',
    ],
    checks: [
      {
        name: 'Adds to an existing product',
        sql: { seed: 'standard' },
        input: [[{ sku: 'A-1', units: 3 }]],
        expected: {
          accepted: true,
          inventory: [
            ['A-1', 8],
            ['B-2', 0],
          ],
        },
      },
      {
        name: 'Creates a new product',
        sql: { seed: 'standard' },
        input: [[{ sku: 'C-3', units: 4 }]],
        expected: {
          accepted: true,
          inventory: [
            ['A-1', 5],
            ['B-2', 0],
            ['C-3', 4],
          ],
        },
      },
      {
        name: 'The same product twice in one batch',
        sql: { seed: 'standard' },
        input: [
          [
            { sku: 'C-3', units: 1 },
            { sku: 'C-3', units: 2 },
          ],
        ],
        expected: {
          accepted: true,
          inventory: [
            ['A-1', 5],
            ['B-2', 0],
            ['C-3', 3],
          ],
        },
      },
      {
        name: 'An empty batch changes nothing',
        sql: { seed: 'standard' },
        input: [[]],
        expected: {
          accepted: true,
          inventory: [
            ['A-1', 5],
            ['B-2', 0],
          ],
        },
      },
      {
        name: 'A correction down to zero',
        sql: { seed: 'standard' },
        input: [[{ sku: 'A-1', units: -5 }]],
        expected: {
          accepted: true,
          inventory: [
            ['A-1', 0],
            ['B-2', 0],
          ],
        },
      },
      {
        name: 'A failing correction undoes the whole batch',
        sql: { seed: 'standard' },
        input: [
          [
            { sku: 'A-1', units: 2 },
            { sku: 'B-2', units: -1 },
          ],
        ],
        expected: {
          accepted: false,
          inventory: [
            ['A-1', 5],
            ['B-2', 0],
          ],
        },
      },
      {
        name: 'A new product cannot start below zero',
        sql: { seed: 'standard' },
        input: [[{ sku: 'D-4', units: -1 }]],
        expected: {
          accepted: false,
          inventory: [
            ['A-1', 5],
            ['B-2', 0],
          ],
        },
      },
      {
        name: 'A SKU containing a quote',
        sql: { seed: 'standard' },
        input: [[{ sku: "O'NEIL-1", units: 2 }]],
        expected: {
          accepted: true,
          inventory: [
            ['A-1', 5],
            ['B-2', 0],
            ["O'NEIL-1", 2],
          ],
        },
      },
    ],
  },
  {
    id: 'sqlite-spend-report',
    title: 'Report paid spending with a SQL query',
    category: 'Backend',
    format: 'backend',
    functionName: 'spendReport',
    sql: {
      schema:
        "CREATE TABLE customers (id INTEGER PRIMARY KEY, name TEXT NOT NULL); CREATE TABLE orders (id INTEGER PRIMARY KEY, customer_id INTEGER NOT NULL REFERENCES customers(id), cents INTEGER NOT NULL CHECK(cents >= 0), status TEXT NOT NULL CHECK(status IN ('paid', 'cancelled')));",
      seeds: {
        shop: {
          about: "Ana (paid 500 and 250, cancelled 100), Bo (paid 900, cancelled 400), Cy (paid 750), Di (none), and O'Neil (paid 750)",
          sql: "INSERT INTO customers VALUES (1,'Ana'),(2,'Bo'),(3,'Cy'),(4,'Di'),(5,'O''Neil'); INSERT INTO orders VALUES (1,1,500,'paid'),(2,1,250,'paid'),(3,2,900,'paid'),(4,2,400,'cancelled'),(5,3,750,'paid'),(6,1,100,'cancelled'),(7,5,750,'paid');",
        },
        quiet: {
          about: 'Ana (one cancelled order of 300) and Bo (one paid order of 0)',
          sql: "INSERT INTO customers VALUES (1,'Ana'),(2,'Bo'); INSERT INTO orders VALUES (1,2,0,'paid'),(2,1,300,'cancelled');",
        },
        empty: { about: 'no customers and no orders', sql: '' },
      },
      compare: 'state',
      returns: 'report',
      unchanged: true,
    },
    prompt:
      "Write spendReport(db, minimumCents). Use one SQL query to report, for every customer, their name, how many paid orders they have, and the total cents of those paid orders. Count only orders whose status is 'paid'. A customer with no paid orders still appears, with 0 orders and 0 cents. Keep only customers whose paid total is at least minimumCents, and sort by paid total from highest to lowest, then by name in ascending order. Return the rows as arrays [name, paidOrders, paidCents]. The runner supplies a fresh in-memory SQLite database for every check. customers has id INTEGER PRIMARY KEY and name TEXT NOT NULL. orders has id INTEGER PRIMARY KEY, customer_id INTEGER NOT NULL, cents INTEGER NOT NULL CHECK(cents >= 0), and status TEXT that is 'paid' or 'cancelled'. db.query(sql, parameters?) returns rows as arrays; db.run(sql, parameters?) executes SQL. Bind minimumCents with a ? placeholder. The report must not change any row; checks compare every stored row before and after.",
    brief: {
      summary:
        'Write spendReport(db, minimumCents) with one SQL query: each customer’s name, paid order count, and paid total, filtered and sorted. Do not change any row.',
      rules: [
        "customers(id INTEGER PRIMARY KEY, name TEXT NOT NULL) and orders(id INTEGER PRIMARY KEY, customer_id INTEGER NOT NULL, cents INTEGER NOT NULL CHECK(cents >= 0), status TEXT 'paid' or 'cancelled'). Each check gets a fresh in-memory database with its own rows.",
        "Count only orders with status 'paid'. A customer with no paid orders appears with 0 orders and 0 cents.",
        'Keep customers whose paid total is at least minimumCents. Bind minimumCents with a ? placeholder.',
        'Sort by paid total from highest to lowest, then by name in ascending order. Return rows as [name, paidOrders, paidCents].',
        'db.query(sql, parameters?) returns rows as arrays of numbers, strings, or null. Do not change, add, or delete rows; checks compare all stored rows afterwards.',
      ],
      edgeCases: [
        'A customer whose only orders are cancelled, or who has no orders at all',
        'A paid order of 0 cents still counts as a paid order',
        'Customers tied on total, including a name with an apostrophe',
      ],
    },
    example: {
      input: "spendReport(db, 751), customers Ana, Bo, Cy; Bo's paid orders total 900 and Ana's 750",
      output: '[["Bo", 1, 900]]',
    },
    note: 'minimumCents is a whole number from 0 to 100000. Names are ASCII text and may contain apostrophes; sorting by name uses SQLite’s default binary order. Checks run real SQLite in the existing timed worker and never open the learner progress database. They establish the returned rows and unchanged data, not that you used one query or bound the parameter; review those yourself.',
    vocabulary: [
      { term: 'LEFT JOIN', meaning: 'a join that keeps every row of the left table, filling the missing right side with null' },
      { term: 'Aggregate', meaning: 'a SQL function, such as COUNT or SUM, that combines many rows into one value' },
      { term: 'GROUP BY', meaning: 'the SQL clause that makes one result row for each group of rows sharing a value' },
      { term: 'COALESCE', meaning: 'a SQL function that returns its first argument that is not null' },
    ],
    planPrompt:
      'Which customers would an inner join lose? Where must the paid-only condition go so they still appear, and what do COUNT and SUM give for a customer with no matching orders?',
    starter: `type SqlValue = number | string | null
type Database = {
  run(sql: string, parameters?: SqlValue[]): void
  query(sql: string, parameters?: SqlValue[]): SqlValue[][]
}

function spendReport(db: Database, minimumCents: number): SqlValue[][] {
  // Write one SQL query here.
  return []
}
`,
    hints: [
      'Start from customers so every customer can appear, then attach their orders.',
      "A condition on orders in WHERE removes customers whose orders do not match. Put status = 'paid' in the join condition instead.",
      'Group by customer, count matching order ids rather than rows, turn a missing sum into 0, filter the groups with HAVING and a bound value, then ORDER BY the total and the name.',
    ],
    checks: [
      {
        name: 'Every customer when the minimum is zero',
        input: [0],
        sql: { seed: 'shop' },
        expected: {
          report: [
            ['Bo', 1, 900],
            ['Ana', 2, 750],
            ['Cy', 1, 750],
            ["O'Neil", 1, 750],
            ['Di', 0, 0],
          ],
          unchanged: true,
        },
      },
      {
        name: 'Minimum is inclusive and ties sort by name',
        input: [750],
        sql: { seed: 'shop' },
        expected: {
          report: [
            ['Bo', 1, 900],
            ['Ana', 2, 750],
            ['Cy', 1, 750],
            ["O'Neil", 1, 750],
          ],
          unchanged: true,
        },
      },
      { name: 'Just above a tie', input: [751], sql: { seed: 'shop' }, expected: { report: [['Bo', 1, 900]], unchanged: true } },
      { name: 'Nobody reaches a high minimum', input: [901], sql: { seed: 'shop' }, expected: { report: [], unchanged: true } },
      {
        name: 'Cancelled-only and zero-cent customers',
        input: [0],
        sql: { seed: 'quiet' },
        expected: {
          report: [
            ['Ana', 0, 0],
            ['Bo', 1, 0],
          ],
          unchanged: true,
        },
      },
      { name: 'A minimum of one leaves zero totals out', input: [1], sql: { seed: 'quiet' }, expected: { report: [], unchanged: true } },
      { name: 'No customers', input: [0], sql: { seed: 'empty' }, expected: { report: [], unchanged: true } },
    ],
  },
  {
    id: 'project-seat-api',
    title: 'Build a retry-safe seat reservation API',
    category: 'Backend',
    format: 'backend',
    functionName: 'reserve',
    preserveInput: true,
    sql: {
      schema:
        'CREATE TABLE events (id INTEGER PRIMARY KEY, available INTEGER NOT NULL CHECK(available >= 0)); CREATE TABLE bookings (token TEXT PRIMARY KEY, event_id INTEGER NOT NULL REFERENCES events(id), seats INTEGER NOT NULL CHECK(seats > 0));',
      seeds: {
        standard: {
          about: 'Event 1 has 3 seats left, event 2 has none. Token old already booked 2 seats at event 2.',
          sql: "INSERT INTO events VALUES (1,3),(2,0); INSERT INTO bookings VALUES ('old',2,2);",
        },
        ample: { about: 'Event 42 has 10 seats left and no bookings.', sql: 'INSERT INTO events VALUES (42,10);' },
        outage: {
          about: 'Event 7 has 5 seats left. A trigger rejects every booking insert.',
          sql: "INSERT INTO events VALUES (7,5); CREATE TRIGGER offline BEFORE INSERT ON bookings BEGIN SELECT RAISE(ABORT, 'offline'); END;",
        },
        other: { about: 'Event 7 has 5 seats left. No bookings yet.', sql: 'INSERT INTO events VALUES (7,5);' },
      },
      compare: 'state',
      returns: 'response',
      read: [
        { label: 'events', sql: 'SELECT id, available FROM events ORDER BY id' },
        { label: 'bookings', sql: 'SELECT token, event_id, seats FROM bookings ORDER BY token' },
      ],
    },
    context:
      'The box office sometimes loses a successful response. When the client retries, the last seats may already be gone. Customers must still get their original booking.',
    prompt: [reservationSummary, ...reservationRules].join(' '),
    brief: { summary: reservationSummary, rules: reservationRules },
    example: {
      input: 'reserve(db, {token: "a", eventId: 1, seats: 2}) with 3 seats available and no booking for a',
      output:
        '{status: 201, eventId: 1, seats: 2}. Event 1 has 1 seat left. Retrying returns {status: 200, eventId: 1, seats: 2} and leaves 1 seat.',
    },
    note: 'Each check starts with a fresh in-memory database and compares the response and both tables. Review parameter binding and the division of work between files yourself. This simulation does not test simultaneous clients or run an HTTP server.',
    vocabulary: [
      { term: 'Token', meaning: 'a client-supplied identifier that stays the same when it retries a request' },
      { term: 'Idempotency', meaning: 'repeating a request leaves the same stored result as sending it once' },
      { term: 'Rollback', meaning: 'undoing all changes in an unfinished transaction' },
      { term: 'Trigger', meaning: 'a database rule that runs automatically when a write is attempted' },
    ],
    planPrompt:
      'A client retries after taking the last two seats. What should it receive? Which facts must you check in order, and which changes must succeed together?',
    starter: encodeFiles({
      entry: 'handler.ts',
      files: {
        'handler.ts': `import { book } from './store'
import type { Database, Booking, Reply } from './store'

export function reserve(db: Database, request: Booking): Reply {
  // Validate the parsed request before asking the store.
  return book(db, request)
}
`,
        'store.ts': `type SqlValue = number | string | null
export type Database = {
  run(sql: string, parameters?: SqlValue[]): void
  query(sql: string, parameters?: SqlValue[]): SqlValue[][]
}
export type Booking = { token: string; eventId: number; seats: number }
export type Reply = { status: 200 | 201; eventId: number; seats: number }
  | { status: 400 | 404 | 409 | 503 }

// events(id INTEGER PRIMARY KEY, available INTEGER)
// bookings(token TEXT PRIMARY KEY, event_id INTEGER, seats INTEGER)
export function book(db: Database, request: Booking): Reply {
  return { status: 503 }
}
`,
      },
    }),
    hints: [
      'Separate a new sale from a retry. Which one needs seats to be available today?',
      'Look up the token before reading capacity. For a new token, distinguish a missing event from one with too few seats.',
      'Use db.query with ? parameters to read rows. Put the UPDATE and INSERT between BEGIN and COMMIT. If a write throws, ROLLBACK before returning 503.',
    ],
    checks: [
      {
        name: 'A new sale keeps the other event and booking intact',
        input: [{ token: 'a', eventId: 1, seats: 2 }],
        sql: { seed: 'standard' },
        expected: {
          response: { status: 201, eventId: 1, seats: 2 },
          events: [
            [1, 1],
            [2, 0],
          ],
          bookings: [
            ['a', 1, 2],
            ['old', 2, 2],
          ],
        },
      },
      {
        name: 'All remaining seats and an apostrophe in the token',
        input: [{ token: "O'Neil", eventId: 7, seats: 5 }],
        sql: { seed: 'other' },
        expected: { response: { status: 201, eventId: 7, seats: 5 }, events: [[7, 0]], bookings: [["O'Neil", 7, 5]] },
      },
      {
        name: 'Tokens are case sensitive',
        input: [{ token: 'OLD', eventId: 1, seats: 1 }],
        sql: { seed: 'standard' },
        expected: {
          response: { status: 201, eventId: 1, seats: 1 },
          events: [
            [1, 2],
            [2, 0],
          ],
          bookings: [
            ['OLD', 1, 1],
            ['old', 2, 2],
          ],
        },
      },
      {
        name: 'A sold-out retry returns the original booking',
        input: [{ token: 'old', eventId: 2, seats: 2 }],
        sql: { seed: 'standard' },
        expected: { response: { status: 200, eventId: 2, seats: 2 }, ...unchangedSeats },
      },
      ...(
        [
          ['Same token with a different quantity', 'old', 2, 1, 409],
          ['Token conflict before missing event', 'old', 9, 2, 409],
          ['Unknown event', 'new', 9, 1, 404],
          ['One too many seats', 'new', 1, 4, 409],
          ['No seats left', 'new', 2, 1, 409],
          ['Zero before token conflict', 'old', 2, 0, 400],
          ['Negative quantity', 'new', 1, -1, 400],
          ['Fractional quantity', 'new', 1, 1.5, 400],
          ['Over the per-request limit before event lookup', 'new', 9, 7, 400],
          ['Maximum valid quantity reaches capacity check', 'new', 1, 6, 409],
        ] as const
      ).map(([name, token, eventId, seats, status]) => ({
        name,
        input: [{ token, eventId, seats }],
        sql: { seed: 'standard' },
        expected: { response: { status }, ...unchangedSeats },
      })),
      {
        name: 'Six seats and a token with significant spaces',
        input: [{ token: ' a ', eventId: 42, seats: 6 }],
        sql: { seed: 'ample' },
        expected: { response: { status: 201, eventId: 42, seats: 6 }, events: [[42, 4]], bookings: [[' a ', 42, 6]] },
      },
      {
        name: 'Same request succeeds when inserts are available',
        input: [{ token: 'sale', eventId: 7, seats: 2 }],
        sql: { seed: 'other' },
        expected: { response: { status: 201, eventId: 7, seats: 2 }, events: [[7, 3]], bookings: [['sale', 7, 2]] },
      },
      {
        name: 'Rejected insert restores every seat',
        input: [{ token: 'sale', eventId: 7, seats: 2 }],
        sql: { seed: 'outage' },
        expected: { response: { status: 503 }, events: [[7, 5]], bookings: [] },
      },
    ],
  },
]
