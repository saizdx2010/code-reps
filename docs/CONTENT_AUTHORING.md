# Authoring learning content locally

Code Reps is built for people trying to become more independent at coding. A useful rep should teach or test one clear skill, include plain-language vocabulary, and make edge cases visible through checks.

This is an internal authoring guide. Source rights are reserved for now; public contribution and redistribution terms have not been published.

## Add a rep

1. Add a typed `Rep` (type in `src/rep-types.ts`) to a focused content module. The base reps live in `src/core-reps.ts`. A new module is also listed in `src/rep-sources.ts` (catalog order); then run `yarn content:index`, which regenerates the catalog and the lazy loaders in `src/rep-chunks.ts`.
2. Give it a unique ID, concise prompt, example, starter function, plan prompt, progressive hints, and checks for normal and edge cases.
3. Keep a hint from giving away the full answer until the final reveal. Write a self-review guide in the matching `src/review-*.ts` module when the rep belongs to a journey.
4. Give it a difficulty level in `repLevels` in `src/rep-levels.ts` (then `yarn content:index` copies it into the startup catalog): 1 (Beginner) for language basics, control flow, and introductory collection operations; 2 (Intermediate) for typical journeys, frontend and backend reps, techniques, and validation; 3 (Advanced) for recursion, trees, graphs, linked lists with node-identity requirements, dynamic programming with competing subproblems, complex ARIA widgets with coordinated keyboard/focus state, batch validation, harder async or reliability state, projects, and interviews. The level appears in the library, on the trail, and in the practice header. `yarn test` names any rep that still lacks one.
5. Optional journey `practice` reps are extra hint-free applications between independence and recall. They never gate stages or postpone recall; their IDs must be unique, playable, and separate from that journey's evidence reps and recall variants.

   If it is guided, independent, or recall practice, add it to `journeys` in `src/learning.ts`. A recall rep must use a distinct problem; a hinted or early solve cannot count as retained.
6. Run `yarn lint`, `yarn test`, and `yarn build`. Try the rep in the local app and read the prompt as someone new to the terminology.

A debugging rep may add `errorReport`: the error message and stack trace the starter throws for an input named in its `context`, shown as preformatted text in the brief. Keep it truthful: `tests/stack-traces.test.mjs` reruns each starter on the reported input and compares the message, named frames, and cited lines.

Function checks run authored TypeScript in a browser worker. The frontend implementation format instead runs DOM interaction checks in a sandboxed frame. See [Richer exercises](./RICH_EXERCISES.md) for the frame contract and verification limits. Do not import exercise packs from untrusted sources or treat this worker as a secure sandbox. Content review should include accessibility, clarity for English learners, and whether the checks match the prompt.

Every rep should have an authored self-review guide in the matching `src/review-*.ts` module and a reference solution covered by `tests/content.test.mjs`, `tests/ai-era.test.mjs`, or `tests/rich-reps.test.mjs`. Cover each stated boundary, precedence rule, and normalization rule. When the contract prohibits changing inputs, set `preserveInput: true`; the runner compares supplied values after each check and reports mutation separately from incorrect output. This detects changes visible after the function returns, not temporary mutations that are undone.

Output checks do not prove a learner used a particular declaration, type, or approach. Make those requirements explicit self-review points. Keep implementation hints progressive, and leave the full approach comparison in the post-attempt self-review. State the supported character set when string indexing or character iteration could produce different answers.

AI-era content should make verification a learner action: trace a proposed answer, name a boundary case, run checks, and explain any correction. Avoid treating generated code as an authority. Frontend and backend interview reps should explicitly prompt for clarification, planning, implementation, explanation, and review; current interview practice is untimed and uses the same TypeScript function runner as other reps.

For a substantial new format, add one complete playable task and its self-review flow before adding a large catalog. Break it hunts (`format: 'break'`) have no learner code: their starter is an empty tries table, and [Break it](./BREAK_IT.md) describes the suspect, contract, one-bug variants, and checks they need.

## Knowledge lessons and fluency evidence

Author skill articles in `src/knowledge.ts`. Each skill needs stable identity, objectives, prerequisites, a plain-language explanation, a worked example and trace, common mistakes, two interactive checks, relevant exercise IDs, and related skill links. Keep recognition checks separate from independent coding tasks: correctly picking an answer is not evidence of implementation fluency.

Completion questions should request a small, unambiguous token/expression and state the permitted form. The current checker compares trimmed text to the authored expected expression; it is not a semantic code equivalence checker. Use coding reps when multiple implementations should be accepted.

