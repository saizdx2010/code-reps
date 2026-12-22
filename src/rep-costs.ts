import type { CostApproach, Growth, RepCost } from './cost.ts'

const way = (name: string, time: Growth, space: Growth, why: string): CostApproach => ({ name, time, space, why })
const cost = (size: string, ...approaches: CostApproach[]): RepCost => ({ size, approaches })

const balanced = 'n is the number of nodes. Assume the tree is balanced, so its height is about log n.'
const chain = 'n is the number of nodes. The tree can be one long chain, so its height can reach n.'
const connections = 'n is the number of nodes plus the number of connections.'
const nested = 'n is the total number of entries. Nesting can get as deep as n.'

export const repCosts: Record<string, RepCost> = {
  'ds-array-operations': cost(
    'n is the length of numbers.',
    way('Copy, push, read the last item', 'n', 'n', 'The copy visits and stores every value. The push and the read are one step each.'),
    way(
      'Return extra directly',
      '1',
      '1',
      'The last item is always `extra`, so nothing needs copying. It skips the practice this rep asks for.',
    ),
  ),
  'ds-set-operations': cost(
    'n is the length of numbers. Treat one Set operation as one step.',
    way('Add everything to a Set', 'n', 'n', 'One `add` per number, and the Set can end up holding every number.'),
    way(
      'Keep an array of distinct values',
      'n2',
      'n',
      'Before each push, `includes` scans the values kept so far. That is a scan inside a loop.',
    ),
  ),
  'ds-map-operations': cost(
    'n is the number of entries. Treat one Map operation as one step.',
    way('Build a Map, then look up', 'n', 'n', 'One `set` per entry, and the Map can end up holding every entry.'),
    way(
      'Scan the entries from the end',
      'n',
      '1',
      'For one query, the last matching entry wins, so a scan needs no storage. With many queries, the Map would pay for itself.',
    ),
  ),
  'sum-positive-numbers': cost(
    'n is the length of the array.',
    way('Loop with a running total', 'n', '1', 'Each number is visited once, and only one total is kept.'),
    way('`filter`, then `reduce`', 'n', 'n', 'Two scans in a row are still O(n), but `filter` stores every positive number first.'),
  ),
  'count-even-numbers': cost(
    'n is the length of the array.',
    way('Loop with a counter', 'n', '1', 'Each number is visited once, and only the count is kept.'),
    way('`filter`, then read `length`', 'n', 'n', 'The scan is the same, but every even number is stored only to be counted.'),
  ),
  'count-above-threshold': cost(
    'n is the length of the array.',
    way('Loop with a counter', 'n', '1', 'One comparison per value, and only the count is kept.'),
    way('`filter`, then read `length`', 'n', 'n', 'If every value is above the limit, the filtered array holds all n of them.'),
  ),
  'count-words': cost(
    'n is the number of characters in the text.',
    way('Scan characters and count word starts', 'n', '1', 'Each character is read once. A count and one flag are all you keep.'),
    way('Split into words, then count', 'n', 'n', 'Splitting also reads each character once, but it stores every word.'),
  ),
  'first-long-word': cost(
    'n is the number of words. Reading a length is one step.',
    way('Stop at the first match', 'n', '1', 'In the worst case no word is long enough, so all n are checked. Nothing is stored.'),
    way('`filter` all, then take the first', 'n', 'n', 'It always reads every word and can store them all, only to use one.'),
  ),
  'count-long-words': cost(
    'n is the number of words. Reading a length is one step.',
    way('Loop with a counter', 'n', '1', 'Each word is checked once, and only the count is kept.'),
    way('`filter`, then read `length`', 'n', 'n', 'The same checks, plus an array that can hold every word.'),
  ),
  'has-duplicate': cost(
    'n is the length of the array. Treat one Set lookup as one step.',
    way('Remember seen numbers in a Set', 'n', 'n', 'One lookup per number. With no duplicate, the Set ends up holding all n.'),
    way('Compare every pair', 'n2', '1', 'Each number is compared with the others. It is slower but stores nothing.'),
    way('Sort a copy, then check neighbors', 'nlog', 'n', 'Sorting costs the most here. The scan afterwards is only O(n).'),
  ),
  'most-frequent-number': cost(
    'n is the length of the array. Treat one Map operation as one step.',
    way('Count with a Map, then choose', 'n', 'n', 'One pass counts and one pass chooses. If all numbers differ, the Map holds n counts.'),
    way('Sort a copy, then count runs', 'nlog', 'n', 'Sorting puts equal numbers together, and it costs more than the scan that follows.'),
    way('Recount with an inner loop', 'n2', '1', 'For each number, a second loop reads the whole array again.'),
  ),
  'first-unique-character': cost(
    'n is the number of characters. Treat every character as possibly different.',
    way(
      'Count with a Map, then scan again',
      'n',
      'n',
      'Two passes in a row add up to 2n steps. Basic Latin text has only about 128 different characters, so you could also argue for O(1) space here.',
    ),
    way(
      'Check `indexOf` against `lastIndexOf`',
      'n2',
      '1',
      'There is one loop in your code, but each call searches the text again. The hidden scan makes it O(n²).',
    ),
  ),
  'first-repeated-number': cost(
    'n is the length of the array. Treat one Set lookup as one step.',
    way('Stop at the first number already in a Set', 'n', 'n', 'With no repeat, every number is visited and stored.'),
    way('Compare with every earlier number', 'n2', '1', 'The inner loop grows with the position: 1 + 2 + … + n is about n²/2.'),
  ),
  'text-run-length': cost(
    'n is the number of characters. Treat adding a character to the result as one step.',
    way(
      'Scan once and remember where the run starts',
      'n',
      'n',
      'Each character is read once. With no repeats, the result is twice as long as the text.',
    ),
    way(
      'Cut each run off the front',
      'n2',
      'n',
      'Cutting the front off copies the rest of the text. With no repeats, that happens n times.',
    ),
  ),
  'text-anagram-groups': cost(
    'n is the number of words. A word has at most 20 letters, so treat work on one word as one step.',
    way('Group by sorted letters in a Map', 'n', 'n', 'Each word makes one key and one Map lookup. Every word is stored in a group.'),
    way(
      'Compare with the first word of every group',
      'n2',
      'n',
      'If no two words match, the nth word is compared with all the groups before it.',
    ),
  ),
  'text-normalized-palindrome': cost(
    'n is the number of characters in the text.',
    way('Move inward from both ends, skipping punctuation', 'n', '1', 'Each character is read once, and only two positions are kept.'),
    way('Clean the text, then compare', 'n', 'n', 'The time is still linear, but the cleaned copy can be as long as the text.'),
  ),
  'text-wrap-column': cost(
    'n is the number of characters in the text. Lines can be short, so there can be about n of them.',
    way('Place each word on the current line', 'n', 'n', 'Each word is placed once, and the lines together hold the text.'),
    way('Cut a line off, then repeat on the rest', 'n2', 'n', 'Every cut copies the text that is left, and there can be about n cuts.'),
  ),
  'ds-stack-operations': cost(
    'n is the length of numbers.',
    way('Copy, push, pop, peek', 'n', 'n', '`push`, `pop`, and the peek are one step each. Only the copy grows with n.'),
    way(
      'Read the last item directly',
      '1',
      '1',
      'The push and pop cancel out, so one read answers it. It skips the practice this rep asks for.',
    ),
  ),
  'ds-queue-operations': cost(
    'n is the length of numbers.',
    way(
      'Copy, push, shift, read the front',
      'n',
      'n',
      'The copy visits every value, and `shift` may move every remaining value one place.',
    ),
    way(
      'Read the answer by position',
      '1',
      '1',
      'After one removal the front is the second item, or `extra` if there was one. It skips the practice this rep asks for.',
    ),
  ),
  'ticket-service-times': cost(
    'n is the number of tickets.',
    way('Carry the desk’s free time forward', 'n', 'n', 'One step per ticket. The space is the returned records, one per ticket.'),
    way(
      'Recalculate from the first ticket each time',
      'n2',
      'n',
      'Ticket n replays all the tickets before it, so the work adds up to about n²/2.',
    ),
  ),
  'parcel-loading-turns': cost(
    'n is the number of carts. A cart holds at most 100 parcels, so treat that as a fixed number.',
    way('Add up each cart’s turns', 'n', '1', 'Each cart adds the smaller of two numbers to one total. No line is simulated.'),
    way('Simulate with a moving front index', 'n', 'n', 'There are at most 100 turns per cart, one step each. The line itself is stored.'),
    way('Simulate with `shift`', 'n2', 'n', '`shift` may move the whole line forward on every turn. That hides a scan inside the loop.'),
  ),
  'valid-parentheses': cost(
    'n is the number of characters in the text.',
    way('Count the open parentheses', 'n', '1', 'Each character changes one number.'),
    way('Push the open parentheses on a stack', 'n', 'n', 'The time is the same, but text made only of `(` puts all n on the stack.'),
  ),
  'balanced-brackets': cost(
    'n is the number of characters in the text.',
    way('Keep open brackets on a stack', 'n', 'n', 'Each bracket is pushed and popped at most once. Deep nesting fills the stack.'),
    way(
      'Remove matching pairs until nothing changes',
      'n2',
      'n',
      'Deep nesting removes one pair per pass, and every pass reads the whole text.',
    ),
  ),
  'remove-adjacent-pairs': cost(
    'n is the number of characters in the text.',
    way('Keep the reduced text on a stack', 'n', 'n', 'Each character is pushed or pops one, once. The stack can hold the whole text.'),
    way(
      'Replace pairs until nothing changes',
      'n2',
      'n',
      'A chain such as `abccba` reveals one pair per pass, and every pass reads the text again.',
    ),
  ),
  'simplify-file-path': cost(
    'n is the number of characters in the path.',
    way('Keep segment names on a stack', 'n', 'n', 'Each segment is pushed and popped at most once, then joined once at the end.'),
    way('Rebuild the path text after each segment', 'n2', 'n', 'There can be about n segments, and each rebuild copies the path so far.'),
  ),
  'algo-sorted-pair': cost(
    'n is the length of numbers.',
    way('Two pointers from both ends', 'n', '1', 'Every step rules out one number, so there are at most n steps.'),
    way('Compare every pair', 'n2', '1', 'It works on unsorted input too, but it ignores the order you were given.'),
    way('Look up the missing half in a Set', 'n', 'n', 'As fast as two pointers, but it stores the numbers it has seen.'),
  ),
  'sorted-offset-squares': cost(
    'n is the number of offsets.',
    way('Fill from the back with two pointers', 'n', 'n', 'Each step places one square. The space is the array you return.'),
    way('Square everything, then sort', 'nlog', 'n', 'Squaring is O(n), but the sort afterwards costs more.'),
  ),
  'reading-run-summary': cost(
    'n is the number of readings. They can all be different.',
    way(
      'Extend the last record or start a new one',
      'n',
      'n',
      'Equal readings are neighbors, so one pass is enough. There can be n records.',
    ),
    way(
      'Filter the readings for each distinct value',
      'n2',
      'n',
      'Each distinct value causes another full scan, and there can be n of them.',
    ),
  ),
  'algo-window-sum': cost(
    'n is the length of numbers. The window k can be large, such as half of n.',
    way('Update a running sum', 'n', '1', 'Moving the window adds one value and removes one, whatever k is.'),
    way('Add up each window again', 'n2', '1', 'About n/2 windows of n/2 values each is n²/4 additions.'),
  ),
  'count-unique-windows': cost(
    'n is the number of labels. The window k can be large, such as half of n.',
    way('Update a Map of counts', 'n', 'n', 'Moving the window changes two counts. The Map holds up to k labels.'),
    way('Build a new Set for each window', 'n2', 'n', 'Each Set reads all k labels again, for about n/2 windows.'),
  ),
  'shortest-run-reaching-target': cost(
    'n is the length of numbers.',
    way(
      'Grow and shrink one run',
      'n',
      '1',
      'Both ends only move forward, so together they take at most 2n steps, even with a loop inside a loop.',
    ),
    way('Try every start', 'n2', '1', 'Each start may have to extend to the end of the array.'),
    way('Search the prefix sums from each start', 'nlog', 'n', 'Each of n starts does one binary search over a stored array of totals.'),
  ),
  'algo-binary-search': cost(
    'n is the length of numbers.',
    way('Halve the range each time', 'log', '1', '1,000 values need about 10 checks, because each one discards half of what is left.'),
    way('Check from left to right', 'n', '1', 'Simple and correct, but the target may be last or missing.'),
  ),
  'first-insertion-point': cost(
    'n is the length of numbers.',
    way('Halve the range each time', 'log', '1', 'Each check of a middle value discards half of the positions, even with duplicates.'),
    way('Scan for the first value that is large enough', 'n', '1', 'If every value is smaller than the target, all n are read.'),
  ),
  'smallest-daily-capacity': cost(
    'n is the number of packages. A weight is at most 1,000, so the total is at most 1,000 × n.',
    way(
      'Binary search the capacity',
      'nlog',
      '1',
      'Testing one capacity reads all n packages. Halving the range needs only about log n tests.',
    ),
    way('Try each capacity in turn', 'n2', '1', 'The number of capacities to try can grow with n, and each test reads all n packages.'),
  ),
  'algo-insertion-sort': cost(
    'n is the length of numbers. The input can be in reverse order.',
    way(
      'Insertion sort on a copy',
      'n2',
      'n',
      'In reverse order, each value moves past every earlier one. On sorted input it is only O(n).',
    ),
    way('Built-in `sort` on a copy', 'nlog', 'n', 'Faster on long input, but it skips the practice this rep asks for.'),
  ),
  'algo-merge-sorted': cost(
    'n is the number of values in both arrays together.',
    way('Take the smaller front value', 'n', 'n', 'Each comparison places one value for good.'),
    way('Join the arrays, then sort', 'nlog', 'n', 'Correct and short, but it pays for sorting values that were already in order.'),
  ),
  'sort-score-records': cost(
    'n is the number of records. Treat comparing two records as one step.',
    way('Built-in `sort` on a copy', 'nlog', 'n', 'One comparison function handles score and name. The space includes the copy.'),
    way('Insert each record in its place', 'n2', 'n', 'Finding the place can mean walking back past every earlier record.'),
  ),
  'kth-smallest-copy': cost(
    'n is the length of numbers. k can be as large as n.',
    way('Sort a copy, then read position k − 1', 'nlog', 'n', 'The sort is the whole cost. Reading one position is a single step.'),
    way('Pick the smallest unused value k times', 'n2', 'n', 'Each pick scans the array, and the used positions have to be remembered.'),
  ),
  'closest-value-gap': cost(
    'n is the length of the array.',
    way('Sort a copy, then compare neighbors', 'nlog', 'n', 'After sorting, only n − 1 gaps need checking.'),
    way('Compare every pair', 'n2', '1', 'It needs no copy, but there are about n²/2 pairs.'),
  ),
  'algo-recursive-sum': cost(
    nested,
    way(
      'Recursion that returns a sum',
      'n',
      'n',
      'Every entry is visited once. Each unfinished call waits on the call stack, so deep nesting uses space.',
    ),
    way('Flatten one level at a time, then add', 'n2', 'n', 'Each round copies the entries again, and deep nesting needs about n rounds.'),
  ),
  'flatten-nested-numbers': cost(
    nested,
    way(
      'Recursion that pushes into one shared array',
      'n',
      'n',
      'Each number is written once. The output and the call stack both use space.',
    ),
    way(
      'Recursion that returns an array to copy up',
      'n2',
      'n',
      'A number nested deeply is copied again at every level above it, so deep nesting repeats the work.',
    ),
  ),
  'count-object-leaves': cost(
    'n is the total number of properties. Nesting can get as deep as n.',
    way('Recursion that returns a count', 'n', 'n', 'Each property is visited once. The space is the calls waiting on the call stack.'),
    way('Flatten one level at a time, then count', 'n2', 'n', 'Each round copies what is left, and deep nesting needs about n rounds.'),
  ),
  'algo-tree-depth': cost(
    chain,
    way('Ask each child once', 'n', 'n', 'Each node is visited once. In a chain, n calls wait at the same time.'),
    way(
      'Call the function twice per child',
      '2n',
      'n',
      'Comparing with one call and saving with another looks harmless, but the work doubles at every level. Save the result in a variable.',
    ),
  ),
  'tree-depth-sum': cost(
    chain,
    way('Recursion with the remaining depth', 'n', 'n', 'Each node is visited at most once. The space is the calls still waiting.'),
    way(
      'Carry a copied path to each node',
      'n2',
      'n2',
      'Copying the path at every node costs 1 + 2 + … + n in a chain, and all of those copies are alive at the bottom.',
    ),
  ),
  'tree-value-depth': cost(
    chain,
    way('Recursion that returns the depth', 'n', 'n', 'The target may be the last node visited. The space is the calls still waiting.'),
    way(
      'Carry a copied path and use its length',
      'n2',
      'n2',
      'In a chain the copies hold 1 + 2 + … + n values. A single number would carry the same information.',
    ),
  ),
  'tree-leaf-count': cost(
    chain,
    way('Recursion that returns a count', 'n', 'n', 'Each node is visited once. The space is the calls still waiting.'),
    way(
      'Return arrays of leaves, then take the length',
      'n2',
      'n',
      'In a deep tree, the same leaves are copied again by every parent above them.',
    ),
  ),
  'tree-value-path': cost(
    chain,
    way('Push and pop one shared path', 'n', 'n', 'Each node is pushed and popped at most once. The path can hold a whole chain.'),
    way('Copy the route at each level', 'n2', 'n', '`[root.value, ...rest]` copies the route again at every level on the way up.'),
  ),
  'algo-graph-reachable': cost(
    connections,
    way('Breadth-first search with a front index', 'n', 'n', 'Each node joins the queue once, and each connection is read once.'),
    way('Breadth-first search with `shift`', 'n2', 'n', '`shift` may move every waiting node forward, once per node.'),
  ),
  'graph-reachable-count': cost(
    connections,
    way('Traverse with a Set of seen nodes', 'n', 'n', 'Marking a node when it is found means no node is explored twice.'),
    way('Keep seen nodes in an array', 'n2', 'n', '`includes` scans the seen nodes again for every connection.'),
  ),
  'graph-incoming-counts': cost(
    connections,
    way('Add to a count for each connection', 'n', 'n', 'One pass over the connections. The space is one count per node.'),
    way('Search every list for each node', 'n2', 'n', 'All the connections are read again for every node.'),
  ),
  'graph-shortest-hops': cost(
    connections,
    way(
      'Breadth-first search with a front index',
      'n',
      'n',
      'The first time a node is found is the shortest way there, so it never needs a second look.',
    ),
    way(
      'Improve distances until nothing changes',
      'n2',
      'n',
      'Every round reads all the connections, and a long route can need about n rounds.',
    ),
  ),
  'graph-connected-groups': cost(
    connections,
    way(
      'Start only from unseen nodes',
      'n',
      'n',
      'There are loops inside loops, but the shared Set means each node is explored once in total.',
    ),
    way('Traverse again from every node', 'n2', 'n', 'Forgetting the seen nodes between starts explores the same group again and again.'),
  ),
  'bst-search-path': cost(
    balanced,
    way('Go left or right at each node', 'log', 'log', 'Each comparison drops one subtree. The returned path has one value per level.'),
    way(
      'Search the whole tree, then follow the path',
      'n',
      'log',
      'Visiting every node ignores the ordering rule. In a chain, both approaches cost O(n).',
    ),
  ),
  'bst-insert-value': cost(
    balanced,
    way(
      'Copy only the nodes on the path',
      'log',
      'log',
      'The subtrees beside the path are reused as they are. In a chain this becomes O(n).',
    ),
    way('Copy the whole tree', 'n', 'n', 'Safe and correct, but it makes a new node for every node that did not change.'),
  ),
  'bst-latest-at-or-before': cost(
    balanced,
    way(
      'Walk one path and keep the best',
      'log',
      '1',
      'One value is kept while moving down a level at a time. In a chain the walk becomes O(n).',
    ),
    way('List every value in order, then scan', 'n', 'n', 'It visits and stores the whole tree to answer one question.'),
  ),
  'bst-range-values': cost(
    `${balanced} The range matches only a few values.`,
    way(
      'Skip subtrees outside the range',
      'log',
      'log',
      'Only the paths to the two edges of the range are walked. Returning k values adds k steps.',
    ),
    way('List every value, then filter', 'n', 'n', 'It visits and stores all n values, however few are in the range.'),
  ),
  'bst-check-order': cost(
    chain,
    way('Pass the allowed range down', 'n', 'n', 'Each node is checked once against two limits. The space is the calls still waiting.'),
    way(
      'Find the smallest and largest of every subtree',
      'n2',
      'n',
      'Each node scans everything below it again. In a chain that is n + (n − 1) + … + 1.',
    ),
  ),
  'bst-nearest-slot': cost(
    balanced,
    way(
      'Walk one path and keep the nearest',
      'log',
      '1',
      'Both possible answers are on the path a search would take. In a chain the walk becomes O(n).',
    ),
    way('List every value, then find the smallest gap', 'n', 'n', 'Correct, but it ignores the order that makes the short walk possible.'),
  ),
  'grid-open-neighbours': cost(
    'n is the number of cells in the grid.',
    way('Check the four cells around the position', '1', '1', 'Four checks and at most four results, whether the grid has 9 cells or 900.'),
    way(
      'Scan the grid for cells beside the position',
      'n',
      '1',
      'Every cell is read to find at most four. The result still has at most four items.',
    ),
  ),
  'grid-count-rooms': cost(
    'n is the number of cells in the grid.',
    way('Explore each unseen room once', 'n', 'n', 'Four loops can appear in the code, but each cell is explored once in total.'),
    way('Explore again from every floor cell', 'n2', 'n', 'In one big room, all n starts explore all n cells.'),
  ),
  'grid-fewest-steps': cost(
    'n is the number of cells in the grid.',
    way('Breadth-first search with a front index', 'n', 'n', 'Each cell joins the queue once, at its shortest distance.'),
    way(
      'Sweep the map until no distance improves',
      'n2',
      'n',
      'Each sweep reads all n cells, and a winding route can need about n sweeps.',
    ),
  ),
  'puzzle-parse-part-one': cost(
    'n is the number of characters in the input. Treat one tray line as a fixed size.',
    way('Split all the lines first', 'n', 'n', 'Every reading is stored before any tray is totaled.'),
    way('Read one line at a time', 'n', '1', 'Only the current tray and the total are kept. The time does not change.'),
  ),
  'puzzle-adapt-part-two': cost(
    'n is the number of characters in the input. Treat one tray line as a fixed size.',
    way('Split all the lines first', 'n', 'n', 'Reading a tray twice, once for its peak and once to count, is still O(n) overall.'),
    way('Read one line at a time', 'n', '1', 'Only the current tray and the count are kept. The time does not change.'),
  ),
  'algo-prefix-sums': cost(
    'n is the length of numbers, and there are about n queries.',
    way('Build prefix sums once', 'n', 'n', 'n steps to build, then one subtraction per query.'),
    way('Add up the range for each query', 'n2', 'n', 'Each of n queries may add up n numbers. The space is the returned answers.'),
  ),
  'algo-merge-intervals': cost(
    'n is the number of intervals.',
    way('Sort by start, then sweep', 'nlog', 'n', 'The sweep is O(n). Sorting is the part that costs more.'),
    way(
      'Insert each interval into a merged list',
      'n2',
      'n',
      'Finding the place and moving later intervals can touch the whole list each time.',
    ),
  ),
  'algo-linked-list-reverse': cost(
    'n is the number of nodes.',
    way('Prepend while walking', 'n', 'n', 'One new node per input node. Only the returned list grows.'),
    way(
      'Walk from the head to each position',
      'n2',
      'n',
      'A list has no index, so reaching the last node takes n steps, the one before it n − 1, and so on.',
    ),
  ),
  'list-insert-sorted': cost(
    'n is the number of nodes.',
    way('Keep a pointer to the last copied node', 'n', 'n', 'Each append is one step because the end of the copy is always known.'),
    way('Walk to the end before each append', 'n2', 'n', 'Every append walks past all the nodes already copied.'),
  ),
  'list-remove-value': cost(
    'n is the number of nodes.',
    way('Copy the kept nodes in one walk', 'n', 'n', 'Each node is read once. If nothing matches, all n are copied.'),
    way('Copy the list again for each match', 'n2', 'n', 'Every match starts a new walk from the head, and there can be about n matches.'),
  ),
  'algo-min-heap': cost(
    'n is the number of operations.',
    way('Array-backed heap', 'nlog', 'n', 'A push or pop moves along one path of the heap, about log n swaps.'),
    way(
      'Sorted array, or a scan for the smallest',
      'n2',
      'n',
      'Either the push has to shift values or the pop has to look at all of them.',
    ),
  ),
  'list-merge-sorted': cost(
    'n is the number of nodes in both lists together.',
    way('Take the smaller front node', 'n', 'n', 'Each comparison copies one node and moves one pointer.'),
    way('Collect the values, sort, then link', 'nlog', 'n', 'It is still O(n) space, but it sorts values that were already in order.'),
  ),
  'list-split-at-first': cost(
    'n is the number of nodes.',
    way('Append to one of two copies', 'n', 'n', 'One walk, with a pointer to the end of each copy.'),
    way('Read each node by position from the head', 'n2', 'n', 'Position i costs i steps to reach, so the total is about n²/2.'),
  ),
  'list-rotate-route': cost(
    'n is the number of stops. k can be as large as n.',
    way(
      'Find the new first stop, then copy once',
      'n',
      'n',
      'One walk for the length, one to the start, one to copy. Three walks are still O(n).',
    ),
    way('Move one stop at a time', 'n2', 'n', 'Each of k moves walks to the end of the list to find the last stop.'),
  ),
  'heap-merge-log-streams': cost(
    'n is the total number of timestamps. The number of streams can grow with n.',
    way(
      'Heap with the front of each stream',
      'nlog',
      'n',
      'Each timestamp costs about log k heap steps for k streams. Joining everything and sorting costs O(n log n) too.',
    ),
    way('Compare the front of every stream each time', 'n2', 'n', 'With about n short streams, each of n steps looks at up to n fronts.'),
  ),
  'heap-rooms-needed': cost(
    'n is the number of meetings. A day has 1,440 minutes, which is a fixed number.',
    way(
      'Sort by start, with a heap of end times',
      'nlog',
      'n',
      'The sort and the heap steps cost about the same. Every meeting may need its own room.',
    ),
    way(
      'Keep the end times in a sorted array',
      'n2',
      'n',
      'Finding a place and shifting later values can touch every room for each meeting.',
    ),
    way(
      'Count the meetings at every minute',
      'n',
      '1',
      'One fixed array of 1,440 counters. It wins here only because the range of times is small and known.',
    ),
  ),
  'heap-kth-largest-stream': cost(
    'n is the number of scores. k can be large, such as half of n.',
    way('Heap of the best k scores', 'nlog', 'n', 'Each score costs about log k steps. The heap and the answers both use space.'),
    way(
      'Sorted array of the best k scores',
      'n2',
      'n',
      'Inserting can shift up to k scores each time. For a small k, that is perfectly fine.',
    ),
  ),
  'algo-subsets': cost(
    'n is the length of numbers. Treat copying or storing one subset as one step or one unit.',
    way(
      'Choose, explore, undo',
      '2n',
      '2n',
      'Each number is either in or out, so there are 2ⁿ subsets. No approach can avoid that, because the answer holds them all. Counting every copied value gives O(n · 2ⁿ).',
    ),
  ),
  'algo-climb-stairs': cost(
    'n is the number of stairs.',
    way('Keep the last two counts', 'n', '1', 'Each stair needs only the two counts before it.'),
    way('Fill a table', 'n', 'n', 'The time is the same, but every count is kept.'),
    way('Recursion without a memo', '2n', 'n', 'Each call makes two more and solves the same stairs again. O(2ⁿ) is an upper bound.'),
  ),
  'algo-coin-change': cost(
    'n is the amount. There are at most 20 coins, so treat the coin list as a fixed size.',
    way('Fill a table of smaller amounts', 'n', 'n', 'Each amount tries each coin once. With c coins, that is O(n × c).'),
    way('Recursion without a memo', '2n', 'n', 'It tries every order of coins, and solves the same remaining amount many times.'),
  ),
  'dp-garage-paths': cost(
    'n is the number of rows plus the number of columns, so a square grid has about n²/4 cells.',
    way('Fill a table of every cell', 'n2', 'n2', 'Each cell adds two neighbors, and the table keeps them all.'),
    way('Keep only one row of counts', 'n2', 'n', 'Every cell is still filled, but only the row above is ever read.'),
    way('Recursion without a memo', '2n', 'n', 'Each cell asks two neighbors, so shared cells are solved again and again.'),
  ),
  'dp-stall-revenue': cost(
    'n is the number of stalls.',
    way('Keep the last two best totals', 'n', '1', 'Each stall reads only the two totals before it.'),
    way('Fill a table of best totals', 'n', 'n', 'The time is the same, but every total is kept.'),
    way('Try every choice of stalls', '2n', 'n', 'Taking or skipping each stall branches in two. The space is the calls still waiting.'),
  ),
  'dp-tag-edits': cost(
    'n is the length of each word. Both words are about the same length.',
    way('Fill a table of prefixes', 'n2', 'n2', 'One cell for every pair of prefixes, and all of them are kept.'),
    way('Keep only two rows', 'n2', 'n', 'Every cell is still filled, but only the row above is read.'),
  ),
  'next-warmer-day': cost(
    'n is the number of days.',
    way('Keep waiting days on a stack', 'n', 'n', 'The inner loop looks expensive, but each day is pushed once and popped at most once.'),
    way(
      'Scan ahead from each day',
      'n2',
      'n',
      'If it never gets warmer, each day reads all the days after it. The space is the returned answers.',
    ),
  ),
  'top-k-frequent-tags': cost(
    'n is the number of tags. They can all be different. Treat comparing two tags as one step.',
    way('Count with a Map, then sort', 'nlog', 'n', 'Counting is O(n). Ordering the tags, with ties in alphabetical order, costs more.'),
    way('Recount each tag with a scan', 'n2', 'n', 'Every distinct tag reads the whole list again.'),
  ),
  'course-order': cost(
    'n is the number of courses plus the number of pairs.',
    way('Heap of the courses that are ready', 'nlog', 'n', 'Each course enters and leaves the heap once, for about log n steps each time.'),
    way(
      'Scan for the smallest ready course',
      'n2',
      'n',
      'Each choice may read every course. With at most 50 courses, this simpler version is a good answer.',
    ),
  ),
  'longest-shared-sequence': cost(
    'n is the length of each string. Both strings are about the same length.',
    way('Fill a table of prefixes', 'n2', 'n2', 'One cell for every pair of prefixes, and all of them are kept.'),
    way('Keep only two rows', 'n2', 'n', 'Every cell is still filled, but only the row above is read.'),
  ),
}
