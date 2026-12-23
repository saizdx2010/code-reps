# Code Reps design language

Code Reps uses bright practice sheets and a green coding desk. The original logo supplies the charcoal green, sage, and lime colors. Source Sans 3 carries interface and reading text; Maple Mono carries code. Both are local assets: Source Sans 3 is bundled in `public/fonts/` under its included SIL Open Font License, so fonts need no runtime external request. This system belongs to the app and uses app-owned React components, native HTML semantics, and CSS; it adds no UI library or hosted service.

## Character

The interface should feel like a welcoming workbook: playful when a learner interacts, calm while they read, write, or code. Its identity comes from the original logo, the contrast between light practice sheets and the dark coding desk, and the same frame, type scale, and control geometry repeated across every page.

Three ideas organize the redesign:

- **A visible route.** Learners always see where they are on a trail and what comes next. Structure is drawn (stages, connected nodes, states), not explained in paragraphs.
- **Work first.** Chrome stays compact so the brief, the editor, and the learner's writing own the screen.
- **Quiet evidence.** Evidence rules stay accurate and available, but live in `InfoNote` disclosures and visual state rather than repeated body text.

Use lime to draw attention to the next useful action, warm yellow for hints, and motion to acknowledge interaction. Keep decoration purposeful. Avoid unrelated gradients, ornamental badges, competing card styles, or constant animation. Every new page should look and behave as part of the same app.

## Information architecture

Main navigation has three areas. Each area's section tabs list only its own pages.

| Area | Sections | Purpose |
| --- | --- | --- |
| Trail | Your trail (`#/home`), All tracks (`#/paths`) | Where you are and what to do next |
| Library | Exercises (`#/practice`), Lessons (`#/knowledge`), Projects (timed interview practice is an opt-in link inside Projects) | Everything, browsable by topic |
| Progress | Skills (`#/progress`, with a Journeys / Skill map switch), Journal | Evidence and records |

Journal is one section with an Attempts / Notebook / Mistakes / Stuck points switch (`JournalTabs`); each view keeps its own route (`#/history`, `#/notebook`, `#/mistakes`, `#/stuck`; the retired `#/sessions` redirects to `#/history`). The skill map (`#/skillmap`), weekly plan (`#/plan`), self-assessment (`#/assessment`), first four weeks (`#/first-weeks`), finished-track pages (`#/finished/<track id>`), timed interview (`#/interview`), and the Request console (`#/request-console`) are not tabs; their routes still work and `sectionView` highlights the page that links to them. Quick lessons (`#/learn`) and Pattern cards (`#/patterns`) belong to Lessons. `ui-navigation.ts` owns sections and the `sectionView` aliases; do not add a fourth main area or a second navigation row inside a page. Old bookmarks must keep resolving.

Foundations (`typescript`) is the shared root track. Every other track builds on it, directly or through another: `trackBuildsOn` in `curriculum.ts` names the exceptions (Backend on SQL, DevOps on Backend). All tracks draws them as one map (`src/track-map.css`), each branch hung from its parent's dot, with the route to the selected track in the accent colour and every track's `TrackMarks` at one scale. The map is guidance only: no track is locked, dimmed, or reordered by it; a stage made only of Foundations reps is shown as covered by Foundations rather than repeated, and Backend's stage of SQL reps is shown as covered by SQL with an Open SQL link. Path IDs, rep lists, badges, and recommendations are unchanged by this presentation.

## Page frame and layout