For every new exercise, provide an independent reference solution in the test fixtures and an authored self-review guide. State input limits and mutation rules; include empty, equality, normalization, malformed-input, or conflicting-state checks where the contract requires them. Add recall variants to `src/fluency.ts` with distinct applications rather than changing only example values.

Multi-file capstones use `encodeFiles` with an entry module and named `.ts` files. Use local relative imports; dependencies outside the project are unavailable. Keep frontend checks in the sandboxed frame and backend behavior in the timed worker. Neither environment is a security boundary for arbitrary third-party exercise packs. Avoid treating integration success as proof of module quality. A single-file solution may still mark its function `export` or `export default`, as learners used to modules often do; the compiler drops the keyword so the solution runs as written.

Run `yarn content:check` before publishing an app/content update. Keep exercise IDs stable so saved attempts remain linked. If changing an interactive question's answer or option ordering, add a new question ID or migrate saved answers explicitly. Content version alone does not migrate learner evidence.

## Where content lives: startup versus review modules

The initial JavaScript chunk must stay small, so content is split by when it is needed:

- **Startup (imported synchronously):** `src/catalog-index.ts`, a generated index with each rep's id, title, category, format, a 32-bit fingerprint of the starter code (the text loads with the rep), hint count, brief word count, check count, source module, and level (copied from `src/rep-levels.ts`, which the app no longer loads at startup), plus each lesson's id, title, summary, prerequisites, related lessons, rep links, and question ids with their answer contracts. Paths, journeys (`src/learning.ts`), fluency data, the Trail, planner, and badges read these. Run `yarn content:index` after changing a rep or lesson; `tests/catalog-index.test.mjs` fails when the file is stale and when a startup module imports heavy content.
- **Rep content (loaded when a rep opens):** the brief, example, notes, vocabulary, plan prompt, hints, checks, and the short lesson before a rep, loaded per source module by `src/rep-content.ts` through the generated `src/rep-chunks.ts` loaders. `useRepContent` shows a loading state, and an error state with Retry (then Reload app if Retry cannot recover) that leaves the draft untouched. Lesson bodies (`src/knowledge.ts`) load with the lesson views, and the glossary and quick lessons load on demand.
- **Whole catalog (Node only):** tests, scripts, and the practice worker import `src/rep.ts` (all reps, through `src/rep-sources.ts`) and `src/knowledge.ts` (all lessons). The app never imports them directly.
- **Review (loaded when a rep or lesson opens):** self-review guides, rep depth (including `traceSteps`), and lesson depth. They live in `src/review-*.ts` (one module per content area, for example `src/review-dsa.ts` exports `dsaDepth` and `dsaGuides`) and are aggregated by registry modules that `src/load-review-content.ts` imports dynamically; `useReviewContent` shows a loading state, and an error state with Retry that leaves the draft untouched.

Add depth, trace, guide, and lesson-depth entries to the matching `src/review-*.ts` module, not to the rep module, and never import `src/review-*.ts` or the review registries from startup code; tests and `yarn content:check` may import them directly. `yarn build` fails if the initial chunk exceeds its budget in `scripts/check-bundle.mjs`.

## Depth standard for every rep and lesson

Every rep, including foundations, independent tasks, delayed recall, debugging, and project milestones, must have a task-specific entry in the matching `src/review-*.ts` module (`yarn rep:new` prints a skeleton):

- **Reasoning:** explain why the approach satisfies the contract, using an invariant, state precedence, or validation argument where relevant.
- **Trace:** follow concrete values through a boundary or conflicting case, not just restate the happy-path example.
- **Alternative:** compare a plausible approach, including relevant time, storage, readability, or contract tradeoffs.
- **Counterexample:** name a tempting mistake and an input or observation that exposes it.
- **Transfer:** propose an unfamiliar variation and the decision it requires. Keep it explicitly self-reviewed; original checks do not validate a changed contract.

These reviews appear in the existing post-check comparison reveal. Mark code in the five prose fields and in `traceSteps` notes with backticks, as lessons do: `` `(())` ``, `` `open` ``, `` `count += 1` ``. Each pair renders as inline code; text outside them stays prose, so a lone `(` in a sentence should be marked too. Runs of spaces collapse in the page, so code that depends on them (`'a   b'`) uses non-breaking spaces (`\u00a0`). Do not copy solution reasoning into independent or recall prompts. Scale depth to the skill: a foundational expression needs a clear value trace, not an artificially complicated algorithm.

