// Trace tables for the tree, graph, heap, backtracking, greedy, knapsack and
// trie patterns. Each function runs the real algorithm on the example input
// and records one row per meaningful step as it goes.
import type { Trace } from '../trace'
import { kv, list, num, recorder } from './arrays'

const TREE: (number | null)[] = [3, 9, 20, null, null, 15, 7]
const kidsOf = (i: number) => [2 * i + 1, 2 * i + 2].filter((c) => c < TREE.length && TREE[c] !== null)
const treeInput = (): string[] => [
  `Tree in level order (null = no child): ${list(TREE.map((v) => (v === null ? 'null' : v)))}`,
  `Children: ${TREE.flatMap((v, i) => (v === null ? [] : [`${v} -> ${kidsOf(i).map((c) => TREE[c]).join(', ') || 'none'}`])).join('; ')}`,
]

/* ------------------------------------------------------------------ tree bfs */
function treeBfs(): Trace {
  const code = [
    'q = deque([root]); out = []',
    'while q:',
    '    level = []',
    '    for _ in range(len(q)):',
    '        node = q.popleft(); level.append(node.val)',
    '        q.extend(c for c in (node.left, node.right) if c)',
    '    out.append(level)',
  ]
  const q = [0]
  const out: number[][] = []
  const t = recorder({ size: 'len(q)', node: 'node', q: 'q', level: 'level', out: 'out' })
  const qs = () => list(q.map((i) => TREE[i] as number))
  const outs = () => list(out.map((l) => list(l)))
  t.add({ size: '-', node: '-', q: qs(), level: '-', out: outs() }, 'Start with the root in the queue; the queue holds the current level with its children lined up behind it.', 0)
  while (q.length) {
    const size = q.length
    const level: number[] = []
    for (let k = 0; k < size; k++) {
      const i = q.shift() as number
      const v = TREE[i] as number
      level.push(v)
      const kids = kidsOf(i)
      q.push(...kids)
      const lead = k === 0 ? `A new level of ${size} node${size > 1 ? 's' : ''} begins, so process exactly ${size}: pop ${v}` : `Pop ${v}`
      const tail = kids.length ? ` and enqueue its children ${kids.map((c) => TREE[c]).join(', ')}` : ', which has no children'
      t.add({ size: String(size), node: String(v), q: qs(), level: list(level), out: outs() }, `${lead}${tail}.`, kids.length ? 5 : 4)
    }
    out.push(level)
    const done = size > 1 ? `All ${size} nodes of this level are done` : 'The only node of this level is done'
    t.add({ size: String(size), node: '-', q: qs(), level: list(level), out: outs() }, `${done}, so append ${list(level)} to out.`, 6, q.length === 0)
  }
  return {
    pattern: 'tree-bfs',
    title: 'Tree breadth-first search',
    setup: 'Level-order traversal: finish a level before starting the next.',
    input: treeInput(),
    code,
    columns: t.columns,
    rows: t.rows,
    result: `Answer: ${outs()}; every node enters and leaves the queue once, so O(n).`,
  }
}

/* ------------------------------------------------------------------ tree dfs */
function treeDfs(): Trace {
  const code = ['def depth(node):', '    if not node: return 0', '    return 1 + max(depth(node.left), depth(node.right))']
  const stack: number[] = []
  const t = recorder({ stack: 'call stack', node: 'node', l: 'depth(left)', r: 'depth(right)', d: 'depth(node)' })
  t.add({ stack: '[]', node: '-', l: '-', r: '-', d: '-' }, 'DFS goes all the way down one branch before backing up, and the call stack is the "where am I" bookkeeping.', 0)
  const go = (i: number): number => {
    if (i >= TREE.length || TREE[i] === null) return 0
    const v = TREE[i] as number
    stack.push(v)
    t.add({ stack: list(stack), node: String(v), l: '-', r: '-', d: '-' }, `Call depth(${v}); it cannot answer until both children have.`, 2)
    const l = go(2 * i + 1)
    const r = go(2 * i + 2)
    const d = 1 + Math.max(l, r)
    const caller = stack.length > 1 ? `depth(${stack[stack.length - 2]})` : 'the top level'
    const msg = `depth(${v}) = 1 + max(${l}, ${r}) = ${d}, returned to ${caller}`
    t.add(
      { stack: list(stack), node: String(v), l: String(l), r: String(r), d: String(d) },
      kidsOf(i).length ? `Both children have answered, so ${msg}.` : `Both children are empty and return 0, so ${msg}.`,
      2,
      i === 0,
    )
    stack.pop()
    return d
  }
  const depth = go(0)
  return {
    pattern: 'tree-dfs',
    title: 'Tree depth-first search',
    setup: 'Maximum depth: each node asks its children, then answers.',
    input: [...treeInput(), 'The call stack column lists the nodes whose depth() call is still open, outermost first.'],
    code,
    columns: t.columns,
    rows: t.rows,
    result: `Answer: depth ${depth}; each node is visited once, so O(n) time and O(h) stack for a tree of height h.`,
  }
}

