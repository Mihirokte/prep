// DSA trace table checks. Run with `node scripts/run-ts.mjs scripts/verify-traces.ts`.
// 1. Coverage and shape: every pattern in the seed has a trace, the trace is
//    keyed by its pattern, and validateTrace finds nothing wrong.
// 2. Algorithm facts: the answers the traces record agree with independent
//    brute-force checks computed here.
import { readFileSync } from 'node:fs'
import path from 'node:path'
import type { Content } from '../src/shared/types'
import type { Trace } from '../src/shared/trace'
import { validateTrace } from '../src/shared/trace'
import { TRACE_PATTERNS, allTraces, traceFor } from '../src/shared/traces'

const results: [string, boolean][] = []
const check = (name: string, ok: boolean) => results.push([name, ok])
/** Run a check that may throw while reading a trace; a throw is a failure. */
const safe = (name: string, fn: () => boolean) => {
  try {
    check(name, fn())
  } catch (e) {
    check(`${name} (threw: ${(e as Error).message})`, false)
  }
}

const must = (key: string): Trace => {
  const t = traceFor(key)
  if (!t) throw new Error(`no trace for ${key}`)
  return t
}
const lastRow = (t: Trace) => t.rows[t.rows.length - 1]
const hitRows = (t: Trace) => t.rows.filter((r) => r.hit)
/** `[1, 3, 4]` -> ['1', '3', '4'] */
const items = (s: string): string[] => {
  const inner = s.trim().replace(/^\[/, '').replace(/\]$/, '').trim()
  return inner ? inner.split(',').map((x) => x.trim()) : []
}
/** `a:1 b:2` -> { a: '1', b: '2' } */
const pairs = (s: string): Record<string, string> =>
  Object.fromEntries(
    s
      .split(' ')
      .filter((p) => p.includes(':'))
      .map((p) => p.split(':') as [string, string]),
  )

// ---- 1. coverage and shape ----
const root = process.cwd()
const seed = JSON.parse(readFileSync(path.join(root, 'seed', 'content.json'), 'utf8')) as Content
const seedKeys = seed.patterns.map((p) => p.key)
check(`the seed lists 29 patterns (has ${seedKeys.length})`, seedKeys.length === 29)
for (const key of seedKeys) {
  const t = traceFor(key)
  check(`${key}: has a trace`, t !== undefined)
  if (!t) continue
  check(`${key}: trace.pattern matches the key`, t.pattern === key)
  const errs = validateTrace(t)
  check(`${key}: validateTrace finds no errors`, errs.length === 0)
  if (errs.length) console.log(`    - ${errs.slice(0, 5).join('\n    - ')}`)
  check(`${key}: at least one row is marked hit`, hitRows(t).length > 0)
  const text = [t.title, t.setup, t.result, ...(t.input ?? []), ...t.code, ...t.rows.flatMap((r) => [r.note, ...Object.values(r.values)])].join('\n')
  check(`${key}: no infinity sign or unicode arrows`, !/[∞→←⇒⇐↔]/.test(text))
}
check('TRACE_PATTERNS matches the seed pattern keys', [...TRACE_PATTERNS].sort().join() === [...seedKeys].sort().join())
check('allTraces returns one trace per pattern', allTraces().length === TRACE_PATTERNS.length && new Set(allTraces().map((t) => t.pattern)).size === TRACE_PATTERNS.length)
check('traceFor is memoised', traceFor('two-pointers') === traceFor('two-pointers'))
check('traceFor returns undefined for an unknown key', traceFor('no-such-pattern') === undefined)

// ---- 2. algorithm facts ----
safe('two-pointers: the hit row names indices whose values sum to 14', () => {
  const nums = [1, 3, 4, 6, 8, 11, 15]
  const [hit] = hitRows(must('two-pointers'))
  const l = Number(hit.values.l)
  const r = Number(hit.values.r)
  return l < r && nums[l] + nums[r] === 14 && must('two-pointers').result.includes(`[${l}, ${r}]`)
})