Every knowledge lesson must also have an entry registered through `src/lesson-depth.ts` with a concrete example, causal reasoning, a prediction/repair/counterexample challenge, and a separately revealed discussion. These challenges are self-review, not automated evidence of coding independence. Existing checked questions retain their identities and answer contracts.

Run `yarn content:check`, `yarn lint`, `yarn test`, and `yarn build`. Coverage validation rejects missing fields and unknown targets; human review must still verify correctness, plain wording, progressive difficulty, and whether an alternative actually teaches a decision. Adding text volume alone does not meet the editorial standard.

## Path application links

`src/curriculum.ts` contains authored path-to-project application links. Each link names an existing project milestone rep and explains how it applies the path's skills. Keep links relevant rather than assigning every path a destination. Roles and recall evidence derive from `src/learning.ts`; do not duplicate journey definitions. `tests/curriculum.test.mjs` checks target validity and evidence distinctions. Project completion is not automatic proof of transfer or mastery. `pathExternalProjects` in the same file ends a trail with a project outside Code Reps, such as the DevOps hero project in `src/browser-projects.ts`; keep its title equal to the project's, and remember that the trail never counts it or marks it done, because its self-review is learner-reported.

## Cost predictions

Every Problem solving rep except `interview-backend` needs an entry in `src/rep-costs.ts`; `tests/cost.test.mjs` fails without one. Learners predict the time and space of their own code before seeing it, so list the approaches they are likely to have written, not only the best one.

- `size` starts with "n is" and defines n. State every assumption the costs depend on: a balanced tree, a window that grows with n, a word length that stays small, or a Map lookup counted as one step.
- Costs are worst case. Space counts everything the code stores, including the returned value and waiting recursive calls, but not the input.
- Give at least two approaches where they exist. Each needs a different time and space pair, or a prediction cannot tell them apart.
- `why` names the line or call that causes the cost, in plain English. Point out hidden scans such as `includes`, `shift`, or copying an array.
- The step table is calculated from the growth (`stepsFor` in `src/cost.ts`), not measured. Never describe it as a benchmark or as an analysis of the learner's code.

## Optional visual step traces

A rep depth entry may add `traceSteps: RepTrace` alongside its required prose `trace`.
Use a non-empty `code` array, an `input` description, and at least two snapshots in
`steps`. Each snapshot has a zero-based `line`, `vars`, a non-empty `note`, and
an optional array, stack (bottom to top), or map `structure`. Array `pointers`
use in-bounds zero-based indices; `dimmed` marks visited or inactive indices.
Keep variable names and values concise so diagram labels remain readable.
Three more structures suit recursion and event traces. A `tree` has a nested `root`
of `{id, value, note?, children?}` nodes with unique ids, an optional `current` id, and
`visited` ids; the optional `note` is a short per-node annotation such as `depth 2`. A
`calls` snapshot lists `frames` bottom to top (`call`, optional `locals`, optional
`returns` on the top frame only); set `event` to `call` for a just-pushed top frame or
`return` for one about to be popped. A `state` snapshot lists labelled `entries`, with
optional `events` and the `eventIndex` being processed, for event-by-event policies. The
viewer marks changed `state` rows by itself. Each structure also has a screen-reader
description, and the viewer tests check these snapshots against the real reference code.
A `table` snapshot uses rectangular, non-empty `cells` rows, with `null` for
not-yet-filled cells. Optional `rowLabels` and `colLabels` must match the dimensions;
`name` labels the table in read descriptions. `current` and `reads` use zero-based
`[row, column]` coordinates. Reads must refer to filled cells and cannot include the
current cell. Show the value after each update and explain its dependencies in the
step note. Single rows wrap at narrow widths; multiple rows scroll together to keep
columns aligned. Border styles and explicit labels distinguish current, read, filled,
and empty cells without relying on colour. Keep new traces to at most ten snapshots.
Run the trace's code against the rep checks and compare its final displayed result
with execution on the traced input in `tests/trace-content.test.mjs`.
Arrays may also draw a `window: [from, to]` bracket (inclusive, in-bounds indices) with
a short `windowLabel`, such as a sliding window or a binary search's remaining range.
A `list` snapshot draws linked nodes in `rows` (each with an optional `label`); every
node has a unique `id`, a `value`, and a `next` id or `null`, so rewired and fresh
nodes draw as arrows. `pointers` name node ids or `null`. A `graph` snapshot places
`nodes` on an authored grid with `at: [column, row]`, lists `edges` as id pairs
(`directed` for one-way edges), and marks `current`, `queued`, and `visited` ids and
`highlight` edges being followed; keep each node in the same place on every step. A
tree may mark `cached` ids for calls answered from a memo. An entry may add one
`alternativeTrace: { title, trace }`, shown under “Compare approaches”, such as a
memoized recursion beside a bottom-up table; it follows the same rules and is also
run against the checks. Learners can switch any trace to predict mode, which hides
each later step's drawing and changed variables until they type a guess and reveal
it. When a table step's `current` cell or a tree step's `current` node moves (and the
previous step drew the same shape), the previous drawing stays up as buttons and the
learner can tap where it changes next (`pickTarget` in `src/trace-predict.ts`), so mark
`current` accurately. Guesses stay in the viewer and are never saved or counted as evidence.