- Every page uses one frame: `main` is `max-width: var(--page-width)` (1224px) with `var(--page-gutter)` side padding (28px, 22px at ≤900px, 18px at ≤600px). The section tabs use the same frame, so the page title, section tabs, and content share one left edge. Do not set per-page `max-width` on `main`; narrow a reading block inside the page instead (for example, 65ch prose).
- Each page starts with `PageHeader`: an optional eyebrow, exactly one `h1`, one line of description beside the title (under it on a phone, so keep it to about 50 characters), and optional actions on the right (search, `JournalTabs`). The header stays short so the page's work starts near the top: about 200px down on a desktop. A switch in the header (`JournalTabs`, `SkillsSwitch`) is one 40px control on a desktop, so the title holds its place from page to page. There are no hero headings. The section tab already names the area, and the top bar the profile, so an eyebrow never repeats either. A page reached from another page in its section (Practice week, Self-assessment, Your first 4 weeks, and a finished track from Skills, Interview practice from Projects, Quick lessons and Pattern cards from Lessons) has a back link above its title instead (`back` on `PageHeader`: ‹ Skills, ‹ Projects, ‹ Lessons), never a link at the bottom or at the top right.
- A page's own sections are divided by a rule, not boxed in cards; cards hold objects (a note, a project overview, an interview round, a badge). Form fields keep a reading width (720px; number fields 200px) rather than stretching across the frame. The lesson reads on the page beside its index, not inside a card.
- The practice workspace is the one exception: it uses the full window width with its own compact header row.
- Text stays at a reading width, so a wide row uses the rest of the line for something useful: a project's milestones sit beside its description, and a folded project puts its name on the left and what it is on the right. Projects' columns share one edge down the page.
- Two-column pages (Trail) put the primary content on the left and the next action on the right; on narrow screens the next action comes first.

## Type scale

`src/index.css` owns the scale. Use the tokens instead of pixel sizes for headings.

| Token | Size | Use |
| --- | --- | --- |
| `--type-page` | 32px (26px narrow) | The page `h1` in `PageHeader` |
| `--type-reading` | 26px | A lesson's reading title |
| `--type-feature` | 22px | The recommended rep, the selected track, practice panel titles |
| `--type-section` | 20px | Section headings within a page |
| `--type-card` | 17px | Card, row-group, trail-stage, and journey titles |
| `--type-meta` | 12px | Chips, counts, keyboard hints, and compact labels; nothing smaller except badge artwork |

The workspace title is a dense 22px (20px narrow). Body text is 15–16px; secondary text 13–14px. Text disclosures (Filters, Set up your local project, Starting as) are 15px; disclosures that act as group headings use the card or section title; dense workspace disclosures are 14px, lesson-index group labels 13px, and `InfoNote` 13px.

## Tokens and colour

`src/index.css` owns semantic tokens. `src/design.css`, `src/fluency.css`, `src/input.css`, `src/layout.css`, and `src/trail.css` apply them; `src/motion.css` owns the shared interaction treatment.

| Role | Treatment |
| --- | --- |
| Reading background | `#F0F4ED` |
| Practice sheet, menu, dialog | White with a `#C4D1C1` border |
| Text / supporting text | `#293E33` / `#5A6D5F` |
| Reading action | `#303F38` with lime text |
| Coding action | Lime with dark green text |
| Hint / attention | Warm yellow with dark brown text |
| Selected or recommended | Sage `--accent-soft`, or pale lime `--feature` for the single next action |
| Earned badge | Success surface, border, and icon (`--success-soft`, `--success-border`, `--success`); never the next-action lime |
| Success / error | Separate semantic text, border, and surface tokens, paired with explicit copy |
| Controls / panels | 8px / 12px corners |
| Dialogs | `--shadow-dialog` and `--backdrop`, tinted by the scheme's text colour in light mode and black in dark mode; every dialog and drawer closes with the same control at its top right: ✕ Close with an Esc key hint (Search, the glossary, Local profiles) |
| Stacking | `--layer-sticky`, `--layer-steps`, `--layer-drawer`, `--layer-menu`, `--layer-skip`, `--layer-tooltip`, lowest first; local stacking inside a component stays -1, 0, or 1 |
| Standard control height | 40px for fields, selects, and buttons; dense workspace header controls are 36px |

Text keeps at least 4.5:1 contrast in every scheme and mode. Supporting text on a selected (`--accent-soft`) or recommended (`--feature`) surface uses `--feature-muted` rather than `--muted`. Status is never conveyed by colour alone; pair it with a label.

## Components