/* ------------------------------------------------------------------ graph traversal (grid) */
function gridIslands(): Trace {
  const code = [
    'for r, c in every cell:',
    '    if grid[r][c] == 1:',
    '        islands += 1',
    '        flood(r, c)   # BFS/DFS, mark 1 -> 0',
    'return islands',
  ]
  const G = [
    [1, 1, 0, 0, 0],
    [1, 0, 0, 1, 1],
    [0, 0, 0, 1, 1],
    [1, 0, 0, 0, 0],
  ]
  const R = G.length
  const C = G[0].length
  const marked = G.map((row) => row.map(() => false))
  const gridStr = () => G.map((row, r) => row.map((v, c) => (marked[r][c] ? 'x' : String(v))).join('')).join(' ')
  const cellsStr = (cs: [number, number][]) => (cs.length ? list(cs.map(([r, c]) => `(${r}, ${c})`)) : '[]')
  const t = recorder({ rc: '(r, c)', islands: 'islands', frontier: 'frontier', grid: 'grid' })
  let islands = 0
  t.add({ rc: '-', islands: '0', frontier: '-', grid: gridStr() }, 'Scan every cell; the first unmarked 1 we meet starts a new island.', 0)
  for (let r = 0; r < R; r++)
    for (let c = 0; c < C; c++) {
      if (G[r][c] !== 1 || marked[r][c]) continue
      islands++
      marked[r][c] = true
      const rc = `(${r}, ${c})`
      t.add({ rc, islands: String(islands), frontier: cellsStr([[r, c]]), grid: gridStr() }, `Found unmarked land at ${rc}: island number ${islands}, so flood it and never count it again.`, 2)
      let front: [number, number][] = [[r, c]]
      while (front.length) {
        const nextFront: [number, number][] = []
        for (const [y, x] of front)
          for (const [dy, dx] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
            const ny = y + dy
            const nx = x + dx
            if (ny >= 0 && ny < R && nx >= 0 && nx < C && G[ny][nx] === 1 && !marked[ny][nx]) {
              marked[ny][nx] = true
              nextFront.push([ny, nx])
            }
          }
        const k = nextFront.length
        t.add(
          { rc, islands: String(islands), frontier: cellsStr(nextFront), grid: gridStr() },
          k ? `Spread to the ${k} unmarked land cell${k > 1 ? 's' : ''} touching the frontier and mark ${k > 1 ? 'them' : 'it'}.` : `No unmarked land touches the frontier, so island ${islands} is fully marked.`,
          3,
        )
        front = nextFront
      }
    }
  t.add({ rc: '-', islands: String(islands), frontier: '-', grid: gridStr() }, `The scan is done and no unmarked land is left, so there are ${islands} islands.`, 4, true)
  return {
    pattern: 'graph-traversal',
    title: 'Grid flood fill: count islands',
    setup: '1 is land. Each flood fill marks one whole island so it is counted once.',
    input: [`grid rows, top to bottom: ${G.map((row) => row.join('')).join(' ')}`, 'In the grid column, x is land already marked by a flood fill; cells are written (row, column).'],
    code,
    columns: t.columns,
    rows: t.rows,
    result: `Answer: ${islands} islands; every cell is scanned once and flooded at most once, so O(rows x cols).`,
  }
}