safe('sliding-window: final best is 3 for "abcabcbb" (and matches brute force)', () => {
  const s = 'abcabcbb'
  let brute = 0
  for (let i = 0; i < s.length; i++)
    for (let j = i; j < s.length; j++) if (new Set(s.slice(i, j + 1)).size === j - i + 1) brute = Math.max(brute, j - i + 1)
  return lastRow(must('sliding-window')).values.best === '3' && brute === 3
})

safe('fast-slow-pointers: the pointers meet on a node inside the cycle', () => {
  const [hit] = hitRows(must('fast-slow-pointers'))
  return hit.values.slow === hit.values.fast && ['3', '4', '5', '6'].includes(hit.values.slow)
})

safe('inplace-linkedlist-reversal: the result reads 5 -> 4 -> 3 -> 2 -> 1', () => must('inplace-linkedlist-reversal').result.includes('5 -> 4 -> 3 -> 2 -> 1 -> null'))

safe('modified-binary-search: the result names the index of 23', () => {
  const a = [2, 5, 8, 12, 16, 23, 38, 56, 72, 91]
  const t = must('modified-binary-search')
  const idx = Number(/index (\d+)/.exec(t.result)?.[1] ?? -1)
  return a[idx] === 23 && hitRows(t)[0].values.mid === String(idx)
})

safe('monotonic-stack: final ans matches a brute-force next-greater scan', () => {
  const a = [2, 1, 2, 4, 3]
  const brute = a.map((v, i) => a.slice(i + 1).find((w) => w > v) ?? -1)
  return items(lastRow(must('monotonic-stack')).values.ans).join() === brute.join()
})

safe('stack: "{[()]}" is reported balanced with an empty stack', () => {
  const t = must('stack')
  return lastRow(t).values.st === '[]' && t.result.includes('True')
})

safe('hashing: the hit row names two indices whose values sum to 13', () => {
  const nums = [3, 8, 2, 11, 5]
  const t = must('hashing')
  const [i, j] = (/indices \[(\d+), (\d+)\]/.exec(t.result) ?? []).slice(1).map(Number)
  return i !== j && nums[i] + nums[j] === 13
})

safe('prefix-sum: the query equals sum(nums[2..5])', () => {
  const nums = [3, 1, 4, 1, 5, 9, 2, 6]
  const want = nums.slice(2, 6).reduce((s, v) => s + v, 0)
  return lastRow(must('prefix-sum')).values.q.endsWith(`= ${want}`)
})

safe('linear-dp: dp[11] equals a brute-force fewest-coins search', () => {
  const coins = [1, 2, 5]
  // Breadth-first over amounts: the first level that reaches 11 is the fewest coins.
  let level = new Set([0])
  let depth = 0
  while (!level.has(11)) {
    level = new Set([...level].flatMap((a) => coins.map((c) => a + c).filter((x) => x <= 11)))
    depth++
  }
  return lastRow(must('linear-dp')).values['dp[a]'] === String(depth)
})

safe('grid-string-dp: LCS length matches brute-force subsequence enumeration', () => {
  const a = 'ABCB'
  const b = 'BDCB'
  const isSub = (s: string, of: string) => {
    let k = 0
    for (const ch of of) if (ch === s[k]) k++
    return k === s.length
  }
  let brute = 0
  for (let mask = 0; mask < 1 << a.length; mask++) {
    const s = [...a].filter((_, i) => mask & (1 << i)).join('')
    if (isSub(s, b)) brute = Math.max(brute, s.length)
  }
  const row = items(lastRow(must('grid-string-dp')).values.row)
  return Number(row[row.length - 1]) === brute
})

safe('cyclic-sort: final nums is [1, 2, 3, 4, 5]', () => lastRow(must('cyclic-sort')).values.nums === '[1, 2, 3, 4, 5]')