All components are app-owned. Extend these before writing page-specific markup. Menu indicators, dialogs, and command search use the same presentation; Monaco remains the code editor, with its menus and suggestions themed to the active palette. Native text fields and choices keep browser input semantics. [UI guide](./UI_GUIDE.md#keyboard) describes their keyboard behavior.

| Component | Owner | Use |
| --- | --- | --- |
| `Button`, `Input`, `Select`, `DateInput`, `Tooltip`, `Icon` | `Button.tsx`, `Input.tsx`, `Select.tsx`, `DateInput.tsx`, `Tooltip.tsx`, `Icon.tsx` | All controls. Keep the existing action classes (`primary-button`, `reset-button`, `text-button`, `danger-button`). |
| `Toggle` | `Button.tsx` | An on/off setting (Focus mode, Vim keys, Show Indonesian help): an `aria-pressed` button named by its setting, with an On or Off chip at its end, as Appearance's Dark mode row reads. Never a round checkbox or a label that changes its name |
| `PageHeader` | `Layout.tsx` | Every page title, description, and header actions |
| `InfoNote` | `Layout.tsx` | Secondary explanation, never body paragraphs of caveats. Its label names what it explains (“How evidence works” on Skills, “How these projects count”, “How reviews are spaced”), so two notes never share a label |
| `StatusChip` + `statusTone` | `Layout.tsx`, `ui-status.ts` | Rep and path status: neutral, progress, success, attention |
| `EmptyState` | `Layout.tsx` | Empty lists and no-match results, with one recovery action |
| `ListGroup` / `ListRow` | `Layout.tsx` | Collapsible topic groups and their rows (path badges, assessment skills); exercise rows use `ListRow` beside the topic rail |
| `Trail` | `Trail.tsx`, `trail.css`, `trail-map.ts` | Path stages and nodes on Home and All tracks |
| `JournalTabs` | `Journal.tsx` | The Journal switch |
| Segmented control | `.segmented-control` | Small view switches with a visible selected state |
| `StepIndicator` | `StepIndicator.tsx` | Moving indicator for practice steps (vertical or horizontal) and lesson sections |

## The trail

Home is the learner's trail: the chosen track drawn as stages of connected nodes on the reading background, with the lead rep on a pale lime surface beside it and the rest of today in the same card. The header draws the track as `.track-marks`, one mark per rep grouped by stage. `trail-map.ts` derives node order and state from existing progress without storing anything.

- Node shapes: square for a lesson (placed once, immediately before the first rep that uses it), circle for a rep, flag for a project milestone or an external project (whose stage count reads "Self-review" instead of a number), repeat icon for a recall rep.
- Node states: completed nodes use the dark action fill with a check; the page's one lead rep uses the lime ring and box, with a Next chip (Next · In progress when it is also a draft) or, on a finished rep that is due, Review now; the next new rep carries You are here and `aria-current="step"`, and stays plain when another rep leads; drafts use the accent outline and an In progress chip; recall that is not yet due uses a dashed outline and says when it becomes available. The next node is the lead rep whenever that rep is on the trail and unfinished. Never draw a second lime target on the page.
- Rows are one line: the title, a level chip only when the rep's level differs from its stage's range, and the state at the far edge (wrapping below the title on phones). Not started is announced but not printed; journey evidence appears once a journey has some.
- Stages are native disclosures. One stage starts open: the current stage, or an unfinished first stage when none is current; project stages stay open. A folded stage is a single line (index, title, count); its description and one line of level and what is left show only while open. Completed stages show a check in their index and fold to one finished row: the title, **Completed** with the date the last of its reps was first completed, its rep count in place of the progress count, and its recap clamped to one line. Opened, a finished stage draws its trail line solid in the action colour of its completed markers.
- Returning learners start after the leading language-basics stages, the same reps the practice plan skips.
- Generic “Application” roles are not labelled; Guided, Independent, and Recall are.
- A stage whose reps light a toy's parts (`src/toy-rewards.ts`; today the Backend track's two request stages and the Request console) shows one reward line under its heading, aligned with the nodes, on the selected (`--accent-soft`) surface with `--feature-muted` text: “Request console: 3 of 8 parts lit. 2 reps until requests parse.” and an **Open Request console** text link. It loads after the trail (`src/ToyRewards.tsx`, `src/toy-rewards.css`), shows only while its stage is open, and never locks or dims a node.

## Practice workspace