/* ------------------------------------------------------------------ topological sort */
function topoSort(): Trace {
  const code = [
    'indeg = count prerequisites per node',
    'q = [n for n in nodes if indeg[n] == 0]',
    'while q:',
    '    n = q.pop(0); order.append(n)',
    '    for m in graph[n]:',
    '        indeg[m] -= 1',
    '        if indeg[m] == 0: q.append(m)',
    'return order if len(order) == len(nodes) else []  # [] = cycle',
  ]
  const nodes = ['A', 'B', 'C', 'D', 'E', 'F']
  const edges: [string, string][] = [['A', 'C'], ['A', 'D'], ['B', 'D'], ['B', 'E'], ['C', 'F'], ['D', 'F']]
  const indeg: Record<string, number> = Object.fromEntries(nodes.map((n) => [n, 0]))
  for (const [, b] of edges) indeg[b]++
  const q = nodes.filter((n) => indeg[n] === 0)
  const order: string[] = []
  const t = recorder({ n: 'n', m: 'm', indeg: 'indeg', q: 'q', order: 'order' })
  const at = (n: string, m: string) => ({ n, m, indeg: kv(nodes.map((k) => [k, indeg[k]])), q: list(q), order: list(order) })
  t.add(at('-', '-'), `Count each node's prerequisites, then queue the nodes with none (${q.join(', ')}): they are ready.`, 1)
  while (q.length) {
    const n = q.shift() as string
    order.push(n)
    t.add(at(n, '-'), `Take ${n} from the front of the queue: nothing blocks it, so append it to the order.`, 3)
    for (const [a, m] of edges) {
      if (a !== n) continue
      indeg[m]--
      const ready = indeg[m] === 0
      if (ready) q.push(m)
      t.add(at(n, m), `${n} is finished, so ${m} has one fewer prerequisite (${indeg[m]} left)${ready ? ` and is now ready, so queue it` : ''}.`, ready ? 6 : 5)
    }
  }
  const ok = order.length === nodes.length
  t.add(
    at('-', '-'),
    ok ? `All ${nodes.length} nodes are placed, so there was no cycle; leftover nodes would mean a cycle blocks them.` : 'Some nodes were never freed, so a cycle blocks them and the answer is [].',
    7,
    true,
  )
  return {
    pattern: 'topological-sort',
    title: 'Topological sort (Kahn)',
    setup: 'Tasks with prerequisites. Arrows mean "must finish before".',
    input: [`Nodes: ${nodes.join(', ')}`, `Edges: ${edges.map(([a, b]) => `${a} -> ${b}`).join(', ')}`],
    code,
    columns: t.columns,
    rows: t.rows,
    result: ok
      ? `Answer: ${order.join(' -> ')}; each node and edge is handled once, so O(V + E).`
      : 'Answer: [] because of a cycle; each node and edge is handled once, so O(V + E).',
  }
}

