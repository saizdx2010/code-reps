export const capstones = [
  {
    id: 'frontend-project',
    title: 'A reliable team directory',
    brief:
      'Combine filtering, request states, safe rendering, and keyboard interaction. Complete each milestone, then integrate those decisions in the browser implementation.',
    milestones: [
      { title: 'Derive visible data', repId: 'frontend-visible-items' },
      { title: 'Define request-state precedence', repId: 'frontend-view-state' },
      { title: 'Build the focused browser feature', repId: 'frontend-directory' },
      { title: 'Integrate the multi-file project', repId: 'project-team-directory' },
    ],
    review: [
      'Try loading, error, empty, ready, and no search matches.',
      'Use only the keyboard to search and retry.',
      'Explain why display labels remain unchanged.',
      'Discuss how an older network response could overwrite newer state.',
    ],
  },
  {
    id: 'backend-project',
    title: 'A predictable ticket API',
    brief:
      'Combine trusted paging input, stable page boundaries, filtering, and predictable response shapes. Finish with the ticket request handler.',
    milestones: [
      { title: 'Validate paging input', repId: 'validate-page-query' },
      { title: 'Repair and test page boundaries', repId: 'debug-page-offset' },
      { title: 'Build the focused request handler', repId: 'backend-ticket-handler' },
      { title: 'Integrate the multi-file project', repId: 'project-ticket-api' },
    ],
    review: [
      'Trace malformed input, empty data, and a page past the end.',
      'Explain why filtering precedes paging.',
      'Distinguish matching total from page length.',
      'Describe what would change with persistent data and concurrent writes.',
    ],
  },
  {
    id: 'reservation-project',
    title: 'A retry-safe seat reservation API',
    brief: 'Build a two-file TypeScript handler backed by SQLite. A lost response must never cost the customer a second booking.',
    milestones: [
      { title: 'Recognize repeated requests', repId: 'idempotent-ledger' },
      { title: 'Roll back a failed write', repId: 'sqlite-stock-transfer' },
      { title: 'Build the reservation API', repId: 'project-seat-api' },
    ],
    review: [
      'Trace a retry after the last seat sells.',
      'Explain what remains in both tables after a rejected insert.',
      'What else would you test with two clients booking at once?',
    ],
  },
] as const