Practice gives the working surfaces priority: one compact header row (back to the page the rep came from, previous/next with the position and its switcher, title, save status, Tools), with the rep's status, level, role, effort, and category on one quiet line under the brief's title, a step bar across the top of the brief pane, and a resizable 40/60 reading/code split by default. Existing divider preferences remain in effect. The step bar is one design at every width: each step is a marker and a label, joined by links, and an accent underline marks the current step. Markers show a number for steps to come (a dashed ring when the step is optional, an accent ring when Finish is ready), a check once done, and the strong action fill for the current step; a link turns accent once the steps on both sides are done. Status words (needed, optional, to do, ready) stay available to assistive technology and appear beside the labels only when the bar is wide enough. The bar sizes itself as a container: below 500px each marker sits above its label. On narrow screens the bar sits above the selected pane and both panes stay mounted; in focus mode it becomes a slim vertical strip beside the editor with a sage wash on the current step. On phones the header takes two rows (back link, stepper, save status, and Tools, then the title), and checks become a bottom sheet over the editor, resting on a run toolbar fixed to the screen edge.

SQL reps add three pieces, all drawn from existing tokens. The brief has a Tables disclosure (leading chevron, open by default, remembered for the session) listing each table's name, row count, columns with types and keys in the code font, and the first three rows in a mini table that scrolls inside its own box. The editor tab reads `query.sql` and a footer line names SQLite and the rep's contract. A failed SQL check shows Expected and Received tables on the desk's `--surface-2` (stacked on phones) with a pinned row-number column, a wrong cell outlined in `--error` with the expected value beside it, extra and missing rows outlined with a text pill, NULL in muted italics, and one semibold sentence naming the first difference; SQLite's own error replaces the check list with the message, the line, and a caret.

A Break it hunt replaces the editor, checks drawer, and run bar with its own desk in the same dark column (`src/BreakIt.tsx`, styles in `src/break-it.css`, loaded with the first hunt): the suspect under an editor-style `suspect.ts · Read only` bar, wrapped like the editor; **Your move** with a bugs-hidden `StatusChip`; one 40px field per parameter in the code font with a lime **Try it**; a refusal in the warning surface; the catch card on the desk's success surface with a segment per authored bug; and the log, one row per try with the number, the input in the code font, both answers, and a chip. A catch strikes the suspect's answer in the error colour and names it in the chip, so colour is never the only signal. On a narrow desk the answers and the chip drop under the input.

The practice steps share one set of patterns. Sentence starters in Plan and Explain are the same pill chips as Finish's reflection answers (`.choice-chips` owns the shape). Understand, Plan, and Explain end with one footer: a divider, then a secondary **Go to {step}** button with an arrow at the right, as lesson sections end. The brief reads task, example, and task limits first in every format, then supporting material; the lesson before a rep follows them as a disclosure in the Plan brief's style. Finish's requirement chips name their state (Checks passed or Checks not passed yet) and only a met one carries a check; Complete rep is disabled, in a neutral fill, until nothing is missing, with the reason and a Go to link beside it. Tools keeps one order and left-aligned rows at every width: the two settings as `Toggle` rows, related concepts, then Reset rep in the danger style after a divider.

Check results open as a drawer inside the dark coding desk, anchored above the run toolbar and limited to about half the desk (about a third beside a frontend preview); the editor shrinks rather than being covered. Use the desk's semantic surfaces for running, failed, and passed states. The drawer's top row holds the Checks toggle and the practice tools (Custom cases, Trace your code), so results start right under it. The verdict is drawn as one mark per check (`.check-marks` in `src/check-results.css`), always beside the count in words; failed marks are taller as well as red. An open failure reads sentence, values, input, so the answer shows without scrolling. Keep passed cases visible with a status at the right; failed cases reveal one diagnostic at a time. After an edit the drawer turns neutral with an Out of date chip and dimmed outcomes, keeping the open diagnostic readable. The inline frontend preview is padded like the desk's other panels and keeps its state, viewport, Update, and Expand controls in one compact row.

Practice step tabs are direct buttons without tooltips. Active primary navigation uses a quiet sage surface; active lesson steps use the stronger green fill with lime text, and the current practice step takes the accent underline with a filled marker. Do not make every navigation item a primary action. Written work and behavioral checks remain separate evidence.

## Disclosures and icons