In development, `#/author/<rep-id>` (for example
`http://localhost:5173/#/author/algo-binary-search`) previews a rep's brief, hints,
checks, review, and traces without solving it, and lists the content-check problems
for that rep. It reads no learner data and is left out of production builds.
These authored snapshots appear only in the post-check comparison reveal after
all checks pass. They describe the reference approach, not the learner's live
execution, and must never be copied into independent or recall prompts.

Retired checked questions can keep their old answer contracts in `src/fluency.ts`.
This lets older local data and backups load. Retired answers do not count toward
replacement questions. The frontend derived-list and event-loop follow-up checks
use new IDs after their option wording changed in the October 2026 audit.

The effort estimate on a rep derives from the brief word count plus eight per check, in four bands per level (`effortRange` in `src/rep-guidance.ts`), so a long Beginner brief does not promise the lightest range. It is guidance, not a time limit. A readiness checkpoint also appears, without blocking, on an Intermediate or Advanced track rep when no Beginner rep of that track is finished; each of Frontend and Backend opens with a Beginner bridge rep for this reason.

## Paths

The Trail has one root, Foundations (`typescript`), and these tracks: Problem solving (`algorithms-data-structures`), Pattern Recognition (`pattern-recognition`), Frontend (`frontend`), SQL (`sql`), Backend (`backend`), and DevOps (`devops`). `trackBuildsOn` in `src/curriculum.ts` names the track each one builds on, which places it on the All tracks map as guidance only. A track's introduction lives in `src/path-introductions.ts`, which only the All tracks page loads. Add a rep to the stage it belongs to in `src/path.ts`, which holds each track's title and each stage's title and reps. The track description and each stage's description and recap live in `src/path-text.ts`, keyed by stage title and in the same order (`tests/trail.test.mjs` names a stage without text); the trail draws its structure at startup and shows this text once it loads just after. When adding a stage, add it to both files; avoid listing it in two tracks except the deliberate mixed practice in Pattern Recognition, interview rounds, and project capstones (`pathApplications` in `src/curriculum.ts`). A track stage made only of Foundations reps renders as a link back to Foundations, and a stage made only of SQL reps (Backend's SQLite stage) renders as a link to SQL (`stageHomeTrack`); its stage badge is earned in the owning track, while its reps still count toward the showing track's completion. Retired path ids (`typescript-browser`, `practical-concepts`, `real-world`, `ai-era`, `interviews`) are mapped to current ids by `migratePathId`, which saved learning goals pass through when loaded; `tests/path-structure.test.mjs` checks that no previously placed rep is dropped.

## Advanced algorithm function reps

`src/dsa-advanced-reps.ts` owns the guided prefix-sum, interval, linked-list, heap, subset, and dynamic-programming reps. Their depth and reflection guides live in `src/review-dsa-advanced.ts`. Register its exports alongside the existing DSA exports in `src/rep-sources.ts`, `src/rep-depth.ts`, and `src/learning.ts`. Independent references live in `tests/fixtures/dsa-solutions.mjs`; `tests/dsa-advanced.test.mjs` checks common mistakes and the taught heap repair.

`src/dsa-linked-reps.ts` owns the linked-list journey (plus insertion and removal practice) and the binary search tree journey and practice, with reviews in `src/review-dsa-linked.ts` and mistake checks in `tests/dsa-linked.test.mjs`. Its tree reps use `{value, left, right}` nodes, unlike the `{value, children}` trees elsewhere.

`src/dsa-dp-heap-reps.ts` owns the dynamic-programming and heap journeys (reviews in `src/review-dsa-dp-heap.ts`, mistake checks in `tests/dsa-dp-heap.test.mjs`). `src/string-reps.ts`, `src/debug-reps.ts`, `src/ai-review-reps.ts`, and `src/practical-journey-reps.ts` own the text-building, fresh-debugging, suggested-code, timing-policy, and reliable-request reps; their references are in `tests/fixtures/expansion-solutions.mjs` and their mistake checks in `tests/expansion-reps.test.mjs`.

The linked-list contract requires fresh output nodes. Value comparisons and input-mutation checks cannot establish output identity; fresh allocation remains a learner self-review point. The authoring test checks reference-node identity separately. These guided reps alone do not establish independent or retained fluency.

## Local asynchronous function checks

Set `runtime: 'async-fixture'` for reps that await injected local work. Each check
adds a serializable `fixture` specification (`src/async-fixture.ts`): jobs with exact
IDs, values or error messages, optional `before`/`during` abort, and expected
lifecycle events. The worker creates a fresh fixture per check and appends it to
the cloned input arguments. Functions and AbortSignals are never serialized.
The fixture exposes `fetch(id, signal?)`, a read-only `signal`, and `release()`.
Fetch settlement occurs in a later microtask, with no network or wall-clock wait;
during-abort happens immediately before the first fetch settles. Every subsequent
fetch in that mode also sees the aborted signal. Job lookup compares IDs exactly.

The asynchronous runner awaits learner results, checks original input preservation,
and compares actual lifecycle events with the authored sequence. Starts, resolves,
rejections, aborts, premature releases, and duplicate releases are observable.
This establishes local runtime behavior rather than a calculated event-policy
trace. It does not prove a particular syntax, real network behavior, production
resource cleanup, or browser timer ordering. Keep independent and recall briefs
free of implementation clues; disclose fixture semantics and expected ownership.

The synchronous `runRep` API remains for existing Node callers; async fixture reps
require `runAsyncRep`. The browser worker uses the asynchronous entry point for all
function reps, including Promise-returning solutions to ordinary reps. The existing
five-second limit covers compiling and running the learner's code once the worker
reports that it has loaded; loading gets a separate 30-second allowance so a cold or
busy start is not reported as an endless loop. Stop, edit, or timeout terminates the worker
and suppresses stale replies; termination cannot guarantee learner `finally` runs.
Cooperative AbortSignal cancellation inside a fixture is a separate checked behavior.

## SQLite tasks

`src/sqlite-reps.ts` owns the SQLite reps written in TypeScript: a rolled-back stock transfer, a LEFT JOIN report, a paid spending report, an all-or-nothing restock, and a multi-file reservation API. They retain the backend function format and existing Explain/Review flow. Each declares its database as data in a `sql` block (`SqlTask` in `src/rep-types.ts`): the schema, named seeds, the authored `read` queries that capture stored rows afterwards, the outcome key for the function's return value (`returns`), and `unchanged` when no table may change. Each check names its seed with `sql: { seed }`; its `input` holds only the function's arguments after the database. The generic checker in `src/sqlite-task.ts` seeds a new in-memory database for each check, hands the function a narrow synchronous `run`/`query` interface, rejects an unfinished transaction, reads the stored rows itself, and closes the database even on errors. The worker lazy-loads `src/sqlite-loader.ts` for any rep with a `sql` block (`repNeedsSqlite` in `src/runner.ts`). Node references inject the same SQLite engine using a database factory; ordinary function reps keep their synchronous runner. Reps where the learner writes SQL text use the same block; see [SQL text reps](./RICH_EXERCISES.md#sql-text-reps).

For a multi-file SQLite task, use `encodeFiles` and export the named entry function from the entry module. The compiler resolves its sibling imports before the SQLite checker supplies the database. See `project-seat-api` for an example with two seeds that give the same request different outcomes when one database rejects inserts. Project milestones live in `src/capstones.ts`.

Do not expose progress storage, database files, or server endpoints to this adapter. The tasks check real SQL behavior, including a late constraint failure after successful updates and a CHECK constraint that SQLite applies to an upsert’s inserted row before resolving its conflict, but does not establish disk durability, concurrency safety, SQL style, or learning effectiveness. SQL parameter binding and schema preservation also require authored self-review. See [ADR 0002](./adr/0002-in-memory-sqlite-practice.md).