/* ------------------------------------------------------------------ dijkstra */
function dijkstra(): Trace {
  const code = [
    'dist = {S: 0}; pq = [(0, S)]',
    'while pq:',
    '    d, u = heappop(pq)',
    '    if d > dist[u]: continue   # stale entry',
    '    for v, w in graph[u]:',
    '        if d + w < dist.get(v, inf):',
    '            dist[v] = d + w; heappush(pq, (d + w, v))',
  ]
  const nodes = ['S', 'A', 'B', 'C', 'T']
  const edges: [string, string, number][] = [['S', 'A', 2], ['S', 'B', 5], ['A', 'B', 1], ['A', 'C', 6], ['B', 'C', 2], ['C', 'T', 1]]
  const dist: Record<string, number> = { S: 0 }
  const via: Record<string, string> = {}
  const done = new Set<string>()
  const pq: [number, string][] = [[0, 'S']]
  const t = recorder({ du: 'd, u', vw: 'v, w', dw: 'd + w', dist: 'dist', pq: 'pq' })
  const at = (du: string, vw: string, dw: string) => ({
    du,
    vw,
    dw,
    dist: kv(nodes.map((n) => [n, num(dist[n] ?? Infinity)])),
    pq: list([...pq].sort((x, y) => x[0] - y[0]).map(([d, n]) => `${n}:${d}`)),
  })
  t.add(at('-', '-', '-'), 'Start at S with distance 0; the queue always hands back the cheapest entry, and edges back to already-popped nodes are skipped because those are final.', 0)
  while (pq.length) {
    pq.sort((x, y) => x[0] - y[0])
    const [d, u] = pq.shift() as [number, string]
    if (d > dist[u]) {
      t.add(at(`${d}, ${u}`, '-', '-'), `Pop ${u} at ${d}, but dist[${u}] is already ${dist[u]}, so this entry is stale and skipped.`, 3)
      continue
    }
    t.add(at(`${d}, ${u}`, '-', '-'), `Pop ${u} at distance ${d}: every other queued entry costs at least as much, so no cheaper route to ${u} exists.`, 2)
    for (const [a, b, w] of edges) {
      const to = a === u ? b : b === u ? a : null
      if (to === null || done.has(to)) continue
      const old = dist[to] ?? Infinity
      if (d + w < old) {
        dist[to] = d + w
        via[to] = u
        pq.push([d + w, to])
        t.add(at(`${d}, ${u}`, `${to}, ${w}`, `${d} + ${w} = ${d + w}`), `${d + w} beats ${num(old)}, so set dist[${to}] = ${d + w} and push ${to}.`, 6)
      } else {
        t.add(at(`${d}, ${u}`, `${to}, ${w}`, `${d} + ${w} = ${d + w}`), `${d + w} is no better than dist[${to}] = ${old}, so skip it.`, 5)
      }
    }
    done.add(u)
  }
  const route: string[] = ['T']
  while (via[route[0]]) route.unshift(via[route[0]])
  t.add(at('-', '-', '-'), `The queue is empty, so every distance is final and the cheapest route to T is ${route.join(' -> ')}.`, 1, true)
  return {
    pattern: 'weighted-shortest-path',
    title: 'Dijkstra',
    setup: 'Cheapest path from S to every node. Weights are non-negative.',
    input: [`Undirected edges with weights: ${edges.map(([a, b, w]) => `${a}-${b} ${w}`).join(', ')}`, 'pq lists node:distance entries, cheapest first.'],
    code,
    columns: t.columns,
    rows: t.rows,
    result: `Answer: ${nodes.map((n) => `${n}=${num(dist[n] ?? Infinity)}`).join(', ')} (route to T: ${route.join(' -> ')}); each heap operation costs O(log V), so O((V + E) log V).`,
  }
}

/* ------------------------------------------------------------------ union-find */
function unionFind(): Trace {
  const code = [
    'parent = list(range(n))',
    'def find(x):',
    '    while parent[x] != x:',
    '        parent[x] = parent[parent[x]]   # path halving',
    '        x = parent[x]',
    '    return x',
    'def union(a, b): parent[find(a)] = find(find(b))',
  ]
  const n = 6
  const unions: [number, number][] = [[0, 1], [2, 3], [1, 3], [4, 5], [3, 5]]
  const parent = Array.from({ length: n }, (_, i) => i)
  const find = (x: number) => {
    while (parent[x] !== x) {
      parent[x] = parent[parent[x]]
      x = parent[x]
    }
    return x
  }
  // Count groups without find(), so the count does not reshape the parent array.
  const rootOf = (x: number) => {
    while (parent[x] !== x) x = parent[x]
    return x
  }
  const groups = () => String(new Set(parent.map((_, i) => rootOf(i))).size)
  const t = recorder({ op: 'union(a, b)', ra: 'find(a)', rb: 'find(b)', parent: 'parent', groups: 'groups' })
  t.add({ op: '-', ra: '-', rb: '-', parent: list(parent), groups: groups() }, 'Everyone starts as their own root: parent[i] = i.', 0)
  for (const [a, b] of unions) {
    const ra = find(a)
    const rb = find(b)
    const merge = ra !== rb
    if (merge) parent[ra] = rb
    t.add(
      { op: `union(${a}, ${b})`, ra: String(ra), rb: String(rb), parent: list(parent), groups: groups() },
      merge ? `The roots are ${ra} and ${rb}, which differ, so point ${ra} at ${rb} and the two groups become one.` : `Both roots are ${ra} already, so there is nothing to merge.`,
      6,
    )
  }
  const before = list(parent)
  const r0 = find(0)
  const r5 = find(n - 1)
  const halved = list(parent) !== before
  t.add(
    { op: `find(0), find(${n - 1})`, ra: String(r0), rb: String(r5), parent: list(parent), groups: groups() },
    `find(0) == find(${n - 1}) == ${r0}, so everyone is connected${halved ? ', and path halving re-pointed nodes on the way so later finds are shorter' : ''}.`,
    3,
    true,
  )
  return {
    pattern: 'union-find',
    title: 'Union-Find',
    setup: 'Six people, merge friend groups, ask who is connected.',
    input: [`People 0..${n - 1}; unions in order: ${unions.map(([a, b]) => `(${a}, ${b})`).join(', ')}`, 'parent[i] is shown for i = 0..5; a root points at itself.'],
    code,
    columns: t.columns,
    rows: t.rows,
    result: `Answer: ${groups()} group${groups() === '1' ? '' : 's'}, and find(0) ${r0 === r5 ? '==' : '!='} find(${n - 1}); with path halving each find is close to constant time (amortised).`,
  }
}