Use `Icon.tsx` for decorative control icons. They come from the Code Reps icon pack, drawn for this app from the logo: `src/icon-pack.ts` is the single source for every shape and reaction, for components, native disclosure markers, and the design file. The pack uses a 24px grid with 2px of air, 1.8px rounded strokes, soft 2.5–3px corners, and an 18px display size. Shapes come from the logo's code bracket and code line. The part that matters in an icon (the line in the lesson, the middle code line, the stems of info and alert, the search handle, and the calendar's day dot) is the *rep line*: at most one per icon, drawn at the same weight as the rest (as in the logo) and set apart only by `var(--icon-mark, currentColor)`. In the app the rep line stays `currentColor` unless a surface sets `--icon-mark`; only quiet, neutral controls opt in (the Search trigger and InfoNote summaries use `--accent`, in `icons.css`). Never opt in on filled buttons, where the accent would vanish, or on status messages, where it would contradict the status. Icons inherit the control color and are hidden from assistive technology; keep visible labels and accessible names. Do not substitute Unicode glyphs or separate inline SVG drawings. Preserve the original logo as its own brand asset.

After changing the pack, run `yarn icons` to regenerate `src/icon-pack.css` (reaction keyframes and the `--icon-chevron` / `--icon-check` mask images; `tests/icon-pack.test.mjs` fails when it is stale). Run `yarn design:icons` to redraw the Icon component set, the Icons page (`Icons/Pack`, `Icons/Reactions`), and the previews in `design/code-reps-design-system.figcraft`; it needs `figcraft-cli`. The script keeps each instance's colour and owns only those boards.

Each icon has one reaction: its moving parts play once when the link or button around it is hovered (fine pointers), focused with the keyboard, or pressed. Reactions last 240–560ms, move a few px with transforms only, and stay inside the icon's 24px box. `<Icon play={value} />` plays the reaction on mount and whenever the value changes; result summaries use it. `<Icon still />` never reacts; arrows that already slide in with their row (ListRow, the lesson topic list) are `still`, so the row keeps one hover movement. Reduced motion turns reactions off. The Icons/Reactions board in the design file is a prototype: present it and hover an icon to play it.

- **Arrow:** forward actions and row navigation.
- **Chevron:** every expand/collapse control. Collapsible groups and cards (topic groups, trail stages, journeys, project overviews, path picker, the Plan step brief) use a trailing chevron that points down and rotates 180° when open. Inline text disclosures (Quick vocabulary, Starting as) use the leading native marker. Buttons with `aria-expanded` rotate their chevron the same way; the checks drawer opens upward, so its chevron points up while closed.
- **Plus/minus:** only for adding and subtracting values, such as number steppers. Never for disclosure.
- **Hover tint:** a disclosure's rounded hover tint never touches or runs past a divider. It spans the divider's width with the chevron inset by at least 8px, and keeps 3px of air from the lines above and below (see the plain-disclosure and divided-list rules in `design.css`).
- **One left edge:** list text lines up with the headings above it, and statuses end at the column's right edge. `ListGroup`, `.list-rows`, and trail stages hang past the column by their own padding, so dividers and hover tints stay the same width as each other. A list inside another disclosure or a card keeps its rows inside. A row's arrow takes no room until hover or focus; the status then slides aside for it.
- **Check / close:** success and selection / dismissal and failed checks.
- **Info, book, repeat, flag:** `InfoNote`, lesson nodes, recall nodes, and project nodes.

## Motion