safe('merge-intervals: final out matches a brute-force merge', () => {
  const iv = [[1, 3], [2, 6], [8, 10], [9, 12], [15, 18]]
  // Cover every integer point (doubled so touching ends stay distinct), then read runs back.
  const covered = new Set<number>()
  for (const [s, e] of iv) for (let x = 2 * s; x <= 2 * e; x++) covered.add(x)
  const runs: string[] = []
  for (let x = 0; x <= 40; x++) if (covered.has(x) && !covered.has(x - 1)) {
    let y = x
    while (covered.has(y + 1)) y++
    runs.push(`[${x / 2}, ${y / 2}]`)
  }
  return lastRow(must('merge-intervals')).values.out === `[${runs.join(', ')}]`
})

safe('matrix: the spiral visits each of the 12 cells exactly once', () => {
  const cells = must('matrix').rows.flatMap((r) => r.values.cells.match(/\(\d+, \d+\)/g) ?? [])
  return cells.length === 12 && new Set(cells).size === 12
})

safe('bitwise-xor: the final x is the number that appears once', () => {
  const nums = [4, 1, 2, 1, 2]
  const single = nums.find((v) => nums.filter((w) => w === v).length === 1)
  return lastRow(must('bitwise-xor')).values.x === String(single)
})

safe('bit-manipulation: count equals the popcount of 44', () => lastRow(must('bit-manipulation')).values.count === String((44).toString(2).split('').filter((b) => b === '1').length))

safe('tree-bfs: out is the level order [[3], [9, 20], [15, 7]]', () => lastRow(must('tree-bfs')).values.out === '[[3], [9, 20], [15, 7]]')

safe('tree-dfs: the root returns depth 3', () => {
  const [hit] = hitRows(must('tree-dfs'))
  return hit.values.node === '3' && hit.values.d === '3'
})

safe('graph-traversal: island count matches an independent flood fill', () => {
  const G = ['11000', '10011', '00011', '10000'].map((r) => [...r].map(Number))
  const seen = G.map((r) => r.map(() => false))
  let count = 0
  const fill = (r: number, c: number): void => {
    if (r < 0 || c < 0 || r >= G.length || c >= G[0].length || !G[r][c] || seen[r][c]) return
    seen[r][c] = true
    fill(r + 1, c)
    fill(r - 1, c)
    fill(r, c + 1)
    fill(r, c - 1)
  }
  for (let r = 0; r < G.length; r++)
    for (let c = 0; c < G[0].length; c++)
      if (G[r][c] && !seen[r][c]) {
        count++
        fill(r, c)
      }
  return lastRow(must('graph-traversal')).values.islands === String(count)
})

safe('topological-sort: the final order is a valid topological order of its edges', () => {
  const t = must('topological-sort')
  const edgeLine = (t.input ?? []).find((l) => l.startsWith('Edges:')) ?? ''
  const edges = [...edgeLine.matchAll(/([A-Z]) -> ([A-Z])/g)].map((m) => [m[1], m[2]] as const)
  const order = items(lastRow(t).values.order)
  const pos = new Map(order.map((n, i) => [n, i]))
  const nodes = new Set(edges.flat())
  return (
    edges.length === 6 &&
    order.length === 6 &&
    new Set(order).size === 6 &&
    [...nodes].every((n) => pos.has(n)) &&
    edges.every(([a, b]) => (pos.get(a) as number) < (pos.get(b) as number))
  )
})

safe('weighted-shortest-path: final distances equal Bellman-Ford', () => {
  const t = must('weighted-shortest-path')
  const edgeLine = (t.input ?? []).find((l) => l.startsWith('Undirected edges')) ?? ''
  const edges = [...edgeLine.matchAll(/([A-Z])-([A-Z]) (\d+)/g)].map((m) => [m[1], m[2], Number(m[3])] as const)
  const nodes = [...new Set(edges.flatMap(([a, b]) => [a, b]))]
  const dist: Record<string, number> = Object.fromEntries(nodes.map((n) => [n, n === 'S' ? 0 : Infinity]))
  for (let k = 0; k < nodes.length - 1; k++)
    for (const [a, b, w] of edges) {
      dist[b] = Math.min(dist[b], dist[a] + w)
      dist[a] = Math.min(dist[a], dist[b] + w)
    }
  const got = pairs(lastRow(t).values.dist)
  return edges.length === 6 && nodes.every((n) => got[n] === String(dist[n]))
})