/* ------------------------------------------------------------------ subsets / backtracking */
function subsets(): Trace {
  const code = [
    'def go(i, path):',
    '    if i == len(nums): out.append(path[:]); return',
    '    path.append(nums[i]); go(i + 1, path)   # choose',
    '    path.pop();          go(i + 1, path)   # undo, then skip',
  ]
  const nums = [1, 2, 3]
  const path: number[] = []
  const found: number[][] = []
  const t = recorder({ i: 'i', path: 'path', rec: 'recorded', count: 'len(out)' })
  const go = (i: number) => {
    if (i === nums.length) {
      found.push([...path])
      t.add({ i: String(i), path: list(path), rec: list(path), count: String(found.length) }, `Every element is decided, so record ${list(path)}.`, 1, found.length === 2 ** nums.length)
      return
    }
    path.push(nums[i])
    t.add({ i: String(i), path: list(path), rec: '-', count: String(found.length) }, `Choose ${nums[i]}: add it to the path, then decide index ${i + 1}.`, 2)
    go(i + 1)
    path.pop()
    t.add({ i: String(i), path: list(path), rec: '-', count: String(found.length) }, `Back from that branch: undo ${nums[i]} with pop, then explore skipping it.`, 3)
    go(i + 1)
  }
  go(0)
  return {
    pattern: 'subsets',
    title: 'Backtracking: all subsets',
    setup: 'Choose or skip each of [1, 2, 3]; undo after exploring.',
    code,
    columns: t.columns,
    rows: t.rows,
    result: `Answer: ${found.length} subsets ${found.map((f) => list(f)).join(' ')}; 2 choices for each of ${nums.length} elements gives 2^${nums.length} = ${2 ** nums.length} leaves, and one path list is reused by undoing each move.`,
  }
}

/* ------------------------------------------------------------------ top k */
function topK(): Trace {
  const code = [
    'heap = []',
    'for v in stream:',
    '    heappush(heap, v)',
    '    if len(heap) > k: heappop(heap)   # evict the smallest',
    'return heap',
  ]
  const stream = [5, 1, 9, 3, 7, 2, 8]
  const k = 3
  const heap: number[] = []
  const t = recorder({ v: 'v', heap: 'heap (smallest first)', popped: 'popped' })
  for (const v of stream) {
    heap.push(v)
    heap.sort((x, y) => x - y)
    if (heap.length > k) {
      const ev = heap.shift() as number
      t.add({ v: String(v), heap: list(heap), popped: String(ev) }, `Push ${v}: the heap now has ${k + 1} items, one too many, so pop the smallest (${ev}), which can never be in the top ${k}.`, 3)
    } else {
      t.add({ v: String(v), heap: list(heap), popped: '-' }, `Push ${v}: the heap has ${heap.length} of at most ${k} items, so keep it.`, 2)
    }
  }
  t.add({ v: '-', heap: list(heap), popped: '-' }, `The stream is done, so the heap holds the ${k} largest values.`, 4, true)
  return {
    pattern: 'top-k-elements',
    title: 'Top K with a min-heap',
    setup: `Keep the ${k} largest numbers from a stream.`,
    input: [`stream = ${list(stream)}, k = ${k}`],
    code,
    columns: t.columns,
    rows: t.rows,
    result: `Answer: ${list(heap)}; memory stays O(k) and each item costs O(log k), so O(n log k) instead of a full sort.`,
  }
}