Motion acknowledges interaction and shows where something came from; it never decorates idle screens. Each kind of element has one recognizable interaction, all built from the shared tokens (`--motion-fast` 180ms, `--motion-ease`, `--motion-spring`). Movement stays inside the element's own box, so hovering never shifts neighbours, and nothing animates continuously: the only repeating motion is the next trail node's ring, which plays twice on arrival and stops, plus the loading signals below (the startup logo's breathing and the small pending-status dot), which last only while real work is pending.

| Element | Interaction |
| --- | --- |
| Primary action | Lifts 2px with a soft shadow and a single shine sweep; press compresses to 97%; a ripple marks the press point |
| Icons | Each icon plays its own reaction once when its control is hovered, focused, or pressed (arrow and play nudge forward, close turns a quarter, info tilts, the hint filament lights up); result summaries play theirs when the result arrives |
| Secondary action | Lifts 1px and takes an accent border; no shine |
| Text link | Underline fades in while rising toward the text |
| Back link (`PageHeader` back, practice breadcrumb) | Takes an accent-soft wash and its left chevron nudges 2px back on hover; the breadcrumb's wash is inset so it never meets the divider after it |
| Main navigation tab | Sage wash scales in behind the label |
| Section tab | Underline grows from the centre; the current tab keeps it. Moving to another area, its tabs rise in a short cascade; tabs that stay in the same area keep still |
| Practice steps | Underline glides and resizes to the selected step (`StepIndicator`); markers ease into their new state; a link fills from the left once both neighbouring steps are done; first placement and layout resizes snap |
| Lesson sections, segmented switches, Journal | Selected fill glides between options (`StepIndicator`); first placement and layout resizes snap |
| Step trace | Changing step, the current-line band glides to the new line, pointers and a window bracket slide to their new cells, and graph and tree nodes ease into their new state. Cells, entries, and nodes this step changed settle in with an accent outline, changed variables wash from the accent, and the step note fades from 40%. The step track's current segment fills. First placement and layout resizes snap; with reduced motion every change is immediate |
| Trail node | Marker grows to 114% with an accent ring; title takes the accent; press washes the row |
| Next trail node | Lime ring pulses twice when the trail arrives or the next rep moves, then stays still |
| Next-practice panel | When its rep changes in place (a starting choice or Undo), its words rise in over 320ms and a short confirmation rises beneath it; nothing moves on page arrival |
| Trail stage, topic group, chosen exercise topic, check results | Rows cascade in (30ms apart, capped at 180ms) when the group opens or results arrive |
| List row | Stays in place; the arrow slides into its reserved space; press settles to 99.5% |
| Journal attempt row | The rep name and its trailing chevron take the accent on hover and focus; the review opens as a disclosure |
| Track and starting cards | Lift 2px on hover; settle on press |
| Progress bars | Fill grows from the left when the page arrives (path progress and topic meters); the skill ladder draws its marks in from the left, as the trail does |
| Skill moved up, personal best | In the completion panel, the notice rises in just after the panel, the arrow slides in, and the new state's chip settles in after the old one; the personal-best note rises in last. Static text: reopening the finished rep shows it without replaying the skill map |
| Skill map step | A step made by completing a rep plays once per browser session when its node is on screen: the node scrolls into view, the marker grows to 114% with a lime ring and settles, its icon and chip settle in, and the title takes the accent for a moment; announced in a status line |
| Playable reward | A trail stage's reward line rises in with the stage's description when the stage opens. The completion panel's New part lit line rises in last, after the personal-best note. On the Request console, a part lit since the console was last open this session lights up once (the marker grows into a lime ring and settles, then its check pops in, 60ms apart down the parts); after a send, each reached part's calls land in order (40ms apart, the rest together after eight) and the response rises in. A refused request or a stop note rises in where it appears. Nothing repeats, and reduced motion shows the final state |
| Today plan, practice rhythm | A Today item finished since your last visit pops its check in and grows its mark once, and the done note rises in; nothing replays on reload or a fresh session. The last seven days on Progress pop in left to right |
| Badge earning | A newly earned badge plays once, inside its own box: the tile settles in, the rungs fill from the bottom (Guided, Independent, Retained) as the glow rises, the kept rim draws around the tile, and a tag pops in last. In the notice always; on Progress only for badges earned since the page was last shown this session |
| Milestone notice | Shows the earned badge's art (up to three) before its words. Rises 8px once when a badge is newly earned in this session; sits in the section bar inside the page frame (or in the completion panel) so the page heading does not move; never takes focus; is acknowledged as soon as it is shown, so moving on never repeats it; clears itself after 8 seconds |
| Progress statistics | Rise in a short cascade |
| Track map, track marks | Marks draw in from the first stage on arrival; the selected track's details settle in |
| Status chip | Settles in (scale and fade) when it appears or its status changes; an unchanged status stays still |
| Checkbox and radio | Mark pops in when chosen and fades out over 120ms when cleared; the box presses to 90% |
| Info note | Its icon tilts (the icon reaction); the note takes the accent when open |
| Disclosure | Native content expands and collapses over 420ms; chevron rotates over 180ms; an opening trail stage also rises in its description and level range; with reduced motion it opens and closes at once |
| Number stepper | Presses down |
| Workspace divider | Grip lengthens on hover and focus |
| Logo, appearance symbol | Logo tilts slightly; the light/dark symbol half-turns |
| Dark mode toggle | The page crossfades over 260ms (View Transitions where supported). Colour-scheme radios apply immediately so their checked state never lags |
| Menus, tooltips, dialogs | Menus enter over 240ms and fade out over 140ms (select lists also lift 4px); tooltips 110ms; dialogs 380ms with native close and focus, settling out over 180ms while their backdrop fades |
| Page change | The page arrives over 380ms; returning from practice, the main navigation, section bar, and footer fade in with it instead of snapping |
| Appearing in place | Checked feedback, a refused or failed Break it try, an empty result, the pattern verdict, the cost-prediction verdict, the new Journal entry form, an opened preview and its out-of-date note, a newly planned day, and a track's intro and goal line rise 8px in over 240ms once, when inserted; typing and re-rendering never replay them |
| Controls that appear | A search's clear button, Clear filters, the results link after a run, Close preview, an answer's tag, and the goal button settle in as a status chip does |
| Search results | In the command palette, a result group fades and rises in when it first appears; rows inside it stay still while you type |
| Checked answers | A lesson option marked Answer or Your choice, and a pattern choice marked Best fit, wash into their colours over 240ms in place; the heavier edge is an inset ring, so nothing shifts |
| Check marks | After a run each mark grows from its base over 260ms, 25ms apart in check order, once. Failed cases swap at once, so Next failed check never scrolls to a moving row |
| Out-of-date checks | Run invites a fresh run with one lime ring when an edit puts results out of date, then stays still |
| Completion panel | Rises into the top of the Finish pane once and its check medallion pops in; a finished step's check pops into the step bar |
| Close-out card (stage, track, lesson) | Rises 8px in over 240ms once, when inserted: just after the completion panel, or where the last prediction was checked; its skill chips settle in after it |
| Finished track and first four weeks | The summary facts rise in a short cascade when the page arrives, as Progress statistics do; the Trail card's rows keep the list-row interaction and its meter does not animate |
| Reflection and sentence-starter chips | Hover takes the accent border and accent-soft wash; choosing a reflection chip pops its check in |
| On/off setting (`Toggle`) | Hover takes the accent border and accent-soft wash; its On or Off chip settles in (as a status chip does) when the setting changes |
| Hint question | The inline first-hint question settles in where the hint control was |
| Checks drawer and sheet | Its details fade and rise 6px in over 160ms and fade out before the drawer folds; the drawer's height (which sizes the editor) changes once, never frame by frame. On phones the sheet's contents also rise into place when it opens |
| Restore preview and receipt | The merge preview, an import error, and the post-merge receipt each rise in once where they appear |
| Break it log | A new try slides into the top of the log over 180ms; on a catch the suspect's answer takes a strike, the check icon plays its reaction, and the catch card's meter segment fills once. No shaking or confetti; reduced motion shows the final state |
| Hints and real check feedback | Reveal over 320ms. Results appear as soon as they arrive: no simulated checks, delayed acknowledgements, or artificial progress |
| Closing | Only menus, select lists, dialogs and their backdrops, disclosures, and the checks drawer animate out. Everything else (feedback, forms, previews, notices) leaves at once, so the next state is never delayed |

Practice steps select immediately; new pane content fades from 80% opacity for 120ms without translating, and rapid selections leave focus on the latest pane. Lesson rows, reading sheets, and editable forms stay stable: text fields and code never move on hover, and rows never inherit raised button shadows. Disabled controls stay still.

`StepIndicator` measures the existing active button. `ui-motion.ts` and `useAppMotion.ts` add presentation without owning learner state; groups that cascade their own rows are excluded from the generic disclosure reveal. Animations must never remount editors, replace drafts, block an action, or change cancellation and stale-result handling. Animate children rather than page containers, so loading and page surfaces settle with no running animations.

Honor `prefers-reduced-motion` for CSS and JavaScript motion: hover and press movement, icon rotation, cascades, progress fills, ripples, the dark-mode crossfade, and indicator glides all switch to immediate state changes. Keyboard focus uses a 2px solid green outline with a 2px offset, on controls and fields alike. It stays visible on both white sheets and the dark coding desk, and receives the same cue as hover where one exists. A component that is inset on purpose (the workspace divider grip) may set its own offset.

## Loading language

Learning tools load as a separate local bundle when opened, keeping the initial app within its existing JavaScript budget. `LoadingStates.tsx` owns page-specific pending layouts and renders the same `PageHeader`, including the Journal switch on Notebook; `learning-pages.ts` shares headings with the loaded pages; `loading.css` owns their presentation. Skeleton fields use `--control-height`. Keep the loaded and pending first working surface aligned on desktop and narrow screens.

Every lazy page's pending state uses `RouteLoading` with that page's own frame class, eyebrow or back link, title, and header actions (such as the Journal switch), and a failed page load shows the same `PageHeader` with a Reload action. Pieces of the brief that load just after it (the "About this rep" note and the SQL Tables card) hold their space with still skeletons. Running checks show the pending-status dot beside "Running checks", never a looping progress bar. Place page-loading status within the existing top padding, outside document flow, so its removal does not move the working surface. Skeleton shapes stay still; one small status dot acknowledges real pending work and respects reduced motion. Pending placeholders remain noninteractive and never replace or clear a draft. Never show invented learner records, counts, results, or percentage progress.

## Startup first paint

The startup screen in `index.html` is the selected scheme's background with the logo centred on it. Its scoped critical styles render it before external styles or JavaScript load. The logo fades in after 150ms, so a quick load never flashes it, then breathes slowly (a small scale change with a soft accent halo) until the app replaces the screen; with reduced motion it stays still. Its heading and the "Loading your local progress…" status are visually hidden but announced. Keep `src/loading.css` aligned with this first-paint subset. Verify it with external scripts and styles blocked, as well as delayed progress loading.

## Colour schemes and dark mode

The header Appearance control opens the shared dialog with Sage (original), Ocean, and Plum choices alongside dark mode. Every scheme uses the same semantic surface, text, accent, action, and feature tokens in light and dark variants. Palette definitions live in `index.html` so they also style first paint. Dark mode uses deep surfaces, pale readable text, and the same logo-derived actions; the coding desk stays dark and follows the selected scheme. Appearance is a device-scoped session UI preference, survives refresh, and never enters learner backups.

The logo has Sage, Ocean, and Plum colour variants using the original geometry; the header, loading screen, and favicon follow the selected scheme. Monaco and the coding desk follow the active scheme together and update in place without replacing the model, draft, or view state.

## Checklist for a new or changed page

1. Use `PageHeader` inside the shared frame; one `h1`; no per-page `main` width.
2. Use type tokens for headings and `--control-height` for controls.
3. Put caveats and evidence rules in an `InfoNote`; keep body copy about the task.
4. Group long lists with `ListGroup`/`ListRow`; give empty lists an `EmptyState` with a recovery action.
5. Show status with `StatusChip` and text, not colour alone.
6. Use a trailing rotating chevron for disclosure; never plus/minus.
7. Provide a matching pending layout if the page loads lazily.
8. Give each new interactive element one interaction from the motion table, contained in its own box, with a reduced-motion fallback.
9. Check light and dark, Sage/Ocean/Plum, 1440px and 320–390px widths, keyboard focus, and reduced motion.

## Verification

The browser suite asserts that every page shares the frame (title aligned with section tabs), the 32px page title, and 40px standalone controls, alongside step-indicator alignment, retained writing across animated steps, reduced-motion controls and dialogs, pending-layout alignment, and the editor, navigation, profile, and persistence flows. Use fresh browser contexts and temporary server data; never seed the learner's real database. These checks do not establish visual fidelity, assistive-technology support, other browser engines, disconnected operation, or cross-platform behavior. See the [UI guide](./UI_GUIDE.md) for routes, keyboard behavior, and saved state, and the [accessibility review](./ACCESSIBILITY_REVIEW.md) for manual checks.