safe('union-find: the final group count matches a graph component count', () => {
  const t = must('union-find')
  const unions = t.rows.flatMap((r) => {
    const m = /^union\((\d+), (\d+)\)$/.exec(r.values.op)
    return m ? [[Number(m[1]), Number(m[2])] as const] : []
  })
  const adj = Array.from({ length: 6 }, () => [] as number[])
  for (const [a, b] of unions) {
    adj[a].push(b)
    adj[b].push(a)
  }
  const seen = new Set<number>()
  let comps = 0
  for (let s = 0; s < 6; s++) {
    if (seen.has(s)) continue
    comps++
    const stack = [s]
    while (stack.length) {
      const x = stack.pop() as number
      if (seen.has(x)) continue
      seen.add(x)
      stack.push(...adj[x])
    }
  }
  return unions.length === 5 && lastRow(t).values.groups === String(comps)
})

safe('subsets: 8 distinct subsets are recorded', () => {
  const recs = must('subsets').rows.map((r) => r.values.rec).filter((v) => v !== '-')
  return recs.length === 8 && new Set(recs).size === 8
})

safe('top-k-elements: the heap holds the 3 largest values', () => {
  const top = [5, 1, 9, 3, 7, 2, 8].sort((a, b) => b - a).slice(0, 3).sort((a, b) => a - b)
  return lastRow(must('top-k-elements')).values.heap === `[${top.join(', ')}]`
})

safe('two-heaps: each median matches a sort of the prefix', () => {
  const stream = [5, 15, 1, 3]
  const want = stream.map((_, i) => {
    const s = stream.slice(0, i + 1).sort((a, b) => a - b)
    const m = s.length >> 1
    return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2
  })
  const got = must('two-heaps').rows.map((r) => r.values.median).filter((v) => v !== '-')
  return got.join() === want.join()
})

safe('k-way-merge: out is the sorted union of the lists', () => lastRow(must('k-way-merge')).values.out === '[1, 2, 3, 4, 5, 6, 7, 8, 9]')

safe('greedy: [2, 3, 1, 1, 4] is reported reachable', () => must('greedy').result.startsWith('Answer: True'))

safe('knapsack-dp: the answer equals a brute-force subset enumeration', () => {
  const t = must('knapsack-dp')
  const items2 = [...t.setup.matchAll(/\((\d+),(\d+)\)/g)].map((m) => [Number(m[1]), Number(m[2])] as const)
  const cap = Number(/Capacity (\d+)/.exec(t.setup)?.[1])
  let brute = 0
  for (let mask = 0; mask < 1 << items2.length; mask++) {
    let w = 0
    let v = 0
    items2.forEach(([wi, vi], i) => {
      if (mask & (1 << i)) {
        w += wi
        v += vi
      }
    })
    if (w <= cap) brute = Math.max(brute, v)
  }
  const row = items(lastRow(t).values.row)
  const answer = Number(/Answer: (\d+)/.exec(t.result)?.[1])
  return items2.length === 4 && answer === brute && Number(row[row.length - 1]) === brute
})

safe('trie: startsWith("ca") finds car and cat', () => must('trie').result.includes('(car, cat)'))

for (const [name, ok] of results) console.log(`  ${ok ? 'PASS' : 'FAIL'}  ${name}`)
const failed = results.filter(([, ok]) => !ok).length
console.log(`${results.length - failed}/${results.length} passed`)
process.exit(failed ? 1 : 0)