/* ------------------------------------------------------------------ two heaps */
function twoHeaps(): Trace {
  const code = [
    'lo = max-heap (smaller half), hi = min-heap (larger half)',
    'push into lo, move lo.top to hi',
    'if len(hi) > len(lo): move hi.top back to lo',
    'median = lo.top if odd else (lo.top + hi.top) / 2',
  ]
  const stream = [5, 15, 1, 3]
  // Both are kept sorted ascending: lo's top (its max) is last, hi's top (its min) is first.
  const lo: number[] = []
  const hi: number[] = []
  const asc = (xs: number[]) => xs.sort((x, y) => x - y)
  const medians: number[] = []
  const t = recorder({ v: 'v', lo: 'lo', hi: 'hi', median: 'median' })
  t.add({ v: '-', lo: '[]', hi: '[]', median: '-' }, 'Keep the smaller half in a max-heap and the larger half in a min-heap; their tops are the middle values.', 0)
  for (const v of stream) {
    lo.push(v)
    asc(lo)
    const top = lo.pop() as number
    hi.push(top)
    asc(hi)
    t.add({ v: String(v), lo: list(lo), hi: list(hi), median: '-' }, `Push ${v} into lo, then move lo's top (${top}) to hi so every value in lo stays <= every value in hi.`, 1)
    let moved: number | null = null
    if (hi.length > lo.length) {
      moved = hi.shift() as number
      lo.push(moved)
      asc(lo)
    }
    const odd = lo.length > hi.length
    const med = odd ? lo[lo.length - 1] : (lo[lo.length - 1] + hi[0]) / 2
    medians.push(med)
    const how = odd ? `lo has one more item, so the median is its top, ${med}` : `the halves are equal in size, so the median is (${lo[lo.length - 1]} + ${hi[0]}) / 2 = ${med}`
    t.add(
      { v: String(v), lo: list(lo), hi: list(hi), median: String(med) },
      moved !== null ? `hi had more items than lo, so move its top (${moved}) back to lo; now ${how}.` : `No rebalance is needed: ${how}.`,
      moved !== null ? 2 : 3,
      v === stream[stream.length - 1],
    )
  }
  return {
    pattern: 'two-heaps',
    title: 'Two heaps: running median',
    setup: 'Stream 5, 15, 1, 3. Median after each number.',
    input: ['Both heaps are shown smallest to largest: the top of lo (its max) is last, the top of hi (its min) is first.'],
    code,
    columns: t.columns,
    rows: t.rows,
    result: `Answer: medians ${medians.join(', ')}; each insert costs O(log n) and reading the median is O(1).`,
  }
}

/* ------------------------------------------------------------------ k-way merge */
function kWayMerge(): Trace {
  const code = [
    'heap = [(lst[0], i, 0) for i, lst in enumerate(lists)]',
    'heapify(heap)',
    'while heap:',
    '    v, i, j = heappop(heap); out.append(v)',
    '    if j + 1 < len(lists[i]): heappush(heap, (lists[i][j+1], i, j+1))',
  ]
  const lists = [[1, 4, 7], [2, 5, 8], [3, 6, 9]]
  const heap: [number, number, number][] = lists.map((l, i) => [l[0], i, 0])
  const merged: number[] = []
  const heapStr = () => list([...heap].sort((x, y) => x[0] - y[0] || x[1] - y[1]).map(([v, i]) => `${v} (L${i + 1})`))
  const t = recorder({ pop: 'v (list)', heap: 'heap', out: 'out' })
  t.add({ pop: '-', heap: heapStr(), out: '[]' }, 'The heap holds only the current head of each list, and the smallest of those is the next value overall.', 1)
  const total = lists.reduce((s, l) => s + l.length, 0)
  while (heap.length) {
    heap.sort((x, y) => x[0] - y[0] || x[1] - y[1])
    const [v, i, j] = heap.shift() as [number, number, number]
    merged.push(v)
    const more = j + 1 < lists[i].length
    if (more) heap.push([lists[i][j + 1], i, j + 1])
    t.add(
      { pop: `${v} (L${i + 1})`, heap: heapStr(), out: list(merged) },
      more ? `Pop ${v} from list ${i + 1}, the smallest head, and push that list's next value ${lists[i][j + 1]}.` : `Pop ${v} from list ${i + 1}; that list is used up, so nothing is pushed.`,
      more ? 4 : 3,
      merged.length === total,
    )
  }
  return {
    pattern: 'k-way-merge',
    title: 'K-way merge',
    setup: 'Merge three sorted lists with a min-heap holding one head per list.',
    input: [lists.map((l, i) => `list ${i + 1} (L${i + 1}) = ${list(l)}`).join(', '), 'Heap entries are written value (list).'],
    code,
    columns: t.columns,
    rows: t.rows,
    result: `Answer: ${list(merged)}; the heap never holds more than k = ${lists.length} items, so each of the N values costs O(log k): O(N log k).`,
  }
}

/* ------------------------------------------------------------------ greedy */
function greedy(): Trace {
  const code = [
    'reach = 0',
    'for i, jump in enumerate(nums):',
    '    if i > reach: return False   # stranded',
    '    reach = max(reach, i + jump)',
    'return True',
  ]
  const nums = [2, 3, 1, 1, 4]
  const last = nums.length - 1
  const t = recorder({ i: 'i', jump: 'jump', ij: 'i + jump', reach: 'reach' })
  let reach = 0
  let ok = false
  t.add({ i: '-', jump: '-', ij: '-', reach: '0' }, 'Track only one number, the furthest index reachable so far: no backtracking and no table.', 0)
  for (let i = 0; i < nums.length; i++) {
    if (i > reach) {
      t.add({ i: String(i), jump: String(nums[i]), ij: '-', reach: String(reach) }, `Index ${i} is past reach ${reach}, so it is stranded and the answer is False.`, 2, true)
      break
    }
    const prev = reach
    reach = Math.max(reach, i + nums[i])
    ok = reach >= last
    t.add(
      { i: String(i), jump: String(nums[i]), ij: String(i + nums[i]), reach: String(reach) },
      `At index ${i} you can jump ${nums[i]}, so reach = max(${prev}, ${i} + ${nums[i]}) = ${reach}${ok ? `, which covers the last index ${last}: reachable` : ''}.`,
      3,
      ok,
    )
    if (ok) break
  }
  return {
    pattern: 'greedy',
    title: 'Greedy: jump game',
    setup: 'Each value is the max jump length. Can you reach the last index?',
    input: [`nums = ${list(nums)}`],
    code,
    columns: t.columns,
    rows: t.rows,
    result: `Answer: ${ok ? 'True' : 'False'}; one pass, O(n), because keeping the furthest reach is always safe.`,
  }
}

/* ------------------------------------------------------------------ knapsack */
function knapsack(): Trace {
  const code = [
    'dp = [[0] * (cap + 1) for _ in range(n + 1)]',
    'for i, (w, v) in enumerate(items, 1):',
    '    for c in range(cap + 1):',
    '        dp[i][c] = dp[i-1][c]                  # skip it',
    '        if c >= w: dp[i][c] = max(dp[i][c], dp[i-1][c-w] + v)   # take it',
  ]
  const items: [number, number][] = [[1, 1], [3, 4], [4, 5], [5, 7]]
  const cap = 7
  const dp = Array.from({ length: items.length + 1 }, () => Array<number>(cap + 1).fill(0))
  const t = recorder({ i: 'i', wv: '(w, v)', take: 'take wins at c', row: `dp[i] (c = 0..${cap})` })
  t.add({ i: '0', wv: '-', take: '-', row: list(dp[0]) }, 'Row 0 has no items, so the value is 0 at every capacity; each new row decides one more item.', 0)
  for (let i = 1; i <= items.length; i++) {
    const [w, v] = items[i - 1]
    const wins: number[] = []
    for (let c = 0; c <= cap; c++) {
      dp[i][c] = dp[i - 1][c]
      if (c >= w && dp[i - 1][c - w] + v > dp[i][c]) {
        dp[i][c] = dp[i - 1][c - w] + v
        wins.push(c)
      }
    }
    t.add(
      { i: String(i), wv: `(${w}, ${v})`, take: wins.length ? list(wins) : '-', row: list(dp[i]) },
      `Item ${i} (weight ${w}, value ${v}): each cell is max(skip = the cell above, take = ${v} + the cell ${w} column${w > 1 ? 's' : ''} back above), and take wins ${wins.length ? `at c = ${wins.join(', ')}` : 'nowhere'}.`,
      4,
      i === items.length,
    )
  }
  const best = dp[items.length][cap]
  const taken: number[] = []
  for (let i = items.length, c = cap; i > 0; i--)
    if (dp[i][c] !== dp[i - 1][c]) {
      taken.unshift(i)
      c -= items[i - 1][0]
    }
  return {
    pattern: 'knapsack-dp',
    title: '0/1 knapsack',
    setup: `Capacity ${cap}. Items (weight, value): ${items.map(([w, v]) => `(${w},${v})`).join(' ')}.`,
    input: [`dp[i][c] = best value using the first i items with capacity c; each row lists c = 0..${cap}.`],
    code,
    columns: t.columns,
    rows: t.rows,
    result: `Answer: ${best} (take items ${taken.join(' and ')}), read from the bottom-right of the full table ${dp.map((r) => list(r)).join(' / ')}; O(n x cap), and looping c downward lets one 1-D array replace the table because each item is used at most once.`,
  }
}

/* ------------------------------------------------------------------ trie */
interface TrieNode {
  ch: string
  kids: TrieNode[]
  end: boolean
}

function trie(): Trace {
  const code = ['node = root', 'for ch in word:', '    node = node.children.setdefault(ch, Node())', 'node.end = True']
  const root: TrieNode = { ch: '', kids: [], end: false }
  const show = (n: TrieNode): string => n.kids.map((k) => `${k.ch}${k.end ? '*' : ''}${k.kids.length ? `(${show(k)})` : ''}`).join(' ')
  const trieStr = () => show(root) || '(root only)'
  const t = recorder({ word: 'word', ch: 'ch', edge: 'edge', node: 'node (path)', trie: 'trie' })
  t.add({ word: '-', ch: '-', edge: '-', node: 'root', trie: trieStr() }, 'A trie stores words by shared prefix: each edge is one letter, and * marks a node where a word ends.', 0)
  for (const w of ['car', 'cat', 'dog']) {
    let node = root
    let path = ''
    for (const ch of w) {
      let kid = node.kids.find((k) => k.ch === ch)
      const fresh = !kid
      if (!kid) {
        kid = { ch, kids: [], end: false }
        node.kids.push(kid)
      }
      node = kid
      path += ch
      t.add(
        { word: w, ch, edge: fresh ? 'new' : 'shared', node: path, trie: trieStr() },
        fresh ? `Insert "${w}": there is no '${ch}' edge here yet, so create it.` : `Insert "${w}": the '${ch}' edge already exists as a shared prefix, so follow it for free.`,
        2,
      )
    }
    node.end = true
    t.add({ word: w, ch: '-', edge: '-', node: path, trie: trieStr() }, `Mark the node at the end of "${w}" as a word end (*).`, 3)
  }
  const prefix = 'ca'
  let node: TrieNode | undefined = root
  for (const ch of prefix) node = node?.kids.find((k) => k.ch === ch)
  const words: string[] = []
  const collect = (n: TrieNode, sofar: string) => {
    if (n.end) words.push(sofar)
    for (const k of n.kids) collect(k, sofar + k.ch)
  }
  if (node) collect(node, prefix)
  t.add(
    { word: `startsWith("${prefix}")`, ch: prefix.split('').join(', '), edge: node ? 'shared' : 'missing', node: prefix, trie: trieStr() },
    node
      ? `startsWith("${prefix}") walks ${prefix.length} edges, costing the prefix length however many words are stored, and every word below (${words.join(', ')}) starts with "${prefix}".`
      : `startsWith("${prefix}") runs out of edges, so no stored word starts with "${prefix}".`,
    2,
    true,
  )
  return {
    pattern: 'trie',
    title: 'Trie',
    setup: 'Insert "car", "cat", "dog" and look up a prefix.',
    input: ['In the trie column each letter is followed by its children in parentheses, and * marks where a word ends.'],
    code,
    columns: t.columns,
    rows: t.rows,
    result: node
      ? `Answer: startsWith("${prefix}") is true (${words.join(', ')}); insert and lookup cost O(length of the word), independent of how many words are stored.`
      : `Answer: startsWith("${prefix}") is false; lookups cost O(length of the prefix).`,
  }
}

export const GRAPH_TRACES: (() => Trace)[] = [
  treeBfs,
  treeDfs,
  gridIslands,
  topoSort,
  dijkstra,
  unionFind,
  subsets,
  topK,
  twoHeaps,
  kWayMerge,
  greedy,
  knapsack,
  trie,
]
